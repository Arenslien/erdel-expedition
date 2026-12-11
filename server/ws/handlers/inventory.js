// 아이템 사용 · 장신구 장착
import { inRoom } from './guards.js';

export const inventoryHandlers = {
  use_item: inRoom((room, name, m) => room.inventory.useItem(name, m.id, m.target)),
  equip: inRoom((room, name, m) => room.inventory.equip(name, m.id)),
};
