// 칸(x, y)에 있는 NPC · 인스턴스 던전 · 고대 던전
import { NPCS, DUNGEONS, ANCIENTS } from '../data/index.js';

export const tileFeatures = (x, y) => ({
  npc: Object.entries(NPCS).find(([, n]) => n.x === x && n.y === y),
  dungeon: Object.entries(DUNGEONS).find(([, d]) => d.x === x && d.y === y),
  ancient: Object.entries(ANCIENTS).find(([, d]) => d.x === x && d.y === y),
});
