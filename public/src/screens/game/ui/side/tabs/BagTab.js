// 가방 탭: 아이템(사용) · 장신구(장착)
import { Component } from '../../../../../core/Component.js';
import { h, btn } from '../../../../../core/dom.js';
import { openModal } from '../../../../../common/Modal.js';
import { setPick } from '../../../actionPick.js';

export class BagTab extends Component {
  watch = ['game'];

  render({ game }) {
    if (!game) return h('div');
    const me = game.me;
    return h('div', {},
      !me.items.length && h('div', { class: 'small dim' }, '가방이 비었다.'),
      me.items.map((i) => h('div', { class: 'item-row' },
        h('span', { title: i.desc }, `${i.name} ×${i.count} `, h('span', { class: 'dim' }, i.usable ? '' : '(보유 효과)')),
        i.usable ? btn('사용', () => this.use(i), { cls: 'tiny' }) : null)),
      me.accessories.length > 0 && h('div', { class: 'small dim', style: 'margin-top:8px' }, '장신구'),
      me.accessories.map((a) => h('div', { class: 'item-row' },
        h('span', { title: a.desc }, `💍 ${a.name} `, h('span', { class: 'dim' }, a.desc)),
        me.accessory?.id === a.id ? h('span', { class: 'small dim' }, '장착중') : btn('장착', () => this.send({ t: 'equip', id: a.id }), { cls: 'tiny' }))),
    );
  }

  // 전투 중이면 행동 바에서 대상 고르기, 아니면 대상이 하나일 때 바로 사용 / 여럿이면 모달
  use(i) {
    const { game: S, name } = this.state;
    if (S.mode === 'combat') return setPick(this.store, { need: i.target, base: { type: 'item', itemId: i.id } });
    const list = S.party.filter((p) => (i.target === 'downed' ? p.hp <= 0 : p.hp > 0));
    if (list.length === 1 || (i.target !== 'downed' && S.party.length === 1)) return this.send({ t: 'use_item', id: i.id, target: list[0]?.name || name });
    openModal(this.store, 'item', { item: i });
  }
}
