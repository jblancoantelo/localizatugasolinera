// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

// Varios modelos gratuitos de estos proveedores son "reasoning": gastan el
// presupuesto de max_tokens pensando y devuelven `content` vacío. En vez de
// dejar el chat en blanco se explica y se sugiere un modelo que responda ya.
// `alternativeModel` es lo que se le ofrece al usuario en ese mensaje.
function aiModelReply(model, data, alternativeModel) {
  const msg = data.choices?.[0]?.message;
  const content = (msg?.content || '').trim();
  if (content) return content;
  if (msg?.reasoning_content) {
    return '**' + model + ' se pasó el tiempo pensando y no llegó a responder.**\n\n'
      + 'Es un modelo de razonamiento: consume el máximo de tokens para pensar antes de contestar. Prueba con ' + alternativeModel + ' o formula una pregunta más corta.';
  }
  return '(sin respuesta)';
}

// API de Gemini Nano en el navegador: la vigente es la global `LanguageModel`
// (availability()/create()); en versiones intermedias colgó de
// window.ai.languageModel y la API original de window.ai queda como último
// recurso para no romper en canales antiguos.
function aiChromeNanoApi() {
  if (typeof LanguageModel !== 'undefined') return LanguageModel;
  if (typeof window !== 'undefined' && window.ai) {
    if (window.ai.languageModel) return window.ai.languageModel;
    if (window.ai.createTextSession) return window.ai;
  }
  return null;
}

const AI_PROVIDERS = {
  'groq': {
    key: null,
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    listModelsUrl: 'https://api.groq.com/openai/v1/models',
    defaultModel: 'qwen/qwen3.8-27b',
    models: ['qwen/qwen3.8-27b', 'openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'allam-2-7b'],
    async send(apiKey, model, messages, signal) {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST', headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, max_tokens: 1024 }), signal
      });
      if (!res.ok) throw await aiHttpError(res);
      const data = await res.json();
      return aiModelReply(model, data, 'Qwen 3.8 27B');
    }
  },
  'mistral': {
    key: null,
    endpoint: 'https://api.mistral.ai/v1/chat/completions',
    listModelsUrl: 'https://api.mistral.ai/v1/models',
    defaultModel: 'open-mistral-nemo',
    models: ['open-mistral-nemo', 'ministral-8b-latest', 'codestral-latest', 'mistral-small-latest', 'mistral-medium-latest'],
    async send(apiKey, model, messages, signal) {
      const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
        method: 'POST', headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, max_tokens: 1024 }), signal
      });
      if (!res.ok) throw await aiHttpError(res);
      const data = await res.json();
      return aiModelReply(model, data, 'Mistral Nemo');
    }
  },
  'openrouter': {
    key: null,
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    listModelsUrl: 'https://openrouter.ai/api/v1/models',
    defaultModel: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    models: ['nvidia/nemotron-3-ultra-550b-a55b:free', 'nvidia/nemotron-3.5-lightning:free', 'google/gemma-4-31b-it:free'],
    // OpenRouter lista TODOS los modelos (miles, casi todos de pago): quedarnos
    // solo con los :free evita volcar el desplegable con 3000 entradas
    async parseModels(data) {
      return (data.data || []).filter(m => String(m.id).endsWith(':free')).map(m => m.id);
    },
    async send(apiKey, model, messages, signal) {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST', headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json', 'HTTP-Referer': location.origin, 'X-Title': 'Precios Gasolina España' },
        body: JSON.stringify({ model, messages, max_tokens: 1024 }), signal
      });
      if (!res.ok) throw await aiHttpError(res);
      const data = await res.json();
      return aiModelReply(model, data, 'Nemotron 3 Ultra (gratis)');
    }
  },
  // LLM7.io (https://llm7.io). Se eligio como sustituto de NVIDIA porque SI
  // devuelve Access-Control-Allow-Origin y se puede llamar desde el navegador
  // sin proxy ni backend. Comprobado en Chromium: NVIDIA, Cerebras, Chutes,
  // Z.ai, SambaNova y Cloudflare AI bloquean el preflight; LLM7 responde 401
  // (la peticion llega de verdad) cuando la clave no vale.
  //
  // La API Key es OPCIONAL: sin ella se envia el literal "unused" y se accede
  // en modo anonimo (500k tokens/24 h, 1 peticion/s, 10/min, 60/h). Con un
  // token gratuito de dash.llm7.io el limite sube a 1M tokens/24 h.
  'llm7': {
    key: null,
    endpoint: 'https://api.llm7.io/v1/chat/completions',
    listModelsUrl: 'https://api.llm7.io/v1/models',
    keyOptional: true,
    anonymousKey: 'unused',
    // El GET de /v1/models solo admite las cabeceras "If-None-Match" y
    // "Content-Type" en su preflight: si se manda Authorization el navegador
    // lo rechaza y el catalogo falla con ERR_FAILED. El endpoint es publico,
    // asi que se pide sin cabecera (da ~89 modelos) y la clave solo se usa
    // para el chat, cuyo POST si admite "authorization".
    listModelsNoAuth: true,
    defaultModel: 'gemma4:31b',
    // Verificados uno a uno contra la API el 2026-12-10 (con "unused"): /models
    // solo marca 3 como `turbo`, que es el unico tier accesible sin suscripcion.
    // gemma4:31b es el default porque no es "reasoning", responde en ~0,6 s y
    // tiene 256k de contexto; los 3 son no-reasoning en su metadata.
    models: ['gemma4:31b', 'gpt-oss:20b', 'mistral-Nemo-Instruct-2407'],
    // DeepSeek-V4-Flash-0731 aparece como "turbo" pero devuelve 401
    // "invalid_api_key" aunque la clave sea valida, asi que se filtra.
    unavailable: ['DeepSeek-V4-Flash-0731'],
    // /models marca cada modelo con `tier`. Solo los "turbo" son accesibles
    // sin pagar: los "pro" (claude, gpt-5.5, gemini-3.8-flash-high, kimi-k3...)
    // responden 403 sin la suscripcion de $12 o saldo. Sin este filtro el
    // desplegable se llena de decenas de modelos que no funcionan (el
    // 2026-12-10 habia 89 en total y solo 3 turbo). El descarte de audio
    // e imagen lo hace despues isAiModelChatCandidate(), comun a todos.
    async parseModels(data) {
      return (data.data || [])
        .filter(m => String(m.tier || '').toLowerCase() === 'turbo')
        .filter(m => !this.unavailable.includes(m.id))
        .map(m => m.id);
    },
    async send(apiKey, model, messages, signal) {
      const res = await fetch('https://api.llm7.io/v1/chat/completions', {
        method: 'POST', headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, max_tokens: 1024 }), signal
      });
      if (!res.ok) throw await aiHttpError(res);
      const data = await res.json();
      return aiModelReply(model, data, 'Gemma 4 31B');
    }
  },
  // NVIDIA NIM (build.nvidia.com) es el unico de la lista con catalogo grande
  // (82 ids) y cuota gratis por cuenta, pero su gateway SOLO devuelve
  // Access-Control-Allow-Origin cuando el origen de la peticion es
  // https://build.nvidia.com. Comprobado con OPTIONS y con Chromium real: desde
  // cualquier otra pagina no llega la cabecera y el navegador aborta con
  // "No 'Access-Control-Allow-Origin' header", asi que no sirve sin proxy.
  // La solucion es un proxy propio (workers/nvidia-proxy.js, un Cloudflare
  // Worker) que guarda la clave nvapi- en un secreto y la anade al reenviar.
  // Por eso viaProxy: aqui no hay API Key, solo la URL del Worker.
  'nvidia': {
    key: null,
    viaProxy: true,
    endpoint: '/v1/chat/completions',
    listModelsUrl: '/v1/models',
    defaultModel: 'nvidia/nemotron-3-ultra-550b-a55b',
    // Verificados uno a uno contra la API real el 2026-09-27. El catalogo
    // lista 82 ids pero muchos devuelven 404 "Function not found for account"
    // (no estan desplegados para una cuenta nueva): kimi-k2.6,
    // deepseek-v4.1-flash, nemotron-4-340b-instruct, nemotron-nano-3-30b-a3b,
    // nemotron-ultra-253b-v1, gemma-3-12b-it, phi-3.5-moe-instruct...
    models: ['nvidia/nemotron-3-ultra-550b-a55b', 'nvidia/nemotron-3-super-120b-a12b', 'nvidia/nemotron-3.5-lightning-30b-a3b', 'moonshotai/kimi-k3', 'z-ai/glm-5.3', 'z-ai/glm-5.3-flash', 'openai/gpt-oss-20b'],
    async send(apiKey, model, messages, signal) {
      // max_tokens alto a proposito: varios de estos modelos razonan antes de
      // responder y con 1024 se quedaban sin tokens (glm-5.3-flash consumia
      // ~1000 caracteres solo en razonamiento y devolvia content vacio).
      // aiProviderUrl() valida la URL y lanza con el motivo si no puede servir:
      // fuera del try para que aiFetchError() no le añada el sufijo "— proxy: …".
      const url = aiProviderUrl('nvidia', '/v1/chat/completions');
      let res;
      try {
        res = await fetch(url, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, messages, max_tokens: 2048 }), signal
        });
      } catch (e) {
        if (e && e.name === 'AbortError') throw e;
        throw aiFetchError('nvidia', e);
      }
      if (!res.ok) throw await aiHttpError(res);
      const data = await res.json();
      return aiModelReply(model, data, 'Nemotron 3 Ultra o Kimi K3');
    }
  },
  'google': {
    key: null,
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
    listModelsUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    defaultModel: 'gemini-3.8-flash',
    models: ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.7-flash'],
    async send(apiKey, model, messages, signal) {
      // La clave va en cabecera (x-goog-api-key), no en la URL: las query
      // strings acaban en historiales, proxies y logs.
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      // Google no acepta role "assistant": el turno del modelo se llama "model"
      // y la instrucción de sistema va aparte, en systemInstruction. Enviarlo
      // todo como user (como se hacía antes) hacía que Gemini no distinguiera
      // sus propias respuestas del contexto.
      const system = messages.filter(m => m.role === 'system').map(m => m.content).join('\n\n');
      const contents = messages
        .filter(m => m.role !== 'system')
        .map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
      const body = { contents };
      if (system) body.systemInstruction = { parts: [{ text: system }] };
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }, body: JSON.stringify(body), signal });
      if (!res.ok) throw await aiHttpError(res);
      const data = await res.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || '(sin respuesta)';
    },
    // Google no usa el esquema OpenAI: /models devuelve { models: [{ name: "models/x", supportedGenerationMethods: [] }] }
    async parseModels(data) {
      return (data.models || [])
        .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map(m => m.name.replace(/^models\//, ''));
    }
  },
  'chrome-nano': {
    key: null,
    endpoint: null,
    defaultModel: 'gemini-nano',
    models: ['gemini-nano'],
    async send(apiKey, model, messages, signal) {
      const lm = aiChromeNanoApi();
      if (!lm) {
        return '**Chrome Built-in AI no disponible.** Necesitas Chrome 138+ con Gemini Nano instalado (`chrome://components` → "Optimization Guide On Device Model").';
      }
      let availability = 'available';
      try {
        if (typeof lm.availability === 'function') {
          availability = await lm.availability();
        } else if (typeof lm.capabilities === 'function') {
          const caps = await lm.capabilities();
          availability = caps && caps.available ? caps.available : 'available';
        }
      } catch (e) {}
      // Nombres nuevos (available/unavailable/downloadable) y antiguos
      // (readily/no/after-download) para cubrir todos los canales de Chrome.
      if (availability === 'unavailable' || availability === 'no') {
        return '**Gemini Nano no está disponible.** Descárgalo desde: chrome://components → "Optimization Guide On Device Model" → "Check for update"';
      }
      const last = messages[messages.length - 1];
      const previos = messages.slice(0, -1);
      let session;
      if (typeof lm.create === 'function') {
        const initialPrompts = previos.map(m => ({
          role: m.role === 'assistant' ? 'assistant' : (m.role === 'system' ? 'system' : 'user'),
          content: m.content
        }));
        session = await lm.create({ initialPrompts });
      } else {
        // API antigua (window.ai): solo acepta systemPrompt + prompt().
        const systemPrompt = messages.filter(m => m.role === 'system').map(m => m.content).join('\n\n');
        session = await lm.createTextSession({ systemPrompt });
        const historial = messages.filter(m => m.role !== 'system').slice(0, -1);
        for (const m of historial) await session.prompt(m.content);
      }
      const result = await session.prompt(last && last.role !== 'system' ? last.content : '');
      session.destroy();
      return result;
    }
  }
};

const AI_KEYS_KEY = 'gasolineras_ai_keys';

// URL del proxy de NVIDIA (Cloudflare Worker). La clave nvapi- vive en el
// secreto NVIDIA_API_KEY del Worker, asi que en el navegador solo se guarda
// la direccion: no hay ni clave ni prefijo que validar para este proveedor.
const AI_PROXY_KEY = 'gasolineras_ai_nvidia_proxy';

const AI_ENCRYPTED_KEYS = {
  'google': 'MyYTEzwQMDgxJ0JcJw4xEVwmICFeCAEcKl0+JSAvXwwKCwQBGlkk',
  'groq': 'FRwCLS0cBxkFKAEiICkuJV4ZRi4/GwkZJSgNCw1aNDYwORZfIyoiJj0sEV8cJAdYGBYfPwgYEwk=',
  'mistral': 'ESIhBl86GiVYPQMZPFkfC14RRDokHTsxIiYeHQQiPC4=',
  'openrouter': 'AQREHR1EBF5EFF4NEV4LSg1QRlxbEV9YQVkMR15QRAsKEF9eRVsKFAxQE1hQQQlZFA0LQVhQSl9RRwsKS1lfQlhZRFsNRVwIEw==',
  // llm7 es de clave OPCIONAL (sin clave accede anonimo con "unused"), pero
  // tambien trae su token por defecto cifrado igual que el resto.
  'llm7': 'WQMgOhYoEB4sHhYsSisPJRlZPiNdNj4FFyQGHyoCBUBdGR8ARwdGKF4fMSIBKlo9JwMuPCoKA1tdNToIFho5JxomCAIEJylbNioNJh4PMAgnA1g6ATUfCiJaBA4mMAw+RBonKx8ZQwYPGAIdOSw4HwUECgdRNQgOOi4BKFY/OgBbHDxeRikwCgUMNgoGEzkORAMGTw=='
};

// Prefijo obligatorio de la API key segun proveedor (evita guardar una clave
// del proveedor equivocado, que solo fallaria al enviar la peticion).
// llm7 NO aparece: su token no tiene prefijo reconocible (y es opcional).
// nvidia tampoco: su clave no sale del proxy, vive en el secreto del Worker.
const AI_KEY_PREFIXES = {
  'google': ['AIza'],
  'groq': ['gsk_'],
  'mistral': ['cMHt'],
  'openrouter': ['sk-or-v1-']
};

function isAiKeyFormatValid(provider, key) {
  const prefixes = AI_KEY_PREFIXES[provider];
  if (!prefixes) return true;
  if (!key) return false;
  return prefixes.some(p => key.startsWith(p));
}

// Clave con la que se llama a un proveedor ahora mismo: la del input de Config,
// la guardada al cargar las claves por defecto o, si el proveedor no la
// necesita, su literal de acceso anonimo (llm7 usa "unused").
function aiApiKey(provider) {
  const config = AI_PROVIDERS[provider];
  const cfgInput = document.getElementById(getProviderInputId(provider, 'iaKey'));
  const key = (cfgInput && cfgInput.value) || (config && config.key) || '';
  if (!key && config && config.anonymousKey) return config.anonymousKey;
  return key;
}

// --- Proxy de NVIDIA ------------------------------------------------------
// URL predefinida: la FORMA que devuelve `wrangler deploy` con el name de
// workers/wrangler.toml, pero sin el subdominio de la cuenta (que es lo unico
// que Cloudflare no deja elegir: uno por cuenta). Se deja como ejemplo para que
// el campo de Config venga relleno, NO como destino: ese host no resuelve y
// aiProxyUrlIssue() lo marca como inválido para no gastarse un fetch y no
// esconder la causa detrás de un "NetworkError when attempting to fetch".
const AI_PROXY_NVIDIA_DEFAULT = 'https://petrol-nvidia-proxy.workers.dev';

// Cómo es de verdad una URL de workers.dev. 'mi-cuenta' es un ejemplo: lo
// sustituye el subdominio que Cloudflare asigna a la cuenta del usuario.
const AI_PROXY_NVIDIA_SHAPE = 'https://petrol-nvidia-proxy.mi-cuenta.workers.dev';

// Motivos por los que una URL de proxy no sirve, con su versión corta para los
// rótulos de estado. 'nourl' no es un error de formato sino "no configurada".
const AI_PROXY_URL_ISSUES = {
  nourl: 'Falta la URL del proxy',
  placeholder: 'URL con un placeholder sin sustituir',
  invalid: 'URL no válida',
  nosubdomain: 'URL sin el subdominio de tu cuenta'
};

// Normaliza lo que el usuario pega: sin esquema, con barra final o con spaces.
function normalizeAiProxyUrl(raw) {
  let url = (raw || '').trim();
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  return url.replace(/\/+$/, '');
}

// Motivo por el que una URL de proxy no puede funcionar, o '' si tiene buena
// pinta. Se comprueba ANTES de fetchear porque los dos fallos mas comunes
// (el valor de ejemplo y el placeholder de la documentación) no son errores de
// red: son direcciones que nunca van a resolver.
function aiProxyUrlIssue(url) {
  const base = normalizeAiProxyUrl(url);
  if (!base) return 'nourl';
  let host;
  try {
    host = new URL(base).hostname;
  } catch {
    // El host con <> (https://worker.<tu-cuenta>.workers.dev) lo rechaza el
    // parser de URL: es el placeholder de la documentación, no una URL mala.
    return /[<>{}]/.test(base) ? 'placeholder' : 'invalid';
  }
  // workers.dev publica siempre como <worker>.<subdominio-cuenta>.workers.dev:
  // con solo tres etiquetas falta el subdominio y el host no existe.
  if (host.endsWith('.workers.dev') && host.split('.').length === 3) return 'nosubdomain';
  // Chromium no lanza si el host lleva espacios: los percent-codifica
  // ("mi%20proxy"), que tampoco resuelve. Solo se admiten letras, dígitos, punto
  // y guion, más los corchetes de un IPv6 literal.
  if (!host.startsWith('[') && !/^[a-z0-9.-]+$/i.test(host)) return 'invalid';
  return '';
}

// Explicación de cada motivo, en castellano y diciendo qué pegar.
function aiProxyUrlIssueMessage(issue, url) {
  const base = normalizeAiProxyUrl(url);
  switch (issue) {
    case 'nourl':
      return 'Falta la URL del proxy de NVIDIA: ponla en Config → IA. Es la que imprime "wrangler deploy".';
    case 'placeholder':
      return 'La URL "' + base + '" tiene un placeholder sin sustituir (lo de <…> es un ejemplo, no se copia tal cual).'
        + ' La real tiene esta forma: ' + AI_PROXY_NVIDIA_SHAPE + ', tal como la imprime "wrangler deploy".';
    case 'invalid':
      return 'La URL "' + base + '" no es válida. Debe ser la del Worker, con esta forma: ' + AI_PROXY_NVIDIA_SHAPE;
    case 'nosubdomain':
      return 'La URL "' + base + '" no puede existir: Cloudflare publica cada Worker como <worker>.<subdominio de tu cuenta>.workers.dev,'
        + ' o sea ' + AI_PROXY_NVIDIA_SHAPE + '. Pega en Config → IA la URL exacta que imprime "wrangler deploy"'
        + ' (hace falta una cuenta de Cloudflare, gratuita; sin ella este proveedor no se puede usar).';
    default:
      return '';
  }
}

// Pinta el campo de Config según la URL: rojo si no puede funcionar, verde si
// tiene la forma correcta. El verde no garantiza que el Worker exista: para eso
// está el botón 🔎 Probar.
function markAiProxyUrlInput(provider, url) {
  const input = document.getElementById(getProviderInputId(provider, 'iaProxy'));
  if (!input) return;
  const issue = aiProxyUrlIssue(url);
  input.style.borderColor = issue ? '#c33' : '#2a7';
  input.title = issue ? aiProxyUrlIssueMessage(issue, url) : 'La URL tiene la forma correcta; pulsa 🔎 Probar para comprobar que el Worker responde.';
}

function getAiProxyUrl(provider) {
  if (provider !== 'nvidia') return '';
  // Sin nada guardado se usa la predefinida, asi el proveedor funciona de
  // salida. isDefaultProxyUrl() permite distinguirla de la que puso el usuario.
  return normalizeAiProxyUrl(localStorage.getItem(AI_PROXY_KEY)) || AI_PROXY_NVIDIA_DEFAULT;
}

function isDefaultProxyUrl(provider) {
  return provider === 'nvidia' && !normalizeAiProxyUrl(localStorage.getItem(AI_PROXY_KEY));
}

function setAiProxyUrl(provider, url) {
  if (provider !== 'nvidia') return;
  try { localStorage.setItem(AI_PROXY_KEY, normalizeAiProxyUrl(url)); } catch {}
}

// URL absoluta de una ruta del proveedor, resolviendo el proxy si hace falta.
function aiProviderUrl(provider, path) {
  const config = AI_PROVIDERS[provider];
  if (!config) return path;
  if (config.viaProxy) {
    const base = getAiProxyUrl(provider);
    // Validar aquí evita el fetch imposible y, sobre todo, que el error que ve
    // el usuario sea un "NetworkError" sin explicar de dónde sale.
    const issue = aiProxyUrlIssue(base);
    if (issue) throw new Error(aiProxyUrlIssueMessage(issue, base));
    return base + path;
  }
  return path;
}

// Un fetch a un host que no responde falla con "Failed to fetch" / "Load failed",
// que no dice nada útil. Con el proxy de NVIDIA estos casos son los mas
// frecuentes (Worker borrado, subdominio de la cuenta cambiado, red que lo
// bloquea), asi que se convierte en un mensaje que dice qué mirar. Las URLs que
// no pueden existir las descarta antes aiProxyUrlIssue().
function aiFetchError(provider, err) {
  const config = AI_PROVIDERS[provider] || {};
  if (!config.viaProxy) return err;
  const url = getAiProxyUrl(provider);
  const raw = (err && (err.message || String(err))) || 'error de red';
  if (/failed to fetch|load failed|networkerror|network request failed|dns|err_name_not_resolved|err_connection/i.test(raw)) {
    return new Error('No se pudo conectar con el proxy de NVIDIA en ' + url
      + ' (' + raw + '): ese host no responde. Comprueba que el Worker siga desplegado y que la URL sea'
      + ' la que imprime "wrangler deploy" (' + AI_PROXY_NVIDIA_SHAPE + ').');
  }
  return new Error(raw + ' — proxy: ' + url);
}

// Diagnóstico del proxy: un GET a /v1_models_ (sin coste de tokens) y una
// explicación por cada resultado posible, para no tener que adivinar.
async function aiProxyDiagnostics(provider, urlOverride) {
  const config = AI_PROVIDERS[provider];
  if (!config || !config.viaProxy) return { ok: false, reason: 'unsupported' };
  const base = normalizeAiProxyUrl(urlOverride) || getAiProxyUrl(provider);
  if (!base) return { ok: false, reason: 'nourl' };
  const res = { url: base };
  // Si la URL no puede funcionar no se llega a hacer el fetch: se explica qué
  // pegar, que es justo para lo que se usa este botón.
  const issue = aiProxyUrlIssue(base);
  if (issue) {
    return Object.assign(res, { ok: false, kind: 'invalidurl', issue, message: aiProxyUrlIssueMessage(issue, base) });
  }
  let r;
  try {
    r = await fetch(base + '/v1/models', { headers: { Accept: 'application/json' } });
  } catch (e) {
    return Object.assign(res, {
      ok: false, kind: 'dns',
      message: 'No se pudo ni conectar con ' + base + ' (' + ((e && e.message) || 'error de red')
        + '). Ese host no responde: revisa la URL. La que imprime "wrangler deploy" tiene esta forma: '
        + AI_PROXY_NVIDIA_SHAPE
    });
  }
  const body = await r.text();
  let json = null;
  try { json = JSON.parse(body); } catch {}
  const msg = (json && json.error && json.error.message) || body.slice(0, 160).trim();
  if (r.ok && json) {
    const n = Array.isArray(json.data) ? json.data.length : 0;
    return Object.assign(res, {
      ok: true, kind: 'ok', models: n,
      message: 'El proxy responde en ' + base + ' con ' + n + ' modelos. Ya puedes usar NVIDIA.'
    });
  }
  if (r.status === 500 && /no tiene la clave/i.test(msg)) {
    return Object.assign(res, {
      ok: false, kind: 'nokey', message: 'El Worker existe pero no tiene clave: ejecuta "wrangler secret put NVIDIA_API_KEY" y vuelve a desplegar.'
    });
  }
  if (r.status === 401 || r.status === 403) {
    return Object.assign(res, {
      ok: false, kind: 'badauth',
      message: 'NVIDIA rechazó la clave del Worker (401/403). Revísala: si la rotaste, vuelve a hacer "wrangler secret put NVIDIA_API_KEY".'
    });
  }
  if (r.status === 429) {
    return Object.assign(res, {
      ok: false, kind: 'quota', message: 'NVIDIA devolvió 429 (cuota o rate limit). El proxy está bien; espera unos minutos.'
    });
  }
  if (r.status === 404) {
    return Object.assign(res, {
      ok: false, kind: 'notfound',
      message: 'Ese host responde, pero no tiene un Worker en esa ruta ("' + (msg || '404') + '"). Suele ser el subdominio equivocado: usa el que imprime "wrangler deploy".'
    });
  }
  return Object.assign(res, { ok: false, kind: 'http' + r.status, message: 'HTTP ' + r.status + ': ' + (msg || '(sin detalle)') });
}

// Un proveedor viaProxy esta listo en cuanto tenga una URL de proxy utilizable
// (con forma de workers.dev, no solo con el valor de ejemplo); uno con clave
// opcional siempre (accede en anonimo); el resto, en cuanto tenga clave.
function isAiProviderReady(provider) {
  const config = AI_PROVIDERS[provider];
  if (!config) return false;
  if (config.viaProxy) return !aiProxyUrlIssue(getAiProxyUrl(provider));
  if (config.keyOptional) return true;
  const cfgInput = document.getElementById(getProviderInputId(provider, 'iaKey'));
  return !!(cfgInput && cfgInput.value ? cfgInput.value : config.key);
}

function aiProviderNotReadyMessage(provider) {
  const config = AI_PROVIDERS[provider];
  if (config && config.viaProxy) {
    const base = getAiProxyUrl(provider);
    const issue = aiProxyUrlIssue(base);
    return issue
      ? aiProxyUrlIssueMessage(issue, base)
      : 'El proxy de NVIDIA no responde. Revisa su URL en Config → IA y que el Worker esté desplegado.';
  }
  return 'Por favor, introduce una API Key válida en Config → IA.';
}

// Convierte una respuesta de error de la API en un Error con mensaje util.
// Muchas APIs devuelven texto plano o HTML en error (p.ej. "404 page not
// found"), y llamar a res.json() ahi lanzaria un error generico que oculta la
// causa real.
async function aiHttpError(res) {
  let detail = '';
  try {
    const body = await res.text();
    try {
      const j = JSON.parse(body);
      detail = j.error?.message || j.message || j.detail || j.title || '';
    } catch { detail = body.slice(0, 200); }
  } catch { detail = ''; }
  return new Error(detail.trim() || `HTTP ${res.status}`);
}

/* ==========================================================================
   Auto-refresh de modelos por proveedor
   Los catálogos de modelos gratuitos rotan constantemente y además dependen de
   la cuenta (en LLM7 solo 4 de los 64 ids son "turbo" y uno de ellos esta
   roto). Una lista fija en el código se queda obsoleta y rompe la app. Por eso:
     1. Se consulta /models del proveedor y se cachea en localStorage (24 h).
     2. Se mezcla con la lista fija (esa gana: son los defaults que funcionan).
     3. Si el modelo elegido ya no está, se avisa y se ofrece la lista nueva.
   ========================================================================== */

const AI_MODELS_CACHE_KEY = 'gasolineras_ai_models';
const AI_MODELS_TTL = 24 * 60 * 60 * 1000;

// Patrones de error que significan "el modelo ya no existe / no disponible".
// Especificos del proveedor cuando se puede, genericos como red de seguridad.
const AI_MODEL_ERROR_RE = /model_not_found|model not found|model .*not found|no such model|unknown model|invalid model|model .*(does not exist|no longer|not supported|deprecat|retired|is gone|end of life|end-of-life|eol|unavailable|currently unavailable|not available)|unsupported model|function .*not found|^404\b|\b404\b.*model|\b410\b.*model/i;

// Modelos que los catalogos remotos devuelven pero que NO sirven para chat
// (embeddings, vision-only, guardas de seguridad, audio, imagen, video...):
// "nemo-" se quito del filtro: tambien colgaba de "mistral-Nemo-Instruct-2407",
// que si sirve para chat. Los NeMo de NVIDIA quedan fuera por embed/parse/etc.
const AI_NON_CHAT_RE = /embed|guard|safety|nemoretriev|nvclip|clip-|deplot|recontext|retriev|rerank|whisper|tts|stt|vision-instruct|guardrail|parse|reward|classifier|tokeniz|arctic|palmyra|codebe|\bbge\b|bge-|gte-|stella|nomic|jina|\bnsfw\b|voxtral|seedance|seedream|kling|gpt-image|chroma|krea|inkling/i;

function isAiModelChatCandidate(id) {
  if (!id) return false;
  return !AI_NON_CHAT_RE.test(id);
}

function aiModelLabel(id) {
  const bare = id.replace(/:free$/, '');
  const parts = bare.split('/');
  const name = parts[parts.length - 1];
  return (id.endsWith(':free') ? name + ' (gratis)' : name);
}

function loadAiModelsCache() {
  try {
    const raw = localStorage.getItem(AI_MODELS_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return (parsed && typeof parsed === 'object') ? parsed : {};
  } catch { return {}; }
}

function saveAiModelsCache(provider, models) {
  try {
    const cache = loadAiModelsCache();
    cache[provider] = { at: Date.now(), models };
    localStorage.setItem(AI_MODELS_CACHE_KEY, JSON.stringify(cache));
  } catch {}
}

function invalidateAiModelsCache(provider) {
  try {
    const cache = loadAiModelsCache();
    if (!cache[provider]) return;
    delete cache[provider];
    localStorage.setItem(AI_MODELS_CACHE_KEY, JSON.stringify(cache));
  } catch {}
}

// Ultimo modelo enviado por cada proveedor. Se guarda al ENVIAR (no al mover el
// desplegable) para que "el ultimo usado" sea de verdad el ultimo con el que se
// respondio, y se recupera al arrancar la app en vez de volver al default.
const AI_LAST_MODEL_KEY = 'gasolineras_ai_last_models';

function loadAiLastModels() {
  try {
    const raw = localStorage.getItem(AI_LAST_MODEL_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return (parsed && typeof parsed === 'object') ? parsed : {};
  } catch { return {}; }
}

function saveAiLastModel(provider, model) {
  if (!provider || !model) return;
  try {
    const all = loadAiLastModels();
    all[provider] = model;
    localStorage.setItem(AI_LAST_MODEL_KEY, JSON.stringify(all));
  } catch {}
}

function lastAiModel(provider) {
  const m = loadAiLastModels()[provider];
  return (typeof m === 'string' && m) ? m : null;
}

// Selecciona el ultimo modelo del proveedor si sigue en el desplegable.
// Devuelve false si no hay guardado o si ya no existe en la lista.
function restoreAiLastModel(provider, select) {
  const saved = lastAiModel(provider);
  if (!select || !saved) return false;
  if (![...select.options].some(o => o.value === saved)) return false;
  select.value = saved;
  return true;
}

function getAiCachedModels(provider) {
  const entry = loadAiModelsCache()[provider];
  if (!entry || !Array.isArray(entry.models) || !entry.models.length) return null;
  return entry;
}

function isAiModelsCacheStale(provider) {
  const entry = getAiCachedModels(provider);
  if (!entry) return true;
  return Date.now() - (entry.at || 0) > AI_MODELS_TTL;
}

// Descarga el catalogo real del proveedor. Devuelve el array de ids.
async function fetchAiModels(provider, apiKey, signal) {
  const config = AI_PROVIDERS[provider];
  if (!config || !config.listModelsUrl) return null;
  // viaProxy: la ruta es relativa al Worker y no viaja ninguna clave (la pone el
  // Worker al reenviar). El resto usa su /models con la clave del usuario.
  const base = config.viaProxy ? aiProviderUrl(provider, config.listModelsUrl) : config.listModelsUrl;
  const url = provider === 'google'
    ? `${base}?pageSize=200`
    : base;
  const headers = { 'Accept': 'application/json' };
  if (provider === 'google') headers['x-goog-api-key'] = apiKey;
  else if (!config.viaProxy && !config.listModelsNoAuth) headers['Authorization'] = 'Bearer ' + apiKey;
  let res;
  try {
    res = await fetch(url, { headers, signal });
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    // Con viaProxy un fallo de red casi siempre es la URL equivocada: se
    //iagnostica antes de devolver el error para poder explicar la causa.
    if (config.viaProxy) {
      const diag = await aiProxyDiagnostics(provider);
      throw new Error(diag.message);
    }
    throw e;
  }
  if (!res.ok) throw await aiHttpError(res);
  const data = await res.json();
  // .call(config) para que parseModels pueda leer sus propias opciones (p.ej. la
  // lista de ids rotos de LLM7). El await es obligatorio: los parseModels
  // personalizados son async y sin el se intentaria hacer .filter a una Promise.
  const parse = config.parseModels || (d => (d.data || []).map(m => m.id));
  return ((await parse.call(config, data)) || []).filter(isAiModelChatCandidate);
}

// Orden alfabetico de lo que ve el usuario: se ordena por la ETIQUETA y no por
// el id, porque los ids llevan el prefijo del proveedor (moonshotai/, z-ai/,
// nvidia/...) y asi se agruparian por proveedor en vez de por nombre.
function sortAiModelEntries(entries) {
  return entries.sort((a, b) => a.label.toLowerCase().localeCompare(b.label.toLowerCase(), 'es'));
}

// Rellena el <select> de modelos: primero la lista fija del proveedor (los
// defaults verificados), despues los del catalogo remoto sin duplicar.
// Todo sale en orden alfabetico y, sin seleccion previa, se elige el ultimo
// modelo enviado por el proveedor (o el default si no lo hay).
function populateAiModelSelect(provider, remoteModels) {
  const select = document.getElementById(getProviderInputId(provider, 'iaModel'));
  if (!select) return { missing: null, previous: null };
  const config = AI_PROVIDERS[provider];
  const previous = select.value;
  const base = (config.models || []).slice();
  const all = base.slice();
  for (const m of remoteModels || []) {
    if (!all.includes(m)) all.push(m);
  }
  const entries = sortAiModelEntries(all.map(id => ({ id, label: aiModelLabel(id) })));
  select.innerHTML = '';
  for (const e of entries) {
    const opt = document.createElement('option');
    opt.value = e.id;
    opt.textContent = e.label;
    select.appendChild(opt);
  }
  // Si el modelo que se estaba usando ya no existe en el catalogo, se avisa
  // con el_flag pero NO se cambia solo: puede seguir siendo valido (p.ej. un
  // modelo de pago que no aparece en /models) y el usuario decide.
  const remote = remoteModels || null;
  const missing = (previous && remote && !remote.includes(previous)) ? previous : null;
  if (missing) {
    const opt = [...select.options].find(o => o.value === missing);
    if (opt) opt.textContent += ' ⚠️ no disponible';
    select.value = missing;
  } else if (previous && all.includes(previous)) {
    select.value = previous;
  } else if (!restoreAiLastModel(provider, select)) {
    select.value = config.defaultModel;
  }
  return { missing, previous };
}

// Refresca el catalogo de un proveedor y repinta el desplegable.
// force=true ignora la cache. Devuelve { ok, models, missing, error }.
async function refreshAiModels(provider, opts = {}) {
  const config = AI_PROVIDERS[provider];
  if (!config || !config.listModelsUrl) return { ok: false, models: null, reason: 'unsupported' };
  if (!isAiProviderReady(provider)) return { ok: false, models: null, reason: 'nokey' };
  const apiKey = aiApiKey(provider);

  if (!opts.force) {
    const cached = getAiCachedModels(provider);
    if (cached && !isAiModelsCacheStale(provider)) {
      const res = populateAiModelSelect(provider, cached.models);
      markAiModelsStatus(provider, '📋 ' + cached.models.length + ' modelos (caché)');
      return { ok: true, models: cached.models, missing: res.missing, fromCache: true };
    }
  }

  setAiRefreshButton(provider, true);
  try {
    const models = await fetchAiModels(provider, apiKey, opts.signal);
    if (!models || !models.length) {
      markAiModelsStatus(provider, '⚠️ Catálogo vacío');
      return { ok: false, models: null, reason: 'empty' };
    }
    saveAiModelsCache(provider, models);
    const res = populateAiModelSelect(provider, models);
    markAiModelsStatus(provider, '📋 ' + models.length + ' modelos');
    return { ok: true, models, missing: res.missing };
  } catch (e) {
    markAiModelsStatus(provider, '⚠️ ' + e.message.slice(0, 40));
    return { ok: false, models: null, error: e };
  } finally {
    setAiRefreshButton(provider, false);
  }
}

function setAiRefreshButton(provider, busy) {
  const btn = document.getElementById(getProviderInputId(provider, 'iaRefreshModels'));
  if (!btn) return;
  btn.disabled = !!busy;
  btn.textContent = busy ? '⏳' : '🔄';
}

function markAiModelsStatus(provider, text) {
  const el = document.getElementById(getProviderInputId(provider, 'iaModelsStatus'));
  if (el) el.textContent = text;
}

// Refresco silencioso al abrir la pestaña del proveedor: si el proveedor no
// esta listo (sin clave, o sin URL de proxy) se deja el desplegable con la
// lista fija; si lo esta, se sincroniza con el catalogo real (usando la cache).
function autoRefreshAiModels(provider) {
  // La pestaña General refresca a la vez a todos los visibles (cada uno con su
  // propia caché de catálogo, así que solo pide los que llevan >24 h sin ver).
  if (provider === AI_GENERAL) {
    aiVisibleProviders().forEach(autoRefreshAiModels);
    return;
  }
  const config = AI_PROVIDERS[provider];
  if (!config || !config.listModelsUrl) return;
  // Un proxy con la URL de ejemplo no se consulta: se explica el motivo en el
  // desplegable en vez de dejar un error de red sin contexto.
  if (config.viaProxy) {
    const issue = aiProxyUrlIssue(getAiProxyUrl(provider));
    if (issue) { markAiModelsStatus(provider, '⚠️ ' + AI_PROXY_URL_ISSUES[issue]); return; }
  }
  if (!isAiProviderReady(provider)) return;
  refreshAiModels(provider).then(res => {
    if (res.ok && res.missing) {
      warnAiModelUnavailable(provider, res.missing, 'El catálogo de ' + provider + ' ya no lo incluye.');
    }
  });
}

function initAiModelRefreshButtons() {
  for (const provider of Object.keys(AI_PROVIDERS)) {
    if (!AI_PROVIDERS[provider].listModelsUrl) continue;
    const btn = document.getElementById(getProviderInputId(provider, 'iaRefreshModels'));
    if (!btn || btn.dataset.listener) continue;
    btn.dataset.listener = '1';
    btn.title = 'Actualizar la lista de modelos desde ' + provider;
    btn.addEventListener('click', async () => {
      const res = await refreshAiModels(provider, { force: true });
      const messagesEl = document.getElementById(getProviderInputId(provider, 'iaMessages'));
      if (!messagesEl) return;
      if (res.ok) {
        addAiMessage(messagesEl, '✅ Catálogo actualizado: <b>' + res.models.length + '</b> modelos disponibles en ' + provider + '.', 'info');
      } else if (res.reason === 'nokey') {
        addAiMessage(messagesEl, '⚠️ ' + aiProviderNotReadyMessage(provider), 'warn');
      } else {
        addAiMessage(messagesEl, '❌ No se pudo actualizar el catálogo: ' + escapeAiHtml((res.error && res.error.message) || res.reason), 'error');
      }
    });
  }
}

// Aviso en el chat: el modelo fallo o ya no existe, y se ofrece la lista nueva.
function warnAiModelUnavailable(provider, model, detail, onRefreshed) {
  const messagesEl = document.getElementById(getProviderInputId(provider, 'iaMessages'));
  if (!messagesEl) return;
  const div = document.createElement('div');
  div.className = 'ia-msg warn';
  const label = provider.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  div.innerHTML = '⚠️ <b>El modelo <code>' + escapeAiHtml(model) + '</code> ya no está disponible en ' + label + '.</b>'
    + (detail ? '<br><span class="ia-warn-detail">' + escapeAiHtml(detail) + '</span>' : '')
    + '<br><button class="ia-warn-btn">🔄 Ver los modelos disponibles ahora</button>';
  const btn = div.querySelector('.ia-warn-btn');
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    btn.textContent = '⏳ Consultando…';
    const res = await refreshAiModels(provider, { force: true });
    if (res.ok) {
      // El aviso ya cumplio su funcion: se sustituye por la confirmacion
      div.remove();
      addAiMessage(messagesEl, '📋 Hay <b>' + res.models.length + '</b> modelos disponibles en ' + label + '. El desplegable de arriba ya está actualizado — elige uno y vuelve a enviar tu mensaje.', 'info');
      if (typeof onRefreshed === 'function') onRefreshed(res);
    } else {
      addAiMessage(messagesEl, '❌ No se pudo consultar el catálogo: ' + escapeAiHtml((res.error && res.error.message) || res.reason || 'sin conexión'), 'error');
      btn.remove();
    }
  });
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function xorDecryptBase64(enc, passphrase) {
  try {
    const raw = atob(enc);
    let r = '';
    for (let i = 0; i < raw.length; i++) {
      r += String.fromCharCode(raw.charCodeAt(i) ^ passphrase.charCodeAt(i % passphrase.length));
    }
    return r;
  } catch { return ''; }
}

// Devuelve { keys, invalid } si la contrasena es correcta, o null si es incorrecta.
// Se considera incorrecta cuando NINGUN descifrado tiene el prefijo de su
// proveedor: una contrasena valida puede fallar solo en un proveedor si ese
// blob esta corrupto o contiene una clave de otro servicio.
function tryDecryptDefaultKeys(passphrase) {
  const keys = {};
  for (const [provider, enc] of Object.entries(AI_ENCRYPTED_KEYS)) {
    keys[provider] = xorDecryptBase64(enc, passphrase);
  }
  const invalid = Object.keys(keys).filter(p => !isAiKeyFormatValid(p, keys[p]));
  // La contrasena es incorrecta cuando NINGUN proveedor CON prefijo descifra a
  // un valor valido. Los proveedores sin prefijo (llm7, opcional) siempre
  // "pasan" isAiKeyFormatValid, asi que no cuentan para decidir: si contaran,
  // cualquier contrasena se daria por buena.
  const conPrefijo = Object.keys(keys).filter(p => AI_KEY_PREFIXES[p]);
  if (conPrefijo.length && conPrefijo.every(p => invalid.includes(p))) return null;
  return { keys, invalid };
}

function getProviderInputId(provider, prefix) {
  return prefix + provider.charAt(0).toUpperCase() + provider.slice(1).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

function loadAiApiKeys() {
  try {
    const raw = localStorage.getItem(AI_KEYS_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch { return {}; }
}

function saveAiApiKeys(keys, invalid = []) {
  const stored = {};
  for (const [provider, k] of Object.entries(keys)) {
    // No persistir claves vacias: dejarian la UI creyendo que hay claves cargadas
    if (!k || invalid.includes(provider)) continue;
    stored[provider] = k;
  }
  localStorage.setItem(AI_KEYS_KEY, JSON.stringify(stored));
  // Sync to AI_PROVIDERS and config inputs
  for (const [provider, k] of Object.entries(stored)) {
    if (AI_PROVIDERS[provider]) AI_PROVIDERS[provider].key = k;
    const cfgInput = document.getElementById(getProviderInputId(provider, 'iaKey'));
    if (cfgInput && cfgInput.value !== k) cfgInput.value = k;
  }
}

