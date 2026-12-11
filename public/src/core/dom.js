// DOM 도우미: h('div', { class, onclick, ... }, ...자식)
export const $ = (s, root = document) => root.querySelector(s);

export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return e;
}

// 버튼 한 줄 도우미: btn('라벨', onclick, { disabled, title, cls })
export function btn(label, onclick, opts = {}) {
  return h('button', { onclick, disabled: opts.disabled, title: opts.title, class: opts.cls }, label);
}
