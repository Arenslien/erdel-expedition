// 상태 탭: 이름·직업·레벨, XP 막대, 능력치, 골드·장신구, 중독·버프
import { Component } from '../../../../../core/Component.js';
import { h } from '../../../../../core/dom.js';
import { textBar } from '../../../../../common/TextBar.js';

export class StatTab extends Component {
  static css = new URL('./StatTab.css', import.meta.url);
  watch = ['game'];

  render({ game }) {
    if (!game) return h('div');
    const me = game.me;
    const st = me.stats;
    const kv = (k, v) => [h('span', {}, k), h('span', {}, v)];
    return h('div', {},
      h('div', {}, h('b', {}, `${me.name} — ${me.clsName}(${me.role}) Lv${me.level}`)),
      me.xpNext === null || me.xpNext > 1e9 ? h('div', { class: 'small dim' }, '최대 레벨') : textBar('XP', me.xp, me.xpNext),
      h('div', { class: 'kv', style: 'margin-top:6px' },
        kv('HP', `${me.hp}/${st.hp}`), kv('MP', `${me.mp}/${st.mp}`),
        kv('ATK', st.atk), kv('MAG', st.mag), kv('DEF', st.def), kv('RES', st.res),
        kv('SPD', st.spd), kv('치명/회피', `${st.crit}% / ${st.eva}%`),
        kv('골드', `${me.gold}G`), kv('장신구', me.accessory ? me.accessory.name : '-'),
      ),
      me.accessory ? h('div', { class: 'small dim' }, '💍 ' + me.accessory.desc) : null,
      me.poison ? h('div', { class: 'small', style: 'color:#9f9' }, `🤢 중독 (이동 ${me.poison}회)`) : null,
      me.nextBuff ? h('div', { class: 'small', style: 'color:#fd8' }, '✨ 다음 전투 공격 +10%') : null,
    );
  }
}
