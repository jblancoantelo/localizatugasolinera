// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

// Seguimiento GPS en tiempo real. Es independiente de locateUser()
// (js/api.js) y de STATE.userLat/userLng: NO filtra ni ordena estaciones ni
// dispara render(); solo pinta en el mapa un marcador propio con la posición,
// una flecha con el rumbo (el del dispositivo o, si no lo da, deducido del
// desplazamiento entre posiciones) y un círculo con la precisión.
// Ojo: no confundir con el marcador de «Tu ubicación» (STATE.userMarker).

const LIVE_GPS_OPTIONS = { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 };

let _liveGpsWatchId = null;
let _liveGpsLastPos = null;
let _liveGpsLastBearing = null; // último rumbo conocido en grados (0 = norte)
let _liveGpsResumed = false;

// En el botón de los filtros va el punto azul del seguimiento (no la flecha).
const LIVE_GPS_BTN_ICON = '<span class="gps-btn-dot" aria-hidden="true"></span>';

// Rumbo (grados, 0 = norte) y distancia en metros entre dos coordenadas.
function liveGpsBearingDeg(lat1, lng1, lat2, lng2) {
  const rad = Math.PI / 180;
  const y = Math.sin((lng2 - lng1) * rad) * Math.cos(lat2 * rad);
  const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad)
    - Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lng2 - lng1) * rad);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

function liveGpsDistanceM(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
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
    if (!btn.querySelector('.gps-btn-dot')) btn.innerHTML = LIVE_GPS_BTN_ICON;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.setAttribute('aria-label', active ? 'Dejar de seguir mi posición' : 'Seguir mi posición en tiempo real');
    btn.title = active ? 'Dejar de seguir mi posición' : 'Seguir mi posición en tiempo real (GPS)';
  }
  const recenter = document.getElementById('liveGpsRecenter');
  if (recenter) recenter.hidden = !(active && !STATE.liveGpsFollowing);
}

// Icono del seguimiento: una flecha (triángulo) grande que indica la dirección
// de avance, con un halo azul pulsante detrás (sin punto sólido debajo). El
// ángulo es un valor dinámico, por eso va como transform en línea y no como
// clase; sin rumbo apunta arriba. La caja de 72×72 contiene la flecha al girar
// (radio 36 px) y el ancla queda en el centro de giro.
function liveGpsIcon(bearing) {
  const hasBearing = typeof bearing === 'number' && isFinite(bearing);
  const rot = ` style="transform:rotate(${hasBearing ? Math.round(bearing) : 0}deg)"`;
  return L.divIcon({
    className: 'gps-marker' + (hasBearing ? ' has-bearing' : ''),
    html: `<span class="gps-pulse" aria-hidden="true"></span><span class="gps-arrow"${rot}></span>`,
    iconSize: [72, 72],
    iconAnchor: [36, 36]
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

  // Rumbo: primero el que da el dispositivo (brújula); si no lo da (heading
  // NaN o null), se deduce del desplazamiento desde la posición anterior
  // siempre que se haya movido lo suficiente (≥ 2 m) para no bailar en parado.
  const prev = _liveGpsLastPos;
  let bearing = (typeof c.heading === 'number' && isFinite(c.heading)) ? c.heading : null;
  if (bearing === null && prev) {
    if (liveGpsDistanceM(prev.lat, prev.lng, lat, lng) >= 2) {
      bearing = liveGpsBearingDeg(prev.lat, prev.lng, lat, lng);
    }
  }
  if (bearing !== null) _liveGpsLastBearing = ((bearing % 360) + 360) % 360;
  const shownBearing = _liveGpsLastBearing;
  _liveGpsLastPos = { lat, lng };

  const s = STATE;
  const first = !s.liveGpsMarker;
  if (first) {
    s.liveGpsMarker = L.marker([lat, lng], {
      icon: liveGpsIcon(shownBearing),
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
  } else {
    s.liveGpsMarker.setLatLng([lat, lng]);
    s.liveGpsAccuracy.setLatLng([lat, lng]).setRadius(accuracy);
    // Se gira la flecha directamente en el DOM para conservar la transición
    // CSS y no recrear el marcador (setIcon) en cada cambio de rumbo.
    const el = s.liveGpsMarker.getElement();
    const arrow = el && el.querySelector('.gps-arrow');
    if (arrow) arrow.style.transform = shownBearing === null ? '' : `rotate(${Math.round(shownBearing)}deg)`;
  }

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
  _liveGpsLastBearing = null;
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
