// 스모크 테스트 — 리팩토링 전후로 게임 동작이 그대로인지 확인한다.
// 실제 서버를 임시 포트·임시 저장 파일·AI 끔 상태로 띄우고, 2명이 접속해 한 판을 돌린다.
// 실행: npm test
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 3200 + Math.floor(Math.random() * 600);
const SAVE_FILE = path.join(os.tmpdir(), `erdel-smoke-${process.pid}.json`);
const BASE = `http://localhost:${PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ───────── 결과 기록 ─────────
let failed = 0;
function check(label, ok, detail = '') {
  if (!ok) failed++;
  console.log(`${ok ? '  ✓' : '  ✗'} ${label}${!ok && detail ? `  → ${detail}` : ''}`);
}
const section = (title) => console.log(`\n■ ${title}`);

// ───────── 서버 ─────────
// package.json의 start 명령(node <파일>)을 그대로 써서, 시작 파일이 옮겨져도 테스트는 고치지 않는다.
function startServer() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const [, entry] = pkg.scripts.start.split(/\s+/);
  const env = { ...process.env, PORT: String(PORT), SAVE_FILE, GEMINI_API_KEY: '', GROQ_API_KEY: '' };
  const proc = spawn(process.execPath, [entry], { cwd: ROOT, env });
  let out = '';
  proc.stdout.on('data', (d) => { out += d; });
  proc.stderr.on('data', (d) => { out += d; });
  const ready = new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('서버가 10초 안에 켜지지 않음\n' + out)), 10000);
    proc.stdout.on('data', () => { if (out.includes(`localhost:${PORT}`)) { clearTimeout(t); resolve(); } });
    proc.on('exit', (code) => reject(new Error(`서버가 종료됨 (코드 ${code})\n${out}`)));
  });
  return { proc, ready, output: () => out };
}

// ───────── 테스트용 플레이어 ─────────
class Player {
  constructor(name) {
    this.name = name;
    this.msgs = [];
    this.state = null;
  }

  async connect() {
    this.ws = new WebSocket(`ws://localhost:${PORT}`);
    this.ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      this.msgs.push(m);
      if (m.t === 'state') this.state = m;
    });
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
  }

  send(msg) { this.ws.send(JSON.stringify(msg)); }
  mark() { return this.msgs.length; }

  // from 이후에 온 메시지 중 조건에 맞는 첫 메시지를 기다린다
  async waitMsg(pred, { from = 0, timeout = 5000 } = {}) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const hit = this.msgs.slice(from).find(pred);
      if (hit) return hit;
      await sleep(30);
    }
    return null;
  }

  // from 이후에 온 로그 항목 중 조건에 맞는 것
  async waitLog(pred, opts) {
    const m = await this.waitMsg((x) => x.t === 'log' && x.entries.some(pred), opts);
    return m ? m.entries.find(pred) : null;
  }

  async waitState(pred, timeout = 5000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (this.state && pred(this.state)) return this.state;
      await sleep(30);
    }
    return null;
  }

  async login(cls) {
    const from = this.mark();
    this.send({ t: 'login', name: this.name, cls });
    return this.waitMsg((m) => m.t === 'login_ok' || m.t === 'need_class' || m.t === 'error', { from });
  }

  close() { this.ws?.close(); }
}

// ───────── 전투 한 판 ─────────
// 각자 살아 있는 첫 적을 공격한다. 첫 턴에는 A가 자유 행동(/이름 행동)을 쓴다.
async function fightOnce(players, { freeActionBy } = {}) {
  const end = Date.now() + 90000;
  let usedFree = false;
  while (Date.now() < end) {
    const s = players[0].state;
    if (s.mode !== 'combat') return true;
    for (const p of players) {
      const c = p.state?.combat;
      const me = p.state?.party.find((x) => x.name === p.name);
      if (!c || c.resolving || c.myChoice || !me || me.hp <= 0) continue;
      if (freeActionBy === p && !usedFree) {
        usedFree = true;
        p.send({ t: 'text', text: `/${p.name} 방패로 적의 머리를 힘껏 내려친다` });
        continue;
      }
      const target = c.enemies.find((e) => e.hp > 0);
      if (target) p.send({ t: 'act', action: { type: 'attack', target: target.id } });
    }
    await sleep(150);
  }
  return false;
}

// 마을 옆 초원 두 칸을 오가며 전투가 날 때까지 걷는다
async function walkUntilCombat(a, maxMoves = 60) {
  for (let i = 0; i < maxMoves; i++) {
    if (a.state.mode === 'combat') return true;
    const { x } = a.state.world;
    const dir = x <= 5 ? '동' : '서';
    a.send({ t: 'move', dir });
    await sleep(760);
  }
  return a.state.mode === 'combat';
}

// ───────── 시나리오 ─────────
async function run() {
  section('HTTP');
  const health = await fetch(`${BASE}/health`).then((r) => r.text()).catch((e) => String(e));
  check('/health 가 ok', health === 'ok', health);
  const page = await fetch(`${BASE}/`).then((r) => r.text()).catch(() => '');
  check('/ 가 게임 페이지(index.html)', page.includes('<title>에르델 원정기</title>'));
  for (const url of ['/login', '/class', '/lobby', '/game/AB12']) {
    const html = await fetch(`${BASE}${url}`).then((r) => r.text()).catch(() => '');
    check(`화면 주소 ${url} 도 같은 페이지`, html.includes('<title>에르델 원정기</title>'));
  }
  const css = await fetch(`${BASE}/src/styles/base.css`);
  check('정적 파일(base.css)', css.status === 200 && css.headers.get('content-type').includes('text/css'));
  // 화면 모듈: index.html → main.js → 각 import 가 전부 200 + javascript 인지 (빌드 없이 브라우저가 그대로 불러오므로)
  const seen = new Set();
  const unloaded = [];
  const walk = async (url) => {
    if (seen.has(url)) return;
    seen.add(url);
    const res = await fetch(`${BASE}${url}`);
    if (res.status !== 200 || !res.headers.get('content-type').includes('javascript')) { unloaded.push(url); return; }
    const src = await res.text();
    for (const [, rel] of src.matchAll(/^import .* from '([^']+)';$/gm)) await walk(new URL(rel, `http://x${url}`).pathname);
    for (const [, rel] of src.matchAll(/^  static css = new URL\('([^']+\.css)', import\.meta\.url\);$/gm)) {
      const cssUrl = new URL(rel, `http://x${url}`).pathname;
      const r = await fetch(`${BASE}${cssUrl}`);
      if (r.status !== 200) unloaded.push(cssUrl);
    }
  };
  await walk('/src/main.js');
  check(`화면 모듈 ${seen.size}개와 css 모두 불러옴`, seen.size > 10 && !unloaded.length, unloaded.join(', '));
  const missing = await fetch(`${BASE}/game/AB12/extra`);
  check('없는 주소는 404', missing.status === 404, String(missing.status));
  const escape = await fetch(`${BASE}/..%2f..%2fpackage.json`);
  check('public 밖 파일은 못 읽음', escape.status !== 200, String(escape.status));

  section('로그인 · 직업 선택');
  const a = new Player('가나');
  const b = new Player('다라');
  await a.connect();
  await b.connect();

  let from = a.mark();
  a.send({ t: 'login', name: '가나다' });
  const bad = await a.waitMsg((m) => m.t === 'error', { from });
  check('3글자 닉네임은 거절', bad && bad.msg.includes('2글자'), bad?.msg);

  const need = await a.login();
  check('새 닉네임은 직업 선택 요청', need?.t === 'need_class' && !!need.classes.knight, need?.t);
  const okA = await a.login('knight');
  check('기사로 로그인', okA?.t === 'login_ok' && okA.cls === 'knight', okA?.t);
  check('AI가 꺼진 상태 (실제 API 호출 없음)', okA?.ai?.includes('규칙 기반만'), okA?.ai);
  const okB = await b.login('priest');
  check('사제로 로그인', okB?.t === 'login_ok' && okB.cls === 'priest', okB?.t);

  section('방 만들기 · 참가');
  from = a.mark();
  a.send({ t: 'create_room' });
  const joined = await a.waitMsg((m) => m.t === 'joined', { from });
  check('방 생성 + 4글자 코드', /^[A-Z0-9]{4}$/.test(joined?.code || ''), joined?.code);
  from = b.mark();
  b.send({ t: 'join_room', code: joined.code.toLowerCase() });
  const joinedB = await b.waitMsg((m) => m.t === 'joined', { from });
  check('소문자 코드로도 참가', joinedB?.code === joined.code);
  const two = await a.waitState((s) => s.party.length === 2);
  check('파티 2명', !!two);
  check('시작 위치는 마을 (4,4)', a.state.world.x === 4 && a.state.world.y === 4 && a.state.world.tile.village);

  section('채팅 · /행동');
  from = b.mark();
  a.send({ t: 'text', text: '안녕하세요' });
  const chat = await b.waitLog((e) => e.kind === 'chat' && e.name === '가나', { from });
  check('일반 채팅이 상대에게 전달', chat?.text === '안녕하세요', chat?.text);

  from = a.mark();
  a.send({ t: 'text', text: '/다라 춤을 춘다' });
  const wrong = await a.waitMsg((m) => m.t === 'error', { from });
  check('남의 닉네임으로 행동은 거절', wrong?.msg.includes('자기 닉네임'), wrong?.msg);

  from = b.mark();
  a.send({ t: 'text', text: '/가나 주변을 살핀다' });
  const act = await b.waitLog((e) => e.kind === 'action' && e.name === '가나', { from });
  check('/행동 이 행동 로그로 표시', act?.text === '주변을 살핀다', act?.text);
  const judged = await b.waitLog((e) => e.kind === 'ai' && e.name === '가나', { from, timeout: 8000 });
  check('/행동 결과 판정 (주사위 + 묘사)', !!judged && typeof judged.total === 'number' && !!judged.text, JSON.stringify(judged));
  check('AI 꺼짐 → 규칙 판정', judged?.ai === false, String(judged?.ai));

  from = a.mark();
  a.send({ t: 'text', text: '/가나 또 살핀다' });
  const cool = await a.waitMsg((m) => m.t === 'error', { from });
  check('연속 /행동은 대기 시간 안내', cool?.msg.includes('초 뒤에'), cool?.msg);

  section('마을: 휴식 · 상점');
  from = a.mark();
  a.send({ t: 'rest' });
  const rest = await a.waitLog((e) => e.kind === 'system' && e.text.includes('완전 회복'), { from });
  check('휴식', !!rest);
  check('마을 상점 목록', a.state.shop?.items.some((i) => i.id === 'potion'));
  const gold0 = a.state.me.gold;
  const price = a.state.shop.items.find((i) => i.id === 'potion').price;
  a.send({ t: 'buy', id: 'potion' });
  const bought = await a.waitState((s) => s.me.gold === gold0 - price);
  check(`포션 구매 (-${price}G)`, !!bought && bought.me.items.some((i) => i.id === 'potion'));

  section('이동 · 전투 · 성장');
  from = a.mark();
  a.send({ t: 'move', dir: '동' });
  const moved = await a.waitState((s) => s.world.x === 5 || s.mode === 'combat');
  check('동쪽으로 이동', !!moved);
  const moveLog = await a.waitLog((e) => e.kind === 'move', { from });
  check('이동 로그', moveLog?.text.includes('동쪽'), moveLog?.text);
  await sleep(760);
  check('마을 밖은 상점 없음', a.state.mode !== 'explore' || a.state.shop === null);

  let fights = 0, wins = 0, wipes = 0, usedFree = false;
  while (a.state.me.level < 2 && fights < 8) {
    if (!(await walkUntilCombat(a))) break;
    fights++;
    if (fights === 1) {
      const turn = await a.waitLog((e) => e.kind === 'turn', { from: 0 });
      check('전투 시작 + 턴 안내', !!turn && !!a.state.combat?.enemies.length);
    }
    const before = a.mark();
    const done = await fightOnce([a, b], { freeActionBy: usedFree ? null : a });
    usedFree = true;
    if (!done) { check('전투가 90초 안에 끝남', false); break; }
    if (await a.waitLog((e) => e.text.includes('승리'), { from: before, timeout: 500 })) wins++;
    if (await a.waitLog((e) => e.text.includes('전멸'), { from: before, timeout: 100 })) wipes++;
    await sleep(800);
  }
  console.log(`    (전투 ${fights}번 · 승리 ${wins} · 전멸 ${wipes})`);
  const freeLog = await a.waitLog((e) => e.kind === 'free' || (e.kind === 'system' && e.text.includes('자유 행동')), { from: 0, timeout: 100 });
  check('전투 중 /행동 = 자유 행동 판정', !!freeLog);
  check('승리 보상 (경험치·골드)', wins > 0);
  check('레벨 업 (Lv2)', a.state.me.level >= 2, `Lv${a.state.me.level}`);

  if (a.state.me.level >= 2) {
    const pend = await a.waitState((s) => s.me.pending && !s.me.pending.loading, 5000);
    check('레벨 업 스킬 후보 생성', pend?.me.pending.candidates.length > 0);
    if (pend) {
      const cand = pend.me.pending.candidates[0];
      from = a.mark();
      const replaceId = cand.kind === 'passive' ? pend.me.pending.replacePassive[0]?.id : pend.me.pending.replaceActive[0]?.id;
      a.send({ t: 'choose_skill', index: 0, replaceId });
      const learned = await a.waitLog((e) => e.kind === 'levelup' && e.text.includes('익혔다'), { from });
      check(`스킬 습득 [${cand.name}]`, !!learned);
      const has = [...a.state.me.skills, ...a.state.me.passives].some((s) => s.name === cand.name);
      check('상태에 새 스킬 반영', has);
    }
  }

  section('퇴장 · 저장 · 재접속');
  from = a.mark();
  b.send({ t: 'leave_room' });
  const left = await b.waitMsg((m) => m.t === 'left', { from: 0 });
  check('방 나가기', !!left);
  const leftLog = await a.waitLog((e) => e.kind === 'system' && e.text.includes('떠났다'), { from });
  check('남은 사람에게 퇴장 안내', !!leftLog);

  const levelA = a.state.me.level;
  a.close();
  await sleep(400);
  const a2 = new Player('가나');
  await a2.connect();
  const again = await a2.login();
  check('같은 닉네임 재접속 → 캐릭터 이어짐', again?.t === 'login_ok' && again.level === levelA, `${again?.t} Lv${again?.level}`);
  a2.close();
  b.close();
  await sleep(1500);
  const saved = fs.existsSync(SAVE_FILE) ? fs.readFileSync(SAVE_FILE, 'utf8') : '';
  check('저장 파일에 캐릭터 기록', saved.includes('가나') && saved.includes('다라'));
}

// ───────── 실행 ─────────
const server = startServer();
try {
  await server.ready;
  console.log(`에르델 원정기 스모크 테스트 (포트 ${PORT})`);
  await run();
  const crashes = server.output().match(/서버 오류|TypeError|ReferenceError/g);
  section('서버 로그');
  check('서버 오류 없음', !crashes, server.output().slice(-800));
} catch (e) {
  failed++;
  console.error('\n✗ 테스트 중단:', e.message);
} finally {
  server.proc.kill();
  fs.rmSync(SAVE_FILE, { force: true });
  fs.rmSync(SAVE_FILE + '.tmp', { force: true });
}
console.log(failed ? `\n실패 ${failed}개` : '\n모두 통과');
process.exit(failed ? 1 : 0);
