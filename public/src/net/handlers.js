// [서버 메시지 종류 → 처리] 목록. 처리는 store에 반영하고, 화면 이동만 router로 한다.
// 새 메시지 = 아래에 항목 하나.
import { showToast } from '../common/Toast.js';
import { ENTRY_PATHS, saveName } from './session.js';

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
      store.set({ room: null, game: null, logEvent: { replace: true, entries: [] } });
      router.navigate('/lobby');
    },

    log: (m) => store.set({ logEvent: m }),
    state: (m) => store.set({ game: m }),
  };
}
