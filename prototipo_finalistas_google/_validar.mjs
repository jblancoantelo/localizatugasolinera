// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

/**
 * Validador Playwright de prototipo_finalistas_google:
 *   node prototipo_finalistas_google/_validar.mjs
 */
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const OUT = path.join(ROOT, 'capturas');
fs.mkdirSync(OUT, { recursive: true });

const PAGES = [
  { id: '01-pulso', file: 'finalista-01-pulso-mapa.html', layout: 'pulso-mapa', name: 'Pulso & Mapa Vivo' },
  { id: '02-torre', file: 'finalista-02-torre-control.html', layout: 'torre-control', name: 'Torre de Control Pro' },
  { id: '03-evo',   file: 'finalista-03-evolucion-app.html', layout: 'evolucion-app', name: 'Una App Evolucionada' },
];

const VIEWPORTS = [
  { id: 'mv', width: 390, height: 844 },
  { id: 'pc', width: 1440, height: 900 },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

function serve() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = url === '/' ? 'index.html' : url.replace(/^\/+/, '');
    const abs = path.join(ROOT, rel);
    if (!abs.startsWith(ROOT)) { res.writeHead(403).end(''); return; }
    fs.readFile(abs, (err, data) => {
      if (err) { res.writeHead(404).end('not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port })));
}

const checks = [];
function check(scope, ok, detail = '') {
  checks.push({ scope, ok: !!ok, detail });
  console.log(`${ok ? '  ✓' : '  ✗'} ${scope}${detail ? ' — ' + detail : ''}`);
}

async function runCase(browser, baseURL, pageDef, vp) {
  const scope = `${pageDef.id} · ${vp.id}`;
  console.log(`\n▶ ${pageDef.name} (${vp.width}×${vp.height})`);
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' && !/favicon/i.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));

  await page.goto(`${baseURL}/${pageDef.file}`, { waitUntil: 'load' });
  await page.waitForTimeout(250);

  check(`${scope} · arranca`, (await page.locator('#app > *').count()) > 0);
  check(`${scope} · consola limpia`, errors.length === 0, errors.join(' | '));
  await page.screenshot({ path: path.join(OUT, `${pageDef.id}-${vp.id}-inicio.png`) });

  /* 1. Cambio de provincia (Madrid -> Zaragoza: 6 estaciones) */
  const provSel = page.locator('[data-field="province"]:visible').first();
  await provSel.selectOption('Zaragoza');
  await page.waitForTimeout(150);
  const zarCount = await page.evaluate(() => GoogleCore.list().length);
  check(`${scope} · filtro provincia (Zaragoza)`, zarCount === 6, `${zarCount} est.`);

  /* 2. Grupo de combustible (Gasolina) y combustible específico (Hidrógeno en Madrid) */
  await provSel.selectOption('Madrid');
  await page.waitForTimeout(100);
  const fuelSel = page.locator('[data-field="fuel"]:visible').first();
  await fuelSel.selectOption('Gasolina');
  await page.waitForTimeout(100);
  const gasCount = await page.evaluate(() => GoogleCore.list().length);
  check(`${scope} · grupo Gasolina`, gasCount === 13, `${gasCount} est.`);
  await fuelSel.selectOption('Gasóleo A');
  await page.waitForTimeout(100);

  /* 3. Estilo de mapa (10 estilos, default Satélite) */
  const styleCount = await page.locator('[data-field="mapStyle"]').first().locator('option').count();
  check(`${scope} · 10 estilos de mapa`, styleCount === 10, `${styleCount} estilos`);

  /* 4. Popup del mapa con Info + Histórico 7d */
  const hasPin = (await page.locator('.gm-pin:visible').count()) > 0;
  if (hasPin) {
    await page.locator('.gm-pin:visible').first().click();
    await page.waitForTimeout(120);
    const popVis = await page.locator('.gm-popup:visible').count();
    check(`${scope} · popup del mapa`, popVis > 0);
    if (popVis > 0) {
      await page.locator('[data-gm-pop="tab-hist"]').click();
      await page.waitForTimeout(150);
      const popMeta = await page.locator('.gm-pop-meta').textContent();
      check(`${scope} · gráfica popup 7d`, /días con datos/.test(popMeta || ''), popMeta || '');
      await page.locator('[data-gm-pop="close"]').click();
    }
  }

  /* 5. Comparador de favoritas por litros (🧮) */
  if (pageDef.layout === 'pulso-mapa') {
    await page.locator('.m3-nav-btn[data-nav="comparar"]').click();
  } else if (pageDef.layout === 'torre-control') {
    await page.locator('[data-tpanel="comparar"]:visible').first().click();
  } else {
    await page.locator('#compareBtn:visible').first().click();
  }
  await page.waitForTimeout(150);
  const cmpCards = await page.locator('.gf-cmp-card').count();
  check(`${scope} · comparador favoritas (🧮)`, cmpCards >= 2, `${cmpCards} tarjetas`);

  /* Litros x2 duplica totales */
  const beforeTotal = await page.locator('.gf-cmp-total strong').first().textContent();
  await page.locator('[data-cmp-liters]').fill('50');
  await page.locator('[data-cmp-liters]').dispatchEvent('input');
  await page.waitForTimeout(120);
  const afterTotal = await page.locator('.gf-cmp-total strong').first().textContent();
  check(`${scope} · comparador recalcula litros (25→50)`, beforeTotal !== afterTotal, `${beforeTotal} → ${afterTotal}`);

  /* Tab Desvío real */
  await page.locator('[data-cmp-tab="detour"]').click();
  await page.waitForTimeout(150);
  check(`${scope} · comparador desvío + multi-serie`, (await page.locator('.gu-dc-canvas').count()) > 0);

  if (pageDef.layout === 'evolucion-app') {
    await page.locator('[data-ov-close]').click();
    await page.waitForTimeout(100);
  }

  /* 6. Chat IA (General + 7 proveedores) */
  if (pageDef.layout === 'pulso-mapa') await page.locator('.m3-nav-btn[data-nav="ia"]').click();
  else if (pageDef.layout === 'torre-control') await page.locator('[data-tpanel="ia"]:visible').first().click();
  else await page.locator('[data-tab="tab-ia"]').click();
  await page.waitForTimeout(150);

  const iaTabs = await page.locator('.gf-ia-tab').count();
  check(`${scope} · IA 8 pestañas`, iaTabs === 8, `${iaTabs} pestañas`);
  await page.locator('.gf-ia-input').fill('¿Dónde reposto más barato en 30 días?');
  await page.locator('.gf-ia-send').click();
  await page.waitForTimeout(1600);
  const metaCount = await page.locator('.gf-msg-meta').count();
  check(`${scope} · IA responde con marca de agua`, metaCount >= 1, `${metaCount} respuestas`);

  /* 7. Config (acordeón colapsable + 7 tarjetas + descuentos) */
  if (pageDef.layout === 'pulso-mapa') await page.locator('.m3-nav-btn[data-nav="config"]').click();
  else if (pageDef.layout === 'torre-control') await page.locator('[data-tpanel="config"]:visible').first().click();
  else await page.locator('[data-tab="tab-config"]').click();
  await page.waitForTimeout(150);

  const cfgCards = await page.locator('.config-card').count();
  check(`${scope} · Config 7 tarjetas acordeón`, cfgCards === 7, `${cfgCards} tarjetas`);
  await page.locator('#configToggleAllBtn').click();
  await page.waitForTimeout(120);
  const openCards = await page.locator('.config-card.open').count();
  check(`${scope} · Config Abrir todas`, openCards === 7, `${openCards} abiertas`);

  /* 8. Persistencia F5 */
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(200);
  const persistedLiters = await page.evaluate(() => GoogleCore.state.compareLiters);
  check(`${scope} · persistencia F5`, persistedLiters === 50, `compareLiters=${persistedLiters}`);

  check(`${scope} · sin errores JS en flujo`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

async function main() {
  const { server, port } = await serve();
  const baseURL = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch();

  try {
    for (const p of PAGES) {
      for (const vp of VIEWPORTS) {
        await runCase(browser, baseURL, p, vp);
      }
    }

    /* Prueba file:// (doble clic sin servidor) */
    console.log('\n▶ Prueba file:// (doble clic)');
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    const fileUrl = 'file:///' + path.join(ROOT, 'finalista-01-pulso-mapa.html').replace(/\\/g, '/');
    await page.goto(fileUrl, { waitUntil: 'load' });
    await page.waitForTimeout(250);
    check('file:// · arranca sin servidor', (await page.locator('#app > *').count()) > 0);
    check('file:// · sin pageerror', errs.length === 0, errs.join(' | '));
    await ctx.close();
  } finally {
    await browser.close();
    server.close();
  }

  const ok = checks.filter(c => c.ok).length;
  const fail = checks.length - ok;
  fs.writeFileSync(path.join(OUT, 'informe.json'), JSON.stringify({ fecha: new Date().toISOString(), total: checks.length, ok, fail, checks }, null, 2));
  console.log(`\nResultado: ${ok}/${checks.length} OK (${fail} fallos)`);
  if (fail > 0) process.exit(1);
}

main();
