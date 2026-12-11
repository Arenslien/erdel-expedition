// 모달 자리. store.modal = { kind, ...props } 이면 modals[kind] 컴포넌트를 띄운다.
//   openModal(store, 'shop'),  closeModal(store)
//   props: { modals: { 종류: 컴포넌트 }, onClose() }
import { Component } from '../core/Component.js';
import { h } from '../core/dom.js';

export const openModal = (store, kind, props = {}) => store.set({ modal: { kind, ...props } });
export const closeModal = (store) => store.set({ modal: null });

export class ModalHost extends Component {
  static css = new URL('./Modal.css', import.meta.url);
  watch = ['modal'];

  render({ modal }) {
    const View = modal && this.props.modals[modal.kind];
    if (!View) return h('div', { id: 'modal', class: 'hidden' });
    return h('div', { id: 'modal', onclick: (e) => { if (e.target.id === 'modal') closeModal(this.store); } },
      h('div', { id: 'modal-box' }, this.child(new View(modal))));
  }

  updated() {
    if (!this.state.modal && this.wasOpen) this.props.onClose?.();
    this.wasOpen = !!this.state.modal;
  }
}
