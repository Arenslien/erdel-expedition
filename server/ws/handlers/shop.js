// 상점 구매
import { inRoom } from './guards.js';

export const shopHandlers = {
  buy: inRoom((room, name, m) => room.buy(name, m.id)),
};
