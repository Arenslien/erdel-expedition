// 에르델 원정기 — 멀티플레이 텍스트 RPG 서버
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch { /* .env 없음 */ }

const { CLASSES, BASE_SKILLS } = await import('./game/data/index.js');
const { newChar, validName } = await import('./game/character/character.js');
const { Room } = await import('./game/room.js');
const { store } = await import('./game/save/store.js');
const { aiStatus } = await import('./game/ai.js');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC = path.join(ROOT, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/health') { res.writeHead(200); return res.end('ok'); }
  const file = path.normalize(path.join(PUBLIC, url === '/' ? 'index.html' : url));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
const rooms = new Map();
const online = new Map(); // name -> ws

function makeCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do c = Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
  while (rooms.has(c));
  return c;
}
const send = (ws, msg) => ws.readyState === 1 && ws.send(JSON.stringify(msg));

function joinRoom(ws, room) {
  const char = store.get(ws.name);
  const err = room.addMember(ws, char);
  if (err) return send(ws, { t: 'error', msg: err });
  ws.room = room;
  send(ws, { t: 'joined', code: room.code });
  room.broadcastState();
}

function leave(ws) {
  if (ws.room) { ws.room.removeMember(ws.name); ws.room = null; }
}

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    try { handle(ws, m); } catch (e) { console.error(e); send(ws, { t: 'error', msg: '서버 오류: ' + e.message }); }
  });
  ws.on('close', () => {
    leave(ws);
    if (ws.name && online.get(ws.name) === ws) online.delete(ws.name);
    store.save();
  });
});

function handle(ws, m) {
  if (m.t === 'login') {
    const name = String(m.name || '').trim();
    if (!validName(name)) return send(ws, { t: 'error', msg: '닉네임은 정확히 2글자! (공백·특수문자 제외)' });
    const other = online.get(name);
    if (other && other !== ws && other.readyState === 1) return send(ws, { t: 'error', msg: '이미 접속 중인 닉네임입니다.' });
    let char = store.get(name);
    if (!char) {
      if (!m.cls || !CLASSES[m.cls]) return send(ws, { t: 'need_class', name, classes: CLASSES, skills: BASE_SKILLS });
      char = newChar(name, m.cls);
      store.put(char);
    }
    char.pendingChoices = (char.pendingChoices || []).filter((s) => !s.loading);
    ws.name = name;
    online.set(name, ws);
    return send(ws, { t: 'login_ok', name, cls: char.cls, clsName: CLASSES[char.cls].name, level: char.level, ai: aiStatus() });
  }
  if (!ws.name) return send(ws, { t: 'error', msg: '먼저 로그인하세요.' });

  if (m.t === 'create_room') {
    leave(ws);
    const room = new Room(makeCode(), (r) => rooms.delete(r.code));
    rooms.set(room.code, room);
    return joinRoom(ws, room);
  }
  if (m.t === 'join_room') {
    const room = rooms.get(String(m.code || '').trim().toUpperCase());
    if (!room) return send(ws, { t: 'error', msg: '그런 방이 없습니다. 코드를 확인하세요.' });
    if (ws.room === room) return;
    leave(ws);
    return joinRoom(ws, room);
  }
  if (m.t === 'leave_room') { leave(ws); return send(ws, { t: 'left' }); }

  const room = ws.room;
  if (!room) return send(ws, { t: 'error', msg: '방에 먼저 들어가세요.' });
  const n = ws.name;
  switch (m.t) {
    case 'text': return room.handleText(n, m.text);
    case 'typing': return room.typing(n);
    case 'move': return room.move(n, m.dir);
    case 'act': return room.combatAction(n, m.action);
    case 'rest': return room.rest(n);
    case 'talk': return room.talk(n);
    case 'buy': return room.buy(n, m.id);
    case 'use_item': return room.useItem(n, m.id, m.target);
    case 'equip': return room.equip(n, m.id);
    case 'enter_dungeon': return room.enterDungeon(n);
    case 'next_room': return room.nextRoom(n);
    case 'leave_dungeon': return room.leaveDungeon(n);
    case 'open_chest': return room.openChest(n);
    case 'choose_skill': return room.chooseSkill(n, Number(m.index), m.replaceId);
  }
}

// 끊긴 연결 정리
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 30000);

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { store.flushNow(); process.exit(0); });

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`\n❌ ${PORT}번 포트를 이미 다른 프로그램(아마 켜져 있는 다른 게임 서버)이 쓰고 있습니다.`);
    console.error('   - 기존 서버 창에서 Ctrl + C 로 끄거나');
    console.error(`   - 다른 포트로 켜세요:  $env:PORT=${PORT + 1}; npm start\n`);
    process.exit(1);
  }
  throw e;
});
wss.on('error', () => {}); // 포트 오류는 위에서 안내

server.listen(PORT, () => {
  console.log(`⚔ 에르델 원정기 서버: http://localhost:${PORT}`);
  console.log(`🤖 AI 게임마스터: ${aiStatus()}`);
});
