// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

/* ============================================================================
   GoogleChart — Gráficas Canvas 2D (serie única + multi-serie) + Sparklines
   ----------------------------------------------------------------------------
   Sin librerías externas. Soporta:
   - devicePixelRatio y temas claro/oscuro/AMOLED
   - Tooltip interactivo al pasar el ratón (precio + fecha dd-mm-aaaa)
   - Punto final "hoy en vivo" resaltado
   - Línea opcional de precio objetivo
   ========================================================================== */
const GoogleChart = (() => {
  'use strict';

  function colors() {
    const cs = getComputedStyle(document.documentElement);
    const get = (v, fb) => (cs.getPropertyValue(v) || '').trim() || fb;
    return {
      fg: get('--fg', '#0d1620'),
      fg2: get('--fg2', '#55677a'),
      fg3: get('--fg3', '#8697a8'),
      line: get('--line', '#e1e7ee'),
      surface: get('--surface', '#ffffff'),
      brand: get('--brand', '#0b62d6'),
      ok: get('--ok', '#00875a'),
      warn: get('--warn', '#b26a00'),
    };
  }

  function setupCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.round(rect.width || Number(canvas.dataset.w) || 320);
    const h = Math.round(rect.height || Number(canvas.dataset.h) || 180);
    if (w <= 0 || h <= 0) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function draw(canvas, opts = {}) {
    if (!canvas) return;
    canvas._gcOpts = opts;
    const setup = setupCanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;
    const c = colors();

    const series = (opts.series || []).filter(s => s.data && s.data.length);
    ctx.clearRect(0, 0, w, h);
    if (!series.length) {
      ctx.fillStyle = c.fg3;
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Sin datos históricos suficientes', w / 2, h / 2);
      return;
    }

    const pad = { t: 14, r: 14, b: 24, l: 48 };
    const pw = Math.max(40, w - pad.l - pad.r);
    const ph = Math.max(40, h - pad.t - pad.b);

    const allPrices = series.flatMap(s => s.data.map(d => d.price));
    if (opts.targetPrice != null && isFinite(opts.targetPrice)) allPrices.push(opts.targetPrice);
    let minP = Math.min(...allPrices);
    let maxP = Math.max(...allPrices);
    const span = Math.max(0.01, maxP - minP);
    minP -= span * 0.14;
    maxP += span * 0.14;

    const maxLen = Math.max(...series.map(s => s.data.length));
    const xAt = (i, len) => pad.l + (len <= 1 ? pw / 2 : (i / (len - 1)) * pw);
    const yAt = (v) => pad.t + ph - ((v - minP) / (maxP - minP)) * ph;

    /* Rejilla y eje Y */
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1;
    ctx.fillStyle = c.fg3;
    ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 3; i++) {
      const val = minP + ((maxP - minP) * i) / 3;
      const y = yAt(val);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillText(val.toFixed(3).replace('.', ','), pad.l - 6, y);
    }

    /* Etiquetas eje X (máx 4) */
    const baseData = series[0].data;
    const xCount = Math.min(4, baseData.length);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let k = 0; k < xCount; k++) {
      const idx = xCount === 1 ? 0 : Math.round((k * (baseData.length - 1)) / (xCount - 1));
      const d = baseData[idx];
      const lbl = String(d.date || '').slice(0, 5);
      ctx.fillText(lbl, xAt(idx, baseData.length), h - pad.b + 6);
    }

    /* Línea de precio objetivo */
    if (opts.targetPrice != null && isFinite(opts.targetPrice)) {
      const ty = yAt(opts.targetPrice);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = c.ok;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(pad.l, ty); ctx.lineTo(w - pad.r, ty); ctx.stroke();
      ctx.restore();
    }

    /* Dibujo de series */
    const hitPoints = [];
    series.forEach((s, si) => {
      const col = s.color || c.brand;
      const pts = s.data.map((d, i) => ({ x: xAt(i, s.data.length), y: yAt(d.price), d, label: s.label || '' }));

      if (series.length === 1) {
        const grad = ctx.createLinearGradient(0, pad.t, 0, h - pad.b);
        grad.addColorStop(0, col + '33');
        grad.addColorStop(1, col + '00');
        ctx.fillStyle = grad;
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.lineTo(pts[pts.length - 1].x, h - pad.b);
        ctx.lineTo(pts[0].x, h - pad.b);
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      pts.forEach((p, i) => {
        const isLive = !!p.d.live;
        if (isLive || pts.length <= 21) {
          ctx.fillStyle = isLive ? c.ok : col;
          ctx.beginPath();
          ctx.arc(p.x, p.y, isLive ? 4.2 : 2.3, 0, Math.PI * 2);
          ctx.fill();
          if (isLive) {
            ctx.strokeStyle = c.surface;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
        hitPoints.push({ ...p, color: col, seriesIdx: si });
      });
    });

    canvas._gcPoints = hitPoints;
    bindHover(canvas);
  }

  function bindHover(canvas) {
    if (canvas._gcBound) return;
    canvas._gcBound = true;
    const parent = canvas.parentElement;
    if (!parent) return;
    if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';

    let tip = parent.querySelector('.gc-tip');
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'gc-tip';
      tip.hidden = true;
      parent.appendChild(tip);
    }

    canvas.addEventListener('mousemove', (e) => {
      const pts = canvas._gcPoints;
      if (!pts || !pts.length) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let best = null, bestD = 18;
      for (const p of pts) {
        const dist = Math.hypot(p.x - mx, p.y - my);
        if (dist < bestD) { bestD = dist; best = p; }
      }
      if (!best) { tip.hidden = true; return; }
      tip.hidden = false;
      tip.innerHTML = `<b>${best.d.price.toFixed(3).replace('.', ',')} €/L</b>` +
        `<small>${best.label ? best.label + ' · ' : ''}${best.d.date || ''}${best.d.live ? ' (hoy en vivo)' : ''}</small>`;
      const left = Math.min(rect.width - 125, Math.max(8, best.x - 45));
      const top = Math.max(6, best.y - 44);
      tip.style.left = left + 'px';
      tip.style.top = top + 'px';
    });

    canvas.addEventListener('mouseleave', () => { tip.hidden = true; });
  }

  function spark(data, color = '#0b62d6', w = 78, h = 24) {
    if (!data || data.length < 2) return '';
    const vals = data.map(d => d.price);
    const min = Math.min(...vals), max = Math.max(...vals);
    const span = Math.max(0.002, max - min);
    const pts = vals.map((v, i) => {
      const x = (i / (vals.length - 1)) * (w - 4) + 2;
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" class="gc-spark" aria-hidden="true">
      <polyline fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/>
    </svg>`;
  }

  function redrawAll() {
    document.querySelectorAll('canvas').forEach(cv => {
      if (cv._gcOpts && cv.isConnected) draw(cv, cv._gcOpts);
    });
  }

  return { draw, spark, redrawAll };
})();
