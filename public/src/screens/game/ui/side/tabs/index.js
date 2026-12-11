// 상태창 탭 목록. 새 탭 = 파일 하나 + 아래에 한 줄.
import { StatTab } from './StatTab.js';
import { SkillTab } from './SkillTab.js';
import { BagTab } from './BagTab.js';

export const TABS = [
  { id: 'stat', label: '상태', View: StatTab },
  { id: 'skill', label: '스킬', View: SkillTab },
  { id: 'bag', label: '가방', View: BagTab },
];
