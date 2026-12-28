// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

// Seguimiento GPS en tiempo real. Es independiente de locateUser()
// (js/api.js) y de STATE.userLat/userLng: NO filtra ni ordena estaciones ni
// dispara render(); solo pinta en el mapa un marcador propio con la posición,
// el rumbo (si el dispositivo lo da) y un círculo con la precisión.
// Ojo: no confundir con el marcador de «Tu ubicación» (STATE.userMarker).

const LIVE_GPS_OPTIONS = { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 };

let _liveGpsWatchId = null;
let _liveGpsLastPos = null;
let _liveGpsHeadingKey = null;
let _liveGpsLastHeading = null;
let _liveGpsResumed = false;

// Triángulo de navegación del botón: apunta hacia arriba (norte) y gira con
// el rumbo que da el GPS; sin rumbo se queda apuntando arriba.
const LIVE_GPS_BTN_ICON = '<svg class="gps-btn-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.5 21 21l-9-4.2L3 21z"/></svg>';

function liveGpsSyncBtnHeading() {
  const btn = liveGpsBtn();
  if (!btn) return;
  const arrow = btn.querySelector('.gps-btn-arrow');
  if (!arrow) return;
  arrow.style.transform = _liveGpsLastHeading === null ? '' : `rotate(${Math.round(_liveGpsLastHeading)}deg)`;
}

function liveGpsSupported() {
  return !!(typeof navigator !== 'undefined' && navigator.geolocation
    && typeof navigator.geolocation.watchPosition === 'function');
}

function liveGpsBtn() {
  return document.getElementById('liveGpsBtn');
}

function liveGpsSyncUi() {
  const btn = liveGpsBtn();
  const active = !!STATE.liveGpsActive;
  if (btn) {
    if (!btn.querySelector('.gps-btn-arrow')) btn.innerHTML = LIVE_GPS_BTN_ICON;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.setAttribute('aria-label', active ? 'Dejar de seguir mi posición' : 'Seguir mi posición en tiempo real');
    btn.title = active ? 'Dejar de seguir mi posición' : 'Seguir mi posición en tiempo real (GPS)';
  }
  liveGpsSyncBtnHeading();
  const recenter = document.getElementById('liveGpsRecenter');
  if (recenter) recenter.hidden = !(active && !STATE.liveGpsFollowing);
}

// Icono del punto de seguimiento: punto azul con pulso y, si hay rumbo, una
// flecha orientada. El ángulo es un valor dinámico del dispositivo, por eso va
// como transform en línea y no como clase.
function liveGpsIcon(heading) {
  const hasHeading = typeof heading === 'number' && isFinite(heading);
  const arrow = hasHeading
    ? `<span class="gps-arrow" style="transform:rotate(${Math.round(heading)}deg)"></span>`
    : '';
  return L.divIcon({
    className: 'gps-marker' + (hasHeading ? ' has-heading' : ''),
    html: `<span class="gps-pulse"></span><span class="gps-dot"></span>${arrow}`,
    iconSize: [26, 26],
    iconAnchor: [13, 13]
  });
}

function liveGpsVisible() {
  if (!STATE.map || typeof mapTabActive !== 'function' || !mapTabActive()) return false;
  const el = STATE.map.getContainer && STATE.map.getContainer();
  return !!(el && el.clientWidth && el.clientHeight);
}

// Centra el mapa en la posición. `force` hace setView (al activar o al
// recentrar); si no, solo panTo suave para seguir el desplazamiento. Si el
// mapa está oculto (otra pestaña) el encuadre se aplica al volver.
function liveGpsCenter(lat, lng, force) {
  const map = STATE.map;
  if (!map) return;
  if (!liveGpsVisible()) {
    if (force) STATE._pendingLiveGpsCenter = true;
    return;
  }
  STATE._pendingLiveGpsCenter = false;
  if (force) {
    const zoom = Math.max(map.getZoom(), 16);
    map.setView([lat, lng], zoom, { animate: true });
  } else {
    map.panTo([lat, lng], { animate: true, duration: 0.4 });
  }
}

function liveGpsOnPosition(pos) {
  const c = pos && pos.coords;
  if (!c || !isFinite(c.latitude) || !isFinite(c.longitude) || !STATE.map) return;
  const lat = c.latitude;
  const lng = c.longitude;
  const accuracy = isFinite(c.accuracy) ? Math.max(1, c.accuracy) : 1;
  const heading = (typeof c.heading === 'number' && isFinite(c.heading)) ? c.heading : null;
  const headingKey = heading === null ? null : Math.round(heading);
  _liveGpsLastPos = { lat, lng };
  _liveGpsLastHeading = heading;

  const s = STATE;
  const first = !s.liveGpsMarker;
  if (first) {
    s.liveGpsMarker = L.marker([lat, lng], {
      icon: liveGpsIcon(heading),
      keyboard: false,
      zIndexOffset: 1000,
      title: 'Mi posición'
    });
    s.liveGpsMarker.on('click', () => liveGpsRecenter());
    s.liveGpsMarker.addTo(s.map);
    s.liveGpsAccuracy = L.circle([lat, lng], {
      radius: accuracy,
      className: 'gps-accuracy',
      color: '#1a73e8',
      weight: 1,
      opacity: 0.5,
      fillColor: '#1a73e8',
      fillOpacity: 0.12,
      interactive: false
    }).addTo(s.map);
    _liveGpsHeadingKey = headingKey;
  } else {
    s.liveGpsMarker.setLatLng([lat, lng]);
    s.liveGpsAccuracy.setLatLng([lat, lng]).setRadius(accuracy);
    if (headingKey !== _liveGpsHeadingKey) {
      s.liveGpsMarker.setIcon(liveGpsIcon(heading));
      _liveGpsHeadingKey = headingKey;
    }
  }
  liveGpsSyncBtnHeading();

  if (first && typeof setInfoText === 'function') {
    setInfoText(`🛰️ Siguiendo tu posición (precisión ±${Math.round(accuracy)} m)`);
  }

  if (s.liveGpsFollowing) {
    liveGpsCenter(lat, lng, !!s._pendingLiveGpsCenter || first);
  }
  s._lastLiveGps = _liveGpsLastPos;
}

function liveGpsOnError(err) {
  if (typeof setInfoText !== 'function') return;
  const code = err && err.code;
  const message = (err && err.message) || 'error desconocido';
  // Permiso denegado: no tiene sentido seguir escuchando.
  if (code === 1) {
    liveGpsStop(true);
    setInfoText('🛰️ No se pudo seguir tu posición: ' + message, true);
  } else {
    setInfoText('🛰️ Posición GPS no disponible: ' + message, true);
  }
}

function liveGpsWatch() {
  if (!STATE.liveGpsActive || _liveGpsWatchId !== null || !liveGpsSupported()) return;
  _liveGpsWatchId = navigator.geolocation.watchPosition(liveGpsOnPosition, liveGpsOnError, LIVE_GPS_OPTIONS);
}

function liveGpsStart() {
  if (!liveGpsSupported()) {
    if (typeof setInfoText === 'function') setInfoText('🛰️ Seguimiento GPS no soportado en este navegador', true);
    return;
  }
  if (STATE.liveGpsActive) return;
  STATE.liveGpsActive = true;
  STATE.liveGpsFollowing = true;
  STATE._pendingLiveGpsCenter = true;
  liveGpsSyncUi();
  liveGpsWatch();
  if (typeof setInfoText === 'function') setInfoText('🛰️ Obteniendo posición GPS…');
}

function liveGpsStop(silent) {
  if (_liveGpsWatchId !== null) {
    if (typeof navigator !== 'undefined' && navigator.geolocation && navigator.geolocation.clearWatch) {
      navigator.geolocation.clearWatch(_liveGpsWatchId);
    }
    _liveGpsWatchId = null;
  }
  _liveGpsLastPos = null;
  _liveGpsHeadingKey = null;
  _liveGpsLastHeading = null;
  _liveGpsResumed = false;
  STATE.liveGpsActive = false;
  STATE.liveGpsFollowing = false;
  STATE._pendingLiveGpsCenter = false;
  STATE._lastLiveGps = null;
  const s = STATE;
  if (s.map) {
    if (s.liveGpsMarker) s.map.removeLayer(s.liveGpsMarker);
    if (s.liveGpsAccuracy) s.map.removeLayer(s.liveGpsAccuracy);
  }
  s.liveGpsMarker = null;
  s.liveGpsAccuracy = null;
  liveGpsSyncUi();
  if (!silent && typeof setInfoText === 'function') setInfoText('🛰️ Seguimiento GPS detenido');
}

function toggleLiveGps() {
  if (STATE.liveGpsActive) liveGpsStop(false);
  else liveGpsStart();
}

// Reanuda el centrado tras arrastrar el mapa (botón flotante o clic en el punto).
function liveGpsRecenter() {
  if (!STATE.liveGpsActive) return;
  STATE.liveGpsFollowing = true;
  liveGpsSyncUi();
  const p = _liveGpsLastPos || STATE._lastLiveGps;
  if (p) liveGpsCenter(p.lat, p.lng, true);
  else STATE._pendingLiveGpsCenter = true;
}

// Llamado desde setActiveTab() cuando el mapa ya tiene tamaño visible.
function liveGpsOnTabChange() {
  if (!STATE.liveGpsActive || !STATE.liveGpsFollowing) return;
  const p = _liveGpsLastPos || STATE._lastLiveGps;
  if (p) liveGpsCenter(p.lat, p.lng, true);
}

// Al ocultar la pestaña se corta el watch (ahorro de batería); al volver se
// reanuda solo si el seguimiento sigue activo. No se persiste en localStorage.
function liveGpsOnVisibility() {
  if (!STATE.liveGpsActive) return;
  if (document.hidden) {
    if (_liveGpsWatchId !== null) {
      if (navigator.geolocation && navigator.geolocation.clearWatch) navigator.geolocation.clearWatch(_liveGpsWatchId);
      _liveGpsWatchId = null;
      _liveGpsResumed = true;
    }
  } else {
    liveGpsWatch();
    liveGpsOnTabChange();
  }
}

function initLiveGps() {
  const btn = liveGpsBtn();
  if (btn) btn.addEventListener('click', toggleLiveGps);
  if (STATE.map) {
    // Arrastrar el mapa por el usuario pausa el centrado automático, pero el
    // punto sigue actualizándose. panTo/setView programáticos no disparan dragstart.
    STATE.map.on('dragstart', () => {
      if (STATE.liveGpsActive && STATE.liveGpsFollowing) {
        STATE.liveGpsFollowing = false;
        liveGpsSyncUi();
      }
    });
    const rc = document.createElement('button');
    rc.id = 'liveGpsRecenter';
    rc.type = 'button';
    rc.className = 'gps-recenter-btn';
    rc.textContent = '🎯';
    rc.title = 'Centrar en mi posición';
    rc.setAttribute('aria-label', 'Centrar en mi posición');
    rc.hidden = true;
    rc.addEventListener('click', liveGpsRecenter);
    if (typeof L !== 'undefined' && L.DomEvent) L.DomEvent.disableClickPropagation(rc);
    STATE.map.getContainer().appendChild(rc);
  }
  document.addEventListener('visibilitychange', liveGpsOnVisibility);
  liveGpsSyncUi();
}
