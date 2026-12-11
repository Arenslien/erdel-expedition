// 프로젝트 폴더 위치. 다른 파일은 경로를 직접 계산하지 않고 여기서 가져간다.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PUBLIC_DIR = path.join(ROOT, 'public');
export const ENV_FILE = path.join(ROOT, '.env');
