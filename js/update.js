// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

// Registro del Service Worker, aviso de compilación nueva y actualización
// manual: el SW nuevo se queda esperando (sin skipWaiting en install) hasta que
// el usuario pulsa «Descargar la nueva versión» en el aviso o en Config.

let _updateRegistration = null;
let _updateNeedRefresh = false;
let _updateHadController = false;
let _updateReloading = false;
let _updateBannerDismissed = false;
let _updateBannerRemote = null;

/** `20261226-113501` → `26/12/2026 11:35`. */
function formatBuildTime(value) {
  const match = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})$/.exec(String(value || ''));
  if (!match) return String(value || '');
  const [, year, month, day, hours, minutes] = match;
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

function versionLabel(version, buildTime) {
  return buildTime ? `v${version} (${formatBuildTime(buildTime)})` : `v${version}`;
}

/** Lee `version.json` de la red (nunca de la caché HTTP). */
async function fetchRemoteVersion() {
  try {
    const response = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!response.ok) return null;
    const data = await response.json();
    if (data == null || data.version == null || typeof data.buildTime !== 'string') return null;
    return { version: data.version, buildTime: data.buildTime };
  } catch {
    return null;
  }
}

function isNewBuild(remote, localBuildTime) {
  if (!remote || !remote.buildTime) return false;
  return remote.buildTime !== localBuildTime;
}

async function getUpdateRegistration() {
  if (!('serviceWorker' in navigator)) return null;
  if (_updateRegistration) return _updateRegistration;
  try {
    _updateRegistration = (await navigator.serviceWorker.getRegistration()) || null;
  } catch {
    _updateRegistration = null;
  }
  return _updateRegistration;
}

async function getCurrentSwVersion() {
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve({ version: 0, buildTime: '' }), 2000);
    try {
      const mc = new MessageChannel();
      mc.port1.onmessage = e => {
        clearTimeout(timer);
        resolve({
          version: (e.data && e.data.version) || 0,
          buildTime: (e.data && e.data.buildTime) || ''
        });
      };
      const controller = navigator.serviceWorker && navigator.serviceWorker.controller;
      if (!controller) {
        clearTimeout(timer);
        resolve({ version: 0, buildTime: '' });
        return;
      }
      controller.postMessage({ type: 'get-version' }, [mc.port2]);
    } catch {
      clearTimeout(timer);
      resolve({ version: 0, buildTime: '' });
    }
  });
}

async function waitForWaitingWorker(reg, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (reg.waiting || _updateNeedRefresh) return true;
    if (!reg.installing) return Boolean(reg.waiting) || _updateNeedRefresh;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  return Boolean(reg.waiting) || _updateNeedRefresh;
}

async function checkForUpdate() {
  const reg = await getUpdateRegistration();
  if (!reg) return { status: 'unsupported' };

  const remote = await fetchRemoteVersion();
  const local = await getCurrentSwVersion();
  let updateError = null;
  try {
    await reg.update();
  } catch (cause) {
    updateError = cause instanceof Error ? cause.message : 'No se pudo consultar el servidor.';
  }

  await waitForWaitingWorker(reg, 8000);

  if (_updateNeedRefresh || reg.waiting || isNewBuild(remote, local.buildTime)) {
    return { status: 'update', remote };
  }
  if (updateError && !remote) return { status: 'error', message: updateError };
  return { status: 'current' };
}

/**
 * Descarga y activa la versión nueva: pide al SW en espera que haga
 * `skipWaiting()` y espera a que `controllerchange` recargue la página.
 */
async function downloadUpdate() {
  const reg = await getUpdateRegistration();
  if (reg) {
    try {
      await reg.update();
    } catch {
      // Sin red se recarga igualmente con lo que haya en caché.
    }
    await waitForWaitingWorker(reg, 10000);
    if (reg.waiting) {
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      // Si el navegador no dispara controllerchange en unos segundos, recarga.
      setTimeout(() => {
        if (!_updateReloading) location.reload();
      }, 5000);
      return;
    }
  }
  location.reload();
}

function updateBannerElement() {
  return document.getElementById('updateBanner');
}

function renderUpdateBanner() {
  const banner = updateBannerElement();
  const text = document.getElementById('updateBannerText');
  if (!banner) return;
  if (_updateBannerDismissed) {
    banner.hidden = true;
    return;
  }
  let label = 'Nueva versión disponible';
  if (_updateBannerRemote && _updateBannerRemote.buildTime) {
    label += ': ' + versionLabel(_updateBannerRemote.version, _updateBannerRemote.buildTime);
  }
  if (text) text.textContent = label + '. Pulsa «Descargar la nueva versión» para instalarla y recargar.';
  banner.hidden = false;
}

function showUpdateBanner(remote) {
  if (remote) _updateBannerRemote = remote;
  _updateNeedRefresh = true;
  renderUpdateBanner();
}

function hideUpdateBanner() {
  const banner = updateBannerElement();
  if (banner) banner.hidden = true;
}

function onServiceWorkerRegistered(reg) {
  if (!reg) return;
  _updateRegistration = reg;
  if (reg.waiting && navigator.serviceWorker.controller) {
    showUpdateBanner(null);
    fetchRemoteVersion().then(remote => {
      if (remote) {
        _updateBannerRemote = remote;
        renderUpdateBanner();
      }
    });
  }
  reg.addEventListener('updatefound', () => {
    const newWorker = reg.installing;
    if (!newWorker) return;
    newWorker.addEventListener('statechange', () => {
      if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
        showUpdateBanner(null);
        fetchRemoteVersion().then(remote => {
          if (remote) {
            _updateBannerRemote = remote;
            renderUpdateBanner();
          }
        });
      }
    });
  });
}

async function showAppVersion() {
  const el = document.getElementById('appCurrentVersion');
  if (!el) return null;
  if (!('serviceWorker' in navigator)) return null;
  try {
    await navigator.serviceWorker.ready;
    const ver = await getCurrentSwVersion();
    if (ver.version) el.textContent = versionLabel(ver.version, ver.buildTime);
    return ver;
  } catch {
    return null;
  }
}

function renderUpdateStatus(result) {
  const statusEl = document.getElementById('updateStatus');
  const downloadBtn = document.getElementById('downloadUpdateBtn');
  if (!statusEl) return;
  if (downloadBtn) downloadBtn.hidden = true;
  if (!result) return;
  if (result.status === 'unsupported') {
    statusEl.textContent = 'Este navegador no tiene el Service Worker activo (en desarrollo no se registra).';
  } else if (result.status === 'current') {
    statusEl.textContent = 'Tienes la última versión.';
  } else if (result.status === 'update') {
    const remoteLabel = result.remote && result.remote.buildTime
      ? ': ' + versionLabel(result.remote.version, result.remote.buildTime)
      : '';
    statusEl.textContent = 'Nueva versión disponible' + remoteLabel +
      '. Pulsa «Descargar la nueva versión» para instalarla y recargar.';
    if (downloadBtn) downloadBtn.hidden = false;
  } else if (result.status === 'error') {
    statusEl.textContent = 'No se pudo comprobar: ' + result.message;
  }
}

function initUpdateUI() {
  const checkBtn = document.getElementById('checkUpdateBtn');
  const downloadBtn = document.getElementById('downloadUpdateBtn');
  const bannerBtn = document.getElementById('updateBannerBtn');
  const bannerDismiss = document.getElementById('updateBannerDismiss');

  if (checkBtn) {
    checkBtn.addEventListener('click', async () => {
      const statusEl = document.getElementById('updateStatus');
      if (statusEl) statusEl.textContent = '🔄 Buscando actualizaciones…';
      checkBtn.disabled = true;
      try {
        const result = await checkForUpdate();
        renderUpdateStatus(result);
        if (result.status === 'update') {
          if (result.remote) _updateBannerRemote = result.remote;
          showUpdateBanner(result.remote || null);
        }
      } catch (e) {
        renderUpdateStatus({ status: 'error', message: e && e.message ? e.message : 'Error desconocido' });
      } finally {
        checkBtn.disabled = false;
      }
    });
  }

  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      downloadBtn.disabled = true;
      downloadBtn.textContent = 'Descargando…';
      downloadUpdate();
    });
  }

  if (bannerBtn) {
    bannerBtn.addEventListener('click', () => {
      bannerBtn.disabled = true;
      bannerBtn.textContent = 'Descargando…';
      downloadUpdate();
    });
  }

  if (bannerDismiss) {
    bannerDismiss.addEventListener('click', () => {
      _updateBannerDismissed = true;
      hideUpdateBanner();
    });
  }
}

if ('serviceWorker' in navigator) {
  _updateHadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!_updateHadController) {
      // Primera instalación: clients.claim() toma el control, no hay que recargar.
      _updateHadController = true;
      return;
    }
    if (_updateReloading) return;
    _updateReloading = true;
    location.reload();
  });
}
