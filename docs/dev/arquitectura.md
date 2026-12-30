# Arquitectura y UI

Cómo está montada la app y por qué. Las reglas que **no** se pueden romper están
en [`AGENTS.md`](../../AGENTS.md); aquí va el detalle.

## Pintado seguro (`innerHTML`)

- Todo dato que venga de fuera (API del Ministerio, localStorage, error de un
  proveedor de IA o del proxy) se escapa con `escapeHtml()`
  (`js/helpers.js`) antes de entrar en `innerHTML`: popup del mapa, las dos
  tablas, cabecera de la ficha, lista de marcas, visores de logs y mensajes del
  chat.
- `cmpEsc()` (`js/compare.js`), `cacheEscapeHtml()` (`js/storage.js`) y
  `escapeAiHtml()` (`js/ai-markdown.js`) son alias que delegan en `escapeHtml()`; no
  mantener copias nuevas del reemplazo.
- Las etiquetas que sí queremos (negritas del chat, botones de los avisos) se
  construyen en el código con texto ya escapado, nunca concatenando el dato
  original.
- Los recursos de CDN (Leaflet) van con `integrity` + `crossorigin`; una CSP
  completa sigue pendiente porque hay scripts y estilos en línea.

## Mapa y gráficas

- **Mapa único**: una instancia Leaflet reutilizada entre tabs vía CSS `display: none` / `block`.
- **Encuadre al cargar una provincia**: `fitMapToBounds()` (`js/map.js`) llama a `invalidateSize({ pan: false })` antes de `fitBounds()` y solo si el contenedor tiene tamaño visible; si el mapa está oculto (otra pestaña o aún sin provincia) guarda las coordenadas en `STATE._pendingFitBounds` y `flushPendingMapFit()` las aplica desde `setActiveTab()` al mostrar `tab-map`/`tab-both`. Antes `fitBounds()` corría sobre un mapa de 0×0 y fijaba un zoom 14 sobre un punto, dejando casi todas las estaciones fuera de la pantalla (test 8.9).
- **Vistas del mapa**: 10 vistas definidas en `TILE_CONFIGS` (`js/map.js`) con **varios proveedores por vista** (`urls`). Si el primero no carga (4 `tileerror` sin ningún tile OK) se pasa al siguiente, y `TILE_URL_PREFERRED` recuerda el que funcionó en la sesión. El orden del `<select id="mapStyle">` es **alfabético** por etiqueta (test A-Z), pero la vista por defecto la marca el `<option selected>` (`satellite`), no la posición. Las URLs de CARTO llevan `?key=` obligatoria: sin ella devuelven una marca de agua con status 200 que no dispara `tileerror`.
- **Cerrar del popup**: la ✕ de Leaflet (18 px) se agranda a 26 px con glifo de 24 px (`.leaflet-container a.leaflet-popup-close-button`) y `.popup-container .station-route` lleva `margin-right: 24px` para dejar hueco entre ambos. Ya no compiten por el mismo píxel en móvil.
- **Memoria de sesión del popup**: `window._lastPopupTab`, `window._lastPopupFuel` y `window._lastPopupDays` (en `js/map.js`/`js/main.js`) conservan la pestaña y los filtros del histórico al abrir otra estación; `applyPopupTab()` conmuta la pestaña y carga o repinta su histórico, y `restorePopupState()` se llama en `popupopen`, tras `setPopupContent()` y al reabrir un popup ya cargado. `loadPopupHistory()` usa el combustible recordado solo si la estación lo tiene (si no, cae al filtro principal). La ficha hace lo mismo con `window._lastDetailFuel` en `loadHistory()`. Los días del popup no pisan `STATE.historyDays` (cada vista recuerda los suyos). Test 11.18: «Recuerda pestaña, combustible y días del histórico al abrir otra estación». Al abrir un popup que ya está abierto se usa `openMarkerPopup()` (`js/map.js`), no `openPopup()` directo: Leaflet ejecutaría `_prepareOpen()` → `update()` → `_updateContent()` y recrearía el HTML sin `popupopen`, dejando «Cargando histórico...» colgado si la pestaña activa es Histórico.
- **Marcadores reutilizados**: `updateMarkers()` (`js/map.js`) indexa las capas por `IDEESS` y las conserva entre renders: actualiza `setLatLng()`, `setIcon()` y `setPopupContent()`, y solo retira las que dejan de pasar el filtro. Cada estación es un `L.marker` con `divIcon` (`stationIcon()`) que incrusta `brandBadgeHtml()` (`js/brand-logos.js`), compartido con la tabla, la ficha y el popup: chapa blanca de 26 px de alto (34 px seleccionada, con halo amarillo por CSS) con borde del color del semáforo de precio (verde/naranja/rojo), el **logo local** de la marca (top 40 de estaciones; `icons/brands/`) si `brandLogoSlug()` lo reconoce por el rótulo —con ancho variable según el `ratio` del logo, limitado entre 0.85 y 2.6 veces el alto— o el surtidor de `fuelPumpSvg()` (`js/helpers.js`) si la marca no tiene logo, y una estrella dorada grande en la esquina que sobresale un poco del icono (`fuelFavStarSvg()` → `polygon.fuel-pump-fav`) si la estación está en `STATE.favorites`; la chapa con logo (`brandBadgeHtml()`) usa la misma estrella. Los logos con letras blancas (Farruco) llevan la chapa oscura (`dark: true`). Los logos de `icons/brands/` los precachea el SW (`sync-sw-assets.mjs` los añade a `ASSETS`). El render decide si tocarlas con una firma que incluye los IDs filtrados, `STATE.selectedId`, la referencia de `STATE.data` y la lista de favoritas (`_prevFilteredIds`, `_prevSelectedId`, `_prevRenderedData`, `_prevFavoritesKey` en `js/state.js`): así un 🔄 con las mismas estaciones refresca precios y popups, y marcar o desmarcar una favorita repinta su estrella sin recrear la capa.
- **Información unificada (ficha = popup)**: `stationInfoHtml()` (`js/brand-logos.js`) genera el mismo bloque `.station-info` para `showDetail()` (`js/table.js`, con ids `#detailBrand`, `#detailRoute`, `#detailHorario`, `#detailAddr` y `#detailFuels`) y para `popupHtml()` (`js/map.js`, sin ids): cabecera `.station-head` con estrella, chapa de marca y 🧭 Cómo llegar; dirección `.station-addr` (dirección, localidad y provincia); `.station-horario` debajo de la dirección (días de la semana en negrita con `.horario-dias` mediante `formatHorarioHtml()` de `js/helpers.js`); y combustibles `.station-fuels` con `allFuelsHtml()` (mismo marcado `<span class="dot g|o|r"></span>` + nombre y rejilla de dos columnas con `minmax(0, 1fr)`). `.station-info` fija tipografía, tamaños, interlineado y color para que los overrides de Leaflet (`.leaflet-popup-content`, que cambia familia a Helvetica y agranda los `strong`) no hagan distinto el popup de la ficha; `.leaflet-popup-content > strong` solo afecta al popup de «Tu ubicación». El punto es el mismo `.dot` global (7 px), no un círculo inline. El horario ya no tiene pestaña propia: vive en Información. Tests: «Horario debajo de la dirección en Información (sin pestaña) y días en negrita», «formatHorarioHtml() marca los días en negrita, escapa y tiene respaldo», «Ficha de la tabla y popup comparten el mismo bloque Información», «Ficha y popup tienen los mismos tamaños y estilos de letra» y «Combustibles con el mismo punto y nombre en negrita que la tabla».

### Ruta al punto (🧭 Cómo llegar)
`stationRouteUrl(lat, lng)` (`js/helpers.js`) monta
`https://www.google.com/maps/dir/?api=1&destination=lat,lng&travelmode=driving`.
**No se pasa `origin`**: Google Maps usa la posición actual del dispositivo, así
que la app no pide permiso de geolocalización ni depende de `STATE.userLat`, y
el enlace es universal (abre la app en Android/iOS y el mapa web en escritorio).
Se usa en `stationInfoHtml()` (`js/brand-logos.js`, `.station-route` dentro de `.station-head`),
que a su vez comparten `popupHtml()` (`js/map.js`) y `showDetail()` (`js/table.js`, `#detailRoute`).
En ambas vistas el botón va en la misma línea que el nombre, alineado a la
derecha. Si la estación no tiene coordenadas válidas devuelve `null` y el
enlace se oculta.

### Seguimiento GPS en tiempo real (botón con punto azul)

Función **independiente** del 📍 de `locateUser()` (`js/api.js`): mientras aquel
hace un `getCurrentPosition()` puntual y guarda `STATE.userLat`/`STATE.userLng`
(usados por el filtro/orden de distancia y por `updateUserMarker()`), el
seguimiento vive en `js/live-gps.js` y **no toca ni esas variables, ni
`STATE.userMarker`, ni llama a `render()`**. Los dos pueden estar activos a la
vez y pintan capas distintas.

- **Botón `#liveGpsBtn`** con el punto azul estático (`.gps-btn-dot` con doble
  círculo, algo más pequeño y sin animación) en el grupo de acciones de la toolbar, junto a
  `#geolocBtn`, con `aria-pressed` y `aria-label` sincronizados desde
  `liveGpsSyncUi()`. El grupo Provincia usa 🏞️ para no repetir el 📍 de
  geolocalización. Toggle: `toggleLiveGps()` → `liveGpsStart()` /
  `liveGpsStop()`. `initLiveGps()` se llama en `js/main.js` tras `initMap()`.
- **Watch**: `navigator.geolocation.watchPosition()` en alta precisión
  (`LIVE_GPS_OPTIONS`: `enableHighAccuracy`, `maximumAge` 1 s, `timeout` 15 s).
  `clearWatch()` al parar y también al ocultar la pestaña
  (`visibilitychange`); al volver a ser visible se reanuda si sigue activo. No
  se persiste en localStorage.
- **Capas propias**: `STATE.liveGpsMarker` (`L.divIcon` `.gps-marker` con
  `.gps-pulse`, un halo azul pulsante detrás (mantiene el pulso con
  `prefers-reduced-motion`, habitual en móvil), y `.gps-arrow`, una flecha
  triangular grande —24 px de alto, caja 72×72, centrada en el halo— que gira
  indicando la dirección; sin punto sólido debajo) y `STATE.liveGpsAccuracy`
  (`L.circle` con el radio de `coords.accuracy`). El rumbo sale de `coords.heading` (brújula del
  dispositivo) o, si el navegador no lo da (`null`/`NaN`), se deduce con
  `liveGpsBearingDeg()`/`liveGpsDistanceM()` a partir del desplazamiento desde
  la posición anterior cuando es de al menos 2 m; en parado se conserva el
  último rumbo. `liveGpsOnPosition()` reutiliza las capas con
  `setLatLng()`/`setRadius()` y gira la flecha cambiando el `transform` del
  `.gps-arrow` en el DOM (así no se recrea el marcador y se mantiene la
  transición CSS de 0,25 s).
- **Seguimiento «centrar hasta que arrastre»**: `STATE.liveGpsFollowing`
  arranca a `true` y centra con `setView` en la primera posición; en las
  siguientes hace `panTo` suave. `dragstart` del mapa (solo interacción del
  usuario; los movimientos programáticos no lo disparan) lo pasa a `false` y
  muestra el botón flotante `#liveGpsRecenter` (🎯, dentro del contenedor del
  mapa), que llama a `liveGpsRecenter()` junto con un clic en el propio punto.
  Si el mapa está oculto (otra pestaña) el centrado se guarda en
  `_pendingLiveGpsCenter` y `liveGpsOnTabChange()` lo aplica desde el
  `setTimeout` de `setActiveTab()` cuando el mapa ya tiene tamaño real.
- **Errores**: permiso denegado (código 1) detiene el watch y avisa en
  `#infoText` con `setInfoText(..., true)`; el resto de errores avisa pero
  mantiene el seguimiento. Navegador sin geolocalización: aviso «no soportado»
  y no activa. Nunca `alert()`.

### Gráficas (canvas) — `js/chart-core.js` compartido

Hay **dos** gráficas (panel de detalle y popup del mapa) y las dos usan las mismas primitivas de `js/chart-core.js`, cargado **antes** que `chart-engine.js` en `index.html`:

- `chartSetupCanvas(canvas)`: mide, aplica `devicePixelRatio` y devuelve `{ ctx, W, H }`. Si el canvas aún no tiene layout (pestaña oculta), cae a los atributos `width`/`height`.
- `chartScale(data, padFrac)`: mín/máx con margen (mínimo 0.005).
- `chartAxes(ctx, …, gridCount, labelStep, style)`: rejilla + ejes de precio y etiquetas `dd-mm`. `style` permite ajustar fuentes y separaciones del modo compacto del popup.
- `chartMinMax(data)` y `chartIndices(data, count)`: extremos y los índices de las etiquetas para que no se solapen.
- `chartNearestPoint(points, mx, my, radius)` y `chartHoverKey(point)`: punto más cercano al cursor (12 px) e identidad `fecha|precio` del punto señalado. Son la base del **repintado selectivo**.
- **Tooltip** (`drawTooltip`): recuadro oscuro con precio (bold) arriba y fecha debajo.
- **chart-engine.js**: `renderPriceChart()` es el **renderer único** de las dos vistas. `drawPriceChart()` lo llama con `{ compact: false }` (panel de detalle) y `drawPopupPriceChart()` (`map.js`) con `{ compact: true }` tras comprobar que el canvas tiene layout. `compact` solo cambia márgenes, rejilla (3 vs 4), fuentes y separación de etiquetas; línea, puntos, extremos, hover y tooltip son los mismos.
- **Hover compartido**: `onChartHover()`/`onChartLeave()` viven en `chart-engine.js` y repintan llamando a `canvas._chartRedraw`, un closure que apunta a `window.drawPriceChart` o `window.drawPopupPriceChart` según la vista (así los tests pueden seguir sustituyéndolas para contar repintados). `attachChartTouch()` añade `touchstart`/`touchmove` (muestran el tooltip con el dedo), `touchend`/`touchcancel` (lo borran) y reutiliza el mismo hover, con listeners `passive`.
- **Nada de repintar en cada `mousemove`**: cada dibujo regenera `_chartPoints`, así que comparar por referencia siempre daría «distinto». `chartHoverKey()` compara fecha + precio y solo se redibuja la gráfica cuando el cursor pasa a otro punto (o sale a zona vacía, que borra el tooltip). `renderPriceChart()` reinicia `_chartHoverKey` al empezar.
- **La gráfica del popup solo se dibuja con layout visible**: `drawPopupPriceChart()` guarda la serie en `canvas._chartData` y, si el canvas no tiene tamaño (`getBoundingClientRect()` a 0 porque el popup está cerrado, el mapa oculto en otra pestaña o el tab de Histórico inactivo), **no dibuja**: el tamaño de respaldo de `chartSetupCanvas()` dejaba la gráfica cortada al volver. `redrawPopupCharts(root)` la repinta con el tamaño real y se llama al volver a `tab-map`/`tab-both` (tras `invalidateSize()`), en `popupopen`, al pulsar el tab Histórico ya cargado y al redimensionar la ventana.
- **Nunca abrir un popup con el mapa oculto**: en `tab-table` el mapa tiene `display:none` y Leaflet mide el popup a 0 (el fondo blanco sale recortando el texto). `mapTabActive()` (`map.js`, mira `STATE.activeTab`) guarda `updateMarkers()` y el click de fila de `main.js`; al pasar de la tabla al mapa se conserva `STATE.selectedId`, y `setActiveTab()` abre el popup en su `setTimeout` (ya con `invalidateSize()` hecho). Para saber si hay popup abierto usar `map._popup.isOpen()`, no `map._popup` (Leaflet no lo pone a `null` al cerrar).

`canvas._chartPoints` guarda los puntos en coordenadas de pantalla, `canvas._chartData` la serie, `canvas._chartCompact` la vista (`false` detalle, `true` popup), `canvas._chartRedraw` la función pública con la que se repinta y `canvas._chartHoverKey` el punto con tooltip visible; el hover los necesita para no repetir el dibujo.

- **Gráfica histórica**: Canvas 2D con dibujo manual (sin librería de charts), primitivas en `js/chart-core.js` para las dos gráficas. Tooltip al hover con precio + fecha en dos líneas.

## Tabs y paneles

### Tabs (propagación CSS/HTML/JS)

- `data-tab` en HTML usa **kebab-case**: `tab-map`, `tab-table`, `tab-both`, `tab-config`
- CSS clases usan el mismo kebab-case: `.tab-map`, `.tab-table`, `.tab-both`, `.tab-config`
- JS `setActiveTab(tabId)` recibe el mismo kebab-case
- JS comparaciones dentro de `setActiveTab` usan kebab-case

**Si se cambia un tab, actualizar los 3 lugares simultáneamente.**
El test "Clase CSS + panel + botón activo en todas las vistas" detecta mismatch.

### setActiveTab — cierre de paneles

En `controls.js`, `setActiveTab()` cierra automáticamente:

- `#detailPanel` al salir de `tab-table` o `tab-both`; también al entrar en `tab-both` (en cualquier pantalla)
- Popup del mapa (`map.closePopup()`) al salir de `tab-map` o `tab-both`

En la vista `tab-both`, pulsar una fila no abre la ficha flotante (ni en escritorio ni en móvil): el clic y Enter/espacio dejan `STATE.selectedId` y abren el popup del mapa (que ya trae Información con horario e Histórico). La ficha sigue disponible en `tab-table`; la regla `.tab-both .detail-panel { display: none !important; }` evita que aparezca si se entra desde una ficha abierta o si cambia el tamaño de la ventana.

### Movimiento reducido

`css/styles.css` cierra con un `@media (prefers-reduced-motion: reduce)` que deja transiciones y animaciones (slide del detalle, spinner de refresco) en 0,01 ms. No hace falta tocar el JS: el estado final es el mismo, solo se evita el movimiento.

## Toolbar y tabla

### Barra de estado (`#infoText`)

Los mensajes de la barra inferior se pintan siempre con `setInfoText(text, isError)` (`js/api.js`), que actualiza el texto y activa o retira la clase `.error` (`#infoText.error` en `css/styles.css`, rojo `#c62828` en negrita). Los errores al cargar provincias o estaciones y los fallos de geolocalización pasan `isError = true`; cualquier mensaje normal (cargando, gasolineras, posición manual, filtros) la retira. El aviso de API caída es independiente y vive en `#apiStatus` (`renderApiStatus()`).

### Toolbar — grupos de filtros

Orden actual de grupos:

1. Acciones (favoritos ☆, notificaciones 🔔, comparador 🧮, geolocalización 📍, caja de km `#maxDistance` y seguimiento GPS con punto azul)
2. Marca (justo a la derecha del grupo de acciones, tras el GPS)
3. Combustible
4. Provincia
5. Localidad
6. Mapa (tipo de mapa + separador + 🔍 buscar + 🔄 refrescar + ✕ limpiar filtros)
7. (actions-group con leyenda de precios)

Las tres acciones del grupo Mapa van juntas a propósito: con el ✕ en un
`filter-group` propio se reservaba su `min-width`, empujaba la leyenda a otra
fila en pantallas estrechas y el toolbar ganaba una línea de más.

Los emoji de los grupos van en `<span class="filter-ico">` y el texto en `<span class="label-text">`: en escritorio los iconos se ven a 1.1 rem y los botones de solo icono del toolbar a 1.05 rem (el de seguimiento GPS `#liveGpsBtn` va algo más grande, 1.25 rem, para distinguirse del 📍); en móvil el texto se oculta (`.filter-group-label .label-text { display: none }`) y los iconos suben a 1.2 rem (botones a 1.1 rem y `#liveGpsBtn` a 1.35 rem) sin afectar al texto de escritorio. La caja de km `#maxDistance` va justo a la derecha del 📍 (`#geolocBtn`) para indicar la distancia máxima desde tu ubicación, y `#liveGpsBtn` queda a la derecha de la caja. Los iconos de la barra de navegación inferior van a 1.2 rem en escritorio y 1.05 rem en móvil; el resto de controles de solo icono (cerrar ficha/modal, paginación, refrescar IA/caché, borrar descuento) también usan tamaños algo mayores.

**Accesibilidad**: los botones de solo icono (favoritos, notificaciones, comparador, geolocalización, seguimiento GPS, buscar, refrescar, limpiar) llevan `aria-label`, igual que los `select` de filtros y `#maxDistance`. `#favToggleBtn` mantiene `aria-pressed` y `#searchToggleBtn` `aria-expanded` sincronizados con el estado desde `controls.render()` y `main.js`.

El filtro `#fuelFilter` es **jerárquico**. `populateFuelFilter()` (`js/api.js`)
pinta un `<optgroup>` por cada entrada de `FUEL_GROUPS` (Gasolina, Gasóleo) con
una opción «todas» (su `value` es el nombre del grupo) y, debajo, cada subtipo
disponible en los datos (95/98 E5/E10, A/Premium/B…) como opción propia. Los
combustibles sueltos (GLP, AdBlue, Hidrógeno) van en un `optgroup` «Otros».
Elegir un subtipo filtra como combustible individual (`FUEL_KEYS[nombre]`);
elegir la opción de grupo mantiene el comportamiento de `FUEL_GROUPS`.


En móvil (`.toolbar-groups` con `flex-wrap: wrap`) los grupos se separan con
`row-gap`/`column-gap` para que las filas no parezcan un bloque apelotonado, y
`.price-legend` usa `flex-wrap: nowrap` para que la leyenda verde/amarillo/rojo
no se parta por dentro. El grupo del mapa (`.map-group`) no crece (`flex: 0 1
auto`): así la leyenda entra a su derecha en la misma fila. El combo `#mapStyle`
se recorta a 100 px en ≤480 px y a 90 px en ≤360 px para mantener 3 filas incluso
en móviles muy estrechos. Los filtros `#fuelFilter`, `#provFilter` y `#locFilter`
llevan sus anchos solo por CSS (110/80/80 px en escritorio, 85 px en ≤768 px y
`calc((100vw - 120px) / 3)` con tope de 110 px en ≤480 px, unos 90 px en 390 px)
para que quepan los tres en la misma fila en móvil, aprovechen el ancho
disponible y el grupo Mapa baje a la siguiente sin añadir una fila extra.

### Search toggle (🔍)

- **`#searchToggleBtn`** en el grupo Mapa, tras separador `.filter-sep`
- Muestra/oculta `.search-row` (que empieza oculto con clase `.hide`)
- Al abrir, hace foco automático en el input (`#search`)
- `aria-expanded` refleja si la fila está abierta
- El `input` pasa por `debounce(…, 200)` (`js/helpers.js`): `STATE.page = 1` se aplica al instante, pero `render()` espera a que el usuario deje de escribir
- Al resetear filtros, también se oculta la fila de búsqueda
- El separador `.filter-sep` es una línea vertical de 1px, se oculta en ≤768px

### Tabla — columnas

- **Tabla** (`.table-area`): Marca, Precio, Distancia, Localidad, Calle, Horario (6 columnas, sin Provincia)
- **Ambos** (`.both-table-area`): Marca, Precio, Distancia, Localidad, Calle, Horario (6 columnas)
- **Horario**: última columna, pintada con `formatHorarioHtml(d.Horario)` (`js/helpers.js`) dentro de `td.cell-horario` (días en `strong.horario-dias`); es ordenable como el resto (`data-col="Horario"`) y cae a «Horario no disponible» si la API no lo trae
- Paginación por defecto: 30 filas
- **Tabla "Ambos"**: comparte la paginación de la tabla (mismo `pageSize` y `STATE.page`)
- **Tabla "Tabla"**: paginada (default 30) con sort dual (asc/desc)
- **Móvil**: `orientation: any` en el manifest (la PWA gira a apaisado) y en ≤480px la tabla ya **no oculta** Localidad/Calle: `width: max-content` + scroll horizontal del `.table-wrap`
- **Columnas redimensionables y movibles** (`js/table.js`): `TABLE_COLUMNS` (`js/state.js`) define las 6 columnas; `STATE.columnOrder` y `STATE.columnWidths` se guardan en `saveState()` (`js/storage.js`) y se restauran en `main.js` antes de `initTableColumns()`. `initTableColumns()` añade un asa `.col-resize` a cada `<th>` y engancha el `pointerdown` de arrastre; `applyColumnOrder()`/`applyColumnWidths()` (desde `applyTableLayout()`) reordenan los `<th>` y el `<colgroup>` de `#table` y `#tableBoth` y aplican los anchos a la vez en ambas. `doSort()` pinta las celdas con `tableStationCells()` en el orden normalizado (`data-col` en cada `<td>`). Al redimensionar se hace una foto de todos los anchos, la tabla pasa a `.cols-sized` (`table-layout: fixed`, anchos en px y ancho total = suma) y se guarda al soltar; doble clic en el asa llama a `resetColumnWidths()`. Al arrastrar una cabecera más de 6 px se muestra el destino (`.col-drop-before`/`.col-drop-after`), se reordena al soltar y se suprime la ordenación del clic (`_tableColDragAt`, comprobado en `main.js`). Test 4.9: «Columnas redimensionables y movibles con persistencia».
- **Teclado**: cada `<tr>` lleva `tabindex="0"` y `:focus-visible` dibuja un contorno azul. `main.js` escucha `keydown`: con el foco en la fila, Enter o espacio abren el detalle igual que el clic (misma ruta que `showDetail()` y apertura del popup solo si el mapa está visible; en la vista Ambos no se abre la ficha, solo el popup).

### Reset filtros

- Sin re-fetch cuando ya hay datos cargados.
- También oculta `.search-row` y desactiva el botón 🔍.

### Dropdown marcas

- Posicionado con `position: fixed` + `getBoundingClientRect()` en JS, en lugar de `position: absolute` relativo al toolbar, para evitar problemas de stacking context del flex layout.
- En HTML es hijo directo de `.app` (NO anidado en toolbar)
- `z-index: 10000`

## Comparador de litros (🧮)

- Botón `#compareBtn` en el primer `filter-group`, **justo después de `#pushNotifBtn`**, solo con el icono 🧮 (`title` = "Comparar precios por litros").
- `js/compare.js` se carga **antes de `main.js`**; `main.js` llama a `initCompare()` con el resto de listeners.
- Resuelve **todas** las favoritas (`cmpEnsure()` sin corte previo) y `cmpCandidateIds()` deja las que tienen precio para `STATE.selectedFuel` (las que no tienen ese combustible no ocupan plaza). Sin filtro entran todas.
- Por defecto compara **todas las candidatas**: `STATE.compareCountCustom` es `false` y `cmpCount()` devuelve el total. El usuario puede fijar un límite con `#compareCount` o `#compareCountMinus`/`#compareCountPlus`; entonces `compareCountCustom` pasa a `true` y el límite se aplica sobre las candidatas (no sobre el orden de `STATE.favorites`). Los estados antiguos sin `compareCountCustom` se migran a «todas».
- Litros en `#compareLiters`: 25 por defecto, rango 1–1000. `STATE.compareLiters`, `STATE.compareCount` y `STATE.compareCountCustom` van en `saveState()`/`loadState()`; si añades otro ajuste del comparador, hazlo igual (ver [`storage-db.md`](./storage-db.md) → "Persistencia estado tras F5").
- El precio sale de `getSelectedFuelPrice()`/`getSelectedFuelName()`: respeta el filtro de combustible y los descuentos por marca. Si el filtro es un grupo o «Todos», cada tarjeta muestra el combustible real usado, porque no tiene por qué ser el mismo.
- Datos de cada favorita: primero `STATE.data` (la provincia cargada); si no está, `getCachedProvinceData(rec.provinceName)` y, si no hay caché, `apiFetch(FiltroProvincia/<id>)` + `cacheProvinceData()`. Se guarda **una promesa por provincia** en `_cmpProvince`: varias favoritas de la misma provincia hacen una sola petición.
- Cambiar los litros solo repinta (`cmpRender()`); cambiar el nº de favoritas no necesita recargar porque todas las estaciones ya están resueltas. Cerrar el modal invalida la carga en curso con `_cmpToken`.
- **No se hace foco en `#compareLiters` al abrir**: en móvil saltaría el teclado. Los controles van con `align-items: flex-start` para que «Litros» y «Favoritas» queden a la misma altura.
- **Foco accesible**: al abrir se guarda `document.activeElement` en `_cmpReturnFocus` y se enfoca `#compareClose`; `cmpFocusable()` lista los controles visibles y el `keydown` cicla Tab/Shift+Tab dentro del modal. Escape solo actúa con el modal abierto y, al cerrar, el foco vuelve al botón que lo abrió.
- Los tests **siembran `STATE.data`** con estaciones de prueba: la suite de caché deja la provincia vacía y el comparador no debe depender de la red. Ver sección 18 del `TEST_PLAN.md`.

## Z-index

- Todo elemento con `z-index` debe tener `position: relative` (o fixed/absolute)
- Si se añade un nuevo elemento con z-index, verificar stacking context
- Elementos conocidos con z-index:
  - `.toolbar`: `z-index: 100; position: relative`
  - `.bottom-tabs`: `z-index: 100; position: relative`
  - `.detail-panel`: `z-index: 200; position: absolute`
  - `#brandFilterDropdown`: `z-index: 10000; position: fixed`
