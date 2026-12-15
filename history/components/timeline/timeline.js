/* Временная шкала-навигатор: сегменты эпох (доля по лог-шкале), ползунок окна.
 * Клик по эпохе — фильтр по эпохе; ползунок — перемещение во времени (подсветка узлов окна). */

import { el, clear } from '../../assets/js/dom.js';
import { CONFIG } from '../../assets/js/config.js';

export function createTimeline({ stage, state, bus, actions }) {
  const root = el('div', { class: 'timeline', role: 'group', 'aria-label': 'Шкала эпох' });
  stage.append(root);
  let activeEra = null;

  function eraWeights() {
    // Доли сегментов: корень из лог-ширины диапазона, с потолком —
    // «глубокая древность» не должна занимать почти всю полосу.
    const eras = state.model?.eras || [];
    const weights = eras.map((era) => {
      const from = Math.max(1, Math.min(Math.abs(era.from), 1.4e10));
      const to = Math.max(1, Math.min(Math.abs(era.to), 1.4e10));
      const a = Math.log10(from), b = Math.log10(to);
      return Math.min(1.2, Math.max(0.72, 0.72 + 0.42 * Math.sqrt(Math.abs(a - b))));
    });
    const sum = weights.reduce((x, y) => x + y, 0) || 1;
    return weights.map((w) => w / sum);
  }

  function render() {
    clear(root);
    const model = state.model;
    if (!model) return;
    const eras = model.eras || [];
    const weights = eraWeights();

    const rangeEl = el('div', { class: 'tl-range', text: activeEra ? (eras.find((e) => e.id === activeEra)?.title || '') : 'все эпохи' });
    root.append(el('div', { class: 'tl-head' }, [
      el('span', { class: 'tl-title', text: 'Шкала эпох · нажмите на эпоху' }),
      rangeEl,
    ]));

    const track = el('div', { class: 'tl-track' });
    eras.forEach((era, i) => {
      const active = activeEra === era.id;
      const seg = el('button', {
        class: `era-seg${active ? ' active' : ''}`, type: 'button',
        style: { flex: `${weights[i]} 1 0` },
        title: `${era.title}: от ${era.from} до ${era.to} (ось лет)`,
        'aria-pressed': active ? 'true' : 'false',
      }, [
        el('span', { class: 'era-label', text: shortEra(era) }),
      ]);
      seg.addEventListener('click', () => {
        activeEra = activeEra === era.id ? null : era.id;
        actions.setEraFilter(activeEra ? [activeEra] : null);
        render();
      });
      track.append(seg);
    });
    root.append(track);

    // Ползунок окна по исторической оси (bce_ce): от -3500 до 2026
    const sliderRow = el('div', { class: 'tl-slider' });
    const slider = el('input', {
      type: 'range', min: '-3500', max: '2026', step: '5', value: String(state.windowFrom ?? -3500),
      'aria-label': 'Окно времени: от года до года',
    });
    const toSlider = el('input', {
      type: 'range', min: '-3500', max: '2026', step: '5', value: String(state.windowTo ?? 2026),
      'aria-label': 'Конец окна времени',
    });
    const yr = el('span', { class: 'yr', text: formatWindow(state.windowFrom ?? null, state.windowTo ?? null) });
    const sync = () => {
      let a = Number(slider.value), b = Number(toSlider.value);
      if (a > b) [a, b] = [b, a];
      state.windowFrom = a === -3500 ? null : a;
      state.windowTo = b === 2026 ? null : b;
      yr.textContent = formatWindow(state.windowFrom, state.windowTo);
      actions.setTimeWindow(state.windowFrom, state.windowTo);
    };
    slider.addEventListener('input', sync);
    toSlider.addEventListener('input', sync);
    sliderRow.append(slider, toSlider, yr);
    root.append(sliderRow);

    bus.emit('timeline-rendered');
  }

  function shortEra(era) {
    return era.short || era.title.split('(')[0].trim();
  }
  function formatWindow(from, to) {
    if (from === null && to === null) return 'вся история';
    const f = (y) => (y === null ? '…' : (y < 0 ? `${-y} до н.э.` : `${y}`));
    return `${f(from)} — ${f(to)}`;
  }

  function reset() { activeEra = null; state.windowFrom = null; state.windowTo = null; render(); }

  bus.on('data', render);
  bus.on('state', () => { /* активная эпоха синхронизируется извне */ });
  bus.on('filter', () => {
    const eras = state.snapshot.filter.eras;
    const next = eras && eras.length === 1 ? eras[0] : null;
    if (next !== activeEra) { activeEra = next; render(); }
  });

  return { render, reset, root };
}
