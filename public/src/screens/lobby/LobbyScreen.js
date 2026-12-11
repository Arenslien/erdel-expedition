// /lobby — 새 원정대 만들기 / 방 코드로 참가
import { Component } from '../../core/Component.js';
import { h } from '../../core/dom.js';
import { saveName } from '../../net/session.js';

export class LobbyScreen extends Component {
  static css = new URL('./LobbyScreen.css', import.meta.url);
  watch = ['profile'];

  render({ name, profile }) {
    const code = h('input', { id: 'in-code', maxlength: 4, placeholder: '방 코드', autocomplete: 'off' });
    const join = (e) => { e.preventDefault(); this.send({ t: 'join_room', code: code.value }); };
    return h('section', { id: 'scr-lobby', class: 'screen center' },
      h('h2', { id: 'lobby-hello' }, `${name} (${profile.clsName} Lv${profile.level}) 어서 오세요!`),
      h('p', { class: 'dim', id: 'lobby-ai' }, '🤖 AI 게임마스터: ' + profile.ai),
      h('div', { class: 'lobby-box' },
        h('button', { id: 'b-create', class: 'big', onclick: () => this.send({ t: 'create_room' }) }, '⚔ 새 원정대 만들기'),
        h('div', { class: 'or' }, '또는'),
        h('form', { id: 'f-join', class: 'row', onsubmit: join }, code, h('button', {}, '참가')),
      ),
      h('button', { id: 'b-logout', class: 'link', onclick: logout }, '다른 닉네임으로'),
    );
  }
}

function logout() {
  saveName('');
  location.href = '/login';
}
