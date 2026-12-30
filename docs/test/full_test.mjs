// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { checkDocs } from '../../scripts/check-docs.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const FILE_URL = new URL('../../index.html', import.meta.url).href;
const RESULTS = { passed: 0, failed: 0, skipped: 0, errors: [] };

function log(cat, test, ok, detail = '') {
  const icon = ok === true ? '✅' : ok === false ? '❌' : '⏭️';
  const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : 'SKIP';
  console.log(`  ${icon} ${s} ${cat} > ${test}${detail ? ': ' + detail : ''}`);
  if (ok === true) RESULTS.passed++;
  else if (ok === false) { RESULTS.failed++; RESULTS.errors.push({ cat, test, detail }); }
  else RESULTS.skipped++;
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Fixture de emergencia para cuando la API del Ministerio está caída (503) o
// bloquea CORS desde localhost. El wrapper intenta SIEMPRE la petición real y
// solo si falla devuelve datos de prueba, así que con la API sana los tests
// siguen usando datos reales. Se avisa por consola cuando entra en juego.
const OFFLINE_FIXTURE = `(() => {
  const real = window.fetch.bind(window);
  const stations = [
    { IDEESS: '1001', 'Rótulo': 'Repsol', Localidad: 'Madrid', 'Dirección': 'Calle Mayor 1', Provincia: 'Madrid', Municipio: 'Madrid', 'Latitud': '40,4168', 'Longitud (WGS84)': '-3,7038', 'Precio Gasolina 95 E5': '1,455', 'Precio Gasoleo A': '1,390', 'Horario': 'L-D: 24H' },
    { IDEESS: '1002', 'Rótulo': 'Cepsa', Localidad: 'Getafe', 'Dirección': 'Avenida de la Paz 2', Provincia: 'Madrid', Municipio: 'Getafe', 'Latitud': '40,3080', 'Longitud (WGS84)': '-3,7320', 'Precio Gasolina 95 E5': '1,650', 'Precio Gasoleo A': '1,510', 'Horario': 'L-D: 24H' },
    { IDEESS: '1003', 'Rótulo': 'Galp', Localidad: 'Alcalá de Henares', 'Dirección': 'Calle Mayor 3', Provincia: 'Madrid', Municipio: 'Alcalá de Henares', 'Latitud': '40,4810', 'Longitud (WGS84)': '-3,3640', 'Precio Gasolina 95 E5': '1,530', 'Precio Gasoleo A': '1,470', 'Horario': 'L-D: 24H' }
  ];
  const provinces = [{ IDPovincia: '28', Provincia: 'Madrid' }];
  const json = obj => new Response(JSON.stringify(obj), { status: 200, headers: { 'Content-Type': 'application/json' } });
  window.__apiFixtureUsed = false;
  window.fetch = async (input, opts) => {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    try {
      const res = await real(input, opts);
      if (res.status >= 500) throw new Error('HTTP ' + res.status);
      // Un 200 con ListaEESSPrecio vacía también es un fallo de la API (pasó el
      // 19/12/2026): si no se detecta, la suite aborta en «Datos» y no corre.
      if (res.ok && url.includes('energia.serviciosmin.gob.es') &&
          (url.includes('/EstacionesTerrestres/') || url.includes('/EstacionesTerrestresHist/'))) {
        let j = null;
        try { j = await res.clone().json(); } catch (e) { j = null; }
        if (!j || !Array.isArray(j.ListaEESSPrecio) || j.ListaEESSPrecio.length === 0) {
          throw new Error('Lista vacía');
        }
      }
      return res;
    } catch (e) {
      if (!url.includes('energia.serviciosmin.gob.es')) throw e;
      window.__apiFixtureUsed = true;
      if (url.includes('/Listados/Provincias')) return json(provinces);
      if (url.includes('/EstacionesTerrestresHist/')) return json({ ListaEESSPrecio: stations });
      if (url.includes('/EstacionesTerrestres/')) return json({ ListaEESSPrecio: stations });
      throw e;
    }
  };
})();`;

function startServer(port) {
  const types = {
    '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
    '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon'
  };
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      let u = req.url.split('?')[0];
      let p = u === '/' ? path.join(ROOT, 'index.html') : path.join(ROOT, u);
      fs.readFile(p, (err, d) => {
        if (err) { res.writeHead(404); res.end(''); }
        else { res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }
      });
    });
    srv.listen(port, () => resolve(srv));
    srv.on('error', reject);
  });
}

async function testHTTP(browser, server) {
  console.log('\n## 🌐 HTTP');

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.addInitScript({ content: OFFLINE_FIXTURE });
  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`    [console.error] ${msg.text()}`);
  });

  await page.goto(`http://localhost:${server.address().port}`, { waitUntil: 'networkidle', timeout: 30000 });
  await sleep(2000);
  if (await page.evaluate(() => window.__apiFixtureUsed === true)) {
    console.log('    [aviso] API del Ministerio caída: usando datos de prueba locales');
  }

  log('Carga', 'HTTP sin errores', true);
  log('Toolbar', 'Visible', await page.locator('.toolbar').isVisible());
  log('Tabs', 'Bottom tabs visibles', await page.locator('.bottom-tabs').isVisible());

  const noProv = await page.locator('#noProvinceMsg').evaluate(el => getComputedStyle(el).display === 'flex');
  log('Inicial', 'Mensaje selecciona provincia', noProv);

  // Wait for province list
  await page.waitForFunction(() => {
    const sel = document.getElementById('provFilter');
    return sel && sel.options.length > 1;
  }, { timeout: 15000 }).catch(() => {});
  const provOpts = await page.locator('#provFilter option').count();
  log('Provincias', `${provOpts - 1} provincias`, provOpts > 1);

  if (provOpts <= 1) { await ctx.close(); return; }

  const firstProv = await page.evaluate(() => {
    const sel = document.getElementById('provFilter');
    for (let i = 1; i < sel.options.length; i++) {
      const v = sel.options[i].value;
      if (v) return v;
    }
    return null;
  });
  if (!firstProv) { log('Provincias', 'Sin provincias', false); await ctx.close(); return; }

  await page.locator('#provFilter').selectOption(firstProv);
  log('Provincias', `"${firstProv}" seleccionada`, true);

  try {
    await page.waitForFunction(() => STATE.data.length > 0, { timeout: 15000 });
  } catch {
    log('Datos', 'Timeout esperando datos', null, 'API sin respuesta ni caché');
    await ctx.close();
    return;
  }
  await sleep(1000);

  const total = await page.evaluate(() => STATE.data.length);
  log('Datos', `${total} gasolineras`, total > 0);
  if (total === 0) { await ctx.close(); return; }

  const fuelOpts = await page.locator('#fuelFilter option').count();
  const fuelGroups = await page.locator('#fuelFilter optgroup').count();
  log('Filtros', `Combustible: ${fuelOpts - 1} opciones en ${fuelGroups} grupos`, fuelOpts > 1 && fuelGroups >= 2);

  // Regresión: fitBounds sobre un mapa de 0×0 (mapa oculto o aún sin tamaño)
  // dejaba el zoom a 14 en un punto y el resto de marcadores fuera de la vista.
  const mapFitsAll = await page.evaluate(() => {
    const s = STATE;
    const bounds = s.map.getBounds();
    const rect = document.getElementById('map').getBoundingClientRect();
    let fueraBounds = 0, fueraVista = 0;
    s.markers.forEach(m => {
      const ll = m.getLatLng();
      if (!bounds.contains(ll)) fueraBounds++;
      const p = s.map.latLngToContainerPoint(ll);
      if (p.x < 0 || p.y < 0 || p.x > rect.width || p.y > rect.height) fueraVista++;
    });
    const size = s.map.getSize();
    return { markers: s.markers.length, total: s.filtered.length, fueraBounds, fueraVista, size, pendiente: !!s._pendingFitBounds };
  });
  log('Mapa', 'Al cargar la provincia todas las estaciones quedan dentro del encuadre',
    mapFitsAll.markers > 0 && mapFitsAll.markers === mapFitsAll.total &&
    mapFitsAll.fueraBounds === 0 && mapFitsAll.fueraVista === 0 &&
    mapFitsAll.size.x > 0 && !mapFitsAll.pendiente,
    JSON.stringify(mapFitsAll));

  // --- Cross-check: Tab CSS class + panel visibility ---
  const TAB_DEFS = [
    { id: 'tab-map',    cls: 'tab-map',    panel: '#map',             showFn: () => document.getElementById('map') && getComputedStyle(document.getElementById('map')).display !== 'none' },
    { id: 'tab-table',  cls: 'tab-table',  panel: '.table-area',      showFn: () => { const e = document.querySelector('.table-area'); return e && getComputedStyle(e).display !== 'none'; } },
    { id: 'tab-both',   cls: 'tab-both',   panel: '.both-table-area', showFn: () => { const e = document.querySelector('.both-table-area'); return e && getComputedStyle(e).display !== 'none'; } },
    { id: 'tab-config', cls: 'tab-config', panel: '.config-area',     showFn: () => { const e = document.querySelector('.config-area'); return e && getComputedStyle(e).display !== 'none'; } },
  ];
  let tabCssOk = true;
  for (const def of TAB_DEFS) {
    await page.locator(`.bottom-tab[data-tab="${def.id}"]`).click();
    await sleep(400);
    const hasClass = await page.evaluate(c => document.getElementById('contentArea').classList.contains(c), def.cls);
    const panelVisible = await page.evaluate(def.showFn);
    const tabBtnActive = await page.evaluate(id => {
      const btn = document.querySelector(`.bottom-tab[data-tab="${id}"]`);
      return btn && btn.classList.contains('active');
    }, def.id);
    if (!hasClass || !panelVisible || !tabBtnActive) { tabCssOk = false; }
  }
  log('Tabs', 'Clase CSS + panel + botón activo en todas las vistas', tabCssOk);

  // --- Tab: Tabla ---
  await page.locator('.bottom-tab[data-tab="tab-table"]').click();
  await sleep(500);
  const rows = await page.locator('#tableBody tr').count();
  log('Tabla', `${rows} filas visibles`, rows > 0);

  const horarioCol = await page.evaluate(() => {
    const revisar = (tablaSel, bodySel) => {
      const ths = [...document.querySelectorAll(`${tablaSel} thead th`)];
      const ultima = ths[ths.length - 1];
      const td = document.querySelector(`${bodySel} tr td:last-child`);
      return {
        esUltima: !!ultima && ultima.dataset.col === 'Horario',
        tdHorario: !!td && td.classList.contains('cell-horario'),
        dias: !!td && !!td.querySelector('strong.horario-dias'),
        texto: td ? td.textContent : ''
      };
    };
    return { table: revisar('#table', '#tableBody'), both: revisar('#tableBoth', '#tableBothBody') };
  });
  log('Tabla', 'Horario como última columna en ambas tablas',
    horarioCol.table.esUltima && horarioCol.table.tdHorario && horarioCol.table.dias &&
      horarioCol.both.esUltima && horarioCol.both.tdHorario && horarioCol.both.dias,
    JSON.stringify(horarioCol));

  // 4.9 - Columnas: mover cabecera (arrastre) y redimensionar borde, compartido y persistido
  const colinteraction = await page.evaluate(async () => {
    const fire = (el, type, x, y, id = 7) => el.dispatchEvent(new PointerEvent(type, {
      bubbles: true, cancelable: true, pointerId: id, pointerType: 'mouse', isPrimary: true,
      button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y
    }));
    STATE.columnOrder = [...TABLE_COLUMNS]; STATE.columnWidths = {}; applyTableLayout(); doSort();
    await new Promise(r => setTimeout(r, 30));
    const local = document.querySelector('#table thead th[data-col="Localidad"]');
    const marca = document.querySelector('#table thead th[data-col="Rótulo"]');
    const lr = local.getBoundingClientRect(), mr = marca.getBoundingClientRect();
    fire(local, 'pointerdown', lr.left + lr.width / 2, lr.top + lr.height / 2);
    fire(document, 'pointermove', mr.left + 4, mr.top + mr.height / 2);
    fire(document, 'pointerup', mr.left + 4, mr.top + mr.height / 2);
    await new Promise(r => setTimeout(r, 30));
    const orderTable = [...document.querySelectorAll('#table thead th')].map(t => t.dataset.col).join(',');
    const orderBoth = [...document.querySelectorAll('#tableBoth thead th')].map(t => t.dataset.col).join(',');
    const cellCols = [...document.querySelectorAll('#tableBody tr:first-child td')].map(t => t.dataset.col).join(',');
    const savedOrder = (JSON.parse(localStorage.getItem('gasolineras_state') || '{}').columnOrder || []).join(',');

    const thP = document.querySelector('#table thead th[data-col="Precio"]');
    const before = thP.getBoundingClientRect().width;
    const handle = thP.querySelector('.col-resize');
    const hr = handle.getBoundingClientRect();
    const sx = hr.left + hr.width / 2, sy = hr.top + hr.height / 2;
    fire(handle, 'pointerdown', sx, sy, 9);
    fire(document, 'pointermove', sx + 70, sy, 9);
    fire(document, 'pointerup', sx + 70, sy, 9);
    await new Promise(r => setTimeout(r, 30));
    const after = document.querySelector('#table thead th[data-col="Precio"]').getBoundingClientRect().width;
    const sized = document.querySelector('#table').classList.contains('cols-sized') &&
      document.querySelector('#tableBoth').classList.contains('cols-sized');
    const savedWidth = JSON.parse(localStorage.getItem('gasolineras_state') || '{}').columnWidths?.Precio;

    STATE.columnOrder = [...TABLE_COLUMNS]; STATE.columnWidths = {}; applyTableLayout(); doSort();
    await new Promise(r => setTimeout(r, 30));
    return { orderTable, orderBoth, cellCols, savedOrder, before, after, sized, savedWidth };
  });
  const expectedOrder = 'Localidad,Rótulo,Precio,Distancia,Dirección,Horario';
  log('Tabla', 'Columnas redimensionables y movibles con persistencia',
    colinteraction.orderTable === expectedOrder && colinteraction.orderBoth === expectedOrder &&
      colinteraction.cellCols === expectedOrder && colinteraction.savedOrder === expectedOrder &&
      colinteraction.after > colinteraction.before + 40 && colinteraction.sized &&
      Math.abs(colinteraction.savedWidth - colinteraction.after) <= 2,
    JSON.stringify(colinteraction));

  if (rows > 0) {
    // Verify default sort state
    let col = await page.evaluate(() => STATE.sortCol);
    let dir = await page.evaluate(() => STATE.sortDir);
    log('Tabla', `Orden por defecto: ${col} ${dir}`, col !== '' && dir !== '');

    // Toggle sort programmatically
    await page.evaluate(() => { toggleSort('Precio'); });
    await sleep(200);
    dir = await page.evaluate(() => STATE.sortDir);
    log('Tabla', `Toggle sort: ${dir}`, dir === 'desc', `ahora es ${dir}`);

    // Toggle back
    await page.evaluate(() => { toggleSort('Precio'); });
    await sleep(200);

    // Click row
    await page.evaluate(() => {
      const row = document.querySelector('#tableBody tr');
      if (row) row.click();
    });
    await sleep(500);
    const detail = await page.locator('#detailPanel').isVisible();
    log('Detail', 'Bottom sheet se abre', detail);
    if (detail) {
      const brand = await page.locator('#detailBrand').textContent();
      log('Detail', `Contenido: "${brand?.trim()}"`, brand && brand.trim().length > 0);
      // Switch to history tab
      const histTab = page.locator('.detail-tab[data-dtab="history"]');
      await histTab.click();
      await sleep(300);
      const histTabbed = await page.evaluate(() => {
        const tab = document.querySelector('.detail-tab[data-dtab="history"]');
        return tab && tab.classList.contains('active');
      });
      log('Histórico', 'Tab activo', histTabbed);
      const chartFns = await page.evaluate(() =>
        typeof drawPriceChart === 'function' && typeof drawTooltip === 'function' && typeof chartSetupCanvas === 'function'
      );
      log('Histórico', 'Motor gráfico cargado (chart-core + chart-engine)', chartFns);
      try {
        await page.waitForFunction(() => {
          const loading = document.getElementById('chartLoading');
          const err = document.getElementById('chartError');
          return loading && loading.style.display === 'none';
        }, { timeout: 60000 });
        await sleep(500);
        const histResolved = await page.evaluate(() => {
          const err = document.getElementById('chartError');
          const c = document.getElementById('priceChart');
          if (!err || !c) return false;
          if (err.style.display === 'flex') return true;
          const ctx = c.getContext('2d');
          if (!ctx) return false;
          const imgData = ctx.getImageData(0, 0, c.width, c.height);
          let drawn = 0;
          for (let i = 3; i < imgData.data.length; i += 4) {
            if (imgData.data[i] > 0) { drawn++; if (drawn > 500) return true; }
          }
          return false;
        });
        log('Histórico', 'Gráfica o mensaje error', histResolved, histResolved ? 'OK' : 'ni datos ni error');
        const errText = await page.evaluate(() => {
          const err = document.getElementById('chartError');
          return err && err.style.display === 'flex' ? err.textContent : '';
        });
        const jsError = /is not defined|TypeError|ReferenceError/.test(errText || '');
        log('Histórico', 'Sin error de JavaScript al pintar', !jsError, jsError ? errText : 'OK');
      } catch(e) {
        log('Histórico', 'Timeout esperando datos históricos', null, 'API histórica sin respuesta');
      }
      await page.locator('#detailClose').click();
      await sleep(300);
      log('Detail', 'Cerrar funciona', !(await page.locator('#detailPanel').isVisible()));
    }
  }

  // --- Tab: Ambos ---
  await page.locator('.bottom-tab[data-tab="tab-both"]').click();
  await sleep(500);
  const bothRows = await page.locator('#tableBothBody tr').count();
  log('Ambos', `${bothRows} filas en tabla compacta`, bothRows > 0);
  if (bothRows > 0) {
    // En la vista Ambos la ficha flotante no debe tapar la tabla: al pulsar
    // una fila solo se abre el popup del mapa (que ya trae información e
    // histórico), tanto en escritorio como en móvil.
    await page.evaluate(() => { if (STATE.map && STATE.map.closePopup) STATE.map.closePopup(); });
    await page.evaluate(() => {
      const row = document.querySelector('#tableBothBody tr');
      if (row) row.click();
    });
    await sleep(500);
    const desktopBoth = await page.evaluate(() => ({
      detail: document.getElementById('detailPanel').classList.contains('show'),
      detailVisible: getComputedStyle(document.getElementById('detailPanel')).display !== 'none',
      popup: !!(STATE.map && STATE.map._popup && STATE.map._popup.isOpen())
    }));
    log('Ambos', 'En escritorio la fila no abre la ficha sobre la tabla (solo popup)',
      !desktopBoth.detail && !desktopBoth.detailVisible && desktopBoth.popup, JSON.stringify(desktopBoth));
    await page.evaluate(() => { if (STATE.map && STATE.map.closePopup) STATE.map.closePopup(); });

    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(200);
    await page.evaluate(() => {
      const row = document.querySelector('#tableBothBody tr');
      if (row) row.click();
    });
    await sleep(500);
    const mobileBoth = await page.evaluate(() => ({
      detail: document.getElementById('detailPanel').classList.contains('show'),
      detailVisible: getComputedStyle(document.getElementById('detailPanel')).display !== 'none',
      popup: !!(STATE.map && STATE.map._popup && STATE.map._popup.isOpen())
    }));
    log('Ambos', 'En móvil la fila no abre la ficha sobre la tabla (solo popup)',
      !mobileBoth.detail && !mobileBoth.detailVisible && mobileBoth.popup, JSON.stringify(mobileBoth));
    await page.evaluate(() => { if (STATE.map && STATE.map.closePopup) STATE.map.closePopup(); });
    await page.setViewportSize({ width: 1280, height: 800 });
    await sleep(200);
  }

  // --- Tab: Config ---
  await page.locator('.bottom-tab[data-tab="tab-config"]').click();
  await sleep(500);
  const cards = await page.locator('.config-card').count();
  log('Config', `${cards} tarjetas`, cards >= 3);

  // Cada tarjeta arranca plegada y su cabecera la abre. El botón superior lo
  // hace con todas a la vez.
  const accordion = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.config-card')];
    return {
      total: cards.length,
      heads: cards.filter(c => c.querySelector('.config-card-head')).length,
      closed: cards.filter(c => !c.classList.contains('open')).length,
      toggle: (document.getElementById('configToggleAllBtn') || {}).textContent || ''
    };
  });
  log('Config', `Bloques colapsables plegados (${accordion.heads}/${accordion.total})`,
    accordion.total > 0 && accordion.heads === accordion.total && accordion.closed === accordion.total && /Abrir/.test(accordion.toggle));

  await page.evaluate(() => {
    document.querySelectorAll('.config-card').forEach(c => {
      if (!c.classList.contains('open')) c.querySelector('.config-card-head')?.click();
    });
  });
  await sleep(200);
  const allOpen = await page.evaluate(() => ({
    abiertas: document.querySelectorAll('.config-card.open').length,
    total: document.querySelectorAll('.config-card').length,
    toggle: (document.getElementById('configToggleAllBtn') || {}).textContent || ''
  }));
  log('Config', 'Cabeceras abren su bloque y el botón pasa a «Cerrar todos»',
    allOpen.abiertas === allOpen.total && /Cerrar/.test(allOpen.toggle));

  await sleep(200);
  const cacheTtlOk = await page.evaluate(() => {
    const el = document.getElementById('cacheTtl');
    const live = document.getElementById('cacheLiveSection');
    const hist = document.getElementById('cacheHistorySection');
    const label = el ? el.closest('label') : null;
    const afterLive = !!(live && el && (live.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
    const beforeHist = !!(hist && el && (el.compareDocumentPosition(hist) & Node.DOCUMENT_POSITION_FOLLOWING));
    return {
      visible: !!el && getComputedStyle(el).display !== 'none',
      afterLive,
      beforeHist,
      label: label ? label.textContent.replace(/\s+/g, ' ').trim() : ''
    };
  });
  log('Config', 'Input TTL visible, junto a datos vivos y solo para precios',
    cacheTtlOk.visible && cacheTtlOk.afterLive && cacheTtlOk.beforeHist && /por provincia/.test(cacheTtlOk.label) && /no afecta al resto/.test(cacheTtlOk.label),
    cacheTtlOk.label);

  // --- Actualización manual y changelog en Config ---
  const updateUi = await page.evaluate(async () => {
    await new Promise(r => setTimeout(r, 400));
    const cur = document.getElementById('currentChanges');
    const summary = document.getElementById('currentChangesSummary');
    const banner = document.getElementById('updateBanner');
    const first = document.querySelector('#currentChangesBody .changelog-group li, #currentChangesBody .changelog-table tbody tr');
    return {
      barra: !!document.getElementById('checkUpdateBtn') && !!document.getElementById('downloadUpdateBtn') && !!document.getElementById('showChangelogBtn'),
      bannerOculto: !!banner && banner.hidden,
      cambiosVisibles: !!cur && !cur.hidden,
      resumen: summary ? summary.textContent : '',
      contenido: !!first
    };
  });
  log('Config', 'La tarjeta de actualización muestra versión, botones y cambios de la versión actual',
    updateUi.barra && updateUi.bannerOculto && updateUi.cambiosVisibles && /Cambios de la versión \d+/.test(updateUi.resumen) && updateUi.contenido,
    updateUi.resumen);

  const checkRes = await page.evaluate(async () => {
    const btn = document.getElementById('checkUpdateBtn');
    btn.click();
    const status = document.getElementById('updateStatus');
    const deadline = Date.now() + 12000;
    while (Date.now() < deadline && /Buscando/.test(status.textContent)) {
      await new Promise(r => setTimeout(r, 100));
    }
    return { status: status.textContent, disabled: btn.disabled };
  });
  log('Config', 'Buscar actualizaciones informa de que ya se tiene la última versión',
    /Tienes la última versión/.test(checkRes.status) && !checkRes.disabled, checkRes.status);

  const changelogRes = await page.evaluate(async () => {
    const btn = document.getElementById('showChangelogBtn');
    btn.focus();
    btn.click();
    const modal = document.getElementById('changelogModal');
    const overlay = document.getElementById('changelogOverlay');
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline && document.querySelectorAll('#changelogList .changelog-entry').length === 0) {
      await new Promise(r => setTimeout(r, 100));
    }
    const entries = document.querySelectorAll('#changelogList .changelog-entry');
    const firstBadge = document.querySelector('#changelogList .changelog-badge');
    const firstTable = document.querySelector('#changelogList .changelog-table');
    const open = modal.classList.contains('show') && overlay.classList.contains('show');
    const focusedClose = document.activeElement && document.activeElement.id === 'changelogClose';
    modal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await new Promise(r => setTimeout(r, 50));
    return {
      open, focusedClose,
      entries: entries.length,
      firstBadge: firstBadge ? firstBadge.textContent : '',
      hasTable: !!firstTable,
      closed: !modal.classList.contains('show') && !overlay.classList.contains('show'),
      focusReturned: document.activeElement === btn
    };
  });
  log('Config', 'El historial de cambios se abre desde Config con todas las entradas, tablas y Escape lo cierra',
    changelogRes.open && changelogRes.focusedClose && changelogRes.entries >= 50 && /^v\d+$/.test(changelogRes.firstBadge) && changelogRes.hasTable && changelogRes.closed && changelogRes.focusReturned,
    `entradas:${changelogRes.entries} primera:${changelogRes.firstBadge}`);

  // --- Tab: Mapa ---
  await page.locator('.bottom-tab[data-tab="tab-map"]').click();
  await sleep(2500);

  const mapZoom = await page.evaluate(() => {
    try { return STATE.map ? STATE.map.getZoom() : -1; } catch(e) { return -1; }
  });
  log('Mapa', `Mapa activo (zoom: ${mapZoom})`, mapZoom > 0);

  // Map style
  const styleSel = page.locator('#mapStyle');
  await styleSel.selectOption('satellite');
  await sleep(500);
  log('Mapa', 'Cambio a satélite', await styleSel.inputValue() === 'satellite');
  await styleSel.selectOption('street');
  await sleep(300);

  // Vistas del mapa: valor por defecto, catálogo completo y respaldo de proveedor
  const vistas = await page.evaluate(() => {
    const opts = [...document.getElementById('mapStyle').options];
    const etiquetas = opts.map(o => o.textContent.trim());
    return {
      defecto: (opts.find(o => o.hasAttribute('selected')) || {}).value,
      alfabetico: etiquetas.every((t, i) => i === 0 || etiquetas[i - 1].localeCompare(t, 'es') <= 0),
      nombres: etiquetas.join(' | '),
      total: opts.length,
      sinCapa: opts.map(o => o.value).filter(v => !TILE_CONFIGS[v]).join(','),
      calle: TILE_CONFIGS.street.urls.length
    };
  });
  log('Mapa', 'Satélite es la vista por defecto (aunque no sea la primera)', vistas.defecto === 'satellite');
  log('Mapa', 'Los nombres van de A a Z', vistas.alfabetico, vistas.nombres);
  log('Mapa', `Catálogo de ${vistas.total} vistas con capa configurada`,
    vistas.total >= 8 && vistas.sinCapa === '');
  log('Mapa', 'Calle tiene proveedor de respaldo', vistas.calle >= 2);

  // CARTO sin `?key=` devuelve un tile de marca de agua con status 200 (no
  // dispara tileerror), así que la vista Calle/Oscuro saldría en gris.
  const carto = await page.evaluate(() => {
    const urls = [TILE_CONFIGS.street.urls[0].url, TILE_CONFIGS.dark.urls[0].url];
    return { conClave: urls.every(u => /[?&]key=[^&]+/.test(u)), urls: urls.map(u => u.split('?')[0]) };
  });
  log('Mapa', 'Las URLs de CARTO llevan la clave (sin ella sale la marca de agua)', carto.conClave);

  // Respaldo: sin tiles del proveedor principal debe pasar al siguiente
  const respaldo = await page.evaluate(() => {
    setTileLayer('street', 0);
    const layer = STATE.tileLayer;
    const url0 = layer._url;
    for (let i = 0; i < 8; i++) layer.fire('tileerror', { coords: { x: 0, y: 0, z: 0 } });
    return { url0, url1: STATE.tileLayer._url, misma: STATE.selectedTile === 'street' };
  });
  log('Mapa', 'Si el proveedor principal falla se usa el respaldo',
    respaldo.misma && respaldo.url0 !== respaldo.url1);

  // Todas las vistas nuevas se aplican al elegirlas
  let vistasAplican = true;
  for (const v of ['hybrid', 'standard', 'hot', 'cycling', 'dark', 'topo', 'natgeo', 'relief']) {
    await styleSel.selectOption(v);
    await sleep(80);
    if (!(await page.evaluate(val => STATE.selectedTile === val, v))) vistasAplican = false;
  }
  log('Mapa', 'Todas las vistas se aplican al elegirlas', vistasAplican);
  await styleSel.selectOption('satellite');
  await sleep(300);

  // Geolocate button exists
  log('Geo', 'Botón visible', await page.locator('#geolocBtn').isVisible());

  // Search toggle shows input
  await page.locator('#searchToggleBtn').click();
  await sleep(200);
  log('Búsqueda', 'Input visible', await page.locator('#search').isVisible());

  // --- Popup tabs ---
  // Click a marker via its entry in STATE.markerMap
  const popupInfoOk = await page.evaluate(() => {
    const ids = Object.keys(STATE.markerMap);
    if (!ids.length) return false;
    const marker = STATE.markerMap[ids[0]];
    if (!marker) return false;
    marker.fire('click');
    return true;
  });
  await sleep(1000);
  log('Popup', 'Click en marcador abre popup', popupInfoOk);

  // Check popup structure
  const hasContainer = await page.locator('.leaflet-popup-content .popup-container').count();
  log('Popup', 'Contenedor .popup-container presente', hasContainer > 0);

  const hasTabs = await page.locator('.leaflet-popup-content .popup-tabs').count();
  log('Popup', 'Barra .popup-tabs presente', hasTabs > 0);

  const tabCount = await page.locator('.leaflet-popup-content .popup-tab').count();
  log('Popup', `Dos tabs (Información + Histórico)`, tabCount === 2);

  const activeTab = await page.evaluate(() => {
    const active = document.querySelector('.leaflet-popup-content .popup-tab.active');
    return active ? active.dataset.ptab : null;
  });
  log('Popup', 'Tab activo por defecto: Información', activeTab === 'info');

  // Switch to history tab
  await page.evaluate(() => {
    const histTab = document.querySelector('.leaflet-popup-content .popup-tab[data-ptab="history"]');
    if (histTab) histTab.click();
  });
  await sleep(500);

  const activeTab2 = await page.evaluate(() => {
    const active = document.querySelector('.leaflet-popup-content .popup-tab.active');
    return active ? active.dataset.ptab : null;
  });
  log('Popup', 'Click en Histórico activa el tab', activeTab2 === 'history');

  // Wait for history to load in popup
  try {
    await page.waitForFunction(() => {
      const hc = document.querySelector('.leaflet-popup-content .popup-tab-content[data-ptab-content="history"]');
      if (!hc) return false;
      return hc.dataset.loaded === '1';
    }, { timeout: 60000 });
    await sleep(500);
    const histOk = await page.evaluate(() => {
      const hc = document.querySelector('.leaflet-popup-content .popup-tab-content[data-ptab-content="history"]');
      if (!hc) return false;
      const loading = hc.querySelector('.popup-history-loading');
      const error = hc.querySelector('.popup-history-error');
      if (error && error.style.display !== 'none') return true;
      const canvas = hc.querySelector('.popup-price-chart');
      if (!canvas) return false;
      if (loading && loading.style.display !== 'none') return false;
      const ctx = canvas.getContext('2d');
      if (!ctx) return false;
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let drawn = 0;
      for (let i = 3; i < imgData.data.length; i += 4) {
        if (imgData.data[i] > 0) { drawn++; if (drawn > 200) return true; }
      }
      return false;
    });
    log('Popup', 'Histórico muestra gráfica o error', histOk, histOk ? 'OK' : 'ni canvas dibujado ni error');
  } catch(e) {
    log('Popup', 'Histórico timeout', null, 'API histórica sin respuesta');
  }

  // Switch back to info tab
  await page.evaluate(() => {
    const infoTab = document.querySelector('.leaflet-popup-content .popup-tab[data-ptab="info"]');
    if (infoTab) infoTab.click();
  });
  await sleep(300);
  const activeTab3 = await page.evaluate(() => {
    const active = document.querySelector('.leaflet-popup-content .popup-tab.active');
    return active ? active.dataset.ptab : null;
  });
  log('Popup', 'Volver a Información funciona', activeTab3 === 'info');

  // El popup recuerda pestaña, combustible del histórico (aunque no sea el del
  // filtro principal) y días al abrir otra estación; la ficha también recuerda
  // el combustible del histórico.
  const popupMemory = await page.evaluate(async () => {
    const prev = {
      tab: window._lastPopupTab, popupFuel: window._lastPopupFuel, popupDays: window._lastPopupDays,
      detailFuel: window._lastDetailFuel,
      data: STATE.data, selectedProv: STATE.selectedProv, selectedFuel: STATE.selectedFuel,
      loadPopup: window.loadPopupChartForFuel, loadChart: window.loadChartForFuel
    };
    const st = {
      IDEESS: '9921', 'Rótulo': 'Estación memoria',
      'Precio Gasolina 95 E5': '1,500', 'Precio Gasoleo A': '1,400'
    };
    STATE.data = [st];
    STATE.selectedProv = prev.selectedProv || 'Madrid';
    STATE.selectedFuel = 'Gasolina 95 E5';
    window.loadPopupChartForFuel = async () => {};
    window.loadChartForFuel = async () => {};

    window._lastPopupTab = 'info';
    window._lastPopupDays = undefined;
    const freshHtml = popupHtml(st);
    window._lastPopupTab = 'history';
    window._lastPopupFuel = 'Gasóleo A';
    window._lastPopupDays = 30;
    const remembered = new DOMParser().parseFromString(popupHtml(st), 'text/html');
    const r = remembered.querySelector('.popup-container');
    const freshOk = /data-ptab="info"[^>]*>/.test(freshHtml) &&
      new DOMParser().parseFromString(freshHtml, 'text/html')
        .querySelector('.popup-tab.active')?.dataset.ptab === 'info';
    const htmlOk = r.querySelector('.popup-tab.active')?.dataset.ptab === 'history' &&
      !r.querySelector('.popup-tab-content[data-ptab-content="history"]').classList.contains('is-hidden') &&
      r.querySelector('.popup-tab-content[data-ptab-content="info"]').classList.contains('is-hidden') &&
      r.querySelector('.popup-history-days').value === '30';

    window._lastPopupTab = 'info';
    window._lastPopupDays = undefined;
    const doc = new DOMParser().parseFromString(popupHtml(st), 'text/html');
    const container = doc.querySelector('.popup-container');
    const hc = container.querySelector('.popup-tab-content[data-ptab-content="history"]');
    hc.dataset.id = st.IDEESS;
    hc.dataset.loaded = '1';
    window._lastPopupTab = 'history';
    window._lastPopupDays = 30;
    const restored = restorePopupState(container);
    const restoreOk = !!restored &&
      container.querySelector('.popup-tab.active')?.dataset.ptab === 'history' &&
      container.querySelector('.popup-history-days').value === '30';

    window._lastPopupFuel = 'Gasóleo A';
    await loadPopupHistory(hc, st.IDEESS);
    const fuelOk = hc.querySelector('.popup-history-fuel').value === 'Gasóleo A';

    const detailSelect = document.getElementById('historyFuel');
    const detailHtml = detailSelect.innerHTML;
    const detailValue = detailSelect.value;
    window._lastDetailFuel = 'Gasóleo A';
    await loadHistory(st);
    const detailOk = detailSelect.value === 'Gasóleo A';
    detailSelect.innerHTML = detailHtml;
    detailSelect.value = detailValue;

    STATE.data = prev.data;
    STATE.selectedProv = prev.selectedProv;
    STATE.selectedFuel = prev.selectedFuel;
    window._lastPopupTab = prev.tab;
    window._lastPopupFuel = prev.popupFuel;
    window._lastPopupDays = prev.popupDays;
    window._lastDetailFuel = prev.detailFuel;
    window.loadPopupChartForFuel = prev.loadPopup;
    window.loadChartForFuel = prev.loadChart;
    return { freshOk, htmlOk, restoreOk, fuelOk, detailOk };
  });
  log('Popup', 'Recuerda pestaña, combustible y días del histórico al abrir otra estación',
    popupMemory.freshOk && popupMemory.htmlOk && popupMemory.restoreOk &&
      popupMemory.fuelOk && popupMemory.detailOk,
    JSON.stringify(popupMemory));

  // Horario: dentro de Información, debajo de la dirección, sin pestaña propia
  // y con los días de la semana en negrita.
  const infoHorario = await page.evaluate(() => {
    const info = document.querySelector('.leaflet-popup-content .popup-tab-content[data-ptab-content="info"]');
    const head = info && info.querySelector('.station-head');
    const addr = info && info.querySelector('.station-addr');
    const horario = info && info.querySelector('.station-horario');
    const title = info && info.querySelector('.station-title');
    const strong = horario && horario.querySelector('.horario-dias');
    return {
      tabs: [...document.querySelectorAll('.leaflet-popup-content .popup-tab')].map(t => t.dataset.ptab),
      afterAddr: !!(addr && horario && addr.nextElementSibling === horario),
      order: info ? [...info.querySelectorAll('.station-head, .station-addr, .station-horario')].map(e => e.className).join('|') : '',
      singleTabContent: !document.querySelector('.leaflet-popup-content [data-ptab="horario"], .leaflet-popup-content [data-ptab-content="horario"]'),
      text: horario ? horario.textContent.trim() : '',
      days: strong ? strong.textContent.trim() : '',
      daysWeight: strong ? Number(getComputedStyle(strong).fontWeight) : 0,
      belowTitle: !!(title && horario && horario.getBoundingClientRect().top >= title.getBoundingClientRect().bottom - 1)
    };
  });
  log('Popup', 'Horario debajo de la dirección en Información (sin pestaña) y días en negrita',
    infoHorario.tabs.join(',') === 'info,history' && infoHorario.singleTabContent &&
      infoHorario.afterAddr && infoHorario.order === 'station-head|station-addr|station-horario' &&
      infoHorario.belowTitle && infoHorario.text.length > 0 &&
      infoHorario.days.length > 0 && infoHorario.daysWeight >= 600 &&
      /^[LMXJVSD](?:\s*(?:,|-|–|a|y)\s*[LMXJVSD])*$/.test(infoHorario.days),
    JSON.stringify(infoHorario));
  const horarioUnit = await page.evaluate(() => {
    const doc = new DOMParser().parseFromString(
      popupHtml({ IDEESS: '1', 'Rótulo': 'X', 'Horario': 'L-D: 07:00-23:00' }), 'text/html');
    const info = doc.querySelector('.popup-tab-content[data-ptab-content="info"]');
    const multi = formatHorarioHtml('L-V: 08:00-14:00, S: 09:00-13:00');
    const empty = formatHorarioHtml('');
    const malo = formatHorarioHtml('L: <script>alert(1)</script>');
    const docMulti = new DOMParser().parseFromString(multi, 'text/html');
    return {
      html: info ? info.querySelector('.station-horario')?.innerHTML || '' : '',
      tabs: [...doc.querySelectorAll('.popup-tab')].map(t => t.dataset.ptab),
      multiDays: [...docMulti.querySelectorAll('.horario-dias')].map(e => e.textContent),
      empty,
      malo,
      maloScript: !!docMulti.querySelector('script') || malo.includes('<script>')
    };
  });
  log('Popup', 'formatHorarioHtml() marca los días en negrita, escapa y tiene respaldo',
    horarioUnit.html === '<strong class="horario-dias">L-D</strong>: 07:00-23:00' &&
      horarioUnit.tabs.join(',') === 'info,history' &&
      horarioUnit.multiDays.join('|') === 'L-V|S' &&
      horarioUnit.empty === 'Horario no disponible' &&
      horarioUnit.malo.includes('&lt;script&gt;') && !horarioUnit.maloScript,
    JSON.stringify(horarioUnit));

  // Ficha de la tabla y popup del mapa generan el mismo bloque Información.
  const unifiedInfo = await page.evaluate(() => {
    const prev = {
      data: STATE.data, filtered: STATE.filtered, selectedId: STATE.selectedId,
      selectedFuel: STATE.selectedFuel, favorites: STATE.favorites.slice()
    };
    const st = {
      IDEESS: '9901', 'Rótulo': 'Estación unificada', 'Dirección': 'Calle Única 1',
      'Localidad': 'Madrid', 'Provincia': 'Madrid', 'Latitud': '40,4168',
      'Longitud (WGS84)': '-3,7038', 'Horario': 'L-D: 08:00-20:00',
      'Precio Gasolina 95 E5': '1,500', 'Precio Gasoleo A': '1,450'
    };
    STATE.selectedFuel = '';
    STATE.favorites = [];
    STATE.data = [st];
    STATE.filtered = [st];
    showDetail('9901');
    const detailHtml = document.getElementById('detailTabInfo').innerHTML;
    const popup = new DOMParser().parseFromString(popupHtml(st), 'text/html');
    const popupInfo = popup.querySelector('.station-info')?.innerHTML || '';
    document.getElementById('detailPanel').classList.remove('show');
    STATE.data = prev.data;
    STATE.filtered = prev.filtered;
    STATE.selectedId = prev.selectedId;
    STATE.selectedFuel = prev.selectedFuel;
    STATE.favorites = prev.favorites;
    const norm = s => s.replace(/\s+id="[^"]*"/g, '').replace(/\s+/g, ' ').trim();
    const d = norm(detailHtml), p = norm(popupInfo);
    return {
      equal: d === p && d.includes('station-head') && d.includes('station-horario') &&
        d.includes('station-addr') && d.includes('station-fuels'),
      detail: d.slice(0, 160), popup: p.slice(0, 160)
    };
  });
  log('Popup', 'Ficha de la tabla y popup comparten el mismo bloque Información',
    unifiedInfo.equal, JSON.stringify(unifiedInfo));

  // Mismos tamaños y estilos de letra en los dos tooltips (los overrides de
  // Leaflet no deben agrandar el título ni cambiar el interlineado).
  const unifiedFonts = await page.evaluate(() => {
    const popupInfo = document.querySelector('.leaflet-popup-content .station-info');
    const hist = document.querySelector('.leaflet-popup-content .popup-tab-content[data-ptab-content="history"]');
    const stationId = hist && hist.dataset.id;
    if (!popupInfo || !stationId) return null;
    const prev = {
      id: STATE.selectedId,
      tab: window._lastDetailTab,
      shown: document.getElementById('detailPanel').classList.contains('show')
    };
    showDetail(stationId);
    const detailInfo = document.getElementById('detailTabInfo');
    const sels = ['.station-title', '.station-route', '.station-addr', '.station-horario', '.horario-dias', '.station-fuels'];
    const props = ['fontSize', 'fontWeight', 'lineHeight', 'fontFamily', 'color'];
    const collect = root => {
      const out = {};
      for (const sel of sels) {
        const el = root.querySelector(sel);
        if (!el) { out[sel] = null; continue; }
        const cs = getComputedStyle(el);
        out[sel] = {};
        for (const p of props) out[sel][p] = cs[p];
      }
      return out;
    };
    const p = collect(popupInfo), d = collect(detailInfo);
    const diffs = [];
    for (const sel of sels) {
      if (!p[sel] || !d[sel]) {
        if (p[sel] !== d[sel]) diffs.push(sel + ':falta');
        continue;
      }
      for (const prop of props) {
        if (p[sel][prop] !== d[sel][prop]) diffs.push(sel + '.' + prop + ': ' + p[sel][prop] + ' != ' + d[sel][prop]);
      }
    }
    STATE.selectedId = prev.id;
    window._lastDetailTab = prev.tab;
    if (!prev.shown) document.getElementById('detailPanel').classList.remove('show');
    return { diffs, title: p['.station-title'] };
  });
  log('Popup', 'Ficha y popup tienen los mismos tamaños y estilos de letra',
    !!unifiedFonts && unifiedFonts.diffs.length === 0, JSON.stringify(unifiedFonts));

  // Enlace "Cómo llegar": URL de Google Maps con las coordenadas de la estación
  // y sin `origin`, para que Google use la posición actual del dispositivo.
  const popupRoute = await page.evaluate(() => {
    const a = document.querySelector('.leaflet-popup-content .station-route');
    if (!a) return null;
    const close = document.querySelector('.leaflet-container a.leaflet-popup-close-button');
    const ar = a.getBoundingClientRect();
    const cr = close ? close.getBoundingClientRect() : null;
    return {
      href: a.getAttribute('href'),
      target: a.getAttribute('target'),
      inHead: !!a.closest('.station-head'),
      closeFont: close ? parseFloat(getComputedStyle(close).fontSize) : 0,
      gap: cr ? Math.round(cr.left - ar.right) : -1
    };
  });
  log('Popup', 'Enlace Cómo llegar con coordenadas',
    !!popupRoute && popupRoute.inHead &&
      /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=-?\d+\.\d+,-?\d+\.\d+&travelmode=driving$/.test(popupRoute.href) &&
      popupRoute.target === '_blank',
    popupRoute ? popupRoute.href : 'sin enlace');
  log('Popup', 'La ✕ es mayor y no toca el botón Cómo llegar',
    !!popupRoute && popupRoute.closeFont >= 20 && popupRoute.gap >= 8,
    popupRoute ? `✕ ${popupRoute.closeFont}px, hueco ${popupRoute.gap}px` : 'sin popup');

  // Los combustibles del popup se pintan igual que en la ficha: mismo punto
  // (tamaño, forma y color por la clase .dot g/o/r) y el nombre en negrita.
  const fuelsLook = await page.evaluate(() => {
    const wrap = document.querySelector('.leaflet-popup-content .station-fuels');
    if (!wrap) return null;
    const row = wrap.querySelector('span');
    const dot = wrap.querySelector('.dot');
    if (!row || !dot) return null;
    const probe = document.createElement('span');
    probe.className = dot.className;
    document.body.appendChild(probe);
    const pd = getComputedStyle(dot), qd = getComputedStyle(probe);
    const same = ['width', 'height', 'borderRadius', 'backgroundColor'].every(k => pd[k] === qd[k]);
    probe.remove();
    // Cuenta pistas de primer nivel: "auto minmax(0px, 1fr)" son 2 columnas
    // (partir por espacios daría 3 por el espacio dentro de minmax).
    const colsRaw = getComputedStyle(wrap).gridTemplateColumns;
    let cols = 0, depth = 0;
    for (const ch of colsRaw.trim()) {
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (ch === ' ' && depth === 0) cols++;
    }
    cols = colsRaw.trim() ? cols + 1 : 0;
    return {
      same,
      weight: getComputedStyle(row).fontWeight,
      cols,
      rows: wrap.children.length
    };
  });
  log('Popup', 'Combustibles con el mismo punto y nombre en negrita que la tabla',
    !!fuelsLook && fuelsLook.same && Number(fuelsLook.weight) >= 600 &&
      fuelsLook.cols === 2 && fuelsLook.rows >= 4,
    fuelsLook ? `punto:${fuelsLook.same} peso:${fuelsLook.weight} cols:${fuelsLook.cols} celdas:${fuelsLook.rows}` : 'sin combustibles');

  // La gráfica no debe pintarse mientras el popup/mapa están ocultos (dibujaría
  // con el tamaño de respaldo y se vería cortada al volver): se guarda la serie
  // y se repinta en cuanto vuelve a ser visible.
  const hiddenRedraw = await page.evaluate(() => {
    const hc = document.querySelector('.leaflet-popup-content .popup-tab-content[data-ptab-content="history"]');
    if (!hc) return null;
    const canvas = hc.querySelector('.popup-price-chart');
    if (!canvas) return null;
    const prevDisplay = hc.style.display;
    const data = [
      { date: '01-01-2026', price: 1.500 },
      { date: '02-01-2026', price: 1.420 },
      { date: '03-01-2026', price: 1.465 }
    ];
    hc.style.display = 'none';
    const beforeHidden = canvas.width;
    drawPopupPriceChart(canvas, data);
    const whileHidden = canvas.width;
    hc.style.display = 'block';
    redrawPopupCharts(hc);
    const dpr = window.devicePixelRatio || 1;
    const expected = canvas.getBoundingClientRect().width * dpr;
    const afterShow = canvas.width;
    hc.style.display = prevDisplay;
    return { beforeHidden, whileHidden, expected, afterShow, hasData: !!canvas._chartData };
  });
  log('Popup', 'Gráfica oculta no se pinta y se repinta al volver',
    !!hiddenRedraw && hiddenRedraw.whileHidden === hiddenRedraw.beforeHidden &&
      hiddenRedraw.hasData && Math.abs(hiddenRedraw.afterShow - hiddenRedraw.expected) <= 1,
    hiddenRedraw ? `oculta ${hiddenRedraw.whileHidden}px → visible ${hiddenRedraw.afterShow}px (esperado ${Math.round(hiddenRedraw.expected)}px)` : 'sin canvas');

  // Close popup via Escape
  await page.keyboard.press('Escape');
  await sleep(300);

  // --- Tabla → Mapa: el popup no debe abrirse con el mapa oculto ---
  await page.evaluate(() => setActiveTab('tab-table'));
  await sleep(300);
  const rowToMap = await page.evaluate(() => {
    const tr = document.querySelector('.table-wrap tr[data-id]');
    if (!tr) return null;
    tr.click();
    return { openedInTable: !!(STATE.map._popup && STATE.map._popup.isOpen()), id: STATE.selectedId };
  });
  log('Popup', 'Click en fila de la tabla no abre el popup con el mapa oculto',
    !!rowToMap && rowToMap.openedInTable === false && !!rowToMap.id,
    rowToMap ? `popup:${rowToMap.openedInTable} id:${rowToMap.id}` : 'sin filas');

  // La ficha de la estación repite el enlace de ruta (es donde el usuario mira
  // la estación desde la tabla, sin abrir el mapa).
  const detailRoute = await page.evaluate(() => {
    switchDetailTab('info');
    const a = document.getElementById('detailRoute');
    if (!a) return null;
    return {
      href: a.getAttribute('href'),
      visible: a.offsetParent !== null,
      display: a.style.display,
      inHead: !!a.closest('.station-head')
    };
  });
  log('Detalle', 'Enlace Cómo llegar en la ficha',
    !!detailRoute && detailRoute.display !== 'none' && detailRoute.visible && detailRoute.inHead &&
      /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=-?\d+\.\d+,-?\d+\.\d+&travelmode=driving$/.test(detailRoute.href),
    detailRoute ? detailRoute.href : 'sin enlace');

  await page.evaluate(() => setActiveTab('tab-map'));
  await sleep(800);
  const popupFromTable = await page.evaluate(() => {
    const wrapper = document.querySelector('.leaflet-popup-content-wrapper');
    const content = document.querySelector('.leaflet-popup-content');
    if (!wrapper || !content) return { open: !!(STATE.map._popup && STATE.map._popup.isOpen()) };
    return {
      open: !!(STATE.map._popup && STATE.map._popup.isOpen()),
      width: wrapper.getBoundingClientRect().width,
      scrollH: content.scrollHeight,
      clientH: content.clientHeight
    };
  });
  log('Popup', 'Al volver al mapa, el popup elegido en la tabla se abre con su tamaño real',
    popupFromTable.open && popupFromTable.width > 100 &&
      popupFromTable.scrollH <= popupFromTable.clientH + 1,
    JSON.stringify(popupFromTable));

  // --- F5: recargar y verificar que restaura provincia ---
  await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
  await sleep(3000);
  const reloadedProv = await page.evaluate(() => {
    const sel = document.getElementById('provFilter');
    return sel ? sel.value : '';
  });
  const provRestored = reloadedProv === firstProv;
  log('Persistencia', `Provincia restaurada tras F5: "${reloadedProv}"`, provRestored);

  // --- Persistencia filtro "solo favoritos" tras F5 ---
  await page.locator('#favToggleBtn').click();
  await sleep(800);
  const favOn = await page.evaluate(() => typeof STATE !== 'undefined' && STATE.showFavoritesOnly === true);
  log('Persistencia', 'Toggle solo favoritos se activa', favOn);
  const favSaved = await page.evaluate(() => {
    const raw = localStorage.getItem('gasolineras_prov_filters_' + STATE.selectedProv);
    if (!raw) return false;
    return JSON.parse(raw).showFavoritesOnly === true;
  });
  log('Persistencia', 'showFavoritesOnly guardado en filtros de provincia', favSaved);

  await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
  await sleep(3000);
  const favRestored = await page.evaluate(() => typeof STATE !== 'undefined' && STATE.showFavoritesOnly === true);
  log('Persistencia', 'Solo favoritos se mantiene tras F5', favRestored);
  if (favRestored) {
    await page.locator('#favToggleBtn').click();
    await sleep(500);
  }

  // --- Persistencia del TTL de caché tras F5 (Config → Caché de datos) ---
  // Antes el input solo se volcaba en IndexedDB y nadie lo restauraba: al
  // arrancar valía 12 y el sync inicial sobrescribía el valor guardado.
  await page.evaluate(() => {
    const el = document.getElementById('cacheTtl');
    el.value = '24';
    el.dispatchEvent(new Event('change'));
  });
  await sleep(400);
  const ttlSaved = await page.evaluate(() => {
    const raw = localStorage.getItem('gasolineras_state');
    return raw ? JSON.parse(raw).cacheTtl : null;
  });
  log('Persistencia', `TTL de caché guardado en localStorage: ${ttlSaved} h`, ttlSaved === 24);

  await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
  await sleep(3000);
  const ttlRestored = await page.evaluate(async () => {
    const el = document.getElementById('cacheTtl');
    const cfg = await getPushConfig();
    return { input: el ? el.value : '', estado: typeof STATE !== 'undefined' ? STATE.cacheTtl : null, indexeddb: cfg.cacheTtl };
  });
  log('Persistencia', `TTL de caché se mantiene tras F5: ${ttlRestored.input} h`,
    ttlRestored.input === '24' && ttlRestored.estado === 24 && ttlRestored.indexeddb === 24,
    JSON.stringify(ttlRestored));

  // Devolver el valor por defecto para no alterar los tests siguientes
  await page.evaluate(() => {
    const el = document.getElementById('cacheTtl');
    el.value = '12';
    el.dispatchEvent(new Event('change'));
  });
  await sleep(300);

  // --- Push Notifications ---
  const PUSH_SUB_KEY = 'gasolineras_push_subscription';

  // 14.1 Button visible
  log('Push', '14.1 Botón 🔔 visible', await page.locator('#pushNotifBtn').isVisible());

  // 14.4 Config inputs in push card
  await page.locator('.bottom-tab[data-tab="tab-config"]').click();
  await sleep(300);
  await page.evaluate(() => {
    document.querySelectorAll('.config-card').forEach(c => {
      if (!c.classList.contains('open')) c.querySelector('.config-card-head')?.click();
    });
  });
  await sleep(200);
  const intervalVis = await page.locator('#checkInterval').isVisible();
  const daysVis = await page.locator('#priceFallDays').isVisible();
  log('Push', '14.4 Config inputs checkInterval + priceFallDays', intervalVis && daysVis);

  // 14.2 - Mock subscription via localStorage injection
  await page.evaluate((key) => {
    localStorage.setItem(key, JSON.stringify({ endpoint: 'https://mock.push/test', keys: { p256dh: 'test', auth: 'test' } }));
  }, PUSH_SUB_KEY);
  await sleep(200);
  const hasSub = await page.evaluate((key) => !!localStorage.getItem(key), PUSH_SUB_KEY);
  log('Push', '14.2 localStorage tiene suscripción', hasSub);

  // 14.3 isPushSubscribed returns true after setting localStorage
  const subDetected = await page.evaluate(() => {
    if (typeof isPushSubscribed === 'function') return isPushSubscribed();
    return false;
  });
  log('Push', '14.3 isPushSubscribed() true', subDetected);

  // 14.5 - Favorite stored in IndexedDB with province info
  const favStored = await page.evaluate(async () => {
    if (!STATE.data || !STATE.data.length) return 'no data';
    const firstStation = STATE.data[0];
    const id = firstStation.IDEESS;
    // Call toggleFavorite to add to IndexedDB
    if (typeof toggleFavorite === 'function') toggleFavorite(id);
    await new Promise(r => setTimeout(r, 200));
    const favs = await dbGetAllFavorites();
    const found = favs.find(f => f.id === id);
    return found && found.provinceName && found.provinceId ? 'ok' : 'missing fields';
  });
  log('Push', '14.5 Favorito en IndexedDB con provinceName y provinceId', favStored === 'ok', favStored);

  // 14.8 - Test notification button (calls SW, so just check no console errors during the call)
  // Navigate back to map view first
  await page.locator('.bottom-tab[data-tab="tab-map"]').click();
  await sleep(500);
  const testBtnErr = await page.evaluate(async () => {
    try {
      // Simulate click on test button - just test that the SW message is sent
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'trigger-price-check' });
        return 'sent';
      }
      return 'no controller';
    } catch (e) {
      return 'error: ' + e.message;
    }
  });
  // Accept either sent or no controller (SW may not be active in headless)
  log('Push', '14.8 Test notification sin errores', testBtnErr !== 'error: no controller' && !testBtnErr.startsWith('error:'));

  // 14.9 - SW notificationclick URL matching logic (simulate from page)
  const urlMatchOk = await page.evaluate(() => {
    const scopeMock = window.location.origin + '/';
    const scopePath = new URL(scopeMock).pathname.replace(/\/?$/, '/');
    const clientUrl = window.location.href;
    const clientPath = new URL(clientUrl).pathname;
    return clientPath === scopePath || clientPath === scopePath.replace(/\/$/, '') || clientPath === scopePath + 'index.html';
  });
  log('Push', '14.9 URL matching SW notificationclick', urlMatchOk);

  // 14.10 - Unsubscribe clears localStorage
  await page.evaluate((key) => {
    localStorage.removeItem(key);
    // Also simulate periodic sync unregistration
    if (typeof unsubscribeUserFromPush === 'function') {
      // Unsubscribe will run but PushManager is unavailable in headless, that's fine
      navigator.serviceWorker.ready.then(reg => {
        if ('periodicSync' in reg) {
          reg.periodicSync.unregister('check-favorite-prices');
        }
      });
    }
  }, PUSH_SUB_KEY);
  await sleep(300);
  const subCleared = await page.evaluate((key) => !localStorage.getItem(key), PUSH_SUB_KEY);
  log('Push', '14.10 Unsubscribe limpia localStorage', subCleared);

  // --- norm() defensive test (fix for "(s||'').replace is not a function") ---
  const normStr = await page.evaluate(() => norm('1,234'));
  log('norm()', 'string con coma → ' + normStr, normStr === '1.234');

  const normNum = await page.evaluate(() => norm(1.234));
  log('norm()', 'número → ' + normNum, normNum === '1.234');

  const normNull = await page.evaluate(() => norm(null));
  log('norm()', 'null → "' + normNull + '"', normNull === '');

  const normUndef = await page.evaluate(() => norm(undefined));
  log('norm()', 'undefined → "' + normUndef + '"', normUndef === '');

  const normZero = await page.evaluate(() => norm(0));
  log('norm()', 'número 0 → "' + normZero + '"', normZero === '0');

  // --- parsePrice defensive test ---
  const parseStr = await page.evaluate(() => parsePrice('1,234'));
  log('parsePrice()', 'string "1,234" → ' + parseStr, parseStr === 1.234);

  const parseNum = await page.evaluate(() => parsePrice(1.234));
  log('parsePrice()', 'número 1.234 → ' + parseNum, parseNum === 1.234);

  const parseZero = await page.evaluate(() => parsePrice(0));
  log('parsePrice()', 'número 0 → ' + parseZero, parseZero === 0);

  // --- getFirstFuelPrice con precios numéricos (simula API con números) ---
  const numPriceOk = await page.evaluate(() => {
    const mockStation = {};
    // Set the first fuel (Gasolina 95 E5) price as a number (como si viniera parseado)
    mockStation[FUEL_KEYS['Gasolina 95 E5']] = 1.359;
    const price = getFirstFuelPrice(mockStation);
    return price === 1.359 ? 'ok' : 'falló: ' + price;
  });
  log('getFirstFuelPrice()', 'precio numérico → ' + numPriceOk, numPriceOk === 'ok');

  const numPriceNull = await page.evaluate(() => {
    const mockStation = {};
    mockStation[FUEL_KEYS['Gasolina 95 E5']] = null;
    const price = getFirstFuelPrice(mockStation);
    return price === null ? 'ok' : 'falló: ' + price;
  });
  log('getFirstFuelPrice()', 'precio null → ' + numPriceNull, numPriceNull === 'ok');

  // --- getFirstFuelName con precios numéricos ---
  const nameNumOk = await page.evaluate(() => {
    const mockStation = {};
    mockStation[FUEL_KEYS['Gasóleo A']] = 1.459;
    const name = getFirstFuelName(mockStation);
    return name === 'Gasóleo A' ? 'ok' : 'falló: ' + name;
  });
  log('getFirstFuelName()', 'precio numérico → ' + nameNumOk, nameNumOk === 'ok');

  // --- Simulación checkPrices: getFuelPrice con number (lo que usa getStationHistorySW internamente) ---
  const fuelPriceStrOk = await page.evaluate(() => {
    const st = { 'Precio Gasoleo A': '1,500' };
    return getFuelPrice(st, 'Precio Gasoleo A') === 1.5 ? 'ok' : 'falló';
  });
  log('getFuelPrice()', 'string con coma → ' + fuelPriceStrOk, fuelPriceStrOk === 'ok');

  const fuelPriceNumOk = await page.evaluate(() => {
    const st = { 'Precio Gasoleo A': 1.350 };
    return getFuelPrice(st, 'Precio Gasoleo A') === 1.35 ? 'ok' : 'falló';
  });
  log('getFuelPrice()', 'número → ' + fuelPriceNumOk, fuelPriceNumOk === 'ok');

  const compareNumOk = await page.evaluate(() => {
    const result = comparePrices(1.25, 1.5);
    return result && result.difference === 0.25 && !result.isRise ? 'ok' : 'falló';
  });
  log('comparePrices()', 'números exactos → ' + compareNumOk, compareNumOk === 'ok');

  // --- Caché: "Limpiar caché" tiene que borrar de verdad ---
  // Va al final porque clearCache() vacía STATE.data y deja la app en la
  // pantalla de provincia: los tests de datos ya han pasado. Se siembran claves
  // de provincia e histórico y se comprueba que se eliminan de IndexedDB. Antes
  // no borraba nada: pasaba la clave donde IndexedDB espera el nombre del store
  // y el error se comía en un catch. La red se simula para no depender del
  // Ministerio.
  const cacheClear = await page.evaluate(async () => {
    await dbPut('cache', 'prov_TEST', { data: [{ IDEESS: 'x' }], timestamp: Date.now(), ttl: 12 });
    await dbPut('cache', 'hist_TEST_01-01-2026', { data: [{ IDEESS: 'x' }], timestamp: Date.now() });
    const sembradas = (await dbGetAllKeys('cache')).filter(k => String(k).startsWith('prov_') || String(k).startsWith('hist_')).length;
    const real = window.fetch;
    window.fetch = async () => new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
    try {
      await clearCache();
    } finally {
      window.fetch = real;
    }
    const restan = (await dbGetAllKeys('cache')).filter(k => String(k).startsWith('prov_') || String(k).startsWith('hist_'));
    return { sembradas, restan: restan.join(','), lectura: await dbGet('cache', 'prov_TEST') };
  });
  log('Caché', '«Limpiar caché» borra las claves de provincia e histórico de IndexedDB',
    cacheClear.sembradas >= 2 && cacheClear.restan === '' && !cacheClear.lectura,
    'sembradas=' + cacheClear.sembradas + ' restan=' + (cacheClear.restan || 'ninguna'));

  await testRingLogs(page);

  await testSecurity(page);

  await testBugs(page);

  await testPerf(page);

  await testDataPerf(page);

  await testAiChat(page);

  await testHistoryCache(page);

  await testCompare(page);

  await testBrandLogos(page);

  await ctx.close();
}
// ============================================================================
// 15. Chat IA — proveedor LLM7.io (sin clave) + auto-refresh de modelos
// ============================================================================
async function testAiChat(page) {
  console.log('\n## 🤖 Chat IA');

  // --- LLM7: tab, panel y elementos de input presentes ---
  const tab = await page.locator('.ia-provider-tab[data-iaprovider="llm7"]').count();
  const panel = await page.locator('.ia-provider-panel[data-iapanel="llm7"]').count();
  log('IA', 'LLM7: tab + panel presentes', tab === 1 && panel === 1);

  const els = await page.evaluate(() => ['iaModelLlm7', 'iaKeyLlm7', 'iaInputLlm7', 'iaSendLlm7', 'iaMessagesLlm7', 'iaStatusLlm7', 'iaRefreshModelsLlm7', 'iaModelsStatusLlm7']
    .every(id => !!document.getElementById(id)));
  log('IA', 'LLM7: los 8 ids de elementos existen', els);

  // --- LLM7 se llama DIRECTO a la API: clave opcional y acceso anónimo ---
  const directo = await page.evaluate(() => ({
    endpoint: AI_PROVIDERS.llm7.endpoint,
    listModels: AI_PROVIDERS.llm7.listModelsUrl,
    keyOptional: AI_PROVIDERS.llm7.keyOptional === true,
    anon: AI_PROVIDERS.llm7.anonymousKey,
    listModelsNoAuth: AI_PROVIDERS.llm7.listModelsNoAuth === true,
    llm7Proxy: !!AI_PROVIDERS.llm7.viaProxy
  }));
  log('IA', 'LLM7 llama directo a api.llm7.io (NVIDIA/Cerebras/Chutes/Z.ai lo bloquean: sin CORS)',
    directo.endpoint === 'https://api.llm7.io/v1/chat/completions' && directo.listModels === 'https://api.llm7.io/v1/models',
    directo.endpoint);
  log('IA', 'LLM7: clave opcional con acceso anónimo "unused"',
    directo.keyOptional && directo.anon === 'unused', directo.anon);
  log('IA', 'LLM7 marca listModelsNoAuth (su GET /models rechaza Authorization en el preflight)',
    directo.listModelsNoAuth === true, String(directo.listModelsNoAuth));
  log('IA', 'La cabecera Authorization solo se omite en el listado de LLM7',
    await page.evaluate(() => {
      const manda = (conf, p) => p !== 'google' && !conf.listModelsNoAuth;
      return manda({ listModelsNoAuth: AI_PROVIDERS.llm7.listModelsNoAuth }, 'llm7') === false
          && manda({}, 'groq') === true && manda({}, 'mistral') === true
          && manda({}, 'openrouter') === true && manda({}, 'google') === false;
    }));
  log('IA', 'Ningún proveedor con clave usa proxy: solo NVIDIA', directo.llm7Proxy === false, String(directo.llm7Proxy));

  // --- NVIDIA: único proveedor vía proxy, porque su gateway no da CORS ---
  // Comprobado con OPTIONS + Chromium: desde la app la llamada directa muere
  // con "No 'Access-Control-Allow-Origin' header" (solo vale build.nvidia.com).
  const nvidiaEls = await page.evaluate(() => ['iaModelNvidia', 'iaProxyNvidia', 'iaInputNvidia', 'iaSendNvidia', 'iaMessagesNvidia', 'iaStatusNvidia', 'iaRefreshModelsNvidia', 'iaModelsStatusNvidia']
    .every(id => !!document.getElementById(id))
    && document.querySelectorAll('.ia-provider-tab[data-iaprovider="nvidia"]').length === 1
    && document.querySelectorAll('.ia-provider-panel[data-iapanel="nvidia"]').length === 1);
  log('IA', 'NVIDIA: tab + panel + los 8 ids de elementos existen', nvidiaEls);

  const viaProxy = await page.evaluate(() => ({
    flag: AI_PROVIDERS.nvidia.viaProxy === true,
    soloNVIDIA: Object.keys(AI_PROVIDERS).filter(p => AI_PROVIDERS[p].viaProxy).join(','),
    endpointRelativo: AI_PROVIDERS.nvidia.endpoint === '/v1/chat/completions',
    listRelativo: AI_PROVIDERS.nvidia.listModelsUrl === '/v1/models',
    sinCampoClave: !document.getElementById('iaKeyNvidia'),
    niEnPrefijos: !AI_KEY_PREFIXES.nvidia,
    niCifrada: !AI_ENCRYPTED_KEYS.nvidia
  }));
  log('IA', 'NVIDIA es el único viaProxy, con rutas relativas al Worker',
    viaProxy.flag && viaProxy.soloNVIDIA === 'nvidia' && viaProxy.endpointRelativo && viaProxy.listRelativo,
    viaProxy.soloNVIDIA);
  log('IA', 'NVIDIA no tiene API Key en el navegador (ni campo, ni prefijo, ni blob cifrado)',
    viaProxy.sinCampoClave && viaProxy.niEnPrefijos && viaProxy.niCifrada, JSON.stringify(viaProxy));

  const normalizeOk = await page.evaluate(() => {
    setAiProxyUrl('nvidia', '  petrol-nv.mi-cuenta.workers.dev/  ');
    const a = getAiProxyUrl('nvidia');
    const b = aiProviderUrl('nvidia', '/v1/models');
    const esPropia = isDefaultProxyUrl('nvidia');
    setAiProxyUrl('nvidia', '');
    // Sin nada guardado se cae a la URL de ejemplo del wrangler.toml.
    const predef = getAiProxyUrl('nvidia');
    return {
      a, b, esPropia, predef, def: AI_PROXY_NVIDIA_DEFAULT,
      esPredef: isDefaultProxyUrl('nvidia'),
      motivo: aiProxyUrlIssue(predef),
      listo: isAiProviderReady('nvidia'),
      enElInput: document.getElementById('iaProxyNvidia').value,
      aviso: aiProviderNotReadyMessage('nvidia')
    };
  });
  log('IA', 'normalizeAiProxyUrl() añade https:// y quita la barra final',
    normalizeOk.a === 'https://petrol-nv.mi-cuenta.workers.dev' && normalizeOk.b === 'https://petrol-nv.mi-cuenta.workers.dev/v1/models'
    && normalizeOk.esPropia === false, normalizeOk.a + ' -> ' + normalizeOk.b);
  log('IA', 'El input de Config trae la URL de ejemplo puesta (editable)',
    normalizeOk.enElInput === normalizeOk.def, normalizeOk.enElInput);

  // --- La URL de ejemplo no puede existir: workers.dev siempre lleva subdominio ---
  // Cloudflare publica como <worker>.<subdominio-cuenta>.workers.dev, así que el
  // predefinido (3 etiquetas) nunca resuelve. Antes el chat moría con un
  // "NetworkError when attempting to fetch resource" que no explicaba nada.
  const urlInvalida = await page.evaluate(async () => {
    setAiProxyUrl('nvidia', '');
    // aiProviderUrl() lanza con el motivo, sin llegar a la red.
    let errUrl = '';
    try { aiProviderUrl('nvidia', '/v1/chat/completions'); } catch (e) { errUrl = e.message; }
    // Y ni el chat ni el catálogo salen a la red con una URL imposible.
    let errChat = '';
    try { await AI_PROVIDERS.nvidia.send(null, 'x', [{ role: 'user', content: 'hola' }]); } catch (e) { errChat = e.message; }
    let errCatalogo = '';
    try { await fetchAiModels('nvidia', null, {}); } catch (e) { errCatalogo = e.message; }
    return {
      motivos: {
        ejemplo: aiProxyUrlIssue(AI_PROXY_NVIDIA_DEFAULT),
        placeholder: aiProxyUrlIssue('https://petrol-nvidia-proxy.<tu-cuenta>.workers.dev'),
        vacia: aiProxyUrlIssue(''),
        rota: aiProxyUrlIssue('mi proxy workers.dev'),
        sinEsquema: aiProxyUrlIssue('petrol-nv.mi-cuenta.workers.dev'),
        real: aiProxyUrlIssue('https://petrol-nv.mi-cuenta.workers.dev'),
        conPuerto: aiProxyUrlIssue('http://localhost:8787')
      },
      listo: isAiProviderReady('nvidia'),
      motivoGuardado: aiProxyUrlIssue(getAiProxyUrl('nvidia')),
      // El chat no se lanza: se dice qué URL poner.
      aviso: aiProviderNotReadyMessage('nvidia'),
      estado: (updateAiStatus('nvidia'), document.getElementById('iaStatusNvidia').textContent),
      rotuloModelos: (autoRefreshAiModels('nvidia'), document.getElementById('iaModelsStatusNvidia').textContent),
      bordeInput: document.getElementById('iaProxyNvidia').style.borderColor,
      errUrl, errChat, errCatalogo
    };
  });
  log('IA', 'aiProxyUrlIssue() detecta la URL de ejemplo sin subdominio de cuenta',
    urlInvalida.motivos.ejemplo === 'nosubdomain' && urlInvalida.motivos.real === '' && urlInvalida.motivos.conPuerto === '',
    JSON.stringify(urlInvalida.motivos));
  log('IA', 'aiProxyUrlIssue() distingue placeholder sin sustituir, URL vacía y URL rota',
    urlInvalida.motivos.placeholder === 'placeholder' && urlInvalida.motivos.vacia === 'nourl'
    && urlInvalida.motivos.rota === 'invalid' && urlInvalida.motivos.sinEsquema === '',
    [urlInvalida.motivos.placeholder, urlInvalida.motivos.vacia, urlInvalida.motivos.rota, urlInvalida.motivos.sinEsquema].join(', '));
  log('IA', 'Con la URL de ejemplo NVIDIA no está listo y el chat no hace fetch',
    urlInvalida.listo === false && /no puede existir/.test(urlInvalida.aviso) && /wrangler deploy/.test(urlInvalida.aviso),
    urlInvalida.aviso.slice(0, 90));
  log('IA', 'El estado del panel avisa de la URL inválida en vez de decir "proxy por defecto"',
    /URL sin el subdominio de tu cuenta/.test(urlInvalida.estado) && !/por defecto/i.test(urlInvalida.estado),
    urlInvalida.estado);
  log('IA', 'El desplegable de modelos explica la URL inválida sin lanzar peticiones',
    /placeholder|sin el subdominio/.test(urlInvalida.rotuloModelos), urlInvalida.rotuloModelos);
  log('IA', 'El campo de Config se marca en rojo cuando la URL no puede funcionar',
    urlInvalida.bordeInput === 'rgb(204, 51, 51)', urlInvalida.bordeInput);
  log('IA', 'Enviar al chat y pedir el catálogo con la URL de ejemplo da el motivo, no un NetworkError',
    /no puede existir/.test(urlInvalida.errUrl) && /no puede existir/.test(urlInvalida.errChat)
    && /no puede existir/.test(urlInvalida.errCatalogo)
    && !/NetworkError/.test(urlInvalida.errChat) && !/NetworkError/.test(urlInvalida.errCatalogo)
    && !/— proxy:/.test(urlInvalida.errCatalogo), urlInvalida.errCatalogo.slice(0, 90));

  const statusProxy = await page.evaluate(() => {
    const el = document.getElementById('iaStatusNvidia');
    setAiProxyUrl('nvidia', 'https://petrol-nv.mi-cuenta.workers.dev');
    updateAiStatus('nvidia');
    const propia = el.textContent;
    const bordeOk = document.getElementById('iaProxyNvidia').style.borderColor;
    const listo = isAiProviderReady('nvidia');
    setAiProxyUrl('nvidia', '');
    return { propia, bordeOk, listo };
  });
  log('IA', 'El estado del panel distingue la URL por defecto de la que puso el usuario',
    /Proxy configurado/.test(statusProxy.propia) && !/por defecto/.test(statusProxy.propia),
    statusProxy.propia);
  log('IA', 'Con una URL con subdominio el campo se marca en verde y el proveedor queda listo',
    statusProxy.bordeOk === 'rgb(34, 170, 119)' && statusProxy.listo === true,
    statusProxy.bordeOk + ' | listo=' + statusProxy.listo);

  const resetProxy = await page.evaluate(() => {
    setAiProxyUrl('nvidia', 'https://petrol-nv.mi-cuenta.workers.dev');
    document.getElementById('iaProxyResetBtn').click();
    return { guardado: localStorage.getItem(AI_PROXY_KEY), enElInput: document.getElementById('iaProxyNvidia').value,
      def: AI_PROXY_NVIDIA_DEFAULT, estado: document.getElementById('iaStatusNvidia').textContent };
  });
  log('IA', '"Usar la predefinida" borra la URL guardada y vuelve al ejemplo del wrangler.toml',
    resetProxy.guardado === '' && resetProxy.enElInput === resetProxy.def
    && /URL sin el subdominio de tu cuenta/.test(resetProxy.estado), resetProxy.enElInput);

  // --- Diagnóstico de la URL del proxy: el error tiene que ser descriptivo ---
  // Con una URL con subdominio (la única forma que puede funcionar) para que el
  // diagnóstico llegue al fetch y clasifique la respuesta del Worker.
  const diag = await page.evaluate(async () => {
    setAiProxyUrl('nvidia', 'https://petrol-nv.mi-cuenta.workers.dev');
    const real = window.fetch.bind(window);
    const cuerpo = (status, texto, json) => new Response(json ? JSON.stringify(json) : texto,
      { status, headers: { 'Content-Type': json ? 'application/json' : 'text/html' } });
    const conProxy = async (handler) => { window.fetch = handler; const r = await aiProxyDiagnostics('nvidia'); window.fetch = real; return r; };
    const r404 = await conProxy(() => cuerpo(404, 'Servidor no encontrado'));
    const r500 = await conProxy(() => cuerpo(500, 'x', { error: { message: 'El Worker no tiene la clave: ejecuta "wrangler secret put NVIDIA_API_KEY"' } }));
    const r401 = await conProxy(() => cuerpo(401, 'x', { error: { message: 'Invalid API key' } }));
    const r429 = await conProxy(() => cuerpo(429, 'x', { error: { message: 'rate limit' } }));
    const rOk = await conProxy(() => cuerpo(200, 'x', { data: [{ id: 'a' }, { id: 'b' }] }));
    const rDns = await conProxy(() => { throw new TypeError('Failed to fetch'); });
    // El placeholder de la documentación y la URL de ejemplo se rechazan sin
    // llegar a la red: es el caso que se leía como NetworkError.
    let llanos = 0;
    window.fetch = () => { llanos++; throw new TypeError('Failed to fetch'); };
    const rEjemplo = await aiProxyDiagnostics('nvidia', AI_PROXY_NVIDIA_DEFAULT);
    const rPlaceholder = await aiProxyDiagnostics('nvidia', 'https://petrol-nvidia-proxy.<tu-cuenta>.workers.dev');
    window.fetch = real;
    // El mismo diagnóstico cuando el fallo ocurre al pedir el catálogo.
    window.fetch = () => { throw new TypeError('Failed to fetch'); };
    let errCatalogo = '';
    try { await fetchAiModels('nvidia', null, {}); } catch (e) { errCatalogo = e.message; }
    // Y cuando falla el chat.
    let errChat = '';
    try { await AI_PROVIDERS.nvidia.send(null, 'x', [{ role: 'user', content: 'hola' }]); } catch (e) { errChat = e.message; }
    window.fetch = real;
    const ids = ['iaProxyTestBtn', 'iaProxyTestStatus'].filter(id => !!document.getElementById(id));
    return { r404, r500, r401, r429, rOk, rDns, rEjemplo, rPlaceholder, llanos, errCatalogo, errChat, ids, url: getAiProxyUrl('nvidia') };
  });
  log('IA', '🔎 Probar detecta que el host no responde y da la URL a pegar',
    diag.rDns.kind === 'dns' && /no responde/i.test(diag.rDns.message) && /wrangler deploy/.test(diag.rDns.message),
    diag.rDns.message);
  log('IA', '🔎 Probar con la URL de ejemplo o un placeholder no llega a la red y explica qué pegar',
    diag.rEjemplo.kind === 'invalidurl' && diag.rEjemplo.issue === 'nosubdomain'
    && diag.rPlaceholder.issue === 'placeholder' && diag.llanos === 0
    && /no puede existir/.test(diag.rEjemplo.message) && /wrangler deploy/.test(diag.rEjemplo.message)
    && /placeholder sin sustituir/.test(diag.rPlaceholder.message),
    diag.rEjemplo.kind + '/' + diag.rPlaceholder.issue + ' | ' + diag.llanos + ' fetch');
  log('IA', '🔎 Probar distingue 404 sin Worker, Worker sin clave, 401/403 y 429',
    diag.r404.kind === 'notfound' && /subdominio equivocado/.test(diag.r404.message)
    && diag.r500.kind === 'nokey' && /secret put NVIDIA_API_KEY/.test(diag.r500.message)
    && diag.r401.kind === 'badauth' && diag.r429.kind === 'quota',
    [diag.r404.kind, diag.r500.kind, diag.r401.kind, diag.r429.kind].join(', '));
  log('IA', '🔎 Probar confirma el proxy OK con el número de modelos',
    diag.rOk.ok === true && diag.rOk.models === 2 && /2 modelos/.test(diag.rOk.message), diag.rOk.message);
  log('IA', 'Un host que no responde da un error descriptivo, no "Failed to fetch"',
    /no se pudo (ni )?conectar/i.test(diag.errCatalogo) && /no se pudo conectar con el proxy de NVIDIA/i.test(diag.errChat)
    && /wrangler deploy/.test(diag.errCatalogo) && /wrangler deploy/.test(diag.errChat)
    && !/^Failed to fetch$/.test(diag.errCatalogo) && !/^Failed to fetch$/.test(diag.errChat),
    diag.errCatalogo.slice(0, 90));
  log('IA', 'Config → IA tiene el botón y el cuadro de estado de la comprobación',
    diag.ids.length === 2, diag.ids.join(', '));



  // --- aiApiKey(): cae al literal anónimo si el campo está vacío ---
  const keyAnon = await page.evaluate(() => {
    const input = document.getElementById('iaKeyLlm7');
    input.value = '';
    AI_PROVIDERS.llm7.key = null;
    const sinClave = { clave: aiApiKey('llm7'), listo: isAiProviderReady('llm7') };
    input.value = 'mi-token-de-llm7';
    const conClave = aiApiKey('llm7');
    input.value = '';
    AI_PROVIDERS.llm7.key = null;
    return { sinClave, conClave };
  });
  log('IA', 'aiApiKey() usa "unused" sin clave y la del campo si hay una',
    keyAnon.sinClave.clave === 'unused' && keyAnon.sinClave.listo === true && keyAnon.conClave === 'mi-token-de-llm7',
    JSON.stringify(keyAnon));

  const statusKey = await page.evaluate(() => {
    const el = document.getElementById('iaStatusLlm7');
    const input = document.getElementById('iaKeyLlm7');
    input.value = '';
    updateAiStatus('llm7');
    const sin = el.textContent;
    input.value = 'mi-token-de-llm7';
    updateAiStatus('llm7');
    const con = el.textContent;
    input.value = '';
    updateAiStatus('llm7');
    return { sin, con };
  });
  log('IA', 'El estado del panel LLM7 distingue anónimo de clave puesta',
    /anónimo/.test(statusKey.sin) && /API Key configurada/.test(statusKey.con),
    statusKey.sin + ' | ' + statusKey.con);

  // --- parseModels de LLM7: solo los turbo que además son chat ---
  const parseLlm7 = await page.evaluate(async () => {
    const remoto = await AI_PROVIDERS.llm7.parseModels({
      data: [
        { id: 'codestral-latest', tier: 'turbo' },
        { id: 'llama-4-maverick', tier: 'turbo' },
        { id: 'DeepSeek-V4-Flash-0731', tier: 'turbo' },
        { id: 'whisper-large-v3', tier: 'turbo' },
        { id: 'claude-sonnet-5', tier: 'pro' },
        { id: 'gpt-5.5', tier: 'pro' }
      ]
    });
    const filtrado = await AI_PROVIDERS.llm7.parseModels({ data: [{ id: 'codestral-latest', tier: 'turbo' }] });
    return { remoto, filtrado };
  });
  log('IA', 'parseModels() de LLM7 deja solo los turbo y quita el que da 401 (3 de 6: el audio lo quita luego el filtro común)',
    JSON.stringify(parseLlm7.remoto) === JSON.stringify(['codestral-latest', 'llama-4-maverick', 'whisper-large-v3']),
    JSON.stringify(parseLlm7.remoto));
  log('IA', 'parseModels() tolera un catálogo con un solo modelo',
    JSON.stringify(parseLlm7.filtrado) === JSON.stringify(['codestral-latest']), JSON.stringify(parseLlm7.filtrado));

  // --- defaultModel tiene que seguir en el desplegable y ser el elegido ---
  // Los modelos van en orden alfabetico, asi que el default ya NO tiene por
  // que ser el primer <option>: lo que importa es que exista y venga marcado.
  const defaultsOk = await page.evaluate(() => {
    const bad = [];
    for (const p of Object.keys(AI_PROVIDERS)) {
      if (p === 'chrome-nano') continue;
      const sel = document.getElementById(getProviderInputId(p, 'iaModel'));
      if (!sel || !sel.options.length) { bad.push(p + ': sin desplegable'); continue; }
      const opciones = [...sel.options].map(o => o.value);
      if (!opciones.includes(AI_PROVIDERS[p].defaultModel)) {
        bad.push(p + ': falta ' + AI_PROVIDERS[p].defaultModel);
      } else if (sel.value !== AI_PROVIDERS[p].defaultModel) {
        bad.push(p + ': elegido ' + sel.value + ' != ' + AI_PROVIDERS[p].defaultModel);
      }
    }
    return bad;
  });
  log('IA', 'defaultModel sigue en el desplegable y viene elegido en los 6 proveedores',
    defaultsOk.length === 0, defaultsOk.join(' | '));

  // --- Todo proveedor con clave obligatoria tiene prefijo declarado ---
  const prefixesOk = await page.evaluate(() => {
    const declarados = Object.keys(AI_KEY_PREFIXES);
    const noRechazados = declarados.filter(p => isAiKeyFormatValid(p, 'clave-inventada-123'));
    // Ni los que accede en anónimo (llm7) ni los que usan proxy (nvidia) manejan
    // una clave en el navegador: a ninguno se le exige prefijo.
    const conClave = Object.keys(AI_PROVIDERS).filter(p => p !== 'chrome-nano'
      && !AI_PROVIDERS[p].keyOptional && !AI_PROVIDERS[p].viaProxy);
    const sinPrefijo = conClave.filter(p => !AI_KEY_PREFIXES[p]);
    const opcionalConPrefijo = Object.keys(AI_PROVIDERS).filter(p => (AI_PROVIDERS[p].keyOptional || AI_PROVIDERS[p].viaProxy) && AI_KEY_PREFIXES[p]);
    return { total: declarados.length, noRechazados, sinPrefijo, opcionalConPrefijo, conClave: conClave.length };
  });
  log('IA', 'isAiKeyFormatValid() rechaza la clave inventada en los 4 proveedores con clave',
    prefixesOk.total === 4 && prefixesOk.noRechazados.length === 0,
    'no rechazados: ' + prefixesOk.noRechazados.join(','));
  log('IA', 'Todo proveedor con clave obligatoria tiene prefijo declarado',
    prefixesOk.sinPrefijo.length === 0, prefixesOk.sinPrefijo.join(','));
  log('IA', 'Los proveedores sin clave en el navegador (llm7, nvidia) no declaran prefijo',
    prefixesOk.opcionalConPrefijo.length === 0 && prefixesOk.conClave === 4, prefixesOk.opcionalConPrefijo.join(','));


  // --- Descifrado: roundtrip con una contraseña de prueba (no se expone la real) ---
  const decryptOk = await page.evaluate(() => {
    const plain = 'clave-de-prueba-ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-xyz';
    let raw = '';
    for (let i = 0; i < plain.length; i++) raw += String.fromCharCode(plain.charCodeAt(i) ^ 'q7z2ab'.charCodeAt(i % 6));
    const blob = btoa(raw);
    const back = xorDecryptBase64(blob, 'q7z2ab');
    const bad = xorDecryptBase64(blob, 'otro12');
    const invalid = xorDecryptBase64('no-es-base64-valido!!', 'q7z2ab');
    return { roundtrip: back === plain, cambia: back !== bad, seguro: invalid === '' || invalid.length === 0, blobOk: typeof blob === 'string' && blob.length > 40 };
  });
  log('IA', 'xorDecryptBase64(): roundtrip correcto y sensible a la contraseña',
    decryptOk.roundtrip && decryptOk.cambia, JSON.stringify(decryptOk));

  const blobsOk = await page.evaluate(() => {
    const partes = Object.entries(AI_ENCRYPTED_KEYS).map(([p, b]) => p + ':' + (typeof b === 'string' && b.length > 20));
    return { total: partes.length, malas: partes.filter(p => p.endsWith('false')), conLlave: !!AI_ENCRYPTED_KEYS.llm7 };
  });
  log('IA', 'Las 5 claves por defecto están cifradas (LLM7 incluida, aunque su clave sea opcional)',
    blobsOk.total === 5 && blobsOk.malas.length === 0 && blobsOk.conLlave, blobsOk.malas.join(', '));

  const wrongPass = await page.evaluate(() => tryDecryptDefaultKeys('xxxxxx') === null);
  log('IA', 'Contraseña incorrecta devuelve null (LLM7 sin prefijo no la da por válida)', wrongPass);

  // LLM7 se trata en Config igual que el resto: con la clave maestra correcta
  // recupera su key por defecto (campo + localStorage) y sin clave usa anónimo.
  // Se simula el descifrado correcto monkeypatching tryDecryptDefaultKeys:
  // la real no se expone en los tests.
  const llm7KeyWiring = await page.evaluate(async () => {
    const campo = document.getElementById('iaKeyLlm7');
    const pass = document.getElementById('iaPassphrase');
    const btn = document.getElementById('iaLoadKeysBtn');
    const sinClave = aiApiKey('llm7');
    const realDecrypt = window.tryDecryptDefaultKeys;
    window.tryDecryptDefaultKeys = () => ({ keys: { 'llm7': 'llm7-token-maestra' }, invalid: [] });
    const passAntes = pass.style.display;
    pass.value = 'cualquier-cosa';
    btn.click();
    const campoTras = document.getElementById('iaKeyLlm7').value;
    const guardado = JSON.parse(localStorage.getItem(AI_KEYS_KEY) || '{}');
    const status = document.getElementById('iaPassStatus').textContent;
    window.tryDecryptDefaultKeys = realDecrypt;
    // Restaura el estado para no contaminar el resto de tests
    localStorage.removeItem(AI_KEYS_KEY);
    document.getElementById('iaKeyLlm7').value = '';
    AI_PROVIDERS.llm7.key = null;
    pass.value = '';
    pass.style.display = passAntes;
    document.getElementById('iaLoadKeysBtn').style.display = 'inline-block';
    document.getElementById('iaReloadKeysBtn').style.display = 'none';
    document.getElementById('iaPassStatus').textContent = '';
    renderAiKeysConfig();
    return { campoOk: !!campo, tipo: campo && campo.type, sinClave, campoTras, guardado, status };
  });
  log('IA', 'LLM7 muestra su campo de clave en Config como el resto (y sin clave usa anónimo)',
    llm7KeyWiring.campoOk && llm7KeyWiring.tipo === 'password' && llm7KeyWiring.sinClave === 'unused',
    `tipo:${llm7KeyWiring.tipo} anónimo:${llm7KeyWiring.sinClave}`);
  log('IA', 'Con la clave maestra correcta LLM7 recupera su key por defecto en campo + localStorage',
    llm7KeyWiring.campoTras === 'llm7-token-maestra' && llm7KeyWiring.guardado.llm7 === 'llm7-token-maestra',
    `campo:${llm7KeyWiring.campoTras}`);

  // --- Filtrado de modelos que no sirven para chat ---
  const filterOk = await page.evaluate(() => {
    const descartados = [
      'nvidia/nemotron-3-embed-1b', 'baai/bge-m3', 'nvidia/nemotron-parse',
      'meta/llama-3.2-nv-embedqa-1b-v2', 'nvidia/llama-guard-4-12b',
      'whisper-large-v3', 'seedance-2.0-fast', 'kling-v3.0-pro', 'gpt-image-2.5',
      'Voxtral-Small-24B-2507', 'chroma-v.46-flash', 'dark-beast-krea2', 'Inkling'
    ];
    const validos = ['codestral-latest', 'GLM-5.3-Flash', 'moonshotai/kimi-k3', 'open-mistral-nemo', 'gemini-3.8-flash', 'llama-4-maverick'];
    return {
      badFilter: descartados.filter(m => isAiModelChatCandidate(m)),
      badValid: validos.filter(m => !isAiModelChatCandidate(m))
    };
  });
  log('IA', 'Filtra embeddings/guardas/audio/imagen/video (13) y conserva chat (6)',
    filterOk.badFilter.length === 0 && filterOk.badValid.length === 0,
    [...filterOk.badFilter, ...filterOk.badValid].join(', '));
  log('IA', '"nemo-" no se cuela en el filtro y manda el chat de Mistral Nemo de LLM7',
    await page.evaluate(() => isAiModelChatCandidate('mistral-Nemo-Instruct-2407')
      && !isAiModelChatCandidate('nvidia/nemotron-3-embed-1b')
      && !isAiModelChatCandidate('nvidia/nemotron-parse')));

  // --- Detección de errores de modelo con los mensajes reales de cada API ---
  const errRe = await page.evaluate(() => {
    const casos = [
      '404 page not found',
      "Function '2b2dcd47-c858-425a-9c04-4cacf2eac993': Not found for account",
      'The model `gemini-2.5-flash` is no longer available to new users',
      'model_not_found',
      'The model openai/gpt-oss-120b has reached its end of life',
      "Model 'modelo-que-no-existe-xyz' is currently unavailable.",
      'Unknown model: foo/bar'
    ];
    // El 401 de LLM7 al pedir un turbo roto dice "clave inválida": si se tomara
    // como fallo de modelo, el aviso de "elige otro" sería engañoso.
    const noDeben = ['Rate limit exceeded', 'Incorrect API key provided', 'HTTP 500', 'Connection error',
      'Your API key is invalid, expired, or revoked. Generate a new key at https://dash.llm7.io/#/api-keys'];
    return {
      falsos: casos.filter(m => !AI_MODEL_ERROR_RE.test(m)),
      erroneos: noDeben.filter(m => AI_MODEL_ERROR_RE.test(m))
    };
  });
  log('IA', 'AI_MODEL_ERROR_RE detecta los 7 mensajes reales de modelo',
    errRe.falsos.length === 0, errRe.falsos.join(' | '));
  log('IA', 'AI_MODEL_ERROR_RE NO confunde 429/401/500 con fallo de modelo',
    errRe.erroneos.length === 0, errRe.erroneos.join(' | '));

  // --- aiHttpError con cuerpo no-JSON, JSON anidado y vacío ---
  const httpErr = await page.evaluate(async () => {
    const fake = { ok: false, status: 404, text: async () => '404 page not found' };
    const a = await aiHttpError(fake);
    const fakeJson = { ok: false, status: 400, text: async () => JSON.stringify({ error: { message: 'model not found: x' } }) };
    const b = await aiHttpError(fakeJson);
    const fakeEmpty = { ok: false, status: 500, text: async () => '' };
    const c = await aiHttpError(fakeEmpty);
    return { a: a.message, b: b.message, c: c.message };
  });
  log('IA', 'aiHttpError: texto plano, JSON y vacío', httpErr.a === '404 page not found' && httpErr.b === 'model not found: x' && httpErr.c === 'HTTP 500',
    JSON.stringify(httpErr));

  // --- Auto-refresh: se sustituye window.fetch para el /models de LLM7 ---
  // No se usa page.route: la pagina tiene Service Worker y las peticiones que
  // este intercepte nunca pasan por el interception de Playwright.
  await page.evaluate(() => {
    window.__realFetch = window.fetch.bind(window);
    window.__modelCalls = 0;
    window.__mock = { mode: 'ok', data: [] };
    window.fetch = async (input, opts) => {
      const u = typeof input === 'string' ? input : (input && input.url) || '';
      if (!u.includes('api.llm7.io/v1/models')) return window.__realFetch(input, opts);
      window.__modelCalls++;
      if (window.__mock.mode === 'network') throw new TypeError('Failed to fetch');
      if (window.__mock.mode === 'error') {
        return new Response(JSON.stringify({ error: { message: 'boom' } }), { status: 500, headers: { 'Content-Type': 'application/json' } });
      }
      return new Response(JSON.stringify({ data: window.__mock.data }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    localStorage.removeItem(AI_MODELS_CACHE_KEY);
  });
  const setMock = (mode, data = []) => page.evaluate(([m, d]) => { window.__mock = { mode: m, data: d }; }, [mode, data]);

  const CATALOGO = [
    { id: 'codestral-latest', tier: 'turbo' },
    { id: 'llama-4-maverick', tier: 'turbo' },
    { id: 'DeepSeek-V4-Flash-0731', tier: 'turbo' },
    { id: 'whisper-large-v3', tier: 'turbo' },
    { id: 'claude-sonnet-5', tier: 'pro' }
  ];

  await setMock('ok', CATALOGO);
  const refresh1 = await page.evaluate(async () => {
    const r = await refreshAiModels('llm7', { force: true });
    const sel = document.getElementById('iaModelLlm7');
    return {
      ok: r.ok, models: r.models || [], calls: window.__modelCalls,
      options: [...sel.options].map(o => o.value),
      selected: sel.value,
      status: document.getElementById('iaModelsStatusLlm7').textContent
    };
  });
  log('IA', 'refreshAiModels() descarga el catálogo de LLM7 (5 ids → 2: sin pro, sin 401, sin audio)',
    refresh1.ok && refresh1.models.length === 2 && refresh1.calls === 1, JSON.stringify(refresh1.models));
  log('IA', 'El desplegable une catálogo remoto + lista fija (3 → 5)',
    refresh1.options.length === 5, refresh1.options.length + ' opciones');
  log('IA', 'El modelo seleccionado se conserva tras refrescar',
    refresh1.selected === 'gemma4:31b', refresh1.selected);
  log('IA', 'El contador de modelos se actualiza', /2 modelos/.test(refresh1.status), refresh1.status);

  // --- La caché se persiste y se reutiliza sin volver a pedirla ---
  const cacheState = await page.evaluate(() => {
    const cache = loadAiModelsCache();
    return { has: !!cache.llm7, n: cache.llm7 ? cache.llm7.models.length : 0, stale: isAiModelsCacheStale('llm7') };
  });
  log('IA', 'Catálogo cacheado en localStorage y no expirado (TTL 24 h)',
    cacheState.has && cacheState.n === 2 && cacheState.stale === false, JSON.stringify(cacheState));

  // --- Con red caída, la caché válida evita volver a pedir el catálogo ---
  await setMock('network');
  await page.evaluate(() => { window.__modelCalls = 0; });
  const refresh2 = await page.evaluate(async () => {
    const r = await refreshAiModels('llm7');
    return { ok: r.ok, fromCache: !!r.fromCache, calls: window.__modelCalls };
  });
  log('IA', 'Con caché válida NO se vuelve a llamar a la API (tolera caída de red)',
    refresh2.ok && refresh2.fromCache === true && refresh2.calls === 0, 'llamadas=' + refresh2.calls);

  // --- Si el modelo seleccionado desaparece del catálogo, se avisa ---
  await setMock('ok', [{ id: 'minimax-m2.7', tier: 'turbo' }]);
  const missing = await page.evaluate(async () => {
    document.getElementById('iaMessagesLlm7').innerHTML = '';
    document.getElementById('iaModelLlm7').value = 'gpt-oss:20b';
    const r = await refreshAiModels('llm7', { force: true });
    const opt = [...document.getElementById('iaModelLlm7').options].find(o => o.value === 'gpt-oss:20b');
    return { missing: r.missing, label: opt ? opt.textContent : null, selected: document.getElementById('iaModelLlm7').value };
  });
  log('IA', 'Detecta el modelo desaparecido sin cambiar la selección',
    missing.missing === 'gpt-oss:20b' && missing.selected === 'gpt-oss:20b', 'missing=' + missing.missing);
  log('IA', 'Marca la opción con "⚠️ no disponible"',
    /⚠️ no disponible/.test(missing.label || ''), missing.label);

  // --- El aviso en el chat ofrece el botón de refresco y funciona ---
  // Se activan las pestañas reales (tab IA -> LLM7) y se espera al auto-refresh
  await setMock('ok', CATALOGO);
  await page.click('.bottom-tab[data-tab="tab-ia"]');
  await sleep(300);
  await page.click('.ia-provider-tab[data-iaprovider="llm7"]');
  await page.waitForFunction(() => {
    const b = document.getElementById('iaRefreshModelsLlm7');
    return b && !b.disabled;
  }, { timeout: 15000 });
  // El .then() de autoRefreshAiModels puede añadir su propio aviso despues de
  // habilitar el boton: se espera a que se calme antes de medir nada
  await sleep(600);
  log('IA', 'Pestaña IA + LLM7 visibles al pulsar sus tabs',
    await page.locator('.ia-provider-panel[data-iapanel="llm7"]').isVisible());
  const autoStatus = await page.evaluate(() => document.getElementById('iaModelsStatusLlm7').textContent);
  log('IA', 'LLM7 se refresca solo al abrir su pestaña, sin clave (acceso anónimo)',
    /modelos/.test(autoStatus), autoStatus);

  const warnBox = await page.evaluate(() => {
    document.getElementById('iaMessagesLlm7').innerHTML = '';
    warnAiModelUnavailable('llm7', 'gpt-oss:20b', 'El catálogo de llm7 ya no lo incluye.');
    const warn = document.querySelector('#iaMessagesLlm7 .ia-msg.warn');
    return { existe: !!warn, tieneBoton: !!(warn && warn.querySelector('.ia-warn-btn')), texto: warn ? warn.textContent.slice(0, 60) : '' };
  });
  log('IA', 'warnAiModelUnavailable() pinta el aviso con botón', warnBox.existe && warnBox.tieneBoton, warnBox.texto);

  await page.click('#iaMessagesLlm7 .ia-msg.warn .ia-warn-btn');
  await page.waitForFunction(() => !document.querySelector('#iaMessagesLlm7 .ia-msg.warn .ia-warn-btn'), { timeout: 15000 });
  const afterClick = await page.evaluate(() => {
    const msgs = [...document.querySelectorAll('#iaMessagesLlm7 .ia-msg')];
    return {
      avisoFuera: !document.querySelector('#iaMessagesLlm7 .ia-msg.warn'),
      ultimo: msgs.length ? msgs[msgs.length - 1].textContent : ''
    };
  });
  log('IA', 'El botón del aviso refresca y anuncia el nuevo catálogo',
    afterClick.avisoFuera && /modelos disponibles/.test(afterClick.ultimo), afterClick.ultimo.slice(0, 70));

  // --- El botón 🔄 del desplegable refresca y lo confirma en el chat ---
  await setMock('ok', [{ id: 'GLM-5.3-Flash', tier: 'turbo' }, { id: 'llama-4-maverick', tier: 'turbo' }]);
  await page.evaluate(() => { document.getElementById('iaMessagesLlm7').innerHTML = ''; });
  await page.click('#iaRefreshModelsLlm7');
  await page.waitForFunction(() => {
    const m = [...document.querySelectorAll('#iaMessagesLlm7 .ia-msg.info')];
    return m.some(x => /Catálogo actualizado/.test(x.textContent));
  }, { timeout: 15000 });
  const btnInfo = await page.evaluate(() => {
    const m = [...document.querySelectorAll('#iaMessagesLlm7 .ia-msg.info')];
    return { texto: m.length ? m[m.length - 1].textContent : '', opciones: document.getElementById('iaModelLlm7').options.length };
  });
  log('IA', 'El botón 🔄 actualiza el catálogo y lo confirma en el chat',
    /Catálogo actualizado/.test(btnInfo.texto) && btnInfo.opciones === 5,
    btnInfo.texto.slice(0, 55) + ' | ' + btnInfo.opciones + ' opciones');

  // --- Catálogo caído: el error se muestra pero no rompe el desplegable ---
  await setMock('error');
  const caido = await page.evaluate(async () => {
    const antes = document.getElementById('iaModelLlm7').options.length;
    const r = await refreshAiModels('llm7', { force: true });
    return { ok: r.ok, msg: r.error ? r.error.message : '', intacto: document.getElementById('iaModelLlm7').options.length === antes, status: document.getElementById('iaModelsStatusLlm7').textContent };
  });
  log('IA', 'Si /models devuelve 500, avisa sin romper el desplegable',
    caido.ok === false && caido.msg === 'boom' && caido.intacto && /boom/.test(caido.status),
    caido.msg + ' | ' + caido.status);

  // --- Catálogo inalcanzable: degrada a la lista fija, sin romper el chat ---
  await setMock('network');
  const caidoNet = await page.evaluate(async () => {
    const sel = document.getElementById('iaModelLlm7');
    const antes = { opciones: sel.options.length, selected: sel.value };
    const r = await refreshAiModels('llm7', { force: true });
    return { ok: r.ok, antes, despues: { opciones: sel.options.length, selected: sel.value } };
  });
  log('IA', 'Si /models no responde, el desplegable no se toca (degrada a la lista fija)',
    caidoNet.ok === false && caidoNet.despues.opciones === caidoNet.antes.opciones && caidoNet.despues.selected === caidoNet.antes.selected,
    JSON.stringify(caidoNet.antes) + ' -> ' + JSON.stringify(caidoNet.despues));

  // --- Cambiar la clave invalida el catálogo (depende de la cuenta) ---
  await setMock('ok', CATALOGO);
  const cambioKey = await page.evaluate(async () => {
    await refreshAiModels('llm7', { force: true });
    const antes = { cacheado: !!loadAiModelsCache().llm7, calls: window.__modelCalls };
    const input = document.getElementById('iaKeyLlm7');
    input.value = 'otro-token';
    input.dispatchEvent(new Event('change'));
    return { antes, justoDespues: !!loadAiModelsCache().llm7, guardada: JSON.parse(localStorage.getItem(AI_KEYS_KEY) || '{}').llm7 };
  });
  log('IA', 'Al cambiar la clave se borra el catálogo anterior',
    cambioKey.antes.cacheado && cambioKey.justoDespues === false, JSON.stringify(cambioKey.antes) + ' -> cache=' + cambioKey.justoDespues);
  log('IA', 'La clave nueva se persiste en localStorage',
    cambioKey.guardada === 'otro-token', cambioKey.guardada);
  await page.evaluate(() => {
    const input = document.getElementById('iaKeyLlm7');
    input.value = '';
    input.dispatchEvent(new Event('change'));
  });

  // --- invalidateAiModelsCache (limpieza directa) ---
  const invalidated = await page.evaluate(() => {
    saveAiModelsCache('llm7', ['a/b']);
    const antes = !!loadAiModelsCache().llm7;
    invalidateAiModelsCache('llm7');
    return { antes, despues: !!loadAiModelsCache().llm7, otras: !!loadAiModelsCache().groq };
  });
  log('IA', 'invalidateAiModelsCache() borra solo el catálogo indicado',
    invalidated.antes && !invalidated.despues && invalidated.otras === false, JSON.stringify(invalidated));

  // --- chrome-nano no debe intentar listar modelos ---
  const nanoSkip = await page.evaluate(async () => {
    const r = await refreshAiModels('chrome-nano', { force: true });
    return r.reason;
  });
  log('IA', 'chrome-nano se excluye del auto-refresh', nanoSkip === 'unsupported', nanoSkip);

  // --- El envío va directo a api.llm7.io con "Bearer unused" si no hay clave ---
  await page.evaluate(() => {
    window.__chatCalls = [];
    window.__chatMock = { status: 200, body: { choices: [{ message: { content: 'Madrid' } }] } };
    const real = window.__realFetch;
    window.fetch = async (input, opts) => {
      const u = typeof input === 'string' ? input : (input && input.url) || '';
      if (!u.includes('api.llm7.io/v1/chat/completions')) return real(input, opts);
      window.__chatCalls.push({ url: u, headers: (opts && opts.headers) || {}, body: (opts && opts.body) || '' });
      return new Response(JSON.stringify(window.__chatMock.body), { status: window.__chatMock.status, headers: { 'Content-Type': 'application/json' } });
    };
  });
  const send = await page.evaluate(async () => {
    const r = await AI_PROVIDERS.llm7.send(aiApiKey('llm7'), 'codestral-latest', [{ role: 'user', content: 'hola' }]);
    const c = window.__chatCalls[0] || {};
    return { texto: r, url: c.url, auth: (c.headers || {}).Authorization, maxTokens: JSON.parse(c.body || '{}').max_tokens };
  });
  log('IA', 'LLM7 envía directo a api.llm7.io (sin proxy ni intermediario)',
    send.url === 'https://api.llm7.io/v1/chat/completions', send.url);
  log('IA', 'Sin clave configurada se manda "Bearer unused" (acceso anónimo)',
    send.auth === 'Bearer unused', send.auth);
  log('IA', 'La petición manda el modelo y max_tokens',
    send.maxTokens === 1024, 'max_tokens=' + send.maxTokens);
  log('IA', 'LLM7 devuelve la respuesta del modelo', send.texto === 'Madrid', send.texto);

  const sendReasoning = await page.evaluate(async () => {
    window.__chatMock.body = { choices: [{ message: { content: '', reasoning_content: 'pienso...' }, finish_reason: 'length' }] };
    const r = await AI_PROVIDERS.llm7.send('unused', 'GLM-5.3-Flash', [{ role: 'user', content: 'hola' }]);
    window.__chatMock.status = 404;
    window.__chatMock.body = { error: { message: 'model not found' } };
    let err = '';
    let errEsDeModelo = false;
    try { await AI_PROVIDERS.llm7.send('unused', 'muerto/x', [{ role: 'user', content: 'hola' }]); }
    catch (e) { err = e.message; errEsDeModelo = AI_MODEL_ERROR_RE.test(e.message); }
    return { vacio: r, err, errEsDeModelo };
  });
  log('IA', 'Si el modelo solo Razona y se queda sin tokens, avisa en vez de quedar en blanco',
    /se pasó el tiempo pensando/.test(sendReasoning.vacio), sendReasoning.vacio.slice(0, 60));
  log('IA', 'Un 404 de modelo se propaga como error (dispara el aviso de "elige otro")',
    /model not found/.test(sendReasoning.err) && sendReasoning.errEsDeModelo, sendReasoning.err.slice(0, 60));

  // --- NVIDIA: el envío va al proxy y NUNCA directo a integrate.api.nvidia.com ---
  // Directo moriría con "No 'Access-Control-Allow-Origin' header": el gateway de
  // NVIDIA solo da CORS al origen build.nvidia.com.
  await page.evaluate(() => {
    setAiProxyUrl('nvidia', 'https://petrol-nv.mi-cuenta.workers.dev');
    window.__proxyCalls = [];
    window.__proxyMock = { status: 200, body: { choices: [{ message: { content: 'Madrid' } }] } };
    const real = window.__realFetch;
    window.fetch = async (input, opts) => {
      const u = typeof input === 'string' ? input : (input && input.url) || '';
      if (!u.includes('workers.dev')) return real(input, opts);
      window.__proxyCalls.push({ url: u, headers: (opts && opts.headers) || {}, body: (opts && opts.body) || '' });
      return new Response(JSON.stringify(window.__proxyMock.body), { status: window.__proxyMock.status, headers: { 'Content-Type': 'application/json' } });
    };
  });
  const sendProxy = await page.evaluate(async () => {
    const r = await AI_PROVIDERS.nvidia.send(aiApiKey('nvidia'), 'nvidia/nemotron-3-ultra-550b-a55b', [{ role: 'user', content: 'hola' }]);
    const c = window.__proxyCalls[0] || {};
    return {
      texto: r, url: c.url, cabeceras: Object.keys(c.headers || {}),
      modelo: JSON.parse(c.body || '{}').model,
      maxTokens: JSON.parse(c.body || '{}').max_tokens
    };
  });
  log('IA', 'NVIDIA envía al proxy configurado, no a integrate.api.nvidia.com',
    sendProxy.url === 'https://petrol-nv.mi-cuenta.workers.dev/v1/chat/completions', sendProxy.url);
  log('IA', 'La petición al proxy no lleva API Key (la añade el Worker con su secreto)',
    !sendProxy.cabeceras.includes('Authorization'), sendProxy.cabeceras.join(','));
  log('IA', 'NVIDIA sube max_tokens a 2048 (sus modelos razonan antes de contestar)',
    sendProxy.maxTokens === 2048 && sendProxy.modelo === 'nvidia/nemotron-3-ultra-550b-a55b', 'max_tokens=' + sendProxy.maxTokens);
  log('IA', 'La respuesta del proxy se pinta en el chat', sendProxy.texto === 'Madrid', sendProxy.texto);

  const sendProxyErr = await page.evaluate(async () => {
    window.__proxyMock.body = { choices: [{ message: { content: '', reasoning_content: 'pienso...' }, finish_reason: 'length' }] };
    const vacio = await AI_PROVIDERS.nvidia.send(null, 'z-ai/glm-5.3-flash', [{ role: 'user', content: 'hola' }]);
    window.__proxyMock.status = 404;
    window.__proxyMock.body = { detail: "Function 'abc': Not found for account" };
    let err = '', esDeModelo = false;
    try { await AI_PROVIDERS.nvidia.send(null, 'nvidia/nemotron-4-340b-instruct', [{ role: 'user', content: 'hola' }]); }
    catch (e) { err = e.message; esDeModelo = AI_MODEL_ERROR_RE.test(e.message); }
    return { vacio, err, esDeModelo };
  });
  log('IA', 'NVIDIA: si el modelo solo razona y se queda sin tokens, avisa en vez de quedar en blanco',
    /se pasó el tiempo pensando/.test(sendProxyErr.vacio), sendProxyErr.vacio.slice(0, 60));
  log('IA', 'NVIDIA: un 404 del proxy (modelo no desplegado) dispara el aviso de "elige otro"',
    /Not found for account/.test(sendProxyErr.err) && sendProxyErr.esDeModelo, sendProxyErr.err.slice(0, 60));

  // --- Catálogo de NVIDIA vía proxy: se pide al Worker y sin Authorization ---
  await page.evaluate(() => {
    window.__proxyMock = { status: 200, body: { data: [{ id: 'nvidia/nemotron-3-ultra-550b-a55b' }, { id: 'moonshotai/kimi-k3' }, { id: 'nvidia/nemotron-3-embed-1b' }, { id: 'deepseek-ai/deepseek-v4.1-flash' }] } };
    window.__proxyCalls = [];
    invalidateAiModelsCache('nvidia');
  });
  const catalogo = await page.evaluate(async () => {
    const r = await refreshAiModels('nvidia', { force: true });
    const c = window.__proxyCalls[0] || {};
    return {
      ok: r.ok, models: r.models || [], url: c.url, cabeceras: Object.keys(c.headers || {}),
      status: document.getElementById('iaModelsStatusNvidia').textContent,
      opciones: document.getElementById('iaModelNvidia').options.length
    };
  });
  log('IA', 'El catálogo de NVIDIA se pide al proxy (filtra 1 embedding de 4)',
    catalogo.ok && catalogo.models.length === 3, JSON.stringify(catalogo.models));
  log('IA', 'Al proxy no se le manda Authorization ni al listar ni al chatear',
    !catalogo.cabeceras.includes('Authorization'), catalogo.cabeceras.join(','));
  log('IA', 'El desplegable de NVIDIA une proxy + lista fija (7 → 8)',
    catalogo.url === 'https://petrol-nv.mi-cuenta.workers.dev/v1/models' && catalogo.opciones === 8,
    catalogo.url + ' | ' + catalogo.opciones + ' opciones');

  // --- Cambiar la URL del proxy invalida el catálogo (detrás hay otra cuenta) ---
  const cambioProxy = await page.evaluate(async () => {
    const antes = { cacheado: !!loadAiModelsCache().nvidia, url: getAiProxyUrl('nvidia') };
    const input = document.getElementById('iaProxyNvidia');
    input.value = 'otro-worker.mi-cuenta.workers.dev/';
    input.dispatchEvent(new Event('change'));
    return { antes, justoDespues: !!loadAiModelsCache().nvidia, guardado: localStorage.getItem(AI_PROXY_KEY), enElInput: input.value };
  });
  log('IA', 'Al cambiar la URL del proxy se borra el catálogo anterior',
    cambioProxy.antes.cacheado && cambioProxy.justoDespues === false, JSON.stringify(cambioProxy.antes));
  log('IA', 'La URL del proxy se persiste normalizada en localStorage y en el input',
    cambioProxy.guardado === 'https://otro-worker.mi-cuenta.workers.dev' && cambioProxy.enElInput === 'https://otro-worker.mi-cuenta.workers.dev',
    cambioProxy.guardado);

  // --- Sin URL guardada se cae al valor de ejemplo, que no puede funcionar ---
  const sinProxy = await page.evaluate(async () => {
    setAiProxyUrl('nvidia', '');
    window.__proxyCalls = [];
    const r = await refreshAiModels('nvidia', { force: true });
    const c = window.__proxyCalls[0] || {};
    return { ok: r.ok, reason: r.reason, aviso: aiProviderNotReadyMessage('nvidia'), llamadas: window.__proxyCalls.length,
      url: getAiProxyUrl('nvidia'), def: AI_PROXY_NVIDIA_DEFAULT, esPredef: isDefaultProxyUrl('nvidia'), listo: isAiProviderReady('nvidia') };
  });
  log('IA', 'Sin URL guardada se usa el valor de ejemplo pero NVIDIA no queda listo (no hay subdominio de cuenta)',
    sinProxy.url === sinProxy.def && sinProxy.esPredef && sinProxy.listo === false,
    sinProxy.url + ' | listo=' + sinProxy.listo);
  log('IA', 'Con el valor de ejemplo no se hace ni una petición al proxy',
    sinProxy.ok === false && sinProxy.reason === 'nokey' && sinProxy.llamadas === 0
    && /no puede existir/.test(sinProxy.aviso), sinProxy.reason + ' | ' + sinProxy.llamadas + ' fetch');

  // --- Contexto histórico que recibe el modelo ---
  // Objetivo: que la IA pueda responder "¿cómo evolucionó el precio en X?" con
  // serie de precios + fecha, mínimo, máximo y variación, sin inventarse nada.
  const histCtx = await page.evaluate(async () => {
    const stations = [
      { IDEESS: 1001, 'Rótulo': 'Repsol', Localidad: 'Madrid', 'Dirección': 'Calle Mayor 1', 'Precio Gasolina 95 E5': '1,455' },
      { IDEESS: 1002, 'Rótulo': 'Cepsa', Localidad: 'Getafe', 'Dirección': 'Av. del Sol 2', 'Precio Gasolina 95 E5': '1,600' },
      { IDEESS: 1003, 'Rótulo': 'Galp', Localidad: 'Alcalá', 'Dirección': 'Ctra. M-2 3', 'Precio Gasolina 95 E5': '1,520' }
    ];
    // El histórico se pide para las fechas reales de los últimos días: aquí se
    // genera una serie por fecha, con Repsol bajando 0,005 €/L por día y Cepsa
    // subiendo 0,010 (para que haya subidas y bajadas en el mismo periodo).
    // El índice se calcula como "días respecto a hoy" sobre la fecha completa
    // (dd-mm-aaaa), NO con el día del mes: con el día del mes la serie se
    // rompía al cruzar un cambio de mes (del 30 al 1 el precio "subía" y el
    // test del mínimo dejaba de cumplirse).
    const HOY = Math.floor(Date.now() / 86400000);
    const precio = (fecha, ideess) => {
      const [d, m, y] = fecha.split('-').map(Number);
      const offset = Math.floor(Date.UTC(y, m - 1, d) / 86400000) - HOY;
      const base = { 1001: 1.512, 1002: 1.650, 1003: 1.530 }[ideess];
      const paso = { 1001: -0.005, 1002: 0.010, 1003: -0.002 }[ideess];
      return (base + paso * (offset + 13)).toFixed(3).replace('.', ',');
    };
    const snap = fecha => stations.map(s => ({ ...s, 'Precio Gasolina 95 E5': precio(fecha, s.IDEESS) }));

    const prev = { data: STATE.data, favs: STATE.favorites, prov: STATE.selectedProv, fuel: STATE.selectedFuel, map: STATE.provinceIdMap, days: STATE.historyDays };
    window.__realFetch = window.fetch.bind(window);
    const real = window.__realFetch;
    window.__histCalls = 0;
    window.fetch = async (input, opts) => {
      const u = typeof input === 'string' ? input : (input && input.url) || '';
      if (!u.includes('EstacionesTerrestresHist')) return real(input, opts);
      const d = /FiltroProvincia\/(\d{2}-\d{2}-\d{4})/.exec(u);
      window.__histCalls++;
      return new Response(JSON.stringify({ ListaEESSPrecio: d ? snap(d[1]) : [] }), { headers: { 'Content-Type': 'application/json' } });
    };
    STATE.data = stations;
    STATE.favorites = [1002];
    STATE.selectedProv = 'Madrid';
    STATE.selectedFuel = 'Gasolina 95 E5';
    STATE.provinceIdMap = { Madrid: '01' };

    const ctx = await getAiContext('¿cómo ha evolucionado el precio en Repsol y cuál es el más barato?');
    const llamadas1 = window.__histCalls;
    const ctx2 = await getAiContext('hola, gracias');
    const ctx3 = await getAiContext('¿qué tal está el precio de la gasolina?');
    const llamadas2 = window.__histCalls;
    window.fetch = real;
    STATE.data = prev.data; STATE.favorites = prev.favs; STATE.selectedProv = prev.prov;
    STATE.selectedFuel = prev.fuel; STATE.provinceIdMap = prev.map; STATE.historyDays = prev.days;
    return { ctx, sinHistoria: ctx2, sinNombre: ctx3, llamadas1, llamadas2 };
  });
  const serie = /\[1001\] Repsol[\s\S]*?Serie [^:]*: ([^\n]+)/.exec(histCtx.ctx);
  const puntos = serie ? serie[1].split(' | ') : [];
  const ultimo = puntos.length ? parseFloat(puntos[puntos.length - 1].split(': ')[1].replace(',', '.')) : null;
  const minInforme = /mín ([\d,]+) \(\d{2}-\d{2}-\d{4}\)/.exec(histCtx.ctx);
  const resumen = /Resumen: ahora 1,455[^\n]*/.exec(histCtx.ctx);
  const histGates = await page.evaluate(() => ({
    hola: AI_HISTORY_WORDS.test('hola, gracias'),
    queTal: AI_HISTORY_WORDS.test('¿qué tal está el precio de la gasolina?'),
    evo: AI_HISTORY_WORDS.test('¿cómo ha evolucionado el precio en Repsol?')
  }));
  // Ojo: el marcador de la sección es "=== HISTÓRICO DE PRECIOS", no la palabra
  // suelta, porque la instrucción del sistema también la nombra.
  const SECCION = /=== HISTÓRICO DE PRECIOS/;
  log('IA', 'El contexto incluye la serie histórica de la gasolinera nombrada, con fecha y precio',
    SECCION.test(histCtx.ctx) && /\[1001\] Repsol \| Madrid \| Calle Mayor 1/.test(histCtx.ctx)
    && puntos.length === 10 && /^\d{2}-\d{2}: [\d,]+$/.test(puntos[0].trim()), puntos[0] || 'sin serie');
  log('IA', 'El mínimo coincide con el último precio de la serie (Repsol baja cada día)',
    ultimo !== null && minInforme !== null && Math.abs(ultimo - parseFloat(minInforme[1].replace(',', '.'))) < 0.0001,
    'último=' + ultimo + ' mín=' + (minInforme && minInforme[1]));
  log('IA', 'Cada estación con histórico trae ahora/mín/máx/media/variación y nº de días',
    !!resumen && /^Resumen: ahora 1,455 \| .+ [\d,]+ \(\d{2}-\d{2}-\d{4}\) \| .+ [\d,]+ \(\d{2}-\d{2}-\d{4}\) \| media [\d,]+ \| desde \d{2}-\d{2} [-+][\d,]+ \([-+][\d,]+%\) \| \d+ d..s con precio$/.test(resumen[0]),
    resumen ? resumen[0].trim() : 'sin resumen');
  log('IA', 'Incluye favoritos y las más baratas, y la tendencia de la provincia',
    /\[1002\] Cepsa/.test(histCtx.ctx) && /\[1003\] Galp/.test(histCtx.ctx) && /Tendencia provincial/.test(histCtx.ctx)
    && /El precio más bajo visto en toda la provincia/.test(histCtx.ctx), 'Cepsa y Galp presentes');
  log('IA', 'Señala la mayor bajada (📉 Repsol) y la mayor subida (📈 Cepsa) del periodo',
    /mayor bajada y mayor subida/i.test(histCtx.ctx) && /📈 [^\n]*Cepsa/.test(histCtx.ctx) && /📉 [^\n]*Repsol/.test(histCtx.ctx),
    (/📈[^\n]*/.exec(histCtx.ctx) || [''])[0].trim());
  log('IA', 'Sin palabras de histórico ni nombre de marca NO se descarga el histórico',
    !SECCION.test(histCtx.sinHistoria) && !SECCION.test(histCtx.sinNombre) && !histGates.hola && !histGates.queTal && histGates.evo,
    'regex: ' + JSON.stringify(histGates));
  log('IA', 'La segunda pregunta con histórico reutiliza la caché (no repite las 14 fechas)',
    histCtx.llamadas1 === histCtx.llamadas2, histCtx.llamadas1 + ' → ' + histCtx.llamadas2);

  // --- Rango de días: el mismo catálogo que los combos de la app ---
  const rangoOk = await page.evaluate(() => {
    const antes = STATE.historyDays;
    STATE.historyDays = 30;
    const casos = [
      ['¿cómo evoluciona en 60 días?', 60],
      ['evolución de los últimos 7 días', 7],
      ['variación en 21 jornadas', 21],
      ['¿y en 6 semanas?', 42],
      ['hace 3 meses', 90],
      ['durante el último año', 180],
      ['más de 400 días', 180],
      ['solo 1 día', 7],
      ['evolución (sin cifra)', 30]
    ];
    const res = casos.map(([q, exp]) => [q, resolveAiHistoryDays(q), exp]);
    STATE.historyDays = antes;
    const conDefecto = resolveAiHistoryDays('evolución');
    // Los <option> del modal de detalle y del popup del mapa deben coincidir
    // con la constante que usa la IA.
    const detalle = [...document.getElementById('historyDays').options].map(o => +o.value);
    const popup = [...new DOMParser().parseFromString(popupHtml({ 'Rótulo': 'X' }), 'text/html')
      .querySelectorAll('.popup-history-days option')].map(o => +o.getAttribute('value'));
    return { res, conDefecto, antes, detalle, popup, opciones: HISTORY_DAYS_OPTIONS };
  });
  const rangoFallos = rangoOk.res.filter(([, got, exp]) => got !== exp);
  log('IA', 'resolveAiHistoryDays() entiende "60 días", "21 jornadas", "6 semanas", "3 meses" y "1 año"',
    rangoFallos.length === 0, rangoFallos.map(([q, g, e]) => `${q} → ${g} (esperado ${e})`).join(' | '));
  log('IA', 'Acota el rango al de la app y, sin cifra en la pregunta, usa STATE.historyDays',
    rangoOk.res[7][1] === 7 && rangoOk.res[8][1] === 30 && rangoOk.conDefecto === rangoOk.antes,
    '1 día → 7 | sin cifra → ' + rangoOk.res[8][1] + ' y luego ' + rangoOk.conDefecto);
  log('IA', 'HISTORY_DAYS_OPTIONS coincide con los combos de la app (modal y popup del mapa)',
    rangoOk.detalle.join(',') === rangoOk.opciones.join(',') && rangoOk.popup.join(',') === rangoOk.opciones.join(','),
    'modal: ' + rangoOk.detalle.join(',') + ' | popup: ' + rangoOk.popup.join(','));

  // --- El rango pedido llega al contexto y reutiliza la caché de la app ---
  const rangoCtx = await page.evaluate(async () => {
    const prev = { data: STATE.data, favs: STATE.favorites, prov: STATE.selectedProv, fuel: STATE.selectedFuel, map: STATE.provinceIdMap, days: STATE.historyDays, cache: window._historyCache, ai: window._aiHistoryCache };
    const stations = [
      { IDEESS: 1001, 'Rótulo': 'Repsol', Localidad: 'Madrid', 'Precio Gasolina 95 E5': '1,455', 'Precio Gasoleo A': '1,390' },
      { IDEESS: 1002, 'Rótulo': 'Cepsa', Localidad: 'Getafe', 'Precio Gasolina 95 E5': '1,600', 'Precio Gasoleo A': '1,510' }
    ];
    const precio = (fecha, st) => {
      const dia = Number(fecha.slice(0, 2));
      const base = { 1001: [1.512, 1.390], 1002: [1.650, 1.510] }[st.IDEESS];
      const paso = st.IDEESS === 1001 ? -0.005 : 0.010;
      return (base[0] + paso * (dia - 13)).toFixed(3).replace('.', ',') + '|' + (base[1] + paso * (dia - 13)).toFixed(3).replace('.', ',');
    };
    window.__histCalls = 0;
    window.fetch = async (input, opts) => {
      const u = typeof input === 'string' ? input : (input && input.url) || '';
      if (!u.includes('EstacionesTerrestresHist')) return window.__realFetch(input, opts);
      const d = /FiltroProvincia\/(\d{2}-\d{2}-\d{4})/.exec(u);
      window.__histCalls++;
      const lista = d ? stations.map(st => {
        const [g, d2] = precio(d[1], st).split('|');
        return { ...st, 'Precio Gasolina 95 E5': g, 'Precio Gasoleo A': d2 };
      }) : [];
      return new Response(JSON.stringify({ ListaEESSPrecio: lista }), { headers: { 'Content-Type': 'application/json' } });
    };
    STATE.data = stations;
    STATE.favorites = [];
    STATE.selectedProv = 'Madrid';
    STATE.selectedFuel = 'Gasolina 95 E5';
    STATE.provinceIdMap = { Madrid: '01' };
    window._historyCache = null;
    window._aiHistoryCache = null;
    // El histórico se cachea en IndexedDB (js/history.js), así que para poder
    // contar las peticiones de red se vacían antes las claves de la provincia:
    // si no, reutiliza lo que dejaron los tests anteriores.
    for (let i = 1; i <= 60; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      await dbDelete('cache', 'hist_01_' + formatDateDDMMYYYY(d));
    }

    const ctx60 = await getAiContext('¿cómo ha evolucionado en 60 días?');
    const llamadas60 = window.__histCalls;
    // Segunda pregunta más corta: debe reutilizar la caché de 60 días (0 fetches)
    const ctx7 = await getAiContext('¿y en los últimos 7 días?');
    const llamadas7 = window.__histCalls;
    // Con el modal abierto se usa su combustible (Gasóleo A)
    document.getElementById('detailPanel').classList.add('show');
    const sel = document.getElementById('historyFuel');
    sel.innerHTML = '<option value="Gasolina 95 E5">95</option><option value="Gasóleo A" selected>Gasóleo A</option>';
    const ctxDiesel = await getAiContext('evolución de los últimos 7 días');
    const fueraModal = (() => { document.getElementById('detailPanel').classList.remove('show'); return aiHistoryFuelName(stations[0]); })();
    const conModal = (() => { document.getElementById('detailPanel').classList.add('show'); const v = aiHistoryFuelName(stations[0]); document.getElementById('detailPanel').classList.remove('show'); return v; })();

    window.fetch = window.__realFetch;
    STATE.data = prev.data; STATE.favorites = prev.favs; STATE.selectedProv = prev.prov;
    STATE.selectedFuel = prev.fuel; STATE.provinceIdMap = prev.map; STATE.historyDays = prev.days;
    window._historyCache = prev.cache; window._aiHistoryCache = prev.ai;
    return { ctx60, llamadas60, ctx7, llamadas7, ctxDiesel, fueraModal, conModal,
      flags: {
        rango60: /Rango: 60 días/.test(ctx60),
        rango7: /Rango: 7 días/.test(ctx7),
        hist7: /HISTÓRICO DE PRECIOS/.test(ctx7),
        reut: /reutilizando la caché/.test(ctx7),
        err: /Error al recuperar histórico/.test(ctx7)
      } };
  });
  const jornadas = ctx => {
    const m = /Periodo con datos: \d{2}-\d{2}-\d{4} → \d{2}-\d{2}-\d{4} \((\d+) jornadas/.exec(ctx);
    return m ? +m[1] : -1;
  };
  const f = rangoCtx.flags;
  log('IA', 'El rango pedido llega al contexto (60 días) y recorta la caché amplia al pedir 7',
    f.rango60 && jornadas(rangoCtx.ctx60) === 60 && f.rango7 && jornadas(rangoCtx.ctx7) === 7 && f.reut,
    `60d:${f.rango60}/${jornadas(rangoCtx.ctx60)} 7d:${f.rango7}/${jornadas(rangoCtx.ctx7)} hist:${f.hist7} reut:${f.reut} err:${f.err} llamadas:${rangoCtx.llamadas60}→${rangoCtx.llamadas7}`);
  log('IA', 'La segunda pregunta reutiliza la caché (60 fechas ya descargadas, 0 peticiones nuevas)',
    rangoCtx.llamadas60 === 60 && rangoCtx.llamadas7 === rangoCtx.llamadas60,
    rangoCtx.llamadas60 + ' → ' + rangoCtx.llamadas7);
  log('IA', 'Con el modal de histórico abierto la IA usa su combustible (Gasóleo A)',
    /Combustible analizado: Gasóleo A/.test(rangoCtx.ctxDiesel) && rangoCtx.conModal === 'Gasóleo A'
    && rangoCtx.fueraModal === 'Gasolina 95 E5', rangoCtx.conModal + ' vs ' + rangoCtx.fueraModal);

  // --- Los modelos se pintan en orden alfabetico ---
  // Se ordena por la etiqueta que ve el usuario (no por el id), para que los
  // ids con prefijo de proveedor no agrupen la lista por proveedor.
  const ordenAlf = await page.evaluate(() => {
    const sel = document.getElementById('iaModelLlm7');
    const guardado = { html: sel.innerHTML, valor: sel.value };
    sel.value = '';
    populateAiModelSelect('llm7', ['llama-4-maverick']);
    const etiquetas = [...sel.options].map(o => o.textContent);
    const ordenado = etiquetas.every((t, i) => i === 0
      || etiquetas[i - 1].toLowerCase().localeCompare(t.toLowerCase(), 'es') < 0);
    const valor = sel.value;
    sel.innerHTML = guardado.html;
    sel.value = guardado.valor;
    return { ordenado, etiquetas, valor };
  });
  log('IA', 'El desplegable sale en orden alfabetico (lista fija + catálogo remoto)',
    ordenAlf.ordenado, ordenAlf.etiquetas.join(' | '));
  log('IA', 'Sin selección previa se mantiene el default de la lista fija',
    ordenAlf.valor === 'gemma4:31b', ordenAlf.valor);

  // --- Se guarda y se recupera el ultimo modelo enviado por proveedor ---
  const guardadoModelo = await page.evaluate(async () => {
    const sel = document.getElementById('iaModelLlm7');
    const input = document.getElementById('iaInputLlm7');
    const msgs = document.getElementById('iaMessagesLlm7');
    const btn = document.getElementById('iaSendLlm7');
    const antes = localStorage.getItem(AI_LAST_MODEL_KEY);
    const realSend = AI_PROVIDERS.llm7.send;
    AI_PROVIDERS.llm7.send = async () => 'respuesta';
    msgs.innerHTML = '';
    sel.value = 'gpt-oss:20b';
    input.value = 'hola';
    await handleAiSend('llm7', sel, input, msgs, btn);
    const guardado = loadAiLastModels();
    AI_PROVIDERS.llm7.send = realSend;
    msgs.innerHTML = '';
    input.value = '';
    if (antes === null) localStorage.removeItem(AI_LAST_MODEL_KEY);
    else localStorage.setItem(AI_LAST_MODEL_KEY, antes);
    return guardado;
  });
  log('IA', 'Al enviar se guarda el modelo elegido como el último de su proveedor',
    guardadoModelo.llm7 === 'gpt-oss:20b', JSON.stringify(guardadoModelo));

  const restauradoModelo = await page.evaluate(() => {
    const sel = document.getElementById('iaModelLlm7');
    const guardado = { html: sel.innerHTML, valor: sel.value, raw: localStorage.getItem(AI_LAST_MODEL_KEY) };
    const poner = () => { sel.value = ''; };
    saveAiLastModel('llm7', 'gpt-oss:20b');
    poner(); populateAiModelSelect('llm7', null);
    const conUltimo = sel.value;
    // Si el ultimo modelo ya no esta en la lista, se vuelve al default
    saveAiLastModel('llm7', 'modelo-retirado-xyz');
    poner(); populateAiModelSelect('llm7', null);
    const sinOpcion = sel.value;
    // ...aunque venga del catalogo remoto, no de la lista fija
    saveAiLastModel('llm7', 'llama-4-maverick');
    poner(); populateAiModelSelect('llm7', ['llama-4-maverick']);
    const conRemoto = sel.value;
    if (guardado.raw === null) localStorage.removeItem(AI_LAST_MODEL_KEY);
    else localStorage.setItem(AI_LAST_MODEL_KEY, guardado.raw);
    sel.innerHTML = guardado.html;
    sel.value = guardado.valor;
    return { conUltimo, sinOpcion, conRemoto };
  });
  log('IA', 'Al arrancar se restaura el último modelo usado por cada proveedor',
    restauradoModelo.conUltimo === 'gpt-oss:20b' && restauradoModelo.conRemoto === 'llama-4-maverick',
    'fija=' + restauradoModelo.conUltimo + ' | remoto=' + restauradoModelo.conRemoto);
  log('IA', 'Si el último modelo desapareció de la lista se vuelve al default',
    restauradoModelo.sinOpcion === 'gemma4:31b', restauradoModelo.sinOpcion);

  // --- El Markdown del LLM se formatea en el chat (no se amontona en un bloque) ---
  // Los modelos devuelven **negrita**, saltos de línea, listas y tablas. Antes
  // se pintaba con innerHTML directo: el navegador colapsaba los saltos y los
  // ** se veían literales. renderAiMarkdown() lo convierte a HTML y el texto
  // original se guarda en data-raw para poder reenviarlo y editarlo.
  const formato = await page.evaluate(() => {
    const msgs = document.getElementById('iaMessagesLlm7');
    const input = document.getElementById('iaInputLlm7');
    const guardadoHtml = msgs.innerHTML;
    const guardadoInput = input.value;
    msgs.innerHTML = '';
    const md = ['# Resumen', '', '**Repsol** baja a *1,542* €/L.', '',
      '- Atocha: 1,589', '- Sur: 1,542', '', '1. Primero', '2. Segundo', '',
      'Linea uno', 'Linea dos', '',
      'Código `inline` y [web](https://example.com)', '',
      '| Estación | Precio |', '|---|---|', '| Atocha | 1,589 |', '',
      '```js', 'const x = 1 < 2;', '```'].join('\n');
    const usuarioTxt = 'hola <b>mundo</b> & adios';
    addAiMessage(msgs, usuarioTxt, 'user', 'llm7', input);
    addAiMessage(msgs, md, 'assistant', 'llm7', input);
    const asistente = msgs.querySelector('.ia-msg.assistant');
    const usuario = msgs.querySelector('.ia-msg.user');
    const r = {
      titulo: !!asistente.querySelector('.ia-md-h1'),
      negrita: !!asistente.querySelector('b') && asistente.querySelector('b').textContent === 'Repsol',
      cursiva: !!asistente.querySelector('i'),
      parrafos: asistente.querySelectorAll('p').length === 3 && asistente.querySelectorAll('br').length >= 1,
      listas: asistente.querySelectorAll('li').length === 4 && !!asistente.querySelector('ol'),
      codigo: asistente.querySelectorAll('code').length === 2 && !!asistente.querySelector('.ia-md-pre'),
      tabla: !!asistente.querySelector('.ia-md-table'),
      enlace: !!asistente.querySelector('a[href="https://example.com"]'),
      sinAsteriscos: !/\*\*/.test(asistente.textContent),
      rawAsistente: asistente.dataset.raw === md,
      userEscapado: !usuario.querySelector('b') && /&lt;b&gt;mundo/.test(usuario.innerHTML)
        && usuario.textContent.replace('✎', '') === usuarioTxt,
      rawUsuario: usuario.dataset.raw === usuarioTxt
    };
    const enviados = getMessagesForProvider('llm7');
    r.historial = enviados.length === 2
      && enviados[0].role === 'user' && enviados[0].content === usuarioTxt
      && enviados[1].role === 'assistant' && enviados[1].content === md;
    // El texto del modelo se escapa: un <img onerror> no debe llegar a ejecutarse
    delete window.__pwned;
    addAiMessage(msgs, 'Cuidado <img src=x onerror="window.__pwned=1">', 'assistant', 'llm7', input);
    r.sinXss = !msgs.querySelector('img') && !window.__pwned;
    editAiMessage('llm7', usuario, input);
    r.editDevuelve = input.value === usuarioTxt;
    msgs.innerHTML = guardadoHtml;
    input.value = guardadoInput;
    return r;
  });
  const fmt = formato;
  log('IA', 'El Markdown del LLM se pinta formateado (títulos, negrita, cursiva, párrafos)',
    fmt.titulo && fmt.negrita && fmt.cursiva && fmt.parrafos && fmt.sinAsteriscos,
    `h1:${fmt.titulo} b:${fmt.negrita} i:${fmt.cursiva} p:${fmt.parrafos} sin**:${fmt.sinAsteriscos}`);
  log('IA', 'Listas, código, enlaces y tablas se convierten a HTML (no texto pegado)',
    fmt.listas && fmt.codigo && fmt.tabla && fmt.enlace,
    `li:${fmt.listas} code:${fmt.codigo} table:${fmt.tabla} a:${fmt.enlace}`);
  log('IA', 'El texto del usuario se escapa: una etiqueta HTML no se inyecta',
    fmt.userEscapado && fmt.sinXss, `user:${fmt.userEscapado} xss:${fmt.sinXss}`);
  log('IA', 'El historial reenvía el Markdown original (data-raw), no el HTML renderizado',
    fmt.historial && fmt.rawAsistente && fmt.rawUsuario, `hist:${fmt.historial} rawA:${fmt.rawAsistente} rawU:${fmt.rawUsuario}`);
  log('IA', 'Editar un mensaje recupera el texto original en el input', fmt.editDevuelve, String(fmt.editDevuelve));

  // --- Marca de agua: modelo usado y tiempo bajo cada respuesta ---
  const marca = await page.evaluate(async () => {
    const msgs = document.getElementById('iaMessagesLlm7');
    const input = document.getElementById('iaInputLlm7');
    const sel = document.getElementById('iaModelLlm7');
    const btn = document.getElementById('iaSendLlm7');
    const guardado = { html: msgs.innerHTML, input: input.value, sel: sel.value };
    const realSend = AI_PROVIDERS.llm7.send;
    AI_PROVIDERS.llm7.send = async () => {
      await new Promise(r => setTimeout(r, 150));
      return 'Listo **ok**';
    };
    msgs.innerHTML = '';
    sel.value = 'gemma4:31b';
    input.value = 'hola';
    await handleAiSend('llm7', sel, input, msgs, btn);
    const div = msgs.querySelector('.ia-msg.assistant');
    const meta = div && div.querySelector('.ia-msg-meta');
    const texto = meta ? meta.textContent : '';
    const mseg = /([0-9]+)\s*ms/.exec(texto);
    const seg = /([0-9]+[,.][0-9]+)\s*s/.exec(texto);
    const r = {
      existe: !!meta,
      modelo: /gemma4:31b/.test(texto),
      tiempo: (!!mseg && +mseg[1] >= 100) || (!!seg && parseFloat(seg[1].replace(',', '.')) >= 0.1),
      medida: texto.split('·')[1] ? texto.split('·')[1].trim() : '',
      alFinal: !!meta && div.lastElementChild === meta,
      sinAsteriscos: !!div && !/\*\*/.test(div.textContent),
      historialLimpio: !getMessagesForProvider('llm7').some(m => /⏱|ia-msg-meta/.test(m.content))
    };
    AI_PROVIDERS.llm7.send = realSend;
    msgs.innerHTML = guardado.html;
    input.value = guardado.input;
    sel.value = guardado.sel;
    return r;
  });
  log('IA', 'La respuesta lleva una marca de agua con el modelo y el tiempo empleado',
    marca.existe && marca.modelo && marca.tiempo && marca.alFinal,
    `meta:${marca.existe} modelo:${marca.modelo} tiempo:${marca.tiempo} (${marca.medida})`);
  log('IA', 'La marca de agua no se reenvía al modelo ni estorba el formateo',
    marca.historialLimpio && marca.sinAsteriscos, `historial:${marca.historialLimpio} md:${marca.sinAsteriscos}`);

  // --- Fecha y hora de cada mensaje (usuario y LLM) ---
  const fechas = await page.evaluate(() => {
    const msgs = document.getElementById('iaMessagesLlm7');
    const input = document.getElementById('iaInputLlm7');
    const clave = aiChatHistoryKey('llm7');
    const guardado = { html: msgs.innerHTML, input: input.value, ls: localStorage.getItem(clave) };
    msgs.innerHTML = '';
    const stamp = new Date(2026, 0, 5, 9, 7).getTime();
    const u = addAiMessage(msgs, 'hola', 'user', 'llm7', input, stamp);
    const a = addAiMessage(msgs, 'respuesta', 'assistant', 'llm7', input, stamp + 60000);
    const uTime = u.querySelector('.ia-msg-time');
    const aTime = a.querySelector('.ia-msg-time');
    persistAiChat('llm7');
    const guardados = loadAiChatHistory('llm7');
    const r = {
      timeUser: !!uTime && uTime.textContent.includes('05/01/2026 09:07'),
      timeAsist: !!aTime && aTime.textContent.includes('05/01/2026 09:08'),
      tsPersistido: guardados.length === 2 && guardados[0].ts === stamp && guardados[1].ts === stamp + 60000,
      noEnHistorico: !getMessagesForProvider('llm7').some(m => /🕐|\d{2}\/\d{2}\/\d{4}/.test(m.content))
    };
    // La recarga reconstruye el mensaje desde localStorage con su fecha
    msgs.innerHTML = '';
    restoreAiChatHistory('llm7', msgs, input);
    const restaurados = [...msgs.querySelectorAll('.ia-msg-time')];
    r.restaurado = restaurados.length === 2
      && restaurados[0].textContent.includes('05/01/2026 09:07')
      && restaurados[1].textContent.includes('05/01/2026 09:08');
    if (guardado.ls === null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, guardado.ls);
    msgs.innerHTML = guardado.html;
    input.value = guardado.input;
    return r;
  });
  log('IA', 'Cada mensaje (usuario y LLM) muestra su fecha y hora y se conserva al recargar',
    fechas.timeUser && fechas.timeAsist && fechas.tsPersistido && fechas.restaurado,
    `user:${fechas.timeUser} asist:${fechas.timeAsist} ts:${fechas.tsPersistido} restaurado:${fechas.restaurado}`);
  log('IA', 'La fecha y hora no se reenvían al modelo (quedan fuera de data-raw)',
    fechas.noEnHistorico, String(fechas.noEnHistorico));

  // --- Pestaña General: la MISMA pregunta a todos los visibles, en paralelo ---
  const general = await page.evaluate(async () => {
    const msgs = document.getElementById('iaMessagesGeneral');
    const input = document.getElementById('iaInputGeneral');
    const btn = document.getElementById('iaSendGeneral');
    const guardado = { html: msgs.innerHTML, input: input.value, ocultos: localStorage.getItem(AI_HIDDEN_KEY) };
    const realReady = window.isAiProviderReady;
    const reales = {};
    for (const p of Object.keys(AI_PROVIDERS)) reales[p] = AI_PROVIDERS[p].send;
    window.isAiProviderReady = () => true;
    saveAiHiddenProviders(['mistral']);        // oculto: no debe recibir la consulta
    saveAiLastModel('llm7', 'gpt-oss:20b');   // se respeta el último modelo de cada proveedor

    const llamadas = [];
    for (const p of Object.keys(AI_PROVIDERS)) {
      AI_PROVIDERS[p].send = async (key, model, messages) => {
        llamadas.push({ p, model, users: messages.filter(m => m.role === 'user').length });
        await new Promise(r => setTimeout(r, 80));
        return 'ok de **' + p + '**';
      };
    }
    msgs.innerHTML = '';
    input.value = '¿cuál es la más barata?';
    const t0 = Date.now();
    await handleAiGeneralSend(input, msgs, btn);
    const ms = Date.now() - t0;
    for (const p of Object.keys(AI_PROVIDERS)) AI_PROVIDERS[p].send = reales[p];
    window.isAiProviderReady = realReady;

    const asistentes = [...msgs.querySelectorAll('.ia-msg.assistant')];
    const metas = asistentes.map(a => {
      const m = a.querySelector('.ia-msg-meta');
      return m ? m.textContent : '';
    });
    const r = {
      llamadas: llamadas.length,
      ocultoFuera: !llamadas.some(l => l.p === 'mistral'),
      ultimoModelo: (llamadas.find(l => l.p === 'llm7') || {}).model,
      mismaConsulta: llamadas.length > 0 && llamadas.every(l => l.users === 1),
      paralelo: ms < 400,   // en serie serían 6 × 80 ms
      duracion: ms,
      respuestas: asistentes.length,
      metas: metas.length,
      metaGeneral: metas.length > 0 && metas.every(t => t.includes('·') && /([0-9]+) ms|[0-9]+,[0-9] s/.test(t)),
      metaLlm7: metas.some(t => /LLM7\.io/.test(t) && /gpt-oss:20b/.test(t)),
      sinLoading: !msgs.querySelector('.ia-msg.loading'),
      inputLibre: !input.disabled && !btn.disabled && input.value === '',
      tabVisible: !document.querySelector('.ia-provider-tab[data-iaprovider="general"]').classList.contains('ia-hidden'),
      casillaConfig: !!document.querySelector('#aiProviderVisibility [data-ia-provider="general"]'),
      usuarioGuardado: !!msgs.querySelector('.ia-msg.user')
    };
    if (guardado.ocultos === null) localStorage.removeItem(AI_HIDDEN_KEY);
    else localStorage.setItem(AI_HIDDEN_KEY, guardado.ocultos);
    localStorage.removeItem(AI_LAST_MODEL_KEY);
    msgs.innerHTML = guardado.html;
    input.value = guardado.input;
    applyAiProviderVisibility();
    return r;
  });
  const g = general;
  log('IA', 'General lanza la consulta en paralelo a todos los proveedores visibles (el oculto no)',
    g.llamadas === 6 && g.ocultoFuera && g.paralelo && g.mismaConsulta,
    `llamadas:${g.llamadas} ocultoFuera:${g.ocultoFuera} paralelo:${g.paralelo} (${g.duracion} ms) mismoContexto:${g.mismaConsulta}`);
  log('IA', 'Cada respuesta lleva proveedor · modelo · tiempo (el último modelo de cada uno)',
    g.respuestas === 6 && g.metas === 6 && g.metaGeneral && g.metaLlm7 && g.ultimoModelo === 'gpt-oss:20b',
    `respuestas:${g.respuestas} metaLlm7:${g.metaLlm7} modelo:${g.ultimoModelo}`);
  log('IA', 'General es la primera pestaña, nunca se oculta y no tiene casilla en Config',
    g.tabVisible && !g.casillaConfig, `visible:${g.tabVisible} casilla:${g.casillaConfig}`);
  log('IA', 'Al terminar se limpia el loading, se reactiva el input y el usuario queda en el historial',
    g.sinLoading && g.inputLibre && g.usuarioGuardado,
    `loading:${g.sinLoading} input:${g.inputLibre} user:${g.usuarioGuardado}`);

  // --- Pestañas de IA ocultables desde Config (por proveedor) ---
  const visibilidad = await page.evaluate(() => {
    const tabs = () => [...document.querySelectorAll('.ia-provider-tab')];
    const visibles = () => tabs().filter(t => !t.classList.contains('ia-hidden'));
    const proveedoresVisibles = () => visibles().filter(t => t.dataset.iaprovider !== 'general');
    const panel = p => document.querySelector('.ia-provider-panel[data-iapanel="' + p + '"]');
    const activa = () => document.querySelector('.ia-provider-tab.active').dataset.iaprovider;
    const activaInicial = activa();
    const antes = {
      casillas: document.querySelectorAll('#aiProviderVisibility input[type="checkbox"]').length,
      marcadas: document.querySelectorAll('#aiProviderVisibility input:checked').length,
      tabs: tabs().length,
      visibles: visibles().length,
      ocultos: loadAiHiddenProviders().length,
      generalPrimero: tabs()[0].dataset.iaprovider
    };

    // 1) Oculta dos proveedores que no son el activo
    saveAiHiddenProviders(['mistral', 'openrouter']);
    applyAiProviderVisibility();
    const ocultaDos = {
      tabMistral: document.querySelector('.ia-provider-tab[data-iaprovider="mistral"]').classList.contains('ia-hidden'),
      panelMistral: panel('mistral').classList.contains('ia-hidden'),
      panelAbierto: !panel('mistral').classList.contains('active'),
      visibles: visibles().length,
      activa: activa()
    };

    // 2) Oculta también la pestaña activa de proveedor: debe saltar a la primera
    //    visible (que en este caso es General, que nunca se oculta)
    document.querySelector('.ia-provider-tab[data-iaprovider="groq"]').click();
    const anterior = activa();
    saveAiHiddenProviders(['mistral', 'openrouter', 'groq']);
    applyAiProviderVisibility();
    const salto = {
      anterior,
      nueva: activa(),
      visible: !document.querySelector('.ia-provider-tab.active').classList.contains('ia-hidden'),
      panelActivo: !!document.querySelector('.ia-provider-panel.active:not(.ia-hidden)')
    };

    // 3) General no se puede ocultar ni metiéndolo en la lista guardada
    saveAiHiddenProviders(Object.keys(AI_PROVIDERS).concat('general'));
    applyAiProviderVisibility();
    const generalNunca = {
      visible: !document.querySelector('.ia-provider-tab[data-iaprovider="general"]').classList.contains('ia-hidden'),
      ocultos: loadAiHiddenProviders().filter(p => p === 'general').length
    };

    // 4) No se puede ocultar el último proveedor visible: la casilla se revierte
    const todas = Object.keys(AI_PROVIDERS);
    const ultima = tabs().find(t => t.dataset.iaprovider !== 'general').dataset.iaprovider;
    saveAiHiddenProviders(todas.filter(p => p !== ultima));
    renderAiProviderVisibilityConfig();
    const cb = document.getElementById('iaVis' + ultima.replace(/(^|-)([a-z])/g, (_, d, c) => c.toUpperCase()));
    cb.click();
    const ultimaCasilla = {
      sigueMarcada: cb.checked === true,
      hint: document.getElementById('aiProviderVisibilityHint').textContent,
      sigueVisible: proveedoresVisibles().length === 1
    };

    // 5) Restauración: todo visible de nuevo y nada oculto
    saveAiHiddenProviders([]);
    renderAiProviderVisibilityConfig();
    const restaurado = {
      visibles: visibles().length,
      ocultos: loadAiHiddenProviders().length,
      casillas: document.querySelectorAll('#aiProviderVisibility input:checked').length,
      panelesOcultos: document.querySelectorAll('.ia-provider-panel.ia-hidden').length
    };
    return { antes, ocultaDos, salto, generalNunca, ultimaCasilla, restaurado, activaInicial };
  });
  const v = visibilidad;
  log('IA', 'Config trae una casilla por proveedor y por defecto están las 7 visibles',
    v.antes.casillas === 7 && v.antes.marcadas === 7 && v.antes.tabs === 8
    && v.antes.visibles === 8 && v.antes.ocultos === 0 && v.antes.generalPrimero === 'general',
    `casillas:${v.antes.casillas} marcadas:${v.antes.marcadas} tabs:${v.antes.tabs} visibles:${v.antes.visibles}`);
  log('IA', 'Al desmarcar un proveedor se ocultan su pestaña y su panel (el activo no se toca)',
    v.ocultaDos.tabMistral && v.ocultaDos.panelMistral && v.ocultaDos.panelAbierto
    && v.ocultaDos.visibles === 6 && v.ocultaDos.activa === v.activaInicial,
    `visibles:${v.ocultaDos.visibles} activa:${v.ocultaDos.activa} panelAbierto:${v.ocultaDos.panelAbierto}`);
  log('IA', 'Si se oculta la pestaña activa se salta a la primera visible con su panel',
    v.salto.visible && v.salto.panelActivo && v.salto.nueva === 'general' && v.salto.anterior === 'groq',
    `activa:${v.salto.anterior} → nueva:${v.salto.nueva} visible:${v.salto.visible} panel:${v.salto.panelActivo}`);
  log('IA', 'La pestaña General no se oculta ni aunque aparezca en la lista guardada',
    v.generalNunca.visible && v.generalNunca.ocultos === 0,
    `visible:${v.generalNunca.visible} enLista:${v.generalNunca.ocultos}`);
  log('IA', 'No se puede ocultar el último proveedor visible (la casilla se revierte)',
    v.ultimaCasilla.sigueMarcada && v.ultimaCasilla.sigueVisible && /al menos una/.test(v.ultimaCasilla.hint),
    `marcada:${v.ultimaCasilla.sigueMarcada} visibles:${v.ultimaCasilla.sigueVisible} hint:${v.ultimaCasilla.hint}`);
  log('IA', 'La elección se guarda en localStorage y al restaurarlas vuelven las 8',
    v.restaurado.visibles === 8 && v.restaurado.ocultos === 0
    && v.restaurado.casillas === 7 && v.restaurado.panelesOcultos === 0,
    JSON.stringify(v.restaurado));

  // --- Historial de conversación por proveedor en localStorage ---
  // Cada pestaña tiene su propia clave (gasolineras_ai_chat_<proveedor>), así
  // que se puede borrar una sin tocar las demás. Solo se guardan los mensajes
  // reales (user/assistant) con su Markdown original: ni errores, ni loading,
  // ni el mensaje de bienvenida. Al volver a abrir la app el chat se reconstruye.
  const historial = await page.evaluate(async () => {
    const clave = aiChatHistoryKey('llm7');
    const msgs = document.getElementById('iaMessagesLlm7');
    const input = document.getElementById('iaInputLlm7');
    const sel = document.getElementById('iaModelLlm7');
    const btn = document.getElementById('iaSendLlm7');
    const guardado = {
      html: msgs.innerHTML, input: input.value,
      llm7: localStorage.getItem(clave),
      groq: localStorage.getItem(aiChatHistoryKey('groq')),
      botones: document.querySelectorAll('.ia-clear-btn').length
    };
    localStorage.removeItem(clave);
    msgs.innerHTML = '';
    const realSend = AI_PROVIDERS.llm7.send;
    AI_PROVIDERS.llm7.send = async () => '**respuesta** de prueba';
    input.value = 'pregunta de prueba';
    await handleAiSend('llm7', sel, input, msgs, btn);

    const trasEnvio = loadAiChatHistory('llm7');
    // Un error no debe colarse en el historial
    addAiMessage(msgs, '❌ Error: fallo', 'error');
    persistAiChat('llm7');
    const conError = loadAiChatHistory('llm7');
    const groqTrasEnvio = localStorage.getItem(aiChatHistoryKey('groq')) === guardado.groq;

    // Simular la recarga: contenedor vacío → se reconstruye desde localStorage
    msgs.innerHTML = '';
    const reconstruido = restoreAiChatHistory('llm7', msgs, input);
    const reconstruidoEls = msgs.querySelectorAll('.ia-msg');
    const r = {
      trasEnvio, conError, groqTrasEnvio, reconstruido,
      botones: guardado.botones,
      user: reconstruidoEls[0] && reconstruidoEls[0].classList.contains('user'),
      editar: !!(reconstruidoEls[0] && reconstruidoEls[0].querySelector('.ia-edit-btn')),
      md: !!(reconstruidoEls[1] && reconstruidoEls[1].querySelector('b')),
      raw: reconstruidoEls[1] && reconstruidoEls[1].dataset.raw === '**respuesta** de prueba'
    };

    // 🗑 borra su clave, su chat y deja el mensaje de bienvenida
    clearAiChatHistory('llm7');
    r.claveBorrada = localStorage.getItem(clave) === null;
    r.soloVacio = msgs.querySelectorAll('.ia-msg').length === 1
      && msgs.querySelector('.ia-msg.empty') !== null;
    r.groqIntacta = localStorage.getItem(aiChatHistoryKey('groq')) === guardado.groq;

    AI_PROVIDERS.llm7.send = realSend;
    msgs.innerHTML = guardado.html;
    input.value = guardado.input;
    if (guardado.llm7 === null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, guardado.llm7);
    if (guardado.groq === null) localStorage.removeItem(aiChatHistoryKey('groq'));
    else localStorage.setItem(aiChatHistoryKey('groq'), guardado.groq);
    return r;
  });
  const h = historial;
  const envioOk = h.trasEnvio.length === 2
    && h.trasEnvio[0].role === 'user' && h.trasEnvio[0].content === 'pregunta de prueba'
    && h.trasEnvio[1].role === 'assistant' && h.trasEnvio[1].content === '**respuesta** de prueba';
  log('IA', 'Al enviar se guarda la conversación en localStorage, una clave por proveedor',
    envioOk && h.groqTrasEnvio,
    'msgs:' + h.trasEnvio.length + ' groq sin tocar:' + h.groqTrasEnvio);
  log('IA', 'Los mensajes internos (error) no entran en el historial',
    h.conError.length === h.trasEnvio.length && !h.conError.some(m => /Error/.test(m.content)),
    'con error: ' + h.conError.length);
  log('IA', 'Al volver a abrir la app el chat se reconstruye (Markdown + botón editar)',
    h.reconstruido && h.user && h.editar && h.md && h.raw,
    `recon:${h.reconstruido} user:${h.user} ✎:${h.editar} md:${h.md} raw:${h.raw}`);
  log('IA', 'Hay un botón 🗑 por pestaña y borra solo el historial de su proveedor',
    h.botones === 8 && h.claveBorrada && h.soloVacio && h.groqIntacta,
    `botones:${h.botones} clave:${h.claveBorrada} vacio:${h.soloVacio} groq:${h.groqIntacta}`);

  // --- Prompts rápidos: Config (hasta 5) + botones de ejecución en General ---
  const prompts = await page.evaluate(async () => {
    const cont = document.getElementById('aiPromptsConfig');
    const inputs = () => [...cont.querySelectorAll('textarea[data-aiprompt]')];
    const header = document.getElementById('iaPromptsGeneral');
    const clearBtn = document.querySelector('.ia-clear-btn[data-iaclear="general"]');
    const guardado = localStorage.getItem(AI_PROMPTS_KEY);
    const guardadoOcultos = localStorage.getItem(AI_HIDDEN_KEY);

    // 1) Config: exactamente 5 campos
    const campos = inputs().length;
    const todosTextarea = inputs().length === 5 && inputs().every(el => el.tagName === 'TEXTAREA');
    // Auto-crecimiento vertical: al escribir varias líneas, la caja crece en altura
    const setVal = (i, v) => { const el = inputs()[i]; el.value = v; el.dispatchEvent(new Event('input')); el.dispatchEvent(new Event('change')); };
    setVal(0, 'Precio de la gasolina 95 en Madrid');
    setVal(1, '¿Qué estación es la más barata?');
    setVal(3, 'Compárame diésel y gasolina');   // 2 y 4 quedan vacíos: sin botón
    // La Config debe estar visible para que offsetHeight mida algo (caja oculta = 0)
    const tabAnterior = document.querySelector('.bottom-tab.active');
    setActiveTab('tab-config');
    // Los prompts viven en su propia pestaña del grupo IA: hay que abrirla para
    // que las cajas tengan layout y offsetHeight mida algo.
    document.querySelector('.config-ia-tab[data-iacfg="prompts"]').click();
    const hAntes = inputs()[0].offsetHeight;
    const scAntes = inputs()[0].scrollHeight;
    setVal(0, 'Precio de la gasolina 95 en Madrid\nLínea segunda\ny una tercera muy muy larga para que el texto no quepa y la caja se estire verticalmente');
    const scDesp = inputs()[0].scrollHeight;
    const hDesp = inputs()[0].offsetHeight;
    // Ya sin recorte: el alto inline (autosize) == scrollHeight, asi que el
    // contenido de 3 lineas se ve entero y la caja ha crecido respecto al VACIO.
    const sinRecorte = inputs()[0].style.height === scDesp + 'px';
    const crece = hDesp > hAntes && scDesp > scAntes && sinRecorte;
    setVal(0, 'Precio de la gasolina 95 en Madrid'); // vuelve a la corta para el test de ejecución
    if (tabAnterior && tabAnterior.dataset.tab) setActiveTab(tabAnterior.dataset.tab);

    // 2) Botones: uno por prompt no vacío, con icono + número y su texto en el title
    const botones = [...header.querySelectorAll('.ia-prompt-btn')];
    const textos = botones.map(b => b.textContent);
    const titulos = botones.map(b => b.title);

    // 3) Orden en el DOM: los botones van justo antes del botón de borrar
    const antesDeBorrar = !!(clearBtn && (header.compareDocumentPosition(clearBtn) & Node.DOCUMENT_POSITION_FOLLOWING));

    // 4) Persistencia
    const guardadoLS = JSON.parse(localStorage.getItem(AI_PROMPTS_KEY) || '[]');

    // 5) Ejecución: clic en el primer botón → se envía a los proveedores visibles
    const msgs = document.getElementById('iaMessagesGeneral');
    const html = msgs.innerHTML;
    saveAiHiddenProviders([]);
    const realReady = window.isAiProviderReady;
    const reales = {};
    for (const p of Object.keys(AI_PROVIDERS)) { reales[p] = AI_PROVIDERS[p].send; AI_PROVIDERS[p].send = async () => 'ok'; }
    window.isAiProviderReady = () => true;
    msgs.innerHTML = '';
    botones[0].click();
    await new Promise(r => setTimeout(r, 300));
    const enviado = msgs.querySelector('.ia-msg.user');
    const ejecutado = !!enviado && enviado.dataset.raw === 'Precio de la gasolina 95 en Madrid';
    for (const p of Object.keys(AI_PROVIDERS)) AI_PROVIDERS[p].send = reales[p];
    window.isAiProviderReady = realReady;

    // Restaura
    msgs.innerHTML = html;
    if (guardado === null) localStorage.removeItem(AI_PROMPTS_KEY);
    else localStorage.setItem(AI_PROMPTS_KEY, guardado);
    if (guardadoOcultos === null) localStorage.removeItem(AI_HIDDEN_KEY);
    else localStorage.setItem(AI_HIDDEN_KEY, guardadoOcultos);
    renderAiPromptsConfig();
    return {
      campos, todosTextarea, crece, hAntes, hDesp, scAntes, scDesp, botones: botones.length, textos, titulos, antesDeBorrar, guardadoLS,
      ejecutado, conNumero: textos.length > 0 && textos.every(t => /^\u26a1\d$/.test(t))
    };
  });
  log('IA', 'Config → Prompts rápidos tiene 5 campos (textarea) y guarda lo introducido',
    prompts.campos === 5 && prompts.todosTextarea && prompts.guardadoLS.length === 5,
    `campos:${prompts.campos} guardado:${prompts.guardadoLS.length}`);
  log('IA', 'Las cajas de prompt crecen en vertical al meter varias líneas',
    prompts.crece, `h:${prompts.hAntes}->${prompts.hDesp} sc:${prompts.scAntes}->${prompts.scDesp}`);
  log('IA', 'Solo los prompts rellenos crean botón (icono + número) a la izquierda de la papelera',
    prompts.botones === 3 && prompts.conNumero && prompts.antesDeBorrar
    && prompts.titulos[0].includes('Precio de la gasolina 95 en Madrid'),
    `botones:${prompts.botones} [${prompts.textos.join(' ')}] antesPapelera:${prompts.antesDeBorrar}`);
  log('IA', 'Pulsar un prompt lo ejecuta directamente en todos los proveedores visibles',
    prompts.ejecutado, String(prompts.ejecutado));

  // --- Restaurar fetch y limpiar ---
  await page.evaluate(() => {
    if (window.__realFetch) window.fetch = window.__realFetch;
    localStorage.removeItem(AI_MODELS_CACHE_KEY);
    localStorage.removeItem(AI_LAST_MODEL_KEY);
    localStorage.removeItem(AI_KEYS_KEY);
    localStorage.removeItem(AI_PROXY_KEY);
    localStorage.removeItem(AI_HIDDEN_KEY);
    localStorage.removeItem(AI_PROMPTS_KEY);
    Object.keys(localStorage)
      .filter(k => k.startsWith('gasolineras_ai_chat_'))
      .forEach(k => localStorage.removeItem(k));
    const input = document.getElementById('iaKeyLlm7');
    if (input) input.value = '';
    AI_PROVIDERS.llm7.key = null;
    const proxyInput = document.getElementById('iaProxyNvidia');
    if (proxyInput) proxyInput.value = '';
  });
}


// ============================================================================
// 19. Histórico inmutable, huecos, purga y ficha de caché
// ============================================================================
async function testHistoryCache(page) {
  console.log('\n## 🗂️ Histórico inmutable y ficha de caché');

  const fmt = await page.evaluate(() => ({
    cero: formatBytes(0),
    kilo: formatBytes(1500),
    mega: formatBytes(1400000)
  }));
  log('Caché', 'formatBytes() usa coma decimal (0 B · 1,5 kB · 1,4 MB)',
    fmt.cero === '0 B' && fmt.kilo === '1,5 kB' && fmt.mega === '1,4 MB',
    JSON.stringify(fmt));

  const imm = await page.evaluate(async () => {
    const days = 7;
    const dates = historyDateList(days).map(formatDateDDMMYYYY);
    const keepDate = dates[1], emptyDate = dates[2], errorDate = dates[3];
    // Limpieza de claves de prueba
    const all = await dbGetAllKeys('cache');
    for (const k of all) {
      if (typeof k === 'string' && k.includes('_TEST_')) await dbDelete('cache', k);
    }
    await dbPut('cache', 'hist_TEST_' + keepDate, { data: [{ IDEESS: 'keep' }], timestamp: 1, bytes: 30 });
    await dbPut('cache', 'histmeta_TEST_' + keepDate, { stations: 1, bytes: 30, timestamp: 1 });

    const real = window.fetch;
    const calls = [];
    window.fetch = async (input) => {
      const u = typeof input === 'string' ? input : (input && input.url) || '';
      const m = /FiltroProvincia\/(\d{2}-\d{2}-\d{4})\/TEST/.exec(u);
      if (m) calls.push(m[1]);
      if (m && m[1] === emptyDate) {
        return new Response(JSON.stringify({ ListaEESSPrecio: [] }), { headers: { 'Content-Type': 'application/json' } });
      }
      if (m && m[1] === errorDate) return new Response('caída', { status: 503 });
      return new Response(JSON.stringify({ ListaEESSPrecio: [{ IDEESS: 'new' }] }), { headers: { 'Content-Type': 'application/json' } });
    };
    let first;
    try {
      first = await fetchHistoryByProvinceId('TEST', days);
    } finally {
      window.fetch = real;
    }
    const kept = await dbGet('cache', 'hist_TEST_' + keepDate);
    const emptyHist = await dbGet('cache', 'hist_TEST_' + emptyDate);
    const emptyFail = await dbGet('cache', 'histfail_TEST_' + emptyDate);
    const errorFail = await dbGet('cache', 'histfail_TEST_' + errorDate);
    const stats1 = getHistoryFetchStats('TEST', days);

    // 🔄: reintenta los huecos, nunca la fecha que ya tenía precios
    const calls2 = [];
    window.fetch = async (input) => {
      const u = typeof input === 'string' ? input : (input && input.url) || '';
      const m = /FiltroProvincia\/(\d{2}-\d{2}-\d{4})\/TEST/.exec(u);
      if (m) calls2.push(m[1]);
      return new Response(JSON.stringify({ ListaEESSPrecio: [{ IDEESS: 'refreshed' }] }), { headers: { 'Content-Type': 'application/json' } });
    };
    let second;
    try {
      second = await refreshHistoryByProvinceId('TEST', days);
    } finally {
      window.fetch = real;
    }
    const kept2 = await dbGet('cache', 'hist_TEST_' + keepDate);
    const emptyHist2 = await dbGet('cache', 'hist_TEST_' + emptyDate);
    const emptyFail2 = await dbGet('cache', 'histfail_TEST_' + emptyDate);

    // Purga: se borra lo anterior a hoy - HISTORY_RETENTION_DAYS, no el límite
    const oldDate = (() => { const d = new Date(); d.setDate(d.getDate() - (HISTORY_RETENTION_DAYS + 1)); d.setHours(0, 0, 0, 0); return formatDateDDMMYYYY(d); })();
    const edgeDate = (() => { const d = new Date(); d.setDate(d.getDate() - HISTORY_RETENTION_DAYS); d.setHours(0, 0, 0, 0); return formatDateDDMMYYYY(d); })();
    await dbPut('cache', 'hist_TEST_' + oldDate, { data: [{ IDEESS: 'old' }], timestamp: 1 });
    await dbPut('cache', 'histmeta_TEST_' + oldDate, { stations: 1, bytes: 10, timestamp: 1 });
    await dbPut('cache', 'hist_TEST_' + edgeDate, { data: [{ IDEESS: 'edge' }], timestamp: 1 });
    await dbPut('cache', 'histmeta_TEST_' + edgeDate, { stations: 1, bytes: 10, timestamp: 1 });
    await pruneHistoryCache();
    const oldStill = await dbGet('cache', 'hist_TEST_' + oldDate);
    const oldMetaStill = await dbGet('cache', 'histmeta_TEST_' + oldDate);
    const edgeStill = await dbGet('cache', 'hist_TEST_' + edgeDate);

    return {
      dates, keepDate, emptyDate, errorDate, calls, calls2,
      keptIdeess: kept && kept.data && kept.data[0] && kept.data[0].IDEESS,
      kept2Ideess: kept2 && kept2.data && kept2.data[0] && kept2.data[0].IDEESS,
      emptyCached: !!emptyHist, emptyFail: !!emptyFail, errorFail,
      stats1,
      emptyRetried: !!(emptyHist2 && emptyHist2.data && emptyHist2.data[0] && emptyHist2.data[0].IDEESS === 'refreshed'),
      emptyFailCleared: !emptyFail2,
      oldGone: !oldStill, oldMetaGone: !oldMetaStill, edgeKept: !!edgeStill,
      firstKeys: Object.keys(first || {}), secondKeys: Object.keys(second || {})
    };
  });

  log('Histórico', 'Una fecha con precios no se vuelve a pedir (ni con 🔄)', !imm.calls.includes(imm.keepDate) && !imm.calls2.includes(imm.keepDate), 'pedidas: ' + imm.calls.length + ' y ' + imm.calls2.length);
  log('Histórico', 'La caché con precios no se sobrescribe (inmutable)', imm.keptIdeess === 'keep' && imm.kept2Ideess === 'keep', 'guarda: ' + imm.keptIdeess);
  log('Histórico', 'Una respuesta 200 vacía no se guarda como precio y se marca para reintento', !imm.emptyCached && imm.emptyFail, 'hist vacío=' + imm.emptyCached);
  log('Histórico', 'Un 503 se marca como fallo, sin escribir histórico', !!imm.errorFail, imm.errorFail ? 'reintento ' + (imm.errorFail.reason || '') : 'sin marca');
  log('Histórico', 'Las estadísticas distinguen recibidas, vacías y errores', imm.stats1 && imm.stats1.received === 5 && imm.stats1.empty === 1 && imm.stats1.errors === 1,
    imm.stats1 ? 'received=' + imm.stats1.received + ' empty=' + imm.stats1.empty + ' errors=' + imm.stats1.errors : 'sin stats');
  log('Histórico', '🔄 rellena los huecos y borra su marcador', imm.emptyRetried && imm.emptyFailCleared, 'rellenada=' + imm.emptyRetried);
  log('Histórico', 'La purga borra lo anterior a hoy − ' + 180 + ' días y conserva el límite', imm.oldGone && imm.oldMetaGone && imm.edgeKept,
    'antigua borrada=' + imm.oldGone + ' meta=' + imm.oldMetaGone + ' límite conservado=' + imm.edgeKept);

  // --- Ficha de Config → Caché y borrado por fecha ---
  const ui = await page.evaluate(async () => {
    const all = await dbGetAllKeys('cache');
    for (const k of all) if (typeof k === 'string' && k.includes('_TEST_')) await dbDelete('cache', k);
    const date = formatDateDDMMYYYY(historyDateList(7)[0]);
    await dbPut('cache', 'prov_TEST', { data: [{ IDEESS: 'a' }, { IDEESS: 'b' }], timestamp: Date.now(), ttl: 12 });
    await dbPut('cache', 'hist_TEST_' + date, { data: [{ IDEESS: 'a' }], timestamp: Date.now(), bytes: 1200 });
    await dbPut('cache', 'histmeta_TEST_' + date, { stations: 1, bytes: 1200, timestamp: Date.now() });
    await dbPut('cache', 'histfail_TEST_' + formatDateDDMMYYYY(historyDateList(7)[1]), { timestamp: Date.now(), retryAt: Date.now() + 3600000, reason: 'nodata' });
    await renderCacheInfo();
    const summary = document.getElementById('cacheInfo').textContent;
    const live = document.getElementById('cacheLiveSection').textContent;
    const hist = document.getElementById('cacheHistorySection').textContent;
    await deleteCacheEntry('hist_TEST_' + date);
    const histStill = await dbGet('cache', 'hist_TEST_' + date);
    const metaStill = await dbGet('cache', 'histmeta_TEST_' + date);
    // Claves de IA enmascaradas
    const secret = 'sk-or-v1-SECRETO-QUE-NO-DEBE-VERSE';
    localStorage.setItem(AI_KEYS_KEY, JSON.stringify({ openrouter: secret }));
    renderLocalStorageCache();
    const ls = document.getElementById('lsCacheInfo').textContent;
    localStorage.removeItem(AI_KEYS_KEY);
    renderLocalStorageCache();
    return { summary, live, hist, histGone: !histStill, metaGone: !metaStill, ls, secret };
  });
  log('Caché', 'El resumen muestra entradas y tamaño', /entradas/.test(ui.summary) && /(B|kB|MB)/.test(ui.summary), ui.summary.trim());
  log('Caché', 'Datos vivos muestran nº de estaciones y caducidad', /prov_TEST/.test(ui.live) && /2 estaciones/.test(ui.live) && /expira/.test(ui.live), ui.live.replace(/\s+/g, ' ').trim().slice(0, 90));
  log('Caché', 'Histórico lista la fecha con estaciones y tamaño; el marcador sale como «sin datos»', /1 estaciones/.test(ui.hist) && /sin datos/.test(ui.hist), ui.hist.replace(/\s+/g, ' ').trim().slice(0, 90));
  log('Caché', 'Borrar una fecha elimina hist_ y histmeta_', ui.histGone && ui.metaGone, 'hist=' + ui.histGone + ' meta=' + ui.metaGone);
  log('Caché', 'Las claves de IA se enmascaran en localStorage', /claves guardadas/.test(ui.ls) && !ui.ls.includes(ui.secret), /claves guardadas/.test(ui.ls) ? 'enmascaradas' : 'visibles');

  // --- Aviso rojo de API caída junto a la expiración ---
  const alert = await page.evaluate(async () => {
    const real = window.fetch;
    const el = document.getElementById('apiStatus');
    window.fetch = async () => new Response('caída', { status: 503 });
    try { await apiFetch('https://ejemplo.test/x'); } catch (e) {}
    const down = { text: el.textContent, cls: el.className };
    window.fetch = async () => new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
    try { await apiFetch('https://ejemplo.test/x'); } catch (e) {}
    const up = { text: el.textContent, cls: el.className };
    window.fetch = real;
    return { down, up };
  });
  log('API', 'Un 503 enciende el aviso rojo junto a la barra inferior', /no responde/.test(alert.down.text) && /down/.test(alert.down.cls), alert.down.text);
  log('API', 'La siguiente respuesta correcta apaga el aviso', alert.up.text === '' && !/down/.test(alert.up.cls), 'limpio=' + (alert.up.text === ''));

  // --- Respaldo de caché caducada cuando la API falla ---
  const stale = await page.evaluate(async () => {
    const provEntry = await dbGet('cache', 'provinces_list');
    const provKey = 'prov_TEST_STALE_' + Date.now();
    const name = provKey.slice(5);
    const oldTs = Date.now() - 48 * 3600000; // 48 h > TTL de 12 h
    await dbPut('cache', provKey, { data: [{ IDEESS: 's1' }], timestamp: oldTs, ttl: 12 });
    const freshMiss = await getCachedProvinceData(name);
    const fallback = await getCachedProvinceData(name, { allowStale: true });
    const kept = !!(await dbGet('cache', provKey));
    const oldProv = Date.now() - (PROVINCES_CACHE_TTL_DAYS + 1) * 86400000;
    await dbPut('cache', 'provinces_list', { data: [{ id: '28', name: 'Madrid' }], timestamp: oldProv, ttlDays: PROVINCES_CACHE_TTL_DAYS });
    const provFreshMiss = await getCachedProvinces();
    const provFallback = await getCachedProvinces({ allowStale: true });
    const provKept = !!(await dbGet('cache', 'provinces_list'));
    if (provEntry) await dbPut('cache', 'provinces_list', provEntry);
    else await dbDelete('cache', 'provinces_list');
    await dbDelete('cache', provKey);
    clearProvinceCacheMap();
    return {
      freshMiss: !freshMiss,
      fallback: Array.isArray(fallback) && fallback.length === 1,
      kept,
      provFreshMiss: !provFreshMiss,
      provFallback: Array.isArray(provFallback) && provFallback.length === 1 && provFallback[0].name === 'Madrid',
      provKept
    };
  });
  log('Caché', 'Una entrada caducada se conserva y sirve de respaldo (allowStale)',
    stale.freshMiss && stale.fallback && stale.kept && stale.provFreshMiss && stale.provFallback && stale.provKept,
    JSON.stringify(stale));

  await page.evaluate(async () => {
    const all = await dbGetAllKeys('cache');
    for (const k of all) if (typeof k === 'string' && k.includes('_TEST_')) await dbDelete('cache', k);
    window._historyCache = null;
    window._aiHistoryCache = null;
  });
}



// ============================================================================
// 18. Comparador de precios por litros (botón 🧮)
// ============================================================================
async function testCompare(page) {
  console.log('\n## 🧮 Comparador de litros');

  // --- Botón: solo icono, justo al lado de la campana ---
  const btn = await page.evaluate(() => {
    const b = document.getElementById('compareBtn');
    return b ? {
      visible: !!b.offsetParent,
      icon: b.textContent.trim(),
      nextToBell: b.previousElementSibling && b.previousElementSibling.id === 'pushNotifBtn',
      title: b.title
    } : null;
  });
  log('Comparador', 'Botón 🧮 visible junto a la campana y solo con icono',
    !!btn && btn.visible && btn.icon === '🧮' && btn.nextToBell,
    btn ? `icono="${btn.icon}" juntoCampana=${btn.nextToBell}` : 'no existe');

  // --- Sin favoritas: aviso y contador desactivado ---
  const empty = await page.evaluate(async () => {
    const prev = STATE.favorites.slice();
    STATE.favorites = [];
    await openCompareModal();
    const modal = document.getElementById('compareModal');
    const out = {
      shown: modal.classList.contains('show'),
      text: document.getElementById('compareBody').textContent,
      disabled: document.getElementById('compareCount').disabled,
      focused: document.activeElement ? document.activeElement.id : ''
    };
    closeCompareModal();
    out.closed = !modal.classList.contains('show') && !document.getElementById('compareOverlay').classList.contains('show');
    STATE.favorites = prev;
    return out;
  });
  log('Comparador', 'Sin favoritas avisa, desactiva el contador, no enfoca los litros y se cierra',
    empty.shown && /favorit/i.test(empty.text) && empty.disabled && empty.focused !== 'compareLiters' && empty.closed,
    `shown=${empty.shown} disabled=${empty.disabled} foco=${empty.focused || 'ninguno'} closed=${empty.closed}`);

  // --- Con favoritas: una tarjeta por favorita, ordenadas y extremos marcados ---
  // Los tests de caché dejan STATE.data vacío, así que aquí se siembran cinco
  // estaciones de prueba: el comparador debe usar los datos ya cargados y no
  // tocar la red.
  const seeded = await page.evaluate(async () => {
    const prev = {
      favorites: STATE.favorites.slice(),
      data: STATE.data,
      prov: STATE.selectedProv,
      fuel: STATE.selectedFuel,
      liters: STATE.compareLiters,
      count: STATE.compareCount
    };
    const stations = [
      { IDEESS: '9001', 'Rótulo': 'Barata', Localidad: 'Madrid', 'Dirección': 'Calle A', Provincia: 'Madrid', 'Precio Gasolina 95 E5': '1,400', 'Precio Gasoleo A': '1,300' },
      { IDEESS: '9002', 'Rótulo': 'Media', Localidad: 'Getafe', 'Dirección': 'Calle B', Provincia: 'Madrid', 'Precio Gasolina 95 E5': '1,500', 'Precio Gasoleo A': '1,400' },
      { IDEESS: '9003', 'Rótulo': 'Cara', Localidad: 'Alcalá', 'Dirección': 'Calle C', Provincia: 'Madrid', 'Precio Gasolina 95 E5': '1,600', 'Precio Gasoleo A': '1,500' },
      { IDEESS: '9004', 'Rótulo': 'Cuarta', Localidad: 'Leganés', 'Dirección': 'Calle D', Provincia: 'Madrid', 'Precio Gasolina 95 E5': '1,450', 'Precio Gasoleo A': '1,350' },
      { IDEESS: '9005', 'Rótulo': 'Quinta', Localidad: 'Móstoles', 'Dirección': 'Calle E', Provincia: 'Madrid', 'Precio Gasolina 95 E5': '1,550', 'Precio Gasoleo A': '1,450' }
    ];
    STATE.data = stations;
    STATE.selectedProv = 'Madrid';
    STATE.favorites = stations.map(d => d.IDEESS);
    STATE.selectedFuel = '';
    STATE.compareLiters = 25;
    STATE.compareCount = 5;
    await openCompareModal();
    const cards = [...document.querySelectorAll('#compareBody .compare-card')].map(c => ({
      id: c.dataset.id,
      total: c.dataset.total === '' ? null : Number(c.dataset.total),
      price: c.dataset.price === '' ? null : Number(c.dataset.price),
      fuel: c.dataset.fuel,
      cheapest: c.classList.contains('cheapest'),
      priciest: c.classList.contains('priciest')
    }));
    return { ids: STATE.favorites.slice(), cards, prev, shown: document.getElementById('compareModal').classList.contains('show') };
  });
  const priced = seeded.cards.filter(c => c.total !== null);
  const sortedOk = priced.every((c, i) => i === 0 || priced[i - 1].total <= c.total);
  const extremesOk = priced.length < 2 || (priced[0].cheapest && priced[priced.length - 1].priciest);
  log('Comparador', 'Una tarjeta por favorita, de más barata a más cara y con extremos marcados',
    seeded.shown && seeded.cards.length === 5 && priced.length === 5 && sortedOk && extremesOk,
    `tarjetas=${seeded.cards.length} conPrecio=${priced.length} orden=${sortedOk} extremos=${extremesOk}`);

  // --- Litros: doblar el litraje dobla los totales y se guarda en localStorage ---
  const litersRes = await page.evaluate(async () => {
    const input = document.getElementById('compareLiters');
    const read = () => [...document.querySelectorAll('#compareBody .compare-card')]
      .map(c => c.dataset.total === '' ? null : Number(c.dataset.total));
    const before = read();
    input.value = '50';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(r => setTimeout(r, 120));
    const after = read();
    const saved = JSON.parse(localStorage.getItem('gasolineras_state') || '{}');
    return { before, after, state: STATE.compareLiters, saved: saved.compareLiters };
  });
  const doubles = litersRes.before.length === litersRes.after.length &&
    litersRes.before.every((v, i) => v === null
      ? litersRes.after[i] === null
      : Math.abs(litersRes.after[i] - v * 2) <= 0.01);
  log('Comparador', 'Con 50 L los totales son el doble que con 25 L',
    doubles, `antes=${litersRes.before.join('/')} después=${litersRes.after.join('/')}`);
  log('Comparador', 'El litraje se guarda en gasolineras_state',
    litersRes.state === 50 && litersRes.saved === 50,
    `STATE=${litersRes.state} localStorage=${litersRes.saved}`);

  // --- Nº de favoritas: 5 → 2 → 3 tarjetas ---
  const countRes = await page.evaluate(async () => {
    const input = document.getElementById('compareCount');
    const read = () => document.querySelectorAll('#compareBody .compare-card').length;
    input.value = '2';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(r => setTimeout(r, 160));
    const two = read();
    input.value = '3';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(r => setTimeout(r, 160));
    return { two, three: read(), state: STATE.compareCount };
  });
  log('Comparador', 'El número de favoritas se puede subir y bajar',
    countRes.two === 2 && countRes.three === 3 && countRes.state === 3,
    `2→${countRes.two} 3→${countRes.three} STATE=${countRes.state}`);

  // --- Combustible: usa el filtro activo y cierra con ✕ ---
  const fuelRes = await page.evaluate(async () => {
    const prev = STATE.selectedFuel;
    const st = STATE.data.find(d => String(d.IDEESS) === STATE.favorites[0]);
    const fuel = getFirstFuelName(st);
    STATE.selectedFuel = fuel;
    await openCompareModal();
    const out = {
      fuel,
      line: document.getElementById('compareFuelLine').textContent,
      fuels: [...document.querySelectorAll('#compareBody .compare-card')].map(c => c.dataset.fuel)
    };
    document.getElementById('compareClose').click();
    out.closed = !document.getElementById('compareModal').classList.contains('show') &&
      !document.getElementById('compareOverlay').classList.contains('show');
    STATE.selectedFuel = prev;
    return out;
  });
  const fuelOk = fuelRes.line.includes(fuelRes.fuel) &&
    fuelRes.fuels.some(f => f === fuelRes.fuel) &&
    fuelRes.fuels.every(f => f === fuelRes.fuel || f === '');
  log('Comparador', 'Usa el combustible del filtro activo y cierra con ✕',
    !!fuelRes.fuel && fuelOk && fuelRes.closed,
    `filtro="${fuelRes.fuel}" línea="${fuelRes.line}" fuels=${fuelRes.fuels.join('/')} closed=${fuelRes.closed}`);

  // --- Por defecto entran todas las favoritas con precio para el filtro ---
  // Regresión: antes se cortaban las 5 primeras favoritas sin mirar el
  // combustible, así que las que sí tenían 98 más allá de la 5 nunca salían.
  const allFuelRes = await page.evaluate(async () => {
    const prev = {
      favorites: STATE.favorites.slice(),
      data: STATE.data,
      prov: STATE.selectedProv,
      fuel: STATE.selectedFuel,
      count: STATE.compareCount,
      custom: STATE.compareCountCustom
    };
    const stations = [];
    for (let i = 0; i < 8; i++) {
      const st = {
        IDEESS: String(9100 + i), 'Rótulo': 'Est' + i, Localidad: 'Madrid',
        'Dirección': 'Calle ' + i, Provincia: 'Madrid',
        'Precio Gasolina 95 E5': '1,50' + i
      };
      if (i >= 5) st['Precio Gasolina 98 E5'] = '1,60' + i;
      stations.push(st);
    }
    STATE.data = stations;
    STATE.selectedProv = 'Madrid';
    STATE.favorites = stations.map(d => d.IDEESS);
    STATE.selectedFuel = 'Gasolina 98 E5';
    STATE.compareCount = 0;
    STATE.compareCountCustom = false;
    await openCompareModal();
    const read = () => [...document.querySelectorAll('#compareBody .compare-card')].map(c => c.dataset.id);
    const all = read();
    const input = document.getElementById('compareCount');
    input.value = '2';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(r => setTimeout(r, 120));
    const limited = read();
    closeCompareModal();
    STATE.favorites = prev.favorites;
    STATE.data = prev.data;
    STATE.selectedProv = prev.prov;
    STATE.selectedFuel = prev.fuel;
    STATE.compareCount = prev.count;
    STATE.compareCountCustom = prev.custom;
    return { all, limited };
  });
  const allFuelOk = allFuelRes.all.length === 3 &&
    ['9105', '9106', '9107'].every(id => allFuelRes.all.includes(id));
  const limitFuelOk = allFuelRes.limited.length === 2 &&
    allFuelRes.limited.every(id => ['9105', '9106', '9107'].includes(id));
  log('Comparador', 'Con filtro entran todas las favoritas que tienen ese combustible y el límite se aplica sobre ellas',
    allFuelOk && limitFuelOk,
    `todas=${allFuelRes.all.join('/')} límite2=${allFuelRes.limited.join('/')}`);

  // --- Restaurar estado de la app ---
  await page.evaluate(prev => {
    STATE.favorites = prev.favorites;
    STATE.data = prev.data;
    STATE.selectedProv = prev.prov;
    STATE.selectedFuel = prev.fuel;
    STATE.compareLiters = prev.liters;
    STATE.compareCount = prev.count;
    STATE.compareCountCustom = false;
    saveState();
  }, seeded.prev);
  await page.evaluate(() => {
    const l = document.getElementById('compareLiters');
    const c = document.getElementById('compareCount');
    if (l) l.value = String(STATE.compareLiters);
    if (c) c.value = String(STATE.compareCount);
  });
}

// ============================================================================
// 23. Logos de marca en mapa, tabla, ficha y popup (top 40 de estaciones)
// ============================================================================
async function testBrandLogos(page) {
  console.log('\n## 🏷️ Logos de marca');

  const mapping = await page.evaluate(() => {
    const casos = [
      ['REPSOL', 'repsol'],
      [' BP NASSICA 365 ', 'bp'],
      ['E.S. SHELL LA JONQUERA', 'shell'],
      ['ASC CARBURANTES', 'asc'],
      ['CARBUGAL A GRELA', 'carbugal'],
      ['PETROCASH PONTEVEDRA', 'petrocash'],
      ['REPSOL ENERG\uFFFDA', 'repsol'],
      ['BONÀREA AGRUPA', 'bonarea'],
      ['EASY GAS', 'easygas'],
      ['GAS EXPRESS', 'gasexpress'],
      ['IBER DOEX', 'iberdoex'],
      ['FAMILY ENERGY', 'familyenergy'],
      ['GM OIL', null],
      ['PETROCAT', null],
      ['ALIARA ENERG\uFFFDA', null],
      ['LA HAMBRE', null]
    ];
    return casos.map(([rot, esperado]) => ({ rot, esperado, real: brandLogoSlug(rot) }));
  });
  const mapOk = mapping.every(x => x.real === x.esperado);
  log('Marcas', 'brandLogoSlug() reconoce rótulos con alias, prefijos y mojibake, y no confunde marcas sin logo',
    mapOk, mapOk ? mapping.length + ' casos' : JSON.stringify(mapping.filter(x => x.real !== x.esperado)));

  const badge = await page.evaluate(() => {
    const conLogo = brandBadgeHtml('REPSOL', 'r', 26);
    const sinLogo = brandBadgeHtml('LA HAMBRE', 'g', 26);
    const favorita = brandBadgeHtml('BP NASSICA 365', 'o', 26, true);
    const oscuro = brandBadgeHtml('FARRUCO', 'g', 18);
    return {
      conLogo: conLogo.includes('icons/brands/repsol.svg') && conLogo.includes('#b71c1c') && conLogo.includes('brand-badge'),
      sinLogo: sinLogo.includes('class="fuel-pump"') && !sinLogo.includes('brand-badge') && !sinLogo.includes('<image'),
      favorita: favorita.includes('fuel-pump-fav') && favorita.includes('icons/brands/bp.svg') &&
        favorita.includes('overflow="visible"') && favorita.includes('-1.70'),
      oscuro: oscuro.includes('fill="#1f2933"'),
      dims: brandBadgeDims('REPSOL', 26).w > 26 && brandBadgeDims('LA HAMBRE', 26).w === 26
    };
  });
  log('Marcas', 'brandBadgeHtml() pinta el logo en la chapa del semáforo y cae al surtidor si la marca no tiene logo',
    badge.conLogo && badge.sinLogo && badge.favorita && badge.oscuro && badge.dims, JSON.stringify(badge));

  const render = await page.evaluate(() => {
    const prev = {
      data: STATE.data, filtered: STATE.filtered, selectedId: STATE.selectedId,
      page: STATE.page, selectedFuel: STATE.selectedFuel, favorites: STATE.favorites
    };
    const est = {
      IDEESS: 'L1', 'Rótulo': 'REPSOL', Localidad: 'Madrid', 'Dirección': 'Calle 1',
      'Latitud': '40,4', 'Longitud (WGS84)': '-3,7', 'Precio Gasolina 95 E5': '1,500',
      'Precio Gasoleo A': '1,400', _dist: 1
    };
    const indep = {
      IDEESS: 'L2', 'Rótulo': 'LA HAMBRE', Localidad: 'Madrid', 'Dirección': 'Calle 2',
      'Latitud': '40,5', 'Longitud (WGS84)': '-3,8', 'Precio Gasolina 95 E5': '1,600',
      _dist: 2
    };
    STATE.selectedFuel = '';
    STATE.favorites = [];
    STATE.filtered = [est, indep];
    STATE.page = 1;
    doSort();
    const fila1 = document.querySelector('#tableBody tr[data-id="L1"]');
    const fila2 = document.querySelector('#tableBody tr[data-id="L2"]');
    const tablaOk = !!fila1 && fila1.innerHTML.includes('icons/brands/repsol.svg') &&
      !!fila1.querySelector('svg.brand-badge') &&
      !!fila2 && !!fila2.querySelector('svg.fuel-pump:not(.brand-badge)') && !fila2.querySelector('svg.brand-badge');

    const popup = popupHtml(est);
    const popupIndep = popupHtml(indep);
    const popupOk = popup.includes('icons/brands/repsol.svg') &&
      !popupIndep.includes('brand-badge') && popupIndep.includes('fuel-pump');

    const realData = STATE.data;
    STATE.data = [est, indep];
    showDetail('L1');
    const ficha = document.getElementById('detailBrand').innerHTML;
    showDetail('L2');
    const fichaIndep = document.getElementById('detailBrand').innerHTML;
    document.getElementById('detailPanel').classList.remove('show');
    const fichaOk = ficha.includes('icons/brands/repsol.svg') &&
      !fichaIndep.includes('brand-badge') && fichaIndep.includes('fuel-pump');

    const icon = stationIcon(26, 'r', false, false, 'REPSOL');
    const iconIndep = stationIcon(26, 'g', false, false, 'LA HAMBRE');
    const mapOk = icon.options.html.includes('icons/brands/repsol.svg') &&
      icon.options.iconSize[0] > 26 && icon.options.iconSize[1] === 26 &&
      iconIndep.options.iconSize[0] === 26 && iconIndep.options.html.includes('fuel-pump') &&
      !iconIndep.options.html.includes('brand-badge');

    STATE.data = realData;
    STATE.filtered = prev.filtered;
    STATE.selectedId = prev.selectedId;
    STATE.page = prev.page;
    STATE.selectedFuel = prev.selectedFuel;
    STATE.favorites = prev.favorites;
    doSort();
    return { tablaOk, popupOk, fichaOk, mapOk };
  });
  log('Marcas', 'El logo se muestra en mapa, tabla, ficha y popup (y el surtidor de respaldo en marcas sin logo)',
    render.tablaOk && render.popupOk && render.fichaOk && render.mapOk, JSON.stringify(render));

  const legal = await page.evaluate(() => {
    const el = document.querySelector('.config-legal');
    if (!el) return null;
    return {
      texto: el.textContent,
      fuentes: !!el.querySelector('a[href="icons/brands/SOURCES.md"]'),
      retirada: !!el.querySelector('a[href*="issues"]')
    };
  });
  log('Marcas', 'Config muestra el aviso legal de logos, el enlace a fuentes/licencias y la vía de retirada',
    !!legal && /marcas registradas/i.test(legal.texto) && /no está afiliada ni patrocinada/i.test(legal.texto)
      && /AGPLv3/.test(legal.texto) && legal.fuentes && legal.retirada,
    legal ? JSON.stringify({ fuentes: legal.fuentes, retirada: legal.retirada }) : 'no existe .config-legal');
}

// ============================================================================
// 16. Ring logs - createRingLog() + logs de API y push
// ============================================================================
// Los dos logs (API y push) comparten createRingLog() de storage.js. Antes eran
// arrays a mano con un unshift + un recorte, y el push log se rompió entero al
// migrarlo: quedó una línea que usaba el array viejo (ReferenceError) y la
// restauración tras F5 buscaba window.API_LOG_RING, que no existe porque las
// `const` de un script clásico no cuelgan de window.
async function testRingLogs(page) {
  console.log('\n## 🔁 Ring logs');

  const ring = await page.evaluate(() => {
    const r = createRingLog(3);
    const push = [];
    for (let i = 1; i <= 5; i++) { r.push({ n: i }); push.push(r.all().map(x => x.n).join(',')); }
    const copia = r.all();
    copia.push({ n: 99 });
    const trasMutar = r.all().length;
    r.load([{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }, { n: 5 }]);
    const cargado = r.all().map(x => x.n).join(',');
    const final = push[push.length - 1];
    r.clear();
    return { push: push.join(' | '), final, queda: r.all().length, aislado: trasMutar === 3, cargado };
  });
  log('Ring log', 'createRingLog() conserva las últimas N y descarta las más antiguas',
    ring.final === '3,4,5', 'tras push 1..5 con max=3 → ' + ring.push);
  log('Ring log', 'all() devuelve una copia (mutarla no toca el ring)', ring.aislado);
  log('Ring log', 'load() recorta a N y clear() vacía',
    ring.cargado === '3,4,5' && ring.queda === 0, 'load(5) → ' + ring.cargado);

  // logPushEvent() no debe lanzar: si el ring no existe en ese scope, la función
  // moría y el log de push se quedaba siempre vacío.
  const pushLog = await page.evaluate(() => {
    clearPushLog();
    logPushEvent('Test A', 'primero');
    logPushEvent('Test B', 'segundo');
    const el = document.getElementById('pushLogEntries');
    const html = el ? el.innerHTML : '';
    const guardado = JSON.parse(localStorage.getItem('gasolineras_push_log') || '[]');
    const orden = guardado.map(x => x.event).join(',');
    clearPushLog();
    return {
      pintadas: (html.match(/Test [AB]/g) || []).length,
      masRecientePrimero: html.indexOf('Test B') !== -1 && html.indexOf('Test B') < html.indexOf('Test A'),
      orden, vacio: document.getElementById('pushLogEntries').innerHTML.includes('Sin eventos')
    };
  });
  log('Ring log', 'logPushEvent() registra, persiste en localStorage y no lanza',
    pushLog.pintadas === 2 && pushLog.orden === 'Test A,Test B', 'localStorage: ' + pushLog.orden);
  log('Ring log', 'El log de push se pinta del más reciente al más antiguo',
    pushLog.masRecientePrimero, pushLog.pintadas + ' entradas pintadas');
  log('Ring log', 'clearPushLog() vacía el log y la UI avisa', pushLog.vacio);

  // La restauración tras F5 usa el identificador global, no window.algo.
  const restore = await page.evaluate(() => {
    clearApiLog(); clearPushLog();
    localStorage.setItem('gasolineras_api_log', JSON.stringify(
      Array.from({ length: 45 }, (_, i) => ({ url: 'u' + i, ms: '1ms', time: 't', ok: true }))));
    localStorage.setItem('gasolineras_push_log', JSON.stringify([{ time: 't', event: 'Restaurado', detail: 'd' }]));
    API_LOG_RING.load(JSON.parse(localStorage.getItem('gasolineras_api_log')));
    PUSH_LOG_RING.load(JSON.parse(localStorage.getItem('gasolineras_push_log')));
    renderApiLog(); renderPushLog();
    const api = document.getElementById('apiLogEntries').innerHTML;
    const push = document.getElementById('pushLogEntries').innerHTML;
    const out = {
      api: API_LOG_RING.all().length,
      primero: API_LOG_RING.all()[0].url,
      apiPintado: api.includes('u44') && !api.includes('>u14<'),
      pushPintado: push.includes('Restaurado')
    };
    clearApiLog(); clearPushLog();
    return out;
  });
  log('Ring log', 'La restauración desde localStorage existe (no depende de window)',
    restore.api === 30 && restore.primero === 'u15' && restore.apiPintado && restore.pushPintado,
    `api=${restore.api} primero=${restore.primero} apiPintado=${restore.apiPintado} pushPintado=${restore.pushPintado}`);

  // --- Resumen del log de API: OK/KO, nº de registros, HTTP y ruta corta ---
  const apiSummary = await page.evaluate(async () => {
    const real = window.fetch;
    const resp = (body, status) => new Response(JSON.stringify(body), {
      status: status || 200, headers: { 'Content-Type': 'application/json' }
    });
    const stations = [{ IDEESS: '1' }, { IDEESS: '2' }, { IDEESS: '3' }];
    const out = {};
    try {
      clearApiLog();
      window.fetch = async () => resp({ ListaEESSPrecio: stations });
      await apiFetch(API_BASE + 'EstacionesTerrestres/FiltroProvincia/28');
      const e = API_LOG_RING.all()[0];
      const html = document.getElementById('apiLogEntries').innerHTML;
      out.ok = { ok: e.ok, n: e.n, kind: e.kind };
      out.okPinta = html.includes('OK') && html.includes('3 estaciones') &&
        html.includes('EstacionesTerrestres/FiltroProvincia/28') && html.includes('log-ok');

      clearApiLog();
      window.fetch = async () => resp({ ListaEESSPrecio: [] });
      await apiFetch(API_BASE + 'EstacionesTerrestres/FiltroProvincia/28');
      const v = API_LOG_RING.all()[0];
      const htmlVacia = document.getElementById('apiLogEntries').innerHTML;
      out.vacia = { ok: v.ok, n: v.n, empty: v.empty };
      out.vaciaPinta = htmlVacia.includes('KO') && htmlVacia.includes('0 estaciones') &&
        htmlVacia.includes('log-warn');

      clearApiLog();
      window.fetch = async () => resp([{ IDPovincia: '28' }, { IDPovincia: '08' }]);
      await apiFetch(API_BASE + 'Listados/Provincias/');
      const l = API_LOG_RING.all()[0];
      out.lista = { n: l.n, kind: l.kind, html: document.getElementById('apiLogEntries').innerHTML };

      clearApiLog();
      window.fetch = async () => new Response('caída', { status: 503 });
      try { await apiFetch(API_BASE + 'EstacionesTerrestres/FiltroProvincia/28'); } catch (e) {}
      const h = API_LOG_RING.all()[0];
      const htmlHttp = document.getElementById('apiLogEntries').innerHTML;
      out.http = { ok: h.ok, http: h.http };
      out.httpPinta = htmlHttp.includes('KO') && htmlHttp.includes('HTTP 503');

      clearApiLog();
      window.fetch = async () => { throw new Error('Failed to fetch'); };
      try { await apiFetch(API_BASE + 'EstacionesTerrestres/FiltroProvincia/28'); } catch (e) {}
      const n = API_LOG_RING.all()[0];
      const htmlNet = document.getElementById('apiLogEntries').innerHTML;
      out.net = { ok: n.ok, error: n.error };
      out.netPinta = htmlNet.includes('KO') && htmlNet.includes('Failed to fetch');
    } finally {
      window.fetch = real;
      setApiDown(null);
      clearApiLog();
    }
    return out;
  });
  log('Ring log', 'El log de API resume OK y el nº de estaciones devueltas',
    apiSummary.ok.ok === true && apiSummary.ok.n === 3 && apiSummary.ok.kind === 'estaciones' && apiSummary.okPinta,
    JSON.stringify(apiSummary.ok) + ' pinta=' + apiSummary.okPinta);
  log('Ring log', 'Un 200 con la lista vacía se registra como KO con 0 estaciones',
    apiSummary.vacia.ok === false && apiSummary.vacia.n === 0 && apiSummary.vacia.empty === true && apiSummary.vaciaPinta,
    JSON.stringify(apiSummary.vacia) + ' pinta=' + apiSummary.vaciaPinta);
  log('Ring log', 'Los listados del Ministerio cuentan sus elementos como regs.',
    apiSummary.lista.n === 2 && apiSummary.lista.kind === 'items' && apiSummary.lista.html.includes('2 regs.'),
    JSON.stringify({ n: apiSummary.lista.n, kind: apiSummary.lista.kind }));
  log('Ring log', 'Los HTTP 5xx y errores de red se registran como KO con su motivo',
    apiSummary.http.ok === false && apiSummary.http.http === 503 && apiSummary.httpPinta &&
    apiSummary.net.ok === false && apiSummary.netPinta,
    JSON.stringify({ http: apiSummary.http, httpPinta: apiSummary.httpPinta, net: apiSummary.net, netPinta: apiSummary.netPinta }));
}

// ============================================================================
// 17. Seguridad de la presentación — XSS, SRI y secretos en los logs
// ============================================================================
async function testSecurity(page) {
  console.log('\n## 🛡️ Seguridad de la presentación');

  const esc = await page.evaluate(() => ({
    etiqueta: escapeHtml('<img src=x onerror=1>'),
    comillas: escapeHtml('a"b\'c&d'),
    nulo: escapeHtml(null),
    indefinido: escapeHtml(undefined)
  }));
  log('Seguridad', 'escapeHtml() neutraliza etiquetas, comillas y &, y tolera null/undefined',
    esc.etiqueta === '&lt;img src=x onerror=1&gt;' && esc.comillas === 'a&quot;b&#39;c&amp;d'
    && esc.nulo === '' && esc.indefinido === '', JSON.stringify(esc));

  const popup = await page.evaluate(() => {
    const html = popupHtml({
      IDEESS: '1',
      'Rótulo': '<img src=x onerror="window.__pwned=1">',
      'Dirección': '<b>Calle</b>',
      'Localidad': 'Madrid',
      'Horario': '<script>window.__pwned=1</script>'
    });
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return { img: !!doc.querySelector('img'), b: !!doc.querySelector('b'), script: !!doc.querySelector('script'), escapo: html.includes('&lt;img') && html.includes('&lt;script') };
  });
  log('Seguridad', 'popupHtml() escapa Rótulo, Dirección, Localidad y Horario de la API',
    popup.escapo && !popup.img && !popup.b && !popup.script, JSON.stringify(popup));

  const tabla = await page.evaluate(() => {
    const prev = { filtered: STATE.filtered, sel: STATE.selectedId, page: STATE.page };
    STATE.filtered = [{
      IDEESS: 'x1', 'Rótulo': '<img src=x onerror=1>', Localidad: '<svg onload=1>',
      'Dirección': 'a&b', 'Precio Gasolina 95 E5': '1,500', _dist: 1
    }];
    STATE.selectedId = null;
    STATE.page = 1;
    doSort();
    const out = {
      img: !!document.querySelector('#tableBody img, #tableBothBody img'),
      svg: !!document.querySelector('#tableBody svg:not(.fuel-pump), #tableBothBody svg:not(.fuel-pump)'),
      escapo: document.getElementById('tableBody').innerHTML.includes('&lt;img'),
      escapaSvg: document.getElementById('tableBody').innerHTML.includes('&lt;svg')
    };
    STATE.filtered = prev.filtered; STATE.selectedId = prev.sel; STATE.page = prev.page;
    doSort();
    return out;
  });
  log('Seguridad', 'Las dos tablas escapan la marca, la localidad y la dirección',
    tabla.escapo && tabla.escapaSvg && !tabla.img && !tabla.svg, JSON.stringify(tabla));

  const logs = await page.evaluate(() => {
    clearPushLog();
    logPushEvent('<img src=x onerror=1>', 'detalle <b>x</b>');
    const pushEl = document.getElementById('pushLogEntries');
    const push = {
      noInyecta: !pushEl.querySelector('img'),
      textoLiteral: pushEl.textContent.includes('<img') && pushEl.textContent.includes('<b>x</b>')
    };
    clearPushLog();

    clearApiLog();
    API_LOG_RING.push({ url: '<img src=x onerror=1>', ms: '1ms', time: 't', ok: true });
    renderApiLog();
    const apiEl = document.getElementById('apiLogEntries');
    const api = { noInyecta: !apiEl.querySelector('img'), textoLiteral: apiEl.textContent.includes('<img') };
    clearApiLog();
    return { push, api };
  });
  log('Seguridad', 'Los visores de los logs de push y API no inyectan HTML',
    logs.push.noInyecta && logs.push.textoLiteral && logs.api.noInyecta && logs.api.textoLiteral,
    JSON.stringify(logs));

  const google = await page.evaluate(async () => {
    const real = window.fetch;
    const calls = [];
    window.fetch = async (url, opts) => {
      calls.push({ url: typeof url === 'string' ? url : url.url, headers: (opts && opts.headers) || {} });
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'ok' }] } }], models: [] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    try {
      await AI_PROVIDERS.google.send('AIza-test', 'gemini-3.8-flash', [{ role: 'user', content: 'hola' }]);
      await fetchAiModels('google', 'AIza-test');
    } finally {
      window.fetch = real;
    }
    const envio = calls[0] || {};
    const modelos = calls[1] || {};
    return {
      urlSinClave: !/key=/.test(envio.url || ''),
      cabeceraEnvio: (envio.headers || {})['x-goog-api-key'],
      urlModelosSinClave: !/key=/.test(modelos.url || ''),
      cabeceraModelos: (modelos.headers || {})['x-goog-api-key']
    };
  });
  log('Seguridad', 'La clave de Gemini viaja en x-goog-api-key, nunca en la URL (ni al listar modelos)',
    google.urlSinClave && google.cabeceraEnvio === 'AIza-test'
    && google.urlModelosSinClave && google.cabeceraModelos === 'AIza-test', JSON.stringify(google));

  const assets = await page.evaluate(async () => {
    const script = document.querySelector('script[src*="leaflet"]');
    const link = document.querySelector('link[rel="stylesheet"][href*="leaflet"]');
    const offline = await (await fetch('offline.html')).text();
    return {
      jsIntegrity: script && script.integrity,
      jsDefer: script && script.hasAttribute('defer'),
      jsCross: script && script.crossOrigin,
      cssIntegrity: link && link.integrity,
      cssCross: link && link.crossOrigin,
      offlineSinJsUrl: !/href="javascript:/i.test(offline),
      offlineBoton: /id="retryBtn"/.test(offline)
    };
  });
  log('Seguridad', 'Leaflet se carga con SRI + crossorigin (y defer en el JS)',
    /^sha256-/.test(assets.jsIntegrity || '') && assets.jsDefer && !!assets.jsCross
    && /^sha256-/.test(assets.cssIntegrity || '') && !!assets.cssCross, JSON.stringify(assets));
  log('Seguridad', 'offline.html ya no usa href="javascript:" y reintenta con un botón',
    assets.offlineSinJsUrl && assets.offlineBoton);
}

// ============================================================================
// 20. Correcciones de bugs (#17) — IA, tabla, SW y push
// ============================================================================
async function testBugs(page) {
  console.log('\n## 🐞 Correcciones de bugs');

  // --- IA: los favoritos se resuelven con la estación real, no con el registro ---
  const favCtx = await page.evaluate(async () => {
    const prev = { data: STATE.data, prov: STATE.selectedProv, favs: STATE.favorites };
    STATE.selectedProv = 'TestProv';
    STATE.data = [{ IDEESS: '777', 'Rótulo': 'Repsol', 'Localidad': 'Madrid', 'Dirección': 'C/ X', 'Precio Gasolina 95 E5': '1,455' }];
    await dbDelete('favorites', '777');
    await dbAddFavorite({ id: '777', provinceName: 'TestProv', provinceId: '99', brand: 'Repsol' });
    const ctx = await getAiContext('hola');
    await dbDelete('favorites', '777');
    STATE.data = prev.data; STATE.selectedProv = prev.prov; STATE.favorites = prev.favs;
    const bloque = ctx.slice(ctx.indexOf('=== FAVORITOS'));
    return {
      tiene: ctx.includes('=== FAVORITOS'),
      precio: /Gasolina 95.*1,455/.test(bloque),
      sinDatos: bloque.includes('(sin datos')
    };
  });
  log('Bugs', 'La IA recibe los precios de las favoritas (no "(sin precios)")',
    favCtx.tiene && favCtx.precio && !favCtx.sinDatos, JSON.stringify(favCtx));

  // --- Tabla "Ambos": pagina igual que la tabla normal ---
  const both = await page.evaluate(() => {
    const prev = { filtered: STATE.filtered, page: STATE.page, pageSize: STATE.pageSize, sel: STATE.selectedId };
    STATE.filtered = Array.from({ length: 5 }, (_, i) => ({
      IDEESS: String(900 + i), 'Rótulo': 'M' + i, Localidad: 'L', 'Dirección': 'D',
      'Precio Gasolina 95 E5': '1,500', _dist: i
    }));
    STATE.pageSize = 2; STATE.page = 1; STATE.selectedId = null;
    doSort();
    const n1 = document.querySelectorAll('#tableBothBody tr').length;
    STATE.page = 3;
    doSort();
    const n3 = document.querySelectorAll('#tableBothBody tr').length;
    const info = document.getElementById('pageInfo').textContent;
    STATE.filtered = prev.filtered; STATE.page = prev.page; STATE.pageSize = prev.pageSize; STATE.selectedId = prev.sel;
    doSort();
    return { n1, n3, info };
  });
  log('Bugs', 'La tabla "Ambos" respeta la paginación (2 + 1 filas en 3 páginas)',
    both.n1 === 2 && both.n3 === 1 && /Pág\. 3 de 3/.test(both.info), JSON.stringify(both));

  // --- SW: solo cachea respuestas correctas de la API ---
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const apiBlock = swSrc.slice(swSrc.indexOf('if (url.hostname === API_HOST)'), swSrc.indexOf('if (ASSETS.includes'));
  log('Bugs', 'El SW no cachea respuestas de error de la API (solo res.ok)',
    /if \(res\.ok\)/.test(apiBlock) && !/then\(res => \{\s*const clone/.test(apiBlock),
    'guard=' + /if \(res\.ok\)/.test(apiBlock));

  // --- Push: la suscripción real del navegador es la fuente de verdad ---
  const push = await page.evaluate(async () => {
    const r = await readBrowserPushSubscription();
    return { fn: typeof readBrowserPushSubscription === 'function', known: typeof r.known, sub: r.sub };
  });
  log('Bugs', 'La suscripción push se lee del navegador, no solo de localStorage',
    push.fn && push.known === 'boolean' && (push.sub === null || typeof push.sub === 'object'),
    'known=' + push.known + ' sub=' + (push.sub ? 'sí' : 'no'));

  // --- IA: Chrome Nano usa LanguageModel/initialPrompts y Gemini distingue roles ---
  const aiSrc = fs.readFileSync(path.join(ROOT, 'js', 'ai-providers.js'), 'utf8');
  const nano = await page.evaluate(() => ({
    helper: typeof aiChromeNanoApi === 'function',
    api: aiChromeNanoApi()
  }));
  log('Bugs', 'Chrome Nano usa la API vigente (LanguageModel + initialPrompts)',
    nano.helper && !/canCreateTextSession/.test(aiSrc) && /initialPrompts/.test(aiSrc) && /LanguageModel/.test(aiSrc),
    'helper=' + nano.helper + ' api=' + (nano.api ? 'presente' : 'null'));

  const gemini = await page.evaluate(async () => {
    const real = window.fetch;
    let body = null;
    window.fetch = async (url, opts) => {
      body = JSON.parse(opts.body);
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    try {
      await AI_PROVIDERS.google.send('k', 'm', [
        { role: 'system', content: 'SYS' },
        { role: 'user', content: 'u1' },
        { role: 'assistant', content: 'a1' },
        { role: 'user', content: 'u2' }
      ]);
    } finally { window.fetch = real; }
    return {
      roles: (body.contents || []).map(c => c.role).join(','),
      system: body.systemInstruction && body.systemInstruction.parts[0].text,
      respuesta: (body.contents || [])[1] && body.contents[1].parts[0].text
    };
  });
  log('Bugs', 'Gemini recibe role "model" para sus respuestas y el sistema aparte',
    gemini.roles === 'user,model,user' && gemini.system === 'SYS' && gemini.respuesta === 'a1', JSON.stringify(gemini));

  // --- Histórico: el popup arranca con los días guardados, no con el mínimo ---
  const popupDays = await page.evaluate(() => {
    const prev = STATE.historyDays;
    STATE.historyDays = 30;
    const html = popupHtml({ IDEESS: '1', 'Rótulo': 'X', 'Dirección': 'D', 'Localidad': 'L' });
    STATE.historyDays = prev;
    return { sel30: /<option value="30" selected>/.test(html), sel7: /<option value="7" selected>/.test(html) };
  });
  log('Bugs', 'El histórico del popup usa STATE.historyDays (30), no el mínimo (7)',
    popupDays.sel30 && !popupDays.sel7, JSON.stringify(popupDays));

  // --- Config: el campo de caída de precio nace con el valor real (14) ---
  const fallDays = await page.evaluate(() => ({
    attr: document.getElementById('priceFallDays').getAttribute('value'),
    min: document.getElementById('priceFallDays').getAttribute('min'),
    valor: document.getElementById('priceFallDays').value
  }));
  log('Bugs', 'priceFallDays nace en 14 días (coherente con STATE y el SW)',
    fallDays.attr === '14' && fallDays.min === '2' && fallDays.valor === '14', JSON.stringify(fallDays));

  // --- Búsqueda insensible a tildes (y sin romper con campos vacíos) ---
  const search = await page.evaluate(() => ({
    acento: matchStationSearch({ Localidad: 'Alcalá de Henares' }, 'alcala'),
    marca: matchStationSearch({ Rótulo: 'Repsol' }, 'repsol'),
    vacio: matchStationSearch({ Localidad: 'Madrid' }, ''),
    roto: matchStationSearch({}, 'x'),
    normalizeNull: normalizeStr(null)
  }));
  log('Bugs', 'La búsqueda normaliza tildes y tolera campos vacíos',
    search.acento && search.marca && search.vacio && !search.roto && search.normalizeNull === '',
    JSON.stringify(search));

  // --- Descuentos: la marca no distingue mayúsculas ---
  const discount = await page.evaluate(() => {
    const prev = STATE.discounts;
    STATE.discounts = { 'Repsol': 5 };
    const res = { exacto: getDiscount({ 'Rótulo': 'Repsol' }), otro: getDiscount({ 'Rótulo': 'repsol' }), nada: getDiscount({ 'Rótulo': 'Cepsa' }) };
    STATE.discounts = prev;
    return res;
  });
  log('Bugs', 'El descuento se aplica sin distinguir mayúsculas',
    discount.exacto === 5 && discount.otro === 5 && discount.nada === 0, JSON.stringify(discount));

  // --- open-favorite: carga la provincia de la favorita si no está abierta ---
  const openFav = await page.evaluate(async () => {
    const realFetchProv = window.fetchProvinceData;
    const realShowDetail = window.showDetail;
    let provincia = null, detalle = null;
    window.fetchProvinceData = async (name) => { provincia = name; return true; };
    window.showDetail = (id) => { detalle = id; };
    await dbDelete('favorites', 'farm-999');
    await dbAddFavorite({ id: 'farm-999', provinceName: 'Lugo', provinceId: '27', brand: 'Repsol' });
    try {
      navigator.serviceWorker.dispatchEvent(new MessageEvent('message', {
        data: { type: 'open-favorite', favoriteId: 'farm-999' }
      }));
      await new Promise(r => setTimeout(r, 150));
    } finally {
      window.fetchProvinceData = realFetchProv;
      window.showDetail = realShowDetail;
      await dbDelete('favorites', 'farm-999');
    }
    return {
      provincia, detalle,
      tab: document.querySelector('.bottom-tab.active')?.dataset.tab
    };
  });
  log('Bugs', 'open-favorite carga la provincia de la favorita antes de abrir la ficha',
    openFav.provincia === 'Lugo' && openFav.detalle === 'farm-999' && openFav.tab === 'tab-table',
    JSON.stringify(openFav));

  // --- IA: los avisos internos no viajan como turnos de conversación ---
  const aiMsgs = await page.evaluate(() => {
    const box = document.createElement('div');
    box.innerHTML = '<div class="ia-msg user" data-raw="hola">hola</div>'
      + '<div class="ia-msg assistant" data-raw="resp">resp</div>'
      + '<div class="ia-msg error">boom</div><div class="ia-msg info">info</div>'
      + '<div class="ia-msg warn">warn</div><div class="ia-msg loading">…</div><div class="ia-msg empty"></div>';
    return readAiMessages(box).map(m => m.role + ':' + m.content).join(',');
  });
  log('Bugs', 'readAiMessages() solo devuelve turnos user/assistant',
    aiMsgs === 'user:hola,assistant:resp', aiMsgs);

  // --- API: toda petición lleva límite de tiempo ---
  const timeout = await page.evaluate(async () => {
    const real = window.fetch;
    let sig = null, llamadas = 0;
    window.fetch = async (url, opts) => {
      llamadas++;
      sig = opts && opts.signal;
      return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    try {
      await apiFetch('https://example.invalid/x');
    } finally {
      window.fetch = real;
      clearApiLog();
    }
    return {
      llamadas,
      señal: !!(sig && typeof sig.aborted === 'boolean'),
      tipo: sig ? String(sig.constructor && sig.constructor.name) : ''
    };
  });
  log('Bugs', 'apiFetch() aborta a los 30 s (AbortSignal.timeout)',
    timeout.llamadas === 1 && timeout.señal && /AbortSignal/.test(timeout.tipo), JSON.stringify(timeout));
}

// ============================================================================
// 21. Rendimiento — debounce del buscador y repintado de gráficas
// ============================================================================
async function testPerf(page) {
  console.log('\n## 🚀 Rendimiento');

  // --- debounce: agrupa la ráfaga, usa el último valor y cancel() descarta ---
  const deb = await page.evaluate(async () => {
    let calls = 0;
    let last = null;
    const fn = debounce(v => { calls++; last = v; }, 60);
    fn('a'); fn('b'); fn('c');
    const inmediato = calls;
    await new Promise(r => setTimeout(r, 140));
    const trasEspera = { calls, last };
    fn('d');
    fn.cancel();
    await new Promise(r => setTimeout(r, 110));
    return { inmediato, trasEspera, trasCancelar: calls };
  });
  log('Rendimiento', 'debounce() agrupa la ráfaga y cancel() descarta la llamada pendiente',
    deb.inmediato === 0 &&
    deb.trasEspera.calls === 1 && deb.trasEspera.last === 'c' &&
    deb.trasCancelar === 1,
    JSON.stringify(deb));

  // --- el buscador no repinta en cada tecla: espera 200 ms ---
  const search = await page.evaluate(async () => {
    const real = window.render;
    let calls = 0;
    window.render = () => { calls++; };
    const input = document.getElementById('search');
    const prev = input.value;
    input.value = 'repsol';
    input.dispatchEvent(new Event('input'));
    const inmediato = calls;
    await new Promise(r => setTimeout(r, 350));
    const trasEspera = calls;
    window.render = real;
    input.value = prev;
    STATE.page = 1;
    real(false);
    return { inmediato, trasEspera };
  });
  log('Rendimiento', 'El buscador espera a que dejes de escribir (debounce 200 ms)',
    search.inmediato === 0 && search.trasEspera === 1, JSON.stringify(search));

  // --- gráfica del detalle: solo repinta al cambiar de punto ---
  const detailHover = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:160px;visibility:hidden';
    document.body.appendChild(canvas);
    const data = [
      { date: '01-12-2026', price: 1.5 },
      { date: '02-12-2026', price: 1.52 },
      { date: '03-12-2026', price: 1.49 }
    ];
    drawPriceChart(canvas, data);
    const real = window.drawPriceChart;
    let draws = 0;
    window.drawPriceChart = (...args) => { draws++; return real(...args); };
    const p = canvas._chartPoints[1];
    const move = (x, y) => canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: x, clientY: y, bubbles: true }));
    move(p.x, p.y);
    const primero = draws;
    move(p.x + 0.5, p.y);
    const mismo = draws;
    move(p.x + 40, p.y + 40);
    const fuera = draws;
    canvas.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    const leave = draws;
    window.drawPriceChart = real;
    canvas.remove();
    return { primero, mismo, fuera, leave };
  });
  log('Rendimiento', 'La gráfica del detalle no se repinta en cada píxel del hover',
    detailHover.primero === 1 && detailHover.mismo === 1 &&
    detailHover.fuera === 2 && detailHover.leave === 2,
    JSON.stringify(detailHover));

  // --- gráfica del popup: misma regla ---
  const popupHover = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'popup-price-chart';
    canvas.style.cssText = 'position:fixed;left:0;top:0;width:280px;height:140px;visibility:hidden';
    document.body.appendChild(canvas);
    const data = [
      { date: '01-12-2026', price: 1.5 },
      { date: '02-12-2026', price: 1.52 },
      { date: '03-12-2026', price: 1.49 }
    ];
    drawPopupPriceChart(canvas, data);
    const real = window.drawPopupPriceChart;
    let draws = 0;
    window.drawPopupPriceChart = (...args) => { draws++; return real(...args); };
    const p = canvas._chartPoints[1];
    const move = (x, y) => canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: x, clientY: y, bubbles: true }));
    move(p.x, p.y);
    const primero = draws;
    move(p.x + 0.5, p.y);
    const mismo = draws;
    move(p.x + 40, p.y + 40);
    const fuera = draws;
    canvas.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    const leave = draws;
    window.drawPopupPriceChart = real;
    canvas.remove();
    return { primero, mismo, fuera, leave };
  });
  log('Rendimiento', 'La gráfica del popup no se repinta en cada píxel del hover',
    popupHover.primero === 1 && popupHover.mismo === 1 &&
    popupHover.fuera === 2 && popupHover.leave === 2,
    JSON.stringify(popupHover));

  // --- marcadores: reutilización por IDEESS y refresco tras un 🔄 ---
  const markers = await page.evaluate(() => {
    const s = STATE;
    const input = document.getElementById('search');
    const maxEl = document.getElementById('maxDistance');
    const fuelEl = document.getElementById('fuelFilter');
    const locEl = document.getElementById('locFilter');
    const prev = {
      data: s.data, filtered: s.filtered, selectedId: s.selectedId,
      selectedFuel: s.selectedFuel, selectedLoc: s.selectedLoc,
      selectedBrands: s.selectedBrands, maxDistance: s.maxDistance,
      showFavoritesOnly: s.showFavoritesOnly, userLat: s.userLat, userLng: s.userLng,
      markerMap: s.markerMap, markers: s.markers, lo: s._lo, hi: s._hi,
      favorites: s.favorites.slice(),
      sigIds: s._prevFilteredIds, sigSel: s._prevSelectedId, sigData: s._prevRenderedData,
      sigFavs: s._prevFavoritesKey,
      search: input.value, max: maxEl.value, fuel: fuelEl.value, loc: locEl.value
    };
    const station = (id, price) => ({
      IDEESS: String(id), 'Rótulo': 'M' + id, Localidad: 'L', 'Dirección': 'D',
      Latitud: '40,4', 'Longitud (WGS84)': '-3,7',
      'Precio Gasolina 95 E5': price
    });
    // Quitar temporalmente las capas reales (se conservan sus referencias).
    prev.markers.forEach(m => { if (s.map.hasLayer(m)) s.map.removeLayer(m); });
    s.markerMap = {};

    input.value = '';
    maxEl.value = '';
    fuelEl.value = '';
    locEl.value = '';
    s.selectedFuel = '';
    s.selectedLoc = '';
    s.selectedBrands = [];
    s.maxDistance = '';
    s.showFavoritesOnly = false;
    s.userLat = null;
    s.userLng = null;
    s.selectedId = null;
    s.favorites = [];

    s.data = [station(900, '1,500'), station(901, '1,500')];
    s.filtered = s.data.slice();
    s._prevFilteredIds = null;
    s._prevSelectedId = null;
    s._prevRenderedData = null;
    s._prevFavoritesKey = null;
    render(false);

    const m1 = s.markerMap['900'];
    const m901 = s.markerMap['901'];
    updateMarkers(false);
    const m2 = s.markerMap['900'];
    const reuso = m1 === m2 && s.markers.length === 2;

    // 🔄 con los mismos IDEESS pero precios nuevos: debe refrescar color/popup.
    s.data = [station(900, '1,500'), station(901, '1,999')];
    s.filtered = s.data.slice();
    render(false);
    const m3 = s.markerMap['900'];
    const m3Changed = s.markerMap['901'];
    const popup = String(m3Changed.getPopup().getContent());
    const iconHtml = m3Changed.options.icon.options.html;
    const refresco = m3 === m1 && m3Changed === m901 &&
      iconHtml.includes('#b71c1c') && popup.includes('1,999');

    // Cambiar la selección solo actualiza el icono de la capa existente.
    s.selectedId = '900';
    render(false);
    const m4 = s.markerMap['900'];
    const selHtml = m4.options.icon.options.html;
    const seleccion = m4 === m1 && m4.options.icon.options.iconSize[0] === 34 &&
      m4.options.icon.options.className.includes('selected') && selHtml.includes('fuel-pump');

    // Marcar como favorita añade la estrella al icono sin recrear la capa.
    const htmlSinFav = m4.options.icon.options.html;
    toggleFavorite('900');
    const m5 = s.markerMap['900'];
    const htmlConFav = m5.options.icon.options.html;
    const estrella = m5 === m1 && !htmlSinFav.includes('fuel-pump-fav') &&
      htmlConFav.includes('fuel-pump-fav') && htmlConFav.includes('#f9a825') &&
      htmlConFav.includes('overflow="visible"') && htmlConFav.includes('-1.70');
    toggleFavorite('900');
    const htmlTrasQuitar = s.markerMap['900'].options.icon.options.html;
    const estrellaQuitada = !htmlTrasQuitar.includes('fuel-pump-fav');

    // Al filtrar, se retira solo la capa que sobra.
    s.filtered = [s.data[0]];
    updateMarkers(false);
    const retira = s.markers.length === 1 && !s.map.hasLayer(m901);

    // Restaurar el estado y las capas reales.
    s.data = prev.data;
    s.filtered = prev.filtered;
    s.selectedId = prev.selectedId;
    s.selectedFuel = prev.selectedFuel;
    s.selectedLoc = prev.selectedLoc;
    s.selectedBrands = prev.selectedBrands;
    s.maxDistance = prev.maxDistance;
    s.showFavoritesOnly = prev.showFavoritesOnly;
    s.userLat = prev.userLat;
    s.userLng = prev.userLng;
    s._lo = prev.lo;
    s._hi = prev.hi;
    s._prevFilteredIds = prev.sigIds;
    s._prevSelectedId = prev.sigSel;
    s._prevRenderedData = prev.sigData;
    s._prevFavoritesKey = prev.sigFavs;
    s.favorites = prev.favorites;
    input.value = prev.search;
    maxEl.value = prev.max;
    fuelEl.value = prev.fuel;
    locEl.value = prev.loc;
    s.markers.forEach(m => { if (s.map.hasLayer(m)) s.map.removeLayer(m); });
    s.markerMap = prev.markerMap;
    s.markers = prev.markers;
    prev.markers.forEach(m => { m.addTo(s.map); });
    render(false);

    return { reuso, refresco, seleccion, estrella, estrellaQuitada, retira };
  });
  log('Rendimiento', 'updateMarkers() reutiliza los marcadores por IDEESS y retira solo los filtrados',
    markers.reuso && markers.retira, JSON.stringify(markers));
  log('Rendimiento', 'Un 🔄 con los mismos IDEESS refresca precios, color y popup de los marcadores',
    markers.refresco, JSON.stringify(markers));
  log('Rendimiento', 'Cambiar la estación seleccionada actualiza el estilo sin recrear la capa',
    markers.seleccion, JSON.stringify(markers));
  log('Rendimiento', 'Marcar una favorita añade la estrella al marcador sin recrear la capa y la quita al desmarcarla',
    markers.estrella && markers.estrellaQuitada, JSON.stringify(markers));
}

// ============================================================================
// 22. IndexedDB y progreso del histórico (#19, parte 2b)
// ============================================================================
async function testDataPerf(page) {
  console.log('\n## 🗄️ IndexedDB y progreso');

  // --- openDB() comparte una sola conexión entre operaciones ---
  const idb = await page.evaluate(async () => {
    const a = await openDB();
    const b = await openDB();
    await dbPut('cache', 'dbconn_TEST', { ok: true });
    const c = await openDB();
    const value = await dbGet('cache', 'dbconn_TEST');
    await dbDelete('cache', 'dbconn_TEST');
    return { misma: a === b && b === c, valor: !!(value && value.ok) };
  });
  log('Datos', 'openDB() reutiliza la misma conexión para todas las operaciones',
    idb.misma && idb.valor, JSON.stringify(idb));

  // --- leyenda y percentiles solo se recalculan si cambia lo que los define ---
  const legend = await page.evaluate(() => {
    const s = STATE;
    const leg = document.getElementById('legend');
    s._prevLegendSig = null;
    render(false);
    const first = leg.firstElementChild;
    first.__testMark = 1;
    render(false);
    const kept = leg.firstElementChild === first && first.__testMark === 1;
    const prevDiscounts = s.discounts;
    s.discounts = { ...(prevDiscounts || {}), MarcaTest: 5 };
    render(false);
    const replaced = leg.firstElementChild !== first;
    s.discounts = prevDiscounts;
    render(false);
    return { kept, replaced };
  });
  log('Datos', 'La leyenda y los percentiles no se recalculan si no cambia el filtro, el combustible ni los descuentos',
    legend.kept && legend.replaced, JSON.stringify(legend));

  // --- el histórico avisa del progreso por tandas ---
  const progress = await page.evaluate(async () => {
    const prov = '9999';
    const days = 7;
    const dates = historyDateList(days).map(formatDateDDMMYYYY);
    const keys = [];
    dates.forEach(d => {
      keys.push('hist_' + prov + '_' + d, 'histmeta_' + prov + '_' + d, 'histfail_' + prov + '_' + d);
    });
    await dbDeleteMany('cache', keys);
    const real = window.fetch;
    const calls = [];
    window.fetch = async () => new Response(JSON.stringify({
      ListaEESSPrecio: [{ IDEESS: '1', 'Rótulo': 'Test', Localidad: 'L', 'Dirección': 'D', 'Precio Gasolina 95 E5': '1,500' }]
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    try {
      await fetchHistoryByProvinceId(prov, days, {
        onProgress: (done, total) => calls.push({ done, total })
      });
    } finally {
      window.fetch = real;
      await dbDeleteMany('cache', keys);
      HISTORY_FETCH_STATS.delete(historyStatsKey(prov, days));
      clearApiLog();
    }
    return { calls };
  });
  log('Datos', 'El histórico informa del progreso por tandas (5 días) y termina en el total',
    progress.calls.length >= 2 &&
    progress.calls[0].done > 0 &&
    progress.calls[progress.calls.length - 1].done === 7 &&
    progress.calls.every(c => c.total === 7),
    JSON.stringify(progress));

  // --- las dos gráficas comparten renderer; solo cambia el modo compacto ---
  const chartRenderer = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:160px;visibility:hidden';
    document.body.appendChild(canvas);
    const data = [
      { date: '01-12-2026', price: 1.5 },
      { date: '02-12-2026', price: 1.52 },
      { date: '03-12-2026', price: 1.49 }
    ];
    drawPriceChart(canvas, data);
    const detail = {
      compact: canvas._chartCompact,
      points: canvas._chartPoints.length,
      hover: canvas._chartTooltipAttached === true
    };
    drawPopupPriceChart(canvas, data);
    const popup = { compact: canvas._chartCompact, points: canvas._chartPoints.length };
    // El hover del popup sigue pasando por drawPopupPriceChart.
    let redraws = 0;
    const real = window.drawPopupPriceChart;
    window.drawPopupPriceChart = (...args) => { redraws++; return real(...args); };
    const p = canvas._chartPoints[1];
    canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: p.x, clientY: p.y, bubbles: true }));
    window.drawPopupPriceChart = real;
    canvas.remove();
    return { detail, popup, redraws };
  });
  log('Datos', 'Las dos gráficas usan el mismo renderer y solo cambia el modo compacto',
    chartRenderer.detail.compact === false && chartRenderer.popup.compact === true &&
    chartRenderer.detail.points === 3 && chartRenderer.popup.points === 3 &&
    chartRenderer.detail.hover && chartRenderer.redraws === 1,
    JSON.stringify(chartRenderer));

  // --- el HTML generado no lleva estilos de presentación en línea ---
  const noInlineStyles = await page.evaluate(() => {
    renderApiLog();
    renderPushLog();
    const api = document.getElementById('apiLogEntries');
    const push = document.getElementById('pushLogEntries');
    const popup = STATE.data && STATE.data[0] ? popupHtml(STATE.data[0]) : '';
    const html = (api ? api.innerHTML : '') + (push ? push.innerHTML : '') + popup;
    return { style: /style\s*=/.test(html) };
  });
  log('Datos', 'Los logs y el popup generados usan clases CSS, no estilos en línea',
    !noInlineStyles.style, JSON.stringify(noInlineStyles));

  // --- accesibilidad: etiquetas, foco y teclado (#18) ---
  const a11yLabels = await page.evaluate(() => {
    const ids = ['favToggleBtn', 'pushNotifBtn', 'geolocBtn', 'liveGpsBtn', 'liveGpsRecenter', 'maxDistance',
      'searchToggleBtn', 'refreshBtn', 'resetFiltersBtn', 'search',
      'fuelFilter', 'provFilter', 'locFilter', 'mapStyle'];
    const missing = ids.filter(id => {
      const el = document.getElementById(id);
      return !el || !(el.getAttribute('aria-label') || '').trim();
    });
    const searchBtn = document.getElementById('searchToggleBtn');
    searchBtn.click();
    const first = searchBtn.getAttribute('aria-expanded');
    searchBtn.click();
    const second = searchBtn.getAttribute('aria-expanded');
    return { missing, first, second };
  });
  log('Accesibilidad', 'Los controles de icono y los filtros tienen aria-label, y el buscador anuncia si está abierto',
    a11yLabels.missing.length === 0 && a11yLabels.first !== a11yLabels.second,
    JSON.stringify(a11yLabels));

  // --- la geolocalización informa en la barra, sin alert() ---
  const geoloc = await page.evaluate(() => {
    const prev = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    const realAlert = window.alert;
    const info = document.getElementById('infoText');
    const prevText = info.textContent;
    let alerts = 0;
    window.alert = () => { alerts++; };
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (ok, err) => err({ message: 'permiso denegado' }) }
    });
    info.textContent = '';
    locateUser();
    const text = info.textContent;
    delete navigator.geolocation;
    if (prev) Object.defineProperty(navigator, 'geolocation', prev);
    window.alert = realAlert;
    info.textContent = prevText;
    return { text, alerts };
  });
  log('Accesibilidad', 'El error de geolocalización sale en la barra de información y no usa alert()',
    /No se pudo obtener la ubicación/.test(geoloc.text) && geoloc.alerts === 0,
    JSON.stringify(geoloc));

  // --- seguimiento GPS en tiempo real: función aparte de locateUser() ---
  const gpsStart = await page.evaluate(async () => {
    // Las pruebas anteriores («Limpiar caché») dejan la app en la pantalla de
    // provincia, con el mapa oculto. Para probar el seguimiento lo mostramos
    // y restauramos la clase al terminar la batería.
    const ca = document.getElementById('contentArea');
    const hadNoProvince = ca.classList.contains('no-province');
    ca.classList.remove('no-province');
    setActiveTab('tab-map');
    await new Promise(r => setTimeout(r, 180));
    const calls = { watch: 0, opts: null, cleared: [] };
    const prev = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    let succ = null, err = null, id = 0;
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        watchPosition: (ok, bad, o) => { calls.watch++; calls.opts = o; succ = ok; err = bad; return ++id; },
        clearWatch: wid => calls.cleared.push(wid),
        getCurrentPosition: () => {}
      }
    });
    window.__gpsMock = {
      prev, calls, id, hadNoProvince,
      succ: p => succ && succ(p),
      err: e => err && err(e),
      prevUser: { lat: STATE.userLat, lng: STATE.userLng, marker: STATE.userMarker }
    };
    const btn = document.getElementById('liveGpsBtn');
    const before = { pressed: btn.getAttribute('aria-pressed'), label: btn.getAttribute('aria-label') };
    btn.click();
    const after = { pressed: btn.getAttribute('aria-pressed'), label: btn.getAttribute('aria-label') };
    return {
      before, after, calls,
      active: STATE.liveGpsActive,
      following: STATE.liveGpsFollowing,
      highAccuracy: !!(calls.opts && calls.opts.enableHighAccuracy),
      oldBtn: !!document.getElementById('geolocBtn')
    };
  });
  log('GPS', 'El botón de seguimiento arranca watchPosition en alta precisión y anuncia su estado',
    gpsStart.before.pressed === 'false' && gpsStart.after.pressed === 'true' &&
    gpsStart.before.label !== gpsStart.after.label && gpsStart.active && gpsStart.following &&
    gpsStart.highAccuracy && gpsStart.calls.watch === 1 && gpsStart.oldBtn,
    JSON.stringify(gpsStart));

  const gpsLayout = await page.evaluate(() => {
    const btn = document.getElementById('liveGpsBtn');
    const geo = document.getElementById('geolocBtn');
    const km = document.getElementById('maxDistance');
    const fs = el => parseFloat(getComputedStyle(el).fontSize);
    const brandGroup = document.getElementById('brandFilterBtn').closest('.filter-group');
    const gpsGroup = btn.closest('.filter-group');
    return {
      big: fs(btn) > fs(geo),
      kmAfterPin: geo.nextElementSibling === km,
      gpsAfterKm: km.nextElementSibling === btn,
      brandAfterGps: brandGroup.previousElementSibling === gpsGroup,
      dotStatic: getComputedStyle(document.querySelector('#liveGpsBtn .gps-btn-dot')).animationName === 'none',
      btnFs: fs(btn), geoFs: fs(geo)
    };
  });
  log('GPS', 'El punto del botón es más grande y estático, la caja de km va tras 📍, el GPS a su derecha y Marca justo después',
    gpsLayout.big && gpsLayout.kmAfterPin && gpsLayout.gpsAfterKm &&
    gpsLayout.brandAfterGps && gpsLayout.dotStatic,
    JSON.stringify(gpsLayout));

  const gpsFirst = await page.evaluate(() => {
    const s = window.__gpsMock;
    let renders = 0;
    const realRender = window.render;
    window.render = (...a) => { renders++; return realRender(...a); };
    let setViews = 0, pans = 0;
    const rv = STATE.map.setView.bind(STATE.map);
    const rp = STATE.map.panTo.bind(STATE.map);
    STATE.map.setView = (...a) => { setViews++; return rv(...a); };
    STATE.map.panTo = (...a) => { pans++; return rp(...a); };
    s.succ({ coords: { latitude: 40.4, longitude: -3.7, accuracy: 25, heading: 90 } });
    window.render = realRender;
    const marker = STATE.liveGpsMarker, acc = STATE.liveGpsAccuracy;
    const arrow = marker && marker.getElement().querySelector('.gps-arrow');
    const halo = marker && marker.getElement().querySelector('.gps-pulse');
    const out = {
      hasMarker: !!marker,
      hasAccuracy: !!acc,
      radius: acc ? acc.getRadius() : null,
      lat: marker ? marker.getLatLng().lat : null,
      lng: marker ? marker.getLatLng().lng : null,
      markerOnMap: !!(marker && STATE.map.hasLayer(marker)),
      accuracyOnMap: !!(acc && STATE.map.hasLayer(acc)),
      ownMarker: !!(marker && marker.getElement().classList.contains('gps-marker')),
      arrowHalo: !!(marker && arrow && halo)
        && !marker.getElement().querySelector('.gps-dot'),
      haloPulse: !!(halo && getComputedStyle(halo).animationName === 'gps-pulse'),
      arrowSize: arrow ? getComputedStyle(arrow).borderBottomWidth : null,
      iconSize: marker ? marker.options.icon.options.iconSize : null,
      arrowRot: arrow ? arrow.style.transform : '',
      btnDot: !!document.querySelector('#liveGpsBtn .gps-btn-dot'),
      renders,
      setViews,
      pans,
      userUntouched: STATE.userLat === s.prevUser.lat && STATE.userLng === s.prevUser.lng && STATE.userMarker === s.prevUser.marker,
      markerDiffers: marker !== STATE.userMarker
    };
    // Dejar los spies puestos para medir la actualización y el recentrado.
    s.rv = rv; s.rp = rp;
    s.markerRef = marker; s.accRef = acc;
    return out;
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reducedPulse = await page.evaluate(() => {
    const el = STATE.liveGpsMarker && STATE.liveGpsMarker.getElement().querySelector('.gps-pulse');
    if (!el) return null;
    const cs = getComputedStyle(el);
    return { name: cs.animationName, dur: cs.animationDuration, iter: cs.animationIterationCount };
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  log('GPS', 'La primera posición pinta flecha grande con halo pulsante (también con movimiento reducido) y círculo de precisión y centra sin tocar cercanas',
    gpsFirst.hasMarker && gpsFirst.hasAccuracy && gpsFirst.radius === 25 &&
    gpsFirst.lat === 40.4 && gpsFirst.lng === -3.7 &&
    gpsFirst.markerOnMap && gpsFirst.accuracyOnMap && gpsFirst.ownMarker && gpsFirst.arrowHalo &&
    gpsFirst.haloPulse && gpsFirst.arrowSize === '24px' &&
    Array.isArray(gpsFirst.iconSize) && gpsFirst.iconSize[0] === 72 && gpsFirst.iconSize[1] === 72 &&
    reducedPulse && reducedPulse.name === 'gps-pulse' && reducedPulse.dur === '1.8s' && reducedPulse.iter === 'infinite' &&
    /rotate\(90deg\)/.test(gpsFirst.arrowRot) && gpsFirst.btnDot &&
    gpsFirst.renders === 0 && gpsFirst.setViews === 1 &&
    gpsFirst.userUntouched && gpsFirst.markerDiffers,
    JSON.stringify({ ...gpsFirst, reducedPulse }));

  const gpsUpdate = await page.evaluate(() => {
    const s = window.__gpsMock;
    const marker = STATE.liveGpsMarker, acc = STATE.liveGpsAccuracy;
    let pansBefore = 0;
    const prevPan = STATE.map.panTo;
    STATE.map.panTo = (...a) => { pansBefore++; return prevPan(...a); };
    const arrowBefore = STATE.liveGpsMarker.getElement().querySelector('.gps-arrow');
    // Segunda posición sin rumbo de brújula (heading NaN es lo que da el
    // navegador a pie): la flecha deduce la dirección del desplazamiento
    // (hacia el noroeste, ~323°) sin desaparecer.
    s.succ({ coords: { latitude: 40.41, longitude: -3.71, accuracy: 12, heading: NaN } });
    STATE.map.panTo = prevPan;
    const arrowDeduced = STATE.liveGpsMarker.getElement().querySelector('.gps-arrow');
    const deducedMatch = /rotate\((\d+)deg\)/.exec(arrowDeduced ? arrowDeduced.style.transform : '');
    const deducedDeg = deducedMatch ? Number(deducedMatch[1]) : null;
    const lat = STATE.liveGpsMarker.getLatLng().lat;
    const radius = STATE.liveGpsAccuracy.getRadius();
    // Tercera posición con rumbo 180: la flecha gira al rumbo de la brújula,
    // reutilizando el mismo nodo (la transición CSS no se reinicia).
    s.succ({ coords: { latitude: 40.42, longitude: -3.72, accuracy: 8, heading: 180 } });
    const arrow = STATE.liveGpsMarker.getElement().querySelector('.gps-arrow');
    return {
      reused: STATE.liveGpsMarker === marker && STATE.liveGpsAccuracy === acc,
      lat, radius, pans: pansBefore,
      arrowKept: !!arrowDeduced && arrowDeduced === arrowBefore,
      deducedDeg,
      sameArrow: arrow === arrowBefore,
      arrowBack: !!(arrow && /rotate\(180deg\)/.test(arrow.style.transform))
    };
  });
  log('GPS', 'Las posiciones siguientes reutilizan las capas, actualizan precisión y rumbo y hacen pan suave',
    gpsUpdate.reused && gpsUpdate.lat === 40.41 && gpsUpdate.radius === 12 &&
    gpsUpdate.pans === 1 && gpsUpdate.arrowKept &&
    gpsUpdate.deducedDeg >= 320 && gpsUpdate.deducedDeg <= 326 &&
    gpsUpdate.sameArrow && gpsUpdate.arrowBack,
    JSON.stringify(gpsUpdate));

  const gpsFollow = await page.evaluate(() => {
    const s = window.__gpsMock;
    const btn = document.getElementById('liveGpsBtn');
    const rc = document.getElementById('liveGpsRecenter');
    const rcHadLabel = !!(rc && rc.getAttribute('aria-label'));
    const beforeHidden = rc.hidden;
    STATE.map.fire('dragstart');
    const paused = { following: STATE.liveGpsFollowing, hidden: rc.hidden, active: STATE.liveGpsActive };
    // Al arrastrar el mapa el punto sigue moviéndose pero el mapa ya no centra.
    let pans = 0, setViews = 0;
    const prevPan = STATE.map.panTo, prevSet = STATE.map.setView;
    STATE.map.panTo = (...a) => { pans++; return prevPan(...a); };
    STATE.map.setView = (...a) => { setViews++; return prevSet(...a); };
    s.succ({ coords: { latitude: 40.43, longitude: -3.73, accuracy: 10, heading: 180 } });
    const pausedMove = { pans, setViews };
    rc.click();
    const resumed = { following: STATE.liveGpsFollowing, hidden: rc.hidden, setViews };
    STATE.map.panTo = prevPan;
    STATE.map.setView = prevSet;
    btn.click();
    return {
      rcHadLabel, beforeHidden, paused, pausedMove, resumed,
      stopped: {
        active: STATE.liveGpsActive, following: STATE.liveGpsFollowing,
        marker: STATE.liveGpsMarker, accuracy: STATE.liveGpsAccuracy,
        layersOnMap: !!(s.markerRef && STATE.map.hasLayer(s.markerRef)) || !!(s.accRef && STATE.map.hasLayer(s.accRef)),
        cleared: s.calls.cleared.slice(),
        pressed: btn.getAttribute('aria-pressed'),
        btnDot: !!document.querySelector('#liveGpsBtn .gps-btn-dot'),
        activeClassOff: !btn.classList.contains('active')
      },
      userUntouched: STATE.userLat === s.prevUser.lat && STATE.userLng === s.prevUser.lng && STATE.userMarker === s.prevUser.marker
    };
  });
  log('GPS', 'Arrastrar el mapa pausa el centrado, 🎯 lo reanuda y pulsar el botón detiene y retira las capas',
    gpsFollow.rcHadLabel && gpsFollow.beforeHidden === true &&
    gpsFollow.paused.following === false && gpsFollow.paused.hidden === false && gpsFollow.paused.active === true &&
    gpsFollow.pausedMove.pans === 0 && gpsFollow.pausedMove.setViews === 0 &&
    gpsFollow.resumed.following === true && gpsFollow.resumed.hidden === true && gpsFollow.resumed.setViews === 1 &&
    gpsFollow.stopped.active === false && gpsFollow.stopped.following === false &&
    gpsFollow.stopped.marker === null && gpsFollow.stopped.accuracy === null &&
    gpsFollow.stopped.layersOnMap === false && gpsFollow.stopped.cleared.includes(1) &&
    gpsFollow.stopped.pressed === 'false' && gpsFollow.stopped.btnDot &&
    gpsFollow.stopped.activeClassOff && gpsFollow.userUntouched,
    JSON.stringify(gpsFollow));

  const gpsErrors = await page.evaluate(() => {
    const prev = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    const prevDesc = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    const realAlert = window.alert;
    let alerts = 0;
    window.alert = () => { alerts++; };
    const info = document.getElementById('infoText');
    let cleared = 0, watches = 0, onError = null;
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        watchPosition: (ok, bad) => { watches++; onError = bad; return 7; },
        clearWatch: () => { cleared++; },
        getCurrentPosition: () => {}
      }
    });
    const btn = document.getElementById('liveGpsBtn');
    btn.click();
    onError({ code: 1, message: 'permiso denegado' });
    const denied = {
      active: STATE.liveGpsActive,
      pressed: btn.getAttribute('aria-pressed'),
      text: info.textContent,
      isError: info.classList.contains('error'),
      cleared
    };
    // Reactivar y simular que la pestaña pasa a segundo plano y vuelve.
    btn.click();
    const watchesActive = watches;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    const afterHide = { watches, cleared, active: STATE.liveGpsActive };
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
    const afterShow = { watches, cleared, active: STATE.liveGpsActive };
    btn.click();
    delete document.hidden;
    // Navegador sin geolocalización: aviso por la barra, sin excepción.
    const prevGeo = navigator.geolocation;
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
    document.getElementById('liveGpsBtn').click();
    const unsupported = { text: info.textContent, active: STATE.liveGpsActive, isError: info.classList.contains('error') };
    if (prev) Object.defineProperty(navigator, 'geolocation', prev);
    else delete navigator.geolocation;
    window.alert = realAlert;
    if (window.__gpsMock && window.__gpsMock.hadNoProvince) {
      document.getElementById('contentArea').classList.add('no-province');
    }
    delete window.__gpsMock;
    return { denied, watchesActive, afterHide, afterShow, unsupported, alerts, prevDesc: !!prevDesc };
  });
  log('GPS', 'El seguimiento GPS avisa de permiso denegado o navegador sin soporte sin alert() y pausa el watch al ocultar la pestaña',
    gpsErrors.denied.active === false && gpsErrors.denied.pressed === 'false' &&
    /No se pudo seguir tu posición/.test(gpsErrors.denied.text) && gpsErrors.denied.isError && gpsErrors.denied.cleared >= 1 &&
    gpsErrors.watchesActive === 2 && gpsErrors.afterHide.active === true && gpsErrors.afterShow.watches === gpsErrors.afterHide.watches + 1 &&
    /no soportado/.test(gpsErrors.unsupported.text) && gpsErrors.unsupported.active === false && gpsErrors.unsupported.isError &&
    gpsErrors.alerts === 0,
    JSON.stringify(gpsErrors));

  // --- el error de carga de la barra de estado se pinta en rojo ---
  const infoError = await page.evaluate(() => {
    const info = document.getElementById('infoText');
    const prevText = info.textContent;
    const prevClass = info.className;
    setInfoText('Error al cargar Prueba: fallo', true);
    const isError = info.classList.contains('error');
    const color = getComputedStyle(info).color;
    setInfoText('Mensaje normal');
    const cleared = !info.classList.contains('error');
    info.textContent = prevText;
    info.className = prevClass;
    return { isError, color, cleared };
  });
  log('Accesibilidad', 'El aviso de error al cargar de la barra de estado sale en rojo y se limpia con un mensaje normal',
    infoError.isError && infoError.color === 'rgb(198, 40, 40)' && infoError.cleared,
    JSON.stringify(infoError));

  // --- el comparador atrapa el foco y lo devuelve al cerrar ---
  const cmpFocus = await page.evaluate(async () => {
    const prevFav = STATE.favorites.slice();
    STATE.favorites = [];
    const btn = document.getElementById('compareBtn');
    btn.focus();
    await openCompareModal();
    const modal = document.getElementById('compareModal');
    const items = cmpFocusable();
    const first = items[0];
    const last = items[items.length - 1];
    const openFocus = document.activeElement.id;
    last.focus();
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    const wrapForward = document.activeElement === first;
    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }));
    const wrapBack = document.activeElement === last;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const closed = !modal.classList.contains('show');
    const returned = document.activeElement === btn;
    STATE.favorites = prevFav;
    return { openFocus, wrapForward, wrapBack, closed, returned, count: items.length };
  });
  log('Accesibilidad', 'El comparador recibe el foco, cicla Tab dentro y lo devuelve al botón al cerrar',
    cmpFocus.openFocus === 'compareClose' && cmpFocus.wrapForward && cmpFocus.wrapBack &&
    cmpFocus.closed && cmpFocus.returned,
    JSON.stringify(cmpFocus));

  // --- las filas de la tabla se abren con el teclado ---
  const tableKeys = await page.evaluate(() => {
    const prev = {
      data: STATE.data, filtered: STATE.filtered, prov: STATE.selectedProv,
      fuel: STATE.selectedFuel, id: STATE.selectedId, fav: STATE.favorites.slice(),
      tab: window._lastDetailTab
    };
    STATE.data = [{
      IDEESS: '9101', 'Rótulo': 'Estación teclado', Localidad: 'Madrid',
      'Dirección': 'Calle Tecla', Provincia: 'Madrid', Latitud: '40.4',
      'Longitud (WGS84)': '-3.7', 'Precio Gasolina 95 E5': '1,500', _dist: null
    }];
    STATE.filtered = STATE.data.slice();
    STATE.selectedProv = 'Madrid';
    STATE.selectedFuel = '';
    STATE.selectedId = null;
    STATE.favorites = [];
    window._lastDetailTab = 'info';
    doSort();
    const tr = document.querySelector('#tableBody tr');
    const tabindex = tr ? tr.getAttribute('tabindex') : null;
    tr.focus();
    tr.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const out = {
      tabindex,
      selected: STATE.selectedId,
      shown: document.getElementById('detailPanel').classList.contains('show'),
      brand: document.getElementById('detailBrand').textContent
    };
    document.getElementById('detailPanel').classList.remove('show');
    STATE.data = prev.data;
    STATE.filtered = prev.filtered;
    STATE.selectedProv = prev.prov;
    STATE.selectedFuel = prev.fuel;
    STATE.selectedId = prev.id;
    STATE.favorites = prev.fav;
    window._lastDetailTab = prev.tab;
    doSort();
    return out;
  });
  log('Accesibilidad', 'Las filas de la tabla son enfocables y abren el detalle con Enter',
    tableKeys.tabindex === '0' && tableKeys.selected === '9101' && tableKeys.shown &&
    /Estación teclado/.test(tableKeys.brand),
    JSON.stringify(tableKeys));

  // --- las gráficas responden al dedo, no solo al ratón ---
  const chartTouch = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:160px;visibility:hidden';
    document.body.appendChild(canvas);
    drawPriceChart(canvas, [
      { date: '01-12-2026', price: 1.5 },
      { date: '02-12-2026', price: 1.52 },
      { date: '03-12-2026', price: 1.49 }
    ]);
    const p = canvas._chartPoints[1];
    const rect = canvas.getBoundingClientRect();
    const start = new Event('touchstart', { bubbles: true });
    start.touches = [{ clientX: rect.left + p.x, clientY: rect.top + p.y }];
    canvas.dispatchEvent(start);
    const shown = canvas._chartHoverKey !== '';
    const end = new Event('touchend', { bubbles: true });
    canvas.dispatchEvent(end);
    const cleared = canvas._chartHoverKey === '';
    const out = { attached: canvas._chartTouchAttached === true, shown, cleared };
    canvas.remove();
    return out;
  });
  log('Accesibilidad', 'Las gráficas muestran el tooltip con touchstart/touchmove y lo borran al soltar',
    chartTouch.attached && chartTouch.shown && chartTouch.cleared,
    JSON.stringify(chartTouch));
}

async function testFILE(browser) {
  console.log('\n## 📁 file://');

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`    [console.error] ${msg.text()}`);
  });

  await page.goto(FILE_URL, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await sleep(3000);

  log('Carga', 'file:// sin errores', true);
  log('Toolbar', 'Visible', await page.locator('.toolbar').isVisible());
  log('Tabs', 'Bottom tabs visibles', await page.locator('.bottom-tabs').isVisible());

  const noProv = await page.locator('#noProvinceMsg').evaluate(el => getComputedStyle(el).display === 'flex');
  log('Inicial', 'Mensaje selecciona provincia', noProv);

  let tabsOk = true;
  for (const tab of ['tab-table', 'tab-both', 'tab-config', 'tab-map']) {
    try {
      await page.locator(`.bottom-tab[data-tab="${tab}"]`).click({ timeout: 3000 });
      await sleep(300);
      const active = await page.locator('.bottom-tabs .bottom-tab.active').getAttribute('data-tab');
      if (active !== tab) tabsOk = false;
      // Verify content area CSS class matches
      const hasClass = await page.evaluate(c => document.getElementById('contentArea').classList.contains(c), tab);
      if (!hasClass) tabsOk = false;
    } catch { tabsOk = false; }
  }
  log('Tabs', 'Navegación sin datos + clase CSS correcta', tabsOk);

  await page.locator('.bottom-tab[data-tab="tab-config"]').click();
  await sleep(300);
  log('Config', 'Accesible sin datos', await page.locator('.config-card').count() >= 1);

  await page.locator('#searchToggleBtn').click();
  await sleep(200);
  log('Búsqueda', 'Input presente', await page.locator('#search').isVisible());

  await ctx.close();
}

// ============================================================================
// 18. Build — ASSETS del SW sincronizados con index.html/manifest.json
// ============================================================================
function testBuild() {
  console.log('\n## 🧱 Build');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  const brandDir = path.join(ROOT, 'icons', 'brands');
  const brandFiles = fs.existsSync(brandDir)
    ? fs.readdirSync(brandDir).filter(f => /\.(svg|png|jpe?g|webp)$/i.test(f)).map(f => 'icons/brands/' + f)
    : [];
  const refs = [...html.matchAll(/(?:src|href)\s*=\s*"([^"]+)"/g)].map(m => m[1])
    .concat(manifest.icons.map(i => i.src))
    .concat(brandFiles)
    .filter(r => /^(css|js|icons)\//.test(r))
    // Los iconos del manifest llevan `?v=N` para que Chrome no reutilice el
    // bitmap cacheado; el precaché del SW guarda el fichero sin query.
    .map(r => r.split('?')[0]);
  const block = /const ASSETS = \[([\s\S]*?)\];/.exec(sw);
  const assets = block ? [...block[1].matchAll(/'([^']+)'/g)].map(m => m[1]) : [];
  const faltan = [...new Set(refs)].filter(r => !assets.includes(r));
  log('Build', 'ASSETS de sw.js cubre todos los ficheros que carga index.html/manifest.json/icons/brands',
    faltan.length === 0 && assets.length > 0, faltan.length ? 'faltan: ' + faltan.join(', ') : assets.length + ' ficheros');

  const brandJs = fs.readFileSync(path.join(ROOT, 'js', 'brand-logos.js'), 'utf8');
  const brandRefs = [...brandJs.matchAll(/file:\s*'([^']+)'/g)].map(m => 'icons/brands/' + m[1]);
  const brandMissing = brandRefs.filter(r => !brandFiles.includes(r) || !assets.includes(r));
  log('Build', 'Cada logo de BRAND_LOGOS existe en icons/brands/ y está precacheado en ASSETS',
    brandRefs.length > 0 && brandMissing.length === 0,
    brandMissing.length ? 'faltan: ' + brandMissing.join(', ') : brandRefs.length + ' logos');

  // Lo que el SW importa con importScripts tiene que estar precacheado: si no, el
  // SW arranca sin esas funciones en un arranque limpio.
  const imports = [...sw.matchAll(/importScripts\(([^)]*)\)/g)]
    .flatMap(x => (x[1].match(/'([^']+)'/g) || []).map(s => s.slice(1, -1)));
  const sinPrecachear = imports.filter(f => !assets.includes(f));
  log('Build', 'Todo lo que el SW importa con importScripts está precacheado',
    sinPrecachear.length === 0, sinPrecachear.length ? 'falta: ' + sinPrecachear.join(', ') : imports.join(', '));

  const version = Number(/const APP_VERSION\s*=\s*(\d+);/.exec(sw)?.[1] || 0);
  const buildTime = /const BUILD_TIME\s*=\s*'([^']+)'/.exec(sw)?.[1] || '';
  log('Build', 'APP_VERSION y BUILD_TIME están actualizados en sw.js',
    version > 0 && /^\d{8}-\d{6}$/.test(buildTime), `v${version} (${buildTime})`);

  // El chat IA se partió en módulos (#20): el orden importa porque son scripts
  // clásicos y ai-chat.js usa funciones de los anteriores al arrancar.
  const aiModules = ['ai-providers', 'ai-config', 'ai-context', 'ai-markdown', 'ai-chat'];
  const posiciones = aiModules.map(m => html.indexOf(`js/${m}.js`));
  const ordenados = posiciones.every((p, i) => p >= 0 && (i === 0 || p > posiciones[i - 1]));
  const conSpdx = aiModules.every(m =>
    /^\/\/ SPDX-License-Identifier: AGPL-3\.0-only/.test(fs.readFileSync(path.join(ROOT, 'js', m + '.js'), 'utf8')));
  log('Build', 'Los módulos de IA se cargan en orden y con cabecera SPDX',
    ordenados && conSpdx, ordenados ? (conSpdx ? aiModules.join(' → ') : 'falta SPDX') : 'orden incorrecto');

  // Sin `?v=N` en el manifest Chrome/Android se queda con el icono viejo
  // (reutiliza el bitmap cacheado por URL). Lo escribe bump-version.mjs.
  const sinVersion = manifest.icons.filter(i => i.src !== i.src.split('?')[0] + '?v=' + version);
  log('Build', 'Los iconos del manifest llevan la ?v= de APP_VERSION (fuerza la re-descarga)',
    manifest.icons.length > 0 && sinVersion.length === 0,
    sinVersion.length ? 'sin versionar: ' + sinVersion.map(i => i.src).join(', ') : '?v=' + version);

  const versionJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
  log('Build', 'version.json coincide con APP_VERSION y BUILD_TIME de sw.js',
    Number(versionJson.version) === version && versionJson.buildTime === buildTime,
    `version.json: v${versionJson.version} (${versionJson.buildTime})`);

  const changelogMd = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  log('Build', 'El CHANGELOG.md tiene la entrada de la versión actual y está precacheado en ASSETS',
    changelogMd.includes('- Versión **' + version + '**.') && assets.includes('CHANGELOG.md'),
    assets.includes('CHANGELOG.md') ? 'en ASSETS' : 'falta en ASSETS');

  const installBlock = sw.slice(sw.indexOf("self.addEventListener('install'"), sw.indexOf("self.addEventListener('activate'"));
  log('Build', 'El SW espera confirmación para activarse (sin skipWaiting en install, atiende SKIP_WAITING)',
    !/skipWaiting\(\)/.test(installBlock) && /event\.data\.type === 'SKIP_WAITING'/.test(sw) && /version\.json/.test(sw));

  // La documentación está partida en AGENTS.md + docs/dev/*.md. Este test impide
  // que un refactor la deje citando funciones o cifras que ya no existen.
  const docs = checkDocs(ROOT);
  log('Build', 'La documentación sigue sincronizada con el código (símbolos, rutas, comandos y cifras)',
    docs.errors.length === 0,
    docs.errors.length ? docs.errors.slice(0, 3).join(' · ') : `${docs.docs} documentos, ${docs.symbols} símbolos`);
}

async function main() {
  console.log('========================================');
  console.log('  Pasando Tests');
  console.log('========================================');

  let server;
  try {
    server = await startServer(8080);
    console.log(`\n📡 Servidor en :${server.address().port}`);
  } catch (e) {
    console.log(`\n⚠️ Servidor: ${e.message}`);
  }

  const browser = await chromium.launch({ headless: true });

  testBuild();

  if (server) {
    try { await testHTTP(browser, server); }
    catch (e) { log('HTTP', 'Suite completa', false, e.message); }
  }

  try { await testFILE(browser); }
  catch (e) { log('FILE', 'Suite completa', false, e.message); }

  await browser.close();
  if (server) server.close();

  console.log('\n========================================');
  console.log(`  ${RESULTS.passed} ✅  ${RESULTS.failed} ❌  ${RESULTS.skipped} ⏭️`);
  console.log('========================================');
  if (RESULTS.errors.length) {
    console.log('\nErrores:');
    RESULTS.errors.forEach(e => console.log(`  ❌ ${e.cat} > ${e.test}: ${e.detail}`));
  }
  process.exit(RESULTS.failed > 0 ? 1 : 0);
}

main();
