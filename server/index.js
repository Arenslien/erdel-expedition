// 에르델 원정기 — 멀티플레이 텍스트 RPG 서버 시작점
import './env.js'; // 반드시 맨 처음: 아래 모듈들이 환경 변수를 읽는다
import http from 'node:http';
import { handleRequest } from './http/routes.js';
import { attachWebSocket } from './ws/connection.js';
import { store } from './game/save/store.js';
import { aiStatus } from './game/ai.js';

const PORT = Number(process.env.PORT || 3000);

const server = http.createServer(handleRequest);
attachWebSocket(server);

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`\n❌ ${PORT}번 포트를 이미 다른 프로그램(아마 켜져 있는 다른 게임 서버)이 쓰고 있습니다.`);
    console.error('   - 기존 서버 창에서 Ctrl + C 로 끄거나');
    console.error(`   - 다른 포트로 켜세요:  $env:PORT=${PORT + 1}; npm start\n`);
    process.exit(1);
  }
  throw e;
});

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { store.flushNow(); process.exit(0); });

server.listen(PORT, () => {
  console.log(`⚔ 에르델 원정기 서버: http://localhost:${PORT}`);
  console.log(`🤖 AI 게임마스터: ${aiStatus()}`);
});
