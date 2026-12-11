// 이동 · 마을 휴식 · NPC 대화
import { inRoom } from './guards.js';

export const worldHandlers = {
  move: inRoom((room, name, m) => room.move(name, m.dir)),
  rest: inRoom((room, name) => room.rest(name)),
  talk: inRoom((room, name) => room.talk(name)),
};
