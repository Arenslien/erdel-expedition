// WebSocket 연결 · 끊기면 2초 뒤 재접속 · [메시지 종류 → 처리] 목록으로 전달
export class Socket {
  constructor({ handlers = {}, onOpen = () => {}, onClose = () => {}, retryMs = 2000 } = {}) {
    Object.assign(this, { handlers, onOpen, onClose, retryMs });
    this.ws = null;
  }

  connect() {
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onopen = () => this.onOpen();
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      this.handlers[m.t]?.(m);
    };
    ws.onclose = () => {
      this.onClose();
      setTimeout(() => this.connect(), this.retryMs);
    };
    this.ws = ws;
  }

  send(msg) {
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(msg));
  }
}
