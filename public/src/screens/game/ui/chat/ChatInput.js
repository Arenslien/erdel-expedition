// 입력창: 채팅 / /행동 보내기 · 전투 턴 타이머 · 빈 입력창에서 방향키 이동.
// 다시 그리지 않는다 (치던 글자 보존). 바뀌는 건 타이머 글자뿐
import { Component } from '../../../../core/Component.js';
import { h } from '../../../../core/dom.js';
import { isAction, actionPrefix, placeholder, MOVE_KEYS } from '../../../../chat/parseInput.js';

const WARN_MS = 5000;

export class ChatInput extends Component {
  static css = new URL('./ChatInput.css', import.meta.url);

  render({ name }) {
    this.input = h('input', { id: 'in-say', autocomplete: 'off', maxlength: 200, placeholder: placeholder(name),
      oninput: () => this.onInput(), onkeydown: (e) => this.onKey(e) });
    this.timer = h('span', { id: 'timer' });
    return h('form', { id: 'f-say', class: 'row', onsubmit: (e) => this.submit(e) },
      h('button', { type: 'button', id: 'b-act', class: 'tiny', title: '행동 입력', onclick: () => this.startAction() }, '/행동'),
      this.input, this.timer, h('button', {}, '↵'));
  }

  mounted() { this.tick = setInterval(() => this.drawTimer(), 100); }
  unmounted() { clearInterval(this.tick); }
  focus() { this.input.focus(); }

  submit(e) {
    e.preventDefault();
    const text = this.input.value.trim();
    if (!text) return;
    this.send({ t: 'text', text });
    this.input.value = '';
  }

  // 전투 중 '/'로 자유 행동을 치기 시작하면 한 턴에 한 번 +5초
  onInput() {
    const C = this.state.game?.combat;
    if (C && isAction(this.input.value) && this.typedTurn !== C.turn) {
      this.typedTurn = C.turn;
      this.send({ t: 'typing' });
    }
  }

  onKey(e) {
    const dir = MOVE_KEYS[e.key];
    if (!dir || this.input.value !== '' || this.state.game?.mode !== 'explore') return;
    e.preventDefault();
    this.send({ t: 'move', dir });
  }

  startAction() {
    this.input.value = actionPrefix(this.state.name);
    this.input.focus();
    this.onInput();
  }

  drawTimer() {
    const { game: S, name, deadline } = this.state;
    const t = this.timer;
    if (!S?.combat || S.combat.myChoice || S.combat.resolving) { t.textContent = ''; t.className = ''; return; }
    const me = S.party.find((p) => p.name === name);
    if (!me || me.hp <= 0) { t.textContent = ''; return; }
    const left = Math.max(0, deadline - Date.now());
    t.textContent = (left / 1000).toFixed(1) + 's';
    t.className = left < WARN_MS ? 'warn' : '';
  }
}
