// AI 게임마스터: Gemini → Groq → 규칙 기반 (무료 운영)
import { CONFIG, CLASSES, ELEMENTS, EXPLORE_WEIGHTS, GOOD_OUTCOMES, INVESTIGATE_WORDS } from './data/index.js';
import { pick, weighted } from './util/random.js';
import { josa } from './util/josa.js';
import { ACTIVE_EFFECT_KEYS, PASSIVE_EFFECT_KEYS } from './growth/skillBuilder.js';

const env = (k, d) => process.env[k] || d;
let dailyCount = 0;
let dailyDay = new Date().toDateString();

export function aiStatus() {
  const providers = [];
  if (process.env.GEMINI_API_KEY) providers.push('Gemini(' + env('GEMINI_MODEL', 'gemini-3.5-flash-lite') + ')');
  if (process.env.GROQ_API_KEY) providers.push('Groq(' + env('GROQ_MODEL', 'llama-3.3-70b-versatile') + ')');
  return providers.length ? providers.join(' → ') + ' → 규칙' : '규칙 기반만 (API 키 없음)';
}

function parseJson(text) {
  if (!text) return null;
  const s = text.indexOf('{'), e = text.lastIndexOf('}');
  if (s < 0 || e <= s) return null;
  try { return JSON.parse(text.slice(s, e + 1)); } catch { return null; }
}

async function callGemini(system, user) {
  const model = env('GEMINI_MODEL', 'gemini-3.5-flash-lite');
  const res = await fetch(`${env('GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com')}/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.9, maxOutputTokens: 900 },
    }),
    signal: AbortSignal.timeout(CONFIG.aiTimeoutMs),
  });
  if (!res.ok) throw new Error('gemini ' + res.status);
  const j = await res.json();
  return j.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
}

async function callGroq(system, user) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.GROQ_API_KEY },
    body: JSON.stringify({
      model: env('GROQ_MODEL', 'llama-3.3-70b-versatile'),
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      response_format: { type: 'json_object' }, temperature: 0.9, max_tokens: 900,
    }),
    signal: AbortSignal.timeout(CONFIG.aiTimeoutMs),
  });
  if (!res.ok) throw new Error('groq ' + res.status);
  const j = await res.json();
  return j.choices?.[0]?.message?.content || '';
}

// 실패하면 null → 호출측이 규칙 기반으로 처리
export async function askAI(system, user) {
  const today = new Date().toDateString();
  if (today !== dailyDay) { dailyDay = today; dailyCount = 0; }
  if (dailyCount >= Number(env('AI_DAILY_CAP', 1500))) return null;
  const chain = [];
  if (process.env.GEMINI_API_KEY) chain.push(callGemini);
  if (process.env.GROQ_API_KEY) chain.push(callGroq);
  for (const fn of chain) {
    try {
      dailyCount++;
      const parsed = parseJson(await fn(system, user));
      if (parsed) return parsed;
    } catch (e) {
      console.warn('[AI]', e.message);
    }
  }
  return null;
}

const GM_BASE = `너는 판타지 텍스트 RPG "에르델 원정기"의 게임마스터다.
- 한국어로, 짧고 생생하게(1~2문장) 쓴다. 강의 중 몰래 하는 게임이니 장황하지 않게.
- 숫자(피해량, HP, 골드 액수 등)는 절대 쓰지 않는다. 수치는 서버가 정한다.
- 반드시 지정된 JSON 형식만 출력한다.`;

// ───────── 탐험 중 / 행동 ─────────
export async function judgeExplore(ctx) {
  // ctx: {name, cls, text, roll, tier, biome, weather, temp, night, npc, secretHere, clue, place}
  const allowed = ['nothing', 'hp_cost', 'mp_cost', 'trap', 'monster'];
  if (ctx.roll >= 10) allowed.push('item', 'gold', 'buff');
  if (ctx.secretHere && ctx.roll >= 8) allowed.push('secret');
  if (ctx.noMonster) allowed.splice(allowed.indexOf('monster'), 1);

  const system = `${GM_BASE}
플레이어의 자유 행동 결과를 정한다. 주사위 판정 결과(tier)에 어울리는 결과를 allowed 목록에서 하나 고른다.
- outcome 의미: nothing(별일 없음), hp_cost(체력 소모), mp_cost(정신력 소모), trap(함정), item(물건 발견), gold(돈 발견), monster(몬스터가 몰려옴→전투), buff(기운이 솟음), secret(숨겨진 고대 유적 입구 발견)
- 소란스러운 행동(큰 소리, 던지기, 불 지르기)은 monster가 잘 어울린다.
- secret은 secretHere가 true이고 행동이 조사/파기/살피기 같은 탐색일 때만 고른다.
- NPC가 있으면 narration에 NPC의 짧은 대사를 넣어도 된다. 힌트는 NPC가 직접 말하게.
- narration은 "${ctx.name}"을 주어로, 결과까지 묘사(숫자 없이).
출력: {"outcome":"...", "narration":"..."}`;
  const user = JSON.stringify({
    행동자: `${ctx.name} (${CLASSES[ctx.cls].name})`, 행동: ctx.text,
    장소: ctx.place, 바이옴: ctx.biome.name, 지형: ctx.biome.terrain, 분위기: ctx.biome.mood,
    날씨: ctx.weather, 기온: ctx.temp + '℃', 시간: ctx.night ? '밤' : '낮',
    NPC: ctx.npc ? { 이름: ctx.npc.name, 성격: ctx.npc.persona, 알고있는힌트: ctx.npc.hint } : null,
    secretHere: !!ctx.secretHere, 단서: ctx.secretHere ? ctx.clue : null,
    주사위: ctx.roll, tier: ctx.tier, allowed,
  });
  const r = ctx.noAI ? null : await askAI(system, user);
  if (r && allowed.includes(r.outcome) && typeof r.narration === 'string') {
    return { outcome: r.outcome, narration: r.narration.slice(0, 220), ai: true };
  }
  return ruleExplore(ctx, allowed);
}

function ruleExplore(ctx, allowed) {
  const investigative = INVESTIGATE_WORDS.some((w) => ctx.text.includes(w));
  if (ctx.secretHere && investigative && Math.random() < 0.6) {
    return { outcome: 'secret', narration: `${josa(ctx.name, '이/가')} 주변을 샅샅이 살피자, 숨겨진 무언가가 모습을 드러냈다!` };
  }
  const loud = /(던|소리|외치|소리치|불|폭|두드|노래|휘파람)/.test(ctx.text);
  const w = { ...EXPLORE_WEIGHTS };
  if (loud && allowed.includes('monster')) w.monster += 25;
  for (const k of Object.keys(w)) if (!allowed.includes(k)) delete w[k];
  const outcome = weighted(w);
  const N = ctx.name;
  const T = {
    nothing: [`${josa(N, '은/는')} ${ctx.text.replace(/[.!?]$/, '')}… 하지만 아무 일도 일어나지 않았다.`, `잠시 정적이 흐른다. 아무것도 없었다.`],
    hp_cost: [`${josa(N, '은/는')} 무리하다가 몸 여기저기가 쑤신다.`, `힘만 잔뜩 쓰고 얻은 건 없다. ${josa(N, '이/가')} 숨을 몰아쉰다.`],
    mp_cost: [`집중하느라 머리가 띵하다.`, `${josa(N, '은/는')} 정신이 멍해지는 걸 느낀다.`],
    trap: [`딸깍! 발밑에서 무언가 작동했다. 함정이다!`, `숨겨진 가시덫이 ${josa(N, '을/를')} 덮쳤다!`],
    item: [`${josa(N, '은/는')} 덤불 속에서 쓸만한 물건을 발견했다!`, `무언가 반짝인다. 주워 보니 쓸만한 물건이다.`],
    gold: [`흙 속에서 짤랑 소리가 난다. 누군가 떨어뜨린 동전이다!`, `낡은 주머니를 주웠다. 안에 금화가 들어 있다.`],
    monster: [`그 소란에 무언가가 반응했다… 몬스터가 몰려온다!`, `덤불이 흔들린다. 적이다!`],
    buff: [`상쾌한 기운이 온몸에 퍼진다. 다음 싸움이 기대된다!`],
  };
  return { outcome, narration: pick(T[outcome] || T.nothing), ai: false };
}

// ───────── 전투 자유 행동 (한 턴 일괄) ─────────
export async function judgeCombat(ctx) {
  // ctx: {actions:[{name, cls, text}], enemies:[{id,name,hpPct}], allies:[{name,cls,hpPct,downed}], biome, weather}
  const system = `${GM_BASE}
전투 중 플레이어들의 자유 행동을 해석한다. 각 행동마다:
- intent: attack(공격) | defend(자기 방어) | protect(동료 보호) | heal(치료) | disrupt(교란·방해)
- target: 공격/교란이면 적 id(e1 등), 보호/치료면 아군 이름, defend면 null
- element: ${ELEMENTS.join('|')} 중 행동에 맞는 것
- effect: stun(기절) | weaken(약화) | expose(빈틈 노출) | burn(화상·중독) | none — 행동이 성공했을 때 어울리는 부가효과
- creativity: -2~3 정수. 상황·직업·환경을 잘 활용한 창의적 행동일수록 높게, 말이 안 되면 낮게
- narration: 행동을 "시도하는 모습"만 1문장 묘사. 성공/실패/피해는 쓰지 않는다.
출력: {"results":[{"actor":"이름","intent":"...","target":"...","element":"...","effect":"...","creativity":0,"narration":"..."}]}`;
  const user = JSON.stringify({
    장소: ctx.biome.name, 날씨: ctx.weather,
    적: ctx.enemies, 아군: ctx.allies,
    행동들: ctx.actions.map((a) => ({ actor: a.name, 직업: CLASSES[a.cls].name, 행동: a.text })),
  });
  const r = ctx.noAI ? null : await askAI(system, user);
  const out = {};
  const intents = ['attack', 'defend', 'protect', 'heal', 'disrupt'];
  const effects = ['stun', 'weaken', 'expose', 'burn', 'none'];
  for (const a of ctx.actions) {
    const got = r?.results?.find?.((x) => x.actor === a.name);
    if (got && intents.includes(got.intent)) {
      out[a.name] = {
        intent: got.intent,
        target: got.target ?? null,
        element: ELEMENTS.includes(got.element) ? got.element : CLASSES[a.cls].basicElement,
        effect: effects.includes(got.effect) ? got.effect : 'none',
        creativity: Math.max(-2, Math.min(3, Math.round(Number(got.creativity) || 0))),
        narration: String(got.narration || a.text).slice(0, 200),
        ai: true,
      };
    } else out[a.name] = ruleCombat(a, ctx);
  }
  return out;
}

function ruleCombat(a, ctx) {
  const t = a.text;
  let intent = 'attack';
  if (/(치료|붕대|회복|약을|물약|힐)/.test(t)) intent = 'heal';
  else if (/(지켜|감싸|막아 ?준|대신 맞)/.test(t)) intent = 'protect';
  else if (/(막는다|방어|웅크|숨는다|피한다|버틴다)/.test(t)) intent = 'defend';
  else if (/(던져|던진|모래|눈을 가|소리|속인|교란|발을 걸|함정)/.test(t)) intent = 'disrupt';
  const enemy = ctx.enemies.find((e) => t.includes(e.name.split(' ').pop())) || null;
  const ally = ctx.allies.find((x) => x.name !== a.name && t.includes(x.name)) || null;
  let element = CLASSES[a.cls].basicElement;
  if (/(불|화염|태우)/.test(t)) element = '화염';
  else if (/(얼음|얼려|냉기)/.test(t)) element = '냉기';
  else if (/(번개|전기)/.test(t)) element = '번개';
  else if (/(독|가시)/.test(t)) element = '자연';
  return {
    intent,
    target: intent === 'attack' || intent === 'disrupt' ? enemy?.id ?? null : ally?.name ?? null,
    element, effect: intent === 'disrupt' ? 'weaken' : element === '화염' || element === '자연' ? 'burn' : 'none',
    creativity: 0, narration: `${a.name}: ${t}`, ai: false,
  };
}

// ───────── 레벨업 스킬 후보 생성 ─────────
export async function generateSkills(ctx) {
  // ctx: {name, cls, level, log:[text], biome}
  const cls = CLASSES[ctx.cls];
  const system = `${GM_BASE}
레벨업한 캐릭터를 위한 스킬 후보 3개를 만든다. 캐릭터의 "행동 기록"에서 드러난 습관·성격·전투 스타일을 반영해 개성 있게.
- 3개 중 액티브와 패시브가 최소 1개씩 섞여야 한다.
- 직업(${cls.name}, ${cls.role})에 어울리되, 행동 기록이 더 중요하다.
- 액티브: {"name","kind":"active","desc","element","cooldown":"짧음|보통|긺","effects":[1~2개]}
  effects 선택지: ${ACTIVE_EFFECT_KEYS.join(', ')}
- 패시브: {"name","kind":"passive","desc","effect":1개,"element"(effect가 elem일 때)}
  effect 선택지: ${PASSIVE_EFFECT_KEYS.join(', ')} (hp~spd=스탯%, crit=치명타, eva=회피, elem=속성피해, regen=턴마다 회복, first_turn=첫 턴 피해, check=행동 판정 보정)
- element: ${ELEMENTS.join('|')}
- name은 12자 이내, desc는 40자 이내 한 줄 묘사(숫자 없이).
출력: {"candidates":[...3개]}`;
  const user = JSON.stringify({ 캐릭터: ctx.name, 직업: cls.name, 레벨: ctx.level, 현재지역: ctx.biome?.name, 행동기록: ctx.log.slice(-15) });
  const r = ctx.noAI ? null : await askAI(system, user);
  let cands = Array.isArray(r?.candidates) ? r.candidates.filter((c) => c && (c.kind === 'active' || c.kind === 'passive')).slice(0, 3) : [];
  if (cands.length < 3 || !cands.some((c) => c.kind === 'active') || !cands.some((c) => c.kind === 'passive')) {
    cands = fallbackSkills(ctx);
  }
  return cands;
}

const FALLBACK_ACTIVE = {
  knight: [{ name: '철벽 돌진', effects: ['dmg_single', 'stun'] }, { name: '수호의 맹세', effects: ['taunt', 'buff_defense'] }, { name: '방패 강타', effects: ['dmg_single', 'debuff_offense'] }],
  warrior: [{ name: '회전 베기', effects: ['dmg_all'] }, { name: '분쇄 일격', effects: ['dmg_single', 'stun'] }, { name: '피의 함성', effects: ['dmg_single', 'buff_offense'] }],
  rogue: [{ name: '독날 베기', effects: ['dmg_single', 'dot'] }, { name: '그림자 일격', effects: ['dmg_single'] }, { name: '연막탄', effects: ['debuff_offense', 'stun'] }],
  archer: [{ name: '관통 사격', effects: ['dmg_single', 'debuff_defense'] }, { name: '다리 저격', effects: ['dmg_single', 'stun'] }, { name: '화살비', effects: ['dmg_all'] }],
  priest: [{ name: '정화의 빛', effects: ['heal_all'] }, { name: '수호의 기도', effects: ['shield', 'buff_defense'] }, { name: '심판', effects: ['dmg_single', 'stun'] }],
  mage: [{ name: '연쇄 번개', effects: ['dmg_all', 'stun'] }, { name: '지옥불', effects: ['dmg_all', 'dot'] }, { name: '서리 감옥', effects: ['dmg_single', 'stun'] }],
};
const FALLBACK_PASSIVE = {
  knight: [{ name: '강철 피부', effect: 'def' }, { name: '불굴', effect: 'hp' }],
  warrior: [{ name: '전투 본능', effect: 'atk' }, { name: '선제공격', effect: 'first_turn' }],
  rogue: [{ name: '급소 간파', effect: 'crit' }, { name: '바람의 발', effect: 'eva' }],
  archer: [{ name: '매의 눈', effect: 'crit' }, { name: '날렵함', effect: 'spd' }],
  priest: [{ name: '은총', effect: 'regen' }, { name: '깊은 신앙', effect: 'mag' }],
  mage: [{ name: '마력 증폭', effect: 'mag' }, { name: '원소 친화', effect: 'elem' }],
};

function fallbackSkills(ctx) {
  const log = ctx.log.join(' ');
  let element;
  if (/(불|화염|태우)/.test(log)) element = '화염';
  else if (/(얼음|눈|얼려)/.test(log)) element = '냉기';
  else if (/(번개|전기)/.test(log)) element = '번개';
  else if (/(독|풀|숲)/.test(log)) element = '자연';
  const acts = [...FALLBACK_ACTIVE[ctx.cls]].sort(() => Math.random() - 0.5).slice(0, 2);
  const pas = pick(FALLBACK_PASSIVE[ctx.cls]);
  return [
    ...acts.map((a) => ({ ...a, kind: 'active', element, cooldown: pick(['짧음', '보통', '보통', '긺']), desc: '몸에 익은 움직임이 기술이 되었다.' })),
    { ...pas, kind: 'passive', element, desc: '반복된 경험이 재능으로 굳어졌다.' },
  ];
}
