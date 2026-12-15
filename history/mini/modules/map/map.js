/* Экран «Карта»: схема регионов мира и мест событий.
 * Важно: в базе нет координат объектов — они не придумываются. Показана условная схема
 * регионов (якоря — проценты положения подписи, не географические координаты) и списки
 * реальных мест из поля locations. Выбор места/региона ведёт к объектам. */

import { el, sectionTitle, plural } from '../../js/ui.js';
import { typeLabel } from '../../js/data.js';
import { shortDate } from '../../js/format.js';

export async function renderMap(container, ctx, query = {}) {
  const { data } = ctx;
  const wrap = el('div', { class: 'page' });
  wrap.append(el('div', { class: 'page-head' }, [el('h1', { text: 'Карта' })]));
  wrap.append(el('p', { class: 'muted small', style: { marginBottom: '10px' }, text: 'География истории: регионы и реальные места событий из базы. Координат в данных нет — они не придумываются; схема показывает состав регионов и ведёт к объектам.' }));

  let regions = [];
  try {
    const res = await fetch('./data/regions.json', { cache: 'no-cache' });
    regions = (await res.json()).regions || [];
  } catch { regions = []; }

  let places = [];
  try {
    const res = await fetch('./data/places.json', { cache: 'no-cache' });
    places = (await res.json()).places || [];
  } catch { places = []; }

  /* Схема регионов */
  const schema = el('div', { class: 'map-schema', role: 'group', 'aria-label': 'Схема регионов мира' }, [
    el('div', { class: 'ms-grid', 'aria-hidden': 'true' }),
  ]);
  let activeRegion = query.region || null;
  const regionList = el('div', { class: 'evt-list', style: { marginTop: '10px' } });

  function paintRegions() {
    for (const btn of schema.querySelectorAll('.map-region')) btn.remove();
    for (const reg of regions) {
      if (!reg.nodeCount) continue;
      const btn = el('button', {
        class: `map-region ${activeRegion === reg.id ? 'active' : ''}`,
        type: 'button',
        style: { left: `${reg.anchorX}%`, top: `${reg.anchorY}%` },
        'aria-label': `${reg.title}: ${reg.nodeCount} объектов`,
        'aria-pressed': activeRegion === reg.id ? 'true' : 'false',
      }, [
        el('span', { class: 'mr-dot', 'aria-hidden': 'true' }),
        el('span', { class: 'mr-label', text: reg.short || reg.title }),
      ]);
      btn.addEventListener('click', () => {
        activeRegion = activeRegion === reg.id ? null : reg.id;
        paintRegions();
      });
      schema.append(btn);
    }
    paintRegionList();
  }

  function paintRegionList() {
    regionList.replaceChildren();
    const shown = activeRegion ? regions.filter((r) => r.id === activeRegion) : regions.filter((r) => r.nodeCount);
    for (const reg of shown) {
      const nodes = (reg.nodeIds || []).map((id) => data.node(id)).filter(Boolean);
      regionList.append(el('div', { class: 'acc open' }, [
        el('div', { class: 'acc-head', style: { cursor: 'default' } }, [
          el('span', { class: 'ah-title', text: reg.title }),
          el('span', { class: 'ah-count', text: plural(reg.nodeCount, 'объект', 'объекта', 'объектов') }),
        ]),
      ]));
      const holder = el('div', { class: 'evt-list', style: { marginBottom: '8px' } });
      for (const n of nodes.slice(0, 14)) {
        holder.append(el('a', { class: 'evt', href: `#/object/${n.id}` }, [
          el('span', { class: 'ev-date', text: shortDate(n.date) }),
          el('span', { class: 'ev-title', text: n.title }),
          el('span', { class: 'ev-arrow', 'aria-hidden': 'true', text: '›' }),
        ]));
      }
      if (nodes.length > 14) holder.append(el('div', { class: 'tiny dim', style: { padding: '2px 4px 6px' }, text: `…и ещё ${nodes.length - 14} объектов этого региона` }));
      regionList.append(holder);
    }
  }

  wrap.append(schema);
  wrap.append(el('p', { class: 'notice', text: 'Схема условная: подписи регионов расположены по процентным якорям для наглядности, это не координаты. Проверенные координаты объектов в базе отсутствуют.' }));

  /* Поиск по местам */
  wrap.append(sectionTitle('Места событий', { action: el('span', { class: 'sec-more muted', text: `${places.length}` }) }));
  const placeInput = el('input', { type: 'search', class: '', placeholder: data.state.home?.mapPlaceholder || 'Найти место…', 'aria-label': 'Поиск места', style: { width: '100%', height: '42px', background: 'var(--bg-card)', border: '1px solid var(--line)', borderRadius: '12px', padding: '0 12px', color: 'var(--text)', fontSize: '14px', marginBottom: '8px' } });
  wrap.append(placeInput);
  const placesHost = el('div');

  function paintPlaces(filter = '') {
    placesHost.replaceChildren();
    const f = filter.trim().toLowerCase();
    const list = f ? places.filter((p) => (p.name + ' ' + p.modern).toLowerCase().includes(f)) : places;
    if (!list.length) { placesHost.append(el('div', { class: 'empty', text: 'Место не найдено.' })); return; }
    const target = query.place && !f ? places.find((p) => p.name === query.place) : null;
    const ordered = target ? [target, ...list.filter((p) => p !== target)] : list;
    for (const p of ordered.slice(0, 24)) {
      const open = el('div', { class: 'acc' });
      const head = el('button', { class: 'acc-head', type: 'button', 'aria-expanded': 'false' }, [
        el('span', { class: 'ah-title', text: p.name }),
        el('span', { class: 'ah-count', text: `${p.nodeIds.length}${p.modern ? ' · ' + p.modern : ''}` }),
        el('span', { class: 'ah-chev', 'aria-hidden': 'true', text: '▸' }),
      ]);
      const body = el('div', { class: 'acc-body' });
      for (const nid of p.nodeIds) {
        const n = data.node(nid);
        if (!n) continue;
        body.append(el('a', { class: 'obj-row', href: `#/object/${n.id}` }, [
          el('span', { class: 'or-body' }, [
            el('span', { class: 'or-title', style: { display: 'block' }, text: n.title }),
            el('span', { class: 'or-date', text: `${typeLabel(n.type)} · ${shortDate(n.date)}` }),
          ]),
          el('span', { class: 'ev-arrow', 'aria-hidden': 'true', text: '›' }),
        ]));
      }
      head.addEventListener('click', () => {
        const isOpen = open.classList.toggle('open');
        head.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
      open.append(head, body);
      placesHost.append(open);
    }
  }
  placeInput.addEventListener('input', () => paintPlaces(placeInput.value));
  wrap.append(placesHost);

  wrap.append(sectionTitle('Регионы'));
  wrap.append(regionList);

  container.append(wrap);
  paintRegions();
  paintPlaces('');
}
