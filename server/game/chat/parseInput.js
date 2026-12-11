// 입력 한 줄 해석 (화면·방 상태를 모르는 순수 함수)
//   채팅            → { type: 'chat', text }
//   /이름 행동      → { type: 'action', text }
//   잘못된 /행동    → { type: 'error', error }
const MOVE_RE = /(북|남|동|서)\s*(쪽)?\s*(으로)?\s*(간다|가자|가|이동|걷는다|걸어|걸어간다|달린다|달려|향한다|향해|전진)/;

export function parseInput(raw, name) {
  const text = String(raw || '').trim().slice(0, 200);
  if (!text) return { type: 'empty' };
  if (!text.startsWith('/')) return { type: 'chat', text };

  const chars = [...text.slice(1).trimStart()];
  const who = chars.slice(0, 2).join('');
  const rest = chars.slice(2).join('').trim();
  if (who !== name) return { type: 'error', error: `행동은 자기 닉네임으로만! 예) /${name} 주변을 살핀다` };
  if (!rest) return { type: 'error', error: `무엇을 할지 적어주세요. 예) /${name} 돌을 던진다` };
  return { type: 'action', text: rest };
}

// "북쪽으로 간다" 같은 이동 문장이면 방향(북/남/동/서), 아니면 null
export function parseMove(text) {
  const m = text.match(MOVE_RE);
  return m ? m[1] : null;
}
