# Chat IA — módulos de IA

El chat se reparte en cinco scripts clásicos que se cargan **en este orden**:
`ai-providers.js` → `ai-config.js` → `ai-context.js` → `ai-markdown.js` →
`ai-chat.js`. Todos comparten el ámbito global (no son módulos ES), así que las
funciones se llaman entre archivos; el orden solo es obligatorio porque
`initAiChat()` (en `ai-config.js`) engancha funciones de `ai-chat.js` al
arrancar. El catálogo de modelos vive aparte, en
[`chat-ia-modelos.md`](./chat-ia-modelos.md), porque caduca solo.

| Fichero | Responsabilidad |
|---------|-----------------|
| `js/ai-providers.js` | `AI_PROVIDERS` y `send()` de cada proveedor, claves cifradas (`AI_KEYS_KEY`, `AI_ENCRYPTED_KEYS`), proxy NVIDIA, errores HTTP (`aiHttpError`), catálogo de modelos y su caché (`AI_MODELS_CACHE_KEY`) |
| `js/ai-config.js` | Pestañas visibles (`AI_HIDDEN_KEY`), prompts rápidos, Config → IA (claves, proxy, prompts), `initAiChat()` |
| `js/ai-context.js` | Contexto automático (`getAiContext`), favoritos, histórico y `buildAiHistoryLines()` |
| `js/ai-markdown.js` | `escapeAiHtml()`, `inlineAiMd()` y `renderAiMarkdown()` con sus tests |
| `js/ai-chat.js` | Historial por proveedor, envío/cancelación, edición, mensajes, marca de agua y `updateAiStatus()` |

**Proveedores** (orden en UI):

1. Groq (`groq`)
2. Mistral (`mistral`)
3. OpenRouter (`openrouter`)
4. LLM7.io (`llm7`)
5. NVIDIA NIM (`nvidia`) — **vía proxy, ver abajo**
6. Google Gemini (`google`)
7. Chrome Built-in AI (`chrome-nano`)

⚠️ **La app es una PWA estática sin backend, así que un proveedor solo sirve si el navegador acepta su preflight.** Antes de añadir uno, medir el CORS en Chromium real (preflight `OPTIONS` + petición con `Origin`), no con `curl`: Cerebras, Chutes, Z.ai, SambaNova y Cloudflare Workers AI quedan descartados. El Service Worker **no** es la causa de un fallo de CORS: comprobado registrando y desregistrando el SW, el resultado es idéntico.

## NVIDIA NIM (`nvidia`) — el único que va por proxy

Su gateway solo devuelve `Access-Control-Allow-Origin` para el origen `https://build.nvidia.com`, así que desde la app la llamada directa muere con `No 'Access-Control-Allow-Origin' header` (comprobado con `OPTIONS` y en Chromium real). Solución: `workers/nvidia-proxy.js` (Cloudflare Worker) que reenvía solo `/v1/chat/completions` y `/v1/models` usando el secreto `NVIDIA_API_KEY`:

- El navegador **no** tiene clave de NVIDIA: ni campo, ni `AI_KEY_PREFIXES`, ni `AI_ENCRYPTED_KEYS`. Solo guarda la URL del Worker en `gasolineras_ai_nvidia_proxy`.
- `viaProxy: true` + `endpoint`/`listModelsUrl` **relativos** (`/v1/chat/completions`, `/v1/models`); `aiProviderUrl()` los resuelve contra la URL configurada y `normalizeAiProxyUrl()` añade `https://` y quita la barra final.
- `isAiProviderReady('nvidia')` depende de la URL, no de una clave; sin ella el chat avisa y `refreshAiModels()` no llama a nada (`reason: 'nokey'`).
- Cambiar la URL en Config invalida el catálogo cacheado (`invalidateAiModelsCache`).
- Despliegue: `wrangler secret put NVIDIA_API_KEY` + `wrangler deploy`; la clave nunca se escribe en el repo. `ALLOWED_ORIGIN` en `wrangler.toml` es opcional (sin él responde `*`).

⚠️ **`AI_PROXY_NVIDIA_DEFAULT` es un valor de EJEMPLO que no puede resolver** (pasa por `aiProxyUrlIssue()` → `nosubdomain`). Cloudflare da a cada cuenta su propio subdominio, así que lo que imprime `wrangler deploy` es `https://petrol-nvidia-proxy.<subdominio-cuenta>.workers.dev`: tres etiquetas son `worker.workers.dev` (no existe) y cuatro son `worker.cuenta.workers.dev` (sí). La app lo detecta **antes de hacer fetch**, no lo intenta:

| Función | Qué hace con una URL inválida |
|---------|-------------------------------|
| `aiProxyUrlIssue(url)` | Devuelve `'nourl'`, `'placeholder'` (lo de `<…>` de la documentación), `'invalid'` (URL que no parsea; ojo: **Chromium percent-codifica los espacios en vez de fallar**, `mi%20proxy`) o `'nosubdomain'` (`*.workers.dev` con 3 etiquetas). `''` si la URL tiene buena pinta |
| `aiProviderUrl()` | Lanza `Error` con el motivo. Está **fuera** del `try` del `send()` de NVIDIA para que `aiFetchError()` no le añada `— proxy: …` |
| `aiProxyDiagnostics()` | `kind: 'invalidurl'` + `issue`, **sin tocar la red** (el botón 🔎 Probar es justo para esto) |
| `isAiProviderReady()` | `false` → el chat avisa antes de enviar y `refreshAiModels()` responde `nokey` con **0 fetch** |
| `updateAiStatus()` / `markAiProxyUrlInput()` | `⚠️ URL sin el subdominio de tu cuenta — ve a Config → IA` y campo en rojo (verde si la forma es correcta; el verde no garantiza que el Worker exista) |

Motivos en `AI_PROXY_URL_ISSUES` (rótulo corto) y textos largos en `aiProxyUrlIssueMessage()`. `AI_PROXY_NVIDIA_SHAPE = 'https://petrol-nvidia-proxy.mi-cuenta.workers.dev'` sustituye al antiguo placeholder `<tu-subdominio>`, que en pantalla salía como `https://petrol-nvidia-proxy..workers.dev`.

Sin cuenta de Cloudflare **este proveedor no se puede usar** (su CORS solo permite `build.nvidia.com`); Config → IA lo dice y los otros seis no dependen del proxy. Por eso Config → IA trae dos botones junto a `iaProxyNvidia`:

- **↺ Usar la predefinida** (`iaProxyResetBtn`): borra la URL guardada y vuelve al valor de ejemplo
- **🔎 Probar** (`iaProxyTestBtn` + `iaProxyTestStatus`): un `GET /v1/models` **sin coste de tokens** y una explicación por cada caso. `aiProxyDiagnostics(provider, urlOverride)` clasifica: `invalidurl` (`issue` con el motivo, sin fetch), `dns` (host que no responde, con la forma de URL que hay que pegar), `notfound` (el host responde pero no hay Worker → subdominio equivocado), `nokey` (Worker sin `NVIDIA_API_KEY`), `badauth` (401/403: clave rechazada), `quota` (429), `http<status>` y `ok` con el nº de modelos. Si responde bien, guarda la URL e invalida el catálogo

**Errores descriptivos**: un `fetch` a un host que no responde solo da "Failed to fetch", así que los dos caminos con `viaProxy` reescriben el error — `aiFetchError()` en el `send()` de NVIDIA y `aiProxyDiagnostics()` en `fetchAiModels()` — con un mensaje que nombra la URL usada, la que debería ser y qué revisar.

## Claves

**API Keys**: cifradas en código fuente con XOR + base64 (contraseña de 6 chars, misma para las 5). Se descargan al introducir la passphrase correcta en Config y pulsar "Cargar claves". Si ya hay claves cargadas aparece enlace "Volver a cargar".

**LLM7.io (`llm7`) — clave opcional**:

- `keyOptional: true` + `anonymousKey: 'unused'`: sin clave se manda `Bearer unused` y se accede anónimo (500k tokens/24 h, 1 req/s, 10/min, 60/h). Con token gratuito de `dash.llm7.io` son 1M/día. Trae un token por defecto cifrado en `AI_ENCRYPTED_KEYS` como el resto, pero **no** aparece en `AI_KEY_PREFIXES`: su token no tiene prefijo reconocible, así que no se valida el formato (cualquier valor no vacío vale, que es como funciona su modo anónimo).
- `listModelsNoAuth: true` → su `GET /v1/models` solo admite `If-None-Match` y `Content-Type` en el preflight; mandar `Authorization` hace fallar la petición con `ERR_FAILED`. El catálogo es público, así que se pide sin cabecera. Su `POST /chat/completions` sí admite `authorization`.
- `parseModels()` filtra por `tier === 'turbo'` (los `pro` devuelven 403 sin suscripción) y quita `DeepSeek-V4-Flash-0731`, que figura como turbo pero devuelve 401 incluso con clave válida (`unavailable`).
- `max_tokens: 1024`: el tope está para acotar coste y latencia. Con los modelos `reasoning` (los `gpt-oss` de Groq) un tope bajo devuelve `content` vacío, así que no se usan como default. Los tres `turbo` de LLM7 declaran `reasoning: false` (ver [`chat-ia-modelos.md`](./chat-ia-modelos.md)).

**Validación de formato por proveedor** (`AI_KEY_PREFIXES` + `isAiKeyFormatValid()`):

- Prefijos obligatorios: `google`→`AIza`, `groq`→`gsk_`, `mistral`→`cMHt`, `openrouter`→`sk-or-v1-`
- `tryDecryptDefaultKeys()` devuelve `{ keys, invalid }`, o `null` si **ningún proveedor con prefijo** descifra a un valor válido (= contraseña incorrecta). Los proveedores sin prefijo (llm7) no cuentan para esa decisión, o cualquier contraseña se daría por buena
- Las claves con formato incorrecto **no se persisten** en `localStorage` y el panel del proveedor muestra `❌ Formato de clave incorrecto para <provider>`
- Motivo: una clave del proveedor equivocado solo fallaría al enviar la petición, sin avisar

## Contexto e histórico para la IA

**Contexto automático (`getAiContext()`)**:

- Provincia + nº gasolineras cargadas
- Top 30 estaciones (`[id IDEESS]` + nombre, precio, localidad, dirección) para que la IA pueda citar la estación
- Favoritos del usuario **con sus precios reales**: en IndexedDB solo se guarda `{ id, provinceName, provinceId, brand }`, así que `aiResolveFavoriteStation()` busca la estación en `STATE.data` y, si es de otra provincia, en la caché o la API de esa provincia. Sin esto la IA recibía «(sin precios)»
- Estado de caché (dataSource cache/fresh)
- Se inyecta como system message antes del primer user message

**Histórico**: `wantsStationHistory()` decide si se carga. Devuelve `true` si el user query contiene palabras clave (`AI_HISTORY_WORDS`: historial, evolución, tendencia, antes, ayer, subida, bajada, mínimo, gráfica, cuándo…) **o** si trae un rango explícito (`AI_HISTORY_RANGE_RE`: "60 días", "6 semanas", "3 meses", "1 año") **o** si nombra la marca de alguna estación cargada (normalizado con `normalizeStr`). Con `false` no se pide nada (evita N fetches por mensaje).

**Rango de días** (`resolveAiHistoryDays()`): la IA usa **los mismos rangos que el modal**, `HISTORY_DAYS_OPTIONS = [7, 14, 21, 30, 60, 90, 180]` en `js/state.js`:

1. Si la pregunta trae cifra + unidad (`30 días`, `21 jornadas`, `6 semanas` ×7, `3 meses` ×30) se respeta, clampada a 7–180
2. `1 año`, `semestre` o `medio año` → 180
3. Si no, `STATE.historyDays` (lo que el usuario tiene elegido en el modal)

- Un rango menor que el de la caché **recorta** en memoria, no vuelve a descargar

**Datos compartidos** (`getAiHistoryData(days)`): reutiliza `window._historyCache` (modal de detalle y popup del mapa) si cubre el rango, y guarda `window._aiHistoryCache` para ampliarlo sin repetir fetches.

`buildAiHistoryLines()` monta la sección `=== HISTÓRICO DE PRECIOS`:

- Rango usado (y si lo has pedido tú o viene del modal) + periodo real disponible (las fechas del Ministerio son `dd-mm-aaaa`) + aviso de que un día sin precio no significa precio constante
- Combustible analizado: `aiHistoryFuelName()` usa el de `#historyFuel` si el modal está abierto, si no `STATE.selectedFuel`
- **Provincia**: media/mín/máx/nº estaciones y la más barata de las últimas 10 jornadas, más la tendencia (variación en €/L y %) y el mínimo histórico provincial
- **Por gasolinera** (máx. 12, primero las nombradas en la pregunta, luego favoritos y las más baratas): `[IDEESS] marca | localidad | dirección`, la serie de hasta 10 precios con su fecha y un resumen con precio actual (con descuento), mín/máx (con su fecha), media, variación en €/L y % y nº de días con precio
- **Mayor bajada (`📉`) y mayor subida (`📈`)** del periodo (muestra de las 60 más baratas)
- Instrucciones de formato (fecha `dd-mm-aaaa`, precio con 3 decimales)

`stationSeries()` llama a `getStationHistory()` (`js/history.js`), o sea la misma serie que dibuja la gráfica del modal, con soporte de grupos de combustibles; `sortHistoryDates()` ordena las fechas `dd-mm-aaaa` correctamente (un `sort()` normal las desordena) y `fmtEur()` formatea a 3 decimales con coma.

## Envío y edición

**Cancelar**: AbortController aborta el fetch. Botón "Cancelar" aparece en el mensaje de loading y desaparece al completar/fallar.

**Particularidades por proveedor** (en `AI_PROVIDERS[].send()`):

- **Google Gemini**: los turnos del modelo se envían con `role: "model"` (no `assistant`) y el system message va aparte en `systemInstruction`; los mensajes internos y el contexto no se mezclan como turnos `user`.
- **Chrome Built-in AI**: la API vigente es la global `LanguageModel` (`availability()`/`create()`); el contexto y el historial previo viajan en `initialPrompts` y el último mensaje del usuario se pasa a `prompt()`. `aiChromeNanoApi()` acepta también `window.ai.languageModel` y la API antigua de `window.ai` como último recurso.
- **Historial enviado**: `readAiMessages()` solo devuelve `.ia-msg.user` y `.ia-msg.assistant`; error/info/warn/loading/empty no son turnos de conversación.

**Editar**: botón ✎ en cada mensaje del usuario. Al pulsarlo:

- Restaura el texto en el input
- Elimina ese mensaje y todos los posteriores del DOM
- El usuario puede corregir y reenviar

## Formato de la respuesta (Markdown)

`renderAiMarkdown()` en `ai-markdown.js`:

- El LLM devuelve Markdown y pintarlo tal cual con `innerHTML` amontonaba todo en un bloque (el navegador colapsa los `\n`) y dejaba los `**` a la vista. El renderer escapa primero (`escapeAiHtml`) y convierte: títulos `#`–`####`, `**negrita**`/`__`, `*cursiva*`/`_x_` (solo pegados: así `gasolineras_prov_...` no se vuelve cursiva), `` `código` ``, bloques ```` ``` ```` (también sin cerrar, respuesta cortada por `max_tokens`), listas `-`/`1.`, enlaces `https?`, `> cita`, `---` y tablas `|...|`. Salto de línea simple → `<br>` dentro del párrafo, línea en blanco → `<p>`.
- **Solo los mensajes `assistant` y `user` pasan por el renderer**: el resto (`error`, `info`, `warn`, `loading`, `empty`) sigue siendo HTML a mano, como `warnAiModelUnavailable()`. Si se añade un mensaje interno nuevo con HTML, que no lleve esas dos clases.
- Al escapar, un `<script>` o `<img onerror>` que devuelva el modelo no se ejecuta; el texto del usuario también se escapa.
- **`data-raw`** guarda el texto original: `getMessagesForProvider()` lo reenvía al modelo y `editAiMessage()` lo recupera en el input. Sin él se mandaría el HTML renderizado (y el ✎ del botón de editar, que ya pasaba).
- `aiModelReply()` (modelo que solo razonó) y `chrome-nano` devuelven **Markdown**, no HTML: son mensajes `assistant`.
- Estilos en `css/styles.css` bajo el bloque `/* === Markdown del chat IA === */` (`.ia-md-h*`, `.ia-md-pre`, `.ia-md-table`, `.ia-md-quote`).

**Marca de agua de cada respuesta**: `handleAiSend()` cronometra solo la llamada a `config.send()` y llama a `addAiMessageMeta(div, model, ms)` → `<div class="ia-msg-meta">⏱ modelo · 1,2 s</div>` (con `formatAiElapsed()`: ms por debajo de 1 s, coma decimal en los segundos). Va como **hijo** del mensaje `assistant`, así que no entra en `data-raw` (no se reenvía al modelo) ni en el texto que se recupera al editar.

**Fecha y hora de cada mensaje**: `addAiMessage(..., stamp)` acepta un `stamp` (epoch ms) y, en los mensajes `user` y `assistant`, pinta `<div class="ia-msg-time">🕐 dd/mm/aaaa hh:mm</div>` con `formatAiTimestamp()` (formato fijo, sin depender del locale del navegador) y guarda el valor en `data-ts`. En `handleAiSend()`/`handleAiGeneralSend()`/`generalAsk()` se pasa `Date.now()` al crear el mensaje del usuario y la respuesta. Como la marca va en un hijo y no en `data-raw`, no se reenvía al modelo ni se recupera al editar; `persistAiChat()` la guarda como `ts` y `restoreAiChatHistory()` la vuelve a pasar a `addAiMessage()` (los mensajes antiguos sin `ts` no muestran fecha).

## Pestañas de IA ocultables

Config → "Pestañas de IA":

- `AI_HIDDEN_KEY = 'gasolineras_ai_hidden_providers'` (JSON array en `localStorage`, por defecto ausente = las 7 visibles). `loadAiHiddenProviders()` filtra ids que ya no existan en `AI_PROVIDERS`.
- `renderAiProviderVisibilityConfig()` pinta un checkbox por proveedor en `#aiProviderVisibility` (labels en `AI_PROVIDER_LABELS`) y se llama en **dos sitios**: `main.js` al arrancar y `controls.js` al abrir `tab-config`.
- `applyAiProviderVisibility()` añade la clase `.ia-hidden` a la pestaña **y** a su panel (y le quita `active`); si la pestaña activa queda oculta, hace `.click()` en la primera visible para que se active su panel y dispare el auto-refresh.
- **Siempre debe quedar al menos una visible**: si al desmarcar la última no queda ninguna, la casilla se vuelve a marcar y el hint avisa.
- CSS: `.ia-provider-tab.ia-hidden, .ia-provider-panel.ia-hidden { display: none !important; }`.
- Ocultar un proveedor **no** borra su chat ni sus claves: solo no se pinta su pestaña.

## UI

Cada proveedor tiene su propio panel (`.ia-provider-panel`) dentro de `.ia-container`. Los tabs están en `.ia-provider-tabs` con botones `.ia-provider-tab` (`data-iaprovider`); los paneles llevan `data-iapanel`.

**Pestaña General** (`data-iaprovider="general"`, la primera y activa por defecto):

- **No es un proveedor**: no está en `AI_PROVIDERS`, así que no pide clave, no tiene desplegable de modelo ni casilla en Config → "Pestañas de IA", y `loadAiHiddenProviders()` la descarta → **nunca se puede ocultar** (`applyAiProviderVisibility()` la excluye a propósito)
- `handleAiGeneralSend()` manda **la misma consulta en paralelo** a `aiVisibleProviders()` (los de `AI_PROVIDERS` menos los ocultos en Config → IA). El snapshot del historial (`readAiMessages()`, el mismo que usa `getMessagesForProvider()`) se hace **una sola vez antes de lanzar**, así que todas reciben lo mismo y ninguna respuesta incluye la de los demás
- Modelo por proveedor: `lastAiModel(p)` (el último enviado en su pestaña) o, si no, `defaultModel`; después se guarda con `saveAiLastModel()`
- Cada respuesta lleva marca de agua **`⏱ proveedor · modelo · tiempo`** (`addAiMessageMeta(div, model, ms, label)`; sin `label` se comporta como antes)
- Un proveedor sin clave no se salta: se pinta `❌ <Proveedor>: …` con su motivo, para que se vea quién contestó y quién no
- `autoRefreshAiModels('general')` refresca a la vez a todos los visibles (cada uno con su caché de catálogo)
- `updateAiStatus('general')` informa de `✅ N/M proveedores listos`

## Auto-refresh del catálogo de modelos

`AI_MODELS_CACHE_KEY`, TTL 24 h:

- `refreshAiModels(provider, {force})` en `ai-providers.js`; `autoRefreshAiModels()` se dispara al abrir la pestaña de un proveedor (`main.js`) y respeta la caché
- `populateAiModelSelect()` une catálogo remoto + lista fija sin duplicar, **lo pinta en orden alfabético** (por la etiqueta, con `localeCompare(…, 'es')` insensible a mayúsculas: ordenar por el id agruparía por prefijo de proveedor) y **conserva la selección**; si el modelo desaparece, lo marca con "⚠️ no disponible" y devuelve `missing`
- Sin selección previa (arrancar la app, o `select.value = ''` antes de poblar) elige el **último modelo enviado por ese proveedor** y, si no lo hay o ya no está en la lista, el `defaultModel`
- `AI_MODEL_ERROR_RE` distingue "el modelo ya no existe" de red/401/429/500: un 429 no debe borrar la selección ni ofrecer refrescar
- Si `/models` falla, se avisa **sin tocar el desplegable**
- Botón 🔄 en cada desplegable (`initAiModelRefreshButtons()`) + botón dentro del aviso `warnAiModelUnavailable()`
- `initAiChat()` repuebla cada desplegable al cargar (vacía antes `select.value` para que no se quede con la primera opción del HTML) mezclando la caché de catálogo si existe, así el orden y el último modelo valen desde el primer pintado

## Historial de conversación por proveedor

`AI_CHAT_HISTORY_PREFIX = 'gasolineras_ai_chat_'`:

- Cada pestaña guarda sus mensajes en una **clave propia de localStorage** (`gasolineras_ai_chat_groq`, …, `gasolineras_ai_chat_general`) como array `[{ role, content, ts }]` con el Markdown original de `data-raw` y la marca de tiempo (epoch ms) del mensaje, máximo `AI_CHAT_HISTORY_MAX = 100` mensajes. Una clave por proveedor = se puede borrar una sin tocar las demás.
- `persistAiChat(provider)` vuelca el DOM leyendo **solo** `.ia-msg.user` y `.ia-msg.assistant` (errores, loading, info/warn y el `.empty` de bienvenida no se guardan, o se recargarían al abrir la app). Se llama donde el historial cambia de verdad: `handleAiSend()` tras el mensaje del usuario (así sobrevive a un fallo/cancelación) y tras la respuesta, `handleAiGeneralSend()`/`generalAsk()` con la clave `general`, y `editAiMessage()` (borra el mensaje y todos los posteriores).
- `restoreAiChatHistory()` se llama en `initAiChat()` **antes** del chequeo `messagesEl.children.length === 0` (si no, se pintaría el `.empty` encima) y reconstruye con `addAiMessage()`, así que repite `data-raw`, el Markdown y el botón ✎. Solo pinta si el contenedor está vacío o solo con el `.empty`.
- Botón 🗑 en la `.ia-config` de **los 8 paneles** (clase `.ia-clear-btn` + `data-iaclear="<proveedor>"`), enganchado con delegación una sola vez en `initAiChat()` (guardado con `dataset.listener`). `clearAiChatHistory()` borra su clave, vacía el contenedor y repone el mensaje de bienvenida.
- Las claves aparecen solas en Config → Caché → `localStorage` (prefijo `gasolineras_`) con su ✕, para el borrado completo desde ahí.
- ⚠️ Los tests manipulan el DOM directamente (`msgs.innerHTML = …`), así que en `testAiChat()` hay que **limpiar por prefijo** (`gasolineras_ai_chat_`) en el bloque final, igual que se hace con `AI_LAST_MODEL_KEY`.

**Último modelo por proveedor** (`AI_LAST_MODEL_KEY = 'gasolineras_ai_last_models'`):

- `saveAiLastModel(provider, model)` se llama en `handleAiSend()` **al enviar**, no al mover el desplegable: lo recordado tiene que ser el modelo con el que se respondió por última vez
- `restoreAiLastModel(provider, select)` lo vuelve a elegir si sigue entre las opciones; si ya no existe se cae al `defaultModel`
- Guardado como `{ proveedor: modelo }` en `localStorage`, junto a las demás claves `gasolineras_` (visible y borrable en Config → Caché → localStorage)
