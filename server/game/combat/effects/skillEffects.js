// 스킬 효과 종류 (밸런싱.md 6). (전투, 대상, 효과, ctx) → 결과 문장(없으면 생략)
// ctx = { ent: 시전자, sk: 스킬, ts: 이 효과의 대상 전체, hitSet: 맞힌 대상 id, healStat }
// 새 효과 = 아래에 한 줄 + growth/skillBuilder.js 에 생성 규칙.
import { CLASSES } from '../../data/index.js';
import { josa } from '../../util/josa.js';

const statList = (stats) => stats.map((s) => s.toUpperCase()).join('·');

export const SKILL_EFFECTS = {
  dmg(cb, t, e, { ent, sk, hitSet }) {
    const r = cb.damage(ent, t, e.mult, sk.element, { critBonus: e.critBonus, sureHit: e.sureHit });
    if (!r.miss) hitSet.add(t.id);
    return cb.fmtHit(t, r);
  },
  heal(cb, t, e, { healStat }) {
    return `${t.name} HP +${cb.heal(t, healStat * e.mult + (e.flat || 0))}`;
  },
  shield(cb, t, e, { ent }) {
    const base = e.stat === 'def' ? cb.stat(ent, 'def') : cb.stat(ent, CLASSES[ent.cls].primary);
    const v = Math.round(base * e.mult + (e.flat || 0));
    t.fx.shield += v;
    return `${t.name} 보호막 ${v}`;
  },
  stun(cb, t, e, { sk, hitSet }) {
    if (!cb.alive(t)) return null;
    const hadDmg = sk.effects.some((x) => x.type === 'dmg');
    if (hadDmg && !hitSet.has(t.id)) return null; // 피해가 빗나갔으면 기절도 없음
    return cb.tryStun(t, e.chance) ? `${t.name} 기절!` : null;
  },
  dot(cb, t, e, { ent, sk }) {
    if (!cb.alive(t)) return null;
    return `${t.name} 지속피해 ${cb.dotFrom(ent, t, e.mult, sk.element, e.turns)}×${e.turns}턴`;
  },
  buff(cb, t, e, { ts }) {
    t.fx.buffs.push({ stats: e.stats, pct: e.pct, turns: e.turns + 1 });
    if (t !== ts[0]) return null; // 파티 전체 버프는 한 번만 적는다
    return `${ts.length > 1 ? '파티' : t.name} ${statList(e.stats)} +${e.pct}${e.stats[0] === 'eva' ? '%p' : '%'}`;
  },
  debuff(cb, t, e) {
    if (!cb.alive(t)) return null;
    t.fx.buffs.push({ stats: e.stats, pct: -e.pct, turns: e.turns + 1 });
    return `${t.name} ${statList(e.stats)} -${e.pct}%`;
  },
  taunt(cb, t, e, { ent }) {
    ent.fx.taunt = e.turns + 1;
    return `적의 시선을 끈다 (${e.turns}턴)`;
  },
  revive(cb, t, e) {
    const n = Math.round(cb.maxHp(t) * e.pct / 100);
    t.char.hp = n;
    return `✨ ${josa(t.name, '이/가')} 일어났다! (HP ${n})`;
  },
};

// 대상이 아무도 없을 때 남길 문장
export const NO_TARGET_TEXT = {
  revive: '쓰러진 동료가 없다',
};
