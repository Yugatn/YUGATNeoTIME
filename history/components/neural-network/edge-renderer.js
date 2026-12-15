/* Отрисовка связей (синапсов) на canvas: цвет и штрих по семейству типа связи.
 * Направление показывается стрелкой у целевого конца ярких/активных связей. */

import { CONFIG } from '../../assets/js/config.js';
import { relationInfo } from '../../core/relationship-engine.js';

const FAMILY_STYLE = CONFIG.colors.edgeFamily;

export function styleForRelation(rel) {
  const info = relationInfo(rel.type);
  const fam = FAMILY_STYLE[info.family] || FAMILY_STYLE.unknown;
  return { color: fam.color, dash: fam.dash, width: fam.width, family: info.family, label: info.label };
}

/* Рисует кривую Безье между двумя точками с лёгким изгибом. Возвращает контрольную точку. */
export function bezierControl(x1, y1, x2, y2, bend = 0.12) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  // перпендикуляр
  const nx = -dy / len, ny = dx / len;
  return { cx: mx + nx * len * bend, cy: my + ny * len * bend };
}

export function drawEdge(ctx, edge, opts) {
  const { x1, y1, x2, y2, style, alpha = 1, widthScale = 1, arrow = true, highlighted = false } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = style.color;
  ctx.lineWidth = Math.max(0.7, style.width * widthScale) * (highlighted ? 1.9 : 1);
  ctx.setLineDash(style.dash);
  if (highlighted) {
    ctx.shadowColor = style.color; ctx.shadowBlur = 8;
  }
  let endX = x2, endY = y2;
  if (arrow && x1 !== undefined) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const shrink = opts.shrinkEnd ?? 10;
    endX = x2 - (dx / len) * shrink; endY = y2 - (dy / len) * shrink;
  }
  const { cx, cy } = bezierControl(x1, y1, endX, endY, opts.bend ?? 0.1);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, endX, endY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;

  if (arrow) {
    // стрелка по направлению касательной в конце
    const tx = endX - cx, ty = endY - cy;
    const len = Math.hypot(tx, ty) || 1;
    const ux = tx / len, uy = ty / len;
    const size = Math.max(4, 5.5 * widthScale) * (highlighted ? 1.3 : 1);
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX - ux * size - uy * size * 0.55, endY - uy * size + ux * size * 0.55);
    ctx.lineTo(endX - ux * size + uy * size * 0.55, endY - uy * size - ux * size * 0.55);
    ctx.closePath();
    ctx.fillStyle = style.color;
    ctx.fill();
  }
  ctx.restore();
  return { cx, cy };
}

/* Подпись типа связи вдоль кривой (для активных/выбранных связей). */
export function drawEdgeLabel(ctx, edge, opts) {
  const { x1, y1, x2, y2, style, text, alpha = 1 } = opts;
  if (!text) return;
  const bend = opts.bend ?? 0.1;
  const { cx, cy } = bezierControl(x1, y1, x2, y2, bend);
  const mx = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
  const my = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '10.5px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 10;
  ctx.fillStyle = 'rgba(5,10,13,0.82)';
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(mx - w / 2, my - 9, w, 16, 5); ctx.fill(); }
  else ctx.fillRect(mx - w / 2, my - 9, w, 16);
  ctx.fillStyle = style.color;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, mx, my);
  ctx.restore();
}

/* Пучок (магистраль) в обзорном режиме: дуга с «волокнами» и ганглием. */
export function drawTrunkBundle(ctx, bundle, opts) {
  const { cx, cy, color, alpha = 1, active = false, hovered = false } = opts;
  const { angleStart, angleEnd, radius, title, nodeCount, branchCount } = bundle;
  if (angleEnd <= angleStart) return;
  ctx.save();
  ctx.globalAlpha = alpha * (active ? 1 : 0.92);
  const mid = (angleStart + angleEnd) / 2;
  const gx = cx + Math.cos(mid) * radius, gy = cy + Math.sin(mid) * radius;

  // Волокна пучка: три параллельные дуги
  for (let i = -1; i <= 1; i++) {
    const rr = radius + i * 7;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, angleStart, angleEnd);
    ctx.strokeStyle = color;
    ctx.lineWidth = i === 0 ? (active || hovered ? 5 : 3.4) : 1.4;
    ctx.globalAlpha = alpha * (i === 0 ? 0.9 : 0.4);
    ctx.stroke();
  }
  // Свечение активного пучка
  if (active || hovered) {
    ctx.globalAlpha = alpha * 0.5;
    ctx.beginPath(); ctx.arc(cx, cy, radius, angleStart, angleEnd);
    ctx.strokeStyle = color; ctx.lineWidth = 12; ctx.filter = 'blur(6px)';
    ctx.stroke(); ctx.filter = 'none';
  }
  ctx.globalAlpha = alpha;

  // Ганглий — круг с числом узлов
  ctx.beginPath(); ctx.arc(gx, gy, 20, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(6,12,16,0.92)'; ctx.fill();
  ctx.lineWidth = 2.2; ctx.strokeStyle = color; ctx.stroke();
  ctx.fillStyle = '#e6f1ea'; ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(nodeCount), gx, gy + 0.5);

  // Подпись: заголовок магистрали радиально снаружи ганглия + счётчик ветвей
  const lr = radius + 46;
  const lx = cx + Math.cos(mid) * lr, ly = cy + Math.sin(mid) * lr;
  ctx.translate(lx, ly);
  let rot = mid;
  const flip = Math.cos(mid) < 0;
  if (flip) rot = mid + Math.PI;
  ctx.rotate(rot);
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = active ? '#ffffff' : '#d7e6df';
  ctx.fillText(title, 0, -8);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(150,170,165,0.9)';
  ctx.fillText(`${branchCount} ветв. · ${nodeCount} узлов`, 0, 9);
  ctx.restore();
  return { x: gx, y: gy, labelX: lx, labelY: ly };
}

/* Ветвь внутри раскрытой магистрали: волокно-дуга с подписью. */
export function drawBranchArc(ctx, branch, opts) {
  const { cx, cy, color, alpha = 1, active = false, hovered = false } = opts;
  const { angleStart, angleEnd, radius, title, nodeCount } = branch;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (!title) {
    // только волокно без подписи
    ctx.beginPath();
    ctx.arc(cx, cy, radius, angleStart, angleEnd);
    ctx.strokeStyle = color;
    ctx.lineWidth = active ? 3.6 : 1.6;
    ctx.globalAlpha = alpha * (active ? 0.95 : 0.42);
    ctx.stroke();
    ctx.restore();
    return;
  }
  // волокно
  ctx.beginPath();
  ctx.arc(cx, cy, radius, angleStart, angleEnd);
  ctx.strokeStyle = color;
  ctx.lineWidth = active ? 3.6 : 1.8;
  ctx.globalAlpha = alpha * (active ? 0.95 : 0.5);
  ctx.stroke();
  if (active || hovered) {
    ctx.beginPath(); ctx.arc(cx, cy, radius, angleStart, angleEnd);
    ctx.globalAlpha = alpha * 0.4; ctx.strokeStyle = color; ctx.lineWidth = 10;
    ctx.filter = 'blur(5px)'; ctx.stroke(); ctx.filter = 'none';
  }
  // подпись вдоль дуги (по касательной, в середине)
  const mid = (angleStart + angleEnd) / 2;
  const lx = cx + Math.cos(mid) * (radius + 13), ly = cy + Math.sin(mid) * (radius + 13);
  ctx.globalAlpha = alpha * (active ? 1 : 0.85);
  ctx.translate(lx, ly);
  let rot = mid + Math.PI / 2;
  if (mid > Math.PI / 2 && mid < Math.PI * 1.5) rot = mid - Math.PI / 2;
  ctx.rotate(rot);
  ctx.font = `${active ? '600 ' : ''}11.5px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillStyle = active ? '#ffffff' : '#c9d8d2';
  const maxW = Math.max(70, Math.abs(branch.angleEnd - branch.angleStart) * radius);
  let label = title;
  if (ctx.measureText(label).width > maxW && maxW > 30) {
    while (label.length > 4 && ctx.measureText(label + '…').width > maxW) label = label.slice(0, -1);
    label += '…';
  }
  ctx.fillText(label, 0, -2);
  ctx.restore();
}
