// 수치는 docs/밸런싱.md 와 1:1 대응. 바꿀 때는 문서도 같이 고칠 것.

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
