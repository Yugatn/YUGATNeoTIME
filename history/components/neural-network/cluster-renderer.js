/* Отрисовка кластеров узлов (при отдалении) и скоплений-пучков. */

export function drawCluster(ctx, cluster, opts) {
  const { color = '#34d399', alpha = 1, hovered = false } = opts;
  const { x, y, radius, count } = cluster;
  ctx.save();
  ctx.globalAlpha = alpha;
  // ореол
  const g = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius * 1.5);
  g.addColorStop(0, hexToRgba(color, 0.35));
  g.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, radius * 1.5, 0, Math.PI * 2); ctx.fill();

  ctx.beginPath(); ctx.arc(x, y, radius * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(8,16,20,0.9)'; ctx.fill();
  ctx.lineWidth = hovered ? 2.4 : 1.6;
  ctx.strokeStyle = color; ctx.stroke();
  ctx.fillStyle = '#e6f1ea';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(count), x, y + 0.5);
  ctx.font = '10.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(160,175,170,0.95)';
  ctx.fillText('узлов · приблизьте', x, y + radius * 0.62 + 12);
  ctx.restore();
}

export function hexToRgba(hex, a) {
  if (!hex || hex[0] !== '#') return `rgba(52,211,153,${a})`;
  const h = hex.length === 4 ? '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3] : hex;
  const n = parseInt(h.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
