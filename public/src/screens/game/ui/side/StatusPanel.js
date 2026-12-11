// 상태창: 탭 버튼 + 고른 탭 내용 (탭 목록은 tabs/index.js)
import { Component } from '../../../../core/Component.js';
import { h } from '../../../../core/dom.js';
import { TABS } from './tabs/index.js';

export class StatusPanel extends Component {
  static css = new URL('./StatusPanel.css', import.meta.url);
  watch = ['tab'];

  render({ tab }) {
    const current = TABS.find((t) => t.id === tab) || TABS[0];
    return h('div', { class: 'panel' },
      h('div', { class: 'tabs' }, TABS.map((t) =>
        h('button', { class: t === current ? 'on' : '', onclick: () => this.store.set({ tab: t.id }) }, t.label))),
      h('div', { id: 'tab-body' }, this.child(new current.View())));
  }
}
