// 닉네임 단위 캐릭터 저장 (JSON 파일)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FILE = path.resolve(ROOT, process.env.SAVE_FILE || 'data/save.json');

let db = { chars: {} };
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); db.chars ||= {}; } catch { /* 첫 실행 */ }

let timer = null;
function flush() {
  timer = null;
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(db));
  fs.renameSync(FILE + '.tmp', FILE);
}

export const store = {
  get: (name) => db.chars[name] || null,
  put(char) { db.chars[char.name] = char; this.save(); },
  save() { if (!timer) timer = setTimeout(flush, 1000); },
  flushNow() { if (timer) clearTimeout(timer); flush(); },
};
