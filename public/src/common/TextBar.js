// 텍스트 막대: HP ■■■■■■■■□□ (78 / 105)
// barParts는 칸(라벨 · 막대 · 수치)을 따로 돌려준다 — 파티 목록처럼 격자 정렬할 때
// tone을 주면 라벨·막대에 클래스가 붙는다 (hp = 빨강, mp = 파랑)
import { h } from '../core/dom.js';
import { loadCss } from '../core/Component.js';

loadCss(new URL('./TextBar.css', import.meta.url));

export function barParts(label, a, b, { cells = 10, tone = '' } = {}) {
  const ratio = Math.max(0, Math.min(1, a / Math.max(1, b)));
  let full = Math.round(ratio * cells);
  if (a > 0 && full === 0) full = 1;
  return [
    h('span', { class: 'g-lb' + (tone ? ' t-' + tone : '') }, label),
    h('span', { class: 'g-cells' + (tone ? ' t-' + tone : '') }, '■'.repeat(full) + '□'.repeat(cells - full)),
    h('span', { class: 'g-num' }, `(${a} / ${b})`),
  ];
}

export function textBar(label, a, b, opts) {
  return h('div', { class: 'tbar' }, barParts(label, a, b, opts));
}
