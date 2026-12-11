# ⚔ 에르델 원정기 (DEMO)

강의 중 졸음 퇴치용 **멀티플레이 텍스트 RPG**. 링크 하나로 친구들과 파티를 짜서 대륙을 탐험하고, 15초 턴제로 싸운다.

- 기획: [docs/기획안_DEMO.md](docs/기획안_DEMO.md)
- 수치: [docs/밸런싱.md](docs/밸런싱.md) ↔ 코드 [server/game/data/](server/game/data/)
- 구조: [docs/구조_리팩토링.md](docs/구조_리팩토링.md)

## 실행

```powershell
npm install
npm start
```

동작 확인(서버를 따로 띄워 2인 접속 → 채팅·행동·이동·전투·레벨업까지 자동 점검, 5~10초):

```powershell
npm test
```

브라우저에서 `http://localhost:3000` → 닉네임(2글자) → 직업 선택 → **새 원정대 만들기** → 화면 위 **방 코드**를 친구에게 알려주기.

- 같은 와이파이의 친구: `http://<내 PC IP>:3000` (`ipconfig`로 IPv4 확인). 학교 와이파이는 기기 간 접속을 막는 경우가 많아서, 그럴 땐 아래처럼 배포.

## AI 게임마스터 (무료)

`.env.example`을 `.env`로 복사하고 키 입력. **키가 없어도 규칙 기반으로 전부 동작**한다.

| 순서 | 서비스 | 발급 |
|---|---|---|
| 1 | Gemini 무료 티어 | https://aistudio.google.com/apikey |
| 2 | Groq 무료 티어 | https://console.groq.com/keys |
| 3 | 규칙 기반 | (자동) |

AI는 결과 종류와 묘사만 정하고, 모든 수치는 서버의 밸런싱 표가 정한다. 방당 분당 12회, 하루 1500회 상한.

## 무료 배포 (Render 예시)

1. 이 폴더를 GitHub 저장소에 올림
2. render.com → New → **Web Service** → 저장소 선택
3. Build `npm install`, Start `npm start`, 환경변수 `GEMINI_API_KEY` 입력
4. 나온 `https://….onrender.com` 링크를 공유

> 무료 인스턴스는 15분 동안 접속이 없으면 잠들고(첫 접속 30초 정도 대기), 재시작하면 `data/save.json`이 초기화될 수 있다.

## 조작

| 입력 | 의미 |
|---|---|
| 그냥 입력 | 채팅 |
| `/성훈 땅을 판다` | 행동 (AI 판정). 자기 닉네임만 가능, 탐험 중 10초 쿨다운 |
| `/성훈 북쪽으로 간다` | 이동 |
| 입력창이 비었을 때 방향키 | 이동 |
| 전투 버튼 | 공격·스킬·아이템·방어·도망 (15초, `/` 입력 시작하면 +5초) |
| **ESC** | 보스키 (필기 노트 화면) |

## 구조

```
server/
├─ index.js            시작점: HTTP + WebSocket
├─ http/routes.js      [경로 → 처리] 목록 (/health, /login·/class·/lobby·/game/코드 → index.html, 정적 파일)
├─ ws/handlers/        [메시지 종류 → 처리] 목록 (session, chat, world, combat, shop, inventory, dungeon, growth)
└─ game/
   ├─ Room.js          파티 방: 공유 상태(멤버·위치·모드·날씨) · 로그 · 상태 방송
   ├─ stateView.js     화면으로 보낼 상태
   ├─ chat/            입력 해석 → 전투·이동·탐험으로 연결
   ├─ world/           이동 · 날씨/기온/낮밤 · 휴식 · NPC 대화
   ├─ explore/         /행동 탐험 판정 + outcomes/ (탐험 결과 목록)
   ├─ combat/          Combat(턴·피해 공식) + playerActions/ · enemyActions/ · effects/ (행동·효과 목록)
   ├─ dungeon/ shop/ inventory/ growth/ character/
   ├─ ai.js            Gemini → Groq → 규칙 기반 게임마스터
   ├─ data/            밸런싱 수치·월드·몬스터·아이템 (밸런싱.md와 1:1)
   └─ save/store.js    닉네임별 캐릭터 저장 (data/save.json)

public/
├─ index.html          <div id="app"> 하나
└─ src/
   ├─ main.js          시작점: store · socket · router 연결
   ├─ routes.js        [주소 → 스크린] 목록
   ├─ core/            Component · Store · Router · Socket (게임 내용 모르는 틀)
   ├─ net/handlers.js  [서버 메시지 → store 반영] 목록
   ├─ chat/            입력 해석 · [로그 종류 → 표시] 목록
   ├─ common/          TextBar · Modal · Toast · ConnBanner · BossKey
   └─ screens/         login · class · lobby · game(레이아웃 → UI 컴포넌트 · 탭 · 모달)
tests/smoke.mjs        npm test
```

### 기능 추가 = 파일 하나 + 목록에 한 줄

| 추가할 것 | 파일 | 목록 |
|---|---|---|
| 화면 | `public/src/screens/새화면/` | `public/src/routes.js` |
| 상태창 탭 | `screens/game/ui/side/tabs/` | `tabs/index.js` |
| 모달 | `screens/game/modals/` | `modals/index.js` |
| 로그 표시 방식 | — | `public/src/chat/logFormats.js` |
| 서버 메시지 | `server/ws/handlers/묶음.js` | `handlers/index.js` |
| 탐험 결과 | `server/game/explore/outcomes/` | `outcomes/index.js` (+ `ai.js`·`data/explore.js`) |
| 전투 행동 | `server/game/combat/playerActions/` | `playerActions/index.js` |
| 몬스터 스킬 | `server/game/combat/enemyActions/` | `enemyActions/index.js` (+ `data/monsters.js`) |
| 스킬 효과 · 상태 이상 | — | `combat/effects/skillEffects.js` · `statusEffects.js` |
