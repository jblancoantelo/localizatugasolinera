// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

/* ============================================================================
   GoogleData — Dataset determinista y utilidades compartidas (sin red)
   ----------------------------------------------------------------------------
   Cubre los 10 combustibles + 2 grupos reales de la app (js/state.js),
   32 estaciones en 6 provincias, series históricas de hasta 180 días que
   cierran en el precio en vivo de hoy (con huecos simulados), ventana de
   compra (percentil 30d) y corredor de ruta Madrid → Valencia.
   ========================================================================== */
const GoogleData = (() => {
  'use strict';

  const USER_DEFAULT = { lat: 40.4324, lng: -3.7038, label: 'Chamberí, Madrid', accuracy: 18 };
  const USER = { ...USER_DEFAULT, manual: false };

  const HISTORY_DAYS_OPTIONS = [7, 14, 21, 30, 60, 90, 180];
  const HISTORY_DAYS_DEFAULT = 14;
  const HISTORY_POPUP_DEFAULT = 7;
  const HISTORY_RETENTION_DAYS = 180;

  /* 10 combustibles reales + 2 grupos (mismos nombres que js/state.js) */
  const FUEL_GROUPS = {
    'Gasolina': ['Gasolina 95 E5', 'Gasolina 98 E5', 'Gasolina 95 E10', 'Gasolina 98 E10'],
    'Gasóleo': ['Gasóleo A', 'Gasóleo Premium', 'Gasóleo B'],
  };

  const FUELS = [
    { id: 'Gasolina 95 E5',  short: 'G95 E5',  group: 'Gasolina', icon: 'droplet' },
    { id: 'Gasolina 98 E5',  short: 'G98 E5',  group: 'Gasolina', icon: 'droplet' },
    { id: 'Gasóleo A',       short: 'Diésel',  group: 'Gasóleo',  icon: 'droplet' },
    { id: 'Gasóleo Premium', short: 'Diésel+', group: 'Gasóleo',  icon: 'droplet' },
    { id: 'Gasóleo B',       short: 'Diésel B',group: 'Gasóleo',  icon: 'droplet' },
    { id: 'GLP',             short: 'GLP',     group: null,       icon: 'flame' },
    { id: 'AdBlue',          short: 'AdBlue',  group: null,       icon: 'flask' },
    { id: 'Gasolina 95 E10', short: 'G95 E10', group: 'Gasolina', icon: 'droplet' },
    { id: 'Gasolina 98 E10', short: 'G98 E10', group: 'Gasolina', icon: 'droplet' },
    { id: 'Hidrógeno',       short: 'H₂',      group: null,       icon: 'sparkles' },
  ];

  const FUEL_FILTER_OPTIONS = [
    { id: '', label: 'Todos', isGroup: false },
    { id: 'Gasolina', label: 'Gasolina (grupo)', isGroup: true },
    { id: 'Gasóleo', label: 'Gasóleo (grupo)', isGroup: true },
    ...FUELS.map(f => ({ id: f.id, label: f.id, isGroup: false })),
  ];

  const PROVINCES = [
    { id: '28', name: 'Madrid' }, { id: '08', name: 'Barcelona' }, { id: '46', name: 'Valencia' },
    { id: '41', name: 'Sevilla' }, { id: '50', name: 'Zaragoza' }, { id: '29', name: 'Málaga' },
  ];

  const DEFAULT_BRANDS = {
    'REPSOL':    { color: '#ef6b16', ink: '#fff', discount: 5, program: 'Repsol Vivit', note: '-5 ¢/L con app' },
    'MOEVE':     { color: '#00a29a', ink: '#fff', discount: 3, program: 'Moeve Ganas', note: 'antes Cepsa' },
    'BP':        { color: '#0f8a44', ink: '#fff', discount: 0, program: 'BPme', note: '' },
    'GALP':      { color: '#f0a92a', ink: '#3a2a00', discount: 0, program: 'Galp Mundo', note: '' },
    'SHELL':     { color: '#e8c400', ink: '#2b2400', discount: 0, program: 'Shell Go+', note: '' },
    'BALLENOIL': { color: '#1d5fbf', ink: '#fff', discount: 0, program: '', note: 'Desatendida' },
    'PETROPRIX': { color: '#e2582b', ink: '#fff', discount: 0, program: '', note: 'Desatendida' },
    'ALCAMPO':   { color: '#d81e26', ink: '#fff', discount: 0, program: 'Club Alcampo', note: '' },
    'CARREFOUR': { color: '#1257b0', ink: '#fff', discount: 4, program: 'ChequeAhorro', note: '' },
    'VALCARCE':  { color: '#c0242b', ink: '#fff', discount: 0, program: '', note: '' },
    'BONÀREA':   { color: '#118f4c', ink: '#fff', discount: 0, program: 'BonÀrea', note: '' },
    'PLENERGY':  { color: '#2a2f8f', ink: '#fff', discount: 0, program: '', note: 'Desatendida' },
    'E.LECLERC': { color: '#0055a4', ink: '#fff', discount: 0, program: 'Hipermercado', note: '' },
  };
  const BRANDS = JSON.parse(JSON.stringify(DEFAULT_BRANDS));
  const brandMeta = (b) => BRANDS[b] || { color: '#5a6b7d', ink: '#fff', discount: 0, program: '', note: '' };

  /* Precios: [G95E5, G98E5, GasA, GasPrem, GasB, GLP, AdBlue, G95E10, G98E10, H2] */
  const RAW = [
    /* Madrid (13) */
    ['28-04512','REPSOL','Repsol Raimundo Fdez. Villaverde','Madrid','Madrid','C/ Raimundo Fdez. Villaverde, 79',40.44532,-3.69842,[1.679,1.859,1.559,1.709,null,null,0.789,1.669,null,null],'24h',8,4.2,1284,['tienda','lavado','cafe','aire','adblue'],true],
    ['28-03317','MOEVE','Moeve Castellana 200','Madrid','Madrid','Pº de la Castellana, 200',40.46026,-3.68910,[1.665,1.845,1.545,1.695,null,null,null,null,null,null],'24h',14,4.0,942,['tienda','cafe','aire','adblue'],false],
    ['28-09114','BALLENOIL','Ballenoil Las Tablas','Madrid','Madrid','C/ de la Patrona de Canarias, 12',40.49923,-3.66482,[1.499,1.679,1.399,null,null,null,null,null,null,null],'24h',3,4.6,512,['aire','aspirador'],true],
    ['28-07655','PETROPRIX','Petroprix Villaverde','Madrid','Madrid','Av. Real de Pinto, 130',40.35680,-3.69960,[1.485,null,1.389,null,null,null,null,null,null,null],'24h',11,4.5,388,['aire'],false],
    ['28-05422','GALP','Galp Alcalá 45','Madrid','Madrid','C/ de Alcalá, 45',40.42226,-3.69421,[1.639,1.819,1.529,1.669,null,0.979,null,1.629,null,null],'06:00-23:00',21,3.9,221,['tienda','cafe','aire'],false],
    ['28-01288','BP','BP Av. de América','Madrid','Madrid','Av. de América, 14',40.43890,-3.67402,[1.699,1.879,1.569,1.719,null,null,0.749,null,1.859,null],'24h',6,4.1,640,['tienda','cafe','lavado','aire','adblue'],false],
    ['28-06741','SHELL','Shell M-30 Sur','Madrid','Madrid','Ctra. de Toledo, km 6,5',40.39010,-3.68210,[1.689,1.869,1.579,1.729,null,null,null,null,null,9.500],'24h',32,3.7,118,['tienda','cafe','lavado'],false],
    ['28-02390','ALCAMPO','Alcampo Las Rozas','Madrid','Las Rozas','C/ de las Rozas, 4',40.49200,-3.87300,[1.529,1.709,1.429,null,1.129,null,null,null,null,null],'09:00-22:00',46,4.3,733,['tienda','super','aire'],false],
    ['28-08512','VALCARCE','Valcarce A-2 Madrid','Madrid','San Blas','Av. de Zarzuela, 2',40.45990,-3.60980,[1.559,null,1.449,null,1.145,null,0.719,null,null,null],'24h',19,3.8,154,['tienda','cafe','ducha'],false],
    ['28-04210','REPSOL','Repsol Chamberí','Madrid','Madrid','C/ de Bravo Murillo, 152',40.45120,-3.70360,[1.672,1.852,1.552,1.702,null,null,null,null,null,null],'24h',12,4.0,402,['tienda','aire'],true],
    ['28-01993','PLENERGY','Plenergy Méndez Álvaro','Madrid','Madrid','C/ de Méndez Álvaro, 44',40.39620,-3.68790,[1.512,null,1.412,null,null,null,null,null,null,null],'24h',9,4.4,96,['aire'],false],
    ['28-09901','E.LECLERC','E.Leclerc Getafe','Madrid','Getafe','Av. Juan Carlos I, s/n',40.31250,-3.72980,[1.469,1.649,1.375,null,null,0.939,null,null,null,null],'08:00-22:00',5,4.5,840,['super','aire'],true],
    ['28-03110','CARREFOUR','Carrefour Alcobendas','Madrid','Alcobendas','Ctra. de Burgos, km 14,5',40.53180,-3.64310,[1.549,1.729,1.449,null,null,null,null,null,null,null],'09:00-22:00',16,4.2,490,['super','aire'],false],
    /* Zaragoza (6) */
    ['50-02231','PETROPRIX','Petroprix Zaragoza Z-40','Zaragoza','Zaragoza','Av. de la Industria, 6',41.65210,-0.93610,[1.492,null,1.392,null,null,null,null,null,null,null],'24h',17,4.5,276,['aire'],false],
    ['50-01140','REPSOL','Repsol Gran Vía','Zaragoza','Zaragoza','Gran Vía, 29',41.64820,-0.88390,[1.669,1.849,1.549,1.699,null,null,null,null,null,null],'24h',25,4.0,512,['tienda','aire','adblue'],true],
    ['50-03455','BALLENOIL','Ballenoil Vía Hispanidad','Zaragoza','Zaragoza','Vía Hispanidad, 121',41.63210,-0.92570,[1.505,1.685,1.405,null,null,null,null,null,null,null],'24h',7,4.4,198,['aire','aspirador'],false],
    ['50-02788','MOEVE','Moeve Actur','Zaragoza','Zaragoza','Av. de Ranillas, 3',41.66990,-0.89170,[1.659,1.839,1.539,1.689,null,null,null,null,null,null],'24h',13,4.1,321,['tienda','cafe','aire'],false],
    ['50-04120','ALCAMPO','Alcampo Puerto Venecia','Zaragoza','Zaragoza','Av. de las Flores, 2',41.60180,-0.87910,[1.520,1.700,1.420,null,null,null,null,null,null,null],'09:00-22:00',29,4.2,411,['tienda','super','aire'],false],
    ['50-03896','BONÀREA','BonÀrea Zaragoza','Zaragoza','Zaragoza','Pol. Malpica, c/ E, 12',41.61240,-0.89930,[1.545,null,1.435,null,1.119,null,null,null,null,null],'07:00-22:00',22,4.3,142,['tienda','super'],false],
    /* Valencia (5) */
    ['46-01822','REPSOL','Repsol Av. del Puerto','Valencia','Valencia','Av. del Puerto, 219',39.47290,-0.35240,[1.661,1.841,1.541,1.691,null,null,null,null,null,null],'24h',18,4.0,380,['tienda','cafe','aire'],false],
    ['46-02940','BALLENOIL','Ballenoil Vara de Quart','Valencia','Valencia','C/ de la Vara de Quart, 70',39.44560,-0.40520,[1.489,1.669,1.389,null,null,null,null,null,null,null],'24h',5,4.6,264,['aire','aspirador'],true],
    ['46-03387','MOEVE','Moeve Blasco Ibáñez','Valencia','Valencia','Av. de Blasco Ibáñez, 140',39.48010,-0.35290,[1.652,1.832,1.532,1.682,null,null,null,null,null,null],'24h',26,3.9,190,['tienda','aire'],false],
    ['46-01156','GALP','Galp Avenida del Cid','Valencia','Valencia','Av. del Cid, 100',39.46420,-0.39510,[1.629,1.809,1.519,1.659,null,0.969,null,null,null,null],'06:00-23:00',34,3.8,128,['cafe','aire'],false],
    ['46-04021','CARREFOUR','Carrefour Alfafar','Valencia','Alfafar','C/ Alacant, 14',39.42310,-0.38690,[1.535,1.715,1.435,null,null,null,null,null,null,null],'09:00-22:00',41,4.1,522,['tienda','super','aire'],false],
    /* Sevilla (4) */
    ['41-02033','REPSOL','Repsol Luis Montoto','Sevilla','Sevilla','C/ Luis Montoto, 130',37.38420,-5.97310,[1.658,1.838,1.538,1.688,null,null,null,null,null,null],'24h',15,4.0,300,['tienda','cafe'],false],
    ['41-03710','BALLENOIL','Ballenoil Sevilla Este','Sevilla','Sevilla','Av. de las Ciencias, 3',37.40310,-5.92560,[1.495,null,1.395,null,null,null,null,null,null,null],'24h',10,4.5,175,['aire'],false],
    ['41-01598','MOEVE','Moeve Ronda Urbana Sur','Sevilla','Sevilla','Ronda Urbana Sur, s/n',37.36450,-5.98120,[1.655,1.835,1.535,1.685,null,null,null,null,null,null],'24h',28,3.9,140,['tienda','aire'],false],
    ['41-04288','SHELL','Shell SE-30','Sevilla','Dos Hermanas','Autovía SE-30, km 12',37.33410,-5.96480,[1.679,1.859,1.559,1.709,null,null,null,null,null,null],'24h',38,3.7,88,['tienda','cafe','lavado'],false],
    /* Barcelona (3) */
    ['08-02911','REPSOL','Repsol Diagonal Mar','Barcelona','Barcelona','Av. Diagonal, 208',41.40610,2.21640,[1.685,1.865,1.565,1.715,null,null,null,1.675,null,null],'24h',16,4.0,480,['tienda','cafe','aire','adblue'],false],
    ['08-04560','PETROPRIX','Petroprix Sant Andreu','Barcelona','Barcelona','C/ de Sant Adrià, 60',41.43710,2.20310,[1.505,null,1.405,null,null,null,null,null,null,null],'24h',4,4.5,210,['aire'],true],
    ['08-01777','BP','BP Ronda Litoral','Barcelona','Barcelona','Ronda Litoral, 21',41.36290,2.15180,[1.705,1.885,1.585,1.735,null,null,0.769,null,null,null],'24h',23,3.8,355,['tienda','cafe','lavado'],false],
    /* Málaga (1) */
    ['29-01840','BALLENOIL','Ballenoil Málaga Norte','Málaga','Málaga','Av. de Andalucía, 82',36.71850,-4.44200,[1.509,1.689,1.409,null,null,null,null,null,null,null],'24h',9,4.5,310,['aire'],false],
  ];

  const STATIONS = RAW.map((r, i) => {
    const [id, brand, name, city, area, address, lat, lng, p, schedule, updatedMin, rating, reviews, services, fav] = r;
    const province = (PROVINCES.find(x => x.id === id.slice(0, 2)) || {}).name || '';
    const prices = {};
    FUELS.forEach((f, idx) => { prices[f.id] = p[idx] ?? null; });
    return {
      id, brand, name, city, area, province, provId: id.slice(0, 2),
      address, lat, lng, schedule, updatedMin, rating, reviews, services, fav,
      prices, index: i,
    };
  });

  /* --- Geografía y formato --- */
  const R = 6371;
  function haversine(lat1, lon1, lat2, lon2) {
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  const kmFromUser = (st) => haversine(USER.lat, USER.lng, st.lat, st.lng);
  const driveMin = (km) => Math.max(2, Math.round(km * 2.2 + 1));

  const nf3 = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const nf2 = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const eur = (v) => v == null ? '—' : nf3.format(v) + ' €';
  const eur2 = (v) => v == null ? '—' : nf2.format(v) + ' €';
  const fmtL = (v) => v == null ? '—' : nf3.format(v) + ' €/L';
  const cents = (v) => v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v * 100).toFixed(1).replace('.', ',') + ' ¢';
  const pct = (v) => (v > 0 ? '+' : '') + v.toFixed(1).replace('.', ',') + ' %';
  const dist = (km) => km < 1 ? Math.round(km * 1000) + ' m' : nf2.format(km) + ' km';
  const since = (min) => min < 2 ? 'ahora mismo' : min < 60 ? `hace ${min} min` : min < 1440 ? `hace ${Math.round(min / 60)} h` : `hace ${Math.round(min / 1440)} d`;

  const pad = (n) => String(n).padStart(2, '0');
  const ddmmyyyy = (d) => `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
  const ddsmm = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
  const dayName = (d) => ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][d.getDay()];

  /* --- Precios con soporte de grupos y descuentos --- */
  function resolveFuelKey(st, fuelFilter) {
    if (!st) return null;
    if (!fuelFilter) {
      for (const f of FUELS) if (st.prices[f.id] != null) return f.id;
      return null;
    }
    if (FUEL_GROUPS[fuelFilter]) {
      for (const k of FUEL_GROUPS[fuelFilter]) if (st.prices[k] != null) return k;
      return null;
    }
    return st.prices[fuelFilter] != null ? fuelFilter : null;
  }

  function finalPrice(st, fuelFilter) {
    const k = resolveFuelKey(st, fuelFilter);
    if (!k) return null;
    const base = st.prices[k];
    if (base == null) return null;
    const d = brandMeta(st.brand).discount || 0;
    return Math.max(0.1, Math.round((base - d / 100) * 1000) / 1000);
  }

  function rawPrice(st, fuelFilter) {
    const k = resolveFuelKey(st, fuelFilter);
    return k ? st.prices[k] : null;
  }

  function stationFuels(st) {
    return FUELS.filter(f => st.prices[f.id] != null);
  }

  /* --- Series históricas deterministas (con huecos y punto hoy en vivo) --- */
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function seriesWithMeta(st, fuelFilter, days = 14) {
    const k = resolveFuelKey(st, fuelFilter) || 'Gasóleo A';
    const price = finalPrice(st, k);
    if (price == null) return { points: [], totalDays: days, validDays: 0, missingDays: 0, fuelUsed: k };
    const rnd = mulberry32(hashStr(st.id + '|' + k));
    const drift = (rnd() - 0.42) * 0.012;
    const vol = 0.0018 + rnd() * 0.0024;
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const points = [];
    let missingDays = 0;
    for (let i = 0; i < days; i++) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      /* Simular huecos realistas (histfail_) en ~1 de cada 15 días pasados si la estación es > index 3 */
      const isGap = i > 0 && i < days - 1 && (st.index % 3 === 1) && (rnd() < 0.08);
      if (isGap) { missingDays++; continue; }
      const t = i / Math.max(1, days - 1);
      const weekend = [0, 6].includes(d.getDay()) ? 1 : 0;
      const wave = Math.sin(t * Math.PI * 2.2 + st.index) * 0.0045;
      let v = price - drift * t + (rnd() - 0.5) * vol * 2 + wave + weekend * vol * 0.7;
      v = Math.max(0.2, Math.round(v * 1000) / 1000);
      points.push({ date: ddmmyyyy(d), dow: d.getDay(), price: v });
    }
    const pts = points.reverse();
    if (pts.length) {
      pts[pts.length - 1].price = price;
      pts[pts.length - 1].live = true;
    }
    return { points: pts, totalDays: days, validDays: pts.length, missingDays, fuelUsed: k };
  }

  function series(st, fuelFilter, days = 14) {
    return seriesWithMeta(st, fuelFilter, days).points;
  }

  function seriesStats(s) {
    if (!s || !s.length) return null;
    const vals = s.map(x => x.price);
    const min = Math.min(...vals), max = Math.max(...vals);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const first = vals[0], last = vals[vals.length - 1];
    return {
      min, max, avg, first, last,
      minDate: s[vals.indexOf(min)].date,
      maxDate: s[vals.indexOf(max)].date,
      diff: last - first,
      diffPct: first ? ((last - first) / first) * 100 : 0,
      days: s.length,
    };
  }

  /* Ventana de compra (percentil del precio actual en últimos 30d — mimov 3.3) */
  function buyingWindow(st, fuelFilter) {
    const s = series(st, fuelFilter, 30);
    if (s.length < 5) return { state: 'normal', label: '', pct: 50 };
    const cur = s[s.length - 1].price;
    const sorted = s.map(x => x.price).sort((a, b) => a - b);
    const p25 = percentile(sorted, 0.25);
    const p80 = percentile(sorted, 0.80);
    if (cur <= p25) return { state: 'buy', label: '🟢 Ahora', hint: 'En el 25% más barato de los últimos 30 días' };
    if (cur >= p80) return { state: 'wait', label: '⏳ Espera', hint: 'En el 20% más caro de los últimos 30 días' };
    return { state: 'normal', label: '', hint: 'En rango habitual' };
  }

  /* --- Ordenación, percentiles y filtros --- */
  const byKey = {
    price:    (st, f) => finalPrice(st, f) ?? Infinity,
    distance: (st) => kmFromUser(st),
    brand:    (st) => st.brand,
    locality: (st) => st.city,
    address:  (st) => st.address,
    updated:  (st) => st.updatedMin,
    rating:   (st) => -st.rating,
    saving:   (st) => -(brandMeta(st.brand).discount || 0),
  };

  function sortStations(list, key = 'price', dir = 'asc', fuel = 'Gasóleo A') {
    const get = byKey[key] || byKey.price;
    const cmp = (a, b) => {
      const va = get(a, fuel), vb = get(b, fuel);
      if (typeof va === 'string') return dir === 'asc' ? va.localeCompare(vb, 'es') : vb.localeCompare(va, 'es');
      return dir === 'asc' ? va - vb : vb - va;
    };
    return list.slice().sort((a, b) => cmp(a, b) || a.name.localeCompare(b.name, 'es'));
  }

  function pricesOf(list, fuel) { return list.map(s => finalPrice(s, fuel)).filter(v => v != null); }
  function percentile(sorted, p) {
    if (!sorted.length) return null;
    const i = (sorted.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
  }
  function stats(list, fuel = 'Gasóleo A') {
    const v = pricesOf(list, fuel).sort((a, b) => a - b);
    if (!v.length) return null;
    const p25 = percentile(v, 0.25), p75 = percentile(v, 0.75);
    const avg = v.reduce((a, b) => a + b, 0) / v.length;
    return {
      count: list.length, fuelsCount: v.length,
      min: v[0], max: v[v.length - 1], avg,
      median: percentile(v, 0.5), p25, p75, lo: p25, hi: p75,
      spread: v[v.length - 1] - v[0],
    };
  }
  const level = (v, lo, hi) => v == null ? 'hi' : v <= lo ? 'lo' : v <= hi ? 'mid' : 'hi';

  const brandsOf = (list) => [...new Set(list.map(s => s.brand))].sort((a, b) => a.localeCompare(b, 'es'));

  function filterStations(list, f = {}) {
    let out = list.slice();
    if (f.province) out = out.filter(s => s.province === f.province);
    if (f.locality) out = out.filter(s => s.city === f.locality);
    if (f.fuel) out = out.filter(s => finalPrice(s, f.fuel) != null);
    if (f.brands && f.brands.length) out = out.filter(s => f.brands.includes(s.brand));
    if (f.maxKm) out = out.filter(s => kmFromUser(s) <= f.maxKm);
    if (f.favoritesOnly) out = out.filter(s => s.fav);
    if (f.cheapOnly) out = out.filter(s => (brandMeta(s.brand).discount || 0) > 0);
    if (f.q) {
      const q = f.q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      out = out.filter(s => [s.name, s.brand, s.city, s.address, s.area].join(' ')
        .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q));
    }
    return out;
  }

  /* --- Ruta / Trayecto inteligente (musespark P6 + bigpickle 10 + mimov 3.2) --- */
  const ROUTE_DEFAULT = {
    origin: 'Madrid',
    destination: 'Valencia',
    distanceKm: 355,
    stops: [
      { id: 'r1', km: 28,  brand: 'BALLENOIL', name: 'Ballenoil Rivas A-3',       detourKm: 0.6, detourMin: 2, g95: 1.495, diesel: 1.395 },
      { id: 'r2', km: 82,  brand: 'REPSOL',    name: 'Repsol Tarancón A-3',       detourKm: 0.2, detourMin: 1, g95: 1.669, diesel: 1.549 },
      { id: 'r3', km: 142, brand: 'PLENERGY',  name: 'Plenergy Honrubia',         detourKm: 1.8, detourMin: 4, g95: 1.482, diesel: 1.385 },
      { id: 'r4', km: 215, brand: 'MOEVE',     name: 'Moeve Motilla del Palancar',detourKm: 0.4, detourMin: 1, g95: 1.645, diesel: 1.525 },
      { id: 'r5', km: 274, brand: 'PETROPRIX', name: 'Petroprix Requena',         detourKm: 2.1, detourMin: 5, g95: 1.479, diesel: 1.379 },
      { id: 'r6', km: 338, brand: 'SHELL',     name: 'Shell Cheste A-3',          detourKm: 0.5, detourMin: 2, g95: 1.675, diesel: 1.555 },
    ],
  };

  /* --- Prompts por defecto (hasta 5 editables) --- */
  const DEFAULT_PROMPTS = [
    '¿Dónde reposto más barato cerca?',
    '¿Sube o baja el diésel en 60 días?',
    'Compárame Repsol y Ballenoil',
    '¿Me compensa el desvío?',
    'Resumen de precios de mi provincia',
  ];

  /* --- Logs y caché iniciales realistas --- */
  const API_LOG = [
    { time: '16/10/26 14:32:08', method: 'GET ListadoProvincias', status: '200', ms: '182 ms' },
    { time: '16/10/26 14:32:09', method: 'GET FiltroProvincia/28 (Madrid)', status: '200', ms: '1284 ms' },
    { time: '16/10/26 14:32:11', method: 'GET Histórico 14-10-2026', status: '200', ms: '642 ms' },
    { time: '16/10/26 14:32:12', method: 'GET Histórico 15-10-2026', status: '200', ms: '588 ms' },
    { time: '16/10/26 14:35:40', method: 'GET Histórico 12-10-2026', status: '503', ms: '4120 ms' },
  ];

  const PUSH_LOG = [
    { time: '16/10/26 09:12:44', text: '🔄 checkPrices: 4 favoritas, 1 provincia' },
    { time: '16/10/26 09:12:47', text: '📉 Ballenoil Las Tablas: 1,399 € (bajó 2,1 ¢ en 3 días)' },
    { time: '16/10/26 09:12:47', text: '🔔 Notificación enviada (bajada)' },
    { time: '16/10/26 08:02:10', text: '🔄 checkPrices: sin cambios' },
  ];

  function buildInitialCache() {
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const hist = {};
    ['Madrid', 'Zaragoza', 'Valencia'].forEach((prov, pi) => {
      const pId = PROVINCES.find(x => x.name === prov)?.id || '28';
      const count = STATIONS.filter(s => s.province === prov).length;
      const dates = [];
      for (let i = 0; i < (pi === 0 ? 14 : 7); i++) {
        const d = new Date(today); d.setDate(d.getDate() - i);
        const ds = ddmmyyyy(d);
        const fail = i === 3 && pi === 0;
        dates.push({
          date: ds,
          stations: fail ? 0 : count,
          bytes: fail ? 128 : count * 680 + (i * 19),
          fail,
          reason: fail ? '200 vacía / sin publicación' : '',
        });
      }
      hist[prov] = { provId: pId, dates };
    });
    return {
      live: [
        { key: 'provinces_list', label: 'Lista de provincias (52)', bytes: 3200, ttlDays: 7, expiresIn: '6 d 18 h' },
        { key: 'prov_Madrid', label: 'Madrid (13 estaciones)', bytes: 18420, ttlHours: 12, expiresIn: '11 h 42 min' },
        { key: 'prov_Zaragoza', label: 'Zaragoza (6 estaciones)', bytes: 8640, ttlHours: 12, expiresIn: '9 h 15 min' },
      ],
      hist,
    };
  }

  const favorites = () => STATIONS.filter(s => s.fav);

  return {
    USER_DEFAULT, USER,
    HISTORY_DAYS_OPTIONS, HISTORY_DAYS_DEFAULT, HISTORY_POPUP_DEFAULT, HISTORY_RETENTION_DAYS,
    FUEL_GROUPS, FUELS, FUEL_FILTER_OPTIONS, PROVINCES,
    DEFAULT_BRANDS, BRANDS, brandMeta, STATIONS,
    ROUTE_DEFAULT, DEFAULT_PROMPTS, API_LOG, PUSH_LOG, buildInitialCache,
    resolveFuelKey, finalPrice, rawPrice, stationFuels,
    seriesWithMeta, series, seriesStats, buyingWindow,
    sortStations, stats, percentile, level, brandsOf, filterStations, favorites,
    kmFromUser, driveMin, haversine,
    eur, eur2, fmtL, cents, pct, dist, since,
    ddmmyyyy, ddsmm, dayName, pad,
  };
})();
