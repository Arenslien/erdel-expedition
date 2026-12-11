// 한국어 조사: josa('성훈', '이/가') → '성훈이'
export function josa(word, pair) {
  const [withB, withoutB] = pair.split('/');
  const ch = word.charCodeAt(word.length - 1);
  if (ch < 0xac00 || ch > 0xd7a3) return word + withB + '(' + withoutB + ')';
  const jong = (ch - 0xac00) % 28;
  if (pair === '으로/로') return word + (jong === 0 || jong === 8 ? '로' : '으로');
  return word + (jong ? withB : withoutB);
}

// 조사만: jo('연쇄 번개', '을/를') → '를'
export function jo(word, pair) { return josa(word, pair).slice(word.length); }
