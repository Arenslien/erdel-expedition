// 대가를 치르는 결과: 체력·마나 소모, 함정
import { randInt } from '../../util/random.js';

function hpLoss(label, minPct, maxPct, halveFrom = null) {
  return {
    apply(room, { char, ms, total }) {
      let pct = randInt(minPct, maxPct);
      if (halveFrom && total >= halveFrom) pct = Math.ceil(pct / 2); // 높게 굴리면 함정 피해 절반
      const n = Math.max(1, Math.round(ms.hp * pct / 100));
      char.hp = Math.max(1, char.hp - n);
      return `${label} HP -${n}`;
    },
  };
}

export const hp_cost = hpLoss('체력', 3, 8);
export const trap = hpLoss('함정', 8, 15, 14);

export const mp_cost = {
  apply(room, { char, ms }) {
    const n = Math.max(1, Math.round(ms.mp * randInt(5, 10) / 100));
    char.mp = Math.max(0, char.mp - n);
    return `MP -${n}`;
  },
};
