// 상점: 마을 상점과 상인 NPC (NPC는 1.2배 가격)
import { ITEMS, VILLAGE_SHOP } from '../data/index.js';
import { josa } from '../util/josa.js';
import { addItem } from '../character/character.js';
import { tileFeatures } from '../world/tile.js';

const NPC_PRICE_MULT = 1.2;

export class ShopService {
  constructor(room) {
    this.room = room;
  }

  // 지금 칸에서 이용할 수 있는 상점 (없으면 null)
  list() {
    const room = this.room;
    if (room.mode !== 'explore') return null;
    if (room.biome().safe) return { name: '하젤 마을 상점', items: VILLAGE_SHOP.map((id) => ({ id, ...ITEMS[id] })) };
    const f = tileFeatures(room.pos.x, room.pos.y);
    if (f.npc?.[1].shop) return { name: f.npc[1].name, items: f.npc[1].shop.map((id) => ({ id, ...ITEMS[id], price: Math.round(ITEMS[id].price * NPC_PRICE_MULT) })) };
    return null;
  }

  buy(name, id) {
    const room = this.room;
    const it = this.list()?.items.find((i) => i.id === id);
    if (!it) return room.error(name, '여기서는 살 수 없다.');
    const c = room.char(name);
    if (c.gold < it.price) return room.error(name, `골드가 부족하다. (${it.price}G 필요)`);
    c.gold -= it.price;
    addItem(c, id);
    room.log('loot', `🛒 ${josa(name, '이/가')} ${josa(it.name, '을/를')} 샀다. (-${it.price}G)`);
    room.broadcastState();
  }
}
