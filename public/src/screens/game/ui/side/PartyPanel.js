// 파티 목록. 3열 격자: [이름|HP|MP] [직업 Lv|막대|막대] [상태|수치|수치]
import { Component } from '../../../../core/Component.js';
import { h } from '../../../../core/dom.js';
import { barParts } from '../../../../common/TextBar.js';

export class PartyPanel extends Component {
  static css = new URL('./PartyPanel.css', import.meta.url);
  watch = ['game'];

  render({ game, name }) {
    return h('div', { class: 'panel' }, h('h3', { class: 'party-title' }, '파티'),
      h('div', { id: 'party' }, game ? game.party.map((p) => this.member(p, game.combat, name)) : null));
  }

  member(p, combat, myName) {
    const fx = combat?.partyFx?.[p.name] || [];
    const chosen = combat && combat.chosen.includes(p.name);
    const marks = `${p.hp <= 0 ? '💀' : ''}${p.poison ? '🤢' : ''}${p.choosing ? '📘' : ''}${chosen ? ' ✔' : ''}`;
    return h('div', { class: 'pm' + (p.name === myName ? ' me' : '') + (p.hp <= 0 ? ' down' : '') },
      h('b', { class: 'g-lb' }, p.name),
      h('span', { class: 'dim' }, `${p.clsName} Lv${p.level}`),
      h('span', { class: 'g-num' }, marks),
      barParts('HP', p.hp, p.maxHp, { tone: 'hp' }), barParts('MP', p.mp, p.maxMp, { tone: 'mp' }),
      fx.length ? h('div', { class: 'fx' }, fx.join(' · ')) : null,
    );
  }
}
