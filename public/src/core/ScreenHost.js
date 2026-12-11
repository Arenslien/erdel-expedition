// 화면 자리(#app)에 스크린 하나만 띄운다. 같은 스크린·같은 주소면 그대로 둔다
export class ScreenHost {
  constructor(root) {
    this.root = root;
    this.current = null;
    this.key = null;
  }

  show(Screen, params = {}) {
    const key = Screen.name + JSON.stringify(params);
    if (this.current && this.key === key) return this.current.entered?.();
    this.current?.unmount();
    this.key = key;
    this.current = new Screen(params).mount(this.root);
    this.current.entered?.();
  }
}
