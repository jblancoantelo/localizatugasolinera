// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

function formatLogTime() {
  const d = new Date();
  return [
    String(d.getDate()).padStart(2, '0'),
    '/',
    String(d.getMonth() + 1).padStart(2, '0'),
    '/',
    String(d.getFullYear()).slice(-2),
    ' ',
    String(d.getHours()).padStart(2, '0'),
    ':',
    String(d.getMinutes()).padStart(2, '0'),
    ':',
    String(d.getSeconds()).padStart(2, '0')
  ].join('');
}

// Tamaño legible para la ficha de caché (0 B, 812 kB, 1,4 MB…). Se usa tanto
// en la pestaña IndexedDB como en la de localStorage.
function formatBytes(n) {
  const bytes = Number(n);
  if (!isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'kB', 'MB', 'GB', 'TB'];
  let v = bytes, i = 0;
  while (v >= 1000 && i < units.length - 1) { v /= 1000; i++; }
  const digits = i === 0 ? 0 : (v < 10 ? 1 : 0);
  return v.toFixed(digits).replace('.', ',') + ' ' + units[i];
}

// dd/mm/aaaa hh:mm para la ficha de caché (más corto que toLocaleString()).
function formatCacheDate(ms) {
  const d = new Date(ms);
  if (isNaN(d)) return '—';
  const p = v => String(v).padStart(2, '0');
  return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() +
    ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

function norm(s) { return String(s??'').replace(/,/g,'.').trim(); }

function parsePrice(v) { let x=parseFloat(norm(v)); return isNaN(x)?null:x; }

function dist(lat1,lon1,lat2,lon2) {
  const R=6371; const dLat=(lat2-lat1)*Math.PI/180, dLon=(lon2-lon1)*Math.PI/180;
  const a=Math.sin(dLat/2)**2+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
  return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}

// URL de ruta hasta una estación en Google Maps. Sin `origin` Google usa la
// posición actual del dispositivo, así que no hay que pedir geolocalización.
// Devuelve null si las coordenadas no son válidas.
function stationRouteUrl(lat, lng) {
  const la = parseFloat(norm(lat));
  const lo = parseFloat(norm(lng));
  if (isNaN(la) || isNaN(lo)) return null;
  return 'https://www.google.com/maps/dir/?api=1&destination=' +
    la.toFixed(6) + ',' + lo.toFixed(6) + '&travelmode=driving';
}

function getFuelPrice(st, key) { return parsePrice(st[key]); }

function getFirstFuelPrice(st) {
  for (const [,k] of FUEL_NAMES) { const v=getFuelPrice(st,k); if(v!==null) return v; }
  return null;
}

function getFirstFuelName(st) {
  for (const [n,k] of FUEL_NAMES) { if(getFuelPrice(st,k)!==null) return n; }
  return '';
}

function fuelColor(price) {
  if (price === null) return 'g';
  const lo = STATE._lo, hi = STATE._hi;
  if (lo === undefined) return price < 1.5 ? 'g' : price < 1.7 ? 'o' : 'r';
  return price <= lo ? 'g' : price <= hi ? 'o' : 'r';
}

function fuelColorHex(price) {
  if (price === null) return '#999';
  const lo = STATE._lo, hi = STATE._hi;
  if (lo === undefined) return price < 1.5 ? '#2e7d32' : price < 1.7 ? '#f57c00' : '#b71c1c';
  return price <= lo ? '#2e7d32' : price <= hi ? '#f57c00' : '#b71c1c';
}

// Estrella de favorita compartida por el surtidor (`fuelPumpSvg`) y la chapa de
// marca (`brandBadgeHtml`). Es más grande que la chapa a propósito y sobresale
// por la esquina superior derecha; los SVG que la incrustan llevan
// overflow="visible" para que no se recorte.
const FUEL_FAV_STAR_POINTS = '19.60,-1.70 21.01,2.06 25.02,2.24 21.88,4.74 22.95,8.61 19.60,6.40 16.25,8.61 17.32,4.74 14.18,2.24 18.19,2.06';
function fuelFavStarSvg(offsetX) {
  const tr = offsetX ? ' transform="translate(' + offsetX.toFixed(2) + ' 0)"' : '';
  return '<polygon class="fuel-pump-fav" points="' + FUEL_FAV_STAR_POINTS + '"' + tr +
    ' fill="#f9a825" stroke="#5d4037" stroke-width="1" stroke-linejoin="round"/>';
}

// Icono de surtidor compartido por el mapa y la tabla: chapa blanca con el
// borde y el glifo en el color del semáforo de precio (verde/naranja/rojo).
// SVG inline para no depender de fuentes ni assets que precachear.
// `isFav` añade la estrella dorada que sobresale por la esquina.
function fuelPumpSvg(colorClass, size, isFav) {
  const hex = { g: '#2e7d32', o: '#f57c00', r: '#b71c1c' }[colorClass] || '#999';
  const s = size || 24;
  const star = isFav ? fuelFavStarSvg(0) : '';
  return '<svg class="fuel-pump" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" overflow="visible" aria-hidden="true" focusable="false">' +
    '<rect x="1.2" y="1.2" width="21.6" height="21.6" rx="5" fill="#fff" stroke="' + hex + '" stroke-width="2.4"/>' +
    '<path fill="' + hex + '" d="M6.5 17.5V7.4c0-0.8 0.6-1.4 1.4-1.4h5.8c0.8 0 1.4 0.6 1.4 1.4v10.1z"/>' +
    '<rect x="8" y="7.8" width="5.5" height="3.2" rx="0.7" fill="#fff"/>' +
    '<path fill="none" stroke="' + hex + '" stroke-width="1.6" stroke-linecap="round" d="M15.1 8.3h1.3c0.7 0 1.2 0.5 1.2 1.2v5.2"/>' +
    '<rect x="5.2" y="17.2" width="11" height="1.8" rx="0.9" fill="' + hex + '"/>' +
    star +
    '</svg>';
}

function normalizeStr(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Escapa texto antes de meterlo en innerHTML. Obligatorio para cualquier dato
// que venga de fuera (API del Ministerio, localStorage, mensajes de error de
// un proveedor de IA): un `<img onerror=...>` en un Rótulo ejecutaría JS.
// Las variantes locales (cmpEsc, cacheEscapeHtml, escapeAiHtml) delegan aquí
// para no mantener cuatro copias del mismo reemplazo.
function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function getDiscount(st) {
  const discounts = STATE.discounts || {};
  const brand = st && st.Rótulo ? String(st.Rótulo) : '';
  if (!brand) return 0;
  if (discounts[brand]) return discounts[brand];
  // La marca se guarda en la tarjeta de Config con las mayúsculas que teclee
  // el usuario; la API puede devolverlas distintas ("REPSOL" vs "Repsol").
  const key = Object.keys(discounts).find(k => k.toLowerCase() === brand.toLowerCase());
  return key ? discounts[key] : 0;
}

function getDiscountedPrice(rawPrice, st) {
  const d = getDiscount(st);
  return d ? rawPrice - d / 100 : rawPrice;
}

function getDiscountedFuelPrice(st, key) {
  const v = getFuelPrice(st, key);
  return v !== null ? getDiscountedPrice(v, st) : null;
}

function getFirstDiscountedFuelPrice(st) {
  for (const [,k] of FUEL_NAMES) {
    const v = getDiscountedFuelPrice(st, k);
    if (v !== null) return v;
  }
  return null;
}

function getSelectedFuelPrice(st) {
  const sf = STATE.selectedFuel;
  if (!sf) return getFirstDiscountedFuelPrice(st);
  const group = FUEL_GROUPS[sf];
  if (group) {
    for (const name of group) {
      const v = getDiscountedFuelPrice(st, FUEL_KEYS[name]);
      if (v !== null) return v;
    }
    return null;
  }
  return getDiscountedFuelPrice(st, FUEL_KEYS[sf]);
}

function getSelectedFuelName(st) {
  const sf = STATE.selectedFuel;
  if (!sf) return getFirstFuelName(st);
  const group = FUEL_GROUPS[sf];
  if (group) {
    for (const name of group) {
      if (getFuelPrice(st, FUEL_KEYS[name]) !== null) return name;
    }
    return '';
  }
  return getFuelPrice(st, FUEL_KEYS[sf]) !== null ? sf : '';
}

function getFuelPriceDisplay(st, key) {
  const v = getFuelPrice(st, key);
  if (v === null) return null;
  const dv = getDiscountedPrice(v, st);
  const d = getDiscount(st);
  let s = dv.toFixed(3).replace('.', ',') + ' €/L';
  if (d) s += ' (-' + d + ')';
  return s;
}

// Filas de combustibles de la ficha y del popup (marcado y orden idénticos).
function allFuelsHtml(d) {
  const items = [];
  for (const [n, key] of FUEL_NAMES) {
    const display = getFuelPriceDisplay(d, key);
    if (display !== null) {
      const dv = getDiscountedFuelPrice(d, key);
      items.push(`<span><span class="dot ${fuelColor(dv)}"></span> ${n}</span><span>${display}</span>`);
    }
  }
  return items;
}

// Horario de la API a HTML seguro con los días en negrita:
// "L-D: 07:00-23:00" → "<strong class="horario-dias">L-D</strong>: 07:00-23:00".
// Acepta rangos y listas (L-V, L, M, X, L a V) antes de cada ":".
function formatHorarioHtml(horario) {
  const raw = String(horario == null ? '' : horario).trim();
  if (!raw) return escapeHtml('Horario no disponible');
  const re = /(^|[\s;,])([LMXJVSD](?:\s*(?:,|-|–|a|y)\s*[LMXJVSD])*)(\s*:)/g;
  let out = '', last = 0, m;
  while ((m = re.exec(raw))) {
    out += escapeHtml(raw.slice(last, m.index)) + escapeHtml(m[1]) +
      '<strong class="horario-dias">' + escapeHtml(m[2]) + '</strong>' + escapeHtml(m[3]);
    last = re.lastIndex;
  }
  return out + escapeHtml(raw.slice(last));
}

function comparePrices(currentPrice, oldestPrice) {
  if (currentPrice === null || oldestPrice === null) return null;
  const diff = oldestPrice - currentPrice;
  if (diff === 0) return null;
  return { difference: Math.abs(diff), currentPrice, oldestPrice, isRise: diff < 0 };
}

// Agrupa ráfagas de eventos (teclas, resize…) en una sola llamada. El buscador
// repintaba toda la vista en cada pulsación; con esto espera a que el usuario
// deje de escribir. `cancel()` permite descartar la llamada pendiente.
function debounce(fn, wait) {
  let timer = null;
  const debounced = function (...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn.apply(this, args);
    }, wait || 0);
  };
  debounced.cancel = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };
  return debounced;
}

