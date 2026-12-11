// 클래스 컴포넌트 기반.
//   static css = new URL('./X.css', import.meta.url)  → 처음 쓸 때 한 번만 불러온다
//   watch = ['키']                                    → store의 그 키가 바뀌면 다시 그린다
//   render(state) → Node,  mounted()/updated()/unmounted() 는 필요할 때만
// 컴포넌트는 store를 읽고, 행동은 this.send()로만 보낸다.
const loadedCss = new Set();

function loadCss(url) {
  if (!url || loadedCss.has(String(url))) return;
  loadedCss.add(String(url));
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: String(url) }));
}

export class Component {
  static css = null;
  static ctx = {}; // { store, socket, router } — main.js에서 한 번 채운다

  constructor(props = {}) {
    this.props = props;
    this.el = null;
    this.watch = [];
  }

  get store() { return Component.ctx.store; }
  get router() { return Component.ctx.router; }
  send(msg) { Component.ctx.socket.send(msg); }

  render() { return document.createComment(this.constructor.name); }

  mount(parent) {
    loadCss(this.constructor.css);
    this.el = this.render(this.store.state);
    parent.append(this.el);
    if (this.watch.length) this.unsub = this.store.subscribe(this.watch, () => this.update());
    this.mounted?.();
    return this;
  }

  update() {
    const next = this.render(this.store.state);
    this.el.replaceWith(next);
    this.el = next;
    this.updated?.();
  }

  unmount() {
    this.unsub?.();
    this.el?.remove();
    this.unmounted?.();
  }
}
