/* Обработка ввода на canvas: перетаскивание, зум колесом/пинчем, выбор, наведение,
 * двойной клик, контекстное меню, клавиатурная навигация.
 *
 * ВАЖНО: все pointer-события вешаются на сам canvas (без pointer lock —
 * в iframe-песочнице он недоступен). */

import { CONFIG } from '../../assets/js/config.js';

export function attachNetworkInteraction({ canvas, renderer, getState, actions, bus, onContextMenu }) {
  let drag = null;              // {startX, startY, camX, camY, moved, pointerId, nodeId?}
  let nodeDrag = null;          // {id, startWx, startWy, baseDx, baseDy}
  let pinch = null;             // {dist, centerX, centerY, zoom}
  let lastHover = null;
  let hoverRaf = 0;
  let lastClient = null;
  const pointers = new Map();

  function localPoint(ev) {
    const rect = canvas.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }

  function updateHover(pt, clientX, clientY) {
    const hit = renderer.hitTest(pt.x, pt.y);
    const sig = hit ? `${hit.type}:${hit.id}` : null;
    if (sig !== lastHover || hit) {
      lastHover = sig;
      renderer.setHover(hit);
      canvas.classList.toggle('pointer', !!hit);
      bus.emit('hover', hit ? { ...hit, clientX, clientY } : null);
    }
    return hit;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    canvas.setPointerCapture?.(ev.pointerId);
    pointers.set(ev.pointerId, localPoint(ev));
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: renderer.getCamera().zoom,
        centerX: (a.x + b.x) / 2, centerY: (a.y + b.y) / 2 };
      drag = null;
      return;
    }
    const pt = localPoint(ev);
    const cam = renderer.getCamera();
    // запоминаем узел под курсором: перетаскивание узла — локальное смещение (сбрасывается кнопкой)
    const hit = renderer.hitTest(pt.x, pt.y);
    drag = { startX: pt.x, startY: pt.y, camX: cam.x, camY: cam.y, moved: false, pointerId: ev.pointerId,
      nodeId: hit?.type === 'node' ? hit.id : null };
  });

  canvas.addEventListener('pointermove', (ev) => {
    const pt = localPoint(ev);
    if (pointers.has(ev.pointerId)) pointers.set(ev.pointerId, pt);
    lastClient = { x: ev.clientX, y: ev.clientY };

    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const factor = dist / (pinch.dist || 1);
      const cam = renderer.getCamera();
      const targetZoom = Math.max(CONFIG.view.minZoom, Math.min(CONFIG.view.maxZoom, pinch.zoom * factor));
      renderer.zoomAt(targetZoom / cam.zoom, pinch.centerX, pinch.centerY);
      pinch.dist = dist;
      pinch.zoom = targetZoom;
      return;
    }

    if (drag && drag.pointerId === ev.pointerId) {
      const dx = pt.x - drag.startX, dy = pt.y - drag.startY;
      const far = Math.hypot(dx, dy) > 4;
      if (!drag.moved && far) {
        drag.moved = true;
        canvas.classList.add('dragging');
        if (drag.nodeId) {
          // начинаем перетаскивание узла (локальное смещение)
          const [wx, wy] = renderer.screenToWorld(drag.startX, drag.startY);
          const base = renderer.getNodeOffset(drag.nodeId);
          nodeDrag = { id: drag.nodeId, startWx: wx, startWy: wy, baseDx: base.dx, baseDy: base.dy };
        }
      }
      if (drag.moved) {
        const zoom = renderer.getCamera().zoom;
        if (nodeDrag) {
          const [wx, wy] = renderer.screenToWorld(pt.x, pt.y);
          renderer.setNodeOffset(nodeDrag.id, nodeDrag.baseDx + (wx - nodeDrag.startWx), nodeDrag.baseDy + (wy - nodeDrag.startWy));
        } else {
          renderer.setCamera({ x: drag.camX - dx / zoom, y: drag.camY - dy / zoom });
        }
        return;
      }
    }
    // hover с троттлингом через rAF
    if (!hoverRaf) {
      hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; updateHover(pt, lastClient?.x ?? 0, lastClient?.y ?? 0); });
    }
  });

  function endPointer(ev) {
    pointers.delete(ev.pointerId);
    if (pointers.size < 2) pinch = null;
    if (drag && drag.pointerId === ev.pointerId) {
      const wasDrag = drag.moved;
      const draggedNode = nodeDrag?.id || null;
      drag = null;
      nodeDrag = null;
      canvas.classList.remove('dragging');
      if (wasDrag && draggedNode) {
        bus.emit('node-moved', { id: draggedNode });
        return;
      }
      if (!wasDrag && ev.type === 'pointerup') {
        const pt = localPoint(ev);
        const hit = renderer.hitTest(pt.x, pt.y);
        actions.handleMapClick(hit, pt);
      }
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', () => {
    if (!drag) { lastHover = null; renderer.setHover(null); bus.emit('hover', null); }
  });

  // Колесо: зум к курсору (Ctrl+wheel — то же); без Ctrl прокрутка тоже зум (карта — единственный скролл)
  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const pt = localPoint(ev);
    const factor = Math.exp(-ev.deltaY * 0.0014);
    renderer.zoomAt(factor, pt.x, pt.y);
  }, { passive: false });

  // Двойной клик: по узлу — раскрыть магистраль + выбрать; иначе — приблизить
  canvas.addEventListener('dblclick', (ev) => {
    const pt = localPoint(ev);
    const hit = renderer.hitTest(pt.x, pt.y);
    if (hit?.type === 'node') {
      actions.handleNodeActivate(hit.id, { double: true });
    } else if (hit?.type === 'trunk') {
      actions.toggleTrunk(hit.id);
    } else if (hit?.type === 'branch') {
      actions.toggleBranch(hit.key, hit.trunkId);
    } else {
      renderer.zoomAt(1.5, pt.x, pt.y);
    }
  });

  // Контекстное меню (правый клик / долгое нажатие)
  canvas.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    const pt = localPoint(ev);
    const hit = renderer.hitTest(pt.x, pt.y);
    if (hit && onContextMenu) onContextMenu(hit, ev.clientX, ev.clientY);
  });
  let longPressTimer = 0;
  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType !== 'touch') return;
    const start = localPoint(ev);
    longPressTimer = setTimeout(() => {
      const hit = renderer.hitTest(start.x, start.y);
      if (hit && onContextMenu) onContextMenu(hit, ev.clientX, ev.clientY);
    }, 550);
  });
  const cancelLong = () => { clearTimeout(longPressTimer); };
  canvas.addEventListener('pointermove', cancelLong, { passive: true });
  canvas.addEventListener('pointerup', cancelLong);
  canvas.addEventListener('pointercancel', cancelLong);

  return {
    destroy() { cancelAnimationFrame(hoverRaf); },
    /* Программно вызвать клик (для тестов/клавиатуры). */
    simulateClick(x, y) { const hit = renderer.hitTest(x, y); actions.handleMapClick(hit, { x, y }); return hit; },
  };
}
