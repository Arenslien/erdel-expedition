// 플레이어 전투 행동 목록 (client가 보내는 action.type)
// 행동 = { validate?(전투, 캐릭, action) → 오류 문장, prepare?(전투, 캐릭, action, ctx), run(전투, ent, action), judged? }
// 새 행동 = 파일 하나 + 아래 목록에 한 줄.
import { doze, defend, attack, flee } from './basic.js';
import { skill } from './skill.js';
import { item } from './item.js';
import { free } from './free.js';

export const PLAYER_ACTIONS = {
  doze,
  defend,
  attack,
  skill,
  item,
  flee,
  free,
};
