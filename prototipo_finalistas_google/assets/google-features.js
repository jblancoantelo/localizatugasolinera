// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

/* ============================================================================
   GoogleFeatures — Componentes compartidos de paridad total con la app real
   ----------------------------------------------------------------------------
   - stationDetail(): ficha completa + histórico 7-180d + hoy en vivo + objetivo
   - compareFavsView(): comparador de favoritas por litros (js/compare.js)
   - iaPanel(): General + 7 proveedores, markdown, editar, cancelar, historial
   - configPanel(): acordeón colapsable con las 7 tarjetas reales de Config
   ========================================================================== */
const GoogleFeatures = (() => {
  'use strict';

  const D = GoogleData;
  const C = GoogleCore;
  const S = C.state;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* === 1. Markdown seguro para Chat IA (renderAiMarkdown) =============== */
  function renderAiMarkdown(raw) {
    let s = esc(raw || '');
    s = s.replace(/```([\s\S]*?)```/g, (_, code) => `<pre class="ia-md-pre"><code>${code.trim()}</code></pre>`);
    s = s.replace(/`([^`\n]+)`/g, '<code class="ia-md-code">$1</code>');
    s = s.replace(/^#### (.+)$/gm, '<h4 class="ia-md-h4">$1</h4>');
    s = s.replace(/^### (.+)$/gm, '<h3 class="ia-md-h3">$1</h3>');
    s = s.replace(/^## (.+)$/gm, '<h2 class="ia-md-h2">$1</h2>');
    s = s.replace(/^# (.+)$/gm, '<h1 class="ia-md-h1">$1</h1>');
    s = s.replace(/^&gt; (.+)$/gm, '<blockquote class="ia-md-quote">$1</blockquote>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s.,;:!?)]|$)/g, '$1<em>$2</em>');
    s = s.replace(/^- (.+)$/gm, '<li>$1</li>');
    s = s.replace(/(<li>.*<\/li>\n?)+/g, m => `<ul>${m}</ul>`);
    s = s.replace(/\n\n+/g, '</p><p>').replace(/\n/g, '<br>');
    return `<p>${s}</p>`;
  }

  /* === 2. Ficha de estación + Histórico (7–180d, hoy en vivo, tooltip) == */
  function stationDetail(host, st, opts = {}) {
    if (!st) return null;
    const avail = D.stationFuels(st);
    let detFuel = D.resolveFuelKey(st, opts.fuel || S.fuel) || (avail[0] && avail[0].id) || 'Gasóleo A';
    let detDays = opts.days || D.HISTORY_DAYS_DEFAULT;
    let tab = opts.tab || 'info';

    const meta = D.brandMeta(st.brand);
    const km = D.kmFromUser(st);
    const bw = D.buyingWindow(st, detFuel);
    const target = S.targetAlerts[st.id] || '';

    function paint() {
      const price = C.priceOf(st, detFuel);
      const rawP = D.rawPrice(st, detFuel);
      const res = D.seriesWithMeta(st, detFuel, detDays);
      const stStats = D.seriesStats(res.points);

      host.innerHTML = `
        <div class="gf-det">
          <div class="gf-det-head">
            <span class="brandlogo lg" style="background:${meta.color};color:${meta.ink}">${esc(st.brand.slice(0, 2))}</span>
            <div class="gf-det-title">
              <h3>${esc(st.name)}</h3>
              <p>${esc(st.address)} · ${esc(st.city)} (${esc(st.province)})</p>
              <div class="gf-det-tags">
                <span class="badge">IDEESS ${esc(st.id)}</span>
                <span class="badge">${D.dist(km)} · ${D.driveMin(km)} min</span>
                <span class="badge">${st.schedule === '24h' ? 'Abierta 24 h' : esc(st.schedule)}</span>
                ${bw.label ? `<span class="badge ${bw.state === 'buy' ? 'ok' : 'warn'}" title="${esc(bw.hint)}">${bw.label}</span>` : ''}
              </div>
            </div>
          </div>

          <div class="gf-det-pricebox">
            <div>
              <div class="gf-det-plabel">${esc(detFuel)}${meta.discount ? ` (dto. −${meta.discount} ¢)` : ''}</div>
              <div class="gf-det-pval">${price != null ? price.toFixed(3).replace('.', ',') + ' €/L' : '—'}</div>
              ${meta.discount && rawP != null ? `<div class="gf-det-praw">Oficial ${rawP.toFixed(3).replace('.', ',')} €/L</div>` : ''}
            </div>
            <div class="gf-det-acts">
              <button type="button" class="btn sm ${st.fav ? 'primary' : 'soft'}" data-det-act="fav">${st.fav ? '★ Favorita' : '☆ Favorita'}</button>
              <button type="button" class="btn sm soft" data-det-act="compare">${S.compare.includes(st.id) ? '✓ Comparando' : '⚖️ Comparar'}</button>
              <button type="button" class="btn sm soft" data-det-act="route">🧭 Conducir</button>
            </div>
          </div>

          <div class="segmented gf-det-tabs" role="tablist">
            <button type="button" class="${tab === 'info' ? 'on' : ''}" data-det-tab="info">Información</button>
            <button type="button" class="${tab === 'history' ? 'on' : ''}" data-det-tab="history">Histórico (${detDays} d)</button>
          </div>

          ${tab === 'info' ? `
            <div class="gf-det-info">
              <h4>Combustibles disponibles (${avail.length})</h4>
              <div class="gf-fuels-grid">
                ${avail.map(f => {
                  const fp = C.priceOf(st, f.id);
                  return `<button type="button" class="gf-fuel-pill ${f.id === detFuel ? 'on' : ''}" data-det-fuel="${esc(f.id)}">
                    <span>${esc(f.id)}</span>
                    <b>${fp != null ? fp.toFixed(3).replace('.', ',') + ' €' : '—'}</b>
                  </button>`;
                }).join('')}
              </div>
              <div class="gf-target-box">
                <label>
                  <span>🎯 Precio objetivo de aviso (€/L):</span>
                  <input type="number" step="0.005" min="0.5" max="3" placeholder="${price ? (price - 0.03).toFixed(3) : '1.350'}" value="${esc(target)}" data-det-target>
                </label>
                <button type="button" class="btn sm soft" data-det-act="save-target">🔔 Guardar aviso</button>
              </div>
              <div class="gf-det-meta">
                <span>Actualizado: ${D.since(st.updatedMin)}</span>
                <span>Valoración: ★ ${C.fmt1(st.rating)} (${st.reviews} reseñas)</span>
                <span>Servicios: ${st.services.join(', ')}</span>
              </div>
            </div>
          ` : `
            <div class="gf-det-hist">
              <div class="gf-hist-bar">
                <select data-det-sel="fuel" aria-label="Combustible del histórico">
                  ${avail.map(f => `<option value="${esc(f.id)}" ${f.id === detFuel ? 'selected' : ''}>${esc(f.id)}</option>`).join('')}
                </select>
                <select data-det-sel="days" aria-label="Días del histórico">
                  ${D.HISTORY_DAYS_OPTIONS.map(d => `<option value="${d}" ${d === detDays ? 'selected' : ''}>${d} días</option>`).join('')}
                </select>
              </div>
              <div class="gf-chartbox"><canvas class="gf-det-canvas" data-h="195"></canvas></div>
              <div id="chartMeta" class="gf-chart-meta">${res.validDays} de ${res.totalDays} días con datos · último punto hoy en vivo (${price != null ? price.toFixed(3).replace('.', ',') + ' €/L' : '—'})</div>
              ${stStats ? `
                <div class="gf-hist-stats">
                  <div><span>Mínimo</span><b>${C.fmtL(stStats.min)}</b><small>${stStats.minDate}</small></div>
                  <div><span>Media</span><b>${C.fmtL(stStats.avg)}</b><small>${stStats.days} días</small></div>
                  <div><span>Máximo</span><b>${C.fmtL(stStats.max)}</b><small>${stStats.maxDate}</small></div>
                  <div><span>Variación</span><b>${C.cents(stStats.diff)}</b><small>${D.pct(stStats.diffPct)}</small></div>
                </div>
              ` : ''}
            </div>
          `}
        </div>`;

      if (tab === 'history') {
        requestAnimationFrame(() => redrawChart());
      }
    }

    function redrawChart() {
      const cv = $('.gf-det-canvas', host);
      if (!cv || !cv.isConnected) return;
      const res = D.seriesWithMeta(st, detFuel, detDays);
      const tVal = parseFloat(S.targetAlerts[st.id]);
      GoogleChart.draw(cv, {
        series: [{ label: detFuel, color: '#0b62d6', data: res.points }],
        targetPrice: isFinite(tVal) ? tVal : null,
      });
    }

    host.onclick = (e) => {
      const tBtn = e.target.closest('[data-det-tab]');
      if (tBtn) { tab = tBtn.dataset.detTab; paint(); return; }

      const fBtn = e.target.closest('[data-det-fuel]');
      if (fBtn) { detFuel = fBtn.dataset.detFuel; paint(); return; }

      const act = e.target.closest('[data-det-act]');
      if (act) {
        const k = act.dataset.detAct;
        if (k === 'save-target') {
          const inp = $('[data-det-target]', host);
          const v = parseFloat(inp && inp.value);
          if (isFinite(v) && v > 0) {
            S.targetAlerts[st.id] = v.toFixed(3);
            C.save();
            opts.onToast?.(`Aviso guardado: te notificaremos si baja de ${v.toFixed(3).replace('.', ',')} €/L`);
          }
          return;
        }
        if (opts.onAction?.(k, st)) paint();
      }
    };

    host.onchange = (e) => {
      const sel = e.target.closest('[data-det-sel]');
      if (!sel) return;
      if (sel.dataset.detSel === 'fuel') detFuel = sel.value;
      if (sel.dataset.detSel === 'days') detDays = Number(sel.value) || 14;
      paint();
    };

    paint();
    return { redraw: redrawChart, setTab(t) { tab = t; paint(); } };
  }

  /* === 3. Comparador de Favoritas por Litros (paridad js/compare.js) === */
  function compareFavsView(host, opts = {}) {
    function paint() {
      const data = C.compareFavs();
      const filterDesc = !S.fuel
        ? 'Sin filtro: usa el primer combustible disponible en cada estación.'
        : D.FUEL_GROUPS[S.fuel]
          ? `Filtro: ${S.fuel} (primer combustible del grupo disponible en cada estación).`
          : `Filtro: ${S.fuel}.`;

      host.innerHTML = `
        <div class="gf-cmp-favs">
          <div class="gf-cmp-controls">
            <label class="gf-ctrl">
              <span>Litros</span>
              <input type="number" min="1" max="1000" step="1" data-cmp-liters value="${data.liters}">
            </label>
            <div class="gf-ctrl">
              <span>Favoritas</span>
              <div class="stepper">
                <button type="button" data-cmp-step="-1" ${data.totalFavs < 2 || data.count <= 1 ? 'disabled' : ''}>−</button>
                <input type="number" min="1" max="${Math.max(1, data.totalFavs)}" data-cmp-count value="${data.totalFavs ? data.count : 0}" ${data.totalFavs === 0 ? 'disabled' : ''}>
                <button type="button" data-cmp-step="1" ${data.totalFavs < 2 || data.count >= data.totalFavs ? 'disabled' : ''}>+</button>
              </div>
              <small>${data.totalFavs ? `de ${data.totalFavs} favorita${data.totalFavs === 1 ? '' : 's'}` : 'sin favoritas'}</small>
            </div>
          </div>
          <div class="gf-cmp-fuelline">${esc(filterDesc)}</div>
          <div class="gf-cmp-list">
            ${!data.totalFavs ? `
              <div class="gf-empty-box">
                <div style="font-size:1.8rem">⭐</div>
                <b>Todavía no tienes gasolineras favoritas</b>
                <p>Marca estaciones con ☆ en el mapa o en la tabla para comparar cuánto cuesta repostar.</p>
              </div>
            ` : data.rows.map((row, idx) => {
              const cls = ['gf-cmp-card'];
              let diffTxt = 'Única con precio', diffCls = '';
              if (row.total === null) { cls.push('noprice'); diffTxt = 'Sin precio'; diffCls = 'none'; }
              else if (row.id === data.cheapestId) { cls.push('cheapest'); diffTxt = 'Más barata'; diffCls = 'cheapest'; }
              else if (row.pricedCount >= 2 && data.bestTotal > 0) {
                const diff = row.total - data.bestTotal;
                const pct = (diff / data.bestTotal) * 100;
                diffTxt = `+${C.fmtEur(diff)} · +${pct.toFixed(1).replace('.', ',')} %`;
                if (row.id === data.priciestId) { cls.push('priciest'); diffCls = 'priciest'; }
              }
              return `<div class="${cls.join(' ')}" data-cmp-open="${row.id}">
                <div class="gf-cmp-rank">${idx + 1}</div>
                <div class="gf-cmp-main">
                  <div class="gf-cmp-name">${esc(row.st.name)}</div>
                  <div class="gf-cmp-sub">${row.st.province !== S.province ? esc(row.st.province) + ' · ' : ''}${esc(row.st.city)} · ${esc(row.st.address)}</div>
                  <div class="gf-cmp-pline">${row.price != null ? `${esc(row.fuelUsed)} · ${C.fmtL(row.price)}${row.dto ? ` <span class="badge ok">dto. −${row.dto} ¢/L</span>` : ''}` : `Sin precio para ${esc(S.fuel || 'combustible')}`}</div>
                </div>
                <div class="gf-cmp-total">
                  <strong>${row.total != null ? C.fmtEur(row.total) : '—'}</strong>
                  <div class="gf-cmp-diff ${diffCls}">${diffTxt}</div>
                </div>
              </div>`;
            }).join('')}
          </div>
          ${data.pricedCount >= 2 ? `
            <div class="gf-cmp-summary">
              Con <b>${data.liters} L</b> la más barata cuesta <b>${C.fmtEur(data.bestTotal)}</b> y la más cara <b>${C.fmtEur(data.worstTotal)}</b>: ahorras <b>${C.fmtEur(data.save)}</b> (${data.savePct.toFixed(1).replace('.', ',')} %).
            </div>
          ` : ''}
        </div>`;
    }

    host.oninput = (e) => {
      const lit = e.target.closest('[data-cmp-liters]');
      if (lit) {
        const v = parseFloat(lit.value);
        if (isFinite(v) && v >= 1) {
          S.compareLiters = Math.min(1000, v);
          C.save();
          paint();
          /* Restaurar cursor en el input tras repintar */
          const nextLit = $('[data-cmp-liters]', host);
          if (nextLit) { nextLit.focus(); try { nextLit.setSelectionRange(String(nextLit.value).length, String(nextLit.value).length); } catch (er) {} }
        }
        return;
      }
      const cnt = e.target.closest('[data-cmp-count]');
      if (cnt) {
        const v = parseInt(cnt.value, 10);
        if (isFinite(v) && v >= 1) {
          S.compareCount = Math.min(Math.max(1, D.favorites().length), v);
          C.save();
          paint();
        }
      }
    };

    host.onclick = (e) => {
      const step = e.target.closest('[data-cmp-step]');
      if (step) {
        const total = D.favorites().length;
        if (!total) return;
        const cur = Math.max(1, Math.min(total, parseInt(S.compareCount, 10) || 5));
        S.compareCount = Math.max(1, Math.min(total, cur + Number(step.dataset.cmpStep)));
        C.save();
        paint();
        return;
      }
      const card = e.target.closest('[data-cmp-open]');
      if (card) opts.onOpenStation?.(card.dataset.cmpOpen);
    };

    paint();
    return { refresh: paint };
  }

  /* === 4. Chat IA completo (General + 7 proveedores, Markdown, historial) */
  const PROVIDERS = [
    { id: 'general',    label: 'General',          models: [], defaultModel: null },
    { id: 'groq',       label: 'Groq',             models: ['allam-2-7b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'], defaultModel: 'qwen/qwen3.8-27b' },
    { id: 'mistral',    label: 'Mistral',          models: ['codestral-latest', 'ministral-8b-latest', 'mistral-medium-latest', 'mistral-small-latest', 'open-mistral-nemo'], defaultModel: 'open-mistral-nemo' },
    { id: 'openrouter', label: 'OpenRouter',       models: ['nvidia/nemotron-3-super-120b-a12b:free', 'nvidia/nemotron-3-ultra-550b-a55b:free'], defaultModel: 'nvidia/nemotron-3-ultra-550b-a55b:free' },
    { id: 'llm7',       label: 'LLM7.io',          models: ['codestral-latest', 'GLM-5.3-Flash', 'minimax-m2.7', 'mistral-Nemo-Instruct-2407'], defaultModel: 'codestral-latest', optionalKey: true },
    { id: 'nvidia',     label: 'NVIDIA',           models: ['moonshotai/kimi-k3', 'nvidia/nemotron-3-super-120b-a12b', 'nvidia/nemotron-3-ultra-550b-a55b', 'nvidia/nemotron-3.5-lightning-30b-a3b', 'z-ai/glm-5.3', 'z-ai/glm-5.3-flash'], defaultModel: 'nvidia/nemotron-3-ultra-550b-a55b', viaProxy: true },
    { id: 'google',     label: 'Google Gemini',    models: ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.7-flash', 'gemini-3.8-flash'], defaultModel: 'gemini-3.8-flash' },
    { id: 'chrome',     label: 'Chrome Built-in AI', models: [], defaultModel: 'Gemini Nano' },
  ];

  function iaPanel(host, opts = {}) {
    let active = 'general';
    let thinking = 0;
    let thinkingFor = null;
    let timers = [];

    function loadChat(pid) {
      try {
        const arr = JSON.parse(localStorage.getItem(C.CHAT_PREFIX + pid) || 'null');
        if (Array.isArray(arr) && arr.length) return arr;
      } catch (e) { /* noop */ }
      return [{
        role: 'assistant',
        raw: pid === 'general'
          ? `¡Hola! Soy el **Chat General**. Envío tu pregunta en paralelo a todos los proveedores visibles con los datos reales de **${S.province || 'España'}** (${C.scoped().length} estaciones).`
          : `Hola, soy **${PROVIDERS.find(p => p.id === pid)?.label || pid}**. Pregúntame sobre precios, histórico (7–180 días) o desvíos.`,
      }];
    }

    function saveChat(pid, msgs) {
      try {
        const clean = msgs.filter(m => m.role === 'user' || m.role === 'assistant').slice(-100);
        localStorage.setItem(C.CHAT_PREFIX + pid, JSON.stringify(clean));
      } catch (e) { /* noop */ }
    }

    const chats = {};
    PROVIDERS.forEach(p => { chats[p.id] = loadChat(p.id); });

    const isReady = (p) => {
      if (p.id === 'general') return true;
      if (p.id === 'llm7' || p.id === 'chrome') return true;
      if (p.id === 'nvidia') return !C.aiProxyUrlIssue(S.iaNvidiaProxy);
      return !!S.iaKeysLoaded;
    };

    function currentModel(p) {
      if (!p.models.length) return p.defaultModel || '';
      const saved = S.iaLastModels[p.id];
      return saved && p.models.includes(saved) ? saved : p.defaultModel;
    }

    function detectHistoryDays(q) {
      const m = q.match(/(\d+)\s*(d[ií]as|jornadas|semanas|meses|a[ñn]o)/i);
      if (m) {
        let n = parseInt(m[1], 10);
        if (/semana/i.test(m[2])) n *= 7;
        if (/mes/i.test(m[2])) n *= 30;
        if (/a[ñn]o/i.test(m[2])) n = 180;
        return Math.max(7, Math.min(180, n));
      }
      if (/historial|evoluci|tendencia|sube|baja|antes|ayer|m[ií]nimo/i.test(q)) return 14;
      return 0;
    }

    function buildAnswer(p, q) {
      const list = C.list().length ? C.list() : C.scoped();
      const fuel = S.fuel || 'Gasóleo A';
      const sorted = D.sortStations(list, 'price', 'asc', fuel);
      const cheap = sorted[0];
      const near = D.sortStations(list, 'distance', 'asc', fuel)[0];
      const st = D.stats(list, fuel);
      const histDays = detectHistoryDays(q);

      if (!isReady(p)) {
        const reason = p.id === 'nvidia'
          ? 'URL del Worker proxy sin subdominio de cuenta (Config → IA → Claves API).'
          : 'Sin API Key (Config → IA → Claves API, contraseña: demo).';
        return { role: 'error', raw: `❌ **${p.label}**: ${reason}`, ms: 220 };
      }

      const ms = 520 + (q.length * 37 + p.id.length * 91) % 950;
      const model = currentModel(p) || 'nativo';
      let md = '';
      if (!cheap || !st) {
        md = 'No hay estaciones con precio para el filtro actual. Prueba a seleccionar una provincia o cambiar el combustible.';
      } else if (histDays > 0) {
        const tr = D.seriesStats(D.series(cheap, fuel, histDays));
        md = `**Análisis histórico (${histDays} días · ${fuel})**\n\n- Estación más barata: **${cheap.name}** (${C.fmtL(C.priceOf(cheap, fuel))})\n- Tendencia: **${tr.diff < 0 ? 'a la baja' : 'al alza'}** (${C.cents(tr.diff)} · ${D.pct(tr.diffPct)})\n- Mínimo del periodo: **${C.fmtL(tr.min)}** el ${tr.minDate} · Máximo: **${C.fmtL(tr.max)}** el ${tr.maxDate}`;
      } else if (/compar|repsol|ballenoil|desv/i.test(q) && cheap && near) {
        const diff = (C.priceOf(near, fuel) - C.priceOf(cheap, fuel)) * 50;
        md = `Comparando **${cheap.name}** (${C.fmtL(C.priceOf(cheap, fuel))}) frente a **${near.name}** (${C.fmtL(C.priceOf(near, fuel))}):\n\n- Diferencia en 50 L: **${C.fmtEur(diff)}**\n- Distancia a la más barata: **${D.dist(D.kmFromUser(cheap))}**`;
      } else {
        md = `En **${S.province || 'tu zona'}** (${list.length} estaciones, ${C.fuelName(fuel)}):\n\n1. **${cheap.name}** — **${C.fmtL(C.priceOf(cheap, fuel))}** (${D.dist(D.kmFromUser(cheap))})\n2. Media provincial: **${C.fmtL(st.avg)}**\n3. Más cercana: **${near.name}** (${C.fmtL(C.priceOf(near, fuel))})`;
      }

      return {
        role: 'assistant',
        raw: md,
        meta: active === 'general' ? `${p.label} · ${model} · ${(ms / 1000).toFixed(1).replace('.', ',')} s` : `${model} · ${(ms / 1000).toFixed(1).replace('.', ',')} s`,
        ms,
        citeId: cheap ? cheap.id : null,
      };
    }

    host.innerHTML = `
      <div class="gf-ia">
        <div class="gf-ia-tabs" role="tablist"></div>
        <div class="gf-ia-bar">
          <select class="gf-ia-model" aria-label="Modelo IA"></select>
          <button type="button" class="btn sm soft" data-ia-act="refresh" title="Actualizar catálogo de modelos">🔄</button>
          <span class="gf-ia-status"></span>
          <span class="spacer"></span>
          <button type="button" class="btn sm soft" data-ia-act="ctx" title="Ver contexto automático">📋 Contexto</button>
          <button type="button" class="btn sm soft" data-ia-act="clear" title="Borrar historial de este chat">🗑</button>
        </div>
        <div class="gf-ia-prompts"></div>
        <div class="gf-ia-msgs"></div>
        <form class="gf-ia-form">
          <input type="text" class="gf-ia-input" placeholder="Pregunta sobre precios, tendencias o desvíos…">
          <button type="submit" class="btn primary gf-ia-send">Enviar</button>
        </form>
      </div>`;

    const tabsEl = $('.gf-ia-tabs', host);
    const modelEl = $('.gf-ia-model', host);
    const refreshBtn = $('[data-ia-act="refresh"]', host);
    const statusEl = $('.gf-ia-status', host);
    const promptsEl = $('.gf-ia-prompts', host);
    const msgsEl = $('.gf-ia-msgs', host);
    const formEl = $('.gf-ia-form', host);
    const inputEl = $('.gf-ia-input', host);

    function paintHeader() {
      const hidden = new Set(S.iaHidden || []);
      if (hidden.has(active)) active = 'general';

      tabsEl.innerHTML = PROVIDERS.map(p => {
        if (p.id !== 'general' && hidden.has(p.id)) return '';
        return `<button type="button" class="gf-ia-tab ${p.id === active ? 'on' : ''}" data-ia-tab="${p.id}">${esc(p.label)}</button>`;
      }).join('');

      const cur = PROVIDERS.find(p => p.id === active) || PROVIDERS[0];
      const hasModels = cur.models.length > 0;
      modelEl.style.display = hasModels ? '' : 'none';
      refreshBtn.style.display = hasModels ? '' : 'none';
      if (hasModels) {
        const sorted = cur.models.slice().sort((a, b) => a.localeCompare(b, 'es'));
        const sel = currentModel(cur);
        modelEl.innerHTML = sorted.map(m => `<option value="${esc(m)}" ${m === sel ? 'selected' : ''}>${esc(m)}</option>`).join('');
      }

      if (active === 'general') {
        const vis = PROVIDERS.filter(p => p.id !== 'general' && !hidden.has(p.id));
        const rdy = vis.filter(isReady).length;
        statusEl.textContent = `✅ ${rdy}/${vis.length} proveedores listos`;
        const activePrompts = (S.iaPrompts || []).map((t, i) => ({ t: t.trim(), i: i + 1 })).filter(x => x.t);
        promptsEl.innerHTML = activePrompts.map(x => `<button type="button" class="chip" data-ia-prompt="${esc(x.t)}" title="${esc(x.t)}">⚡${x.i} ${esc(x.t.slice(0, 26))}${x.t.length > 26 ? '…' : ''}</button>`).join('');
        promptsEl.style.display = activePrompts.length ? '' : 'none';
      } else {
        promptsEl.style.display = 'none';
        if (cur.id === 'llm7') statusEl.textContent = S.iaKeysLoaded ? '✅ Token cargado' : 'ℹ️ Anónimo (500k/día)';
        else if (cur.id === 'nvidia') statusEl.textContent = isReady(cur) ? '✅ Proxy listo' : '⚠️ URL sin subdominio (Config → IA)';
        else if (cur.id === 'chrome') statusEl.textContent = '🤖 IA nativa del navegador';
        else statusEl.textContent = isReady(cur) ? '✅ API Key lista' : '⚠️ Sin API Key (Config → IA)';
      }
    }

    function paintMsgs() {
      const arr = chats[active] || [];
      msgsEl.innerHTML = arr.map((m, idx) => {
        if (m.role === 'user') {
          return `<div class="gf-msg user" data-raw="${esc(m.raw)}">
            <span>${esc(m.raw)}</span>
            <button type="button" class="gf-msg-edit" data-ia-edit="${idx}" title="Editar y reenviar">✎</button>
          </div>`;
        }
        if (m.role === 'error') {
          return `<div class="gf-msg error">${renderAiMarkdown(m.raw)}</div>`;
        }
        return `<div class="gf-msg assistant" data-raw="${esc(m.raw)}">
          <div class="gf-msg-md">${renderAiMarkdown(m.raw)}</div>
          ${m.citeId ? `<button type="button" class="gf-msg-cite" data-ia-cite="${m.citeId}">📍 Ver estación citada</button>` : ''}
          ${m.meta ? `<div class="gf-msg-meta">⏱ ${esc(m.meta)}</div>` : ''}
        </div>`;
      }).join('') + (thinking && thinkingFor === active
        ? `<div class="gf-msg loading">Consultando ${active === 'general' ? thinking + ' proveedores en paralelo' : PROVIDERS.find(p => p.id === active)?.label}… <button type="button" class="btn sm soft" data-ia-act="cancel">Cancelar</button></div>`
        : '');
      msgsEl.scrollTop = msgsEl.scrollHeight;
    }

    function send(textOverride) {
      const q = (textOverride != null ? textOverride : inputEl.value).trim();
      if (!q || thinking) return;
      if (textOverride == null) inputEl.value = '';
      const pid = active;
      chats[pid].push({ role: 'user', raw: q });
      saveChat(pid, chats[pid]);

      const hidden = new Set(S.iaHidden || []);
      const targets = pid === 'general'
        ? PROVIDERS.filter(p => p.id !== 'general' && !hidden.has(p.id))
        : [PROVIDERS.find(p => p.id === pid)];

      thinking = targets.length;
      thinkingFor = pid;
      paintMsgs();

      let pending = targets.length;
      targets.forEach(p => {
        const ans = buildAnswer(p, q);
        if (p.models.length && isReady(p)) {
          S.iaLastModels[p.id] = currentModel(p);
          C.save();
        }
        const t = setTimeout(() => {
          chats[pid].push(ans);
          saveChat(pid, chats[pid]);
          pending--;
          thinking = pending;
          if (!pending) thinkingFor = null;
          if (active === pid) paintMsgs();
        }, ans.ms);
        timers.push(t);
      });
    }

    host.onclick = (e) => {
      const t = e.target.closest('[data-ia-tab]');
      if (t) { active = t.dataset.iaTab; paintHeader(); paintMsgs(); return; }

      const pr = e.target.closest('[data-ia-prompt]');
      if (pr) { send(pr.dataset.iaPrompt); return; }

      const ed = e.target.closest('[data-ia-edit]');
      if (ed) {
        const idx = Number(ed.dataset.iaEdit);
        const msg = chats[active][idx];
        if (msg) {
          inputEl.value = msg.raw;
          inputEl.focus();
          chats[active] = chats[active].slice(0, idx);
          saveChat(active, chats[active]);
          paintMsgs();
        }
        return;
      }

      const cite = e.target.closest('[data-ia-cite]');
      if (cite) { opts.onOpenStation?.(cite.dataset.iaCite); return; }

      const act = e.target.closest('[data-ia-act]');
      if (act) {
        const k = act.dataset.iaAct;
        if (k === 'clear') {
          localStorage.removeItem(C.CHAT_PREFIX + active);
          chats[active] = loadChat(active);
          paintMsgs();
          opts.onToast?.('Historial del chat borrado');
        } else if (k === 'cancel') {
          timers.forEach(clearTimeout); timers = [];
          thinking = 0; thinkingFor = null;
          chats[active].push({ role: 'error', raw: '⏹ Consulta cancelada por el usuario.' });
          paintMsgs();
        } else if (k === 'refresh') {
          const cur = PROVIDERS.find(p => p.id === active);
          opts.onToast?.(`Catálogo de ${cur?.label} actualizado (${cur?.models.length || 0} modelos)`);
        } else if (k === 'ctx') {
          const list = C.list().slice(0, 10);
          const msg = `Contexto automático enviado:\nProvincia: ${S.province || 'Todas'} (${C.scoped().length} estaciones)\nCombustible: ${C.fuelName(S.fuel)}\nFavoritas: ${D.favorites().map(f => f.name).join(', ')}\nTop estaciones:\n` +
            list.map(s => `• [${s.id}] ${s.name}: ${C.fmtL(C.priceOf(s))}`).join('\n');
          chats[active].push({ role: 'assistant', raw: '```text\n' + msg + '\n```', meta: 'Contexto local' });
          paintMsgs();
        }
      }
    };

    modelEl.onchange = () => {
      S.iaLastModels[active] = modelEl.value;
      C.save();
    };

    formEl.onsubmit = (e) => { e.preventDefault(); send(); };

    paintHeader();
    paintMsgs();
    return { refresh: () => { paintHeader(); paintMsgs(); } };
  }

  /* === 5. Configuración completa (Acordeón colapsable + 7 tarjetas) ==== */
  function configPanel(host, opts = {}) {
    let cacheTab = 'indexeddb';
    let logTab = 'api';
    let iaTab = 'keys';
    let allOpen = false;
    let openSet = new Set(['disc']); // Por defecto 1 abierta o todas plegables

    function card(id, title, bodyHtml) {
      const isOpen = openSet.has(id);
      return `<div class="config-card ${isOpen ? 'open' : ''}" data-cfg-card="${id}">
        <button type="button" class="config-card-head" data-cfg-toggle="${id}" aria-expanded="${isOpen}">
          <span>${title}</span>
          <span class="cfg-chev">${isOpen ? '▾' : '▸'}</span>
        </button>
        <div class="config-card-body">${bodyHtml}</div>
      </div>`;
    }

    function fmtBytes(b) {
      if (b < 1024) return b + ' B';
      return (b / 1024).toFixed(1).replace('.', ',') + ' KB';
    }

    function paint() {
      const cs = C.getCacheSummary();
      const livePct = cs.totalBytes ? Math.round((cs.liveBytes / cs.totalBytes) * 100) : 0;
      const lsKeys = Object.keys(localStorage).filter(k => k.startsWith('gasolineras_'));

      const brandsList = Object.keys(D.BRANDS).sort((a, b) => a.localeCompare(b, 'es'));

      const discHtml = `
        <p class="config-desc">Resta céntimos al precio mostrado y recalcula tabla, mapa, comparador y planificador.</p>
        <div class="cfg-disc-list">
          ${brandsList.map(b => {
            const d = D.BRANDS[b].discount || 0;
            return `<div class="cfg-disc-row">
              <b>${esc(b)}</b>
              <input type="range" min="0" max="25" step="1" value="${d}" data-cfg-disc="${esc(b)}">
              <span class="num" data-cfg-discval="${esc(b)}">−${d} ¢</span>
              <button type="button" class="btn-mini" data-cfg-delbrand="${esc(b)}" title="Quitar">✕</button>
            </div>`;
          }).join('')}
        </div>
        <div class="cfg-row-add">
          <input type="text" list="cfgBrandDatalist" placeholder="Nueva marca (ej. COSTCO)" data-cfg-newbrand>
          <datalist id="cfgBrandDatalist">${brandsList.map(b => `<option value="${esc(b)}">`).join('')}</datalist>
          <button type="button" class="btn sm soft" data-cfg-act="add-brand">+ Añadir marca</button>
        </div>`;

      const cacheHtml = `
        <div class="segmented mb2">
          <button type="button" class="${cacheTab === 'indexeddb' ? 'on' : ''}" data-cfg-ctab="indexeddb">IndexedDB</button>
          <button type="button" class="${cacheTab === 'localstorage' ? 'on' : ''}" data-cfg-ctab="localstorage">localStorage</button>
        </div>
        ${cacheTab === 'indexeddb' ? `
          <div class="cache-summary">
            <span><b>${cs.liveCount + cs.histCount}</b> entradas · <b>${fmtBytes(cs.totalBytes)}</b></span>
            <span>Retención histórico: ${D.HISTORY_RETENTION_DAYS} días</span>
          </div>
          <div class="cache-usage-bar" title="Vivos ${fmtBytes(cs.liveBytes)} · Histórico ${fmtBytes(cs.histBytes)}">
            <span style="width:${livePct}%;background:var(--brand)"></span>
            <span style="width:${100 - livePct}%;background:var(--ok)"></span>
          </div>
          <div class="cache-sec-title">Datos vivos (${cs.liveCount})</div>
          <div class="cache-live-list">
            ${cs.live.map(x => `<div class="cache-row">
              <span><b>${esc(x.label)}</b> <small>caduca en ${esc(x.expiresIn)} · ${fmtBytes(x.bytes)}</small></span>
              <button type="button" class="btn-mini" data-cfg-dellive="${esc(x.key)}">✕</button>
            </div>`).join('') || '<div class="cfg-muted">Sin datos vivos en caché.</div>'}
          </div>
          <div class="cache-sec-title">Histórico por provincia (${cs.histCount} días)</div>
          <div class="cache-hist-provs">
            ${Object.entries(cs.hist).map(([prov, info]) => `
              <div class="cache-prov">
                <div class="cache-prov-head"><span>${esc(prov)} (${info.dates.length} días)</span></div>
                <div class="cache-scroll">
                  ${info.dates.map(d => `<div class="cache-row ${d.fail ? 'fail' : ''}">
                    <span>${esc(d.date)} · ${d.fail ? '<b style="color:var(--warn)">sin datos</b>' : `${d.stations} est. · ${fmtBytes(d.bytes)}`}</span>
                    <button type="button" class="btn-mini" data-cfg-delhist="${esc(prov)}|${esc(d.date)}">✕</button>
                  </div>`).join('')}
                </div>
              </div>
            `).join('') || '<div class="cfg-muted">Sin histórico almacenado.</div>'}
          </div>
          <label class="cfg-inline-field">TTL datos vivos (horas): <input type="number" min="0" max="168" value="${S.cacheTtl}" data-cfg-field="cacheTtl"></label>
          <div class="cfg-btn-row">
            <button type="button" class="btn sm soft" data-cfg-act="clear-live">🗑️ Borrar vivos</button>
            <button type="button" class="btn sm soft" data-cfg-act="clear-hist">🗑️ Borrar histórico</button>
            <button type="button" class="btn sm danger" data-cfg-act="clear-all">🗑️ Borrar todo</button>
          </div>
        ` : `
          <div class="cache-live-list">
            ${lsKeys.map(k => `<div class="cache-row">
              <span><b>${esc(k)}</b> <small>${k.includes('key') ? '••••••••' : fmtBytes((localStorage.getItem(k) || '').length)}</small></span>
              <button type="button" class="btn-mini" data-cfg-dells="${esc(k)}">✕</button>
            </div>`).join('') || '<div class="cfg-muted">Sin claves gasolineras_ guardadas.</div>'}
          </div>
        `}`;

      const pagingHtml = `
        <label class="cfg-inline-field">Resultados por página en Tabla:
          <select data-cfg-field="pageSize">
            ${[5, 10, 15, 30, 50, 100, 150, 300, 0].map(n => `<option value="${n}" ${S.pageSize === n ? 'selected' : ''}>${n || 'Todas'}</option>`).join('')}
          </select>
        </label>`;

      const logsHtml = `
        <div class="segmented mb2">
          <button type="button" class="${logTab === 'api' ? 'on' : ''}" data-cfg-ltab="api">API (${C.logs.api.length})</button>
          <button type="button" class="${logTab === 'push' ? 'on' : ''}" data-cfg-ltab="push">Push (${C.logs.push.length})</button>
        </div>
        <div class="cfg-log-box">
          ${logTab === 'api'
            ? C.logs.api.slice().reverse().map(l => `<div class="cfg-log-row"><span>${esc(l.time)} · ${esc(l.method)}</span><b class="${l.status === '200' ? 'ok' : 'bad'}">${esc(l.status)} · ${esc(l.ms)}</b></div>`).join('')
            : C.logs.push.slice().reverse().map(l => `<div class="cfg-log-row"><span>${esc(l.time)} · ${esc(l.text)}</span></div>`).join('')}
        </div>
        <button type="button" class="btn sm soft mt2" data-cfg-act="clear-log">🗑️ Borrar registro ${logTab.toUpperCase()}</button>`;

      const pushHtml = `
        <div class="cfg-push-grid">
          <label><input type="checkbox" ${S.pushDown ? 'checked' : ''} data-cfg-chk="pushDown"> Bajada de precio</label>
          <button type="button" class="btn sm soft" data-cfg-act="test-push-down">Probar bajada</button>
          <label><input type="checkbox" ${S.pushUp ? 'checked' : ''} data-cfg-chk="pushUp"> Subida de precio</label>
          <button type="button" class="btn sm soft" data-cfg-act="test-push-up">Probar subida</button>
        </div>
        <div class="cfg-push-params">
          <label>Intervalo (h): <input type="number" min="1" max="24" step="0.5" value="${S.checkInterval}" data-cfg-field="checkInterval"></label>
          <label>Ventana (días): <input type="number" min="0" max="90" value="${S.priceFallDays}" data-cfg-field="priceFallDays"></label>
          <label>Detección:
            <select data-cfg-field="priceCheckMode">
              <option value="average" ${S.priceCheckMode === 'average' ? 'selected' : ''}>Promedio</option>
              <option value="consecutive" ${S.priceCheckMode === 'consecutive' ? 'selected' : ''}>Consecutivos</option>
            </select>
          </label>
        </div>`;

      const hiddenSet = new Set(S.iaHidden || []);
      const proxyDiag = C.aiProxyDiag(S.iaNvidiaProxy);
      const iaCfgHtml = `
        <div class="segmented mb2">
          <button type="button" class="${iaTab === 'keys' ? 'on' : ''}" data-cfg-iatab="keys">Claves API</button>
          <button type="button" class="${iaTab === 'tabs' ? 'on' : ''}" data-cfg-iatab="tabs">Pestañas</button>
          <button type="button" class="${iaTab === 'prompts' ? 'on' : ''}" data-cfg-iatab="prompts">Prompts</button>
        </div>
        ${iaTab === 'keys' ? `
          <div class="cfg-row-add">
            <input type="password" placeholder="Contraseña (usa: demo)" data-cfg-pass>
            <button type="button" class="btn sm primary" data-cfg-act="load-keys">${S.iaKeysLoaded ? 'Recargar claves' : 'Cargar claves'}</button>
          </div>
          <div class="cfg-status-line">${S.iaKeysLoaded ? '✅ Claves descifradas (Google, Groq, Mistral, OpenRouter, LLM7)' : 'ℹ️ Introduce "demo" para activar los proveedores con clave'}</div>
          <div class="cfg-proxy-box">
            <label>Proxy NVIDIA (Cloudflare Worker):</label>
            <input type="url" value="${esc(S.iaNvidiaProxy)}" data-cfg-field="iaNvidiaProxy" placeholder="https://petrol-nvidia-proxy.mi-cuenta.workers.dev">
            <div class="cfg-btn-row">
              <button type="button" class="btn sm soft" data-cfg-act="proxy-reset">↺ Predefinida</button>
              <button type="button" class="btn sm soft" data-cfg-act="proxy-test">🔎 Probar</button>
            </div>
            <div class="cfg-status-line" data-cfg-proxydiag>${esc(proxyDiag.text)}</div>
          </div>
        ` : iaTab === 'tabs' ? `
          <div class="cfg-ia-vis">
            ${PROVIDERS.filter(p => p.id !== 'general').map(p => `
              <label><input type="checkbox" data-cfg-iavis="${p.id}" ${!hiddenSet.has(p.id) ? 'checked' : ''}> ${esc(p.label)}</label>
            `).join('')}
          </div>
          <p class="config-desc mt1">Siempre debe quedar al menos una pestaña visible.</p>
        ` : `
          <div class="cfg-prompts-list">
            ${(S.iaPrompts || []).map((p, i) => `
              <input type="text" value="${esc(p)}" placeholder="Prompt rápido ${i + 1}" data-cfg-prompt="${i}">
            `).join('')}
          </div>
        `}`;

      const updateHtml = `
        <div class="cfg-kv"><span>Versión de la app</span><b>2.0.0 · APP_VERSION 52</b></div>
        <div class="cfg-kv"><span>Tema de interfaz</span>
          <select data-cfg-field="theme">
            <option value="auto" ${S.theme === 'auto' ? 'selected' : ''}>Automático (OS)</option>
            <option value="light" ${S.theme === 'light' ? 'selected' : ''}>Claro</option>
            <option value="dark" ${S.theme === 'dark' ? 'selected' : ''}>Oscuro</option>
          </select>
        </div>
        <label class="cfg-inline-field"><input type="checkbox" ${S.apiDown ? 'checked' : ''} data-cfg-chk="apiDown"> Simular API del Ministerio caída (503)</label>
        <div class="cfg-btn-row mt2">
          <button type="button" class="btn sm primary" data-cfg-act="check-update">🔄 Buscar actualizaciones</button>
          <button type="button" class="btn sm danger" data-cfg-act="reset-proto">↺ Restaurar prototipo</button>
        </div>
        <p class="config-desc mt2">Código fuente (AGPLv3): <a href="https://github.com/jblancoantelo/localizatugasolinera" target="_blank" rel="noopener">github.com/jblancoantelo/localizatugasolinera</a></p>`;

      host.innerHTML = `
        <div class="gf-cfg">
          <div class="gf-cfg-top">
            <h3>Configuración</h3>
            <button type="button" class="btn sm soft" id="configToggleAllBtn" data-cfg-act="toggle-all">${allOpen ? 'Cerrar todas' : 'Abrir todas'}</button>
          </div>
          ${card('disc', '🏷️ Descuentos por marca', discHtml)}
          ${card('cache', '🗑️ Caché de datos', cacheHtml)}
          ${card('paging', '📄 Paginación', pagingHtml)}
          ${card('logs', '📋 Registro de actividad', logsHtml)}
          ${card('push', '🔔 Notificaciones push', pushHtml)}
          ${card('ia', '🤖 IA (Claves, Pestañas y Prompts)', iaCfgHtml)}
          ${card('update', '🔄 Actualización, Tema y Estado', updateHtml)}
        </div>`;
    }

    host.onclick = (e) => {
      const tog = e.target.closest('[data-cfg-toggle]');
      if (tog) {
        const id = tog.dataset.cfgToggle;
        if (openSet.has(id)) openSet.delete(id); else openSet.add(id);
        paint();
        return;
      }
      const ctab = e.target.closest('[data-cfg-ctab]');
      if (ctab) { cacheTab = ctab.dataset.cfgCtab; paint(); return; }
      const ltab = e.target.closest('[data-cfg-ltab]');
      if (ltab) { logTab = ltab.dataset.cfgLtab; paint(); return; }
      const itab = e.target.closest('[data-cfg-iatab]');
      if (itab) { iaTab = itab.dataset.cfgIatab; paint(); return; }

      const delB = e.target.closest('[data-cfg-delbrand]');
      if (delB) { C.removeDiscountBrand(delB.dataset.cfgDelbrand); paint(); opts.onDataChanged?.(); return; }

      const delL = e.target.closest('[data-cfg-dellive]');
      if (delL) { C.deleteLiveKey(delL.dataset.cfgDellive); paint(); return; }

      const delH = e.target.closest('[data-cfg-delhist]');
      if (delH) { const [p, d] = delH.dataset.cfgDelhist.split('|'); C.deleteHistDate(p, d); paint(); return; }

      const delLs = e.target.closest('[data-cfg-dells]');
      if (delLs) { localStorage.removeItem(delLs.dataset.cfgDells); paint(); return; }

      const act = e.target.closest('[data-cfg-act]');
      if (!act) return;
      const k = act.dataset.cfgAct;
      if (k === 'toggle-all') {
        allOpen = !allOpen;
        openSet = allOpen ? new Set(['disc', 'cache', 'paging', 'logs', 'push', 'ia', 'update']) : new Set();
        paint();
      } else if (k === 'add-brand') {
        const inp = $('[data-cfg-newbrand]', host);
        if (inp && inp.value.trim()) {
          C.setDiscount(inp.value.trim(), 5);
          paint();
          opts.onDataChanged?.();
        }
      } else if (k === 'clear-live') { C.clearLiveCache(); paint(); opts.onToast?.('Datos vivos borrados'); }
      else if (k === 'clear-hist') { C.clearHistoryCache(); paint(); opts.onToast?.('Histórico borrado'); }
      else if (k === 'clear-all') { C.clearAllCache(); paint(); opts.onToast?.('Toda la caché borrada'); }
      else if (k === 'clear-log') { C.logs[logTab].length = 0; paint(); }
      else if (k === 'test-push-down' || k === 'test-push-up') {
        const fav = D.favorites()[0] || D.STATIONS[0];
        const dir = k === 'test-push-down' ? 'bajó 2,1 ¢' : 'subió 1,8 ¢';
        C.addPushLog(`🔔 Prueba: ${fav.name} ${dir}`);
        paint();
        opts.onPushTest?.(fav, dir);
      } else if (k === 'load-keys') {
        const pass = ($('[data-cfg-pass]', host) || {}).value || '';
        if (pass === 'demo' || pass.length === 6) {
          S.iaKeysLoaded = true; C.save(); paint(); opts.onDataChanged?.(); opts.onToast?.('Claves de IA cargadas');
        } else {
          opts.onToast?.('Usa la contraseña "demo" para el prototipo');
        }
      } else if (k === 'proxy-reset') {
        S.iaNvidiaProxy = C.AI_PROXY_DEFAULT; C.save(); paint(); opts.onDataChanged?.();
      } else if (k === 'proxy-test') {
        const diag = C.aiProxyDiag(S.iaNvidiaProxy);
        const el = $('[data-cfg-proxydiag]', host);
        if (el) el.textContent = diag.text;
        opts.onToast?.(diag.text);
      } else if (k === 'check-update') {
        opts.onToast?.('Estás al día: versión 2.0.0 (APP_VERSION 52)');
      } else if (k === 'reset-proto') {
        C.reset();
        opts.onReset?.();
      }
    };

    host.oninput = (e) => {
      const disc = e.target.closest('[data-cfg-disc]');
      if (disc) {
        const b = disc.dataset.cfgDisc;
        C.setDiscount(b, disc.value);
        const valEl = $(`[data-cfg-discval="${b}"]`, host);
        if (valEl) valEl.textContent = `−${disc.value} ¢`;
        opts.onDataChanged?.();
        return;
      }
      const pr = e.target.closest('[data-cfg-prompt]');
      if (pr) {
        S.iaPrompts[Number(pr.dataset.cfgPrompt)] = pr.value;
        C.save();
        opts.onDataChanged?.();
      }
    };

    host.onchange = (e) => {
      const chk = e.target.closest('[data-cfg-chk]');
      if (chk) {
        S[chk.dataset.cfgChk] = chk.checked;
        C.save();
        opts.onDataChanged?.();
        return;
      }
      const iv = e.target.closest('[data-cfg-iavis]');
      if (iv) {
        const set = new Set(S.iaHidden || []);
        if (iv.checked) set.delete(iv.dataset.cfgIavis);
        else set.add(iv.dataset.cfgIavis);
        if (set.size >= PROVIDERS.length - 1) {
          iv.checked = true;
          set.delete(iv.dataset.cfgIavis);
          opts.onToast?.('Debe quedar al menos una pestaña de IA visible');
        }
        S.iaHidden = [...set];
        C.save();
        opts.onDataChanged?.();
        return;
      }
      const fld = e.target.closest('[data-cfg-field]');
      if (fld) {
        const key = fld.dataset.cfgField;
        S[key] = fld.type === 'number' || key === 'pageSize' ? Number(fld.value) : fld.value;
        C.save();
        if (key === 'theme') opts.onTheme?.(S.theme);
        opts.onDataChanged?.();
        if (key === 'iaNvidiaProxy') paint();
      }
    };

    paint();
    return { refresh: paint };
  }

  return { renderAiMarkdown, stationDetail, compareFavsView, iaPanel, configPanel, PROVIDERS };
})();
