// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

function getAvailableFuels(station) {
  const fuels = [];
  for (const [name, key] of FUEL_NAMES) {
    if (getFuelPrice(station, key) !== null) fuels.push(name);
  }
  return fuels;
}

function resolveHistoryFuel(station, selectedFuel) {
  if (!selectedFuel) return getFirstFuelName(station);
  const group = FUEL_GROUPS[selectedFuel];
  if (group) {
    for (const name of group) {
      if (getFuelPrice(station, FUEL_KEYS[name]) !== null) return name;
    }
    return group[0];
  }
  return selectedFuel;
}

function populateHistoryFuelSelect(select, station, currentFuel) {
  const fuels = getAvailableFuels(station);
  const selected = resolveHistoryFuel(station, currentFuel);
  select.innerHTML = fuels.map(f =>
    `<option value="${f}"${f === selected ? ' selected' : ''}>${f}</option>`
  ).join('');
  if (!fuels.includes(selected)) select.value = fuels[0] || '';
  return select.value;
}

function fuelsHtml(d) {
  const sf = STATE.selectedFuel;
  const items = [];
  for (const [n, key] of FUEL_NAMES) {
    if (sf) {
      const group = FUEL_GROUPS[sf];
      if (group) { if (!group.includes(n)) continue; }
      else if (n !== sf) continue;
    }
    const display = getFuelPriceDisplay(d, key);
    if (display !== null) {
      const dv = getDiscountedFuelPrice(d, key);
      items.push(`<span><span class="dot ${fuelColor(dv)}"></span> ${n}</span><span>${display}</span>`);
    }
  }
  return items;
}

function showDetail(id) {
  const s = STATE;
  const d = s.data.find(x => String(x.IDEESS) === String(id));
  if (!d) return;
  s.selectedId = d.IDEESS;
  if (!allFuelsHtml(d).length) return;
  const isFav = s.favorites.includes(d.IDEESS);
  document.getElementById('detailTabInfo').innerHTML = stationInfoHtml(d, isFav, true);
  document.getElementById('detailPanel').classList.add('show');
  const lastTab = window._lastDetailTab || 'info';
  switchDetailTab(lastTab);
}

function switchDetailTab(tabId) {
  window._lastDetailTab = tabId;
  document.querySelectorAll('.detail-tab').forEach(t => t.classList.toggle('active', t.dataset.dtab === tabId));
  document.getElementById('detailTabInfo').style.display = tabId === 'info' ? 'block' : 'none';
  document.getElementById('detailTabHistory').style.display = tabId === 'history' ? 'block' : 'none';
  if (tabId === 'history') {
    const s = STATE;
    if (s.selectedId) {
      const d = s.data.find(x => x.IDEESS === s.selectedId);
      if (d) loadHistory(d);
    }
  }
}

if (window._historyCache === undefined) window._historyCache = null;

// Mensaje de la gráfica cuando no hay serie suficiente. Distingue "la API no
// responde" (fallo real) de "no hay días publicados" (normal: el Ministerio
// publica con retraso) para no confundir al usuario con "insuficientes datos".
function historyChartMessage(provinceId, days) {
  const st = getHistoryFetchStats(provinceId, days);
  if (st && st.errors >= st.requested.length) return 'La API del Ministerio no responde. Se reintentará al refrescar.';
  if (st && st.received === 0) return 'El Ministerio no ha publicado precios en los últimos ' + days + ' días.';
  return 'Esta estación no tiene precios en los días disponibles para este combustible';
}

function historyChartMeta(el, stationCount, days) {
  if (!el) return;
  el.textContent = stationCount + ' de ' + days + ' días con datos';
}

async function loadChartForFuel(station, fuelName) {
  const loadingEl = document.getElementById('chartLoading');
  const chartEl = document.getElementById('priceChart');
  const errorEl = document.getElementById('chartError');
  const metaEl = document.getElementById('chartMeta');
  const s = STATE;
  loadingEl.style.display = 'flex';
  loadingEl.textContent = 'Cargando histórico...';
  errorEl.style.display = 'none';
  if (metaEl) metaEl.textContent = '';
  try {
    const days = clampHistoryDays(s.historyDays);
    if (!window._historyCache || window._historyCache.province !== s.selectedProv || window._historyCache.days !== days) {
      const data = await fetchProvinceHistory(s.selectedProv, days, (done, total) => {
        loadingEl.textContent = 'Cargando histórico… ' + done + ' de ' + total + ' días';
      });
      const stats = getHistoryFetchStats(s.provinceIdMap[s.selectedProv], days);
      window._historyCache = { province: s.selectedProv, days, data, missing: stats ? stats.missing.length : 0, stats };
    }
    const stationData = window._historyCache.data;
    const histOnly = getStationHistory(stationData, station.IDEESS, fuelName);
    const history = appendTodayPrice(histOnly, station, fuelName);
    loadingEl.style.display = 'none';
    if (history.length < 2) {
      errorEl.textContent = historyChartMessage(s.provinceIdMap[s.selectedProv], days);
      errorEl.style.display = 'flex';
      return;
    }
    historyChartMeta(metaEl, histOnly.length, days);
    drawPriceChart(chartEl, history);
  } catch (e) {
    loadingEl.style.display = 'none';
    errorEl.textContent = 'Error al cargar histórico: ' + (e.message || 'desconocido');
    errorEl.style.display = 'flex';
  }
}

async function loadHistory(station) {
  const fuelSelect = document.getElementById('historyFuel');
  const s = STATE;
  if (!s.selectedProv) return;

  const remembered = window._lastDetailFuel;
  const currentFuel = remembered && getAvailableFuels(station).includes(remembered)
    ? remembered
    : s.selectedFuel;
  const fuelName = populateHistoryFuelSelect(fuelSelect, station, currentFuel);
  await loadChartForFuel(station, fuelName);
}



function updatePageNav(total) {
  const s = STATE;
  const pageSize = s.pageSize;
  const nav = document.getElementById('pageNav');
  const prevBtn = document.getElementById('prevPage');
  const nextBtn = document.getElementById('nextPage');
  const info = document.getElementById('pageInfo');
  if (pageSize === 0 || total <= pageSize) {
    nav.style.display = 'none';
    return;
  }
  nav.style.display = 'flex';
  const totalPages = Math.ceil(total / pageSize);
  if (s.page > totalPages) s.page = totalPages;
  info.textContent = `Pág. ${s.page} de ${totalPages}`;
  prevBtn.disabled = s.page <= 1;
  nextBtn.disabled = s.page >= totalPages;
}

// Columnas: orden y anchos compartidos por #table y #tableBoth. El usuario puede
// arrastrar la cabecera para mover la columna y el borde derecho para redimensionarla.
let _tableColDragAt = 0;

function normalizedColumnOrder() {
  const valid = TABLE_COLUMNS;
  const out = [];
  (Array.isArray(STATE.columnOrder) ? STATE.columnOrder : []).forEach(c => {
    if (valid.includes(c) && !out.includes(c)) out.push(c);
  });
  valid.forEach(c => { if (!out.includes(c)) out.push(c); });
  return out;
}

function normalizedColumnWidths() {
  const raw = STATE.columnWidths && typeof STATE.columnWidths === 'object' ? STATE.columnWidths : {};
  const out = {};
  let complete = true;
  TABLE_COLUMNS.forEach(c => {
    const w = Math.round(Number(raw[c]));
    if (Number.isFinite(w) && w >= 36) out[c] = w;
    else complete = false;
  });
  return complete ? out : null;
}

function applyColumnOrder() {
  const order = normalizedColumnOrder();
  STATE.columnOrder = order;
  document.querySelectorAll('.table-wrap table').forEach(table => {
    const tr = table.querySelector('thead tr');
    if (!tr) return;
    const ths = {};
    tr.querySelectorAll(':scope > th').forEach(th => { ths[th.dataset.col] = th; });
    order.forEach(col => { if (ths[col]) tr.appendChild(ths[col]); });
    let cg = table.querySelector('colgroup');
    if (!cg) {
      cg = document.createElement('colgroup');
      table.insertBefore(cg, table.firstChild);
    }
    cg.innerHTML = '';
    order.forEach(col => {
      const c = document.createElement('col');
      c.dataset.col = col;
      cg.appendChild(c);
    });
  });
}

function applyColumnWidths() {
  const widths = normalizedColumnWidths();
  if (!widths && STATE.columnWidths && Object.keys(STATE.columnWidths).length) STATE.columnWidths = {};
  const total = widths ? TABLE_COLUMNS.reduce((sum, c) => sum + widths[c], 0) : 0;
  document.querySelectorAll('.table-wrap table').forEach(table => {
    table.querySelectorAll('colgroup col').forEach(c => {
      c.style.width = widths && widths[c.dataset.col] ? widths[c.dataset.col] + 'px' : '';
    });
    table.classList.toggle('cols-sized', !!widths);
    table.style.width = widths ? total + 'px' : '';
  });
}

function applyTableLayout() {
  applyColumnOrder();
  applyColumnWidths();
}

function snapshotColumnWidths(table) {
  const widths = {};
  table.querySelectorAll('thead th').forEach(th => {
    const w = Math.round(th.getBoundingClientRect().width);
    widths[th.dataset.col] = Math.max(36, w || 100);
  });
  TABLE_COLUMNS.forEach(c => { if (!widths[c]) widths[c] = 100; });
  STATE.columnWidths = widths;
}

function resetColumnWidths() {
  STATE.columnWidths = {};
  applyColumnWidths();
  saveState();
}

function startColResize(e, th) {
  if (e.button !== undefined && e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  const table = th.closest('table');
  if (!table) return;
  const col = th.dataset.col;
  if (!normalizedColumnWidths()) snapshotColumnWidths(table);
  const startX = e.clientX;
  const pointerId = e.pointerId;
  const startWidth = th.getBoundingClientRect().width;
  const handle = e.currentTarget;
  try { handle.setPointerCapture(pointerId); } catch (_) {}
  const onMove = ev => {
    if (ev.pointerId !== pointerId) return;
    const w = Math.max(36, Math.min(2000, Math.round(startWidth + (ev.clientX - startX))));
    STATE.columnWidths = { ...STATE.columnWidths, [col]: w };
    applyColumnWidths();
  };
  const finish = ev => {
    if (ev && ev.pointerId !== pointerId) return;
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', finish);
    document.removeEventListener('pointercancel', finish);
    saveState();
  };
  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', finish);
  document.addEventListener('pointercancel', finish);
}

function startColDrag(e, th) {
  if (e.button !== undefined && e.button !== 0) return;
  if (e.target.closest('.col-resize')) return;
  const table = th.closest('table');
  if (!table) return;
  const startX = e.clientX, startY = e.clientY;
  const pointerId = e.pointerId;
  let dragging = false;
  let dropTarget = null, dropAfter = false;
  const clearDrop = () => {
    if (dropTarget) dropTarget.classList.remove('col-drop-before', 'col-drop-after');
    dropTarget = null;
  };
  const onMove = ev => {
    if (ev.pointerId !== pointerId) return;
    if (!dragging) {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
      dragging = true;
      th.classList.add('col-dragging');
      document.body.classList.add('col-reordering');
      try { th.setPointerCapture(pointerId); } catch (_) {}
    }
    ev.preventDefault();
    const ths = [...table.querySelectorAll('thead th')].filter(t => t !== th);
    let best = null, after = false, bestDist = Infinity;
    for (const t of ths) {
      const r = t.getBoundingClientRect();
      if (ev.clientX >= r.left && ev.clientX <= r.right) {
        best = t;
        after = ev.clientX > r.left + r.width / 2;
        bestDist = 0;
        break;
      }
      const d = Math.min(Math.abs(ev.clientX - r.left), Math.abs(ev.clientX - r.right));
      if (d < bestDist) { bestDist = d; best = t; after = ev.clientX > r.left + r.width / 2; }
    }
    clearDrop();
    dropTarget = best;
    dropAfter = after;
    if (dropTarget) dropTarget.classList.add(dropAfter ? 'col-drop-after' : 'col-drop-before');
  };
  const finish = ev => {
    if (ev && ev.pointerId !== pointerId) return;
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', finish);
    document.removeEventListener('pointercancel', finish);
    th.classList.remove('col-dragging');
    document.body.classList.remove('col-reordering');
    const target = dropTarget, after = dropAfter;
    clearDrop();
    if (!dragging) return;
    _tableColDragAt = Date.now();
    if (!target) return;
    const order = normalizedColumnOrder().filter(c => c !== th.dataset.col);
    const idx = order.indexOf(target.dataset.col);
    if (idx < 0) return;
    order.splice(after ? idx + 1 : idx, 0, th.dataset.col);
    STATE.columnOrder = order;
    applyTableLayout();
    doSort();
  };
  document.addEventListener('pointermove', onMove, { passive: false });
  document.addEventListener('pointerup', finish);
  document.addEventListener('pointercancel', finish);
}

function initTableColumns() {
  document.querySelectorAll('.table-wrap table').forEach(table => {
    if (!table.querySelector('colgroup')) applyColumnOrder();
    table.querySelectorAll('thead th').forEach(th => {
      if (!th.querySelector('.col-resize')) {
        const handle = document.createElement('span');
        handle.className = 'col-resize';
        handle.setAttribute('aria-hidden', 'true');
        handle.addEventListener('pointerdown', e => startColResize(e, th));
        handle.addEventListener('click', e => e.stopPropagation());
        handle.addEventListener('dblclick', e => { e.stopPropagation(); resetColumnWidths(); });
        th.appendChild(handle);
      }
      if (!th.dataset.colBound) {
        th.dataset.colBound = '1';
        th.addEventListener('pointerdown', e => startColDrag(e, th));
      }
    });
  });
  applyTableLayout();
}

function tablePriceStr(d, isBoth) {
  const p = getSelectedFuelPrice(d);
  const disc = getDiscount(d);
  return p !== null ? p.toFixed(3).replace('.', ',') + ' €' + (!isBoth && disc ? ' (-' + disc + ')' : '') : '—';
}

function tableStationCells(d, isBoth, order) {
  const p = getSelectedFuelPrice(d);
  const distStr = d._dist !== null ? d._dist.toFixed(1) + ' km' : '';
  const isFav = STATE.favorites.includes(d.IDEESS);
  const dot = p !== null ? brandBadgeHtml(d.Rótulo, fuelColor(p), 18) + ' ' : '';
  const star = `<span class="fav-btn${isFav ? ' on' : ''}" data-id="${escapeHtml(d.IDEESS)}">${isFav ? '★' : '☆'}</span> `;
  const cheapBadge = d._cheapest ? ' <span class="cheap-badge" title="Más barato de la provincia">↓</span>' : '';
  const cells = {
    'Rótulo': `<td data-col="Rótulo">${star}${dot}${escapeHtml(d.Rótulo || '')}${cheapBadge}</td>`,
    'Precio': `<td data-col="Precio">${tablePriceStr(d, isBoth)}</td>`,
    'Distancia': `<td data-col="Distancia">${distStr}</td>`,
    'Localidad': `<td data-col="Localidad">${escapeHtml(d.Localidad || '')}</td>`,
    'Dirección': `<td data-col="Dirección">${escapeHtml(d.Dirección || '')}</td>`,
    'Horario': `<td data-col="Horario" class="cell-horario">${formatHorarioHtml(d.Horario)}</td>`
  };
  return order.map(col => cells[col]).join('');
}

function doSort() {
  const s = STATE, arr = s.filtered, col = s.sortCol, dir = s.sortDir;
  arr.sort((a,b) => {
    let va, vb;
    if (col==='Precio') { va=getSelectedFuelPrice(a)??999; vb=getSelectedFuelPrice(b)??999; }
    else if (col==='Distancia') { va=a._dist??99999; vb=b._dist??99999; }
    else { va=(a[col]||'').toLowerCase(); vb=(b[col]||'').toLowerCase(); }
    if (typeof va==='string') return dir==='asc'?va.localeCompare(vb):vb.localeCompare(va);
    return dir==='asc'?va-vb:vb-va;
  });
  const pageSize = s.pageSize;
  const totalPages = pageSize === 0 ? 1 : Math.max(1, Math.ceil(arr.length / pageSize));
  if (s.page > totalPages) s.page = totalPages;
  const start = pageSize === 0 ? 0 : (s.page - 1) * pageSize;
  const pageItems = pageSize === 0 ? arr : arr.slice(start, start + pageSize);
  const order = normalizedColumnOrder();

  document.querySelector('#tableBody').innerHTML = pageItems.map(d => {
    const sel = s.selectedId===d.IDEESS ? ' selected' : '';
    const cheap = d._cheapest ? ' cheapest' : '';
    return `<tr class="${sel}${cheap}" data-id="${escapeHtml(d.IDEESS)}" tabindex="0">${tableStationCells(d, false, order)}</tr>`;
  }).join('');

  document.querySelector('#tableBothBody').innerHTML = pageItems.map(d => {
    const sel = s.selectedId===d.IDEESS ? ' selected' : '';
    const cheap = d._cheapest ? ' cheapest' : '';
    return `<tr class="${sel}${cheap}" data-id="${escapeHtml(d.IDEESS)}" tabindex="0">${tableStationCells(d, true, order)}</tr>`;
  }).join('');

  document.querySelectorAll('#table thead th').forEach(th => {
    const a = th.querySelector('.arrow');
    a.textContent = th.dataset.col===s.sortCol ? (s.sortDir==='asc'?' ▲':' ▼') : '';
  });
  document.querySelectorAll('#tableBoth thead th').forEach(th => {
    const a = th.querySelector('.arrow');
    a.textContent = th.dataset.col===s.sortCol ? (s.sortDir==='asc'?' ▲':' ▼') : '';
  });
  updatePageNav(arr.length);
  saveState();
}

function toggleSort(col) {
  const s = STATE;
  if (s.sortCol===col) s.sortDir = s.sortDir==='asc'?'desc':'asc';
  else { s.sortCol=col; s.sortDir='asc'; }
  doSort();
  saveState();
}
