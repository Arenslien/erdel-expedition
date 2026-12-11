// 수치는 docs/밸런싱.md 와 1:1 대응. 바꿀 때는 문서도 같이 고칠 것.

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
