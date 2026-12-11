// 상태 탭: 기본 정보는 [항목|값] 한 줄씩, XP는 막대, 나머지는 4열 [항목|값|항목|값].
// 칭호·7능력치·스탯 포인트는 아직 서버에 없어서 '-'로 자리만 잡아 둔다.
import { Component } from '../../../../../core/Component.js';
import { h } from '../../../../../core/dom.js';
import { textBar } from '../../../../../common/TextBar.js';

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
        this.lines([
          ['이름', me.name], ['직업', `${me.clsName}(${me.role})`],
          ['레벨', `Lv${me.level}`], ['칭호', val('title')],
        ]),
        h('div', { class: 'st-wide' }, maxLv ? h('span', { class: 'dim' }, 'XP 최대 레벨') : textBar('XP', me.xp, me.xpNext)),
        this.section([['HP', `${me.hp} / ${st.hp}`], ['MP', `${me.mp} / ${st.mp}`]], false),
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
          ['회피', `${st.eva}%`], ['골드', `${me.gold}G`],
        ]),
        this.lines([['장신구', me.accessory ? me.accessory.name : NONE]]),
      ),
      me.accessory ? h('div', { class: 'small dim' }, '💍 ' + me.accessory.desc) : null,
      me.poison ? h('div', { class: 'small', style: 'color:#9f9' }, `🤢 중독 (이동 ${me.poison}회)`) : null,
      me.nextBuff ? h('div', { class: 'small', style: 'color:#fd8' }, '✨ 다음 전투 공격 +10%') : null,
    );
  }

  // [항목, 값] 쌍을 두 개씩 한 줄에 놓는다. sep이면 묶음 위에 구분선.
  section(pairs, sep = true) {
    return [
      sep ? h('div', { class: 'st-sep' }) : null,
      ...pairs.flatMap(([k, v]) => [h('span', { class: 'st-k' }, k), h('span', { class: 'st-v' }, String(v))]),
    ];
  }

  // [항목, 값] 쌍을 한 줄에 하나씩: 값이 남은 세 칸을 차지한다.
  lines(pairs) {
    return pairs.flatMap(([k, v]) => [h('span', { class: 'st-k' }, k), h('span', { class: 'st-v st-span' }, String(v))]);
  }
}
