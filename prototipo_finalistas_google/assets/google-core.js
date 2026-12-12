// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

/* ============================================================================
   GoogleCore — Estado, persistencia y lógica de negocio de los 3 finalistas
   ----------------------------------------------------------------------------
   Sin dependencias del DOM. Cubre:
   - Filtros y persistencia tras F5 (gasolineras_finalistas_google_v1)
   - Comparador de favoritas por litros (paridad js/compare.js) +
     Comparador con coste real del desvío
   - Planificador de depósito (previsión 7d) + Planificador de Trayecto (ruta)
   - Asistente guiado, Insights de zona, Caché inmutable simulada y Logs
   - Validación de proxy NVIDIA (aiProxyUrlIssue) y gestión de Chat IA
   ========================================================================== */
const GoogleCore = (() => {
  'use strict';

  const D = GoogleData;
  const KEY = 'gasolineras_finalistas_google_v1';
  const CHAT_PREFIX = 'gasolineras_google_chat_';
  const MAX_COMPARE = 3;
  const AI_PROXY_DEFAULT = 'https://petrol-nvidia-proxy.workers.dev';

  const DEFAULTS = {
    fuel: 'Gasóleo A',
    province: 'Madrid',
    locality: '',
    brands: [],
    maxKm: 0,
    q: '',
    favoritesOnly: false,
    cheapOnly: false,
    sort: 'price',
    dir: 'asc',
    mapStyle: 'Satélite',
    pageSize: 30,
    theme: 'auto', // 'light' | 'dark' | 'auto'
    /* Comparador de favoritas por litros (js/compare.js) */
    compareLiters: 25,
    compareCount: 5,
    /* Comparador de desvío (2-3 estaciones) */
    compare: [],
    litros: 50,
    cons: 6.4,
    detourExtra: 0,
    /* Planificador de depósito */
    plan: { tank: 50, level: 12, cons: 6.4, budget: 180, spent: 62.4 },
    /* Trayecto / Ruta */
    route: { fuel: 'Gasóleo A', remainingL: 20, refillL: 45, cons: 6.5, roundTrip: false },
    /* Asistente guiado */
    assistant: { step: 0, fuel: 'Gasóleo A', weight: 60, litros: 50, need: 'precio' },
    /* Config & IA */
    cacheTtl: 12,
    pushDown: true,
    pushUp: false,
    checkInterval: 8,
    priceFallDays: 3,
    priceCheckMode: 'average',
    iaHidden: [],
    iaPrompts: D.DEFAULT_PROMPTS.slice(),
    iaLastModels: {},
    iaKeysLoaded: false,
    iaNvidiaProxy: AI_PROXY_DEFAULT,
    /* Estado UI / Ubicación / Salud API */
    favIds: [],
    discounts: {},
    apiDown: false,
    manualLoc: null, // { lat, lng, label } | null
    lastTab: 'tab-map',
    lastView: 'mapa',
    driveId: null,
    targetAlerts: {}, // { stationId: targetPrice }
  };

  const clone = (v) => JSON.parse(JSON.stringify(v));
  const state = clone(DEFAULTS);
  const SEED_FAVS = D.STATIONS.filter(s => s.fav).map(s => s.id);

  /* Caché y logs en memoria de sesión (mutables desde Config y 🔄) */
  let cacheStore = D.buildInitialCache();
  const logs = {
    api: D.API_LOG.map(x => ({ ...x })),
    push: D.PUSH_LOG.map(x => ({ ...x })),
  };

  function nowLogTime() {
    const d = new Date();
    return `${D.pad(d.getDate())}/${D.pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)} ${d.toLocaleTimeString('es-ES', { hour12: false })}`;
  }

  function addApiLog(method, status = '200', ms = '195 ms') {
    logs.api.push({ time: nowLogTime(), method, status: String(status), ms });
    if (logs.api.length > 30) logs.api.shift();
  }

  function addPushLog(text) {
    logs.push.push({ time: nowLogTime(), text });
    if (logs.push.length > 30) logs.push.shift();
  }

  /* --- Persistencia --- */
  function applyFavs() {
    const set = new Set(state.favIds);
    D.STATIONS.forEach(s => { s.fav = set.has(s.id); });
  }

  function applyDiscounts() {
    Object.keys(D.BRANDS).forEach(b => {
      D.BRANDS[b].discount = D.DEFAULT_BRANDS[b] ? D.DEFAULT_BRANDS[b].discount : 0;
    });
    if (state.discounts && typeof state.discounts === 'object') {
      Object.entries(state.discounts).forEach(([b, v]) => {
        if (!D.BRANDS[b]) D.BRANDS[b] = { color: '#5a6b7d', ink: '#fff', discount: 0, program: 'Personalizada', note: '' };
        D.BRANDS[b].discount = Math.max(0, Number(v) || 0);
      });
    }
  }

  function applyUserLocation() {
    if (state.manualLoc && isFinite(state.manualLoc.lat) && isFinite(state.manualLoc.lng)) {
      D.USER.lat = state.manualLoc.lat;
      D.USER.lng = state.manualLoc.lng;
      D.USER.label = state.manualLoc.label || 'Punto manual en mapa';
      D.USER.manual = true;
    } else {
      D.USER.lat = D.USER_DEFAULT.lat;
      D.USER.lng = D.USER_DEFAULT.lng;
      D.USER.label = D.USER_DEFAULT.label;
      D.USER.manual = false;
    }
  }

  function load() {
    let rawFavs = null;
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (raw && typeof raw === 'object') {
        if (Array.isArray(raw.favIds)) rawFavs = raw.favIds.slice();
        for (const k of Object.keys(DEFAULTS)) {
          if (raw[k] === undefined) continue;
          if (k === 'plan' || k === 'assistant' || k === 'route') {
            state[k] = Object.assign({}, DEFAULTS[k], raw[k]);
          } else if (k !== 'favIds') {
            state[k] = raw[k];
          }
        }
      }
    } catch (e) { /* localStorage no disponible */ }
    if (!Array.isArray(state.compare)) state.compare = [];
    if (!Array.isArray(state.brands)) state.brands = [];
    if (!Array.isArray(state.iaHidden)) state.iaHidden = [];
    if (!Array.isArray(state.iaPrompts) || state.iaPrompts.length !== 5) state.iaPrompts = D.DEFAULT_PROMPTS.slice();
    state.favIds = rawFavs || SEED_FAVS.slice();
    applyFavs();
    applyDiscounts();
    applyUserLocation();
    return state;
  }

  let saveTimer = null;
  function saveNow() {
    clearTimeout(saveTimer);
    try {
      const out = {};
      for (const k of Object.keys(DEFAULTS)) out[k] = state[k];
      localStorage.setItem(KEY, JSON.stringify(out));
    } catch (e) { /* noop */ }
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 100);
  }

  function set(patch, { persist = true } = {}) {
    Object.assign(state, patch);
    if (persist) save();
    return state;
  }

  function reset() {
    clearTimeout(saveTimer);
    Object.assign(state, clone(DEFAULTS));
    state.favIds = SEED_FAVS.slice();
    applyFavs();
    applyDiscounts();
    applyUserLocation();
    cacheStore = D.buildInitialCache();
    try {
      localStorage.removeItem(KEY);
      Object.keys(localStorage).forEach(k => { if (k.startsWith(CHAT_PREFIX)) localStorage.removeItem(k); });
    } catch (e) { /* noop */ }
  }

  /* --- Favoritos, Descuentos, Ubicación manual --- */
  function toggleFav(id) {
    const st = byId(id);
    if (!st) return null;
    st.fav = !st.fav;
    state.favIds = D.STATIONS.filter(s => s.fav).map(s => s.id);
    saveNow();
    return st;
  }

  function setDiscount(brand, centsVal) {
    const b = String(brand || '').trim().toUpperCase();
    if (!b) return;
    const v = Math.max(0, Math.min(50, Number(centsVal) || 0));
    if (!D.BRANDS[b]) D.BRANDS[b] = { color: '#5a6b7d', ink: '#fff', discount: 0, program: 'Personalizada', note: '' };
    D.BRANDS[b].discount = v;
    state.discounts[b] = v;
    save();
  }

  function removeDiscountBrand(brand) {
    delete state.discounts[brand];
    if (D.DEFAULT_BRANDS[brand]) D.BRANDS[brand].discount = 0;
    else delete D.BRANDS[brand];
    state.discounts[brand] = 0;
    save();
  }

  function setManualLocation(lat, lng, label = 'Ubicación manual') {
    state.manualLoc = { lat, lng, label };
    applyUserLocation();
    save();
  }

  function resetLocation() {
    state.manualLoc = null;
    applyUserLocation();
    save();
  }

  /* --- Consultas --- */
  const byId = (id) => D.STATIONS.find(s => s.id === id) || null;
  const fuelName = (id) => id ? (D.FUEL_FILTER_OPTIONS.find(x => x.id === id)?.label || id) : 'Todos';
  const priceOf = (st, fuel = state.fuel) => D.finalPrice(st, fuel);
  const usedFuelOf = (st, fuel = state.fuel) => D.resolveFuelKey(st, fuel);

  function list(filters = {}) {
    if (!state.province && filters.province === undefined) return [];
    const f = Object.assign({
      province: state.province || undefined,
      locality: state.locality || undefined,
      fuel: state.fuel,
      brands: state.brands,
      maxKm: state.maxKm || 0,
      favoritesOnly: state.favoritesOnly,
      cheapOnly: state.cheapOnly,
      q: state.q || undefined,
    }, filters);
    const out = D.filterStations(D.STATIONS, f);
    return D.sortStations(out, state.sort, state.dir, state.fuel);
  }

  function scoped() {
    return D.STATIONS.filter(s => !state.province || s.province === state.province);
  }

  const stats = (listIn) => D.stats(listIn || list(), state.fuel);
  const statsScoped = () => D.stats(scoped(), state.fuel);
  const best = (listIn) => {
    const src = listIn && listIn.length ? listIn : scoped();
    return D.sortStations(src, 'price', 'asc', state.fuel)[0] || null;
  };
  const nearest = (listIn) => {
    const src = listIn && listIn.length ? listIn : scoped();
    return D.sortStations(src, 'distance', 'asc', state.fuel)[0] || null;
  };

  function provinces() { return D.PROVINCES.map(p => p.name); }
  function localities() {
    return [...new Set(scoped().map(s => s.city))].sort((a, b) => a.localeCompare(b, 'es'));
  }
  function brandsWithCounts() {
    const src = scoped();
    const counts = {};
    src.forEach(s => { counts[s.brand] = (counts[s.brand] || 0) + 1; });
    return Object.keys(counts).sort((a, b) => a.localeCompare(b, 'es')).map(b => ({ brand: b, count: counts[b] }));
  }
  function fuelsAvailable() {
    return D.FUEL_FILTER_OPTIONS;
  }

  const fmtL = (v) => v == null ? '—' : Number(v).toFixed(3).replace('.', ',') + ' €/L';
  const fmtEur = (v, d = 2) => v == null ? '—' : Number(v).toFixed(d).replace('.', ',') + ' €';
  const fmt1 = (v) => Number(v).toFixed(1).replace('.', ',');
  const cents = (v) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v * 100).toFixed(1).replace('.', ',') + ' ¢';

  /* --- 1. Comparador de Favoritas por Litros (paridad js/compare.js) --- */
  function compareFavs() {
    const favs = D.favorites();
    const totalFavs = favs.length;
    const liters = Math.max(1, Math.min(1000, Number(state.compareLiters) || 25));
    const count = totalFavs ? Math.max(1, Math.min(totalFavs, parseInt(state.compareCount, 10) || 5)) : 0;

    const rows = favs.slice(0, count).map(st => {
      const price = priceOf(st, state.fuel);
      const fuelUsed = usedFuelOf(st, state.fuel);
      return {
        id: st.id,
        st,
        price,
        fuelUsed,
        dto: D.brandMeta(st.brand).discount || 0,
        total: price == null ? null : price * liters,
      };
    });

    rows.sort((a, b) => {
      if (a.total === null && b.total === null) return a.id.localeCompare(b.id);
      if (a.total === null) return 1;
      if (b.total === null) return -1;
      return a.total - b.total;
    });

    const priced = rows.filter(r => r.total !== null);
    const bestRow = priced[0] || null;
    const worstRow = priced.length >= 2 ? priced[priced.length - 1] : null;
    const save = (bestRow && worstRow) ? worstRow.total - bestRow.total : 0;
    const savePct = (bestRow && worstRow && bestRow.total > 0) ? (save / bestRow.total) * 100 : 0;

    return {
      totalFavs,
      liters,
      count,
      rows,
      pricedCount: priced.length,
      cheapestId: priced.length >= 2 ? bestRow.id : null,
      priciestId: priced.length >= 2 ? worstRow.id : null,
      bestTotal: bestRow ? bestRow.total : null,
      worstTotal: worstRow ? worstRow.total : null,
      save,
      savePct,
    };
  }

  /* --- 2. Comparador con Coste Real del Desvío (2-3 estaciones) --- */
  function compareIds() {
    const valid = state.compare.filter(id => byId(id));
    if (!valid.length) {
      const seeds = [nearest(), best(), D.favorites()[0]].filter(Boolean);
      const out = [];
      for (const s of seeds) if (!out.includes(s.id)) out.push(s.id);
      state.compare = out.slice(0, MAX_COMPARE);
    }
    return state.compare.slice(0, MAX_COMPARE);
  }

  function toggleCompare(id) {
    const ids = compareIds();
    const i = ids.indexOf(id);
    if (i >= 0) ids.splice(i, 1);
    else {
      if (ids.length >= MAX_COMPARE) ids.shift();
      ids.push(id);
    }
    state.compare = ids;
    save();
    return ids;
  }

  function compareMetrics() {
    const ids = compareIds();
    const rows = ids.map(id => {
      const st = byId(id);
      const price = priceOf(st);
      const km = D.kmFromUser(st);
      return {
        st, id, price, km,
        drive: D.driveMin(km),
        tankCost: price != null ? price * state.litros : null,
        detour: 0, detourCost: 0, gross: 0, net: 0,
        fav: !!st.fav,
        discount: D.brandMeta(st.brand).discount || 0,
      };
    }).filter(r => r.price != null);

    if (!rows.length) return { rows: [], base: null, winner: null, saving: 0, tie: true, worth: false };
    const base = rows.reduce((a, b) => (b.km < a.km ? b : a), rows[0]);
    rows.forEach(r => {
      const extra = r.id === base.id ? 0 : Math.max(0, state.detourExtra || 0);
      r.detour = Math.max(0, r.km - base.km) + extra;
      r.detourCost = (r.detour * 2 / 100) * state.cons * r.price;
      r.gross = (base.price - r.price) * state.litros;
      r.net = r.gross - r.detourCost;
    });
    const winner = rows.reduce((a, b) => (b.net > a.net ? b : a), rows[0]);
    const saving = winner.net;
    const tie = Math.abs(saving) < 0.5;
    return { rows, base, winner, saving, tie, worth: saving >= 0.5 && winner.id !== base.id };
  }

  /* --- 3. Planificador de Depósito y Previsión 7d --- */
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function forecastFor(st, fuel = state.fuel, days = 7) {
    if (!st) return [];
    const price = priceOf(st, fuel);
    if (price == null) return [];
    const tail = D.series(st, fuel, 28).slice(-14);
    const n = tail.length || 1;
    const mx = (n - 1) / 2;
    const my = tail.reduce((a, b) => a + b.price, 0) / n;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) { num += (i - mx) * (tail[i].price - my); den += (i - mx) ** 2; }
    const slope = Math.max(-0.004, Math.min(0.004, den ? num / den : 0));
    const rnd = mulberry32(hashStr(st.id + '|' + fuel + '|fc'));
    const out = [];
    for (let d = 0; d < days; d++) {
      const dt = new Date(); dt.setHours(12, 0, 0, 0); dt.setDate(dt.getDate() + d + 1);
      const noise = (rnd() - 0.5) * 0.0035;
      out.push({
        date: dt,
        label: D.ddsmm(dt),
        day: D.dayName(dt),
        price: Math.max(0.2, price + slope * (d + 1) + noise),
      });
    }
    return out;
  }

  function planCalc() {
    const p = state.plan;
    const st = best(scoped());
    const price = priceOf(st);
    if (price == null) return null;
    const tank = Math.max(20, p.tank);
    const level = Math.max(0, Math.min(tank, p.level));
    const cons = Math.max(2, p.cons || state.cons);
    const refill = Math.max(0, tank - level);
    const costNow = price * refill;
    const fc = forecastFor(st, state.fuel, 7);
    const future = fc.length ? fc.reduce((a, b) => (b.price < a.price ? b : a), fc[0]) : null;
    const bestPrice = future ? future.price : price;
    const saveWait = Math.max(0, costNow - bestPrice * refill);
    const autonomy = (level / cons) * 100;
    const daysLeft = autonomy / 40;
    const monthCost = tank * price * 2;
    const budgetLeft = Math.max(0, p.budget - p.spent);
    const tanksLeft = budgetLeft / (tank * price || 1);
    const bestIdx = fc.findIndex(d => d.price === bestPrice);

    let advice = 'Reposta cuando puedas: la previsión es plana.';
    let tone = 'neutral';
    if (daysLeft < 2) { advice = 'Autonomía baja (< 2 días): te conviene repostar hoy.'; tone = 'warn'; }
    else if (bestIdx === 0) { advice = 'Hoy es el mejor día de la semana para llenar el depósito.'; tone = 'ok'; }
    else if (saveWait > 0.8 && bestIdx > 0) { advice = `Esperar al ${fc[bestIdx].day} te ahorra ${fmtEur(saveWait)} en el próximo depósito.`; tone = 'ok'; }
    else { advice = 'La variación esta semana es mínima: reposta cuando te venga mejor.'; tone = 'neutral'; }

    return {
      st, price, tank, level, cons, refill, costNow, fc, bestPrice, saveWait,
      autonomy, daysLeft, monthCost, budgetLeft, tanksLeft, advice, tone, bestIdx,
      pct: Math.round((level / tank) * 100),
      costPerKm: (cons / 100) * price,
    };
  }

  /* --- 4. Planificador de Trayecto / Ruta (musespark P6 + bigpickle 10) --- */
  function routeCalc() {
    const r = state.route;
    const baseDist = D.ROUTE_DEFAULT.distanceKm;
    const totalDist = r.roundTrip ? baseDist * 2 : baseDist;
    const autonomyKm = (r.remainingL / Math.max(1, r.cons)) * 100;
    const mustStop = autonomyKm < baseDist;
    const fuelKey = (r.fuel && r.fuel.includes('Gasolina')) ? 'g95' : 'diesel';

    const avgRoute = D.ROUTE_DEFAULT.stops.reduce((a, s) => a + s[fuelKey], 0) / D.ROUTE_DEFAULT.stops.length;
    const stops = D.ROUTE_DEFAULT.stops.map(s => {
      const dto = (D.brandMeta(s.brand).discount || 0) / 100;
      const price = Math.max(0.2, Math.round((s[fuelKey] - dto) * 1000) / 1000);
      const detourFuelCost = (s.detourKm * 2 / 100) * r.cons * price;
      const timeCost = s.detourMin * 0.15;
      const grossSaving = (avgRoute - price) * r.refillL;
      const netSaving = grossSaving - detourFuelCost - timeCost;
      const reachable = s.km <= autonomyKm;
      return { ...s, price, dto, detourFuelCost, timeCost, grossSaving, netSaving, reachable };
    }).sort((a, b) => b.netSaving - a.netSaving);

    const bestStop = stops.find(s => s.reachable) || stops[0];
    return {
      origin: D.ROUTE_DEFAULT.origin,
      destination: D.ROUTE_DEFAULT.destination,
      baseDist,
      totalDist,
      autonomyKm,
      mustStop,
      avgRoute,
      stops,
      bestStop,
    };
  }

  /* --- 5. Asistente guiado e Insights --- */
  function recommend(weight = 60, listIn) {
    const rows = (listIn && listIn.length ? listIn : scoped()).filter(s => priceOf(s) != null);
    if (!rows.length) return [];
    const prices = rows.map(s => priceOf(s));
    const kms = rows.map(s => D.kmFromUser(s));
    const minP = Math.min(...prices), maxP = Math.max(...prices);
    const minK = Math.min(...kms), maxK = Math.max(...kms);
    const spread = Math.max(maxP - minP, 0.0001);
    const spanKm = Math.max(maxK - minK, 0.1);
    const w = Math.max(0, Math.min(100, weight)) / 100;

    return rows.map(st => {
      const price = priceOf(st);
      const km = D.kmFromUser(st);
      const meta = D.brandMeta(st.brand);
      const pScore = 1 - (price - minP) / spread;
      const dScore = 1 - (km - minK) / spanKm;
      const rScore = (st.rating || 4) / 5;
      const disc = (meta.discount || 0) > 0 ? 1 : 0;
      const score = w * pScore * 0.72 + (1 - w) * dScore * 0.72 + rScore * 0.16 + disc * 0.12;
      const why = [];
      if (pScore > 0.82) why.push('de las más baratas');
      if (dScore > 0.82) why.push('muy cerca de ti');
      if ((meta.discount || 0) > 0) why.push(`${meta.discount} ¢ de descuento`);
      if ((st.rating || 0) >= 4.5) why.push(`valoración ${fmt1(st.rating)}`);
      if (st.schedule === '24h') why.push('abierta 24 h');
      if (!why.length) why.push('equilibrio precio-distancia');
      return { st, price, km, score, why };
    }).sort((a, b) => b.score - a.score);
  }

  function insights() {
    const listNow = scoped();
    const s = D.stats(listNow, state.fuel);
    if (!s) return [];
    const out = [];
    const cheap = best(listNow);
    const near = nearest(listNow);
    if (!cheap || !near) return [];
    const cheapPrice = priceOf(cheap);
    const nearPrice = priceOf(near);
    const saveL = (s.avg - cheapPrice) * state.litros;

    out.push({
      icon: 'trendDown', tone: 'ok',
      title: `${cheap.name} marca el mínimo`,
      text: `${fmtL(cheapPrice)} · ${fmtEur(saveL)} menos que la media por ${state.litros} L.`,
      act: 'detalle', id: cheap.id,
    });

    if (near.id !== cheap.id) {
      const detour = Math.max(0, D.kmFromUser(cheap) - D.kmFromUser(near));
      const cost = (detour * 2 / 100) * state.cons * cheapPrice;
      const net = (nearPrice - cheapPrice) * state.litros - cost;
      out.push({
        icon: net > 0 ? 'route' : 'info', tone: net > 0 ? 'ok' : 'warn',
        title: net > 0 ? `El desvío compensa: ${fmtEur(net)} netos` : 'El desvío no compensa',
        text: net > 0
          ? `${D.dist(detour)} extra frente a ${near.name}; ${fmtEur(cost)} de gasto en trayecto.`
          : `${near.name} está a ${D.dist(D.kmFromUser(near))} y el desvío se come ${fmtEur(Math.abs(net))}.`,
        act: 'comparar',
      });
    }

    const bw = D.buyingWindow(cheap, state.fuel);
    const tr = D.seriesStats(D.series(cheap, state.fuel, 14));
    if (tr) {
      out.push({
        icon: tr.diff < 0 ? 'trendDown' : tr.diff > 0 ? 'trendUp' : 'minus',
        tone: tr.diff < 0 ? 'ok' : tr.diff > 0 ? 'bad' : 'neutral',
        title: `Tendencia ${tr.diff < 0 ? 'a la baja' : tr.diff > 0 ? 'al alza' : 'plana'} en 14 días ${bw.label ? '· ' + bw.label : ''}`,
        text: `${cents(tr.diff)} en ${cheap.name}. Mínimo ${fmtL(tr.min)} el ${tr.minDate}.`,
        act: 'detalle', id: cheap.id,
      });
    }

    const favs = D.favorites().filter(f => !state.province || f.province === state.province);
    if (favs.length) {
      out.push({
        icon: 'star', tone: 'neutral',
        title: `${favs.length} favoritas vigiladas en ${state.province || 'España'}`,
        text: 'El comparador de litros (🧮) calcula el coste exacto en todas a la vez.',
        act: 'comparar-litros',
      });
    }

    const stale = listNow.filter(st => st.updatedMin > 25);
    out.push({
      icon: stale.length ? 'alert' : 'check', tone: stale.length ? 'warn' : 'ok',
      title: stale.length ? `${stale.length} estaciones con datos antiguos` : 'Precios recientes en toda la provincia',
      text: stale.length ? `La más antigua: ${stale[0].name} (${D.since(stale[0].updatedMin)}).` : `Las ${listNow.length} estaciones se actualizaron hace menos de 25 min.`,
      act: 'explorar',
    });

    return out;
  }

  /* --- 6. Caché, Refresco 🔄 y Validación Proxy NVIDIA --- */
  function getCacheSummary() {
    const liveBytes = cacheStore.live.reduce((a, x) => a + x.bytes, 0);
    let histEntries = 0, histBytes = 0;
    Object.values(cacheStore.hist).forEach(p => {
      p.dates.forEach(d => { histEntries++; histBytes += d.bytes; });
    });
    return {
      live: cacheStore.live,
      hist: cacheStore.hist,
      liveCount: cacheStore.live.length,
      histCount: histEntries,
      liveBytes,
      histBytes,
      totalBytes: liveBytes + histBytes,
    };
  }

  function deleteHistDate(prov, date) {
    const p = cacheStore.hist[prov];
    if (!p) return;
    p.dates = p.dates.filter(d => d.date !== date);
    if (!p.dates.length) delete cacheStore.hist[prov];
  }

  function deleteLiveKey(key) {
    cacheStore.live = cacheStore.live.filter(x => x.key !== key);
  }

  function clearLiveCache() { cacheStore.live = []; }
  function clearHistoryCache() { cacheStore.hist = {}; }
  function clearAllCache() { cacheStore.live = []; cacheStore.hist = {}; }

  function refreshCurrentData() {
    const prov = state.province || 'Madrid';
    const count = scoped().length;
    if (state.apiDown) {
      addApiLog(`GET FiltroProvincia/${prov}`, '503', '3210 ms');
      return { ok: false, message: 'API del Ministerio caída (503 simulado). Usando caché.' };
    }
    addApiLog(`GET FiltroProvincia/${prov} (🔄)`, '200', '412 ms');
    const existing = cacheStore.live.find(x => x.key === 'prov_' + prov);
    if (existing) existing.expiresIn = `${state.cacheTtl} h 00 min`;
    else cacheStore.live.push({ key: 'prov_' + prov, label: `${prov} (${count} estaciones)`, bytes: count * 1400, ttlHours: state.cacheTtl, expiresIn: `${state.cacheTtl} h 00 min` });
    /* Reintentar huecos en histórico sin tocar fechas válidas */
    const hp = cacheStore.hist[prov];
    if (hp) {
      hp.dates.forEach(d => {
        if (d.fail) { d.fail = false; d.stations = count; d.bytes = count * 680; d.reason = ''; }
      });
    }
    return { ok: true, message: `${prov}: datos vivos actualizados y huecos reintentados.` };
  }

  function aiProxyUrlIssue(url) {
    const raw = String(url || '').trim();
    if (!raw) return 'nourl';
    if (/[<>]/.test(raw) || /tu-subdominio|mi-cuenta/i.test(raw)) return 'placeholder';
    let u;
    try { u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw); } catch (e) { return 'invalid'; }
    if (/%20/.test(u.href) || /\s/.test(raw)) return 'invalid';
    const parts = u.hostname.split('.');
    if (u.hostname.endsWith('.workers.dev') && parts.length === 3) return 'nosubdomain';
    return '';
  }

  function aiProxyDiag(url) {
    const issue = aiProxyUrlIssue(url);
    if (issue === 'nourl') return { ok: false, kind: 'invalidurl', text: '⚠️ Falta la URL del Worker de Cloudflare.' };
    if (issue === 'placeholder') return { ok: false, kind: 'invalidurl', text: '⚠️ Sigue puesta la URL de ejemplo con placeholder.' };
    if (issue === 'invalid') return { ok: false, kind: 'invalidurl', text: '⚠️ La URL no es válida (revisa espacios o formato).' };
    if (issue === 'nosubdomain') return { ok: false, kind: 'invalidurl', text: '⚠️ URL sin subdominio de tu cuenta (*.workers.dev necesita 4 etiquetas).' };
    return { ok: true, kind: 'ok', text: '✅ Worker responde (simulado) · 7 modelos disponibles.' };
  }

  return {
    KEY, CHAT_PREFIX, AI_PROXY_DEFAULT, DEFAULTS, state, logs,
    load, save, saveNow, set, reset,
    toggleFav, setDiscount, removeDiscountBrand, setManualLocation, resetLocation,
    byId, fuelName, priceOf, usedFuelOf, list, scoped, stats, statsScoped, best, nearest,
    provinces, localities, brandsWithCounts, fuelsAvailable,
    fmtL, fmtEur, fmt1, cents,
    compareFavs, compareIds, toggleCompare, compareMetrics,
    forecastFor, planCalc, routeCalc, recommend, insights,
    getCacheSummary, deleteHistDate, deleteLiveKey, clearLiveCache, clearHistoryCache, clearAllCache, refreshCurrentData,
    addApiLog, addPushLog, aiProxyUrlIssue, aiProxyDiag,
  };
})();
