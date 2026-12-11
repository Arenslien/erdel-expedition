// 스킬 사용: MP·재사용 대기 확인 → 효과마다 대상을 골라 effects/skillEffects 적용
import { CLASSES } from '../../data/index.js';
import { josa } from '../../util/josa.js';
import { allSkills } from '../../character/character.js';
import { SKILL_EFFECTS, NO_TARGET_TEXT } from '../effects/skillEffects.js';

// 효과의 대상 종류 → 대상 목록. 단일 적은 스킬 하나 안에서 같은 적을 유지한다
const TARGETS = {
  enemy: (cb, ent, ch, memo) => { memo.enemy ||= cb.enemyTarget(ch.target); return memo.enemy ? [memo.enemy] : []; },
  enemies: (cb) => cb.aliveEnemies().map((e) => cb.eEnt(e)),
  ally: (cb, ent, ch) => [cb.allyTarget(ch.target, ent)],
  allies: (cb) => cb.aliveParty().map((p) => cb.pEnt(p)),
  self: (cb, ent) => [ent],
  downed: (cb, ent, ch) => { const d = cb.downedTarget(ch.target); return d ? [d] : []; },
};

export const skill = {
  validate(cb, c, action) {
    const sk = allSkills(c).find((s) => s.id === action.skillId);
    if (!sk || sk.kind === 'passive') return '없는 스킬입니다.';
    if ((cb.fx(c.name).cds[sk.id] || 0) > 0) return '아직 재사용 대기 중입니다.';
    if (c.mp < sk.mp) return 'MP가 부족합니다.';
    return null;
  },

  run(cb, ent, ch) {
    const c = ent.char;
    const sk = allSkills(c).find((s) => s.id === ch.skillId);
    if (!sk || c.mp < sk.mp || (ent.fx.cds[sk.id] || 0) > 0) { // 고른 뒤 MP가 깎였거나 하면
      ent.fx.defending = true;
      return cb.log(`🛡 ${josa(ent.name, '은/는')} 스킬을 쓰지 못하고 방어했다.`);
    }
    c.mp -= sk.mp;
    ent.fx.cds[sk.id] = sk.cd;

    const parts = [];
    const memo = {};
    const hitSet = new Set();
    const healStat = CLASSES[c.cls].primary === 'mag' ? cb.stat(ent, 'mag') : Math.max(cb.stat(ent, 'mag'), cb.stat(ent, 'atk') * 0.7);
    for (const e of sk.effects) {
      const ts = TARGETS[e.target]?.(cb, ent, ch, memo) || [];
      const apply = SKILL_EFFECTS[e.type];
      for (const t of ts) {
        const text = apply?.(cb, t, e, { ent, sk, ts, hitSet, healStat });
        if (text) parts.push(text);
      }
      if (!ts.length && NO_TARGET_TEXT[e.type]) parts.push(NO_TARGET_TEXT[e.type]);
    }
    cb.log(`✨ ${ent.name}의 [${sk.name}]! → ${parts.join(' · ') || '효과 없음'}`, 'skill');
  },
};
