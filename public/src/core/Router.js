// 주소 ↔ 화면 연결 (History API).
// routes: [{ path: '/game/:code', enter(params) {...} }] — 새 화면 = 목록에 한 줄 추가.
export class Router {
  constructor(routes, { fallback = '/' } = {}) {
    this.fallback = fallback;
    this.routes = routes.map((r) => ({ ...r, ...compile(r.path) }));
    window.addEventListener('popstate', () => this.resolve());
  }

  get path() {
    return location.pathname;
  }

  // 주소를 바꾸고 그 화면으로 들어간다. replace: 뒤로 가기 기록을 남기지 않음
  navigate(path, { replace = false } = {}) {
    if (path !== location.pathname) history[replace ? 'replaceState' : 'pushState'](null, '', path);
    this.resolve();
  }

  // 지금 주소에 맞는 화면으로 들어간다. 맞는 게 없으면 fallback으로
  resolve() {
    const hit = this.match(location.pathname);
    if (!hit) return this.navigate(this.fallback, { replace: true });
    hit.route.enter(hit.params);
  }

  match(path) {
    for (const route of this.routes) {
      const m = path.match(route.re);
      if (m) return { route, params: Object.fromEntries(route.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
    }
    return null;
  }
}

// '/game/:code' → 정규식 + 이름 목록 ['code']
function compile(path) {
  const keys = [];
  const src = path.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; });
  return { re: new RegExp(`^${src}$`), keys };
}
