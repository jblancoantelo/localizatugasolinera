// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

function createRingLog(max) {
  const arr = [];
  return {
    push(val) { arr.push(val); if (arr.length > max) arr.shift(); return arr.slice(); },
    clear() { arr.length = 0; },
    all() { return arr.slice(); },
    load(list) { arr.length = 0; if (Array.isArray(list)) { for (let i = 0; i < list.length; i++) arr.push(list[i]); if (arr.length > max) arr.splice(0, arr.length - max); } },
    _arr() { return arr; }
  };
}
let _cacheExpiryLabel = '';
let _savePending = false;

const STATE_KEY = 'gasolineras_state';
const PROV_FILTER_PREFIX = 'gasolineras_prov_filters_';

function getCacheTtl() {
  const el = document.getElementById('cacheTtl');
  const v = el ? parseInt(el.value, 10) : NaN;
  if (!isNaN(v) && v >= 0) return v;
  // Sin input (o valor inválido) se usa el estado guardado y, si no, 12 h
  return (typeof STATE !== 'undefined' && typeof STATE.cacheTtl === 'number') ? STATE.cacheTtl : 12;
}

// Rellena el combo de días del modal desde HISTORY_DAYS_OPTIONS. Los <option>
// ya no están escritos en index.html: cambiar el máximo (180) en state.js
// actualiza combos, IA, refresco y purga a la vez.
function populateHistoryDaysSelect() {
  const sel = document.getElementById('historyDays');
  if (!sel) return;
  const wanted = clampHistoryDays(STATE.historyDays);
  sel.innerHTML = HISTORY_DAYS_OPTIONS
    .map(d => '<option value="' + d + '"' + (d === wanted ? ' selected' : '') + '>' + d + ' días</option>')
    .join('');
  STATE.historyDays = wanted;
}



// Formatea una fecha de caché y su caducidad relativa (en 11 h, en 4 días,
// caducado…). Se usa en la ficha de Config → Caché → Datos vivos.
function cacheExpiryText(expiresMs, ttlHours) {
  if (ttlHours === 0) return 'caducado (TTL 0)';
  const diff = expiresMs - Date.now();
  if (diff <= 0) return 'caducado';
  const hours = diff / 3600000;
  if (hours < 1) return 'en ' + Math.max(1, Math.round(diff / 60000)) + ' min';
  if (hours < 48) return 'en ' + Math.round(hours) + ' h';
  return 'en ' + Math.round(hours / 24) + ' días';
}

function cacheEscapeHtml(s) {
  return escapeHtml(s);
}

// Recalcula la etiqueta de caducidad de la barra inferior a partir de la caché
// de la provincia seleccionada. Es lo único que tiene que seguir viviendo en
// renderCacheInfo(); el resto de la ficha lo pinta renderProvinceCacheInfo().
async function updateCacheExpiryLabel() {
  _cacheExpiryLabel = '';
  const prov = STATE.selectedProv;
  if (!prov) return;
  try {
    const cached = await dbGet('cache', 'prov_' + prov);
    if (!cached || !cached.timestamp) return;
    const ttlHours = typeof cached.ttl === 'number' ? cached.ttl : 12;
    const expires = cached.timestamp + ttlHours * 3600000;
    // Una entrada caducada se conserva como respaldo si la API falla; la barra
    // lo deja claro en vez de anunciar una caducidad en el pasado.
    _cacheExpiryLabel = expires <= Date.now()
      ? ' · caché del ' + formatCacheDate(cached.timestamp) + ' (caducada)'
      : ' · Expira ' + formatCacheDate(expires);
  } catch (e) {}
}

async function renderCacheInfo() {
  await updateCacheExpiryLabel();
  await renderProvinceCacheInfo();
}

// Ficha completa de Config → Caché → IndexedDB: resumen, uso del sitio, datos
// vivos (con caducidad) e histórico por provincia/fecha. Nunca lee los hist_
// grandes: los detalles salen de los histmeta_ (ficha pequeña escrita junto al
// histórico).
async function renderProvinceCacheInfo() {
  await updateCacheExpiryLabel();
  const summaryEl = document.getElementById('cacheInfo');
  const usageEl = document.getElementById('cacheUsage');
  const liveEl = document.getElementById('cacheLiveSection');
  const histEl = document.getElementById('cacheHistorySection');
  if (!summaryEl && !usageEl && !liveEl && !histEl) return;

  if (summaryEl) summaryEl.innerHTML = '<span class="cache-loading">Leyendo caché…</span>';
  if (usageEl) usageEl.innerHTML = '';
  if (liveEl) liveEl.innerHTML = '';
  if (histEl) histEl.innerHTML = '';

  let keys = [];
  try { keys = await dbGetAllKeys('cache'); } catch (e) { keys = []; }
  keys = keys.filter(k => typeof k === 'string');

  const provKeys = keys.filter(k => k.startsWith('prov_'));
  const metaKeys = keys.filter(k => k.startsWith('histmeta_'));
  const histKeys = keys.filter(k => k.startsWith('hist_'));
  const failKeys = keys.filter(k => k.startsWith('histfail_'));
  const otherKeys = keys.filter(k => k === 'provinces_list' || k === 'main_cache');

  // --- Datos vivos: se leen enteros (son 1-2 provincias, no pesa) ---
  const live = [];
  let liveBytes = 0;
  const liveKeys = provKeys.concat(otherKeys);
  const liveEntries = await dbGetMany('cache', liveKeys);
  for (const key of liveKeys) {
    const entry = liveEntries[key];
    if (!entry) continue;
    let bytes = 0;
    try { bytes = JSON.stringify(entry).length; } catch (e) {}
    liveBytes += bytes;
    live.push({ key, entry, bytes });
  }

  // --- Histórico: agrupado por provincia, con los histmeta_ como detalle ---
  // Una sola transacción para todas las fichas: abrir una conexión por clave
  // hacía que Config → Caché tardase segundos con 180 días guardados.
  const metaByKey = new Map(Object.entries(await dbGetMany('cache', metaKeys)));
  const failByKey = await dbGetMany('cache', failKeys);
  const provinces = new Map();
  const addHistRow = (provinceId, dateStr, row) => {
    const id = String(provinceId);
    if (!provinces.has(id)) provinces.set(id, { id, rows: new Map() });
    const p = provinces.get(id);
    const prev = p.rows.get(dateStr) || {};
    p.rows.set(dateStr, Object.assign(prev, row));
  };
  for (const key of histKeys) {
    const m = /^hist_([^_]+)_(\d{2}-\d{2}-\d{4})$/.exec(key);
    if (!m) continue;
    const meta = metaByKey.get('histmeta_' + m[1] + '_' + m[2]) || null;
    addHistRow(m[1], m[2], { key, meta, kind: 'hist', hasHist: true });
  }
  for (const key of metaKeys) {
    const m = /^histmeta_([^_]+)_(\d{2}-\d{2}-\d{4})$/.exec(key);
    if (!m) continue;
    // No se toca `hasHist`: si ya vino de la entrada `hist_`, se conserva; si
    // solo existe la ficha, queda sin definir y se pinta como «sin datos».
    addHistRow(m[1], m[2], { key: 'hist_' + m[1] + '_' + m[2], meta: metaByKey.get(key) || null, kind: 'hist' });
  }
  for (const key of failKeys) {
    const m = /^histfail_([^_]+)_(\d{2}-\d{2}-\d{4})$/.exec(key);
    if (!m) continue;
    addHistRow(m[1], m[2], {
      key: 'hist_' + m[1] + '_' + m[2],
      failKey: key,
      fail: failByKey[key] || null,
      kind: 'fail'
    });
  }

  const idToName = {};
  Object.keys(STATE.provinceIdMap || {}).forEach(name => { idToName[String(STATE.provinceIdMap[name])] = name; });
  const provinceName = id => idToName[id] || ('Provincia ' + id);

  let histCount = 0;
  let histBytes = 0;
  const provinceBlocks = [];
  const sortedProvinces = Array.from(provinces.values()).sort((a, b) => provinceName(a.id).localeCompare(provinceName(b.id), 'es'));
  for (const p of sortedProvinces) {
    const dates = sortHistoryDates(Array.from(p.rows.keys())).reverse();
    if (!dates.length) continue;
    let provBytes = 0;
    let oldest = null, newest = null;
    const rowsHtml = [];
    for (const dateStr of dates) {
      const row = p.rows.get(dateStr);
      histCount++;
      if (!row.hasHist) {
        // Marcador sin datos, ficha huérfana (su hist_ ya no existe) o ambas.
        const retry = row.fail && row.fail.retryAt ? formatCacheDate(row.fail.retryAt) : null;
        const detalle = row.failKey
          ? 'sin datos · reintento ' + (retry || 'pendiente')
          : 'sin datos · falta la entrada de precios';
        rowsHtml.push('<div class="cache-row"><div class="cache-row-main"><span class="cache-badge amber">⏳</span><b>' + dateStr + '</b><button class="cache-del" data-cache-key="' + cacheEscapeHtml(row.key) + '" title="Borrar esta fecha y su marcador (fuerza reintento)">✕</button></div><div class="cache-row-meta">' + detalle + '</div></div>');
        if (!newest) newest = dateStr;
        oldest = dateStr;
        continue;
      }
      const meta = row.meta || null;
      const stations = meta && typeof meta.stations === 'number' ? meta.stations : null;
      const bytes = meta && typeof meta.bytes === 'number' ? meta.bytes : null;
      if (bytes) { provBytes += bytes; histBytes += bytes; }
      const parts = [];
      if (stations === null) parts.push('entrada anterior a esta versión');
      else parts.push(stations + ' estaciones');
      parts.push(bytes === null ? 'tamaño —' : formatBytes(bytes));
      rowsHtml.push('<div class="cache-row"><div class="cache-row-main"><span class="cache-badge green">●</span><b>' + dateStr + '</b><button class="cache-del" data-cache-key="' + cacheEscapeHtml(row.key) + '" title="Borrar esta fecha">✕</button></div><div class="cache-row-meta">' + parts.join(' · ') + '</div></div>');
      if (!newest) newest = dateStr;
      oldest = dateStr;
    }
    provinceBlocks.push(
      '<div class="cache-prov">' +
        '<div class="cache-prov-head"><b>' + cacheEscapeHtml(provinceName(p.id)) + ' (' + cacheEscapeHtml(p.id) + ')</b>' +
          '<span>' + dates.length + ' fechas · ' + cacheEscapeHtml(oldest || '') + ' → ' + cacheEscapeHtml(newest || '') + ' · ' + formatBytes(provBytes) + '</span>' +
          '<button class="cache-del-prov" data-cache-prov="' + cacheEscapeHtml(p.id) + '" title="Borrar el histórico de esta provincia">🗑️ provincia</button>' +
        '</div>' +
        '<div class="cache-scroll">' + rowsHtml.join('') + '</div>' +
      '</div>'
    );
  }

  const totalEntries = live.length + histCount;
  const totalBytes = liveBytes + histBytes;
  if (summaryEl) {
    summaryEl.innerHTML = '<b>Caché:</b> ' + totalEntries + ' entradas · ' + formatBytes(totalBytes) +
      ' <button class="cache-refresh" data-cache-reload title="Volver a leer la caché">↻</button>';
  }

  // --- Uso del sitio y barra vivos vs histórico ---
  if (usageEl) {
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(est => {
        const usage = est.usage || 0, quota = est.quota || 0;
        if (!usageEl.isConnected) return;
        const pct = quota ? Math.min(100, (usage / quota) * 100) : 0;
        const livePct = totalBytes ? (liveBytes / totalBytes) * 100 : 0;
        usageEl.innerHTML =
          '<div class="cache-usage-line">Uso del sitio: ' + formatBytes(usage) + (quota ? ' / ' + formatBytes(quota) : '') + '</div>' +
          '<div class="cache-bar"><span class="live" style="width:' + livePct.toFixed(1) + '%"></span><span class="hist" style="width:' + (100 - livePct).toFixed(1) + '%"></span></div>' +
          '<div class="cache-usage-legend"><span class="live">vivos ' + formatBytes(liveBytes) + '</span><span class="hist">histórico ' + formatBytes(histBytes) + '</span>' + (quota ? '<span>' + pct.toFixed(1) + '% del total</span>' : '') + '</div>';
      }).catch(() => {});
    }
  }

  // --- Datos vivos ---
  if (liveEl) {
    const rows = [];
    for (const item of live) {
      const key = item.key;
      const entry = item.entry || {};
      let badge = 'grey', badgeText = '●', desc = '', status = '';
      if (key === 'provinces_list') {
        const ttlDays = typeof entry.ttlDays === 'number' ? entry.ttlDays : PROVINCES_CACHE_TTL_DAYS;
        const expires = (entry.timestamp || 0) + ttlDays * 86400000;
        const valid = expires > Date.now();
        badge = valid ? 'green' : 'amber';
        const n = Array.isArray(entry.data) ? entry.data.length : 0;
        desc = n + ' provincias · cargado ' + formatCacheDate(entry.timestamp) +
          '<br>caduca ' + formatCacheDate(expires) + ' (' + cacheExpiryText(expires, ttlDays > 0 ? ttlDays * 24 : 0) + ')';
      } else if (key === 'main_cache') {
        badge = 'grey';
        desc = 'legado · se borra al arrancar';
      } else {
        const ttlHours = typeof entry.ttl === 'number' ? entry.ttl : 12;
        const expires = (entry.timestamp || 0) + ttlHours * 3600000;
        const valid = expires > Date.now();
        badge = valid ? 'green' : 'amber';
        const n = Array.isArray(entry.data) ? entry.data.length : 0;
        desc = n + ' estaciones · cargado ' + formatCacheDate(entry.timestamp) +
          '<br>expira ' + formatCacheDate(expires) + ' (' + cacheExpiryText(expires, ttlHours) + ')';
      }
      rows.push('<div class="cache-row"><div class="cache-row-main"><span class="cache-badge ' + badge + '">' + badgeText + '</span><b title="' + cacheEscapeHtml(key) + '">' + cacheEscapeHtml(key) + '</b><button class="cache-del" data-cache-key="' + cacheEscapeHtml(key) + '" title="Borrar esta entrada">✕</button></div><div class="cache-row-meta">' + desc + ' · ' + formatBytes(item.bytes) + '</div></div>');
    }
    liveEl.innerHTML =
      '<div class="cache-subhead">Datos vivos · ' + live.length + ' entradas · ' + formatBytes(liveBytes) + '</div>' +
      '<div class="cache-scroll">' + (rows.length ? rows.join('') : '<div class="cache-empty">Sin datos vivos</div>') + '</div>';
  }

  // --- Histórico ---
  if (histEl) {
    histEl.innerHTML =
      '<div class="cache-subhead">Histórico · ' + histCount + ' fechas · ' + formatBytes(histBytes) + '</div>' +
      '<div class="cache-note">Se conservan los últimos ' + HISTORY_RETENTION_DAYS + ' días; lo anterior se borra solo. Un día publicado no se vuelve a descargar.</div>' +
      (provinceBlocks.length ? provinceBlocks.join('') : '<div class="cache-empty">Sin histórico guardado</div>');
  }
}

// Delegación de la ficha de caché: borrados individuales, por provincia, por
// tipo y recarga del resumen. Se registra una sola vez.
function initCacheActions() {
  if (document.body.dataset.cacheActions) return;
  document.body.dataset.cacheActions = '1';
  document.addEventListener('click', async (ev) => {
    const target = ev.target.closest ? ev.target.closest('[data-cache-key],[data-cache-prov],[data-cache-reload],#clearLiveCacheBtn,#clearHistoryCacheBtn,#clearCacheBtn') : null;
    if (!target) return;
    if (target.dataset.cacheKey) {
      await deleteCacheEntry(target.dataset.cacheKey);
      return;
    }
    if (target.dataset.cacheProv) {
      await deleteProvinceHistory(target.dataset.cacheProv);
      return;
    }
    if (target.dataset.cacheReload !== undefined) {
      await renderCacheInfo();
      return;
    }
    if (target.id === 'clearLiveCacheBtn') {
      if (!confirm('¿Borrar los datos vivos de todas las provincias? El histórico no se toca.')) return;
      await clearLiveCache();
      return;
    }
    if (target.id === 'clearHistoryCacheBtn') {
      if (!confirm('¿Borrar todo el histórico de precios guardado? Esta acción no se puede deshacer.')) return;
      await clearHistoryCache();
      return;
    }
    if (target.id === 'clearCacheBtn') {
      if (!confirm('¿Borrar TODA la caché, incluido el histórico? Esta acción no se puede deshacer.')) return;
      await clearCache();
    }
  });
}


function loadProvinceFilters(prov) {
  try {
    const raw = localStorage.getItem(PROV_FILTER_PREFIX + prov);
    return raw ? JSON.parse(raw) : null;
  } catch(e) { return null; }
}

function saveProvinceFilters(prov) {
  if (!prov || STATE.booting) return;
  try {
    const filters = {
      search: document.getElementById('search').value,
      selectedFuel: STATE.selectedFuel,
      selectedLoc: STATE.selectedLoc,
      selectedBrands: STATE.selectedBrands,
      maxDistance: STATE.maxDistance,
      showFavoritesOnly: STATE.showFavoritesOnly,
      page: STATE.page
    };
    localStorage.setItem(PROV_FILTER_PREFIX + prov, JSON.stringify(filters));
  } catch(e) {}
}

function saveState() {
  if (_savePending) { _savePending = 'pending'; return; }
  _savePending = true;
  Promise.resolve().then(() => {
    const needsResave = _savePending === 'pending';
    _savePending = false;
    if (needsResave) { saveState(); return; }
    const s = STATE;
    const center = s.map ? s.map.getCenter() : null;
    const zoom = s.map ? s.map.getZoom() : null;
    const data = {
      search: document.getElementById('search').value,
      selectedFuel: s.selectedFuel,
      selectedProv: s.selectedProv,
      selectedLoc: s.selectedLoc,
      selectedBrands: s.selectedBrands,
      discounts: s.discounts,
      sortCol: s.sortCol,
      sortDir: s.sortDir,
      columnOrder: s.columnOrder,
      columnWidths: s.columnWidths,
      selectedId: s.selectedId,
      activeTab: s.activeTab,
      selectedTile: s.selectedTile,
      mapCenter: center ? [center.lat, center.lng] : null,
      mapZoom: zoom,
      maxDistance: s.maxDistance,
      pageSize: s.pageSize,
      favorites: s.favorites,
      showFavoritesOnly: s.showFavoritesOnly,
      compareLiters: s.compareLiters,
      compareCount: s.compareCount,
      compareCountCustom: !!s.compareCountCustom,
      historyDays: s.historyDays,
      userLat: s.userLat,
      userLng: s.userLng,
      checkInterval: s.checkInterval,
      priceFallDays: s.priceFallDays,
      priceCheckMode: s.priceCheckMode,
      cacheTtl: s.cacheTtl,
      pushNotificationsEnabled: s.pushNotificationsEnabled,
      pushOnPriceRise: s.pushOnPriceRise
    };
    try { localStorage.setItem(STATE_KEY, JSON.stringify(data)); } catch(e) {}
    saveProvinceFilters(s.selectedProv);
  });
}

function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch(e) { return null; }
}

function renderLocalStorageCache() {
  const el = document.getElementById('lsCacheInfo');
  if (!el) return;
  try {
    const groups = {
      state: { label: 'Estado y filtros', keys: [] },
      logs: { label: 'Registros', keys: [] },
      aiChat: { label: 'Chats IA', keys: [] },
      aiCfg: { label: 'Claves y ajustes IA', keys: [] },
      other: { label: 'Otras claves', keys: [] }
    };
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('gasolineras_')) continue;
      let g = 'other';
      if (key === 'gasolineras_api_log' || key === 'gasolineras_push_log') g = 'logs';
      else if (key.startsWith('gasolineras_ai_chat_')) g = 'aiChat';
      else if (key.startsWith('gasolineras_ai_')) g = 'aiCfg';
      else if (key === 'gasolineras_state' || key.startsWith('gasolineras_prov_filters_')) g = 'state';
      groups[g].keys.push(key);
    }
    const btn = key => '<button class="ls-del-btn" data-ls-key="' + cacheEscapeHtml(key) + '">✕</button>';
    const sections = [];
    let totalChars = 0;
    for (const g of Object.values(groups)) {
      if (!g.keys.length) continue;
      const rows = [];
      let groupChars = 0;
      for (const key of g.keys) {
        const val = localStorage.getItem(key) || '';
        groupChars += key.length + val.length;
        let desc;
        if (key === AI_KEYS_KEY) {
          // Nunca mostrar el JSON de claves: solo cuántas hay guardadas.
          let n = 0;
          try { n = Object.keys(JSON.parse(val)).length; } catch (e) {}
          desc = '<span class="cache-secret">🔒 ' + n + ' claves guardadas</span>';
        } else {
          let text = val;
          try {
            const p = JSON.parse(val);
            text = typeof p === 'object' ? JSON.stringify(p) : val;
          } catch (e) {}
          desc = cacheEscapeHtml(text.slice(0, 120) + (text.length > 120 ? '…' : ''));
        }
        rows.push('<div class="cache-row cache-row-ls"><div class="cache-row-main"><b>' + cacheEscapeHtml(key) + '</b>' + btn(key) + '</div><div class="cache-row-meta">' + desc + '</div></div>');
      }
      totalChars += groupChars;
      sections.push('<div class="cache-prov"><div class="cache-prov-head"><b>' + g.label + '</b><span>' + g.keys.length + ' claves · ' + formatBytes(groupChars * 2) + '</span></div>' + rows.join('') + '</div>');
    }
    el.innerHTML = '<div class="cache-subhead">localStorage · ' + formatBytes(totalChars * 2) + '</div>' +
      (sections.length ? sections.join('') : '<div class="cache-empty">Sin datos de la app en localStorage</div>');
  } catch(e) {
    el.innerHTML = '<span class="muted">No disponible</span>';
  }
}

function initLogTabs() {
  document.querySelectorAll('.config-log-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.config-log-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const id = tab.dataset.logtab;
      document.querySelectorAll('.config-log-panel').forEach(p => p.style.display = 'none');
      const panel = document.querySelector('.config-log-panel[data-logpanel="' + id + '"]');
      if (panel) panel.style.display = 'block';
    });
  });
}

function initIaConfigTabs() {
  document.querySelectorAll('.config-ia-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.config-ia-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const id = tab.dataset.iacfg;
      document.querySelectorAll('.config-ia-panel').forEach(p => p.style.display = 'none');
      const panel = document.querySelector('.config-ia-panel[data-iacfgpanel="' + id + '"]');
      if (panel) panel.style.display = 'block';
    });
  });
}

function initCacheTabs() {
  document.querySelectorAll('.config-cache-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.config-cache-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const id = tab.dataset.cachetab;
      document.querySelectorAll('.config-cache-panel').forEach(p => p.style.display = 'none');
      const panel = document.querySelector('.config-cache-panel[data-cachepanel="' + id + '"]');
      if (panel) panel.style.display = 'block';
      if (id === 'localstorage') renderLocalStorageCache();
    });
  });
}

// Bloques de Config colapsables: cada .config-card arranca plegado y su <h3>
// hace de cabecera. El botón de la barra superior abre/cierra todos. El estado
// no se persiste: al recargar vuelven a estar plegados.
function setConfigCardOpen(card, open) {
  card.classList.toggle('open', open);
  const head = card.querySelector('.config-card-head');
  if (head) head.setAttribute('aria-expanded', open ? 'true' : 'false');
  updateConfigToggleAllLabel();
}

function updateConfigToggleAllLabel() {
  const btn = document.getElementById('configToggleAllBtn');
  if (!btn) return;
  const cards = document.querySelectorAll('.config-area .config-card');
  const anyClosed = Array.from(cards).some(c => !c.classList.contains('open'));
  btn.textContent = anyClosed ? 'Abrir todos' : 'Cerrar todos';
}

function initConfigAccordion() {
  const container = document.querySelector('.config-area .config-container');
  if (!container || container.dataset.accordion) return;
  container.dataset.accordion = '1';
  const cards = Array.from(container.querySelectorAll(':scope > .config-card'));
  cards.forEach(card => {
    const head = card.querySelector('h3');
    if (!head) return;
    // Envolver el contenido en un body para poder plegarlo sin tocar el HTML.
    const body = document.createElement('div');
    body.className = 'config-card-body';
    while (head.nextSibling) body.appendChild(head.nextSibling);
    card.appendChild(body);
    head.classList.add('config-card-head');
    head.setAttribute('role', 'button');
    head.setAttribute('tabindex', '0');
    head.setAttribute('aria-expanded', 'false');
    const chevron = document.createElement('span');
    chevron.className = 'config-card-chevron';
    chevron.textContent = '▶';
    head.appendChild(chevron);
    const toggle = () => setConfigCardOpen(card, !card.classList.contains('open'));
    head.addEventListener('click', toggle);
    head.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(); }
    });
  });
  const allBtn = document.getElementById('configToggleAllBtn');
  if (allBtn) {
    allBtn.addEventListener('click', () => {
      const anyClosed = cards.some(c => !c.classList.contains('open'));
      cards.forEach(c => setConfigCardOpen(c, anyClosed));
      updateConfigToggleAllLabel();
    });
  }
  updateConfigToggleAllLabel();
}
