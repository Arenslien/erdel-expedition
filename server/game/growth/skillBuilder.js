// AI가 고른 스킬 설계 → 밸런싱 예산에 맞춘 수치 스킬, 스킬 설명 문장
import { CLASSES, SKILL_BUDGET, ELEMENTS } from '../data/index.js';
import { r2 } from '../util/random.js';

const EFFECT_LABEL = {
  dmg_single: '단일 피해', dmg_all: '전체 피해', heal_single: '단일 회복', heal_all: '전체 회복',
  shield: '보호막', stun: '기절', dot: '지속 피해', buff_offense: '공격 버프', buff_defense: '방어 버프',
  debuff_offense: '공격 약화', debuff_defense: '방어 약화', taunt: '도발',
};
export const ACTIVE_EFFECT_KEYS = Object.keys(SKILL_BUDGET.activeEffects);
export const PASSIVE_EFFECT_KEYS = Object.keys(SKILL_BUDGET.passiveEffects);

function affinity(cls, cat) {
  const c = CLASSES[cls];
  // 피해(단일·전체) 비우대인 사제처럼 dmg 계열 구분
  if (c.favored.includes(cat)) return SKILL_BUDGET.favoredMult;
  if (c.unfavored.includes(cat)) return SKILL_BUDGET.unfavoredMult;
  return 1;
}

export function buildActiveSkill(spec, cls, level) {
  let effs = (spec.effects || []).filter((e) => ACTIVE_EFFECT_KEYS.includes(e)).slice(0, 2);
  effs = [...new Set(effs)];
  if (!effs.length) effs = ['dmg_single'];
  const cdKey = SKILL_BUDGET.cooldowns[spec.cooldown] ? spec.cooldown : '보통';
  const { cd, mult } = SKILL_BUDGET.cooldowns[cdKey];
  let budget = SKILL_BUDGET.active(level) * mult;
  let used = 0;
  const out = [];
  const element = ELEMENTS.includes(spec.element) ? spec.element : CLASSES[cls].basicElement;

  // 도발은 고정 비용을 먼저 뗀다
  if (effs.includes('taunt')) {
    const cost = SKILL_BUDGET.activeEffects.taunt.fixed * affinity(cls, 'taunt');
    budget -= cost; used += cost;
    out.push({ type: 'taunt', turns: 2, target: 'self' });
    effs = effs.filter((e) => e !== 'taunt');
    if (!effs.length) effs = ['buff_defense'];
  }
  const per = Math.max(0, budget) / effs.length;
  const dmgTarget = effs.includes('dmg_all') ? 'enemies' : 'enemy';

  for (const key of effs) {
    const def = SKILL_BUDGET.activeEffects[key];
    const aoe = dmgTarget === 'enemies' && ['stun', 'dot', 'debuff'].includes(def.cat) ? SKILL_BUDGET.aoeSecondaryMult : 1;
    const unitCost = def.cost * affinity(cls, def.cat) * aoe;
    let v = Math.min(per / unitCost, def.cap);
    used += v * unitCost;
    if (def.unit === 'pct') v = Math.round(v); else v = r2(v);
    switch (key) {
      case 'dmg_single': out.push({ type: 'dmg', mult: v, target: 'enemy' }); break;
      case 'dmg_all': out.push({ type: 'dmg', mult: v, target: 'enemies' }); break;
      case 'heal_single': out.push({ type: 'heal', mult: v, flat: 0, target: 'ally' }); break;
      case 'heal_all': out.push({ type: 'heal', mult: v, flat: 0, target: 'allies' }); break;
      case 'shield': out.push({ type: 'shield', stat: 'primary', mult: v, flat: 0, target: 'ally' }); break;
      case 'stun': out.push({ type: 'stun', chance: v, target: dmgTarget }); break;
      case 'dot': out.push({ type: 'dot', mult: v, turns: 3, target: dmgTarget }); break;
      case 'buff_offense': out.push({ type: 'buff', stats: ['atk', 'mag'], pct: v, turns: 3, target: 'allies' }); break;
      case 'buff_defense': out.push({ type: 'buff', stats: ['def', 'res'], pct: v, turns: 3, target: 'allies' }); break;
      case 'debuff_offense': out.push({ type: 'debuff', stats: ['atk', 'mag'], pct: v, turns: 3, target: dmgTarget }); break;
      case 'debuff_defense': out.push({ type: 'debuff', stats: ['def', 'res'], pct: v, turns: 3, target: dmgTarget }); break;
    }
  }
  const mp = Math.round(4 + level + used / 40);
  return {
    id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: String(spec.name || '이름 없는 기술').slice(0, 16),
    desc: String(spec.desc || '').slice(0, 80),
    kind: 'active', element, mp, cd, effects: out, level,
    tags: effs.map((e) => EFFECT_LABEL[e]),
  };
}

export function buildPassiveSkill(spec, cls, level) {
  const key = PASSIVE_EFFECT_KEYS.includes(spec.effect) ? spec.effect : 'hp';
  const def = SKILL_BUDGET.passiveEffects[key];
  const budget = SKILL_BUDGET.passive(level);
  let v = Math.min(budget / def.cost, def.cap);
  let eff;
  if (['hp', 'atk', 'mag', 'def', 'res', 'spd'].includes(key)) eff = { type: 'stat', stat: key, pct: Math.round(v) };
  else if (key === 'crit') eff = { type: 'crit', pts: Math.round(v) };
  else if (key === 'eva') eff = { type: 'eva', pts: Math.round(v) };
  else if (key === 'elem') eff = { type: 'elem', element: ELEMENTS.includes(spec.element) ? spec.element : CLASSES[cls].basicElement, pct: Math.round(v) };
  else if (key === 'regen') eff = { type: 'regen', pct: r2(v) };
  else if (key === 'first_turn') eff = { type: 'first_turn', pct: Math.round(v) };
  else eff = { type: 'check', bonus: Math.max(1, Math.floor(v)) };
  return {
    id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: String(spec.name || '이름 없는 재능').slice(0, 16),
    desc: String(spec.desc || '').slice(0, 80),
    kind: 'passive', effects: [eff], level,
  };
}

const STAT_KO = { hp: 'HP', mp: 'MP', atk: 'ATK', mag: 'MAG', def: 'DEF', res: 'RES', spd: 'SPD', eva: '회피', crit: '치명' };
const TARGET_KO = { enemy: '적 1', enemies: '적 전체', ally: '아군 1', allies: '아군 전체', self: '자신', downed: '쓰러진 아군' };

export function describeEffects(effects, primary) {
  const P = primary === 'mag' ? 'MAG' : 'ATK';
  return effects.map((e) => {
    const t = TARGET_KO[e.target] || '';
    switch (e.type) {
      case 'dmg': return `${t} ${P}×${e.mult} 피해${e.critBonus ? ` (치명 +${e.critBonus}%p)` : ''}${e.sureHit ? ' (필중)' : ''}`;
      case 'heal': return `${t} 회복 MAG×${e.mult}${e.flat ? '+' + e.flat : ''}`;
      case 'shield': return `${t} 보호막 ${e.stat === 'def' ? 'DEF' : P}×${e.mult}${e.flat ? '+' + e.flat : ''}`;
      case 'stun': return `${e.chance}% 기절`;
      case 'dot': return `${e.turns}턴 지속피해 턴당 ${P}×${e.mult}`;
      case 'buff': return `${t} ${e.stats.map((s) => STAT_KO[s]).join('·')} +${e.pct}${e.stats[0] === 'eva' ? '%p' : '%'} (${e.turns}턴)`;
      case 'debuff': return `${t} ${e.stats.map((s) => STAT_KO[s]).join('·')} -${e.pct}% (${e.turns}턴)`;
      case 'taunt': return `${e.turns}턴 도발`;
      case 'revive': return `HP ${e.pct}%로 부활`;
      case 'stat': return e.stat === 'all' ? `전 스탯 +${e.pct}%` : `${STAT_KO[e.stat]} +${e.pct}%`;
      case 'crit': return `치명타율 +${e.pts}%p`;
      case 'eva': return `회피율 +${e.pts}%p`;
      case 'elem': return `${e.element} 피해 +${e.pct}%`;
      case 'regen': return `턴 시작 HP ${e.pct}% 회복`;
      case 'first_turn': return `첫 턴 피해 +${e.pct}%`;
      case 'check': return `행동 판정 +${e.bonus}`;
      default: return '';
    }
  }).filter(Boolean).join(' · ');
}

export function skillSelectTarget(skill) {
  const ts = skill.effects.map((e) => e.target);
  if (ts.includes('enemy')) return 'enemy';
  if (ts.includes('ally')) return 'ally';
  if (ts.includes('downed')) return 'downed';
  return 'none';
}
