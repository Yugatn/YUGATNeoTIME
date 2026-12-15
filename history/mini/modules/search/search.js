/* Экран поиска: объекты (через history/core/search-engine.js), эпохи, разделы, места.
 * Результат показывает тип объекта и краткое описание; выбор открывает страницу. */

import { el, clear, toast } from '../../js/ui.js';
import { typeLabel } from '../../js/data.js';

export function renderSearch(container, ctx, query) {
  const { data, search } = ctx;
  // query — объект параметров адреса {q, type}; для совместимости допускается строка.
  const params = typeof query === 'string' ? { q: query } : (query || {});
  const initialQ = params.q || '';
  let activeType = params.type || '';
  const wrap = el('div', { class: 'page' });

  wrap.append(el('div', { class: 'page-head' }, [el('h1', { text: 'Поиск' })]));

  const input = el('input', {
    type: 'search', id: 'mini-search-input', placeholder: 'Событие, имя, цивилизация, технология…',
    'aria-label': 'Поисковый запрос', autocomplete: 'off', enterkeyhint: 'search',
    value: initialQ,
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

  /* Фильтр по типу объекта (данные — из TYPE_LABELS, без захардкоженных названий) */
  const typeRow = el('div', { class: 'chip-row', id: 'mini-search-types' });
  const TYPE_ORDER = ['historical_event', 'civilization', 'person', 'discovery', 'technology', 'concept', 'document', 'artifact', 'scientific_process', 'institution'];
  const typeChips = new Map();
  function paintTypeRow() {
    typeRow.replaceChildren();
    typeChips.clear();
    const all = el('button', { class: `chip ${activeType ? '' : 'active'}`, type: 'button', text: 'Все' });
    all.addEventListener('click', () => { activeType = ''; paintTypeRow(); run(input.value, true); });
    typeRow.append(all);
    for (const t of TYPE_ORDER) {
      if (!(data.allCompact ? data.allCompact() : []).some((n) => n.type === t)) continue;
      const b = el('button', { class: `chip ${activeType === t ? 'active' : ''}`, type: 'button', text: typeLabel(t) });
      b.addEventListener('click', () => { activeType = activeType === t ? '' : t; paintTypeRow(); run(input.value, true); });
      typeChips.set(t, b);
      typeRow.append(b);
    }
  }
  wrap.append(typeRow);

  const results = el('div', { id: 'mini-search-results' });
  wrap.append(results);

  /* Адрес поиска: тихая замена без перерисовки (поле сохраняет фокус). */
  function syncUrl(q) {
    if (!ctx.router) return;
    const query = {};
    if (q) query.q = q;
    if (activeType) query.type = activeType;
    ctx.router.replaceSilently({ name: 'search', params: {}, query, path: '/search' });
  }

  function run(q, updateHash = true) {
    clear(results);
    const text = String(q || '').trim();
    if (text.length < 2) {
      if (updateHash) syncUrl(text);
      results.append(el('div', { class: 'empty', text: 'Введите минимум 2 символа: название, имя, эпоху или место.' }));
      return;
    }
    if (updateHash) syncUrl(text);
    const res = search.search(text, { limit: 14, types: activeType ? [activeType] : null });
    // При выбранном типе показываем только объекты этого типа — иначе группы
    // «Эпохи/Разделы/Места» выглядели бы как игнорирование фильтра.
    const showContext = !activeType;

    if (showContext && res.eras.length) {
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
    if (showContext && res.sections.length) {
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
    if (showContext && res.places.length) {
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
      const typeNote = activeType ? ` · ${typeLabel(activeType)}` : '';
      const more = res.objectTotal > res.objects.length ? ` из ${res.objectTotal}` : '';
      results.append(el('div', { class: 'result-group-title', text: `Объекты${typeNote} · ${res.objects.length}${more}` }));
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
    const shownTotal = activeType ? res.objectTotal : res.total;
    if (!shownTotal) {
      const hint = activeType ? ' Снимите фильтр по типу или' : ' Попробуйте другое слово или';
      results.append(el('div', { class: 'empty', text: activeType
        ? `По запросу «${text}» среди объектов типа «${typeLabel(activeType)}» ничего не найдено.${hint} измените запрос.`
        : `По запросу «${text}» ничего не найдено.${hint} проверьте раскладку.` }));
    }
  }

  let timer = null;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => run(input.value, true), 180);
  });
  input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { clearTimeout(timer); run(input.value, true); input.blur(); } });
  clearBtn.addEventListener('click', () => { input.value = ''; clear(results); input.focus(); syncUrl(''); });

  paintTypeRow();
  container.append(wrap);
  run(initialQ, false);
  if (!initialQ) setTimeout(() => input.focus(), 60);
}

function iconForType(type) {
  return ({
    historical_event: '⚡', scientific_process: '🌱', document: '📜', artifact: '🏺', concept: '💭',
    technology: '⚙', discovery: '🔭', civilization: '🏛', person: '👤', institution: '🏫',
  })[type] || '◈';
}
