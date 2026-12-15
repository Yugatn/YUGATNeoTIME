/* Минимальные DOM-помощники. Весь текст вставляется как textContent — без innerHTML. */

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

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
}

export function badge(text, title) {
  return el('span', { class: 'badge', title: title || null, text });
}

export function link(href, text, title) {
  return el('a', {
    href, class: 'ext-link', title: title || null,
    target: href.startsWith('http') ? '_blank' : null,
    rel: href.startsWith('http') ? 'noopener noreferrer' : null,
  }, [text || href]);
}

export function debounce(fn, ms) {
  let timer = null;
  return (...args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = null; fn(...args); }, ms);
  };
}

export function safeStorage(prefix) {
  const memory = new Map();
  let available = true;
  try {
    const probe = prefix + 'probe';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
  } catch { available = false; }
  return {
    get(key, fallback = null) {
      try {
        const raw = available ? window.localStorage.getItem(prefix + key) : memory.get(key);
        return raw === null || raw === undefined ? fallback : JSON.parse(raw);
      } catch { return fallback; }
    },
    set(key, value) {
      const raw = JSON.stringify(value);
      try {
        if (available) window.localStorage.setItem(prefix + key, raw);
        else memory.set(key, raw);
      } catch { memory.set(key, raw); }
    },
    remove(key) {
      try { if (available) window.localStorage.removeItem(prefix + key); } catch { /* нет доступа */ }
      memory.delete(key);
    },
  };
}
