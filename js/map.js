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

// Memoria de sesión del popup: al abrir otra estación se conserva la última
// pestaña, el combustible y los días elegidos en el histórico (aunque no
// coincidan con el filtro principal de la app).
function popupActiveTab() {
  return window._lastPopupTab === 'history' ? 'history' : 'info';
}

function popupHistoryDaysValue() {
  const days = window._lastPopupDays != null ? window._lastPopupDays : STATE.historyDays;
  return clampHistoryDays(days);
}

function popupHtml(d) {
  const isFav = STATE.favorites.includes(d.IDEESS);
  const siteId = escapeHtml(d.IDEESS);
  const activeTab = popupActiveTab();
  const activeInfo = activeTab === 'info';
  const activeDays = popupHistoryDaysValue();
  return `<div class="popup-container">
  <div class="popup-tab-content${activeInfo ? '' : ' is-hidden'}" data-ptab-content="info">
    <div class="station-info">${stationInfoHtml(d, isFav, false)}</div>
  </div>
  <div class="popup-tab-content${activeInfo ? ' is-hidden' : ''}" data-ptab-content="history" data-id="${siteId}">
    <div class="popup-chart-controls">
      <select class="popup-history-fuel"></select>
      <select class="popup-history-days">
        ${HISTORY_DAYS_OPTIONS.map(d => `<option value="${d}"${d === activeDays ? ' selected' : ''}>${d}d</option>`).join('')}
      </select>
    </div>
    <div class="popup-chart-wrap">
      <canvas class="popup-price-chart"></canvas>
      <div class="popup-history-loading">Cargando histórico...</div>
      <div class="popup-history-error is-hidden"></div>
      <div class="popup-history-meta"></div>
    </div>
  </div>
  <div class="popup-tabs">
    <button class="popup-tab${activeInfo ? ' active' : ''}" data-ptab="info">Información</button>
    <button class="popup-tab${activeInfo ? '' : ' active'}" data-ptab="history">Histórico</button>
  </div>
</div>`;
}

// Aplica una pestaña al popup y carga/repinta su histórico si hace falta.
function applyPopupTab(container, tabId) {
  const id = tabId === 'history' ? 'history' : 'info';
  window._lastPopupTab = id;
  container.querySelectorAll('.popup-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.ptab === id);
  });
  container.querySelectorAll('.popup-tab-content').forEach(c => {
    const on = c.dataset.ptabContent === id;
    c.classList.toggle('is-hidden', !on);
    c.style.display = on ? 'block' : 'none';
  });
  if (id === 'history') {
    const hc = container.querySelector('.popup-tab-content[data-ptab-content="history"]');
    if (hc && !hc.dataset.loaded) loadPopupHistory(hc, hc.dataset.id);
    else if (hc) redrawPopupCharts(hc);
  }
}

// Restaura la pestaña, los días y (al cargar el histórico) el combustible que
// quedaron elegidos en el último popup abierto.
function restorePopupState(root) {
  if (!root) return null;
  const container = root.classList && root.classList.contains('popup-container')
    ? root
    : root.querySelector && root.querySelector('.popup-container');
  if (!container) return null;
  const daysSel = container.querySelector('.popup-history-days');
  if (daysSel) {
    const days = popupHistoryDaysValue();
    if ([...daysSel.options].some(o => parseInt(o.value, 10) === days)) daysSel.value = String(days);
    else if (daysSel.options.length) daysSel.value = daysSel.options[0].value;
  }
  applyPopupTab(container, popupActiveTab());
  return container;
}

function initMap() {
  STATE.map = L.map('map').setView([40.4168, -3.7038], 6);
  setTileLayer(STATE.selectedTile);
  // Al reabrir un popup, Leaflet reutiliza el mismo nodo: si la gráfica se pintó
  // con el popup cerrado/hundido hay que repintarla con el tamaño real.
  STATE.map.on('popupopen', e => {
    const el = e.popup.getElement();
    if (!el) return;
    restorePopupState(el);
    requestAnimationFrame(() => redrawPopupCharts(el));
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

// Icono de estación: chapa blanca con el logo de la marca (o el surtidor de
// respaldo) y borde del color del semáforo de precio (brandBadgeHtml en
// brand-logos.js). Al ser SVG inline con `<image>` local no depende de
// peticiones externas; la estación seleccionada se agranda y se rodea de un
// halo amarillo por CSS (.station-icon.selected).
function stationIcon(size, colorClass, selected, isFav, rotulo) {
  const dims = brandBadgeDims(rotulo, size);
  return L.divIcon({
    className: 'station-icon' + (selected ? ' selected' : ''),
    html: brandBadgeHtml(rotulo, colorClass, size, isFav),
    iconSize: [dims.w, dims.h],
    iconAnchor: [dims.w / 2, dims.h / 2],
    popupAnchor: [0, -dims.h / 2]
  });
}

// Ajusta el mapa a unas coordenadas solo si el contenedor ya tiene tamaño
// visible. Si el mapa está oculto (otra pestaña o aún sin provincia), el
// ajuste se guarda y se aplica al mostrarlo: `fitBounds()` sobre un mapa de
// 0×0 dejaba el zoom a 14 sobre un punto y el resto de estaciones fuera.
function fitMapToBounds(bounds) {
  if (!STATE.map || !bounds || !bounds.length) return;
  const el = STATE.map.getContainer && STATE.map.getContainer();
  if (!el || !el.clientWidth || !el.clientHeight) {
    STATE._pendingFitBounds = bounds;
    return;
  }
  STATE._pendingFitBounds = null;
  STATE.map.invalidateSize({ pan: false });
  STATE.map.fitBounds(bounds, { padding: [20, 20], maxZoom: 14 });
}

function flushPendingMapFit() {
  if (!STATE._pendingFitBounds || !STATE.map) return;
  const bounds = STATE._pendingFitBounds;
  STATE._pendingFitBounds = null;
  fitMapToBounds(bounds);
}

// Abre el popup de un marcador sin recrear su contenido si ya está abierto.
// Leaflet.openPopup() sobre un popup abierto llama a _prepareOpen() → update()
// → _updateContent(), que reemplaza el innerHTML desde `_content` (el HTML
// original de popupHtml()) sin disparar `popupopen`: el "Cargando histórico..."
// quedaba visible para siempre porque nadie volvía a lanzar loadPopupHistory().
function openMarkerPopup(m) {
  if (!m) return;
  if (m.isPopupOpen && m.isPopupOpen()) {
    const pel = m.getPopup() && m.getPopup().getElement();
    if (pel) restorePopupState(pel);
    return;
  }
  m.openPopup();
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
    const size = isSelected ? 34 : 26;
    const colorClass = fuelColor(p);
    const icon = stationIcon(size, colorClass, isSelected, s.favorites.includes(d.IDEESS), d.Rótulo);

    let m = previous[d.IDEESS];
    if (m) {
      // Reutilizar la capa evita destruir y recrear cientos de marcadores (y
      // sus popups) en cada render; solo cambia posición, icono y contenido.
      m.setLatLng([lat, lng]);
      m.setIcon(icon);
      m.setPopupContent(popupHtml(d));
      if (m.isPopupOpen && m.isPopupOpen()) {
        const pel = m.getPopup() && m.getPopup().getElement();
        if (pel) restorePopupState(pel);
      }
      if (m._icon) m._icon.setAttribute('title', d.Rótulo || 'Gasolinera');
    } else {
      m = L.marker([lat, lng], {
        icon: icon,
        title: d.Rótulo || 'Gasolinera',
        riseOnHover: true,
        keyboard: true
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
    openMarkerPopup(s.markerMap[s.selectedId]);
  }
  if (fitBounds && bounds.length) fitMapToBounds(bounds);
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
  renderPriceChart(canvas, data, { compact: true });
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
  const remembered = window._lastPopupFuel;
  const currentFuel = remembered && getAvailableFuels(station).includes(remembered)
    ? remembered
    : s.selectedFuel;
  const fuelName = populateHistoryFuelSelect(fuelSelect, station, currentFuel);
  await loadPopupChartForFuel(container, station, fuelName);
  container.dataset.loaded = '1';
}
