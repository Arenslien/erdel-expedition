// [주소 → 스크린] 목록. 새 화면 = 스크린 파일 하나 + 아래에 한 줄.
//   auth: 로그인해야 들어갈 수 있음 (아니면 /login, 로그인 뒤 이 주소로 돌아옴)
//   enter(params, app): 들어가기 전 확인. 주소 문자열 = 그리로 보냄, false = 서버 응답을 기다림
import { LoginScreen } from './screens/login/LoginScreen.js';
import { ClassScreen } from './screens/class/ClassScreen.js';
import { LobbyScreen } from './screens/lobby/LobbyScreen.js';
import { GameScreen } from './screens/game/GameScreen.js';

export const ROUTES = [
  { path: '/', enter: (p, { store }) => (store.get('loggedIn') ? '/lobby' : store.get('name') ? false : '/login') },
  { path: '/login', screen: LoginScreen },
  { path: '/class', screen: ClassScreen, enter: (p, { store }) => (store.get('classData') ? true : '/login') },
  { path: '/lobby', screen: LobbyScreen, auth: true, enter: leaveRoomFirst },
  { path: '/game/:code', screen: GameScreen, auth: true, enter: joinRoomFirst },
];

// 게임에서 뒤로 가기 → 방에서 나간다 ('left'가 오면 로비로)
function leaveRoomFirst(p, { store, socket }) {
  if (!store.get('room')) return true;
  socket.send({ t: 'leave_room' });
  return false;
}

// 주소의 방에 아직 없으면 참가 요청 ('joined'가 오면 이 주소로 다시 들어온다)
function joinRoomFirst({ code }, { store, socket }) {
  if (store.get('room') === code.toUpperCase()) return true;
  socket.send({ t: 'join_room', code });
  return false;
}
