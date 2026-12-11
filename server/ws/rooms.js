// 열려 있는 방 목록: 만들기·찾기·입장·퇴장
import { Room } from '../game/Room.js';
import { store } from '../game/save/store.js';
import { send, sendError } from './send.js';

const rooms = new Map();
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeCode() {
  let code;
  do code = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  while (rooms.has(code));
  return code;
}

export function createRoom() {
  const room = new Room(makeCode(), (r) => rooms.delete(r.code));
  rooms.set(room.code, room);
  return room;
}

export function findRoom(code) {
  return rooms.get(String(code || '').trim().toUpperCase()) || null;
}

export function joinRoom(ws, room) {
  const err = room.addMember(ws, store.get(ws.name));
  if (err) return sendError(ws, err);
  ws.room = room;
  send(ws, { t: 'joined', code: room.code });
  room.broadcastState();
}

export function leaveRoom(ws) {
  if (!ws.room) return;
  ws.room.removeMember(ws.name);
  ws.room = null;
}
