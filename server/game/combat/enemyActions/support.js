// 몬스터 보조 행동: 자가 회복, 강화, 저주
import { josa } from '../../util/josa.js';

export function heal_self(cb, ent) {
  cb.log(`💚 ${josa(ent.name, '이/가')} 상처를 회복한다. HP +${cb.heal(ent, ent.e.maxHp * 0.15)}`, 'enemy');
}

export function buff(cb, ent) {
  ent.e.buffs.push({ stats: ['atk', 'mag'], pct: 20, turns: 4 });
  cb.log(`🔥 ${josa(ent.name, '이/가')} 포효하며 힘을 끌어올린다! (공격 +20%)`, 'enemy');
}

export function curse(cb, ent, { one }) {
  const t = one();
  t.fx.buffs.push({ stats: ['atk', 'mag'], pct: -20, turns: 3 });
  cb.log(`🕯 ${ent.name}의 저주! → ${t.name} 공격 -20%`, 'enemy');
}
