// 던전 입장 · 다음 방 · 상자 · 나가기
import { inRoom } from './guards.js';

export const dungeonHandlers = {
  enter_dungeon: inRoom((room, name) => room.enterDungeon(name)),
  next_room: inRoom((room, name) => room.nextRoom(name)),
  open_chest: inRoom((room, name) => room.openChest(name)),
  leave_dungeon: inRoom((room, name) => room.leaveDungeon(name)),
};
