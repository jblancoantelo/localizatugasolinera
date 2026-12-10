// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

/**
 * Comprueba que la documentación no se ha desincronizado del código.
 *
 * La documentación está partida en AGENTS.md (núcleo) + docs/dev/*.md (detalle).
 * Sin esta red, un refactor renombra `dbGetMany()` y los documentos siguen
 * citándolo durante meses. Se valida:
 *
 *   1. Símbolos   → constantes, funciones y claves `gasolineras_*` documentadas
 *                   que ya no existen en el código.
 *   2. Rutas      → ficheros citados que no existen.
 *   3. Enlaces    → enlaces relativos entre .md rotos.
 *   4. Comandos   → `npm run <script>` que no está en package.json.
 *   5. Cifras     → valores declarados (días de histórico, TTL, rings, tarjetas
 *                   de Config, paneles de IA…) que no cuadran con el código.
 *
 * Uso: `node scripts/check-docs.mjs` (sale con 1 si algo no cuadra).
 * También se ejecuta desde la suite: sección 17 "Build" de full_test.mjs.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(__dirname, '..');

const CODE_DIRS = ['js', 'scripts', 'workers'];
const CODE_FILES = [
  'sw.js', 'index.html', 'css/styles.css', 'manifest.json', 'package.json',
  'check-syntax.mjs', 'docs/test/full_test.mjs',
];
const SKIP_DIRS = new Set(['node_modules', '.git', 'prototipos_opencode_deepseekv4.1flashfree', 'prototipo_finalistas_google']);

/** Símbolos citados a propósito que NO pueden existir en el código. */
const ALLOWED_SYMBOLS = {
  'dbClear': 'documentado como eliminado; no debe volver',
  'window.API_LOG_RING': 'anti-ejemplo: por eso el log no se restaura',
  'tabMap': 'ejemplo del camelCase antiguo que rompía validate.mjs',
  '_x_': 'ejemplo de sintaxis Markdown',
  'ISC': 'identificador de licencia de npm, no del proyecto',
};

/** Rutas que se citan como eliminadas o como ejemplo. */
const ALLOWED_PATHS = {
  'docs/mejoras-petrol.md': 'documentado como absorbido por el CHANGELOG',
};

/** Prefijos aceptados aunque la clave exacta se construya en tiempo de ejecución. */
const ALLOWED_PREFIXES = ['gasolineras_ai_chat_'];

const CONST_RE = /^[A-Z][A-Z0-9_]{2,}$/;
const FN_RE = /^[a-z][A-Za-z0-9]*\(\)$/;
const KEY_RE = /^gasolineras_[a-z0-9_]+$/;
const EXT_RE = /\.(?:md|js|mjs|cjs|json|html|css|png|svg|toml|yml)$/;

const isPlaceholder = s => /[<>…*]|\s/.test(s);
const read = (root, file) => fs.readFileSync(path.join(root, file), 'utf8');

/** Índice de todos los ficheros del repo, para resolver nombres sueltos. */
function fileIndex(root) {
  const out = new Set();
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else out.add(path.relative(root, full).replace(/\\/g, '/'));
    }
  };
  walk(root);
  return out;
}

function codeCorpus(root) {
  const files = CODE_FILES.slice();
  for (const dir of CODE_DIRS) {
    if (!fs.existsSync(path.join(root, dir))) continue;
    for (const f of fs.readdirSync(path.join(root, dir))) {
      if (/\.(?:js|mjs|cjs|json)$/.test(f)) files.push(`${dir}/${f}`);
    }
  }
  return files.filter(f => fs.existsSync(path.join(root, f))).map(f => read(root, f)).join('\n');
}

function docFiles(root) {
  const devDir = path.join(root, 'docs/dev');
  const dev = fs.existsSync(devDir)
    ? fs.readdirSync(devDir).filter(f => f.endsWith('.md')).map(f => `docs/dev/${f}`)
    : [];
  return ['AGENTS.md', ...dev];
}

/** Resuelve una ruta citada: exacta desde la raíz, relativa al doc, o por basename. */
function resolvePath(root, index, fromDoc, span) {
  const clean = span.replace(/^\.\//, '');

  // Directorio: basta con que exista algún fichero dentro
  if (clean.endsWith('/')) {
    const dir = clean.replace(/\/$/, '');
    for (const f of index) if (f.startsWith(dir + '/')) return true;
    return false;
  }

  if (index.has(clean)) return true;
  if (clean.startsWith('../')) {
    const rel = path.relative(root, path.resolve(root, path.dirname(fromDoc), clean)).replace(/\\/g, '/');
    return index.has(rel);
  }
  const base = path.basename(clean);
  for (const f of index) if (path.basename(f) === base) return true;
  return false;
}

/** 5. Cifras: el valor sale del código y se exige que el documento lo repita. */
function facts(root) {
  const state = read(root, 'js/state.js');
  const ai = read(root, 'js/ai-chat.js');
  const hist = read(root, 'js/history.js');
  const map = read(root, 'js/map.js');
  const api = read(root, 'js/api.js');
  const push = read(root, 'js/push-notifications.js');
  const html = read(root, 'index.html');
  const manifest = JSON.parse(read(root, 'manifest.json'));

  const num = (text, re) => {
    const m = text.match(re);
    return m ? Number(m[1]) : null;
  };
  const count = (text, re) => (text.match(re) || []).length;

  const days = (state.match(/HISTORY_DAYS_OPTIONS\s*=\s*\[([^\]]+)\]/)?.[1] || '')
    .match(/\d+/g)?.map(Number) || [];
  const retention = days[days.length - 1];
  const chunk = num(hist, /const CHUNK = (\d+)/);
  const ring = num(api, /createRingLog\((\d+)/);
  const cards = count(html, /class="config-card\b/g);
  const panels = count(html, /class="ia-provider-panel\b/g);
  const icons = manifest.icons.length;
  const vistas = count(map, /^ {2}\w+: \{/gm);
  const maxChat = num(ai, /AI_CHAT_HISTORY_MAX = (\d+)/);

  return [
    { doc: 'docs/dev/historico-cache.md', label: 'días de retención', expect: `${retention} días` },
    { doc: 'docs/dev/chat-ia.md', label: 'TTL del catálogo de modelos', expect: 'TTL 24 h' },
    { doc: 'docs/dev/storage-db.md', label: 'tamaño de los rings', expect: `(max ${ring})` },
    { doc: 'docs/dev/storage-db.md', label: 'nº de tarjetas de Config', expect: `${cards}. Actualización de la app` },
    { doc: 'docs/dev/chat-ia.md', label: 'nº de paneles de IA', expect: `los ${panels} paneles` },
    { doc: 'docs/dev/build-assets.md', label: 'nº de iconos del manifest', expect: `los ${icons} iconos` },
    { doc: 'docs/dev/arquitectura.md', label: 'nº de vistas del mapa', expect: `${vistas} vistas` },
    { doc: 'docs/dev/historico-cache.md', label: 'peticiones en paralelo', expect: `${chunk} en ${chunk}` },
    { doc: 'docs/dev/chat-ia.md', label: 'mensajes por proveedor', expect: `${maxChat} mensajes` },
    { doc: 'docs/dev/chat-ia.md', label: 'estaciones en el contexto', expect: 'Top 30' },
  ];
}

export function checkDocs(root = DEFAULT_ROOT) {
  const docs = docFiles(root);
  const code = codeCorpus(root);
  const index = fileIndex(root);
  const pkg = JSON.parse(read(root, 'package.json'));
  const errors = [];
  const symbols = new Set();

  for (const file of docs) {
    const lines = read(root, file).split('\n');

    lines.forEach((line, i) => {
      const at = `${file}:${i + 1}`;

      for (const m of line.matchAll(/`([^`\n]+)`/g)) {
        const span = m[1].trim();
        if (span.length < 2 || isPlaceholder(span) || span.startsWith('http') || span.includes('://')) continue;
        if (!/[A-Za-z0-9_]/.test(span)) continue; // `/`, `-`, `**`: sintaxis, no rutas

        // Solo es una ruta si acaba en extensión conocida o en «/» (directorio).
        // Los ids de modelo tipo `openai/gpt-oss-20b` o los endpoints `/v1/models`
        // comparten la barra pero no son ficheros.
        const pathish = EXT_RE.test(span) || span.endsWith('/');

        if (pathish) {
          if (ALLOWED_PATHS[span]) continue;
          if (!resolvePath(root, index, file, span)) {
            errors.push(`${at}: fichero citado que no existe: ${span}`);
          }
          continue; // un fichero no es un símbolo
        }

        symbols.add(span);
        if (ALLOWED_SYMBOLS[span] || ALLOWED_SYMBOLS[span.replace(/\(\)$/, '')]) continue;
        if (ALLOWED_PREFIXES.some(p => span.startsWith(p))) continue;
        if (/^[A-Z]+$/.test(span) && index.has(span)) continue; // LICENSE, NOTICE
        if (!(CONST_RE.test(span) || FN_RE.test(span) || KEY_RE.test(span))) continue;
        if (!code.includes(span.replace(/\(\)$/, ''))) {
          errors.push(`${at}: símbolo documentado que no existe en el código: ${span}`);
        }
      }

      // Enlaces relativos entre documentos
      for (const m of line.matchAll(/\]\(([^)#]+\.md)(?:#[^)]*)?\)/g)) {
        const target = path.resolve(path.dirname(path.join(root, file)), m[1]);
        if (!fs.existsSync(target)) errors.push(`${at}: enlace roto: ${m[1]}`);
      }

      // Comandos npm
      for (const m of line.matchAll(/npm (?:run )?([\w:-]+)/g)) {
        const script = m[1].replace(/:.*$/, '');
        if (!pkg.scripts || !pkg.scripts[script]) {
          errors.push(`${at}: comando sin script en package.json: npm run ${script}`);
        }
      }
    });
  }

  // 5. Cifras declaradas (se comparan sin backticks ni saltos raros)
  const clean = t => t.replace(/[`*]/g, '').replace(/\s+/g, ' ');
  for (const fact of facts(root)) {
    const text = fs.existsSync(path.join(root, fact.doc)) ? clean(read(root, fact.doc)) : '';
    if (!text.includes(clean(fact.expect))) {
      errors.push(`${fact.doc}: cifra desfasada (${fact.label}): el código dice "${fact.expect}"`);
    }
  }

  return { docs: docs.length, symbols: symbols.size, errors };
}

const isMain = process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const { docs, symbols, errors } = checkDocs();
  if (errors.length) {
    console.error(`✗ Documentación desincronizada (${errors.length} problema/s):`);
    for (const e of errors) console.error('  - ' + e);
    process.exit(1);
  }
  console.log(`✓ Documentación sincronizada: ${docs} documentos, ${symbols} símbolos únicos, rutas, enlaces, comandos y cifras OK`);
}
