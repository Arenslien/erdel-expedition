// 숨겨진 고대 던전 발견 (그 칸에 아직 못 찾은 고대 던전이 있을 때만)
export const secret = {
  allowed: (room, { secretHere }) => secretHere,
  apply(room, { f }) {
    const [key, def] = f.ancient;
    room.discovered.add(key);
    for (const c of room.partyChars()) {
      c.discovered ||= [];
      if (!c.discovered.includes(key)) c.discovered.push(key);
    }
    return `🗿 고대 던전 「${def.name}」 발견! [던전 입장] 가능`;
  },
};
