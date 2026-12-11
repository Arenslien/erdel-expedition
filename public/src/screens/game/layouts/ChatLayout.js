// 왼쪽 채팅 영역: 상단 바 · 적 · 채팅 로그 · (행동 바 + 입력창)
import { Component } from '../../../core/Component.js';
import { h } from '../../../core/dom.js';
import { ChatHeader } from '../ui/chat/ChatHeader.js';
import { EnemyPanel } from '../ui/chat/EnemyPanel.js';
import { ChatLog } from '../ui/chat/ChatLog.js';
import { ActionBar } from '../ui/chat/ActionBar.js';
import { ChatInput } from '../ui/chat/ChatInput.js';

export class ChatLayout extends Component {
  static css = new URL('./ChatLayout.css', import.meta.url);

  render() {
    this.input = new ChatInput();
    return h('main', { id: 'main' },
      this.child(new ChatHeader()),
      this.child(new EnemyPanel()),
      this.child(new ChatLog()),
      h('div', { id: 'controls' }, this.child(new ActionBar()), this.child(this.input)));
  }

  focus() { this.input.focus(); }
}
