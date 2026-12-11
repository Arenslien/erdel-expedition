// /login — 로고 + 닉네임 입력
import { Component } from '../../core/Component.js';
import { h } from '../../core/dom.js';
import { showToast } from '../../common/Toast.js';

const LOGO = `
 ███████╗██████╗ ██████╗ ███████╗██╗
 ██╔════╝██╔══██╗██╔══██╗██╔════╝██║
 █████╗  ██████╔╝██║  ██║█████╗  ██║
 ██╔══╝  ██╔══██╗██║  ██║██╔══╝  ██║
 ███████╗██║  ██║██████╔╝███████╗███████╗
 ╚══════╝╚═╝  ╚═╝╚═════╝ ╚══════╝╚══════╝`;

export class LoginScreen extends Component {
  static css = new URL('./LoginScreen.css', import.meta.url);

  render({ name }) {
    this.input = h('input', { id: 'in-name', maxlength: 4, placeholder: '닉네임 (2글자)', autocomplete: 'off', required: true, value: name || '' });
    return h('section', { id: 'scr-login', class: 'screen center' },
      h('pre', { class: 'logo' }, LOGO.slice(1)),
      h('h1', {}, '에르델 원정기'),
      h('p', { class: 'dim' }, '강의 중 졸음 퇴치 멀티플레이 텍스트 RPG · ESC = 보스키'),
      h('form', { id: 'f-login', class: 'row', onsubmit: (e) => this.submit(e) }, this.input, h('button', {}, '시작')),
      h('p', { class: 'dim small' }, '같은 닉네임으로 다시 접속하면 캐릭터가 이어집니다.'),
    );
  }

  mounted() { this.input.focus(); }

  submit(e) {
    e.preventDefault();
    const name = this.input.value.trim();
    if ([...name].length !== 2) return showToast(this.store, '닉네임은 정확히 2글자!');
    this.store.set({ name });
    this.send({ t: 'login', name });
  }
}
