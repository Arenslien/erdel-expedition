// 전투 한 판: 턴 진행(15초) · 행동 순서 · 피해 공식. 행동 내용은 playerActions/, enemyActions/ 목록에서
import { CONFIG, CLASSES, WEATHER } from '../data/index.js';
import { rand, chance, pick } from '../util/random.js';
import { josa } from '../util/josa.js';
import { maxStats, hasPassiveItem } from '../character/character.js';
import { judgeCombat } from '../ai.js';
import { PLAYER_ACTIONS } from './playerActions/index.js';
import { ENEMY_ACTIONS } from './enemyActions/index.js';

export class Combat {
  constructor(room, enemies, opts) {
    this.room = room;
    this.enemies = enemies;
    this.opts = opts; // {kind, canFlee, title, onEnd(result)}
    this.turn = 0;
    this.pfx = {};
    this.choices = {};
    this.deadlines = {};
    this.bonusUsed = new Set();
    this.resolving = false;
    this.over = false;
    this.timer = null;
  }

  // ───────── 엔티티 ─────────
  fx(name) {
    return (this.pfx[name] ||= { buffs: [], shield: 0, stunned: 0, dots: [], taunt: 0, cds: {}, defending: false, protect: 0 });
  }
  party() { return this.room.partyChars(); }
  pEnt(c) { return { isPlayer: true, id: c.name, name: c.name, char: c, cls: c.cls, fx: this.fx(c.name) }; }
  eEnt(e) { return { isPlayer: false, id: e.id, name: e.name, e, fx: e }; }
  hp(ent) { return ent.isPlayer ? ent.char.hp : ent.e.hp; }
  maxHp(ent) { return ent.isPlayer ? maxStats(ent.char).hp : ent.e.maxHp; }
  alive(ent) { return this.hp(ent) > 0; }
  aliveEnemies() { return this.enemies.filter((e) => e.hp > 0); }
  aliveParty() { return this.party().filter((c) => c.hp > 0); }

  stat(ent, k) {
    const base = ent.isPlayer ? maxStats(ent.char)[k] : ent.e[k];
    let sum = 0;
    for (const b of ent.fx.buffs) if (b.stats.includes(k)) sum += b.pct;
    if (k === 'crit' || k === 'eva') return base + sum;
    return Math.max(base * 0.1, base * (1 + sum / 100));
  }
  primaryKey(ent) { return ent.isPlayer ? CLASSES[ent.cls].primary : null; }

  hurt(ent, n) {
    if (ent.isPlayer) ent.char.hp = Math.max(0, ent.char.hp - n);
    else ent.e.hp = Math.max(0, ent.e.hp - n);
  }
  heal(ent, n) {
    n = Math.max(0, Math.round(n));
    const max = this.maxHp(ent);
    const before = this.hp(ent);
    const after = Math.min(max, before + n);
    if (ent.isPlayer) ent.char.hp = after; else ent.e.hp = after;
    return after - before;
  }
  downTag(ent) {
    if (this.alive(ent)) return '';
    return ent.isPlayer ? ` 💀 ${josa(ent.name, '이/가')} 쓰러졌다!` : ` ☠ ${ent.name} 처치!`;
  }

  // 피해 공식 (밸런싱.md 3)
  damage(att, tgt, mult, element, o = {}) {
    const W = WEATHER[this.room.weather] || WEATHER['맑음'];
    const hitChance = o.sureHit ? 100 : Math.max(CONFIG.minHit, CONFIG.baseHit - this.stat(tgt, 'eva') + (W.hit || 0));
    if (!chance(hitChance)) return { miss: true, dmg: 0 };
    const atkKey = att.isPlayer ? CLASSES[att.cls].primary : element === '물리' ? 'atk' : 'mag';
    const defKey = element === '물리' ? 'def' : 'res';
    let dmg = this.stat(att, atkKey) * mult * 30 / (30 + this.stat(tgt, defKey)) * rand(0.9, 1.1);
    dmg *= 1 + (W.elem[element] || 0) / 100;
    if (att.isPlayer) {
      const ms = maxStats(att.char);
      dmg *= 1 + (ms.elem[element] || 0) / 100;
      if (this.turn === 1 && ms.firstTurn) dmg *= 1 + ms.firstTurn / 100;
    }
    const crit = chance(this.stat(att, 'crit') + (o.critBonus || 0));
    if (crit) dmg *= CONFIG.critMult;
    if (tgt.fx.defending) dmg *= 0.5;
    if (tgt.fx.protect) dmg *= 1 - tgt.fx.protect / 100;
    dmg = Math.max(1, Math.round(dmg));
    let absorbed = 0;
    if (tgt.fx.shield > 0) {
      absorbed = Math.min(Math.round(tgt.fx.shield), dmg);
      tgt.fx.shield -= absorbed; dmg -= absorbed;
    }
    this.hurt(tgt, dmg);
    return { dmg, crit, absorbed };
  }
  fmtHit(tgt, r) {
    if (r.miss) return `${tgt.name}: 빗나감!`;
    return `${tgt.name}에게 ${r.dmg} 피해${r.crit ? ' (치명타!)' : ''}${r.absorbed ? ` (보호막 ${r.absorbed} 흡수)` : ''}${this.downTag(tgt)}`;
  }

  dotFrom(src, tgt, mult, element, turns) {
    const atkKey = src.isPlayer ? CLASSES[src.cls].primary : 'mag';
    const defKey = element === '물리' ? 'def' : 'res';
    const per = Math.max(1, Math.round(this.stat(src, atkKey) * mult * 30 / (30 + this.stat(tgt, defKey))));
    tgt.fx.dots.push({ per, turns, element });
    return per;
  }

  tryStun(tgt, pct) {
    const isBoss = !tgt.isPlayer && tgt.e.isBoss;
    if (chance(isBoss ? pct / 2 : pct)) { tgt.fx.stunned = Math.max(tgt.fx.stunned, 1); return true; }
    return false;
  }

  // ───────── 진행 ─────────
  log(text, kind = 'combat') { this.room.log(kind, text); }

  start() {
    this.log(`⚔ 전투 시작! — ${this.opts.title || ''}`, 'danger');
    for (const e of this.enemies) this.log(`  ${e.isBoss ? '👑 ' : ''}${e.name} (Lv${e.level}, HP ${e.maxHp})`, 'combat');
    this.startTurn();
  }

  startTurn() {
    if (this.over) return;
    this.turn++;
    const cold = this.room.temp <= CONFIG.coldThreshold;
    for (const c of this.aliveParty()) {
      const ms = maxStats(c);
      c.mp = Math.min(ms.mp, c.mp + Math.round(ms.mp * CONFIG.turnMpRegenPct / 100));
      if (ms.regen) c.hp = Math.min(ms.hp, c.hp + Math.max(1, Math.round(ms.hp * ms.regen / 100)));
      if (cold && !hasPassiveItem(c, 'cold') && c.hp > 1) {
        const n = Math.max(1, Math.round(ms.hp * CONFIG.coldTurnPct / 100));
        c.hp = Math.max(1, c.hp - n);
        this.log(`🥶 혹한! ${josa(c.name, '이/가')} 떨며 ${n} 피해`, 'env');
      }
    }
    // 지속 피해
    const all = [...this.aliveParty().map((c) => this.pEnt(c)), ...this.aliveEnemies().map((e) => this.eEnt(e))];
    for (const ent of all) {
      let total = 0;
      for (const d of ent.fx.dots) { total += d.per; d.turns--; }
      ent.fx.dots = ent.fx.dots.filter((d) => d.turns > 0);
      if (total > 0) {
        this.hurt(ent, total);
        this.log(`☠ ${josa(ent.name, '이/가')} 지속 피해로 ${total} 피해${this.downTag(ent)}`);
      }
    }
    if (this.checkEnd()) return;

    this.choices = {};
    this.bonusUsed = new Set();
    const base = Date.now() + CONFIG.turnSeconds * 1000;
    this.deadlines = {};
    for (const c of this.party()) this.deadlines[c.name] = base;
    this.log(`── ${this.turn}턴 ── ⏱ ${CONFIG.turnSeconds}초`, 'turn');
    this.room.broadcastState();
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 250);
  }

  tick() {
    if (this.resolving || this.over) return;
    const now = Date.now();
    const waiting = this.aliveParty().filter((c) =>
      !this.choices[c.name] && this.room.isOnline(c.name) && now < (this.deadlines[c.name] || 0));
    if (!waiting.length) this.resolve();
  }

  choose(name, action) {
    if (this.over || this.resolving) return 'busy';
    const c = this.party().find((p) => p.name === name);
    if (!c || c.hp <= 0) return '쓰러진 상태에서는 행동할 수 없습니다.';
    if (this.choices[name]) return '이미 행동을 골랐습니다.';
    const def = PLAYER_ACTIONS[action.type];
    if (!def) return '알 수 없는 행동입니다.';
    const err = def.validate?.(this, c, action);
    if (err) return err;
    this.choices[name] = action;
    this.room.broadcastState();
    this.tick();
    return null;
  }

  typing(name) {
    if (this.over || this.resolving || this.choices[name] || this.bonusUsed.has(name)) return;
    this.bonusUsed.add(name);
    this.deadlines[name] = (this.deadlines[name] || Date.now()) + CONFIG.typingBonusSeconds * 1000;
    this.room.broadcastState();
  }

  async resolve() {
    this.resolving = true;
    clearInterval(this.timer);
    const party = this.aliveParty();
    for (const c of party) if (!this.choices[c.name]) this.choices[c.name] = { type: 'doze' };

    // 자유 행동 일괄 판정
    const frees = party.filter((c) => PLAYER_ACTIONS[this.choices[c.name].type]?.judged);
    let interp = {};
    if (frees.length) {
      this.log('🎲 자유 행동 판정 중…', 'system');
      this.room.broadcastState();
      interp = await judgeCombat({
        noAI: !this.room.takeAiToken(),
        actions: frees.map((c) => ({ name: c.name, cls: c.cls, text: this.choices[c.name].text })),
        enemies: this.aliveEnemies().map((e) => ({ id: e.id, name: e.name, hp: Math.round(e.hp / e.maxHp * 100) + '%' })),
        allies: this.party().map((c) => ({ name: c.name, 직업: CLASSES[c.cls].name, hp: Math.round(c.hp / maxStats(c).hp * 100) + '%', 쓰러짐: c.hp <= 0 })),
        biome: this.room.biome(), weather: this.room.weather,
      });
      if (this.over) return;
    }

    // 턴 플래그 초기화 + 선처리(방어·감싸기는 이번 턴 모든 행동보다 먼저)
    for (const c of this.party()) { const f = this.fx(c.name); f.defending = false; f.protect = 0; }
    for (const e of this.enemies) { e.defending = false; e.protect = 0; }
    for (const c of party) {
      const ch = this.choices[c.name];
      PLAYER_ACTIONS[ch.type]?.prepare?.(this, c, ch, { interp });
    }

    const order = [
      ...party.map((c) => this.pEnt(c)),
      ...this.aliveEnemies().map((e) => this.eEnt(e)),
    ].map((ent) => ({ ent, init: this.stat(ent, 'spd') * rand(0.9, 1.1) }))
      .sort((a, b) => b.init - a.init).map((x) => x.ent);

    this.fleeTried = false;
    for (const ent of order) {
      if (this.over) break;
      if (!this.alive(ent)) continue;
      if (ent.isPlayer && !this.room.hasMember(ent.name)) continue;
      if (ent.fx.stunned > 0) {
        ent.fx.stunned--;
        this.log(`💫 ${josa(ent.name, '은/는')} 기절해서 움직이지 못한다!`);
        continue;
      }
      try {
        if (ent.isPlayer) this.playerAct(ent, this.choices[ent.name]);
        else this.enemyAct(ent);
      } catch (err) { console.error(err); }
      if (this.checkEnd()) break;
    }
    if (this.over) return;
    this.endTurn();
    this.resolving = false;
    this.startTurn();
  }

  endTurn() {
    const ents = [...this.party().map((c) => this.pEnt(c)), ...this.enemies.map((e) => this.eEnt(e))];
    for (const ent of ents) {
      for (const b of ent.fx.buffs) b.turns--;
      ent.fx.buffs = ent.fx.buffs.filter((b) => b.turns > 0);
      if (ent.fx.taunt > 0) ent.fx.taunt--;
      if (ent.isPlayer) for (const k in ent.fx.cds) if (ent.fx.cds[k] > 0) ent.fx.cds[k]--;
    }
  }

  checkEnd() {
    if (this.over) return true;
    if (!this.aliveEnemies().length) { this.finish('win'); return true; }
    if (!this.aliveParty().length) { this.finish('lose'); return true; }
    return false;
  }

  finish(result) {
    if (this.over) return;
    this.over = true;
    clearInterval(this.timer);
    this.opts.onEnd(result, this);
  }

  abort() { this.over = true; clearInterval(this.timer); }

  // ───────── 타깃 ─────────
  enemyTarget(id) {
    const e = this.aliveEnemies().find((x) => x.id === id) || pick(this.aliveEnemies());
    return e ? this.eEnt(e) : null;
  }
  allyTarget(name, self) {
    const c = this.aliveParty().find((x) => x.name === name);
    return c ? this.pEnt(c) : self;
  }
  downedTarget(name) {
    const downs = this.party().filter((c) => c.hp <= 0);
    const c = downs.find((x) => x.name === name) || downs[0];
    return c ? this.pEnt(c) : null;
  }

  // ───────── 행동 (목록: playerActions/, enemyActions/) ─────────
  playerAct(ent, ch) {
    PLAYER_ACTIONS[ch.type]?.run(this, ent, ch);
  }

  enemyAct(ent) {
    const e = ent.e;
    const targets = this.aliveParty().filter((c) => this.room.hasMember(c.name)).map((c) => this.pEnt(c));
    if (!targets.length) return;
    const taunter = targets.find((t) => t.fx.taunt > 0);
    const one = () => taunter || pick(targets);
    const useSkill = e.skills.length && chance(e.isBoss ? CONFIG.bossSkillChance : CONFIG.monsterSkillChance);
    const act = (useSkill && ENEMY_ACTIONS[pick(e.skills)]) || ENEMY_ACTIONS.basic;
    act(this, ent, { targets, one });
  }

  // ───────── 클라이언트용 ─────────
  view(forName) {
    const st = (fx) => {
      const s = [];
      if (fx.stunned > 0) s.push('기절');
      if (fx.dots.length) s.push('지속피해');
      if (fx.shield > 0) s.push('보호막' + Math.round(fx.shield));
      if (fx.taunt > 0) s.push('도발');
      if (fx.buffs.some((b) => b.pct > 0)) s.push('강화');
      if (fx.buffs.some((b) => b.pct < 0)) s.push('약화');
      return s;
    };
    const partyFx = {};
    for (const c of this.party()) partyFx[c.name] = st(this.fx(c.name));
    return {
      turn: this.turn, title: this.opts.title, kind: this.opts.kind, canFlee: this.opts.canFlee,
      resolving: this.resolving,
      remainingMs: Math.max(0, (this.deadlines[forName] || 0) - Date.now()),
      bonusUsed: this.bonusUsed.has(forName),
      enemies: this.enemies.map((e) => ({ id: e.id, name: e.name, level: e.level, hp: e.hp, maxHp: e.maxHp, isBoss: e.isBoss, status: st(e) })),
      chosen: Object.keys(this.choices),
      myChoice: this.choices[forName]?.type || null,
      cds: this.fx(forName).cds,
      partyFx,
    };
  }
}
