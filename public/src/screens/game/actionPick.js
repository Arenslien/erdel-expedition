// 전투 행동 바에서 '고르는 중'인 상태 (store.pick).
//   { k: 'attack' | 'skill' | 'item' } — 하위 메뉴,  { need: 'enemy'|'ally'|'downed', base: action } — 대상 고르기
// 턴이 바뀌거나 전투가 끝나면 비운다 (net/handlers.js state).
export function setPick(store, pick) {
  store.set({ pick: pick && { ...pick, turn: store.get('game')?.combat?.turn } });
}

export function act(store, send, action) {
  send({ t: 'act', action });
  store.set({ pick: null });
}
