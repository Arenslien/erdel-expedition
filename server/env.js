// .env를 다른 모듈보다 먼저 읽는다 (index.js에서 맨 처음 import).
// 이미 설정된 환경 변수는 덮어쓰지 않는다.
import { ENV_FILE } from './paths.js';

try { process.loadEnvFile(ENV_FILE); } catch { /* .env 없음 */ }
