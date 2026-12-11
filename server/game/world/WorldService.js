// 월드: 이동 · 날씨/온도/낮밤 · 이동 중 환경 피해 · 칸 안내 · 마을 휴식 · NPC 대화
import { CONFIG, WEATHER } from '../data/index.js';
import { randInt, chance, pick, weighted } from '../util/random.js';
import { josa } from '../util/josa.js';
import { maxStats, hasPassiveItem } from '../character/character.js';
import { tileFeatures } from './tile.js';

const DIRS = { 북: [0, -1], 남: [0, 1], 동: [1, 0], 서: [-1, 0] };

export class WorldService {
  constructor(room) {
    this.room = room;
    this.moveCount = 0;
    this.lastMoveAt = 0;
  }

  // ───────── 이동 ─────────
  move(name, dir) {
    const room = this.room;
    if (room.mode !== 'explore') return room.error(name, room.mode === 'combat' ? '전투 중에는 이동할 수 없다!' : '던전 안에서는 이동할 수 없다. 먼저 나가자.');
    const d = DIRS[dir];
    if (!d) return;
    const now = Date.now();
    if (now - this.lastMoveAt < CONFIG.moveCooldownMs) return;
    const nx = room.pos.x + d[0], ny = room.pos.y + d[1];
    if (nx < 0 || ny < 0 || nx > 9 || ny > 9) return room.log('env', `🌊 ${dir}쪽은 대륙의 끝이다. 더 갈 수 없다.`);
    this.lastMoveAt = now;
    const oldBiome = room.biomeKey();
    room.prevPos = { ...room.pos };
    room.pos = { x: nx, y: ny };
    room.visited.add(`${nx},${ny}`);
    this.moveCount++;
    const b = room.biome();
    const newBiome = room.biomeKey() !== oldBiome;

    if (newBiome) this.rollWeather(true);
    else if (this.moveCount % CONFIG.weatherEvery === 0) this.rollWeather(true);
    if (this.moveCount % CONFIG.dayNightEvery === 0) {
      room.night = !room.night;
      this.computeTemp();
      room.log('env', room.night ? '🌙 해가 졌다. 밤에는 몬스터가 더 자주, 더 사납게 나타난다.' : '🌅 동이 텄다.');
    }
    room.log('move', `🚶 ${josa(name, '을/를')} 따라 ${dir}쪽으로 → ${b.name} (${nx},${ny}) ${WEATHER[room.weather].icon}${room.weather} ${room.temp}℃${room.night ? ' 🌙' : ''}`);
    if (newBiome) room.log('env', `📍 ${b.name} — ${b.desc}`);

    this.applyMoveEnvironment(b);
    const special = this.describeTile();
    if (!b.safe && !special) {
      const torch = room.partyChars().some((c) => hasPassiveItem(c, 'torch'));
      const rate = b.enc + (room.night && !torch ? CONFIG.nightEncounterBonus : 0);
      if (chance(rate)) { room.encounters.startEncounter(); return; }
    }
    room.broadcastState();
  }

  // 이동할 때마다: 소량 회복, 폭염·혹한·중독 피해, 늪 독 웅덩이
  applyMoveEnvironment(b) {
    const room = this.room;
    for (const c of room.partyChars()) {
      const ms = maxStats(c);
      if (c.hp <= 0) continue;
      c.hp = Math.min(ms.hp, c.hp + Math.round(ms.hp * CONFIG.moveRegenPct / 100));
      c.mp = Math.min(ms.mp, c.mp + Math.round(ms.mp * CONFIG.moveRegenPct / 100));
      const hurt = (pct, msg) => {
        const n = Math.max(1, Math.round(ms.hp * pct / 100));
        c.hp = Math.max(1, c.hp - n);
        room.log('env', msg.replace('{n}', n));
      };
      if (room.temp >= CONFIG.heatThreshold && !hasPassiveItem(c, 'heat')) hurt(CONFIG.heatPct, `🥵 폭염! ${josa(c.name, '이/가')} 비틀거린다. HP -{n} (물주머니로 방지)`);
      if (room.temp <= CONFIG.coldThreshold && !hasPassiveItem(c, 'cold')) hurt(CONFIG.coldMovePct, `🥶 혹한! ${josa(c.name, '이/가')} 덜덜 떤다. HP -{n} (털망토로 방지)`);
      if (c.poison > 0) { c.poison--; hurt(CONFIG.poisonPct, `🤢 ${josa(c.name, '은/는')} 중독 상태다. HP -{n}`); }
      if (b.poison && !c.poison && chance(CONFIG.swampPoisonChance)) {
        c.poison = CONFIG.poisonMoves;
        room.log('env', `🤢 ${josa(c.name, '이/가')} 독 웅덩이를 밟았다! 중독 (해독초로 해제)`);
      }
    }
  }

  // 현재 칸의 특수 요소를 로그로 알리고, 있으면 true (특수 칸에서는 조우 없음)
  describeTile() {
    const room = this.room;
    const { x, y } = room.pos;
    const f = tileFeatures(x, y);
    if (room.biome().safe) {
      room.log('env', '🏠 하젤 마을. [휴식]으로 완전 회복, [상점]에서 물건을 살 수 있다.');
      return true;
    }
    let any = false;
    if (f.npc) { room.log('event', `🧑 ${josa(f.npc[1].name, '이/가')} 있다. [대화]하거나 /${'이름'} 행동으로 말을 걸어보자.`); any = true; }
    if (f.dungeon) { room.log('event', `🏚 인스턴스 던전 「${f.dungeon[1].name}」 입구다. ${f.dungeon[1].intro}`); any = true; }
    if (f.ancient) {
      if (room.discovered.has(f.ancient[0])) { room.log('event', `🗿 고대 던전 「${f.ancient[1].name}」 입구가 열려 있다.`); any = true; }
      else room.log('env', `🔍 ${f.ancient[1].clue}`);
    }
    return any;
  }

  // ───────── 날씨 / 온도 ─────────
  rollWeather(announce) {
    const room = this.room;
    room.weather = weighted(room.biome().weather);
    this.computeTemp();
    if (announce && room.members.size) room.log('env', `${WEATHER[room.weather].icon} 날씨: ${room.weather}, ${room.temp}℃`);
  }

  computeTemp() {
    const room = this.room;
    const b = room.biome();
    let t = randInt(b.temp[0], b.temp[1]);
    if (room.night && !b.safe) t -= b.id === 'desert' ? CONFIG.desertNightTempDrop : CONFIG.nightTempDrop;
    room.temp = t;
  }

  // ───────── 마을 / NPC ─────────
  rest(name) {
    const room = this.room;
    if (room.mode !== 'explore' || !room.biome().safe) return room.error(name, '휴식은 마을에서만 할 수 있다.');
    for (const c of room.partyChars()) { const ms = maxStats(c); c.hp = ms.hp; c.mp = ms.mp; c.poison = 0; }
    room.log('system', `🛏 ${josa(name, '이/가')} 여관에 자리를 잡았다. 파티 전원 완전 회복!`);
    room.broadcastState();
  }

  talk(name) {
    const room = this.room;
    const f = tileFeatures(room.pos.x, room.pos.y);
    if (!f.npc || room.mode !== 'explore') return room.error(name, '여기엔 말을 걸 사람이 없다.');
    const npc = f.npc[1];
    room.log('npc', `"${pick(npc.lines)}"`, { npc: npc.name });
    room.log('npc', `"${npc.hint}"`, { npc: npc.name });
    room.broadcastState();
  }
}
