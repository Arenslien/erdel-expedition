// 로그인·방 입장 흐름의 상태 규칙 (handlers와 routes가 함께 쓴다)
export const NAME_KEY = 'erdel_name';
export const ENTRY_PATHS = ['/', '/login', '/class']; // 로그인 뒤 이 주소에 있으면 로비로

export function saveName(name) {
  if (name) localStorage.setItem(NAME_KEY, name);
  else localStorage.removeItem(NAME_KEY);
}

export const savedName = () => localStorage.getItem(NAME_KEY) || '';
