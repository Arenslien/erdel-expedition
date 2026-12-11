// 모든 수치는 docs/밸런싱.md 와 1:1 대응. 수치를 바꿀 때는 문서도 같이 고칠 것.

export const CONFIG = {
  turnSeconds: 15,
  typingBonusSeconds: 5,
  maxParty: 4,
  moveCooldownMs: 700,
  exploreCooldownMs: 10000,
  roomAiPerMinute: 12,
  aiTimeoutMs: 6000,
  weatherEvery: 6,
  dayNightEvery: 8,
  nightEncounterBonus: 10,
  nightMonsterBonus: 10,
  nightTempDrop: 8,
  desertNightTempDrop: 20,
  moveRegenPct: 2,
  heatThreshold: 35,
  heatPct: 3,
  coldThreshold: -10,
  coldMovePct: 3,
  coldTurnPct: 2,
  swampPoisonChance: 15,
  poisonMoves: 3,
  poisonPct: 4,
  fieldBossChance: 6,
  fieldBossCooldownMs: 10 * 60 * 1000,
  dropChance: 25,
  wipeGoldLossPct: 10,
  reviveAfterWinPct: 20,
  turnMpRegenPct: 4,
  defendMpPct: 5,
  maxLevel: 10,
  xpTable: [0, 30, 60, 100, 150, 210, 280, 360, 450, 550], // xpTable[L] = L -> L+1
  startGold: 50,
  startItems: { potion: 2 },
  activeSlots: 4,
  passiveSlots: 3,
  baseHit: 95,
  minHit: 30,
  critMult: 1.6,
  monsterSkillChance: 30,
  bossSkillChance: 45,
};

export const ELEMENTS = ['물리', '화염', '냉기', '번개', '신성', '암흑', '자연'];

export const WEATHER = {
  맑음: { icon: '☀', elem: { 화염: 10 }, hit: 0 },
  흐림: { icon: '☁', elem: {}, hit: 0 },
  비: { icon: '🌧', elem: { 화염: -20, 번개: 20 }, hit: 0 },
  안개: { icon: '🌫', elem: {}, hit: -10 },
  습함: { icon: '💧', elem: { 자연: 15 }, hit: 0 },
  모래폭풍: { icon: '🌪', elem: { 물리: -10 }, hit: -15 },
  눈: { icon: '❄', elem: { 냉기: 15, 화염: -10 }, hit: 0 },
  눈보라: { icon: '🌨', elem: { 냉기: 25, 화염: -20 }, hit: -10 },
};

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

// ───────── 아이템 ─────────
export const ITEMS = {
  potion: { name: '회복 물약', price: 25, desc: 'HP 40% 회복', use: { type: 'heal_pct', pct: 40, target: 'ally' } },
  ether: { name: '마나 물약', price: 25, desc: 'MP 40% 회복', use: { type: 'mp_pct', pct: 40, target: 'ally' } },
  antidote: { name: '해독초', price: 10, desc: '중독 해제 + HP 10% 회복', use: { type: 'cure', pct: 10, target: 'ally' } },
  feather: { name: '부활 깃털', price: 120, desc: '쓰러진 아군을 HP 30%로 부활', use: { type: 'revive', pct: 30, target: 'downed' } },
  torch: { name: '횃불', price: 40, desc: '보유 시 밤 조우율 보너스 무효', passive: 'torch' },
  waterskin: { name: '물주머니', price: 60, desc: '보유 시 폭염 피해 무효', passive: 'heat' },
  furcloak: { name: '털망토', price: 80, desc: '보유 시 혹한 피해 무효', passive: 'cold' },
};
export const VILLAGE_SHOP = ['potion', 'ether', 'antidote', 'feather', 'torch', 'waterskin', 'furcloak'];

// ───────── 장신구 ─────────
export const ACCESSORIES = {
  bark_horn: { name: '바르크의 뿔', desc: 'ATK +8%', effects: [{ type: 'stat', stat: 'atk', pct: 8 }] },
  straw_charm: { name: '낡은 밀짚 부적', desc: 'HP +10%', effects: [{ type: 'stat', stat: 'hp', pct: 10 }] },
  dolmen_stone: { name: '고인돌 문양석', desc: '전 스탯 +5%', effects: [{ type: 'stat', stat: 'all', pct: 5 }] },
  guardian_ring: { name: '수호자의 나이테', desc: 'DEF +10%', effects: [{ type: 'stat', stat: 'def', pct: 10 }] },
  web_cloak: { name: '거미줄 망토', desc: 'EVA +5%p', effects: [{ type: 'eva', pts: 5 }] },
  elf_leaf: { name: '엘프의 잎사귀', desc: '턴 시작 HP 3% 회복', effects: [{ type: 'regen', pct: 3 }] },
  witch_charm: { name: '마녀의 부적', desc: 'MAG +10%', effects: [{ type: 'stat', stat: 'mag', pct: 10 }] },
  rosary: { name: '수도원장의 묵주', desc: 'RES +12%', effects: [{ type: 'stat', stat: 'res', pct: 12 }] },
  deep_crown: { name: '물밑 왕관', desc: 'RES +15%, MP +15%', effects: [{ type: 'stat', stat: 'res', pct: 15 }, { type: 'stat', stat: 'mp', pct: 15 }] },
  worm_scale: { name: '샤이훌의 비늘', desc: 'DEF +10%', effects: [{ type: 'stat', stat: 'def', pct: 10 }] },
  sun_eye: { name: '태양 사제의 눈', desc: 'CRIT +6%p', effects: [{ type: 'crit', pts: 6 }] },
  sun_ring: { name: '태양 왕의 반지', desc: 'ATK·MAG +10%', effects: [{ type: 'stat', stat: 'atk', pct: 10 }, { type: 'stat', stat: 'mag', pct: 10 }] },
  giant_heart: { name: '이므르의 심장', desc: 'HP +15%', effects: [{ type: 'stat', stat: 'hp', pct: 15 }] },
  ice_crown: { name: '얼음 왕관', desc: 'MAG +12%', effects: [{ type: 'stat', stat: 'mag', pct: 12 }] },
  dragon_scale: { name: '용의 비늘', desc: '전 스탯 +8%', effects: [{ type: 'stat', stat: 'all', pct: 8 }] },
};

// ───────── 몬스터 (밸런싱.md 8) ─────────
export const MONSTER_FORMULA = {
  hp: (L) => 14 + 7 * L,
  atk: (L) => 5 + 2.4 * L,
  def: (L) => 2 + 1.6 * L,
  spd: (L) => 6 + 0.7 * L,
  xp: (L) => 10 + 6 * L,
  gold: (L) => 3 + 3 * L,
  partyHp: (n) => 1 + 0.25 * (n - 1),
  bossPartyHp: (n) => 1 + 0.5 * (n - 1),
};

export const BOSS_MODS = {
  field: { lvl: 0, hp: 4.0, atk: 1.3, def: 1.2, xp: 5, gold: 8 },
  instance: { lvl: 0, hp: 3.5, atk: 1.25, def: 1.2, xp: 5, gold: 8 },
  ancient: { lvl: 2, hp: 4.5, atk: 1.35, def: 1.3, xp: 8, gold: 12 },
};

export const MONSTER_SKILLS = {
  strike: { name: '강타' },
  aoe: { name: '광역 공격' },
  poison: { name: '독' },
  stun: { name: '기절 공격' },
  heal_self: { name: '자가회복' },
  buff: { name: '강화' },
  drain: { name: '흡혈' },
  curse: { name: '저주' },
};

export const MONSTERS = {
  slime: { name: '초원 슬라임', hp: 1.0, atk: 0.8, def: 0.8, spd: 0.7, elem: '자연', skills: ['heal_self'] },
  hornrabbit: { name: '뿔토끼', hp: 0.7, atk: 1.0, def: 0.6, spd: 1.5, elem: '물리', skills: ['strike'] },
  wilddog: { name: '들개', hp: 0.9, atk: 1.1, def: 0.9, spd: 1.2, elem: '물리', skills: ['buff'] },
  mosswolf: { name: '이끼 늑대', hp: 1.0, atk: 1.1, def: 0.9, spd: 1.3, elem: '물리', skills: ['strike'] },
  shroom: { name: '독버섯 정령', hp: 0.8, atk: 0.9, def: 0.8, spd: 0.8, elem: '자연', skills: ['poison'] },
  goblin: { name: '숲 고블린', hp: 0.9, atk: 1.0, def: 1.0, spd: 1.1, elem: '물리', skills: ['buff'] },
  leech: { name: '늪 거머리', hp: 0.9, atk: 0.9, def: 0.8, spd: 0.9, elem: '물리', skills: ['drain'] },
  corpse: { name: '썩은 시체', hp: 1.3, atk: 0.9, def: 1.0, spd: 0.6, elem: '암흑', skills: ['poison'] },
  toad: { name: '독두꺼비', hp: 0.9, atk: 1.0, def: 0.9, spd: 1.0, elem: '자연', skills: ['poison'] },
  scorpion: { name: '모래 전갈', hp: 1.0, atk: 1.0, def: 1.2, spd: 1.0, elem: '자연', skills: ['poison'] },
  lizard: { name: '사막 도마뱀', hp: 0.8, atk: 1.1, def: 0.8, spd: 1.5, elem: '물리', skills: ['strike'] },
  mummy: { name: '미라 병사', hp: 1.3, atk: 1.0, def: 1.0, spd: 0.7, elem: '암흑', skills: ['buff'] },
  frostwolf: { name: '서리 늑대', hp: 1.0, atk: 1.1, def: 0.9, spd: 1.3, elem: '냉기', skills: ['strike'] },
  yeti: { name: '설인', hp: 1.4, atk: 1.1, def: 1.1, spd: 0.7, elem: '물리', skills: ['stun'] },
  icewisp: { name: '얼음 정령', hp: 0.8, atk: 1.0, def: 0.9, spd: 1.0, elem: '냉기', skills: ['aoe'] },
};

export const BOSSES = {
  bark: { name: '광폭한 뿔소 바르크', kind: 'field', elem: '물리', skills: ['strike', 'aoe'], accessory: 'bark_horn', intro: '땅이 울린다. 거대한 뿔소가 콧김을 뿜으며 돌진해 온다!' },
  scarecrow: { name: '풍차지기 허수아비', kind: 'instance', elem: '화염', skills: ['aoe', 'stun'], accessory: 'straw_charm', intro: '불붙은 허수아비가 삐걱이며 고개를 든다.' },
  golem: { name: '고인돌 골렘', kind: 'ancient', elem: '물리', skills: ['stun', 'buff'], accessory: 'dolmen_stone', intro: '돌무더기가 맞물리며 거인의 형상을 이룬다.' },
  treeguard: { name: '고목의 수호자', kind: 'field', elem: '자연', skills: ['aoe', 'heal_self'], accessory: 'guardian_ring', intro: '고목이 뿌리를 뽑으며 일어선다. 숲이 침입자를 거부한다!' },
  spiderqueen: { name: '거미 여왕', kind: 'instance', elem: '자연', skills: ['poison', 'stun'], accessory: 'web_cloak', intro: '천장에서 거대한 그림자가 실을 타고 내려온다.' },
  elfwraith: { name: '타락한 엘프 수호령', kind: 'ancient', elem: '암흑', skills: ['drain', 'aoe'], accessory: 'elf_leaf', intro: '창백한 빛의 엘프가 눈을 뜬다. 그 눈동자는 검게 물들어 있다.' },
  greta: { name: '늪의 마녀 그레타', kind: 'field', elem: '암흑', skills: ['aoe', 'curse'], accessory: 'witch_charm', intro: '킬킬거리는 웃음소리. 늪 위로 마녀가 떠오른다.' },
  abbot: { name: '타락한 수도원장', kind: 'instance', elem: '암흑', skills: ['drain', 'heal_self'], accessory: 'rosary', intro: '물에 잠긴 제단 앞, 수도원장이 기도를 멈추고 돌아본다.' },
  ordu: { name: '물밑 왕 오르두', kind: 'ancient', elem: '냉기', skills: ['aoe', 'stun'], accessory: 'deep_crown', intro: '검은 물이 갈라지며 왕관을 쓴 해골이 일어선다.' },
  shaihul: { name: '모래벌레 샤이훌', kind: 'field', elem: '물리', skills: ['aoe', 'strike'], accessory: 'worm_scale', intro: '발밑의 모래가 꺼진다. 거대한 아가리가 솟구친다!' },
  amon: { name: '태양의 사제 아몬', kind: 'instance', elem: '화염', skills: ['aoe', 'heal_self'], accessory: 'sun_eye', intro: '태양 원반 아래, 사제가 불꽃을 두른 채 노래한다.' },
  nefer: { name: '모래 왕 네페르', kind: 'ancient', elem: '암흑', skills: ['drain', 'aoe', 'stun'], accessory: 'sun_ring', intro: '황금 관이 열린다. 천 년의 잠에서 왕이 깨어난다.' },
  ymir: { name: '서리 거인 이므르', kind: 'field', elem: '냉기', skills: ['aoe', 'stun'], accessory: 'giant_heart', intro: '눈보라 속에서 산만 한 거인이 걸어 나온다.' },
  icequeen: { name: '빙결의 여왕', kind: 'instance', elem: '냉기', skills: ['aoe', 'stun'], accessory: 'ice_crown', intro: '얼음 왕좌 위의 여왕이 차갑게 미소 짓는다.' },
  velkas: { name: '고룡 벨카스', kind: 'ancient', elem: '화염', skills: ['aoe', 'strike', 'buff'], accessory: 'dragon_scale', intro: '산이 숨을 쉰다. 아니, 용이다. 고룡 벨카스가 눈을 뜬다!' },
};

// ───────── 월드 ─────────
// S 설산, F 숲, G 초원, D 사막, W 늪, H 마을   (x: 0~9 왼→오, y: 0~9 위→아래)
export const MAP = [
  'SSSSSSSSDD',
  'SSSSSSGDDD',
  'FFSSGGGDDD',
  'FFFGGGGGDD',
  'FFFGHGGGDD',
  'FFFGGGGGDD',
  'FFGGGGGGDD',
  'FWWGGGGWDD',
  'WWWWGGWWWD',
  'WWWWWWWWWD',
];
export const START = { x: 4, y: 4 };

export const BIOMES = {
  H: { id: 'village', name: '하젤 마을', icon: 'H', safe: true, temp: [18, 18], weather: { 맑음: 1 },
    terrain: '돌담과 초가지붕', mood: '따뜻하고 안전한',
    desc: '모닥불 연기가 피어오르는 작은 마을. 상점과 여관이 있다.' },
  G: { id: 'grass', name: '바람결 초원', icon: '"', lv: [1, 3], enc: 20, temp: [15, 22],
    weather: { 맑음: 50, 흐림: 30, 비: 20 }, terrain: '완만한 언덕과 들꽃', mood: '평화롭고 탁 트인',
    monsters: ['slime', 'hornrabbit', 'wilddog'], boss: 'bark', loot: ['potion', 'ether'],
    desc: '바람이 풀잎을 쓸고 지나간다. 멀리 풍차가 돈다.' },
  F: { id: 'forest', name: '잿빛 숲', icon: '♣', lv: [3, 5], enc: 25, temp: [8, 16],
    weather: { 안개: 45, 흐림: 25, 비: 30 }, terrain: '빽빽한 고목과 이끼', mood: '음산하고 속삭임이 들리는',
    monsters: ['mosswolf', 'shroom', 'goblin'], boss: 'treeguard', loot: ['potion', 'antidote', 'ether'],
    desc: '햇빛이 닿지 않는 고목 사이로 안개가 흐른다.' },
  W: { id: 'swamp', name: '검은물 늪', icon: '~', lv: [4, 6], enc: 25, temp: [20, 28],
    weather: { 습함: 50, 비: 35, 안개: 15 }, terrain: '질척한 진흙과 썩은 물웅덩이', mood: '축축하고 썩은 냄새가 나는',
    monsters: ['leech', 'corpse', 'toad'], boss: 'greta', loot: ['antidote', 'potion'], poison: true,
    desc: '발이 푹푹 빠진다. 검은 물 아래 무언가 꿈틀거린다.' },
  D: { id: 'desert', name: '붉은모래 사막', icon: '∴', lv: [5, 7], enc: 25, temp: [32, 45],
    weather: { 맑음: 70, 모래폭풍: 30 }, terrain: '끝없는 모래언덕과 유적 잔해', mood: '작열하고 고요한',
    monsters: ['scorpion', 'lizard', 'mummy'], boss: 'shaihul', loot: ['potion', 'ether', 'waterskin'],
    desc: '태양이 모래를 달군다. 반쯤 묻힌 기둥이 그림자를 드리운다.' },
  S: { id: 'snow', name: '서리송곳 설산', icon: '▲', lv: [7, 10], enc: 30, temp: [-25, -5],
    weather: { 눈: 55, 눈보라: 30, 맑음: 15 }, terrain: '깎아지른 빙벽과 설원', mood: '고독하고 장엄한',
    monsters: ['frostwolf', 'yeti', 'icewisp'], boss: 'ymir', loot: ['potion', 'ether', 'feather'],
    desc: '숨을 쉴 때마다 폐가 얼어붙는다. 하얀 침묵만이 가득하다.' },
};

// 인스턴스 던전 (지도 고정, 항상 보임)
export const DUNGEONS = {
  windmill: { name: '버려진 풍차 지하', type: 'instance', biome: 'G', x: 6, y: 6, boss: 'scarecrow',
    intro: '바람에 삐걱대는 낡은 풍차. 지하 계단에서 짚단 타는 냄새가 올라온다.',
    rooms: ['지하 창고. 곡식 자루 사이로 무언가 움직인다!', '무너진 방앗간. 먼지 쌓인 상자가 하나 놓여 있다.', '가장 깊은 곳, 맷돌 위에 무언가가 서 있다.'] },
  spidernest: { name: '거미 여왕의 둥지', type: 'instance', biome: 'F', x: 0, y: 5, boss: 'spiderqueen',
    intro: '거미줄로 뒤덮인 동굴 입구. 안쪽에서 딸깍거리는 소리가 들린다.',
    rooms: ['끈적한 통로. 거미줄 사이에서 눈들이 번뜩인다!', '고치가 매달린 방. 고치 하나가 유난히 반짝인다.', '둥지의 심장부. 천장이 꿈틀거린다.'] },
  monastery: { name: '가라앉은 수도원', type: 'instance', biome: 'W', x: 2, y: 8, boss: 'abbot',
    intro: '반쯤 늪에 잠긴 수도원. 종탑의 종이 혼자 울린다.',
    rooms: ['물에 잠긴 회랑. 수면 아래서 손이 뻗어 나온다!', '성물 보관실. 녹슨 성물함이 보인다.', '침수된 예배당. 누군가 아직 기도하고 있다.'] },
  suntemple: { name: '태양 신전', type: 'instance', biome: 'D', x: 8, y: 3, boss: 'amon',
    intro: '황금빛 오벨리스크가 선 신전. 입구의 열기가 피부를 태운다.',
    rooms: ['뜨거운 전실. 모래 속에서 경비병이 일어선다!', '제물의 방. 황금 단지가 놓여 있다.', '태양의 제단. 불꽃이 노래한다.'] },
  icecave: { name: '얼음 동굴', type: 'instance', biome: 'S', x: 5, y: 0, boss: 'icequeen',
    intro: '푸르게 빛나는 동굴. 고드름이 송곳니처럼 늘어져 있다.',
    rooms: ['얼어붙은 통로. 얼음 속의 그림자가 움직인다!', '수정 동굴. 얼음 속에 상자가 박혀 있다.', '얼음 왕좌의 방. 냉기가 뼈를 파고든다.'] },
};

// 고대 던전 (숨김 — 조사형 행동으로 발견)
export const ANCIENTS = {
  dolmen: { name: '잊힌 고인돌', type: 'ancient', biome: 'G', x: 5, y: 7, boss: 'golem',
    clue: '이 근처 언덕의 돌들이 이상하게 반듯하게 놓여 있다…',
    intro: '돌무더기 아래로 숨겨진 계단이 드러났다. 고대 문양이 희미하게 빛난다.',
    rooms: ['문양이 새겨진 돌방. 벽의 문양이 하나씩 빛을 잃어 간다.', '석관이 늘어선 회랑. 돌 병사들이 깨어난다!', '고인돌의 심장. 바닥 전체가 진동한다.'] },
  elfsanctum: { name: '엘프의 잠든 성소', type: 'ancient', biome: 'F', x: 1, y: 2, boss: 'elfwraith',
    clue: '고목 두 그루가 문처럼 서 있다. 그 사이로 바람이 노래하듯 분다…',
    intro: '고목 사이 공간이 일렁이더니, 은빛 계단이 나타났다.',
    rooms: ['시든 정원. 말라붙은 분수에 엘프어가 새겨져 있다.', '수호자의 회랑. 그림자 엘프들이 활을 겨눈다!', '성소의 중심. 빛과 어둠이 뒤엉켜 있다.'] },
  deeptomb: { name: '물밑 왕의 무덤', type: 'ancient', biome: 'W', x: 7, y: 9, boss: 'ordu',
    clue: '이 웅덩이만 이상하게 물이 맑고 차갑다. 바닥에 무언가 반짝인다…',
    intro: '물이 갈라지며 아래로 이어지는 돌계단이 드러났다.',
    rooms: ['수몰된 전실. 벽화 속 왕이 이쪽을 노려본다.', '근위대의 묘실. 물에 불은 병사들이 일어선다!', '왕의 묘실. 왕관이 물 위에 떠 있다.'] },
  sandpalace: { name: '모래에 묻힌 왕궁', type: 'ancient', biome: 'D', x: 9, y: 8, boss: 'nefer',
    clue: '여기만 모래바람이 멎어 있다. 모래 아래로 무언가 단단한 게 느껴진다…',
    intro: '모래가 쏟아져 내리며 황금 문이 모습을 드러냈다.',
    rooms: ['모래에 묻힌 연회장. 해골들이 아직 잔을 들고 있다.', '왕실 근위대. 미라 병사들이 창을 겨눈다!', '왕좌의 방. 황금 관이 놓여 있다.'] },
  dragonnest: { name: '고대 용의 둥지', type: 'ancient', biome: 'S', x: 0, y: 0, boss: 'velkas',
    clue: '이 봉우리만 눈이 녹아 있다. 바위틈에서 따뜻한 바람이 새어 나온다…',
    intro: '바위가 무너지며 거대한 동굴이 열렸다. 안쪽에서 열기가 밀려온다.',
    rooms: ['용의 보물고 입구. 녹아내린 금화가 바닥에 굳어 있다.', '새끼 용들의 둥지. 비늘 덮인 것들이 깨어난다!', '고룡의 잠자리. 산이 숨을 쉰다.'] },
};

export const NPCS = {
  mor: { name: '떠돌이 상인 모르', biome: 'G', x: 6, y: 3, shop: ['potion', 'ether', 'torch'], persona: '능글맞고 수다스러운 떠돌이 상인',
    lines: ['어이, 원정대! 물약 필요하면 말만 해.', '요즘 초원에 뿔소 한 마리가 미쳐 날뛴다더군. 조심하라고.'],
    hint: '마을 남쪽, 늪 가기 전 언덕에 이상하게 반듯한 돌무더기가 있다던데… 직접 살펴보면 뭔가 나올지도?' },
  ria: { name: '은둔 사냥꾼 리아', biome: 'F', x: 2, y: 4, persona: '말수 적고 경계심 많은 숲의 사냥꾼',
    lines: ['…숲에서 큰 소리 내지 마. 늑대가 몰려와.', '서쪽 동굴엔 거미 여왕이 있어. 독 조심.'],
    hint: '숲 북쪽 끝, 고목 두 그루가 문처럼 선 곳이 있어. 엘프들이 거기 뭔가를 숨겼대.' },
  swampkeeper: { name: '늪지기 노인', biome: 'W', x: 1, y: 7, persona: '귀가 어둡고 옛날이야기를 좋아하는 노인',
    lines: ['허허, 젊은이들이 이 늪까지 웬일인가.', '해독초는 꼭 챙기게. 늪의 독은 지독하다네.'],
    hint: '물밑 왕은 동쪽 늪 가장 깊은 곳, 사막과 맞닿은 데 잠들어 있다지. 물이 유난히 맑은 웅덩이를 찾게.' },
  kasim: { name: '사막 유목민 카심', biome: 'D', x: 8, y: 6, shop: ['potion', 'ether', 'waterskin'], persona: '느긋하고 지혜로운 사막의 유목민',
    lines: ['물은 금보다 귀하다, 친구여.', '모래벌레가 울면 곧장 도망쳐라.'],
    hint: '사막 남쪽 끝, 모래바람이 멎는 곳 아래에 옛 왕궁이 잠들어 있다.' },
  monk: { name: '산지기 수도사', biome: 'S', x: 3, y: 1, shop: ['potion', 'furcloak', 'feather'], persona: '고요하고 엄숙한 설산의 수도사',
    lines: ['이 산은 약한 자를 받아들이지 않습니다.', '털망토 없이 오르는 건 자살 행위요.'],
    hint: '서쪽 끝 가장 높은 봉우리, 눈이 녹은 곳에 고룡이 잠들어 있소.' },
};

export const EXPLORE_OUTCOMES = ['nothing', 'hp_cost', 'mp_cost', 'trap', 'item', 'gold', 'monster', 'buff', 'secret'];
export const EXPLORE_WEIGHTS = { nothing: 35, hp_cost: 15, mp_cost: 5, trap: 8, item: 12, gold: 12, monster: 10, buff: 3 };
export const GOOD_OUTCOMES = ['item', 'gold', 'buff'];
export const INVESTIGATE_WORDS = ['조사', '살피', '살펴', '판다', '파', '뒤지', '뒤진', '찾', '만지', '만진', '두드', '들여다', '파헤'];
