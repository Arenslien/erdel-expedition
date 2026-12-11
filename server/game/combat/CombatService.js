// 전투 바깥쪽: 조우 · 전투 시작 · 전투 입력 · 끝난 뒤 보상/전멸/도망 처리
import { CONFIG, START, BIOMES, BOSSES, ITEMS, ACCESSORIES } from '../data/index.js';
import { randInt, chance, pick } from '../util/random.js';
import { josa, jo } from '../util/josa.js';
import { maxStats, addItem } from '../character/character.js';
import { gainXp } from '../growth/leveling.js';
import { Combat } from './Combat.js';
import { makeBoss, randomPack } from './monsterFactory.js';

export class CombatService {
  constructor(room) {
    this.room = room;
    this.bossCooldown = {}; // 바이옴 → 필드보스가 다시 나올 수 있는 시각
  }

  // 전투 중 입력 (공격·스킬·아이템·방어·도망·자유 행동)
  act(name, action) {
    const room = this.room;
    if (!room.combat) return;
    const err = room.combat.choose(name, action || {});
    if (err && err !== 'busy') room.error(name, err);
  }

  // 현재 바이옴에서 몬스터 무리 또는 필드보스와 마주친다
  startEncounter() {
    const room = this.room;
    const bk = room.biomeKey();
    const b = BIOMES[bk];
    if (b.safe) return;
    const cdOk = !this.bossCooldown[bk] || Date.now() > this.bossCooldown[bk];
    if (cdOk && chance(CONFIG.fieldBossChance)) {
      const boss = makeBoss(room, b.boss, b.lv[1]);
      room.log('danger', `⚠ ${BOSSES[b.boss].intro}`);
      return this.startCombat([boss], { kind: 'field', canFlee: false, title: `필드보스 — ${boss.name}`, bossKey: b.boss, biomeKey: bk });
    }
    const n = Math.max(1, room.members.size);
    const count = Math.min(3, 1 + randInt(0, n - 1));
    const pack = randomPack(room, bk, count);
    room.log('danger', `❗ ${pack.map((e) => e.name).join(', ')} 출현!`);
    this.startCombat(pack, { kind: 'normal', canFlee: true, title: b.name, biomeKey: bk });
  }

  startCombat(enemies, opts) {
    const room = this.room;
    room.mode = 'combat';
    room.combat = new Combat(room, enemies, { ...opts, onEnd: (res) => this.onCombatEnd(res, opts, enemies) });
    for (const c of room.partyChars()) {
      if (c.nextBuff) {
        room.combat.fx(c.name).buffs.push({ stats: ['atk', 'mag'], pct: 10, turns: 99 });
        c.nextBuff = false;
        room.log('combat', `✨ ${josa(c.name, '은/는')} 기운이 넘친다! (이번 전투 공격 +10%)`);
      }
    }
    room.combat.start();
  }

  onCombatEnd(result, opts, enemies) {
    const room = this.room;
    room.combat = null;
    if (result === 'win') {
      this.giveRewards(opts, enemies);
      if (room.dungeon) return room.dungeons.afterCombat();
      room.mode = 'explore';
    } else if (result === 'lose') {
      this.wipe();
    } else if (result === 'flee') {
      if (room.dungeon) {
        room.log('system', '🏃 던전 밖으로 도망쳤다! 진행 상황은 초기화된다.');
        room.dungeon = null;
      } else {
        room.pos = { ...room.prevPos };
        room.log('system', `🏃 왔던 길로 물러났다. (${room.pos.x},${room.pos.y})`);
      }
      room.mode = 'explore';
    }
    room.broadcastState();
  }

  // 승리 보상: 경험치·골드·레벨 업 스킬 후보·전리품·필드보스 장신구
  giveRewards(opts, enemies) {
    const room = this.room;
    const party = room.partyChars();
    const xp = enemies.reduce((s, e) => s + e.xp, 0);
    const gold = enemies.reduce((s, e) => s + e.gold, 0);
    room.log('loot', `🏆 승리! 파티원 모두 경험치 +${xp}, 골드 +${gold}`);
    for (const c of party) {
      const ms = maxStats(c);
      if (c.hp <= 0) { c.hp = Math.round(ms.hp * CONFIG.reviveAfterWinPct / 100); room.log('system', `${josa(c.name, '이/가')} 비틀거리며 일어났다.`); }
      c.gold += gold;
      for (const L of gainXp(c, xp)) {
        room.log('levelup', `🎉 ${c.name} 레벨 업! Lv${L} — HP·MP 완전 회복`);
        if (L >= 2) room.growth.queue(c, L);
      }
    }
    const loot = BIOMES[opts.biomeKey]?.loot || ['potion'];
    for (const e of enemies) {
      if (chance(CONFIG.dropChance) && party.length) {
        const who = pick(party); const id = pick(loot);
        addItem(who, id);
        room.log('loot', `🎁 ${e.name}의 전리품: ${ITEMS[id].name} → ${who.name}`);
      }
    }
    if (opts.kind === 'field') {
      this.bossCooldown[opts.biomeKey] = Date.now() + CONFIG.fieldBossCooldownMs;
      this.grantAccessory(opts.bossKey, 'field:' + opts.bossKey);
    }
  }

  // 보스 장신구: 같은 보스는 캐릭터마다 한 번만
  grantAccessory(bossKey, clearKey) {
    const room = this.room;
    const acc = BOSSES[bossKey]?.accessory;
    if (!acc) return;
    for (const c of room.partyChars()) {
      if (c.cleared.includes(clearKey)) continue;
      c.cleared.push(clearKey);
      c.accessories ||= [];
      if (!c.accessories.includes(acc)) c.accessories.push(acc);
      if (!c.accessory) c.accessory = acc;
      room.log('loot', `💍 ${josa(c.name, '이/가')} 장신구 「${ACCESSORIES[acc].name}」${jo(ACCESSORIES[acc].name, '을/를')} 얻었다! (${ACCESSORIES[acc].desc})${c.accessory === acc ? ' (자동 장착)' : ' [가방]에서 장착 가능'}`);
    }
  }

  wipe() {
    const room = this.room;
    room.log('danger', '💀 파티 전멸… 정신을 차려보니 하젤 마을 여관이다. (골드 10% 손실)');
    for (const c of room.partyChars()) {
      const ms = maxStats(c);
      const lost = Math.floor(c.gold * CONFIG.wipeGoldLossPct / 100);
      c.gold -= lost; c.hp = ms.hp; c.mp = ms.mp; c.poison = 0;
    }
    room.pos = { ...START };
    room.dungeon = null;
    room.mode = 'explore';
    room.night = false;
    room.world.rollWeather();
  }
}
