// 상태 탭: 모든 행이 같은 4열 격자 [항목|값|항목|값]에 맞춰 선다.
// 이름·레벨은 값이 세 칸을 차지, XP는 막대가 2~3열·수치가 4열.
// 칭호·7능력치·스탯 포인트는 아직 서버에 없어서 '-'로 자리만 잡아 둔다.
import { Component } from '../../../../../core/Component.js';
import { h } from '../../../../../core/dom.js';
import { barParts } from '../../../../../common/TextBar.js';

const NONE = '-';
const XP_CELLS = 8; // 2~3열 폭에 들어가는 칸 수

export class StatTab extends Component {
  static css = new URL('./StatTab.css', import.meta.url);
  watch = ['game'];

  render({ game }) {
    if (!game) return h('div');
    const me = game.me;
    const st = me.stats;
    const n = Math.round; // 성장치가 소수라 표시는 반올림
    const val = (v) => me[v] ?? NONE;
    return h('div', {},
      h('div', { class: 'st' },
        this.lines([['이름', me.name]]),
        this.pairs([['직업', `${me.clsName}(${me.role})`], ['칭호', val('title')]]),
        this.lines([['레벨', `Lv${me.level}`]]),
        this.xpRow(me),
        this.pairs([['HP', `${me.hp} / ${st.hp}`], ['MP', `${me.mp} / ${st.mp}`]]),
        this.head('능력치', ['스탯 포인트', val('statPoints')]),
        this.pairs([
          ['근력', NONE], ['민첩', NONE],
          ['체력', NONE], ['행운', NONE],
          ['마력', NONE], ['지능', NONE],
          ['정신력', NONE],
        ]),
        this.head('전투'),
        this.pairs([
          ['ATK', n(st.atk)], ['MAG', n(st.mag)],
          ['DEF', n(st.def)], ['RES', n(st.res)],
          ['SPD', n(st.spd)], ['치명', `${st.crit}%`],
          ['회피', `${st.eva}%`],
        ]),
      ),
      me.poison ? h('div', { class: 'small', style: 'color:#9f9' }, `🤢 중독 (이동 ${me.poison}회)`) : null,
      me.nextBuff ? h('div', { class: 'small', style: 'color:#fd8' }, '✨ 다음 전투 공격 +10%') : null,
    );
  }

  // [항목, 값] 쌍을 두 개씩 한 줄에
  pairs(list) {
    return list.flatMap(([k, v]) => [h('span', { class: 'st-k' }, k), h('span', { class: 'st-v' }, String(v))]);
  }

  // [항목, 값] 쌍을 한 줄에 하나씩: 값이 남은 세 칸을 차지
  lines(list) {
    return list.flatMap(([k, v]) => [h('span', { class: 'st-k' }, k), h('span', { class: 'st-v st-span' }, String(v))]);
  }

  // 묶음 머리줄: ── 제목 ───── [오른쪽 항목 값]
  head(title, right) {
    return h('div', { class: 'st-head' },
      h('span', {}, title), h('span', { class: 'st-line' }),
      right ? [h('span', { class: 'st-k' }, right[0]), h('span', { class: 'st-v' }, String(right[1]))] : null);
  }

  xpRow(me) {
    if (me.xpNext === null || me.xpNext > 1e9) return this.lines([['XP', '최대 레벨']]);
    const [, cells] = barParts('XP', me.xp, me.xpNext, { cells: XP_CELLS });
    cells.classList.add('st-bar');
    return [h('span', { class: 'st-k' }, 'XP'), cells, h('span', { class: 'st-v' }, `${me.xp} / ${me.xpNext}`)];
  }
}
