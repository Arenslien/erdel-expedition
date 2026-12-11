// 전투 행동 (공격·스킬·아이템·방어·도망)
import { inRoom } from './guards.js';

export const combatHandlers = {
  act: inRoom((room, name, m) => room.encounters.act(name, m.action)),
};
