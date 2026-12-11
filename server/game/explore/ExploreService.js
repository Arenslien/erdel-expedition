// 탐험 행동 (/이름 행동, 전투 밖): d20 판정 → AI/규칙이 결과 종류와 묘사 선택 → 결과 목록(outcomes/)에서 적용
import { CONFIG } from '../data/index.js';
import { d20 } from '../util/random.js';
import { maxStats } from '../character/character.js';
import { judgeExplore } from '../ai.js';
import { tileFeatures } from '../world/tile.js';
import { OUTCOMES } from './outcomes/index.js';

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

    const ctx = { char, ms, total, b, f, secretHere };
    const outcome = this.resolveOutcome(r.outcome, ctx);
    const res = outcome.apply(room, ctx);
    room.log('ai', r.narration, { name, roll, total, tier, result: res, ai: r.ai });
    if (outcome.after) return outcome.after(room);
    room.broadcastState();
  }

  // 판정을 기다리는 사이 상황이 바뀌어 일어날 수 없게 된 결과는 '별일 없음'으로
  resolveOutcome(key, ctx) {
    const outcome = OUTCOMES[key];
    if (!outcome || (outcome.allowed && !outcome.allowed(this.room, ctx))) return OUTCOMES.nothing;
    return outcome;
  }
}
