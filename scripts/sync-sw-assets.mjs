// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

// Genera la lista ASSETS del Service Worker a partir de los ficheros que el
// index.html y el manifest.json referencian realmente, para que no se
// desincronice al añadir un script o un icono nuevo (paso en el que se colaron
// los ficheros ausentes).
//
// Uso:  node scripts/sync-sw-assets.mjs [--check]
//   --check  solo verifica, no escribe (devuelve 1 si hay diferencias)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'fs';

const START = '// assets:start';
const END = '// assets:end';
const IGNORED = new Set(['/', '#']);
const EXTRA = ['index.html', 'offline.html', 'manifest.json', 'CHANGELOG.md'];
// Los logos de marca no se referencian en index.html: los elige js/brand-logos.js
// en tiempo de ejecución (según el rótulo de cada estación), así que se añaden
// todos los ficheros de icons/brands/ menos las notas (.md).
const BRAND_DIR = 'icons/brands';
const BRAND_FILE = /\.(svg|png|jpe?g|webp)$/i;

function collectAssets() {
  const found = new Set(EXTRA);
  // El manifest se lee aparte porque declara iconos que index.html no
  // referencia (icon-512.svg), y sin ellos la instalación offline se queda sin
  // el icono grande que declara el propio manifest.
  const html = [readFileSync('index.html', 'utf8'), readFileSync('manifest.json', 'utf8')].join('\n');
  // `src="…"` en el HTML y `"src": "…"` en el JSON del manifest (la clave va
  // entre comillas, así que el separador es `":` y no `=`).
  const re = /"?\b(?:src|href)"?\s*[=:]\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const ref = m[1].trim();
    if (!ref || IGNORED.has(ref)) continue;
    if (/^(https?:)?\/\//i.test(ref) || /^(data|mailto|tel|blob|javascript):/i.test(ref)) continue;
    // Solo ficheros reales del repo: css, js, manifest, offline e iconos.
    if (!/^(css|js|icons)\//.test(ref) && !/^(index|offline)\.html$/.test(ref) && !/^manifest\.json$/.test(ref)) continue;
    found.add(ref.split('?')[0].split('#')[0]);
  }
  if (existsSync(BRAND_DIR)) {
    for (const f of readdirSync(BRAND_DIR)) {
      if (BRAND_FILE.test(f)) found.add(BRAND_DIR + '/' + f);
    }
  }
  // Orden estable y predecible: primero index/offline, luego css, luego js.
  const rank = p => (/^index\.html$/.test(p) ? 0 : /^offline\.html$/.test(p) ? 1 : /^manifest\.json$/.test(p) ? 2
    : /^css\//.test(p) ? 3 : /^js\//.test(p) ? 4 : 5);
  return [...found].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

function renderBlock(assets) {
  const body = assets.map(a => "  BASE + '" + a + "'").join(',\n');
  return START + ' (generado por scripts/sync-sw-assets.mjs — no editar a mano)\n'
    + 'const ASSETS = [\n' + body + '\n];\n' + END;
}

export function syncAssets({ check = false } = {}) {
  const sw = readFileSync('sw.js', 'utf8');
  const assets = collectAssets();
  const start = sw.indexOf(START);
  const end = sw.indexOf(END);
  if (start < 0 || end < 0) {
    console.error('ERROR: no se encuentra el bloque ' + START + ' … ' + END + ' en sw.js');
    process.exit(1);
  }
  const before = sw.slice(start, end + END.length);
  const after = renderBlock(assets);
  // La comparación ignora el fin de línea: en Windows el checkout de Git deja
  // CRLF y renderBlock genera LF, así que `--check` fallaba siempre y cada
  // sincronización reescribía el bloque mezclando CRLF y LF en el fichero.
  const norm = s => s.replace(/\r\n/g, '\n');
  const changed = norm(before) !== norm(after);

  if (changed && check) {
    console.error('ERROR: la lista ASSETS de sw.js no coincide con index.html/manifest.json/icons/brands. Ejecuta: node scripts/sync-sw-assets.mjs');
    process.exit(1);
  }
  if (changed) {
    // Se escribe con el mismo fin de línea que ya usa el fichero.
    const eol = sw.includes('\r\n') ? '\r\n' : '\n';
    const block = eol === '\n' ? after : after.replace(/\n/g, eol);
    writeFileSync('sw.js', sw.slice(0, start) + block + sw.slice(end + END.length));
  }

  // Todo lo que el SW importa con importScripts tiene que estar precacheado,
  // o el SW arranca sin esas funciones (es lo que pasaba con js/ai-chat.js).
  // Se comprueba siempre, no solo cuando se regenera la lista.
  const imports = [...sw.matchAll(/importScripts\(([^)]*)\)/g)]
    .flatMap(x => (x[1].match(/'([^']+)'/g) || []).map(s => s.slice(1, -1)));
  const missing = imports.filter(f => !assets.includes(f));
  if (missing.length) {
    console.error('ERROR: importScripts referencia ficheros que no están en ASSETS: ' + missing.join(', '));
    process.exit(1);
  }
  return { changed, count: assets.length, added: changed ? assets.filter(a => !before.includes(a)) : [] };
}

if (process.argv[1] && process.argv[1].endsWith('sync-sw-assets.mjs')) {
  const r = syncAssets({ check: process.argv.includes('--check') });
  console.log(r.changed
    ? 'ASSETS de sw.js sincronizados con index.html/manifest.json/icons/brands (' + r.count + ' ficheros' + (r.added && r.added.length ? ', nuevos: ' + r.added.join(', ') : '') + ')'
    : 'ASSETS de sw.js ya sincronizados (' + r.count + ' ficheros)');
}