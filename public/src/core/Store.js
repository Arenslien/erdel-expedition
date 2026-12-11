// 중앙 상태 + 구독. subscribe(['party', 'combat'], fn) → 그 키가 바뀔 때만 fn 호출
export class Store {
  constructor(initial = {}) {
    this.state = { ...initial };
    this.subs = new Set();
  }

  get(key) {
    return this.state[key];
  }

  set(patch) {
    const changed = Object.keys(patch).filter((k) => this.state[k] !== patch[k]);
    if (!changed.length) return;
    Object.assign(this.state, patch);
    for (const sub of [...this.subs]) if (sub.keys.some((k) => changed.includes(k))) sub.fn(this.state, changed);
  }

  subscribe(keys, fn) {
    const sub = { keys, fn };
    this.subs.add(sub);
    return () => this.subs.delete(sub);
  }
}
