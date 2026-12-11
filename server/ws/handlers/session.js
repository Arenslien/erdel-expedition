// 로그인 · 방 만들기/참가/나가기
import { CLASSES, BASE_SKILLS } from '../../game/data/index.js';
import { newChar, validName } from '../../game/character/character.js';
import { store } from '../../game/save/store.js';
import { aiStatus } from '../../game/ai.js';
import { online } from '../sessions.js';
import { createRoom, findRoom, joinRoom, leaveRoom } from '../rooms.js';
import { send, sendError } from '../send.js';
import { needLogin } from './guards.js';

function login(ws, m) {
  const name = String(m.name || '').trim();
  if (!validName(name)) return sendError(ws, '닉네임은 정확히 2글자! (공백·특수문자 제외)');
  const other = online.get(name);
  if (other && other !== ws && other.readyState === 1) return sendError(ws, '이미 접속 중인 닉네임입니다.');

  let char = store.get(name);
  if (!char) {
    if (!m.cls || !CLASSES[m.cls]) return send(ws, { t: 'need_class', name, classes: CLASSES, skills: BASE_SKILLS });
    char = newChar(name, m.cls);
    store.put(char);
  }
  char.pendingChoices = (char.pendingChoices || []).filter((s) => !s.loading);
  ws.name = name;
  online.set(name, ws);
  send(ws, { t: 'login_ok', name, cls: char.cls, clsName: CLASSES[char.cls].name, level: char.level, ai: aiStatus() });
}

export const sessionHandlers = {
  login,
  create_room: needLogin((ws) => {
    leaveRoom(ws);
    joinRoom(ws, createRoom());
  }),
  join_room: needLogin((ws, m) => {
    const room = findRoom(m.code);
    if (!room) return sendError(ws, '그런 방이 없습니다. 코드를 확인하세요.');
    if (ws.room === room) return;
    leaveRoom(ws);
    joinRoom(ws, room);
  }),
  leave_room: needLogin((ws) => {
    leaveRoom(ws);
    send(ws, { t: 'left' });
  }),
};
