// 보스키: ESC → 강의 필기 PDF처럼 보이는 화면 (다시 ESC 또는 더블클릭으로 복귀). 모달이 열려 있으면 ESC는 모달 닫기
import { Component } from '../core/Component.js';
import { h } from '../core/dom.js';
import { closeModal } from './Modal.js';

const FAKE_TITLE = '자료구조_3주차_필기.pdf';
const ul = (...items) => h('ul', {}, items.map((t) => h('li', {}, t)));

export class BossKey extends Component {
  static css = new URL('./BossKey.css', import.meta.url);

  render() {
    return h('div', { id: 'boss', class: 'hidden', ondblclick: () => this.toggle(false) },
      h('div', { class: 'note' },
        h('div', { class: 'note-head' }, `📄 ${FAKE_TITLE} — 1 / 14`),
        h('h1', {}, '3주차. 연결 리스트 (Linked List)'),
        h('h2', {}, '1. 배열의 한계'),
        ul('크기가 고정 → 삽입/삭제 시 원소 이동 O(n)', '메모리 연속 할당 필요'),
        h('h2', {}, '2. 단순 연결 리스트'),
        ul('노드 = 데이터 필드 + 링크 필드', 'head 포인터가 첫 노드를 가리킴', '마지막 노드의 link = NULL'),
        h('pre', {}, 'typedef struct ListNode {\n    element data;\n    struct ListNode *link;\n} ListNode;'),
        h('h2', {}, '3. 삽입 연산'),
        ul('insert_first(): O(1)', 'insert(pre, value): pre 다음에 삽입 — O(1)', '※ 시험: 탐색 후 삽입은 O(n) ← 교수님 강조!!'),
        h('h2', {}, '4. 원형 / 이중 연결 리스트'),
        ul('원형: 마지막 노드가 첫 노드를 가리킴', '이중: llink, rlink — 역방향 탐색 가능'),
      ));
  }

  mounted() {
    this.realTitle = document.title;
    this.onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (this.state.modal) return closeModal(this.store);
      this.toggle(this.el.classList.contains('hidden'));
    };
    document.addEventListener('keydown', this.onKey);
  }

  unmounted() { document.removeEventListener('keydown', this.onKey); }

  toggle(on) {
    this.el.classList.toggle('hidden', !on);
    document.title = on ? FAKE_TITLE : this.realTitle;
  }
}
