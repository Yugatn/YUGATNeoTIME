/* Экран «Связи»: простая 2D-сеть типизированных связей.
 * Без выбранного объекта — обзор самых связанных объектов базы и всех типов связей;
 * при выборе объекта — предшествующие, связанные, влияние, последствия, параллельные процессы.
 * Никаких автоматических причинных связей: показываются только связи из данных. */

import { el, sectionTitle } from '../../js/ui.js';
import { typeLabel } from '../../js/data.js';
import { REL_LABELS, confidenceLabel, shortDate, classifyRelations } from '../../js/format.js';

export async function renderConnections(container, ctx, objectId) {
  if (objectId) return renderObjectConnections(container, ctx, objectId);
  return renderConnectionOverview(container, ctx);
}

async function renderConnectionOverview(container, ctx) {
  const { data } = ctx;
  const wrap = el('div', { class: 'page' });
  wrap.append(el('div', { class: 'page-head' }, [el('h1', { text: 'Исторические связи' })]));
  wrap.append(el('p', { class: 'muted small', style: { marginBottom: '10px' }, text: 'Типизированная сеть связей из курируемой базы: «развилось из», «испытало влияние», «параллельное развитие» и другие. Связи не создаются автоматически по совпадению дат или тегов.' }));

  let allRels = [];
  try { allRels = await data.allRelations(); } catch { allRels = []; }

  /* Счётчики по типам связей */
  const byType = new Map();
  for (const r of allRels) byType.set(r.type, (byType.get(r.type) || 0) + 1);
  const typeRow = el('div', { class: 'chip-row' });
  for (const [t, count] of [...byType.entries()].sort((a, b) => b[1] - a[1])) {
    typeRow.append(el('span', { class: 'chip' }, [el('span', { text: REL_LABELS[t] || t }), el('span', { class: 'dim', text: ` ${count}` })]));
  }
  wrap.append(sectionTitle(`Типы связей · ${allRels.length}`));
  wrap.append(typeRow);

  /* Самые связанные объекты */
  const deg = new Map();
  for (const r of allRels) {
    deg.set(r.from, (deg.get(r.from) || 0) + 1);
    deg.set(r.to, (deg.get(r.to) || 0) + 1);
  }
  const top = [...deg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 16);
  wrap.append(sectionTitle('Самые связанные объекты', { action: el('span', { class: 'sec-more muted', text: 'нажмите, чтобы открыть сеть' }) }));
  const list = el('div', { class: 'evt-list' });
  for (const [nid, count] of top) {
    const n = data.node(nid);
    if (!n) continue;
    list.append(el('a', { class: 'evt', href: `#/connections/${encodeURIComponent(nid)}` }, [
      el('span', { class: 'ev-date', style: { width: '46px' }, text: `🕸 ${count}` }),
      el('span', { class: 'ev-title', text: n.title }),
      el('span', { class: 'ev-arrow', 'aria-hidden': 'true', text: '›' }),
    ]));
  }
  wrap.append(list);

  /* Примеры сильных связей */
  const strong = allRels.filter((r) => r.confidence === 'high' && ['caused_by', 'influenced_by', 'developed_from'].includes(r.type)).slice(0, 6);
  if (strong.length) {
    wrap.append(sectionTitle('Сильные причинные связи'));
    for (const r of strong) {
      const from = data.node(r.from), to = data.node(r.to);
      if (!from || !to) continue;
      wrap.append(el('div', { class: 'rel-card' }, [
        el('div', { class: 'r-nodes' }, [
          el('a', { class: 'r-node', href: `#/object/${r.from}`, text: from.title }),
          el('span', { class: 'r-arrow', text: '→' }),
          el('a', { class: 'r-node', href: `#/object/${r.to}`, text: to.title }),
        ]),
        el('div', { class: 'r-type', text: REL_LABELS[r.type] || r.type }),
      ]));
    }
  }
  wrap.append(el('p', { class: 'notice', text: 'Связи отражают уровень документированности в курируемой базе. Параллельные процессы и гипотезы не означают причинность.' }));
  container.append(wrap);
}

async function renderObjectConnections(container, ctx, id) {
  const { data, storage } = ctx;
  const node = data.node(id);
  const wrap = el('div', { class: 'page' });
  if (!node) {
    wrap.append(el('div', { class: 'empty', text: 'Объект не найден.' }));
    container.append(wrap);
    return;
  }
  storage.setLast('object', node.id, node.title);

  wrap.append(el('div', { class: 'page-head' }, [
    el('a', { class: 'back-btn', href: `#/object/${encodeURIComponent(id)}`, 'aria-label': 'К объекту', text: '←' }),
    el('h1', { style: { fontSize: '18px' }, text: 'Связи объекта' }),
  ]));
  wrap.append(el('div', { class: 'card', style: { marginBottom: '8px' } }, [
    el('div', { class: 'type-badge', style: { marginBottom: '6px' }, text: typeLabel(node.type) }),
    el('div', { style: { fontWeight: '650', fontSize: '15px' }, text: node.title }),
    el('div', { class: 'tiny dim', text: node.date?.display || '' }),
  ]));

  let rels = [];
  try { rels = await data.relationsOf(id); } catch { rels = []; }
  if (!rels.length) {
    wrap.append(el('div', { class: 'empty', text: 'Для этого объекта в базе пока нет типизированных связей.' }));
    container.append(wrap);
    return;
  }

  /* Мини-схема: выбранный узел в центре, соседи по семействам связей. */
  wrap.append(renderNetworkDiagram(node, rels, data));

  const groups = classifyRelations(rels, id);
  const sections = [
    ['causes', 'Предшествующие и причины', '←'],
    ['consequences', 'Влияние и последствия', '→'],
    ['related', 'Связанные и параллельные процессы', '↔'],
  ];
  for (const [fam, title, ico] of sections) {
    const items = groups[fam] || [];
    if (!items.length) continue;
    wrap.append(sectionTitle(`${ico} ${title} · ${items.length}`));
    for (const item of items) {
      const other = data.node(item.otherId);
      if (!other) continue;
      wrap.append(el('a', { class: 'rel-item', href: `#/object/${other.id}` }, [
        el('span', { class: 'ri-arrow', 'aria-hidden': 'true', text: item.arrow }),
        el('span', { class: 'ri-body' }, [
          el('span', { class: 'ri-title', style: { display: 'block' }, text: other.title }),
          el('span', { class: 'ri-kind', text: `${item.label} · ${confidenceLabel(item.rel.confidence)}` }),
          item.rel.rationale ? el('span', { class: 'ri-kind', style: { display: 'block', marginTop: '2px' }, text: item.rel.rationale }) : null,
        ]),
        el('span', { class: 'ri-date', text: shortDate(other.date, 12) }),
      ]));
    }
  }
  wrap.append(el('p', { class: 'notice', text: 'Показаны только связи, внесённые в курируемую базу с обоснованием и источником. Слабые связи (низкая уверенность, гипотезы, параллельные процессы) не являются утверждением причинности.' }));
  container.append(wrap);
}

/* Простая SVG-схема: центр + соседи, разнесённые по дугам семейств связей. */
function renderNetworkDiagram(node, rels, data) {
  const W = 640, H = 330, cx = W / 2, cy = H / 2;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('width', '100%');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Схема связей объекта «${node.title}»`);
  svg.setAttribute('style', 'background:rgba(5,8,11,.5);border:1px solid rgba(52,211,153,.14);border-radius:14px;display:block');

  const groups = classifyRelations(rels, node.id);
  // Три дуги: причины — слева, последствия — справа, связанные — сверху/снизу.
  const arcs = [
    ['causes', '#34d399', Math.PI, 60],        // центр дуги слева
    ['consequences', '#2dd4bf', 0, 60],        // справа
    ['related', '#60a5fa', Math.PI / 2, 42],   // сверху (и снизу при большом числе)
  ];
  const rx = 198, ry = 104;
  let total = 0;
  for (const [fam, color, baseAngle, spread] of arcs) {
    const items = (groups[fam] || []).slice(0, 6);
    const n = items.length;
    total += n;
    items.forEach((item, i) => {
      const other = data.node(item.otherId);
      if (!other) return;
      const deg = n === 1 ? baseAngle : baseAngle + ((i / (n - 1)) - 0.5) * (spread * Math.PI / 180) * 2;
      const x = cx + Math.cos(deg) * rx, y = cy - Math.sin(deg) * ry;
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', cx); line.setAttribute('y1', cy); line.setAttribute('x2', x); line.setAttribute('y2', y);
      line.setAttribute('stroke', color); line.setAttribute('stroke-width', item.rel.confidence === 'high' ? 2 : 1.2);
      line.setAttribute('stroke-opacity', item.rel.confidence === 'low' ? 0.35 : 0.7);
      if (['parallel_development', 'independent_invention', 'hypothesis', 'contradicts'].includes(item.rel.type)) line.setAttribute('stroke-dasharray', '5 4');
      svg.append(line);
      const dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', 7); dot.setAttribute('fill', color);
      svg.append(dot);
      const text = document.createElementNS(ns, 'text');
      const anchor = Math.cos(deg) > 0.25 ? 'start' : Math.cos(deg) < -0.25 ? 'end' : 'middle';
      const dx = anchor === 'start' ? 11 : anchor === 'end' ? -11 : 0;
      const dy = anchor === 'middle' ? (Math.sin(deg) > 0 ? -13 : 20) : 4;
      text.setAttribute('x', x + dx); text.setAttribute('y', y + dy);
      text.setAttribute('text-anchor', anchor); text.setAttribute('font-size', '11'); text.setAttribute('fill', '#c7d6d1');
      const label = other.title.length > 17 ? other.title.slice(0, 16) + '…' : other.title;
      text.textContent = label;
      svg.append(text);
    });
  }
  const center = document.createElementNS(ns, 'circle');
  center.setAttribute('cx', cx); center.setAttribute('cy', cy); center.setAttribute('r', 12); center.setAttribute('fill', '#e6f1ea');
  center.setAttribute('stroke', '#34d399'); center.setAttribute('stroke-width', '3');
  svg.append(center);
  const ct = document.createElementNS(ns, 'text');
  ct.setAttribute('x', cx); ct.setAttribute('y', cy + 30); ct.setAttribute('text-anchor', 'middle');
  ct.setAttribute('font-size', '12'); ct.setAttribute('fill', '#e6f1ea'); ct.setAttribute('font-weight', '600');
  ct.textContent = node.title.length > 30 ? node.title.slice(0, 29) + '…' : node.title;
  svg.append(ct);

  const wrap = el('div', { style: { marginBottom: '6px' } });
  wrap.append(svg);
  wrap.append(el('div', { class: 'chip-row', style: { marginTop: '6px' } }, [
    el('span', { class: 'chip', text: '← причины и предшественники' }),
    el('span', { class: 'chip', text: '→ влияние и последствия' }),
    el('span', { class: 'chip', text: '↔ связанные и параллельные' }),
  ]));
  return wrap;
}
