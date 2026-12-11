// 수치는 docs/밸런싱.md 와 1:1 대응. 바꿀 때는 문서도 같이 고칠 것.

// ───────── 직업 ─────────
export const CLASSES = {
  knight: {
    name: '기사', role: '탱커', primary: 'atk', basicElement: '물리', basicName: '검격',
    base: { hp: 70, mp: 20, atk: 9, mag: 3, def: 10, res: 6, spd: 6, crit: 5, eva: 3 },
    growth: { hp: 12, mp: 3, atk: 2, mag: 1, def: 2.5, res: 1.5, spd: 0.5 },
    skills: ['taunt', 'shield_up'],
    favored: ['taunt', 'shield', 'buff'], unfavored: ['dmg_all'],
  },
  warrior: {
    name: '전사', role: '근딜', primary: 'atk', basicElement: '물리', basicName: '베기',
    base: { hp: 60, mp: 15, atk: 13, mag: 2, def: 7, res: 4, spd: 8, crit: 8, eva: 5 },
    growth: { hp: 10, mp: 2, atk: 3, mag: 0.5, def: 1.5, res: 1, spd: 0.5 },
    skills: ['smash', 'warcry'],
    favored: ['dmg_single', 'buff'], unfavored: ['heal'],
  },
  rogue: {
    name: '도적', role: '암살자', primary: 'atk', basicElement: '물리', basicName: '단검',
    base: { hp: 45, mp: 20, atk: 12, mag: 3, def: 4, res: 4, spd: 13, crit: 20, eva: 15 },
    growth: { hp: 7, mp: 3, atk: 3, mag: 0.5, def: 1, res: 1, spd: 1 },
    skills: ['vital', 'shadow'],
    favored: ['dmg_single', 'dot', 'debuff'], unfavored: ['heal', 'dmg_all'],
  },
  archer: {
    name: '궁수', role: '원딜', primary: 'atk', basicElement: '물리', basicName: '화살',
    base: { hp: 48, mp: 22, atk: 12, mag: 4, def: 5, res: 5, spd: 12, crit: 12, eva: 10 },
    growth: { hp: 8, mp: 3, atk: 2.5, mag: 1, def: 1, res: 1, spd: 1 },
    skills: ['aimed', 'volley'],
    favored: ['dmg_single', 'stun'], unfavored: ['heal'],
  },
  priest: {
    name: '사제', role: '힐러', primary: 'mag', basicElement: '신성', basicName: '성광',
    base: { hp: 50, mp: 40, atk: 6, mag: 11, def: 5, res: 9, spd: 8, crit: 5, eva: 5 },
    growth: { hp: 8, mp: 6, atk: 1, mag: 2.5, def: 1, res: 2, spd: 0.5 },
    skills: ['heal_light', 'blessing', 'revive'],
    favored: ['heal', 'shield', 'buff'], unfavored: ['dmg_single', 'dmg_all'],
  },
  mage: {
    name: '마법사', role: '원딜', primary: 'mag', basicElement: '번개', basicName: '마력탄',
    base: { hp: 40, mp: 45, atk: 4, mag: 14, def: 3, res: 8, spd: 9, crit: 8, eva: 5 },
    growth: { hp: 6, mp: 7, atk: 0.5, mag: 3.5, def: 0.5, res: 2, spd: 0.5 },
    skills: ['fireball', 'ice_lance'],
    favored: ['dmg_all', 'dot', 'debuff'], unfavored: ['heal', 'taunt'],
  },
};
