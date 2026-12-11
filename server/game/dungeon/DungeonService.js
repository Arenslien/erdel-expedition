// 던전: 입장 → 방 3개(전투/상자/이벤트/보스) → 클리어 또는 철수
import { BIOMES, BOSSES, ITEMS } from '../data/index.js';
import { randInt, chance, pick } from '../util/random.js';
import { josa } from '../util/josa.js';
import { maxStats, addItem } from '../character/character.js';
import { makeBoss, randomPack } from '../combat/monsterFactory.js';
import { tileFeatures } from '../world/tile.js';

export class DungeonService {
  constructor(room) {
    this.room = room;
  }

  // 방 순서: 인스턴스 = 전투·상자·보스, 고대 = 이벤트·전투·보스
  steps() {
    return this.room.dungeon.def.type === 'instance' ? ['combat', 'chest', 'boss'] : ['event', 'combat', 'boss'];
  }

  enter(name) {
    const room = this.room;
    if (room.mode !== 'explore') return;
    const f = tileFeatures(room.pos.x, room.pos.y);
    let entry = f.dungeon;
    if (!entry && f.ancient && room.discovered.has(f.ancient[0])) entry = f.ancient;
    if (!entry) return room.error(name, '여기엔 들어갈 던전이 없다.');
    const [key, def] = entry;
    room.mode = 'dungeon';
    room.dungeon = { key, def, step: -1, done: true, chestOpened: false };
    room.log('dungeon', `🕯 ${josa(name, '이/가')} 앞장서 「${def.name}」에 들어섰다. ${def.intro}`);
    this.nextRoom(name);
  }

  nextRoom(name) {
    const room = this.room;
    const D = room.dungeon;
    if (!D || room.mode !== 'dungeon') return;
    if (!D.done) return room.error(name, '아직 이 방을 정리하지 못했다!');
    D.step++;
    D.done = false;
    const type = this.steps()[D.step];
    const b = BIOMES[D.def.biome];
    const n = Math.max(1, room.members.size);
    room.log('dungeon', `🚪 [${D.step + 1}/3] ${D.def.rooms[D.step]}`);
    if (type === 'combat') {
      const ancient = D.def.type === 'ancient';
      const count = ancient ? 3 : Math.min(3, 1 + Math.ceil(n / 2));
      const pack = randomPack(room, D.def.biome, count, ancient ? 1 : 0);
      return room.encounters.startCombat(pack, { kind: 'dungeon', canFlee: true, title: D.def.name, biomeKey: D.def.biome });
    }
    if (type === 'boss') {
      const boss = makeBoss(room, D.def.boss, b.lv[1]);
      room.log('danger', `⚠ ${BOSSES[D.def.boss].intro}`);
      return room.encounters.startCombat([boss], { kind: D.def.type, canFlee: false, title: `${D.def.name} — ${boss.name}`, biomeKey: D.def.biome, boss: true });
    }
    D.done = true; // 상자·이벤트 방은 바로 통과 가능
    if (type === 'chest') room.log('event', '📦 상자가 있다. [상자 열기] 또는 /행동으로 조사해보자.');
    else room.log('event', '🔮 기묘한 방이다. /행동으로 주변을 살펴보거나 [다음 방]으로 나아가자.');
    room.broadcastState();
  }

  // 던전 안 전투에서 이긴 뒤: 보스방이면 클리어, 아니면 다음 방으로
  afterCombat() {
    const room = this.room;
    const D = room.dungeon;
    D.done = true;
    if (this.steps()[D.step] === 'boss') {
      room.log('dungeon', `🏁 「${D.def.name}」 클리어!`);
      room.encounters.grantAccessory(D.def.boss, D.def.type + ':' + D.key);
      room.dungeon = null;
      room.mode = 'explore';
    } else {
      room.mode = 'dungeon';
      room.log('dungeon', '➡ 방을 정리했다. [다음 방]으로 나아가자.');
    }
    room.broadcastState();
  }

  openChest(name) {
    const room = this.room;
    const D = room.dungeon;
    if (!D || this.steps()[D.step] !== 'chest' || D.chestOpened) return;
    D.chestOpened = true;
    const b = BIOMES[D.def.biome];
    if (chance(20)) {
      for (const c of room.partyChars()) { const n = Math.round(maxStats(c).hp * 0.1); c.hp = Math.max(1, c.hp - n); }
      room.log('danger', `💥 ${josa(name, '이/가')} 상자를 열자 독침이 튀어나왔다! 파티 전원 HP -10%`);
    } else {
      const g = b.lv[1] * 10 + randInt(0, 20);
      for (const c of room.partyChars()) c.gold += g;
      const who = pick(room.partyChars()); const id = pick(b.loot);
      addItem(who, id);
      room.log('loot', `📦 상자 안에서 금화가 쏟아진다! 전원 골드 +${g}, ${ITEMS[id].name} → ${who.name}`);
    }
    room.broadcastState();
  }

  leave(name) {
    const room = this.room;
    if (room.mode !== 'dungeon') return;
    room.log('system', `🚪 ${josa(name, '이/가')} 철수를 외쳤다. 던전 밖으로 나왔다. (진행 초기화)`);
    room.dungeon = null;
    room.mode = 'explore';
    room.broadcastState();
  }
}
