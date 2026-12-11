// 채팅 입력을 해석해서 맞는 곳으로 보낸다: 채팅 로그 / 전투 자유 행동 / 이동 / 탐험 행동
import { parseInput, parseMove } from './parseInput.js';

const ACTION_LOG_MAX = 30; // 레벨 업 스킬 생성에 쓰는 최근 행동 기록 수

export class ChatService {
  constructor(room) {
    this.room = room;
  }

  handleText(name, raw) {
    const input = parseInput(raw, name);
    if (input.type === 'empty') return;
    if (input.type === 'chat') return this.room.log('chat', input.text, { name });
    if (input.type === 'error') return this.room.error(name, input.error);
    this.handleAction(name, input.text);
  }

  handleAction(name, text) {
    const room = this.room;
    const char = room.char(name);
    char.actionLog.push(text);
    if (char.actionLog.length > ACTION_LOG_MAX) char.actionLog.shift();
    room.log('action', text, { name });

    if (room.mode === 'combat' && room.combat) {
      if (char.hp <= 0) return room.error(name, '쓰러진 상태입니다. 동료를 믿으세요…');
      return room.encounters.act(name, { type: 'free', text });
    }
    const dir = parseMove(text);
    if (dir && room.mode === 'explore') return room.world.move(name, dir);
    room.explore.act(name, text);
  }

  // 전투 중 /행동을 치기 시작하면 한 번 +5초
  typing(name) {
    this.room.combat?.typing(name);
  }
}
