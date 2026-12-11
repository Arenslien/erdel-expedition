// 몬스터 공격 행동. (전투, 몬스터 ent, { targets, one }) — one(): 도발 중인 대상 또는 무작위 한 명
export function basic(cb, ent, { one }) {
  const t = one();
  cb.log(`🗡 ${ent.name}의 공격 → ${cb.fmtHit(t, cb.damage(ent, t, 1.0, ent.e.elem))}`, 'enemy');
}

export function strike(cb, ent, { one }) {
  const t = one();
  cb.log(`💥 ${ent.name}의 강타! → ${cb.fmtHit(t, cb.damage(ent, t, 1.4, ent.e.elem))}`, 'enemy');
}

export function aoe(cb, ent, { targets }) {
  const parts = targets.map((t) => cb.fmtHit(t, cb.damage(ent, t, 0.8, ent.e.elem)));
  cb.log(`🌀 ${ent.name}의 광역 공격! → ${parts.join(' / ')}`, 'enemy');
}

export function poison(cb, ent, { one }) {
  const t = one();
  const r = cb.damage(ent, t, 0.8, ent.e.elem);
  let s = cb.fmtHit(t, r);
  if (!r.miss && cb.alive(t)) s += ` · 중독 ${cb.dotFrom(ent, t, 0.2, '자연', 3)}×3턴`;
  cb.log(`🧪 ${ent.name}의 독 공격! → ${s}`, 'enemy');
}

export function stun(cb, ent, { one }) {
  const t = one();
  const r = cb.damage(ent, t, 0.9, ent.e.elem);
  let s = cb.fmtHit(t, r);
  if (!r.miss && cb.alive(t) && cb.tryStun(t, 25)) s += ' · 기절!';
  cb.log(`💫 ${ent.name}의 내려찍기! → ${s}`, 'enemy');
}

export function drain(cb, ent, { one }) {
  const t = one();
  const r = cb.damage(ent, t, 1.0, ent.e.elem);
  const h = r.miss ? 0 : cb.heal(ent, r.dmg * 0.5);
  cb.log(`🩸 ${ent.name}의 흡혈! → ${cb.fmtHit(t, r)}${h ? ` · ${ent.name} HP +${h}` : ''}`, 'enemy');
}
