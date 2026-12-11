// 전투 중 아이템 사용 (포션·마나 물약·해독제·부활 깃털)
import { ITEMS } from '../../data/index.js';
import { josa } from '../../util/josa.js';
import { maxStats } from '../../character/character.js';

// 아이템 사용 종류 → (전투, 대상, use) → 결과 문장. 새 종류 = 한 줄
const USE_EFFECTS = {
  heal_pct: (cb, t, use) => `HP +${cb.heal(t, maxStats(t.char).hp * use.pct / 100)}`,
  mp_pct(cb, t, use) {
    const max = maxStats(t.char).mp;
    const n = Math.round(max * use.pct / 100);
    t.char.mp = Math.min(max, t.char.mp + n);
    return `MP +${n}`;
  },
  cure(cb, t, use) {
    t.fx.dots = [];
    t.char.poison = 0;
    return `해독 · HP +${cb.heal(t, maxStats(t.char).hp * use.pct / 100)}`;
  },
  revive(cb, t, use) {
    t.char.hp = Math.round(maxStats(t.char).hp * use.pct / 100);
    return `✨ ${josa(t.name, '이/가')} 일어났다!`;
  },
};

export const item = {
  validate(cb, c, action) {
    if (!(c.items[action.itemId] > 0) || !ITEMS[action.itemId]?.use) return '사용할 수 없는 아이템입니다.';
    return null;
  },

  run(cb, ent, ch) {
    const c = ent.char;
    const it = ITEMS[ch.itemId];
    if (!it?.use || !(c.items[ch.itemId] > 0)) return cb.log(`${josa(ent.name, '은/는')} 가방을 뒤적였지만 아무것도 없었다.`);
    const t = it.use.target === 'downed' ? cb.downedTarget(ch.target) : cb.allyTarget(ch.target, ent);
    if (!t) return cb.log(`${ent.name}: 쓰러진 동료가 없다.`);
    c.items[ch.itemId]--;
    const res = USE_EFFECTS[it.use.type]?.(cb, t, it.use) || '';
    cb.log(`🧪 ${josa(ent.name, '이/가')} ${josa(it.name, '을/를')} 사용 → ${t.name} ${res}`);
  },
};
