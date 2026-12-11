// [로그 종류 → 표시] 목록. (로그) → 줄 안에 넣을 조각들. 목록에 없으면 글자만 그대로.
// 새 로그 종류 = 아래에 한 줄 (+ ChatLog.css 에 .l-종류 색).
import { h } from '../core/dom.js';

const nm = (name) => h('span', { class: 'nm' }, name);

export const LOG_FORMATS = {
  chat: (e) => [nm(e.name), ': ', e.text],
  action: (e) => [nm(e.name), ' ', e.text],
  npc: (e) => [nm(e.npc), ': ', e.text],
  ai: (e) => [
    h('span', { class: 'badge', title: e.ai ? 'AI 게임마스터' : '규칙 판정' }, `🎲 ${e.total} ${e.tier}`),
    e.text,
    e.result ? h('span', { class: 'res' }, '  → ' + e.result) : null,
  ],
};

export function formatLog(e) {
  return LOG_FORMATS[e.kind]?.(e) ?? [e.text];
}
