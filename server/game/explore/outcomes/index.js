// 탐험 결과 목록. 결과 = { apply(room, ctx) → 결과 문장, allowed?(room, ctx), after?(room) }
// 새 결과 = 파일 하나 + 아래 목록에 한 줄. (AI가 고를 수 있는 결과 이름은 ai.js judgeExplore)
import { hp_cost, mp_cost, trap } from './costs.js';
import { item, gold, buff } from './rewards.js';
import { secret } from './secret.js';
import { monster } from './monster.js';

const nothing = { apply: () => '' };

export const OUTCOMES = {
  nothing,
  hp_cost,
  mp_cost,
  trap,
  item,
  gold,
  buff,
  secret,
  monster,
};
