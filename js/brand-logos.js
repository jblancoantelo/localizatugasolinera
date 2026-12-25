// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

// Logos locales de las principales marcas de gasolineras españolas (top 40
// por número de estaciones de la API del Ministerio). Los ficheros viven en
// icons/brands/ y los precachea el Service Worker (scripts/sync-sw-assets.mjs).
// Uso informativo: los logos son marcas registradas de sus titulares; las
// fuentes y licencias están en icons/brands/SOURCES.md y docs/legal/marca.md.
//
// `ratio` es el ancho/alto del logo original y sirve para que la chapa del
// marcador y de la tabla se ajuste al logo en lugar de encajonarlo en un
// cuadrado. `dark` pinta la chapa oscura (logos con letras blancas, como
// Farruco, que sobre blanco serían invisibles).

const BRAND_LOGOS = {
  agla: { file: 'agla.svg', ratio: 2.73 },
  agropal: { file: 'agropal.png', ratio: 1.88 },
  alcampo: { file: 'alcampo.png', ratio: 2.63 },
  asc: { file: 'asc.svg', ratio: 3.36 },
  autonetoil: { file: 'autonetoil.svg', ratio: 1 },
  avia: { file: 'avia.svg', ratio: 1.42 },
  ballenoil: { file: 'ballenoil.png', ratio: 0.86 },
  beroil: { file: 'beroil.png', ratio: 3.16 },
  bonarea: { file: 'bonarea.png', ratio: 2.68 },
  bp: { file: 'bp.svg', ratio: 0.63 },
  campsa: { file: 'campsa.jpg', ratio: 1.72 },
  carbugal: { file: 'carbugal.png', ratio: 2.35 },
  carrefour: { file: 'carrefour.svg', ratio: 1.52 },
  cepsa: { file: 'cepsa.svg', ratio: 3.67 },
  disa: { file: 'disa.svg', ratio: 2.2 },
  easygas: { file: 'easygas.png', ratio: 5.29 },
  eni: { file: 'eni.svg', ratio: 1.83 },
  eroski: { file: 'eroski.svg', ratio: 4 },
  esclatoil: { file: 'esclatoil.svg', ratio: 3.22 },
  familyenergy: { file: 'familyenergy.png', ratio: 5.37 },
  farruco: { file: 'farruco.png', ratio: 5.14, dark: true },
  galp: { file: 'galp.svg', ratio: 2.02 },
  gasexpress: { file: 'gasexpress.svg', ratio: 2.71 },
  ham: { file: 'ham.png', ratio: 1.01 },
  iberdoex: { file: 'iberdoex.svg', ratio: 4.28 },
  meroil: { file: 'meroil.png', ratio: 2.61 },
  moeve: { file: 'moeve.svg', ratio: 5.45 },
  molgas: { file: 'molgas.webp', ratio: 2.38 },
  naturgy: { file: 'naturgy.svg', ratio: 4.11 },
  nieves: { file: 'nieves.svg', ratio: 2.56 },
  pcan: { file: 'pcan.jpg', ratio: 4.12 },
  petrocash: { file: 'petrocash.webp', ratio: 1 },
  petromiralles: { file: 'petromiralles.png', ratio: 5.71 },
  petronor: { file: 'petronor.png', ratio: 6.32 },
  petroprix: { file: 'petroprix.png', ratio: 4.64 },
  plenergy: { file: 'plenergy.png', ratio: 4.98 },
  q8: { file: 'q8.svg', ratio: 2.22 },
  repsol: { file: 'repsol.svg', ratio: 4 },
  shell: { file: 'shell.svg', ratio: 2.52 },
  tamoil: { file: 'tamoil.svg', ratio: 1.65 },
  valcarce: { file: 'valcarce.png', ratio: 1.42 }
};

// Alias normalizados (minúsculas, sin tildes, solo a-z0-9 y espacios) que
// aparecen en el rótulo de la API. Se comparan por palabra completa para que
// «BP NASSICA 365» o «E.S. HAM» encuentren su marca sin falsos positivos
// («LA HAMBRE» no es HAM). Petrocat y GM Oil no tienen logo en el top y caen
// al surtidor de respaldo.
const BRAND_ALIASES = {
  agla: ['agla'],
  agropal: ['agropal'],
  alcampo: ['alcampo'],
  asc: ['asc', 'asc carburantes'],
  autonetoil: ['autonetoil'],
  avia: ['avia'],
  ballenoil: ['ballenoil'],
  beroil: ['beroil', 'ber oil'],
  bonarea: ['bonarea', 'bon area'],
  bp: ['bp'],
  campsa: ['campsa'],
  carbugal: ['carbugal'],
  carrefour: ['carrefour'],
  cepsa: ['cepsa'],
  disa: ['disa'],
  easygas: ['easygas', 'easy gas'],
  eni: ['eni'],
  eroski: ['eroski'],
  esclatoil: ['esclatoil', 'esclat oil'],
  familyenergy: ['family energy', 'familyenergy'],
  farruco: ['farruco'],
  galp: ['galp'],
  gasexpress: ['gasexpress', 'gas express'],
  ham: ['ham'],
  iberdoex: ['iberdoex', 'iber doex'],
  meroil: ['meroil'],
  moeve: ['moeve'],
  molgas: ['molgas'],
  naturgy: ['naturgy'],
  nieves: ['nieves'],
  pcan: ['pcan'],
  petrocash: ['petrocash'],
  petromiralles: ['petromiralles'],
  petronor: ['petronor'],
  petroprix: ['petroprix'],
  plenergy: ['plenergy'],
  q8: ['q8'],
  repsol: ['repsol'],
  shell: ['shell'],
  tamoil: ['tamoil'],
  valcarce: ['valcarce']
};

const BRAND_BADGE_MAX_RATIO = 2.6;
const BRAND_BADGE_MIN_RATIO = 0.85;

// Devuelve el slug del logo que corresponde a un rótulo, o null si la marca
// no está entre las que tienen logo local.
function brandLogoSlug(rotulo) {
  const tokens = normalizeStr(rotulo).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  if (!tokens.length) return null;
  const joined = ' ' + tokens.join(' ') + ' ';
  for (const slug of Object.keys(BRAND_ALIASES)) {
    if (!BRAND_LOGOS[slug]) continue;
    for (const alias of BRAND_ALIASES[slug]) {
      if (joined.includes(' ' + alias + ' ')) return slug;
    }
  }
  return null;
}

// Tamaño en píxeles de la chapa (logo o surtidor de respaldo). El alto es el
// solicitado; el ancho crece con el logo hasta un límite para no tapar el mapa.
function brandBadgeDims(rotulo, heightPx) {
  const slug = brandLogoSlug(rotulo);
  if (!slug) return { w: heightPx, h: heightPx };
  const raw = BRAND_LOGOS[slug].ratio || 1;
  const ratio = Math.max(BRAND_BADGE_MIN_RATIO, Math.min(BRAND_BADGE_MAX_RATIO, raw));
  return { w: Math.max(heightPx, Math.round(heightPx * ratio)), h: heightPx };
}

// SVG de la chapa de estación: si la marca tiene logo, lo muestra dentro de la
// misma chapa blanca con el borde del semáforo de precio (y la estrella de
// favorita si toca); si no, devuelve el surtidor de `fuelPumpSvg()` como
// respaldo. Va siempre con la clase `fuel-pump` para reutilizar su CSS.
function brandBadgeHtml(rotulo, colorClass, heightPx, isFav) {
  const slug = brandLogoSlug(rotulo);
  if (!slug) return fuelPumpSvg(colorClass, heightPx, isFav);
  const info = BRAND_LOGOS[slug];
  const hex = { g: '#2e7d32', o: '#f57c00', r: '#b71c1c' }[colorClass] || '#999';
  const dims = brandBadgeDims(rotulo, heightPx);
  const vbW = 24 * Math.max(BRAND_BADGE_MIN_RATIO, Math.min(BRAND_BADGE_MAX_RATIO, info.ratio || 1));
  const fill = info.dark ? '#1f2933' : '#fff';
  const star = isFav ? fuelFavStarSvg(vbW - 24) : '';
  return '<svg class="fuel-pump brand-badge" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vbW.toFixed(2) + ' 24" width="' + dims.w + '" height="' + dims.h + '" overflow="visible" aria-hidden="true" focusable="false">' +
    '<rect x="1.2" y="1.2" width="' + (vbW - 2.4).toFixed(2) + '" height="21.6" rx="5" fill="' + fill + '" stroke="' + hex + '" stroke-width="2.4"/>' +
    '<image href="icons/brands/' + info.file + '" x="3.6" y="3.6" width="' + (vbW - 7.2).toFixed(2) + '" height="16.8" preserveAspectRatio="xMidYMid meet"/>' +
    star +
    '</svg>';
}

// Cabecera de marca de la ficha y del popup: estrella de favorita + chapa con
// logo (o surtidor) + rótulo escapado. Compartida por table.js y controls.js.
function detailBrandHtml(d, isFav) {
  const p = getSelectedFuelPrice(d);
  const colorClass = p !== null ? fuelColor(p) : '';
  const badge = brandBadgeHtml(d.Rótulo, colorClass, 20);
  return '<span class="fav-btn' + (isFav ? ' on' : '') + '" data-id="' + escapeHtml(d.IDEESS) + '">' + (isFav ? '★' : '☆') + '</span> ' +
    badge + ' ' + escapeHtml(d.Rótulo || '');
}

// Bloque Información compartido por la ficha de la tabla y el popup del mapa:
// misma cabecera (estrella + marca + Cómo llegar), horario (debajo del título,
// con los días en negrita), dirección y combustibles. Con `detail` añade los
// ids históricos de la ficha (#detailBrand, #detailRoute, #detailAddr,
// #detailHorario y #detailFuels) para que controls.js/api.js los actualicen.
function stationInfoHtml(d, isFav, detail) {
  const route = stationRouteUrl(d.Latitud, d['Longitud (WGS84)']);
  const routeHtml = route
    ? `<a class="station-route"${detail ? ' id="detailRoute"' : ''} href="${route}" target="_blank" rel="noopener noreferrer">🧭 Cómo llegar</a>`
    : '';
  const addr = [d.Dirección, d.Localidad, d.Provincia].filter(Boolean).map(escapeHtml).join(', ');
  const fuels = allFuelsHtml(d);
  return `<div class="station-head">
    <strong class="station-title"${detail ? ' id="detailBrand"' : ''}>${detailBrandHtml(d, isFav)}</strong>
    ${routeHtml}
  </div>
  <div class="station-horario"${detail ? ' id="detailHorario"' : ''}>${formatHorarioHtml(d.Horario)}</div>
  <div class="station-addr"${detail ? ' id="detailAddr"' : ''}>${addr}</div>
  ${fuels.length ? `<div class="station-fuels"${detail ? ' id="detailFuels"' : ''}>${fuels.join('')}</div>` : ''}`;
}
