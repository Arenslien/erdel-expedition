import {
  CONFIG, CLASSES, MAP, START, BIOMES, WEATHER, MONSTERS, BOSSES, BOSS_MODS, MONSTER_FORMULA,
  DUNGEONS, ANCIENTS, NPCS, ITEMS, ACCESSORIES, VILLAGE_SHOP,
} from './data/index.js';
import { randInt, chance, pick, clamp, d20, weighted } from './util/random.js';
import { josa, jo } from './util/josa.js';
import { maxStats, allSkills, hasPassiveItem, addItem } from './character/character.js';
import { gainXp, xpToNext } from './growth/leveling.js';
import { buildActiveSkill, buildPassiveSkill, describeEffects, skillSelectTarget } from './growth/skillBuilder.js';
import { Combat } from './combat.js';
import { judgeExplore, generateSkills, aiStatus } from './ai.js';
import { store } from './save/store.js';

const DIRS = { 북: [0, -1], 남: [0, 1], 동: [1, 0], 서: [-1, 0] };
const MOVE_RE = /(북|남|동|서)\s*(쪽)?\s*(으로)?\s*(간다|가자|가|이동|걷는다|걸어|걸어간다|달린다|달려|향한다|향해|전진)/;
const OUTCOME_KO = { hp_cost: '체력', mp_cost: '마나', trap: '함정' };

const tileFeatures = (x, y) => ({
  npc: Object.entries(NPCS).find(([, n]) => n.x === x && n.y === y),
  dungeon: Object.entries(DUNGEONS).find(([, d]) => d.x === x && d.y === y),
  ancient: Object.entries(ANCIENTS).find(([, d]) => d.x === x && d.y === y),
});

export class Room {
  constructor(code, onEmpty) {
    this.code = code;
    this.onEmpty = onEmpty;
    this.members = new Map(); // name -> {ws, char}
    this.pos = { ...START };
    this.prevPos = { ...START };
    this.visited = new Set([`${START.x},${START.y}`]);
    this.discovered = new Set();
    this.weather = '맑음';
    this.temp = 18;
    this.night = false;
    this.moveCount = 0;
    this.lastMoveAt = 0;
    this.mode = 'explore';
    this.combat = null;
    this.dungeon = null;
    this.bossCooldown = {};
    this.aiCalls = [];
    this.exploreAt = {};
    this.history = [];
    this.rollWeather(true);
  }

  // ───────── 기본 ─────────
  biomeKey(x = this.pos.x, y = this.pos.y) { return MAP[y][x]; }
  biome() { return BIOMES[this.biomeKey()]; }
  partyChars() { return [...this.members.values()].map((m) => m.char); }
  hasMember(name) { return this.members.has(name); }
  isOnline(name) { return this.members.has(name); }
  char(name) { return this.members.get(name)?.char; }

  send(name, msg) {
    const m = this.members.get(name);
    if (m && m.ws.readyState === 1) m.ws.send(JSON.stringify(msg));
  }
  error(name, msg) { this.send(name, { t: 'error', msg }); }

  log(kind, text, extra = {}) {
    const entry = { kind, text, ts: Date.now(), ...extra };
    this.history.push(entry);
    if (this.history.length > 200) this.history.shift();
    const payload = JSON.stringify({ t: 'log', entries: [entry] });
    for (const m of this.members.values()) if (m.ws.readyState === 1) m.ws.send(payload);
  }

  broadcastState() {
    for (const name of this.members.keys()) this.send(name, this.state(name));
    store.save();
  }

  takeAiToken() {
    const now = Date.now();
    this.aiCalls = this.aiCalls.filter((t) => now - t < 60000);
    if (this.aiCalls.length >= CONFIG.roomAiPerMinute) return false;
    this.aiCalls.push(now);
    return true;
  }

  // ───────── 입장/퇴장 ─────────
  addMember(ws, char) {
    if (this.members.size >= CONFIG.maxParty) return '파티가 가득 찼습니다 (최대 4명).';
    if (char.hp <= 0) char.hp = Math.round(maxStats(char).hp * 0.3);
    this.members.set(char.name, { ws, char });
    for (const d of char.discovered || []) this.discovered.add(d);
    ws.send(JSON.stringify({ t: 'log', entries: this.history.slice(-80), replace: true }));
    this.log('system', `👋 ${josa(char.name, '이/가')} 파티에 합류했다! (${CLASSES[char.cls].name} Lv${char.level})`);
    if (this.members.size === 1 && this.mode === 'explore' && this.biome().safe) this.log('env', '🏠 하젤 마을. 상점과 휴식을 이용할 수 있다. 마을 밖으로 나가 원정을 시작하자! (방 코드를 친구에게 알려주세요)');
    this.broadcastState();
    return null;
  }

  removeMember(name) {
    if (!this.members.has(name)) return;
    this.members.delete(name);
    this.log('system', `🚪 ${josa(name, '이/가')} 파티를 떠났다.`);
    if (!this.members.size) {
      this.combat?.abort();
      this.onEmpty(this);
      return;
    }
    this.combat?.tick();
    this.broadcastState();
  }

  // ───────── 입력 처리 ─────────
  handleText(name, raw) {
    const text = String(raw || '').trim().slice(0, 200);
    if (!text) return;
    if (!text.startsWith('/')) {
      this.log('chat', text, { name });
      return;
    }
    const body = text.slice(1).trimStart();
    const chars = [...body];
    const who = chars.slice(0, 2).join('');
    const rest = chars.slice(2).join('').trim();
    if (who !== name) return this.error(name, `행동은 자기 닉네임으로만! 예) /${name} 주변을 살핀다`);
    if (!rest) return this.error(name, `무엇을 할지 적어주세요. 예) /${name} 돌을 던진다`);

    const char = this.char(name);
    char.actionLog.push(rest);
    if (char.actionLog.length > 30) char.actionLog.shift();
    this.log('action', rest, { name });

    if (this.mode === 'combat' && this.combat) {
      if (char.hp <= 0) return this.error(name, '쓰러진 상태입니다. 동료를 믿으세요…');
      const err = this.combat.choose(name, { type: 'free', text: rest });
      if (err && err !== 'busy') this.error(name, err);
      return;
    }
    const mv = rest.match(MOVE_RE);
    if (mv && this.mode === 'explore') return this.move(name, mv[1]);
    this.exploreAction(name, rest);
  }

  typing(name) { if (this.combat) this.combat.typing(name); }

  combatAction(name, action) {
    if (!this.combat) return;
    const err = this.combat.choose(name, action || {});
    if (err && err !== 'busy') this.error(name, err);
  }

  // ───────── 이동 ─────────
  move(name, dir) {
    if (this.mode !== 'explore') return this.error(name, this.mode === 'combat' ? '전투 중에는 이동할 수 없다!' : '던전 안에서는 이동할 수 없다. 먼저 나가자.');
    const d = DIRS[dir];
    if (!d) return;
    const now = Date.now();
    if (now - this.lastMoveAt < CONFIG.moveCooldownMs) return;
    const nx = this.pos.x + d[0], ny = this.pos.y + d[1];
    if (nx < 0 || ny < 0 || nx > 9 || ny > 9) return this.log('env', `🌊 ${dir}쪽은 대륙의 끝이다. 더 갈 수 없다.`);
    this.lastMoveAt = now;
    const oldBiome = this.biomeKey();
    this.prevPos = { ...this.pos };
    this.pos = { x: nx, y: ny };
    this.visited.add(`${nx},${ny}`);
    this.moveCount++;
    const b = this.biome();
    const newBiome = this.biomeKey() !== oldBiome;

    if (newBiome) this.rollWeather(true);
    else if (this.moveCount % CONFIG.weatherEvery === 0) this.rollWeather(true);
    if (this.moveCount % CONFIG.dayNightEvery === 0) {
      this.night = !this.night;
      this.computeTemp();
      this.log('env', this.night ? '🌙 해가 졌다. 밤에는 몬스터가 더 자주, 더 사납게 나타난다.' : '🌅 동이 텄다.');
    }
    this.log('move', `🚶 ${josa(name, '을/를')} 따라 ${dir}쪽으로 → ${b.name} (${nx},${ny}) ${WEATHER[this.weather].icon}${this.weather} ${this.temp}℃${this.night ? ' 🌙' : ''}`);
    if (newBiome) this.log('env', `📍 ${b.name} — ${b.desc}`);

    this.applyMoveEnvironment(b);
    const f = this.describeTile();
    if (!b.safe && !f) {
      const torch = this.partyChars().some((c) => hasPassiveItem(c, 'torch'));
      const rate = b.enc + (this.night && !torch ? CONFIG.nightEncounterBonus : 0);
      if (chance(rate)) { this.startEncounter(); return; }
    }
    this.broadcastState();
  }

  applyMoveEnvironment(b) {
    for (const c of this.partyChars()) {
      const ms = maxStats(c);
      if (c.hp <= 0) continue;
      c.hp = Math.min(ms.hp, c.hp + Math.round(ms.hp * CONFIG.moveRegenPct / 100));
      c.mp = Math.min(ms.mp, c.mp + Math.round(ms.mp * CONFIG.moveRegenPct / 100));
      const hurt = (pct, msg) => {
        const n = Math.max(1, Math.round(ms.hp * pct / 100));
        c.hp = Math.max(1, c.hp - n);
        this.log('env', msg.replace('{n}', n));
      };
      if (this.temp >= CONFIG.heatThreshold && !hasPassiveItem(c, 'heat')) hurt(CONFIG.heatPct, `🥵 폭염! ${josa(c.name, '이/가')} 비틀거린다. HP -{n} (물주머니로 방지)`);
      if (this.temp <= CONFIG.coldThreshold && !hasPassiveItem(c, 'cold')) hurt(CONFIG.coldMovePct, `🥶 혹한! ${josa(c.name, '이/가')} 덜덜 떤다. HP -{n} (털망토로 방지)`);
      if (c.poison > 0) { c.poison--; hurt(CONFIG.poisonPct, `🤢 ${josa(c.name, '은/는')} 중독 상태다. HP -{n}`); }
      if (b.poison && !c.poison && chance(CONFIG.swampPoisonChance)) {
        c.poison = CONFIG.poisonMoves;
        this.log('env', `🤢 ${josa(c.name, '이/가')} 독 웅덩이를 밟았다! 중독 (해독초로 해제)`);
      }
    }
  }

  // 현재 칸의 특수 요소를 로그로 알리고, 있으면 true
  describeTile() {
    const { x, y } = this.pos;
    const f = tileFeatures(x, y);
    if (this.biome().safe) {
      this.log('env', '🏠 하젤 마을. [휴식]으로 완전 회복, [상점]에서 물건을 살 수 있다.');
      return true;
    }
    let any = false;
    if (f.npc) { this.log('event', `🧑 ${josa(f.npc[1].name, '이/가')} 있다. [대화]하거나 /${'이름'} 행동으로 말을 걸어보자.`); any = true; }
    if (f.dungeon) { this.log('event', `🏚 인스턴스 던전 「${f.dungeon[1].name}」 입구다. ${f.dungeon[1].intro}`); any = true; }
    if (f.ancient) {
      if (this.discovered.has(f.ancient[0])) { this.log('event', `🗿 고대 던전 「${f.ancient[1].name}」 입구가 열려 있다.`); any = true; }
      else this.log('env', `🔍 ${f.ancient[1].clue}`);
    }
    return any;
  }

  // ───────── 날씨/온도 ─────────
  rollWeather(announce) {
    const b = this.biome();
    this.weather = weighted(b.weather);
    this.computeTemp();
    if (announce && this.members?.size) this.log('env', `${WEATHER[this.weather].icon} 날씨: ${this.weather}, ${this.temp}℃`);
  }
  computeTemp() {
    const b = this.biome();
    let t = randInt(b.temp[0], b.temp[1]);
    if (this.night && !b.safe) t -= b.id === 'desert' ? CONFIG.desertNightTempDrop : CONFIG.nightTempDrop;
    this.temp = t;
  }

  // ───────── 몬스터 생성 ─────────
  makeMonster(key, level, idx) {
    const m = MONSTERS[key];
    const n = Math.max(1, this.members.size);
    const night = this.night ? 1 + CONFIG.nightMonsterBonus / 100 : 1;
    const hp = Math.round(MONSTER_FORMULA.hp(level) * m.hp * MONSTER_FORMULA.partyHp(n));
    const atk = MONSTER_FORMULA.atk(level) * m.atk * night;
    const def = MONSTER_FORMULA.def(level) * m.def;
    return {
      id: 'e' + idx, key, name: m.name, level, elem: m.elem, skills: m.skills, isBoss: false,
      maxHp: hp, hp, atk, mag: atk, def, res: def, spd: MONSTER_FORMULA.spd(level) * m.spd, crit: 5, eva: 3,
      xp: Math.round(MONSTER_FORMULA.xp(level)), gold: Math.round(MONSTER_FORMULA.gold(level)),
      buffs: [], shield: 0, stunned: 0, dots: [], taunt: 0,
    };
  }
  makeBoss(bossKey, baseLevel) {
    const B = BOSSES[bossKey];
    const mod = BOSS_MODS[B.kind];
    const L = baseLevel + mod.lvl;
    const n = Math.max(1, this.members.size);
    const night = this.night ? 1 + CONFIG.nightMonsterBonus / 100 : 1;
    const hp = Math.round(MONSTER_FORMULA.hp(L) * mod.hp * MONSTER_FORMULA.bossPartyHp(n));
    const atk = MONSTER_FORMULA.atk(L) * mod.atk * night;
    const def = MONSTER_FORMULA.def(L) * mod.def;
    return {
      id: 'e1', key: bossKey, name: B.name, level: L, elem: B.elem, skills: B.skills, isBoss: true,
      maxHp: hp, hp, atk, mag: atk, def, res: def, spd: MONSTER_FORMULA.spd(L), crit: 8, eva: 3,
      xp: Math.round(MONSTER_FORMULA.xp(L) * mod.xp), gold: Math.round(MONSTER_FORMULA.gold(L) * mod.gold),
      buffs: [], shield: 0, stunned: 0, dots: [], taunt: 0,
    };
  }
  // 몬스터 레벨 = 파티 평균 레벨 ±1 (바이옴 범위 안). 던전은 바이옴 최대 레벨 + 보정
  randomPack(biomeKey, count, lvlBonus = null) {
    const b = BIOMES[biomeKey];
    const party = this.partyChars();
    const avg = Math.round(party.reduce((s, c) => s + c.level, 0) / Math.max(1, party.length));
    const lvl = () => (lvlBonus === null ? clamp(avg + randInt(-1, 1), b.lv[0], b.lv[1]) : b.lv[1] + lvlBonus);
    return Array.from({ length: count }, (_, i) => this.makeMonster(pick(b.monsters), lvl(), i + 1));
  }

  startEncounter() {
    const bk = this.biomeKey();
    const b = BIOMES[bk];
    if (b.safe) return;
    const cdOk = !this.bossCooldown[bk] || Date.now() > this.bossCooldown[bk];
    if (cdOk && chance(CONFIG.fieldBossChance)) {
      const boss = this.makeBoss(b.boss, b.lv[1]);
      this.log('danger', `⚠ ${BOSSES[b.boss].intro}`);
      return this.startCombat([boss], { kind: 'field', canFlee: false, title: `필드보스 — ${boss.name}`, bossKey: b.boss, biomeKey: bk });
    }
    const n = Math.max(1, this.members.size);
    const count = Math.min(3, 1 + randInt(0, n - 1));
    const pack = this.randomPack(bk, count);
    this.log('danger', `❗ ${pack.map((e) => e.name).join(', ')} 출현!`);
    this.startCombat(pack, { kind: 'normal', canFlee: true, title: b.name, biomeKey: bk });
  }

  startCombat(enemies, opts) {
    this.mode = 'combat';
    this.combat = new Combat(this, enemies, { ...opts, onEnd: (res) => this.onCombatEnd(res, opts, enemies) });
    for (const c of this.partyChars()) {
      if (c.nextBuff) {
        this.combat.fx(c.name).buffs.push({ stats: ['atk', 'mag'], pct: 10, turns: 99 });
        c.nextBuff = false;
        this.log('combat', `✨ ${josa(c.name, '은/는')} 기운이 넘친다! (이번 전투 공격 +10%)`);
      }
    }
    this.combat.start();
  }

  onCombatEnd(result, opts, enemies) {
    this.combat = null;
    const party = this.partyChars();
    if (result === 'win') {
      const xp = enemies.reduce((s, e) => s + e.xp, 0);
      const gold = enemies.reduce((s, e) => s + e.gold, 0);
      this.log('loot', `🏆 승리! 파티원 모두 경험치 +${xp}, 골드 +${gold}`);
      for (const c of party) {
        const ms = maxStats(c);
        if (c.hp <= 0) { c.hp = Math.round(ms.hp * CONFIG.reviveAfterWinPct / 100); this.log('system', `${josa(c.name, '이/가')} 비틀거리며 일어났다.`); }
        c.gold += gold;
        const ups = gainXp(c, xp);
        for (const L of ups) {
          this.log('levelup', `🎉 ${c.name} 레벨 업! Lv${L} — HP·MP 완전 회복`);
          if (L >= 2) this.queueSkillChoice(c, L);
        }
      }
      const loot = BIOMES[opts.biomeKey]?.loot || ['potion'];
      for (const e of enemies) {
        if (chance(CONFIG.dropChance) && party.length) {
          const who = pick(party); const id = pick(loot);
          addItem(who, id);
          this.log('loot', `🎁 ${e.name}의 전리품: ${ITEMS[id].name} → ${who.name}`);
        }
      }
      if (opts.kind === 'field') {
        this.bossCooldown[opts.biomeKey] = Date.now() + CONFIG.fieldBossCooldownMs;
        this.grantAccessory(opts.bossKey, 'field:' + opts.bossKey);
      }
      if (this.dungeon) return this.afterDungeonCombat();
      this.mode = 'explore';
    } else if (result === 'lose') {
      this.wipe();
    } else if (result === 'flee') {
      if (this.dungeon) {
        this.log('system', '🏃 던전 밖으로 도망쳤다! 진행 상황은 초기화된다.');
        this.dungeon = null;
      } else {
        this.pos = { ...this.prevPos };
        this.log('system', `🏃 왔던 길로 물러났다. (${this.pos.x},${this.pos.y})`);
      }
      this.mode = 'explore';
    }
    this.broadcastState();
  }

  grantAccessory(bossKey, clearKey) {
    const acc = BOSSES[bossKey]?.accessory;
    if (!acc) return;
    for (const c of this.partyChars()) {
      if (c.cleared.includes(clearKey)) continue;
      c.cleared.push(clearKey);
      c.accessories ||= [];
      if (!c.accessories.includes(acc)) c.accessories.push(acc);
      if (!c.accessory) c.accessory = acc;
      this.log('loot', `💍 ${josa(c.name, '이/가')} 장신구 「${ACCESSORIES[acc].name}」${jo(ACCESSORIES[acc].name, '을/를')} 얻었다! (${ACCESSORIES[acc].desc})${c.accessory === acc ? ' (자동 장착)' : ' [가방]에서 장착 가능'}`);
    }
  }

  wipe() {
    this.log('danger', '💀 파티 전멸… 정신을 차려보니 하젤 마을 여관이다. (골드 10% 손실)');
    for (const c of this.partyChars()) {
      const ms = maxStats(c);
      const lost = Math.floor(c.gold * CONFIG.wipeGoldLossPct / 100);
      c.gold -= lost; c.hp = ms.hp; c.mp = ms.mp; c.poison = 0;
    }
    this.pos = { ...START };
    this.dungeon = null;
    this.mode = 'explore';
    this.night = false;
    this.rollWeather();
  }

  // ───────── 탐험 / 행동 ─────────
  async exploreAction(name, text) {
    const char = this.char(name);
    const now = Date.now();
    const wait = (this.exploreAt[name] || 0) + CONFIG.exploreCooldownMs - now;
    if (wait > 0) return this.error(name, `숨 좀 고르고… ${Math.ceil(wait / 1000)}초 뒤에 다시 행동할 수 있어요. (채팅은 자유!)`);
    this.exploreAt[name] = now;

    const ms = maxStats(char);
    const roll = d20();
    const total = roll + ms.check;
    const tier = roll === 1 ? '대실패' : total >= 20 ? '대성공' : total >= 15 ? '성공' : total >= 8 ? '보통' : '약함';
    const { x, y } = this.pos;
    const f = tileFeatures(x, y);
    const inDungeon = this.mode === 'dungeon';
    const b = this.biome();
    const secretHere = !inDungeon && f.ancient && !this.discovered.has(f.ancient[0]);
    const place = inDungeon ? `${this.dungeon.def.name} — ${this.dungeon.def.rooms[this.dungeon.step]}` : b.name;

    const r = await judgeExplore({
      noAI: !this.takeAiToken(),
      name, cls: char.cls, text, roll: total, tier, biome: b, weather: this.weather, temp: this.temp, night: this.night,
      npc: !inDungeon && f.npc ? f.npc[1] : null, secretHere, clue: secretHere ? f.ancient[1].clue : null,
      place, noMonster: inDungeon || b.safe,
    });
    if (!this.members.has(name)) return;
    // 기다리는 사이 상황이 바뀌었으면 몬스터 결과는 무시
    let outcome = r.outcome;
    if (outcome === 'monster' && this.mode !== 'explore') outcome = 'nothing';
    if (outcome === 'secret' && !secretHere) outcome = 'nothing';

    const lvl = b.lv ? b.lv[1] : 1;
    let res = '';
    switch (outcome) {
      case 'hp_cost': case 'trap': {
        let pct = outcome === 'trap' ? randInt(8, 15) : randInt(3, 8);
        if (outcome === 'trap' && total >= 14) pct = Math.ceil(pct / 2);
        const n = Math.max(1, Math.round(ms.hp * pct / 100));
        char.hp = Math.max(1, char.hp - n);
        res = `${OUTCOME_KO[outcome]} HP -${n}`; break;
      }
      case 'mp_cost': {
        const n = Math.max(1, Math.round(ms.mp * randInt(5, 10) / 100));
        char.mp = Math.max(0, char.mp - n); res = `MP -${n}`; break;
      }
      case 'item': {
        const id = pick(b.loot || ['potion']);
        addItem(char, id); res = `${ITEMS[id].name} 획득!`; break;
      }
      case 'gold': { const g = lvl * randInt(2, 5); char.gold += g; res = `골드 +${g}`; break; }
      case 'buff': char.nextBuff = true; res = '다음 전투 공격 +10%'; break;
      case 'secret': {
        const [key, def] = f.ancient;
        this.discovered.add(key);
        for (const c of this.partyChars()) { c.discovered ||= []; if (!c.discovered.includes(key)) c.discovered.push(key); }
        res = `🗿 고대 던전 「${def.name}」 발견! [던전 입장] 가능`; break;
      }
    }
    this.log('ai', r.narration, { name, roll, total, tier, result: res, ai: r.ai });
    if (outcome === 'monster') { this.startEncounter(); return; }
    this.broadcastState();
  }

  // ───────── 마을 / NPC ─────────
  rest(name) {
    if (this.mode !== 'explore' || !this.biome().safe) return this.error(name, '휴식은 마을에서만 할 수 있다.');
    for (const c of this.partyChars()) { const ms = maxStats(c); c.hp = ms.hp; c.mp = ms.mp; c.poison = 0; }
    this.log('system', `🛏 ${josa(name, '이/가')} 여관에 자리를 잡았다. 파티 전원 완전 회복!`);
    this.broadcastState();
  }

  talk(name) {
    const f = tileFeatures(this.pos.x, this.pos.y);
    if (!f.npc || this.mode !== 'explore') return this.error(name, '여기엔 말을 걸 사람이 없다.');
    const npc = f.npc[1];
    this.log('npc', `"${pick(npc.lines)}"`, { npc: npc.name });
    this.log('npc', `"${npc.hint}"`, { npc: npc.name });
    this.broadcastState();
  }

  shopList() {
    if (this.mode !== 'explore') return null;
    if (this.biome().safe) return { name: '하젤 마을 상점', items: VILLAGE_SHOP.map((id) => ({ id, ...ITEMS[id] })) };
    const f = tileFeatures(this.pos.x, this.pos.y);
    if (f.npc?.[1].shop) return { name: f.npc[1].name, items: f.npc[1].shop.map((id) => ({ id, ...ITEMS[id], price: Math.round(ITEMS[id].price * 1.2) })) };
    return null;
  }

  buy(name, id) {
    const shop = this.shopList();
    const it = shop?.items.find((i) => i.id === id);
    if (!it) return this.error(name, '여기서는 살 수 없다.');
    const c = this.char(name);
    if (c.gold < it.price) return this.error(name, `골드가 부족하다. (${it.price}G 필요)`);
    c.gold -= it.price;
    addItem(c, id);
    this.log('loot', `🛒 ${josa(name, '이/가')} ${josa(it.name, '을/를')} 샀다. (-${it.price}G)`);
    this.broadcastState();
  }

  useItem(name, id, target) {
    if (this.mode === 'combat') return this.combatAction(name, { type: 'item', itemId: id, target });
    const c = this.char(name);
    const it = ITEMS[id];
    if (!it?.use || !(c.items[id] > 0)) return this.error(name, '사용할 수 없다.');
    const t = this.char(target) || c;
    const tm = maxStats(t);
    let res;
    if (it.use.type === 'heal_pct') { const b = t.hp; t.hp = Math.min(tm.hp, t.hp + Math.round(tm.hp * it.use.pct / 100)); res = `HP +${t.hp - b}`; }
    else if (it.use.type === 'mp_pct') { const b = t.mp; t.mp = Math.min(tm.mp, t.mp + Math.round(tm.mp * it.use.pct / 100)); res = `MP +${t.mp - b}`; }
    else if (it.use.type === 'cure') { t.poison = 0; t.hp = Math.min(tm.hp, t.hp + Math.round(tm.hp * 0.1)); res = '해독'; }
    else if (it.use.type === 'revive') { if (t.hp > 0) return this.error(name, '쓰러진 동료에게만 쓸 수 있다.'); t.hp = Math.round(tm.hp * 0.3); res = '부활'; }
    c.items[id]--;
    this.log('loot', `🧪 ${josa(name, '이/가')} ${josa(it.name, '을/를')} 사용 → ${t.name} ${res}`);
    this.broadcastState();
  }

  equip(name, accId) {
    const c = this.char(name);
    if (!c.accessories?.includes(accId)) return;
    c.accessory = accId;
    this.log('system', `💍 ${josa(name, '이/가')} 「${ACCESSORIES[accId].name}」${jo(ACCESSORIES[accId].name, '을/를')} 장착했다.`);
    this.broadcastState();
  }

  // ───────── 던전 ─────────
  enterDungeon(name) {
    if (this.mode !== 'explore') return;
    const f = tileFeatures(this.pos.x, this.pos.y);
    let entry = f.dungeon;
    if (!entry && f.ancient && this.discovered.has(f.ancient[0])) entry = f.ancient;
    if (!entry) return this.error(name, '여기엔 들어갈 던전이 없다.');
    const [key, def] = entry;
    this.mode = 'dungeon';
    this.dungeon = { key, def, step: -1, done: true, chestOpened: false };
    this.log('dungeon', `🕯 ${josa(name, '이/가')} 앞장서 「${def.name}」에 들어섰다. ${def.intro}`);
    this.nextRoom(name);
  }

  dungeonSteps() { return this.dungeon.def.type === 'instance' ? ['combat', 'chest', 'boss'] : ['event', 'combat', 'boss']; }

  nextRoom(name) {
    const D = this.dungeon;
    if (!D || this.mode !== 'dungeon') return;
    if (!D.done) return this.error(name, '아직 이 방을 정리하지 못했다!');
    D.step++;
    D.done = false;
    const type = this.dungeonSteps()[D.step];
    const b = BIOMES[D.def.biome];
    const n = Math.max(1, this.members.size);
    this.log('dungeon', `🚪 [${D.step + 1}/3] ${D.def.rooms[D.step]}`);
    if (type === 'combat') {
      const ancient = D.def.type === 'ancient';
      const count = ancient ? 3 : Math.min(3, 1 + Math.ceil(n / 2));
      const pack = this.randomPack(D.def.biome, count, ancient ? 1 : 0).map((m) => ({ ...m, level: m.level }));
      return this.startCombat(pack, { kind: 'dungeon', canFlee: true, title: D.def.name, biomeKey: D.def.biome });
    }
    if (type === 'boss') {
      const boss = this.makeBoss(D.def.boss, b.lv[1]);
      this.log('danger', `⚠ ${BOSSES[D.def.boss].intro}`);
      return this.startCombat([boss], { kind: D.def.type, canFlee: false, title: `${D.def.name} — ${boss.name}`, biomeKey: D.def.biome, boss: true });
    }
    D.done = true; // chest / event 방은 바로 통과 가능
    if (type === 'chest') this.log('event', '📦 상자가 있다. [상자 열기] 또는 /행동으로 조사해보자.');
    else this.log('event', '🔮 기묘한 방이다. /행동으로 주변을 살펴보거나 [다음 방]으로 나아가자.');
    this.broadcastState();
  }

  afterDungeonCombat() {
    const D = this.dungeon;
    D.done = true;
    const type = this.dungeonSteps()[D.step];
    if (type === 'boss') {
      this.log('dungeon', `🏁 「${D.def.name}」 클리어!`);
      const clearKey = D.def.type + ':' + D.key;
      this.grantAccessory(D.def.boss, clearKey);
      this.dungeon = null;
      this.mode = 'explore';
    } else {
      this.mode = 'dungeon';
      this.log('dungeon', '➡ 방을 정리했다. [다음 방]으로 나아가자.');
    }
    this.broadcastState();
  }

  openChest(name) {
    const D = this.dungeon;
    if (!D || this.dungeonSteps()[D.step] !== 'chest' || D.chestOpened) return;
    D.chestOpened = true;
    const b = BIOMES[D.def.biome];
    if (chance(20)) {
      for (const c of this.partyChars()) { const n = Math.round(maxStats(c).hp * 0.1); c.hp = Math.max(1, c.hp - n); }
      this.log('danger', `💥 ${josa(name, '이/가')} 상자를 열자 독침이 튀어나왔다! 파티 전원 HP -10%`);
    } else {
      const g = b.lv[1] * 10 + randInt(0, 20);
      for (const c of this.partyChars()) c.gold += g;
      const who = pick(this.partyChars()); const id = pick(b.loot);
      addItem(who, id);
      this.log('loot', `📦 상자 안에서 금화가 쏟아진다! 전원 골드 +${g}, ${ITEMS[id].name} → ${who.name}`);
    }
    this.broadcastState();
  }

  leaveDungeon(name) {
    if (this.mode !== 'dungeon') return;
    this.log('system', `🚪 ${josa(name, '이/가')} 철수를 외쳤다. 던전 밖으로 나왔다. (진행 초기화)`);
    this.dungeon = null;
    this.mode = 'explore';
    this.broadcastState();
  }

  // ───────── 스킬 선택 ─────────
  async queueSkillChoice(char, level) {
    char.pendingChoices ||= [];
    const slot = { level, loading: true, candidates: [] };
    char.pendingChoices.push(slot);
    const cands = await generateSkills({
      noAI: !this.takeAiToken(), name: char.name, cls: char.cls, level, log: char.actionLog || [], biome: this.biome(),
    });
    slot.candidates = cands.map((s) => (s.kind === 'passive' ? buildPassiveSkill(s, char.cls, level) : buildActiveSkill(s, char.cls, level)));
    slot.loading = false;
    this.send(char.name, { t: 'toast', msg: `📘 Lv${level} 새 스킬 후보가 도착했다! 하나를 골라주세요.` });
    this.broadcastState();
  }

  chooseSkill(name, idx, replaceId) {
    const c = this.char(name);
    const slot = c.pendingChoices?.[0];
    if (!slot || slot.loading) return;
    if (idx === -1) {
      c.pendingChoices.shift();
      this.log('system', `${josa(name, '은/는')} 이번 스킬을 건너뛰었다.`);
      return this.broadcastState();
    }
    const sk = slot.candidates[idx];
    if (!sk) return;
    const list = sk.kind === 'passive' ? (c.passives ||= []) : (c.skills ||= []);
    const cap = sk.kind === 'passive' ? CONFIG.passiveSlots : CONFIG.activeSlots;
    if (list.length >= cap) {
      const i = list.findIndex((s) => s.id === replaceId);
      if (i < 0) return this.error(name, '슬롯이 가득 찼다. 교체할 스킬을 골라주세요.');
      const old = list[i];
      list[i] = sk;
      this.log('levelup', `📘 ${josa(name, '이/가')} [${old.name}] 대신 [${sk.name}]${jo(sk.name, '을/를')} 익혔다!`);
    } else {
      list.push(sk);
      this.log('levelup', `📘 ${josa(name, '이/가')} 새 ${sk.kind === 'passive' ? '패시브' : '스킬'} [${sk.name}]${jo(sk.name, '을/를')} 익혔다! — ${describeEffects(sk.effects, CLASSES[c.cls].primary)}`);
    }
    c.pendingChoices.shift();
    if (sk.kind === 'passive') { const ms = maxStats(c); c.hp = Math.min(c.hp, ms.hp); c.mp = Math.min(c.mp, ms.mp); }
    this.broadcastState();
  }

  // ───────── 상태 전송 ─────────
  state(name) {
    const c = this.char(name);
    const P = CLASSES[c.cls].primary;
    const ms = maxStats(c);
    const b = this.biome();
    const f = tileFeatures(this.pos.x, this.pos.y);
    const skillView = (s) => ({
      id: s.id, name: s.name, desc: s.desc, kind: s.kind || 'active', mp: s.mp, cd: s.cd, element: s.element, base: !!s.base,
      detail: describeEffects(s.effects, P), target: s.kind === 'passive' ? 'none' : skillSelectTarget(s),
    });
    const slot = c.pendingChoices?.[0];
    const markers = [];
    for (const [k, n] of Object.entries(NPCS)) if (this.visited.has(`${n.x},${n.y}`)) markers.push({ x: n.x, y: n.y, type: 'npc', name: n.name });
    for (const [k, d] of Object.entries(DUNGEONS)) if (this.visited.has(`${d.x},${d.y}`)) markers.push({ x: d.x, y: d.y, type: 'dungeon', name: d.name });
    for (const [k, d] of Object.entries(ANCIENTS)) if (this.discovered.has(k)) markers.push({ x: d.x, y: d.y, type: 'ancient', name: d.name });

    return {
      t: 'state',
      me: {
        name: c.name, cls: c.cls, clsName: CLASSES[c.cls].name, role: CLASSES[c.cls].role, level: c.level,
        xp: c.xp, xpNext: xpToNext(c.level), gold: c.gold, hp: c.hp, mp: c.mp,
        stats: Object.fromEntries(Object.entries(ms).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, Math.round(v * 10) / 10])),
        items: Object.entries(c.items).filter(([, n]) => n > 0).map(([id, n]) => ({ id, count: n, name: ITEMS[id].name, desc: ITEMS[id].desc, usable: !!ITEMS[id].use, target: ITEMS[id].use?.target })),
        skills: allSkills(c).map(skillView),
        passives: (c.passives || []).map(skillView),
        accessory: c.accessory ? { id: c.accessory, ...ACCESSORIES[c.accessory] } : null,
        accessories: (c.accessories || []).map((id) => ({ id, ...ACCESSORIES[id] })),
        poison: c.poison, nextBuff: !!c.nextBuff,
        pending: slot ? {
          level: slot.level, loading: slot.loading, remaining: c.pendingChoices.length,
          candidates: slot.candidates.map(skillView),
          activeFull: (c.skills || []).length >= CONFIG.activeSlots,
          passiveFull: (c.passives || []).length >= CONFIG.passiveSlots,
          replaceActive: (c.skills || []).map(skillView), replacePassive: (c.passives || []).map(skillView),
        } : null,
        exploreReadyAt: (this.exploreAt[name] || 0) + CONFIG.exploreCooldownMs,
      },
      party: this.partyChars().map((p) => {
        const pm = maxStats(p);
        return { name: p.name, clsName: CLASSES[p.cls].name, cls: p.cls, level: p.level, hp: p.hp, maxHp: pm.hp, mp: p.mp, maxMp: pm.mp, poison: p.poison > 0, choosing: !!p.pendingChoices?.length };
      }),
      room: { code: this.code, ai: aiStatus() },
      world: {
        x: this.pos.x, y: this.pos.y, biomeKey: this.biomeKey(), biome: b.name, lv: b.lv || null, desc: b.desc,
        weather: this.weather, weatherIcon: WEATHER[this.weather].icon, temp: this.temp, night: this.night,
        map: MAP.map((row, y) => [...row].map((ch, x) => (this.visited.has(`${x},${y}`) ? ch : '?')).join('')),
        markers,
        tile: {
          village: !!b.safe,
          npc: f.npc ? f.npc[1].name : null,
          dungeon: f.dungeon ? f.dungeon[1].name : f.ancient && this.discovered.has(f.ancient[0]) ? f.ancient[1].name : null,
        },
      },
      mode: this.mode,
      combat: this.combat ? this.combat.view(name) : null,
      dungeon: this.dungeon ? {
        name: this.dungeon.def.name, step: this.dungeon.step + 1, total: 3, type: this.dungeonSteps()[this.dungeon.step],
        done: this.dungeon.done, chestOpened: this.dungeon.chestOpened, ancient: this.dungeon.def.type === 'ancient',
      } : null,
      shop: this.shopList(),
    };
  }
}
