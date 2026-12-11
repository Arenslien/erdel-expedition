// 몬스터 행동 목록. 키 = data/monsters.js 의 skills 이름 ('basic'은 기본 공격)
// 새 몬스터 스킬 = 함수 하나 + 아래 목록에 한 줄.
import { basic, strike, aoe, poison, stun, drain } from './attacks.js';
import { heal_self, buff, curse } from './support.js';

export const ENEMY_ACTIONS = {
  basic,
  strike,
  aoe,
  poison,
  stun,
  drain,
  heal_self,
  buff,
  curse,
};
