// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

const AI_CONTEXT_INSTRUCTION = 'Eres un asistente experto en precios de gasolina en España. Responde SIEMPRE en español, de forma clara y concisa (máximo 3 párrafos). Usa los DATOS ACTUALES que se proporcionan a continuación para responder. Si te preguntan por datos históricos o estaciones específicas, busca la información en los datos proporcionados. Cuando el usuario pregunte por la evolución de precios de una gasolinera concreta, usa la sección HISTÓRICO DE PRECIOS: incluye la serie de precios con su fecha, el mínimo, el máximo y la variación, citando siempre las fechas (dd-mm-aaaa) y los precios en €/L con 3 decimales. Si no hay datos suficientes, indícalo claramente y di qué gasolinera o localidad habría que consultar.';

// Los favoritos se guardan como { id, provinceName, provinceId, brand }, sin
// precios ni localidad: hay que resolver la estación desde los datos cargados
// o desde la caché/API de su provincia. Antes se leía f.Rótulo y se llamaba a
// getFuelPrice(f) sobre ese registro, así que la IA recibía "(sin precios)".
async function aiResolveFavoriteStation(fav) {
  const id = String(fav.id);
  const local = (STATE.data || []).find(d => String(d.IDEESS) === id);
  if (local) return local;
  const provName = fav.provinceName;
  const provId = fav.provinceId || (provName && STATE.provinceIdMap ? STATE.provinceIdMap[provName] : null);
  if (!provName || !provId) return null;
  let data = await getCachedProvinceData(provName);
  // Respaldo de caché caducada si la API no responde.
  const stale = data ? null : await getCachedProvinceData(provName, { allowStale: true });
  if (!data) {
    try {
      const r = await apiFetch(API_BASE + 'EstacionesTerrestres/FiltroProvincia/' + provId);
      if (!r.ok) return (stale || []).find(d => String(d.IDEESS) === id) || null;
      const json = await r.json();
      data = Array.isArray(json.ListaEESSPrecio) ? json.ListaEESSPrecio : [];
      if (data.length) await cacheProvinceData(provName, data, getCacheTtl());
    } catch (e) { return (stale || []).find(d => String(d.IDEESS) === id) || null; }
  }
  return (data || stale || []).find(d => String(d.IDEESS) === id) || null;
}

async function getAiContext(userText) {
  const lines = [];
  lines.push(AI_CONTEXT_INSTRUCTION);
  lines.push('');

  if (STATE.selectedProv) {
    const provName = STATE.selectedProv;
    const total = STATE.data.length;
    lines.push(`=== DATOS ACTUALES: ${provName} (${total} gasolineras) ===`);
  } else {
    lines.push('=== No hay provincia seleccionada ===');
    lines.push('Sugiere al usuario que seleccione una provincia desde el menú desplegable.');
    return lines.join('\n');
  }

  const stations = STATE.data || [];

  if (STATE.selectedFuel) {
    const group = FUEL_GROUPS[STATE.selectedFuel];
    const fuelDisplay = group ? `${STATE.selectedFuel} (${group.join(', ')})` : STATE.selectedFuel;
    lines.push(`- Filtro combustible activo: ${fuelDisplay}`);
  }
  if (STATE.selectedBrands && STATE.selectedBrands.length) {
    lines.push(`- Filtro marca: ${STATE.selectedBrands.join(', ')}`);
  }
  if (STATE.selectedLoc) {
    lines.push(`- Filtro localidad: ${STATE.selectedLoc}`);
  }
  if (STATE.showFavoritesOnly) {
    lines.push('- Mostrando solo favoritos');
  }

  const fuelName = STATE.selectedFuel || 'Gasolina 95 E5';
  const withPrice = stations
    .map(s => ({ s, p: getSelectedFuelPrice(s) }))
    .filter(x => x.p !== null)
    .sort((a, b) => a.p - b.p);

  if (withPrice.length > 0) {
    lines.push(`\nTOP 30 GASOLINERAS por precio (${fuelName}):`);
    withPrice.slice(0, 30).forEach((x, i) => {
      const s = x.s;
      const parts = [`${i+1}. [id ${s.IDEESS}] ${s.Rótulo || 'Sin marca'} - ${x.p.toFixed(3).replace('.', ',')}€/L`];
      if (s.Localidad) parts.push(s.Localidad);
      if (s.Dirección) parts.push(s.Dirección);
      if (s._dist != null) parts.push(`${s._dist.toFixed(1)}km`);
      if (STATE.favorites.includes(s.IDEESS)) parts.push('★');
      lines.push(parts.join(' | '));
    });
  }

  // Cheapest station
  if (withPrice.length > 0) {
    const best = withPrice[0];
    lines.push(`\n🏆 Gasolinera más barata: ${best.s.Rótulo || 'Sin marca'} - ${best.p.toFixed(3).replace('.', ',')}€/L`);
    if (best.s.Localidad) lines.push(`   ${best.s.Localidad}, ${best.s.Dirección || ''}`);
  }

  // Favorites with prices
  try {
    const favs = await dbGetAllFavorites();
    if (favs.length > 0) {
      const stationByFav = new Map();
      const pendientes = [];
      for (const f of favs) {
        const local = stations.find(d => String(d.IDEESS) === String(f.id));
        if (local) stationByFav.set(String(f.id), local);
        else pendientes.push(f);
      }
      await Promise.all(pendientes.map(async f => {
        const st = await aiResolveFavoriteStation(f);
        if (st) stationByFav.set(String(f.id), st);
      }));
      lines.push(`\n=== FAVORITOS (${favs.length}) ===`);
      favs.forEach((f, i) => {
        const st = stationByFav.get(String(f.id)) || null;
        const parts = [`${i+1}. ${(st && st.Rótulo) || f.brand || 'Sin marca'}`];
        if (st) {
          let anyPrice = false;
          for (const [n, key] of FUEL_NAMES) {
            const p = getFuelPrice(st, key);
            if (p !== null) {
              parts.push(`${n}: ${p.toFixed(3).replace('.', ',')}€/L`);
              anyPrice = true;
            }
          }
          if (!anyPrice) parts.push('(sin precios)');
          if (st.Localidad) parts.push(st.Localidad);
        } else {
          parts.push('(sin datos: no se pudo consultar ' + (f.provinceName || 'su provincia') + ')');
        }
        lines.push(parts.join(' | '));
      });
    }
  } catch {}

  // El histórico se carga si la pregunta lo pide explícitamente o si nombra una
  // gasolinera concreta (p. ej. "¿cuánto costaba en Repsol antes?").
  if (wantsStationHistory(userText, stations)) {
    lines.push(...(await buildAiHistoryLines(userText, stations)));
  }

  return lines.join('\n');
}

const AI_HISTORY_WORDS = /\b(histori\w*|evoluci\w*|tendencia\w*|trend|ayer|antes|pasad\w*|antigu\w*|demes\w*|hace\s+\d+|ultim\w*|recient\w*|variaci\w*|diferencia\w*|compar\w*|cambi\w*|cambio\w*|sub\w*|baj\w*|subid\w*|rebaj\w*|mínim\w*|minim\w*|máxim\w*|maxim\w*|máxim\w*|gráfic\w*|chart|serie\w*|diari\w*|fecha\w*|cuánd\w*|cuanto\s+cost\w*|precio\w*\s+de\s+antes)\b/i;

// Rango explícito en la pregunta: "en 30 días", "6 semanas", "3 meses", "1 año".
const AI_HISTORY_RANGE_RE = /(\d{1,3})\s*(d[ií]as?|jornadas?|semanas?|mes(?:es)?)|\b(a[nñ]o|semestre|medio\s+a[nñ]o)\b/i;

function wantsStationHistory(userText, stations) {
  if (!userText) return false;
  if (AI_HISTORY_WORDS.test(userText)) return true;
  // Un rango explícito ("en 7 días", "3 meses") implica histórico aunque no
  // use ninguna palabra clave.
  if (AI_HISTORY_RANGE_RE.test(userText)) return true;
  // También si nombra la marca o la localidad de alguna estación cargada.
  const t = normalizeStr(userText);
  if (t.length < 4) return false;
  return (stations || []).some(s => {
    const nombre = normalizeStr(s['Rótulo'] || '');
    return nombre.length >= 4 && t.includes(nombre);
  });
}

const fmtEur = v => (typeof v === 'number' ? v.toFixed(3).replace('.', ',') : '—');

// Cuántos días pedir. Si la pregunta trae un rango explícito ("en 30 días",
// "6 semanas", "3 meses") se respeta; si no, se usa el que tiene elegido el
// usuario en el combo del modal de histórico. Mismo rango que la app:
// HISTORY_DAYS_OPTIONS (7 a 180 días).
function resolveAiHistoryDays(userText) {
  const min = HISTORY_DAYS_OPTIONS[0];
  const max = HISTORY_DAYS_OPTIONS[HISTORY_DAYS_OPTIONS.length - 1];
  const txt = userText || '';
  const m = /(\d{1,3})\s*(d[ií]as?|jornadas?|semanas?|mes(?:es)?)/i.exec(txt);
  if (m) {
    const n = parseInt(m[1], 10);
    const unit = m[2].toLowerCase();
    const mult = /^se/.test(unit) ? 7 : /^me/.test(unit) ? 30 : 1;
    const days = n * mult;
    return Math.min(max, Math.max(min, days));
  }
  if (/\b(a[nñ]o|semestre|medio a[nñ]o)\b/i.test(txt)) return max;
  const actual = parseInt(STATE.historyDays, 10);
  if (actual >= min && actual <= max) return actual;
  return HISTORY_DAYS_DEFAULT;
}

// Datos del histórico reutilizando lo que ya tenga cargado el resto de la app
// (window._historyCache lo rellenan el modal de detalle y el popup del mapa), y
// su propia caché para no repetir peticiones al ampliar el rango.
async function getAiHistoryData(days) {
  const prov = STATE.selectedProv;
  const usable = c => c && c.province === prov && c.days >= days && !c.missing;
  if (usable(window._historyCache)) {
    return { data: window._historyCache.data, dias: window._historyCache.days, reutilizado: true };
  }
  if (usable(window._aiHistoryCache)) {
    return { data: window._aiHistoryCache.data, dias: window._aiHistoryCache.days, reutilizado: true };
  }
  const data = await fetchProvinceHistory(prov, days);
  const stats = getHistoryFetchStats(STATE.provinceIdMap[prov], days);
  window._aiHistoryCache = { province: prov, days, data, missing: stats ? stats.missing.length : 0, stats };
  return { data, dias: days, reutilizado: false };
}

// Combustible del histórico: si el modal de detalle está abierto se usa el suyo
// (es lo que el usuario está viendo en la gráfica); si no, el filtro de la app.
function aiHistoryFuelName(station) {
  const panel = document.getElementById('historyFuel');
  const detail = document.getElementById('detailPanel');
  if (panel && panel.value && detail && detail.classList.contains('show')) return panel.value;
  return resolveHistoryFuel(station, STATE.selectedFuel);
}

// Serie temporal de una estación: la misma que dibuja la gráfica del modal.
function stationSeries(historyData, dates, station, fuelName) {
  const sub = {};
  for (const d of dates) if (historyData[d]) sub[d] = historyData[d];
  return getStationHistory(sub, station.IDEESS, fuelName);
}

function stationHistoryBlock(historyData, dates, station) {
  const fuelName = aiHistoryFuelName(station);
  const serie = stationSeries(historyData, dates, station, fuelName);
  if (!serie.length) return null;
  const precios = serie.map(x => x.price);
  const min = Math.min(...precios);
  const max = Math.max(...precios);
  const avg = precios.reduce((a, b) => a + b, 0) / precios.length;
  const primera = serie[0];
  const ultima = serie[serie.length - 1];
  const delta = ultima.price - primera.price;
  const pct = primera.price ? (delta / primera.price) * 100 : 0;
  const fMin = serie.find(x => x.price === min).date;
  const fMax = serie.find(x => x.price === max).date;
  const key = FUEL_KEYS[fuelName];
  const ahora = key ? getFuelPrice(station, key) : getFirstFuelPrice(station);
  const desc = getDiscount(station);

  const out = [];
  out.push(`[${station.IDEESS}] ${station['Rótulo'] || 'Sin marca'}${station.Localidad ? ' | ' + station.Localidad : ''}${station['Dirección'] ? ' | ' + station['Dirección'] : ''}`);
  if (FUEL_GROUPS[fuelName]) out.push(`   (grupo de combustibles: cada día se usa el primero con precio de ${FUEL_GROUPS[fuelName].join(', ')})`);
  out.push(`   Serie ${fuelName} (€/L): ${serie.slice(-10).map(x => `${x.date.slice(0,5)}: ${fmtEur(x.price)}`).join(' | ')}${serie.length > 10 ? ` (últimos 10 de ${serie.length})` : ''}`);
  out.push(`   Resumen: ahora ${fmtEur(ahora)}${desc && ahora !== null ? ` (con tu descuento del ${desc}% son ${fmtEur(getDiscountedPrice(ahora, station))})` : ''} | mín ${fmtEur(min)} (${fMin}) | máx ${fmtEur(max)} (${fMax}) | media ${fmtEur(avg)} | desde ${primera.date.slice(0,5)} ${delta >= 0 ? '+' : ''}${fmtEur(delta)} (${pct >= 0 ? '+' : ''}${pct.toFixed(1).replace('.', ',')}%) | ${serie.length} días con precio`);
  return out.join('\n');
}

async function buildAiHistoryLines(userText, stations) {
  const lines = ['\n=== HISTÓRICO DE PRECIOS (Ministerio: instantánea diaria por gasolinera) ==='];
  const days = resolveAiHistoryDays(userText);
  const pedido = /\d/.test(userText || '') || /a[nñ]o|semestre/i.test(userText || '');
  lines.push(`Rango: ${days} días${pedido ? ' (los que has pedido)' : ' (el que tienes seleccionado en el histórico de la app)'}; la app permite ${HISTORY_DAYS_OPTIONS.join(', ')} días.`);
  let cache = { data: {}, dias: days, reutilizado: false };
  try {
    if (STATE.selectedProv) cache = await getAiHistoryData(days);
  } catch (e) {
    lines.push('  Error al recuperar histórico: ' + e.message);
    return lines;
  }
  const historyData = cache.data || {};
  // Si la caché traía más días de los pedidos, se recorta al rango solicitado.
  const dates = sortHistoryDates(Object.keys(historyData)).slice(-days);
  if (!dates.length) {
    lines.push('  No hay datos históricos disponibles en caché para esta provincia.');
    return lines;
  }
  const fuelName = aiHistoryFuelName(stations[0] || {});
  lines.push(`Periodo con datos: ${dates[0]} → ${dates[dates.length - 1]} (${dates.length} jornadas)${cache.reutilizado ? `, reutilizando la caché de la app (${cache.dias} días cargados)` : ''}. Fechas en dd-mm-aaaa. Importante: una fecha ausente significa que esa gasolinera no reportaba precio ese día, NO que mantuviera el precio.`);
  lines.push(`Combustible analizado: ${fuelName} (el mismo que el filtro de la app / el combo del modal de histórico).`);

  const priceOf = st => {
    const key = FUEL_KEYS[fuelName];
    if (key) return getFuelPrice(st, key);
    for (const name of (FUEL_GROUPS[fuelName] || [fuelName])) {
      const p = getFuelPrice(st, FUEL_KEYS[name] || '');
      if (p !== null) return p;
    }
    return null;
  };

  // --- Evolución de la provincia ---
  const daily = [];
  for (const d of dates) {
    const conPrecio = (historyData[d] || []).map(s => ({ s, p: priceOf(s) })).filter(x => x.p !== null);
    if (!conPrecio.length) continue;
    const precios = conPrecio.map(x => x.p);
    conPrecio.sort((a, b) => a.p - b.p);
    daily.push({
      fecha: d,
      media: precios.reduce((a, b) => a + b, 0) / precios.length,
      min: precios.reduce((a, b) => Math.min(a, b), Infinity),
      max: precios.reduce((a, b) => Math.max(a, b), -Infinity),
      n: precios.length,
      cheapest: conPrecio[0]
    });
  }
  lines.push(`\n--- Provincia: media de mercado por día (${fuelName}) ---`);
  for (const d of daily.slice(-10)) {
    lines.push(`  ${d.fecha}: media ${fmtEur(d.media)} | mín ${fmtEur(d.min)} | máx ${fmtEur(d.max)} | ${d.n} gasolineras | más barata: ${d.cheapest.s['Rótulo'] || '?'} (${d.cheapest.s.Localidad || '?'}) ${fmtEur(d.cheapest.p)}`);
  }
  if (daily.length > 1) {
    const first = daily[0];
    const last = daily[daily.length - 1];
    const dAvg = last.media - first.media;
    const pct = first.media ? (dAvg / first.media) * 100 : 0;
    const lowest = daily.reduce((a, b) => (b.min < a.min ? b : a));
    lines.push(`  Tendencia provincial: ${first.fecha} → ${last.fecha}, media ${fmtEur(first.media)} → ${fmtEur(last.media)} (${dAvg >= 0 ? '+' : ''}${fmtEur(dAvg)} €/L, ${pct >= 0 ? '+' : ''}${pct.toFixed(1).replace('.', ',')}%). El precio más bajo visto en toda la provincia fue ${fmtEur(lowest.min)} el ${lowest.fecha}.`);
  }
  if (daily.length > 10) lines.push(`  (se muestran las últimas 10 de ${daily.length} jornadas; la media del rango completo está en las tendencia)`);

  // --- Historial por gasolinera ---
  // Prioridad: las nombradas en la pregunta, los favoritos y las más baratas.
  const t = normalizeStr(userText || '');
  const nombradas = stations.filter(s => {
    const n = normalizeStr(s['Rótulo'] || '');
    return n.length >= 4 && t.includes(n);
  });
  const conPrecio = stations
    .map(s => ({ s, p: priceOf(s) }))
    .filter(x => x.p !== null)
    .sort((a, b) => a.p - b.p)
    .map(x => x.s);
  const favoritos = stations.filter(s => STATE.favorites.includes(s.IDEESS));
  const elegidas = [];
  const push = s => { if (s && !elegidas.some(x => x.IDEESS === s.IDEESS) && elegidas.length < 12) elegidas.push(s); };
  nombradas.forEach(push);
  favoritos.forEach(push);
  conPrecio.slice(0, 8).forEach(push);

  lines.push('\n--- Historial por gasolinera (máx. 12; las nombradas en tu pregunta van primero) ---');
  if (!elegidas.length) {
    lines.push('  No hay estaciones con las que cruzar el histórico.');
  } else {
    let impresas = 0;
    for (const s of elegidas) {
      const bloque = stationHistoryBlock(historyData, dates, s);
      if (bloque) { lines.push('  ' + bloque); impresas++; }
    }
    if (!impresas) lines.push('  Ninguna de esas estaciones tiene precios en el histórico cargado.');
  }

  // --- Quién se movió más en el periodo ---
  const variaciones = [];
  for (const s of conPrecio.slice(0, 60)) {
    const serie = stationSeries(historyData, dates, s, fuelName);
    if (serie.length < 2) continue;
    variaciones.push({ s, d: serie[serie.length - 1].price - serie[0].price, desde: serie[0].date });
  }
  variaciones.sort((a, b) => a.d - b.d);
  const fmtVar = v => `${v.s['Rótulo'] || '?'} (${v.s.Localidad || '?'}) ${v.d >= 0 ? '+' : ''}${fmtEur(v.d)} desde ${v.desde.slice(0,5)}`;
  if (variaciones.length >= 3) {
    lines.push('\n--- Mayor bajada y mayor subida del periodo (muestra de las 60 más baratas) ---');
    variaciones.slice(0, 3).forEach(v => lines.push('  📉 ' + fmtVar(v)));
    variaciones.slice(-3).reverse().forEach(v => lines.push('  📈 ' + fmtVar(v)));
  }

  lines.push('\nInstrucciones: cita siempre la fecha (dd-mm-aaaa) y el precio en €/L con 3 decimales. Si la pregunta es sobre una gasolinera que no aparece arriba, dilo y ofrece consultarla indicando su marca y localidad. Si el usuario pide otro rango, tienes hasta 180 días.');
  return lines;
}
