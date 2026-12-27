# Trampas: errores que ya hemos cometido

Memoria de fallos. Cada una costó un commit o un bug en producción. El detalle
técnico está enlazado; aquí va lo que hay que recordar **antes** de tocar esa zona.

## Servicio Worker

- Si añades un `<script>` a `index.html`, `npm run bump` lo mete en `ASSETS`. Si además lo importa el SW, el script de sync **falla con error** si no está precacheado.
- Todo lo que el SW importa con `importScripts` tiene que estar en `ASSETS` o el SW arranca sin esas funciones (pasó con `js/ai-chat.js`).
- Detalle: [`build-assets.md`](./build-assets.md).

## Histórico

- `js/history.js` usa `historyRequest()`, que delega en `apiFetch()` si existe (para que la descarga quede en el log de la API) y hace un `fetch` simple en el SW. **No llames a `fetch` directamente para el histórico.**
- Las fechas del Ministerio son `dd-mm-aaaa`: ordena con `sortHistoryDates()`, nunca con `sort()`.
- La caché es **inmutable**: `hist_` no se reescribe; 🔄 solo reintenta huecos. Un `200` con lista vacía es `histfail_`, no un precio.
- Detalle: [`historico-cache.md`](./historico-cache.md).

## IndexedDB

- `dbGet`/`dbPut`/`dbDelete`/… exigen **`storeName` como primer argumento**. Llamarlo con una clave lanza `NotFoundError` y como las funciones resuelven en el `catch`, el fallo es **silencioso**: "Limpiar caché" no borraba nada y la fila borrada seguía en Config.
- `dbPut`/`dbDelete` resuelven en `tx.oncomplete`, no en `req.onsuccess`; si no, un `dbGet` inmediato lee el valor viejo.
- No borrar una caché caducada al leerla: es el único respaldo si la API del Ministerio falla (19/12/2026). Solo se borra a mano desde Config o al limpiar caché.
- Detalle: [`storage-db.md`](./storage-db.md).

## Persistencia tras F5

- `loadState()` restaura `STATE.selectedProv` **antes** de `setActiveTab()`, o el microtask de `saveState()` sobrescribe `localStorage` con `''`.
- Un ajuste de Config que solo viva en IndexedDB **se pierde** tras F5: pásalo también por `STATE` (caso del TTL de caché, que se reseteaba a 12).
- `STATE.booting` es la segunda barrera: `saveProvinceFilters()` no escribe hasta que `api.js` lo baja a `false`.
- Detalle: [`storage-db.md`](./storage-db.md).

## Logs

- `API_LOG_RING` y `PUSH_LOG_RING` son `const` de nivel superior en scripts clásicos: viven en el entorno léxico global, **no en `window`**. `window.API_LOG_RING` es `undefined` y el log no se restaura tras F5.
- Detalle: [`storage-db.md`](./storage-db.md) → "Log de actividad".

## Tabs

- `data-tab`, las clases CSS y `setActiveTab()` van en kebab-case y se cambian **los tres a la vez**. El test "Clase CSS + panel + botón activo en todas las vistas" detecta el mismatch.
- Detalle: [`arquitectura.md`](./arquitectura.md).

## Mapas y gráficas

- Nunca abrir un popup con el mapa oculto (`display:none` en `tab-table`): Leaflet lo mide a 0 y el fondo blanco recorta el texto.
- La gráfica del popup solo se dibuja con layout visible; `redrawPopupCharts()` la repinta al volver al tab.
- Para saber si hay popup abierto, `map._popup.isOpen()`, no `map._popup` (Leaflet no lo pone a `null` al cerrar).
- No llamar a `m.openPopup()` si el popup ya está abierto: Leaflet ejecuta `_prepareOpen()` → `update()` → `_updateContent()`, reemplaza el HTML desde `_content` y no dispara `popupopen`, por lo que el histórico se queda en «Cargando...». Usar `openMarkerPopup(m)` (`js/map.js`).
- Detalle: [`arquitectura.md`](./arquitectura.md).

## `main.js`

- **CRÍTICO**: el `DOMContentLoaded` de `main.js` debe cerrar con `});` al final. Si falta, la página entera falla al cargar y ningún test de UI llega a cubrirlo.

## Tests

- Ubicación: `docs/test/full_test.mjs` (Playwright headless) con **servidor HTTP inline**: no requiere procesos externos. Plan y contadores en `docs/test/TEST_PLAN.md`; hay un test específico de persistencia tras F5 (selecciona provincia, recarga y verifica).
- Secciones: 1-12 UI, 13 claves IA (manual), 14 push (14.1-14.10), 15 chat IA, 16 ring logs, 17 build (`ASSETS`/`APP_VERSION`/`?v=` de los iconos), 18 comparador de litros, 19 histórico inmutable/purga/ficha de caché.
- Los tests de IA **mockean `window.fetch` con `page.evaluate`**, no con `page.route`: la página tiene Service Worker y las peticiones que este intercepta nunca pasan por el interception de Playwright.
- El antiguo script de validación de tests se **eliminó**: era legado, usaba los `data-tab` en camelCase (`tabMap`) de antes del kebab-case y daba falsos fallos. `docs/test/server.js` es solo el servidor para depuración manual; la suite levanta el suyo.
- `offline.html` es **autocontenido a propósito**: es el fallback de caché del SW y debe pintarse aunque `css/styles.css` no esté disponible. No enlaza la hoja de la app; si se unifica su botón, hacerlo con un CSS propio pequeño y añadirlo a `ASSETS`, nunca cargando `styles.css` (su `body` con `overflow: hidden` rompe el layout).
- La suite usa un **fixture local de emergencia** si la API devuelve 503/CORS: un wrapper de `window.fetch` intenta siempre la petición real y solo cae al fixture cuando falla. Con la API sana se usan datos reales.
