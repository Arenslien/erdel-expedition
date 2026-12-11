// 레벨업 스킬 선택: 후보 3개 중 하나 → 슬롯이 가득이면 교체할 스킬 고르기. '나중에' · '건너뛰기'
import { Component } from '../../../core/Component.js';
import { h, btn } from '../../../core/dom.js';
import { openModal, closeModal } from '../../../common/Modal.js';

// 후보 묶음을 구분하는 키 (같은 키면 같은 선택지)
export const pendingKey = (p) => (p && !p.loading ? `${p.level}:${p.candidates.map((c) => c.id).join()}` : null);

// 상태가 올 때마다: 후보가 바뀌었으면 열린 선택창을 닫고, 새 후보가 있으면 (전투·다른 모달·'나중에'가 아닐 때) 띄운다
export function autoOpenSkillChoice(store) {
  const S = store.get('game');
  if (!S) return;
  const key = pendingKey(S.me.pending);
  let modal = store.get('modal');
  if (modal?.kind === 'choice' && key !== modal.key) { closeModal(store); modal = null; }
  if (!key || S.mode === 'combat' || store.get('suppressChoice') === key || modal) return;
  openModal(store, 'choice', { key });
}

export class SkillChoiceModal extends Component {
  static css = new URL('./SkillChoiceModal.css', import.meta.url);
  watch = ['game'];

  render({ game }) {
    const p = game?.me.pending;
    if (!p || p.loading) return h('div');
    return this.replacing ? this.replaceView(p, this.replacing) : this.candidatesView(p);
  }

  choose(index, replaceId) {
    this.send({ t: 'choose_skill', index, ...(replaceId ? { replaceId } : {}) });
    closeModal(this.store);
  }

  pick(i, c, p) {
    const full = c.kind === 'passive' ? p.passiveFull : p.activeFull;
    if (!full) return this.choose(i);
    this.replacing = { i, c };
    this.update();
  }

  candidatesView(p) {
    const later = () => { this.store.set({ suppressChoice: this.props.key }); closeModal(this.store); };
    const skip = () => { if (confirm('이번 스킬을 버릴까요?')) this.choose(-1); };
    return h('div', {},
      h('h3', {}, `📘 Lv${p.level} — 당신의 행동이 기술이 되었다`),
      h('div', { class: 'small dim' }, '최근 /행동 기록을 바탕으로 만들어진 후보입니다. 하나를 고르세요.' + (p.remaining > 1 ? ` (대기 ${p.remaining - 1}개 더)` : '')),
      h('div', { class: 'cand-grid' }, p.candidates.map((c, i) => h('button', { class: 'cand', onclick: () => this.pick(i, c, p) },
        h('div', { class: 'k' }, c.kind === 'passive' ? '패시브' : `액티브 · ${c.element} · MP${c.mp} · 쿨${c.cd}`),
        h('b', {}, c.name), h('div', { class: 'ds' }, c.desc), h('div', { class: 'dt' }, c.detail)))),
      h('div', { class: 'row' }, btn('나중에', later), btn('건너뛰기', skip, { cls: 'danger' })),
    );
  }

  replaceView(p, { i, c }) {
    const list = c.kind === 'passive' ? p.replacePassive : p.replaceActive;
    const back = () => { this.replacing = null; this.update(); };
    return h('div', {}, h('h3', {}, `[${c.name}]과 교체할 스킬`),
      list.map((s) => h('div', { class: 'item-row' }, h('span', {}, h('b', {}, s.name), ' ', h('span', { class: 'dim' }, s.detail)),
        btn('교체', () => this.choose(i, s.id), { cls: 'tiny' }))),
      h('div', { style: 'margin-top:10px' }, btn('뒤로', back)));
  }
}
