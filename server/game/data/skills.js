// 수치는 docs/밸런싱.md 와 1:1 대응. 바꿀 때는 문서도 같이 고칠 것.

// 런타임 효과 타입: dmg, heal, shield, stun, dot, buff, debuff, taunt, revive
// target: enemy | enemies | ally | allies | self | downed
export const BASE_SKILLS = {
  taunt: { name: '도발', desc: '적의 시선을 끌어 2턴간 자신만 공격하게 만든다.', mp: 4, cd: 3, element: '물리',
    effects: [{ type: 'taunt', turns: 2, target: 'self' }, { type: 'buff', stats: ['def'], pct: 30, turns: 2, target: 'self' }] },
  shield_up: { name: '방패 올리기', desc: '아군 하나를 방패로 감싼다.', mp: 5, cd: 2, element: '물리',
    effects: [{ type: 'shield', stat: 'def', mult: 1.5, flat: 10, target: 'ally' }] },
  smash: { name: '강타', desc: '온 힘을 실은 일격.', mp: 4, cd: 2, element: '물리',
    effects: [{ type: 'dmg', mult: 1.7, target: 'enemy' }] },
  warcry: { name: '전투의 함성', desc: '함성으로 파티의 투지를 끌어올린다.', mp: 6, cd: 4, element: '물리',
    effects: [{ type: 'buff', stats: ['atk', 'mag'], pct: 20, turns: 3, target: 'allies' }] },
  vital: { name: '급소 찌르기', desc: '급소를 노린 날카로운 찌르기.', mp: 4, cd: 2, element: '물리',
    effects: [{ type: 'dmg', mult: 1.5, critBonus: 30, target: 'enemy' }] },
  shadow: { name: '그림자 숨기', desc: '그림자 속으로 몸을 감춘다.', mp: 5, cd: 4, element: '암흑',
    effects: [{ type: 'buff', stats: ['eva'], pct: 40, turns: 2, target: 'self' }] },
  aimed: { name: '조준 사격', desc: '숨을 멈추고 정확히 쏜다. 반드시 명중.', mp: 5, cd: 2, element: '물리',
    effects: [{ type: 'dmg', mult: 1.8, sureHit: true, target: 'enemy' }] },
  volley: { name: '연발 화살', desc: '화살비를 쏟아붓는다.', mp: 6, cd: 3, element: '물리',
    effects: [{ type: 'dmg', mult: 0.7, target: 'enemies' }] },
  heal_light: { name: '치유의 빛', desc: '따스한 빛으로 상처를 감싼다.', mp: 6, cd: 1, element: '신성',
    effects: [{ type: 'heal', mult: 1.6, flat: 8, target: 'ally' }] },
  blessing: { name: '축복', desc: '파티 전체에 신의 가호를 내린다.', mp: 10, cd: 4, element: '신성',
    effects: [{ type: 'buff', stats: ['def', 'res'], pct: 20, turns: 3, target: 'allies' }, { type: 'heal', mult: 0.5, flat: 0, target: 'allies' }] },
  revive: { name: '부활', desc: '쓰러진 동료를 일으켜 세운다.', mp: 15, cd: 5, element: '신성',
    effects: [{ type: 'revive', pct: 30, target: 'downed' }] },
  fireball: { name: '화염구', desc: '폭발하는 불덩이를 던진다.', mp: 8, cd: 2, element: '화염',
    effects: [{ type: 'dmg', mult: 1.0, target: 'enemies' }] },
  ice_lance: { name: '얼음 창', desc: '날카로운 얼음 창으로 꿰뚫는다.', mp: 7, cd: 2, element: '냉기',
    effects: [{ type: 'dmg', mult: 1.8, target: 'enemy' }, { type: 'stun', chance: 30, target: 'enemy' }] },
};

// ───────── AI 스킬 예산 (밸런싱.md 5.2) ─────────
export const SKILL_BUDGET = {
  active: (lv) => 90 + 15 * lv,
  passive: (lv) => 10 + 2 * lv,
  cooldowns: { 짧음: { cd: 1, mult: 0.7 }, 보통: { cd: 3, mult: 1.0 }, 긺: { cd: 5, mult: 1.4 } },
  aoeSecondaryMult: 2, // 전체 대상 스킬의 기절·지속피해·디버프는 비용 2배
  favoredMult: 0.8,
  unfavoredMult: 1.5,
  // cost = 값 1단위당 포인트, cap = 상한
  activeEffects: {
    dmg_single: { cat: 'dmg_single', cost: 70, cap: 3.0, unit: 'mult' },
    dmg_all: { cat: 'dmg_all', cost: 110, cap: 1.8, unit: 'mult' },
    heal_single: { cat: 'heal', cost: 60, cap: 2.5, unit: 'mult' },
    heal_all: { cat: 'heal', cost: 100, cap: 1.4, unit: 'mult' },
    shield: { cat: 'shield', cost: 50, cap: 3.0, unit: 'mult' },
    stun: { cat: 'stun', cost: 2, cap: 60, unit: 'pct' },
    dot: { cat: 'dot', cost: 180, cap: 0.6, unit: 'mult' },
    buff_offense: { cat: 'buff', cost: 2.5, cap: 40, unit: 'pct' },
    buff_defense: { cat: 'buff', cost: 2.5, cap: 40, unit: 'pct' },
    debuff_offense: { cat: 'debuff', cost: 2, cap: 40, unit: 'pct' },
    debuff_defense: { cat: 'debuff', cost: 2, cap: 40, unit: 'pct' },
    taunt: { cat: 'taunt', fixed: 30 },
  },
  passiveEffects: {
    hp: { cost: 1, cap: 30 }, atk: { cost: 1, cap: 30 }, mag: { cost: 1, cap: 30 },
    def: { cost: 1, cap: 30 }, res: { cost: 1, cap: 30 }, spd: { cost: 1, cap: 30 },
    crit: { cost: 2, cap: 15 }, eva: { cost: 2, cap: 15 },
    elem: { cost: 0.5, cap: 40 },
    regen: { cost: 5, cap: 5 },
    first_turn: { cost: 0.4, cap: 50 },
    check: { cost: 6, cap: 3 },
  },
};
