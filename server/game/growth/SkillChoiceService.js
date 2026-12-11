// 레벨 업 스킬 선택: 최근 /행동 기록으로 AI가 후보를 만들고, 플레이어가 하나를 고른다
import { CONFIG, CLASSES } from '../data/index.js';
import { josa, jo } from '../util/josa.js';
import { maxStats } from '../character/character.js';
import { generateSkills } from '../ai.js';
import { buildActiveSkill, buildPassiveSkill, describeEffects } from './skillBuilder.js';

export class SkillChoiceService {
  constructor(room) {
    this.room = room;
  }

  // 후보 생성 (비동기). 생성되는 동안 슬롯은 loading 상태
  async queue(char, level) {
    const room = this.room;
    char.pendingChoices ||= [];
    const slot = { level, loading: true, candidates: [] };
    char.pendingChoices.push(slot);
    const cands = await generateSkills({
      noAI: !room.takeAiToken(), name: char.name, cls: char.cls, level, log: char.actionLog || [], biome: room.biome(),
    });
    slot.candidates = cands.map((s) => (s.kind === 'passive' ? buildPassiveSkill(s, char.cls, level) : buildActiveSkill(s, char.cls, level)));
    slot.loading = false;
    room.send(char.name, { t: 'toast', msg: `📘 Lv${level} 새 스킬 후보가 도착했다! 하나를 골라주세요.` });
    room.broadcastState();
  }

  // idx = -1 이면 건너뛰기. 슬롯이 가득 차면 replaceId 스킬과 교체
  choose(name, idx, replaceId) {
    const room = this.room;
    const c = room.char(name);
    const slot = c.pendingChoices?.[0];
    if (!slot || slot.loading) return;
    if (idx === -1) {
      c.pendingChoices.shift();
      room.log('system', `${josa(name, '은/는')} 이번 스킬을 건너뛰었다.`);
      return room.broadcastState();
    }
    const sk = slot.candidates[idx];
    if (!sk) return;
    const list = sk.kind === 'passive' ? (c.passives ||= []) : (c.skills ||= []);
    const cap = sk.kind === 'passive' ? CONFIG.passiveSlots : CONFIG.activeSlots;
    if (list.length >= cap) {
      const i = list.findIndex((s) => s.id === replaceId);
      if (i < 0) return room.error(name, '슬롯이 가득 찼다. 교체할 스킬을 골라주세요.');
      const old = list[i];
      list[i] = sk;
      room.log('levelup', `📘 ${josa(name, '이/가')} [${old.name}] 대신 [${sk.name}]${jo(sk.name, '을/를')} 익혔다!`);
    } else {
      list.push(sk);
      room.log('levelup', `📘 ${josa(name, '이/가')} 새 ${sk.kind === 'passive' ? '패시브' : '스킬'} [${sk.name}]${jo(sk.name, '을/를')} 익혔다! — ${describeEffects(sk.effects, CLASSES[c.cls].primary)}`);
    }
    c.pendingChoices.shift();
    if (sk.kind === 'passive') { const ms = maxStats(c); c.hp = Math.min(c.hp, ms.hp); c.mp = Math.min(c.mp, ms.mp); }
    room.broadcastState();
  }
}
