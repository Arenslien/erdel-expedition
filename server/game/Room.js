// 파티 방 하나: 공유 상태(멤버·위치·모드·날씨)와 로그·상태 방송만 맡는다.
// 기능은 서비스가 맡고, 서비스끼리는 room.<서비스>로 서로 부른다.
import { CONFIG, CLASSES, MAP, START, BIOMES } from './data/index.js';
import { josa } from './util/josa.js';
import { maxStats } from './character/character.js';
import { store } from './save/store.js';
import { buildState } from './stateView.js';
import { ChatService } from './chat/ChatService.js';
import { WorldService } from './world/WorldService.js';
import { ExploreService } from './explore/ExploreService.js';
import { CombatService } from './combat/CombatService.js';
import { DungeonService } from './dungeon/DungeonService.js';
import { ShopService } from './shop/ShopService.js';
import { InventoryService } from './inventory/InventoryService.js';
import { SkillChoiceService } from './growth/SkillChoiceService.js';

const HISTORY_MAX = 200;     // 방 로그 보관 수
const REJOIN_HISTORY = 80;   // 들어올 때 보여 줄 지난 로그 수

export class Room {
  constructor(code, onEmpty) {
    this.code = code;
    this.onEmpty = onEmpty;
    this.members = new Map(); // 닉네임 → { ws, char }
    this.history = [];
    this.aiCalls = [];

    // 파티 공유 상태
    this.pos = { ...START };
    this.prevPos = { ...START };
    this.visited = new Set([`${START.x},${START.y}`]);
    this.discovered = new Set();
    this.weather = '맑음';
    this.temp = 18;
    this.night = false;
    this.mode = 'explore'; // explore | combat | dungeon
    this.combat = null;    // 진행 중인 Combat
    this.dungeon = null;   // 진행 중인 던전 { key, def, step, done, chestOpened }

    // 기능 서비스
    this.chat = new ChatService(this);
    this.world = new WorldService(this);
    this.explore = new ExploreService(this);
    this.encounters = new CombatService(this);
    this.dungeons = new DungeonService(this);
    this.shop = new ShopService(this);
    this.inventory = new InventoryService(this);
    this.growth = new SkillChoiceService(this);

    this.world.rollWeather(true);
  }

  // ───────── 조회 ─────────
  biomeKey(x = this.pos.x, y = this.pos.y) { return MAP[y][x]; }
  biome() { return BIOMES[this.biomeKey()]; }
  partyChars() { return [...this.members.values()].map((m) => m.char); }
  hasMember(name) { return this.members.has(name); }
  isOnline(name) { return this.members.has(name); }
  char(name) { return this.members.get(name)?.char; }

  // ───────── 보내기 ─────────
  send(name, msg) {
    const m = this.members.get(name);
    if (m && m.ws.readyState === 1) m.ws.send(JSON.stringify(msg));
  }

  error(name, msg) { this.send(name, { t: 'error', msg }); }

  log(kind, text, extra = {}) {
    const entry = { kind, text, ts: Date.now(), ...extra };
    this.history.push(entry);
    if (this.history.length > HISTORY_MAX) this.history.shift();
    const payload = JSON.stringify({ t: 'log', entries: [entry] });
    for (const m of this.members.values()) if (m.ws.readyState === 1) m.ws.send(payload);
  }

  state(name) { return buildState(this, name); }

  broadcastState() {
    for (const name of this.members.keys()) this.send(name, this.state(name));
    store.save();
  }

  // 방 단위 AI 호출 한도 (분당)
  takeAiToken() {
    const now = Date.now();
    this.aiCalls = this.aiCalls.filter((t) => now - t < 60000);
    if (this.aiCalls.length >= CONFIG.roomAiPerMinute) return false;
    this.aiCalls.push(now);
    return true;
  }

  // ───────── 입장 / 퇴장 ─────────
  addMember(ws, char) {
    if (this.members.size >= CONFIG.maxParty) return '파티가 가득 찼습니다 (최대 4명).';
    if (char.hp <= 0) char.hp = Math.round(maxStats(char).hp * 0.3);
    this.members.set(char.name, { ws, char });
    for (const d of char.discovered || []) this.discovered.add(d);
    ws.send(JSON.stringify({ t: 'log', entries: this.history.slice(-REJOIN_HISTORY), replace: true }));
    this.log('system', `👋 ${josa(char.name, '이/가')} 파티에 합류했다! (${CLASSES[char.cls].name} Lv${char.level})`);
    if (this.members.size === 1 && this.mode === 'explore' && this.biome().safe) this.log('env', '🏠 하젤 마을. 상점과 휴식을 이용할 수 있다. 마을 밖으로 나가 원정을 시작하자! (방 코드를 친구에게 알려주세요)');
    this.broadcastState();
    return null;
  }

  removeMember(name) {
    if (!this.members.has(name)) return;
    this.members.delete(name);
    this.log('system', `🚪 ${josa(name, '이/가')} 파티를 떠났다.`);
    if (!this.members.size) {
      this.combat?.abort();
      this.onEmpty(this);
      return;
    }
    this.combat?.tick();
    this.broadcastState();
  }
}
