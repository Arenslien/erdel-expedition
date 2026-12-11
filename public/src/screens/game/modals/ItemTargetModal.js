// 전투 밖 아이템 사용: 누구에게? (props.item)
import { Component } from '../../../core/Component.js';
import { h, btn } from '../../../core/dom.js';
import { closeModal } from '../../../common/Modal.js';

export class ItemTargetModal extends Component {
  watch = ['game'];

  render({ game }) {
    const i = this.props.item;
    const list = (game?.party || []).filter((p) => (i.target === 'downed' ? p.hp <= 0 : p.hp > 0));
    const use = (p) => { this.send({ t: 'use_item', id: i.id, target: p.name }); closeModal(this.store); };
    return h('div', {}, h('h3', {}, `${i.name} — 누구에게?`),
      list.map((p) => btn(`${p.name} (HP ${p.hp}/${p.maxHp})`, () => use(p))),
      h('div', { style: 'margin-top:10px' }, btn('취소', () => closeModal(this.store))));
  }
}
