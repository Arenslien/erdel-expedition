# ⚔ 에르델 원정기 (DEMO)

강의 중 졸음 퇴치용 **멀티플레이 텍스트 RPG**. 링크 하나로 친구들과 파티를 짜서 대륙을 탐험하고, 15초 턴제로 싸운다.

- 기획: [docs/기획안_DEMO.md](docs/기획안_DEMO.md)
- 수치: [docs/밸런싱.md](docs/밸런싱.md) ↔ 코드 [game/data.js](game/data.js)

## 실행

```powershell
npm install
npm start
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
server.js          HTTP + WebSocket 서버
game/data.js       밸런싱 수치·월드·몬스터·아이템 (밸런싱.md와 1:1)
game/rules.js      스탯 계산, 레벨업, AI 스킬 예산 → 수치 변환
game/combat.js     15초 턴제 전투 엔진
game/room.js       파티 방: 이동·날씨·조우·탐험 행동·던전·NPC·상점
game/ai.js         Gemini → Groq → 규칙 기반 게임마스터
game/store.js      닉네임별 캐릭터 저장 (data/save.json)
public/            웹 클라이언트
```
