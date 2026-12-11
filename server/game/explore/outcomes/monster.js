// 몬스터가 몰려온다 → 전투 (판정을 기다리는 사이 탐험 상태가 아니게 됐으면 무효)
export const monster = {
  allowed: (room) => room.mode === 'explore',
  apply: () => '',
  after: (room) => room.encounters.startEncounter(),
};
