// 스킬 탭: 액티브 스킬, 패시브 (최대 3)
import { Component } from '../../../../../core/Component.js';
import { h } from '../../../../../core/dom.js';

export class SkillTab extends Component {
  static css = new URL('./SkillTab.css', import.meta.url);
  watch = ['game'];

  render({ game }) {
    if (!game) return h('div');
    const me = game.me;
    return h('div', {},
      me.skills.map(skillRow),
      h('div', { class: 'small dim', style: 'margin-top:8px' }, `패시브 (${me.passives.length}/3)`),
      !me.passives.length && h('div', { class: 'small dim' }, 'Lv2부터 행동 기록을 바탕으로 생성됩니다.'),
      me.passives.map(skillRow),
    );
  }
}

function skillRow(s) {
  return h('div', { class: 'sk-item' },
    h('b', {}, s.name), ' ', h('span', { class: 'dim' }, s.kind === 'passive' ? '[패시브]' : `[${s.element}] MP${s.mp} · 쿨${s.cd}${s.base ? ' · 기본' : ''}`),
    h('div', { class: 'n' }, s.detail), s.desc ? h('div', { class: 'd' }, s.desc) : null);
}
