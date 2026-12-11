// 클래스 컴포넌트 기반.
//   static css = new URL('./X.css', import.meta.url)  → 처음 쓸 때 한 번만 불러온다
//   watch = ['키']                                    → store의 그 키가 바뀌면 다시 그린다
//   render(state) → Node,  mounted()/updated()/unmounted() 는 필요할 때만
//   render 안에서 this.child(new 자식(props)) → 자식 요소. 다시 그리거나 내릴 때 자식도 함께 정리된다
// 컴포넌트는 store를 읽고, 행동은 this.send()로만 보낸다.
const loadedCss = new Set();

export function loadCss(url) {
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
    this.children = [];
  }

  get store() { return Component.ctx.store; }
  get router() { return Component.ctx.router; }
  get state() { return Component.ctx.store.state; }
  send(msg) { Component.ctx.socket.send(msg); }

  render() { return document.createComment(this.constructor.name); }

  // 화면에 붙이기 (스크린·전역 컴포넌트용)
  mount(parent) {
    parent.append(this.build());
    this.didMount();
    return this;
  }

  // render 안에서 자식 컴포넌트를 만든다
  child(comp) {
    this.children.push(comp);
    return comp.build();
  }

  build() {
    loadCss(this.constructor.css);
    this.el = this.render(this.state);
    if (this.watch.length && !this.unsub) this.unsub = this.store.subscribe(this.watch, () => this.update());
    return this.el;
  }

  didMount() {
    for (const c of this.children) c.didMount();
    this.mounted?.();
  }

  update() {
    const old = this.children;
    this.children = [];
    for (const c of old) c.teardown();
    const next = this.render(this.state);
    this.el.replaceWith(next);
    this.el = next;
    for (const c of this.children) c.didMount();
    this.updated?.();
  }

  unmount() {
    this.teardown();
    this.el?.remove();
  }

  teardown() {
    for (const c of this.children) c.teardown();
    this.children = [];
    this.unsub?.();
    this.unsub = null;
    this.unmounted?.();
  }
}
