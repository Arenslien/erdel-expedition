// 게임 화면 모달 목록 (store.modal.kind → 컴포넌트). 새 모달 = 파일 하나 + 아래에 한 줄.
import { ShopModal } from './ShopModal.js';
import { SkillChoiceModal } from './SkillChoiceModal.js';
import { ItemTargetModal } from './ItemTargetModal.js';

export const MODALS = {
  shop: ShopModal,
  choice: SkillChoiceModal,
  item: ItemTargetModal,
};
