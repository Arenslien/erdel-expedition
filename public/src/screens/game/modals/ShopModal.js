// 상점 (마을 · NPC). 골드가 바뀌면 다시 그린다
import { Component } from '../../../core/Component.js';
import { h, btn } from '../../../core/dom.js';
import { closeModal } from '../../../common/Modal.js';

export class ShopModal extends Component {
  watch = ['game'];

  render({ game }) {
    const shop = game?.shop;
    if (!shop) return h('div', {}, h('div', { class: 'small dim' }, '여기에는 상점이 없다.'), btn('닫기', () => closeModal(this.store)));
    const gold = game.me.gold;
    return h('div', {}, h('h3', {}, `🛒 ${shop.name}`), h('div', { class: 'small dim' }, `보유 골드: ${gold}G`),
      shop.items.map((i) => h('div', { class: 'item-row' }, h('span', {}, h('b', {}, i.name), ' ', h('span', { class: 'dim' }, i.desc)),
        btn(`${i.price}G`, () => this.send({ t: 'buy', id: i.id }), { cls: 'tiny', disabled: gold < i.price }))),
      h('div', { style: 'margin-top:10px' }, btn('닫기', () => closeModal(this.store))));
  }
}
