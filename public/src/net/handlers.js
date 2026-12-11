// [서버 메시지 종류 → 처리] 목록. 처리는 store에 반영하고, 화면 이동만 router로 한다.
// 새 메시지 = 아래에 항목 하나.
import { showToast } from '../common/Toast.js';
import { ENTRY_PATHS, saveName } from './session.js';

const MAX_LOGS = 400;

export function createHandlers({ store, router }) {
  const path = () => location.pathname;

  return {
    need_class(m) {
      store.set({ classData: m });
      router.navigate('/class');
    },

    login_ok(m) {
      saveName(m.name);
      store.set({ loggedIn: true, name: m.name, profile: { clsName: m.clsName, level: m.level, ai: m.ai } });
      const target = store.get('afterLogin') || (ENTRY_PATHS.includes(path()) ? '/lobby' : path());
      store.set({ afterLogin: null });
      router.navigate(target, { replace: true });
    },

    error(m) {
      if (!store.get('loggedIn') && /닉네임|이미 접속/.test(m.msg)) {
        saveName('');
        store.set({ name: '' });
        router.navigate('/login', { replace: true });
      }
      // 방 참가 실패 (없는 방·가득 참) → 로비로
      if (store.get('loggedIn') && !store.get('room') && path().startsWith('/game/')) router.navigate('/lobby', { replace: true });
      showToast(store, m.msg);
    },

    toast: (m) => showToast(store, m.msg, true),

    joined(m) {
      store.set({ room: m.code });
      // 주소로 들어온 경우(/game/ab12)는 대문자 주소로 바꾸기만 하고 기록은 남기지 않는다
      router.navigate(`/game/${m.code}`, { replace: path().toUpperCase() === `/GAME/${m.code}` });
    },

    left() {
      store.set({ room: null, game: null, modal: null, pick: null, logs: [], logEvent: { replace: true, entries: [] } });
      router.navigate('/lobby');
    },

    // 로그는 store.logs에 쌓아 둔다 (방 입장 로그가 'joined'보다 먼저 와서, 채팅 화면이 뜨기 전에 도착하기 때문)
    log(m) {
      const logs = m.replace ? [] : store.get('logs');
      logs.push(...m.entries);
      if (logs.length > MAX_LOGS) logs.splice(0, logs.length - MAX_LOGS);
      store.set({ logs, logEvent: m });
    },
    // 전투 턴 마감 시각을 내 시계로 바꿔 두고, 턴이 바뀌었거나 전투가 끝났으면 고르던 행동을 비운다
    state(m) {
      const pick = store.get('pick');
      const stale = pick && (!m.combat || pick.turn !== m.combat.turn);
      store.set({ game: m, deadline: m.combat ? Date.now() + m.combat.remainingMs : 0, ...(stale ? { pick: null } : {}) });
    },
  };
}
