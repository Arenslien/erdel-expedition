// 입력창 글자 해석 (화면 없음). 실제 판정은 서버 chat/parseInput.js
// 채팅 = 그냥 입력,  행동 = '/닉네임 행동'

export const isAction = (text) => text.startsWith('/');

export const actionPrefix = (name) => `/${name} `;

export const placeholder = (name) => `채팅은 그냥 입력 · 행동은 /${name} 돌을 던진다`;

// 입력창이 비어 있을 때 방향키 → 이동 방향
export const MOVE_KEYS = { ArrowUp: '북', ArrowDown: '남', ArrowLeft: '서', ArrowRight: '동' };
