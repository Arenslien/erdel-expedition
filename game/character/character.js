// 캐릭터 생성·최대 스탯·스킬 목록·소지품
import { CONFIG, CLASSES, BASE_SKILLS, ACCESSORIES, ITEMS } from '../data/index.js';

export function validName(name) {
  if (typeof name !== 'string') return false;
  const chars = [...name];
  return chars.length === 2 && !/[\s/\\<>"'`]/.test(name);
}

// ───────── 캐릭터 ─────────
export function newChar(name, cls) {
  const c = {
    name, cls, level: 1, xp: 0, gold: CONFIG.startGold,
    items: { ...CONFIG.startItems },
    skills: [],          // AI 생성 액티브
    passives: [],        // AI 생성 패시브
    accessory: null,
    actionLog: [],
    cleared: [],
    discovered: [],
    pendingChoice: null,
    poison: 0,
    hp: 0, mp: 0,
    createdAt: Date.now(),
  };
  const m = maxStats(c);
  c.hp = m.hp; c.mp = m.mp;
  return c;
}

function collectEffects(char) {
  const list = [];
  for (const p of char.passives || []) list.push(...p.effects);
  if (char.accessory && ACCESSORIES[char.accessory]) list.push(...ACCESSORIES[char.accessory].effects);
  return list;
}

export function maxStats(char) {
  const cls = CLASSES[char.cls];
  const L = char.level - 1;
  const s = {};
  for (const k of ['hp', 'mp', 'atk', 'mag', 'def', 'res', 'spd']) s[k] = cls.base[k] + (cls.growth[k] || 0) * L;
  s.crit = cls.base.crit; s.eva = cls.base.eva;
  const pct = { hp: 0, mp: 0, atk: 0, mag: 0, def: 0, res: 0, spd: 0 };
  s.elem = {}; s.regen = 0; s.firstTurn = 0; s.check = 0;
  for (const e of collectEffects(char)) {
    if (e.type === 'stat') {
      if (e.stat === 'all') for (const k in pct) pct[k] += e.pct;
      else pct[e.stat] = (pct[e.stat] || 0) + e.pct;
    } else if (e.type === 'crit') s.crit += e.pts;
    else if (e.type === 'eva') s.eva += e.pts;
    else if (e.type === 'elem') s.elem[e.element] = (s.elem[e.element] || 0) + e.pct;
    else if (e.type === 'regen') s.regen += e.pct;
    else if (e.type === 'first_turn') s.firstTurn += e.pct;
    else if (e.type === 'check') s.check += e.bonus;
  }
  for (const k in pct) s[k] = s[k] * (1 + pct[k] / 100);
  s.hp = Math.round(s.hp); s.mp = Math.round(s.mp);
  return s;
}

export function allSkills(char) {
  const base = CLASSES[char.cls].skills.map((id) => ({ id, ...BASE_SKILLS[id], base: true }));
  return [...base, ...(char.skills || [])];
}

export function hasPassiveItem(char, kind) {
  return Object.entries(char.items || {}).some(([id, n]) => n > 0 && ITEMS[id]?.passive === kind);
}

export function addItem(char, id, n = 1) {
  char.items[id] = (char.items[id] || 0) + n;
}
