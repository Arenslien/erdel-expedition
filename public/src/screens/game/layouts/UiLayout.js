// 오른쪽 UI 영역: 지도 · 파티 · 상태창
import { Component } from '../../../core/Component.js';
import { h } from '../../../core/dom.js';
import { MapPanel } from '../ui/side/MapPanel.js';
import { PartyPanel } from '../ui/side/PartyPanel.js';
import { StatusPanel } from '../ui/side/StatusPanel.js';

export class UiLayout extends Component {
  static css = new URL('./UiLayout.css', import.meta.url);

  render() {
    return h('aside', { id: 'side' },
      this.child(new MapPanel()),
      this.child(new PartyPanel()),
      this.child(new StatusPanel()));
  }
}
