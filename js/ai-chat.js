// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

// AbortControllers de las peticiones en curso, por proveedor (y `general`).
// Se usa para el botón de cancelar: parar una respuesta a medias.
const AI_ABORT = {};

// Historial de un chat: los mensajes con data-raw van con su Markdown
// original; los internos (error/info/warn) con el texto visible.
function readAiMessages(container) {
  const msgs = [];
  if (!container) return msgs;
  // Solo user/assistant: los avisos internos (error, info, warn, loading…)
  // no son turnos de conversación y el modelo no debe recibirlos.
  container.querySelectorAll('.ia-msg.user, .ia-msg.assistant').forEach(m => {
    const role = m.classList.contains('user') ? 'user' : 'assistant';
    msgs.push({ role, content: m.dataset.raw !== undefined ? m.dataset.raw : m.textContent });
  });
  return msgs;
}

function getMessagesForProvider(provider) {
  return readAiMessages(document.getElementById(getProviderInputId(provider, 'iaMessages')));
}

// ===========================================================================
// Historial de conversación por proveedor — localStorage
// Cada pestaña guarda sus mensajes en una CLAVE PROPIA
// (`gasolineras_ai_chat_<proveedor>`) para poder borrar una sin tocar las
// demás: desde el botón 🗑 del panel o desde Config → Caché → localStorage.
// Solo se guardan los mensajes reales (user/assistant) con su Markdown
// original en data-raw; los internos (error/info/warn/loading/empty) no, para
// que un error o un "Pensando..." no se recarguen al volver a abrir la app.
// ===========================================================================
const AI_CHAT_HISTORY_PREFIX = 'gasolineras_ai_chat_';
const AI_CHAT_HISTORY_MAX = 100;

function aiChatHistoryKey(provider) {
  return AI_CHAT_HISTORY_PREFIX + provider;
}

function loadAiChatHistory(provider) {
  try {
    const raw = localStorage.getItem(aiChatHistoryKey(provider));
    const list = raw ? JSON.parse(raw) : null;
    return Array.isArray(list)
      ? list.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      : [];
  } catch { return []; }
}

function saveAiChatHistory(provider, messages) {
  if (!provider) return;
  try {
    const limpio = (messages || []).slice(-AI_CHAT_HISTORY_MAX);
    if (!limpio.length) localStorage.removeItem(aiChatHistoryKey(provider));
    else localStorage.setItem(aiChatHistoryKey(provider), JSON.stringify(limpio));
  } catch {}
}

// Vuelca al localStorage lo que haya ahora mismo en el DOM del chat de ese
// proveedor. Se llama tras cada cambio real (mensaje del usuario, respuesta,
// edición o borrado), nunca tras pintar un error/loading.
function persistAiChat(provider) {
  const container = document.getElementById(getProviderInputId(provider, 'iaMessages'));
  if (!container) return;
  const msgs = [];
  container.querySelectorAll('.ia-msg.user, .ia-msg.assistant').forEach(m => {
    const msg = {
      role: m.classList.contains('user') ? 'user' : 'assistant',
      content: m.dataset.raw !== undefined ? m.dataset.raw : m.textContent
    };
    // La marca de tiempo va en data-ts; sin ella (mensajes antiguos, tests) se
    // guarda igual, solo que al recargar no se pinta la fecha.
    if (m.dataset.ts) msg.ts = Number(m.dataset.ts);
    msgs.push(msg);
  });
  saveAiChatHistory(provider, msgs);
}

function aiChatEmptyText(provider) {
  if (provider === AI_GENERAL) {
    return 'Pregunta a todos los proveedores visibles a la vez: cada respuesta lleva su proveedor, modelo y tiempo.';
  }
  return 'Inicia una conversación con ' + provider.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function showAiEmptyMessage(container, provider) {
  const empty = document.createElement('div');
  empty.className = 'ia-msg empty';
  empty.textContent = aiChatEmptyText(provider);
  container.appendChild(empty);
}

// Reconstruye el chat de una pestaña desde localStorage. Solo pinta si el
// contenedor está vacío (o solo con el mensaje de bienvenida) y hay algo
// guardado; addAiMessage repite el data-raw, el Markdown y el botón ✎.
function restoreAiChatHistory(provider, container, input) {
  const saved = loadAiChatHistory(provider);
  if (!saved.length || !container) return false;
  if (container.querySelector('.ia-msg:not(.empty)')) return false;
  container.innerHTML = '';
  saved.forEach(m => addAiMessage(container, m.content, m.role, provider, input, m.ts));
  return true;
}

// Borra la clave del proveedor, vacía su contenedor y vuelve al mensaje de
// bienvenida. No toca las claves de los demás proveedores.
function clearAiChatHistory(provider) {
  try { localStorage.removeItem(aiChatHistoryKey(provider)); } catch {}
  const container = document.getElementById(getProviderInputId(provider, 'iaMessages'));
  if (!container) return;
  container.innerHTML = '';
  showAiEmptyMessage(container, provider);
}

function editAiMessage(provider, msgEl, input) {
  const crudo = msgEl.dataset.raw !== undefined ? msgEl.dataset.raw : msgEl.textContent;
  const text = crudo.replace('✎', '').trim();
  let el = msgEl.nextElementSibling;
  while (el) {
    const next = el.nextElementSibling;
    el.remove();
    el = next;
  }
  msgEl.remove();
  input.value = text;
  input.focus();
  // El mensaje y todos los posteriores se han ido del DOM: hay que reflejarlo
  // en localStorage, o al recargar volverían.
  persistAiChat(provider);
}

function cancelAiMessage(provider, loadingEl) {
  if (AI_ABORT[provider]) {
    AI_ABORT[provider].abort();
    delete AI_ABORT[provider];
  }
  loadingEl.remove();
  const input = document.getElementById(getProviderInputId(provider, 'iaInput'));
  const sendBtn = document.getElementById(getProviderInputId(provider, 'iaSend'));
  if (input) input.disabled = false;
  if (sendBtn) sendBtn.disabled = false;
}

async function handleAiSend(provider, modelSelect, input, messagesEl, sendBtn) {
  const text = input.value.trim();
  if (!text) return;

  const config = AI_PROVIDERS[provider];
  const apiKey = aiApiKey(provider);
  const model = modelSelect ? modelSelect.value : config.defaultModel;
  // En el momento de enviar, no al mover el desplegable: el modelo recordado
  // tiene que ser el que de verdad se uso por ultima vez en ese proveedor.
  saveAiLastModel(provider, model);

  if (provider !== 'chrome-nano' && !isAiProviderReady(provider)) {
    addAiMessage(messagesEl, aiProviderNotReadyMessage(provider), 'error');
    return;
  }

  const empty = messagesEl.querySelector('.ia-msg.empty');
  if (empty) empty.remove();

  addAiMessage(messagesEl, text, 'user', provider, input, Date.now());
  // Se guarda ya el mensaje del usuario: si la petición falla o se cancela,
  // la pregunta sigue estando en el historial.
  persistAiChat(provider);
  input.value = '';
  input.disabled = true;
  sendBtn.disabled = true;

  const loading = addAiMessage(messagesEl, 'Pensando... <button class="ia-cancel-btn" data-provider="' + provider + '">Cancelar</button>', 'loading', provider, input);
  const cancelBtn = loading.querySelector('.ia-cancel-btn');
  if (cancelBtn) cancelBtn.addEventListener('click', () => cancelAiMessage(provider, loading));

  const abort = new AbortController();
  AI_ABORT[provider] = abort;

  try {
    const allMessages = getMessagesForProvider(provider);
    const context = await getAiContext(text);
    const contextMsg = { role: 'system', content: context };
    const augmentedMessages = [contextMsg, ...allMessages];
    const t0 = Date.now();
    const result = await config.send(apiKey, model, augmentedMessages, abort.signal);
    if (abort.signal.aborted) return;
    loading.remove();
    const respuesta = addAiMessage(messagesEl, result, 'assistant', provider, input, Date.now());
    // Marca de agua: modelo usado y tiempo de la respuesta (solo la llamada al
    // modelo, sin el contexto). No se reenvía al historial porque lo que se
    // manda es data-raw, no el texto visible.
    addAiMessageMeta(respuesta, model, Date.now() - t0);
    persistAiChat(provider);
    updateAiStatus(provider, '✅ Listo');
  } catch (err) {
    if (err.name === 'AbortError') return;
    if (loading.parentNode) loading.remove();
    // Si el fallo es por el modelo (retirado, no disponible para esta cuenta o
    // inexistente) no basta con mostrar el error: se ofrece el catalogo nuevo.
    if (AI_MODEL_ERROR_RE.test(err.message || '')) {
      addAiMessage(messagesEl, '❌ Error: ' + escapeAiHtml(err.message), 'error');
      warnAiModelUnavailable(provider, model, err.message);
    } else {
      addAiMessage(messagesEl, '❌ Error: ' + escapeAiHtml(err.message), 'error');
    }
    updateAiStatus(provider, '❌ Error');
  } finally {
    delete AI_ABORT[provider];
    input.disabled = false;
    sendBtn.disabled = false;
    input.focus();
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
}

// Respuesta de UN proveedor dentro de la pestaña General. El modelo sale del
// último enviado por ese proveedor (o de su default): en General no hay
// desplegable propio, se respeta lo que el usuario eligió en su pestaña.
async function generalAsk(provider, messages, signal, messagesEl, input) {
  const config = AI_PROVIDERS[provider];
  const label = AI_PROVIDER_LABELS[provider] || provider;
  const model = lastAiModel(provider) || config.defaultModel;
  const t0 = Date.now();
  try {
    if (provider !== 'chrome-nano' && !isAiProviderReady(provider)) {
      throw new Error(aiProviderNotReadyMessage(provider));
    }
    const result = await config.send(aiApiKey(provider), model, messages, signal);
    if (signal.aborted) return;
    saveAiLastModel(provider, model);
    const div = addAiMessage(messagesEl, result, 'assistant', AI_GENERAL, input, Date.now());
    // Marca de agua: proveedor · modelo · tiempo, para poder comparar quién
    // contestó y a qué velocidad con la misma pregunta.
    addAiMessageMeta(div, model, Date.now() - t0, label);
    persistAiChat(AI_GENERAL);
    updateAiStatus(provider, '✅ Listo');
  } catch (err) {
    if (err.name === 'AbortError' || signal.aborted) return;
    addAiMessage(messagesEl, '❌ <b>' + label + '</b>: ' + escapeAiHtml(err.message || 'error'), 'error');
  }
}

// Pestaña General: la MISMA consulta en paralelo a todos los proveedores
// visibles (los de Config → IA; General no se puede ocultar). El snapshot del
// historial se hace una sola vez antes de lanzar, así que todas reciben
// exactamente lo mismo y ninguna respuesta incluye la de los demás.
async function handleAiGeneralSend(input, messagesEl, sendBtn) {
  const text = input.value.trim();
  if (!text) return;
  const providers = aiVisibleProviders();
  if (!providers.length) {
    addAiMessage(messagesEl, '❌ No hay ningún proveedor visible: revisa Config → IA.', 'error');
    return;
  }

  const empty = messagesEl.querySelector('.ia-msg.empty');
  if (empty) empty.remove();
  addAiMessage(messagesEl, text, 'user', AI_GENERAL, input, Date.now());
  persistAiChat(AI_GENERAL);
  input.value = '';
  input.disabled = true;
  sendBtn.disabled = true;

  const loading = addAiMessage(messagesEl,
    'Consultando ' + providers.length + ' proveedores… '
    + '<button class="ia-cancel-btn" data-provider="' + AI_GENERAL + '">Cancelar</button>',
    'loading', AI_GENERAL, input);
  const cancelBtn = loading.querySelector('.ia-cancel-btn');
  if (cancelBtn) cancelBtn.addEventListener('click', () => cancelAiMessage(AI_GENERAL, loading));

  const abort = new AbortController();
  AI_ABORT[AI_GENERAL] = abort;

  try {
    const context = await getAiContext(text);
    const augmented = [{ role: 'system', content: context }, ...readAiMessages(messagesEl)];
    await Promise.all(providers.map(p => generalAsk(p, augmented, abort.signal, messagesEl, input)));
  } catch (err) {
    if (err.name === 'AbortError') return;
    addAiMessage(messagesEl, '❌ Error: ' + escapeAiHtml(err.message || 'error'), 'error');
  } finally {
    delete AI_ABORT[AI_GENERAL];
    if (loading.parentNode) loading.remove();
    input.disabled = false;
    sendBtn.disabled = false;
    input.focus();
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
}

// El texto original (Markdown del LLM o lo que tecleó el usuario) se guarda en
// data-raw: es lo que se reenvía al modelo en getMessagesForProvider() y lo que
// se recarga en el input al editar, porque del HTML ya renderizado no se puede
// recuperar.
function addAiMessage(container, text, className, provider, input, stamp) {
  const div = document.createElement('div');
  div.className = 'ia-msg ' + className;
  if (className === 'assistant') {
    div.dataset.raw = text;
    div.innerHTML = renderAiMarkdown(text);
  } else if (className === 'user') {
    div.dataset.raw = text;
    div.innerHTML = escapeAiHtml(text).replace(/\n/g, '<br>');
  } else {
    div.innerHTML = text;
  }
  // Fecha y hora del mensaje: se guarda en data-ts para persistirla y se pinta
  // en un hijo con clase propia, así que no entra en data-raw (lo que se
  // reenvía al modelo) ni en el texto que se recupera al editar.
  if ((className === 'user' || className === 'assistant') && stamp) {
    div.dataset.ts = String(stamp);
    const time = document.createElement('div');
    time.className = 'ia-msg-time';
    time.textContent = '🕐 ' + formatAiTimestamp(stamp);
    time.title = 'Fecha y hora del mensaje';
    div.appendChild(time);
  }
  if (className === 'user' && provider) {
    const editBtn = document.createElement('button');
    editBtn.className = 'ia-edit-btn';
    editBtn.textContent = '✎';
    editBtn.title = 'Editar mensaje';
    editBtn.addEventListener('click', () => editAiMessage(provider, div, input));
    div.appendChild(editBtn);
  }
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return div;
}

// Fecha y hora local en formato dd/mm/aaaa hh:mm (sin depender del locale del
// navegador, para que el formato sea el mismo en todos los dispositivos).
function formatAiTimestamp(ts) {
  const d = new Date(ts);
  const pad = n => String(n).padStart(2, '0');
  return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear()
    + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

// Marca de agua bajo la respuesta: modelo usado y tiempo empleado. Va en un
// hijo con su propia clase, así que no entra en data-raw (lo que se reenvía al
// modelo) ni en el texto que se recupera al editar.
function formatAiElapsed(ms) {
  if (ms < 1000) return Math.round(ms) + ' ms';
  return (ms / 1000).toFixed(1).replace('.', ',') + ' s';
}

function addAiMessageMeta(div, model, ms, providerLabel) {
  const meta = document.createElement('div');
  meta.className = 'ia-msg-meta';
  meta.textContent = '⏱ ' + (providerLabel ? providerLabel + ' · ' : '') + model + ' · ' + formatAiElapsed(ms);
  meta.title = providerLabel
    ? providerLabel + ' — proveedor, modelo y tiempo de respuesta'
    : 'Modelo usado y tiempo de respuesta';
  div.appendChild(meta);
  const container = div.parentNode;
  if (container) container.scrollTop = container.scrollHeight;
  return meta;
}

function updateAiStatus(provider, override) {
  const id = getProviderInputId(provider, 'iaStatus');
  const el = document.getElementById(id);
  if (!el) return;
  if (override) { el.textContent = override; return; }
  // La pestaña General no tiene clave propia: informa de cuántos de los
  // proveedores visibles están listos para contestar.
  if (provider === AI_GENERAL) {
    const visibles = aiVisibleProviders();
    const listos = visibles.filter(p => (p === 'chrome-nano' ? !!aiChromeNanoApi() : isAiProviderReady(p)));
    el.textContent = listos.length
      ? '✅ ' + listos.length + '/' + visibles.length + ' proveedores listos'
      : '⚠️ Ninguno listo — añade claves en Config → IA';
    return;
  }
  const config = AI_PROVIDERS[provider];
  if (provider === 'chrome-nano') {
    el.textContent = aiChromeNanoApi() ? '✅ Gemini Nano disponible' : '❌ No disponible (Chrome 138+)';
    return;
  }
  if (config.viaProxy) {
    const base = getAiProxyUrl(provider);
    const issue = aiProxyUrlIssue(base);
    markAiProxyUrlInput(provider, base);
    if (issue) {
      el.textContent = '⚠️ ' + AI_PROXY_URL_ISSUES[issue] + ' — ve a Config → IA';
      return;
    }
    el.textContent = isDefaultProxyUrl(provider)
      ? '✅ Proxy por defecto (cámbialo en Config → IA)'
      : '✅ Proxy configurado';
    return;
  }
  if (config.keyOptional) {
    const cfgInput = document.getElementById(getProviderInputId(provider, 'iaKey'));
    el.textContent = (cfgInput && cfgInput.value)
      ? '✅ API Key configurada'
      : 'ℹ️ Sin clave: acceso anónimo (500k tokens/día)';
    return;
  }
  const cfgInput = document.getElementById(getProviderInputId(provider, 'iaKey'));
  const key = cfgInput && cfgInput.value ? cfgInput.value : (config.key || '');
  if (!key) {
    el.textContent = '⚠️ Sin API Key — ve a Config → IA';
  } else if (!isAiKeyFormatValid(provider, key)) {
    el.textContent = '❌ Formato de clave incorrecto para ' + provider + ' (debe empezar por ' + AI_KEY_PREFIXES[provider][0] + ')';
  } else {
    el.textContent = '✅ API Key configurada';
  }
}
