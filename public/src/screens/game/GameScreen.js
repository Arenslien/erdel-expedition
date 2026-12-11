// /game/:code — 게임 화면.
// (6단계에서 레이아웃·UI 컴포넌트로 나누기 전까지는 index.html의 #scr-game + legacyGame.js를 보이기/숨기기만 한다)
import { Component } from '../../core/Component.js';
import { $ } from '../../core/dom.js';

export class GameScreen extends Component {
  entered() {
    $('#scr-game').classList.remove('hidden');
    $('#in-say').focus();
  }

  unmounted() {
    $('#scr-game').classList.add('hidden');
  }
}
