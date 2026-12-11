// WebSocket 연결: 메시지를 handlers 목록으로 보내고, 끊기면 정리한다.
import { WebSocketServer } from 'ws';
import { store } from '../game/save/store.js';
import { HANDLERS } from './handlers/index.js';
import { online } from './sessions.js';
import { leaveRoom } from './rooms.js';
import { sendError } from './send.js';

const PING_MS = 30000;

function dispatch(ws, raw) {
  let m;
  try { m = JSON.parse(raw); } catch { return; }
  const handler = HANDLERS[m?.t];
  if (!handler) return;
  try {
    handler(ws, m);
  } catch (e) {
    console.error(e);
    sendError(ws, '서버 오류: ' + e.message);
  }
}

function onClose(ws) {
  leaveRoom(ws);
  if (ws.name && online.get(ws.name) === ws) online.delete(ws.name);
  store.save();
}

export function attachWebSocket(server) {
  const wss = new WebSocketServer({ server });
  wss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });
    ws.on('message', (raw) => dispatch(ws, raw));
    ws.on('close', () => onClose(ws));
  });
  wss.on('error', () => {}); // 포트 오류는 index.js에서 안내

  // 응답 없는 연결 정리
  setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      ws.ping();
    }
  }, PING_MS);
  return wss;
}
