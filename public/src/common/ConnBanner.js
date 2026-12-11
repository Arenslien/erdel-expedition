// 서버 연결이 끊겼을 때 위에 뜨는 띠
import { Component } from '../core/Component.js';
import { h } from '../core/dom.js';

export class ConnBanner extends Component {
  static css = new URL('./ConnBanner.css', import.meta.url);
  watch = ['connected'];

  render({ connected }) {
    return h('div', { id: 'conn', class: connected === false ? '' : 'hidden' }, '서버 연결 중…');
  }
}
