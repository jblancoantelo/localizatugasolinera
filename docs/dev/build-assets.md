# Build, assets y `APP_VERSION`

Cómo se versiona la app y cómo entra cada asset en el precaché del Service Worker.

## Actualización de assets y `APP_VERSION`

- `sw.js` tiene una constante `APP_VERSION` (entero) y `BUILD_TIME` (`aaaammdd-hhmmss`), incrementada por `scripts/bump-version.mjs`
- El bloque `// assets:start … // assets:end` con `ASSETS` **está generado**: no editarlo a mano. `scripts/sync-sw-assets.mjs` lo reconstruye con lo que referencian `index.html` y `manifest.json` (los `src`/`href` del HTML y el `"src"` del JSON de los iconos), más **todos** los ficheros de `icons/brands/` (svg/png/jpg/webp; las notas Markdown de `SOURCES.md` quedan fuera) y `CHANGELOG.md`, y falla si algún `importScripts` del SW no queda precacheado
- El script se ejecuta **manualmente** antes de cada commit (ver workflow obligatorio) y `npm run bump` lo hace antes de subir la versión. La CI (`.github/workflows/ci.yml`) pasa `sync-sw-assets.mjs --check` en cada push y PR: si `ASSETS` no cuadra con `index.html`/`manifest.json`, falla
- Motivo: `navigator.serviceWorker.ready.then(r => r.update())` solo detecta cambios en `sw.js`; si no se incrementa la versión, los nuevos assets no se descargan
- **`?v=` en los iconos del manifest**: `manifest.json` lleva `icons/…png?v=<APP_VERSION>` para que Chrome (sobre todo Android, que reutiliza el icono cacheado por URL) descargue la imagen fresca en cada release. El query **no** entra en `ASSETS` (el sync lo recorta con `split('?')`): el SW precachea el fichero sin query y el fetch con query salta la caché del SW e irá directo a la red. El test "Build > Los iconos del manifest llevan la `?v=`…" falla si no cuadra con `APP_VERSION`
- El botón "Buscar actualizaciones" en Config usa `checkForUpdate()` (`js/update.js`): compara `version.json` (`version` + `buildTime`) con la versión instalada y llama a `reg.update()`. La versión se muestra con `versionLabel()`/`formatBuildTime()` (`#appCurrentVersion`)
- **Actualización manual (modo `prompt`)**: `install` del SW ya **no** hace `skipWaiting()`; el SW nuevo se queda en `waiting`. Al detectarlo (`onServiceWorkerRegistered()` / `updatefound` + `statechange`) aparece `#updateBanner`; al pulsar «Descargar la nueva versión», `downloadUpdate()` envía `SKIP_WAITING`, el SW se activa con `clients.claim()` y `controllerchange` en `js/update.js` hace un único `location.reload()`. En la primera instalación (`_updateHadController` era `false`) no se recarga
- **`version.json` no se precachea**: lo escribe `scripts/bump-version.mjs` junto a `APP_VERSION`/`BUILD_TIME`; el SW lo sirve network-first (`fetch` con fallback a caché) y la página lo pide con `cache: 'no-store'`. El test "Build > version.json coincide…" falla si no cuadra
- **Changelog en la app**: `js/changelog.js` descarga `CHANGELOG.md` (precacheado en `ASSETS`), lo parsea con `parseChangelog()`/`parseInlineMarkdown()` (ignora bloques de código y reconoce la versión entera `Versión **N**`) y lo pinta con `escapeHtml()`. `changesForVersion()` elige la entrada de la versión actual para el desplegable de Config; `#changelogModal` muestra el historial completo con foco atrapado, Escape y retorno de foco
- **`manifest.json` network-first en el SW**: al ser precacheado, Android lo relee con la configuración vieja al reinstalar (orientation…). El SW hace `fetch` → guarda en caché → en caída sirve la cacheada

## Precaché del SW

- **Precaché del SW**: generado por script desde `index.html` + `manifest.json` + `icons/brands/`, con los 4 iconos (192/512, PNG y SVG)
- Todo lo que el SW importa con `importScripts` tiene que estar en `ASSETS` o el SW arranca sin esas funciones (pasó con `js/ai-chat.js`).
- Si añades un `<script>` a `index.html`, `npm run bump` lo mete en `ASSETS`. Si además lo importa el SW, el script de sync **falla con error** si no está precacheado.

## `check-syntax.mjs`

Compila cada fichero de `js/`, `sw.js`, el Worker y los scripts; los que usan
sintaxis de módulo se validan con `node --check` sobre una copia temporal.
También valida los `<script>` **inline** de `index.html` (donde se registra el
SW), que ningún test alcanza.

## `check-docs.mjs` — red anti-deriva de la documentación

`npm run check-docs` (y el test "Build > La documentación sigue sincronizada…"
de la sección 17) valida que `AGENTS.md` y `docs/dev/*.md` no mienten:

- **Símbolos**: toda constante en mayúsculas, función y clave `gasolineras_*`
  citada en backticks existe en el código. Las excepciones deliberadas
  (anti-ejemplos, cosas eliminadas) van en `ALLOWED_SYMBOLS`.
- **Rutas**: los ficheros citados existen (se resuelven desde la raíz, desde el
  propio doc o por nombre). Los directorios acaban en `/`.
- **Enlaces**: los enlaces relativos entre documentos no están rotos.
- **Comandos**: los scripts de `npm` citados existen en `package.json`.
- **Cifras**: los valores volátiles (días de histórico, TTL del catálogo de
  modelos, tamaño de los rings, tarjetas de Config, paneles de IA, iconos del
  manifest, vistas del mapa, peticiones en paralelo, mensajes por proveedor) se
  leen del código y se exigen literalmente en el documento que los declara.

Al cambiar una de esas cifras en el código, el test falla hasta que se
actualiza el documento. Es la diferencia entre documentación y documentación
que sigue siendo cierta.
