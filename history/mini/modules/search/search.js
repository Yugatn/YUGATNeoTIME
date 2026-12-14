/* Экран поиска: объекты (через history/core/search-engine.js), эпохи, разделы, места.
 * Результат показывает тип объекта и краткое описание; выбор открывает страницу. */

import { el, clear, toast } from '../../js/ui.js';
import { typeLabel } from '../../js/data.js';

export function renderSearch(container, ctx, query) {
  const { data, search } = ctx;
  const wrap = el('div', { class: 'page' });

  wrap.append(el('div', { class: 'page-head' }, [el('h1', { text: 'Поиск' })]));

  const input = el('input', {
    type: 'search', id: 'mini-search-input', placeholder: 'Событие, имя, цивилизация, технология…',
    'aria-label': 'Поисковый запрос', autocomplete: 'off', enterkeyhint: 'search',
    value: query || '',
  });
  const clearBtn = el('button', { class: 's-clear', type: 'button', 'aria-label': 'Очистить', text: '✕' });
  const box = el('div', { class: 'search-box' }, [
    el('span', { 'aria-hidden': 'true', text: '🔍' }),
    input, clearBtn,
  ]);
  wrap.append(box);

  const hints = el('div', { class: 'chip-row' });
  for (const h of (data.state.home?.searchHints || [])) {
    hints.append(el('button', { class: 'chip', type: 'button', text: h, onclick: () => { input.value = h; run(h, true); } }));
  }
  wrap.append(hints);

  const results = el('div', { id: 'mini-search-results' });
  wrap.append(results);

  function run(q, updateHash = true) {
    clear(results);
    const text = String(q || '').trim();
    if (text.length < 2) {
      results.append(el('div', { class: 'empty', text: 'Введите минимум 2 символа: название, имя, эпоху или место.' }));
      return;
    }
    if (updateHash && ctx.router) {
      // тихая замена адреса: без перерисовки (поле сохраняет фокус) и без новой записи истории
      ctx.router.replaceSilently({ name: 'search', params: {}, query: { q: text }, path: '/search' });
    }
    const res = search.search(text, { limit: 14 });

    if (res.eras.length) {
      results.append(el('div', { class: 'result-group-title', text: 'Эпохи' }));
      for (const e of res.eras) {
        results.append(el('a', { class: 'result-item', href: `#/era/${e.id}` }, [
          el('span', { class: 'res-ico', 'aria-hidden': 'true', text: '🕰' }),
          el('span', { class: 'res-body' }, [
            el('span', { class: 'res-title', style: { display: 'block' }, text: e.title }),
            el('span', { class: 'res-sub', text: `Эпоха · ${e.subtitle}` }),
          ]),
        ]));
      }
    }
    if (res.sections.length) {
      results.append(el('div', { class: 'result-group-title', text: 'Разделы' }));
      for (const s of res.sections) {
        results.append(el('a', { class: 'result-item', href: `#/section/${s.id}` }, [
          el('span', { class: 'res-ico', 'aria-hidden': 'true', text: '📚' }),
          el('span', { class: 'res-body' }, [
            el('span', { class: 'res-title', style: { display: 'block' }, text: s.title }),
            el('span', { class: 'res-sub', text: 'Раздел' }),
            el('span', { class: 'res-text', text: s.text }),
          ]),
        ]));
      }
    }
    if (res.places.length) {
      results.append(el('div', { class: 'result-group-title', text: 'Места' }));
      for (const p of res.places) {
        results.append(el('a', { class: 'result-item', href: `#/map?place=${encodeURIComponent(p.id)}` }, [
          el('span', { class: 'res-ico', 'aria-hidden': 'true', text: '📍' }),
          el('span', { class: 'res-body' }, [
            el('span', { class: 'res-title', style: { display: 'block' }, text: p.title }),
            el('span', { class: 'res-sub', text: `Место · ${p.subtitle}` }),
            el('span', { class: 'res-text', text: p.text }),
          ]),
        ]));
      }
    }
    if (res.objects.length) {
      results.append(el('div', { class: 'result-group-title', text: `Объекты · ${res.objects.length}` }));
      for (const r of res.objects) {
        const d = search.describeObject(r.doc);
        const node = data.node(d.id);
        results.append(el('a', { class: 'result-item', href: `#/object/${d.id}` }, [
          el('span', { class: 'res-ico', 'aria-hidden': 'true', text: iconForType(d.type) }),
          el('span', { class: 'res-body' }, [
            el('span', { class: 'res-title', style: { display: 'block' }, text: d.title }),
            el('span', { class: 'res-sub', text: [typeLabel(d.type), node?.date?.display || ''].filter(Boolean).join(' · ') }),
            el('span', { class: 'res-text', text: d.text }),
          ]),
        ]));
      }
    }
    if (!res.total) {
      results.append(el('div', { class: 'empty', text: `По запросу «${text}» ничего не найдено. Попробуйте другое слово или проверьте раскладку.` }));
    }
  }

  let timer = null;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => run(input.value, true), 180);
  });
  input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { clearTimeout(timer); run(input.value, true); input.blur(); } });
  clearBtn.addEventListener('click', () => { input.value = ''; clear(results); input.focus(); if (ctx.router) ctx.router.replaceSilently({ name: 'search', params: {}, query: {}, path: '/search' }); });

  container.append(wrap);
  run(query || '', false);
  if (!query) setTimeout(() => input.focus(), 60);
}

function iconForType(type) {
  return ({
    historical_event: '⚡', scientific_process: '🌱', document: '📜', artifact: '🏺', concept: '💭',
    technology: '⚙', discovery: '🔭', civilization: '🏛', person: '👤', institution: '🏫',
  })[type] || '◈';
}
