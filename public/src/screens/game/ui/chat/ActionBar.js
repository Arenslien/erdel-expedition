// 행동 버튼 줄: 모드(탐험 · 던전 · 전투)에 따라 버튼이 바뀐다
import { Component } from '../../../../core/Component.js';
import { h, btn } from '../../../../core/dom.js';
import { openModal } from '../../../../common/Modal.js';
import { setPick, act } from '../../actionPick.js';
import { pendingKey } from '../../modals/SkillChoiceModal.js';

const label = (text) => h('span', { class: 'lbl' }, text);

export class ActionBar extends Component {
  static css = new URL('./ActionBar.css', import.meta.url);
  watch = ['game', 'pick'];

  render(state) {
    const S = state.game;
    const bar = h('div', { id: 'bar' });
    if (!S) return bar;
    if (S.mode === 'explore') bar.append(...this.exploreButtons(S));
    else if (S.mode === 'dungeon' && S.dungeon) bar.append(...this.dungeonButtons(S));
    else if (S.mode === 'combat' && S.combat) bar.append(...this.combatButtons(S, state.pick, state.name));
    return bar;
  }

  move(dir) { this.send({ t: 'move', dir }); }

  // 스킬 후보가 준비됐으면 [스킬 선택] 버튼
  pendingButton(S) {
    const p = S.me.pending;
    if (!p || p.loading) return null;
    const open = () => {
      this.store.set({ suppressChoice: null });
      openModal(this.store, 'choice', { key: pendingKey(p) });
    };
    return btn(`📘 스킬 선택 (Lv${p.level})`, open, { cls: 'primary' });
  }

  exploreButtons(S) {
    const t = S.world.tile;
    return [
      btn('↑ 북', () => this.move('북')), btn('↓ 남', () => this.move('남')),
      btn('← 서', () => this.move('서')), btn('→ 동', () => this.move('동')), h('span', { class: 'sep' }),
      t.village && btn('🛏 휴식', () => this.send({ t: 'rest' })),
      t.npc && btn('💬 대화', () => this.send({ t: 'talk' })),
      S.shop && btn('🛒 상점', () => openModal(this.store, 'shop')),
      t.dungeon && btn('🕯 던전 입장', () => this.send({ t: 'enter_dungeon' }), { cls: 'primary', title: t.dungeon }),
      this.pendingButton(S),
      S.me.pending?.loading && label('📘 스킬 생성 중…'),
    ].filter(Boolean);
  }

  dungeonButtons(S) {
    const D = S.dungeon;
    return [
      label(`${D.ancient ? '🗿' : '🕯'} ${D.name} [${D.step}/3]`),
      D.type === 'chest' && !D.chestOpened && btn('📦 상자 열기', () => this.send({ t: 'open_chest' })),
      D.done && D.step < 3 && btn('🚪 다음 방', () => this.send({ t: 'next_room' }), { cls: 'primary' }),
      btn('↩ 던전 나가기', () => this.send({ t: 'leave_dungeon' }), { cls: 'danger' }),
      this.pendingButton(S),
    ].filter(Boolean);
  }

  combatButtons(S, pick, myName) {
    const C = S.combat;
    const me = S.party.find((p) => p.name === myName);
    const alive = S.party.filter((p) => p.hp > 0).length;
    if (!me || me.hp <= 0) return [label('💀 쓰러졌다… 동료를 믿자. (채팅은 가능)')];
    if (C.resolving) return [label('⏳ 판정 중…')];
    if (C.myChoice) return [label(`✔ 선택 완료 — 파티원 대기 중 (${C.chosen.length}/${alive})`)];

    const enemies = C.enemies.filter((e) => e.hp > 0);
    const doAct = (action) => act(this.store, (m) => this.send(m), action);
    const cancel = btn('취소', () => setPick(this.store, null));
    if (!pick) return this.mainMenu(C, enemies, doAct, myName);
    if (pick.k === 'attack' || pick.need === 'enemy') {
      return [label('대상:'), ...enemies.map((e) => btn(e.name, () => doAct({ ...pick.base, target: e.id }))), cancel];
    }
    if (pick.need === 'ally' || pick.need === 'downed') {
      const list = S.party.filter((p) => (pick.need === 'downed' ? p.hp <= 0 : p.hp > 0));
      return [
        label(pick.need === 'downed' ? '부활 대상:' : '대상:'),
        !list.length && label('없음'),
        ...list.map((p) => btn(p.name, () => doAct({ ...pick.base, target: p.name }))),
        cancel,
      ].filter(Boolean);
    }
    if (pick.k === 'skill') return [...this.skillMenu(S, C, enemies, doAct), cancel];
    if (pick.k === 'item') return [...this.itemMenu(S), cancel];
    return [];
  }

  mainMenu(C, enemies, doAct, myName) {
    const attack = () => (enemies.length === 1 ? doAct({ type: 'attack', target: enemies[0].id }) : setPick(this.store, { k: 'attack' }));
    return [
      btn('⚔ 공격', attack),
      btn('✨ 스킬', () => setPick(this.store, { k: 'skill' })),
      btn('🧪 아이템', () => setPick(this.store, { k: 'item' })),
      btn('🛡 방어', () => doAct({ type: 'defend' })),
      btn('🏃 도망', () => doAct({ type: 'flee' }), { disabled: !C.canFlee, title: C.canFlee ? '' : '보스전에서는 도망칠 수 없다' }),
      label(`또는 /${myName} 자유 행동${C.bonusUsed ? '' : ' (+5초)'}`),
    ];
  }

  skillMenu(S, C, enemies, doAct) {
    return S.me.skills.filter((s) => s.kind !== 'passive').map((s) => {
      const cd = C.cds[s.id] || 0;
      const use = () => {
        const base = { type: 'skill', skillId: s.id };
        if (s.target === 'none') return doAct(base);
        if (s.target === 'enemy' && enemies.length === 1) return doAct({ ...base, target: enemies[0].id });
        setPick(this.store, { need: s.target, base });
      };
      return btn(`${s.name} ${cd ? `(${cd}턴)` : `MP${s.mp}`}`, use, { disabled: cd > 0 || S.me.mp < s.mp, title: s.detail });
    });
  }

  itemMenu(S) {
    const items = S.me.items.filter((i) => i.usable);
    if (!items.length) return [label('쓸 수 있는 아이템이 없다')];
    return items.map((i) => btn(`${i.name} ×${i.count}`, () => setPick(this.store, { need: i.target, base: { type: 'item', itemId: i.id } }), { title: i.desc }));
  }
}
