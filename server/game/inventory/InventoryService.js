// 소지품: 전투 밖 아이템 사용 · 장신구 장착 (전투 중 아이템은 전투 행동으로 넘김)
import { ITEMS, ACCESSORIES } from '../data/index.js';
import { josa, jo } from '../util/josa.js';
import { maxStats } from '../character/character.js';

export class InventoryService {
  constructor(room) {
    this.room = room;
  }

  useItem(name, id, target) {
    const room = this.room;
    if (room.mode === 'combat') return room.encounters.act(name, { type: 'item', itemId: id, target });
    const c = room.char(name);
    const it = ITEMS[id];
    if (!it?.use || !(c.items[id] > 0)) return room.error(name, '사용할 수 없다.');
    const t = room.char(target) || c;
    const tm = maxStats(t);
    let res;
    if (it.use.type === 'heal_pct') { const b = t.hp; t.hp = Math.min(tm.hp, t.hp + Math.round(tm.hp * it.use.pct / 100)); res = `HP +${t.hp - b}`; }
    else if (it.use.type === 'mp_pct') { const b = t.mp; t.mp = Math.min(tm.mp, t.mp + Math.round(tm.mp * it.use.pct / 100)); res = `MP +${t.mp - b}`; }
    else if (it.use.type === 'cure') { t.poison = 0; t.hp = Math.min(tm.hp, t.hp + Math.round(tm.hp * 0.1)); res = '해독'; }
    else if (it.use.type === 'revive') { if (t.hp > 0) return room.error(name, '쓰러진 동료에게만 쓸 수 있다.'); t.hp = Math.round(tm.hp * 0.3); res = '부활'; }
    c.items[id]--;
    room.log('loot', `🧪 ${josa(name, '이/가')} ${josa(it.name, '을/를')} 사용 → ${t.name} ${res}`);
    room.broadcastState();
  }

  equip(name, accId) {
    const room = this.room;
    const c = room.char(name);
    if (!c.accessories?.includes(accId)) return;
    c.accessory = accId;
    room.log('system', `💍 ${josa(name, '이/가')} 「${ACCESSORIES[accId].name}」${jo(ACCESSORIES[accId].name, '을/를')} 장착했다.`);
    room.broadcastState();
  }
}
