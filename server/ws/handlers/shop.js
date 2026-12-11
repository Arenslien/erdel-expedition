// 상점 구매
import { inRoom } from './guards.js';

export const shopHandlers = {
  buy: inRoom((room, name, m) => room.shop.buy(name, m.id)),
};
