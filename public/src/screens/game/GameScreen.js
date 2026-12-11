// /game/:code — 게임 화면 = 상단 바 + [채팅 영역 | UI 영역] + 모달
import { Component } from '../../core/Component.js';
import { h } from '../../core/dom.js';
import { ModalHost } from '../../common/Modal.js';
import { ChatHeader } from './ui/chat/ChatHeader.js';
import { ChatLayout } from './layouts/ChatLayout.js';
import { UiLayout } from './layouts/UiLayout.js';
import { MODALS } from './modals/index.js';
import { autoOpenSkillChoice } from './modals/SkillChoiceModal.js';

export class GameScreen extends Component {
  static css = new URL('./GameScreen.css', import.meta.url);

  render() {
    this.chat = new ChatLayout();
    return h('section', { id: 'scr-game', class: 'screen' },
      this.child(new ChatHeader()),
      h('div', { id: 'layout' }, this.child(this.chat), this.child(new UiLayout())),
      this.child(new ModalHost({ modals: MODALS, onClose: () => this.chat.focus() })));
  }

  mounted() {
    this.unsubChoice = this.store.subscribe(['game'], () => autoOpenSkillChoice(this.store));
    autoOpenSkillChoice(this.store);
  }

  unmounted() {
    this.unsubChoice();
    this.store.set({ modal: null, pick: null });
  }

  entered() { this.chat.focus(); }
}
