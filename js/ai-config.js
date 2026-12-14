// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

// ==========================================================================
// Pestañas de IA visibles — Config → "Pestañas de IA"
// Por defecto se muestran los 7 proveedores; en Config se puede ocultar
// cualquiera de ellos (solo se pinta la pestaña y su panel, el chat y los
// mensajes se conservan). Si se oculta la activa se salta a la primera
// visible, y siempre debe quedar al menos una.
const AI_HIDDEN_KEY = 'gasolineras_ai_hidden_providers';

// Pestaña "General": no es un proveedor, no está en AI_PROVIDERS y por eso no
// pide clave ni aparece en Config → "Pestañas de IA". Lanza la misma pregunta
// en paralelo a todos los proveedores visibles y no se puede ocultar.
const AI_GENERAL = 'general';

const AI_PROVIDER_LABELS = {
  'groq': 'Groq',
  'mistral': 'Mistral',
  'openrouter': 'OpenRouter',
  'llm7': 'LLM7.io',
  'nvidia': 'NVIDIA',
  'google': 'Google Gemini',
  'chrome-nano': 'Chrome Built-in AI'
};

function loadAiHiddenProviders() {
  try {
    const raw = localStorage.getItem(AI_HIDDEN_KEY);
    const lista = raw ? JSON.parse(raw) : [];
    return Array.isArray(lista) ? lista.filter(p => AI_PROVIDERS[p]) : [];
  } catch { return []; }
}

function saveAiHiddenProviders(lista) {
  const limpia = lista.filter(p => AI_PROVIDERS[p]);
  if (!limpia.length) localStorage.removeItem(AI_HIDDEN_KEY);
  else localStorage.setItem(AI_HIDDEN_KEY, JSON.stringify(limpia));
}

function isAiProviderHidden(provider) {
  return loadAiHiddenProviders().includes(provider);
}

// Proveedores que consulta la pestaña General: los de AI_PROVIDERS que el
// usuario no haya ocultado en Config → IA.
function aiVisibleProviders() {
  const ocultos = loadAiHiddenProviders();
  return Object.keys(AI_PROVIDERS).filter(p => !ocultos.includes(p));
}

function applyAiProviderVisibility() {
  const ocultos = loadAiHiddenProviders();
  let activaVisible = false;
  document.querySelectorAll('.ia-provider-tab').forEach(tab => {
    const p = tab.dataset.iaprovider;
    // General nunca se oculta, aunque alguien lo meta en la lista guardada.
    const oculto = p !== AI_GENERAL && ocultos.includes(p);
    tab.classList.toggle('ia-hidden', oculto);
    const panel = document.querySelector('.ia-provider-panel[data-iapanel="' + p + '"]');
    if (panel) {
      panel.classList.toggle('ia-hidden', oculto);
      if (oculto) panel.classList.remove('active');
    }
    if (!oculto && tab.classList.contains('active')) activaVisible = true;
  });
  // La pestaña activa quedó oculta: se salta a la primera visible (su click
  // activa el panel y dispara el auto-refresh de modelos igual que un clic real)
  if (!activaVisible) {
    const primera = Array.from(document.querySelectorAll('.ia-provider-tab'))
      .find(t => !t.classList.contains('ia-hidden'));
    if (primera) primera.click();
  }
}

function updateAiProviderVisibilityHint(texto) {
  const hint = document.getElementById('aiProviderVisibilityHint');
  if (hint) hint.textContent = texto || defaultAiProviderVisibilityHint();
}

function defaultAiProviderVisibilityHint() {
  const ocultos = loadAiHiddenProviders();
  const total = Object.keys(AI_PROVIDERS).length;
  const fin = ' La pestaña General no se oculta: consulta a todos los visibles.';
  if (!ocultos.length) return 'Los ' + total + ' proveedores están visibles.' + fin;
  return 'Ocultas ' + ocultos.length + ' de ' + total + ' ('
    + ocultos.map(p => AI_PROVIDER_LABELS[p] || p).join(', ') + '). Sus conversaciones se conservan.' + fin;
}

function renderAiProviderVisibilityConfig() {
  const cont = document.getElementById('aiProviderVisibility');
  if (!cont) return;
  const ocultos = loadAiHiddenProviders();
  cont.innerHTML = Object.keys(AI_PROVIDERS).map(p => {
    const id = 'iaVis' + p.replace(/(^|-)([a-z])/g, (_, d, c) => c.toUpperCase());
    return '<label for="' + id + '" class="ia-vis-label">'
      + '<input type="checkbox" id="' + id + '" data-ia-provider="' + p + '"'
      + (ocultos.includes(p) ? '' : ' checked') + '> ' + (AI_PROVIDER_LABELS[p] || p) + '</label>';
  }).join('');

  if (!cont.dataset.listener) {
    cont.dataset.listener = '1';
    cont.addEventListener('change', e => {
      const cb = e.target.closest('input[type="checkbox"][data-ia-provider]');
      if (!cb) return;
      const p = cb.dataset.iaProvider;
      const actual = loadAiHiddenProviders();
      const lista = cb.checked ? actual.filter(x => x !== p)
        : (actual.includes(p) ? actual : actual.concat(p));
      if (!Object.keys(AI_PROVIDERS).some(x => !lista.includes(x))) {
        cb.checked = true;
        updateAiProviderVisibilityHint('Debe quedar al menos una pestaña de IA visible.');
        return;
      }
      saveAiHiddenProviders(lista);
      applyAiProviderVisibility();
      updateAiProviderVisibilityHint();
    });
  }
  updateAiProviderVisibilityHint();
  applyAiProviderVisibility();
}

// ==========================================================================
// Prompts rápidos — Config → "Prompts rápidos" + cabecera de la pestaña General
// Hasta 5 prompts textuales guardados en localStorage. Los no vacíos se pintan
// como botones (icono + número) en la cabecera de General, a la izquierda del
// botón de borrar, y al pulsarlos se ejecutan directamente (se envían a todos
// los proveedores visibles) sin pasar por el input.
const AI_PROMPTS_KEY = 'gasolineras_ai_prompts';
const AI_PROMPTS_MAX = 5;
const AI_PROMPT_ICON = '⚡';

function loadAiPrompts() {
  try {
    const raw = localStorage.getItem(AI_PROMPTS_KEY);
    const lista = raw ? JSON.parse(raw) : [];
    return (Array.isArray(lista) ? lista : [])
      .slice(0, AI_PROMPTS_MAX)
      .map(p => (typeof p === 'string' ? p : ''));
  } catch { return []; }
}

function saveAiPrompts(lista) {
  const limpia = (lista || []).slice(0, AI_PROMPTS_MAX).map(p => (p || '').trim());
  if (!limpia.some(Boolean)) localStorage.removeItem(AI_PROMPTS_KEY);
  else localStorage.setItem(AI_PROMPTS_KEY, JSON.stringify(limpia));
}

// Ejecuta un prompt desde su botón: vuelca el texto en el input de General y
// lanza el envío a todos los proveedores visibles.
function runAiGeneralPrompt(index) {
  const texto = (loadAiPrompts()[index] || '').trim();
  if (!texto) return;
  const input = document.getElementById(getProviderInputId(AI_GENERAL, 'iaInput'));
  const msgs = document.getElementById(getProviderInputId(AI_GENERAL, 'iaMessages'));
  const btn = document.getElementById(getProviderInputId(AI_GENERAL, 'iaSend'));
  if (!input || !msgs || !btn) return;
  input.value = texto;
  handleAiGeneralSend(input, msgs, btn);
}

// Botones de la cabecera de General: solo los prompts no vacíos, con el icono y
// su número. El title lleva el texto completo para saber qué hace cada uno.
function renderAiPromptButtons() {
  const cont = document.getElementById('iaPromptsGeneral');
  if (!cont) return;
  cont.innerHTML = '';
  loadAiPrompts().forEach((p, i) => {
    const texto = (p || '').trim();
    if (!texto) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ia-prompt-btn';
    b.textContent = AI_PROMPT_ICON + (i + 1);
    b.title = 'Ejecutar prompt ' + (i + 1) + ': ' + texto;
    b.addEventListener('click', () => runAiGeneralPrompt(i));
    cont.appendChild(b);
  });
}

function autosizePromptTextarea(ta) {
  ta.style.height = 'auto';
  ta.style.height = ta.scrollHeight + 'px';
}

function renderAiPromptsConfig() {
  const cont = document.getElementById('aiPromptsConfig');
  if (!cont) return;
  const prompts = loadAiPrompts();
  cont.innerHTML = '';
  for (let i = 0; i < AI_PROMPTS_MAX; i++) {
    const row = document.createElement('div');
    row.className = 'ia-prompt-config-row';

    const num = document.createElement('span');
    num.className = 'ia-prompt-config-num';
    num.textContent = AI_PROMPT_ICON + (i + 1);

    const inp = document.createElement('textarea');
    inp.rows = 2;
    inp.dataset.aiprompt = String(i);
    inp.placeholder = 'Prompt ' + (i + 1) + ' (vacío = sin botón)';
    inp.value = prompts[i] || '';
    inp.addEventListener('input', () => autosizePromptTextarea(inp));
    inp.addEventListener('change', () => {
      const lista = loadAiPrompts();
      while (lista.length < AI_PROMPTS_MAX) lista.push('');
      lista[i] = inp.value;
      saveAiPrompts(lista);
      renderAiPromptButtons();
    });

    row.appendChild(num);
    row.appendChild(inp);
    cont.appendChild(row);
    autosizePromptTextarea(inp);
  }
}

function initAiProviderTabs() {
  const tabs = document.querySelectorAll('.ia-provider-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.ia-provider-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const id = tab.dataset.iaprovider;
      document.querySelectorAll('.ia-provider-panel').forEach(p => p.classList.remove('active'));
      const panel = document.querySelector('.ia-provider-panel[data-iapanel="' + id + '"]');
      if (panel) panel.classList.add('active');
      updateAiStatus(id);
      autoRefreshAiModels(id);
    });
  });
}

function renderAiKeysConfig() {
  const keys = loadAiApiKeys();
  const passInput = document.getElementById('iaPassphrase');
  const passBtn = document.getElementById('iaLoadKeysBtn');
  const passStatus = document.getElementById('iaPassStatus');
  const reloadBtn = document.getElementById('iaReloadKeysBtn');

  if (passBtn && !passBtn.dataset.listener) {
    passBtn.dataset.listener = '1';
    passBtn.addEventListener('click', handleLoadDefaultKeys);
    passInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') handleLoadDefaultKeys();
    });
  }
  if (reloadBtn && !reloadBtn.dataset.listener) {
    reloadBtn.dataset.listener = '1';
    reloadBtn.addEventListener('click', () => {
      passInput.style.display = 'inline-block';
      passBtn.style.display = 'inline-block';
      reloadBtn.style.display = 'none';
      passStatus.textContent = '🔒 Introduce la contraseña para cargar las claves por defecto';
    });
  }

  if (Object.keys(keys).length === 0) {
    if (passInput) passInput.style.display = 'inline-block';
    if (passBtn) passBtn.style.display = 'inline-block';
    if (reloadBtn) reloadBtn.style.display = 'none';
    if (passStatus) passStatus.textContent = '🔒 Introduce la contraseña para cargar las claves por defecto';
  } else {
    if (passInput) passInput.style.display = 'none';
    if (passBtn) passBtn.style.display = 'none';
    if (reloadBtn) reloadBtn.style.display = 'inline';
    if (passStatus) passStatus.textContent = '✅ Claves cargadas desde almacenamiento';
  }

  for (const provider of Object.keys(AI_PROVIDERS)) {
    if (provider === 'chrome-nano') continue;
    if (AI_PROVIDERS[provider].viaProxy) { initAiProxyConfig(provider); continue; }
    const cfgInput = document.getElementById(getProviderInputId(provider, 'iaKey'));
    if (!cfgInput) continue;
    const stored = keys[provider] || '';
    cfgInput.value = stored;
    AI_PROVIDERS[provider].key = stored;
    cfgInput.addEventListener('change', () => {
      const allKeys = loadAiApiKeys();
      allKeys[provider] = cfgInput.value;
      AI_PROVIDERS[provider].key = cfgInput.value;
      saveAiApiKeys(allKeys);
      updateAiStatus(provider);
      // El catalogo de modelos depende de la cuenta (una clave puede dar acceso
      // a modelos que otra no), asi que se invalida al cambiarla.
      invalidateAiModelsCache(provider);
      autoRefreshAiModels(provider);
    });
  }
}

// Alta de un proveedor viaProxy (NVIDIA): no hay input de clave, sino la URL
// del Worker. Al cambiarla se resincroniza el catalogo igual que al cambiar una
// clave, porque detras del proxy hay una cuenta que puede no ser la misma.
function initAiProxyConfig(provider) {
  const input = document.getElementById(getProviderInputId(provider, 'iaProxy'));
  if (!input || input.dataset.listener) return;
  input.dataset.listener = '1';
  input.value = getAiProxyUrl(provider);
  markAiProxyUrlInput(provider, input.value);
  input.addEventListener('change', () => {
    setAiProxyUrl(provider, input.value);
    input.value = getAiProxyUrl(provider);
    updateAiStatus(provider);
    invalidateAiModelsCache(provider);
    if (isAiProviderReady(provider)) {
      markAiModelsStatus(provider, '⏳ Consultando el proxy…');
      autoRefreshAiModels(provider);
    } else {
      markAiModelsStatus(provider, '⚠️ ' + AI_PROXY_URL_ISSUES[aiProxyUrlIssue(input.value)]);
    }
  });
  const reset = document.getElementById('iaProxyResetBtn');
  if (reset && !reset.dataset.listener) {
    reset.dataset.listener = '1';
    reset.addEventListener('click', () => {
      // Vuelve a la URL de ejemplo del wrangler.toml y borra la guardada. Ojo:
      // sin el subdominio de la cuenta ese host no existe, asi que el estado
      // pasa a "URL sin el subdominio de tu cuenta" hasta que se pegue la real.
      setAiProxyUrl(provider, '');
      input.value = getAiProxyUrl(provider);
      updateAiStatus(provider);
      invalidateAiModelsCache(provider);
      markAiModelsStatus(provider, '⚠️ ' + AI_PROXY_URL_ISSUES[aiProxyUrlIssue(input.value)]);
    });
  }
  // "Probar" no cuesta tokens: hace un GET a /v1/models y explica el resultado
  // (host inexistente, Worker sin clave, clave rechazada, cuota, OK). Es la
  // forma de saber si la URL es la buena sin salir de la app.
  const test = document.getElementById('iaProxyTestBtn');
  if (test && !test.dataset.listener) {
    test.dataset.listener = '1';
    const out = document.getElementById('iaProxyTestStatus');
    test.addEventListener('click', async () => {
      const url = normalizeAiProxyUrl(input.value);
      test.disabled = true;
      test.textContent = '⏳';
      if (out) { out.textContent = 'Comprobando ' + (url || '(sin URL)') + '…'; out.style.color = '#888'; }
      const diag = await aiProxyDiagnostics(provider, url);
      test.disabled = false;
      test.textContent = '🔎';
      if (out) { out.textContent = (diag.ok ? '✅ ' : '❌ ') + diag.message; out.style.color = diag.ok ? '#2a7' : '#c33'; }
      if (diag.ok) {
        setAiProxyUrl(provider, url);
        input.value = getAiProxyUrl(provider);
        updateAiStatus(provider);
        invalidateAiModelsCache(provider);
        autoRefreshAiModels(provider);
      }
    });
  }
}

function handleLoadDefaultKeys() {
  const passInput = document.getElementById('iaPassphrase');
  const passBtn = document.getElementById('iaLoadKeysBtn');
  const passStatus = document.getElementById('iaPassStatus');
  const reloadBtn = document.getElementById('iaReloadKeysBtn');
  const pass = passInput ? passInput.value.trim() : '';
  if (!pass) {
    if (passStatus) passStatus.textContent = '❌ Introduce una contraseña';
    return;
  }
  const decrypted = tryDecryptDefaultKeys(pass);
  if (!decrypted) {
    if (passStatus) passStatus.textContent = '❌ Contraseña incorrecta';
    return;
  }
  const { keys, invalid } = decrypted;
  for (const [provider, k] of Object.entries(keys)) {
    if (invalid.includes(provider)) continue;
    AI_PROVIDERS[provider].key = k;
    const cfgInput = document.getElementById(getProviderInputId(provider, 'iaKey'));
    if (cfgInput) cfgInput.value = k;
    updateAiStatus(provider);
  }
  saveAiApiKeys(keys, invalid);
  if (passInput) passInput.value = '';
  if (passInput) passInput.style.display = 'none';
  if (passBtn) passBtn.style.display = 'none';
  if (reloadBtn) reloadBtn.style.display = 'inline';
  if (passStatus) {
    passStatus.textContent = invalid.length
      ? '⚠️ ' + invalid.length + ' clave(s) con formato incorrecto (' + invalid.join(', ') + '). Introdúcelas a mano en sus campos.'
      : '✅ Claves cargadas correctamente';
  }
}

function initAiChat() {
  // Botón 🗑 de cada panel: borra SOLO el historial de su proveedor.
  document.querySelectorAll('.ia-clear-btn').forEach(btn => {
    if (btn.dataset.listener) return;
    btn.dataset.listener = '1';
    btn.addEventListener('click', () => clearAiChatHistory(btn.dataset.iaclear));
  });

  // First sync keys from config inputs (already populated by renderAiKeysConfig)
  for (const [provider, config] of Object.entries(AI_PROVIDERS)) {
    if (provider !== 'chrome-nano') {
      const cfgInput = document.getElementById(getProviderInputId(provider, 'iaKey'));
      if (cfgInput && cfgInput.value) config.key = cfgInput.value;
    }
    const modelSelect = document.getElementById(getProviderInputId(provider, 'iaModel'));
    const input = document.getElementById(getProviderInputId(provider, 'iaInput'));
    const sendBtn = document.getElementById(getProviderInputId(provider, 'iaSend'));
    const messagesEl = document.getElementById(getProviderInputId(provider, 'iaMessages'));

    if (!input || !sendBtn || !messagesEl) continue;

    // El desplegable se reconstruye aqui (ademas de en index.html) para que
    // arranque en orden alfabetico y con el ultimo modelo enviado, con el
    // catalogo cacheado si lo hay. Se vacia la seleccion previa antes de
    // poblar: asi populate no conserva el primer <option> del HTML y cae en
    // el ultimo modelo usado (o en el default).
    if (modelSelect && modelSelect.options.length) {
      modelSelect.value = '';
      populateAiModelSelect(provider, getAiCachedModels(provider)?.models || null);
    }

    // Historial guardado de sesiones anteriores (una clave por proveedor);
    // solo se pinta si el chat está vacío, y antes del mensaje de bienvenida
    // para que no lo cree encima.
    restoreAiChatHistory(provider, messagesEl, input);

    if (messagesEl.children.length === 0) showAiEmptyMessage(messagesEl, provider);

    const doSend = () => handleAiSend(provider, modelSelect, input, messagesEl, sendBtn);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') doSend(); });
    sendBtn.addEventListener('click', doSend);

    updateAiStatus(provider);
  }

  // Pestaña General: sin desplegable de modelo (usa el último de cada
  // proveedor, o su default) y con su propio chat.
  const genInput = document.getElementById(getProviderInputId(AI_GENERAL, 'iaInput'));
  const genBtn = document.getElementById(getProviderInputId(AI_GENERAL, 'iaSend'));
  const genMsgs = document.getElementById(getProviderInputId(AI_GENERAL, 'iaMessages'));
  if (genInput && genBtn && genMsgs && !genInput.dataset.listener) {
    genInput.dataset.listener = '1';
    restoreAiChatHistory(AI_GENERAL, genMsgs, genInput);
    if (genMsgs.children.length === 0) showAiEmptyMessage(genMsgs, AI_GENERAL);
    const doSend = () => handleAiGeneralSend(genInput, genMsgs, genBtn);
    genInput.addEventListener('keydown', e => { if (e.key === 'Enter') doSend(); });
    genBtn.addEventListener('click', doSend);
    updateAiStatus(AI_GENERAL);
  }

  // Botones de prompts rápidos en la cabecera de General.
  renderAiPromptButtons();
}
