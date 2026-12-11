// 탐험 행동 (/이름 행동, 전투 밖): d20 판정 → AI/규칙이 결과 종류와 묘사 선택 → 결과 적용
import { CONFIG, ITEMS } from '../data/index.js';
import { randInt, pick, d20 } from '../util/random.js';
import { maxStats, addItem } from '../character/character.js';
import { judgeExplore } from '../ai.js';
import { tileFeatures } from '../world/tile.js';

const OUTCOME_KO = { hp_cost: '체력', mp_cost: '마나', trap: '함정' };

export class ExploreService {
  constructor(room) {
    this.room = room;
    this.lastActAt = {}; // 닉네임 → 마지막 탐험 행동 시각
  }

  readyAt(name) {
    return (this.lastActAt[name] || 0) + CONFIG.exploreCooldownMs;
  }

  async act(name, text) {
    const room = this.room;
    const char = room.char(name);
    const now = Date.now();
    const wait = this.readyAt(name) - now;
    if (wait > 0) return room.error(name, `숨 좀 고르고… ${Math.ceil(wait / 1000)}초 뒤에 다시 행동할 수 있어요. (채팅은 자유!)`);
    this.lastActAt[name] = now;

    const ms = maxStats(char);
    const roll = d20();
    const total = roll + ms.check;
    const tier = roll === 1 ? '대실패' : total >= 20 ? '대성공' : total >= 15 ? '성공' : total >= 8 ? '보통' : '약함';
    const { x, y } = room.pos;
    const f = tileFeatures(x, y);
    const inDungeon = room.mode === 'dungeon';
    const b = room.biome();
    const secretHere = !inDungeon && f.ancient && !room.discovered.has(f.ancient[0]);
    const place = inDungeon ? `${room.dungeon.def.name} — ${room.dungeon.def.rooms[room.dungeon.step]}` : b.name;

    const r = await judgeExplore({
      noAI: !room.takeAiToken(),
      name, cls: char.cls, text, roll: total, tier, biome: b, weather: room.weather, temp: room.temp, night: room.night,
      npc: !inDungeon && f.npc ? f.npc[1] : null, secretHere, clue: secretHere ? f.ancient[1].clue : null,
      place, noMonster: inDungeon || b.safe,
    });
    if (!room.members.has(name)) return;
    // 기다리는 사이 상황이 바뀌었으면 몬스터 결과는 무시
    let outcome = r.outcome;
    if (outcome === 'monster' && room.mode !== 'explore') outcome = 'nothing';
    if (outcome === 'secret' && !secretHere) outcome = 'nothing';

    const res = this.applyOutcome(outcome, { char, ms, total, b, f });
    room.log('ai', r.narration, { name, roll, total, tier, result: res, ai: r.ai });
    if (outcome === 'monster') { room.encounters.startEncounter(); return; }
    room.broadcastState();
  }

  // 결과 종류에 맞게 캐릭터·파티에 반영하고, 결과 문장을 돌려준다
  applyOutcome(outcome, { char, ms, total, b, f }) {
    const room = this.room;
    const lvl = b.lv ? b.lv[1] : 1;
    switch (outcome) {
      case 'hp_cost': case 'trap': {
        let pct = outcome === 'trap' ? randInt(8, 15) : randInt(3, 8);
        if (outcome === 'trap' && total >= 14) pct = Math.ceil(pct / 2);
        const n = Math.max(1, Math.round(ms.hp * pct / 100));
        char.hp = Math.max(1, char.hp - n);
        return `${OUTCOME_KO[outcome]} HP -${n}`;
      }
      case 'mp_cost': {
        const n = Math.max(1, Math.round(ms.mp * randInt(5, 10) / 100));
        char.mp = Math.max(0, char.mp - n);
        return `MP -${n}`;
      }
      case 'item': {
        const id = pick(b.loot || ['potion']);
        addItem(char, id);
        return `${ITEMS[id].name} 획득!`;
      }
      case 'gold': { const g = lvl * randInt(2, 5); char.gold += g; return `골드 +${g}`; }
      case 'buff': char.nextBuff = true; return '다음 전투 공격 +10%';
      case 'secret': {
        const [key, def] = f.ancient;
        room.discovered.add(key);
        for (const c of room.partyChars()) { c.discovered ||= []; if (!c.discovered.includes(key)) c.discovered.push(key); }
        return `🗿 고대 던전 「${def.name}」 발견! [던전 입장] 가능`;
      }
      default: return '';
    }
  }
}
