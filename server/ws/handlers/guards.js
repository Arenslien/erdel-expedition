// 처리 함수 앞에 붙이는 조건: 로그인했는가, 방에 들어가 있는가
import { sendError } from '../send.js';

export const needLogin = (fn) => (ws, m) => (ws.name ? fn(ws, m) : sendError(ws, '먼저 로그인하세요.'));

// 방 안에서만 쓰는 메시지: fn(room, 닉네임, 메시지)
export const inRoom = (fn) => needLogin((ws, m) => (ws.room ? fn(ws.room, ws.name, m) : sendError(ws, '방에 먼저 들어가세요.')));
