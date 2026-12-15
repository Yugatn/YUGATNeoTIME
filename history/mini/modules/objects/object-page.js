/* Страница исторического объекта: универсальный шаблон.
 * Показываются только подходящие для типа поля: контекст, участники, причины,
 * последствия, связанные объекты (по типам связей) и источники. */

import { el, sectionTitle, toast } from '../../js/ui.js';
import { typeLabel, dateText } from '../../js/data.js';
import { REL_LABELS, confidenceLabel, EPISTEMIC_LABELS as EPISTEMIC, BASIS_LABELS as BASIS, PRECISION_LABELS, shortDate, classifyRelations } from '../../js/format.js';

const FAMILY_HINTS = {
  involved: 'Участники',
  causes: 'Причины',
  consequences: 'Последствия',
  related: 'Связанные объекты',
};

export async function renderObject(container, ctx, id) {
  const { data, storage } = ctx;
  const compact = data.node(id);
  const wrap = el('div', { class: 'page' });
  if (!compact) {
    wrap.append(el('div', { class: 'empty', text: 'Объект не найден в базе.' }));
    wrap.append(el('a', { class: 'btn', href: '#/', text: 'На главную' }));
    container.append(wrap);
    return;
  }
  storage.pushHistory('object', compact.id, compact.title);
  storage.setLast('object', compact.id, compact.title);

  let full;
  let rels = [];
  try {
    full = await data.fullNode(id);
    rels = await data.relationsOf(id);
  } catch (e) {
    full = compact;
  }

  /* --- Заголовок --- */
  const badges = el('div', { class: 'oh-badges' }, [
    el('span', { class: `type-badge t-${compact.type}`, text: typeLabel(compact.type) }),
    el('span', { class: 'chip', text: data.trunkTitle(compact.trunk) }),
  ]);
  if (full.epistemicStatus) {
    badges.append(el('span', { class: 'chip warn', text: EPISTEMIC[full.epistemicStatus] || full.epistemicStatus }));
  }
  wrap.append(el('div', { class: 'obj-head' }, [
    badges,
    el('h1', { text: full.title || compact.title }),
    el('div', { class: 'oh-date', text: dateText(full.date || compact.date) }),
    el('p', { class: 'oh-summary', text: full.summary || compact.summary || '' }),
  ]));
  if ((full.date?.alternatives || []).length) {
    wrap.append(el('div', { class: 'fact' }, [
      el('div', { class: 'f-label', text: 'Датировка: оговорки' }),
      el('ul', { class: 'f-value' }, full.date.alternatives.map((a) => el('li', { text: a }))),
    ]));
  }
  if (full.dateBasis || full.date?.precision) {
    const bits = [];
    if (full.dateBasis) bits.push(BASIS[full.dateBasis] || full.dateBasis);
    if (full.date?.precision) bits.push(`точность: ${PRECISION_LABELS[full.date.precision] || full.date.precision}`);
    wrap.append(el('p', { class: 'tiny dim', style: { margin: '6px 2px 0' }, text: bits.join(' · ') }));
  }

  /* --- Действия --- */
  const favBtn = el('button', { class: `btn small ${storage.isFavorite(id) ? 'active' : ''}`, type: 'button', text: storage.isFavorite(id) ? '★ В избранном' : '☆ В избранное' });
  favBtn.addEventListener('click', () => {
    const now = storage.toggleFavorite(id);
    favBtn.textContent = now ? '★ В избранном' : '☆ В избранное';
    favBtn.classList.toggle('active', now);
    toast(now ? 'Добавлено в избранное' : 'Убрано из избранного');
    ctx.refreshNav?.();
  });
  const relBtn = el('a', { class: 'btn small', href: `#/connections/${encodeURIComponent(id)}`, text: '🕸 Связи' });
  wrap.append(el('div', { class: 'obj-actions' }, [favBtn, relBtn]));

  /* --- Факты: контекст --- */
  if (full.context) {
    wrap.append(el('div', { class: 'card', style: { marginTop: '10px' } }, [
      el('div', { class: 'fact' }, [
        el('div', { class: 'f-label', text: 'Исторический контекст' }),
        el('p', { class: 'f-value', text: full.context }),
      ]),
    ]));
  }

  /* --- Участники / места --- */
  const facts = el('div', { class: 'card', style: { marginTop: '10px' } });
  let hasFacts = false;
  if ((full.actors || []).length) {
    hasFacts = true;
    facts.append(el('div', { class: 'fact' }, [
      el('div', { class: 'f-label', text: 'Участники' }),
      el('ul', { class: 'f-value' }, full.actors.map((a) => el('li', { text: a }))),
    ]));
  }
  if ((full.locations || []).length) {
    hasFacts = true;
    facts.append(el('div', { class: 'fact' }, [
      el('div', { class: 'f-label', text: 'Места' }),
      el('ul', { class: 'f-value' }, full.locations.map((l) => el('li', { text: [l.name, l.modern ? `— ${l.modern}` : ''].filter(Boolean).join(' ') }))),
    ]));
  }
  if ((compact.region || []).length) {
    hasFacts = true;
    facts.append(el('div', { class: 'fact' }, [
      el('div', { class: 'f-label', text: 'Регион' }),
      el('p', { class: 'f-value', text: compact.region.map((r) => data.regionTitle(r)).join(', ') }),
    ]));
  }
  if (hasFacts) wrap.append(facts);

  /* --- Причины и последствия из карточки объекта (текстовые) --- */
  const lists = el('div', { class: 'card', style: { marginTop: '10px' } });
  let hasLists = false;
  if ((full.causes || []).length) {
    hasLists = true;
    lists.append(el('div', { class: 'fact' }, [
      el('div', { class: 'f-label', text: 'Причины' }),
      el('ul', { class: 'f-value' }, full.causes.map((c) => el('li', { text: c }))),
    ]));
  }
  if ((full.consequences || []).length) {
    hasLists = true;
    lists.append(el('div', { class: 'fact' }, [
      el('div', { class: 'f-label', text: 'Последствия' }),
      el('ul', { class: 'f-value' }, full.consequences.map((c) => el('li', { text: c }))),
    ]));
  }
  if (hasLists) wrap.append(lists);

  /* --- Связанные объекты (типизированные связи) --- */
  if (rels.length) {
    const groups = classifyRelations(rels, id);
    wrap.append(sectionTitle('Связанные объекты', { action: el('a', { class: 'sec-more', href: `#/connections/${encodeURIComponent(id)}`, text: 'Схема связей →' }) }));
    for (const [fam, label] of Object.entries(FAMILY_HINTS)) {
      const items = groups[fam] || [];
      if (!items.length) continue;
      wrap.append(el('div', { class: 'rel-section' }, [el('h3', { text: label })]));
      for (const item of items.slice(0, 12)) {
        const other = data.node(item.otherId);
        if (!other) continue;
        wrap.append(el('a', { class: 'rel-item', href: `#/object/${other.id}` }, [
          el('span', { class: 'ri-arrow', 'aria-hidden': 'true', text: item.arrow }),
          el('span', { class: 'ri-body' }, [
            el('span', { class: 'ri-title', style: { display: 'block' }, text: other.title }),
            el('span', { class: 'ri-kind', text: `${item.label} · ${confidenceLabel(item.rel.confidence)}` }),
          ]),
          el('span', { class: 'ri-date', text: shortDate(other.date) }),
        ]));
      }
      if (items.length > 12) {
        wrap.append(el('a', { class: 'btn small ghost', href: `#/connections/${encodeURIComponent(id)}`, text: `Ещё ${items.length - 12} связей →` }));
      }
    }
  } else {
    wrap.append(sectionTitle('Связанные объекты'));
    wrap.append(el('div', { class: 'empty', text: 'В базе пока нет типизированных связей для этого объекта.' }));
  }

  /* --- Источники --- */
  if ((full.sources || []).length) {
    const srcMap = await data.sources().catch(() => new Map());
    const card = el('div', { class: 'card' });
    for (const sid of full.sources) {
      const s = srcMap.get(sid);
      if (!s) continue;
      card.append(el('div', { class: 'src-item' }, [
        el('div', { class: 'src-title', text: s.title }),
        el('div', { class: 'src-org', text: [s.organization, s.language === 'en' ? 'EN' : s.language === 'ru' ? 'RU' : s.language].filter(Boolean).join(' · ') }),
        el('div', { class: 'src-meta', text: `поддерживает: ${s.supports || '—'}` }),
        el('div', { class: 'src-meta', text: `ограничения: ${s.limits || '—'}` }),
        el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', text: s.url }),
      ]));
    }
    wrap.append(sectionTitle('Источники'));
    wrap.append(card);
  }

  /* --- Личная заметка --- */
  const noteArea = el('textarea', { class: 'note-area', placeholder: 'Личная заметка об этом объекте (хранится только на устройстве)…', 'aria-label': 'Личная заметка' });
  noteArea.value = storage.getNote(id);
  let noteTimer = null;
  noteArea.addEventListener('input', () => {
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { storage.setNote(id, noteArea.value); }, 350);
  });
  wrap.append(sectionTitle('Моя заметка'));
  wrap.append(noteArea);

  container.append(wrap);
}
