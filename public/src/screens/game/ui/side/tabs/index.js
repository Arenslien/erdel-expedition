// 상태창 탭 목록. 새 탭 = 파일 하나 + 아래에 한 줄. label = 버튼, title = 창 제목
import { StatTab } from './StatTab.js';
import { SkillTab } from './SkillTab.js';
import { BagTab } from './BagTab.js';

export const TABS = [
  { id: 'stat', label: '상태', title: '상태창', View: StatTab },
  { id: 'skill', label: '스킬', title: '스킬창', View: SkillTab },
  { id: 'bag', label: '가방', title: '인벤토리', View: BagTab },
];
