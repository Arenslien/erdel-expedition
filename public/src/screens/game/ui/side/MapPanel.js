// 지도 10×10: 가 본 칸만 보이고, @ = 파티, N/D/A = NPC·던전·고대 던전
import { Component } from '../../../../core/Component.js';
import { h } from '../../../../core/dom.js';

const BIOME_ICON = { S: '▲', F: '♣', G: '"', D: '∴', W: '~', H: 'H' };
const MARKER_ICON = { npc: 'N', dungeon: 'D', ancient: 'A' };
const SIZE = 10;

export class MapPanel extends Component {
  static css = new URL('./MapPanel.css', import.meta.url);
  watch = ['game'];

  render({ game }) {
    const w = game?.world;
    return h('div', { class: 'panel' },
      h('h3', {}, '지도 ', h('span', { id: 'map-pos', class: 'dim' }, w ? `(${w.x},${w.y})` : '')),
      h('div', { id: 'map' }, w ? this.cells(w) : null));
  }

  cells(w) {
    const mk = {};
    for (const m of w.markers) mk[`${m.x},${m.y}`] = m;
    const out = [];
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const ch = w.map[y][x];
      const m = mk[`${x},${y}`];
      const isMe = x === w.x && y === w.y;
      let txt = ch === '?' ? '·' : BIOME_ICON[ch];
      if (m) txt = MARKER_ICON[m.type];
      if (isMe) txt = '@';
      out.push(h('span', { class: (ch === '?' ? '' : 'b-' + ch) + (isMe ? ' me' : '') + (m ? ' mk' : ''), title: m ? m.name : '' }, txt));
    }
    return out;
  }
}
