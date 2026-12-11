// 채팅 · /행동 입력
import { inRoom } from './guards.js';

export const chatHandlers = {
  text: inRoom((room, name, m) => room.chat.handleText(name, m.text)),
  typing: inRoom((room, name) => room.chat.typing(name)),
};
