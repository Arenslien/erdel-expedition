// 수치는 docs/밸런싱.md 와 1:1 대응. 바꿀 때는 문서도 같이 고칠 것.
// 월드: 날씨, 지도, 바이옴, 던전, NPC

export const WEATHER = {
  맑음: { icon: '☀', elem: { 화염: 10 }, hit: 0 },
  흐림: { icon: '☁', elem: {}, hit: 0 },
  비: { icon: '🌧', elem: { 화염: -20, 번개: 20 }, hit: 0 },
  안개: { icon: '🌫', elem: {}, hit: -10 },
  습함: { icon: '💧', elem: { 자연: 15 }, hit: 0 },
  모래폭풍: { icon: '🌪', elem: { 물리: -10 }, hit: -15 },
  눈: { icon: '❄', elem: { 냉기: 15, 화염: -10 }, hit: 0 },
  눈보라: { icon: '🌨', elem: { 냉기: 25, 화염: -20 }, hit: -10 },
};

// ───────── 월드 ─────────
// S 설산, F 숲, G 초원, D 사막, W 늪, H 마을   (x: 0~9 왼→오, y: 0~9 위→아래)
export const MAP = [
  'SSSSSSSSDD',
  'SSSSSSGDDD',
  'FFSSGGGDDD',
  'FFFGGGGGDD',
  'FFFGHGGGDD',
  'FFFGGGGGDD',
  'FFGGGGGGDD',
  'FWWGGGGWDD',
  'WWWWGGWWWD',
  'WWWWWWWWWD',
];
export const START = { x: 4, y: 4 };

export const BIOMES = {
  H: { id: 'village', name: '하젤 마을', icon: 'H', safe: true, temp: [18, 18], weather: { 맑음: 1 },
    terrain: '돌담과 초가지붕', mood: '따뜻하고 안전한',
    desc: '모닥불 연기가 피어오르는 작은 마을. 상점과 여관이 있다.' },
  G: { id: 'grass', name: '바람결 초원', icon: '"', lv: [1, 3], enc: 20, temp: [15, 22],
    weather: { 맑음: 50, 흐림: 30, 비: 20 }, terrain: '완만한 언덕과 들꽃', mood: '평화롭고 탁 트인',
    monsters: ['slime', 'hornrabbit', 'wilddog'], boss: 'bark', loot: ['potion', 'ether'],
    desc: '바람이 풀잎을 쓸고 지나간다. 멀리 풍차가 돈다.' },
  F: { id: 'forest', name: '잿빛 숲', icon: '♣', lv: [3, 5], enc: 25, temp: [8, 16],
    weather: { 안개: 45, 흐림: 25, 비: 30 }, terrain: '빽빽한 고목과 이끼', mood: '음산하고 속삭임이 들리는',
    monsters: ['mosswolf', 'shroom', 'goblin'], boss: 'treeguard', loot: ['potion', 'antidote', 'ether'],
    desc: '햇빛이 닿지 않는 고목 사이로 안개가 흐른다.' },
  W: { id: 'swamp', name: '검은물 늪', icon: '~', lv: [4, 6], enc: 25, temp: [20, 28],
    weather: { 습함: 50, 비: 35, 안개: 15 }, terrain: '질척한 진흙과 썩은 물웅덩이', mood: '축축하고 썩은 냄새가 나는',
    monsters: ['leech', 'corpse', 'toad'], boss: 'greta', loot: ['antidote', 'potion'], poison: true,
    desc: '발이 푹푹 빠진다. 검은 물 아래 무언가 꿈틀거린다.' },
  D: { id: 'desert', name: '붉은모래 사막', icon: '∴', lv: [5, 7], enc: 25, temp: [32, 45],
    weather: { 맑음: 70, 모래폭풍: 30 }, terrain: '끝없는 모래언덕과 유적 잔해', mood: '작열하고 고요한',
    monsters: ['scorpion', 'lizard', 'mummy'], boss: 'shaihul', loot: ['potion', 'ether', 'waterskin'],
    desc: '태양이 모래를 달군다. 반쯤 묻힌 기둥이 그림자를 드리운다.' },
  S: { id: 'snow', name: '서리송곳 설산', icon: '▲', lv: [7, 10], enc: 30, temp: [-25, -5],
    weather: { 눈: 55, 눈보라: 30, 맑음: 15 }, terrain: '깎아지른 빙벽과 설원', mood: '고독하고 장엄한',
    monsters: ['frostwolf', 'yeti', 'icewisp'], boss: 'ymir', loot: ['potion', 'ether', 'feather'],
    desc: '숨을 쉴 때마다 폐가 얼어붙는다. 하얀 침묵만이 가득하다.' },
};

// 인스턴스 던전 (지도 고정, 항상 보임)
export const DUNGEONS = {
  windmill: { name: '버려진 풍차 지하', type: 'instance', biome: 'G', x: 6, y: 6, boss: 'scarecrow',
    intro: '바람에 삐걱대는 낡은 풍차. 지하 계단에서 짚단 타는 냄새가 올라온다.',
    rooms: ['지하 창고. 곡식 자루 사이로 무언가 움직인다!', '무너진 방앗간. 먼지 쌓인 상자가 하나 놓여 있다.', '가장 깊은 곳, 맷돌 위에 무언가가 서 있다.'] },
  spidernest: { name: '거미 여왕의 둥지', type: 'instance', biome: 'F', x: 0, y: 5, boss: 'spiderqueen',
    intro: '거미줄로 뒤덮인 동굴 입구. 안쪽에서 딸깍거리는 소리가 들린다.',
    rooms: ['끈적한 통로. 거미줄 사이에서 눈들이 번뜩인다!', '고치가 매달린 방. 고치 하나가 유난히 반짝인다.', '둥지의 심장부. 천장이 꿈틀거린다.'] },
  monastery: { name: '가라앉은 수도원', type: 'instance', biome: 'W', x: 2, y: 8, boss: 'abbot',
    intro: '반쯤 늪에 잠긴 수도원. 종탑의 종이 혼자 울린다.',
    rooms: ['물에 잠긴 회랑. 수면 아래서 손이 뻗어 나온다!', '성물 보관실. 녹슨 성물함이 보인다.', '침수된 예배당. 누군가 아직 기도하고 있다.'] },
  suntemple: { name: '태양 신전', type: 'instance', biome: 'D', x: 8, y: 3, boss: 'amon',
    intro: '황금빛 오벨리스크가 선 신전. 입구의 열기가 피부를 태운다.',
    rooms: ['뜨거운 전실. 모래 속에서 경비병이 일어선다!', '제물의 방. 황금 단지가 놓여 있다.', '태양의 제단. 불꽃이 노래한다.'] },
  icecave: { name: '얼음 동굴', type: 'instance', biome: 'S', x: 5, y: 0, boss: 'icequeen',
    intro: '푸르게 빛나는 동굴. 고드름이 송곳니처럼 늘어져 있다.',
    rooms: ['얼어붙은 통로. 얼음 속의 그림자가 움직인다!', '수정 동굴. 얼음 속에 상자가 박혀 있다.', '얼음 왕좌의 방. 냉기가 뼈를 파고든다.'] },
};

// 고대 던전 (숨김 — 조사형 행동으로 발견)
export const ANCIENTS = {
  dolmen: { name: '잊힌 고인돌', type: 'ancient', biome: 'G', x: 5, y: 7, boss: 'golem',
    clue: '이 근처 언덕의 돌들이 이상하게 반듯하게 놓여 있다…',
    intro: '돌무더기 아래로 숨겨진 계단이 드러났다. 고대 문양이 희미하게 빛난다.',
    rooms: ['문양이 새겨진 돌방. 벽의 문양이 하나씩 빛을 잃어 간다.', '석관이 늘어선 회랑. 돌 병사들이 깨어난다!', '고인돌의 심장. 바닥 전체가 진동한다.'] },
  elfsanctum: { name: '엘프의 잠든 성소', type: 'ancient', biome: 'F', x: 1, y: 2, boss: 'elfwraith',
    clue: '고목 두 그루가 문처럼 서 있다. 그 사이로 바람이 노래하듯 분다…',
    intro: '고목 사이 공간이 일렁이더니, 은빛 계단이 나타났다.',
    rooms: ['시든 정원. 말라붙은 분수에 엘프어가 새겨져 있다.', '수호자의 회랑. 그림자 엘프들이 활을 겨눈다!', '성소의 중심. 빛과 어둠이 뒤엉켜 있다.'] },
  deeptomb: { name: '물밑 왕의 무덤', type: 'ancient', biome: 'W', x: 7, y: 9, boss: 'ordu',
    clue: '이 웅덩이만 이상하게 물이 맑고 차갑다. 바닥에 무언가 반짝인다…',
    intro: '물이 갈라지며 아래로 이어지는 돌계단이 드러났다.',
    rooms: ['수몰된 전실. 벽화 속 왕이 이쪽을 노려본다.', '근위대의 묘실. 물에 불은 병사들이 일어선다!', '왕의 묘실. 왕관이 물 위에 떠 있다.'] },
  sandpalace: { name: '모래에 묻힌 왕궁', type: 'ancient', biome: 'D', x: 9, y: 8, boss: 'nefer',
    clue: '여기만 모래바람이 멎어 있다. 모래 아래로 무언가 단단한 게 느껴진다…',
    intro: '모래가 쏟아져 내리며 황금 문이 모습을 드러냈다.',
    rooms: ['모래에 묻힌 연회장. 해골들이 아직 잔을 들고 있다.', '왕실 근위대. 미라 병사들이 창을 겨눈다!', '왕좌의 방. 황금 관이 놓여 있다.'] },
  dragonnest: { name: '고대 용의 둥지', type: 'ancient', biome: 'S', x: 0, y: 0, boss: 'velkas',
    clue: '이 봉우리만 눈이 녹아 있다. 바위틈에서 따뜻한 바람이 새어 나온다…',
    intro: '바위가 무너지며 거대한 동굴이 열렸다. 안쪽에서 열기가 밀려온다.',
    rooms: ['용의 보물고 입구. 녹아내린 금화가 바닥에 굳어 있다.', '새끼 용들의 둥지. 비늘 덮인 것들이 깨어난다!', '고룡의 잠자리. 산이 숨을 쉰다.'] },
};

export const NPCS = {
  mor: { name: '떠돌이 상인 모르', biome: 'G', x: 6, y: 3, shop: ['potion', 'ether', 'torch'], persona: '능글맞고 수다스러운 떠돌이 상인',
    lines: ['어이, 원정대! 물약 필요하면 말만 해.', '요즘 초원에 뿔소 한 마리가 미쳐 날뛴다더군. 조심하라고.'],
    hint: '마을 남쪽, 늪 가기 전 언덕에 이상하게 반듯한 돌무더기가 있다던데… 직접 살펴보면 뭔가 나올지도?' },
  ria: { name: '은둔 사냥꾼 리아', biome: 'F', x: 2, y: 4, persona: '말수 적고 경계심 많은 숲의 사냥꾼',
    lines: ['…숲에서 큰 소리 내지 마. 늑대가 몰려와.', '서쪽 동굴엔 거미 여왕이 있어. 독 조심.'],
    hint: '숲 북쪽 끝, 고목 두 그루가 문처럼 선 곳이 있어. 엘프들이 거기 뭔가를 숨겼대.' },
  swampkeeper: { name: '늪지기 노인', biome: 'W', x: 1, y: 7, persona: '귀가 어둡고 옛날이야기를 좋아하는 노인',
    lines: ['허허, 젊은이들이 이 늪까지 웬일인가.', '해독초는 꼭 챙기게. 늪의 독은 지독하다네.'],
    hint: '물밑 왕은 동쪽 늪 가장 깊은 곳, 사막과 맞닿은 데 잠들어 있다지. 물이 유난히 맑은 웅덩이를 찾게.' },
  kasim: { name: '사막 유목민 카심', biome: 'D', x: 8, y: 6, shop: ['potion', 'ether', 'waterskin'], persona: '느긋하고 지혜로운 사막의 유목민',
    lines: ['물은 금보다 귀하다, 친구여.', '모래벌레가 울면 곧장 도망쳐라.'],
    hint: '사막 남쪽 끝, 모래바람이 멎는 곳 아래에 옛 왕궁이 잠들어 있다.' },
  monk: { name: '산지기 수도사', biome: 'S', x: 3, y: 1, shop: ['potion', 'furcloak', 'feather'], persona: '고요하고 엄숙한 설산의 수도사',
    lines: ['이 산은 약한 자를 받아들이지 않습니다.', '털망토 없이 오르는 건 자살 행위요.'],
    hint: '서쪽 끝 가장 높은 봉우리, 눈이 녹은 곳에 고룡이 잠들어 있소.' },
};
