// 자유 행동이 잘 풀렸을 때 붙는 상태 이상. (전투, 대상, 시전자) → 결과 문장
// 새 상태 이상 = 아래에 한 줄. (AI가 고를 수 있는 이름은 ai.js judgeCombat)
export const STATUS_EFFECTS = {
  stun: (cb, t) => (cb.tryStun(t, 100) ? `${t.name} 기절!` : `${t.name} 기절 저항!`),
  weaken: (cb, t) => {
    t.fx.buffs.push({ stats: ['atk', 'mag'], pct: -20, turns: 3 });
    return `${t.name} 약화 (공격 -20%)`;
  },
  expose: (cb, t) => {
    t.fx.buffs.push({ stats: ['def', 'res'], pct: -20, turns: 3 });
    return `${t.name} 빈틈 노출 (방어 -20%)`;
  },
  burn: (cb, t, src) => `${t.name} 지속피해 ${cb.dotFrom(src, t, 0.2, '자연', 2)}×2턴`,
};

export function applyStatus(cb, t, effect, src) {
  return STATUS_EFFECTS[effect]?.(cb, t, src) || '';
}
