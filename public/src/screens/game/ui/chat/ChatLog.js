// 메인 채팅 로그. 처음엔 store.logs를 그리고, 그 뒤로는 다시 그리지 않고 새 줄만 덧붙인다 (읽던 스크롤 위치 보존)
import { Component } from '../../../../core/Component.js';
import { h } from '../../../../core/dom.js';
import { formatLog } from '../../../../chat/logFormats.js';

const MAX_LINES = 400;
const STICK_PX = 80; // 바닥에서 이만큼 안쪽이면 새 줄이 올 때 따라 내려간다

export class ChatLog extends Component {
  static css = new URL('./ChatLog.css', import.meta.url);

  render() {
    return h('div', { id: 'log' });
  }

  mounted() {
    this.append({ replace: true, entries: this.state.logs }); // 화면이 뜨기 전에 온 로그
    this.unsubLog = this.store.subscribe(['logEvent'], ({ logEvent }) => this.append(logEvent));
  }

  unmounted() { this.unsubLog(); }

  append(m) {
    const log = this.el;
    if (m.replace) log.innerHTML = '';
    for (const e of m.entries) {
      const near = log.scrollHeight - log.scrollTop - log.clientHeight < STICK_PX;
      log.append(h('div', { class: 'l l-' + e.kind }, formatLog(e)));
      while (log.children.length > MAX_LINES) log.firstChild.remove();
      if (near) log.scrollTop = log.scrollHeight;
    }
  }
}
