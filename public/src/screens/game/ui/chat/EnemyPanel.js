// 전투 중 적 목록 (HP 막대 · 상태)
import { Component } from '../../../../core/Component.js';
import { h } from '../../../../core/dom.js';
import { textBar } from '../../../../common/TextBar.js';

export class EnemyPanel extends Component {
  static css = new URL('./EnemyPanel.css', import.meta.url);
  watch = ['game'];

  render({ game }) {
    if (!game?.combat) return h('div', { id: 'enemies', class: 'hidden' });
    return h('div', { id: 'enemies' }, game.combat.enemies.map((e) =>
      h('div', { class: 'enemy' + (e.isBoss ? ' boss' : '') + (e.hp <= 0 ? ' dead' : '') },
        h('div', { class: 'en' }, `${e.isBoss ? '👑 ' : ''}${e.name} `, h('span', { class: 'dim' }, `Lv${e.level}`)),
        textBar('HP', e.hp, e.maxHp),
        e.status.length ? h('div', { class: 'st' }, e.status.join(' · ')) : null,
      )));
  }
}
