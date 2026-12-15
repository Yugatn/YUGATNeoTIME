/* Боковое меню: 22 раздела с иконками + быстрые ссылки.
 * Открывается кнопкой ☰, закрывается тапом по фону, свайпом влево или Escape. */

import { el, clear } from '../../js/ui.js';

export function createSidebar({ data, onNavigate }) {
  const backdrop = document.getElementById('sidebar-backdrop');
  const root = document.getElementById('sidebar');
  let isOpen = false;
  let touchStartX = null;

  function render() {
    clear(root);
    const head = el('div', { class: 'sidebar-head' }, [
      el('span', { class: 'brand-mark', 'aria-hidden': 'true', text: '◈' }),
      el('div', { style: { flex: '1' } }, [
        el('h2', { text: 'Разделы истории' }),
        el('div', { class: 'tiny muted', text: `${data.state.sections.length} тематических направлений` }),
      ]),
      el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Закрыть меню', text: '✕', onclick: close }),
    ]);

    const scroll = el('div', { class: 'sidebar-scroll' });

    // Быстрые переходы
    const quick = el('div', { class: 'sidebar-group' }, [
      el('div', { class: 'sidebar-group-title', text: 'Навигация' }),
    ]);
    const quickItems = [
      ['#/', '◎', 'Обзор (главная)'],
      ['#/eras', '🕰', 'Эпохи — хронология'],
      ['#/connections', '🕸', 'Исторические связи'],
      ['#/map', '🗺', 'Карта регионов'],
      ['#/me', '☆', 'Моё: избранное и заметки'],
    ];
    for (const [href, ico, label] of quickItems) {
      quick.append(el('a', { class: 'side-nav-item', href, onclick: () => close() }, [
        el('span', { class: 's-ico', 'aria-hidden': 'true', text: ico }),
        el('span', { class: 's-label', text: label }),
      ]));
    }
    scroll.append(quick);

    // 22 раздела
    const sections = el('div', { class: 'sidebar-group' }, [
      el('div', { class: 'sidebar-group-title', text: 'История' }),
    ]);
    for (const sec of data.state.sections) {
      sections.append(el('a', { class: 'side-nav-item', href: `#/section/${sec.id}`, onclick: () => close() }, [
        el('span', { class: 's-ico', 'aria-hidden': 'true', text: sec.icon }),
        el('span', { class: 's-label', text: sec.title }),
        el('span', { class: 's-count', text: String(sec.nodeCount) }),
      ]));
    }
    scroll.append(sections);

    root.append(head, scroll);
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    root.hidden = false; backdrop.hidden = false;
    requestAnimationFrame(() => { root.classList.add('open'); backdrop.classList.add('open'); });
    root.setAttribute('aria-hidden', 'false');
    document.getElementById('btn-menu')?.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.classList.remove('open'); backdrop.classList.remove('open');
    root.setAttribute('aria-hidden', 'true');
    document.getElementById('btn-menu')?.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    setTimeout(() => { if (!isOpen) { root.hidden = true; backdrop.hidden = true; } }, 280);
  }

  function toggle() { if (isOpen) close(); else open(); }

  backdrop.addEventListener('click', close);
  document.getElementById('btn-menu')?.addEventListener('click', toggle);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && isOpen) close(); });
  root.addEventListener('touchstart', (ev) => { touchStartX = ev.touches[0]?.clientX ?? null; }, { passive: true });
  root.addEventListener('touchend', (ev) => {
    const endX = ev.changedTouches[0]?.clientX ?? null;
    if (touchStartX !== null && endX !== null && touchStartX - endX > 60) close();
    touchStartX = null;
  }, { passive: true });

  return { render, open, close, toggle, isOpen: () => isOpen };
}
