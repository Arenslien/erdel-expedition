// 기본 행동: 졸기(시간 초과), 방어, 기본 공격, 도망
import { CONFIG, CLASSES } from '../../data/index.js';
import { chance, clamp } from '../../util/random.js';
import { josa } from '../../util/josa.js';
import { maxStats } from '../../character/character.js';

export const doze = {
  prepare: (cb, c) => { cb.fx(c.name).defending = true; },
  run: (cb, ent) => cb.log(`😴 ${josa(ent.name, '은/는')} 졸았다… (자동 방어)`, 'doze'),
};

export const defend = {
  prepare: (cb, c) => { cb.fx(c.name).defending = true; },
  run(cb, ent) {
    const c = ent.char;
    const ms = maxStats(c);
    const mp = Math.round(ms.mp * CONFIG.defendMpPct / 100);
    c.mp = Math.min(ms.mp, c.mp + mp);
    cb.log(`🛡 ${ent.name} 방어 태세! (받는 피해 -50%, MP +${mp})`);
  },
};

export const attack = {
  run(cb, ent, ch) {
    const t = cb.enemyTarget(ch.target);
    if (!t) return;
    const cls = CLASSES[ent.cls];
    cb.log(`⚔ ${ent.name}의 ${cls.basicName}! → ${cb.fmtHit(t, cb.damage(ent, t, 1.0, cls.basicElement))}`);
  },
};

// 한 턴에 파티 전체에서 한 번만 시도. 성공률 = 40 + (파티 평균 SPD - 적 평균 SPD) × 2 (10~85%)
export const flee = {
  run(cb, ent) {
    if (cb.fleeTried) return;
    cb.fleeTried = true;
    if (!cb.opts.canFlee) return cb.log(`🏃 ${josa(ent.name, '이/가')} 도망치려 했지만… 도망칠 수 없다!`);
    const avg = (arr) => arr.reduce((s, x) => s + x, 0) / Math.max(1, arr.length);
    const ps = avg(cb.aliveParty().map((c) => cb.stat(cb.pEnt(c), 'spd')));
    const es = avg(cb.aliveEnemies().map((e) => e.spd));
    const p = clamp(40 + (ps - es) * 2, 10, 85);
    if (!chance(p)) return cb.log(`🏃 도망 실패! (${Math.round(p)}%)`);
    cb.log(`🏃 ${josa(ent.name, '이/가')} 외쳤다. "튀어!" — 도망 성공! (${Math.round(p)}%)`);
    cb.finish('flee');
  },
};
