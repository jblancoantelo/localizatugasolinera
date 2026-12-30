# Changelog

Todos los cambios relevantes de **Localiza tu Gasolinera**. Hay una entrada por cada release integrada en `main`, ordenadas de la más reciente a la más antigua.

Cada entrada tiene un **título descriptivo** y sigue este formato:

```md
## [YYYY-MM-DD] — Título descriptivo del cambio

| Cambio | Detalle |
|--------|---------|
| `ruta/fichero` | Qué se cambió y con qué detalle técnico |

### Añadido

- Lo nuevo que se incorpora (si aplica).

### Cambiado

- Lo que se modifica o reorganiza (si aplica).

### Corregido

- Lo que se arregla (si aplica).

### Por qué hacía falta

- El problema o la necesidad que motivó el cambio.

### Qué se hizo

- Qué se decidió, cómo se resolvió y qué se debe saber.

- Versión **N**.
```

Las secciones `Añadido`/`Cambiado`/`Corregido` son las de siempre (solo las que apliquen) y se mantienen junto a la tabla y a `Por qué hacía falta` y `Qué se hizo`. La versión es el `APP_VERSION` de `sw.js`. Todas las entradas del documento siguen este formato unificado; las anteriores a la numeración `APP_VERSION` (introducida en la versión 2) figuran como versión 1. Este documento absorbe el antiguo `docs/mejoras-petrol.md`: ya no hay dos historiales que mantener en paralelo.

## [2026-12-31] — Aprovecha todo el ancho de la fila de filtros en móvil

| Cambio | Detalle |
|--------|---------|
| `css/styles.css` | En ≤480 px el tope de ancho de `#fuelFilter`, `#provFilter` y `#locFilter` sube de 110 a 130 px para que `calc((100vw - 120px) / 3)` no deje hueco tras los desplegables en pantallas de 480 px |
| `sw.js`, `manifest.json`, `version.json` | `APP_VERSION` 108 → 109, `BUILD_TIME` y `?v=109` en los iconos |
| `docs/dev/arquitectura.md` | Tope de 130 px documentado |

### Cambiado

- Los desplegables de combustible, provincia y localidad ocupan todo el hueco de su grupo en móvil, también a 480 px, donde antes el tope de 110 px dejaba espacio visible a la derecha de cada uno.

### Por qué hacía falta

- El espacio extra no era ningún separador: `.filter-sep` solo existe en el grupo Mapa y se oculta en móvil; era el tope de 110 px el que dejaba el desplegable más corto que su grupo.

### Qué se hizo

- Se sube el tope a 130 px manteniendo la fórmula `calc((100vw - 120px) / 3)`, así el desplegable rellena su grupo sin cambiar la fila en 360–480 px.

- Versión **109**.

## [2026-12-31] — Más ancho para los filtros en móvil sin romper la fila

| Cambio | Detalle |
|--------|---------|
| `css/styles.css` | En ≤480 px los tres filtros usan `width: calc((100vw - 120px) / 3)` con tope de 110 px en lugar de 65 px fijos; en ≤768 px se mantiene el máximo de 85 px |
| `sw.js`, `manifest.json`, `version.json` | `APP_VERSION` 107 → 108, `BUILD_TIME` y `?v=108` en los iconos |
| `docs/dev/arquitectura.md` | Documentada la fórmula de ancho de los filtros en móvil |

### Cambiado

- Los filtros de **combustible, provincia y localidad** se ven más anchos en móvil (unos 90 px en un móvil de 390 px en vez de 65 px) y reparten el espacio disponible de la fila sin saltar de línea.

### Por qué hacía falta

- El ancho fijo de 65 px en ≤480 px dejaba los desplegables demasiado recortados aunque sobraba sitio en la fila.

### Qué se hizo

- El ancho se calcula con `calc((100vw - 120px) / 3)`, descontando iconos, huecos, paddings y bordes, con tope de 110 px; se comprobó con Playwright de 360 a 768 px con nombres largos que los tres siguen en la misma fila.

- Versión **108**.

## [2026-12-31] — Los filtros de combustible, provincia y localidad caben en una fila

| Cambio | Detalle |
|--------|---------|
| `index.html` | Se quitan los `style="max-width:…"` en línea de `#fuelFilter`, `#provFilter` y `#locFilter`; sus anchos pasan a `css/styles.css` para que las media queries puedan reducirlos |
| `css/styles.css` | `#fuelFilter` limitado a 110 px y `#provFilter`/`#locFilter` a 80 px en escritorio; en ≤768 px los tres bajan a 85 px y en ≤480 px a 65 px |
| `sw.js`, `manifest.json`, `version.json` | `APP_VERSION` 106 → 107, `BUILD_TIME` y `?v=107` en los iconos |
| `docs/dev/arquitectura.md`, `README.md` | Documentado el reparto en una fila de los tres filtros en móvil |

### Cambiado

- En pantallas estrechas (móvil vertical) los filtros de **combustible, provincia y localidad** quedan juntos en una misma fila, y el grupo **Mapa** pasa a la siguiente.

### Por qué hacía falta

- Los `max-width` en línea de esos tres `<select>` pisaban las media queries de móvil, así que no se encogían y el filtro de localidad caía a una tercera fila junto al mapa, desperdiciando espacio vertical.

### Qué se hizo

- Los anchos viven solo en `css/styles.css` con selectores por ID y valores específicos en cada breakpoint (110/80/80 px en escritorio, 85 px en ≤768 y 65 px en ≤480); el resultado se comprobó con Playwright a 360–1440 px con nombres largos de combustible, provincia y localidad.

- Versión **107**.

## [2026-12-28] — Seguimiento GPS en tiempo real en el mapa

| Cambio | Detalle |
|--------|---------|
| `js/live-gps.js` | Nuevo módulo: `toggleLiveGps()`, `liveGpsStart()`, `liveGpsStop()` y `liveGpsOnPosition()` con `navigator.geolocation.watchPosition()` en alta precisión; marcador propio (flecha de rumbo el doble de grande con halo azul pulsante detrás, sin punto sólido), círculo de precisión y botón flotante `#liveGpsRecenter` (🎯); `liveGpsBearingDeg()`/`liveGpsDistanceM()` deducen el rumbo del desplazamiento (≥ 2 m) cuando el dispositivo no da `heading`, y el giro de la flecha se aplica en el DOM para conservar la transición CSS |
| `index.html`, `js/state.js`, `js/main.js` | Botón `#liveGpsBtn` con el punto azul (`.gps-btn-dot`, doble círculo estático y algo más pequeño) en el grupo de acciones de la toolbar, junto a 📍 pero independiente; campos `liveGpsActive`, `liveGpsFollowing`, `liveGpsMarker` y `liveGpsAccuracy` en `STATE`; `initLiveGps()` al arrancar; el grupo Provincia pasa de 📍 a 🏞️ para no repetir el icono de geolocalización; el grupo Marca se mueve justo a la derecha del grupo de acciones (tras el GPS) |
| `js/controls.js` | `liveGpsOnTabChange()` al volver a una pestaña con mapa visible para reencuadrar si el seguimiento está activo y centrando |
| `css/styles.css` | Estilos `.gps-marker`, `.gps-pulse`, `.gps-arrow`, `.gps-btn-dot` y `.gps-recenter-btn`; `.gps-arrow` es el doble de grande (24 px de alto, caja 72×72), queda centrada en el halo y lleva `transition: transform .25s linear` (respeta `prefers-reduced-motion`); `.gps-pulse` es un halo azul pulsante detrás de la flecha que mantiene su pulso también con `prefers-reduced-motion` (habitual en móvil); `.gps-btn-dot` es un punto azul estático con doble círculo, más pequeño (0.85 em); `#liveGpsBtn` más grande que el resto de iconos (1.25 rem en escritorio, 1.35 rem en móvil); la caja de km `#maxDistance` se coloca justo a la derecha del 📍 y el GPS a la derecha de la caja |
| `docs/test/full_test.mjs` | 6 tests nuevos de GPS (sección 26 del plan) más `#liveGpsBtn` y `#liveGpsRecenter` en la comprobación de `aria-label` |
| `sw.js`, `manifest.json` | `APP_VERSION` 97 → 106, `BUILD_TIME` y `?v=106` en los iconos; `js/live-gps.js` entra en `ASSETS` |

### Añadido

- Botón con el **punto azul** (estático, doble círculo y algo más pequeño) para **posicionarse en el mapa y seguir la posición en tiempo real** con GPS: en el mapa se muestra una flecha (triángulo) grande, el doble que antes, con un halo azul pulsante detrás que gira indicando la dirección de avance —con el rumbo del dispositivo o, si no lo da, deducido del desplazamiento entre posiciones— y un círculo con el radio de precisión. El marcador no lleva punto sólido debajo de la flecha.
- Al activarlo el mapa centra la posición; si el usuario arrastra el mapa deja de centrar (el punto sigue actualizándose) y aparece el botón flotante 🎯 (o se pulsa el propio punto) para reanudar el seguimiento. Pulsar de nuevo el botón lo detiene y retira las capas.
- El grupo **Provincia** de la toolbar deja de usar 📍 (que se confundía con el botón de geolocalización) y pasa a 🏞️. El filtro **Marca** se coloca justo a la derecha del grupo de acciones (a la derecha del GPS).
- El watch se corta al ocultar la pestaña y se reanuda al volver; no se persiste en localStorage. Sin geolocalización o con permiso denegado avisa en `#infoText` sin `alert()`.

### Por qué hacía falta

- La ubicación existente (`locateUser()` con `getCurrentPosition()`) es puntual y está ligada a filtrar/ordenar gasolineras cercanas por distancia; no permitía verse ni seguirse en tiempo real en el mapa.
- Se quería una función aparte que no toque `STATE.userLat`/`STATE.userLng`, el marcador de «Tu ubicación» ni el render de estaciones.

### Qué se hizo

- `js/live-gps.js` mantiene su propio estado y capas (`STATE.liveGpsMarker`, `STATE.liveGpsAccuracy`), reutiliza el marcador y el círculo con `setLatLng()`/`setRadius()` en cada posición y no llama a `render()`. Así el filtro de cercanas y el marcador de `locateUser()` quedan intactos y pueden convivir con el seguimiento.
- Seguimiento «centrar hasta que arrastre»: `dragstart` en el mapa pausa el centrado; `liveGpsRecenter()` lo reanuda. `liveGpsCenter()` no mueve el mapa si está oculto (guarda `_pendingLiveGpsCenter` y `liveGpsOnTabChange()` lo aplica al mostrar `tab-map`/`tab-both`).
- El botón se agranda (1.25 rem en escritorio, 1.35 rem en móvil), muestra el punto azul pequeño con doble círculo y la toolbar queda ordenada como 📍, caja de km y GPS, con la caja de km justo al lado del 📍 desde el que se mide la distancia máxima; el grupo Marca pasa a ir inmediatamente después del grupo del GPS.
- Verificación: `node check-syntax.mjs`, `node scripts/bump-version.mjs` (`APP_VERSION` 97 → 106), suite completa (322 tests) y `node scripts/check-docs.mjs`.

- Versión **106**.

## [2026-12-27] — El popup del mapa ya no se queda en «Cargando histórico…»

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | Nuevo `openMarkerPopup(m)`: si el popup ya está abierto no llama a `openPopup()` (evita que Leaflet ejecute `_prepareOpen()` → `update()` → `_updateContent()` y recree el HTML sin disparar `popupopen`) y restaura su estado; `updateMarkers()` lo usa al reabrir el popup seleccionado |
| `js/controls.js`, `js/main.js` | Las aperturas de popup del callback del marcador, de las filas/teclado y de `setActiveTab()` pasan por `openMarkerPopup()` |
| `docs/dev/arquitectura.md`, `docs/dev/trampas.md` | Documentado el comportamiento de `openPopup()` sobre un popup abierto y la regla de usar `openMarkerPopup()` |
| `sw.js`, `manifest.json` | `APP_VERSION` 96 → 97, `BUILD_TIME` y `?v=97` en los iconos |

### Corregido

- Al pulsar un marcador del mapa con la pestaña Histórico recordada, el popup se recreaba con «Cargando histórico...» y la descarga nunca llegaba a lanzarse; el indicador se quedaba visible indefinidamente en lugar de mostrar la gráfica.
- El mismo efecto podía aparecer al reabrir un popup ya visible desde la tabla, el teclado o `setActiveTab()`.

### Por qué hacía falta

- En Leaflet 1.9.4, `openPopup()` sobre un popup ya abierto llama a `_prepareOpen()` → `update()` → `_updateContent()`, que reemplaza el `innerHTML` desde `_content` **sin** disparar `popupopen`. Como el callback del marcador vuelve a abrir el popup tras `render()`, el DOM recién restaurado se sustituía por otro con la capa de carga visible y sin `loadPopupHistory()`.
- Solo se notaba con la pestaña Histórico activa (en Información el HTML estático parecía correcto) y no en la ficha de tabla, que no usa el popup de Leaflet.

### Qué se hizo

- Se centraliza la apertura en `openMarkerPopup()`: si `m.isPopupOpen()` es cierto, restaura el estado del popup existente sin recrearlo; si no, lo abre normalmente.
- Verificación: reproducción con favoritos + A Coruña + 21 días marcando varios marcadores, `node check-syntax.mjs`, `node scripts/bump-version.mjs` (`APP_VERSION` 96 → 97), suite completa y `node scripts/check-docs.mjs`.

- Versión **97**.

## [2026-12-26] — Actualización manual con aviso y visor del historial de cambios

| Cambio | Detalle |
|--------|---------|
| `version.json` | Nuevo fichero generado por `scripts/bump-version.mjs` con `{ version, buildTime }`; no se precachea y el SW lo pide siempre a la red |
| `js/update.js` | Registro del SW, `fetchRemoteVersion()`, `isNewBuild()`, `checkForUpdate()`, `downloadUpdate()`, `onServiceWorkerRegistered()`, aviso global `#updateBanner` y estado de Config; mueve aquí `getCurrentSwVersion()` y `showAppVersion()` |
| `js/changelog.js` | `parseChangelog()`, `parseInlineMarkdown()`, `changesForVersion()`, render seguro con `escapeHtml()` y modal `#changelogModal` con foco atrapado, Escape y retorno de foco |
| `sw.js` | `install` ya no hace `skipWaiting()`; atiende `SKIP_WAITING` desde la página; sirve `version.json` network-first; `CHANGELOG.md` entra en `ASSETS` |
| `index.html` | Aviso de versión nueva, tarjeta de actualización con «Buscar actualizaciones», «Descargar la nueva versión», detalles de cambios de la versión y botón al historial; modal del changelog; carga `js/update.js` y `js/changelog.js` |
| `css/styles.css` | Estilos del aviso, acciones de actualización, tarjeta de cambios y modal/tablas del changelog |
| `scripts/sync-sw-assets.mjs`, `scripts/bump-version.mjs` | `CHANGELOG.md` como asset extra; `bump` escribe `version.json` |
| `docs/test/full_test.mjs` | Tests de `version.json`, modo prompt del SW, entrada del changelog, tarjeta de actualización, búsqueda de actualizaciones y modal del historial |
| `README.md`, `docs/dev/build-assets.md`, `docs/dev/storage-db.md`, `docs/test/TEST_PLAN.md` | Flujo de actualización y visor del changelog documentados y contadores actualizados |
| `sw.js`, `manifest.json` | `APP_VERSION` 95 → 96, `BUILD_TIME` y `?v=96` en los iconos |

### Añadido

- Aviso global «Nueva versión disponible» con botón **Descargar la nueva versión** cuando el Service Worker detecta una compilación nueva.
- En Config → Actualización de la app: versión instalada con fecha, **Buscar actualizaciones**, **Descargar la nueva versión** y desplegable con los cambios de la versión actual.
- Botón **📜 Ver historial de cambios** que abre un modal con todo el `CHANGELOG.md` parseado (fechas, versiones, tablas, secciones y listas), seguro frente a HTML y accesible con Escape, foco atrapado y retorno al botón.
- `version.json` generado en cada release para comparar la compilación publicada con la instalada.

### Cambiado

- La app ya no se recarga sola al salir una versión nueva: el Service Worker nuevo queda esperando hasta que el usuario pulsa «Descargar la nueva versión» (flujo tipo `prompt`), y entonces se activa y recarga.
- La comprobación manual usa `version.json` + `reg.update()` en vez de leer `sw.js` con expresiones regulares; el aviso de estado ya no usa `innerHTML`.

### Por qué hacía falta

- Cualquier release se aplicaba y recargaba la pestaña sin avisar, perdiendo el contexto; además no había forma de ver dentro de la app qué cambiaba en cada versión.
- El botón «Buscar actualizaciones» dependía de leer el texto de `sw.js` y de un timeout de 12 s, y el estado se pintaba con HTML generado.

### Qué se hizo

- `install` ya no llama a `skipWaiting()`; el SW escucha `SKIP_WAITING` y solo entonces se activa. `js/update.js` gestiona `controllerchange` (sin recargar en la primera instalación), el aviso y la descarga. `bump-version.mjs` mantiene `version.json` sincronizado con `APP_VERSION`/`BUILD_TIME`.
- `js/changelog.js` porta el parser de Consumo Luz adaptado a la versión entera (`Versión **N**`) y pinta todo con `escapeHtml()`; `CHANGELOG.md` se precachea para que el historial funcione también sin conexión.
- Verificación: `node check-syntax.mjs`, `node scripts/sync-sw-assets.mjs --check`, `node scripts/bump-version.mjs` (`APP_VERSION` 95 → 96), suite completa y `node scripts/check-docs.mjs`.

- Versión **96**.

## [2026-12-26] — El mapa encuadra todas las estaciones de la provincia

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | Nuevos `fitMapToBounds(bounds)` y `flushPendingMapFit()`: invalidan el tamaño del mapa antes de `fitBounds()` y, si el contenedor está oculto (0×0), guardan el encuadre en `STATE._pendingFitBounds`; `updateMarkers()` usa el helper |
| `js/controls.js` | El encuadre diferido también se aplica al volver a `tab-map`/`tab-both` (`flushPendingMapFit()` tras `invalidateSize()`); el reencuadre de `render()` usa `fitMapToBounds()` |
| `docs/test/full_test.mjs` | Nuevo test 8.9: al cargar la provincia todos los marcadores quedan dentro de `map.getBounds()` y del contenedor visible; la suite pasa a **310 tests** (303 HTTP + 7 `file://`) |
| `README.md`, `docs/dev/arquitectura.md`, `docs/test/TEST_PLAN.md` | Comportamiento del encuadre documentado y contadores actualizados a 310 tests (303 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 94 → 95, `BUILD_TIME` y `?v=95` en los iconos |

### Corregido

- En la vista **Mapa** solo se veía una zona mínima de la provincia: los marcadores se creaban todos, pero el mapa quedaba con zoom 14 sobre un punto y la mayoría de estaciones fuera de la pantalla.

### Por qué hacía falta

- Al cargar una provincia, `showDataScreen()` quitaba `no-province` y `render(fitBounds)` llamaba a `fitBounds()` en el mismo tick, cuando Leaflet aún tenía el tamaño 0×0 del mapa oculto. El encuadre calculaba una vista degenerada; el `invalidateSize()` posterior no volvía a encuadrar. Al cargar desde la vista Tabla el mapa ni siquiera tenía layout hasta cambiar de pestaña.

### Qué se hizo

- `fitMapToBounds()` comprueba el tamaño real del contenedor, llama a `invalidateSize({ pan: false })` y después a `fitBounds({ padding: [20,20], maxZoom: 14 })`. Si el mapa no es visible guarda los límites en `STATE._pendingFitBounds` y `flushPendingMapFit()` los aplica en el `setTimeout` de `setActiveTab()` cuando se muestra el mapa (o al volver desde Tabla).
- Verificación: `node check-syntax.mjs` (26/26 OK), `node scripts/bump-version.mjs` (`APP_VERSION` 94 → 95), suite completa en verde con **310 tests** (303 HTTP + 7 `file://`) y `node scripts/check-docs.mjs` sin deriva.

- Versión **95**.

## [2026-12-25] — Columnas de la tabla redimensionables y movibles y memoria del popup

| Cambio | Detalle |
|--------|---------|
| `js/table.js` | `initTableColumns()`, `applyTableLayout()`, `applyColumnOrder()`, `applyColumnWidths()`, `normalizedColumnOrder()`, `normalizedColumnWidths()`, `startColResize()`, `startColDrag()`, `resetColumnWidths()`, `snapshotColumnWidths()` y `tableStationCells()`; `doSort()` pinta cada celda con `data-col` en el orden de `STATE.columnOrder` |
| `js/state.js` | `TABLE_COLUMNS` y valores por defecto `STATE.columnOrder` / `STATE.columnWidths` |
| `js/storage.js` | `saveState()` guarda `columnOrder` y `columnWidths` en `gasolineras_state` |
| `js/main.js` | Restaura `columnOrder`/`columnWidths` (antes de `initTableColumns()`) e ignora el clic de ordenación inmediatamente posterior a un arrastre de columna (`_tableColDragAt`) |
| `css/styles.css` | Asa `.col-resize`, estilos de arrastre (`.col-dragging`, `.col-drop-before`, `.col-drop-after`, `body.col-reordering`) y `.table-wrap table.cols-sized` con `table-layout: fixed` y celdas con elipsis |
| `docs/test/full_test.mjs` | Nuevo test 4.9: reordenar `Localidad` antes de `Marca` y ensanchar `Precio` con eventos pointer, comprobar ambas tablas, el DOM de filas y la persistencia en `gasolineras_state`; la suite pasa a **309 tests** (302 HTTP + 7 `file://`) |
| `README.md`, `docs/dev/arquitectura.md`, `docs/dev/storage-db.md`, `docs/test/TEST_PLAN.md` | Funcionalidad documentada y contadores actualizados a 309 tests (302 HTTP + 7 `file://`) |
| `js/map.js` | `popupActiveTab()`, `popupHistoryDaysValue()`, `applyPopupTab()` y `restorePopupState()`; `popupHtml()` pinta la pestaña y los días recordados, `popupopen`/`setPopupContent()` restauran el estado y `loadPopupHistory()` prioriza `window._lastPopupFuel` si la estación tiene ese combustible |
| `js/main.js`, `js/table.js`, `js/controls.js` | Guardan `_lastPopupTab`, `_lastPopupFuel`, `_lastPopupDays` y `_lastDetailFuel`; la ficha (`loadHistory()`) reutiliza su último combustible del histórico y los popups abiertos se restauran tras refrescar su contenido |
| `docs/test/full_test.mjs` | Nuevo test 11.18: el popup recuerda pestaña, combustible (distinto del filtro principal) y días al abrir otra estación; la ficha recuerda su combustible |
| `docs/dev/historico-cache.md`, `docs/test/TEST_PLAN.md`, `README.md` | Memoria de sesión del popup y la ficha documentada; sección 11 ampliada con el test 11.18 |
| `sw.js`, `manifest.json` | `APP_VERSION` 93 → 94, `BUILD_TIME` y `?v=94` en los iconos |

### Añadido

- Las seis columnas de las tablas de **Tabla** y **Ambos** se pueden **redimensionar** arrastrando el borde derecho de la cabecera y **mover de sitio** arrastrando la propia cabecera; el orden y los anchos se comparten entre las dos tablas y se recuerdan tras recargar.
- Doble clic en el asa de una cabecera restablece los anchos por defecto.
- El popup y la ficha recuerdan en la sesión la pestaña y el combustible/días del histórico elegidos al abrir otra estación, aunque no coincidan con el filtro principal.

### Por qué hacía falta

- El ancho de las columnas lo decidía el contenido: en «Marca» o «Calle» los textos largos se comían espacio y en otras columnas sobraba; además el orden fijo obligaba a mirar siempre las mismas posiciones aunque cada usuario consulte antes un dato distinto.
- Al abrir otra estación el popup volvía siempre a Información y al combustible del filtro principal, obligando a repetir la elección de la pestaña, el combustible y los días del histórico.

### Qué se hizo

- Cada cabecera incorpora un asa `.col-resize` y escucha `pointerdown` (ratón y táctil): el arrastre del asa hace una foto de los anchos actuales, pasa la tabla a `table-layout: fixed` con anchos en píxeles y actualiza las dos tablas en vivo; el arrastre de la cabecera a más de 6 px muestra un indicador de destino y reordena cabeceras, `<colgroup>` y filas al soltar, sin disparar la ordenación por clic.
- El orden se normaliza contra `TABLE_COLUMNS` (descarta valores raros o antiguos) y los anchos solo se aplican si están completos; ambos se persisten en `gasolineras_state` y se restauran antes de inicializar las columnas.
- La memoria de sesión del popup (`_lastPopupTab`, `_lastPopupFuel`, `_lastPopupDays`) se aplica en `popupopen` y al refrescar el contenido de un popup abierto; `applyPopupTab()` carga el histórico si la pestaña recordada es Información/Histórico y `loadPopupHistory()` usa el combustible recordado si la estación lo ofrece, con caída al filtro principal si no. La ficha reutiliza su análogo `_lastDetailFuel` en `loadHistory()`.
- Verificación: `node check-syntax.mjs` (26/26 OK), `node scripts/bump-version.mjs` (`APP_VERSION` 93 → 94), suite completa en verde con **309 tests** (302 HTTP + 7 `file://`) y `node scripts/check-docs.mjs` sin deriva.

- Versión **94**.

## [2026-12-25] — Horario como última columna de las tablas

| Cambio | Detalle |
|--------|---------|
| `index.html` | `#table` y `#tableBoth` añaden `<th data-col="Horario">Horario</th>` al final |
| `js/table.js` | `doSort()` pinta la celda `td.cell-horario` con `formatHorarioHtml(d.Horario)` en las dos tablas |
| `css/styles.css` | `.table-wrap .cell-horario` y `.horario-dias` en negrita para la nueva columna |
| `docs/test/full_test.mjs` | Nuevo test 4.8: Horario es la última columna en ambas tablas y lleva los días en negrita |
| `README.md`, `docs/test/TEST_PLAN.md`, `docs/dev/arquitectura.md` | Columnas actualizadas a 6 y contadores a 307 tests (300 HTTP + 7 file://) |

### Añadido

- El horario de cada estación aparece como última columna de las tablas de la vista Tabla y de la vista Ambos, con los días de la semana en negrita.

### Por qué hacía falta

- El horario solo se veía al abrir la ficha o el popup de cada estación; verlo en la tabla permite comparar qué estaciones están abiertas sin abrir una por una.

### Qué se hizo

- Se añadió la columna `Horario` al final de las dos tablas, ordenable como el resto de columnas (ordena sobre el texto original `d.Horario`) y renderizada con `formatHorarioHtml()` para escapar el dato y marcar los días.
- Verificación: `node check-syntax.mjs`, `node scripts/bump-version.mjs` y la suite completa `node docs/test/full_test.mjs` (307 tests: 300 HTTP + 7 file://).

- Versión **93**.

## [2026-12-25] — Horario debajo de la dirección e igualdad tipográfica de ficha y popup

| Cambio | Detalle |
|--------|---------|
| `js/brand-logos.js` | `stationInfoHtml()` reordena el bloque a cabecera → dirección → horario → combustibles |
| `css/styles.css` | `.station-info` fija `font-family`, `font-size`, `line-height` y `color` compartidos; el override de Leaflet pasa a `.leaflet-popup-content > strong` para no afectar al título de la estación; se retira el `h3` sin uso y se alinea la chapa de marca igual en ambos |
| `index.html` | `#detailTabInfo` lleva también la clase `.station-info` |
| `docs/test/full_test.mjs` | 11.14 comprueba el horario debajo de la dirección; nuevo test que compara tamaño, peso, interlineado, familia y color calculados de ficha y popup |
| `README.md`, `docs/test/TEST_PLAN.md`, `docs/dev/arquitectura.md` | Documentación y contadores a 306 tests (299 HTTP + 7 file://) |

### Cambiado

- El horario aparece ahora debajo de la dirección, tanto en la ficha de la tabla como en el popup del mapa.
- La ficha y el popup usan exactamente la misma tipografía (tamaño, peso, interlineado, familia y color) en todos los textos del bloque Información.

### Por qué hacía falta

- Leaflet aplica su propia fuente al popup (`.leaflet-container` usa Helvetica) y agrandaba los `strong` (`.leaflet-popup-content strong` subía el título a 0.95 rem), así que el popup parecía otro tooltip distinto al de la tabla.
- El horario se lee mejor debajo de la dirección.

### Qué se hizo

- Se aisló el estilo heredado de Leaflet: `.station-info` declara la misma familia, tamaño, interlineado y color que la ficha, y la regla de `strong` del popup se limita al hijo directo (el popup de «Tu ubicación»).
- Se reordenó el bloque compartido y se añadió un test que compara los estilos calculados de ambos tooltips.
- Verificación: `node check-syntax.mjs`, `node scripts/check-docs.mjs`, `node scripts/bump-version.mjs` y la suite completa `node docs/test/full_test.mjs` (306 tests: 299 HTTP + 7 file://).

- Versión **92**.

## [2026-12-25] — Horario dentro de Información y ficha/popup unificados

| Cambio | Detalle |
|--------|---------|
| `js/brand-logos.js` | Nuevo `stationInfoHtml()` compartido por la ficha de la tabla y el popup del mapa: cabecera `.station-head`, horario `.station-horario` debajo del título, dirección `.station-addr` y combustibles `.station-fuels` |
| `js/helpers.js` | `allFuelsHtml()` movido aquí para compartirlo; nuevo `formatHorarioHtml()` que escapa el horario y marca los días de la semana con `<strong class="horario-dias">` |
| `js/map.js` | `popupHtml()` usa `stationInfoHtml()` y vuelve a tener solo dos pestañas (Información + Histórico); desaparece la pestaña y el bloque Horario |
| `js/table.js`, `index.html`, `js/controls.js`, `js/api.js` | `showDetail()` y el refresco de la ficha pintan `stationInfoHtml(..., true)` en `#detailTabInfo`; `toggleFavorite()` actualiza `#detailBrand` con guarda de nulo |
| `css/styles.css` | Estilos unificados `.station-*` para ficha y popup (se eliminan `.popup-*` y `.detail-panel .fuels/.detail-head/...` duplicados); `.horario-dias` en negrita |
| `docs/test/full_test.mjs` | Tests de popup actualizados: dos pestañas, horario bajo el título con días en negrita, `formatHorarioHtml()`, igualdad del bloque Información entre ficha y popup |
| `README.md`, `docs/test/TEST_PLAN.md`, `docs/dev/arquitectura.md`, `docs/ROADMAP.md` | Documentación actualizada; contadores a 305 tests (298 HTTP + 7 file://); F-01 completada |

### Cambiado

- El horario deja de ser una pestaña del popup: aparece debajo del título en la pestaña Información, tanto en el popup del mapa como en la ficha de la tabla.
- La ficha de la tabla y el popup del mapa comparten ahora el mismo generador y las mismas clases CSS para su bloque de información (marca, ruta, horario, dirección y combustibles).
- Los días del horario (`L-D`, `L-V`, `L`, etc.) se muestran en negrita.

### Por qué hacía falta

- La tercera pestaña del popup quedaba fea y el horario es un dato corto que se lee mejor junto al título; además la ficha de la tabla y el popup tenían marcado y estilos duplicados que podían divergir.

### Qué se hizo

- Se extrajo `stationInfoHtml()` como único renderizador del bloque Información, con un modo `detail` que añade los ids históricos de la ficha (`#detailBrand`, `#detailRoute`, `#detailHorario`, `#detailAddr`, `#detailFuels`).
- Se añadió `formatHorarioHtml()` con escapado de HTML y reconocimiento de días/rangos antes de cada `:`, y se movió `allFuelsHtml()` a `js/helpers.js` para compartirlo.
- Verificación: `node check-syntax.mjs`, `node scripts/check-docs.mjs`, `node scripts/bump-version.mjs` y la suite completa `node docs/test/full_test.mjs` (305 tests: 298 HTTP + 7 file://).

- Versión **91**.

## [2026-12-25] — Pestaña «Horario» en el popup del mapa

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | `popupHtml()` añade el bloque `.popup-horario` con el campo `Horario` de la API (vía `escapeHtml()`, con fallback «Horario no disponible») y un botón `.popup-tab[data-ptab="horario"]` a la derecha de Histórico |
| `css/styles.css` | Estilo `.popup-horario` (texto de 0.78 rem, 1.4 de interlineado) |
| `docs/test/full_test.mjs` | Popup pasa de 2 a 3 pestañas; nuevos tests de orden/activación de Horario y del render con y sin campo; el test de seguridad de `popupHtml()` incluye `Horario` malicioso |
| `docs/test/TEST_PLAN.md`, `README.md` | Sección 11 actualizada (11.2, 11.3, 11.14, 11.15), 17.2 ampliado y contadores a 304 tests (297 HTTP + 7 file://) |
| `docs/ROADMAP.md`, `docs/dev/arquitectura.md` | F-01 marca el popup como hecho y deja pendiente la ficha de detalle; la mención al popup en Ambos incluye Horario |

### Añadido

- Pestaña **Horario** en el popup del mapa, situada a la derecha de **Histórico**, que muestra el horario de apertura que devuelve la API del Ministerio por estación.

### Por qué hacía falta

- La API ya incluía el campo `Horario` por estación, pero la app no lo mostraba en ningún sitio; el roadmap lo tenía anotado como F-01.

### Qué se hizo

- Se añadió un tercer tab al popup (Información, Histórico, Horario) con su panel de contenido; el conmutador genérico de pestañas de `main.js` ya lo trata sin cambios adicionales.
- El horario se escapa con `escapeHtml()` igual que el resto de datos externos y se muestra un texto de respaldo si la estación no trae el campo.
- Verificación: `node check-syntax.mjs`, `node scripts/check-docs.mjs`, `node scripts/bump-version.mjs` y la suite completa `node docs/test/full_test.mjs` (304 tests: 297 HTTP + 7 file://).

- Versión **90**.

## [2026-12-24] — La vista Ambos no muestra la ficha flotante de la tabla

| Cambio | Detalle |
|--------|---------|
| `css/styles.css` | `.tab-both .detail-panel { display: none !important; }` pasa a aplicarse en todos los tamaños de pantalla, no solo en `@media (max-width: 768px)` |
| `js/main.js` | El clic y Enter/espacio sobre una fila de la tabla Ambos ya no llaman a `showDetail()`; mantienen `STATE.selectedId` y abren el popup del mapa |
| `js/controls.js` | `setActiveTab()` cierra `#detailPanel` al entrar en `tab-both` en cualquier pantalla |
| `js/helpers.js` | Se elimina `isMobileLayout()`, que solo se usaba para esta comprobación |
| `docs/test/full_test.mjs`, `docs/test/TEST_PLAN.md` | Los tests 6.2 (escritorio) y 6.3 (móvil) comprueban que la fila de Ambos no abre la ficha y sí abre el popup del mapa |
| `README.md`, `docs/dev/arquitectura.md`, `sw.js`, `manifest.json` | Documentación actualizada y versión 89 con `?v=89` en los iconos del manifest |

### Cambiado

- En la vista Ambos, pulsar una fila de la tabla abre únicamente el popup del mapa (con Información e Histórico) y no superpone la ficha flotante sobre la tabla, también en escritorio.

### Por qué hacía falta

- La ficha flotante de la tabla tapaba las filas de la vista Ambos; en móvil ya se había ocultado, pero en escritorio seguía apareciendo encima de la tabla aunque el popup del mapa ya muestra la misma información.

### Qué se hizo

- Se generalizó la ocultación de la ficha en `tab-both` a todos los tamaños de pantalla, tanto por CSS como en la lógica de clic/teclado y al cambiar de pestaña, sin afectar a la tabla normal (`tab-table`), donde la ficha sigue disponible.
- Verificación: `node check-syntax.mjs`, `node scripts/check-docs.mjs`, `node scripts/bump-version.mjs` y la suite completa `node docs/test/full_test.mjs` (302 tests: 295 HTTP + 7 file://).

- Versión **89**.

## [2026-12-24] — Changelog completo normalizado al formato único de entrada

| Cambio | Detalle |
|--------|---------|
| `CHANGELOG.md` | Las 71 entradas anteriores se reescriben con el formato único: tabla `Cambio`/`Detalle`, secciones `Añadido`/`Cambiado`/`Corregido` (solo las aplicables), `Por qué hacía falta`, `Qué se hizo` y `- Versión **N**.` al final |
| `CHANGELOG.md` | Las secciones ad-hoc (`Verificación`, `Decisiones`, `Lo que se evitó a propósito`, `Solución`, `Notas`) se integran de forma resumida en `Qué se hizo` o en la sección por tipo que corresponde; se unifican tablas múltiples en la tabla principal y se eliminan los separadores `---` entre entradas |
| `CHANGELOG.md` | Cabecera actualizada: todas las entradas siguen el formato unificado y se aclara que las anteriores a la numeración `APP_VERSION` (introducida en la versión 2) figuran como versión 1 |
| `sw.js` | Sin cambios: es un commit solo de documentación, `APP_VERSION` sigue en 88 |

### Cambiado

- Todas las entradas del historial, desde la versión inicial hasta la release anterior, siguen ya la misma plantilla de título, tabla de cambios, secciones por tipo de cambio, motivo, resolución y versión final.
- Los contadores de tests y detalles de verificación de cada release se conservan resumidos dentro de `Qué se hizo` en lugar de en secciones propias.

### Por qué hacía falta

- La plantilla nueva se había aplicado solo a las últimas entradas: las antiguas conservaban tablas múltiples, secciones ad-hoc y formatos distintos según la etapa, lo que hacía el historial irregular y difícil de leer.
- Normalizar todo el documento deja una estructura homogénea y comprobable para cualquier entrada, sin perder el detalle técnico de cada cambio.

### Qué se hizo

- Se reescribieron las 71 entradas anteriores con la plantilla común, conservando fechas, títulos, ficheros, identificadores, cifras y motivos originales.
- Se asignó a cada entrada la versión de `APP_VERSION` que le correspondía; las anteriores a la existencia de `APP_VERSION` quedan como versión 1.
- Se mantuvo intacta la sección final de compatibilidad y requisitos (`Release Notes`).
- Verificación: validación automática de que las 72 entradas tienen título con fecha, tabla `Cambio`/`Detalle`, al menos una sección de tipo de cambio, `Por qué hacía falta`, `Qué se hizo` y línea final de versión, sin secciones ad-hoc ni separadores `---`.

- Versión **88**.

## [2026-12-23] — CHANGELOG en la raíz y formato alineado con Consumo Luz

| Cambio | Detalle |
|--------|---------|
| `CHANGELOG.md` | **Movido** desde `docs/CHANGELOG.md` a la raíz. Cabecera con el formato de entrada nueva: título, tabla de cambios, secciones `Añadido`/`Cambiado`/`Corregido` (las que apliquen), `Por qué hacía falta`, `Qué se hizo` y versión final |
| `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, `docs/ROADMAP.md`, `docs/test/TEST_PLAN.md` | Enlaces y referencias actualizados a `CHANGELOG.md` en la raíz |
| `sw.js` | Sin cambios: es un commit solo de documentación, `APP_VERSION` sigue en 88 |

### Cambiado

- El historial de cambios pasa a vivir en la raíz y las entradas nuevas adoptan el formato de Consumo Luz (https://github.com/jblancoantelo/consumoluz), con secciones por tipo de cambio y versión al final.
- Las referencias al historial en la documentación apuntan ya a `CHANGELOG.md`.

### Por qué hacía falta

- El historial estaba dentro de `docs/` y el formato de las entradas nuevas no recogía las secciones `Añadido`/`Cambiado`/`Corregido` ni la versión final que usa Consumo Luz.
- Alinear ambos proyectos facilita redactar las entradas y leer el motivo, la solución y la versión de cada cambio.

### Qué se hizo

- Se movió `docs/CHANGELOG.md` a `CHANGELOG.md` y se actualizaron todos los enlaces y referencias del repositorio.
- Se sustituyó la cabecera por la plantilla de formato nueva, adaptada al `APP_VERSION` numérico de esta app.
- En aquel momento las entradas antiguas conservaban su formato; después se normalizaron todas (ver la entrada del 2026-12-24).

- Versión **88**.

## [2026-12-23] — Iconos más grandes en escritorio (toolbar, filtros y barra de navegación)

| Cambio | Detalle |
|--------|---------|
| `css/styles.css` | En escritorio suben los iconos de filtros (`.filter-ico` 0.9 → 1.1 rem), los botones de solo icono del toolbar (`#favToggleBtn`, `#pushNotifBtn`, `#compareBtn`, `#geolocBtn`, `#searchToggleBtn`, `#refreshBtn`, `#resetFiltersBtn` a 1.05 rem), los iconos de la barra de navegación (`.bottom-tab .tab-icon` 0.9 → 1.2 rem), el separador `.filter-sep` (14 → 16 px) y los controles de solo icono de cierre, paginación, IA, caché y descuentos. Los overrides móviles se ajustan para seguir siendo iguales o mayores (botones 1.1 rem, `.filter-ico` 1.2 rem, `.tab-icon` 1.05 rem) |
| `README.md`, `docs/dev/arquitectura.md` | Tamaños de iconos documentados para escritorio y móvil |
| `sw.js`, `manifest.json` | `APP_VERSION` 87 → 88 y `?v=88` en los iconos |

### Cambiado

- Se unifican y agrandan en escritorio los tamaños de los iconos de toolbar, filtros y navegación inferior, manteniendo los de móvil iguales o mayores.
- Se documentan los nuevos tamaños y se actualiza la versión de la app.

### Por qué hacía falta

- En escritorio los iconos del toolbar y de la navegación inferior se veían pequeños en comparación con el móvil, donde ya se habían agrandado en un cambio anterior.
- Los botones de favoritos, notificaciones, comparador y geolocalización heredaban el tamaño de texto de `.filter-group .btn` (0.7 rem) y quedaban más pequeños que la lupa o el refrescar.

### Qué se hizo

- Se unificó el tamaño de todos los botones de solo icono del toolbar (1.05 rem en escritorio, 1.1 rem en móvil) y se agrandaron los emoji de los filtros y los iconos de las pestañas inferiores.
- Se agrandaron también los cierres de ficha y comparador, las flechas de paginación y los botones de solo icono de IA/caché/borrar descuento, manteniendo clases y accesibilidad sin cambios.
- Los tamaños móviles se recalibraron para no quedar por debajo de los de escritorio.

- Versión **88**.

## [2026-12-22] — Etiqueta del TTL: «horas de caché de precios por provincia (no afecta al resto)»

| Cambio | Detalle |
|--------|---------|
| `index.html` | La etiqueta de `#cacheTtl` pasa a «horas de caché de precios por provincia (no afecta al resto)» y el `title` aclara que el histórico no caduca por este ajuste |
| `README.md`, `docs/dev/storage-db.md`, `docs/test/TEST_PLAN.md` | Texto de la etiqueta actualizado en la documentación |
| `docs/test/full_test.mjs` | Test 7.4 comprueba el nuevo texto («por provincia» y «no afecta al resto») |
| `sw.js`, `manifest.json` | `APP_VERSION` 85 → 86 y `?v=86` en los iconos |

### Cambiado

- La etiqueta y el texto de ayuda de `#cacheTtl` y la documentación asociada pasan a indicar que el ajuste es por provincia y no afecta al resto.
- El test 7.4 verifica el nuevo texto y se actualiza la versión de la app.

### Por qué hacía falta

- La etiqueta anterior hablaba de «solo afecta a los precios; no al histórico», pero el ajuste es por provincia y tampoco toca la lista de provincias, los marcadores de reintento ni el catálogo de modelos de IA.

### Qué se hizo

- Se cambió el texto para dejar claro que solo aplica a los precios vivos de cada provincia y que no afecta al resto.

- Versión **86**.

## [2026-12-22] — La ficha flotante no tapa la tabla en la vista Ambos en móvil

| Cambio | Detalle |
|--------|---------|
| `js/helpers.js` | Nuevo `isMobileLayout()` (`matchMedia('(max-width: 768px)')`), mismo corte que la media query móvil de `css/styles.css` |
| `js/main.js` | En la vista `tab-both` y resolución móvil, pulsar una fila (clic o Enter/espacio) ya no llama a `showDetail()`: solo selecciona la estación y abre su popup del mapa. En `tab-table` y escritorio la ficha sigue abriéndose igual |
| `js/controls.js` | `setActiveTab()` cierra `#detailPanel` al entrar en `tab-both` en móvil (antes podía quedar abierta al venir de la tabla) |
| `css/styles.css` | En `@media (max-width: 768px)`, `.tab-both .detail-panel { display: none !important; }` como respaldo visual (rotación o cambio de tamaño con la ficha ya abierta) |
| `docs/test/full_test.mjs` | Nuevo test 6.3: a 390×844, clic en fila de la tabla «Ambos» no muestra la ficha y sí abre el popup del mapa. La suite pasa a **302 tests** (295 HTTP + 7 `file://`) |
| `docs/test/TEST_PLAN.md` | Caso 6.3 añadido, fila «Ambos» 2 → 3 y totales 301 → 302 (294 → 295 HTTP) |
| `README.md`, `docs/dev/arquitectura.md` | Comportamiento de la ficha en la vista Ambos en móvil documentado |

### Añadido

- `isMobileLayout()` en `js/helpers.js` y el test de regresión 6.3 en `docs/test/full_test.mjs`.

### Cambiado

- En móvil y vista Ambos, seleccionar una fila de la tabla ya no abre la ficha flotante; solo selecciona la estación y abre su popup del mapa.
- `setActiveTab()` cierra `#detailPanel` al entrar en `tab-both` en móvil y una regla CSS evita que la ficha aparezca si el tamaño cambia con ella abierta.
- Se actualiza la documentación del comportamiento y la suite pasa a **302 tests** (295 HTTP + 7 `file://`).

### Por qué hacía falta

- En móvil la vista Ambos ocupa el mapa arriba (40 %) y la tabla abajo, con poco alto. Al pulsar una fila se abría la ficha flotante (`#detailPanel`) encima de la tabla y tapaba las últimas filas, dejando casi sin sitio para leer los resultados.
- En esa vista el popup del mapa ya muestra la información de la estación y su histórico, así que la ficha flotante era redundante y molesta.

### Qué se hizo

- En móvil y vista Ambos, seleccionar una fila mantiene la estación seleccionada y abre/actualiza su popup en el mapa, sin abrir la ficha flotante.
- La ficha sigue funcionando en la pestaña Tabla, en escritorio y desde el resto de accesos; al entrar en Ambos en móvil se cierra si venía abierta.
- La regla CSS evita que la ficha aparezca si el tamaño cambia con ella ya abierta.

- Versión **87**.

## [2026-12-22] — El TTL de precios se coloca junto a los datos vivos y se documenta su alcance

| Cambio | Detalle |
|--------|---------|
| `index.html` | El input `#cacheTtl` sube justo debajo de `#cacheLiveSection` (antes de `#cacheHistorySection`) y su etiqueta pasa a «horas de caché de precios (solo afecta a los precios; no al histórico)», con `title` aclaratorio |
| `css/styles.css` | Márgenes de `.cache-ttl-label` ajustados para separar el ajuste del bloque de histórico |
| `docs/dev/storage-db.md` | Nueva sección «TTL de caché de datos vivos»: cubre solo `prov_<provincia>`, se graba en `fetchProvinceData()`, `cmpLoadProvince()`, `aiResolveFavoriteStation()` y `checkPrices()`, solo aplica a guardados futuros, qué queda fuera (histórico, lista de provincias, `histfail_*`, modelos de IA, assets del SW), respaldo de caché caducada, 🔄 y comportamiento actual de 0 → 12 |
| `README.md`, `docs/PUSH_NOTIFICATIONS.md` | Alcance del TTL descrito en Caché y en la tabla de `push_config`, con enlace al detalle |
| `docs/test/full_test.mjs` | Test 7.4 ampliado: `#cacheTtl` queda entre datos vivos e histórico y su etiqueta indica que solo afecta a los precios |
| `docs/test/TEST_PLAN.md` | Caso 7.4 actualizado al nuevo emplazamiento y etiqueta |
| `sw.js`, `manifest.json` | `APP_VERSION` 84 → 85 y `?v=85` en los iconos |

### Cambiado

- El control `#cacheTtl` se coloca entre los datos vivos y el histórico, con una etiqueta que aclara que solo afecta a los precios.
- Se documenta el alcance completo del TTL y se actualiza el test 7.4 a su nuevo emplazamiento y etiqueta.
- Se actualiza la versión de la app.

### Por qué hacía falta

- El ajuste de horas de caché estaba debajo del histórico y se llamaba simplemente «datos vivos», así que parecía aplicar a toda la caché. En realidad solo fija el TTL de las entradas `prov_*` de precios vivos, y solo para los guardados posteriores; el histórico es inmutable y la lista de provincias tiene su propio TTL fijo.
- La documentación solo lo mencionaba de pasada en la tabla de push y en una línea de decisiones, sin explicar qué entra, qué queda fuera ni el caso del valor 0.

### Qué se hizo

- El control se coloca entre los datos vivos y el histórico, con texto explícito de que solo afecta a los precios.
- Se documenta el alcance completo en `docs/dev/storage-db.md` y se enlaza desde `README.md` y `docs/PUSH_NOTIFICATIONS.md`.
- El test 7.4 comprueba el nuevo emplazamiento y el texto de la etiqueta.
- Se deja anotado que el valor 0 se guarda como 12 h por el `|| 12` de `js/db.js` y `sw.js` (no se cambia el comportamiento en este cambio).

- Versión **85**.

## [2026-12-22] — El comparador incluye todas las favoritas con el combustible filtrado

| Cambio | Detalle |
|--------|---------|
| `js/compare.js` | Resuelve **todas** las favoritas (no solo las N primeras) y `cmpCandidateIds()` filtra las que tienen precio para `STATE.selectedFuel`; por defecto entran todas y el límite manual se aplica sobre esas candidatas. `cmpEnsure()` ya no recibe corte y `cmpRender()` avisa si ninguna tiene ese combustible |
| `js/state.js`, `js/storage.js`, `js/main.js` | `STATE.compareCount` pasa a 0 («todas») y se añade `STATE.compareCountCustom`: solo se restaura un límite fijado a mano; los estados antiguos con `compareCount: 5` se migran a comparar todas |
| `docs/test/full_test.mjs` | Nuevo test de regresión con 8 favoritas y filtro de Gasolina 98 E5: salen las 3 que lo tienen aunque estén más allá de la 5.ª, y el límite de 2 se aplica sobre ellas; la suite pasa a **301 tests** (294 HTTP + 7 `file://`) |
| `README.md`, `docs/dev/arquitectura.md`, `docs/test/TEST_PLAN.md` | Comportamiento, persistencia y contador de tests actualizados |
| `sw.js`, `manifest.json` | `APP_VERSION` 83 → 84 y `?v=84` en los iconos |

### Añadido

- `STATE.compareCountCustom` en `js/state.js`, `js/storage.js` y `js/main.js` para conservar solo un límite fijado a mano.
- Test de regresión en `docs/test/full_test.mjs` que cubre 8 favoritas con filtro de Gasolina 98 E5 y un límite de 2; la suite pasa a **301 tests** (294 HTTP + 7 `file://`).

### Cambiado

- `js/compare.js` resuelve todas las favoritas, descarta las que no tienen precio para `STATE.selectedFuel` y aplica el límite manual solo sobre las que sí lo tienen; `cmpEnsure()` deja de recibir corte y `cmpRender()` avisa si ninguna tiene ese combustible.
- `STATE.compareCount` pasa a 0 («todas») y los estados antiguos con `compareCount: 5` se migran a comparar todas.
- Se actualizan la documentación del comportamiento y la persistencia, el contador de tests y la versión de la app.

### Corregido

- Con un filtro de combustible activo, las favoritas que no ofrecían ese combustible ocupaban plaza entre las N primeras y las que sí lo tenían más allá de la 5.ª nunca aparecían en la modal.

### Por qué hacía falta

- Al filtrar por Gasolina 98 E5 con varias favoritas que la tenían, la modal solo comparaba las 5 primeras favoritas por orden de marcado: las que no ofrecían ese combustible ocupaban plaza y las que sí lo tenían más allá de la 5.ª no aparecían nunca. El contador de favoritas se aplicaba antes de comprobar el precio del combustible filtrado.

### Qué se hizo

- El comparador carga los datos de todas las favoritas, descarta las que no tienen precio para el filtro activo y, por defecto, compara todas las que cumplen.
- El control de favoritas sigue disponible para poner un tope, pero ahora ese tope cuenta solo entre las que tienen ese combustible. Los ajustes antiguos guardados con 5 pasan automáticamente a «todas».

- Versión **84**.

## [2026-12-21] — Logos de marca en mapa, tabla, ficha y popup

| Cambio | Detalle |
|--------|---------|
| `icons/brands/` | **Nuevo** directorio con **41 logos locales** de las principales marcas (top 40 de estaciones más Carbugal y Petrocash; faltan Petrocat y GM Oil, que caen al surtidor). Incluye `SOURCES.md` con fuente, autor y licencia de cada fichero y la atribución CC BY-SA 4.0 de Ballenoil, Petroprix, Valcarce, Campsa e Iberdoex |
| `js/brand-logos.js` | **Nuevo**: `BRAND_LOGOS` (slug → fichero, `ratio` y `dark`), `BRAND_ALIASES`, `brandLogoSlug()` (normaliza tildes, mojibake y sufijos por palabras completas), `brandBadgeDims()`, `brandBadgeHtml()` (logo dentro de la chapa del semáforo; si no hay logo delega en `fuelPumpSvg()`) y `detailBrandHtml()` |
| `js/map.js`, `js/table.js`, `js/controls.js` | `stationIcon()`, `updateMarkers()`, `popupHtml()`, las dos tablas y la cabecera de la ficha usan la chapa con logo; el ancho del marcador se adapta al `ratio` del logo (entre 0.85 y 2.6 veces el alto) y la chapa oscura para logos de letras blancas (Farruco) |
| `index.html` | Carga `js/brand-logos.js` tras `helpers.js` y antes de `map.js`; comentario de orden actualizado (20 scripts) y **aviso legal visible en Config** con enlace a `icons/brands/SOURCES.md` y a la vía de retirada |
| `css/styles.css` | Alineación de `.brand-badge` en tabla, ficha y popup; bloque `.config-legal` del aviso de logos |
| `scripts/sync-sw-assets.mjs` | Añade automáticamente todos los ficheros de `icons/brands/` (svg/png/jpg/webp) a `ASSETS` |
| `NOTICE`, `docs/legal/marca.md`, `AGENTS.md` | Aviso legal de logos como marcas registradas de uso informativo, fuentes/licencias y regla de código para añadir marcas |
| `docs/test/full_test.mjs` | Nueva sección 25 con 4 tests (mapeo, chapa/fallback, render en mapa/tabla/ficha/popup y aviso legal en Config) y test de Build de logos en `ASSETS`; la suite pasa a **300 tests** (293 HTTP + 7 `file://`) |
| `README.md`, `docs/dev/arquitectura.md`, `docs/dev/build-assets.md`, `docs/test/TEST_PLAN.md`, `docs/ROADMAP.md` | Logos, precaché de `icons/brands/` y tests documentados |
| `sw.js`, `manifest.json` | `APP_VERSION` 82 → 83 y `?v=83` en los iconos |

### Añadido

- Directorio `icons/brands/` con **41 logos locales** de marcas y `SOURCES.md` con fuentes, autores, licencias y atribución CC BY-SA 4.0 de Ballenoil, Petroprix, Valcarce, Campsa e Iberdoex.
- `js/brand-logos.js` con `BRAND_LOGOS`, `BRAND_ALIASES`, `brandLogoSlug()`, `brandBadgeDims()`, `brandBadgeHtml()` y `detailBrandHtml()`.
- Aviso legal visible en Config (`.config-legal`) con enlace a `icons/brands/SOURCES.md` y a la vía de retirada, documentado también en `NOTICE`, `docs/legal/marca.md` y `AGENTS.md`.
- Nueva sección 25 de tests en `docs/test/full_test.mjs` y test de Build de logos en `ASSETS`; la suite pasa a **300 tests** (293 HTTP + 7 `file://`).

### Cambiado

- `js/map.js`, `js/table.js` y `js/controls.js` usan la chapa con logo en marcadores, tablas, cabecera de ficha y popup; el ancho del marcador se adapta al `ratio` del logo (entre 0.85 y 2.6 veces el alto) y los logos de letras blancas usan chapa oscura.
- `index.html` carga `js/brand-logos.js` tras `helpers.js` y antes de `map.js` y actualiza el comentario de orden (20 scripts); `css/styles.css` ajusta `.brand-badge` y `.config-legal`.
- `scripts/sync-sw-assets.mjs` incluye automáticamente todos los ficheros de `icons/brands/` (svg/png/jpg/webp) en `ASSETS`.
- Se actualizan la documentación de logos, precaché y tests, y la versión de la app (`APP_VERSION` 82 → 83, `?v=83`).

### Por qué hacía falta

- Todas las estaciones de una misma marca compartían el mismo icono de surtidor, así que en el mapa y la tabla había que leer el rótulo para saber si una gasolinera era Repsol, Cepsa o una cooperativa local. El usuario ya había pedido reconocer las marcas de un vistazo manteniendo el semáforo de precio.

### Qué se hizo

- Se han descargado y preparado **41 logos locales** (SVG, PNG, JPG o WebP) de las marcas que concentran la mayor parte de las estaciones de España, usando Wikimedia Commons (dominio público o CC BY-SA 4.0 con atribución en `SOURCES.md`) y webs oficiales cuando no había original disponible. Además del top 40 se han añadido Carbugal y Petrocash, muy presentes en Galicia.
- El marcador, la fila de la tabla, la cabecera de la ficha y el popup muestran el logo dentro de la misma chapa blanca con borde verde/naranja/rojo del precio; las marcas sin logo (Petrocat, GM Oil) y los rótulos desconocidos siguen mostrando el surtidor.
- El emparejamiento por rótulo normaliza tildes, mojibake de la API y sufijos (`BP NASSICA 365`, `BONÀREA AGRUPA`, `ASC CARBURANTES`), sin confundir marcas por palabras sueltas (`LA HAMBRE` no es HAM).
- Los logos se precachean en el Service Worker y se versionan con la app; los titulares conservan sus marcas y el uso es solo informativo, tal como se recoge en `NOTICE`, `docs/legal/marca.md` y `icons/brands/SOURCES.md`. La pestaña Config muestra además un aviso legal visible con enlace a las fuentes/licencias y a la vía de retirada.
- Verificado con `node check-syntax.mjs` (26/26), `node scripts/check-docs.mjs` y la suite completa (**300 tests**).

- Versión **83**.

## [2026-12-21] — Estrella de favorita más grande, sobresaliendo de la esquina

| Cambio | Detalle |
|--------|---------|
| `js/helpers.js` | **Nuevo** `fuelFavStarSvg(offsetX)` y `FUEL_FAV_STAR_POINTS`: estrella de favorita más grande que la chapa, con borde oscuro y `overflow="visible"` en el SVG para que sobresalga por la esquina superior derecha |
| `docs/test/full_test.mjs` | El test 21.4 comprueba además `overflow="visible"` y que la estrella sale del viewBox (`-1.70`); la suite sigue en **295 tests** (288 HTTP + 7 `file://`) |
| `docs/dev/arquitectura.md`, `docs/test/TEST_PLAN.md` | Estrella grande y `fuelFavStarSvg()` documentados |
| `sw.js`, `manifest.json` | `APP_VERSION` 78 → 79 y `?v=79` en los iconos |

### Añadido

- `fuelFavStarSvg(offsetX)` y `FUEL_FAV_STAR_POINTS` en `js/helpers.js`, con una estrella de favorita más grande que la chapa y borde oscuro.

### Cambiado

- El SVG de la estrella lleva `overflow="visible"` para sobresalir por la esquina superior derecha, tanto en estaciones seleccionadas como normales.
- El test 21.4 comprueba además `overflow="visible"` y que la estrella sale del viewBox (`-1.70`); se documentan la estrella grande y `fuelFavStarSvg()` y se actualiza la versión de la app (`APP_VERSION` 78 → 79, `?v=79`).

### Por qué hacía falta

- La estrella de favorita anterior era demasiado pequeña y quedaba dentro de la chapa, por lo que costaba verla sobre el mapa.

### Qué se hizo

- La estrella dorada se ha agrandado y lleva `overflow="visible"` en el SVG para sobresalir un poco por la esquina superior derecha del marcador, tanto en estaciones seleccionadas como normales.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**295 tests**).

- Versión **79**.

## [2026-12-21] — Estrella de favorita en el marcador del mapa

| Cambio | Detalle |
|--------|---------|
| `js/helpers.js` | **Nuevo** `fuelFavStarSvg(offsetX)` y `FUEL_FAV_STAR_POINTS`: estrella de favorita compartida, más grande que la chapa y con `overflow="visible"` para que sobresalga por la esquina. `fuelPumpSvg(colorClass, size, isFav)` la incrusta cuando la estación es favorita |
| `js/brand-logos.js` | `brandBadgeHtml()` usa `fuelFavStarSvg(vbW - 24)` en la chapa con logo y añade `overflow="visible"` al SVG |
| `js/map.js` | `stationIcon()` acepta `isFav` y `updateMarkers()` lo calcula con `s.favorites.includes(d.IDEESS)`; al alternar la favorita solo se actualiza el icono de la capa existente |
| `js/controls.js`, `js/state.js` | La firma de refresco del render incluye ahora las favoritas (`_prevFavoritesKey`): `favoritesChanged` dispara `updateMarkers()` para que `toggleFavorite()` pinte o quite la estrella al momento |
| `docs/test/full_test.mjs` | Test nuevo 21.4: marcar/desmarcar una favorita añade/quita `fuel-pump-fav` sin recrear la capa; la suite pasa a **295 tests** (288 HTTP + 7 `file://`) |
| `README.md`, `docs/dev/arquitectura.md`, `docs/test/TEST_PLAN.md` | Estrella de favoritas y nueva firma de render documentadas |
| `sw.js`, `manifest.json` | `APP_VERSION` 77 → 78 y `?v=78` en los iconos |

### Añadido

- Estrella dorada de favorita en el SVG del surtidor (esquina superior derecha, con borde oscuro y `overflow="visible"`), compartida por el surtidor de respaldo y las chapas con logo de marca mediante `fuelFavStarSvg()`.
- Nueva firma de render con las favoritas (`_prevFavoritesKey`) y test 21.4 en `full_test.mjs`.

### Cambiado

- `stationIcon()`/`updateMarkers()` reciben el estado de favorita y actualizan el icono de la capa existente sin recrear el marcador.
- Documentación de la estrella y de la firma de render en `README.md`, `docs/dev/arquitectura.md` y `docs/test/TEST_PLAN.md`; `APP_VERSION` 77 → 78.

### Por qué hacía falta

- En el mapa todas las estaciones usaban el mismo icono de surtidor coloreado por precio, así que no se distinguían a simple vista las que ya estaban marcadas como favoritas.

### Qué se hizo

- La estrella solo aparece en las estaciones favoritas (la tabla mantiene su columna de estrella).
- Al pulsar la estrella en el popup, el detalle o la tabla, el marcador se actualiza sin recrearse: la firma del render incorpora la lista de favoritas y reutiliza la misma capa cambiando solo el icono.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**295 tests**).

- Versión **78**.

## [2026-12-20] — Icono de surtidor en el mapa y en la tabla

| Cambio | Detalle |
|--------|---------|
| `js/helpers.js` | **Nuevo** `fuelPumpSvg(colorClass, size)`: SVG inline de una chapa blanca con borde y surtidor en el color del semáforo (`g`/`o`/`r`) |
| `js/map.js` | **Nuevo** `stationIcon()`: `L.divIcon` con `fuelPumpSvg()`. `updateMarkers()` cambia `L.circleMarker` por `L.marker`; al reutilizar una capa llama a `setIcon()` y refresca el `title` en vez de `setRadius()`/`setStyle()` |
| `js/table.js` | Las dos tablas (`#tableBody` y `#tableBothBody`) sustituyen el punto `.dot` de la marca por `fuelPumpSvg()` de 15 px |
| `css/styles.css` | `.station-icon` quita fondo y borde de `.leaflet-div-icon` y da sombra al SVG; `.station-icon.selected` añade halo amarillo; `.table-wrap .fuel-pump` alinea el icono con el texto |
| `docs/test/full_test.mjs` | Tests 21.2/21.3 comprueban color y tamaño en `options.icon.options`; el test de XSS de la tabla ignora el SVG propio (`svg:not(.fuel-pump)`) y exige que el `<svg>` inyectado salga escapado |
| `README.md`, `docs/dev/arquitectura.md`, `docs/test/TEST_PLAN.md` | Marcadores e icono de la tabla documentados |
| `sw.js`, `manifest.json` | `APP_VERSION` 76 → 77 y `?v=77` en los iconos |

### Añadido

- Icono de surtidor (`fuelPumpSvg`) compartido entre mapa y tabla, con chapa blanca y borde y glifo del color del semáforo.
- `stationIcon()` en `js/map.js` y tests 21.2/21.3 en `full_test.mjs`.

### Cambiado

- En el mapa cada estación pasa de `L.circleMarker` a `L.marker` con `divIcon` de 26 px; la seleccionada crece a 34 px y lleva halo amarillo por CSS, sin cambiar el color del semáforo.
- Las dos tablas sustituyen el punto `.dot` por `fuelPumpSvg()` de 15 px; estilos nuevos en `css/styles.css`.
- El test de XSS de la tabla ignora el SVG propio (`svg:not(.fuel-pump)`) y exige que el `<svg>` inyectado salga escapado.
- Documentación de marcadores e icono de la tabla; `APP_VERSION` 76 → 77.

### Por qué hacía falta

- Las estaciones eran puntos de color (`circleMarker` en el mapa, `.dot` de 7 px en la tabla) sin ninguna seña de que fueran gasolineras: no se distinguían de otros marcadores de color.

### Qué se hizo

- Un único icono de surtidor (`fuelPumpSvg`) se comparte entre mapa y tabla, de modo que el código de precio no se pierde.
- El SVG va en `js/helpers.js`, así que no hay imágenes nuevas que añadir a `ASSETS` ni que cachear.
- Se mantiene la reutilización de capas por `IDEESS` (solo se cambia el icono, no se recrea el marcador) y cada marcador lleva `title` con el rótulo.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**294 tests**).

- Versión **77**.

## [2026-12-20] — Respaldo con caché si la API del Ministerio falla

| Cambio | Detalle |
|--------|---------|
| `js/db.js` | `getCachedProvinceData()` y `getCachedProvinces()` **ya no borran** la entrada caducada al leerla; aceptan `{ allowStale: true }` para devolverla como respaldo. `getCachedProvinceEntry()` expone `{ data, timestamp, ttl }` y `provinceCacheMap` guarda el registro completo |
| `js/api.js` | `fetchProvinces()` usa la lista de provincias caducada al instante y la refresca en segundo plano (`refreshProvincesInBackground()`); `fetchProvinceData()` pinta la provincia caducada al instante (`refreshProvinceInBackground()`) y, si falla el 🔄, cae a la caché en vez de dejar el mapa vacío. `refreshCurrentData()` no encadena el histórico si la API está caída |
| `js/storage.js` | `updateCacheExpiryLabel()` muestra «caché del dd/mm/aaaa hh:mm (caducada)» cuando la entrada ya venció |
| `js/compare.js`, `js/ai-context.js` | Las favoritas y el comparador también usan la caché caducada si la API no responde |
| `docs/test/full_test.mjs` | Test nuevo en Caché (entrada caducada conservada y recuperable con `allowStale`); la suite pasa a **294 tests** (287 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 75 → 76 y `?v=76` en los iconos |

### Cambiado

- Las cachés caducadas (`prov_*` y `provinces_list`) ya no se borran al leerlas: siguen en IndexedDB (en ámbar en Config → Caché) y se usan como último respaldo; solo desaparecen si se borran a mano o se limpia la caché.
- `fetchProvinces()` y `fetchProvinceData()` pintan de inmediato la caché caducada y lanzan un refresco silencioso en segundo plano; si la API responde se actualizan datos y desplegable, y si no, se mantiene la caché.
- La barra de estado indica «caché del dd/mm/aaaa hh:mm (caducada)» cuando la entrada venció.
- El mismo respaldo se aplica a las favoritas del chat IA y al comparador de litros.
- `refreshCurrentData()` no encadena el histórico si la API está caída.

### Corregido

- Con la API del Ministerio caída, el mapa, la lista de filtros y el desplegable de provincias ya no quedan vacíos aunque haya datos guardados; si falla el 🔄 de `fetchProvinceData()`, se cae a la caché.

### Por qué hacía falta

- Con la API del Ministerio caída, la app borraba las cachés caducadas (`prov_*` y `provinces_list`) al leerlas y luego intentaba la petición; al fallar, el mapa, la lista de filtros y el desplegable de provincias quedaban vacíos aunque hubiera datos guardados.
- La lista de provincias es prácticamente inmutable y los precios de hace unas horas son mucho más útiles que una pantalla vacía.

### Qué se hizo

- Las funciones de caché aceptan `{ allowStale: true }` y `getCachedProvinceEntry()` expone `{ data, timestamp, ttl }`; `provinceCacheMap` guarda el registro completo.
- Se añadió un test en Caché (entrada caducada conservada y recuperable con `allowStale`); la suite pasa a **294 tests** (287 HTTP + 7 `file://`).
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**294 tests**).

- Versión **76**.

## [2026-12-19] — Error al cargar en rojo en la barra de estado

| Cambio | Detalle |
|--------|---------|
| `js/api.js` | **Nuevo** `setInfoText(text, isError)` pinta el mensaje en `#infoText` y activa/desactiva la clase `.error`; todos los avisos de carga, error y geolocalización pasan por él |
| `js/controls.js`, `js/main.js` | Los mensajes normales de la barra también llaman a `setInfoText()` para retirar la clase `.error` |
| `css/styles.css` | `#infoText.error`: texto rojo (`#c62828`) en negrita |
| `docs/test/full_test.mjs` | Test nuevo en Accesibilidad; la suite pasa a **293 tests** (286 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 74 → 75 y `?v=75` en los iconos |

### Añadido

- `setInfoText(text, isError)` en `js/api.js` y test nuevo en Accesibilidad.

### Cambiado

- Todos los avisos de carga, error y geolocalización pasan por `setInfoText()`; los mensajes normales de `js/controls.js` y `js/main.js` también lo llaman para retirar la clase `.error`.
- Estilo `#infoText.error` en `css/styles.css`: texto rojo (`#c62828`) en negrita.
- `APP_VERSION` 74 → 75 y `?v=75` en los iconos.

### Corregido

- Los mensajes «Error al cargar provincias», «Error: provincia no válida», «Error al cargar <provincia>» y los fallos de geolocalización se muestran ahora en rojo y negrita en `#infoText`, y al llegar cualquier mensaje normal (cargando, gasolineras, posición manual, etc.) se retira la clase `.error`, así que el rojo no se queda pegado.

### Por qué hacía falta

- Cuando fallaba la carga de provincias o de una provincia, el mensaje de error aparecía en la barra de estado con el mismo gris que los avisos normales y pasaba desapercibido.

### Qué se hizo

- Se centralizó el pintado de mensajes en `setInfoText(text, isError)`, que activa/desactiva la clase `.error` según corresponda.
- La suite pasa a **293 tests** (286 HTTP + 7 `file://`).
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**293 tests**).

- Versión **75**.

## [2026-12-19] — Log de API resumido: OK/KO y nº de registros devueltos

| Cambio | Detalle |
|--------|---------|
| `js/api.js` | `apiResponseSummary()` clona la respuesta y cuenta `ListaEESSPrecio` (`estaciones`) o los elementos de un listado (`items`); `apiFetch()` guarda `http`, `n`, `kind` y `empty` |
| `js/api.js` | Un `200` con 0 registros se registra como **KO** (`ok: false`, `empty: true`); red caída y 5xx siguen siendo KO con su motivo |
| `js/api.js` | `renderApiLog()` pinta hora, `OK`/`KO`, duración, `N estaciones`/`N regs.`, `HTTP 5xx`/error y la ruta sin la base del Ministerio (`apiLogShortUrl()`), con la URL completa en `title` |
| `css/styles.css` | `.log-warn` (contador 0 en ámbar) y `.log-count` |
| `docs/test/full_test.mjs` | 4 tests nuevos en Ring logs; la suite pasa a **292 tests** (285 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 73 → 74 y `?v=74` en los iconos |

### Añadido

- `apiResponseSummary()` en `js/api.js`, `apiLogShortUrl()` y 4 tests nuevos en Ring logs.
- Clases `.log-warn` (contador 0 en ámbar) y `.log-count` en `css/styles.css`.

### Cambiado

- `apiFetch()` guarda `http`, `n`, `kind` y `empty`; `renderApiLog()` pinta hora, `OK`/`KO`, duración, `N estaciones`/`N regs.`, `HTTP 5xx`/error y la ruta sin la base del Ministerio, con la URL completa en `title`.
- Un `200` con 0 registros se registra como **KO** (`ok: false`, `empty: true`); red caída y 5xx siguen siendo KO con su motivo.
- La suite pasa a **292 tests** (285 HTTP + 7 `file://`); `APP_VERSION` 73 → 74 y `?v=74` en los iconos.

### Corregido

- Un `200 OK` con `ListaEESSPrecio: []` (como la caída parcial del Ministerio del 19/12/2026) ya no parece correcto: se marca KO con el contador `0` en ámbar y se detecta a simple vista.

### Por qué hacía falta

- El log solo mostraba hora, duración y la URL: un `200 OK` con `ListaEESSPrecio: []` parecía correcto aunque no devolviera ninguna gasolinera.

### Qué se hizo

- Cada línea del log de API indica el resultado real de la llamada: `OK` o `KO`, cuántas estaciones/registros devolvió y, si falló, el HTTP o el error de red. La ruta se muestra recortada para que quepa de un vistazo.
- `apiResponseSummary()` clona la respuesta y cuenta `ListaEESSPrecio` (`estaciones`) o los elementos de un listado (`items`).
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**292 tests**).

- Versión **74**.

## [2026-12-14] — Chat IA: fecha y hora en cada mensaje

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | `addAiMessage()` acepta un `stamp` opcional y pinta `<div class="ia-msg-time">🕐 dd/mm/aaaa hh:mm</div>` dentro de los mensajes `user` y `assistant`; la marca se guarda en `data-ts` y se persiste con el historial |
| `js/ai-chat.js` | `formatAiTimestamp()` da el formato fijo `dd/mm/aaaa hh:mm`; `persistAiChat()`/`restoreAiChatHistory()` conservan `ts` en el array de localStorage |
| `css/styles.css` | `.ia-msg-time`: línea gris pequeña alineada a la derecha bajo el texto, fuera de `data-raw` |
| `docs/test/full_test.mjs` | 2 tests nuevos (fecha visible y persistida, y que no se reenvía al modelo); la suite pasa a **288 tests** (281 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 72 → 73 y `?v=73` en los iconos |

### Añadido

- Fecha y hora local (`formatAiTimestamp()`, formato fijo `dd/mm/aaaa hh:mm`) en cada mensaje `user` y `assistant`, con estilo `.ia-msg-time` (línea gris pequeña alineada a la derecha bajo el texto, fuera de `data-raw`).
- 2 tests nuevos en `full_test.mjs` (fecha visible y persistida, y que no se reenvía al modelo).

### Cambiado

- `addAiMessage()` acepta un `stamp` opcional; la marca se guarda en `data-ts` y se persiste con el historial.
- `persistAiChat()`/`restoreAiChatHistory()` conservan `ts` en el array de localStorage.
- La suite pasa a **288 tests** (281 HTTP + 7 `file://`); `APP_VERSION` 72 → 73 y `?v=73` en los iconos.

### Por qué hacía falta

- El chat no dejaba claro cuándo se envió cada pregunta ni cuándo llegó cada respuesta, y al recargar el historial se perdía esa referencia temporal.

### Qué se hizo

- Cada turno real (el mensaje del usuario y la respuesta del LLM) lleva su fecha y hora local en la zona horaria del dispositivo.
- La marca se guarda junto al mensaje en `localStorage`, de modo que al reabrir la app se reconstruye igual (los mensajes antiguos sin `ts` simplemente no muestran fecha).
- Como la fecha va en un hijo del mensaje y no en `data-raw`, el modelo no la recibe y no interfiere con la edición del mensaje.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**288 tests**).

- Versión **73**.

## [2026-12-14] — Refactor: chat IA en módulos (#20)

| Cambio | Detalle |
|--------|---------|
| `js/ai-providers.js` | **Nuevo**: `AI_PROVIDERS` y `send()` de cada proveedor, claves cifradas, proxy NVIDIA, errores HTTP y catálogo de modelos con su caché |
| `js/ai-config.js` | **Nuevo**: pestañas visibles, prompts rápidos, Config → IA y `initAiChat()` |
| `js/ai-context.js` | **Nuevo**: contexto automático, favoritos e histórico para la IA (`getAiContext()`, `buildAiHistoryLines()`) |
| `js/ai-markdown.js` | **Nuevo**: `escapeAiHtml()`, `inlineAiMd()` y `renderAiMarkdown()` |
| `js/ai-chat.js` | Pasa de 2.211 a 383 líneas: historial por proveedor, envío/cancelación, edición, mensajes, marca de agua y `updateAiStatus()` |
| `index.html` | Los cinco módulos de IA se cargan en orden antes de `compare.js` y `main.js` (19 scripts) |
| `docs/test/full_test.mjs` | Test de Build que comprueba el orden de los módulos y su cabecera SPDX; la suite pasa a **286 tests** (279 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 71 → 72 y `?v=72` en los iconos |

### Añadido

- Cuatro módulos nuevos de IA:
  - `js/ai-providers.js`: `AI_PROVIDERS` y `send()` de cada proveedor, claves cifradas, proxy NVIDIA, errores HTTP y catálogo de modelos con su caché.
  - `js/ai-config.js`: pestañas visibles, prompts rápidos, Config → IA e `initAiChat()`.
  - `js/ai-context.js`: contexto automático, favoritos e histórico (`getAiContext()`, `buildAiHistoryLines()`).
  - `js/ai-markdown.js`: `escapeAiHtml()`, `inlineAiMd()` y `renderAiMarkdown()`.
- Test de Build que comprueba el orden de los módulos y su cabecera SPDX.

### Cambiado

- `js/ai-chat.js` pasa de 2.211 a 383 líneas y se queda con historial por proveedor, envío/cancelación, edición, mensajes, marca de agua y `updateAiStatus()`.
- `index.html` carga los cinco módulos de IA en orden antes de `compare.js` y `main.js` (19 scripts).
- La suite pasa a **286 tests** (279 HTTP + 7 `file://`); `APP_VERSION` 71 → 72 y `?v=72` en los iconos.

### Por qué hacía falta

- `ai-chat.js` mezclaba en 2.211 líneas proveedores, claves, proxy, catálogo de modelos, configuración, contexto, Markdown, historial y UI. Cualquier cambio obligaba a recorrer un fichero enorme y los tests no podían aislar el renderizador de Markdown.
- El resto de #20 ya estaba hecho (CI, renderer único y estilos); este era el último refactor pendiente.

### Qué se hizo

- Se partió por bloques naturales, sin cambiar comportamiento ni APIs: los scripts siguen siendo clásicos y comparten el ámbito global.
- `ai-config.js` engancha `initAiChat()` al arrancar; el orden de carga queda documentado en `index.html` y protegido por un test de Build.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**286 tests**).

- Versión **72**.

## [2026-12-14] — Accesibilidad: etiquetas, foco, teclado y táctil (#18)

| Cambio | Detalle |
|--------|---------|
| `index.html` | `aria-label` en botones de solo icono, `#maxDistance`, `#search` y los `select` de filtros; `aria-pressed` en favoritos y `aria-expanded` en el buscador |
| `js/api.js` | Los errores de `locateUser()` salen en `#infoText` en vez de `alert()`; sin provincia, avisa de que hay que elegir una |
| `js/compare.js` | `_cmpReturnFocus`, foco en `#compareClose` al abrir, `cmpFocusable()` + Tab/Shift+Tab atrapados y retorno del foco al cerrar; Escape solo con el modal abierto |
| `js/table.js` / `js/main.js` | Filas con `tabindex="0"` y Enter/espacio abren el detalle (misma ruta que el clic) |
| `js/chart-engine.js` | `attachChartTouch()`: `touchstart`/`touchmove` muestran el tooltip y `touchend`/`touchcancel` lo borran, reutilizando el hover del ratón |
| `css/styles.css` | Contorno `:focus-visible` en filas y `@media (prefers-reduced-motion: reduce)` para transiciones y animaciones |
| `docs/test/full_test.mjs` | 5 tests nuevos; la suite pasa a **285 tests** (278 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 70 → 71 y `?v=71` en los iconos |

### Añadido

- `aria-label` en botones de solo icono, `#maxDistance`, `#search` y los `select` de filtros; `aria-pressed` en favoritos y `aria-expanded` en el buscador.
- Trampa de foco en el comparador: `_cmpReturnFocus`, foco en `#compareClose` al abrir, `cmpFocusable()` + Tab/Shift+Tab atrapados y retorno del foco al cerrar; Escape solo con el modal abierto.
- Navegación por teclado en la tabla: filas con `tabindex="0"` y Enter/espacio abren el detalle (misma ruta que el clic).
- Soporte táctil en las gráficas: `attachChartTouch()` (`touchstart`/`touchmove` muestran el tooltip y `touchend`/`touchcancel` lo borran, reutilizando el hover del ratón).
- Contorno `:focus-visible` en filas y `@media (prefers-reduced-motion: reduce)` para transiciones y animaciones; 5 tests nuevos.

### Cambiado

- Los errores de `locateUser()` salen en `#infoText` en vez de `alert()`; sin provincia, avisa de que hay que elegir una.
- La suite pasa a **285 tests** (278 HTTP + 7 `file://`); `APP_VERSION` 70 → 71 y `?v=71` en los iconos.

### Por qué hacía falta

- Los botones de solo emoji no tenían nombre accesible para lectores de pantalla y los errores de geolocalización bloqueaban con `alert()`.
- El comparador era un diálogo `aria-modal` sin trampa de foco: Tab se escapaba a la página de fondo.
- Las filas de la tabla solo respondían al ratón y las gráficas solo a `mousemove`: en móvil tocar un punto no mostraba nada.

### Qué se hizo

- Se repasaron las etiquetas accesibles, el foco modal, el teclado en la tabla y el táctil en las gráficas, con 5 tests nuevos en `full_test.mjs`.
- Quedan pendientes como decisiones de diseño de #18: diferenciar los precios por forma además de por color (daltonismo); valorar mapa `street` por defecto en vez de satélite; umbrales fijos por combustible frente a percentiles; modo oscuro de interfaz (va con #21/#22).
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**285 tests**).

- Versión **71**.

## [2026-12-14] — Refactor: renderer único de gráficas y estilos fuera del HTML (#20)

| Cambio | Detalle |
|--------|---------|
| `js/chart-engine.js` | `renderPriceChart()` es el **renderer único**; `drawPriceChart()` lo llama con `{ compact: false }`. El hover (`onChartHover`/`onChartLeave`) pasa a ser común y repinta vía `canvas._chartRedraw` |
| `js/map.js` | `drawPopupPriceChart()` se queda en un wrapper de 5 líneas (guarda la serie, comprueba layout y llama con `{ compact: true }`). Eliminados `onPopupChartHover()`/`onPopupChartLeave()` |
| `js/chart-core.js` | `chartAxes()` acepta un `style` opcional (fuentes y separaciones) para el modo compacto |
| `css/styles.css` | Clases nuevas: `.muted`, `.log-line`, `.log-ok`, `.log-err`, `.reload-btn`, `.ia-vis-label`, `.popup-chart-controls`, `.is-hidden` |
| `js/api.js`, `js/push-notifications.js`, `js/main.js`, `js/ai-chat.js`, `js/map.js`, `js/storage.js` | El HTML generado usa esas clases; solo quedan los dos `width` dinámicos de la barra de caché |
| `docs/test/full_test.mjs` | 2 tests nuevos; la suite pasa a **280 tests** (273 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 69 → 70 y `?v=70` en los iconos |

### Cambiado

- Un solo renderer con un modo `compact` que solo cambia márgenes, rejilla, fuentes y separación de etiquetas; misma lógica de hover selectivo y mismo tooltip.
- `chartAxes()` parametriza lo poco que era distinto entre las dos vistas.
- Estilos de presentación movidos a clases; se mantienen en línea únicamente los anchos calculados de la barra de caché.

### Por qué hacía falta

- `drawPriceChart()` y `drawPopupPriceChart()` eran dos copias de ~100 líneas con los mismos ejes, puntos, extremos y tooltip: cualquier cambio había que hacerlo dos veces y se desincronizaban.
- Muchos avisos y logs se construían con `style=` incrustado, lo que impide tematizarlos desde CSS (necesario para el modo oscuro de #21).

### Qué se hizo

- Se unificó el dibujado en `renderPriceChart()` con el modo `compact`, se parametrizó `chartAxes()` y se movieron los estilos a clases compartidas.
- Verificado con `check-syntax.mjs`, `check-docs.mjs` y la suite completa (**280 tests**).

- Versión **70**.

## [2026-12-14] — Calidad: CI, limpieza del repo y quick wins (#20)

| Cambio | Detalle |
|--------|---------|
| `.github/workflows/ci.yml` | **Nuevo**. En cada push a `main` y en cada PR: `check-syntax.mjs`, `sync-sw-assets.mjs --check` y `check-docs.mjs` |
| `package.json` | Fuera `"main": "sw.js"` (no aplica a una PWA); `playwright` pasa a `devDependencies` y se elimina `web-push` (no se usa: no hay backend push) |
| `docs/test/validate.mjs` | **Eliminado**: legado con selectores camelCase que daba falsos fallos |
| `.gitignore` | Añadido `.opencode/` para no volver a subir notas de herramientas |
| `js/api.js` | El log de API usa `formatLogTime()` en vez de repetir dos veces el mismo IIFE de fecha |
| `index.html` | Comentario con el **orden obligatorio** de los 15 `<script>` clásicos |
| `offline.html` | Comentario que documenta por qué sigue autocontenido (fallback de caché sin dependencias) |
| `docs/dev/trampas.md`, `docs/dev/build-assets.md`, `AGENTS.md`, `README.md` | Convenio de CI, retirada de `validate.mjs` y decisión sobre `offline.html` |
| `sw.js`, `manifest.json` | `APP_VERSION` 68 → 69 y `?v=69` en los iconos |

### Añadido

- Workflow de CI mínima y rápida, sin `npm install` (los tres scripts solo usan Node).
- Comentarios que documentan el orden de scripts y la independencia de `offline.html`.

### Cambiado

- Limpieza de `package.json` y del script legado, y `.opencode/` ignorado.
- Deduplicado el formateo de fecha del log de API.

### Por qué hacía falta

- No había ninguna comprobación automática: un `ASSETS` desincronizado o un error de sintaxis solo se veía al ejecutar la suite a mano.
- El repo arrastraba restos de la revisión completa: un script de tests obsoleto, dependencias de producción que no se usan y el orden de carga de scripts sin documentar.

### Qué se hizo

- Se añadió la CI y se limpió el repositorio; los refactors grandes de #20 se entregaron después: renderer único de gráficas y estilos en la PR #31, y el split de `ai-chat.js` en módulos en la siguiente entrega.
- Verificado con `check-syntax.mjs`, `check-docs.mjs` y la suite completa (**278 tests**).

- Versión **69**.

## [2026-12-13] — Rendimiento: una sola conexión de IndexedDB, leyenda con guard y progreso del histórico (#19, parte 2b)

| Cambio | Detalle |
|--------|---------|
| `js/db.js` | `openDB()` cachea la **promesa** de conexión (`_dbPromise`) y las operaciones dejan de abrir/cerrar una conexión por llamada. `onversionchange`/`onclose` invalidan la caché para reabrir con la versión nueva |
| `js/controls.js` | `cheapestMap`, percentiles (`_lo`/`_hi`) y `#legend` quedan dentro de un guard con firma propia (combustible + descuentos + IDs filtrados + si cambió `STATE.data`) |
| `js/state.js` | `_prevLegendSig` |
| `js/history.js` | `CHUNK` 3 → 5 y `options.onProgress(done, total)`; `refreshHistoryByProvinceId()` propaga las opciones |
| `js/api.js`, `js/table.js`, `js/map.js` | 🔄, modal de detalle y popup pintan «N de M días» mientras descargan |
| `docs/test/full_test.mjs` | 3 tests nuevos; la suite pasa a **278 tests** (271 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 67 → 68 y `?v=68` en los iconos |

### Cambiado

- Conexión compartida a nivel de módulo (la promesa, para que dos llamadas simultáneas no abran dos) y liberación en `versionchange`/`close`.
- Firma de leyenda = combustible activo + descuentos + IDEESS filtrados + cambio de `STATE.data`; si no cambia, no se toca ni el DOM ni `_lo`/`_hi`.
- Lotes de 5 fechas con callback de progreso, cableado en el aviso del 🔄, el modal y el popup.

### Por qué hacía falta

- El histórico hace cientos de operaciones seguidas (hasta 180 fechas × 2 escrituras): abrir y cerrar IndexedDB en cada `dbGet`/`dbPut` era coste puro.
- La leyenda y los percentiles se recalculaban, ordenaban todos los precios y reescribían el DOM en cada `render()`, incluso al abrir un detalle o pulsar un marcador que no cambia los precios.
- Con 90 o 180 días, el usuario veía «Cargando histórico…» sin saber si avanzaba.

### Qué se hizo

- Se reutilizó la conexión de IndexedDB, se añadió el guard de leyenda y percentiles y se mostró el progreso de descarga en los tres puntos.
- Verificado con `check-syntax.mjs`, `check-docs.mjs` y la suite completa (**278 tests**).

- Versión **68**.

## [2026-12-13] — Rendimiento: marcadores reutilizados por IDEESS (#19, parte 2)

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | `updateMarkers()` reutiliza las capas de `STATE.markerMap` por `IDEESS`: `setLatLng()`, `setRadius()`, `setStyle()` y `setPopupContent()`; solo hace `removeLayer()` de las que dejan de pasar el filtro. Antes se destruían y recreaban todas en cada render |
| `js/controls.js` | El guard de marcadores ya no compara solo los IDEESS: añade la estación seleccionada y la referencia de `STATE.data`, así un 🔄 con los mismos IDs refresca colores y popups en vez de dejarlos con los precios viejos |
| `js/state.js` | `_prevSelectedId` y `_prevRenderedData` para esa firma |
| `docs/test/full_test.mjs` | 3 tests nuevos; la suite pasa a **275 tests** (268 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 66 → 67 y `?v=67` en los iconos (lo hace `bump-version.mjs`) |

### Cambiado

- Reutilización por `IDEESS` con actualización in situ de posición, radio/color (incluida la estación seleccionada) y contenido del popup; las capas que salen del filtro se retiran una a una.
- Firma de refresco = IDs filtrados + estación seleccionada + referencia de `STATE.data`; `toggleFavorite()` sigue actualizando su popup sin forzar un repintado global.

### Por qué hacía falta

- Cada render destruía y volvía a crear todos los `circleMarker` (con su `bindPopup`) aunque el filtro no hubiera cambiado: en Madrid o Barcelona son cientos de capas.
- El guard `_prevFilteredIds` solo miraba los IDs: al pulsar 🔄 con las mismas estaciones, los marcadores se quedaban con los colores y los popups de los precios anteriores.

### Qué se hizo

- Se reutilizaron las capas por estación y se amplió la firma del guard con la selección y los datos cargados.
- Verificado con `check-syntax.mjs`, `check-docs.mjs` y la suite completa (**275 tests**).

- Versión **67**.

## [2026-12-13] — Rendimiento: debounce del buscador y repintado selectivo de las gráficas (#19)

| Cambio | Detalle |
|--------|---------|
| `js/helpers.js` | Nuevo `debounce(fn, wait)` con `cancel()`: agrupa ráfagas de eventos en una sola llamada |
| `js/main.js` | El `input` de `#search` pasa por `debounce(…, 200)`. `STATE.page = 1` se aplica al instante; el `render()` completo espera a que el usuario deje de escribir |
| `js/chart-core.js` | Nuevas primitivas compartidas `chartNearestPoint()` (punto más cercano en 12 px) y `chartHoverKey()` (`fecha|precio`) |
| `js/chart-engine.js`, `js/map.js` | El hover ya no redibuja la gráfica en cada `mousemove`: solo cuando cambia el punto señalado o se sale a zona vacía (para borrar el tooltip). `_chartHoverKey` se reinicia en cada dibujo completo |
| `docs/test/full_test.mjs` | Nueva sección de rendimiento con 4 tests; la suite pasa a **272 tests** (265 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 65 → 66 y `?v=66` en los iconos (lo hace `bump-version.mjs`) |

### Añadido

- `debounce(fn, wait)` con `cancel()` y las primitivas compartidas `chartNearestPoint()` y `chartHoverKey()`.

### Cambiado

- `debounce()` en el buscador, con el reinicio de página inmediato para que la paginación no quede desfasada.
- El hover de las gráficas solo redibuja cuando cambia el punto señalado; `_chartHoverKey` se reinicia en cada dibujo completo.

### Por qué hacía falta

- Cada tecla del buscador recorría y repintaba tabla, mapa y vista «Ambos»: en Madrid, Barcelona o Valencia se notaba al escribir.
- Las dos gráficas se redibujaban enteras en cada `mousemove`, aunque el cursor siguiera sobre el mismo punto.

### Qué se hizo

- `chartNearestPoint()` centraliza el barrido que estaba duplicado y `chartHoverKey()` evita comparar objetos que se regeneran en cada dibujo; el tooltip se limpia al salir del punto.
- Verificado con `check-syntax.mjs`, `check-docs.mjs` y la suite completa (**272 tests**).

- Versión **66**.

## [2026-12-13] — Corrección de bugs: IA, tabla «Ambos», SW y suscripción push

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | `getAiContext()` resuelve las favoritas con la estación real (datos cargados, caché o API de su provincia) y ya no lee `f.Rótulo`/`getFuelPrice(f)` del registro `{id, provinceName, provinceId, brand}`. Gemini envía sus turnos como `role: "model"` y el contexto en `systemInstruction`. Chrome Nano migra a `LanguageModel`/`availability()`/`create({ initialPrompts })` con `aiChromeNanoApi()` y mantiene la API antigua como último recurso. `readAiMessages()` solo devuelve `.ia-msg.user`/`.assistant` |
| `js/table.js` | La vista «Ambos» pinta `pageItems` (no el array completo) y comparte la paginación con la tabla. `showDetail()` compara `IDEESS` como string |
| `js/controls.js`, `js/helpers.js` | La búsqueda usa `matchStationSearch()` + `normalizeStr()` (insensible a tildes y tolerante a campos vacíos). `getDiscount()` compara la marca sin distinguir mayúsculas |
| `js/map.js` | El combo de días del popup arranca con `STATE.historyDays` (14) en vez de `HISTORY_DAYS_MIN` (7) |
| `js/api.js`, `js/history.js` | `apiFetch()` y el fallback del SW cortan a los 30 s con `AbortSignal.timeout` |
| `sw.js` | Solo cachea respuestas de la API con `res.ok`; la caché pasa a `gasolineras-v5` para descartar entradas malas anteriores |
| `js/push-notifications.js`, `js/main.js` | `readBrowserPushSubscription()` reconcilia localStorage con `pushManager.getSubscription()` al arrancar y al suscribir. `open-favorite` carga la provincia de la favorita antes de abrir su ficha |
| `index.html` | `priceFallDays` nace en 14 días (mínimo 2), coherente con `STATE` y el SW |
| `docs/test/full_test.mjs` | Nueva sección de correcciones de bugs con 13 tests; la suite pasa a **268 tests** (261 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 64 → 65 y `?v=65` en los iconos (lo hace `bump-version.mjs`) |

### Corregido

- Resolución de favoritas con la misma estrategia que el comparador de litros; roles y `systemInstruction` para Gemini; `LanguageModel` para Chrome Nano; historial de IA limitado a turnos reales.
- Paginación compartida en «Ambos», búsqueda normalizada, descuentos insensibles a mayúsculas, `STATE.historyDays` como valor único y timeout de 30 s en todas las peticiones al Ministerio.
- Reconciliación de la suscripción push contra el navegador y apertura de favoritas de otras provincias desde la notificación.

### Por qué hacía falta

- La IA recibía los favoritos como registros sin precios, así que no podía comparar ni citar sus tarifas.
- La vista «Ambos» ignoraba la paginación y podía pintar cientos de filas de golpe.
- El SW guardaba también los 5xx de la API: al volver el servicio, la app seguía sirviendo el error cacheado.
- El aviso de suscripción push se creía a localStorage aunque el navegador hubiera revocado el permiso.
- Gemini no distinguía sus respuestas del contexto y Chrome Nano usaba una API retirada; la clave de Google ya va en cabecera desde la release anterior.
- El popup y el modal usaban ventanas de histórico distintas, y la búsqueda no encontraba «Alcalá» escribiendo «alcala».

### Qué se hizo

- Se corrigieron la resolución de favoritas, las APIs de ambos proveedores, la paginación, la búsqueda, el histórico y la suscripción push, y se acotó el timeout de la API.
- Verificado con `check-syntax.mjs` y la suite completa (**268 tests**).

- Versión **65**.

## [2026-12-12] — Endurecimiento de la presentación: XSS, SRI y secretos en los logs

| Cambio | Detalle |
|--------|---------|
| `js/helpers.js` | Nuevo `escapeHtml()`: escapa `& < > " '` y tolera `null`/`undefined`. Es la única implementación; `cmpEsc()` (`compare.js`), `cacheEscapeHtml()` (`storage.js`) y `escapeAiHtml()` (`ai-chat.js`) pasan a delegar en ella |
| `js/map.js`, `js/table.js`, `js/controls.js` | `Rótulo`, `Dirección`, `Localidad`, `IDEESS` y la lista de marcas se escapan antes de entrar en `innerHTML` (popup, las dos tablas y la cabecera de la ficha) |
| `js/push-notifications.js` | El log de push registra solo los 48 primeros caracteres del endpoint y 8 bytes de `auth`; el `console.log` ya no vuelca la suscripción completa; `renderPushLog()` escapa tiempo, evento y detalle |
| `js/api.js` | `renderApiLog()` escapa la URL de cada llamada |
| `js/ai-chat.js` | Los errores del proveedor/proxy y el aviso de modelo retirado pasan por `escapeAiHtml()`; la clave de Gemini viaja en `x-goog-api-key`, nunca en `?key=` (ni en `generateContent` ni en el listado de modelos) |
| `index.html` | Leaflet 1.9.4 con `integrity` SHA-256 (hashes verificados contra unpkg), `crossorigin="anonymous"` y `defer` en el JS |
| `offline.html` | El botón «Reintentar» deja de usar `href="javascript:"` y llama a `location.reload()` desde un listener |
| `docs/test/full_test.mjs` | Nueva sección 17 (7 tests): escapado en helpers, popup, tablas, logs, clave de Gemini, SRI de Leaflet y `offline.html`; la suite pasa a **255 tests** (248 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 63 → 64 y `?v=64` en los iconos (lo hace `bump-version.mjs`) |

### Corregido

- Un solo `escapeHtml()` compartido (y los tres alias locales delegando) aplicado a todos los puntos donde entra dato externo; `compare.js` y `storage.js` ya escapaban con sus propias copias y ahora comparten la implementación.
- Secretos de push recortados en el log y en consola; la clave de Google en cabecera; SRI verificado con los hashes reales de unpkg; `offline.html` sin URLs `javascript:`.

### Por qué hacía falta

- Varios campos que llegan de la API del Ministerio se pintaban con `innerHTML` sin escapar. El riesgo real es moderado (la API es oficial y va por HTTPS), pero el patrón era frágil: un `<img onerror=…>` en un rótulo ejecutaría JavaScript.
- El log de push guardaba el endpoint completo y el secreto `auth` entero en localStorage (visible en Config). Con endpoint + `auth` + `p256dh` cualquiera puede enviar notificaciones a ese navegador.
- La clave de Gemini iba como `?key=` en la URL; las query strings acaban en historiales, proxies y logs.
- Leaflet se cargaba desde unpkg sin `integrity`: un compromiso de la cadena de suministro ejecutaría código ajeno.

### Qué se hizo

- Se centralizó el escapado y se aplicó a todo dato externo, se recortaron los secretos en los logs, se movió la clave a cabecera, se añadió SRI a Leaflet y se eliminó `javascript:` de `offline.html`.
- Queda fuera, como estaba previsto: CSP (necesita refactor de scripts/estilos en línea), restringir la clave de CARTO en su panel y guardar solo un flag de push en localStorage.
- Verificado con `check-syntax.mjs` y la suite completa (**255 tests**).

- Versión **64**.

## [2026-12-11] — Popup: ✕ más grande y separada de «Cómo llegar»

| Cambio | Detalle |
|--------|---------|
| `css/styles.css` | `.leaflet-container a.leaflet-popup-close-button` pasa de 18 a 26 px con glifo de 24 px (y hover oscuro); `.popup-route` lleva `margin-right: 24px` para dejar hueco con la ✕; `.popup-head strong` anula el `margin-bottom` del popup |
| `docs/test/full_test.mjs` | Nuevo test que mide el tamaño de la ✕ (≥20 px) y el hueco con el pill (≥8 px); la suite pasa a **248 tests** (241 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 62 → 63 y `?v=63` en los iconos (lo hace `bump-version.mjs`) |

### Cambiado

- La ✕ de Leaflet se agranda de 18 a 26 px con glifo de 24 px y hover oscuro, y el pill «Cómo llegar» recibe `margin-right: 24px` para dejar un hueco de ~13 px entre ambos.
- La cabecera (nombre + botón) sigue en una sola línea.

### Por qué hacía falta

- La ✕ de Leaflet (18 px) quedaba justo encima del botón «Cómo llegar» y era fácil pulsar una cosa por otra, sobre todo en móvil.

### Qué se hizo

- Se agrandó la ✕ y se separó el pill con margen derecho para dejar hueco entre ambos.
- Verificado con `check-syntax.mjs` y la suite completa (**248 tests**).

- Versión **63**.

## [2026-12-11] — Popup y ficha con los combustibles iguales

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | `popupHtml()` deja de pintar un círculo inline de 9 px y pasa a usar el mismo marcado que `allFuelsHtml()`: `<span class="dot g\|o\|r"></span>` + nombre, sin `:` |
| `css/styles.css` | `.popup-fuels` copia la rejilla de `.detail-panel .fuels` (dos columnas, `gap: 0.05rem 0.6rem`, 0.75 rem), con la segunda columna `minmax(0, 1fr)` para no desbordar el popup, y pone el nombre en negrita con `:nth-child(odd)` |
| `docs/test/full_test.mjs` | Nuevo test que mide el `.dot` del popup contra uno de la misma clase y comprueba el peso 600 y las dos columnas; la suite pasa a **247 tests** (240 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 61 → 62 y `?v=62` en los iconos (lo hace `bump-version.mjs`) |

### Cambiado

- El popup adopta una única fuente visual compartida con la ficha: la clase `.dot` global y la misma rejilla en ambas vistas, de modo que el color (verde/naranja/rojo por percentiles), el tamaño, la forma y la negrita coinciden.

### Por qué hacía falta

- El popup usaba su propio círculo (9 px, borde gris) y una lista con `nombre: precio`, mientras la ficha usaba el `.dot` de 7 px y dos columnas con el nombre en negrita. Al cambiar entre mapa y tabla, los mismos combustibles se veían distintos.

### Qué se hizo

- Se unificó el marcado del popup con el de la ficha y se replicó la rejilla en `.popup-fuels`.
- Verificado con `check-syntax.mjs` y la suite completa (**247 tests**).

- Versión **62**.

## [2026-12-11] — «Cómo llegar» junto al nombre de la estación

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | El popup envuelve el nombre y el botón en `.popup-head` (flex): el nombre se queda a la izquierda y `.popup-route` a la derecha, en la misma línea; el enlace deja de ir bajo la dirección |
| `index.html` | La ficha agrupa `#detailBrand` y `#detailRoute` en `.detail-head` (flex), con el botón a la derecha del nombre |
| `css/styles.css` | `.popup-head`/`.detail-head` con `justify-content: space-between`; el nombre encoge y el botón no se parte (`white-space: nowrap`); fuera los márgenes que lo separaban de la dirección |
| `sw.js`, `manifest.json` | `APP_VERSION` 59 → 60 y `?v=60` en los iconos (lo hace `bump-version.mjs`) |

### Cambiado

- El encabezado del popup y de la ficha usa flexbox en lugar de posicionamiento absoluto: el nombre largo se parte y el botón sigue visible en móvil, sin tocar la lógica (`stationRouteUrl()` y `showDetail()`).

### Por qué hacía falta

- Con el enlace bajo la dirección, en el popup robaba una línea de más y separaba el nombre de los precios; en la ficha alargaba la cabecera. El botón es una acción de la estación, así que su sitio natural es al lado del nombre.

### Qué se hizo

- Se mantiene la lógica intacta y solo cambia la estructura del encabezado y el CSS, usando flexbox para que el botón quede a la derecha del nombre.
- Verificado con `check-syntax.mjs` y la suite completa (**246 tests**).

- Versión **60**.

## [2026-12-10] — Enlace «Cómo llegar» en popup y ficha

| Cambio | Detalle |
|--------|---------|
| `js/helpers.js` | Nueva `stationRouteUrl(lat, lng)`: URL de Google Maps `dir/?api=1&destination=lat,lng&travelmode=driving`, sin `origin` (Google usa la posición actual) y `null` si las coordenadas no son válidas |
| `js/map.js` | `popupHtml()` pinta `.popup-route` («🧭 Cómo llegar») bajo la dirección, con `target="_blank"` |
| `js/table.js`, `index.html` | La ficha de la estación añade `#detailRoute`; `showDetail()` actualiza su `href` y lo oculta si faltan coordenadas |
| `css/styles.css` | Estilos `.popup-route` y `.detail-panel .detail-route` (píldora azul, mismo lenguaje visual que los controles del popup) |
| `docs/test/full_test.mjs` | Tests «Enlace Cómo llegar con coordenadas» (popup) y «Enlace Cómo llegar en la ficha»; la suite pasa a **246 tests** (239 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 58 → 59 y `?v=59` en los iconos (lo hace `bump-version.mjs`) |

### Añadido

- Enlace directo a la ruta en coche de Google Maps en el popup del mapa y en la ficha de la tabla, construido con las coordenadas de la estación en vez de la dirección por ser más fiable con direcciones del Ministerio incompletas o repetidas.
- `stationRouteUrl(lat, lng)` como helper compartido; devuelve `null` si las coordenadas no son válidas.

### Por qué hacía falta

- La app servía para *encontrar* la gasolinera barata, pero no para **ir**: había que copiar la dirección a mano y abrir otra app.

### Qué se hizo

- Se añadió el enlace en popup y ficha, deliberadamente **sin `origin`**: Google Maps resuelve la posición actual por su cuenta, así que no se pide permiso de geolocalización ni se depende de que el usuario haya pulsado 📍 antes. La URL es un universal link: app en Android/iOS, mapa web en escritorio.
- Se añadieron los estilos de píldora azul y los tests de popup y ficha.
- Verificado con `check-syntax.mjs` y la suite completa.

- Versión **59**.

## [2026-12-10] — Filtro de combustible jerárquico

| Cambio | Detalle |
|--------|---------|
| `js/api.js` | `populateFuelFilter()` pinta un `<optgroup>` por grupo (`Gasolina`, `Gasóleo`) con una opción «todas» (value = nombre del grupo) y cada subtipo disponible como opción propia (95/98 E5/E10, A/Premium/B…); los combustibles sueltos van en `<optgroup>` «Otros» |
| `index.html` | `#fuelFilter` de 100 → 130 px para que el subtipo elegido se lea sin recortes |
| `docs/test/full_test.mjs` | El test de filtros comprueba también que hay ≥2 `<optgroup>` y lo refleja en el mensaje |
| `docs/test/TEST_PLAN.md`, `docs/dev/arquitectura.md`, `docs/dev/playbooks.md`, `README.md` | Documentada la jerarquía del selector y cómo se cuelga un combustible nuevo |
| `sw.js`, `manifest.json` | `APP_VERSION` 57 → 58 y `?v=58` en los iconos (lo hace `bump-version.mjs`) |

### Cambiado

- El selector de combustible pasa a ser jerárquico: dentro de Gasolina se puede escoger «Gasolina (todas)», «Gasolina 95 E5» o «Gasolina 98 E5», y lo mismo en Gasóleo y en Otros (GLP, AdBlue, Hidrógeno).
- La opción de grupo conserva como `value` el nombre del grupo, de modo que `FUEL_GROUPS[...]` en filtros, precios, histórico, comparador y chat IA sigue funcionando sin cambios.

### Por qué hacía falta

- El selector mezclaba en una sola lista los grupos (`Gasolina`, `Gasóleo`) y los combustibles sueltos, así que no había forma de elegir **95 o 98** (ni A, Premium…) sin perder la vista agrupada.

### Qué se hizo

- Se agruparon los combustibles en `<optgroup>` con una opción de grupo «todas» y los subtipos disponibles como opciones propias.
- Se amplió `#fuelFilter` a 130 px, se actualizaron los tests y la documentación de la jerarquía.
- Verificado con `check-syntax.mjs` y la suite completa.

- Versión **58**.

## [2026-12-10] — Toolbar móvil: refrescar y limpiar filtros pegados

| Cambio | Detalle |
|--------|---------|
| `index.html` | El botón ✕ `#resetFiltersBtn` deja de ser un `filter-group` propio y pasa al grupo del mapa, justo detrás de 🔍 `#searchToggleBtn` y 🔄 `#refreshBtn` |
| `css/styles.css` | `row-gap` en `.toolbar-groups` al activarse el salto de línea (≤1024 px) y `row-gap`/`column-gap` en móvil (≤768 px); `.map-group` ya no se estira (antes se comía la fila y la leyenda caía sola), combo del mapa a 100 px (≤480 px) y apretado extra a 90 px con leyenda a 0.55 rem (≤360 px); `.price-legend` no se parte (`flex-wrap: nowrap`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 56 → 57 y `?v=57` en los iconos (lo hace `bump-version.mjs`) |

### Cambiado

- Se movió el botón de limpiar filtros al mismo grupo que refrescar, de forma que las tres acciones quedan contiguas y dejan de ocupar una columna propia.
- El grupo del mapa deja de estirarse a todo el ancho de su fila (`.map-group` con `flex: 0 1 auto`): con su ancho natural la leyenda entra a su derecha.
- En ≤480 px el combo del mapa baja a 100 px y en ≤360 px a 90 px (con botones y leyenda algo más compactos), de modo que la leyenda comparte la última fila incluso en móviles muy estrechos; el toolbar queda en 3 filas en vez de 4.
- Se añadió separación entre filas (y entre columnas en móvil) y se impidió que la leyenda se parta por dentro, para que ocupe una sola línea.

### Por qué hacía falta

- Con el ✕ en su propia columna, el grupo se reservaba su `min-width` y empujaba a la leyenda verde/amarillo/rojo a una fila nueva en pantallas estrechas, dejando el toolbar con una línea de más.
- Los grupos se tocaban entre sí cuando el `flex-wrap` partía el toolbar en varias filas: sin separación vertical las filas parecían un único bloque apelotonado.

### Qué se hizo

- Se reorganizó el toolbar, se ajustó el CSS responsive del grupo del mapa, los combos y la leyenda, y se compactó el toolbar a 3 filas.
- Verificado con la suite completa (**244 tests**) y `check-syntax.mjs`.

- Versión **57**.

## [2026-12-10] — Refresco del catálogo de modelos: LLM7 y OpenRouter

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | LLM7: `defaultModel` `codestral-latest` → `gemma4:31b` y lista fija a `gemma4:31b`, `gpt-oss:20b`, `mistral-Nemo-Instruct-2407`. OpenRouter: `nemotron-3-super-120b-a12b:free` (retirado) → `nemotron-3.5-lightning:free` y `gemma-4-31b-it:free` |
| `index.html` | Los `<option>` de `#iaModelLlm7` y `#iaModelOpenrouter` al día, en orden alfabético y con el `defaultModel` marcado con `selected` |
| `docs/dev/chat-ia-modelos.md` | Tabla de última verificación por proveedor (LLM7 y OpenRouter hoy; Groq, Mistral, Google y NVIDIA siguen con la del 2026-09-26), historial de retiradas y comandos para re-verificar |
| `docs/dev/chat-ia.md` | El tope de `max_tokens` ya no se explica con `GLM-5.3-Flash`/`minimax-m2.7` (retirados): se describe el caso real de los `gpt-oss` *reasoning* |
| `README.md` | Ejemplo de la marca de agua con el modelo nuevo (`gemma4:31b`) |
| `docs/test/full_test.mjs` | Fixtures del chat IA con los modelos nuevos; los tests de «default», «último modelo» y «modelo desaparecido» siguen midiendo lo mismo |
| `sw.js`, `manifest.json` | `APP_VERSION` 55 → 56 y `?v=56` en los iconos (lo hace `bump-version.mjs`) |

### Cambiado

- Catálogo de LLM7 y OpenRouter actualizado en código, HTML, documentación y fixtures de tests.
- `docs/dev/chat-ia-modelos.md` recoge la verificación del 2026-12-10 para LLM7 y OpenRouter; Groq, Mistral, Google y NVIDIA no se tocaron porque no responden sin clave o el Worker ya no existe, y mantienen la verificación del 2026-09-26.
- `docs/dev/chat-ia.md` y `README.md` actualizados con el caso real de `gpt-oss` *reasoning* y el modelo de ejemplo `gemma4:31b`.

### Por qué hacía falta

- Se verificó el catálogo contra las APIs reales el 2026-12-10: **los tres modelos de LLM7 que usaba la app ya no existen** (`codestral-latest`, `GLM-5.3-Flash`, `minimax-m2.7`), y el default de OpenRouter (`nemotron-3-super-120b-a12b:free`) también había desaparecido.
- LLM7 es el único proveedor que funciona **sin clave** (el que usa la suite y el que prueba un usuario recién instalado). Con el default muerto, el primer mensaje fallaba si el catálogo remoto no llegaba a cargar.
- El `/models` de LLM7 marca cada modelo con `tier`: de 89 modelos solo **3** son `turbo` (acceso gratis). Sin volver a medirlo, la lista fija invitaba a elegir modelos que dan 403.

### Qué se hizo

- Se consultó `/v1/models` de LLM7 y `/api/v1/models` de OpenRouter (ambos públicos) y se probó un chat real contra los tres `turbo` de LLM7 con `Bearer unused`: `gemma4:31b` respondió en ~0,6 s y `gpt-oss:20b` en ~0,7 s. `gemma4:31b` pasa a default por ser el más nuevo (256k de contexto, visión, `reasoning: false`).
- Groq, Mistral y Google responden 401/403 sin clave, y el Worker de NVIDIA ya no existe (`Error 1042`), así que **no se tocaron**: quedan con la verificación del 2026-09-26 y así se dice en el documento.
- La cuota anónima de LLM7 es por IP y 24 h: tras varias llamadas devuelve `429 free token allowance has been reached`. Los tests no la consumen porque mockean `fetch`.
- Verificado con `node scripts/check-docs.mjs` (documentación sincronizada), `node check-syntax.mjs` (21/21 ficheros OK), la suite completa (**244 tests**: 237 HTTP + 7 file://, 244 ✅ 0 ❌) y `node scripts/bump-version.mjs` (`APP_VERSION` 55 → 56, `BUILD_TIME` 20261210-211213, `ASSETS` con los mismos 23 ficheros).

- Versión **56**.

## [2026-12-09] — AGENTS.md se parte por áreas y la documentación se autoverifica

| Cambio | Detalle |
|--------|---------|
| `AGENTS.md` | Pasa de 55,5k a ~11k caracteres (−80 %): workflow, reglas de oro, índice de documentación, módulos compartidos con el SW, comandos y tabla de archivos clave. El detalle se mueve, sin resumir, a `docs/dev/` |
| `docs/dev/*.md` (9) | `arquitectura`, `chat-ia`, `chat-ia-modelos`, `historico-cache`, `storage-db`, `build-assets`, `trampas`, `licencia-cla` y `playbooks`: cada uno se lee solo si se toca esa área |
| `docs/dev/playbooks.md` | Guías de "añadir X": un combustible, un proveedor de IA, una tarjeta de Config y un test |
| `scripts/check-docs.mjs` (nuevo) | Detecta deriva doc↔código: símbolos documentados que ya no existen, rutas y enlaces rotos, `npm run` sin script y cifras desfasadas (días de histórico, TTL, rings, tarjetas, paneles, iconos, vistas, paralelismo) |
| `package.json` | Nuevo script `npm run check-docs` |
| `docs/test/full_test.mjs` | Sección 17 suma el test que ejecuta `checkDocs()`; la suite pasa a **244 tests** (237 HTTP + 7 file://) |
| `docs/PUSH_NOTIFICATIONS.md` | Absorbe `docs/dev/push.md` (flujos, config, checklist) y queda como única verdad del push; un solo puntero en `AGENTS.md` |
| `README.md` | Comando `check-docs`, contador a 244 y fuera el número de líneas de `styles.css` (nunca se actualizaba) |
| `CONTRIBUTING.md` | Apunta a `docs/dev/` como detalle por área, además de `AGENTS.md` |
| `docs/test/TEST_PLAN.md` | Sección 17 con 5 tests, totales a **244 (237 + 7)** y arreglado el enlace roto a `PUSH_NOTIFICATIONS_QUICK_START.md` |

### Añadido

- `scripts/check-docs.mjs` y su comando `npm run check-docs`, que detectan deriva doc↔código.
- Nueve documentos de área en `docs/dev/` y el test de la sección 17 en `docs/test/full_test.mjs`.

### Cambiado

- `AGENTS.md` reducido a ~11k caracteres con el detalle movido a `docs/dev/`; `docs/dev/playbooks.md` con las guías de "añadir X".
- `docs/PUSH_NOTIFICATIONS.md` absorbe `docs/dev/push.md` como única verdad del push.
- `README.md`, `CONTRIBUTING.md` y `docs/test/TEST_PLAN.md` actualizados con el nuevo comando, contadores y enlace corregido.
- La regla de `bump` se afinó: un commit de **solo documentación** no sube `APP_VERSION`, porque forzaría una actualización del SW en todos los clientes sin motivo.

### Por qué hacía falta

- `AGENTS.md` se inyectaba entero en cada petición al agente (~14.000 tokens) y era el 80 % contexto irrelevante para el cambio en curso.
- Al partirlo en nueve documentos aparecía el riesgo contrario: nueve documentos que se quedan mentirosos en silencio. Los números volátiles (`~430 líneas`, contadores, tamaños de ring) ya estaban desfasados.
- `docs/dev/push.md` y `docs/PUSH_NOTIFICATIONS.md` contaban lo mismo con dos redacciones; en el siguiente cambio de push una se habría quedado atrás.

### Qué se hizo

- El corte fue **cortar y pegar**: cada frase movida se conserva literalmente. Un auditor comparó `0122f6d:AGENTS.md` contra `AGENTS.md` + `docs/dev/*.md`: 670 spans de código, 286 identificadores y 15 números con unidad, sin pérdidas. Solo se fusionaron duplicados (dos bloques de comandos, dos bullets de "Reset filtros") y se distribuyeron las "Decisiones técnicas clave" por su área.
- El push se unificó en `docs/PUSH_NOTIFICATIONS.md` con la checklist de suscripción que vivía en el documento de área.
- `check-docs.mjs` se apoya en `ALLOWED_SYMBOLS`/`ALLOWED_PATHS` para los anti-ejemplos (`dbClear`, `docs/mejoras-petrol.md`, `tabMap`…), de modo que documentar algo eliminado sigue siendo posible sin romper el test.
- Verificado con `node scripts/check-docs.mjs` (10 documentos: `AGENTS.md` + 9 de área, 478 símbolos únicos, rutas, enlaces, comandos y cifras OK), `node check-syntax.mjs` (21/21 ficheros OK) y la suite completa (**244 tests**: 237 HTTP + 7 file://, 244 ✅ 0 ❌). Sin cambios en `index.html`, `manifest.json` ni `sw.js`: **no** se ejecutó `npm run bump`.

- Versión **55**.

## [2026-12-09] — La API del Ministerio cambia de dominio

| Cambio | Detalle |
|--------|---------|
| `js/api.js` | `API_BASE` pasa a `https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes/` (antes `sedeaplicaciones.minetur.gob.es`) |
| `sw.js` | `API_HOST` apunta a `energia.serviciosmin.gob.es` y `API_BASE` usa la grafía `ServiciosRestCarburantes`; la ruta `url.hostname === API_HOST` sigue cacheando las respuestas de la API. `CACHE` sube a `gasolineras-v4` para purgar las respuestas del host retirado |
| `docs/test/full_test.mjs` | El fixture offline reconoce el host nuevo; sin esto los tests no inyectaban datos cuando la API real no respondía |
| `docs/API.md` | Base URL y los 22 ejemplos `curl` actualizados al dominio y la ruta nuevos |

### Cambiado

- El dominio base de la API pasa al nuevo host del Ministerio y se adopta la grafía publicada `ServiciosRestCarburantes`.
- `CACHE` sube de `gasolineras-v3` a `gasolineras-v4` para dejar de servir las respuestas del host viejo.
- El fixture offline de tests y la documentación de la API se alinean con el dominio nuevo.

### Corregido

- La app vuelve a obtener provincias, estaciones e histórico tras el movimiento del servicio por parte del Ministerio.

### Por qué hacía falta

- El host antiguo `sedeaplicaciones.minetur.gob.es` devuelve **503**, por lo que la app se quedaba sin provincias, sin estaciones y sin histórico aunque el resto del código estuviera bien.
- El Ministerio ha movido el servicio a `energia.serviciosmin.gob.es` con la misma estructura de endpoints (`Listados/Provincias/`, `EstacionesTerrestres/…`, `EstacionesTerrestresHist/…`, `PostesMaritimos/…`) y los mismos campos (`IDPovincia`, `ListaEESSPrecio`, `Fecha`…), así que no hacía falta tocar el parseo ni las gráficas.

### Qué se hizo

- Se cambió solo la base al dominio nuevo y la grafía `ServiciosRestCarburantes`; en el host nuevo responde igual con `REST` en mayúsculas, pero se adopta la forma publicada para no depender de una ruta heredada.
- Se dejaron intactos `js/compare.js` y `js/history.js` porque consumen la constante global `API_BASE` (definida en `js/api.js` en la página y en `sw.js` en el Service Worker).
- Se comprobó en vivo antes de tocar código: el host nuevo responde **200** con `Content-Type: application/json` y `Access-Control-Allow-Origin: *`, así que el `fetch` directo del navegador sigue funcionando sin proxy ni cambios de CORS.
- Verificación: `node scripts/bump-version.mjs` sube `APP_VERSION` 54 → 55 (`BUILD_TIME` 20261209-215101) y el test de `ASSETS` sigue cubriendo los 23 ficheros; `node check-syntax.mjs` da 21/21 ficheros OK; suite completa con **243 tests** (236 HTTP + 7 file://), 243 ✅ 0 ❌.

- Versión **55**.

## [2026-12-09] — Un solo CHANGELOG con la visión técnica y la funcional

| Cambio | Detalle |
|--------|---------|
| `CHANGELOG.md` | Absorbe `docs/mejoras-petrol.md`: cada entrada conserva su tabla de ficheros y verificación y suma las secciones funcionales (por qué, qué se hizo, decisiones y notas de producto). Se eliminan de las tablas las referencias al fichero absorbido |
| `docs/mejoras-petrol.md` | **Eliminado**. Su contenido vive ahora, entrada por entrada, en `CHANGELOG.md` con la misma fecha y orden |
| `README.md` | La tabla de documentación deja de enlazar `mejoras-petrol.md` y describe el CHANGELOG como historial con las dos visiones |
| `CONTRIBUTING.md`, `AGENTS.md` | Se actualiza el flujo de documentación: ya no hay que mantener dos historiales en paralelo, solo el CHANGELOG |

### Cambiado

- `CHANGELOG.md` unifica la visión técnica y la funcional en una sola entrada por cambio.
- Se elimina el documento separado `docs/mejoras-petrol.md` y se actualizan las referencias en la documentación.

### Por qué hacía falta

- `CHANGELOG.md` y `mejoras-petrol.md` contaban los mismos cambios con distinto nivel de detalle y las mismas fechas; mantenerlos en paralelo obligaba a duplicar cada entrada y a que los contadores de tests cuadraran en ambos.
- Un único documento con la tabla técnica y la explicación funcional conserva toda la información sin desincronizarse: el «qué cambió» y el «por qué» quedan en el mismo sitio.

### Qué se hizo

- Se emparejaron las 25 entradas de `mejoras-petrol.md` con su equivalente del CHANGELOG por fecha y título.
- De cada pareja se conserva la tabla de ficheros y la verificación del CHANGELOG, y se añaden las secciones funcionales que aportaba mejoras: **Qué se hizo**, **Lo que se evitó a propósito**, **Cómo funciona** y notas de producto.
- Los párrafos de «por qué» y «decisiones» casi idénticos se deduplican; si mejoras aportaba un matiz distinto, se mantiene. Las 13 entradas que solo existían en el CHANGELOG se quedan tal cual.
- Verificación: cambio solo de documentación (no toca `js/`, `css/`, `sw.js` ni `index.html`), así que `APP_VERSION` no cambia; la suite completa tras la fusión fue **243 tests** (236 HTTP + 7 file://), 243 ✅ 0 ❌; una auditoría automática contra el backup de `mejoras-petrol.md` confirmó que los 88 párrafos del documento absorbido tienen contenido equivalente en el CHANGELOG (solo difieren contadores de tests antiguos y reformulaciones del mismo motivo); y se comprobó que no quedan referencias a `docs/mejoras-petrol.md` en el repo.

- Versión **54**.

## [2026-12-08] — Documentación: roadmap fuera del README

| Cambio | Detalle |
|--------|---------|
| `docs/ROADMAP.md` | **Nuevo**: recoge las ideas futuras que estaban en el README (Chat IA y funcionalidades exploradas). Se quita «Comparativa entre modelos», ya entregada como pestaña General del chat |
| `README.md` | Se elimina la sección «Roadmap / Ideas futuras» del cuerpo y se enlaza el roadmap en dos sitios: el aviso superior (junto al enlace destacado al CHANGELOG) y la tabla de documentación. `docs/` pasa a describirse como «changelog, roadmap, push, mejoras y tests» |
| `CONTRIBUTING.md`, `AGENTS.md` | Se indica que las ideas de futuro viven en `docs/ROADMAP.md` y hay que actualizarlo al añadir o descartar una |

### Añadido

- Nuevo `docs/ROADMAP.md` con las ideas futuras y exploradas, sin la «Comparativa entre modelos» ya entregada.

### Cambiado

- El README deja de incluir el roadmap en el cuerpo y enlaza `docs/ROADMAP.md` en el aviso superior y en la tabla de documentación.
- `CONTRIBUTING.md` y `AGENTS.md` documentan que el roadmap vive en `docs/ROADMAP.md`.

### Por qué hacía falta

- El README mezclaba presentación, funcionalidades y una lista larga de ideas futuras que se desactualiza sola. Separar el roadmap deja el README centrado en qué es la app y cómo usarla, y da al CHANGELOG un enlace visible como fuente de novedades por versión.

### Qué se hizo

- Se extrajo el roadmap del README a `docs/ROADMAP.md` y se actualizaron los enlaces y referencias en README, `CONTRIBUTING.md` y `AGENTS.md`.
- Cambio solo de documentación: no toca `js/`, `css/`, `sw.js` ni `index.html`, así que no requiere `APP_VERSION` ni ejecutar el bump ni la suite.

- Versión **54**.

## [2026-12-08] — El popup ya no se abre con el mapa oculto (texto cortado al volver de la tabla)

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | Nueva `mapTabActive()`: `updateMarkers()` ya no abre el popup cuando el mapa está oculto (`tab-table`, IA, Config). Leaflet medía el contenido a 0 y, al cambiar a Mapa, el fondo blanco del popup recortaba las letras |
| `js/main.js` | El click en una fila de la tabla solo abre el popup y hace `panTo` si la pestaña activa tiene mapa; si no, se limita a seleccionar la estación |
| `js/controls.js` | Al pasar de la tabla al mapa se conserva `STATE.selectedId` y el popup se abre dentro del `setTimeout` posterior a `invalidateSize()`, ya con tamaño real. Se comprueba si hay popup abierto con `map._popup.isOpen()` (Leaflet no pone `_popup` a `null` al cerrar) |
| `docs/test/full_test.mjs` | **2 tests nuevos**: desde la tabla no se abre el popup con el mapa oculto y, al volver al mapa, el popup de la estación elegida se abre medido (sin contenido desbordado) |
| `README.md`, `CHANGELOG.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Documentación y contadores a **243 tests** (236 HTTP + 7 file://) |

### Añadido

- `mapTabActive()` en `js/map.js` y 2 tests nuevos en `docs/test/full_test.mjs`.

### Corregido

- El popup ya no se abre mientras el mapa está en `display:none` ni se mide a tamaño 0.
- Al volver de la tabla al mapa, el popup de la estación elegida se abre con su tamaño real y sin texto cortado.

### Por qué hacía falta

- Al pulsar una fila de la tabla se abría el popup del marcador aunque el mapa estuviera en `display:none`. Leaflet lo medía con tamaño 0 y, al cambiar a la vista Mapa, el fondo blanco salía con la altura mínima y cortaba las letras.

### Qué se hizo

- `mapTabActive()` evita abrir popups con el mapa oculto (click de fila y reconstrucción de marcadores); el click en fila solo abre popup y hace `panTo` si la pestaña activa tiene mapa.
- Al pasar de la tabla al mapa se conserva `STATE.selectedId` y el popup se abre después de `invalidateSize()`, con su tamaño real, comprobando si hay popup abierto con `map._popup.isOpen()`.
- Verificación: `node check-syntax.mjs` da 21/21 ficheros OK; suite completa con **243 tests** (236 HTTP + 7 file://) en verde; `node scripts/bump-version.mjs` sube `APP_VERSION` 53 → 54.

- Versión **54**.

## [2026-12-08] — Config: grupo IA con pestañas Claves / Pestañas / Prompts

| Cambio | Detalle |
|--------|---------|
| `index.html` | Las tarjetas «Claves API - IA», «Pestañas de IA» y «Prompts rápidos» se unifican en una sola tarjeta **🤖 IA** con tres pestañas (Claves API / Pestañas / Prompts), mismo diseño que las de **Caché de datos**. Los ids y el resto de campos no cambian |
| `css/styles.css` | Nuevas reglas `.config-ia-tabs` / `.config-ia-tab` (idénticas a las de caché y log) |
| `js/storage.js`, `js/main.js` | `initIaConfigTabs()` cambia de pestaña mostrando solo su panel; se inicializa junto a `initCacheTabs()` |
| `docs/test/full_test.mjs` | El test de prompts abre la pestaña Prompts antes de medir el auto-crecimiento (un panel oculto no tiene layout) |
| `README.md`, `CHANGELOG.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Documentación actualizada: Config pasa a **7 tarjetas** |

### Añadido

- `initIaConfigTabs()` para cambiar de pestaña dentro del nuevo grupo IA.

### Cambiado

- Las tres tarjetas de IA se unifican en una tarjeta **🤖 IA** con pestañas **Claves API**, **Pestañas** y **Prompts**, con el mismo diseño que las de **Caché de datos**; no se toca ningún id ni la lógica de claves, proveedores o prompts, solo dónde viven en el DOM.
- El test de prompts abre antes su pestaña para poder medir el auto-crecimiento.
- Config pasa a **7 tarjetas** en la documentación.

### Por qué hacía falta

- Config acumulaba tres tarjetas seguidas dedicadas a la IA, cada una con su cabecera y su bloque plegable. Agruparlas en una sola tarjeta con pestañas deja la lista más corta y mantiene cada ajuste a un clic, con el mismo aspecto que los tabs de Caché de datos.

### Qué se hizo

- Se unificaron las tres tarjetas en el grupo **🤖 IA** con pestañas y se inicializó `initIaConfigTabs()` junto a `initCacheTabs()`.
- Verificación: `node check-syntax.mjs` da 21/21 ficheros OK; suite completa con **241 tests** (234 HTTP + 7 file://) en verde; `node scripts/bump-version.mjs` sube `APP_VERSION` 52 → 53.

- Versión **53**.

## [2026-12-08] — La gráfica del popup del mapa se repinta con su tamaño real

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | `drawPopupPriceChart()` guarda siempre la serie en `canvas._chartData` y **no dibuja si el canvas no tiene layout** (popup cerrado, mapa oculto en otra pestaña o tab de Histórico inactivo): antes caía al tamaño de respaldo de `chartSetupCanvas()` (280×160) y la gráfica salía cortada al volver. Nueva `redrawPopupCharts()` y repintado en `popupopen`, al redimensionar la ventana y en el tab Histórico ya cargado |
| `js/controls.js` | Al volver a `tab-map`/`tab-both`, tras `invalidateSize()`, se llama a `redrawPopupCharts()` para pintar el popup con el tamaño definitivo |
| `js/main.js` | Al activar el tab Histórico de un popup ya cargado se fuerza el repintado (antes solo se cargaba la primera vez) |
| `docs/test/full_test.mjs` | **1 test nuevo**: con el tab oculto la gráfica no cambia de tamaño y `redrawPopupCharts()` la pinta con el ancho real |
| `README.md`, `CHANGELOG.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Documentación y contadores a **241 tests** (234 HTTP + 7 file://) |

### Añadido

- `redrawPopupCharts()` en `js/map.js` y 1 test nuevo en `docs/test/full_test.mjs`.

### Corregido

- La gráfica del popup ya no se pinta con el tamaño de respaldo (280×160) cuando el canvas no tiene layout, evitando que aparezca cortada o descuadrada al volver al mapa.

### Por qué hacía falta

- Si el histórico terminaba de cargar mientras el popup no se veía (cerrado o en otra pestaña), la gráfica se pintaba con el tamaño de respaldo de `chartSetupCanvas()` (280×160) y, al volver al mapa, aparecía cortada o descuadrada.

### Qué se hizo

- La serie se guarda siempre en `canvas._chartData` y solo se dibuja cuando el canvas tiene layout.
- `redrawPopupCharts()` repinta con el tamaño real al volver a la vista de mapa (tras `invalidateSize()`), al reabrir el popup (`popupopen`), al pulsar el tab Histórico ya cargado y al redimensionar la ventana.
- Verificación: `node check-syntax.mjs` da 21/21 ficheros OK; suite completa con **241 tests** (234 HTTP + 7 file://) en verde; `node scripts/bump-version.mjs` sube `APP_VERSION` 51 → 52.

- Versión **52**.

## [2026-12-08] — Config plegable y bloques de histórico destacados

| Cambio | Detalle |
|--------|---------|
| `index.html`, `js/storage.js`, `js/main.js` | Cada `.config-card` de Configuración es **colapsable**: su `<h3>` pasa a ser una cabecera clicable (también con teclado, Enter/Espacio) con un chevrón, y el contenido se envuelve en `.config-card-body`. Todos arrancan **plegados** y la nueva barra superior trae un botón (`#configToggleAllBtn`) que alterna «Abrir todos» / «Cerrar todos» |
| `css/styles.css` | Estilos del acordeón (cabecera, chevrón que gira al abrir, body oculto) y **cada provincia del histórico** pasa a ser una tarjeta con borde, fondo y cabecera tintada, con la lista de fechas dentro (antes solo había margen y las fechas no se distinguían del bloque) |
| `docs/test/full_test.mjs` | **2 tests nuevos**: los 9 bloques están plegados al entrar y las cabeceras abren su bloque (el botón pasa a «Cerrar todos»). Los tests que comprobaban la visibilidad de inputs de Config abren antes los bloques |
| `README.md`, `CHANGELOG.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Documentación y contadores a **240 tests** (233 HTTP + 7 file://) |

### Añadido

- Tarjetas colapsables en Config con cabecera clicable por teclado (Enter/Espacio), chevrón de estado y botón `#configToggleAllBtn` («Abrir todos» / «Cerrar todos»).
- 2 tests nuevos en `docs/test/full_test.mjs`.

### Cambiado

- Cada provincia del histórico de la ficha de caché pasa a ser una tarjeta propia (borde, fondo, cabecera tintada) con su lista de fechas dentro.
- Los tests que comprobaban inputs de Config abren antes los bloques; documentación y contadores a **240 tests**.

### Por qué hacía falta

- Config tenía nueve tarjetas seguidas y, con el histórico lleno, había que recorrer una lista larguísima para llegar a un ajuste; plegadas por defecto y con un botón para abrirlas todas se ve de un vistazo qué hay y se entra solo en lo necesario.
- En la ficha de caché, el histórico por provincia se veía como una sucesión de fechas sin grupo claro: no se distinguía dónde empezaba una provincia y dónde acababa.

### Qué se hizo

- Todas las tarjetas de Config son colapsables, arrancan plegadas y la barra superior trae un botón para abrir o cerrar todas a la vez; el contenido se envuelve en `.config-card-body`.
- Cada provincia del histórico es ahora una tarjeta propia con su cabecera y sus fechas dentro.
- Verificación: `node check-syntax.mjs` da 21/21 ficheros OK; suite completa con **240 tests** (233 HTTP + 7 file://) en verde; `node scripts/bump-version.mjs` sube `APP_VERSION` 50 → 51.

- Versión **51**.

## [2026-12-08] — Icono 🔄 del toolbar y desplegable de marcas hacia la izquierda

| Cambio | Detalle |
|--------|---------|
| `css/styles.css` | El icono **🔄** (`#refreshBtn`) pasa a tener el **mismo tamaño que la lupa** (`#searchToggleBtn`): 0.85 rem en escritorio y 0.95 rem en móvil (≤768px), donde antes se quedaba con el tamaño de texto de `.filter-group .btn` |
| `js/main.js` | El desplegable de marcas (`#brandFilterDropdown`) se abre alineado a la izquierda del botón y, si se saldría por la derecha de la ventana, **se alinea por el borde derecho** del botón para que se vean todos los valores. Se mide el ancho después de abrirlo (`offsetWidth`) con un margen de 4px |
| `CHANGELOG.md` | Documentación del cambio |

### Corregido

- El icono 🔄 del toolbar se ve con el mismo tamaño que la lupa en escritorio y móvil.
- El desplegable de marcas ya no se sale por la derecha de la ventana en pantallas estrechas: se alinea por el borde derecho del botón cuando no cabe.

### Por qué hacía falta

- El 🔄 compartía el tamaño de fuente de los botones con texto, así que en pantallas estrechas se leía peor que la lupa.
- Con la Marca como uno de los últimos grupos del toolbar, en ventanas estrechas el panel (mínimo 260px) se salía por la derecha y quedaban ocultas las marcas del final.

### Qué se hizo

- `#searchToggleBtn` y `#refreshBtn` comparten tamaño (0.85 rem en escritorio, 0.95 rem en móvil) en una sola regla, para que no vuelvan a desincronizarse.
- El panel de marcas se mide al abrirlo (`offsetWidth`) y, si `left + ancho` supera la ventana (margen de 4px), se alinea por el borde derecho del botón en vez de por el izquierdo; sigue abriéndose hacia la derecha cuando hay sitio.
- Verificación: `node check-syntax.mjs` da 21/21 ficheros OK; suite completa con **238 tests** (231 HTTP + 7 file://) en verde; `node scripts/bump-version.mjs` sube `APP_VERSION` 49 → 50.

- Versión **50**.

## [2026-12-06] — Changelog completo y revisión de datos personales

| Cambio | Detalle |
|--------|---------|
| `CHANGELOG.md` | Se añaden las etapas que faltaban del historial (**2026-06-20** a **2026-07-23**): versión inicial, Propuesta D, histórico de precios, tooltips, push v1/v2, Config de caché y logs, pestaña IA con 6 proveedores, contexto del chat, cancelar/editar y claves cifradas. El documento cubre ahora todas las releases relevantes |
| `CHANGELOG.md` | Se **elimina la clave privada VAPID** que estaba escrita en la entrada de push (la app no tiene backend y no la usa; solo queda documentada la clave pública, que no es un secreto) y se sustituye la ruta local de ejemplo (`file:///e:/Temp/...`) por una instrucción genérica |
| `docs/legal/CLA-firmas.json` | El correo del titular pasa de la dirección personal a `jblancoantelo@users.noreply.github.com`: la firma del CLA sigue siendo válida (nombre, login y fecha se mantienen) y deja de publicarse un correo privado |
| Cabeceras SPDX, `LICENSE`, `NOTICE`, `CONTRIBUTING.md`, `docs/legal/CLA.md`, `package.json` | **Se mantienen** el nombre y el copyright de Juan Blanco Antelo: son la atribución legal exigida por la AGPLv3 y el propio CLA, no datos accidentales. No se deben borrar sin actualizar a la vez `LICENSE`, `NOTICE` y la documentación legal |

### Cambiado

- El historial del changelog incorpora las etapas ausentes y queda completo.
- Se retiran de la documentación la clave privada VAPID y la ruta local de ejemplo; solo permanece la clave pública.
- El correo personal del registro de firmas se sustituye por un correo `users.noreply.github.com`.
- Se conserva la identidad del titular en las cabeceras SPDX y en los ficheros legales.
- Revisión de datos personales: no hay DNI/NIF, teléfono, dirección postal ni fecha de nacimiento en el código ni en la documentación; los formularios de `docs/legal/marca.md` y `docs/legal/CLA.md` solo tienen líneas en blanco para rellenar. El correo personal solo aparecía en `CLA-firmas.json` y en el historial de Git (autor de los commits): el primero ya está sustituido y el segundo no se puede cambiar sin reescribir el historial. El usuario público de GitHub (`jblancoantelo`) aparece en las URLs del README, `package.json` y la app: es una identidad pública, no un dato privado. `_dbg-assist.cjs` y `prototipos_opencode_deepseekv4.1flashfree/` son ficheros **sin seguimiento** (no entran en el repositorio); el primero contiene una ruta local de desarrollo y no debería commitearse.

### Por qué hacía falta

- El changelog no recogía todas las releases relevantes y, además, publicaba una clave privada VAPID y un correo personal que no debían estar en el repositorio.

### Qué se hizo

- Se completaron las etapas que faltaban del historial y se revisaron los datos personales presentes en el código y la documentación.
- Verificación: `node check-syntax.mjs` 21/21 ficheros OK; suite completa **238 tests** (231 HTTP + 7 file://) en verde; `node scripts/check-cla.mjs jblancoantelo` da firma válida (1 firma).
- Al ser un cambio solo de documentación y del registro de firmas, `APP_VERSION` no cambia porque ningún asset del precaché se ve afectado.

- Versión **49**.

## [2026-12-06] — Histórico inmutable, refresco manual y ficha de caché detallada

| Cambio | Detalle |
|--------|---------|
| `js/state.js` | `HISTORY_DAYS_MIN/MAX/DEFAULT` y **`HISTORY_RETENTION_DAYS = HISTORY_DAYS_MAX`** (180) como fuente única: combos, chat IA, purga y retención cambian a la vez si se toca el último valor de `HISTORY_DAYS_OPTIONS` |
| `js/history.js` | La caché del histórico pasa a ser **inmutable**: una fecha con precios no se vuelve a pedir ni se sobrescribe jamás (ni con 🔄) y solo se escriben fechas dentro del rango. Las respuestas `200` vacías **no** se guardan como precios: se marcan en `histfail_<idProv>_<dd-mm-aaaa>` con reintento (10 min red/5xx, 1 h recientes, 24 h antiguas). Nuevos `histmeta_` (ficha pequeña con estaciones y bytes), `HISTORY_FETCH_STATS` (`received`/`empty`/`errors`/`missing`), `refreshHistoryByProvinceId()` con `force` y **`pruneHistoryCache()`** (borra lo anterior a hoy − 180 días, marcadores caducados y meta huérfanos) |
| `js/db.js` | `PROVINCES_CACHE_TTL_DAYS = 7` compartido por validación y ficha de caché. `dbPut()`/`dbDelete()` resuelven en el **commit** de la transacción (`oncomplete`), no en `onsuccess`. Nuevos `dbGetMany()`/`dbDeleteMany()`: leen o borran varias claves en **una sola transacción** |
| `js/api.js` | `fetchProvinceData(provincia, { force, keepFilters, fitBounds })` devuelve si fue bien y conserva filtros/pestaña/zoom al refrescar; nuevo `refreshCurrentData()` (🔄: datos vivos frescos + huecos del histórico + purga). `apiFetch()` enciende el aviso rojo con red caída o 5xx y lo apaga en cuanto el servidor responde (cualquier status < 500). `clearLiveCache()`, `clearHistoryCache()`, `deleteCacheEntry()` y `deleteProvinceHistory()`; `clearCache()` sigue borrando todo |
| `js/storage.js` | `renderProvinceCacheInfo()` rediseñada: resumen de entradas y tamaño, uso del sitio con barra vivos/histórico, datos vivos con **caducidad de cada entrada** (`prov_*` y `provinces_list`), histórico por provincia y fecha (más reciente primero) con ✕ individual, retención visible y «sin datos» para los `histfail_` o fichas huérfanas; la ficha solo se pinta al abrir Config (la etiqueta de caducidad de la barra se actualiza aparte). localStorage agrupado y **claves de IA enmascaradas**. `populateHistoryDaysSelect()` genera el combo de días |
| `index.html`, `js/map.js` | Botón **🔄** junto a 🔍, `<span id="apiStatus">` junto a la expiración, `#chartMeta` bajo la gráfica y combos de días **generados** desde `HISTORY_DAYS_OPTIONS` (ya no hay `<option>` a mano) |
| `js/table.js`, `js/map.js`, `js/ai-chat.js` | Nota «N de M días con datos» bajo la gráfica (modal y popup), mensajes que distinguen API caída / sin publicación / estación sin precios, y cachés en memoria con `stats`/`missing` (huecos no aplazados) para no dar por completa una descarga que acaba de fallar |
| `js/main.js`, `css/styles.css` | Arranque con purga, 🗑️ con confirmación, persistencia de `historyDays` y estilos de la ficha (`.cache-*`), aviso rojo y spinner del 🔄 |
| `docs/test/full_test.mjs` | **15 tests nuevos** (sección 19): inmutabilidad, fecha no repetida, 200 vacío, 503, estadísticas, 🔄, purga en el límite, ficha de caché, borrado por fecha, enmascarado de claves y aviso rojo. `formatBytes()` con coma decimal. Fixture local de emergencia si la API devuelve 503/CORS: el wrapper intenta siempre la petición real y avisa por consola cuando usa datos de prueba |
| `README.md`, `docs/API.md`, `docs/PUSH_NOTIFICATIONS.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Documentación y contadores a **238 tests** (231 HTTP + 7 file://) |

### Añadido

- Retención unificada de 180 días (`HISTORY_RETENTION_DAYS`) y purga de lo anterior a `hoy − 180 días`, marcadores caducados y meta huérfanos.
- Ficha de caché detallada: uso del sitio con barra vivos/histórico, caducidad por entrada viva, histórico por provincia y fecha con ✕ individual y claves de IA enmascaradas.
- Borrado selectivo de caché viva e histórico (`clearLiveCache()`, `clearHistoryCache()`, `deleteCacheEntry()`, `deleteProvinceHistory()`).
- Botón **🔄** (`refreshCurrentData()`) junto a 🔍 y aviso rojo de API caída con `apiStatus`.
- Nota «N de M días con datos» en la gráfica del modal y del popup; `histmeta_` evita leer los `hist_` grandes y `formatBytes()`/`formatCacheDate()` viven en `helpers.js`.
- `dbGetMany()`/`dbDeleteMany()` para leer o borrar varias claves en una sola transacción.

### Cambiado

- Lo publicado en el histórico es intocable: no se vuelve a pedir, no se sobrescribe y no caduca; solo se completan las fechas que faltan.
- `HISTORY_DAYS_MAX` es el último valor de `HISTORY_DAYS_OPTIONS`: cambiar 180 en `state.js` actualiza combos, IA, refresco y retención, y los dos combos se generan en JS.
- `fetchProvinceData()` devuelve si fue bien y conserva filtros, pestaña y zoom al refrescar; `dbPut()`/`dbDelete()` resuelven al commit de la transacción.
- Documentación y contadores actualizados a 238 tests.

### Corregido

- Las respuestas `200` vacías dejan de guardarse como precios; los huecos se marcan en `histfail_` con reintento y el 🔄 los reintenta en el momento.
- Un `dbGet` inmediato podía leer el valor anterior y la fila borrada reaparecía en Config; ahora se espera al commit de la transacción.
- Los fallos de red y 5xx se distinguen de «el Ministerio aún no ha publicado»: el aviso rojo solo se enciende con red caída o 5xx (no con un `404` de un día sin publicar) y se apaga con cualquier status < 500.
- Las listas vacías heredadas se descartan y se sustituyen por la respuesta buena.

### Por qué hacía falta

- La API devuelve `503` o listas vacías con cierta frecuencia. La app guardaba esa lista vacía como si fuera un precio (`if (cached && cached.data)` da `true` para `[]`), no la volvía a pedir nunca y luego avisaba de «insuficientes datos». Un fallo de red tampoco se distinguía de que el Ministerio aún no hubiera publicado: los `404/503` se ignoraban en silencio. Además, la caché no se podía inspeccionar (solo decía «N entradas») ni borrar un día concreto sin borrarlo todo.

### Qué se hizo

- **Lo publicado es intocable** y **un vacío no es un precio**: no se escribe `hist_` con listas vacías y las heredadas se sustituyen.
- **Huecos marcados con reintento** (10 min red/5xx, 1 h reciente, 24 h antiguo); el 🔄 los ignora y reintenta en el momento.
- **Purga automática** al arrancar y al terminar el 🔄. El botón 🔄 trae datos vivos frescos sin esperar al TTL, rellena huecos y purga **sin perder** filtros, pestaña ni zoom.
- **Aviso rojo** que se apaga con la siguiente respuesta correcta y **ficha de caché** con resumen de entradas/tamaño, caducidad por entrada viva y borrado fecha a fecha.
- Decisiones: `HISTORY_DAYS_MAX` deriva del último valor de `HISTORY_DAYS_OPTIONS`; `dbPut()`/`dbDelete()` esperan al commit; las entradas antiguas sin `histmeta_` muestran el tamaño como «—» y se pueden borrar desde la ficha, mientras las nuevas ya nacen con su detalle.
- Verificación: `node check-syntax.mjs` 21/21 ficheros OK; suite completa **238 tests** (231 HTTP + 7 file://) en verde; `APP_VERSION` 47 → **49**.

- Versión **49**.

## [2026-11-15] — Ajustes de UI del comparador: alineación, teclado e iconos

| Cambio | Detalle |
|--------|---------|
| `css/styles.css` | `.compare-controls` pasa a `align-items: flex-start`: las etiquetas «Litros» y «Favoritas» quedan a la misma altura. En ≤768 px los iconos del toolbar (`#favToggleBtn`, `#pushNotifBtn`, `#compareBtn`, `#geolocBtn`, `#searchToggleBtn`, `#resetFiltersBtn`) suben a 0.95 rem. Los emoji de combustible, provincia, localidad, marca y mapa van en `.filter-ico` (0.9 rem, 1 rem en móvil) y los puntos verde/amarillo/rojo de la leyenda pasan de 6 a 7 px |
| `index.html` | El emoji de cada filtro se envuelve en `<span class="filter-ico">` para agrandarlo sin tocar el texto en mayúsculas; se quita el `style` inline del botón ✕ |
| `js/compare.js` | `openCompareModal()` ya **no** hace foco en `#compareLiters`: en móvil abría el teclado nada más abrir la modal |
| `docs/test/full_test.mjs` | El test 18.2 comprueba además que al abrir el foco **no** queda en los litros |
| `README.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Notas de alineación, teclado e iconos |

### Cambiado

- Los controles del comparador se alinean arriba para que «Litros» y «Favoritas» coincidan en altura.
- Los iconos del toolbar se agrandan en móvil y los emoji de los filtros pasan a `.filter-ico`, sin depender de estilos inline.
- Los puntos de la leyenda crecen de 6 a 7 px y la documentación recoge las notas de alineación, teclado e iconos.

### Corregido

- Al abrir el comparador en móvil el foco caía en `#compareLiters` y desplegaba el teclado; ahora el foco no queda en los litros y el test 18.2 lo verifica.

### Por qué hacía falta

- En móvil, enfocar el campo de litros al abrir el modal hacía saltar el teclado; además, las etiquetas de los controles no quedaban alineadas y los iconos del toolbar y los emoji de filtro se veían demasiado pequeños en pantallas estrechas.

### Qué se hizo

- Se alinean los controles, se agrandan los iconos del toolbar y los emoji (`.filter-ico`) y se aumentan los puntos de la leyenda.
- `openCompareModal()` deja de enfocar `#compareLiters` y el test 18.2 comprueba que el foco no queda ahí.
- Verificación: `node check-syntax.mjs` 21/21 ficheros OK; suite completa **223 tests** (216 HTTP + 7 file://) en verde en el primer commit de UI; el segundo ajuste (tamaños de iconos y puntos) es solo CSS/HTML y no se volvió a pasar por petición expresa. `APP_VERSION`: 45 → **47** (46 con el primer ajuste y 47 con el segundo).

- Versión **47**.

## [2026-11-14] — Comparador de precios por litros en las favoritas

| Cambio | Detalle |
|--------|---------|
| `js/compare.js` | **Nuevo**. Modal del comparador: coge las N primeras favoritas, resuelve sus datos (provincia ya cargada → caché → API), aplica el combustible del filtro activo y calcula el total de X litros. Ordena de más barata a más cara y resume el ahorro |
| `index.html` | Botón **🧮** junto a la campana (solo icono) + markup del modal (`compareOverlay`, `compareModal`, litros, contador de favoritas y cuerpo) + `<script src="js/compare.js">` antes de `main.js` |
| `css/styles.css` | Estilos del comparador: overlay y modal centrados (`z-index` 20000/20001), tarjetas con extremos en verde/rojo, stepper de favoritas y ajustes en ≤480 px |
| `js/state.js`, `js/storage.js`, `js/main.js` | `STATE.compareLiters: 25` y `STATE.compareCount: 5` entran en `saveState()`/`loadState()`; `initCompare()` engancha los eventos al arrancar |
| `docs/test/full_test.mjs` | **Nuevos tests 18.1-18.7**: botón icono junto a la campana, aviso sin favoritas, 5 tarjetas ordenadas con extremos, 50 L duplica los totales, litraje persistido en `gasolineras_state`, contador de favoritas 5→2→3 y combustible del filtro + cierre con ✕ |
| `README.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Funcionalidad, convenios y contadores a **223 tests** (216 HTTP + 7 file://) |

### Añadido

- Comparador de precios por litros en una modal centrada, con `js/compare.js` como nuevo asset del precaché.
- Botón **🧮** junto a la campana y markup asociado (`compareOverlay`, `compareModal`, litros, contador de favoritas y cuerpo).
- Estado persistente `STATE.compareLiters: 25` y `STATE.compareCount: 5` en `saveState()`/`loadState()`, más `initCompare()` en el arranque.
- Estilos propios con overlay y modal centrados (`z-index` 20000/20001), tarjetas con extremos verde/rojo, stepper de favoritas y ajustes en ≤480 px.
- Tests 18.1-18.7 y documentación con contadores a **223 tests**.

### Cambiado

- El toolbar suma el botón del comparador solo con icono; `index.html` carga `js/compare.js` antes de `main.js`.
- `README.md`, `docs/test/TEST_PLAN.md` y `AGENTS.md` recogen funcionalidad, convenios y contadores.

### Por qué hacía falta

- Comparar dos o tres gasolineras obligaba a abrir cada detalle y multiplicar a mano el precio por los litros. El comparador lo hace en una sola vista, con el combustible que ya tienes filtrado y tus favoritas, que es justo lo que se consulta al decidir dónde repostar.

### Qué se hizo

- El botón **🧮** abre la modal, que coge las **5 primeras favoritas** y deja cambiar cuántas entran con −/+ (o escribiendo el número); el valor se recuerda entre sesiones.
- Litros editables con **25 L** por defecto: cambiar el litraje recalcula los totales al momento y también se guarda.
- Usa el precio de `getSelectedFuelPrice()`, es decir, **el filtro de combustible activo y los descuentos por marca**, igual que la tabla; si el filtro es un grupo o «Todos», cada tarjeta muestra el combustible real usado (`getSelectedFuelName()`) para que el total no sea ambiguo.
- Ordena las tarjetas de más barata a más cara, marca la más barata en verde y la más cara en rojo, y resume el ahorro en € y %.
- Las favoritas de otra provincia se resuelven con `getCachedProvinceData()` y, si no hay caché, con una llamada a la API por provincia, sin cambiar la provincia cargada. Sin favoritas, el modal explica cómo marcarlas y desactiva el contador.
- Decisiones: el número de favoritas y el litraje viven en `STATE` y `gasolineras_state` para recordarse tras F5; no se reutiliza el panel de detalle porque es una comparación **entre** estaciones, y no se comparan todas las gasolineras de la provincia sino solo las favoritas.
- Verificación: `node check-syntax.mjs` 21/21 ficheros OK; suite completa **223 tests** (216 HTTP + 7 file://), 7 nuevos; `APP_VERSION` 44 → **45** (nuevo asset `js/compare.js` en `ASSETS`).

- Versión **45**.

## [2026-11-08] — El TTL de caché deja de resetearse a 12 h al reabrir la app

| Cambio | Detalle |
|--------|---------|
| `js/state.js` | **Nuevo** `STATE.cacheTtl: 12`: el TTL pasa a ser estado de la app, no solo un valor del DOM |
| `js/storage.js` | `saveState()` guarda `cacheTtl` en `gasolineras_state`; `getCacheTtl()` usa el input y, si no existe o no es válido, cae a `STATE.cacheTtl` en vez de forzar 12 |
| `js/main.js` | `loadState()` restaura `STATE.cacheTtl` **y el valor del input** antes del `setPushConfig()` inicial (era el que sobrescribía IndexedDB con 12); el `change` del input actualiza `STATE` y llama a `saveState()`; el bloque de arranque también sincroniza el input por si no hay estado guardado |
| `docs/test/full_test.mjs` | **Nuevos tests 12.3 y 12.4**: cambiar el TTL a 24 h → se persiste en localStorage → tras F5 el input, `STATE.cacheTtl` y el `push_config` de IndexedDB siguen en 24 h. Al terminar el test se devuelve a 12 |
| `README.md`, `docs/test/TEST_PLAN.md` | Contadores a **216 tests** (209 HTTP + 7 file://) |

### Añadido

- `STATE.cacheTtl: 12` como parte del estado de la app y persistencia de `cacheTtl` en `gasolineras_state`.
- Tests 12.3 y 12.4 para la persistencia del TTL entre recargas.

### Corregido

- El TTL de caché deja de volver a 12 h al reabrir la app: `loadState()` restaura `STATE.cacheTtl` y el input antes del `setPushConfig()` inicial, y `getCacheTtl()` cae a `STATE.cacheTtl` en vez de forzar 12.
- El `change` del input actualiza `STATE` y guarda el estado, y el arranque sincroniza el input aunque no haya estado guardado.

### Por qué hacía falta

- El input `#cacheTtl` tenía `value="12"` en el HTML y **nadie** lo restauraba al arrancar. Su único `change` volcaba el valor en el `push_config` de IndexedDB, pero el arranque siguiente leía el DOM (12), lo escribía en IndexedDB y machacaba el valor guardado. Ahora el TTL va en `saveState()`/`loadState()` como `checkInterval` y `priceFallDays`.

### Qué se hizo

- `cacheTtl` pasa a `STATE.cacheTtl` y entra en `saveState()`/`loadState()`, igual que `checkInterval` y `priceFallDays`, que sí se recordaban.
- La restauración ocurre **antes** del sync inicial a IndexedDB; era ese orden el que provocaba el machaque.
- `getCacheTtl()` mantiene el input como fuente mientras exista, pero ya no fuerza 12 si el elemento no está disponible: usa `STATE.cacheTtl`.
- No se migró el valor antiguo de IndexedDB porque cada arranque lo había sobrescrito ya con 12: se prioriza que el valor elegido sobreviva a partir de ahora, con test de regresión incluido.
- Verificación: `node check-syntax.mjs` 20/20 ficheros OK; suite completa **216 tests** (209 HTTP + 7 file://), 2 nuevos.

- Versión **44**.

## [2026-10-31] — Guía para registrar la marca en la OEPM

| Cambio | Detalle |
|--------|---------|
| `docs/legal/marca.md` | **Nuevo**. Guía completa: búsqueda de anterioridades (Localizador OEPM, TMview, EUIPO eSearch), clases **9 y 42** con las listas de productos/servicios listas para pegar, tasas vigentes desde el 1-abr-2026 (**127,88 €** la 1.ª + **82,84 €** la 2.ª = **210,72 €** por vía electrónica), paso a paso en la sede, plazos (**2 meses** de oposición, **12/20 meses** de resolución), obligaciones (uso en 5 años, renovación a 10) y alternativa EUIPO (900 € las dos clases) |
| `docs/legal/README.md` | La marca deja de ser un «pendiente» y enlaza a la guía, con el resumen (denominativa, clases 9 y 42, 210,72 €) |
| `README.md` | `docs/legal/marca.md` en la tabla de documentación |

### Añadido

- Guía completa de registro de marca en `docs/legal/marca.md`: búsqueda de anterioridades, clases 9 y 42 con listas listas para pegar, tasas vigentes, trámite, plazos, obligaciones y alternativa EUIPO.

### Cambiado

- `docs/legal/README.md` deja de listar la marca como «pendiente» y enlaza a la guía con su resumen.
- `README.md` incorpora `docs/legal/marca.md` a la tabla de documentación.

### Por qué hacía falta

- La AGPL deja el código libre por diseño: cualquiera puede hacer un fork legal y publicarlo. Lo que **no** puede es llamarlo igual. Sin una marca registrada, un fork puede usar «Localiza tu Gasolinera» y confundir a los usuarios, y al vender el negocio no hay ningún activo de propiedad industrial que transmitir. El `NOTICE` ya avisa de que la licencia no concede derechos de marca, pero un aviso no sustituye a un registro.

### Qué se hizo

- **Búsqueda de anterioridades** obligatoria de facto (Localizador de la OEPM, TMview y EUIPO eSearch), con las variantes a buscar (`localiza`, `localizatu`, `gasolinera`) y cómo interpretar cada resultado; la tasa no se devuelve si la marca se deniega.
- **Clases 9 y 42** con las listas redactadas y listas para pegar, más las opcionales (35 si hay publicidad, 38 casi nunca).
- **Tasas reales** desde el 1-abr-2026: 127,88 € + 82,84 € = **210,72 €** por vía electrónica (247,93 € en papel), frente a los 900 € de la EUIPO.
- **Trámite completo**: sede electrónica con Cl@ve/certificado, publicación en el BOPI, 2 meses de oposición y 12 meses de resolución sin incidencias (20 con oposiciones); después, uso real en 5 años o caducidad, renovación cada 10, vigilancia del BOPI y qué hacer si un fork usa el nombre.
- No se documenta un «registro exprés» ni se dan por buenas las cifras de blogs: las tasas se contrastaron con el cuadro oficial de la OEPM en vigor desde el 1 de abril de 2026 y las de la EUIPO con su tarifa en línea.
- Verificación: suite completa **214 tests** (207 HTTP + 7 file://), sin cambios: solo documentación; `APP_VERSION` no se toca porque ningún asset del precaché ha cambiado.

- Versión **43**.

## [2026-10-30] — Licencia AGPLv3 + CLA: el proyecto se puede vender y aceptar contribuciones

| Cambio | Detalle |
|--------|---------|
| `LICENSE` | **Nuevo**. Texto íntegro de la **GNU AGPLv3** (copia literal de gnu.org, 661 líneas, sin modificar) |
| `NOTICE` | **Nuevo**. Copyright, cómo obtener el código fuente y licencias de los terceros (Leaflet, teselas, datos del Ministerio, proveedores de IA) |
| `docs/legal/CLA.md` | **Nuevo**. CLA v1.0: licencia **no exclusiva, perpetua, irrevocable y transferible** + derecho expreso de **relicenciamiento** (incluida licencia propietaria) + patentes + derechos morales. Anexos individual y corporativo |
| `docs/legal/README.md` | **Nuevo**. Qué permite y qué no la AGPL, escenarios de venta, cláusula 13 en una PWA y checklist previo a vender |
| `docs/legal/CLA-firmas.json` | **Nuevo**. Registro de firmas del CLA (una entrada por login de GitHub) |
| `CONTRIBUTING.md` | **Nuevo**. Entorno, reglas que no se pueden romper, estilo, PRs y proceso de firma del CLA |
| `scripts/check-cla.mjs` | **Nuevo**. `node scripts/check-cla.mjs <login>` (0 firmado / 1 sin firmar) y `--list`. Añadido a `check-syntax.mjs` |
| `.github/workflows/cla.yml` | **Nuevo**. En PRs de forks: comenta y falla si el autor no ha firmado. Usa `pull_request_target` **sin hacer checkout del código del PR** (solo descarga el JSON de firmas como dato) |
| `package.json` | `license` de `ISC` a **`AGPL-3.0-only`**; autor, descripción y keywords; script `check-cla` |
| 26 ficheros fuente | Cabecera **SPDX** `AGPL-3.0-only` + copyright (`js/*.js`, `sw.js`, `css/styles.css`, `index.html`, `offline.html`, `workers/`, `scripts/`, `docs/test/`) |
| `index.html` + `css/styles.css` | **Enlace «Código fuente (AGPLv3)»** en Config → Actualización de la app: la app se usa por red, así que la cláusula 13 obliga a ofrecer el fuente a los usuarios |
| `README.md` | Badges de licencia y CLA, tabla de documentación ampliada, sección **Contribuir** y sección **Licencia** reescrita (antes decía ISC) |

### Añadido

- `LICENSE` (texto literal de la AGPLv3), `NOTICE` y cabecera **SPDX** en los 26 ficheros fuente: el copyright queda claro fichero a fichero.
- `docs/legal/CLA.md` con anexos individual y corporativo, `docs/legal/CLA-firmas.json` como registro de firmas, `CONTRIBUTING.md` y `docs/legal/README.md` con escenarios de venta y checklist previo a vender.
- `scripts/check-cla.mjs` + workflow `cla.yml`: el bot avisa en la PR si falta la firma, ejecutándose con `pull_request_target` **sin hacer checkout del código de la PR** para que el token de escritura nunca ejecute código de un fork.
- Enlace **«Código fuente (AGPLv3)»** en Config → Actualización de la app, para cumplir la cláusula 13 sin depender de que el usuario busque el repositorio.

### Cambiado

- `package.json` pasa de `ISC` a **`AGPL-3.0-only`**, con autor, descripción, keywords y script `check-cla`.
- `README.md` suma badges de licencia y CLA, amplía la tabla de documentación, añade la sección **Contribuir** y reescribe la sección **Licencia** (antes decía ISC).

### Por qué hacía falta

- El `package.json` declaraba `ISC`, pero no había fichero `LICENSE`, ni aviso de copyright, ni ninguna vía para que terceros aportaran código. Con un proyecto que se quiere poder **vender** en el futuro eso es un problema doble: sin licencia explícita nadie sabe qué puede hacer con el código, y sin CLA cualquier aportación externa quedaría atada a la licencia pública, de modo que una edición comercial futura tendría que excluirla o pedir permiso a cada contribuyente.

### Qué se hizo

- **AGPLv3 y no MIT**: la app se sirve por red, así que la AGPL obliga a quien la modifique y la ofrezca como servicio a publicar su código y a la vez **permite cobrar** por el software, el alojamiento o el soporte. Se fija como `AGPL-3.0-only` (no `or-later`) para no ceder el control sobre versiones futuras de la licencia.
- **El CLA, en una frase**: el contribuyente **conserva su copyright** y concede una licencia **no exclusiva, perpetua, irrevocable y transferible** con derecho a **relicenciar** —incluida una licencia propietaria—, el modelo de doble licencia de MySQL, Qt o Grafana. Se descartó la cesión de copyright porque en España la cesión en exclusiva tiene límites (art. 46 TRLPI) y espanta a contribuyentes y empresas sin aportar nada extra.
- Se añadieron los ficheros legales, el script y el workflow de verificación del CLA, las cabeceras SPDX en los 26 ficheros fuente, el enlace de código fuente en Config y la documentación de escenarios de venta (SaaS, venta del repo, edición «Pro» cerrada) y checklist previo a vender.
- **Pendiente recomendado**: registrar la marca en la OEPM, ya que la licencia no concede derechos de marca.
- Verificación: `node check-syntax.mjs` 20/20 ficheros OK; suite completa **214 tests** (207 HTTP + 7 file://); `node scripts/check-cla.mjs --list`: 1 firma (titular).

- Versión **43**.

## [2026-10-11] — Móvil: modo apaisado, 5 columnas en vertical y PWA que se actualiza sola

| Cambio | Detalle |
|--------|---------|
| `manifest.json` | `orientation` de `portrait-primary` a **`any`**: la PWA instalada ya gira a apaisado |
| `css/styles.css` | En ≤480px se **elimina el ocultado de las columnas Localidad y Calle**: `.table-wrap` deja crecer la tabla (`width: max-content; min-width: 100%`) y añade **scroll horizontal**, así en un móvil vertical se ven las 5 columnas |
| `index.html` | **Recarga automática al activarse un SW nuevo**: listener de `controllerchange` → `location.reload()` (una sola vez), para no quedarse con el CSS/JS viejos ya parseados en memoria |
| `sw.js` | **`manifest.json` network-first**: el fetch intenta la red, guarda la última copia en caché y en caída usa la cacheada. Motivo: con el precaché de siempre, al reinstalar Android seguía leyendo el manifest viejo (orientation…) |

### Cambiado

- La PWA instalada pasa a `orientation: any` y ya gira a apaisado.
- En ≤480px las columnas Localidad y Calle dejan de ocultarse: `.table-wrap` crece (`width: max-content; min-width: 100%`) y se desplaza con scroll horizontal para mostrar las 5 columnas en vertical.
- `index.html` recarga una sola vez al activarse un SW nuevo mediante `controllerchange`.
- `manifest.json` se sirve **network-first** en `sw.js`: intenta la red, guarda la última copia y en caída usa la cacheada.

### Corregido

- La PWA instalada se quedaba con el manifest y los assets viejos: al reinstalar Android releía el manifest del precaché y seguía aplicando `portrait-primary`; ahora el manifest es network-first y la app recarga al tomar el control el SW nuevo.

### Por qué hacía falta

- En un móvil vertical las columnas Localidad y Calle se ocultaban a ≤480px para que la tabla cupiese, pero el usuario perdía justo los datos que distinguen una gasolinera de otra. Además la PWA instalada se quedaba con el manifest y los assets viejos: Android relee el manifest al reinstalar desde el precaché, así que forzar la orientación `portrait-primary` incluso después de cambiarla seguía rompiendo en apaisado.

### Qué se hizo

- **La tabla se adapta, no se corta**: se eliminó el `display: none` de las columnas 4 y 5 en ≤480px y el contenedor `.table-wrap` se desplaza con scroll horizontal; en vertical se ven las 5 columnas.
- **La actualización llega sola**: `sw.js` ya pedía el nuevo `sw.js` con `reg.update()`, pero al activarse el SW nuevo (`skipWaiting` + `clients.claim()`) los CSS/JS viejos seguían parseados en memoria y el usuario veía una mezcla; ahora `index.html` escucha `controllerchange` y hace un solo `location.reload()` cuando el SW nuevo toma el control.
- `manifest.json` pasa a network-first en el SW: intenta la red, guarda la última copia y en caída usa la cacheada.
- Verificación: `node check-syntax.mjs` 19/19 ficheros OK; suite completa **208 tests** (201 HTTP + 7 file://); `node docs/test/full_test.mjs`: 208 ✅ 0 ❌.

- Versión **39**.

## [2026-10-11] — La gráfica histórica llega hasta el día actual

| Cambio | Detalle |
|--------|---------|
| `js/history.js` | **Nuevo** `currentStationFuelPrice(station, fuelName)`: precio en vivo de la estación para el combustible o grupo pedido, con la misma prioridad que `getStationHistory()` |
| `js/history.js` | **Nuevo** `appendTodayPrice(series, station, fuelName)`: añade `{ date: hoy, price }` al final de la serie de la gráfica si la última fecha no es ya hoy |
| `js/table.js` | `loadChartForFuel()` (panel de detalle) pasa la serie por `appendTodayPrice()` |
| `js/map.js` | `loadPopupChartForFuel()` (gráfica del popup) igual |

### Añadido

- `appendTodayPrice()` añade el punto de hoy con el **precio en vivo** de la estación (`currentStationFuelPrice()`, con la misma prioridad de combustibles que `getStationHistory()`, incluidos los grupos).
- No duplica la fecha si el histórico ya llega a hoy y no pinta nada si la estación no tiene precio para ese combustible.

### Cambiado

- Ambas gráficas (detalle y popup) pasan la serie por `appendTodayPrice()`; comparten el motor de `js/history.js`, así que el punto de hoy entra solo en las dos.

### Por qué hacía falta

- La API del Ministerio publica el histórico con un día de retraso, así que la serie del modal y del popup acababa ayer: el tooltip no llegaba al precio de hoy y la tendencia se veía cortada en el último dato publicado.

### Qué se hizo

- Se añadió el precio en vivo como último punto de la serie sin duplicar la fecha ni pintar puntos vacíos.
- Verificación: suite completa con **208 tests** (201 HTTP + 7 file://), sin tests nuevos porque ambas gráficas ya comparten el motor de `js/history.js`.

- Versión **36**.

## [2026-10-08] — Mapa: 10 vistas con respaldo de proveedor, nombres de A a Z y clave CARTO

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | **Nuevo `TILE_CONFIGS`**: cada vista tiene una lista `urls` de proveedores (Calle→CARTO→Esri Street→OSM, Oscuro→CARTO Dark→Esri Dark Gray, Satélite→dos hosts de Esri, Topográfico→Esri Topo→OpenTopoMap→OSM…). Tras **4 tiles fallidos** sin ninguno cargado se pasa al siguiente proveedor |
| `js/map.js` | **Nuevo `TILE_URL_PREFERRED`**: recuerda el proveedor que funcionó en la sesión, así no se reintenta el host caído en cada cambio de vista |
| `js/map.js` | Vista **Hybrid** ("Satélite con nombres"): overlay de etiquetas de Esri sobre el satélite |
| `js/map.js` | **Clave CARTO** (`?key=`) en Calle y Oscuro: sin ella sus raster devuelven un tile de marca de agua con status 200 (ETag `wm-`) que **no** dispara `tileerror`, así que el respaldo no llegaba a actuar |
| `js/map.js` | **NatGeo** con `maxNativeZoom: 12` — solo tiene datos reales hasta z12, antes pintaba un lienzo vacío en zoom alto |
| `js/state.js` | `selectedTile` pasa de `street` a **`satellite`**: el satélite es la vista por defecto |
| `index.html` | 10 opciones (`satellite`, `hybrid`, `street`, `standard`, `hot`, `cycling`, `dark`, `topo`, `natgeo`, `relief`) **en orden alfabético** por etiqueta; "Sat. nombres" renombrada a "Satélite con nombres". `#mapStyle` ampliado a 145px (125 en móvil) |
| `css/styles.css` | Combo de vistas más ancho |
| `docs/test/full_test.mjs` | Tests de la sección Mapa: catálogo completo, `satellite` por defecto aunque no sea la primera opción, etiquetas A-Z, respaldo al fallar el proveedor principal, todas las vistas se aplican al elegirlas y la clave en las URLs de CARTO |
| `.github/workflows/demo-secret.yml` | **Nuevo**: workflow manual que lee el secreto `API_KEY` del repositorio con `env:` y muestra solo su longitud (el valor aparece enmascarado en el log). Ejemplo de cómo pasar secretos sin volcarlos en los logs |

### Añadido

- Respaldo de proveedores por vista en `TILE_CONFIGS` (cambio al siguiente tras 4 tiles fallidos) y memoria del proveedor que funcionó en la sesión (`TILE_URL_PREFERRED`).
- Vista **Hybrid** (etiquetas de Esri sobre el satélite) y workflow de ejemplo `.github/workflows/demo-secret.yml` (`API_KEY` enmascarado, solo se muestra su longitud).
- Tests nuevos en la sección Mapa.

### Cambiado

- 10 vistas con etiquetas en orden alfabético, "Sat. nombres" renombrada a "Satélite con nombres", combo `#mapStyle` más ancho (145px; 125px en móvil), vista por defecto `satellite` en `js/state.js`.
- Urls de CARTO con `?key=` en Calle y Oscuro y `maxNativeZoom: 12` en NatGeo.

### Por qué hacía falta

- La vista Calle se quedaba **en gris** cuando el host de CARTO no devolvía tiles: no había ningún respaldo, así que un bloqueo o caída dejaba la vista inutilizable. Y con las URLs de CARTO **sin `?key=`** el problema era peor: su raster devuelve un tile de marca de agua con status **200** (ETag `wm-`) que no dispara `tileerror`, así que un respaldo por errores no habría llegado a actuar.

### Qué se hizo

- Cada vista admite varios proveedores y salta al siguiente si el primero falla; si un proveedor funciona queda recordado en la sesión.
- Se añadió la clave de CARTO, se limitó NatGeo a su zoom nativo y se ordenaron las 10 vistas alfabéticamente.
- Verificación: suite completa con **208 tests** (201 HTTP + 7 file://), 7 nuevos en la sección Mapa (`node docs/test/full_test.mjs`: 208 ✅ 0 ❌).

- Versión **35**.

## [2026-10-08] — Historial de conversación por proveedor en localStorage

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Nuevo** `AI_CHAT_HISTORY_PREFIX = 'gasolineras_ai_chat_'`: cada pestaña guarda sus mensajes en una **clave propia** (`gasolineras_ai_chat_llm7`, …, `_general`) como `[{role, content}]` con el Markdown original, máx. 100 mensajes (`AI_CHAT_HISTORY_MAX = 100`) |
| `js/ai-chat.js` | **Nuevo** `persistAiChat()` vuelca solo los mensajes reales (user/assistant, con `data-raw`): errores, loading y el `.empty` no se guardan. Se llama en `handleAiSend()` (tras el usuario y tras la respuesta), `handleAiGeneralSend()`/`generalAsk()` y `editAiMessage()` |
| `js/ai-chat.js` | **Nuevo** `restoreAiChatHistory()` en `initAiChat()`, antes del chequeo de chat vacío (`children.length === 0`), que reconstruye con `addAiMessage()` (Markdown + botón ✎) |
| `js/ai-chat.js` | **Nuevo** `clearAiChatHistory()` + delegación del botón 🗑 en `initAiChat()` |
| `index.html` | Botón 🗑 (`.ia-clear-btn`, `data-iaclear`) en la fila `.ia-config` de los 8 paneles (General y los 7 proveedores) |
| `css/styles.css` | `.ia-clear-btn` alineado a la derecha de la fila de configuración |
| `js/storage.js` | Sin cambios: las claves nuevas aparecen solas en Config → Caché → `localStorage` (prefijo `gasolineras_`) con su ✕ |

### Añadido

- Persistencia del chat IA en `localStorage` con una clave por pestaña (`gasolineras_ai_chat_<proveedor>`), hasta 100 mensajes `[{ role, content }]` con el **Markdown original** de `data-raw`.
- Restauración al abrir la app con `addAiMessage()` (Markdown renderizado, `data-raw` y botón ✎, sin lógica de pintado duplicada).
- Botón 🗑 (`.ia-clear-btn`, `data-iaclear="<proveedor>"`) en los 8 paneles, enganchado una sola vez en `initAiChat()`; `clearAiChatHistory()` borra su clave, vacía el contenedor y repone el `.empty`.

### Cambiado

- `persistAiChat()` solo guarda `.ia-msg.user` y `.ia-msg.assistant`: errores, avisos, "Pensando..." y `.empty` no se recargan al abrir la app. Se llama en `handleAiSend()` tras el usuario (una pregunta sobrevive a un fallo o a Cancelar) y tras la respuesta, en `handleAiGeneralSend()`/`generalAsk()` con la clave `general`, y en `editAiMessage()` (que borra ese mensaje y los posteriores).

### Por qué hacía falta

- Los mensajes vivían **solo en el DOM**: al recargar (F5) cada pestaña volvía a su mensaje de bienvenida y la conversación entera se perdía. Y como las 8 pestañas comparten pantalla, tampoco había ninguna forma de limpiar el chat de un proveedor concreto sin esperar a que se fuera.

### Qué se hizo

- Una clave por proveedor permite borrar una sin tocar las demás y que las 8 aparezcan solas en Config → Caché → `localStorage` con su ✕.
- `restoreAiChatHistory()` se llama en `initAiChat()` **antes** del chequeo `children.length === 0`, para no crear la bienvenida encima.
- Verificación: `node check-syntax.mjs` 19/19 ficheros OK; suite completa **201 tests** (194 HTTP + 7 file://), 4 nuevos (clave por proveedor sin tocar las demás, mensajes internos fuera del historial, reconstrucción con Markdown + botón editar, y botón 🗑 por pestaña que borra solo su proveedor); `testAiChat()` limpia las claves `gasolineras_ai_chat_`; `node docs/test/full_test.mjs`: 201 ✅ 0 ❌.

- Versión **32**.

## [2026-10-07] — Modelos en orden alfabético y último modelo recordado por proveedor

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Nuevo** `sortAiModelEntries()`: `populateAiModelSelect()` pinta la lista fija + el catálogo remoto **ordenado por la etiqueta visible** con `localeCompare(…, 'es')` insensible a mayúsculas. Ordenar por el id agruparía la lista por prefijo de proveedor (`moonshotai/`, `z-ai/`, `nvidia/…`) |
| `js/ai-chat.js` | `initAiChat()` repuebla cada desplegable al cargar (vacía antes `select.value` para que no se quede con la primera opción del HTML) mezclando la caché de catálogo, así el orden vale desde el primer pintado |
| `index.html` | Los `<option>` de los 6 proveedores van ya en orden alfabético y el `defaultModel` viene marcado con `selected` (ya no hace falta que sea el primero) |
| `js/ai-chat.js` | **Nuevo** `AI_LAST_MODEL_KEY = 'gasolineras_ai_last_models'` con `loadAiLastModels()`, `saveAiLastModel()`, `lastAiModel()` y `restoreAiLastModel()` |
| `js/ai-chat.js` | `saveAiLastModel()` se llama en `handleAiSend()` **al enviar**, no al mover el desplegable: lo recordado es el modelo con el que se respondió por última vez |
| `js/ai-chat.js` | `populateAiModelSelect()` elige, sin selección previa, el último modelo del proveedor y, si ya no está en la lista, el `defaultModel`. Con selección previa se conserva como antes |
| `js/ai-chat.js` | La clave es `{ proveedor: modelo }` en `localStorage`, así que aparece en Config → Caché → `localStorage` y se puede borrar desde ahí |

### Añadido

- Orden alfabético de modelos en los desplegables mediante `sortAiModelEntries()` (por etiqueta visible, no por id).
- Memoria del último modelo usado por proveedor en `gasolineras_ai_last_models` (`loadAiLastModels()`, `saveAiLastModel()`, `lastAiModel()`, `restoreAiLastModel()`).

### Cambiado

- Los `<option>` de los 6 proveedores en `index.html` ya van ordenados alfabéticamente y `defaultModel` lleva `selected`; `initAiChat()` repuebla cada desplegable al cargar mezclando la caché del catálogo para que el orden valga desde el primer pintado.
- `saveAiLastModel()` se guarda al enviar en `handleAiSend()`, no al mover el desplegable; al poblar sin selección previa se restaura el último modelo y, si desapareció de la lista, se vuelve al `defaultModel`.

### Por qué hacía falta

- Los `<option>` venían en el orden en que se escribieron, así que un modelo nuevo o uno del catálogo remoto aparecía donde tocaba y no había forma de encontrar rápido uno concreto. Además, al reabrir la app todos los proveedores volvían a su `defaultModel` aunque se hubiera estado usando otro.

### Qué se hizo

- El desplegable mezcla lista fija y catálogo remoto ordenados por la etiqueta visible con `localeCompare(…, 'es')`; la clave `{ proveedor: modelo }` en `localStorage` se puede borrar desde Config → Caché → `localStorage`.
- Verificación: `node check-syntax.mjs` 19/19 ficheros OK; suite completa **180 tests** (173 HTTP + 7 file://), 5 nuevos (orden con catálogo remoto, `defaultModel` sin selección previa, guardado del modelo enviado, restauración de último modelo de lista fija y de catálogo remoto, y vuelta a `defaultModel` si desaparece). Test ajustado: `defaultModel` ya no se compara con el primer `<option>`, se comprueba que **existe y viene elegido**. `node docs/test/full_test.mjs`: 180 ✅ 0 ❌.

- Versión **27**.

## [2026-10-04] — NVIDIA: la URL del proxy se valida antes de hacer fetch

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Nuevo** `aiProxyUrlIssue(url)` → `'nourl'` / `'placeholder'` / `'invalid'` / `'nosubdomain'` / `''`, y `aiProxyUrlIssueMessage()` con la explicación de cada motivo. `placeholder` detecta `<…>`; `nosubdomain` es `*.workers.dev` con tres etiquetas; Chromium **no** lanza con espacios en el host sino que los percent-codifica (`mi%20proxy`, que tampoco resuelve) |
| `js/ai-chat.js` | Se valida **antes** de cualquier fetch: `aiProviderUrl()` lanza con el motivo (fuera del `try` del `send()` de NVIDIA, para que `aiFetchError()` no le añada el sufijo `— proxy: …`), `aiProxyDiagnostics()` responde `kind: 'invalidurl'` + `issue` sin tocar la red (el botón 🔎 Probar explica qué pegar), `isAiProviderReady('nvidia')` devuelve `false` (el chat avisa y `refreshAiModels()` responde `nokey` con **0 fetch**), `updateAiStatus()` avisa y `autoRefreshAiModels()` rotula el desplegable |
| `js/ai-chat.js` | **Nuevo** `markAiProxyUrlInput()`: el campo de Config se pinta rojo/verde con el motivo en el `title`. `AI_PROXY_URL_ISSUES` da la versión corta para los rótulos |
| `js/ai-chat.js` | **Nuevo** `AI_PROXY_NVIDIA_SHAPE = 'https://petrol-nvidia-proxy.mi-cuenta.workers.dev'` sustituye al placeholder `<tu-subdominio>` en todos los mensajes (`mi-cuenta` se lee como ejemplo, no como algo que copiar) |
| `index.html` | Config → IA explica que la URL por defecto es **un ejemplo**, que hace falta una cuenta de Cloudflare (gratuita) y que el resto de proveedores no dependen del proxy. Placeholder del campo con la forma real |
| `workers/wrangler.toml` | Comentario corregido: la URL que imprime `wrangler deploy` es `https://<name>.<subdominio>.workers.dev`, no `https://<name>.workers.dev` |

### Añadido

- `aiProxyUrlIssue()`, `aiProxyUrlIssueMessage()`, `AI_PROXY_URL_ISSUES`, `markAiProxyUrlInput()` y la constante de forma real `AI_PROXY_NVIDIA_SHAPE`.
- Aviso de `updateAiStatus()`: `⚠️ URL sin el subdominio de tu cuenta — ve a Config → IA` en vez de `✅ Proxy por defecto`; «🔎 Probar» explica qué pegar sin llegar a la red.

### Cambiado

- La URL del proxy se valida antes de cualquier petición en `aiProviderUrl()`, `aiProxyDiagnostics()`, `isAiProviderReady()`, `refreshAiModels()`, `updateAiStatus()` y `autoRefreshAiModels()`; el campo de Config se colorea con el motivo en el `title`.
- El botón ↺ y el valor de ejemplo se mantienen; Config → IA aclara que la URL por defecto es un ejemplo y requiere cuenta gratuita de Cloudflare; comentario de `workers/wrangler.toml` corregido.

### Por qué hacía falta

- `AI_PROXY_NVIDIA_DEFAULT = 'https://petrol-nvidia-proxy.workers.dev'` **no puede existir**: Cloudflare publica cada Worker como `<worker>.<subdominio-de-la-cuenta>.workers.dev`, así que el valor de ejemplo solo tiene tres etiquetas y su host nunca resuelve. El chat de NVIDIA moría siempre con *"NetworkError when attempting to fetch resource"* y el mensaje de ayuda devolvía un placeholder literal (`https://petrol-nvidia-proxy..workers.dev`, el `<tu-subdominio>` vacío), que no sirve si no tienes cuenta de Cloudflare — y sin cuenta no hay despliegue posible.

### Qué se hizo

- Sin una URL con subdominio no hay nada que consultar, así que se dice antes de fetchear en vez de dejar un error de red sin contexto o estados verdes falsos.
- Verificación: suite completa **174 tests** (167 HTTP + 7 file://), 11 nuevos: 2 de `aiProxyUrlIssue()` (URL de ejemplo y distinción `placeholder`/`nourl`/`invalid`/sin esquema), 6 de integración (NVIDIA no listo con el valor de ejemplo, estado del panel, rótulo del desplegable, color del campo, errores del chat y del catálogo con el motivo en vez de `NetworkError`, 0 peticiones), 1 de «🔎 Probar» (sin red con URL de ejemplo o placeholder) y 2 de reescritura (`petrol-nv.workers.dev` → `petrol-nv.mi-cuenta.workers.dev`). `node docs/test/full_test.mjs`: 174 ✅ 0 ❌.

- Versión **23**.

## [2026-10-04] — Motor gráfico unificado, histórico compartido con el SW y precaché generado

| Cambio | Detalle |
|--------|---------|
| `js/chart-core.js` | **Nuevo**: primitivas de canvas compartidas por las dos gráficas — `chartSetupCanvas()` (devicePixelRatio + fallback a los atributos `width`/`height` si la pestaña oculta no da layout), `chartScale()`, `chartAxes()`, `chartMinMax()`, `chartIndices()` y `drawTooltip()` |
| `js/chart-engine.js` | `drawPriceChart()` pasa de ~90 líneas a las primitivas de `chart-core.js`. El tooltip se dibuja una sola vez (antes `drawPopupTooltip()` era una copia) |
| `js/map.js` | `drawPopupPriceChart()` usa `chartSetupCanvas()`, `chartIndices()` y `chartMinMax()`; el hover llama al `drawTooltip()` compartido |
| `js/history.js` | **Nuevo**: fuente única del histórico (página + chat IA + SW): `formatDateDDMMYYYY()`, `sortHistoryDates()`, `historyDateList()`, `fetchHistoryByProvinceId()` (caché IndexedDB + lotes de 3) y `getStationHistory()` |
| `js/api.js` | Se quedan solo `fetchProvinceHistory()` (nombre → id de provincia) y `apiFetch()`. `formatDateDDMMYYYY`, `sortHistoryDates` y `getStationHistory` salen de aquí |
| `sw.js` | `importScripts` añade `js/history.js` y borra `fetchProvinceHistorySW()` / `getStationHistorySW()` (≈90 líneas duplicadas con el comparador de fechas arreglado) |
| `index.html` | `js/history.js` se carga tras `js/db.js` y `js/chart-core.js` antes de `js/chart-engine.js` |
| `js/storage.js` | **Nuevo** `createRingLog(max)`: `push()` (descarta la más antigua al llegar a `max`), `all()` (devuelve copia), `clear()` y `load()` (recorta a `max`) |
| `js/api.js` | `API_LOG[]` → `API_LOG_RING` (30). Los errores de red guardan además `error: e.message` |
| `js/push-notifications.js` | `PUSH_LOG[]` → `PUSH_LOG_RING` (30) |
| `scripts/sync-sw-assets.mjs` | **Nuevo**: reconstruye el bloque `// assets:start … // assets:end` de `sw.js` desde `index.html` + `manifest.json` (con el patrón `"src":`), con orden estable (html → manifest → css → js → iconos) y **error si algún `importScripts` no queda precacheado** |
| `scripts/bump-version.mjs` | Llama a `syncAssets()` antes de subir `APP_VERSION`, así que un script nuevo entra en el precaché por el mismo comando |
| `package.json` | Scripts `test`, `bump`, `sync-assets` y `check-assets` (antes `npm test` fallaba con "no test specified") |
| `check-syntax.mjs` | Ampliado: valida los `scripts/*.mjs` con `node --check` sobre una copia temporal y los `<script>` **inline** de `index.html` (donde se registra el SW), que ningún test alcanzaba |
| `sw.js` | `ASSETS` regenerado (21 ficheros, ya sin editar a mano) y `APP_VERSION` 18 → 19 |
| `js/api.js` | **Corregido** "Limpiar caché" no borraba nada: `dbGetAllKeys()` y `dbDelete()` se llamaban sin el nombre del store → `NotFoundError` tragado por el `catch`. Ahora `storeName` siempre como primer argumento (`dbGetAllKeys('cache')`, `dbDelete('cache', key)`) en `clearCache()` y `renderCacheInfo()` |
| `js/push-notifications.js` | **Corregido** log de push muerto: al migrarlo al ring quedó `if (PUSH_LOG.length > 30)` referenciando el array borrado → `ReferenceError` en cada `logPushEvent()`; línea eliminada, `PUSH_LOG_RING` es el único estado |
| `js/main.js` | **Corregido** logs no se restauraban tras F5: `window.API_LOG_RING.load(...)` falla porque las `const` de nivel superior de un script clásico no están en `window`; se referencian por su identificador con `typeof … !== 'undefined'` |
| `scripts/sync-sw-assets.mjs` | **Corregido** `icons/icon-512.svg` quedaba fuera del precaché porque el sync solo leía `index.html` (ese icono solo se declara en `manifest.json`); ahora el precaché incluye los 4 iconos. El check de assets comprueba siempre `importScripts` (antes solo si la lista había cambiado) y `--check` no escribe pero sí valida |

### Añadido

- `js/chart-core.js` con las primitivas de canvas compartidas y `js/history.js` como fuente única del histórico (descarga, caché y serie por estación).
- `createRingLog(max)` en `js/storage.js` con `push()`/`all()`/`clear()`/`load()` para `API_LOG_RING` y `PUSH_LOG_RING` (30 entradas); `all()` devuelve copia y `load()` recorta a `max` al restaurar.
- `scripts/sync-sw-assets.mjs` y scripts npm `test`, `bump`, `sync-assets`, `check-assets`; `check-syntax.mjs` valida `scripts/*.mjs` y los `<script>` inline de `index.html`.

### Cambiado

- `drawPriceChart()` y `drawPopupPriceChart()` usan las primitivas compartidas; el tooltip se dibuja una sola vez con `drawTooltip()`. `chartIndices()` evita solapamiento de etiquetas en 60 días y en el popup de 7.
- `sw.js` importa `js/history.js` con `importScripts` y elimina sus copias; `js/api.js` conserva solo `fetchProvinceHistory()` y `apiFetch()`; `js/history.js` se carga tras `js/db.js` antes de `js/chart-engine.js`. `historyRequest()` delega en `apiFetch()` cuando existe (queda en el log de la API) y cae a `fetch` en el SW.
- `API_LOG[]`/`PUSH_LOG[]` migrados a `API_LOG_RING`/`PUSH_LOG_RING`; el ring guarda de más antiguo a más reciente y el render hace `.slice().reverse()`.
- `ASSETS` regenerado (21 ficheros) y `APP_VERSION` 18 → 19.

### Corregido

- "Limpiar caché" no borraba nada por argumentos desordenados en `dbGetAllKeys()`/`dbDelete()`; test que siembra claves y comprueba que desaparecen.
- Log de push muerto por referencia al array antiguo y logs sin restaurar tras F5 por buscar las `const` en `window`.
- `icons/icon-512.svg` fuera del precaché y check de `importScripts` que no siempre se ejecutaba.
- Eliminado código muerto (`updateDetail()`, `isLocalStorageAvailable()`, `dbClear()`).

### Por qué hacía falta

- El histórico de precios estaba implementado **tres veces**: en `api.js` para la página, en `sw.js` para el chequeo de push y con otro comparador de fechas dentro del chat de IA. Las dos gráficas (detalle y popup del mapa) tenían el mismo código de canvas duplicado, incluido el tooltip. El precaché del Service Worker estaba escrito a mano y se desincronizó dos veces. El `sort()` del SW ordenaba `dd-mm-aaaa` como texto y el unary `+` del año desaparecía (`new Date(ya, …)`), una bomba de relojería en las fechas.

### Qué se hizo

- Un solo motor de gráficas (`js/chart-core.js`) y un solo histórico (`js/history.js`) importado por el SW, lo que **prohíbe** que cliente y SW vuelvan a divergir. `sortHistoryDates()` sustituye a los dos comparadores (el del SW usaba `new Date(ya, …)` sin el unary `+`). Se borran ≈90 líneas del SW y ≈100 de `api.js`.
- `chartSetupCanvas()` cae a los atributos `width`/`height` cuando el canvas no tiene layout (pestaña oculta); antes la gráfica medía 0 y no se veía hasta cambiar de tab.
- `scripts/sync-sw-assets.mjs` reconstruye `ASSETS` desde `index.html` + `manifest.json` y falla si algún `importScripts` no queda precacheado (pasó con `js/ai-chat.js`); `npm run bump` regenera y sube `APP_VERSION` en un paso; `npm run check-assets` verifica sin escribir y un test falla si la lista queda desfasada.
- Verificación: suite completa **163 tests** (156 HTTP + 7 file://), 10 nuevos (7 de ring logs: conservar últimas N, copia de `all()`, recorte de `load()`, vaciado de `clear()`, `logPushEvent()` registra + persiste + pinta, orden inverso en la UI y restauración de 30 entradas; 3 de build: `ASSETS` cubre `index.html`/`manifest.json`, todo lo importado está precacheado y formato de `APP_VERSION`/`BUILD_TIME`); `node check-syntax.mjs` 19/19 OK; `node docs/test/full_test.mjs`: 163 ✅ 0 ❌.

- Versión **19**.

## [2026-09-27] — La app dice si la URL del proxy de NVIDIA es la buena

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Nuevo** `aiProxyDiagnostics(provider, urlOverride)`: un `GET /v1/models` **sin coste de tokens** que clasifica el resultado en `dns` (el host no existe), `notfound` (el host responde pero no hay Worker), `nokey` (Worker sin `NVIDIA_API_KEY`), `badauth` (401/403), `quota` (429), `http<status>` y `ok` con el nº de modelos, con una explicación en castellano de qué revisar en cada caso |
| `index.html` | Botón **🔎 Probar** (`iaProxyTestBtn`) y su cuadro de estado (`iaProxyTestStatus`) junto a `iaProxyNvidia`. Si la comprobación va bien, guarda la URL, refresca el estado del panel e invalida el catálogo |
| `js/ai-chat.js` | **Nuevo** `aiFetchError(provider, err)`: en los proveedores `viaProxy` un host inexistente solo produce "Failed to fetch", así que el `send()` de NVIDIA lo reescribe con la URL usada, la forma que debe tener y dónde cambiarla |
| `js/ai-chat.js` | `fetchAiModels()` con `viaProxy` ahora diagnostica antes de lanzar: el fallo del catálogo nombra el motivo en vez de mostrar un error de red |
| `js/ai-chat.js` | El mensaje de `dns` recuerda que `tu-subdominio` en la documentación es un literal: la URL real la imprime `wrangler deploy` |

### Añadido

- `aiProxyDiagnostics(provider, urlOverride)` con explicación por resultado: `dns` (host inexistente y forma de URL correcta), `notfound` (subdominio equivocado), `nokey` (Worker sin `NVIDIA_API_KEY`), `badauth` (NVIDIA rechazó la clave, típico tras rotarla sin volver a publicarla), `quota` (429: el proxy está bien, es cuota) y `ok` ("el proxy responde con N modelos").
- Botón `iaProxyTestBtn` + estado `iaProxyTestStatus`: si responde bien, guarda la URL, actualiza el estado del panel e invalida el catálogo de modelos.
- `aiFetchError()` para el `send()` de NVIDIA: "No se pudo conectar con el proxy de NVIDIA en <url> … la URL que imprime wrangler deploy tiene esta forma: …".

### Cambiado

- `fetchAiModels()` con `viaProxy` diagnostica antes de propagar, así que el fallo del catálogo también explica la causa.
- El botón ↺ Usar la predefinida y el valor por defecto se mantienen: solo se añadieron la comprobación y los mensajes.

### Por qué hacía falta

- La URL por defecto (`https://petrol-nvidia-proxy.workers.dev`) casi nunca es la buena: Cloudflare da a cada cuenta su propio subdominio de `workers.dev`, así que lo que imprime `wrangler deploy` es `https://petrol-nvidia-proxy.<tu-subdominio>.workers.dev`. Con la URL equivocada el chat moría con un seco "Failed to fetch" y el catálogo no cargaba, sin decir qué mirar.

### Qué se hizo

- Se añadió un diagnóstico sin coste de tokens y mensajes descriptivos en el chat y en el catálogo, sin tocar el botón de restablecer ni el valor por defecto.
- Verificación: suite completa **152 tests** (0 fallos), 5 nuevos sobre el diagnóstico (host inexistente, 404 sin Worker, Worker sin clave, 401/403, 429, OK con nº de modelos) y el error descriptivo en el chat y en el catálogo.

- Versión **18**.

## [2026-09-27] — Histórico de la IA con los rangos del modal + URL NVIDIA por defecto

| Cambio | Detalle |
|--------|---------|
| `js/state.js` | **Nuevo**: `HISTORY_DAYS_OPTIONS = [7, 14, 21, 30, 60, 90, 180]` y `HISTORY_DAYS_DEFAULT = 14`, la misma lista que los combos de la app |
| `js/ai-chat.js` | `resolveAiHistoryDays(userText)`: si la pregunta trae rango explícito (`60 días`, `21 jornadas`, `6 semanas` ×7, `3 meses` ×30, `1 año`, `semestre` → 180) se respeta, si no se usa el seleccionado en el modal (`STATE.historyDays`), y siempre se acota al rango de la app (7–180 días) |
| `js/ai-chat.js` | `getAiHistoryData(days)`: reutiliza `window._historyCache` (modal de detalle y popup del mapa) si cubre el rango pedido, y guarda `window._aiHistoryCache` para no repetir descargas al ampliarlo. Un rango menor recorta la caché en memoria en vez de volver a pedir fechas (**0 peticiones** adicionales) |
| `js/ai-chat.js` | `aiHistoryFuelName()`: con el modal de histórico abierto se usa su combustible (`#historyFuel`), si no el filtro de la app. `stationSeries()` ahora llama a `getStationHistory()`, o sea **la misma serie que dibuja la gráfica**, con soporte de grupos de combustibles y descuento por marca |
| `js/ai-chat.js` | `stationHistoryBlock()` añade el precio actual con tu descuento, la media, el mínimo/máximo con fecha y la variación, e indica el grupo de combustibles usado |
| `js/ai-chat.js` | El bloque del periodo declara el rango usado y si lo estás viendo ("los que has pedido" o "el que tienes seleccionado en el histórico de la app") |
| `js/ai-chat.js` | `wantsStationHistory()` también dispara con un rango explícito, no solo con palabras clave: "¿cuál era el precio hace 3 meses?" ya no se queda sin datos |
| `js/api.js` | `sortHistoryDates()`: las fechas del Ministerio (`dd-mm-aaaa`) no ordenan bien con `sort()` ("29-08" > "01-09"); el comparador correcto se comparte con `getStationHistory()` y con el chat |
| `js/ai-chat.js` | Corrección de las flechas: `📉` para la mayor bajada y `📈` para la mayor subida del periodo (estaban invertidas) |
| `sw.js` | `APP_VERSION` 16 → 17 |
| `js/ai-chat.js` | `AI_PROXY_NVIDIA_DEFAULT = 'https://petrol-nvidia-proxy.workers.dev'`: si no hay nada en `gasolineras_ai_nvidia_proxy` se usa esa, así que el proveedor funciona sin configurar nada |
| `index.html` | Botón **↺ Usar la predefinida** (`iaProxyResetBtn`) junto al campo `iaProxyNvidia`, valor inicial y aviso de que la URL cambia al desplegar el Worker |
| `js/ai-chat.js` | Estado del proveedor: "✅ Proxy por defecto (cámbialo en Config → IA)" o "✅ Proxy configurado"; cambiar o restablecer la URL invalida el catálogo de modelos cacheado y refresca los desplegables |

### Añadido

- `HISTORY_DAYS_OPTIONS = [7, 14, 21, 30, 60, 90, 180]` y `HISTORY_DAYS_DEFAULT = 14` en `js/state.js`.
- En el histórico de la IA: rango dinámico en la pregunta, reutilización de `window._historyCache` con `window._aiHistoryCache`, mismo combustible del modal (`#historyFuel`), misma serie que la gráfica (`getStationHistory()`), bloque con precio actual con descuento por marca, media, mínimo/máximo con fecha, variación y grupo de combustibles, y aviso del rango usado y su origen.
- `AI_PROXY_NVIDIA_DEFAULT = 'https://petrol-nvidia-proxy.workers.dev'` para funcionar sin configurar nada, y botón **↺ Usar la predefinida** (`iaProxyResetBtn`) con estado que distingue "Proxy por defecto (cámbialo en Config → IA)" de "Proxy configurado".

### Cambiado

- `sw.js`: `APP_VERSION` 16 → 17. Cambiar o restablecer la URL del proxy invalida el catálogo de modelos cacheado y refresca los desplegables.

### Corregido

- Flechas del periodo invertidas: `📉` para la mayor bajada y `📈` para la mayor subida.
- Orden de fechas `dd-mm-aaaa` con `sortHistoryDates()` en `js/api.js` (un `sort()` normal desordena "29-08" > "01-09" y alteraba mínimos y máximos), compartido con `getStationHistory()` y el chat.
- `wantsStationHistory()` ahora también dispara con un rango explícito, así "¿cuál era el precio hace 3 meses?" no se queda sin datos.

### Por qué hacía falta

- El chat IA no compartía el histórico ni los rangos del modal: antes pedía siempre 14 días como mínimo, podía desordenar las fechas y no reflejaba el rango o el combustible seleccionados. NVIDIA exigía configurar la URL del proxy a mano para empezar a usarlo.

### Qué se hizo

- El chat reutiliza la caché del modal/popup y recorta rangos menores sin descargar de nuevo (60 días descargados y una segunda pregunta de 7 días con **0 peticiones** adicionales); `resolveAiHistoryDays()` respeta el rango explícito y lo acota a 7–180 días.
- Recuerda copiar al campo `iaProxyNvidia` la URL con subdominio que devuelva `wrangler deploy`.
- Verificación: suite completa **147 tests** (0 fallos), 8 nuevos sobre rango dinámico, reutilización de caché, combustible del modal y orden de fechas.

- Versión **17**.

## [2026-09-27] — NVIDIA NIM vía Cloudflare Worker + histórico de gasolineras en el chat IA

| Cambio | Detalle |
|--------|---------|
| `workers/nvidia-proxy.js` | **Nuevo**: Worker que reenvía solo `POST /v1/chat/completions` y `GET /v1/models` a `integrate.api.nvidia.com` con el secreto `NVIDIA_API_KEY`. Responde 204 al preflight y propaga el estado/cuerpo de NVIDIA (401/404/429) reescribiendo solo la cabecera CORS |
| `workers/wrangler.toml` | **Nuevo**: nombre del Worker, entrypoint y `ALLOWED_ORIGIN` opcional (sin él responde `*`) |
| `js/ai-chat.js` | `AI_PROVIDERS.nvidia` con `viaProxy: true` y rutas **relativas** (`/v1/chat/completions`, `/v1/models`) resueltas por `aiProviderUrl()`; 7 modelos de chat verificados y `max_tokens: 2048` (varios son *reasoning*); `AI_PROXY_KEY = 'gasolineras_ai_nvidia_proxy'`, `normalizeAiProxyUrl()`, `getAiProxyUrl()`, `setAiProxyUrl()`, `aiProviderUrl()`; NVIDIA no tiene clave en el navegador (`isAiProviderReady('nvidia')` depende de la URL del proxy); `aiModelReply(model, data, alternativeModel)` avisa si el modelo solo razonó y se quedó sin tokens |
| `js/ai-chat.js` | `wantsStationHistory(userText, stations)` descarga el histórico si la pregunta usa palabras clave (`AI_HISTORY_WORDS`) o nombra la marca de una estación cargada; `buildAiHistoryLines()` genera la sección `=== HISTÓRICO DE PRECIOS` con evolución provincial y hasta 12 gasolineras; `stationSeries()` y `stationHistoryBlock()` cruzan cada `IDEESS` con los listados diarios; nuevas "mayores subidas y bajadas" (`📈`/`📉`) sobre las 60 más baratas; `AI_CONTEXT_INSTRUCTION` y el Top 30 incluyen `IDEESS` y reglas de formato (fecha `dd-mm-aaaa`, 3 decimales) |
| `index.html` | Pestaña y panel NVIDIA (`iaModelNvidia`, `iaInputNvidia`, `iaSendNvidia`, `iaMessagesNvidia`, `iaStatusNvidia`, `iaRefreshModelsNvidia`, `iaModelsStatusNvidia`) y campo `iaProxyNvidia` en Config → IA |
| `sw.js` | `APP_VERSION` 15 → 16 |

### Añadido

- Proveedor NVIDIA NIM accesible mediante proxy propio en Cloudflare Worker: el navegador nunca ve la clave `NVIDIA_API_KEY`; rutas relativas resueltas por `aiProviderUrl()` contra la URL guardada en `gasolineras_ai_nvidia_proxy`.
- Config → IA: campo `iaProxyNvidia`; al cambiarlo se normaliza (`https://` añadido, barra final quitada) y se invalida el catálogo cacheado.
- 7 modelos de chat verificados: Nemotron 3 Ultra 550B (default), Nemotron 3 Super, Nemotron 3.5 Lightning, `moonshotai/kimi-k3`, `z-ai/glm-5.3`, `z-ai/glm-5.3-flash`, `openai/gpt-oss-20b`; `max_tokens: 2048` porque varios son *reasoning*.
- Consulta del histórico de gasolineras desde el chat IA: la descarga se activa por `AI_HISTORY_WORDS` o por mención de la marca de una estación; `buildAiHistoryLines()` incluye periodo real, media/mín/máx provincial, estación más barata de cada día, tendencia en €/L y %, mínimo histórico, hasta 12 gasolineras con serie fechada y resumen (actual, mín/máx con fecha, media, variación en €/L y %, nº de días), y subidas/bajadas del periodo; las estaciones nombradas van primero, luego favoritos y las más baratas.
- `aiModelReply()` compartido para avisar cuando un modelo solo razonó y se quedó sin tokens en vez de devolver un mensaje vacío.

### Cambiado

- `isAiProviderReady('nvidia')` depende de la URL del proxy y no de una clave: sin proxy el chat avisa y `refreshAiModels()` no llama a nada.
- `AI_CONTEXT_INSTRUCTION` y el Top 30 incluyen `IDEESS` y reglas de formato para que la IA cite estación y fecha.

### Por qué hacía falta

- El gateway de NVIDIA solo devuelve `Access-Control-Allow-Origin` para `https://build.nvidia.com`, por lo que la llamada directa desde una PWA sin backend es imposible. Además, el chat solo podía consultar el histórico mediante la opción "media/mín/máx por día".

### Qué se hizo

- Se creó el Worker que expone únicamente `POST /v1/chat/completions` y `GET /v1/models`, responde 204 al preflight y propaga los errores de NVIDIA (401/404/429) para distinguir cuota de modelo retirado; se despliega con `wrangler secret put NVIDIA_API_KEY` y `wrangler deploy`, sin escribir la clave en el repo.
- Se integró NVIDIA en `AI_PROVIDERS` con `viaProxy: true`, sin campo de clave, sin `AI_KEY_PREFIXES` ni `AI_ENCRYPTED_KEYS`.
- Se añadió la sección de histórico a partir de los listados diarios y el aviso de razonamiento sin contenido.
- Verificación: suite completa con **139 tests** (0 fallos); clave NVIDIA validada contra la API real (82 modelos en catálogo); Worker probado localmente (preflight 204, `/v1/models` 200, chat 200 y 404 propagado). Se descartó el Service Worker como causa del fallo de CORS (mismo resultado registrando y desregistrando el SW).

- Versión **16**.

## [2026-09-27] — Chat IA: LLM7.io (sin clave) + catálogo de modelos automático

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | Nuevo `AI_PROVIDERS.llm7`: `api.llm7.io/v1`, **clave opcional** (`keyOptional` + `anonymousKey: 'unused'`), sin entrada en `AI_KEY_PREFIXES` ni clave cifrada; `listModelsNoAuth: true` para pedir `GET /v1/models` sin `Authorization`; `parseModels()` filtra `tier === 'turbo'` y excluye `DeepSeek-V4-Flash-0731`; `max_tokens: 1024` |
| `js/ai-chat.js` | `refreshAiModels(provider, {force})` con caché en `localStorage` (`gasolineras_ai_models`, TTL 24 h); `populateAiModelSelect()` une catálogo remoto + lista fija sin duplicar y conserva la selección; si el modelo desaparece lo marca "⚠️ no disponible" y `warnAiModelUnavailable()` ofrece refrescar; `AI_MODEL_ERROR_RE` distingue "el modelo ya no existe" de red/401/429/500 |
| `js/ai-chat.js` | `fetchAiModels()` hace `await parse.call(config, data)` para evitar `.filter is not a function` en proveedores con `parseModels` propio y perder `this.unavailable` |
| `js/ai-chat.js` | `AI_NON_CHAT_RE` quita `nemo-` del filtro para no excluir `mistral-Nemo-Instruct-2407`; los NeMo de NVIDIA siguen fuera por `embed`/`parse` |
| `js/ai-chat.js` | `AI_MODEL_ERROR_RE` reconoce el mensaje real de LLM7 (`Model 'x' is currently unavailable.`) |
| `index.html` | Pestaña y panel `.ia-provider-panel[data-iapanel="llm7"]`, con `#iaKeyLlm7` opcional |
| `js/main.js` | `initAiModelRefreshButtons()` + `autoRefreshAiModels()` al cargar y al abrir la pestaña de un proveedor |
| `css/styles.css` | Estilos de `.ia-msg.info`, `.ia-msg.warn`, `.ia-warn-btn`, `.ia-refresh-btn`, `.ia-models-count` |

### Añadido

- Proveedor LLM7.io integrado sin clave obligatoria: sin clave se envía `Bearer unused` y se accede en modo anónimo (500k tokens/24 h, 1 req/s, 10/min, 60/h); con token gratuito de `dash.llm7.io` el límite sube a 1M/día.
- Catálogo de modelos automático con caché en `localStorage` (`gasolineras_ai_models`, TTL 24 h): con caché válida no se vuelve a pedir y el botón 🔄 fuerza la descarga; si `/models` falla se avisa sin romper el desplegable.
- Estilos para mensajes informativos/avisos y botones de refresco en el chat.
- Criterio de compatibilidad: CORS medido en Chromium real (preflight `OPTIONS` + petición con `Origin`), no con curl; se descartó el Service Worker como causa.

### Corregido

- `fetchAiModels()` fallaba con `.filter is not a function` en todo proveedor con `parseModels` propio y sin `.call` se perdía `this.unavailable`.
- `AI_NON_CHAT_RE` excluía por error `mistral-Nemo-Instruct-2407`; `AI_MODEL_ERROR_RE` no reconocía `Model 'x' is currently unavailable.`, que caía en error genérico sin ofrecer refresco.

### Por qué hacía falta

- Los modelos gratuitos rotan con frecuencia y la lista fija no basta. Además, LLM7.io tiene particularidades de CORS y de tiers que hacían fallar el catálogo si se pedía con `Authorization` o si se incluían modelos `pro`.

### Qué se hizo

- `GET /v1/models` se pide sin `Authorization` porque su preflight solo admite `If-None-Match` y `Content-Type`; con `Authorization` devolvía `ERR_FAILED`. La clave se reserva para el chat.
- `parseModels()` filtra por `tier: "turbo"` (los `pro` devuelven 403) y excluye `DeepSeek-V4-Flash-0731` (turbo pero 401). Se piden `max_tokens: 1024` y, si llega `reasoning_content` sin contenido (`GLM-5.3-Flash`, `minimax-m2.7` son *reasoning*), se avisa en vez de dejar el chat en blanco.
- El desplegable une catálogo remoto y lista fija sin duplicar, conserva la selección y marca "⚠️ no disponible" si el modelo desaparece; los errores de red, 401 y 429 no se confunden con "el modelo ya no existe" para no borrar la selección.
- Descartados por CORS en llamada directa: Cerebras (`api.cerebras.ai/v1`), Chutes (`llm.chutes.ai/v1`), Z.ai (`api.z.ai/api/paas/v4`), SambaNova (`api.sambanova.ai/v1`, `allow-origin: null`), Cloudflare Workers AI y Pollinations (Turnstile). Viables sin backend: HuggingFace (`router.huggingface.co/v1`, clave `hf_`), SiliconFlow (`api.siliconflow.cn/v1`, clave `sk-`, requiere SMS). NVIDIA se resolvió con Worker.
- Verificación: suite completa con **114 tests** (0 fallos), nueva sección 15 de Chat IA; E2E real contra `api.llm7.io` sin clave con catálogo de 4 modelos, caché reutilizada sin peticiones y respuesta correcta con datos de la provincia.

- Versión **15**.

## [2026-09-26] — Chat IA: claves cifradas por proveedor + modelos resucitados

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | `AI_KEY_PREFIXES` + `isAiKeyFormatValid()` validan el prefijo **por proveedor** (`google`→`AIza`, `groq`→`gsk_`, `mistral`→`cMHt`, `openrouter`→`sk-or-v1-`) |
| `js/ai-chat.js` | `tryDecryptDefaultKeys()` devuelve `{ keys, invalid }` y `null` solo si ningún descifrado es válido (contraseña incorrecta); `handleLoadDefaultKeys()` no persiste claves con formato incorrecto y avisa *"N clave(s) con formato incorrecto (…)"*; `updateAiStatus()` muestra `❌ Formato de clave incorrecto para <provider>`; `saveAiApiKeys()` ignora claves vacías |
| `js/ai-chat.js` | Clave de Google re-cifrada (el blob anterior contenía un token OAuth `AQ.…` en vez de una API key `AIza…`) y clave de Groq re-cifrada (la anterior devolvía `401 invalid_api_key`) |
| `js/ai-chat.js` | Modelos actualizados y verificados: Groq → `qwen/qwen3.8-27b` (default), `openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `allam-2-7b`; Mistral → `open-mistral-nemo` (default), `ministral-8b-latest`, `codestral-latest`, `mistral-small-latest`, `mistral-medium-latest`; OpenRouter → `nvidia/nemotron-3-ultra-550b-a55b:free` (default), `nvidia/nemotron-3-super-120b-a12b:free`; Google → `gemini-3.8-flash` (default), `gemini-3.5-flash`, `gemini-3.5-flash-lite`, `gemini-3.7-flash` |
| `AGENTS.md` | Sección "Validación de formato por proveedor", modelos verificados y avisos de caducidad |

### Cambiado

- `defaultModel` queda sincronizado con el primer `<option>` de cada `#iaModel<Provider>` en `index.html`.
- `openai/gpt-oss-*` son modelos *reasoning* y pueden devolver `content` vacío al gastar el `max_tokens`, por eso no son el default de Groq.
- Documentación actualizada en `AGENTS.md` y `CHANGELOG.md`.

### Corregido

- 11 de 15 modelos estaban muertos: Google (`gemini-2.5-flash` no disponible para nuevos usuarios; `gemini-2.0-flash`, `gemini-1.5-flash`, `gemini-1.5-pro` 404), OpenRouter (`poolside/laguna-m.1` no existía y `nemotron-3-ultra-550b-a55b` sin sufijo ya era de pago), Groq (los 5 modelos no existían en la cuenta → 404), Mistral (`mistral-large-latest` no disponible en el tier).
- La validación global de prefijos (`['AIza','AQ.','gsk_','cMHt','sk-or-']`) permitía que una clave del proveedor equivocado o un token OAuth `AQ.` pasara el check como contraseña correcta y solo fallara al enviar; ahora se valida por proveedor.
- `saveAiApiKeys()` dejaba la UI creyendo que había claves cargadas al guardar claves vacías.

### Por qué hacía falta

- Las cuatro claves configurables fallaban por motivos distintos: Groq tenía una clave `gsk_…` revocada (`401 invalid_api_key`), Google un token OAuth con prefijo `AQ.` en vez de `AIza…` (`401 UNAUTHENTICATED`), Mistral era válida con `429` intermitente y OpenRouter correcta. El cifrado (XOR + base64) nunca estuvo roto. Las listas de modelos también apuntaban a modelos retirados o de pago.

### Qué se hizo

- Se verificaron uno a uno los modelos contra `/models` y una llamada de chat real, y se sustituyeron por los disponibles.
- Se re-cifraron las claves de Google y Groq con los blobs correctos.
- Se cambió la validación a `AI_KEY_PREFIXES` + `isAiKeyFormatValid()`: las claves con formato incorrecto no se persisten y el panel avisa `❌ Formato de clave incorrecto para google (debe empezar por AIza)`.
- Nota de entorno: `node_modules` vacío impedía resolver Playwright y el suite fallaba con `exit -1`; se resolvió con `npm install` (si reaparece un crash raro, comprobar el puerto 8080 y `npm install`).
- Verificación: **66 tests** (59 HTTP + 7 file://) en verde.

- Versión **14**.

## [2026-07-23] — Chat IA con contexto real de la app, cancelar y editar mensajes

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Contexto automático** (`getAiContext()`): provincia activa, nº de estaciones cargadas, Top 30 con `[IDEESS]`, precio, localidad y dirección, favoritos y origen de los datos (caché o API), inyectado como *system message* antes del primer mensaje del usuario |
| `js/ai-chat.js` | **Cancelar** con `AbortController`: el mensaje de carga ofrece un botón que aborta el `fetch` y desaparece al completar o fallar la petición |
| `js/ai-chat.js` | **Editar** (✎) en cada mensaje del usuario: recupera el texto en el input, elimina ese mensaje y todos los posteriores del DOM y del historial para corregir y reenviar |
| `js/ai-chat.js` | **Claves cifradas**: `handleLoadDefaultKeys()` descifra las claves por defecto con la contraseña de Config y las reparte entre proveedores; los campos de cada panel guardan su clave en `localStorage` al instante |
| `js/ai-chat.js` | `gemini-studio` y `gemini-api` se unifican en un único proveedor **Google** (`google`); `chrome-nano` queda como proveedor nativo aparte |
| `index.html`, `css/styles.css` | Paneles de proveedor con selector de modelo, estado, caja de mensajes y botón de envío; estilos `.ia-*` |
| `sw.js` | `APP_VERSION` 10 → **11** |

### Añadido

- Contexto automático de la app en el chat (`getAiContext()`).
- Cancelación de peticiones en curso con `AbortController` y botón en el mensaje de carga.
- Edición de mensajes del usuario con eliminación de ese mensaje y los posteriores.
- Carga de claves cifradas por defecto desde Config y guardado inmediato de claves por panel en `localStorage`.

### Cambiado

- `gemini-studio` y `gemini-api` se unifican en el proveedor `google`; `chrome-nano` permanece como proveedor nativo.
- Paneles de proveedor y estilos `.ia-*` en `index.html` y `css/styles.css`.

### Por qué hacía falta

- El chat respondía sin conocer los datos cargados en la app, no permitía cortar una respuesta en curso ni corregir un mensaje ya enviado, y la gestión de claves y proveedores de Gemini estaba duplicada.

### Qué se hizo

- Se inyecta un *system message* con provincia, estaciones (Top 30 con `IDEESS`), favoritos y origen de datos antes del primer mensaje.
- Se añadió cancelación sobre el `fetch` y edición que recorta DOM e historial.
- Verificación: `node check-syntax.mjs` 14/14 ficheros OK; suite completa en verde (sin sección de IA todavía; la sección 15 llega con LLM7).

- Versión **11**.

## [2026-07-22] — Pestaña IA con 6 proveedores, BUILD_TIME y ajustes de caché

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Nuevo**: chat de IA en la app con pestañas por proveedor: Chrome Built-in AI (`chrome-nano`), Google Gemini Studio, Groq, Mistral, Gemini API y OpenRouter; cada proveedor define endpoint, lista de modelos, `defaultModel` y su propio `send()` |
| `index.html`, `css/styles.css` | Nueva pestaña **IA** en `.bottom-tabs`, paneles `.ia-provider-tab`/`.ia-provider-panel`, selector de modelo, caja de mensajes y estilos |
| `js/controls.js`, `js/main.js` | Cambio de pestaña de proveedor y arranque del chat |
| `scripts/bump-version.mjs` | **Nuevo**: incrementa `APP_VERSION` (+1) en `sw.js` al preparar una release |
| `sw.js` | **`BUILD_TIME`** con formato `aaaammdd-hhmmss`: el handler `get-version` devuelve versión y fecha de compilación, y Config las muestra |
| `js/main.js`, `js/api.js`, `js/push-notifications.js` | Los logs de API y Push se persisten en `localStorage` (`gasolineras_api_log`, `gasolineras_push_log`) y se restauran al recargar la app |
| `js/main.js` | El TTL de caché (`#cacheTtl`) se puede cambiar desde Config y se aplica a las siguientes descargas de provincia |
| `css/styles.css` | Corrige la leyenda de precios en móvil |

### Añadido

- Chat de IA con 6 proveedores y pestañas por proveedor.
- Script `scripts/bump-version.mjs` para incrementar `APP_VERSION` al preparar una release.
- `BUILD_TIME` en `sw.js` expuesto por el handler `get-version` y mostrado en Config.
- Persistencia en `localStorage` de los logs de API (`gasolineras_api_log`) y Push (`gasolineras_push_log`), restaurados al recargar.
- TTL de caché (`#cacheTtl`) configurable desde Config y aplicado a las siguientes descargas de provincia.

### Cambiado

- Nueva pestaña IA en `.bottom-tabs` con paneles y estilos; `js/controls.js` y `js/main.js` gestionan el cambio de proveedor y el arranque del chat.
- `css/styles.css` corrige la leyenda de precios en móvil.

### Por qué hacía falta

- Faltaba un chat de IA integrado en la app, una forma de marcar la versión y fecha de compilación, conservar los logs tras recargar y ajustar el TTL de caché sin tocar código.

### Qué se hizo

- Se creó `js/ai-chat.js` con un proveedor por pestaña y configuración propia, y se integró en la pestaña IA.
- Se añadió `scripts/bump-version.mjs` y `BUILD_TIME` en el Service Worker.
- Verificación: suite completa en verde (49 tests en esa etapa); `APP_VERSION` 7 → **9** entre la pestaña IA y `BUILD_TIME`.

- Versión **9**.

## [2026-07-22] — Search toggle con lupa + responsive compacto

| Cambio | Detalle |
|--------|---------|
| `index.html` | Añadido `#searchToggleBtn` (🔍) en el grupo Mapa con separador `.filter-sep`; `.search-row` empieza oculto (`.hide`) |
| `css/styles.css` | Nuevo `.filter-sep` (línea vertical 1px); `.search-row.hide`; responsive: actions-group ya no fuerza fila completa (`flex: 0 1 auto`), min-width reducidos (100px→80px en ≤1024px, 55px en ≤768px, 40px en ≤480px), padding/gaps más ajustados, leyenda de precios más pequeña (`0.6rem`), selects/inputs más angostos (`max-width: 65px`), rango medio oculto en ≤480px, separador oculto en ≤768px |
| `js/main.js` | Event listener `#searchToggleBtn` alterna la fila de búsqueda con auto-foco en el input; el reset de filtros (✕) también oculta la fila y el botón 🔍 |
| `docs/test/full_test.mjs` | Tests actualizados: clic en 🔍 antes de verificar el input visible |
| `docs/test/validate.mjs` | Ídem |
| `AGENTS.md` | Nueva sección "Search toggle (🔍)", actualizado orden de toolbar, test count 63 y reset de filtros |

### Añadido

- Botón `#searchToggleBtn` (🔍) en el grupo Mapa con separador vertical (`<span class="filter-sep">`) entre el selector de tipo de mapa y la lupa; alterna la visibilidad de la fila de búsqueda con auto-foco en el input.
- Sección "Search toggle (🔍)" en `AGENTS.md`.

### Cambiado

- `#search` ya no se muestra siempre en el toolbar: `.search-row` empieza oculta (`.hide`).
- Responsive más compacto: grupos que antes ocupaban fila completa se acoplan al lado de otros y se reducen min-width, padding, gaps, leyenda de precios y controles según el ancho.
- Tests de `docs/test/full_test.mjs` y `docs/test/validate.mjs` actualizados para pulsar 🔍 antes de comprobar el input.
- `AGENTS.md` actualizado con el orden de toolbar, contador 63 y reset de filtros.

### Corregido

- En móvil se desaprovechaba espacio en el toolbar por grupos que forzaban fila completa y anchos mínimos excesivos.

### Por qué hacía falta

- El input de búsqueda ocupaba sitio permanentemente en el toolbar en pantallas pequeñas; se necesitaba un toggle con lupa y un responsive más compacto que aprovechara el ancho disponible.

### Qué se hizo

- Se añadió la lupa y el separador en `index.html`, los estilos responsive en `css/styles.css` y el listener en `js/main.js`; el reset de filtros devuelve la búsqueda a su estado oculto.
- Verificación: **63 tests** (56 HTTP + 7 file://) pasando.

- Versión **1**.

## [2026-07-19] — Push: notificación detallada, ventana de 14 días y chequeo al arrancar

| Cambio | Detalle |
|--------|---------|
| `sw.js` | `checkPrices()` descarga **como mínimo 14 días** de histórico aunque el umbral configurado sea menor: sin esa ventana no había con qué comparar |
| `sw.js`, `js/db.js` | `priceFallDays` por defecto pasa a **14** (antes 3) y `getPushConfig()` deja de tener el 3 escrito a mano |
| `sw.js`, `index.html` | Se garantiza `days >= 2` en el Service Worker y el input de Config valida `< 2` al escribir |
| `sw.js` | La notificación incluye **estación, combustible, dirección y variación** (precio anterior → actual), no solo «ha bajado» |
| `js/main.js`, `sw.js` | `registerPeriodicSync()` y un **chequeo inicial al arrancar** si ya hay suscripción, sin esperar al primer `periodicsync` |
| `js/main.js` | La traza de arranque muestra los chequeos activos y sus valores reales en vez de textos fijos |
| `js/main.js`, `sw.js` | **«Comprobar actualizaciones»** detecta cambios aunque `sw.js` no haya cambiado: compara `APP_VERSION` como fuente de verdad |

### Añadido

- Chequeo inicial al arrancar si ya existe suscripción push, sin esperar al primer `periodicsync`, mediante `registerPeriodicSync()` y el arranque.
- Notificación detallada con estación, combustible, dirección y variación (precio anterior → actual).
- «Comprobar actualizaciones» compara `APP_VERSION` como fuente de verdad para detectar cambios aunque `sw.js` no haya cambiado.

### Cambiado

- `checkPrices()` descarga como mínimo 14 días de histórico aunque el umbral configurado sea menor.
- `priceFallDays` por defecto pasa de 3 a **14** en `sw.js` y `js/db.js`; `getPushConfig()` ya no fija el 3 a mano.
- Se garantiza `days >= 2` en el Service Worker y el input de Config valida `< 2` al escribir.
- La traza de arranque muestra los chequeos activos y sus valores reales.

### Por qué hacía falta

- Con la ventana corta por defecto (3 días) no siempre había histórico suficiente para comparar caídas; las notificaciones eran demasiado genéricas, el primer chequeo podía tardar hasta el siguiente `periodicsync` y «Comprobar actualizaciones» no detectaba cambios si `sw.js` no cambiaba.

### Qué se hizo

- Se amplió la ventana mínima de descarga a 14 días y se alineó el valor por defecto de `priceFallDays` en cliente y Service Worker, con validación mínima de 2 días.
- Se enriqueció el texto de la notificación y se añadió el chequeo inicial al arrancar.
- Verificación: suite completa en verde, incluida la sección 14 de push.

- Versión **2**.

## [2026-07-18] — Config: caché visible, GPS eliminado y umbral consecutivo/promedio

| Cambio | Detalle |
|--------|---------|
| `index.html`, `js/main.js` | Nueva tarjeta **«Actualización de la app»** en Config con detección del Service Worker y versión actual |
| `js/storage.js`, `css/styles.css` | Config → Caché muestra los datos guardados y el formato de los logs mejora (fecha `dd/mm/yy hh:mm:ss`) |
| `js/controls.js`, `js/main.js`, `css/styles.css`, `index.html` | **Se eliminan las coordenadas GPS** de la UI y del estado: la app ya no pide ni guarda la posición del usuario |
| `js/helpers.js`, `sw.js` | El cálculo de bajada admite dos métodos: **consecutivo** (cada día) o **promedio** de la ventana configurada |
| `js/helpers.js` | `norm()` acepta precios numéricos además de texto, como llegan en el chequeo del Service Worker |
| `js/main.js`, `js/db.js` | `pushNotificationsEnabled` se sincroniza con IndexedDB y `checkDrop()` respeta la configuración |
| `js/main.js`, `sw.js` | El log inicial de push indica el estado (bajada/subida) y el motivo de cada estación |

### Añadido

- Tarjeta «Actualización de la app» en Config con detección del Service Worker y versión actual.
- Dos métodos de cálculo de bajada en `js/helpers.js` y `sw.js`: consecutivo (cada día) o promedio de la ventana configurada.
- `norm()` acepta precios numéricos además de texto, como llegan desde el chequeo del Service Worker.
- El log inicial de push indica estado (bajada/subida) y motivo de cada estación.

### Cambiado

- Config → Caché muestra los datos guardados y los logs pasan a fecha `dd/mm/yy hh:mm:ss`.
- Se eliminan las coordenadas GPS de la UI y del estado: la app ya no pide ni guarda la posición del usuario.
- `pushNotificationsEnabled` se sincroniza con IndexedDB y `checkDrop()` respeta la configuración.

### Corregido

- El cálculo de bajada no distinguía entre caída consecutiva y promedio, el log de push no explicaba el motivo por estación y el estado de push podía desincronizarse de IndexedDB.

### Por qué hacía falta

- La app pedía y guardaba ubicación GPS innecesariamente, no mostraba qué había en caché ni la versión del Service Worker, y el criterio de bajada y los logs de push eran opacos.

### Qué se hizo

- Se retiró la gestión de GPS de UI, estado y controles; se añadió la tarjeta de actualización y la ficha de caché; se implementaron ambos métodos de bajada con `norm()` tolerante a precios numéricos y se mejoró la trazabilidad del log de push.
- Verificación: suite completa en verde.

- Versión **1**.

## [2026-07-18] — Logs API/Push con tabs y registro detallado

| Cambio | Detalle |
|--------|---------|
| `index.html` | Tarjeta "Registro de llamadas API" reemplazada por "Registro de actividad" con tabs `.config-log-tab` (API/Push) |
| `css/styles.css` | Estilos `.config-log-tab`/`.config-log-panel` (mismo diseño que cache tabs) |
| `js/storage.js` | Nueva función `initLogTabs()` para manejar el cambio entre tabs |
| `js/helpers.js` | Nueva función `formatLogTime()` con formato `dd/mm/yy hh:mm:ss` |
| `js/api.js` | `API_LOG[]` y render en `#apiLogEntries`, máximo 30 entradas, botón de borrado; timestamps con `formatLogTime()` |
| `js/push-notifications.js` | `PUSH_LOG[]` + `logPushEvent()`, `renderPushLog()`, `clearPushLog()`; render en `#pushLogEntries`, máximo 30 entradas, botón de borrado; instrumentadas `requestNotificationPermission()`, `subscribeUserToPush()` y `unsubscribeUserFromPush()`; subscribe loguea endpoint completo + claves `p256dh` y `auth` |
| `js/main.js` | Log de toggle 🔔 bajada/subida, toolbar, estado inicial, `checkInterval`, `priceFallDays`, PeriodicSync, `setInterval` y notificaciones de prueba; handler de mensajes del SW extendido para recibir eventos `push-log` |
| `sw.js` | Nueva función `sendPushLog(event, detail)` que envía eventos al cliente vía `postMessage`; `checkPrices()` con log por estación (skip/alerta/motivo y texto exacto de notificación); `periodicsync`, `trigger-price-check`, `push` y `notificationclick` con motivo y detalles |
| `docs/test/full_test.mjs` | 49 tests — sin regresiones |

### Añadido

- Tarjeta "Registro de actividad" en Config con tabs API/Push (`.config-log-tab`/`.config-log-panel`) y estilos equivalentes a cache tabs.
- Registro API: `API_LOG[]` en `js/api.js`, render en `#apiLogEntries`, máximo 30 entradas y botón de borrado.
- Registro Push detallado: `PUSH_LOG[]` y `logPushEvent()`/`renderPushLog()`/`clearPushLog()` en `js/push-notifications.js`, render en `#pushLogEntries`, máximo 30 entradas y borrado; subscribe loguea endpoint completo y claves `p256dh` y `auth`.
- `sendPushLog(event, detail)` en `sw.js` para enviar eventos al cliente mediante `postMessage({type:'push-log',...})`.
- `formatLogTime()` en `js/helpers.js` (`dd/mm/yy hh:mm:ss`) e `initLogTabs()` en `js/storage.js`.

### Cambiado

- La tarjeta "Registro de llamadas API" pasa a ser "Registro de actividad" con tabs.
- `js/main.js` instrumenta toggle 🔔 bajada/subida, toolbar, estado inicial, `checkInterval`, `priceFallDays`, PeriodicSync, `setInterval` y notificaciones de prueba, y amplía el handler de mensajes del SW para recibir `push-log`.
- `sw.js` registra en `checkPrices()` por estación (skip/alerta/motivo y texto exacto de la notificación) y en `periodicsync`, `trigger-price-check`, `push` y `notificationclick` motivos y detalles.
- `js/api.js` pasa los timestamps a `formatLogTime()`; `docs/test/full_test.mjs` mantiene 49 tests sin regresiones.

### Por qué hacía falta

- Había un log de API pero no se veía el detalle de los eventos push ni qué decidía el Service Worker en cada estación, y el formato de hora no era homogéneo.

### Qué se hizo

- Se unificó el registro en una tarjeta con pestañas API/Push y se instrumentaron cliente y Service Worker con logs detallados de hasta 30 entradas y borrado.
- Verificación: **49 tests** sin regresiones.

- Versión **1**.

## [2026-07-17] — Push SW-Based + Tests + Cleanup

| Cambio | Detalle |
|--------|---------|
| `sw.js` | `checkPrices()` con fetch directo a la API, comparación y notificación; añadidos `importScripts('js/state.js', 'js/helpers.js', 'js/db.js')`, handlers `push` y `message`, y URL matching en `notificationclick` con `new URL(client.url).pathname`; `clients.openWindow` usa el scope del SW en vez de `/` hardcodeado |
| `js/db.js` | **Nuevo**. Funciones IndexedDB compartidas cliente + SW: stores `favorites` (`{ id, provinceName, provinceId, brand }`), `config` (configuración push) y `cache`; versión de DB a v2 |
| `js/helpers.js` | `comparePrices()` como función pura; eliminado `checkFavoritePrices()` (movido al SW) |
| `js/controls.js` | `toggleFavorite()` escribe en IndexedDB |
| `js/push-notifications.js` | Eliminado timeout de 3s en `subscribeUserToPush()`; `unsubscribeUserFromPush()` desregistra `periodicSync` |
| `js/main.js` | `setInterval` fallback envía `postMessage` al SW; push config sincronizada con IndexedDB (`setPushConfig()`); botón test envía `trigger-price-check` al SW; eliminado listener `trigger-price-check` (lo maneja el SW) |
| `js/storage.js` | Usa `db.js` para IndexedDB (eliminados duplicados) |
| `index.html` | Añadido `js/db.js` en orden de carga |
| `docs/PUSH_NOTIFICATIONS.md`, `docs/PUSH_NOTIFICATIONS_QUICK_START.md`, `AGENTS.md` | Reescrita la documentación push con la arquitectura SW-based; sección Push de `AGENTS.md` actualizada |
| `docs/test/TEST_PLAN.md`, `docs/test/full_test.mjs` | Nueva sección 14 (10 tests push), tests 14.1–14.10 implementados |

### Añadido

- `js/db.js` compartido entre cliente y SW con los stores `cache`, `favorites` y `config`.
- Handlers `push` y `message` en `sw.js`, y 10 tests push (sección 14, 14.1–14.10).

### Cambiado

- Toda la lógica de chequeo de precios corre ahora en el Service Worker (`checkPrices()`).
- Suscripción: botón 🔔 en toolbar → `subscribeUserToPush()`; Periodic Background Sync (Android) con `setInterval` fallback (escritorio); config push sincronizada al store `config` para acceso del SW.
- Documentación push reescrita y `AGENTS.md` actualizado.

### Corregido

- Click en notificación: URL matching corregido para abrir la app y el detalle de la estación.

### Por qué hacía falta

- El chequeo de precios en el cliente no funcionaba con la app cerrada y duplicaba lógica entre página y Service Worker.

### Qué se hizo

- Se movió el chequeo al SW con acceso directo a la API y a IndexedDB, extrayendo `db.js`, `comparePrices()` y la config push a los módulos compartidos. La verificación se cubrió con la nueva sección 14 de la suite.

- Versión **1**.

## [2026-07-11] — Code Review Fixes

| Cambio | Detalle |
|--------|---------|
| `js/helpers.js` | `checkFavoritePrices()`: `showNotification()` vía `navigator.serviceWorkerContainer.ready.then(r => r.showNotification(...))`; comparación de `currentPrice` (`STATE.data`) con el `oldestPrice` del histórico; eliminado el bloque muerto de fetch/parse HTML (`currentData`) |
| `js/push-notifications.js` | Null check de `navigator.serviceWorker.controller` antes de acceder a `pushManager` |
| `js/push-notifications.js`, `docs/PUSH_NOTIFICATIONS.md` | Push Notifications v1 inicial: Web Push API con Periodic Background Sync, intervalo 1-24h y umbral de caída 0-90 días |

### Añadido

- Versión inicial de Push Notifications (Web Push API + Periodic Background Sync).

### Corregido

- `self.registration.showNotification()` en página lanzaba `TypeError` porque `self.registration` solo existe en Service Worker.
- Comparación incorrecta de precios: comparaba `oldestPrice` vs `latestPrice` (ambos del histórico) en vez de `currentPrice` vs `oldestPrice`.
- Código muerto: variable `currentData` construida con fetch + parse HTML y nunca usada.
- `TypeError` en `push-notifications.js` si el SW no había activado aún (`navigator.serviceWorker.controller` null).

### Por qué hacía falta

- La revisión de código detectó cuatro fallos que rompían o invalidaban el chequeo de precios favoritos y la suscripción push.

### Qué se hizo

- Se corrigieron los cuatro puntos y se documentó la v1 inicial de push en `docs/PUSH_NOTIFICATIONS.md`.

- Versión **1**.

## [2026-07-11] — Push Notifications & Bug Fixes

| Cambio | Detalle |
|--------|---------|
| `js/push-notifications.js` | **Nuevo**. Gestión de suscripción Web Push; clave pública VAPID hardcodeada (no es secreta) |
| `docs/PUSH_NOTIFICATIONS.md` | **Nuevo**. Documentación técnica completa |
| `.env`, `.env.example` | VAPID keys |
| `js/state.js` | `pushNotificationsEnabled: false`, `checkInterval: 8` (horas), `priceFallDays: 3` (días) |
| `sw.js` | Event `periodicsync` con tag `check-favorite-prices`; `notificationclick` para abrir la app al click |
| `js/main.js` | Restauración del estado push, listeners para botón 🔔 e inputs de config, `registerPeriodicSync()` y `updatePushNotifStatus()`; cerrado correctamente el evento `DOMContentLoaded` con `});` |
| `js/helpers.js` | `checkFavoritePrices()`: chequea precios favoritos vs histórico |
| `index.html` | Botón 🔔 en toolbar y config card con toggle + inputs + status indicator |
| `js/storage.js` | Persistencia de `checkInterval`, `priceFallDays` y `pushNotificationsEnabled` |
| `AGENTS.md` | Arquitectura push, guía de depuración y tabla de archivos actualizada |

### Añadido

- Push Notifications (nuevo) con Web Push API y Periodic Background Sync para Android.
- Configuración flexible: intervalo de chequeo 1-24 horas (default 8), umbral de caída 0-90 días (default 3) y habilitar/deshabilitar desde la UI (Config tab).

### Corregido

- `DOMContentLoaded` sin cerrar en `main.js`: la página no cargaba por un error JavaScript; con el `});` añadido se corrigió un fallo crítico que bloqueaba toda la app.

### Por qué hacía falta

- Avisar de bajadas de precio de las gasolineras favoritas aun con la app en segundo plano, y evitar que el fallo de cierre de `DOMContentLoaded` bloqueara la carga.

### Qué se hizo

- Se implementó el flujo completo de suscripción y configuración push, con VAPID público en `js/push-notifications.js` y clave privada fuera del repositorio (la app no tiene backend y no la usa; si hiciera falta se regenera y se guarda como secreto del entorno).
- Verificación: `node docs/test/full_test.mjs` y validación manual (carga sin errores, suscripción en localStorage, cambio de config y Dispatch de Periodic Sync en DevTools).
- Próximos pasos cubiertos: testing en dispositivo Android (HTTPS + PWA real), permiso de notificaciones, Periodic Background Sync real (8+ horas) y caché de histórico para reducir fetches.

- Versión **1**.

## [2026-07-10] — Histórico en los tooltips, log de API y filtros reordenados

| Cambio | Detalle |
|--------|---------|
| `js/chart-engine.js` | **Nuevo**. Gráfica del histórico de precios en el panel de detalle (Canvas 2D, sin librerías) |
| `js/map.js` | El popup del mapa incorpora la gráfica del histórico y el tooltip muestra la evolución de la estación |
| `js/table.js`, `js/controls.js`, `index.html`, `css/styles.css` | El panel de detalle carga el histórico al abrir la ficha; la toolbar reorganiza sus grupos de filtros |
| `js/api.js`, `js/storage.js` | **Log de llamadas a la API** visible en Config, con hora, duración y estado |
| `docs/API.md`, `docs/test/*` | La documentación y la suite se mueven a `docs/`; se retiran los prototipos de layout de `propuestas/` |
| `js/state.js` | El combustible seleccionado entra en el estado compartido |

### Añadido

- Gráfica del histórico de precios en el panel de detalle y en el popup del mapa, y tooltip con la evolución de la estación.
- Log de llamadas a la API visible en Config (hora, duración y estado).

### Cambiado

- La toolbar reorganiza sus grupos de filtros; el combustible seleccionado pasa a `js/state.js`.
- Documentación y suite se mueven a `docs/` y se retiran los prototipos de `propuestas/`.

### Por qué hacía falta

- Mostrar la evolución de precios directamente en los tooltips y disponer de visibilidad sobre las llamadas a la API, ordenando la estructura del proyecto.

### Qué se hizo

- Se añadió el renderer Canvas 2D sin dependencias y se integró en panel y popup; se trasladó la documentación a `docs/`. Suite completa en verde (la sección de histórico se amplía en las siguientes releases).

- Versión **1**.

## [2026-07-07] — Histórico de precios por fecha y fechas `dd-mm-aaaa` correctas

| Cambio | Detalle |
|--------|---------|
| `js/api.js` | **Nuevo** `fetchProvinceHistory()`: obtiene el listado de una provincia para una fecha concreta y lo cachea en IndexedDB; `formatDateDDMMYYYY()` y `sortHistoryDates()`; excluye el día actual del histórico (la API publica con retraso) y captura errores con aviso en vez de romper la gráfica |
| `js/chart-engine.js`, `js/table.js`, `js/map.js` | La gráfica del panel y la del popup usan la serie ordenada y muestran el tooltip con fecha y precio |
| `test/full_test.mjs`, `test/TEST_PLAN.md` | Tests del histórico y del formato de fechas |

### Añadido

- `fetchProvinceHistory()` con caché en IndexedDB y tests del histórico y del formato de fechas.

### Corregido

- Un `sort()` de texto desordenaba la serie porque el Ministerio publica las fechas como `dd-mm-aaaa`; se añadieron `formatDateDDMMYYYY()` y `sortHistoryDates()`.
- El día actual se excluye del histórico para evitar datos incompletos por el retraso de la API.

### Por qué hacía falta

- Obtener la serie histórica por fecha y ordenarla correctamente para que la gráfica y los tooltips fueran fiables.

### Qué se hizo

- Se añadió la descarga cacheada por fecha, utilidades de formato y orden de fechas, y el manejo de errores con aviso. Suite completa en verde.

- Versión **1**.

## [2026-07-05] — Propuesta D: toolbar, pestañas inferiores, persistencia y primera suite de tests

| Cambio | Detalle |
|--------|---------|
| `index.html`, `css/styles.css`, `js/controls.js` | Adoptada la **Propuesta D**: toolbar de filtros arriba y `.bottom-tabs` (Mapa / Tabla / Ambos / Config) abajo; corregido el mismatch de clases CSS de las pestañas |
| `js/storage.js`, `js/api.js` | **Persistencia de filtros por provincia** en `localStorage` (`gasolineras_prov_filters_<provincia>`) |
| `js/main.js` | `loadState()` restaura `selectedProv` **antes** de `setActiveTab()`: el microtask de `saveState()` borraba la provincia tras F5 |
| `js/main.js`, `js/state.js` | Se persisten `selectedFuel`, `selectedLoc`, la posición GPS y `maxDistance` entre sesiones |
| `js/controls.js`, `js/map.js`, `js/table.js` | **Favoritos**: estrella en el tooltip del mapa, `data-id` en la tabla y estilos globales |
| `index.html`, `css/styles.css` | Se quita la cabecera del toolbar y el código/CSS de `resultCount` |
| `test/full_test.mjs`, `test/TEST_PLAN.md`, `test/server.js`, `test/validate.mjs` | **Primera suite completa**: servidor HTTP inline, Playwright headless y tests de UI, persistencia, tabs y favoritos |
| `AGENTS.md` | **Nuevo**. Convenios del proyecto, workflow y reglas de persistencia |

### Añadido

- Propuesta D de layout con pestañas inferiores.
- Persistencia de filtros por provincia y de `selectedFuel`, `selectedLoc`, posición GPS y `maxDistance`.
- Favoritos con estrella en el tooltip del mapa y `data-id` en la tabla.
- Primera suite completa de tests y `AGENTS.md`.

### Cambiado

- Se quita la cabecera del toolbar y el código/CSS de `resultCount`.

### Corregido

- El microtask de `saveState()` borraba la provincia seleccionada tras F5; `loadState()` restaura `selectedProv` antes de `setActiveTab()`.

### Por qué hacía falta

- Fijar la interfaz definitiva, mantener filtros y estado entre recargas y disponer de una red de tests automáticos.

### Qué se hizo

- Se adoptó la Propuesta D y se corrigió el mismatch de clases de las pestañas. Verificación: suite completa en verde (base de las 238 actuales) y test específico de persistencia F5 (provincia seleccionada → recarga → sigue seleccionada).

- Versión **1**.

## [2026-06-20] — Versión inicial

| Cambio | Detalle |
|--------|---------|
| `index.html`, `css/styles.css` | App estática en HTML + CSS + JavaScript vanilla, sin framework ni backend |
| `js/api.js`, `js/state.js`, `js/helpers.js` | Consulta de la API del Ministerio (precios por provincia), parseo de precios y utilidades de distancia y descuentos |
| `js/map.js` | Mapa Leaflet con marcadores y popups de las gasolineras |
| `js/table.js`, `js/controls.js` | Vistas **Tabla**, **Mapa** y **Ambos**, filtros por provincia, localidad, combustible y marca |
| `js/storage.js` | Caché en IndexedDB y preferencias en `localStorage` |
| `manifest.json`, `sw.js`, `offline.html` | PWA instalable, Service Worker con precaché y página offline |
| `propuestas/` | Siete prototipos de layout (A–G) para elegir la interfaz |

### Añadido

- Primera versión completa de la app: consulta de precios del Ministerio, mapa Leaflet, vistas Tabla/Mapa/Ambos y filtros.
- PWA instalable con Service Worker, precaché y página offline.
- Caché en IndexedDB y preferencias en `localStorage`.
- Siete prototipos de layout (A–G) en `propuestas/`.

### Por qué hacía falta

- Arrancar el proyecto con una base funcional y sin dependencias de framework ni backend.

### Qué se hizo

- Se construyó la app estática vanilla con carga de datos, visualización en mapa y tabla, persistencia local y soporte PWA, dejando los prototipos de interfaz para decidir el layout.

- Versión **1**.

## Release Notes

**Compatible with**:
- Chrome/Edge 50+
- Android Chrome 50+
- Firefox 48+
- Safari 16+

**Requires**:
- Service Worker support
- Notification API
- IndexedDB (favoritos)
- localStorage (configuración)
- HTTPS (PWA requirement) - excepto file:/// para testing local
