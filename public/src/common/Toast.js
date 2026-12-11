// 화면 아래 잠깐 뜨는 알림. showToast(store, '문장', info?)
import { Component } from '../core/Component.js';
import { h } from '../core/dom.js';

const SHOW_MS = 2600;

export function showToast(store, msg, info = false) {
  store.set({ toast: { msg, info, at: Date.now() } });
}

export class Toast extends Component {
  static css = new URL('./Toast.css', import.meta.url);
  watch = ['toast'];

  render({ toast }) {
    // 알림이 생기기 전에는 숨겨 둔다 (Toast.css가 늦게 불러와지는 동안 빈 상자가 비치지 않게)
    if (!toast) return h('div', { id: 'toast', class: 'hidden' });
    return h('div', { id: 'toast', class: toast.info ? 'info' : '' }, toast.msg);
  }

  updated() {
    // 새로 그린 요소를 한 번 배치(reflow)시킨 뒤 보이게 해야 opacity 전환이 걸린다
    void this.el.offsetWidth;
    this.el.classList.add('show');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.el.classList.remove('show'), SHOW_MS);
  }
}
