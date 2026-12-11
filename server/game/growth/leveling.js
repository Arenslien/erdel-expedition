// 경험치와 레벨 업
import { CONFIG } from '../data/index.js';
import { maxStats } from '../character/character.js';

export function xpToNext(level) {
  return level >= CONFIG.maxLevel ? Infinity : CONFIG.xpTable[level];
}

// 경험치 획득 → 오른 레벨 목록 반환
export function gainXp(char, amount) {
  const ups = [];
  if (char.level >= CONFIG.maxLevel) return ups;
  char.xp += amount;
  while (char.level < CONFIG.maxLevel && char.xp >= xpToNext(char.level)) {
    char.xp -= xpToNext(char.level);
    char.level++;
    ups.push(char.level);
  }
  if (char.level >= CONFIG.maxLevel) char.xp = 0;
  if (ups.length) { const m = maxStats(char); char.hp = m.hp; char.mp = m.mp; }
  return ups;
}
