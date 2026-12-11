// 레벨 업 스킬 선택
import { inRoom } from './guards.js';

export const growthHandlers = {
  choose_skill: inRoom((room, name, m) => room.growth.choose(name, Number(m.index), m.replaceId)),
};
