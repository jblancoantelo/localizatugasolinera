// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

// Lector del CHANGELOG.md y visor del historial de cambios en Config.
// El Markdown entra siempre por parseChangelog()/parseInlineMarkdown() y se
// pinta con escapeHtml(): nada del documento se interpreta como HTML crudo.

const CHANGELOG_VERSION_MARKER = /^Versión\s+\*\*(\d+(?:\.\d+)*)\*\*\.?$/;
const CHANGELOG_INLINE_MD = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;

let _changelogEntries = null;
let _changelogModalReturnFocus = null;

/** Convierte el formato inline (negrita, código y enlaces) en tokens seguros. */
function parseInlineMarkdown(text) {
  const tokens = [];
  let lastIndex = 0;
  for (const match of String(text || '').matchAll(CHANGELOG_INLINE_MD)) {
    const index = match.index || 0;
    if (index > lastIndex) tokens.push({ type: 'text', text: text.slice(lastIndex, index) });
    const value = match[0];
    if (value.startsWith('**')) {
      tokens.push({ type: 'strong', text: value.slice(2, -2) });
    } else if (value.startsWith('`')) {
      tokens.push({ type: 'code', text: value.slice(1, -1) });
    } else {
      const link = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(value);
      tokens.push(link ? { type: 'link', text: link[1], href: link[2] } : { type: 'text', text: value });
    }
    lastIndex = index + value.length;
  }
  if (lastIndex < text.length) tokens.push({ type: 'text', text: text.slice(lastIndex) });
  return tokens;
}

function splitChangelogTableRow(line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;
  return trimmed.slice(1, -1).split('|').map(cell => cell.trim());
}

function isChangelogTableSeparator(cells) {
  return cells.length > 0 && cells.every(cell => /^:?-{3,}:?$/.test(cell));
}

function compareChangelogVersions(a, b) {
  if (!a || !b) return a ? 1 : b ? -1 : 0;
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/**
 * Convierte el Markdown de CHANGELOG.md en entradas ordenadas de más reciente
 * a más antigua. Ignora lo que va dentro de bloques de código (la cabecera del
 * documento trae un ejemplo dentro de ```md).
 */
function parseChangelog(markdown) {
  const entries = [];
  let entry = null;
  let group = null;
  let paragraph = [];
  let inFence = false;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    const text = paragraph.join(' ').replace(/\s+/g, ' ').trim();
    if (group && text) group.paragraphs.push(text);
    else if (entry && text && !entry.note) entry.note = text;
    paragraph = [];
  };

  for (const rawLine of String(markdown || '').split(/\r?\n/)) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();
    if (/^(```|~~~)/.test(trimmed)) {
      flushParagraph();
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const entryMatch = /^##\s+\[([^\]]+)\](?:\s+[—–-]\s+(.+))?$/.exec(line);
    if (entryMatch) {
      flushParagraph();
      entry = { date: entryMatch[1], note: entryMatch[2] ? entryMatch[2].trim() : '', rows: [], groups: [] };
      entries.push(entry);
      group = null;
      continue;
    }
    if (!entry) continue;

    if (/^#{1,6}\s/.test(line)) {
      flushParagraph();
      const groupMatch = /^###\s+(.+)$/.exec(line);
      if (groupMatch) {
        group = { title: groupMatch[1].trim(), items: [], paragraphs: [], rows: [] };
        entry.groups.push(group);
      } else {
        group = null;
      }
      continue;
    }

    const tableCells = splitChangelogTableRow(line);
    if (tableCells) {
      flushParagraph();
      if (isChangelogTableSeparator(tableCells)) continue;
      if (group) group.rows.push(tableCells);
      else entry.rows.push(tableCells);
      continue;
    }

    const itemMatch = /^[-*]\s+(.+)$/.exec(line);
    if (itemMatch) {
      flushParagraph();
      const item = itemMatch[1].trim();
      const versionMatch = CHANGELOG_VERSION_MARKER.exec(item);
      if (versionMatch) entry.version = versionMatch[1];
      else if (group) group.items.push(item);
      else if (!entry.note) entry.note = item;
      continue;
    }

    if (trimmed === '') {
      flushParagraph();
      continue;
    }

    if (group) paragraph.push(trimmed);
  }
  flushParagraph();

  for (const e of entries) {
    e.groups = e.groups.filter(g => g.items.length > 0 || g.paragraphs.length > 0 || g.rows.length > 0);
  }

  return entries.sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return compareChangelogVersions(b.version, a.version);
  });
}

/**
 * Cambios de la versión indicada. Si una versión ocupa varias fechas, combina
 * sus secciones; si no está marcada en el changelog, usa la entrada más reciente.
 */
function changesForVersion(entries, version) {
  const target = version == null ? '' : String(version);
  const matching = (entries || []).filter(e => e.version === target);
  if (matching.length === 0) return (entries || [])[0] || null;
  const groups = [];
  const rows = [];
  for (const e of matching) {
    rows.push(...e.rows);
    for (const g of e.groups) {
      const existing = groups.find(candidate => candidate.title === g.title);
      if (existing) {
        existing.items.push(...g.items);
        existing.paragraphs.push(...g.paragraphs);
        existing.rows.push(...g.rows);
      } else {
        groups.push({
          title: g.title,
          items: g.items.slice(),
          paragraphs: g.paragraphs.slice(),
          rows: g.rows.map(r => r.slice())
        });
      }
    }
  }
  return {
    date: matching[0].date,
    note: matching[0].note,
    version: target,
    rows,
    groups
  };
}

function formatChangelogDate(date) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ''));
  return match ? match[3] + '/' + match[2] + '/' + match[1] : String(date || '');
}

function renderInlineMarkdown(text) {
  return parseInlineMarkdown(text).map(token => {
    if (token.type === 'strong') return '<strong>' + escapeHtml(token.text) + '</strong>';
    if (token.type === 'code') return '<code>' + escapeHtml(token.text) + '</code>';
    if (token.type === 'link') {
      return '<a href="' + escapeHtml(token.href) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(token.text) + '</a>';
    }
    return escapeHtml(token.text);
  }).join('');
}

function renderChangelogTable(rows) {
  if (!rows || rows.length === 0) return '';
  const head = rows[0];
  const body = rows.slice(1);
  let html = '<div class="changelog-table-wrap"><table class="changelog-table"><thead><tr>';
  for (const cell of head) html += '<th>' + renderInlineMarkdown(cell) + '</th>';
  html += '</tr></thead><tbody>';
  for (const row of body) {
    html += '<tr>';
    for (let i = 0; i < head.length; i += 1) html += '<td>' + renderInlineMarkdown(row[i] || '') + '</td>';
    html += '</tr>';
  }
  html += '</tbody></table></div>';
  return html;
}

function renderChangelogEntryHtml(entry) {
  if (!entry) return '';
  let html = renderChangelogTable(entry.rows);
  for (const group of entry.groups) {
    html += '<section class="changelog-group">';
    html += '<h4>' + renderInlineMarkdown(group.title) + '</h4>';
    if (group.rows.length) html += renderChangelogTable(group.rows);
    if (group.items.length) {
      html += '<ul>';
      for (const item of group.items) html += '<li>' + renderInlineMarkdown(item) + '</li>';
      html += '</ul>';
    }
    for (const p of group.paragraphs) html += '<p>' + renderInlineMarkdown(p) + '</p>';
    html += '</section>';
  }
  return html;
}

async function loadChangelogEntries() {
  if (_changelogEntries) return _changelogEntries;
  const resp = await fetch('CHANGELOG.md');
  if (!resp.ok) throw new Error('HTTP ' + resp.status);
  const markdown = await resp.text();
  _changelogEntries = parseChangelog(markdown);
  return _changelogEntries;
}

function renderChangelogModal(entries) {
  const list = document.getElementById('changelogList');
  if (!list) return;
  if (!entries || entries.length === 0) {
    list.innerHTML = '<p class="changelog-empty">No hay entradas en el historial.</p>';
    return;
  }
  list.innerHTML = entries.map(entry =>
    '<section class="changelog-entry">' +
      '<div class="changelog-entry-head">' +
        '<span class="changelog-badge">' + escapeHtml(entry.version ? 'v' + entry.version : entry.date) + '</span>' +
        '<span class="changelog-date">' + escapeHtml(formatChangelogDate(entry.date)) + '</span>' +
        (entry.note ? '<span class="changelog-note">' + escapeHtml(entry.note) + '</span>' : '') +
      '</div>' +
      renderChangelogEntryHtml(entry) +
    '</section>'
  ).join('');
}

async function renderCurrentChanges(version) {
  const details = document.getElementById('currentChanges');
  const summary = document.getElementById('currentChangesSummary');
  const body = document.getElementById('currentChangesBody');
  if (!details || !summary || !body) return;
  try {
    const entries = await loadChangelogEntries();
    const entry = changesForVersion(entries, version);
    if (!entry) {
      details.hidden = true;
      return;
    }
    summary.textContent = 'Cambios de la versión ' + (entry.version || version || 'actual') + ' · ' + formatChangelogDate(entry.date);
    body.innerHTML = renderChangelogEntryHtml(entry);
    details.hidden = false;
  } catch (e) {
    details.hidden = true;
  }
}

function getChangelogFocusable(modal) {
  return Array.from(modal.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
    .filter(el => el.offsetParent !== null || el === document.activeElement);
}

function openChangelogModal() {
  const modal = document.getElementById('changelogModal');
  const overlay = document.getElementById('changelogOverlay');
  if (!modal || !overlay) return;
  _changelogModalReturnFocus = document.activeElement;
  overlay.classList.add('show');
  modal.classList.add('show');
  const closeBtn = document.getElementById('changelogClose');
  if (closeBtn) closeBtn.focus();
  if (!_changelogEntries) {
    const list = document.getElementById('changelogList');
    if (list) list.innerHTML = '<p class="changelog-empty">Cargando historial…</p>';
    loadChangelogEntries()
      .then(renderChangelogModal)
      .catch(() => {
        if (list) list.innerHTML = '<p class="changelog-empty">No se pudo cargar el historial de cambios.</p>';
      });
  } else {
    renderChangelogModal(_changelogEntries);
  }
}

function closeChangelogModal() {
  const modal = document.getElementById('changelogModal');
  const overlay = document.getElementById('changelogOverlay');
  if (!modal || !overlay) return;
  overlay.classList.remove('show');
  modal.classList.remove('show');
  if (_changelogModalReturnFocus && typeof _changelogModalReturnFocus.focus === 'function') {
    _changelogModalReturnFocus.focus();
  }
  _changelogModalReturnFocus = null;
}

function initChangelogUI() {
  const showBtn = document.getElementById('showChangelogBtn');
  const closeBtn = document.getElementById('changelogClose');
  const overlay = document.getElementById('changelogOverlay');
  const modal = document.getElementById('changelogModal');
  if (showBtn) showBtn.addEventListener('click', openChangelogModal);
  if (closeBtn) closeBtn.addEventListener('click', closeChangelogModal);
  if (overlay) overlay.addEventListener('click', closeChangelogModal);
  if (modal) {
    modal.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        closeChangelogModal();
        return;
      }
      if (ev.key !== 'Tab') return;
      const focusable = getChangelogFocusable(modal);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (ev.shiftKey && document.activeElement === first) {
        ev.preventDefault();
        last.focus();
      } else if (!ev.shiftKey && document.activeElement === last) {
        ev.preventDefault();
        first.focus();
      }
    });
  }
}
