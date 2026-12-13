// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

// Histórico de precios: fuente ÚNICA de verdad, compartida por la página y el
// Service Worker (sw.js la carga con importScripts). Antes estas funciones
// estaban duplicadas en api.js y sw.js, con dos comparadores de fechas
// dd-mm-aaaa distintos (el del SW se olvidaba del unary + en el año).
//
// Depende solo de state.js/helpers.js/db.js, que es justo lo que el SW importa.
//
// La caché del histórico es INMUTABLE: un precio publicado no cambia, así que
// un `hist_` con estaciones no se vuelve a pedir ni se sobrescribe nunca. Lo
// único que se reintenta son las fechas que no tienen datos (marcador
// `histfail_`) y las listas vacías heredadas (nunca fueron un precio).

function formatDateDDMMYYYY(date) {
  const d = date.getDate().toString().padStart(2, '0');
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const y = date.getFullYear();
  return d + '-' + m + '-' + y;
}

// Las fechas del Ministerio vienen como dd-mm-aaaa, asi que un sort() normal
// las ordenaria mal ("29-08" > "01-09"). Este es el comparador correcto.
function sortHistoryDates(keys) {
  return keys.slice().sort((a, b) => {
    const [da, ma, ya] = a.split('-');
    const [db, mb, yb] = b.split('-');
    return new Date(+ya, +ma - 1, +da) - new Date(+yb, +mb - 1, +db);
  });
}

// dd-mm-aaaa → Date local (medianoche) o null si no encaja.
function parseHistoryDate(str) {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(str || ''));
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  return isNaN(d) ? null : d;
}

// Rango efectivo: nunca por debajo del mínimo ni por encima del máximo que
// ofrecen los combos. Si el máximo se cambia en state.js, todo lo demás
// (combos, IA, refresco y purga) se ajusta solo.
function clampHistoryDays(days) {
  const n = parseInt(days, 10);
  if (!isFinite(n) || n <= 0) return HISTORY_DAYS_DEFAULT;
  return Math.min(HISTORY_DAYS_MAX, Math.max(HISTORY_DAYS_MIN, n));
}

// Los últimos `days` días, del más antiguo al más reciente, a medianoche.
function historyDateList(days) {
  const total = clampHistoryDays(days);
  const dates = [];
  for (let i = total; i >= 1; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    dates.push(d);
  }
  return dates;
}

// Petición de una fecha del Ministerio. En el cliente delega en apiFetch()
// (que registra la llamada en el log de la API); en el Service Worker
// apiFetch no existe y cae en un fetch simple.
function historyRequest(url) {
  if (typeof apiFetch === 'function') return apiFetch(url);
  // En el SW no hay apiFetch: mismo límite de 30 s para no dejar la descarga
  // de histórico colgada cuando la red no cierra el socket.
  const opts = { headers: { 'Accept': 'application/json' } };
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    opts.signal = AbortSignal.timeout(30000);
  }
  return fetch(url, opts);
}

// Estadísticas de la última descarga por provincia + rango. Las usa la UI para
// saber si la caché está completa (o si quedan huecos que reintentar) sin
// volver a leer IndexedDB. Solo vive en memoria.
const HISTORY_FETCH_STATS = new Map();

function historyStatsKey(provinceId, days) {
  return String(provinceId) + '|' + clampHistoryDays(days);
}

function getHistoryFetchStats(provinceId, days) {
  return HISTORY_FETCH_STATS.get(historyStatsKey(provinceId, days)) || null;
}

// Reintento de una fecha sin datos. Un fallo de red/5xx se reintenta pronto
// (10 min); una fecha que el Ministerio no publica espera 1 h si es reciente y
// 24 h si es antigua (los precios no cambian, pero la publicación sí llega).
function histFailRetryAt(dateStr, reason) {
  const now = Date.now();
  if (reason === 'http' || reason === 'network') return now + 10 * 60 * 1000;
  const date = parseHistoryDate(dateStr);
  const daysAgo = date ? (Date.now() - date.getTime()) / 86400000 : 99;
  return now + (daysAgo <= 3 ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000);
}

async function markHistoryMissing(provinceId, dateStr, reason) {
  try {
    await dbPut('cache', 'histfail_' + provinceId + '_' + dateStr, {
      timestamp: Date.now(),
      retryAt: histFailRetryAt(dateStr, reason),
      reason
    });
  } catch (e) {}
}

// Descarga el histórico de una provincia por su id.
// - Reutiliza la caché de IndexedDB (clave hist_<idProvincia>_<dd-mm-aaaa>).
// - NUNCA vuelve a pedir ni sobrescribe una fecha con estaciones.
// - Las listas vacías heredadas se descartan (no contienen precios).
// - Los días sin datos se marcan en histfail_ para no repetirlos en cada
//   apertura; con { force: true } (botón 🔄) se ignoran y se reintentan ya.
// - Agrupa las peticiones de 5 en 5 para no saturar al Ministerio (antes 3:
//   con 90/180 días eran hasta 60 tandas seguidas sin feedback).
// - `options.onProgress(done, total)` permite pintar «23 de 60 días» en el
//   modal y el popup sin acoplar el histórico a la UI.
async function fetchHistoryByProvinceId(provinceId, days, options) {
  if (!provinceId) return {};
  const total = clampHistoryDays(days);
  const force = !!(options && options.force);
  const onProgress = options && typeof options.onProgress === 'function' ? options.onProgress : null;
  const dates = historyDateList(total);
  const requested = dates.map(formatDateDDMMYYYY);
  const results = {};
  const stats = {
    provinceId: String(provinceId), days: total, requested,
    received: 0, deferred: [], errors: 0, empty: 0, missing: []
  };
  const CHUNK = 5;
  for (let i = 0; i < dates.length; i += CHUNK) {
    const chunk = dates.slice(i, i + CHUNK);
    await Promise.all(chunk.map(async (date) => {
      const dateStr = formatDateDDMMYYYY(date);
      const cacheKey = 'hist_' + provinceId + '_' + dateStr;
      const metaKey = 'histmeta_' + provinceId + '_' + dateStr;
      const failKey = 'histfail_' + provinceId + '_' + dateStr;

      const cached = await dbGet('cache', cacheKey);
      if (cached && Array.isArray(cached.data) && cached.data.length) {
        results[dateStr] = cached.data;
        stats.received++;
        // Completa la ficha de las entradas antiguas la primera vez que se
        // leen (no se vuelve a pedir el histórico, solo se calcula su tamaño).
        if (!cached.bytes) {
          const timestamp = cached.timestamp || Date.now();
          const bytes = JSON.stringify(cached.data).length;
          try { await dbPut('cache', cacheKey, { data: cached.data, timestamp, bytes }); } catch (e) {}
          try { await dbPut('cache', metaKey, { stations: cached.data.length, bytes, timestamp }); } catch (e) {}
        }
        return;
      }
      if (cached && Array.isArray(cached.data) && !cached.data.length) {
        // Lista vacía guardada por versiones anteriores: no es un precio.
        await dbDelete('cache', cacheKey);
      }

      if (!force) {
        const fail = await dbGet('cache', failKey);
        if (fail && fail.retryAt && fail.retryAt > Date.now()) {
          stats.deferred.push(dateStr);
          return;
        }
      } else {
        await dbDelete('cache', failKey);
      }

      try {
        const r = await historyRequest(API_BASE + 'EstacionesTerrestresHist/FiltroProvincia/' + dateStr + '/' + provinceId);
        if (!r || !r.ok) {
          stats.errors++;
          await markHistoryMissing(provinceId, dateStr, (r && r.status >= 500) ? 'http' : 'nodata');
          return;
        }
        const json = await r.json();
        const list = (json && Array.isArray(json.ListaEESSPrecio)) ? json.ListaEESSPrecio : [];
        if (!list.length) {
          stats.empty++;
          await markHistoryMissing(provinceId, dateStr, 'nodata');
          return;
        }
        const timestamp = Date.now();
        const bytes = JSON.stringify(list).length;
        results[dateStr] = list;
        stats.received++;
        await dbPut('cache', cacheKey, { data: list, timestamp, bytes });
        await dbPut('cache', metaKey, { stations: list.length, bytes, timestamp });
        await dbDelete('cache', failKey);
      } catch (e) {
        stats.errors++;
        await markHistoryMissing(provinceId, dateStr, 'network');
        console.warn('Histórico: error en', dateStr, provinceId, e.message);
      }
    }));
    if (onProgress) onProgress(Math.min(i + CHUNK, dates.length), dates.length);
  }
  // Huecos que quedan por resolver después de esta pasada: días sin datos que
  // NO estaban aplazados por un `histfail_`. Los aplazados ya tienen su
  // reintento programado; estos son los que acaban de fallar ahora.
  stats.missing = requested.filter(d => !results[d] && !stats.deferred.includes(d));
  HISTORY_FETCH_STATS.set(historyStatsKey(provinceId, total), stats);
  return results;
}

// Igual que fetchHistoryByProvinceId pero ignorando los marcadores de "sin
// datos": lo usa el botón 🔄 para reintentar los huecos en el momento.
function refreshHistoryByProvinceId(provinceId, days, options) {
  if (!provinceId) return Promise.resolve({});
  return fetchHistoryByProvinceId(provinceId, clampHistoryDays(days), { ...(options || {}), force: true });
}

// Borra el histórico que ya no se puede consultar (anterior a
// hoy - HISTORY_RETENTION_DAYS), los marcadores caducados y los histmeta_
// huérfanos (ficha sin su `hist_`). No toca ningún dato vivo ni los favoritos.
async function pruneHistoryCache() {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - HISTORY_RETENTION_DAYS);
  cutoff.setHours(0, 0, 0, 0);
  let deleted = 0;
  try {
    const keys = (await dbGetAllKeys('cache')).filter(k => typeof k === 'string');
    const keySet = new Set(keys);
    const toDelete = new Set();
    const fails = [];
    for (const key of keys) {
      let m = /^hist_([^_]+)_(\d{2}-\d{2}-\d{4})$/.exec(key);
      if (m) {
        const date = parseHistoryDate(m[2]);
        if (date && date < cutoff) {
          toDelete.add(key);
          toDelete.add('histmeta_' + m[1] + '_' + m[2]);
          deleted++;
        }
        continue;
      }
      m = /^histmeta_([^_]+)_(\d{2}-\d{2}-\d{4})$/.exec(key);
      if (m) {
        const date = parseHistoryDate(m[2]);
        const orphan = !keySet.has('hist_' + m[1] + '_' + m[2]);
        if ((date && date < cutoff) || orphan) toDelete.add(key);
        continue;
      }
      m = /^histfail_([^_]+)_(\d{2}-\d{2}-\d{4})$/.exec(key);
      if (m) fails.push(key);
    }
    if (fails.length) {
      const failEntries = await dbGetMany('cache', fails);
      for (const key of fails) {
        const m = /^histfail_([^_]+)_(\d{2}-\d{2}-\d{4})$/.exec(key);
        const date = parseHistoryDate(m[2]);
        const fail = failEntries[key];
        const expired = fail && fail.retryAt && fail.retryAt < Date.now() - 24 * 60 * 60 * 1000;
        if ((date && date < cutoff) || expired) toDelete.add(key);
      }
    }
    if (toDelete.size) await dbDeleteMany('cache', Array.from(toDelete));
  } catch (e) {}
  return deleted;
}

// Precio actual (datos en vivo) de una estación para el combustible o grupo
// pedido, con la misma prioridad que getStationHistory.
function currentStationFuelPrice(station, fuelName) {
  const key = FUEL_KEYS[fuelName];
  if (key) return getFuelPrice(station, key);
  const members = FUEL_GROUPS[fuelName];
  if (members) {
    for (const name of members) {
      const p = getFuelPrice(station, FUEL_KEYS[name]);
      if (p !== null) return p;
    }
  }
  return getFirstFuelPrice(station);
}

// La API del histórico publica con un día de retraso, así que historyDateList()
// no incluye el día actual. Añade el precio de hoy (datos en vivo) al final de
// la serie para que el tooltip de la gráfica llegue hasta el día actual.
function appendTodayPrice(series, station, fuelName) {
  if (!station || !series.length) return series;
  const today = formatDateDDMMYYYY(new Date());
  if (series[series.length - 1].date === today) return series;
  const price = currentStationFuelPrice(station, fuelName);
  if (price === null) return series;
  return series.concat([{ date: today, price }]);
}

// Serie de precios de una estación: [{ date: 'dd-mm-aaaa', price, fuel? }].
// Si `fuelName` es un grupo (Gasolina, Gasóleo) usa el primer combustible del
// grupo con precio ese día; si no hay ninguno, el primero con precio.
function getStationHistory(historyByDate, stationId, fuelName) {
  const isGroup = FUEL_GROUPS[fuelName] ? true : false;
  const groupMembers = isGroup ? FUEL_GROUPS[fuelName] : [fuelName];
  const results = [];
  const dates = sortHistoryDates(Object.keys(historyByDate));
  for (const dateStr of dates) {
    const list = historyByDate[dateStr];
    if (!list || !list.length) continue;
    const st = list.find(x => x.IDEESS === stationId);
    if (!st) continue;
    const key = FUEL_KEYS[fuelName];
    if (key) {
      const price = getFuelPrice(st, key);
      if (price !== null) results.push({ date: dateStr, price });
    } else {
      let found = false;
      for (const name of groupMembers) {
        const k = FUEL_KEYS[name];
        if (k) {
          const p = getFuelPrice(st, k);
          if (p !== null) {
            results.push({ date: dateStr, price: p, fuel: name });
            found = true;
            break;
          }
        }
      }
      if (!found) {
        for (const [, k] of FUEL_NAMES) {
          const p = getFuelPrice(st, k);
          if (p !== null) { results.push({ date: dateStr, price: p }); break; }
        }
      }
    }
  }
  return results;
}
