// HTTP 경로 목록. 위에서부터 처음 맞는 경로가 처리한다.
// 새 경로 = 이 목록에 한 줄 추가.
import { sendFile } from './staticFiles.js';

const sendPage = (req, res) => sendFile(res, 'index.html');

// 화면 주소: 어느 화면으로 바로 들어와도 같은 페이지를 주고, 화면 전환은 브라우저가 한다.
export const SCREEN_PATHS = [/^\/$/, /^\/login$/, /^\/class$/, /^\/lobby$/, /^\/game\/[A-Za-z0-9]{4}$/];

export const ROUTES = [
  { match: (url) => url === '/health', handle: (req, res) => { res.writeHead(200); res.end('ok'); } },
  { match: (url) => SCREEN_PATHS.some((re) => re.test(url)), handle: sendPage },
  { match: () => true, handle: (req, res, url) => sendFile(res, url) },
];

export function handleRequest(req, res) {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  const route = ROUTES.find((r) => r.match(url));
  route.handle(req, res, url);
}
