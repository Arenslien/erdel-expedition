// 수치는 docs/밸런싱.md 와 1:1 대응. 바꿀 때는 문서도 같이 고칠 것.
// /행동 탐험 판정의 결과 종류와 가중치

export const EXPLORE_OUTCOMES = ['nothing', 'hp_cost', 'mp_cost', 'trap', 'item', 'gold', 'monster', 'buff', 'secret'];
export const EXPLORE_WEIGHTS = { nothing: 35, hp_cost: 15, mp_cost: 5, trap: 8, item: 12, gold: 12, monster: 10, buff: 3 };
export const GOOD_OUTCOMES = ['item', 'gold', 'buff'];
export const INVESTIGATE_WORDS = ['조사', '살피', '살펴', '판다', '파', '뒤지', '뒤진', '찾', '만지', '만진', '두드', '들여다', '파헤'];
