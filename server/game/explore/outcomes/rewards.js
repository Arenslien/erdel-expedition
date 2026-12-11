// 얻는 결과: 아이템, 골드, 다음 전투 버프
import { ITEMS } from '../../data/index.js';
import { randInt, pick } from '../../util/random.js';
import { addItem } from '../../character/character.js';

export const item = {
  apply(room, { char, b }) {
    const id = pick(b.loot || ['potion']);
    addItem(char, id);
    return `${ITEMS[id].name} 획득!`;
  },
};

export const gold = {
  apply(room, { char, b }) {
    const g = (b.lv ? b.lv[1] : 1) * randInt(2, 5);
    char.gold += g;
    return `골드 +${g}`;
  },
};

export const buff = {
  apply(room, { char }) {
    char.nextBuff = true;
    return '다음 전투 공격 +10%';
  },
};
