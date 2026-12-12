// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

/* ============================================================================
   GoogleMap — Mapa sintético offline con 10 estilos, radio, punto manual
   y popup interactivo con pestañas Información / Histórico (canvas 7d)
   ----------------------------------------------------------------------------
   No usa Leaflet ni red: funciona en file:// y genera capturas reproducibles.
   ========================================================================== */
const GoogleMap = (() => {
  'use strict';

  const D = GoogleData;

  /* 10 estilos de mapa en orden A-Z (igual que index.html; Satélite por defecto) */
  const MAP_STYLES = [
    { id: 'Calle',                bg: '#ebe6dc', road: '#ffffff', road2: '#f7d89c', water: '#b8dbf5', park: '#cfe7c6', text: '#374151', sat: false },
    { id: 'Ciclismo',             bg: '#e6ece4', road: '#ffffff', road2: '#8dc68a', water: '#a7d7f4', park: '#bfe0b5', text: '#24422a', sat: false },
    { id: 'Estándar',             bg: '#ede8de', road: '#ffffff', road2: '#f9e49e', water: '#aad3df', park: '#c8e6bd', text: '#333b44', sat: false },
    { id: 'Humanitario',          bg: '#f2ece1', road: '#fffdf8', road2: '#e9c496', water: '#b5d6e6', park: '#d8e5c8', text: '#4a3d31', sat: false },
    { id: 'NatGeo',               bg: '#efe8d5', road: '#fcf8ee', road2: '#e2be79', water: '#9dcde0', park: '#d4e2ba', text: '#3c3424', sat: false },
    { id: 'Oscuro',               bg: '#151d26', road: '#273444', road2: '#37485d', water: '#0e2236', park: '#172a23', text: '#9fb1c4', sat: false },
    { id: 'Relieve',              bg: '#e2e4d8', road: '#f7f7f0', road2: '#dfc690', water: '#a2cbe2', park: '#c2dab4', text: '#323a32', sat: false },
    { id: 'Satélite',             bg: '#1c2b22', road: '#516058', road2: '#7a7558', water: '#112c3f', park: '#243c2c', text: '#dce7dd', sat: true  },
    { id: 'Satélite con nombres', bg: '#1e2f26', road: '#5d6d64', road2: '#8b8361', water: '#133247', park: '#284231', text: '#eef5ee', sat: true  },
    { id: 'Topográfico',          bg: '#ebe7da', road: '#ffffff', road2: '#e4b97c', water: '#a4d0e4', park: '#cae2be', text: '#3b372c', sat: false },
  ];

  function styleMeta(id) {
    return MAP_STYLES.find(s => s.id === id) || MAP_STYLES.find(s => s.id === 'Satélite');
  }

  function create(host, opts = {}) {
    const state = {
      stations: opts.stations || [],
      fuel: opts.fuel || 'Gasóleo A',
      style: opts.style || 'Satélite',
      maxKm: opts.maxKm || 0,
      selectedId: null,
      manualMode: false,
      zoom: 1,
      popupId: null,
      popupTab: 'info',
      popupFuel: null,
      popupDays: D.HISTORY_POPUP_DEFAULT,
    };

    const listeners = { marker: [], manual: [], action: [] };
    const emit = (ev, payload) => (listeners[ev] || []).forEach(fn => fn(payload));

    host.innerHTML = `
      <div class="gm-root">
        <svg class="gm-bg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg>
        <div class="gm-radius" hidden></div>
        <div class="gm-user" title="Tu ubicación"><span class="gm-user-dot"></span></div>
        <div class="gm-pins"></div>
        <div class="gm-popup" hidden></div>
        <div class="gm-hud">
          <div class="gm-zoom">
            <button type="button" data-gm="zin" title="Acercar">+</button>
            <button type="button" data-gm="zout" title="Alejar">−</button>
          </div>
          <button type="button" class="gm-manual-btn" data-gm="manual" title="Clic para fijar ubicación manual en el mapa">📍 Fijar punto</button>
        </div>
        <div class="gm-manual-banner" hidden>Toca en el mapa para fijar tu punto de referencia (o clic derecho en cualquier momento)</div>
      </div>`;

    const root = host.querySelector('.gm-root');
    const bgSvg = host.querySelector('.gm-bg');
    const pinsEl = host.querySelector('.gm-pins');
    const userEl = host.querySelector('.gm-user');
    const radiusEl = host.querySelector('.gm-radius');
    const popupEl = host.querySelector('.gm-popup');
    const manualBtn = host.querySelector('.gm-manual-btn');
    const manualBanner = host.querySelector('.gm-manual-banner');

    function bounds() {
      const pts = state.stations.map(s => ({ lat: s.lat, lng: s.lng }));
      pts.push({ lat: D.USER.lat, lng: D.USER.lng });
      if (!pts.length) return { minLat: 40.3, maxLat: 40.55, minLng: -3.9, maxLng: -3.55 };
      const lats = pts.map(p => p.lat), lngs = pts.map(p => p.lng);
      const padLat = Math.max(0.025, (Math.max(...lats) - Math.min(...lats)) * 0.18) / state.zoom;
      const padLng = Math.max(0.035, (Math.max(...lngs) - Math.min(...lngs)) * 0.18) / state.zoom;
      const cLat = (Math.max(...lats) + Math.min(...lats)) / 2;
      const cLng = (Math.max(...lngs) + Math.min(...lngs)) / 2;
      const spanLat = Math.max(0.04, (Math.max(...lats) - Math.min(...lats)) / 2 + padLat);
      const spanLng = Math.max(0.05, (Math.max(...lngs) - Math.min(...lngs)) / 2 + padLng);
      return { minLat: cLat - spanLat, maxLat: cLat + spanLat, minLng: cLng - spanLng, maxLng: cLng + spanLng };
    }

    function project(lat, lng, b) {
      const x = ((lng - b.minLng) / Math.max(0.001, b.maxLng - b.minLng)) * 100;
      const y = (1 - (lat - b.minLat) / Math.max(0.001, b.maxLat - b.minLat)) * 100;
      return { x: Math.max(5, Math.min(95, x)), y: Math.max(8, Math.min(92, y)) };
    }

    function unproject(pctX, pctY, b) {
      const lng = b.minLng + (pctX / 100) * (b.maxLng - b.minLng);
      const lat = b.minLat + (1 - pctY / 100) * (b.maxLat - b.minLat);
      return { lat, lng };
    }

    function drawBg() {
      const st = styleMeta(state.style);
      root.style.background = st.bg;
      const satGrid = st.sat
        ? `<g opacity="0.22">
             <rect x="40" y="30" width="140" height="90" fill="#2d4b37" rx="6"/>
             <rect x="220" y="180" width="180" height="120" fill="#294332" rx="8"/>
             <rect x="490" y="60" width="190" height="130" fill="#324e3a" rx="6"/>
             <rect x="520" y="290" width="210" height="140" fill="#284030" rx="8"/>
           </g>`
        : '';
      const labels = (st.id === 'Satélite') ? ''
        : `<g fill="${st.text}" opacity="0.55" font-size="12" font-family="system-ui,sans-serif" font-weight="600">
             <text x="140" y="160">Av. de la Castellana</text>
             <text x="470" y="240">M-30 · Circunvalación</text>
             <text x="270" y="395">Zona Centro</text>
           </g>`;
      bgSvg.innerHTML = `
        <rect width="800" height="500" fill="${st.bg}"/>
        ${satGrid}
        <ellipse cx="180" cy="140" rx="110" ry="70" fill="${st.park}" opacity="0.75"/>
        <ellipse cx="640" cy="360" rx="125" ry="85" fill="${st.park}" opacity="0.75"/>
        <path d="M-20,390 Q240,340 430,380 T830,310" fill="none" stroke="${st.water}" stroke-width="26" opacity="0.85"/>
        <path d="M-20,210 L820,165 M190,-10 L260,510 M510,-10 L460,510" fill="none" stroke="${st.road2}" stroke-width="8" stroke-linecap="round"/>
        <path d="M40,95 L760,115 M60,310 L750,275 M110,45 L130,470 M360,25 L345,480 M670,35 L645,465" fill="none" stroke="${st.road}" stroke-width="4" stroke-linecap="round"/>
        ${labels}`;
    }

    function drawPins() {
      const b = bounds();
      const stats = D.stats(state.stations, state.fuel);
      const uPos = project(D.USER.lat, D.USER.lng, b);
      userEl.style.left = uPos.x + '%';
      userEl.style.top = uPos.y + '%';
      userEl.title = D.USER.label + (D.USER.manual ? ' (manual)' : '');

      if (state.maxKm > 0) {
        const kmSpan = Math.max(1, (b.maxLat - b.minLat) * 111);
        const pctSize = Math.min(90, Math.max(14, (state.maxKm * 2 / kmSpan) * 100));
        radiusEl.hidden = false;
        radiusEl.style.left = uPos.x + '%';
        radiusEl.style.top = uPos.y + '%';
        radiusEl.style.width = pctSize + '%';
        radiusEl.style.paddingBottom = pctSize + '%';
      } else {
        radiusEl.hidden = true;
      }

      pinsEl.innerHTML = state.stations.map(st => {
        const p = D.finalPrice(st, state.fuel);
        const lvl = stats && p != null ? D.level(p, stats.lo, stats.hi) : 'mid';
        const pos = project(st.lat, st.lng, b);
        const sel = state.selectedId === st.id || state.popupId === st.id;
        return `<button type="button" class="gm-pin ${lvl} ${sel ? 'sel' : ''} ${st.fav ? 'fav' : ''}" data-pin="${st.id}"
          style="left:${pos.x}%;top:${pos.y}%" title="${st.name} · ${p != null ? p.toFixed(3).replace('.', ',') + ' €/L' : '—'}">
          ${st.fav ? '<span class="gm-star">★</span>' : ''}<span>${p != null ? p.toFixed(3).replace('.', ',') : '—'}</span>
        </button>`;
      }).join('');
    }

    function renderPopup() {
      if (!state.popupId) { popupEl.hidden = true; return; }
      const st = state.stations.find(s => s.id === state.popupId) || D.STATIONS.find(s => s.id === state.popupId);
      if (!st) { popupEl.hidden = true; return; }

      const avail = D.stationFuels(st);
      const defaultFuel = D.resolveFuelKey(st, state.fuel) || (avail[0] && avail[0].id) || 'Gasóleo A';
      if (!state.popupFuel || !avail.some(f => f.id === state.popupFuel)) state.popupFuel = defaultFuel;

      const p = D.finalPrice(st, state.popupFuel);
      const dto = D.brandMeta(st.brand).discount || 0;
      const bw = D.buyingWindow(st, state.popupFuel);

      popupEl.hidden = false;
      popupEl.innerHTML = `
        <div class="gm-pop-head">
          <div>
            <b>${st.name}</b>
            <small>${st.address} · ${st.city} · ${D.dist(D.kmFromUser(st))}</small>
          </div>
          <button type="button" class="gm-pop-x" data-gm-pop="close" aria-label="Cerrar">✕</button>
        </div>
        <div class="gm-pop-tabs">
          <button type="button" class="${state.popupTab === 'info' ? 'on' : ''}" data-gm-pop="tab-info">Información</button>
          <button type="button" class="${state.popupTab === 'hist' ? 'on' : ''}" data-gm-pop="tab-hist">Histórico</button>
        </div>
        <div class="gm-pop-body">
          ${state.popupTab === 'info' ? `
            <div class="gm-pop-price">
              <span class="gm-pop-num">${p != null ? p.toFixed(3).replace('.', ',') + ' €/L' : '—'}</span>
              <span class="gm-pop-fuel">${state.popupFuel}${dto ? ` · dto. −${dto} ¢` : ''}</span>
              ${bw.label ? `<span class="gm-pop-bw ${bw.state}">${bw.label}</span>` : ''}
            </div>
            <div class="gm-pop-grid">
              ${avail.slice(0, 6).map(f => `<div><span>${f.short}</span><b>${D.finalPrice(st, f.id).toFixed(3).replace('.', ',')} €</b></div>`).join('')}
            </div>
            <div class="gm-pop-actions">
              <button type="button" data-gm-pop="fav">${st.fav ? '★ Favorita' : '☆ Favorita'}</button>
              <button type="button" data-gm-pop="detail">Ver ficha</button>
              <button type="button" data-gm-pop="compare">Comparar</button>
            </div>
          ` : `
            <div class="gm-pop-combos">
              <select data-gm-pop="fuel" aria-label="Combustible histórico">
                ${avail.map(f => `<option value="${f.id}" ${f.id === state.popupFuel ? 'selected' : ''}>${f.id}</option>`).join('')}
              </select>
              <select data-gm-pop="days" aria-label="Días histórico">
                ${D.HISTORY_DAYS_OPTIONS.map(d => `<option value="${d}" ${d === state.popupDays ? 'selected' : ''}>${d} días</option>`).join('')}
              </select>
            </div>
            <div class="gm-pop-chartbox"><canvas class="gm-pop-canvas" data-h="128" data-w="250"></canvas></div>
            <div class="gm-pop-meta"></div>
          `}
        </div>`;

      if (state.popupTab === 'hist') {
        requestAnimationFrame(() => redrawPopupChart());
      }
    }

    function redrawPopupChart() {
      const cv = popupEl.querySelector('.gm-pop-canvas');
      if (!cv || popupEl.hidden) return;
      const rect = cv.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const st = state.stations.find(s => s.id === state.popupId) || D.STATIONS.find(s => s.id === state.popupId);
      if (!st) return;
      const res = D.seriesWithMeta(st, state.popupFuel, state.popupDays);
      GoogleChart.draw(cv, { series: [{ label: state.popupFuel, color: '#0b62d6', data: res.points }] });
      const meta = popupEl.querySelector('.gm-pop-meta');
      if (meta) {
        meta.textContent = `${res.validDays} de ${res.totalDays} días con datos · último punto hoy en vivo`;
      }
    }

    root.addEventListener('click', (e) => {
      const popBtn = e.target.closest('[data-gm-pop]');
      if (popBtn) {
        const act = popBtn.dataset.gmPop;
        if (act === 'close') { state.popupId = null; renderPopup(); drawPins(); return; }
        if (act === 'tab-info') { state.popupTab = 'info'; renderPopup(); return; }
        if (act === 'tab-hist') { state.popupTab = 'hist'; renderPopup(); return; }
        if (act === 'fav') { emit('action', { type: 'fav', id: state.popupId }); renderPopup(); drawPins(); return; }
        if (act === 'detail') { emit('action', { type: 'detail', id: state.popupId }); return; }
        if (act === 'compare') { emit('action', { type: 'compare', id: state.popupId }); return; }
        return;
      }

      const hud = e.target.closest('[data-gm]');
      if (hud) {
        const k = hud.dataset.gm;
        if (k === 'zin') { state.zoom = Math.min(3.5, state.zoom * 1.35); drawPins(); return; }
        if (k === 'zout') { state.zoom = Math.max(0.7, state.zoom / 1.35); drawPins(); return; }
        if (k === 'manual') {
          state.manualMode = !state.manualMode;
          manualBtn.classList.toggle('on', state.manualMode);
          manualBanner.hidden = !state.manualMode;
          return;
        }
      }

      const pin = e.target.closest('[data-pin]');
      if (pin) {
        state.popupId = pin.dataset.pin;
        state.selectedId = pin.dataset.pin;
        state.popupTab = 'info';
        state.popupFuel = null;
        drawPins();
        renderPopup();
        emit('marker', pin.dataset.pin);
        return;
      }

      if (state.manualMode && !e.target.closest('.gm-popup')) {
        const rect = root.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width) * 100;
        const py = ((e.clientY - rect.top) / rect.height) * 100;
        const coords = unproject(px, py, bounds());
        state.manualMode = false;
        manualBtn.classList.remove('on');
        manualBanner.hidden = true;
        emit('manual', coords);
      }
    });

    root.addEventListener('change', (e) => {
      const sel = e.target.closest('[data-gm-pop]');
      if (!sel) return;
      if (sel.dataset.gmPop === 'fuel') { state.popupFuel = sel.value; redrawPopupChart(); }
      if (sel.dataset.gmPop === 'days') { state.popupDays = Number(sel.value) || 7; redrawPopupChart(); }
    });

    root.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const rect = root.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * 100;
      const py = ((e.clientY - rect.top) / rect.height) * 100;
      emit('manual', unproject(px, py, bounds()));
    });

    drawBg();
    drawPins();

    return {
      MAP_STYLES,
      on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
      setStations(list) { state.stations = list || []; drawPins(); if (state.popupId) renderPopup(); },
      setFuel(f) { state.fuel = f; drawPins(); if (state.popupId) renderPopup(); },
      setStyle(s) { state.style = s; drawBg(); },
      setRadius(km) { state.maxKm = km || 0; drawPins(); },
      select(id) { state.selectedId = id; drawPins(); },
      openPopup(id) { state.popupId = id; state.selectedId = id; state.popupTab = 'info'; drawPins(); renderPopup(); },
      closePopup() { state.popupId = null; renderPopup(); drawPins(); },
      redrawPopupChart,
      refresh() { drawBg(); drawPins(); if (state.popupId) redrawPopupChart(); },
    };
  }

  return { MAP_STYLES, create };
})();
