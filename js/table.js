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

function allFuelsHtml(d) {
  const items = [];
  for (const [n, key] of FUEL_NAMES) {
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
  const items = allFuelsHtml(d);
  if (!items.length) return;
  const isFav = s.favorites.includes(d.IDEESS);
  document.getElementById('detailBrand').innerHTML = `<span class="fav-btn${isFav ? ' on' : ''}" data-id="${escapeHtml(d.IDEESS)}">${isFav ? '★' : '☆'}</span> ${escapeHtml(d.Rótulo || '')}`;
  document.getElementById('detailAddr').textContent = [d.Dirección, d.Localidad, d.Provincia].filter(Boolean).join(', ');
  const route = stationRouteUrl(d.Latitud, d['Longitud (WGS84)']);
  const routeEl = document.getElementById('detailRoute');
  if (route) {
    routeEl.href = route;
    routeEl.style.display = '';
  } else {
    routeEl.style.display = 'none';
  }
  document.getElementById('detailFuels').innerHTML = items.join('');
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

  const fuelName = populateHistoryFuelSelect(fuelSelect, station, s.selectedFuel);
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

  document.querySelector('#tableBody').innerHTML = pageItems.map(d => {
    const p = getSelectedFuelPrice(d);
    const fn = getSelectedFuelName(d);
    const distStr = d._dist!==null ? d._dist.toFixed(1)+' km' : '';
    const isFav = s.favorites.includes(d.IDEESS);
    const sel = s.selectedId===d.IDEESS ? ' selected' : '';
    const cheap = d._cheapest ? ' cheapest' : '';
    const disc = getDiscount(d);
    const priceStr = p!==null ? p.toFixed(3).replace('.',',')+' €' + (disc ? ' (-'+disc+')' : '') : '—';
    const dot = p !== null ? `<span class="dot ${fuelColor(p)}"></span> ` : '';
    const star = `<span class="fav-btn${isFav?' on':''}" data-id="${escapeHtml(d.IDEESS)}">${isFav?'★':'☆'}</span> `;
    const cheapBadge = d._cheapest ? ' <span class="cheap-badge" title="Más barato de la provincia">↓</span>' : '';
    return `<tr class="${sel}${cheap}" data-id="${escapeHtml(d.IDEESS)}" tabindex="0"><td>${star}${dot}${escapeHtml(d.Rótulo||'')}${cheapBadge}</td><td>${priceStr}</td><td>${distStr}</td><td>${escapeHtml(d.Localidad||'')}</td><td>${escapeHtml(d.Dirección||'')}</td></tr>`;
  }).join('');

  document.querySelector('#tableBothBody').innerHTML = pageItems.map(d => {
    const p = getSelectedFuelPrice(d);
    const distStr = d._dist!==null ? d._dist.toFixed(1)+' km' : '';
    const isFav = s.favorites.includes(d.IDEESS);
    const sel = s.selectedId===d.IDEESS ? ' selected' : '';
    const cheap = d._cheapest ? ' cheapest' : '';
    const priceStr = p!==null ? p.toFixed(3).replace('.',',')+' €' : '—';
    const dot = p !== null ? `<span class="dot ${fuelColor(p)}"></span> ` : '';
    const star = `<span class="fav-btn${isFav?' on':''}" data-id="${escapeHtml(d.IDEESS)}">${isFav?'★':'☆'}</span> `;
    const cheapBadge = d._cheapest ? ' <span class="cheap-badge" title="Más barato de la provincia">↓</span>' : '';
    return `<tr class="${sel}${cheap}" data-id="${escapeHtml(d.IDEESS)}" tabindex="0"><td>${star}${dot}${escapeHtml(d.Rótulo||'')}${cheapBadge}</td><td>${priceStr}</td><td>${distStr}</td><td>${escapeHtml(d.Localidad||'')}</td><td>${escapeHtml(d.Dirección||'')}</td></tr>`;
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
