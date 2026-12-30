# AGENTS.md

Guía operativa para agentes en **Localiza tu Gasolinera**. Aquí solo lo que hay
que saber **siempre**; el detalle de cada área vive en `docs/dev/` y se lee
**antes** de tocarla (índice más abajo).

## Workflow obligatorio

1. **Antes de commit, incrementar APP_VERSION** (solo si cambian `index.html`, `manifest.json`, `sw.js` o un asset de `css/`, `js/` o `icons/`; un commit de **solo documentación** no toca la versión, porque forzaría una actualización del SW en todos los clientes sin motivo):
   ```powershell
   node scripts/bump-version.mjs
   ```
   Regenera `ASSETS` de `sw.js` desde `index.html`/`manifest.json` (más `CHANGELOG.md` y todos los ficheros de `icons/brands/`), sube `APP_VERSION` + `BUILD_TIME`, actualiza `version.json` y añade `?v=` a los iconos del manifest. Sin esto el SW no detecta el cambio, los usuarios se quedan con los assets viejos y Android con el icono cacheado por URL. Solo assets: `node scripts/sync-sw-assets.mjs` (`--check` verifica sin escribir y sale con 1 si no cuadra). El test "Build > ASSETS de sw.js cubre…" falla si se desincroniza.

2. **Comprobar sintaxis** de todo el JS (rápido, sin navegador):
   ```powershell
   node check-syntax.mjs
   ```
   Cubre `js/`, `sw.js`, el Worker, los scripts y los `<script>` **inline** de `index.html` (que ningún test alcanza).

3. **Tests completos** tras cualquier cambio; si fallan, no continuar:
   ```powershell
   Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
   node docs/test/full_test.mjs
   ```

4. **Actualizar la documentación antes de subir a main** (regla del usuario, 12/10/2026):
   - Toda funcionalidad o cambio visible debe quedar reflejado en la documentación **antes** de commitear/entregar con PR contra `main`.
   - Revisar siempre: `README.md`, `CHANGELOG.md` (en la raíz; entrada nueva por release con el formato de su cabecera: tabla, secciones `Añadido`/`Cambiado`/`Corregido` si aplican, `Por qué hacía falta`, `Qué se hizo` y versión final; absorbe el antiguo `docs/mejoras-petrol.md`), `docs/test/TEST_PLAN.md` (contadores y secciones de tests) y `AGENTS.md` (convenios nuevos o cambiados). El roadmap de ideas futuras vive en `docs/ROADMAP.md` (el README ya no lo contiene): si el cambio añade o descarta una idea, actualízalo allí.
   - Si el cambio toca un área con documento propio, actualiza también su `docs/dev/<área>.md` (ver el índice): es donde vive el detalle que no cabe aquí.
   - Si el cambio toca la API del Ministerio o el push, actualizar también `docs/API.md` y `docs/PUSH_NOTIFICATIONS.md`.
   - Los **contadores de tests** (README `npm test` dice "N tests (X HTTP + 7 file://)", TEST_PLAN y el changelog) deben cuadrar con la salida real de `node docs/test/full_test.mjs`.
   - Un commit que cambie comportamiento **sin** tocar la documentación se considera incompleto y se pregunta antes de subir.

5. **Dónde commitear** (regla del usuario, 04/10/2026):
   - **Fixes y cambios pequeños**: se trabaja y se commitea **directo en `main`**, sin rama. Es el caso por defecto.
   - **Cambios grandes** (refactors, varios ficheros de los que dependen otros, features): se trabaja en una rama corta (`chatIA`, `cache-fix`, …), se sube y se entregan **con una PR contra `main`** para que se revisen antes de integrar.
   - **Nunca integrar una rama en `main` por la vía rápida** (`git merge --ff-only` + `git push origin main`) sin que el usuario haya revisado antes la PR. Ese atajo solo con petición expresa suya.
   - En este entorno **no hay `gh` instalado**, así que la PR la abre el usuario desde la web de GitHub: hay que dejar la rama subida y darle el enlace `compare`.
   ```powershell
   # fix pequeño → en main
   git add -A
   git commit -m "mensaje descriptivo"
   git push origin main

   # cambio grande → rama + PR
   git checkout -b nombre-rama     # si no existe
   git add -A
   git commit -m "mensaje descriptivo"
   git push -u origin nombre-rama
   ```
   - Preguntar al usuario antes de hacer commit. El mensaje debe ser **descriptivo** (nunca "fix", "update" o similar genérico). Ejemplo: `"Añade lupa para toggle del filtro de búsqueda y mejora responsive mobile"`.
   - Si duda de si el cambio es grande o pequeño, preguntar antes de elegir una u otra vía.

## Reglas de oro

Romper cualquiera de estas ya ha costado un commit o un bug en producción.

- **Licencia**: `AGPL-3.0-only` en `LICENSE` y en `package.json`. Cabecera SPDX en todo fichero fuente nuevo (JS, CSS, HTML, SW, scripts, tests); en HTML va **después** del `<!DOCTYPE html>` o se activa el modo quirks. No cambiar licencia ni titular sin actualizar `LICENSE`, `NOTICE`, `README.md`, `docs/legal/` y las cabeceras.
- **CLA**: ninguna PR externa se fusiona sin firma en `docs/legal/CLA-firmas.json` (`npm run check-cla -- --list`). El workflow `cla.yml` usa `pull_request_target`: no se le puede añadir un `actions/checkout` del código de la PR.
- **Tabs**: `data-tab`, las clases CSS y `setActiveTab()` van en kebab-case y se cambian **los tres a la vez**.
- **Estado**: `loadState()` restaura `STATE.selectedProv` **antes** de `setActiveTab()`, y todo lo que se guarda en `saveState()` tiene su restauración.
- **IndexedDB**: `storeName` **siempre** como primer argumento de `dbGet`/`dbPut`/`dbDelete`/…. La conexión la gestiona `openDB()` (promesa cacheada en `_dbPromise`): no abrir ni cerrar conexiones a mano en cada operación.
- **Service Worker**: todo lo que importa con `importScripts` debe estar en `ASSETS`.
- **Histórico**: nunca `fetch` directo → `historyRequest()`; fechas `dd-mm-aaaa` → `sortHistoryDates()`, nunca `sort()`; la caché `hist_` es inmutable.
- **IA**: los modelos caducan; verifica contra `/models` antes de tocar la lista.
- **HTML generado**: cualquier dato externo (API del Ministerio, localStorage, mensaje de error de un proveedor o del proxy) entra en `innerHTML` **solo** a través de `escapeHtml()` (`js/helpers.js`). `cmpEsc()`, `cacheEscapeHtml()` y `escapeAiHtml()` delegan en ella: no añadir copias nuevas.
- **Repintado**: el buscador va con `debounce(…, 200)` y las gráficas solo se repintan cuando cambia el punto señalado (`chartHoverKey()`); no volver a llamar a `render()` en cada `input` ni a redibujar en cada `mousemove`. Hay un **renderer único** (`renderPriceChart()`): `drawPriceChart()` y `drawPopupPriceChart()` solo cambian el modo `compact`. Los marcadores tampoco se recrean: `updateMarkers()` reutiliza las capas por `IDEESS` y solo actualiza posición, estilo y popup.
- **HTML generado**: usa clases de `css/styles.css`, no estilos de presentación en línea. Solo se admite `style` para valores dinámicos que no caben en una clase (por ejemplo el ancho de la barra de caché).
- **Logos de marca**: los elige `brandLogoSlug()`/`brandBadgeHtml()` (`js/brand-logos.js`) a partir del rótulo; nunca se construye una ruta de imagen con datos de la API. Toda marca nueva necesita su fichero en `icons/brands/` y su fila en `icons/brands/SOURCES.md` (fuente y licencia); `sync-sw-assets.mjs` mete `icons/brands/` en `ASSETS` automáticamente. Las marcas sin logo caen a `fuelPumpSvg()`. El aviso legal visible de Config (`.config-legal` en `index.html`) debe mantenerse: marcas registradas de sus titulares, uso informativo, sin afiliación, la AGPLv3 no cubre los logos, enlace a `icons/brands/SOURCES.md` y vía de retirada.
- **Accesibilidad**: botones de solo icono con `aria-label` (y `aria-pressed`/`aria-expanded` sincronizados), filas de tabla con `tabindex="0"` que abren el detalle con Enter o espacio, modales que reciben el foco al abrir, atrapan Tab y lo devuelven al cerrar, y gráficas con `touchstart`/`touchmove` además del ratón. Los errores de usuario van a `#infoText`, nunca a `alert()`.

## Índice de documentación

| Si vas a tocar… | Lee |
|---|---|
| chat IA, claves, proxy NVIDIA, contexto, Markdown | [`docs/dev/chat-ia.md`](./docs/dev/chat-ia.md) |
| catálogo de modelos de IA (volátil) | [`docs/dev/chat-ia-modelos.md`](./docs/dev/chat-ia-modelos.md) |
| histórico, `hist_`/`histfail_`/`histmeta_`, purga, gráficas | [`docs/dev/historico-cache.md`](./docs/dev/historico-cache.md) |
| IndexedDB, localStorage, logs, tarjetas de Config, F5 | [`docs/dev/storage-db.md`](./docs/dev/storage-db.md) |
| tabs, toolbar, mapa, gráficas canvas, tabla, comparador | [`docs/dev/arquitectura.md`](./docs/dev/arquitectura.md) |
| `sw.js`, `ASSETS`, `APP_VERSION`, manifest, precaché | [`docs/dev/build-assets.md`](./docs/dev/build-assets.md) |
| "esto ya se intentó y falló" | [`docs/dev/trampas.md`](./docs/dev/trampas.md) |
| licencia, CLA, cabeceras SPDX | [`docs/dev/licencia-cla.md`](./docs/dev/licencia-cla.md) |
| añadir un combustible, un proveedor de IA, una tarjeta de Config o un test | [`docs/dev/playbooks.md`](./docs/dev/playbooks.md) |
| push: flujos, config, VAPID, log, checklist, problemas | [`docs/PUSH_NOTIFICATIONS.md`](./docs/PUSH_NOTIFICATIONS.md) |
| logos de marca, fuentes y licencias | [`icons/brands/SOURCES.md`](./icons/brands/SOURCES.md) |
| API del Ministerio (endpoints, campos, errores) | [`docs/API.md`](./docs/API.md) |
| tests: secciones y contadores | [`docs/test/TEST_PLAN.md`](./docs/test/TEST_PLAN.md) |
| ideas futuras y descartadas | [`docs/ROADMAP.md`](./docs/ROADMAP.md) |
| por qué se descartó la app Android (PWA frente a TWA y nativo) | [`docs/dev/decision-android.md`](./docs/dev/decision-android.md) |
| visión general, funcionalidades y stack | [`README.md`](./README.md) |
| por qué de cada cambio | [`CHANGELOG.md`](./CHANGELOG.md) |

Si cambias comportamiento en un área, actualiza **su** documento además de
`README.md`, `CHANGELOG.md` y `docs/test/TEST_PLAN.md`.

## Módulos compartidos cliente ↔ Service Worker

`sw.js` corre en su propio contexto y solo tiene lo que importa con
`importScripts('js/state.js', 'js/helpers.js', 'js/db.js', 'js/history.js')`.
Cualquier función que necesiten los dos tiene que vivir en uno de esos ficheros
(los gráficos no, porque el SW no dibuja).

| Módulo | Qué comparte | Consumidores |
|--------|--------------|-------------|
| `js/state.js` | `STATE`, `FUEL_KEYS`, `FUEL_GROUPS`, `FUEL_NAMES`, `HISTORY_DAYS_*` | página, SW |
| `js/helpers.js` | `parsePrice()`, `getFuelPrice()`, `comparePrices()`, `formatLogTime()` | página, SW |
| `js/db.js` | IndexedDB (`cache`, `favorites`, `config`) | página, SW |
| `js/history.js` | Fechas `dd-mm-aaaa`, descarga con caché, serie por estación | modal, popup, chat IA, SW |

## Comandos

```powershell
npm test                      # suite completa (= node docs/test/full_test.mjs)
node check-syntax.mjs         # sintaxis de todo el JS + <script> inline del HTML
npm run bump                  # sync de ASSETS + APP_VERSION + BUILD_TIME
npm run sync-assets           # solo ASSETS
npm run check-assets          # verifica ASSETS sin escribir
npm run check-cla -- --list   # lista las firmas del CLA
npm run check-docs            # docs vs código (símbolos, rutas, enlaces, cifras)
```

La CI (`.github/workflows/ci.yml`) corre `check-syntax.mjs`, `check-assets` y `check-docs` en cada push a `main` y en cada PR. La suite completa no va en CI porque necesita Playwright y red contra la API del Ministerio.

Servidor manual para depurar en el navegador:

```powershell
node -e "const h=require('http'),fs=require('fs');h.createServer((q,r)=>{let p=q.url=='/'?'index.html':q.url.slice(1);fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end('')}else{r.writeHead(200,{'Content-Type':{'html':'text/html','css':'text/css','js':'application/javascript'}[p.split('.').pop()]||'text/plain'});r.end(d)}})}).listen(8080)"
```

## Archivos clave

| Archivo | Propósito |
|---------|-----------|
| `index.html` | Toolbar + content + tabs + bottom sheet |
| `css/styles.css` | Hoja única de estilos responsive |
| `js/state.js` | STATE global + definiciones combustibles |
| `js/helpers.js` | Funciones auxiliares (precios, distancia, descuentos, `comparePrices()`, `formatLogTime()`) |
| `js/db.js` | IndexedDB compartido (cliente + SW): cache, favoritos, config |
| `js/storage.js` | localStorage (estado/filtros) + `createRingLog()` + tabs caché + logs + initLogTabs + ficha de caché (`renderProvinceCacheInfo`) y `populateHistoryDaysSelect()` |
| `js/history.js` | Histórico compartido (página + chat IA + SW): fechas, caché inmutable `hist_`, huecos `histfail_`, ficha `histmeta_`, `pruneHistoryCache()`, `fetchHistoryByProvinceId()`, `getStationHistory()` |
| `js/brand-logos.js` | Logos locales de marca: `BRAND_LOGOS`, `BRAND_ALIASES`, `brandLogoSlug()`, `brandBadgeDims()`, `brandBadgeHtml()`, `detailBrandHtml()` |
| `js/api.js` | Fetch datos, `apiFetch()` con log y aviso de API caída, `fetchProvinceData({force,keepFilters,fitBounds})`, `refreshCurrentData()` (🔄), borrados de caché, `tryAutoRestoreProvince()` |
| `js/map.js` | Inicialización mapa Leaflet, marcadores, popups, chart popup con tooltip |
| `js/live-gps.js` | Seguimiento GPS en tiempo real (botón con punto azul): `watchPosition()`, marcador propio con flecha de rumbo (brújula o deducido del desplazamiento) y precisión, capas `STATE.liveGps*`; separado de `locateUser()`/`STATE.userLat` |
| `js/controls.js` | `render()`, `setActiveTab()`, filtros, `toggleFavorite()` |
| `js/table.js` | `doSort()`, `showDetail()`, `loadHistory()`, helpers combustibles |
| `js/chart-core.js` | Primitivas de gráfica compartidas por las dos vistas (canvas, escala, ejes, tooltip) |
| `js/chart-engine.js` | Gráfica histórica del detail panel con las primitivas de `chart-core.js` |
| `js/ai-providers.js` | Proveedores (`AI_PROVIDERS`), claves cifradas, proxy NVIDIA, errores HTTP y catálogo de modelos |
| `js/ai-config.js` | Config → IA (claves, proxy, prompts), pestañas visibles e `initAiChat()` |
| `js/ai-context.js` | Contexto automático, favoritos e histórico para la IA |
| `js/ai-markdown.js` | Renderizador Markdown del chat (`escapeAiHtml()`, `inlineAiMd()`, `renderAiMarkdown()`) |
| `js/ai-chat.js` | Historial por proveedor, envío/cancelación, edición, mensajes y `updateAiStatus()` |
| `js/main.js` | Event listeners, restauración de estado, push notifications |
| `js/push-notifications.js` | Gestión suscripción Web Push (subscribe/unsubscribe) + `PUSH_LOG_RING` + logPushEvent |
| `js/compare.js` | Comparador de precios por litros: modal de favoritas, resolución de datos por provincia y cálculo de totales |
| `js/update.js` | Registro del SW, aviso de versión nueva, `checkForUpdate()`, `downloadUpdate()`, `version.json` y recarga tras aceptar |
| `js/changelog.js` | Parser del `CHANGELOG.md`, cambios de la versión actual y modal del historial completo |
| `version.json` | Versión y fecha de compilación publicadas (generado por `scripts/bump-version.mjs`, nunca precacheado) |
| `sw.js` | Service Worker (caché, periodicsync, checkPrices, notificationclick) + sendPushLog() + `APP_VERSION`/`ASSETS` |
| `scripts/bump-version.mjs` | Regenera `ASSETS`, incrementa `APP_VERSION` + `BUILD_TIME`, escribe `version.json` y versiona los iconos del manifest |
| `scripts/sync-sw-assets.mjs` | Genera el bloque `ASSETS` de `sw.js` desde `index.html` + `manifest.json` |
| `check-syntax.mjs` | Comprueba la sintaxis de todo el JS del repo y del `<script>` inline del HTML |
| `scripts/check-docs.mjs` | Detecta deriva doc↔código: símbolos, rutas, enlaces, comandos y cifras |
| `workers/nvidia-proxy.js` | Cloudflare Worker del proxy de NVIDIA (CORS + secreto `NVIDIA_API_KEY`) |
| `workers/wrangler.toml` | Nombre del Worker, entrypoint y `ALLOWED_ORIGIN` opcional |
