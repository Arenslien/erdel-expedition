// 자유 행동 (/이름 아무 문장): AI가 의도·창의성을 판정 → d20 + 창의성 + 판정 보너스로 등급 → 의도별 효과
import { chance, d20 } from '../../util/random.js';
import { maxStats } from '../../character/character.js';
import { josa } from '../../util/josa.js';
import { applyStatus } from '../effects/statusEffects.js';

const TIER_KO = { fumble: '대실패', weak: '약함', normal: '보통', good: '성공', great: '대성공' };
const TIER_MULT = { fumble: 0, weak: 0.6, normal: 1.0, good: 1.4, great: 1.8 };

function rollTier(roll, total) {
  if (roll === 1) return 'fumble';
  if (roll === 20 || total >= 20) return 'great';
  if (total >= 15) return 'good';
  if (total >= 8) return 'normal';
  return 'weak';
}

// 의도 → { prepare?: 턴 시작 전 처리(방어·감싸기), run: 결과 문장 }. 새 의도 = 한 줄 (+ ai.js 판정 목록)
const INTENTS = {
  attack: {
    run(cb, ent, { it }, { mult, proc, tier }) {
      const t = cb.enemyTarget(it.target);
      if (!t) return '';
      const r = cb.damage(ent, t, mult, it.element, { sureHit: tier === 'good' || tier === 'great' });
      let res = cb.fmtHit(t, r);
      if (!r.miss && proc && cb.alive(t) && it.effect !== 'none') res += ' · ' + applyStatus(cb, t, it.effect, ent);
      return res;
    },
  },
  defend: {
    prepare: (cb, c) => { cb.fx(c.name).defending = true; },
    run: () => '방어 성공 (받는 피해 -50%)',
  },
  protect: {
    prepare(cb, c, ch) {
      const others = cb.aliveParty().filter((p) => p.name !== c.name);
      const t = others.find((p) => p.name === ch.it.target) || others[0];
      if (t) { cb.fx(t.name).protect = 40; ch.protectTarget = t.name; }
    },
    run: (cb, ent, ch) => (ch.protectTarget ? `${josa(ch.protectTarget, '을/를')} 감싼다 (받는 피해 -40%)` : '지킬 동료가 없다'),
  },
  heal: {
    run(cb, ent, { it }, { mult }) {
      const t = cb.allyTarget(it.target, ent);
      const amt = ent.cls === 'priest' ? cb.stat(ent, 'mag') * 0.8 * mult : maxStats(t.char).hp * 0.08 * mult;
      return `${t.name} HP +${cb.heal(t, amt)}`;
    },
  },
  disrupt: {
    run(cb, ent, { it }, { proc }) {
      const t = cb.enemyTarget(it.target);
      if (!t) return '';
      t.fx.buffs.push({ stats: ['atk', 'mag'], pct: -15, turns: 3 });
      let res = `${t.name} 교란 (공격 -15%)`;
      if (proc && it.effect !== 'none') res += ' · ' + applyStatus(cb, t, it.effect, ent);
      return res;
    },
  },
};

export const free = {
  judged: true, // 턴 처리 전에 AI 판정(judgeCombat)을 받는다

  // 판정 결과로 주사위를 굴리고, 방어·감싸기는 이번 턴 모든 행동보다 먼저 적용
  prepare(cb, c, ch, { interp }) {
    const it = interp[c.name];
    const roll = d20();
    const bonus = maxStats(c).check;
    const total = roll + it.creativity + bonus;
    const tier = rollTier(roll, total);
    Object.assign(ch, { it, roll, bonus, total, tier });
    if (tier !== 'fumble') INTENTS[it.intent]?.prepare?.(cb, c, ch);
  },

  run(cb, ent, ch) {
    const { it, roll, bonus, total, tier } = ch;
    const mod = it.creativity + bonus;
    const dice = `🎲 d20 ${roll}${mod ? (mod > 0 ? '+' : '') + mod : ''} = ${total} [${TIER_KO[tier]}]`;
    const proc = tier === 'great' || (tier === 'good' && chance(30));
    cb.log(`💬 ${it.narration}`, 'free');
    let res;
    if (tier === 'fumble') {
      const n = Math.max(1, Math.round(maxStats(ent.char).hp * 0.05));
      cb.hurt(ent, n);
      res = `대실패! 스스로 ${n} 피해${cb.downTag(ent)}`;
    } else {
      res = INTENTS[it.intent]?.run(cb, ent, ch, { mult: TIER_MULT[tier], proc, tier });
    }
    cb.log(`   ${dice} → ${res || '효과 없음'}`, 'free');
  },
};
