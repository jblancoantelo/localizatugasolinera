// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const ESR_ATTR = '&copy; <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics';
const CARTO_ATTR = OSM_ATTR + ', &copy; <a href="https://carto.com/">CARTO</a>';

// Clave gratuita de CARTO Basemaps (carto.com/basemaps/apikey, 5M tiles/mes).
// Sin `?key=` sus raster devuelven 200 con un tile de marca de agua ("API KEY
// REQUIRED", ETag "wm-…") y el mapa queda en gris: no dispara `tileerror`,
// así que el respaldo por errores no llegaría a actuar.
const CARTO_KEY = 'cb1_4eok_1_be0aa666556b7dfa7d95aea0';
const CARTO_QS = '?key=' + CARTO_KEY;

// Cada vista admite varios proveedores (`urls`): si el primero no devuelve tiles
// (host bloqueado, adblock, caída) se pasa al siguiente en vez de dejar el mapa
// en gris. Una entrada puede ser una URL o { url, attribution, maxNativeZoom }.
const TILE_CONFIGS = {
  satellite: {
    urls: [
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
    ],
    opts: { maxZoom: 19, attribution: ESR_ATTR }
  },
  hybrid: {
    urls: [
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
    ],
    opts: { maxZoom: 19, attribution: ESR_ATTR },
    overlay: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      opts: { maxZoom: 19, attribution: '&copy; Esri' }
    }
  },
  street: {
    urls: [
      { url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png' + CARTO_QS, attribution: CARTO_ATTR },
      { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', attribution: ESR_ATTR },
      { url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: OSM_ATTR }
    ],
    opts: { maxZoom: 19 }
  },
  standard: {
    urls: [
      { url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: OSM_ATTR },
      { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', attribution: ESR_ATTR }
    ],
    opts: { maxZoom: 19 }
  },
  hot: {
    urls: [
      { url: 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', attribution: OSM_ATTR + ', <a href="https://www.hotosm.org">HOT</a>' },
      { url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: OSM_ATTR }
    ],
    opts: { maxZoom: 19 }
  },
  cycling: {
    urls: [
      { url: 'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png', attribution: OSM_ATTR + ', <a href="https://www.cyclosm.org">CyclOSM</a>' },
      { url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: OSM_ATTR }
    ],
    opts: { maxZoom: 19 }
  },
  dark: {
    urls: [
      { url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png' + CARTO_QS, attribution: CARTO_ATTR },
      { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', attribution: ESR_ATTR }
    ],
    opts: { maxZoom: 19 }
  },
  topo: {
    urls: [
      { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', attribution: ESR_ATTR },
      { url: 'https://tile.opentopomap.org/{z}/{x}/{y}.png', attribution: OSM_ATTR + ', &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)', maxNativeZoom: 17 },
      { url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: OSM_ATTR }
    ],
    opts: { maxZoom: 19 }
  },
  natgeo: {
    urls: [
      { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}', attribution: '&copy; Esri, National Geographic, Esri, DeLorme, NAVTEQ', maxNativeZoom: 12 },
      { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', attribution: ESR_ATTR }
    ],
    opts: { maxZoom: 19 }
  },
  relief: {
    urls: [
      { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}', attribution: '&copy; Esri' },
      { url: 'https://services.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}', attribution: '&copy; Esri' }
    ],
    opts: { maxZoom: 19 }
  }
};

// Índice de proveedor que ya funcionó en esta sesión: evita reintentar el
// host que falló cada vez que se cambia de vista.
const TILE_URL_PREFERRED = {};

function popupHtml(d) {
  const items = [];
  for (const [name, key] of FUEL_NAMES) {
    const display = getFuelPriceDisplay(d, key);
    if (display !== null) {
      const dv = getDiscountedFuelPrice(d, key);
      items.push(`<span><span class="dot ${fuelColor(dv)}"></span> ${name}</span><span>${display}</span>`);
    }
  }
  const isFav = STATE.favorites.includes(d.IDEESS);
  const siteId = escapeHtml(d.IDEESS);
  const star = `<span class="fav-btn${isFav ? ' on' : ''}" data-id="${siteId}">${isFav ? '★' : '☆'}</span> `;
  const fuelsHtml = items.length ? `<div class="popup-fuels">${items.join('')}</div>` : '';
  const route = stationRouteUrl(d.Latitud, d['Longitud (WGS84)']);
  const routeHtml = route
    ? `<a class="popup-route" href="${route}" target="_blank" rel="noopener noreferrer">🧭 Cómo llegar</a>`
    : '';
  return `<div class="popup-container">
  <div class="popup-tab-content" data-ptab-content="info">
    <div class="popup-head">
      <strong>${star}${escapeHtml(d.Rótulo||'')}</strong>
      ${routeHtml}
    </div>
    <div class="popup-addr">${escapeHtml(d.Dirección||'')}, ${escapeHtml(d.Localidad||'')}</div>
    ${fuelsHtml}
  </div>
  <div class="popup-tab-content" data-ptab-content="history" style="display:none" data-id="${siteId}">
    <div style="display:flex;gap:4px;margin-bottom:6px">
      <select class="popup-history-fuel"></select>
      <select class="popup-history-days">
        ${HISTORY_DAYS_OPTIONS.map(d => `<option value="${d}"${d === clampHistoryDays(STATE.historyDays) ? ' selected' : ''}>${d}d</option>`).join('')}
      </select>
    </div>
    <div class="popup-chart-wrap">
      <canvas class="popup-price-chart"></canvas>
      <div class="popup-history-loading">Cargando histórico...</div>
      <div class="popup-history-error" style="display:none"></div>
      <div class="popup-history-meta"></div>
    </div>
  </div>
  <div class="popup-tabs">
    <button class="popup-tab active" data-ptab="info">Información</button>
    <button class="popup-tab" data-ptab="history">Histórico</button>
  </div>
</div>`;
}

function initMap() {
  STATE.map = L.map('map').setView([40.4168, -3.7038], 6);
  setTileLayer(STATE.selectedTile);
  // Al reabrir un popup, Leaflet reutiliza el mismo nodo: si la gráfica se pintó
  // con el popup cerrado/hundido hay que repintarla con el tamaño real.
  STATE.map.on('popupopen', e => {
    const el = e.popup.getElement();
    if (el) requestAnimationFrame(() => redrawPopupCharts(el));
  });
  window.addEventListener('resize', () => {
    if (!STATE.map) return;
    requestAnimationFrame(() => redrawPopupCharts());
  });
}

function setTileLayer(name, urlIdx) {
  const cfg = TILE_CONFIGS[name] || TILE_CONFIGS.satellite;
  const entries = cfg.urls;
  let idx = urlIdx != null ? urlIdx : (TILE_URL_PREFERRED[name] || 0);
  if (idx < 0 || idx >= entries.length) idx = 0;
  const entry = typeof entries[idx] === 'string' ? { url: entries[idx] } : entries[idx];

  if (STATE.tileLayer) STATE.map.removeLayer(STATE.tileLayer);
  if (STATE.tileOverlay) { STATE.map.removeLayer(STATE.tileOverlay); STATE.tileOverlay = null; }

  const layer = L.tileLayer(entry.url, Object.assign({}, cfg.opts, entry));
  let ok = 0, errors = 0;
  layer.on('tileload', () => { ok++; TILE_URL_PREFERRED[name] = idx; });
  if (entries.length > 1) {
    layer.on('tileerror', () => {
      errors++;
      if (ok === 0 && errors >= 4 && STATE.tileLayer === layer && idx < entries.length - 1) {
        setTileLayer(name, idx + 1);
      }
    });
  }
  layer.addTo(STATE.map);
  STATE.tileLayer = layer;
  STATE.selectedTile = name;

  if (cfg.overlay) {
    STATE.tileOverlay = L.tileLayer(cfg.overlay.url, cfg.overlay.opts).addTo(STATE.map);
  }
}

function updateUserMarker(lat, lng) {
  const s = STATE;
  if (s.userMarker) { s.map.removeLayer(s.userMarker); s.userMarker = null; }
  if (lat === null || lng === null) return;
  s.userMarker = L.circleMarker([lat, lng], {
    radius: 12,
    fillColor: '#1a73e8',
    color: '#fff',
    weight: 3,
    opacity: 1,
    fillOpacity: 0.85
  });
  s.userMarker.bindPopup('<strong>Tu ubicación</strong>');
  s.userMarker.addTo(s.map);
}

// La vista de mapa solo se ve en estas pestañas: abrir un popup con el mapa
// oculto (display:none) hace que Leaflet mida su contenido a 0 y el fondo
// blanco salga recortado al volver. Se abre cuando el mapa ya tiene tamaño.
function mapTabActive() {
  return STATE.activeTab === 'tab-map' || STATE.activeTab === 'tab-both';
}

function updateMarkers(fitBounds, onMarkerClick) {
  const s = STATE;
  const previous = s.markerMap || {};
  const next = {};
  const markers = [];
  const bounds = [];
  s.filtered.forEach(d => {
    const lat = parseFloat(norm(d.Latitud));
    const lng = parseFloat(norm(d['Longitud (WGS84)']));
    if (isNaN(lat)||isNaN(lng)) return;
    const p = getSelectedFuelPrice(d);
    const isSelected = d.IDEESS === s.selectedId;
    const radius = isSelected ? 14 : 9;
    const fillColor = isSelected ? '#ffeb3b' : fuelColorHex(p);
    const color = isSelected ? '#d50000' : '#000';
    const weight = isSelected ? 3 : 2;

    let m = previous[d.IDEESS];
    if (m) {
      // Reutilizar la capa evita destruir y recrear cientos de marcadores (y
      // sus popups) en cada render; solo cambia posición, estilo y contenido.
      m.setLatLng([lat, lng]);
      m.setRadius(radius);
      m.setStyle({ fillColor, color, weight, opacity: 1, fillOpacity: 1 });
      m.setPopupContent(popupHtml(d));
    } else {
      m = L.circleMarker([lat, lng], {
        radius: radius,
        fillColor: fillColor,
        color: color,
        weight: weight,
        opacity: 1,
        fillOpacity: 1
      });
      m.bindPopup(popupHtml(d), { maxWidth: 320 });
      m.on('click', () => {
        s.selectedId = d.IDEESS;
        if (onMarkerClick) onMarkerClick(d.IDEESS);
      });
      m.addTo(s.map);
    }
    next[d.IDEESS] = m;
    markers.push(m);
    bounds.push([lat,lng]);
  });

  // Solo se retiran las capas que ya no pasan el filtro.
  Object.keys(previous).forEach(id => {
    if (!next[id]) s.map.removeLayer(previous[id]);
  });

  s.markerMap = next;
  s.markers = markers;
  if (s.selectedId && s.markerMap[s.selectedId] && mapTabActive()) {
    s.markerMap[s.selectedId].openPopup();
  }
  if (fitBounds && bounds.length) s.map.fitBounds(bounds, { padding: [20,20], maxZoom: 14 });
}

// Una gráfica solo se puede pintar bien si su canvas tiene layout. Si el popup
// está cerrado, el mapa oculto (otra pestaña) o su tab de Histórico no está
// activo, getBoundingClientRect() da 0 y el dibujo saldría con el tamaño de
// respaldo de chartSetupCanvas() (se veía cortado al volver al mapa). En ese
// caso se guarda la serie y se repinta en cuanto vuelve a ser visible.
function canDrawPopupChart(canvas) {
  if (!canvas.isConnected) return false;
  const rect = canvas.getBoundingClientRect();
  return rect.width >= 1 && rect.height >= 1;
}

function redrawPopupCharts(root) {
  const scope = root || document;
  scope.querySelectorAll('.popup-price-chart').forEach(canvas => {
    if (canvas._chartData && canvas._chartData.length) {
      drawPopupPriceChart(canvas, canvas._chartData);
    }
  });
}

function drawPopupPriceChart(canvas, data) {
  if (!data || !data.length) return;
  canvas._chartData = data;
  if (!canDrawPopupChart(canvas)) return;
  canvas._chartHoverKey = '';

  const { ctx, W, H } = chartSetupCanvas(canvas);

  const PAD = { top: 14, right: 14, bottom: 18, left: 38 };
  const plotW = Math.max(1, W - PAD.left - PAD.right);
  const plotH = Math.max(1, H - PAD.top - PAD.bottom);

  let minP = Infinity, maxP = -Infinity;
  data.forEach(d => { if (d.price < minP) minP = d.price; if (d.price > maxP) maxP = d.price; });
  const range = maxP - minP;
  const pad = Math.max(range * 0.1, 0.005);
  minP -= pad;
  maxP += pad;

  const xPos = i => PAD.left + (i / Math.max(1, data.length - 1)) * plotW;
  const yPos = p => PAD.top + plotH - ((p - minP) / (maxP - minP)) * plotH;

  const indices = chartIndices(data, 6);
  ctx.strokeStyle = '#e8e8e8';
  ctx.lineWidth = 1;
  const gridCount = 3;
  for (let i = 0; i <= gridCount; i++) {
    const y = PAD.top + (i / gridCount) * plotH;
    ctx.beginPath();
    ctx.moveTo(PAD.left, y);
    ctx.lineTo(W - PAD.right, y);
    ctx.stroke();
    const price = maxP - (i / gridCount) * (maxP - minP);
    ctx.fillStyle = '#999';
    ctx.font = '9px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(price.toFixed(3).replace('.', ','), PAD.left - 8, y);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '8px system-ui, sans-serif';
  for (let i = 0; i < indices.length; i++) {
    const idx = indices[i];
    const d = data[idx];
    if (!d) continue;
    const parts = String(d.date).split('-');
    const dd = parseInt(parts[0], 10);
    const mm = parseInt(parts[1], 10);
    ctx.fillStyle = '#999';
    ctx.fillText(dd + '-' + mm, xPos(idx), H - PAD.bottom + 3);
  }

  ctx.strokeStyle = '#1a73e8';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  data.forEach((d, i) => {
    const x = xPos(i);
    const y = yPos(d.price);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  const { minD, maxD } = chartMinMax(data);

  const points = data.map((d, i) => ({
    x: xPos(i), y: yPos(d.price), price: d.price, date: d.date
  }));
  canvas._chartPoints = points;

  data.forEach((d, i) => {
    const x = xPos(i);
    const y = yPos(d.price);
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    if (d === maxD && maxD !== minD) ctx.fillStyle = '#c62828';
    else if (d === minD) ctx.fillStyle = '#2e7d32';
    else ctx.fillStyle = '#1a73e8';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  data.forEach((d, i) => {
    const x = xPos(i);
    const y = yPos(d.price);
    if (d === minD) {
      ctx.fillStyle = '#2e7d32';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(d.price.toFixed(3).replace('.', ',') + '▼', x, y - 4);
    } else if (d === maxD && maxD !== minD) {
      ctx.fillStyle = '#c62828';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('▲' + d.price.toFixed(3).replace('.', ','), x, y + 4);
    } else {
      ctx.fillStyle = '#555';
      ctx.font = '8px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(d.price.toFixed(3).replace('.', ','), x, y - 5);
    }
  });

  if (!canvas._chartTooltipAttached) {
    canvas._chartTooltipAttached = true;
    canvas.addEventListener('mousemove', onPopupChartHover);
    canvas.addEventListener('mouseleave', onPopupChartLeave);
  }
}

function onPopupChartHover(e) {
  const canvas = e.target;
  const rect = canvas.getBoundingClientRect();
  const nearest = chartNearestPoint(canvas._chartPoints, e.clientX - rect.left, e.clientY - rect.top, 12);
  const key = chartHoverKey(nearest);
  if (key === (canvas._chartHoverKey || '')) return;

  drawPopupPriceChart(canvas, canvas._chartData);
  canvas._chartHoverKey = key;
  if (nearest) drawTooltip(canvas, nearest);
}

function onPopupChartLeave(e) {
  const canvas = e.target;
  if (!canvas._chartData || !canvas._chartHoverKey) return;
  drawPopupPriceChart(canvas, canvas._chartData);
}

async function loadPopupChartForFuel(container, station, fuelName) {
  const wrap = container.querySelector('.popup-chart-wrap');
  const canvas = wrap.querySelector('.popup-price-chart');
  const loadingEl = wrap.querySelector('.popup-history-loading');
  const errorEl = wrap.querySelector('.popup-history-error');
  const metaEl = wrap.querySelector('.popup-history-meta');
  const s = STATE;
  const daysEl = container.querySelector('.popup-history-days');
  const days = clampHistoryDays(daysEl ? daysEl.value : STATE.historyDays);
  loadingEl.style.display = 'flex';
  loadingEl.textContent = 'Cargando histórico...';
  errorEl.style.display = 'none';
  if (metaEl) metaEl.textContent = '';
  try {
    if (!window._historyCache || window._historyCache.province !== s.selectedProv || window._historyCache.days !== days) {
      const data = await fetchProvinceHistory(s.selectedProv, days, (done, total) => {
        loadingEl.textContent = 'Cargando histórico… ' + done + ' de ' + total + ' días';
      });
      const stats = getHistoryFetchStats(s.provinceIdMap[s.selectedProv], days);
      window._historyCache = { province: s.selectedProv, days, data, missing: stats ? stats.missing.length : 0, stats };
    }
    const stationData = window._historyCache.data;
    const histOnly = getStationHistory(stationData, station.IDEESS, fuelName);
    const history = appendTodayPrice(histOnly, station, fuelName);
    if (history.length < 2) {
      loadingEl.style.display = 'none';
      errorEl.textContent = historyChartMessage(s.provinceIdMap[s.selectedProv], days);
      errorEl.style.display = 'flex';
      return;
    }
    loadingEl.style.display = 'none';
    historyChartMeta(metaEl, histOnly.length, days);
    const sliced = history.slice(-days);
    requestAnimationFrame(() => drawPopupPriceChart(canvas, sliced));
  } catch (e) {
    loadingEl.style.display = 'none';
    errorEl.textContent = 'Error: ' + (e.message || 'desconocido');
    errorEl.style.display = 'flex';
  }
}

async function loadPopupHistory(container, stationId) {
  const fuelSelect = container.querySelector('.popup-history-fuel');
  const s = STATE;
  if (!s.selectedProv) { container.dataset.loaded = '1'; return; }
  const station = s.data.find(x => x.IDEESS === stationId);
  if (!station) { container.dataset.loaded = '1'; return; }
  const fuelName = populateHistoryFuelSelect(fuelSelect, station, s.selectedFuel);
  await loadPopupChartForFuel(container, station, fuelName);
  container.dataset.loaded = '1';
}
