// 상단 바: 위치 · 날씨/기온/낮밤 · 방 코드 · 나가기
import { Component } from '../../../../core/Component.js';
import { h } from '../../../../core/dom.js';

export class ChatHeader extends Component {
  static css = new URL('./ChatHeader.css', import.meta.url);
  watch = ['game'];

  render({ game }) {
    const w = game?.world;
    return h('header', { id: 'hud' },
      h('span', { id: 'hud-loc' }, w ? `📍 ${w.biome} (${w.x},${w.y})${w.lv ? ` · 권장 Lv${w.lv[0]}~${w.lv[1]}` : ''}` : ''),
      h('span', { id: 'hud-env' }, w ? `${w.weatherIcon} ${w.weather} · 🌡${w.temp}℃ · ${w.night ? '🌙 밤' : '☀ 낮'}` : ''),
      h('span', { class: 'spacer' }),
      h('span', { id: 'hud-code', title: '친구에게 이 코드를 알려주세요' }, game ? ['방 코드 ', h('b', {}, game.room.code)] : null),
      h('button', { id: 'b-leave', class: 'tiny', onclick: () => this.leave() }, '나가기'),
    );
  }

  leave() {
    if (confirm('원정대를 떠날까요? (캐릭터는 저장됩니다)')) this.send({ t: 'leave_room' });
  }
}
