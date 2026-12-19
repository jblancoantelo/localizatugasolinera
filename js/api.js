// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

const API_BASE = 'https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes/';
// Una petición colgada (red móvil que no cierra el socket) dejaba la app en
// "Cargando..." para siempre. 30 s es holgado para la API del Ministerio.
const API_TIMEOUT_MS = 30000;
const API_LOG_RING = (typeof createRingLog === 'function') ? createRingLog(30) : (() => {
  const arr = [];
  return { push(v){ arr.push(v); if (arr.length>30) arr.shift(); return arr.slice(); }, clear(){ arr.length=0; }, all(){ return arr.slice(); } };
})();

// Estado de la API del Ministerio para el aviso rojo de la barra inferior.
// Se enciende con red caída o 5xx (la API caída), no con un 404/lista vacía de
// un día sin publicar. Cualquier respuesta por debajo de 500 (incluido un 404)
// demuestra que el servidor está en pie, así que apaga el aviso.
let _apiDown = null;

function setApiDown(down) {
  _apiDown = down;
  renderApiStatus();
}

function renderApiStatus() {
  const el = document.getElementById('apiStatus');
  if (!el) return;
  if (!_apiDown) {
    el.textContent = '';
    el.className = 'api-status';
    el.removeAttribute('title');
    return;
  }
  const motivo = _apiDown.status === 'network' ? 'sin conexión' : 'HTTP ' + _apiDown.status;
  el.textContent = '⚠️ API del Ministerio no responde (' + motivo + ')';
  el.className = 'api-status down';
  el.title = 'Último fallo: ' + formatCacheDate(_apiDown.at) + ' · ' + motivo;
}

// Resumen de una respuesta JSON para el log de actividad: nº de registros
// (estaciones de ListaEESSPrecio o elementos de un listado) sin consumir el
// cuerpo que después parsea el llamante. Devuelve n = null si no es JSON útil.
async function apiResponseSummary(res) {
  try {
    const json = await res.clone().json();
    if (Array.isArray(json)) return { n: json.length, kind: 'items' };
    if (json && Array.isArray(json.ListaEESSPrecio)) {
      return { n: json.ListaEESSPrecio.length, kind: 'estaciones' };
    }
  } catch (e) {}
  return { n: null, kind: null };
}

async function apiFetch(url) {
  const start = performance.now();
  try {
    const opts = { headers: { 'Accept': 'application/json' } };
    // AbortSignal.timeout no existe en navegadores antiguos: ahí se sigue sin
    // límite en vez de romper la llamada.
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      opts.signal = AbortSignal.timeout(API_TIMEOUT_MS);
    }
    const res = await fetch(url, opts);
    const ms = (performance.now() - start).toFixed(0);
    const summary = res.ok ? await apiResponseSummary(res) : { n: null, kind: null };
    // Un 200 con 0 registros (p. ej. FiltroProvincia devolviendo la lista vacía)
    // se registra como KO: la API está respondiendo pero sin datos.
    const vacia = res.ok && summary.n === 0;
    const entry = {
      url, ms: ms + 'ms', time: formatLogTime(),
      ok: res.ok && !vacia, http: res.status
    };
    if (summary.n !== null) { entry.n = summary.n; entry.kind = summary.kind; }
    if (vacia) entry.empty = true;
    API_LOG_RING.push(entry);
    try { localStorage.setItem('gasolineras_api_log', JSON.stringify(API_LOG_RING.all())); } catch(e) {}
    renderApiLog();
    if (res.status >= 500) setApiDown({ status: res.status, at: Date.now() });
    else setApiDown(null);
    return res;
  } catch (e) {
    const ms = (performance.now() - start).toFixed(0);
    API_LOG_RING.push({ url, ms: ms + 'ms', time: formatLogTime(), ok: false, error: e.message });
    try { localStorage.setItem('gasolineras_api_log', JSON.stringify(API_LOG_RING.all())); } catch(e2) {}
    renderApiLog();
    setApiDown({ status: 'network', at: Date.now() });
    throw e;
  }
}

// Ruta corta para el log: quita la base del Ministerio y la barra final.
function apiLogShortUrl(url) {
  const s = String(url || '');
  const base = typeof API_BASE === 'string' ? API_BASE : '';
  const rel = base && s.indexOf(base) === 0 ? s.slice(base.length) : s;
  return rel.replace(/\/$/, '') || s;
}

function apiLogCountText(l) {
  if (typeof l.n !== 'number') return '';
  if (l.kind === 'estaciones') return l.n + (l.n === 1 ? ' estación' : ' estaciones');
  return l.n + (l.n === 1 ? ' reg.' : ' regs.');
}

function renderApiLog() {
  const el = document.getElementById('apiLogEntries');
  if (!el) return;
  const entries = API_LOG_RING.all();
  if (!entries.length) {
    el.innerHTML = '<span class="muted">Sin llamadas registradas</span>';
    return;
  }
  // El ring guarda de más antiguo a más reciente; la UI muestra al revés.
  // Cada línea resume: hora, OK/KO, duración, nº de registros, error/HTTP y ruta.
  el.innerHTML = entries.slice().reverse().map(l => {
    const ok = !!l.ok;
    const cls = ok ? 'log-ok' : 'log-err';
    const badge = `<span class="${cls}">${ok ? 'OK' : 'KO'}</span>`;
    const ms = l.ms ? ` <span class="${cls}">${escapeHtml(l.ms)}</span>` : '';
    let extra = '';
    if (l.error) extra = ` <span class="log-err">${escapeHtml(l.error)}</span>`;
    else if (!ok && l.http) extra = ` <span class="log-err">HTTP ${escapeHtml(l.http)}</span>`;
    const countText = apiLogCountText(l);
    const count = countText
      ? ` <span class="log-count${l.n === 0 ? ' log-warn' : ''}">${escapeHtml(countText)}</span>`
      : '';
    const short = apiLogShortUrl(l.url);
    const title = l.url && short !== String(l.url) ? ` title="${escapeHtml(l.url)}"` : '';
    return `<div class="log-line">${escapeHtml(l.time)} ${badge}${ms}${extra}${count} <span class="log-url"${title}>${escapeHtml(short)}</span></div>`;
  }).join('');
}

function clearApiLog() {
  API_LOG_RING.clear();
  try { localStorage.removeItem('gasolineras_api_log'); } catch(e) {}
  renderApiLog();
}

function populateProvinceSelect(provinces) {
  STATE.provinceIdMap = {};
  provinces.forEach(p => { STATE.provinceIdMap[p.name] = p.id; });
  const sorted = provinces.sort((a, b) => a.name.localeCompare(b.name));
  const sel = document.getElementById('provFilter');
  if (!sel) return;
  sel.innerHTML = '<option value="">— Selecciona una provincia —</option>';
  sorted.forEach(p => {
    const o = document.createElement('option');
    o.value = p.name;
    o.textContent = p.name;
    sel.appendChild(o);
  });
}

function populateFuelFilter(data) {
  const fset = new Set();
  data.forEach(d => {
    for (const [n, k] of FUEL_NAMES) { if (getFuelPrice(d, k) !== null) fset.add(n); }
  });
  const sel = document.getElementById('fuelFilter');
  sel.innerHTML = '<option value="">Combustible</option>';
  // Jerárquico: cada grupo (Gasolina, Gasóleo) se pinta como un <optgroup> con
  // una opción "todas" más sus subtipos (95/98, A/Premium/B…) seleccionables
  // por separado. El valor de la opción de grupo sigue siendo el nombre del
  // grupo, así que el resto del código (FUEL_GROUPS[...]) no cambia.
  for (const [gname, members] of Object.entries(FUEL_GROUPS)) {
    const avail = members.filter(m => fset.has(m));
    if (!avail.length) continue;
    const og = document.createElement('optgroup');
    og.label = gname;
    const all = document.createElement('option');
    all.value = gname;
    all.textContent = gname + ' (todas)';
    og.appendChild(all);
    avail.forEach(m => {
      const o = document.createElement('option'); o.value = m; o.textContent = m;
      og.appendChild(o);
    });
    sel.appendChild(og);
  }
  const others = Array.from(fset).filter(f => !GROUP_MEMBERS.has(f)).sort();
  if (others.length) {
    const og = document.createElement('optgroup');
    og.label = 'Otros';
    others.forEach(f => {
      const o = document.createElement('option'); o.value = f; o.textContent = f;
      og.appendChild(o);
    });
    sel.appendChild(og);
  }
}

function setLoading(active) {
  document.getElementById('contentArea').classList.toggle('loading', active);
}

function showProvinceScreen() {
  document.getElementById('contentArea').classList.add('no-province');
  STATE.data = [];
  STATE.filtered = [];
}

function showDataScreen() {
  document.getElementById('contentArea').classList.remove('no-province');
  if (STATE.map) setTimeout(() => STATE.map.invalidateSize(), 50);
}

async function fetchProvinces() {
  showProvinceScreen();
  document.getElementById('infoText').textContent = 'Cargando lista de provincias...';
  setActiveTab('tab-map');

  let provinces = await getCachedProvinces();
  if (provinces && provinces.length && typeof provinces[0].id === 'string') {
    STATE.provinces = provinces;
    populateProvinceSelect(provinces);
    document.getElementById('infoText').textContent = 'Selecciona una provincia para ver los precios';
    tryAutoRestoreProvince();
    return;
  }
  if (provinces) await dbDelete('cache', 'provinces_list');

  try {
    const r = await apiFetch(API_BASE + 'Listados/Provincias/');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const json = await r.json();
    if (!Array.isArray(json)) throw new Error('Formato inesperado');
    provinces = json.map(p => ({ id: p.IDPovincia, name: p.Provincia }));
    STATE.provinces = provinces;
    populateProvinceSelect(provinces);
    await setCachedProvinces(provinces);
    document.getElementById('infoText').textContent = 'Selecciona una provincia para ver los precios';
    tryAutoRestoreProvince();
  } catch (e) {
    document.getElementById('infoText').textContent = 'Error al cargar provincias: ' + e.message;
    STATE.booting = false;
  }
  try { await dbDelete('cache', 'main_cache'); } catch(e) {}
}

function tryAutoRestoreProvince() {
  const saved = loadState();
  if (!saved || !saved.selectedProv) return;
  const name = STATE.provinceIdMap[saved.selectedProv] ? saved.selectedProv
    : STATE.provinceIdMap[saved.selectedProv.toUpperCase()] ? saved.selectedProv.toUpperCase()
    : null;
  if (name) {
    document.getElementById('provFilter').value = name;
    fetchProvinceData(name);
  }
}

async function fetchProvinceData(provinceName, options) {
  const opts = options || {};
  const force = !!opts.force;          // ignora la caché y el TTL (botón 🔄)
  const keepFilters = !!opts.keepFilters; // no recarga filtros ni pestaña guardados
  const fitBounds = opts.fitBounds !== false;
  const provId = STATE.provinceIdMap[provinceName];
  if (!provId) {
    document.getElementById('infoText').textContent = 'Error: provincia no válida';
    return false;
  }

  document.getElementById('infoText').textContent = (force ? 'Actualizando ' : 'Cargando datos de ') + provinceName + '...';
  setLoading(true);

  let data = force ? null : await getCachedProvinceData(provinceName);

  if (!data) {
    try {
      const r = await apiFetch(API_BASE + 'EstacionesTerrestres/FiltroProvincia/' + provId);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const json = await r.json();
      data = json.ListaEESSPrecio || [];
      if (!data.length) throw new Error('Sin datos');
      await cacheProvinceData(provinceName, data, getCacheTtl());
    } catch (e) {
      document.getElementById('infoText').textContent = 'Error al cargar ' + provinceName + ': ' + e.message;
      setLoading(false);
      return false;
    }
  }

  STATE.data = data;
  STATE.selectedProv = provinceName;
  document.getElementById('provFilter').value = provinceName;

  populateFuelFilter(data);
  populateLocFilter();
  populateBrandFilter();

  if (keepFilters) {
    // Refresco manual: se respetan los filtros y la pestaña que hay ahora.
    document.getElementById('fuelFilter').value = STATE.selectedFuel || '';
    document.getElementById('locFilter').value = STATE.selectedLoc || '';
    applyBrandFilter();
  } else {
    const saved = loadProvinceFilters(provinceName);
    if (saved) {
      STATE.selectedFuel = saved.selectedFuel || '';
      STATE.selectedLoc = saved.selectedLoc || '';
      STATE.selectedBrands = saved.selectedBrands || [];
      STATE.maxDistance = saved.maxDistance || '';
      STATE.showFavoritesOnly = saved.showFavoritesOnly || false;
      STATE.page = saved.page || 1;
      document.getElementById('search').value = saved.search || '';
      document.getElementById('maxDistance').value = saved.maxDistance || '';
      document.getElementById('fuelFilter').value = STATE.selectedFuel;
      document.getElementById('locFilter').value = STATE.selectedLoc;
      applyBrandFilter();
    } else {
      STATE.selectedFuel = '';
      STATE.selectedLoc = '';
      STATE.selectedBrands = [];
      STATE.selectedId = null;
      STATE.page = 1;
      STATE.maxDistance = '';
      STATE.showFavoritesOnly = false;
      document.getElementById('search').value = '';
      document.getElementById('maxDistance').value = '';
      document.getElementById('fuelFilter').value = '';
      document.getElementById('locFilter').value = '';
    }

    const savedGlobal = loadState();
    if (savedGlobal) {
      if (savedGlobal.activeTab) setActiveTab(savedGlobal.activeTab);
      if (savedGlobal.sortCol) STATE.sortCol = savedGlobal.sortCol;
      if (savedGlobal.sortDir) STATE.sortDir = savedGlobal.sortDir;
      if (savedGlobal.mapCenter && savedGlobal.mapZoom) {
        STATE.map.setView(savedGlobal.mapCenter, savedGlobal.mapZoom);
      }
    }
  }
  STATE.booting = false;

  showDataScreen();
  document.getElementById('infoText').textContent = data.length + ' gasolineras en ' + provinceName;
  // Solo se recalcula la etiqueta de caducidad: la ficha completa de Config se
  // pinta al abrir la pestaña (leer cientos de histmeta_ en cada carga no tiene
  // sentido y ralentizaba el arranque).
  await updateCacheExpiryLabel();
  render(fitBounds);
  saveState();
  setLoading(false);

  // Si la estación abierta desapareció, cierra el panel de detalle; si sigue,
  // refresca sus precios (un 🔄 no debe dejar el panel con los datos viejos).
  const detailPanel = document.getElementById('detailPanel');
  if (STATE.selectedId && detailPanel.classList.contains('show')) {
    const station = data.find(x => x.IDEESS === STATE.selectedId);
    if (!station) {
      STATE.selectedId = null;
      detailPanel.classList.remove('show');
    } else if (keepFilters) {
      const items = allFuelsHtml(station);
      if (items.length) document.getElementById('detailFuels').innerHTML = items.join('');
    }
  }
  return true;
}

// Botón 🔄: datos vivos frescos de la provincia actual (sin esperar al TTL) y
// relleno de los huecos del histórico dentro del rango en uso. No borra ni
// sobrescribe ningún precio ya publicado.
async function refreshCurrentData() {
  const btn = document.getElementById('refreshBtn');
  if (btn) { btn.disabled = true; btn.classList.add('spinning'); }
  try {
    if (!STATE.selectedProv) { await fetchProvinces(); return; }
    const provName = STATE.selectedProv;
    const provId = STATE.provinceIdMap[provName];
    const ok = await fetchProvinceData(provName, { force: true, keepFilters: true, fitBounds: false });
    if (!ok || !provId) return;

    const days = clampHistoryDays(STATE.historyDays);
    const info = document.getElementById('infoText');
    if (info) info.textContent = 'Completando histórico (' + days + ' días)…';
    const data = await refreshHistoryByProvinceId(provId, days, {
      onProgress: (done, total) => {
        if (info) info.textContent = 'Completando histórico… ' + done + ' de ' + total + ' días';
      }
    });
    const st = getHistoryFetchStats(provId, days);
    const received = st ? st.received : Object.keys(data).length;
    window._historyCache = {
      province: provName, days, data,
      missing: st ? st.missing.length : 0,
      stats: st
    };
    window._aiHistoryCache = null;
    await pruneHistoryCache();

    // Repinta la gráfica si el detalle está abierto en la pestaña Histórico.
    if (window._lastDetailTab === 'history' && STATE.selectedId) {
      const panel = document.getElementById('detailPanel');
      const station = STATE.data.find(x => x.IDEESS === STATE.selectedId);
      if (panel && panel.classList.contains('show') && station) loadHistory(station);
    }

    if (info) info.textContent = STATE.data.length + ' gasolineras en ' + provName + _cacheExpiryLabel + ' · histórico ' + received + '/' + days;
    if (btn) btn.title = 'Actualizar datos de ' + provName + ' · histórico ' + received + '/' + days + ' días';
  } finally {
    if (btn) { btn.disabled = false; btn.classList.remove('spinning'); }
  }
}

// Helper común: borra claves del store `cache` en una sola transacción.
async function deleteCacheKeys(keys) {
  if (!keys.length) return;
  try { await dbDeleteMany('cache', keys); } catch (e) {}
}

async function clearCache() {
  try {
    const keys = await dbGetAllKeys('cache');
    const del = keys.filter(k => typeof k === 'string' && (
      k.startsWith('prov_') || k === 'main_cache' || k === 'provinces_list' ||
      k.startsWith('hist_') || k.startsWith('histmeta_') || k.startsWith('histfail_')
    ));
    await deleteCacheKeys(del);
  } catch (e) {}
  clearProvinceCacheMap();
  STATE.data = [];
  STATE.filtered = [];
  window._historyCache = null;
  window._aiHistoryCache = null;
  HISTORY_FETCH_STATS.clear();
  showProvinceScreen();
  document.getElementById('infoText').textContent = 'Caché limpiada. Selecciona una provincia.';
  await fetchProvinces();
  if (typeof renderCacheInfo === 'function') await renderCacheInfo();
}

// Borra solo los datos vivos (provincias y lista de provincias). El histórico
// es inmutable y no se toca: para eso está clearHistoryCache().
async function clearLiveCache() {
  try {
    const keys = await dbGetAllKeys('cache');
    const del = keys.filter(k => typeof k === 'string' && (
      k.startsWith('prov_') || k === 'main_cache' || k === 'provinces_list'
    ));
    await deleteCacheKeys(del);
  } catch (e) {}
  clearProvinceCacheMap();
  if (typeof renderCacheInfo === 'function') await renderCacheInfo();
}

// Borra todo el histórico (fechas, fichas y marcadores de "sin datos").
async function clearHistoryCache() {
  try {
    const keys = await dbGetAllKeys('cache');
    const del = keys.filter(k => typeof k === 'string' && (
      k.startsWith('hist_') || k.startsWith('histmeta_') || k.startsWith('histfail_')
    ));
    await deleteCacheKeys(del);
  } catch (e) {}
  window._historyCache = null;
  window._aiHistoryCache = null;
  HISTORY_FETCH_STATS.clear();
  if (typeof renderCacheInfo === 'function') await renderCacheInfo();
}

// Borra una entrada concreta desde Config → Caché. Si es un día de histórico,
// borra también su ficha (histmeta_) y su marcador para no dejar restos.
async function deleteCacheEntry(key) {
  if (!key) return;
  const del = [key];
  let m = /^hist_([^_]+)_(\d{2}-\d{2}-\d{4})$/.exec(key);
  if (m) del.push('histmeta_' + m[1] + '_' + m[2], 'histfail_' + m[1] + '_' + m[2]);
  m = /^histmeta_([^_]+)_(\d{2}-\d{2}-\d{4})$/.exec(key);
  if (m) del.push('hist_' + m[1] + '_' + m[2]);
  m = /^histfail_([^_]+)_(\d{2}-\d{2}-\d{4})$/.exec(key);
  if (m) del.push('hist_' + m[1] + '_' + m[2], 'histmeta_' + m[1] + '_' + m[2]);
  await deleteCacheKeys(del);
  if (key.startsWith('prov_')) clearProvinceCacheMap();
  if (key.startsWith('hist')) {
    window._historyCache = null;
    window._aiHistoryCache = null;
    HISTORY_FETCH_STATS.clear();
  }
  if (typeof renderCacheInfo === 'function') await renderCacheInfo();
}

// Borra todo el histórico de una provincia (fechas, fichas y marcadores).
async function deleteProvinceHistory(provinceId) {
  const id = String(provinceId || '');
  if (!id) return;
  try {
    const keys = await dbGetAllKeys('cache');
    const del = keys.filter(k => typeof k === 'string' && (
      k.startsWith('hist_' + id + '_') ||
      k.startsWith('histmeta_' + id + '_') ||
      k.startsWith('histfail_' + id + '_')
    ));
    await deleteCacheKeys(del);
  } catch (e) {}
  window._historyCache = null;
  window._aiHistoryCache = null;
  HISTORY_FETCH_STATS.clear();
  if (typeof renderCacheInfo === 'function') await renderCacheInfo();
}

function locateUser() {
  const info = document.getElementById('infoText');
  if (!navigator.geolocation) {
    if (info) info.textContent = '📍 Geolocalización no soportada en este navegador';
    return;
  }
  const btn = document.getElementById('geolocBtn');
  btn.textContent = '⏳';
  btn.classList.add('locating');
  navigator.geolocation.getCurrentPosition(
    pos => {
      STATE.userLat = pos.coords.latitude;
      STATE.userLng = pos.coords.longitude;
      updateUserMarker(STATE.userLat, STATE.userLng);
      btn.textContent = '📍';
      btn.classList.remove('locating');
      btn.blur();
      render(true);
      // Sin provincia no hay nada que filtrar por distancia: se avisa en la
      // barra en vez de dejar el botón sin efecto visible.
      if (!STATE.selectedProv && info) {
        info.textContent = '📍 Ubicación detectada. Elige una provincia para ver precios.';
      }
    },
    err => {
      btn.textContent = '📍';
      btn.classList.remove('locating');
      btn.blur();
      if (info) info.textContent = '📍 No se pudo obtener la ubicación: ' + err.message;
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

// El histórico vive en js/history.js (compartido con el Service Worker).
// Aquí solo se resuelve el nombre de la provincia a su id.
function fetchProvinceHistory(provinceName, days, onProgress) {
  const options = typeof onProgress === 'function' ? { onProgress } : undefined;
  return fetchHistoryByProvinceId(STATE.provinceIdMap[provinceName], days, options);
}
