import { CONFIG, CLASSES, WEATHER, ITEMS } from '../data/index.js';
import { rand, chance, pick, clamp, d20 } from '../util/random.js';
import { josa } from '../util/josa.js';
import { maxStats, allSkills, hasPassiveItem } from '../character/character.js';
import { judgeCombat } from '../ai.js';

const TIER_KO = { fumble: '대실패', weak: '약함', normal: '보통', good: '성공', great: '대성공' };
const TIER_MULT = { fumble: 0, weak: 0.6, normal: 1.0, good: 1.4, great: 1.8 };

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
    if (action.type === 'skill') {
      const sk = allSkills(c).find((s) => s.id === action.skillId);
      if (!sk || sk.kind === 'passive') return '없는 스킬입니다.';
      if ((this.fx(name).cds[sk.id] || 0) > 0) return '아직 재사용 대기 중입니다.';
      if (c.mp < sk.mp) return 'MP가 부족합니다.';
    }
    if (action.type === 'item') {
      if (!(c.items[action.itemId] > 0) || !ITEMS[action.itemId]?.use) return '사용할 수 없는 아이템입니다.';
    }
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
    const frees = party.filter((c) => this.choices[c.name].type === 'free');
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

    // 턴 플래그 초기화 + 선처리(방어/보호)
    for (const c of this.party()) { const f = this.fx(c.name); f.defending = false; f.protect = 0; }
    for (const e of this.enemies) { e.defending = false; e.protect = 0; }
    for (const c of party) {
      const ch = this.choices[c.name];
      const f = this.fx(c.name);
      if (ch.type === 'defend' || ch.type === 'doze') f.defending = true;
      if (ch.type === 'free') {
        const it = interp[c.name];
        const roll = d20();
        const bonus = maxStats(c).check;
        const total = roll + it.creativity + bonus;
        const tier = roll === 1 ? 'fumble' : roll === 20 || total >= 20 ? 'great' : total >= 15 ? 'good' : total >= 8 ? 'normal' : 'weak';
        Object.assign(ch, { it, roll, bonus, total, tier });
        if (it.intent === 'defend' && tier !== 'fumble') f.defending = true;
        if (it.intent === 'protect' && tier !== 'fumble') {
          const t = this.aliveParty().find((p) => p.name === it.target && p.name !== c.name) || this.aliveParty().find((p) => p.name !== c.name);
          if (t) { this.fx(t.name).protect = 40; ch.protectTarget = t.name; }
        }
      }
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

  // ───────── 플레이어 행동 ─────────
  playerAct(ent, ch) {
    const c = ent.char;
    const ms = maxStats(c);
    const N = ent.name;
    switch (ch.type) {
      case 'doze':
        this.log(`😴 ${josa(N, '은/는')} 졸았다… (자동 방어)`, 'doze');
        return;
      case 'defend': {
        const mp = Math.round(ms.mp * CONFIG.defendMpPct / 100);
        c.mp = Math.min(ms.mp, c.mp + mp);
        this.log(`🛡 ${N} 방어 태세! (받는 피해 -50%, MP +${mp})`);
        return;
      }
      case 'attack': {
        const t = this.enemyTarget(ch.target);
        if (!t) return;
        const r = this.damage(ent, t, 1.0, CLASSES[c.cls].basicElement);
        this.log(`⚔ ${N}의 ${CLASSES[c.cls].basicName}! → ${this.fmtHit(t, r)}`);
        return;
      }
      case 'skill': return this.castSkill(ent, ch);
      case 'item': return this.useItem(ent, ch);
      case 'flee': return this.tryFlee(ent);
      case 'free': return this.freeAct(ent, ch);
    }
  }

  castSkill(ent, ch) {
    const c = ent.char;
    const sk = allSkills(c).find((s) => s.id === ch.skillId);
    if (!sk || c.mp < sk.mp || (ent.fx.cds[sk.id] || 0) > 0) {
      ent.fx.defending = true;
      this.log(`🛡 ${josa(ent.name, '은/는')} 스킬을 쓰지 못하고 방어했다.`);
      return;
    }
    c.mp -= sk.mp;
    ent.fx.cds[sk.id] = sk.cd;
    const parts = [];
    let single = null;
    const hitSet = new Set();
    const targetsFor = (kind) => {
      if (kind === 'enemy') { single ||= this.enemyTarget(ch.target); return single ? [single] : []; }
      if (kind === 'enemies') return this.aliveEnemies().map((e) => this.eEnt(e));
      if (kind === 'ally') return [this.allyTarget(ch.target, ent)];
      if (kind === 'allies') return this.aliveParty().map((p) => this.pEnt(p));
      if (kind === 'self') return [ent];
      if (kind === 'downed') { const d = this.downedTarget(ch.target); return d ? [d] : []; }
      return [];
    };
    const healStat = CLASSES[c.cls].primary === 'mag' ? this.stat(ent, 'mag') : Math.max(this.stat(ent, 'mag'), this.stat(ent, 'atk') * 0.7);
    for (const e of sk.effects) {
      const ts = targetsFor(e.target);
      for (const t of ts) {
        switch (e.type) {
          case 'dmg': {
            const r = this.damage(ent, t, e.mult, sk.element, { critBonus: e.critBonus, sureHit: e.sureHit });
            if (!r.miss) hitSet.add(t.id);
            parts.push(this.fmtHit(t, r)); break;
          }
          case 'heal': {
            const n = this.heal(t, healStat * e.mult + (e.flat || 0));
            parts.push(`${t.name} HP +${n}`); break;
          }
          case 'shield': {
            const base = e.stat === 'def' ? this.stat(ent, 'def') : this.stat(ent, CLASSES[c.cls].primary);
            const v = Math.round(base * e.mult + (e.flat || 0));
            t.fx.shield += v;
            parts.push(`${t.name} 보호막 ${v}`); break;
          }
          case 'stun': {
            if (!this.alive(t)) break;
            const hadDmg = sk.effects.some((x) => x.type === 'dmg');
            if (hadDmg && !hitSet.has(t.id)) break;
            if (this.tryStun(t, e.chance)) parts.push(`${t.name} 기절!`);
            break;
          }
          case 'dot': {
            if (!this.alive(t)) break;
            const per = this.dotFrom(ent, t, e.mult, sk.element, e.turns);
            parts.push(`${t.name} 지속피해 ${per}×${e.turns}턴`); break;
          }
          case 'buff':
            t.fx.buffs.push({ stats: e.stats, pct: e.pct, turns: e.turns + 1 });
            if (ts.length === 1 || t === ts[0]) parts.push(`${ts.length > 1 ? '파티' : t.name} ${e.stats.map((s) => s.toUpperCase()).join('·')} +${e.pct}${e.stats[0] === 'eva' ? '%p' : '%'}`);
            break;
          case 'debuff':
            if (!this.alive(t)) break;
            t.fx.buffs.push({ stats: e.stats, pct: -e.pct, turns: e.turns + 1 });
            parts.push(`${t.name} ${e.stats.map((s) => s.toUpperCase()).join('·')} -${e.pct}%`); break;
          case 'taunt':
            ent.fx.taunt = e.turns + 1;
            parts.push(`적의 시선을 끈다 (${e.turns}턴)`); break;
          case 'revive': {
            const n = Math.round(this.maxHp(t) * e.pct / 100);
            t.char.hp = n;
            parts.push(`✨ ${josa(t.name, '이/가')} 일어났다! (HP ${n})`); break;
          }
        }
      }
      if (e.type === 'revive' && !ts.length) parts.push('쓰러진 동료가 없다');
    }
    this.log(`✨ ${ent.name}의 [${sk.name}]! → ${parts.join(' · ') || '효과 없음'}`, 'skill');
  }

  useItem(ent, ch) {
    const c = ent.char;
    const it = ITEMS[ch.itemId];
    if (!it?.use || !(c.items[ch.itemId] > 0)) { this.log(`${josa(ent.name, '은/는')} 가방을 뒤적였지만 아무것도 없었다.`); return; }
    let t;
    if (it.use.target === 'downed') {
      t = this.downedTarget(ch.target);
      if (!t) { this.log(`${ent.name}: 쓰러진 동료가 없다.`); return; }
    } else t = this.allyTarget(ch.target, ent);
    c.items[ch.itemId]--;
    const tm = maxStats(t.char);
    let res = '';
    if (it.use.type === 'heal_pct') res = `HP +${this.heal(t, tm.hp * it.use.pct / 100)}`;
    else if (it.use.type === 'mp_pct') { const n = Math.round(tm.mp * it.use.pct / 100); t.char.mp = Math.min(tm.mp, t.char.mp + n); res = `MP +${n}`; }
    else if (it.use.type === 'cure') { t.fx.dots = []; t.char.poison = 0; res = `해독 · HP +${this.heal(t, tm.hp * it.use.pct / 100)}`; }
    else if (it.use.type === 'revive') { t.char.hp = Math.round(tm.hp * it.use.pct / 100); res = `✨ ${josa(t.name, '이/가')} 일어났다!`; }
    this.log(`🧪 ${josa(ent.name, '이/가')} ${josa(it.name, '을/를')} 사용 → ${t.name} ${res}`);
  }

  tryFlee(ent) {
    if (this.fleeTried) return;
    this.fleeTried = true;
    if (!this.opts.canFlee) { this.log(`🏃 ${josa(ent.name, '이/가')} 도망치려 했지만… 도망칠 수 없다!`); return; }
    const avg = (arr) => arr.reduce((s, x) => s + x, 0) / Math.max(1, arr.length);
    const ps = avg(this.aliveParty().map((c) => this.stat(this.pEnt(c), 'spd')));
    const es = avg(this.aliveEnemies().map((e) => e.spd));
    const p = clamp(40 + (ps - es) * 2, 10, 85);
    if (chance(p)) { this.log(`🏃 ${josa(ent.name, '이/가')} 외쳤다. "튀어!" — 도망 성공! (${Math.round(p)}%)`); this.finish('flee'); }
    else this.log(`🏃 도망 실패! (${Math.round(p)}%)`);
  }

  applyStatus(t, effect, src) {
    switch (effect) {
      case 'stun': return this.tryStun(t, 100) ? `${t.name} 기절!` : `${t.name} 기절 저항!`;
      case 'weaken': t.fx.buffs.push({ stats: ['atk', 'mag'], pct: -20, turns: 3 }); return `${t.name} 약화 (공격 -20%)`;
      case 'expose': t.fx.buffs.push({ stats: ['def', 'res'], pct: -20, turns: 3 }); return `${t.name} 빈틈 노출 (방어 -20%)`;
      case 'burn': { const per = this.dotFrom(src, t, 0.2, '자연', 2); return `${t.name} 지속피해 ${per}×2턴`; }
      default: return '';
    }
  }

  freeAct(ent, ch) {
    const { it, roll, bonus, total, tier } = ch;
    const c = ent.char;
    const ms = maxStats(c);
    const mult = TIER_MULT[tier];
    const proc = tier === 'great' || (tier === 'good' && chance(30));
    const mod = it.creativity + bonus;
    const dice = `🎲 d20 ${roll}${mod ? (mod > 0 ? '+' : '') + mod : ''} = ${total} [${TIER_KO[tier]}]`;
    this.log(`💬 ${it.narration}`, 'free');
    let res = '';
    if (tier === 'fumble') {
      const n = Math.max(1, Math.round(ms.hp * 0.05));
      this.hurt(ent, n);
      res = `대실패! 스스로 ${n} 피해${this.downTag(ent)}`;
    } else {
      switch (it.intent) {
        case 'attack': {
          const t = this.enemyTarget(it.target);
          if (!t) break;
          const r = this.damage(ent, t, mult, it.element, { sureHit: tier === 'good' || tier === 'great' });
          res = this.fmtHit(t, r);
          if (!r.miss && proc && this.alive(t) && it.effect !== 'none') res += ' · ' + this.applyStatus(t, it.effect, ent);
          break;
        }
        case 'defend': res = '방어 성공 (받는 피해 -50%)'; break;
        case 'protect': res = ch.protectTarget ? `${josa(ch.protectTarget, '을/를')} 감싼다 (받는 피해 -40%)` : '지킬 동료가 없다'; break;
        case 'heal': {
          const t = this.allyTarget(it.target, ent);
          const amt = c.cls === 'priest' ? this.stat(ent, 'mag') * 0.8 * mult : maxStats(t.char).hp * 0.08 * mult;
          res = `${t.name} HP +${this.heal(t, amt)}`;
          break;
        }
        case 'disrupt': {
          const t = this.enemyTarget(it.target);
          if (!t) break;
          t.fx.buffs.push({ stats: ['atk', 'mag'], pct: -15, turns: 3 });
          res = `${t.name} 교란 (공격 -15%)`;
          if (proc && it.effect !== 'none') res += ' · ' + this.applyStatus(t, it.effect, ent);
          break;
        }
      }
    }
    this.log(`   ${dice} → ${res || '효과 없음'}`, 'free');
  }

  // ───────── 적 행동 ─────────
  enemyAct(ent) {
    const e = ent.e;
    const targets = this.aliveParty().filter((c) => this.room.hasMember(c.name)).map((c) => this.pEnt(c));
    if (!targets.length) return;
    const taunter = targets.find((t) => t.fx.taunt > 0);
    const one = () => taunter || pick(targets);
    const useSkill = e.skills.length && chance(e.isBoss ? CONFIG.bossSkillChance : CONFIG.monsterSkillChance);
    const sk = useSkill ? pick(e.skills) : null;
    const el = e.elem;
    const name = e.name;
    switch (sk) {
      case 'strike': { const t = one(); this.log(`💥 ${name}의 강타! → ${this.fmtHit(t, this.damage(ent, t, 1.4, el))}`, 'enemy'); break; }
      case 'aoe': {
        const parts = targets.map((t) => this.fmtHit(t, this.damage(ent, t, 0.8, el)));
        this.log(`🌀 ${name}의 광역 공격! → ${parts.join(' / ')}`, 'enemy'); break;
      }
      case 'poison': {
        const t = one(); const r = this.damage(ent, t, 0.8, el);
        let s = this.fmtHit(t, r);
        if (!r.miss && this.alive(t)) s += ` · 중독 ${this.dotFrom(ent, t, 0.2, '자연', 3)}×3턴`;
        this.log(`🧪 ${name}의 독 공격! → ${s}`, 'enemy'); break;
      }
      case 'stun': {
        const t = one(); const r = this.damage(ent, t, 0.9, el);
        let s = this.fmtHit(t, r);
        if (!r.miss && this.alive(t) && this.tryStun(t, 25)) s += ' · 기절!';
        this.log(`💫 ${name}의 내려찍기! → ${s}`, 'enemy'); break;
      }
      case 'heal_self': this.log(`💚 ${josa(name, '이/가')} 상처를 회복한다. HP +${this.heal(ent, e.maxHp * 0.15)}`, 'enemy'); break;
      case 'buff': e.buffs.push({ stats: ['atk', 'mag'], pct: 20, turns: 4 }); this.log(`🔥 ${josa(name, '이/가')} 포효하며 힘을 끌어올린다! (공격 +20%)`, 'enemy'); break;
      case 'drain': {
        const t = one(); const r = this.damage(ent, t, 1.0, el);
        const h = r.miss ? 0 : this.heal(ent, r.dmg * 0.5);
        this.log(`🩸 ${name}의 흡혈! → ${this.fmtHit(t, r)}${h ? ` · ${name} HP +${h}` : ''}`, 'enemy'); break;
      }
      case 'curse': { const t = one(); t.fx.buffs.push({ stats: ['atk', 'mag'], pct: -20, turns: 3 }); this.log(`🕯 ${name}의 저주! → ${t.name} 공격 -20%`, 'enemy'); break; }
      default: { const t = one(); this.log(`🗡 ${name}의 공격 → ${this.fmtHit(t, this.damage(ent, t, 1.0, el))}`, 'enemy'); }
    }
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
