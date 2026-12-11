// 상태 탭: 4열 표 [항목|값|항목|값]. 기본 정보 · HP/MP · 능력치 · 전투 수치 순서.
// 칭호·7능력치·스탯 포인트는 아직 서버에 없어서 '-'로 자리만 잡아 둔다.
import { Component } from '../../../../../core/Component.js';
import { h } from '../../../../../core/dom.js';

const NONE = '-';

export class StatTab extends Component {
  static css = new URL('./StatTab.css', import.meta.url);
  watch = ['game'];

  render({ game }) {
    if (!game) return h('div');
    const me = game.me;
    const st = me.stats;
    const maxLv = me.xpNext === null || me.xpNext > 1e9;
    const val = (v) => me[v] ?? NONE;
    return h('div', {},
      h('div', { class: 'st' },
        this.section([
          ['이름', me.name], ['직업', `${me.clsName}(${me.role})`],
          ['레벨', `Lv${me.level}`], ['칭호', val('title')],
          ['HP', `${me.hp} / ${st.hp}`], ['MP', `${me.mp} / ${st.mp}`],
          ['XP', maxLv ? '최대' : `${me.xp} / ${me.xpNext}`], ['골드', `${me.gold}G`],
        ]),
        this.section([
          ['근력', NONE], ['민첩', NONE],
          ['체력', NONE], ['행운', NONE],
          ['마력', NONE], ['지능', NONE],
          ['정신력', NONE], ['스탯 포인트', val('statPoints')],
        ]),
        this.section([
          ['ATK', st.atk], ['MAG', st.mag],
          ['DEF', st.def], ['RES', st.res],
          ['SPD', st.spd], ['치명', `${st.crit}%`],
          ['회피', `${st.eva}%`], ['장신구', me.accessory ? me.accessory.name : NONE],
        ]),
      ),
      me.accessory ? h('div', { class: 'small dim' }, '💍 ' + me.accessory.desc) : null,
      me.poison ? h('div', { class: 'small', style: 'color:#9f9' }, `🤢 중독 (이동 ${me.poison}회)`) : null,
      me.nextBuff ? h('div', { class: 'small', style: 'color:#fd8' }, '✨ 다음 전투 공격 +10%') : null,
    );
  }

  // [항목, 값] 쌍을 두 개씩 한 줄에 놓는다. 묶음 위에 구분선.
  section(pairs) {
    return [
      h('div', { class: 'st-sep' }),
      ...pairs.flatMap(([k, v]) => [h('span', { class: 'st-k' }, k), h('span', { class: 'st-v' }, String(v))]),
    ];
  }
}
