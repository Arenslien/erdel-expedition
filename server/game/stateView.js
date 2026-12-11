// 화면으로 보낼 방 상태 (플레이어마다 '나' 정보가 다르다)
import { CONFIG, CLASSES, MAP, WEATHER, NPCS, DUNGEONS, ANCIENTS, ITEMS, ACCESSORIES } from './data/index.js';
import { maxStats, allSkills } from './character/character.js';
import { xpToNext } from './growth/leveling.js';
import { describeEffects, skillSelectTarget } from './growth/skillBuilder.js';
import { aiStatus } from './ai.js';
import { tileFeatures } from './world/tile.js';

export function buildState(room, name) {
  return {
    t: 'state',
    me: meView(room, name),
    party: room.partyChars().map(partyMemberView),
    room: { code: room.code, ai: aiStatus() },
    world: worldView(room),
    mode: room.mode,
    combat: room.combat ? room.combat.view(name) : null,
    dungeon: room.dungeon ? {
      name: room.dungeon.def.name, step: room.dungeon.step + 1, total: 3, type: room.dungeons.steps()[room.dungeon.step],
      done: room.dungeon.done, chestOpened: room.dungeon.chestOpened, ancient: room.dungeon.def.type === 'ancient',
    } : null,
    shop: room.shop.list(),
  };
}

function meView(room, name) {
  const c = room.char(name);
  const P = CLASSES[c.cls].primary;
  const ms = maxStats(c);
  const skillView = (s) => ({
    id: s.id, name: s.name, desc: s.desc, kind: s.kind || 'active', mp: s.mp, cd: s.cd, element: s.element, base: !!s.base,
    detail: describeEffects(s.effects, P), target: s.kind === 'passive' ? 'none' : skillSelectTarget(s),
  });
  const slot = c.pendingChoices?.[0];
  return {
    name: c.name, cls: c.cls, clsName: CLASSES[c.cls].name, role: CLASSES[c.cls].role, level: c.level,
    xp: c.xp, xpNext: xpToNext(c.level), gold: c.gold, hp: c.hp, mp: c.mp,
    stats: Object.fromEntries(Object.entries(ms).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, Math.round(v * 10) / 10])),
    items: Object.entries(c.items).filter(([, n]) => n > 0).map(([id, n]) => ({ id, count: n, name: ITEMS[id].name, desc: ITEMS[id].desc, usable: !!ITEMS[id].use, target: ITEMS[id].use?.target })),
    skills: allSkills(c).map(skillView),
    passives: (c.passives || []).map(skillView),
    accessory: c.accessory ? { id: c.accessory, ...ACCESSORIES[c.accessory] } : null,
    accessories: (c.accessories || []).map((id) => ({ id, ...ACCESSORIES[id] })),
    poison: c.poison, nextBuff: !!c.nextBuff,
    pending: slot ? {
      level: slot.level, loading: slot.loading, remaining: c.pendingChoices.length,
      candidates: slot.candidates.map(skillView),
      activeFull: (c.skills || []).length >= CONFIG.activeSlots,
      passiveFull: (c.passives || []).length >= CONFIG.passiveSlots,
      replaceActive: (c.skills || []).map(skillView), replacePassive: (c.passives || []).map(skillView),
    } : null,
    exploreReadyAt: room.explore.readyAt(name),
  };
}

function partyMemberView(p) {
  const pm = maxStats(p);
  return { name: p.name, clsName: CLASSES[p.cls].name, cls: p.cls, level: p.level, hp: p.hp, maxHp: pm.hp, mp: p.mp, maxMp: pm.mp, poison: p.poison > 0, choosing: !!p.pendingChoices?.length };
}

function worldView(room) {
  const b = room.biome();
  const f = tileFeatures(room.pos.x, room.pos.y);
  // 지도 표시: 가 본 NPC·인스턴스 던전, 발견한 고대 던전
  const markers = [];
  for (const n of Object.values(NPCS)) if (room.visited.has(`${n.x},${n.y}`)) markers.push({ x: n.x, y: n.y, type: 'npc', name: n.name });
  for (const d of Object.values(DUNGEONS)) if (room.visited.has(`${d.x},${d.y}`)) markers.push({ x: d.x, y: d.y, type: 'dungeon', name: d.name });
  for (const [k, d] of Object.entries(ANCIENTS)) if (room.discovered.has(k)) markers.push({ x: d.x, y: d.y, type: 'ancient', name: d.name });

  return {
    x: room.pos.x, y: room.pos.y, biomeKey: room.biomeKey(), biome: b.name, lv: b.lv || null, desc: b.desc,
    weather: room.weather, weatherIcon: WEATHER[room.weather].icon, temp: room.temp, night: room.night,
    map: MAP.map((row, y) => [...row].map((ch, x) => (room.visited.has(`${x},${y}`) ? ch : '?')).join('')),
    markers,
    tile: {
      village: !!b.safe,
      npc: f.npc ? f.npc[1].name : null,
      dungeon: f.dungeon ? f.dungeon[1].name : f.ancient && room.discovered.has(f.ancient[0]) ? f.ancient[1].name : null,
    },
  };
}
