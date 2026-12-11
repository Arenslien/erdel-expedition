// 메시지 종류(t) → 처리 함수 목록.
// 새 메시지 = 맞는 묶음 파일에 항목 추가. 새 묶음이면 파일을 만들고 아래에 한 줄 추가.
import { sessionHandlers } from './session.js';
import { chatHandlers } from './chat.js';
import { worldHandlers } from './world.js';
import { combatHandlers } from './combat.js';
import { shopHandlers } from './shop.js';
import { inventoryHandlers } from './inventory.js';
import { dungeonHandlers } from './dungeon.js';
import { growthHandlers } from './growth.js';

export const HANDLERS = {
  ...sessionHandlers,
  ...chatHandlers,
  ...worldHandlers,
  ...combatHandlers,
  ...shopHandlers,
  ...inventoryHandlers,
  ...dungeonHandlers,
  ...growthHandlers,
};
