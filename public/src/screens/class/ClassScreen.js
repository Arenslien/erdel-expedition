// /class — 처음 접속한 닉네임의 직업 선택 (서버가 보낸 need_class 내용으로 그린다)
import { Component } from '../../core/Component.js';
import { h } from '../../core/dom.js';

export class ClassScreen extends Component {
  static css = new URL('./ClassScreen.css', import.meta.url);
  watch = ['classData'];

  render({ classData: m }) {
    return h('section', { id: 'scr-class', class: 'screen center' },
      h('h2', {}, h('span', { id: 'cls-name' }, m.name), ', 직업을 고르세요'),
      h('div', { id: 'cls-list', class: 'cls-grid' }, Object.entries(m.classes).map(([id, c]) => this.card(m, id, c))),
    );
  }

  card(m, id, c) {
    const b = c.base;
    return h('button', { class: 'cls-card', onclick: () => this.send({ t: 'login', name: m.name, cls: id }) },
      h('b', {}, c.name), ` · ${c.role}`,
      h('div', { class: 'stats' }, `HP ${b.hp} MP ${b.mp} ATK ${b.atk} MAG ${b.mag} DEF ${b.def} RES ${b.res} SPD ${b.spd} 치명 ${b.crit}% 회피 ${b.eva}%`),
      h('div', { class: 'sk' }, '기본 스킬: ' + c.skills.map((s) => m.skills[s].name).join(', ')),
    );
  }
}
