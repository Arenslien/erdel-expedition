// 텍스트 막대: HP ■■■■■■■■□□ (78/105)
// barParts는 칸(라벨 · 막대 · 수치)을 따로 돌려준다 — 파티 목록처럼 격자 정렬할 때
// tone을 주면 라벨·막대에 클래스가 붙는다 (hp = 빨강, mp = 파랑)
// fill을 주면 네모 개수를 막대 칸 너비에 맞춰 채운다 (칸이 minmax(0, 1fr)처럼 내용과 무관한 폭이어야 한다)
import { h } from '../core/dom.js';
import { loadCss } from '../core/Component.js';

loadCss(new URL('./TextBar.css', import.meta.url));

function cellsText(a, b, cells) {
  const ratio = Math.max(0, Math.min(1, a / Math.max(1, b)));
  let full = Math.round(ratio * cells);
  if (a > 0 && full === 0) full = 1;
  return '■'.repeat(full) + '□'.repeat(cells - full);
}

// 칸 너비가 바뀔 때마다(처음 붙을 때 포함) 들어가는 네모 개수를 다시 센다
function fitCells(el, a, b) {
  let attached = false;
  const ro = new ResizeObserver(() => {
    // 화면에 붙기 전에도 한 번 불릴 수 있다 → 붙었다가 떨어졌을 때만 그만 본다
    if (!el.isConnected) { if (attached) ro.disconnect(); return; }
    attached = true;
    const w = el.clientWidth;
    if (!w) return;
    el.textContent = '■'.repeat(10);
    const r = document.createRange();
    r.selectNodeContents(el);
    const per = r.getBoundingClientRect().width / 10; // 글자 + letter-spacing (상자 폭이 아니라 글자 폭)
    el.textContent = cellsText(a, b, Math.max(1, Math.floor(w / per)));
  });
  ro.observe(el);
}

export function barParts(label, a, b, { cells = 10, tone = '', fill = false } = {}) {
  const t = tone ? ' t-' + tone : '';
  const bar = h('span', { class: 'g-cells' + t + (fill ? ' g-fill' : '') }, cellsText(a, b, cells));
  if (fill) fitCells(bar, a, b);
  return [
    h('span', { class: 'g-lb' + t }, label),
    bar,
    h('span', { class: 'g-num' }, `(${a}/${b})`),
  ];
}

export function textBar(label, a, b, opts) {
  return h('div', { class: 'tbar' }, barParts(label, a, b, opts));
}
