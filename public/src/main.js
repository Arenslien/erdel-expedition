// 시작점: store · socket · router · 화면 자리를 잇는다
import { Store } from './core/Store.js';
import { Socket } from './core/Socket.js';
import { Router } from './core/Router.js';
import { Component } from './core/Component.js';
import { ScreenHost } from './core/ScreenHost.js';
import { $ } from './core/dom.js';
import { ROUTES } from './routes.js';
import { createHandlers } from './net/handlers.js';
import { savedName } from './net/session.js';
import { Toast } from './common/Toast.js';
import { ConnBanner } from './common/ConnBanner.js';
import { BossKey } from './common/BossKey.js';

const store = new Store({
  name: savedName(), // 닉네임 (저장돼 있으면 자동 로그인)
  loggedIn: false,
  profile: null,     // login_ok: 직업·레벨·AI 상태
  classData: null,   // need_class: 직업 선택 화면 내용
  afterLogin: null,  // 로그인 전에 가려던 주소
  room: null,        // 들어가 있는 방 코드
  game: null,        // 서버 state
  deadline: 0,       // 전투 턴 마감 시각 (내 시계)
  logs: [],          // 받은 로그 (최근 400줄)
  logEvent: null,    // 방금 받은 log 묶음
  pick: null,        // 전투 행동 바에서 고르는 중인 것 (screens/game/actionPick.js)
  tab: 'stat',       // 상태창 탭
  modal: null,       // 열린 모달 { kind, ...props }
  suppressChoice: null, // '나중에'를 누른 스킬 후보 키
  connected: null,
  toast: null,
});

const app = { store };
const router = new Router(ROUTES.map((r) => ({ path: r.path, enter: (params) => enterRoute(r, params) })), { fallback: '/' });
const socket = new Socket({
  handlers: createHandlers({ store, router }),
  onOpen() {
    store.set({ connected: true });
    if (store.get('name')) socket.send({ t: 'login', name: store.get('name') });
  },
  onClose() {
    // 다시 연결되면 지금 주소의 화면·방으로 다시 들어간다
    store.set({ connected: false, loggedIn: false, room: null });
  },
});
Object.assign(app, { router, socket });
Component.ctx = app;

const host = new ScreenHost($('#app'));

function enterRoute(route, params) {
  if (route.auth && !store.get('loggedIn')) {
    store.set({ afterLogin: location.pathname });
    if (!store.get('name')) router.navigate('/login', { replace: true });
    return; // 저장된 닉네임으로 자동 로그인 중 → login_ok가 이 주소로 다시 보낸다
  }
  const res = route.enter ? route.enter(params, app) : true;
  if (typeof res === 'string') return router.navigate(res, { replace: true });
  if (res === false || !route.screen) return;
  host.show(route.screen, params);
}

new Toast().mount(document.body);
new ConnBanner().mount(document.body);
new BossKey().mount(document.body);
localStorage.removeItem('erdel_room'); // 예전 버전의 방 기억 (이제 주소가 방을 기억한다)
router.resolve();
socket.connect();
