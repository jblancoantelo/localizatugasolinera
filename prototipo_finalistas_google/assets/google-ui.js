// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

/* ============================================================================
   GoogleUI — Controlador unificado de los 3 finalistas
   ----------------------------------------------------------------------------
   Layouts:
   - 'pulso-mapa'    : Móvil una mano (mapa fullscreen + carrusel + hoja)
   - 'torre-control' : Escritorio 3 columnas (rail + workspace + inspector)
   - 'evolucion-app' : Continuidad app actual (kebab-case tabs + toolbar)
   ========================================================================== */
const GoogleUI = (() => {
  'use strict';

  const D = GoogleData;
  const C = GoogleCore;
  const S = C.state;
  const F = GoogleFeatures;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ui = {
    layout: 'pulso-mapa',
    root: null,
    pager: 0,
    selId: null,
    sheetState: 'peek', // 'peek' | 'half' | 'full'
    activeNav: 'mapa',
    towerPanel: 'explorar',
    inspTab: 'ficha',
    cmpMode: 'favs',    // 'favs' | 'detour'
    planMode: 'tank',   // 'tank' | 'route'
    maps: {},
    driveIdx: 0,
    searchOpen: false,
    brandsOpen: false,
    iaCtl: null,
    cfgCtl: null,
  };

  /* === Tema y Toasts =================================================== */
  function applyTheme(t = S.theme) {
    let resolved = t;
    if (t === 'auto') {
      resolved = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.dataset.theme = resolved;
    GoogleChart.redrawAll();
  }

  function toast(msg, { actionLabel, onAction } = {}) {
    let box = $('#guToast');
    if (!box) {
      box = document.createElement('div');
      box.id = 'guToast';
      box.className = 'gu-toast';
      document.body.appendChild(box);
    }
    clearTimeout(box._t);
    box.innerHTML = `<span>${esc(msg)}</span>${actionLabel ? `<button type="button" class="gu-toast-btn">${esc(actionLabel)}</button>` : ''}`;
    box.classList.add('on');
    const btn = box.querySelector('.gu-toast-btn');
    if (btn && onAction) btn.onclick = () => { box.classList.remove('on'); onAction(); };
    box._t = setTimeout(() => box.classList.remove('on'), actionLabel ? 5500 : 2800);
  }

  /* === Piezas de UI comunes ============================================ */
  function brandLogo(st, cls = 'sm') {
    const m = D.brandMeta(st.brand);
    return `<span class="brandlogo ${cls}" style="background:${m.color};color:${m.ink}">${esc(st.brand.slice(0, 2))}</span>`;
  }

  function legendHtml() {
    const s = C.stats();
    if (!s) return '<div class="price-legend"><span><i class="dot g"></i> Barata</span><span><i class="dot o"></i> Media</span><span><i class="dot r"></i> Cara</span></div>';
    return `<div class="price-legend" title="Percentiles 25 y 75 de la lista filtrada">
      <span><i class="dot g"></i> &lt;${s.lo.toFixed(2).replace('.', ',')}</span>
      <span><i class="dot o"></i> ${s.lo.toFixed(2).replace('.', ',')}–${s.hi.toFixed(2).replace('.', ',')}</span>
      <span><i class="dot r"></i> &gt;${s.hi.toFixed(2).replace('.', ',')}</span>
    </div>`;
  }

  function heroCheapestHtml() {
    const list = C.list();
    if (!list.length) return '';
    const cheap = C.best(list);
    if (!cheap) return '';
    const p = C.priceOf(cheap);
    const s = C.stats(list);
    const sparkData = D.series(cheap, S.fuel, 14);
    const bw = D.buyingWindow(cheap, S.fuel);
    const save = s ? Math.max(0, (s.avg - p) * S.compareLiters) : 0;
    return `<div class="gu-hero-cheap" data-act="detail" data-id="${cheap.id}">
      <div class="gu-hc-left">
        <div class="gu-hc-tag">🏆 Más barata · ${esc(C.fuelName(S.fuel))} ${bw.label ? `<span class="gu-bw">${bw.label}</span>` : ''}</div>
        <div class="gu-hc-name">${esc(cheap.name)}</div>
        <div class="gu-hc-sub">${D.dist(D.kmFromUser(cheap))} · ahorras ${C.fmtEur(save)} en ${S.compareLiters} L vs media</div>
      </div>
      <div class="gu-hc-right">
        <div class="gu-hc-price">${p != null ? p.toFixed(3).replace('.', ',') : '—'} <small>€/L</small></div>
        ${GoogleChart.spark(sparkData, '#ffffff', 76, 22)}
      </div>
    </div>`;
  }

  function stationCardHtml(st, { selected = false } = {}) {
    const p = C.priceOf(st);
    const stats = C.stats();
    const lvl = stats && p != null ? D.level(p, stats.lo, stats.hi) : 'mid';
    const km = D.kmFromUser(st);
    const dto = D.brandMeta(st.brand).discount || 0;
    const bw = D.buyingWindow(st, S.fuel);
    const fuelUsed = C.usedFuelOf(st, S.fuel);
    return `<div class="gu-card ${selected ? 'sel' : ''}" data-act="detail" data-id="${st.id}" role="button" tabindex="0">
      ${brandLogo(st)}
      <div class="gu-card-main">
        <div class="gu-card-title">${esc(st.name)} ${bw.label ? `<span class="gu-bw-chip ${bw.state}">${bw.label}</span>` : ''}</div>
        <div class="gu-card-sub">${esc(st.address)} · ${esc(st.city)}</div>
        <div class="gu-card-badges">
          <span class="badge">${D.dist(km)}</span>
          <span class="badge">${esc(st.schedule)}</span>
          ${dto ? `<span class="badge ok">−${dto} ¢</span>` : ''}
          ${(!S.fuel || D.FUEL_GROUPS[S.fuel]) && fuelUsed ? `<span class="badge">${esc(fuelUsed)}</span>` : ''}
        </div>
      </div>
      <div class="gu-card-right">
        <div class="price ${lvl}">${p != null ? p.toFixed(3).replace('.', ',') : '—'}<small>€/L</small></div>
        <div class="gu-card-acts">
          <button type="button" class="mini-btn ${S.compare.includes(st.id) ? 'on' : ''}" data-act="cmp-toggle" data-id="${st.id}" title="Comparar desvío">⚖️</button>
          <button type="button" class="mini-btn ${st.fav ? 'on' : ''}" data-act="fav" data-id="${st.id}" title="Favorita">${st.fav ? '★' : '☆'}</button>
        </div>
      </div>
    </div>`;
  }

  function listSlice() {
    const all = C.list();
    const size = S.pageSize;
    const pages = size ? Math.max(1, Math.ceil(all.length / size)) : 1;
    if (ui.pager >= pages) ui.pager = pages - 1;
    if (ui.pager < 0) ui.pager = 0;
    const slice = size ? all.slice(ui.pager * size, (ui.pager + 1) * size) : all;
    return { all, slice, size, page: ui.pager, pages };
  }

  function renderCardsList(host, { withHero = true, withPager = true } = {}) {
    if (!S.province) {
      host.innerHTML = `<div class="gu-empty">
        <h3>Precios Gasolina España</h3>
        <p>Selecciona una provincia para consultar los precios de combustible en sus estaciones.</p>
        <div class="gu-empty-provs">${C.provinces().map(p => `<button type="button" class="chip" data-act="pick-prov" data-val="${esc(p)}">${esc(p)}</button>`).join('')}</div>
      </div>`;
      return;
    }
    const { all, slice, size, page, pages } = listSlice();
    if (!all.length) {
      host.innerHTML = `<div class="gu-empty">
        <h3>Sin resultados</h3>
        <p>Ninguna estación coincide con los filtros actuales.</p>
        <button type="button" class="btn sm primary" data-act="reset">Limpiar filtros</button>
      </div>`;
      return;
    }
    host.innerHTML = (withHero ? heroCheapestHtml() : '') +
      `<div class="gu-cards">${slice.map(st => stationCardHtml(st, { selected: ui.selId === st.id })).join('')}</div>` +
      (withPager ? pagerHtml(all.length, size, page, pages) : '');
  }

  function renderTable5Col(host, { paginate = true } = {}) {
    if (!S.province) {
      host.innerHTML = `<div class="gu-empty"><h3>Selecciona una provincia</h3><p>Elige una provincia arriba para cargar sus estaciones.</p></div>`;
      return;
    }
    const { all, slice, size, page, pages } = paginate ? listSlice() : { all: C.list(), slice: C.list(), size: 0, page: 0, pages: 1 };
    if (!all.length) {
      host.innerHTML = `<div class="gu-empty"><h3>Sin resultados</h3><button type="button" class="btn sm primary" data-act="reset">Limpiar filtros</button></div>`;
      return;
    }
    const th = (col, label) => `<th data-act="sort" data-col="${col}" class="${S.sort === col ? 'sorted' : ''}">${label}<span>${S.sort === col ? (S.dir === 'asc' ? ' ▲' : ' ▼') : ''}</span></th>`;
    const stats = C.stats(all);
    host.innerHTML = `
      <div class="table-wrap">
        <table class="gu-table">
          <thead><tr>
            ${th('brand', 'Marca')}
            ${th('price', 'Precio')}
            ${th('distance', 'Distancia')}
            ${th('locality', 'Localidad')}
            ${th('address', 'Calle')}
          </tr></thead>
          <tbody>
            ${slice.map(st => {
              const p = C.priceOf(st);
              const lvl = stats && p != null ? D.level(p, stats.lo, stats.hi) : 'mid';
              return `<tr data-act="detail" data-id="${st.id}" class="${ui.selId === st.id ? 'sel' : ''}">
                <td><div class="gu-t-brand"><button type="button" class="mini-btn ${st.fav ? 'on' : ''}" data-act="fav" data-id="${st.id}">${st.fav ? '★' : '☆'}</button><b>${esc(st.brand)}</b></div></td>
                <td><span class="price ${lvl}">${p != null ? p.toFixed(3).replace('.', ',') + ' €' : '—'}</span></td>
                <td class="num">${D.dist(D.kmFromUser(st))}</td>
                <td>${esc(st.city)}</td>
                <td>${esc(st.address)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      ${paginate ? pagerHtml(all.length, size, page, pages) : `<div class="gu-table-foot">${all.length} estaciones mostradas (vista Ambos sin paginación)</div>`}`;
  }

  function pagerHtml(total, size, page, pages) {
    return `<div class="gu-pager">
      <select data-field="pageSize" aria-label="Resultados por página">
        ${[5, 10, 15, 30, 50, 100, 150, 300, 0].map(n => `<option value="${n}" ${n === size ? 'selected' : ''}>${n || 'Todas'}</option>`).join('')}
      </select>
      <div class="segmented">
        <button type="button" data-act="page" data-dir="-1" ${page <= 0 ? 'disabled' : ''}>◀</button>
        <button type="button" data-act="page" data-dir="1" ${page >= pages - 1 ? 'disabled' : ''}>▶</button>
      </div>
      <span class="gu-pager-info">${size ? `${page + 1} / ${pages}` : 'Todas'} · ${total} est.</span>
    </div>`;
  }

  /* === Modales y Overlays ============================================== */
  function openOverlay(title, renderFn, { className = '' } = {}) {
    let ov = $('#guOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'guOverlay';
      ov.className = 'gu-overlay';
      document.body.appendChild(ov);
    }
    ov.className = 'gu-overlay on ' + className;
    ov.innerHTML = `
      <header class="gu-ov-head">
        <h2>${esc(title)}</h2>
        <button type="button" class="btn sm soft" data-ov-close aria-label="Cerrar">✕</button>
      </header>
      <div class="gu-ov-body"></div>`;
    ov.querySelector('[data-ov-close]').onclick = () => closeOverlay();
    renderFn(ov.querySelector('.gu-ov-body'));
    return ov;
  }

  function closeOverlay() {
    const ov = $('#guOverlay');
    if (ov) ov.classList.remove('on');
  }

  function openCompareModal(mode = ui.cmpMode) {
    ui.cmpMode = mode;
    openOverlay('Comparador de precios', (body) => renderDualCompare(body));
  }

  function renderDualCompare(host) {
    host.innerHTML = `
      <div class="gu-panel">
        <div class="segmented mb3">
          <button type="button" class="${ui.cmpMode === 'favs' ? 'on' : ''}" data-cmp-tab="favs">🧮 Favoritas por litros</button>
          <button type="button" class="${ui.cmpMode === 'detour' ? 'on' : ''}" data-cmp-tab="detour">⚖️ Coste real + desvío</button>
        </div>
        <div class="gu-cmp-body"></div>
      </div>`;
    const body = $('.gu-cmp-body', host);
    host.querySelectorAll('[data-cmp-tab]').forEach(b => {
      b.onclick = () => { ui.cmpMode = b.dataset.cmpTab; renderDualCompare(host); };
    });
    if (ui.cmpMode === 'favs') {
      F.compareFavsView(body, { onOpenStation: (id) => { closeOverlay(); openDetail(id); } });
    } else {
      renderDetourCompare(body);
    }
  }

  function renderDetourCompare(host) {
    const m = C.compareMetrics();
    const palette = ['#0b62d6', '#00875a', '#c26b00'];
    const options = D.sortStations(C.scoped(), 'price', 'asc', S.fuel)
      .filter(s => !S.compare.includes(s.id) && C.priceOf(s) != null)
      .map(s => `<option value="${s.id}">${esc(s.name)} · ${C.fmtL(C.priceOf(s))}</option>`).join('');

    host.innerHTML = `
      <div class="gu-detour">
        <div class="gu-card-box">
          <div class="gu-row-between">
            <b>Estaciones (${m.rows.length}/3)</b>
            <select data-dc="add"><option value="">+ Añadir estación…</option>${options}</select>
          </div>
          <div class="gu-picks">
            ${m.rows.map(r => `<span class="chip">${esc(r.st.name)} <b>${C.fmtL(r.price)}</b> <button type="button" data-dc-rem="${r.id}">✕</button></span>`).join('')}
          </div>
          <div class="gu-grid3">
            <label>Litros <input type="number" min="5" max="150" step="5" value="${S.litros}" data-dc="litros"></label>
            <label>Consumo (L/100) <input type="number" min="3" max="20" step="0.1" value="${S.cons}" data-dc="cons"></label>
            <label>Desvío extra (km) <input type="number" min="0" max="40" step="0.5" value="${S.detourExtra}" data-dc="detourExtra"></label>
          </div>
        </div>

        <div class="gu-verdict ${m.tie ? 'tie' : m.worth ? 'ok' : ''}">
          <div class="gu-v-num">${m.rows.length ? (m.worth ? '+' + C.fmtEur(m.saving) : C.fmtEur(m.saving)) : '—'}</div>
          <div class="gu-v-txt">${!m.rows.length || !m.base ? 'Elige al menos 2 estaciones.'
            : m.worth ? `Compensa el desvío: ${m.winner.st.name} ahorra ${C.fmtEur(m.saving)} netos frente a ${m.base.st.name}.`
            : m.tie ? 'Empate técnico: el desvío se come el ahorro por litro.'
            : `Quédate con ${m.base.st.name}: es la más cercana y el desvío no compensa.`}</div>
        </div>

        ${m.rows.length ? `
          <div class="gu-card-box">
            <b>Histórico superpuesto (14 días)</b>
            <div class="gu-chart-wrap"><canvas class="gu-dc-canvas" data-h="180"></canvas></div>
          </div>
          <div class="gu-card-box" style="overflow-x:auto">
            <table class="gu-cmp-tbl">
              <thead><tr><th>Concepto</th>${m.rows.map(r => `<th>${esc(r.st.brand)}</th>`).join('')}</tr></thead>
              <tbody>
                <tr><td>Precio</td>${m.rows.map(r => `<td>${C.fmtL(r.price)}</td>`).join('')}</tr>
                <tr><td>Desvío i/v</td>${m.rows.map(r => `<td>${r.detour ? D.dist(r.detour * 2) : '—'}</td>`).join('')}</tr>
                <tr><td>Coste desvío</td>${m.rows.map(r => `<td>${r.detourCost ? C.fmtEur(r.detourCost) : '—'}</td>`).join('')}</tr>
                <tr><td>Depósito ${S.litros} L</td>${m.rows.map(r => `<td>${C.fmtEur(r.tankCost)}</td>`).join('')}</tr>
                <tr class="win"><td>Ahorro neto</td>${m.rows.map(r => `<td><b>${r.net >= 0 ? '+' : ''}${C.fmtEur(r.net)}</b></td>`).join('')}</tr>
              </tbody>
            </table>
          </div>
        ` : ''}
      </div>`;

    const cv = $('.gu-dc-canvas', host);
    if (cv && m.rows.length) {
      requestAnimationFrame(() => {
        GoogleChart.draw(cv, {
          series: m.rows.map((r, i) => ({
            label: r.st.brand,
            color: palette[i % palette.length],
            data: D.series(r.st, S.fuel, 14),
          })),
        });
      });
    }

    host.onchange = (e) => {
      const el = e.target.closest('[data-dc]');
      if (!el) return;
      const k = el.dataset.dc;
      if (k === 'add' && el.value) { C.toggleCompare(el.value); renderDetourCompare(host); return; }
      if (k === 'litros' || k === 'cons' || k === 'detourExtra') {
        S[k] = Number(el.value) || 0;
        C.save();
        renderDetourCompare(host);
      }
    };
    host.onclick = (e) => {
      const rem = e.target.closest('[data-dc-rem]');
      if (rem) { C.toggleCompare(rem.dataset.dcRem); renderDetourCompare(host); }
    };
  }

  /* === Planificador (Depósito 7d + Trayecto en Ruta) =================== */
  function renderPlanPanel(host) {
    host.innerHTML = `
      <div class="gu-panel">
        <div class="segmented mb3">
          <button type="button" class="${ui.planMode === 'tank' ? 'on' : ''}" data-pl-tab="tank">⛽ Mi depósito (7 d)</button>
          <button type="button" class="${ui.planMode === 'route' ? 'on' : ''}" data-pl-tab="route">🛣️ Trayecto en ruta</button>
        </div>
        <div class="gu-pl-body"></div>
      </div>`;
    host.querySelectorAll('[data-pl-tab]').forEach(b => {
      b.onclick = () => { ui.planMode = b.dataset.plTab; renderPlanPanel(host); };
    });
    const body = $('.gu-pl-body', host);
    if (ui.planMode === 'tank') renderTankPlan(body);
    else renderRoutePlan(body);
  }

  function renderTankPlan(host) {
    const c = C.planCalc();
    if (!c) { host.innerHTML = '<div class="gu-empty"><h3>Sin datos</h3></div>'; return; }
    host.innerHTML = `
      <div class="gu-card-box">
        <div class="gu-row-between"><b>Nivel del depósito (${c.pct}%)</b><span>${c.autonomy.toFixed(0)} km autonomía</span></div>
        <div class="gu-gauge"><span style="width:${c.pct}%"></span></div>
        <div class="gu-grid3 mt2">
          <label>Capacidad (L) <input type="number" min="20" max="120" value="${c.tank}" data-tk="tank"></label>
          <label>Nivel actual (L) <input type="number" min="0" max="${c.tank}" value="${c.level}" data-tk="level"></label>
          <label>Consumo (L/100) <input type="number" min="2" max="20" step="0.1" value="${c.cons}" data-tk="cons"></label>
        </div>
      </div>
      <div class="gu-verdict ${c.tone === 'ok' ? 'ok' : c.tone === 'warn' ? 'warn' : ''}">
        <div class="gu-v-num">${C.fmtEur(c.costNow)}</div>
        <div class="gu-v-txt">Llenar ${C.fmt1(c.refill)} L hoy en ${esc(c.st.name)}. ${esc(c.advice)}</div>
      </div>
      <div class="gu-card-box">
        <b>Previsión determinista a 7 días</b>
        <div class="gu-chart-wrap"><canvas class="gu-pl-canvas" data-h="170"></canvas></div>
        <div class="gu-week">
          ${c.fc.map((d, i) => `<div class="gu-day ${i === c.bestIdx ? 'best' : ''}"><b>${d.day}</b><span>${d.price.toFixed(3).replace('.', ',')}</span></div>`).join('')}
        </div>
      </div>`;

    const cv = $('.gu-pl-canvas', host);
    if (cv) {
      requestAnimationFrame(() => {
        GoogleChart.draw(cv, {
          series: [{ label: c.st.brand, color: '#0b62d6', data: c.fc.map(d => ({ date: d.label, price: d.price })) }],
        });
      });
    }
    host.onchange = (e) => {
      const el = e.target.closest('[data-tk]');
      if (!el) return;
      S.plan[el.dataset.tk] = Number(el.value) || 0;
      C.save();
      renderTankPlan(host);
    };
  }

  function renderRoutePlan(host) {
    const rc = C.routeCalc();
    host.innerHTML = `
      <div class="gu-card-box">
        <div class="gu-row-between"><b>${esc(rc.origin)} → ${esc(rc.destination)} (${rc.totalDist} km)</b>
          <label style="font-size:.78rem"><input type="checkbox" ${S.route.roundTrip ? 'checked' : ''} data-rt="roundTrip"> Ida y vuelta</label>
        </div>
        <div class="gu-grid3 mt2">
          <label>Combustible
            <select data-rt="fuel">
              <option value="Gasóleo A" ${S.route.fuel === 'Gasóleo A' ? 'selected' : ''}>Gasóleo A</option>
              <option value="Gasolina 95 E5" ${S.route.fuel === 'Gasolina 95 E5' ? 'selected' : ''}>Gasolina 95 E5</option>
            </select>
          </label>
          <label>Litros restantes <input type="number" min="2" max="90" value="${S.route.remainingL}" data-rt="remainingL"></label>
          <label>Repostar (L) <input type="number" min="10" max="100" value="${S.route.refillL}" data-rt="refillL"></label>
        </div>
      </div>
      <div class="gu-verdict ${rc.mustStop ? 'warn' : 'ok'}">
        <div class="gu-v-txt">${rc.mustStop
          ? `⚠️ Autonomía de ${rc.autonomyKm.toFixed(0)} km: necesitas parar antes del km ${rc.autonomyKm.toFixed(0)}. Mejor parada: <b>${esc(rc.bestStop.name)}</b> (ahorro neto ${C.fmtEur(rc.bestStop.netSaving)}).`
          : `✅ Llegas sin problema (${rc.autonomyKm.toFixed(0)} km autonomía), pero parar en <b>${esc(rc.bestStop.name)}</b> te ahorra <b>${C.fmtEur(rc.bestStop.netSaving)}</b> netos.`}</div>
      </div>
      <div class="gu-cards">
        ${rc.stops.map((s, idx) => `
          <div class="gu-card ${idx === 0 ? 'sel' : ''}">
            ${brandLogo({ brand: s.brand })}
            <div class="gu-card-main">
              <div class="gu-card-title">${esc(s.name)} ${idx === 0 ? '<span class="badge ok">Mejor parada</span>' : ''} ${!s.reachable ? '<span class="badge warn">Sin autonomía</span>' : ''}</div>
              <div class="gu-card-sub">Km ${s.km} · desvío ${s.detourKm} km (${s.detourMin} min)</div>
            </div>
            <div class="gu-card-right">
              <div class="price ${s.netSaving > 0 ? 'lo' : 'hi'}">${s.price.toFixed(3).replace('.', ',')} €/L</div>
              <small>${s.netSaving >= 0 ? 'Ahorras ' : 'Cuesta '}${C.fmtEur(Math.abs(s.netSaving))}</small>
            </div>
          </div>
        `).join('')}
      </div>`;

    host.onchange = (e) => {
      const el = e.target.closest('[data-rt]');
      if (!el) return;
      const k = el.dataset.rt;
      S.route[k] = el.type === 'checkbox' ? el.checked : (k === 'fuel' ? el.value : Number(el.value) || 0);
      C.save();
      renderRoutePlan(host);
    };
  }

  /* === Asistente + Insights ============================================ */
  function renderAssistantPanel(host) {
    const st = S.assistant;
    const recos = C.recommend(st.weight);
    const top = recos[0];
    host.innerHTML = `
      <div class="gu-panel">
        <div class="gu-card-box">
          <b>Asistente de decisión</b>
          <p class="cfg-muted">Ajusta qué priorizas hoy entre cercanía y precio más bajo.</p>
          <div class="gu-row-between mt2"><span>📍 Cerca (${100 - st.weight}%)</span><span>💶 Barato (${st.weight}%)</span></div>
          <input type="range" min="0" max="100" step="5" value="${st.weight}" data-as-weight style="width:100%">
        </div>
        ${top ? `
          <div class="gu-verdict ok" data-act="detail" data-id="${top.st.id}" style="cursor:pointer">
            <div class="gu-v-num">${C.fmtL(top.price)}</div>
            <div class="gu-v-txt"><b>${esc(top.st.name)}</b> · ${D.dist(top.km)} · ${top.why.join(' · ')}</div>
          </div>
        ` : ''}
        <div class="gu-cards">
          ${recos.slice(0, 4).map((r, i) => `
            <div class="gu-card" data-act="detail" data-id="${r.st.id}">
              <div class="gf-cmp-rank">${i + 1}</div>
              <div class="gu-card-main">
                <div class="gu-card-title">${esc(r.st.name)}</div>
                <div class="gu-card-sub">${D.dist(r.km)} · ${r.why.join(' · ')}</div>
              </div>
              <div class="gu-card-right"><div class="price lo">${C.fmtL(r.price)}</div></div>
            </div>
          `).join('')}
        </div>
      </div>`;
    $('[data-as-weight]', host).oninput = (e) => {
      S.assistant.weight = Number(e.target.value);
      C.save();
      renderAssistantPanel(host);
    };
  }

  function renderInsightsPanel(host) {
    const items = C.insights();
    host.innerHTML = `<div class="gu-insights">
      ${items.map(it => `
        <div class="gu-ins ${it.tone}" data-ins-act="${it.act}" data-id="${it.id || ''}">
          <b>${esc(it.title)}</b>
          <p>${esc(it.text)}</p>
        </div>
      `).join('')}
    </div>`;
    host.onclick = (e) => {
      const card = e.target.closest('[data-ins-act]');
      if (!card) return;
      const act = card.dataset.insAct;
      if (act === 'detalle' && card.dataset.id) openDetail(card.dataset.id);
      else if (act === 'comparar') openCompareModal('detour');
      else if (act === 'comparar-litros') openCompareModal('favs');
    };
  }

  /* === Modo Conducción (🚗) ============================================ */
  function openDriveMode(stationId) {
    const list = C.list().length ? C.list() : C.scoped();
    if (!list.length) { toast('No hay estaciones cargadas'); return; }
    let idx = stationId ? Math.max(0, list.findIndex(s => s.id === stationId)) : 0;

    openOverlay('Modo Conducción', (body) => {
      function paintDrive() {
        const st = list[idx] || list[0];
        const p = C.priceOf(st);
        const km = D.kmFromUser(st);
        body.innerHTML = `
          <div class="gu-drive">
            <div class="gu-drive-top">
              <span class="badge">${idx + 1} / ${list.length}</span>
              <span>${esc(C.fuelName(S.fuel))}</span>
            </div>
            <div class="gu-drive-price">${p != null ? p.toFixed(3).replace('.', ',') : '—'} <small>€/L</small></div>
            <div class="gu-drive-name">${esc(st.name)}</div>
            <div class="gu-drive-addr">${esc(st.address)} · ${D.dist(km)} · ${D.driveMin(km)} min</div>
            <div class="gu-drive-btns">
              <button type="button" class="btn primary lg" data-dr="nav">🧭 Iniciar ruta</button>
              <button type="button" class="btn soft lg" data-dr="fav">${st.fav ? '★ Favorita' : '☆ Vigilar'}</button>
              <button type="button" class="btn soft lg" data-dr="voice">🔊 Leer en voz alta</button>
            </div>
            <div class="gu-drive-nav">
              <button type="button" class="btn soft" data-dr="prev">◀ Anterior</button>
              <button type="button" class="btn soft" data-dr="next">Siguiente ▶</button>
            </div>
          </div>`;
      }
      body.onclick = (e) => {
        const b = e.target.closest('[data-dr]');
        if (!b) return;
        const k = b.dataset.dr;
        const st = list[idx] || list[0];
        if (k === 'prev') { idx = (idx - 1 + list.length) % list.length; paintDrive(); }
        else if (k === 'next') { idx = (idx + 1) % list.length; paintDrive(); }
        else if (k === 'fav') { C.toggleFav(st.id); paintDrive(); repaintAll(); }
        else if (k === 'nav') { toast(`Navegación iniciada hacia ${st.name}`); }
        else if (k === 'voice') {
          const txt = `${st.name}, a ${D.dist(D.kmFromUser(st))}, precio ${C.fmtL(C.priceOf(st))}`;
          if ('speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance(txt)); } catch (er) { /* noop */ }
          }
          toast('🔊 ' + txt);
        }
      };
      paintDrive();
    }, { className: 'drive-amoled' });
  }

  /* === Paleta de comandos (Ctrl+K) ===================================== */
  function openCommandPalette() {
    let pal = $('#guCmdK');
    if (!pal) {
      pal = document.createElement('div');
      pal.id = 'guCmdK';
      pal.className = 'gu-cmdk';
      document.body.appendChild(pal);
    }
    const cmds = [
      { label: '🧮 Comparador de favoritas por litros', run: () => openCompareModal('favs') },
      { label: '⚖️ Comparador con coste real del desvío', run: () => openCompareModal('detour') },
      { label: '⛽ Planificador de depósito (7 días)', run: () => openOverlay('Planificador', h => { ui.planMode = 'tank'; renderPlanPanel(h); }) },
      { label: '🛣️ Trayecto en ruta (Madrid → Valencia)', run: () => openOverlay('Trayecto en ruta', h => { ui.planMode = 'route'; renderPlanPanel(h); }) },
      { label: '✨ Asistente de decisión', run: () => openOverlay('Asistente', renderAssistantPanel) },
      { label: '🚗 Modo Conducción (AMOLED)', run: () => openDriveMode() },
      { label: '🌗 Alternar tema Claro / Oscuro', run: () => { S.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; C.save(); applyTheme(); } },
      { label: '🔄 Actualizar datos de la provincia', run: () => { const r = C.refreshCurrentData(); toast(r.message); repaintAll(); } },
    ];

    pal.innerHTML = `<div class="gu-cmdk-box">
      <input type="text" placeholder="Escribe un comando…" autofocus>
      <div class="gu-cmdk-list"></div>
    </div>`;
    pal.classList.add('on');
    const inp = $('input', pal);
    const lst = $('.gu-cmdk-list', pal);

    function paint(q = '') {
      const f = cmds.filter(c => c.label.toLowerCase().includes(q.toLowerCase()));
      lst.innerHTML = f.map((c, i) => `<button type="button" data-ci="${i}">${esc(c.label)}</button>`).join('');
      lst.querySelectorAll('button').forEach((b, i) => {
        b.onclick = () => { pal.classList.remove('on'); f[i].run(); };
      });
    }
    inp.oninput = () => paint(inp.value);
    inp.onkeydown = (e) => {
      if (e.key === 'Escape') pal.classList.remove('on');
      if (e.key === 'Enter') { const first = lst.querySelector('button'); if (first) first.click(); }
    };
    pal.onclick = (e) => { if (e.target === pal) pal.classList.remove('on'); };
    paint();
    setTimeout(() => inp.focus(), 20);
  }

  /* === Detalle de estación ============================================= */
  function openDetail(id) {
    const st = C.byId(id);
    if (!st) return;
    ui.selId = id;
    if (ui.layout === 'torre-control' && window.innerWidth >= 1180) {
      ui.inspTab = 'ficha';
      renderTowerInspector();
      if (ui.maps.tower) ui.maps.tower.select(id);
      return;
    }
    openOverlay(st.name, (body) => {
      F.stationDetail(body, st, {
        onAction(act, s) {
          if (act === 'fav') { C.toggleFav(s.id); repaintAll(); return true; }
          if (act === 'compare') { C.toggleCompare(s.id); toast('Actualizado en comparador'); repaintAll(); return true; }
          if (act === 'route') { closeOverlay(); openDriveMode(s.id); return true; }
          return false;
        },
        onToast: toast,
      });
    });
  }

  /* === Toolbar de filtros compartida =================================== */
  function filtersBarHtml() {
    const brands = C.brandsWithCounts();
    return `
      <div class="toolbar-groups">
        <div class="filter-group">
          <button type="button" class="btn ${S.favoritesOnly ? 'btn-primary' : ''}" data-act="favs-only" title="Solo favoritas">☆</button>
          <button type="button" class="btn" data-act="push-quick" title="Notificaciones">🔔</button>
          <button type="button" class="btn" id="compareBtn" data-act="compare-favs" title="Comparar precios por litros">🧮</button>
          <button type="button" class="btn btn-primary" data-act="geoloc" title="Mi ubicación GPS">📍</button>
          <input type="number" min="0" max="100" placeholder="km" value="${S.maxKm || ''}" data-field="maxKm" aria-label="Distancia máxima km" style="width:54px">
        </div>
        <div class="filter-group">
          <span class="filter-group-label"><span class="filter-ico">⛽</span><span class="label-text"> Combustible</span></span>
          <select data-field="fuel" aria-label="Combustible">
            ${C.fuelsAvailable().map(f => `<option value="${esc(f.id)}" ${f.id === S.fuel ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group">
          <span class="filter-group-label"><span class="filter-ico">📍</span><span class="label-text"> Provincia</span></span>
          <select data-field="province" aria-label="Provincia">
            <option value="">Todas</option>
            ${C.provinces().map(p => `<option value="${esc(p)}" ${p === S.province ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group">
          <span class="filter-group-label"><span class="filter-ico">🏘️</span><span class="label-text"> Localidad</span></span>
          <select data-field="locality" aria-label="Localidad">
            <option value="">Todas</option>
            ${C.localities().map(l => `<option value="${esc(l)}" ${l === S.locality ? 'selected' : ''}>${esc(l)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group" style="position:relative">
          <span class="filter-group-label"><span class="filter-ico">🏷️</span><span class="label-text"> Marca</span></span>
          <button type="button" class="btn" data-act="brands-pop">${S.brands.length ? S.brands.length + ' marcas' : 'Todas'}</button>
          <div class="gu-brand-pop" ${ui.brandsOpen ? '' : 'hidden'}>
            <div class="gu-row-between mb1">
              <b>Marcas</b>
              <span>
                <button type="button" class="btn-mini" data-act="brands-all">Todas</button>
                <button type="button" class="btn-mini" data-act="brands-none">Ninguna</button>
              </span>
            </div>
            <div class="gu-brand-list">
              ${brands.map(b => `<label><input type="checkbox" value="${esc(b.brand)}" data-brand-chk ${S.brands.includes(b.brand) ? 'checked' : ''}> ${esc(b.brand)} <small>(${b.count})</small></label>`).join('')}
            </div>
          </div>
        </div>
        <div class="filter-group">
          <span class="filter-group-label"><span class="filter-ico">🗺️</span><span class="label-text"> Mapa</span></span>
          <select data-field="mapStyle" aria-label="Estilo de mapa">
            ${GoogleMap.MAP_STYLES.map(s => `<option value="${esc(s.id)}" ${s.id === S.mapStyle ? 'selected' : ''}>${esc(s.id)}</option>`).join('')}
          </select>
          <span class="filter-sep"></span>
          <button type="button" class="btn ${ui.searchOpen ? 'btn-primary' : ''}" data-act="search-toggle" title="Buscar">🔍</button>
          <button type="button" class="btn" data-act="refresh" title="Actualizar datos">🔄</button>
          <button type="button" class="btn" data-act="drive" title="Modo Conducción">🚗</button>
        </div>
        <div class="filter-group">
          <button type="button" class="btn" data-act="reset" title="Limpiar filtros">✕</button>
        </div>
        <div class="filter-group actions-group">
          ${legendHtml()}
          ${S.apiDown ? '<span class="api-status-bad" title="API del Ministerio caída (503)">● API caída</span>' : ''}
        </div>
      </div>
      <div class="search-row ${ui.searchOpen ? '' : 'hide'}">
        <input type="search" placeholder="Buscar localidad, calle o marca..." value="${esc(S.q)}" data-field="q" aria-label="Buscar estación">
      </div>`;
  }

  /* === Map helper ====================================================== */
  function ensureMap(kind, host) {
    if (!host) return null;
    if (ui.maps[kind] && ui.maps[kind]._host === host && host.querySelector('.gm-root')) {
      const m = ui.maps[kind];
      m.setStations(C.list());
      m.setFuel(S.fuel);
      m.setStyle(S.mapStyle);
      m.setRadius(S.maxKm);
      return m;
    }
    const m = GoogleMap.create(host, {
      stations: C.list(),
      fuel: S.fuel,
      style: S.mapStyle,
      maxKm: S.maxKm,
    });
    m._host = host;
    m.on('marker', (id) => {
      ui.selId = id;
      if (ui.layout === 'pulso-mapa') syncCarousel(id);
    });
    m.on('action', (ev) => {
      if (ev.type === 'fav') { C.toggleFav(ev.id); repaintAll(); }
      else if (ev.type === 'detail') openDetail(ev.id);
      else if (ev.type === 'compare') { C.toggleCompare(ev.id); openCompareModal('detour'); }
    });
    m.on('manual', (coords) => {
      C.setManualLocation(coords.lat, coords.lng, 'Punto manual en mapa');
      toast('Ubicación fijada en el mapa · distancias recalculadas');
      repaintAll();
    });
    ui.maps[kind] = m;
    return m;
  }

  function syncCarousel(id) {
    const card = $(`.gu-carousel [data-id="${id}"]`, ui.root);
    if (card) card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }

  /* === SHELL 1: Pulso & Mapa Vivo (Móvil una mano) ==================== */
  function renderShellPulso() {
    const view = ui.activeNav;
    ui.root.innerHTML = `
      <div class="shell-pulso">
        <header class="pulso-top">
          <div class="pulso-top-row">
            <select data-field="province" aria-label="Provincia"><option value="">Todas</option>${C.provinces().map(p => `<option value="${esc(p)}" ${p === S.province ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
            <select data-field="fuel" aria-label="Combustible">${C.fuelsAvailable().map(f => `<option value="${esc(f.id)}" ${f.id === S.fuel ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}</select>
            <button type="button" class="btn sm ${S.favoritesOnly ? 'primary' : 'soft'}" data-act="favs-only">☆</button>
            <button type="button" class="btn sm soft" id="compareBtn" data-act="compare-favs" title="Comparador de litros">🧮</button>
            <button type="button" class="btn sm soft" data-act="drive" title="Modo Conducción">🚗</button>
            <button type="button" class="btn sm soft" data-act="refresh" title="Actualizar">🔄</button>
          </div>
          <div class="pulso-chips">
            <button type="button" class="chip ${ui.searchOpen ? 'on' : ''}" data-act="search-toggle">🔍 Buscar</button>
            <select class="chip-sel" data-field="mapStyle" aria-label="Estilo mapa">${GoogleMap.MAP_STYLES.map(s => `<option value="${esc(s.id)}" ${s.id === S.mapStyle ? 'selected' : ''}>🗺️ ${esc(s.id)}</option>`).join('')}</select>
            <button type="button" class="chip" data-act="plan-modal">⛽ Plan / Ruta</button>
            <button type="button" class="chip" data-act="assist-modal">✨ Asistente</button>
            ${S.apiDown ? '<span class="api-status-bad">● API caída</span>' : ''}
          </div>
          <div class="search-row ${ui.searchOpen ? '' : 'hide'}">
            <input type="search" placeholder="Buscar localidad, calle o marca..." value="${esc(S.q)}" data-field="q">
          </div>
        </header>

        <main class="pulso-main">
          <section class="pulso-pane ${view === 'mapa' ? 'on' : ''}" data-pane="mapa">
            <div class="pulso-map-wrap"></div>
            <div class="pulso-carousel-wrap">
              <div class="gu-carousel">
                ${C.list().slice(0, 12).map(st => {
                  const p = C.priceOf(st);
                  return `<button type="button" class="gu-car-card ${ui.selId === st.id ? 'sel' : ''}" data-act="car-pick" data-id="${st.id}">
                    <b>${esc(st.name)}</b>
                    <span>${p != null ? p.toFixed(3).replace('.', ',') + ' €/L' : '—'} · ${D.dist(D.kmFromUser(st))}</span>
                  </button>`;
                }).join('')}
              </div>
            </div>
            <div class="pulso-sheet ${ui.sheetState}">
              <button type="button" class="sheet-handle" data-act="cycle-sheet" aria-label="Cambiar altura de hoja"><span></span></button>
              <div class="pulso-sheet-head">
                ${legendHtml()}
                <button type="button" class="btn sm soft" data-act="geoloc">📍 GPS</button>
              </div>
              <div class="pulso-sheet-body"></div>
            </div>
          </section>
          <section class="pulso-pane ${view === 'lista' ? 'on' : ''}" data-pane="lista"><div class="gu-scroll" id="pulsoListHost"></div></section>
          <section class="pulso-pane ${view === 'comparar' ? 'on' : ''}" data-pane="comparar"><div class="gu-scroll" id="pulsoCmpHost"></div></section>
          <section class="pulso-pane ${view === 'ia' ? 'on' : ''}" data-pane="ia"><div class="gu-fill" id="pulsoIaHost"></div></section>
          <section class="pulso-pane ${view === 'config' ? 'on' : ''}" data-pane="config"><div class="gu-scroll" id="pulsoCfgHost"></div></section>
        </main>

        <nav class="m3-bottom-nav" aria-label="Navegación principal">
          ${[
            ['mapa', '🗺️', 'Mapa'],
            ['lista', '📋', 'Lista'],
            ['comparar', '🧮', 'Comparar'],
            ['ia', '✨', 'IA'],
            ['config', '⚙️', 'Config'],
          ].map(([id, ico, lbl]) => `
            <button type="button" class="m3-nav-btn ${view === id ? 'on' : ''}" data-nav="${id}">
              <span class="m3-pill">${ico}</span>
              <small>${lbl}</small>
            </button>
          `).join('')}
        </nav>
      </div>`;

    if (view === 'mapa') {
      ensureMap('pulso', $('.pulso-map-wrap', ui.root));
      renderCardsList($('.pulso-sheet-body', ui.root), { withHero: true, withPager: false });
    } else if (view === 'lista') {
      renderCardsList($('#pulsoListHost', ui.root), { withHero: true, withPager: true });
    } else if (view === 'comparar') {
      renderDualCompare($('#pulsoCmpHost', ui.root));
    } else if (view === 'ia') {
      ui.iaCtl = F.iaPanel($('#pulsoIaHost', ui.root), { onOpenStation: openDetail, onToast: toast });
    } else if (view === 'config') {
      ui.cfgCtl = F.configPanel($('#pulsoCfgHost', ui.root), {
        onDataChanged: () => { if (ui.iaCtl) ui.iaCtl.refresh(); },
        onTheme: applyTheme,
        onReset: () => { applyTheme(); repaintAll(); toast('Prototipo restaurado'); },
        onToast: toast,
        onPushTest: (fav, dir) => toast(`🔔 ${fav.name} ${dir}`, { actionLabel: 'Ver', onAction: () => openDetail(fav.id) }),
      });
    }
  }

  /* === SHELL 2: Torre de Control Pro (Escritorio 3 columnas) ========== */
  function renderTowerInspector() {
    const host = $('#towerInspectorBody', ui.root);
    if (!host) return;
    if (ui.inspTab === 'ficha' && ui.selId && C.byId(ui.selId)) {
      F.stationDetail(host, C.byId(ui.selId), {
        onAction(act, s) {
          if (act === 'fav') { C.toggleFav(s.id); repaintAll(); return true; }
          if (act === 'compare') { C.toggleCompare(s.id); repaintAll(); return true; }
          if (act === 'route') { openDriveMode(s.id); return true; }
          return false;
        },
        onToast: toast,
      });
    } else {
      renderInsightsPanel(host);
    }
    $$('[data-insp-tab]', ui.root).forEach(b => b.classList.toggle('on', b.dataset.inspTab === ui.inspTab));
  }

  function renderShellTorre() {
    const p = ui.towerPanel;
    const stats = C.stats();
    ui.root.innerHTML = `
      <div class="shell-torre">
        <aside class="torre-rail">
          <div class="torre-brand">⛽ <span>Torre Pro</span> <button type="button" class="btn sm soft" data-act="cmdk" title="Paleta de comandos (Ctrl+K)">⌘K</button></div>
          <nav class="torre-nav">
            ${[
              ['explorar', '🗺️ Explorar (Split)'],
              ['tabla', '📋 Tabla 5 col.'],
              ['comparar', '🧮 Comparador'],
              ['plan', '⛽ Plan & Ruta'],
              ['asistente', '✨ Asistente'],
              ['ia', '🤖 Chat IA'],
              ['config', '⚙️ Configuración'],
            ].map(([id, lbl]) => `<button type="button" class="${p === id ? 'on' : ''}" data-tpanel="${id}">${lbl}</button>`).join('')}
          </nav>
          <div class="torre-filters">
            <label>Provincia <select data-field="province"><option value="">Todas</option>${C.provinces().map(pr => `<option value="${esc(pr)}" ${pr === S.province ? 'selected' : ''}>${esc(pr)}</option>`).join('')}</select></label>
            <label>Localidad <select data-field="locality"><option value="">Todas</option>${C.localities().map(l => `<option value="${esc(l)}" ${l === S.locality ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
            <label>Combustible <select data-field="fuel">${C.fuelsAvailable().map(f => `<option value="${esc(f.id)}" ${f.id === S.fuel ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}</select></label>
            <label>Distancia máx: ${S.maxKm || 'Sin límite'} km <input type="range" min="0" max="60" value="${S.maxKm}" data-field="maxKm"></label>
            <div class="torre-fbtns">
              <button type="button" class="btn sm ${S.favoritesOnly ? 'primary' : 'soft'}" data-act="favs-only">☆ Favoritas</button>
              <button type="button" class="btn sm soft" data-act="refresh">🔄</button>
              <button type="button" class="btn sm soft" data-act="drive">🚗</button>
              <button type="button" class="btn sm soft" data-act="reset">✕</button>
            </div>
          </div>
          ${stats ? `<div class="torre-kpis">
            <div><small>Mínimo</small><b>${C.fmtL(stats.min)}</b></div>
            <div><small>Media</small><b>${C.fmtL(stats.avg)}</b></div>
          </div>` : ''}
        </aside>

        <section class="torre-center">
          <div class="torre-topbar">
            <select class="torre-mob-sel" data-field="province" aria-label="Provincia"><option value="">Todas</option>${C.provinces().map(pr => `<option value="${esc(pr)}" ${pr === S.province ? 'selected' : ''}>${esc(pr)}</option>`).join('')}</select>
            <select class="torre-mob-sel" data-field="fuel" aria-label="Combustible">${C.fuelsAvailable().map(f => `<option value="${esc(f.id)}" ${f.id === S.fuel ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}</select>
            <input type="search" placeholder="Buscar estación, calle o localidad (/)…" value="${esc(S.q)}" data-field="q">
            <select data-field="mapStyle" aria-label="Estilo mapa">${GoogleMap.MAP_STYLES.map(s => `<option value="${esc(s.id)}" ${s.id === S.mapStyle ? 'selected' : ''}>${esc(s.id)}</option>`).join('')}</select>
            ${legendHtml()}
            ${S.apiDown ? '<span class="api-status-bad">● API 503</span>' : ''}
          </div>
          <div class="torre-body" id="towerCenterBody"></div>
        </section>

        <aside class="torre-inspector">
          <div class="segmented mb2">
            <button type="button" class="${ui.inspTab === 'ficha' ? 'on' : ''}" data-insp-tab="ficha">Ficha</button>
            <button type="button" class="${ui.inspTab === 'insights' ? 'on' : ''}" data-insp-tab="insights">Insights</button>
          </div>
          <div class="torre-insp-body" id="towerInspectorBody"></div>
        </aside>

        <nav class="m3-bottom-nav torre-mobile-nav">
          ${[
            ['explorar', '🗺️', 'Mapa'],
            ['tabla', '📋', 'Tabla'],
            ['comparar', '🧮', 'Comparar'],
            ['ia', '🤖', 'IA'],
            ['config', '⚙️', 'Config'],
          ].map(([id, ico, lbl]) => `
            <button type="button" class="m3-nav-btn ${p === id ? 'on' : ''}" data-tpanel="${id}">
              <span class="m3-pill">${ico}</span><small>${lbl}</small>
            </button>
          `).join('')}
        </nav>
      </div>`;

    const center = $('#towerCenterBody', ui.root);
    if (p === 'explorar') {
      center.innerHTML = `<div class="torre-split"><div class="torre-list"></div><div class="torre-map"></div></div>`;
      renderCardsList($('.torre-list', center), { withHero: true, withPager: true });
      ensureMap('tower', $('.torre-map', center));
    } else if (p === 'tabla') {
      center.innerHTML = '<div class="gu-scroll" style="padding:12px"></div>';
      renderTable5Col(center.firstElementChild, { paginate: true });
    } else if (p === 'comparar') {
      center.innerHTML = '<div class="gu-scroll"></div>';
      renderDualCompare(center.firstElementChild);
    } else if (p === 'plan') {
      center.innerHTML = '<div class="gu-scroll"></div>';
      renderPlanPanel(center.firstElementChild);
    } else if (p === 'asistente') {
      center.innerHTML = '<div class="gu-scroll"></div>';
      renderAssistantPanel(center.firstElementChild);
    } else if (p === 'ia') {
      center.innerHTML = '<div class="gu-fill"></div>';
      ui.iaCtl = F.iaPanel(center.firstElementChild, { onOpenStation: openDetail, onToast: toast });
    } else if (p === 'config') {
      center.innerHTML = '<div class="gu-scroll"></div>';
      ui.cfgCtl = F.configPanel(center.firstElementChild, {
        onDataChanged: () => { if (ui.iaCtl) ui.iaCtl.refresh(); },
        onTheme: applyTheme,
        onReset: () => { applyTheme(); repaintAll(); },
        onToast: toast,
        onPushTest: (fav, dir) => toast(`🔔 ${fav.name} ${dir}`, { actionLabel: 'Ver', onAction: () => openDetail(fav.id) }),
      });
    }
    if (!ui.selId && C.list().length) ui.selId = C.list()[0].id;
    renderTowerInspector();
  }

  /* === SHELL 3: Una App Evolucionada (Paridad 100% kebab-case) ========= */
  function renderShellEvolucion() {
    const tab = S.lastTab || 'tab-both';
    ui.root.innerHTML = `
      <div class="app shell-evo ${tab}">
        <div class="toolbar">${filtersBarHtml()}</div>
        <div class="content">
          <div class="evo-map-pane"><div class="gu-fill" id="evoMapHost"></div></div>
          <div class="evo-table-pane"><div class="gu-scroll" id="evoTableHost"></div></div>
          <div class="evo-both-pane">
            <div class="evo-both-map" id="evoBothMap"></div>
            <div class="evo-both-tbl" id="evoBothTbl"></div>
          </div>
          <div class="evo-ia-pane"><div class="gu-fill" id="evoIaHost"></div></div>
          <div class="evo-cfg-pane"><div class="gu-scroll" id="evoCfgHost"></div></div>
        </div>
        <div class="bottom-tabs">
          ${[
            ['tab-map', '🗺️ Mapa'],
            ['tab-table', '📋 Tabla'],
            ['tab-both', '👁️ Ambos'],
            ['tab-ia', '🤖 IA'],
            ['tab-config', '⚙️ Config'],
          ].map(([id, lbl]) => `<button type="button" class="tab-btn ${tab === id ? 'active' : ''}" data-tab="${id}">${lbl}</button>`).join('')}
        </div>
      </div>`;

    if (tab === 'tab-map') {
      ensureMap('evoMap', $('#evoMapHost', ui.root));
    } else if (tab === 'tab-table') {
      const host = $('#evoTableHost', ui.root);
      host.innerHTML = `<div class="evo-quick-strip">
        <button type="button" class="btn sm soft" data-act="plan-modal">⛽ Plan & Trayecto</button>
        <button type="button" class="btn sm soft" data-act="assist-modal">✨ Asistente</button>
        <button type="button" class="btn sm soft" data-act="insights-modal">📊 Insights</button>
      </div><div id="evoTblInner"></div>`;
      renderTable5Col($('#evoTblInner', host), { paginate: true });
    } else if (tab === 'tab-both') {
      ensureMap('evoBoth', $('#evoBothMap', ui.root));
      renderTable5Col($('#evoBothTbl', ui.root), { paginate: false });
    } else if (tab === 'tab-ia') {
      ui.iaCtl = F.iaPanel($('#evoIaHost', ui.root), { onOpenStation: openDetail, onToast: toast });
    } else if (tab === 'tab-config') {
      ui.cfgCtl = F.configPanel($('#evoCfgHost', ui.root), {
        onDataChanged: () => { if (ui.iaCtl) ui.iaCtl.refresh(); },
        onTheme: applyTheme,
        onReset: () => { applyTheme(); repaintAll(); },
        onToast: toast,
        onPushTest: (fav, dir) => toast(`🔔 ${fav.name} ${dir}`, { actionLabel: 'Ver', onAction: () => openDetail(fav.id) }),
      });
    }
  }

  /* === Repintado y Eventos globales ==================================== */
  function repaintAll() {
    if (ui.layout === 'pulso-mapa') renderShellPulso();
    else if (ui.layout === 'torre-control') renderShellTorre();
    else renderShellEvolucion();
  }

  function bindEvents() {
    document.addEventListener('click', (e) => {
      const nav = e.target.closest('[data-nav]');
      if (nav) { ui.activeNav = nav.dataset.nav; S.lastView = ui.activeNav; C.save(); repaintAll(); return; }

      const tp = e.target.closest('[data-tpanel]');
      if (tp) { ui.towerPanel = tp.dataset.tpanel; repaintAll(); return; }

      const insp = e.target.closest('[data-insp-tab]');
      if (insp) { ui.inspTab = insp.dataset.inspTab; renderTowerInspector(); return; }

      const tb = e.target.closest('[data-tab]');
      if (tb) { S.lastTab = tb.dataset.tab; C.save(); repaintAll(); return; }

      const actEl = e.target.closest('[data-act]');
      if (actEl) {
        const a = actEl.dataset.act;
        if (a === 'fav') { e.stopPropagation(); C.toggleFav(actEl.dataset.id); repaintAll(); return; }
        if (a === 'cmp-toggle') { e.stopPropagation(); C.toggleCompare(actEl.dataset.id); repaintAll(); toast('Comparador actualizado'); return; }
        if (a === 'detail') { openDetail(actEl.dataset.id); return; }
        if (a === 'car-pick') { ui.selId = actEl.dataset.id; if (ui.maps.pulso) ui.maps.pulso.openPopup(ui.selId); return; }
        if (a === 'pick-prov') { S.province = actEl.dataset.val; S.locality = ''; C.save(); repaintAll(); return; }
        if (a === 'favs-only') { S.favoritesOnly = !S.favoritesOnly; ui.pager = 0; C.save(); repaintAll(); return; }
        if (a === 'compare-favs') { openCompareModal('favs'); return; }
        if (a === 'plan-modal') { openOverlay('Planificador & Trayecto', renderPlanPanel); return; }
        if (a === 'assist-modal') { openOverlay('Asistente guiado', renderAssistantPanel); return; }
        if (a === 'insights-modal') { openOverlay('Insights de zona', renderInsightsPanel); return; }
        if (a === 'drive') { openDriveMode(); return; }
        if (a === 'cmdk') { openCommandPalette(); return; }
        if (a === 'geoloc') { C.resetLocation(); toast('Ubicación GPS restaurada: ' + D.USER.label); repaintAll(); return; }
        if (a === 'search-toggle') {
          ui.searchOpen = !ui.searchOpen; repaintAll();
          if (ui.searchOpen) { const inp = $('[data-field="q"]', ui.root); if (inp) inp.focus(); }
          return;
        }
        if (a === 'refresh') { const r = C.refreshCurrentData(); toast(r.message); repaintAll(); return; }
        if (a === 'reset') {
          S.locality = ''; S.brands = []; S.maxKm = 0; S.q = ''; S.favoritesOnly = false; S.cheapOnly = false;
          ui.searchOpen = false; ui.brandsOpen = false; ui.pager = 0; C.save(); repaintAll(); return;
        }
        if (a === 'brands-pop') { ui.brandsOpen = !ui.brandsOpen; repaintAll(); return; }
        if (a === 'brands-all') { S.brands = []; C.save(); repaintAll(); return; }
        if (a === 'brands-none') { S.brands = ['__NONE__']; C.save(); repaintAll(); return; }
        if (a === 'cycle-sheet') {
          ui.sheetState = ui.sheetState === 'peek' ? 'half' : ui.sheetState === 'half' ? 'full' : 'peek';
          const sh = $('.pulso-sheet', ui.root);
          if (sh) sh.className = 'pulso-sheet ' + ui.sheetState;
          return;
        }
        if (a === 'sort') {
          const col = actEl.dataset.col;
          if (S.sort === col) S.dir = S.dir === 'asc' ? 'desc' : 'asc';
          else { S.sort = col; S.dir = 'asc'; }
          C.save(); repaintAll(); return;
        }
        if (a === 'page') { ui.pager += Number(actEl.dataset.dir); repaintAll(); return; }
        if (a === 'push-quick') {
          const fav = D.favorites()[0] || D.STATIONS[0];
          C.addPushLog(`🔔 Comprobación manual: ${fav.name}`);
          toast(`🔔 Alerta activa para ${D.favorites().length} favoritas`, { actionLabel: 'Ver', onAction: () => openDetail(fav.id) });
          return;
        }
      }
    });

    document.addEventListener('change', (e) => {
      const fld = e.target.closest('[data-field]');
      if (fld) {
        const k = fld.dataset.field;
        if (k === 'province') { S.province = fld.value; S.locality = ''; ui.pager = 0; }
        else if (k === 'maxKm' || k === 'pageSize') { S[k] = Number(fld.value) || 0; ui.pager = 0; }
        else S[k] = fld.value;
        C.save();
        repaintAll();
        return;
      }
      const bchk = e.target.closest('[data-brand-chk]');
      if (bchk) {
        const checked = $$('[data-brand-chk]:checked', ui.root).map(x => x.value);
        S.brands = checked;
        ui.pager = 0;
        C.save();
        repaintAll();
      }
    });

    document.addEventListener('input', (e) => {
      const fld = e.target.closest('[data-field="q"]');
      if (fld) {
        S.q = fld.value;
        ui.pager = 0;
        C.save();
        const pos = fld.selectionStart;
        repaintAll();
        const nextInp = $('[data-field="q"]', ui.root);
        if (nextInp) { nextInp.focus(); try { nextInp.setSelectionRange(pos, pos); } catch (er) {} }
      }
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCommandPalette();
      } else if (e.key === 'Escape') {
        closeOverlay();
        const pal = $('#guCmdK'); if (pal) pal.classList.remove('on');
      }
    });
  }

  function mount({ layout = 'pulso-mapa' } = {}) {
    ui.layout = layout;
    ui.root = $('#app');
    C.load();
    applyTheme();
    bindEvents();
    repaintAll();
  }

  return { mount, openDetail, openCompareModal, openDriveMode, openCommandPalette, toast };
})();
