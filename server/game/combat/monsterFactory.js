// 몬스터·보스 생성 (밸런싱.md 8): 레벨·파티 인원·밤 보정으로 수치를 계산한다
import { CONFIG, BIOMES, MONSTERS, BOSSES, BOSS_MODS, MONSTER_FORMULA } from '../data/index.js';
import { randInt, pick, clamp } from '../util/random.js';

const nightMult = (room) => (room.night ? 1 + CONFIG.nightMonsterBonus / 100 : 1);
const partySize = (room) => Math.max(1, room.members.size);

export function makeMonster(room, key, level, idx) {
  const m = MONSTERS[key];
  const hp = Math.round(MONSTER_FORMULA.hp(level) * m.hp * MONSTER_FORMULA.partyHp(partySize(room)));
  const atk = MONSTER_FORMULA.atk(level) * m.atk * nightMult(room);
  const def = MONSTER_FORMULA.def(level) * m.def;
  return {
    id: 'e' + idx, key, name: m.name, level, elem: m.elem, skills: m.skills, isBoss: false,
    maxHp: hp, hp, atk, mag: atk, def, res: def, spd: MONSTER_FORMULA.spd(level) * m.spd, crit: 5, eva: 3,
    xp: Math.round(MONSTER_FORMULA.xp(level)), gold: Math.round(MONSTER_FORMULA.gold(level)),
    buffs: [], shield: 0, stunned: 0, dots: [], taunt: 0,
  };
}

export function makeBoss(room, bossKey, baseLevel) {
  const B = BOSSES[bossKey];
  const mod = BOSS_MODS[B.kind];
  const L = baseLevel + mod.lvl;
  const hp = Math.round(MONSTER_FORMULA.hp(L) * mod.hp * MONSTER_FORMULA.bossPartyHp(partySize(room)));
  const atk = MONSTER_FORMULA.atk(L) * mod.atk * nightMult(room);
  const def = MONSTER_FORMULA.def(L) * mod.def;
  return {
    id: 'e1', key: bossKey, name: B.name, level: L, elem: B.elem, skills: B.skills, isBoss: true,
    maxHp: hp, hp, atk, mag: atk, def, res: def, spd: MONSTER_FORMULA.spd(L), crit: 8, eva: 3,
    xp: Math.round(MONSTER_FORMULA.xp(L) * mod.xp), gold: Math.round(MONSTER_FORMULA.gold(L) * mod.gold),
    buffs: [], shield: 0, stunned: 0, dots: [], taunt: 0,
  };
}

// 몬스터 레벨 = 파티 평균 레벨 ±1 (바이옴 범위 안). 던전은 바이옴 최대 레벨 + 보정
export function randomPack(room, biomeKey, count, lvlBonus = null) {
  const b = BIOMES[biomeKey];
  const party = room.partyChars();
  const avg = Math.round(party.reduce((s, c) => s + c.level, 0) / Math.max(1, party.length));
  const lvl = () => (lvlBonus === null ? clamp(avg + randInt(-1, 1), b.lv[0], b.lv[1]) : b.lv[1] + lvlBonus);
  return Array.from({ length: count }, (_, i) => makeMonster(room, pick(b.monsters), lvl(), i + 1));
}
