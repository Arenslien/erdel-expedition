import { Router } from '/src/core/Router.js';

const $ = (s) => document.querySelector(s);
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return e;
}

let ws = null;
let S = null;
let myName = localStorage.getItem('erdel_name') || '';
let sub = null;
let subTurn = -1;
let typedTurn = -1;
let deadline = 0;
let tab = 'stat';
let suppressChoice = null;
let lastPendingKey = null;
let modalKind = null;
let loggedIn = false;    // 서버가 login_ok를 보냈는가
let currentRoom = null;  // 들어가 있는 방 코드
let classData = null;    // 직업 선택 화면에 그릴 need_class 내용
let afterLogin = null;   // 로그인 전에 가려던 주소 (로그인 뒤 이어서 이동)

// ───────── 연결 ─────────
function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onopen = () => {
    $('#conn').classList.add('hidden');
    if (myName) send({ t: 'login', name: myName });
  };
  ws.onmessage = (ev) => onMsg(JSON.parse(ev.data));
  ws.onclose = () => {
    loggedIn = false;
    currentRoom = null; // 다시 연결되면 지금 주소의 방에 다시 들어간다
    $('#conn').classList.remove('hidden');
    setTimeout(connect, 2000);
  };
}
const send = (m) => ws && ws.readyState === 1 && ws.send(JSON.stringify(m));

function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.classList.add('hidden');
  if (id) $(id).classList.remove('hidden');
}

// ───────── 화면 주소 ─────────
// 로그인이 필요한 화면: 아직이면 가려던 주소를 기억해 두고 로그인 화면으로
const needLogin = (enter) => (params) => {
  if (loggedIn) return enter(params);
  afterLogin = location.pathname;
  if (myName) show(null); // 저장된 닉네임으로 자동 로그인 중 → login_ok를 기다린다
  else router.navigate('/login', { replace: true });
};

const router = new Router([
  { path: '/', enter: () => {
    if (loggedIn) return router.navigate('/lobby', { replace: true });
    if (myName) return show(null); // 자동 로그인을 기다렸다가 로비로
    router.navigate('/login', { replace: true });
  } },
  { path: '/login', enter: () => show('#scr-login') },
  { path: '/class', enter: () => (classData ? showClasses(classData) : router.navigate('/login', { replace: true })) },
  { path: '/lobby', enter: needLogin(() => {
    if (currentRoom) return send({ t: 'leave_room' }); // 게임에서 뒤로 가기 → 방에서 나간다 ('left'가 오면 로비 표시)
    show('#scr-lobby');
  }) },
  { path: '/game/:code', enter: needLogin(({ code }) => {
    if (currentRoom === code.toUpperCase()) { show('#scr-game'); $('#in-say').focus(); return; }
    send({ t: 'join_room', code }); // 'joined'가 오면 게임 화면 표시
  }) },
], { fallback: '/' });

const ENTRY_PATHS = ['/', '/login', '/class'];

function toast(msg, info) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'show' + (info ? ' info' : '');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.className = info ? 'info' : ''), 2600);
}

function onMsg(m) {
  switch (m.t) {
    case 'need_class':
      classData = m;
      return router.navigate('/class');
    case 'login_ok': {
      loggedIn = true;
      myName = m.name;
      localStorage.setItem('erdel_name', myName);
      $('#lobby-hello').textContent = `${m.name} (${m.clsName} Lv${m.level}) 어서 오세요!`;
      $('#lobby-ai').textContent = '🤖 AI 게임마스터: ' + m.ai;
      const target = afterLogin || (ENTRY_PATHS.includes(location.pathname) ? '/lobby' : location.pathname);
      afterLogin = null;
      return router.navigate(target, { replace: true });
    }
    case 'error':
      if (!loggedIn && /닉네임|이미 접속/.test(m.msg)) {
        localStorage.removeItem('erdel_name');
        myName = '';
        router.navigate('/login', { replace: true });
      }
      // 방 참가 실패 (없는 방·가득 참) → 로비로
      if (loggedIn && !currentRoom && location.pathname.startsWith('/game/')) router.navigate('/lobby', { replace: true });
      return toast(m.msg);
    case 'toast': return toast(m.msg, true);
    case 'joined':
      currentRoom = m.code;
      // 주소로 들어온 경우(/game/ab12)는 대문자 주소로 바꾸기만 하고 기록은 남기지 않는다
      return router.navigate(`/game/${m.code}`, { replace: location.pathname.toUpperCase() === `/GAME/${m.code}` });
    case 'left':
      currentRoom = null;
      S = null;
      $('#log').innerHTML = '';
      return router.navigate('/lobby');
    case 'log':
      if (m.replace) $('#log').innerHTML = '';
      for (const e of m.entries) addLog(e);
      return;
    case 'state':
      S = m;
      deadline = m.combat ? Date.now() + m.combat.remainingMs : 0;
      return render();
  }
}

// ───────── 로그인 / 직업 / 로비 ─────────
$('#f-login').addEventListener('submit', (e) => {
  e.preventDefault();
  const n = $('#in-name').value.trim();
  if ([...n].length !== 2) return toast('닉네임은 정확히 2글자!');
  myName = n;
  send({ t: 'login', name: n });
});

function showClasses(m) {
  $('#cls-name').textContent = m.name;
  const box = $('#cls-list');
  box.innerHTML = '';
  for (const [id, c] of Object.entries(m.classes)) {
    const b = c.base;
    box.append(h('button', { class: 'cls-card', onclick: () => send({ t: 'login', name: m.name, cls: id }) },
      h('b', {}, c.name), ` · ${c.role}`,
      h('div', { class: 'stats' }, `HP ${b.hp} MP ${b.mp} ATK ${b.atk} MAG ${b.mag} DEF ${b.def} RES ${b.res} SPD ${b.spd} 치명 ${b.crit}% 회피 ${b.eva}%`),
      h('div', { class: 'sk' }, '기본 스킬: ' + c.skills.map((s) => m.skills[s].name).join(', ')),
    ));
  }
  show('#scr-class');
}

$('#b-create').addEventListener('click', () => send({ t: 'create_room' }));
$('#f-join').addEventListener('submit', (e) => { e.preventDefault(); send({ t: 'join_room', code: $('#in-code').value }); });
$('#b-logout').addEventListener('click', () => { localStorage.removeItem('erdel_name'); location.href = '/login'; });
$('#b-leave').addEventListener('click', () => { if (confirm('원정대를 떠날까요? (캐릭터는 저장됩니다)')) send({ t: 'leave_room' }); });

// ───────── 로그 ─────────
function addLog(e) {
  const log = $('#log');
  const near = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  const d = h('div', { class: 'l l-' + e.kind });
  if (e.kind === 'chat') d.append(h('span', { class: 'nm' }, e.name), ': ', e.text);
  else if (e.kind === 'action') d.append(h('span', { class: 'nm' }, e.name), ' ', e.text);
  else if (e.kind === 'npc') d.append(h('span', { class: 'nm' }, e.npc), ': ', e.text);
  else if (e.kind === 'ai') {
    d.append(h('span', { class: 'badge', title: e.ai ? 'AI 게임마스터' : '규칙 판정' }, `🎲 ${e.total} ${e.tier}`), e.text);
    if (e.result) d.append(h('span', { class: 'res' }, '  → ' + e.result));
  } else d.textContent = e.text;
  log.append(d);
  while (log.children.length > 400) log.firstChild.remove();
  if (near) log.scrollTop = log.scrollHeight;
}

// ───────── 렌더 ─────────
// 텍스트 막대: HP ■■■■■■■■□□ (78 / 105)
// 칸(라벨 · 막대 · 수치)으로 나눠 돌려준다 — 격자 정렬용
function barParts(label, a, b, cells = 10) {
  const ratio = Math.max(0, Math.min(1, a / Math.max(1, b)));
  let full = Math.round(ratio * cells);
  if (a > 0 && full === 0) full = 1;
  return [
    h('span', { class: 'g-lb' }, label),
    h('span', { class: 'g-cells' }, '■'.repeat(full) + '□'.repeat(cells - full)),
    h('span', { class: 'g-num' }, `(${a} / ${b})`),
  ];
}
function tbar(label, a, b, cells = 10) {
  return h('div', { class: 'tbar' }, barParts(label, a, b, cells));
}

function render() {
  if (!S) return;
  const w = S.world;
  $('#hud-loc').textContent = `📍 ${w.biome} (${w.x},${w.y})${w.lv ? ` · 권장 Lv${w.lv[0]}~${w.lv[1]}` : ''}`;
  $('#hud-env').textContent = `${w.weatherIcon} ${w.weather} · 🌡${w.temp}℃ · ${w.night ? '🌙 밤' : '☀ 낮'}`;
  $('#hud-code').innerHTML = '';
  $('#hud-code').append('방 코드 ', h('b', {}, S.room.code));
  $('#in-say').placeholder = `채팅은 그냥 입력 · 행동은 /${myName} 돌을 던진다`;
  if (S.combat && S.combat.turn !== subTurn) { sub = null; subTurn = S.combat.turn; }
  if (!S.combat) sub = null;
  renderEnemies();
  renderBar();
  renderParty();
  renderMap();
  renderTab();
  maybeChoiceModal();
}

function renderEnemies() {
  const box = $('#enemies');
  if (!S.combat) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  box.innerHTML = '';
  for (const e of S.combat.enemies) {
    box.append(h('div', { class: 'enemy' + (e.isBoss ? ' boss' : '') + (e.hp <= 0 ? ' dead' : '') },
      h('div', { class: 'en' }, `${e.isBoss ? '👑 ' : ''}${e.name} `, h('span', { class: 'dim' }, `Lv${e.level}`)),
      tbar('HP', e.hp, e.maxHp),
      e.status.length ? h('div', { class: 'st' }, e.status.join(' · ')) : null,
    ));
  }
}

function btn(label, onclick, opts = {}) {
  return h('button', { onclick, disabled: opts.disabled, title: opts.title, class: opts.cls }, label);
}
const act = (action) => { send({ t: 'act', action }); sub = null; };

function renderBar() {
  const b = $('#bar');
  b.innerHTML = '';
  const me = S.me;
  const pendingBtn = me.pending && !me.pending.loading ? btn(`📘 스킬 선택 (Lv${me.pending.level})`, () => { suppressChoice = null; openChoiceModal(); }, { cls: 'primary' }) : null;
  const loadingLbl = me.pending?.loading ? h('span', { class: 'lbl' }, '📘 스킬 생성 중…') : null;

  if (S.mode === 'explore') {
    b.append(btn('↑ 북', () => send({ t: 'move', dir: '북' })), btn('↓ 남', () => send({ t: 'move', dir: '남' })),
      btn('← 서', () => send({ t: 'move', dir: '서' })), btn('→ 동', () => send({ t: 'move', dir: '동' })), h('span', { class: 'sep' }));
    const t = S.world.tile;
    if (t.village) b.append(btn('🛏 휴식', () => send({ t: 'rest' })));
    if (t.npc) b.append(btn('💬 대화', () => send({ t: 'talk' })));
    if (S.shop) b.append(btn('🛒 상점', openShop));
    if (t.dungeon) b.append(btn(`🕯 던전 입장`, () => send({ t: 'enter_dungeon' }), { cls: 'primary', title: t.dungeon }));
    if (pendingBtn) b.append(pendingBtn);
    if (loadingLbl) b.append(loadingLbl);
    return;
  }
  if (S.mode === 'dungeon' && S.dungeon) {
    const D = S.dungeon;
    b.append(h('span', { class: 'lbl' }, `${D.ancient ? '🗿' : '🕯'} ${D.name} [${D.step}/3]`));
    if (D.type === 'chest' && !D.chestOpened) b.append(btn('📦 상자 열기', () => send({ t: 'open_chest' })));
    if (D.done && D.step < 3) b.append(btn('🚪 다음 방', () => send({ t: 'next_room' }), { cls: 'primary' }));
    b.append(btn('↩ 던전 나가기', () => send({ t: 'leave_dungeon' }), { cls: 'danger' }));
    if (pendingBtn) b.append(pendingBtn);
    return;
  }
  if (S.mode === 'combat' && S.combat) return renderCombatBar(b);
}

function renderCombatBar(b) {
  const C = S.combat;
  const me = S.party.find((p) => p.name === myName);
  const alive = S.party.filter((p) => p.hp > 0).length;
  if (!me || me.hp <= 0) return b.append(h('span', { class: 'lbl' }, '💀 쓰러졌다… 동료를 믿자. (채팅은 가능)'));
  if (C.resolving) return b.append(h('span', { class: 'lbl' }, '⏳ 판정 중…'));
  if (C.myChoice) return b.append(h('span', { class: 'lbl' }, `✔ 선택 완료 — 파티원 대기 중 (${C.chosen.length}/${alive})`));

  const enemies = C.enemies.filter((e) => e.hp > 0);
  const cancel = btn('취소', () => { sub = null; renderBar(); });
  if (!sub) {
    b.append(
      btn('⚔ 공격', () => (enemies.length === 1 ? act({ type: 'attack', target: enemies[0].id }) : ((sub = { k: 'attack' }), renderBar()))),
      btn('✨ 스킬', () => { sub = { k: 'skill' }; renderBar(); }),
      btn('🧪 아이템', () => { sub = { k: 'item' }; renderBar(); }),
      btn('🛡 방어', () => act({ type: 'defend' })),
      btn('🏃 도망', () => act({ type: 'flee' }), { disabled: !C.canFlee, title: C.canFlee ? '' : '보스전에서는 도망칠 수 없다' }),
      h('span', { class: 'lbl' }, `또는 /${myName} 자유 행동${C.bonusUsed ? '' : ' (+5초)'}`),
    );
    return;
  }
  if (sub.k === 'attack' || sub.need === 'enemy') {
    b.append(h('span', { class: 'lbl' }, '대상:'));
    for (const e of enemies) b.append(btn(e.name, () => act({ ...sub.base, target: e.id })));
    return b.append(cancel);
  }
  if (sub.need === 'ally' || sub.need === 'downed') {
    const list = S.party.filter((p) => (sub.need === 'downed' ? p.hp <= 0 : p.hp > 0));
    b.append(h('span', { class: 'lbl' }, sub.need === 'downed' ? '부활 대상:' : '대상:'));
    if (!list.length) b.append(h('span', { class: 'lbl' }, '없음'));
    for (const p of list) b.append(btn(p.name, () => act({ ...sub.base, target: p.name })));
    return b.append(cancel);
  }
  if (sub.k === 'skill') {
    for (const s of S.me.skills.filter((s) => s.kind !== 'passive')) {
      const cd = C.cds[s.id] || 0;
      const lack = S.me.mp < s.mp;
      b.append(btn(`${s.name} ${cd ? `(${cd}턴)` : `MP${s.mp}`}`, () => {
        const base = { type: 'skill', skillId: s.id };
        if (s.target === 'none') return act(base);
        if (s.target === 'enemy' && enemies.length === 1) return act({ ...base, target: enemies[0].id });
        sub = { need: s.target, base }; renderBar();
      }, { disabled: cd > 0 || lack, title: s.detail }));
    }
    return b.append(cancel);
  }
  if (sub.k === 'item') {
    const items = S.me.items.filter((i) => i.usable);
    if (!items.length) b.append(h('span', { class: 'lbl' }, '쓸 수 있는 아이템이 없다'));
    for (const i of items) b.append(btn(`${i.name} ×${i.count}`, () => { sub = { need: i.target, base: { type: 'item', itemId: i.id } }; renderBar(); }, { title: i.desc }));
    return b.append(cancel);
  }
}

function renderParty() {
  const box = $('#party');
  box.innerHTML = '';
  for (const p of S.party) {
    const fx = S.combat?.partyFx?.[p.name] || [];
    const chosen = S.combat && S.combat.chosen.includes(p.name);
    // 3열 격자: [이름|HP|MP] [직업 Lv|막대|막대] [상태|수치|수치]
    box.append(h('div', { class: 'pm' + (p.name === myName ? ' me' : '') + (p.hp <= 0 ? ' down' : '') },
      h('b', { class: 'g-lb' }, p.name),
      h('span', { class: 'dim' }, `${p.clsName} Lv${p.level}`),
      h('span', { class: 'g-num' }, `${p.hp <= 0 ? '💀' : ''}${p.poison ? '🤢' : ''}${p.choosing ? '📘' : ''}${chosen ? ' ✔' : ''}`),
      barParts('HP', p.hp, p.maxHp), barParts('MP', p.mp, p.maxMp),
      fx.length ? h('div', { class: 'fx' }, fx.join(' · ')) : null,
    ));
  }
}

const BIOME_ICON = { S: '▲', F: '♣', G: '"', D: '∴', W: '~', H: 'H' };
function renderMap() {
  const box = $('#map');
  box.innerHTML = '';
  const w = S.world;
  $('#map-pos').textContent = `(${w.x},${w.y})`;
  const mk = {};
  for (const m of w.markers) mk[`${m.x},${m.y}`] = m;
  for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
    const ch = w.map[y][x];
    const m = mk[`${x},${y}`];
    const isMe = x === w.x && y === w.y;
    let txt = ch === '?' ? '·' : BIOME_ICON[ch];
    if (m) txt = m.type === 'npc' ? 'N' : m.type === 'dungeon' ? 'D' : 'A';
    if (isMe) txt = '@';
    box.append(h('span', { class: (ch === '?' ? '' : 'b-' + ch) + (isMe ? ' me' : '') + (m ? ' mk' : ''), title: m ? m.name : '' }, txt));
  }
}

for (const t of document.querySelectorAll('.tabs button')) {
  t.addEventListener('click', () => {
    tab = t.dataset.tab;
    for (const x of document.querySelectorAll('.tabs button')) x.classList.toggle('on', x === t);
    renderTab();
  });
}

function renderTab() {
  const box = $('#tab-body');
  box.innerHTML = '';
  const me = S.me;
  if (tab === 'stat') {
    const st = me.stats;
    box.append(...[
      h('div', {}, h('b', {}, `${me.name} — ${me.clsName}(${me.role}) Lv${me.level}`)),
      me.xpNext === null || me.xpNext > 1e9 ? h('div', { class: 'small dim' }, '최대 레벨') : tbar('XP', me.xp, me.xpNext),
      h('div', { class: 'kv', style: 'margin-top:6px' },
        h('span', {}, 'HP'), h('span', {}, `${me.hp}/${st.hp}`), h('span', {}, 'MP'), h('span', {}, `${me.mp}/${st.mp}`),
        h('span', {}, 'ATK'), h('span', {}, st.atk), h('span', {}, 'MAG'), h('span', {}, st.mag),
        h('span', {}, 'DEF'), h('span', {}, st.def), h('span', {}, 'RES'), h('span', {}, st.res),
        h('span', {}, 'SPD'), h('span', {}, st.spd), h('span', {}, '치명/회피'), h('span', {}, `${st.crit}% / ${st.eva}%`),
        h('span', {}, '골드'), h('span', {}, `${me.gold}G`), h('span', {}, '장신구'), h('span', {}, me.accessory ? me.accessory.name : '-'),
      ),
      me.accessory ? h('div', { class: 'small dim' }, '💍 ' + me.accessory.desc) : null,
      me.poison ? h('div', { class: 'small', style: 'color:#9f9' }, `🤢 중독 (이동 ${me.poison}회)`) : null,
      me.nextBuff ? h('div', { class: 'small', style: 'color:#fd8' }, '✨ 다음 전투 공격 +10%') : null,
    ].filter(Boolean));
  } else if (tab === 'skill') {
    for (const s of me.skills) box.append(skillRow(s));
    box.append(h('div', { class: 'small dim', style: 'margin-top:8px' }, `패시브 (${me.passives.length}/3)`));
    if (!me.passives.length) box.append(h('div', { class: 'small dim' }, 'Lv2부터 행동 기록을 바탕으로 생성됩니다.'));
    for (const s of me.passives) box.append(skillRow(s));
  } else {
    if (!me.items.length) box.append(h('div', { class: 'small dim' }, '가방이 비었다.'));
    for (const i of me.items) {
      box.append(h('div', { class: 'item-row' },
        h('span', { title: i.desc }, `${i.name} ×${i.count} `, h('span', { class: 'dim' }, i.usable ? '' : '(보유 효과)')),
        i.usable ? btn('사용', () => useItemPrompt(i), { cls: 'tiny' }) : null));
    }
    if (me.accessories.length) {
      box.append(h('div', { class: 'small dim', style: 'margin-top:8px' }, '장신구'));
      for (const a of me.accessories) {
        box.append(h('div', { class: 'item-row' }, h('span', { title: a.desc }, `💍 ${a.name} `, h('span', { class: 'dim' }, a.desc)),
          me.accessory?.id === a.id ? h('span', { class: 'small dim' }, '장착중') : btn('장착', () => send({ t: 'equip', id: a.id }), { cls: 'tiny' })));
      }
    }
  }
}

function skillRow(s) {
  return h('div', { class: 'sk-item' },
    h('b', {}, s.name), ' ', h('span', { class: 'dim' }, s.kind === 'passive' ? '[패시브]' : `[${s.element}] MP${s.mp} · 쿨${s.cd}${s.base ? ' · 기본' : ''}`),
    h('div', { class: 'n' }, s.detail), s.desc ? h('div', { class: 'd' }, s.desc) : null);
}

function useItemPrompt(i) {
  if (S.mode === 'combat') { sub = { need: i.target, base: { type: 'item', itemId: i.id } }; renderBar(); return; }
  const list = S.party.filter((p) => (i.target === 'downed' ? p.hp <= 0 : p.hp > 0));
  if (list.length === 1 || i.target !== 'downed' && S.party.length === 1) return send({ t: 'use_item', id: i.id, target: list[0]?.name || myName });
  openModal('item', h('div', {}, h('h3', {}, `${i.name} — 누구에게?`),
    ...list.map((p) => btn(`${p.name} (HP ${p.hp}/${p.maxHp})`, () => { send({ t: 'use_item', id: i.id, target: p.name }); closeModal(); })),
    h('div', { style: 'margin-top:10px' }, btn('취소', closeModal))));
}

// ───────── 모달 ─────────
function openModal(kind, content) {
  modalKind = kind;
  const box = $('#modal-box');
  box.innerHTML = '';
  box.append(content);
  $('#modal').classList.remove('hidden');
}
function closeModal() { modalKind = null; $('#modal').classList.add('hidden'); $('#in-say').focus(); }
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

function openShop() {
  const shop = S.shop;
  if (!shop) return;
  openModal('shop', h('div', {}, h('h3', {}, `🛒 ${shop.name}`), h('div', { class: 'small dim' }, `보유 골드: ${S.me.gold}G`),
    ...shop.items.map((i) => h('div', { class: 'item-row' }, h('span', {}, h('b', {}, i.name), ' ', h('span', { class: 'dim' }, i.desc)),
      btn(`${i.price}G`, () => send({ t: 'buy', id: i.id }), { cls: 'tiny', disabled: S.me.gold < i.price }))),
    h('div', { style: 'margin-top:10px' }, btn('닫기', closeModal))));
}

function maybeChoiceModal() {
  if (modalKind === 'shop') openShop();
  const p = S.me.pending;
  const key = p && !p.loading ? `${p.level}:${p.candidates.map((c) => c.id).join()}` : null;
  if (modalKind === 'choice' && key !== lastPendingKey) closeModal();
  if (!key || S.mode === 'combat' || suppressChoice === key || modalKind) return;
  openChoiceModal();
}

function openChoiceModal() {
  const p = S.me.pending;
  if (!p || p.loading) return;
  const key = `${p.level}:${p.candidates.map((c) => c.id).join()}`;
  lastPendingKey = key;
  const pickCand = (i, c) => {
    const full = c.kind === 'passive' ? p.passiveFull : p.activeFull;
    if (!full) { send({ t: 'choose_skill', index: i }); closeModal(); return; }
    const list = c.kind === 'passive' ? p.replacePassive : p.replaceActive;
    openModal('choice', h('div', {}, h('h3', {}, `[${c.name}]과 교체할 스킬`),
      ...list.map((s) => h('div', { class: 'item-row' }, h('span', {}, h('b', {}, s.name), ' ', h('span', { class: 'dim' }, s.detail)),
        btn('교체', () => { send({ t: 'choose_skill', index: i, replaceId: s.id }); closeModal(); }, { cls: 'tiny' }))),
      h('div', { style: 'margin-top:10px' }, btn('뒤로', openChoiceModal))));
  };
  openModal('choice', h('div', {},
    h('h3', {}, `📘 Lv${p.level} — 당신의 행동이 기술이 되었다`),
    h('div', { class: 'small dim' }, '최근 /행동 기록을 바탕으로 만들어진 후보입니다. 하나를 고르세요.' + (p.remaining > 1 ? ` (대기 ${p.remaining - 1}개 더)` : '')),
    h('div', { class: 'cand-grid' }, ...p.candidates.map((c, i) => h('button', { class: 'cand', onclick: () => pickCand(i, c) },
      h('div', { class: 'k' }, c.kind === 'passive' ? '패시브' : `액티브 · ${c.element} · MP${c.mp} · 쿨${c.cd}`),
      h('b', {}, c.name), h('div', { class: 'ds' }, c.desc), h('div', { class: 'dt' }, c.detail)))),
    h('div', { class: 'row' }, btn('나중에', () => { suppressChoice = key; closeModal(); }), btn('건너뛰기', () => { if (confirm('이번 스킬을 버릴까요?')) { send({ t: 'choose_skill', index: -1 }); closeModal(); } }, { cls: 'danger' })),
  ));
}

// ───────── 입력 ─────────
const input = $('#in-say');
$('#f-say').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  send({ t: 'text', text });
  input.value = '';
});
input.addEventListener('input', () => {
  if (S?.combat && input.value.startsWith('/') && typedTurn !== S.combat.turn) {
    typedTurn = S.combat.turn;
    send({ t: 'typing' });
  }
});
input.addEventListener('keydown', (e) => {
  if (input.value === '' && S?.mode === 'explore') {
    const dir = { ArrowUp: '북', ArrowDown: '남', ArrowLeft: '서', ArrowRight: '동' }[e.key];
    if (dir) { e.preventDefault(); send({ t: 'move', dir }); }
  }
});
$('#b-act').addEventListener('click', () => {
  input.value = `/${myName} `;
  input.focus();
  input.dispatchEvent(new Event('input'));
});

// 보스키
const realTitle = document.title;
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (modalKind) return closeModal();
  const b = $('#boss');
  const on = b.classList.toggle('hidden');
  document.title = on ? realTitle : '자료구조_3주차_필기.pdf';
});
$('#boss').addEventListener('dblclick', () => { $('#boss').classList.add('hidden'); document.title = realTitle; });

// 턴 타이머
setInterval(() => {
  const t = $('#timer');
  if (!S?.combat || S.combat.myChoice || S.combat.resolving) { t.textContent = ''; t.className = ''; return; }
  const me = S.party.find((p) => p.name === myName);
  if (!me || me.hp <= 0) { t.textContent = ''; return; }
  const left = Math.max(0, deadline - Date.now());
  t.textContent = (left / 1000).toFixed(1) + 's';
  t.className = left < 5000 ? 'warn' : '';
}, 100);

if (myName) $('#in-name').value = myName;
localStorage.removeItem('erdel_room'); // 예전 버전의 방 기억 (이제 주소가 방을 기억한다)
router.resolve();
connect();
