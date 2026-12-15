/* DOM-помощники мини-аппа. Текст вставляется только как textContent — без innerHTML. */

export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style' && typeof value === 'object') Object.assign(node.style, value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, String(value));
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }

export function mount(container, ...children) {
  clear(container);
  for (const c of children.flat()) if (c) container.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return container;
}

export function icon(text, cls = 'icon') { return el('span', { class: cls, 'aria-hidden': 'true', text }); }

export function chip(text, { cls = '', onclick = null } = {}) {
  const props = { class: `chip ${cls}`.trim(), type: 'button', text };
  if (onclick) { props.onclick = onclick; return el('button', props); }
  return el('span', props);
}

export function sectionTitle(title, { action = null } = {}) {
  return el('div', { class: 'sec-head' }, [
    el('h2', { class: 'sec-title', text: title }),
    action || null,
  ]);
}

export function emptyState(text) { return el('div', { class: 'empty', text }); }

/* Навигация: ссылки-хэши — работают даже без JS-роутера (кнопка "назад" браузера). */
export function linkTo(href, children, { cls = '' } = {}) {
  return el('a', { class: cls, href }, children);
}

export function toast(text, ms = 1800) {
  let host = document.getElementById('toast');
  if (!host) { host = el('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(host); }
  host.textContent = text;
  host.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => host.classList.remove('show'), ms);
}

export function esc(text) { return String(text ?? ''); }

/* Форматирование чисел для BP-дат (не выдумывает точность: просто подпись). */
export function plural(n, one, few, many) {
  const abs = Math.abs(n) % 100, d = abs % 10;
  if (abs > 10 && abs < 20) return `${n} ${many}`;
  if (d === 1) return `${n} ${one}`;
  if (d >= 2 && d <= 4) return `${n} ${few}`;
  return `${n} ${many}`;
}
