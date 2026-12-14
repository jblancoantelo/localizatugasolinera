# Playbooks: añadir cosas sin olvidar nada

Recetas para los cuatro cambios repetitivos. La regla general: **si el elemento
es una lista, se genera desde una sola fuente**; casi nunca hay que editar
`index.html` a mano. Los pasos van en el orden en que se rompen si se saltan.

## Añadir un combustible

1. `js/state.js` → `FUEL_KEYS`: `'Nombre visible': 'Precio CampoAPI'`. El valor
   es el campo tal cual lo devuelve la API del Ministerio (ojo: `Gasoleo A` sin
   tilde, `Gases licuados del petroleo`…).
2. Si debe agruparse en el selector de histórico (Gasolina / Gasóleo),
   añadirlo también a `FUEL_GROUPS`; el filtro de la toolbar lo colgará como
   `<optgroup>` con una opción «todas» y el subtipo como opción propia.
3. **No** hay que tocar `index.html` ni los `<option>`: el filtro de la toolbar
   (`populateFuelFilter()` en `js/api.js`) se construye desde los datos, y los
   combos de histórico, tabla, popup del mapa y chat IA iteran `FUEL_NAMES`,
   que se deriva solo:
   ```js
   const FUEL_NAMES = Object.entries(FUEL_KEYS);
   ```
4. Si el campo es nuevo en la API, documentarlo en `docs/API.md`.
5. Si el nombre lleva tildes, comprobar `parsePrice()` con el formato que
   devuelve la API (`"1,234"` o `"1,234 €"`).

**Nada se rompe si el campo no existe en una estación**: `getFuelPrice()`
devuelve `null` y ese combustible simplemente no se pinta.

## Añadir un proveedor de IA

La lista de proveedores es `AI_PROVIDERS` en `js/ai-providers.js`; de ahí salen
el panel de chat, el selector de visibilidad de Config y los IDs del DOM.

1. **`AI_PROVIDERS`** (`js/ai-providers.js`): entrada con `key`, `endpoint`,
   `listModelsUrl`, `defaultModel`, `models` y el método
   `async send(apiKey, model, messages, signal)`. Si el proveedor no sigue el
   formato OpenAI, adaptar `send()` y el parseo de la respuesta
   (`aiModelReply()`).
2. **`AI_PROVIDER_LABELS`** (`js/ai-config.js`): nombre visible para Config y las pestañas.
3. **`AI_KEY_PREFIXES`** (opcional, `js/ai-providers.js`): prefijos válidos de la API key para avisar
   antes de enviarla (`gsk_`, `AIza`…). Sin entrada, se acepta cualquier clave.
4. **`AI_ENCRYPTED_KEYS`** (opcional, `js/ai-providers.js`): clave por defecto ofuscada. Solo si el
   proveedor se distribuye con clave propia.
5. **`index.html`** (dos bloques):
   - pestaña: `<button class="ia-provider-tab" data-iaprovider="x">Nombre</button>`
   - panel: `<div class="ia-provider-panel" data-iapanel="x">` con la estructura
     de los demás. Los IDs se construyen con `getProviderInputId(provider, prefijo)`
     (camelCase), así que **deben** ser `iaModelX`, `iaRefreshModelsX`,
     `iaStatusX`, `iaMessagesX`, `iaInputX`, `iaSendX`, más
     `<button class="ia-clear-btn" data-iaclear="x">`.
6. **Config → Pestañas**: `renderAiProviderVisibilityConfig()` recorre
   `AI_PROVIDERS`, así que el checkbox de visibilidad aparece solo.
7. **Modelos**: la lista `models` y el `<option>` del panel son la foto de
   hoy; verificar contra `<listModelsUrl>` antes de darla por buena (ver
   [`chat-ia-modelos.md`](./chat-ia-modelos.md)). El botón de refrescar
   (`iaRefreshModelsX`) actualiza el `<select>` desde la API.
8. Probar: la sección 15 de tests (`testAiChat()`) cubre el proveedor sin clave
   (LLM7.io) y el refresco de modelos. Añadir el caso nuevo en
   `docs/test/TEST_PLAN.md`.

## Añadir una tarjeta de Config

1. `index.html`, dentro del panel de Configuración:
   ```html
   <div class="config-card">
     <h3>🔧 Título</h3>
     <p class="config-desc">Una línea de qué hace.</p>
     …
   </div>
   ```
2. Si es interactiva, el listener va en el módulo del área (`main.js` para
   eventos de UI, `storage.js` para caché/logs, `ai-config.js` para la Config de
   IA y `ai-chat.js` para el chat). No se añaden handlers inline en el HTML.
3. Si guarda algo, seguir el patrón del área: `saveState()` + restauración en
   `loadState()` para `STATE`, o `dbPut('config', …)` si lo necesita el SW.
4. El nº de tarjetas está verificado por `scripts/check-docs.mjs`: al añadir
   una, actualizar la cifra en `docs/dev/storage-db.md`.

## Añadir un test

1. `docs/test/full_test.mjs` → nueva `async function testX(page)` con su
   cabecera `// ==== N. Nombre ====` y un `console.log('\n## Nombre')`.
2. Registrar el test con `log(categoria, descripcion, ok, detalle)`; el
   contador y el resumen salen solos.
3. Llamarla en `testHTTP()` (o `testFILE()` si solo aplica a `file://`) antes
   del `ctx.close()`.
4. `docs/test/TEST_PLAN.md`: sección nueva con los IDs (`N.1`, `N.2`…), fila en
   la tabla de "Resultados actuales" y **los dos totales** (HTTP y file://).
5. Actualizar los contadores donde aparecen: `README.md` (`npm test` dice
   "N tests (X HTTP + 7 file://)") y `docs/test/TEST_PLAN.md`. Que cuadren con
   la salida real de `node docs/test/full_test.mjs`.
6. Si el test valida documentación, usar `checkDocs(ROOT)` de
   `scripts/check-docs.mjs` en lugar de duplicar la lógica.
