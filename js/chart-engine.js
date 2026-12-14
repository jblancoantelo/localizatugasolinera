// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

function drawPriceChart(canvas, data) {
  renderPriceChart(canvas, data, { compact: false });
}

// Renderer único para las dos gráficas (panel de detalle y popup del mapa).
// `compact` solo cambia márgenes, rejilla, tamaños de fuente y separación de
// las etiquetas; línea, puntos, extremos, hover y tooltip son los mismos.
function renderPriceChart(canvas, data, opts) {
  const compact = !!(opts && opts.compact);
  canvas._chartHoverKey = '';
  canvas._chartData = data;
  canvas._chartCompact = compact;
  // El repintado del hover pasa por la función pública de cada vista para que
  // siga siendo sustituible en los tests (window.drawPriceChart /
  // window.drawPopupPriceChart).
  canvas._chartRedraw = () => {
    if (compact) window.drawPopupPriceChart(canvas, canvas._chartData);
    else window.drawPriceChart(canvas, canvas._chartData);
  };

  const { ctx, W, H } = chartSetupCanvas(canvas);
  const PAD = compact
    ? { top: 14, right: 14, bottom: 18, left: 38 }
    : { top: 24, right: 24, bottom: 22, left: 56 };
  const plotW = Math.max(1, W - PAD.left - PAD.right);
  const plotH = Math.max(1, H - PAD.top - PAD.bottom);

  if (!compact && data.length < 2) {
    ctx.fillStyle = '#999';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Datos insuficientes para mostrar histórico', W / 2, H / 2);
    canvas._chartPoints = [];
    attachChartHover(canvas);
    return;
  }

  const { minP, maxP } = chartScale(data, 0.1);
  const xPos = i => PAD.left + (i / Math.max(1, data.length - 1)) * plotW;
  const yPos = p => PAD.top + plotH - ((p - minP) / (maxP - minP)) * plotH;

  const indices = chartIndices(data, compact ? 6 : 8);
  chartAxes(ctx, W, H, PAD, plotW, plotH, minP, maxP, compact ? 3 : 4,
    { indices, data, dataLen: data.length, count: indices.length },
    compact ? { priceFont: '9px system-ui, sans-serif', dateFont: '8px system-ui, sans-serif', priceOffset: 8, dateOffset: 3 } : null);

  ctx.strokeStyle = '#1a73e8';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  data.forEach((d, i) => {
    const x = xPos(i); const y = yPos(d.price);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  const { minD, maxD } = chartMinMax(data);
  const points = data.map((d, i) => ({
    x: xPos(i), y: yPos(d.price), price: d.price, date: d.date
  }));
  canvas._chartPoints = points;

  const plainFont = compact ? '8px system-ui, sans-serif' : '9px system-ui, sans-serif';
  const extremeFont = compact ? 'bold 9px system-ui, sans-serif' : 'bold 10px system-ui, sans-serif';
  const plainGap = compact ? 5 : 6;
  const extremeGap = compact ? 4 : 5;

  data.forEach((d, i) => {
    const x = points[i].x;
    const y = points[i].y;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    if (d === maxD && maxD !== minD) ctx.fillStyle = '#c62828';
    else if (d === minD) ctx.fillStyle = '#2e7d32';
    else ctx.fillStyle = '#1a73e8';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();

    const price = d.price.toFixed(3).replace('.', ',');
    if (d === minD) {
      ctx.fillStyle = '#2e7d32';
      ctx.font = extremeFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(price + '▼', x, y - extremeGap);
    } else if (d === maxD) {
      ctx.fillStyle = '#c62828';
      ctx.font = extremeFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('▲' + price, x, y + extremeGap);
    } else {
      ctx.fillStyle = '#555';
      ctx.font = plainFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(price, x, y - plainGap);
    }
  });

  attachChartHover(canvas);
}

function attachChartHover(canvas) {
  if (canvas._chartTooltipAttached) return;
  canvas._chartTooltipAttached = true;
  canvas.addEventListener('mousemove', onChartHover);
  canvas.addEventListener('mouseleave', onChartLeave);
  attachChartTouch(canvas);
}

// En pantallas táctiles no hay mousemove: el dedo sobre la gráfica enseña el
// tooltip igual que el ratón y se borra al soltar.
function attachChartTouch(canvas) {
  if (canvas._chartTouchAttached) return;
  canvas._chartTouchAttached = true;
  const toHover = e => {
    const t = e.touches && e.touches[0];
    if (!t) return;
    onChartHover({ target: canvas, clientX: t.clientX, clientY: t.clientY });
  };
  canvas.addEventListener('touchstart', toHover, { passive: true });
  canvas.addEventListener('touchmove', toHover, { passive: true });
  canvas.addEventListener('touchend', () => onChartLeave({ target: canvas }), { passive: true });
  canvas.addEventListener('touchcancel', () => onChartLeave({ target: canvas }), { passive: true });
}

function onChartHover(e) {
  const canvas = e.target;
  const rect = canvas.getBoundingClientRect();
  const nearest = chartNearestPoint(canvas._chartPoints, e.clientX - rect.left, e.clientY - rect.top, 12);
  const key = chartHoverKey(nearest);
  if (key === (canvas._chartHoverKey || '')) return;

  if (canvas._chartRedraw) canvas._chartRedraw();
  canvas._chartHoverKey = key;
  if (nearest) drawTooltip(canvas, nearest);
}

function onChartLeave(e) {
  const canvas = e.target;
  // Sin tooltip visible no hay nada que borrar: no repintar por gusto.
  if (!canvas._chartData || !canvas._chartHoverKey) return;
  if (canvas._chartRedraw) canvas._chartRedraw();
}

function drawTooltip(canvas, point) {
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();

  const parts = String(point.date).split('-');
  const dateLabel = parts.length === 3 ? parts[2] + '-' + parts[1] + '-' + parts[0] : point.date;
  const priceLabel = point.price.toFixed(3).replace('.', ',') + ' €';
  ctx.font = 'bold 11px system-ui, sans-serif';
  const pm = ctx.measureText(priceLabel);
  ctx.font = '10px system-ui, sans-serif';
  const dm = ctx.measureText(dateLabel);
  const pw = pm.width, dw = dm.width;
  const tw = Math.max(pw, dw);
  const lh = 16;
  const pad = 6;
  const bw = tw + pad * 2;
  const bh = lh * 2 + pad * 2;
  let bx = point.x - bw / 2;
  let by = point.y - bh - 10;
  if (bx < 2) bx = 2;
  if (bx + bw > rect.width - 2) bx = rect.width - bw - 2;
  if (by < 2) by = point.y + 10;

  ctx.fillStyle = 'rgba(0,0,0,0.8)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 4);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(priceLabel, bx + bw / 2, by + pad + lh / 2);
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillText(dateLabel, bx + bw / 2, by + pad + lh + lh / 2);
}
