/* Отрисовка узлов на canvas. Рендерер не знает исторических данных: он получает
 * узел, позицию и визуальный статус и рисует форму по типу. */

const TYPE_SHAPES = {
  person: 'diamond',
  civilization: 'square',
  discovery: 'hex',
  technology: 'hex',
  document: 'rect',
  scientific_process: 'ring',
  historical_event: 'circle',
  artifact: 'diamond',
  concept: 'circle',
  institution: 'square',
};

export function shapeOf(node) { return TYPE_SHAPES[node.type] || 'circle'; }

function pathShape(ctx, shape, r) {
  ctx.beginPath();
  if (shape === 'diamond') {
    ctx.moveTo(0, -r * 1.25); ctx.lineTo(r * 1.25, 0); ctx.lineTo(0, r * 1.25); ctx.lineTo(-r * 1.25, 0); ctx.closePath();
  } else if (shape === 'square') {
    const s = r * 0.86; ctx.roundRect ? ctx.roundRect(-s, -s, s * 2, s * 2, r * 0.35) : ctx.rect(-s, -s, s * 2, s * 2);
  } else if (shape === 'hex') {
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + i * Math.PI / 3;
      const x = Math.cos(a) * r * 1.14, y = Math.sin(a) * r * 1.14;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  } else if (shape === 'rect') {
    const w = r * 1.35, h = r * 0.95;
    ctx.roundRect ? ctx.roundRect(-w / 2, -h / 2, w, h, r * 0.25) : ctx.rect(-w / 2, -h / 2, w, h);
  } else {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  }
}

/* status: { alpha, color, selected, hovered, focus, dimmed, showLabel, label, sublabel, scale, conflicted } */
export function drawNode(ctx, x, y, r, node, status, scale) {
  const shape = shapeOf(node);
  const alpha = status.alpha ?? 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  // Свечение выбранного / фокусного узла
  if (status.selected || status.focus) {
    const glowR = r * 2.6;
    const g = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, glowR);
    g.addColorStop(0, status.selected ? 'rgba(255,255,255,0.28)' : 'rgba(52,211,153,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, glowR, 0, Math.PI * 2); ctx.fill();
  }

  // Заливка
  pathShape(ctx, shape, r);
  ctx.fillStyle = status.fill || '#132029';
  ctx.fill();

  // Обводка: цвет магистрали / выбранный — белый; спорные — пунктир
  if (status.conflicted || status.residual) ctx.setLineDash([2.5, 2.5]);
  else if (status.notTested) ctx.setLineDash([1.5, 3]);
  ctx.lineWidth = status.selected ? 2.4 : status.focus ? 2 : 1.4;
  ctx.strokeStyle = status.selected ? '#ffffff' : status.color || '#34d399';
  ctx.stroke();
  ctx.setLineDash([]);

  // Внутренняя точка «ядра» для крупных масштабов
  if (scale >= 0.9 && r >= 5) {
    ctx.beginPath(); ctx.arc(0, 0, Math.max(1.6, r * 0.28), 0, Math.PI * 2);
    ctx.fillStyle = status.selected ? '#ffffff' : status.color || '#34d399';
    ctx.globalAlpha = alpha * 0.9;
    ctx.fill();
  }
  ctx.restore();

  // Подпись (в экранных координатах — текст не масштабируется)
  if (status.showLabel && status.label) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha + 0.15);
    ctx.font = `${status.selected ? '600 ' : ''}${status.labelSize || 12}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(5,8,11,0.85)'; ctx.lineJoin = 'round';
    ctx.fillStyle = status.selected ? '#ffffff' : status.labelColor || '#d7e6df';
    drawWrappedLabel(ctx, status.label, x, y + r + 6, status.labelWrap || 118, status.labelSize || 11.5, true);
    if (status.sublabel) {
      ctx.font = '10.5px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(160,175,170,0.9)';
      ctx.fillText(status.sublabel, x, y + r + 5 + (status.labelLines || 1) * (status.labelSize || 12) * 1.18);
    }
    ctx.restore();
  }
}

function drawWrappedLabel(ctx, text, cx, top, maxWidth, size, outline = false) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
    else line = test;
    if (lines.length >= 2) break;
  }
  if (line && lines.length < 3) lines.push(line);
  let truncated = false;
  if (lines.length > 2) { lines.length = 2; truncated = true; }
  if (truncated) {
    let last = lines[1];
    while (ctx.measureText(last + '…').width > maxWidth && last.length > 3) last = last.slice(0, -1);
    lines[1] = last + '…';
  }
  const lh = size * 1.18;
  lines.forEach((l, i) => {
    if (outline) ctx.strokeText(l, cx, top + i * lh);
    ctx.fillText(l, cx, top + i * lh);
  });
  return lines.length;
}
