// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

document.addEventListener('DOMContentLoaded', () => {
  initMap();
  showProvinceScreen();
  populateHistoryDaysSelect();

  STATE.map.on('contextmenu', e => {
    L.DomEvent.preventDefault(e);
    STATE.userLat = e.latlng.lat;
    STATE.userLng = e.latlng.lng;
    updateUserMarker(STATE.userLat, STATE.userLng);
    setInfoText('Posición manual establecida');
    render(false);
  });

  // Restore logs BEFORE any API call (fetchProvinces overwrites localStorage)
  // OJO: API_LOG_RING y PUSH_LOG_RING son `const` de nivel superior en scripts
  // clásicos, así que viven en el entorno léxico global pero NO en `window`:
  // hay que referenciarlos por su identificador, no por window.algo.
  try {
    const savedApi = localStorage.getItem('gasolineras_api_log');
    if (savedApi) { const p = JSON.parse(savedApi); if (Array.isArray(p) && typeof API_LOG_RING !== 'undefined') API_LOG_RING.load(p); }
  } catch(e) {}
  try {
    const savedPush = localStorage.getItem('gasolineras_push_log');
    if (savedPush) { const p = JSON.parse(savedPush); if (Array.isArray(p) && typeof PUSH_LOG_RING !== 'undefined') PUSH_LOG_RING.load(p); }
  } catch(e) {}
  renderApiLog();
  renderPushLog();

  fetchProvinces();
  // Purga del histórico fuera del rango consultable (hoy - HISTORY_DAYS_MAX).
  pruneHistoryCache().then(n => { if (n) console.info('Purga de histórico:', n, 'fechas'); }).catch(() => {});

  document.getElementById('searchToggleBtn').addEventListener('click', () => {
    const row = document.getElementById('searchRow');
    const btn = document.getElementById('searchToggleBtn');
    const isHidden = row.classList.contains('hide');
    row.classList.toggle('hide', !isHidden);
    btn.classList.toggle('btn-active', isHidden);
    btn.setAttribute('aria-expanded', String(isHidden));
    if (isHidden) document.getElementById('search').focus();
  });
  document.getElementById('refreshBtn')?.addEventListener('click', () => refreshCurrentData());
  // Sin debounce, cada tecla recorría y pintaba tabla + mapa + «Ambos».
  const searchRender = debounce(() => render(false), 200);
  document.getElementById('search').addEventListener('input', () => {
    STATE.page = 1;
    searchRender();
  });
  document.getElementById('fuelFilter').addEventListener('change', e => { STATE.selectedFuel = e.target.value; STATE.page = 1; render(false); });
  document.getElementById('provFilter').addEventListener('change', e => {
    if (e.target.value) {
      fetchProvinceData(e.target.value);
    }
  });
  document.getElementById('locFilter').addEventListener('change', e => {
    STATE.selectedLoc = e.target.value;
    populateBrandFilter();
    STATE.page = 1;
    render(false);
  });
  document.getElementById('mapStyle').addEventListener('change', e => {
    setTileLayer(e.target.value);
    saveState();
  });
  document.getElementById('geolocBtn').addEventListener('click', locateUser);
  document.getElementById('maxDistance').addEventListener('input', () => { STATE.maxDistance = document.getElementById('maxDistance').value; STATE.page = 1; render(false); });
  document.getElementById('pageSize').addEventListener('change', e => {
    STATE.pageSize = parseInt(e.target.value) || 0;
    STATE.page = 1;
    render(false);
  });
  document.getElementById('prevPage').addEventListener('click', () => { if (STATE.page > 1) { STATE.page--; doSort(); } });
  document.getElementById('nextPage').addEventListener('click', () => {
    const totalPages = STATE.pageSize === 0 ? 1 : Math.ceil(STATE.filtered.length / STATE.pageSize);
    if (STATE.page < totalPages) { STATE.page++; doSort(); }
  });
  document.getElementById('clearApiLogBtn')?.addEventListener('click', clearApiLog);
  document.getElementById('clearPushLogBtn')?.addEventListener('click', clearPushLog);
  initCacheTabs();
  initIaConfigTabs();
  initConfigAccordion();
  initCacheActions();
  initLogTabs();
  initCompare();
  document.getElementById('favToggleBtn').addEventListener('click', () => {
    STATE.showFavoritesOnly = !STATE.showFavoritesOnly;
    STATE.page = 1;
    render(false);
  });

  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    if (STATE.data.length) {
      STATE.selectedFuel = '';
      STATE.selectedLoc = '';
      STATE.selectedBrands = [];
      STATE.selectedId = null;
      STATE.page = 1;
      STATE.maxDistance = '';
      STATE.showFavoritesOnly = false;
      document.getElementById('search').value = '';
      document.getElementById('searchRow').classList.add('hide');
      document.getElementById('searchToggleBtn').classList.remove('btn-active');
      document.getElementById('searchToggleBtn').setAttribute('aria-expanded', 'false');
      document.getElementById('maxDistance').value = '';
      document.getElementById('fuelFilter').value = '';
      document.getElementById('locFilter').value = '';
      document.getElementById('favToggleBtn').classList.remove('active');
      document.getElementById('favToggleBtn').textContent = '☆';
      populateBrandFilter();
      render(false);
    }
  });

  document.getElementById('brandFilterBtn').addEventListener('click', e => {
    e.stopPropagation();
    const btn = e.currentTarget;
    const dd = document.getElementById('brandFilterDropdown');
    const rect = btn.getBoundingClientRect();
    const willOpen = !dd.classList.contains('open');
    dd.classList.toggle('open');
    if (!willOpen) return;
    // Alineado por defecto con el botón; si se saldría por la derecha se abre
    // hacia la izquierda (alineado por el borde derecho del botón) para que se
    // vean todos los valores.
    const gap = 4;
    const ddWidth = dd.offsetWidth;
    let left = rect.left;
    if (left + ddWidth > window.innerWidth - gap) {
      left = Math.max(gap, rect.right - ddWidth);
    }
    dd.style.left = left + 'px';
    dd.style.top = rect.bottom + 'px';
  });
  document.getElementById('brandFilterDropdown').addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', () => document.getElementById('brandFilterDropdown').classList.remove('open'));

  document.querySelectorAll('.bottom-tab').forEach(tab => {
    tab.addEventListener('click', () => setActiveTab(tab.dataset.tab));
  });

  document.addEventListener('change', e => {
    const container = e.target.closest('.popup-tab-content[data-ptab-content="history"]');
    if (!container) return;
    if (e.target.closest('.popup-history-fuel') || e.target.closest('.popup-history-days')) {
      const station = STATE.data.find(x => x.IDEESS === container.dataset.id);
      if (station) {
        const fuel = container.querySelector('.popup-history-fuel').value;
        loadPopupChartForFuel(container, station, fuel);
      }
    }
  });

  document.addEventListener('click', e => {
    const favBtn = e.target.closest('.fav-btn');
    if (favBtn) {
      const id = favBtn.dataset.id;
      if (id) toggleFavorite(id);
      return;
    }

    const popupTab = e.target.closest('.popup-tab');
    if (popupTab) {
      const tabId = popupTab.dataset.ptab;
      const container = popupTab.closest('.popup-container');
      if (container) {
        container.querySelectorAll('.popup-tab').forEach(t => t.classList.toggle('active', t.dataset.ptab === tabId));
        container.querySelectorAll('.popup-tab-content').forEach(c => {
          c.style.display = c.dataset.ptabContent === tabId ? 'block' : 'none';
        });
        if (tabId === 'history') {
          const hc = container.querySelector('.popup-tab-content[data-ptab-content="history"]');
          if (hc && !hc.dataset.loaded) loadPopupHistory(hc, hc.dataset.id);
          // Ya cargado: puede tener una gráfica pendiente de repintar (se cargó
          // con el popup cerrado o el tab oculto), hay que pintarla ahora.
          else if (hc) redrawPopupCharts(hc);
        }
      }
      return;
    }

    const th = e.target.closest('.table-wrap th');
    if (th && th.dataset.col) { toggleSort(th.dataset.col); return; }

    const tr = e.target.closest('.table-wrap tr');
    if (!tr) return;

    const id = tr.dataset.id;
    if (!id) return;
    STATE.selectedId = id;
    if (!(STATE.activeTab === 'tab-both' && isMobileLayout())) showDetail(id);
    const m = STATE.markerMap[id];
    // En la vista Tabla el mapa está oculto: abrir el popup ahí lo dejaría
    // medido a 0 y al cambiar a Mapa saldría recortado. Se abre al cambiar.
    if (m && mapTabActive()) { m.openPopup(); STATE.map.panTo(m.getLatLng()); }
  });

  document.addEventListener('keydown', e => {
    if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
    const tr = e.target.closest && e.target.closest('.table-wrap tr');
    // Solo cuando el foco está en la propia fila: si algún día hay controles
    // dentro, Enter/espacio deben seguir siendo suyos.
    if (!tr || e.target !== tr || !tr.dataset.id) return;
    e.preventDefault();
    const id = tr.dataset.id;
    STATE.selectedId = id;
    if (!(STATE.activeTab === 'tab-both' && isMobileLayout())) showDetail(id);
    const m = STATE.markerMap[id];
    if (m && mapTabActive()) { m.openPopup(); STATE.map.panTo(m.getLatLng()); }
  });

  document.getElementById('historyDays')?.addEventListener('change', e => {
    STATE.historyDays = clampHistoryDays(parseInt(e.target.value, 10));
    window._historyCache = null;
    saveState();
    const s = STATE;
    if (s.selectedId) {
      const d = s.data.find(x => x.IDEESS === s.selectedId);
      if (d) loadHistory(d);
    }
  });

  document.getElementById('historyFuel')?.addEventListener('change', e => {
    const s = STATE;
    if (s.selectedId) {
      const d = s.data.find(x => x.IDEESS === s.selectedId);
      if (d) loadChartForFuel(d, e.target.value);
    }
  });

  document.getElementById('detailClose').addEventListener('click', () => {
    document.getElementById('detailPanel').classList.remove('show');
    STATE.selectedId = null;
  });

  document.querySelectorAll('.detail-tab').forEach(tab => {
    tab.addEventListener('click', () => switchDetailTab(tab.dataset.dtab));
  });

  document.getElementById('addDiscountBtn').addEventListener('click', addEmptyDiscountRow);
  document.addEventListener('click', e => {
    const btn = e.target.closest('.ls-del-btn');
    if (btn) {
      localStorage.removeItem(btn.dataset.lsKey);
      renderLocalStorageCache();
    }
  });

  const saved = loadState();
  if (saved) {
    if (saved.discounts) STATE.discounts = saved.discounts;
    if (saved.favorites) STATE.favorites = saved.favorites;
    if (saved.sortCol) STATE.sortCol = saved.sortCol;
    if (saved.sortDir) STATE.sortDir = saved.sortDir;
    if (saved.selectedProv) STATE.selectedProv = saved.selectedProv;
    if (saved.historyDays) {
      STATE.historyDays = clampHistoryDays(saved.historyDays);
      populateHistoryDaysSelect();
    }
    if (saved.showFavoritesOnly !== undefined) STATE.showFavoritesOnly = !!saved.showFavoritesOnly;
    if (typeof saved.compareLiters === 'number' && saved.compareLiters > 0) STATE.compareLiters = saved.compareLiters;
    // El límite de favoritas solo se restaura si el usuario lo fijó a mano;
    // los estados antiguos (compareCount: 5) pasan a comparar todas.
    if (saved.compareCountCustom && typeof saved.compareCount === 'number' && saved.compareCount > 0) {
      STATE.compareCount = saved.compareCount;
      STATE.compareCountCustom = true;
    }
    if (saved.activeTab) setActiveTab(saved.activeTab);
    if (saved.selectedTile) { document.getElementById('mapStyle').value = saved.selectedTile; setTileLayer(saved.selectedTile); }
    if (saved.mapCenter && saved.mapZoom) {
      STATE.map.setView(saved.mapCenter, saved.mapZoom);
    }
    if (saved.pageSize !== undefined) {
      STATE.pageSize = saved.pageSize;
      const ps = document.getElementById('pageSize');
      if (ps) ps.value = saved.pageSize === 0 ? '0' : String(saved.pageSize);
    }
    if (saved.selectedFuel) {
      STATE.selectedFuel = saved.selectedFuel;
      document.getElementById('fuelFilter').value = saved.selectedFuel;
    }
    if (saved.selectedLoc) {
      STATE.selectedLoc = saved.selectedLoc;
      document.getElementById('locFilter').value = saved.selectedLoc;
    }
    if (saved.maxDistance) {
      STATE.maxDistance = saved.maxDistance;
      document.getElementById('maxDistance').value = saved.maxDistance;
    }
    if (saved.userLat != null && saved.userLng != null) {
      STATE.userLat = saved.userLat;
      STATE.userLng = saved.userLng;
      updateUserMarker(saved.userLat, saved.userLng);
    }
    if (saved.checkInterval) STATE.checkInterval = saved.checkInterval;
    if (saved.priceFallDays !== undefined) STATE.priceFallDays = saved.priceFallDays;
    if (typeof saved.cacheTtl === 'number' && saved.cacheTtl >= 0) {
      STATE.cacheTtl = saved.cacheTtl;
      const ttlEl = document.getElementById('cacheTtl');
      if (ttlEl) ttlEl.value = saved.cacheTtl;
    }
    if (saved.priceCheckMode === 'average' || saved.priceCheckMode === 'consecutive') STATE.priceCheckMode = saved.priceCheckMode;
    if (saved.pushNotificationsEnabled) STATE.pushNotificationsEnabled = saved.pushNotificationsEnabled;
    if (saved.pushOnPriceRise) STATE.pushOnPriceRise = saved.pushOnPriceRise;
  }

  // Sync push config to IndexedDB for SW access
  setPushConfig({
    checkInterval: STATE.checkInterval,
    priceFallDays: STATE.priceFallDays,
    priceCheckMode: STATE.priceCheckMode,
    cacheTtl: getCacheTtl(),
    pushNotificationsEnabled: STATE.pushNotificationsEnabled,
    pushOnPriceRise: STATE.pushOnPriceRise
  });

  function syncPushConfig() {
    setPushConfig({
      checkInterval: STATE.checkInterval,
      priceFallDays: STATE.priceFallDays,
      priceCheckMode: STATE.priceCheckMode,
      cacheTtl: getCacheTtl(),
      pushNotificationsEnabled: STATE.pushNotificationsEnabled,
      pushOnPriceRise: STATE.pushOnPriceRise
    });
  }

  document.getElementById('pushNotifBtn').addEventListener('click', async () => {
    const isCurrentlySubscribed = isPushSubscribed();
    if (isCurrentlySubscribed) {
      await unsubscribeUserFromPush();
      STATE.pushNotificationsEnabled = false;
      STATE.pushOnPriceRise = false;
      document.getElementById('pushNotifToggle').checked = false;
      document.getElementById('pushRiseToggle').checked = false;
      document.getElementById('pushNotifBtn').classList.remove('active');
      logPushEvent('Toolbar', 'desuscripción manual');
      console.log('[Push] Desuscripción manual desde toolbar');
    } else {
      const success = await subscribeUserToPush();
      if (success) {
        STATE.pushNotificationsEnabled = true;
        document.getElementById('pushNotifToggle').checked = true;
        document.getElementById('pushNotifBtn').classList.add('active');
        syncPushConfig();
        registerPeriodicSync();
        logPushEvent('Toolbar', 'suscripción manual');
        console.log('[Push] Suscripción manual desde toolbar');
      }
    }
    saveState();
  });

  async function trySubscribe() {
    const browser = await readBrowserPushSubscription();
    const stored = isPushSubscribed();
    let subscribed = stored;
    if (browser.known) {
      subscribed = !!browser.sub;
      try {
        if (browser.sub) localStorage.setItem(PUSH_SUBSCRIPTION_KEY, JSON.stringify(browser.sub));
        else localStorage.removeItem(PUSH_SUBSCRIPTION_KEY);
      } catch (e) {}
      if (subscribed !== stored) {
        logPushEvent('AutoSubscribe', subscribed
          ? 'el navegador tenía suscripción; espejo de localStorage recuperado'
          : 'localStorage decía suscrito pero el navegador la revocó: espejo limpiado');
      }
    }
    if (subscribed) {
      logPushEvent('AutoSubscribe', 'ya suscrito — activando sin llamar a la API');
      console.log('[Push] Ya suscrito, activando sin llamar a la API');
      document.getElementById('pushNotifBtn').classList.add('active');
      syncPushConfig();
      registerPeriodicSync();
      return true;
    }
    const success = await subscribeUserToPush();
    if (success) {
      logPushEvent('AutoSubscribe', 'suscripción exitosa');
      console.log('[Push] Suscripción exitosa');
      document.getElementById('pushNotifBtn').classList.add('active');
      syncPushConfig();
      registerPeriodicSync();
    } else {
      logPushEvent('AutoSubscribe', 'error al suscribir');
      console.log('[Push] Error al suscribir');
    }
    return success;
  }

  async function tryUnsubscribe() {
    const sub = getPushSubscription();
    if (sub && !STATE.pushNotificationsEnabled && !STATE.pushOnPriceRise) {
      await unsubscribeUserFromPush();
      logPushEvent('AutoUnsubscribe', 'ningún check activo');
      console.log('[Push] Desuscripción completada (ningún check activo)');
      document.getElementById('pushNotifBtn').classList.remove('active');
    } else {
      logPushEvent('AutoUnsubscribe', 'otros checks aún activos — no se desuscribe');
      console.log('[Push] No se desuscribe: otros checks aún activos');
    }
  }

  document.getElementById('pushNotifToggle')?.addEventListener('change', async (e) => {
    const wasSubscribed = isPushSubscribed();
    if (e.target.checked) {
      const ok = await trySubscribe();
      STATE.pushNotificationsEnabled = ok;
      if (!ok) e.target.checked = false;
    } else {
      STATE.pushNotificationsEnabled = false;
      await tryUnsubscribe();
    }
    const nowSubscribed = isPushSubscribed();
    logPushEvent('🔔 bajada', (STATE.pushNotificationsEnabled ? 'activado' : 'desactivado') + ' | suscripción: ' + (wasSubscribed ? 'sí→' : 'no→') + (nowSubscribed ? 'sí' : 'no'));
    saveState();
    syncPushConfig();
  });

  document.getElementById('pushRiseToggle')?.addEventListener('change', async (e) => {
    const wasSubscribed = isPushSubscribed();
    if (e.target.checked) {
      const ok = await trySubscribe();
      STATE.pushOnPriceRise = ok;
      if (!ok) e.target.checked = false;
    } else {
      STATE.pushOnPriceRise = false;
      await tryUnsubscribe();
    }
    const nowSubscribed = isPushSubscribed();
    logPushEvent('📈 subida', (STATE.pushOnPriceRise ? 'activado' : 'desactivado') + ' | suscripción: ' + (wasSubscribed ? 'sí→' : 'no→') + (nowSubscribed ? 'sí' : 'no'));
    saveState();
    syncPushConfig();
  });

  document.getElementById('checkInterval')?.addEventListener('change', (e) => {
    const v = parseFloat(e.target.value);
    STATE.checkInterval = isNaN(v) || v < 0 ? 8 : v;
    logPushEvent('checkInterval', STATE.checkInterval + 'h');
    saveState();
    setPushConfig({
      checkInterval: STATE.checkInterval,
      priceFallDays: STATE.priceFallDays,
      priceCheckMode: STATE.priceCheckMode,
      cacheTtl: getCacheTtl(),
      pushNotificationsEnabled: STATE.pushNotificationsEnabled,
      pushOnPriceRise: STATE.pushOnPriceRise
    });
    if (STATE.pushNotificationsEnabled || STATE.pushOnPriceRise) {
      registerPeriodicSync();
    }
  });

  document.getElementById('priceFallDays')?.addEventListener('change', (e) => {
    const v = parseInt(e.target.value);
    STATE.priceFallDays = isNaN(v) || v < 2 ? 14 : v;
    logPushEvent('priceFallDays', STATE.priceFallDays + 'd');
    saveState();
    setPushConfig({
      checkInterval: STATE.checkInterval,
      priceFallDays: STATE.priceFallDays,
      priceCheckMode: STATE.priceCheckMode,
      cacheTtl: getCacheTtl(),
      pushNotificationsEnabled: STATE.pushNotificationsEnabled,
      pushOnPriceRise: STATE.pushOnPriceRise
    });
  });

  document.getElementById('cacheTtl')?.addEventListener('change', () => {
    STATE.cacheTtl = getCacheTtl();
    saveState();
    setPushConfig({
      checkInterval: STATE.checkInterval,
      priceFallDays: STATE.priceFallDays,
      priceCheckMode: STATE.priceCheckMode,
      cacheTtl: getCacheTtl(),
      pushNotificationsEnabled: STATE.pushNotificationsEnabled,
      pushOnPriceRise: STATE.pushOnPriceRise
    });
  });

  document.querySelectorAll('input[name="priceCheckMode"]')?.forEach(el => {
    el.addEventListener('change', (e) => {
      if (!e.target.checked) return;
      STATE.priceCheckMode = e.target.value;
      logPushEvent('priceCheckMode', STATE.priceCheckMode);
      saveState();
      syncPushConfig();
    });
  });

  async function handleTestNotification(mode) {
    if (!isPushSubscribed()) {
      const success = await subscribeUserToPush();
      if (success) {
        STATE.pushNotificationsEnabled = true;
        document.getElementById('pushNotifToggle').checked = true;
        document.getElementById('pushNotifBtn').classList.add('active');
        saveState();
      }
    }
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return;
    }
    syncPushConfig();
    registerPeriodicSync();
    const label = mode === 'rise' ? 'subida' : 'bajada';
    const swCtrl = navigator.serviceWorker.controller;
    if (swCtrl) {
      swCtrl.postMessage({ type: 'trigger-price-check', mode });
      logPushEvent('🧪 Test', 'modo=' + label + ' mensaje enviado al SW (id=' + swCtrl.id + ')');
    } else {
      logPushEvent('🧪 Test', 'modo=' + label + ' ⚠️ SW sin controlador — no se puede enviar mensaje');
    }
    const testTitle = '🧪 Test notificaciones: ' + label;
    const testBody = 'Chequeo completado para ' + label + ' de precio.';
    logPushEvent('🧪 Test', 'notificación mostrada: título="' + testTitle + '" body="' + testBody + '"');
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(testTitle, {
      body: testBody,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      tag: 'push-test',
      requireInteraction: false,
      data: { alerts: [] }
    });
  }

  document.getElementById('pushNotifTestBtn')?.addEventListener('click', () => handleTestNotification('drop'));
  document.getElementById('pushRiseTestBtn')?.addEventListener('click', () => handleTestNotification('rise'));

  async function getCurrentSwVersion() {
    return new Promise(resolve => {
      const timer = setTimeout(() => resolve({ version: 0, buildTime: '' }), 2000);
      try {
        const mc = new MessageChannel();
        mc.port1.onmessage = e => { clearTimeout(timer); resolve({ version: e.data.version || 0, buildTime: e.data.buildTime || '' }); };
        navigator.serviceWorker.controller.postMessage({ type: 'get-version' }, [mc.port2]);
      } catch { clearTimeout(timer); resolve({ version: 0, buildTime: '' }); }
    });
  }

  async function showAppVersion() {
    if (!('serviceWorker' in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const ver = await getCurrentSwVersion();
      const el = document.getElementById('appCurrentVersion');
      if (el) el.textContent = 'v' + ver.version + (ver.buildTime ? ' (' + ver.buildTime + ')' : '');
    } catch {}
  }

  document.getElementById('checkUpdateBtn').addEventListener('click', async () => {
    const statusEl = document.getElementById('updateStatus');
    if (!('serviceWorker' in navigator)) {
      statusEl.textContent = '❌ Service Worker no disponible en esta vista';
      return;
    }
    statusEl.textContent = '🔄 Buscando actualizaciones...';

    async function showUpdateFound(serverLabel, versionLabel) {
      statusEl.innerHTML = '🔄 Nueva versión disponible ' + (serverLabel || '') + ' (actual ' + (versionLabel || '') + ') <button class="reload-btn">Recargar ahora</button>';
      statusEl.querySelector('.reload-btn').addEventListener('click', () => location.reload());
    }

    try {
      const reg = await navigator.serviceWorker.ready;
      const currentVersion = await getCurrentSwVersion();
      const versionLabel = 'v' + currentVersion.version + (currentVersion.buildTime ? ' (' + currentVersion.buildTime + ')' : '');

      // Method 1: Standard SW update check via reg.update()
      let resolved = false;
      const timeout = setTimeout(async () => {
        if (resolved) return;
        resolved = true;
        // Method 2: Direct version comparison (catches asset-only changes)
        try {
          const resp = await fetch('sw.js?t=' + Date.now(), { cache: 'no-cache' });
          const text = await resp.text();
          const match = text.match(/const APP_VERSION\s*=\s*(\d+)/);
          const serverVersion = match ? parseInt(match[1]) : 0;
          const serverBuild = text.match(/const BUILD_TIME\s*=\s*'([^']+)'/) ? text.match(/const BUILD_TIME\s*=\s*'([^']+)'/)[1] : '';
          const serverLabel = 'v' + serverVersion + (serverBuild ? ' (' + serverBuild + ')' : '');
          if (serverVersion > currentVersion.version) {
            await showUpdateFound(serverLabel, versionLabel);
          } else {
            statusEl.textContent = '✅ Tienes la última versión (' + versionLabel + ')';
          }
        } catch {
          statusEl.textContent = '✅ Tienes la última versión (' + versionLabel + ')';
        }
      }, 12000);

      reg.addEventListener('updatefound', () => {
        if (resolved) return;
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (resolved) return;
          if (newWorker.state === 'installed' || newWorker.state === 'activated') {
            resolved = true;
            clearTimeout(timeout);
            showUpdateFound('', versionLabel);
          }
        });
      });
      await reg.update();
    } catch (e) {
      statusEl.textContent = '❌ Error al buscar actualizaciones: ' + e.message;
    }
  });

  // Initialize AI chat
  initAiProviderTabs();
  renderAiKeysConfig();
  renderAiProviderVisibilityConfig();
  renderAiPromptsConfig();
  initAiChat();
  initAiModelRefreshButtons();
  autoRefreshAiModels(document.querySelector('.ia-provider-tab.active')?.dataset.iaprovider);

  // Show current app version in config
  showAppVersion();

  // Initialize push notification UI
  const sub = getPushSubscription();
  if (sub) {
    document.getElementById('pushNotifBtn')?.classList.add('active');
    const swOk = 'serviceWorker' in navigator && navigator.serviceWorker.controller;
    const bajadaOn = STATE.pushNotificationsEnabled ? '⬇ sí' : '⬇ no';
    const subidaOn = STATE.pushOnPriceRise ? '⬆ sí' : '⬆ no';
    logPushEvent('Estado inicial', 'suscrito — ' + bajadaOn + ' ' + subidaOn + ' | endpoint: ' + (sub.endpoint || '').slice(0, 30) + '… SW: ' + (swOk ? '✅ conectado' : '❌ sin controlador'));
  } else {
    logPushEvent('Estado inicial', 'no suscrito — sin notificaciones configuradas');
  }
  const bajadaToggle = document.getElementById('pushNotifToggle');
  if (bajadaToggle) bajadaToggle.checked = STATE.pushNotificationsEnabled;
  const riseToggle = document.getElementById('pushRiseToggle');
  if (riseToggle) riseToggle.checked = STATE.pushOnPriceRise;
  const intervalEl = document.getElementById('checkInterval');
  if (intervalEl) intervalEl.value = STATE.checkInterval;
  const fallDaysEl = document.getElementById('priceFallDays');
  if (fallDaysEl) fallDaysEl.value = STATE.priceFallDays;
  const modeRadio = document.querySelector('input[name="priceCheckMode"][value="' + STATE.priceCheckMode + '"]');
  if (modeRadio) modeRadio.checked = true;
  const ttlEl = document.getElementById('cacheTtl');
  if (ttlEl) ttlEl.value = STATE.cacheTtl;

  // Reconciliación con el navegador: localStorage es solo un espejo y puede
  // estar desfasado (suscripción revocada desde Chrome, o perdida al limpiar
  // los datos del sitio). No bloquea el arranque ni toca nada si no se puede
  // saber (file://, sin registro de SW).
  readBrowserPushSubscription().then(res => {
    if (!res.known) return;
    const stored = isPushSubscribed();
    if (!!res.sub === stored) return;
    try {
      if (res.sub) localStorage.setItem(PUSH_SUBSCRIPTION_KEY, JSON.stringify(res.sub));
      else localStorage.removeItem(PUSH_SUBSCRIPTION_KEY);
    } catch (e) {}
    document.getElementById('pushNotifBtn')?.classList.toggle('active', !!res.sub);
    logPushEvent('Estado inicial', res.sub
      ? 'suscripción del navegador recuperada (localStorage estaba vacío)'
      : 'suscripción revocada en el navegador: aviso limpiado');
    if (res.sub) registerPeriodicSync();
  }).catch(() => {});

  // Start periodic sync + initial check if already subscribed
  if (sub) {
    registerPeriodicSync().then(() => {
      const _c = []; if (STATE.pushNotificationsEnabled) _c.push('bajada'); if (STATE.pushOnPriceRise) _c.push('subida'); logPushEvent('⏰ Startup', '✅ push lanzado — ' + (_c.length ? _c.join(' + ') : 'ningún check') + ', cada ' + STATE.checkInterval + 'h, modo ' + STATE.priceCheckMode);
    });
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'trigger-price-check' });
      logPushEvent('⏰ Startup', 'check inicial enviado al SW');
    } else {
      logPushEvent('⏰ Startup', '⚠️ SW sin controlador — check inicial diferido');
      navigator.serviceWorker.ready.then(() => {
        if (navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'trigger-price-check' });
          logPushEvent('⏰ Startup', 'check inicial enviado tras SW ready');
        }
      });
    }
  }

  // Handle postMessage from Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', async event => {
      if (event.data.type === 'open-favorite') {
        const id = String(event.data.favoriteId || '');
        if (!id) return;
        // La favorita puede ser de otra provincia: sin cargarla, showDetail()
        // no encuentra la estación y el aviso de la notificación no hace nada.
        if (!STATE.data.some(d => String(d.IDEESS) === id)) {
          try {
            const favs = await dbGetAllFavorites();
            const fav = favs.find(f => String(f.id) === id);
            if (fav && fav.provinceName && fav.provinceName !== STATE.selectedProv) {
              const ok = await fetchProvinceData(fav.provinceName);
              if (!ok) return;
            }
          } catch (e) {}
        }
        setActiveTab('tab-table');
        showDetail(id);
      }
      if (event.data.type === 'push-log') {
        logPushEvent(event.data.event, event.data.detail);
      }
    });
  }

  // Register periodic sync (with setInterval fallback for desktop)
  let _pushIntervalId = null;
  let _periodicSyncUnavailable = false;
  async function registerPeriodicSync() {
    clearInterval(_pushIntervalId);
    _pushIntervalId = null;
    const intervalMs = STATE.checkInterval * 60 * 60 * 1000;
    if (intervalMs <= 0) return;
    if (!_periodicSyncUnavailable && 'serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.ready;
        if ('periodicSync' in reg) {
          await reg.periodicSync.register('check-favorite-prices', {
            minInterval: intervalMs
          });
          logPushEvent('PeriodicSync', 'registrado cada ' + STATE.checkInterval + 'h');
          console.log('Periodic sync registered with interval:', STATE.checkInterval, 'hours');
        }
      } catch (error) {
        _periodicSyncUnavailable = true;
        if (error.name === 'NotAllowedError') {
          logPushEvent('PeriodicSync', 'no disponible (requiere PWA instalada) — usando fallback setInterval');
          console.warn('Periodic sync no disponible (requiere PWA instalada). Usando fallback setInterval.');
        } else {
          logPushEvent('PeriodicSync', 'error: ' + error.message);
          console.error('Error registering periodic sync:', error);
        }
      }
    } else {
      if (!('serviceWorker' in navigator)) _periodicSyncUnavailable = true;
    }
    _pushIntervalId = setInterval(() => {
      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'trigger-price-check' });
      }
    }, intervalMs);
    logPushEvent('⏱️ setInterval', 'fallback cada ' + STATE.checkInterval + 'h');
    console.log('setInterval fallback registered:', STATE.checkInterval, 'hours');
  }

});
