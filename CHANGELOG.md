# Changelog

Todos los cambios relevantes de **Localiza tu Gasolinera**. Hay una entrada por cada release integrada en `main`, ordenadas de la más reciente a la más antigua.

Cada entrada nueva tiene un **título descriptivo** y sigue este formato:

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

Las secciones `Añadido`/`Cambiado`/`Corregido` son las de siempre (solo las que apliquen) y se mantienen junto a la tabla y a `Por qué hacía falta` y `Qué se hizo`. La versión es el `APP_VERSION` de `sw.js`. Las entradas antiguas conservan su formato. Este documento absorbe el antiguo `docs/mejoras-petrol.md`: ya no hay dos historiales que mantener en paralelo.

## [2026-12-23] — CHANGELOG en la raíz y formato alineado con Consumo Luz

| Cambio | Detalle |
|--------|---------|
| `CHANGELOG.md` | **Movido** desde `docs/CHANGELOG.md` a la raíz. Cabecera con el formato de entrada nueva: título, tabla de cambios, secciones `Añadido`/`Cambiado`/`Corregido` (las que apliquen), `Por qué hacía falta`, `Qué se hizo` y versión final |
| `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, `docs/ROADMAP.md`, `docs/test/TEST_PLAN.md` | Enlaces y referencias actualizados a `CHANGELOG.md` en la raíz |
| `sw.js` | Sin cambios: es un commit solo de documentación, `APP_VERSION` sigue en 88 |

### Cambiado
- El CHANGELOG pasa a vivir en la raíz y las entradas nuevas siguen el formato de Consumo Luz (https://github.com/jblancoantelo/consumoluz), con las secciones por tipo de cambio y la versión al final.
- Las referencias al historial en la documentación apuntan ya a `CHANGELOG.md`.

### Por qué hacía falta
- El historial estaba dentro de `docs/` y el formato de las entradas nuevas no recogía las secciones `Añadido`/`Cambiado`/`Corregido` ni la versión final que usa Consumo Luz.
- Alinear ambos proyectos facilita redactar las entradas y leer el motivo, la solución y la versión de cada cambio.

### Qué se hizo
- Se movió `docs/CHANGELOG.md` a `CHANGELOG.md` y se actualizaron todos los enlaces y referencias del repositorio.
- Se sustituyó la cabecera por la plantilla de formato nueva, adaptada al `APP_VERSION` numérico de esta app.
- Las entradas antiguas conservan su formato.

- Versión **88**.

## [2026-12-23] — Iconos más grandes en escritorio (toolbar, filtros y barra de navegación)

| Cambio | Detalle |
|--------|---------|
| `css/styles.css` | En escritorio suben los iconos de filtros (`.filter-ico` 0.9 → 1.1 rem), los botones de solo icono del toolbar (`#favToggleBtn`, `#pushNotifBtn`, `#compareBtn`, `#geolocBtn`, `#searchToggleBtn`, `#refreshBtn`, `#resetFiltersBtn` a 1.05 rem), los iconos de la barra de navegación (`.bottom-tab .tab-icon` 0.9 → 1.2 rem), el separador `.filter-sep` (14 → 16 px) y los controles de solo icono de cierre, paginación, IA, caché y descuentos. Los overrides móviles se ajustan para seguir siendo iguales o mayores (botones 1.1 rem, `.filter-ico` 1.2 rem, `.tab-icon` 1.05 rem) |
| `README.md`, `docs/dev/arquitectura.md` | Tamaños de iconos documentados para escritorio y móvil |
| `sw.js`, `manifest.json` | `APP_VERSION` 87 → 88 y `?v=88` en los iconos |

### Por qué hacía falta

- En escritorio los iconos del toolbar y de la navegación inferior se veían pequeños en comparación con el móvil, donde ya se habían agrandado en un cambio anterior. Los botones de favoritos, notificaciones, comparador y geolocalización heredaban el tamaño de texto de `.filter-group .btn` (0.7 rem) y quedaban más pequeños que la lupa o el refrescar.

### Qué se hizo

- Se unificó el tamaño de todos los botones de solo icono del toolbar (1.05 rem en escritorio, 1.1 rem en móvil) y se agrandaron los emoji de los filtros y los iconos de las pestañas inferiores.
- Se agrandaron también los cierres de ficha y comparador, las flechas de paginación y los botones de solo icono de IA/caché/borrar descuento, manteniendo clases y accesibilidad sin cambios.
- Los tamaños móviles se recalibraron para no quedar por debajo de los de escritorio.

## [2026-12-22] — Etiqueta del TTL: «horas de caché de precios por provincia (no afecta al resto)»

| Cambio | Detalle |
|--------|---------|
| `index.html` | La etiqueta de `#cacheTtl` pasa a «horas de caché de precios por provincia (no afecta al resto)» y el `title` aclara que el histórico no caduca por este ajuste |
| `README.md`, `docs/dev/storage-db.md`, `docs/test/TEST_PLAN.md` | Texto de la etiqueta actualizado en la documentación |
| `docs/test/full_test.mjs` | Test 7.4 comprueba el nuevo texto («por provincia» y «no afecta al resto») |
| `sw.js`, `manifest.json` | `APP_VERSION` 85 → 86 y `?v=86` en los iconos |

### Por qué hacía falta

- La etiqueta anterior hablaba de «solo afecta a los precios; no al histórico», pero el ajuste es por provincia y tampoco toca la lista de provincias, los marcadores de reintento ni el catálogo de modelos de IA. El nuevo texto deja claro que solo aplica a los precios vivos de cada provincia y que no afecta al resto.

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

### Por qué hacía falta

- En móvil la vista Ambos ocupa el mapa arriba (40 %) y la tabla abajo, con poco alto. Al pulsar una fila se abría la ficha flotante (`#detailPanel`) encima de la tabla y tapaba las últimas filas, dejando casi sin sitio para leer los resultados.
- En esa vista el popup del mapa ya muestra la información de la estación y su histórico, así que la ficha flotante era redundante y molesta.

### Qué se hizo

- En móvil y vista Ambos, seleccionar una fila mantiene la estación seleccionada y abre/actualiza su popup en el mapa, sin abrir la ficha flotante.
- La ficha sigue funcionando en la pestaña Tabla, en escritorio y desde el resto de accesos; al entrar en Ambos en móvil se cierra si venía abierta.
- La regla CSS evita que la ficha aparezca si el tamaño cambia con ella ya abierta.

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

### Por qué hacía falta

- El ajuste de horas de caché estaba debajo del histórico y se llamaba simplemente «datos vivos», así que parecía aplicar a toda la caché. En realidad solo fija el TTL de las entradas `prov_*` de precios vivos, y solo para los guardados posteriores; el histórico es inmutable y la lista de provincias tiene su propio TTL fijo.
- La documentación solo lo mencionaba de pasada en la tabla de push y en una línea de decisiones, sin explicar qué entra, qué queda fuera ni el caso del valor 0.

### Qué se hizo

- El control se coloca entre los datos vivos y el histórico, con texto explícito de que solo afecta a los precios.
- Se documenta el alcance completo en `docs/dev/storage-db.md` y se enlaza desde `README.md` y `docs/PUSH_NOTIFICATIONS.md`.
- El test 7.4 comprueba el nuevo emplazamiento y el texto de la etiqueta.
- Se deja anotado que el valor 0 se guarda como 12 h por el `|| 12` de `js/db.js` y `sw.js` (no se cambia el comportamiento en este cambio).

## [2026-12-22] — El comparador incluye todas las favoritas con el combustible filtrado

| Cambio | Detalle |
|--------|---------|
| `js/compare.js` | Resuelve **todas** las favoritas (no solo las N primeras) y `cmpCandidateIds()` filtra las que tienen precio para `STATE.selectedFuel`; por defecto entran todas y el límite manual se aplica sobre esas candidatas. `cmpEnsure()` ya no recibe corte y `cmpRender()` avisa si ninguna tiene ese combustible |
| `js/state.js`, `js/storage.js`, `js/main.js` | `STATE.compareCount` pasa a 0 («todas») y se añade `STATE.compareCountCustom`: solo se restaura un límite fijado a mano; los estados antiguos con `compareCount: 5` se migran a comparar todas |
| `docs/test/full_test.mjs` | Nuevo test de regresión con 8 favoritas y filtro de Gasolina 98 E5: salen las 3 que lo tienen aunque estén más allá de la 5.ª, y el límite de 2 se aplica sobre ellas; la suite pasa a **301 tests** (294 HTTP + 7 `file://`) |
| `README.md`, `docs/dev/arquitectura.md`, `docs/test/TEST_PLAN.md` | Comportamiento, persistencia y contador de tests actualizados |
| `sw.js`, `manifest.json` | `APP_VERSION` 83 → 84 y `?v=84` en los iconos |

### Por qué hacía falta

- Al filtrar por Gasolina 98 E5 con varias favoritas que la tenían, la modal solo comparaba las 5 primeras favoritas por orden de marcado: las que no ofrecían ese combustible ocupaban plaza y las que sí lo tenían más allá de la 5.ª no aparecían nunca. El contador de favoritas se aplicaba antes de comprobar el precio del combustible filtrado.

### Qué se hizo

- El comparador carga los datos de todas las favoritas, descarta las que no tienen precio para el filtro activo y, por defecto, compara todas las que cumplen. El control de favoritas sigue disponible para poner un tope, pero ahora ese tope cuenta solo entre las que tienen ese combustible. Los ajustes antiguos guardados con 5 pasan automáticamente a «todas».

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

### Por qué hacía falta

- Todas las estaciones de una misma marca compartían el mismo icono de surtidor, así que en el mapa y la tabla había que leer el rótulo para saber si una gasolinera era Repsol, Cepsa o una cooperativa local. El usuario ya había pedido reconocer las marcas de un vistazo manteniendo el semáforo de precio.

### Qué se hizo

- Se han descargado y preparado **41 logos locales** (SVG, PNG, JPG o WebP) de las marcas que concentran la mayor parte de las estaciones de España, usando Wikimedia Commons (dominio público o CC BY-SA 4.0 con atribución en `SOURCES.md`) y webs oficiales cuando no había original disponible. Además del top 40 se han añadido Carbugal y Petrocash, muy presentes en Galicia.
- El marcador, la fila de la tabla, la cabecera de la ficha y el popup muestran el logo dentro de la misma chapa blanca con borde verde/naranja/rojo del precio; las marcas sin logo (Petrocat, GM Oil) y los rótulos desconocidos siguen mostrando el surtidor.
- El emparejamiento por rótulo normaliza tildes, mojibake de la API y sufijos (`BP NASSICA 365`, `BONÀREA AGRUPA`, `ASC CARBURANTES`), sin confundir marcas por palabras sueltas (`LA HAMBRE` no es HAM).
- Los logos se precachean en el Service Worker y se versionan con la app; los titulares conservan sus marcas y el uso es solo informativo, tal como se recoge en `NOTICE`, `docs/legal/marca.md` y `icons/brands/SOURCES.md`. La pestaña Config muestra además un aviso legal visible con enlace a las fuentes/licencias y a la vía de retirada.
- Verificado con `node check-syntax.mjs` (26/26), `node scripts/check-docs.mjs` y la suite completa (**300 tests**).

## [2026-12-21] — Estrella de favorita más grande, sobresaliendo de la esquina

| Cambio | Detalle |
|--------|---------|
| `js/helpers.js` | **Nuevo** `fuelFavStarSvg(offsetX)` y `FUEL_FAV_STAR_POINTS`: estrella de favorita más grande que la chapa, con borde oscuro y `overflow="visible"` en el SVG para que sobresalga por la esquina superior derecha |
| `docs/test/full_test.mjs` | El test 21.4 comprueba además `overflow="visible"` y que la estrella sale del viewBox (`-1.70`); la suite sigue en **295 tests** (288 HTTP + 7 `file://`) |
| `docs/dev/arquitectura.md`, `docs/test/TEST_PLAN.md` | Estrella grande y `fuelFavStarSvg()` documentados |
| `sw.js`, `manifest.json` | `APP_VERSION` 78 → 79 y `?v=79` en los iconos |

### Por qué hacía falta

- La estrella de favorita anterior era demasiado pequeña y quedaba dentro de la chapa, por lo que costaba verla sobre el mapa.

### Qué se hizo

- La estrella dorada se ha agrandado y lleva `overflow="visible"` en el SVG para sobresalir un poco por la esquina superior derecha del marcador, tanto en estaciones seleccionadas como normales.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**295 tests**).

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

### Por qué hacía falta

- En el mapa todas las estaciones usaban el mismo icono de surtidor coloreado por precio, así que no se distinguían a simple vista las que ya estaban marcadas como favoritas.

### Qué se hizo

- El SVG del surtidor admite ahora una estrella dorada grande en la esquina superior derecha, con borde oscuro y `overflow="visible"` para que sobresalga un poco del icono; tanto el surtidor de respaldo como las chapas con logo de marca comparten `fuelFavStarSvg()`. Solo aparece en las estaciones favoritas (la tabla mantiene su columna de estrella).
- Al pulsar la estrella en el popup, el detalle o la tabla, el marcador se actualiza sin recrearse: la firma del render incorpora la lista de favoritas y reutiliza la misma capa cambiando solo el icono.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**295 tests**).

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

### Por qué hacía falta

- Las estaciones eran puntos de color (`circleMarker` en el mapa, `.dot` de 7 px en la tabla) sin ninguna seña de que fueran gasolineras: no se distinguían de otros marcadores de color.

### Qué se hizo

- Un único icono de surtidor (`fuelPumpSvg`) se comparte entre mapa y tabla: chapa blanca con **borde y glifo del color del semáforo** (verde/naranja/rojo), de modo que el código de precio no se pierde.
- En el mapa cada estación es un `L.marker` con `divIcon` de 26 px; la seleccionada crece a 34 px y lleva un halo amarillo por CSS, sin cambiar el color del semáforo.
- El SVG va en `js/helpers.js`, así que no hay imágenes nuevas que añadir a `ASSETS` ni que cachear.
- Se mantiene la reutilización de capas por `IDEESS` (solo se cambia el icono, no se recrea el marcador) y cada marcador lleva `title` con el rótulo.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**294 tests**).

## [2026-12-20] — Respaldo con caché si la API del Ministerio falla

| Cambio | Detalle |
|--------|---------|
| `js/db.js` | `getCachedProvinceData()` y `getCachedProvinces()` **ya no borran** la entrada caducada al leerla; aceptan `{ allowStale: true }` para devolverla como respaldo. `getCachedProvinceEntry()` expone `{ data, timestamp, ttl }` y `provinceCacheMap` guarda el registro completo |
| `js/api.js` | `fetchProvinces()` usa la lista de provincias caducada al instante y la refresca en segundo plano (`refreshProvincesInBackground()`); `fetchProvinceData()` pinta la provincia caducada al instante (`refreshProvinceInBackground()`) y, si falla el 🔄, cae a la caché en vez de dejar el mapa vacío. `refreshCurrentData()` no encadena el histórico si la API está caída |
| `js/storage.js` | `updateCacheExpiryLabel()` muestra «caché del dd/mm/aaaa hh:mm (caducada)» cuando la entrada ya venció |
| `js/compare.js`, `js/ai-context.js` | Las favoritas y el comparador también usan la caché caducada si la API no responde |
| `docs/test/full_test.mjs` | Test nuevo en Caché (entrada caducada conservada y recuperable con `allowStale`); la suite pasa a **294 tests** (287 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 75 → 76 y `?v=76` en los iconos |

### Por qué hacía falta

- Con la API del Ministerio caída, la app borraba las cachés caducadas (`prov_*` y `provinces_list`) al leerlas y luego intentaba la petición; al fallar, el mapa, la lista de filtros y el desplegable de provincias quedaban vacíos aunque hubiera datos guardados.
- La lista de provincias es prácticamente inmutable y los precios de hace unas horas son mucho más útiles que una pantalla vacía.

### Qué se hizo

- Una entrada caducada ya no se borra al leerla: sigue en IndexedDB (en ámbar en Config → Caché) y se usa como último respaldo. Solo desaparece si se borra a mano o se limpia la caché.
- Si hay caché caducada, se pinta de inmediato y se lanza un refresco silencioso en segundo plano; si la API responde se actualizan datos y desplegable, y si no, se mantiene la caché y la barra lo indica con «caché del … (caducada)».
- El mismo respaldo se aplica a las favoritas del chat IA y al comparador de litros.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**294 tests**).

## [2026-12-19] — Error al cargar en rojo en la barra de estado

| Cambio | Detalle |
|--------|---------|
| `js/api.js` | **Nuevo** `setInfoText(text, isError)` pinta el mensaje en `#infoText` y activa/desactiva la clase `.error`; todos los avisos de carga, error y geolocalización pasan por él |
| `js/controls.js`, `js/main.js` | Los mensajes normales de la barra también llaman a `setInfoText()` para retirar la clase `.error` |
| `css/styles.css` | `#infoText.error`: texto rojo (`#c62828`) en negrita |
| `docs/test/full_test.mjs` | Test nuevo en Accesibilidad; la suite pasa a **293 tests** (286 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 74 → 75 y `?v=75` en los iconos |

### Por qué hacía falta

- Cuando fallaba la carga de provincias o de una provincia, el mensaje de error aparecía en la barra de estado con el mismo gris que los avisos normales y pasaba desapercibido.

### Qué se hizo

- Los mensajes «Error al cargar provincias», «Error: provincia no válida», «Error al cargar <provincia>» y los fallos de geolocalización se muestran ahora en rojo y negrita en `#infoText`.
- Al llegar cualquier mensaje normal (cargando, gasolineras, posición manual, etc.) se retira la clase `.error`, así que el rojo no se queda pegado.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**293 tests**).

## [2026-12-19] — Log de API resumido: OK/KO y nº de registros devueltos

| Cambio | Detalle |
|--------|---------|
| `js/api.js` | `apiResponseSummary()` clona la respuesta y cuenta `ListaEESSPrecio` (`estaciones`) o los elementos de un listado (`items`); `apiFetch()` guarda `http`, `n`, `kind` y `empty` |
| `js/api.js` | Un `200` con 0 registros se registra como **KO** (`ok: false`, `empty: true`); red caída y 5xx siguen siendo KO con su motivo |
| `js/api.js` | `renderApiLog()` pinta hora, `OK`/`KO`, duración, `N estaciones`/`N regs.`, `HTTP 5xx`/error y la ruta sin la base del Ministerio (`apiLogShortUrl()`), con la URL completa en `title` |
| `css/styles.css` | `.log-warn` (contador 0 en ámbar) y `.log-count` |
| `docs/test/full_test.mjs` | 4 tests nuevos en Ring logs; la suite pasa a **292 tests** (285 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 73 → 74 y `?v=74` en los iconos |

### Por qué hacía falta

- El log solo mostraba hora, duración y la URL: un `200 OK` con `ListaEESSPrecio: []` (como la caída parcial del Ministerio del 19/12/2026) parecía correcto aunque no devolviera ninguna gasolinera.

### Qué se hizo

- Cada línea del log de API indica ahora el resultado real de la llamada: `OK` o `KO`, cuántas estaciones/registros devolvió y, si falló, el HTTP o el error de red. La ruta se muestra recortada para que quepa de un vistazo y la URL completa queda en el `title`.
- Si el HTTP es 200 pero la lista llega vacía, se marca KO con el contador `0` en ámbar: así la caída parcial del Ministerio se detecta a simple vista.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**292 tests**).

## [2026-12-14] — Chat IA: fecha y hora en cada mensaje

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | `addAiMessage()` acepta un `stamp` opcional y pinta `<div class="ia-msg-time">🕐 dd/mm/aaaa hh:mm</div>` dentro de los mensajes `user` y `assistant`; la marca se guarda en `data-ts` y se persiste con el historial |
| `js/ai-chat.js` | `formatAiTimestamp()` da el formato fijo `dd/mm/aaaa hh:mm`; `persistAiChat()`/`restoreAiChatHistory()` conservan `ts` en el array de localStorage |
| `css/styles.css` | `.ia-msg-time`: línea gris pequeña alineada a la derecha bajo el texto, fuera de `data-raw` |
| `docs/test/full_test.mjs` | 2 tests nuevos (fecha visible y persistida, y que no se reenvía al modelo); la suite pasa a **288 tests** (281 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 72 → 73 y `?v=73` en los iconos |

### Por qué hacía falta

- El chat no dejaba claro cuándo se envió cada pregunta ni cuándo llegó cada respuesta, y al recargar el historial se perdía esa referencia temporal.

### Qué se hizo

- Cada turno real (el mensaje del usuario y la respuesta del LLM) lleva su fecha y hora local en la zona horaria del dispositivo.
- La marca se guarda junto al mensaje en `localStorage`, de modo que al reabrir la app se reconstruye igual (los mensajes antiguos sin `ts` simplemente no muestran fecha).
- Como la fecha va en un hijo del mensaje y no en `data-raw`, el modelo no la recibe y no interfiere con la edición del mensaje.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**288 tests**).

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

### Por qué hacía falta

- `ai-chat.js` mezclaba en 2.211 líneas proveedores, claves, proxy, catálogo de modelos, configuración, contexto, Markdown, historial y UI. Cualquier cambio obligaba a recorrer un fichero enorme y los tests no podían aislar el renderizador de Markdown.
- El resto de #20 ya estaba hecho (CI, renderer único y estilos); este era el último refactor pendiente.

### Qué se hizo

- Se partió por bloques naturales, sin cambiar comportamiento ni APIs: los scripts siguen siendo clásicos y comparten el ámbito global.
- `ai-config.js` engancha `initAiChat()` al arrancar; el orden de carga queda documentado en `index.html` y protegido por un test de Build.
- Verificado con `check-syntax.mjs` (25/25), `check-docs.mjs` y la suite completa (**286 tests**).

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

### Por qué hacía falta

- Los botones de solo emoji no tenían nombre accesible para lectores de pantalla y los errores de geolocalización bloqueaban con `alert()`.
- El comparador era un diálogo `aria-modal` sin trampa de foco: Tab se escapaba a la página de fondo.
- Las filas de la tabla solo respondían al ratón y las gráficas solo a `mousemove`: en móvil tocar un punto no mostraba nada.

### Qué queda pendiente (decisiones de diseño de #18)

- Diferenciar los precios por forma además de por color (daltonismo).
- Valorar mapa `street` por defecto en vez de satélite.
- Umbrales fijos por combustible frente a percentiles.
- Modo oscuro de interfaz (va con #21/#22).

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

### Por qué hacía falta

- `drawPriceChart()` y `drawPopupPriceChart()` eran dos copias de ~100 líneas con los mismos ejes, puntos, extremos y tooltip: cualquier cambio había que hacerlo dos veces y se desincronizaban.
- Muchos avisos y logs se construían con `style=` incrustado, lo que impide tematizarlos desde CSS (necesario para el modo oscuro de #21).

### Qué se hizo

- Un solo renderer con un modo `compact` que solo cambia márgenes, rejilla, fuentes y separación de etiquetas; misma lógica de hover selectivo y mismo tooltip.
- `chartAxes()` parametriza lo poco que era distinto entre las dos vistas.
- Estilos de presentación movidos a clases; se mantienen en línea únicamente los anchos calculados de la barra de caché.
- Verificado con `check-syntax.mjs`, `check-docs.mjs` y la suite completa (**280 tests**).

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

### Por qué hacía falta

- No había ninguna comprobación automática: un `ASSETS` desincronizado o un error de sintaxis solo se veía al ejecutar la suite a mano.
- El repo arrastraba restos de la revisión completa: un script de tests obsoleto, dependencias de producción que no se usan y el orden de carga de scripts sin documentar.

### Qué se hizo

- CI mínima y rápida, sin `npm install` (los tres scripts solo usan Node).
- Limpieza de `package.json` y del script legado, y `.opencode/` ignorado.
- Deduplicado el formateo de fecha del log de API y documentado el orden de scripts y la independencia de `offline.html`.
- Los refactors grandes de #20 se entregaron después: renderer único de gráficas y estilos en la PR #31, y el split de `ai-chat.js` en módulos en la siguiente entrega.
- Verificado con `check-syntax.mjs`, `check-docs.mjs` y la suite completa (**278 tests**).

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

### Por qué hacía falta

- El histórico hace cientos de operaciones seguidas (hasta 180 fechas × 2 escrituras): abrir y cerrar IndexedDB en cada `dbGet`/`dbPut` era coste puro.
- La leyenda y los percentiles se recalculaban, ordenaban todos los precios y reescribían el DOM en cada `render()`, incluso al abrir un detalle o pulsar un marcador que no cambia los precios.
- Con 90 o 180 días, el usuario veía «Cargando histórico…» sin saber si avanzaba.

### Qué se hizo

- Conexión compartida a nivel de módulo (la promesa, para que dos llamadas simultáneas no abran dos) y liberación en `versionchange`/`close`.
- Firma de leyenda = combustible activo + descuentos + IDEESS filtrados + cambio de `STATE.data`; si no cambia, no se toca ni el DOM ni `_lo`/`_hi`.
- Lotes de 5 fechas con callback de progreso, cableado en el aviso del 🔄, el modal y el popup.
- Verificado con `check-syntax.mjs`, `check-docs.mjs` y la suite completa (**278 tests**).

## [2026-12-13] — Rendimiento: marcadores reutilizados por IDEESS (#19, parte 2)

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | `updateMarkers()` reutiliza las capas de `STATE.markerMap` por `IDEESS`: `setLatLng()`, `setRadius()`, `setStyle()` y `setPopupContent()`; solo hace `removeLayer()` de las que dejan de pasar el filtro. Antes se destruían y recreaban todas en cada render |
| `js/controls.js` | El guard de marcadores ya no compara solo los IDEESS: añade la estación seleccionada y la referencia de `STATE.data`, así un 🔄 con los mismos IDs refresca colores y popups en vez de dejarlos con los precios viejos |
| `js/state.js` | `_prevSelectedId` y `_prevRenderedData` para esa firma |
| `docs/test/full_test.mjs` | 3 tests nuevos; la suite pasa a **275 tests** (268 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 66 → 67 y `?v=67` en los iconos (lo hace `bump-version.mjs`) |

### Por qué hacía falta

- Cada render destruía y volvía a crear todos los `circleMarker` (con su `bindPopup`) aunque el filtro no hubiera cambiado: en Madrid o Barcelona son cientos de capas.
- El guard `_prevFilteredIds` solo miraba los IDs: al pulsar 🔄 con las mismas estaciones, los marcadores se quedaban con los colores y los popups de los precios anteriores.

### Qué se hizo

- Reutilización por `IDEESS` con actualización in situ de posición, radio/color (incluida la estación seleccionada) y contenido del popup; las capas que salen del filtro se retiran una a una.
- Firma de refresco = IDs filtrados + estación seleccionada + referencia de `STATE.data`; `toggleFavorite()` sigue actualizando su popup sin forzar un repintado global.
- Verificado con `check-syntax.mjs`, `check-docs.mjs` y la suite completa (**275 tests**).

## [2026-12-13] — Rendimiento: debounce del buscador y repintado selectivo de las gráficas (#19)

| Cambio | Detalle |
|--------|---------|
| `js/helpers.js` | Nuevo `debounce(fn, wait)` con `cancel()`: agrupa ráfagas de eventos en una sola llamada |
| `js/main.js` | El `input` de `#search` pasa por `debounce(…, 200)`. `STATE.page = 1` se aplica al instante; el `render()` completo espera a que el usuario deje de escribir |
| `js/chart-core.js` | Nuevas primitivas compartidas `chartNearestPoint()` (punto más cercano en 12 px) y `chartHoverKey()` (`fecha|precio`) |
| `js/chart-engine.js`, `js/map.js` | El hover ya no redibuja la gráfica en cada `mousemove`: solo cuando cambia el punto señalado o se sale a zona vacía (para borrar el tooltip). `_chartHoverKey` se reinicia en cada dibujo completo |
| `docs/test/full_test.mjs` | Nueva sección de rendimiento con 4 tests; la suite pasa a **272 tests** (265 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 65 → 66 y `?v=66` en los iconos (lo hace `bump-version.mjs`) |

### Por qué hacía falta

- Cada tecla del buscador recorría y repintaba tabla, mapa y vista «Ambos»: en Madrid, Barcelona o Valencia se notaba al escribir.
- Las dos gráficas se redibujaban enteras en cada `mousemove`, aunque el cursor siguiera sobre el mismo punto.

### Qué se hizo

- `debounce()` en el buscador, con el reinicio de página inmediato para que la paginación no quede desfasada.
- `chartNearestPoint()` centraliza el barrido que estaba duplicado y `chartHoverKey()` evita comparar objetos que se regeneran en cada dibujo; el tooltip se limpia al salir del punto.
- Verificado con `check-syntax.mjs`, `check-docs.mjs` y la suite completa (**272 tests**).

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

### Por qué hacía falta

- La IA recibía los favoritos como registros sin precios, así que no podía comparar ni citar sus tarifas.
- La vista «Ambos» ignoraba la paginación y podía pintar cientos de filas de golpe.
- El SW guardaba también los 5xx de la API: al volver el servicio, la app seguía sirviendo el error cacheado.
- El aviso de suscripción push se creía a localStorage aunque el navegador hubiera revocado el permiso.
- Gemini no distinguía sus respuestas del contexto y Chrome Nano usaba una API retirada; la clave de Google ya va en cabecera desde la release anterior.
- El popup y el modal usaban ventanas de histórico distintas, y la búsqueda no encontraba «Alcalá» escribiendo «alcala».

### Qué se hizo

- Resolución de favoritas con la misma estrategia que el comparador de litros; roles y `systemInstruction` para Gemini; `LanguageModel` para Chrome Nano; historial de IA limitado a turnos reales.
- Paginación compartida, búsqueda normalizada, descuentos insensibles a mayúsculas, `STATE.historyDays` como valor único y timeout de 30 s en todas las peticiones al Ministerio.
- Reconciliación de la suscripción push contra el navegador y apertura de favoritas de otras provincias desde la notificación.
- Verificado con `check-syntax.mjs` y la suite completa (**268 tests**).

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

### Por qué hacía falta

- Varios campos que llegan de la API del Ministerio se pintaban con `innerHTML` sin escapar. El riesgo real es moderado (la API es oficial y va por HTTPS), pero el patrón era frágil: un `<img onerror=…>` en un rótulo ejecutaría JavaScript.
- El log de push guardaba el endpoint completo y el secreto `auth` entero en localStorage (visible en Config). Con endpoint + `auth` + `p256dh` cualquiera puede enviar notificaciones a ese navegador.
- La clave de Gemini iba como `?key=` en la URL; las query strings acaban en historiales, proxies y logs.
- Leaflet se cargaba desde unpkg sin `integrity`: un compromiso de la cadena de suministro ejecutaría código ajeno.

### Qué se hizo

- Un solo `escapeHtml()` compartido (y los tres alias locales delegando) aplicado a todos los puntos donde entra dato externo. `compare.js` y `storage.js` ya escapaban con sus propias copias: ahora comparten la implementación.
- Secretos de push recortados en el log y en consola; la clave de Google en cabecera; SRI verificado con los hashes reales de unpkg; `offline.html` sin URLs `javascript:`.
- Queda fuera, como estaba previsto: CSP (necesita refactor de scripts/estilos en línea), restringir la clave de CARTO en su panel y guardar solo un flag de push en localStorage.
- Verificado con `check-syntax.mjs` y la suite completa (**255 tests**).

## [2026-12-11] — Popup: ✕ más grande y separada de «Cómo llegar»

| Cambio | Detalle |
|--------|---------|
| `css/styles.css` | `.leaflet-container a.leaflet-popup-close-button` pasa de 18 a 26 px con glifo de 24 px (y hover oscuro); `.popup-route` lleva `margin-right: 24px` para dejar hueco con la ✕; `.popup-head strong` anula el `margin-bottom` del popup |
| `docs/test/full_test.mjs` | Nuevo test que mide el tamaño de la ✕ (≥20 px) y el hueco con el pill (≥8 px); la suite pasa a **248 tests** (241 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 62 → 63 y `?v=63` en los iconos (lo hace `bump-version.mjs`) |

### Por qué hacía falta

- La ✕ de Leaflet (18 px) quedaba justo encima del botón «Cómo llegar» y era fácil pulsar una cosa por otra, sobre todo en móvil.

### Qué se hizo

- Se agranda la ✕ y se aplica un margen derecho al pill para que entre ambos quede un hueco de ~13 px. La cabecera (nombre + botón) sigue en una sola línea.
- Verificado con `check-syntax.mjs` y la suite completa (**248 tests**).

## [2026-12-11] — Popup y ficha con los combustibles iguales

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | `popupHtml()` deja de pintar un círculo inline de 9 px y pasa a usar el mismo marcado que `allFuelsHtml()`: `<span class="dot g\|o\|r"></span>` + nombre, sin `:` |
| `css/styles.css` | `.popup-fuels` copia la rejilla de `.detail-panel .fuels` (dos columnas, `gap: 0.05rem 0.6rem`, 0.75 rem), con la segunda columna `minmax(0, 1fr)` para no desbordar el popup, y pone el nombre en negrita con `:nth-child(odd)` |
| `docs/test/full_test.mjs` | Nuevo test que mide el `.dot` del popup contra uno de la misma clase y comprueba el peso 600 y las dos columnas; la suite pasa a **247 tests** (240 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 61 → 62 y `?v=62` en los iconos (lo hace `bump-version.mjs`) |

### Por qué hacía falta

- El popup usaba su propio círculo (9 px, borde gris) y una lista con `nombre: precio`, mientras la ficha usaba el `.dot` de 7 px y dos columnas con el nombre en negrita. Al cambiar entre mapa y tabla, los mismos combustibles se veían distintos.

### Qué se hizo

- Una sola fuente visual: la clase `.dot` global y la misma rejilla en las dos vistas. Ahora el color (verde/naranja/rojo por percentiles), el tamaño, la forma y la negrita coinciden.
- Verificado con `check-syntax.mjs` y la suite completa (**247 tests**).

## [2026-12-11] — «Cómo llegar» junto al nombre de la estación

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | El popup envuelve el nombre y el botón en `.popup-head` (flex): el nombre se queda a la izquierda y `.popup-route` a la derecha, en la misma línea; el enlace deja de ir bajo la dirección |
| `index.html` | La ficha agrupa `#detailBrand` y `#detailRoute` en `.detail-head` (flex), con el botón a la derecha del nombre |
| `css/styles.css` | `.popup-head`/`.detail-head` con `justify-content: space-between`; el nombre encoge y el botón no se parte (`white-space: nowrap`); fuera los márgenes que lo separaban de la dirección |
| `sw.js`, `manifest.json` | `APP_VERSION` 59 → 60 y `?v=60` en los iconos (lo hace `bump-version.mjs`) |

### Por qué hacía falta

- Con el enlace bajo la dirección, en el popup robaba una línea de más y
  separaba el nombre de los precios; en la ficha alargaba la cabecera. El
  botón es una acción de la estación, así que su sitio natural es al lado del
  nombre.

### Qué se hizo

- Se mantiene la lógica intacta (`stationRouteUrl()` y `showDetail()`), solo
  cambia la estructura del encabezado y el CSS. Se usa flexbox en vez de
  posicionamiento absoluto para que un nombre largo se parta y el botón siga
  visible en móvil.
- Verificado con `check-syntax.mjs` y la suite completa (**246 tests**).

## [2026-12-10] — Enlace «Cómo llegar» en popup y ficha

| Cambio | Detalle |
|--------|---------|
| `js/helpers.js` | Nueva `stationRouteUrl(lat, lng)`: URL de Google Maps `dir/?api=1&destination=lat,lng&travelmode=driving`, sin `origin` (Google usa la posición actual) y `null` si las coordenadas no son válidas |
| `js/map.js` | `popupHtml()` pinta `.popup-route` («🧭 Cómo llegar») bajo la dirección, con `target="_blank"` |
| `js/table.js`, `index.html` | La ficha de la estación añade `#detailRoute`; `showDetail()` actualiza su `href` y lo oculta si faltan coordenadas |
| `css/styles.css` | Estilos `.popup-route` y `.detail-panel .detail-route` (píldora azul, mismo lenguaje visual que los controles del popup) |
| `docs/test/full_test.mjs` | Tests «Enlace Cómo llegar con coordenadas» (popup) y «Enlace Cómo llegar en la ficha»; la suite pasa a **246 tests** (239 HTTP + 7 `file://`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 58 → 59 y `?v=59` en los iconos (lo hace `bump-version.mjs`) |

### Por qué hacía falta

- La app servía para *encontrar* la gasolinera barata, pero no para **ir**. Había
  que copiar la dirección a mano y abrir otra app.

### Qué se hizo

- El popup del mapa y la ficha de la tabla llevan un enlace directo a la ruta en
  coche de Google Maps. Se usan las coordenadas de la estación en vez de la
  dirección: es más fiable con direcciones del Ministerio incompletas o
  repetidas.
- Deliberadamente **sin `origin`**: Google Maps resuelve la posición actual por
  su cuenta, así que no se pide permiso de geolocalización ni se depende de que
  el usuario haya pulsado 📍 antes. La URL es un universal link: app en
  Android/iOS, mapa web en escritorio.
- Verificado con `check-syntax.mjs` y la suite completa.

## [2026-12-10] — Filtro de combustible jerárquico

| Cambio | Detalle |
|--------|---------|
| `js/api.js` | `populateFuelFilter()` pinta un `<optgroup>` por grupo (`Gasolina`, `Gasóleo`) con una opción «todas» (value = nombre del grupo) y cada subtipo disponible como opción propia (95/98 E5/E10, A/Premium/B…); los combustibles sueltos van en `<optgroup>` «Otros» |
| `index.html` | `#fuelFilter` de 100 → 130 px para que el subtipo elegido se lea sin recortes |
| `docs/test/full_test.mjs` | El test de filtros comprueba también que hay ≥2 `<optgroup>` y lo refleja en el mensaje |
| `docs/test/TEST_PLAN.md`, `docs/dev/arquitectura.md`, `docs/dev/playbooks.md`, `README.md` | Documentada la jerarquía del selector y cómo se cuelga un combustible nuevo |
| `sw.js`, `manifest.json` | `APP_VERSION` 57 → 58 y `?v=58` en los iconos (lo hace `bump-version.mjs`) |

### Por qué hacía falta

- El selector mezclaba en una sola lista los grupos (`Gasolina`, `Gasóleo`) y
  los combustibles sueltos, así que no había forma de elegir **95 o 98** (ni
  A, Premium…) sin perder la vista agrupada.

### Qué se hizo

- Los grupos pasan a ser `<optgroup>`: dentro de Gasolina se puede escoger
  «Gasolina (todas)», «Gasolina 95 E5» o «Gasolina 98 E5», y lo mismo en
  Gasóleo y en Otros (GLP, AdBlue, Hidrógeno).
- La opción de grupo conserva como `value` el nombre del grupo, de modo que
  `FUEL_GROUPS[...]` en filtros, precios, histórico, comparador y chat IA sigue
  funcionando sin cambios.
- Verificado con `check-syntax.mjs` y la suite completa.

## [2026-12-10] — Toolbar móvil: refrescar y limpiar filtros pegados

| Cambio | Detalle |
|--------|---------|
| `index.html` | El botón ✕ `#resetFiltersBtn` deja de ser un `filter-group` propio y pasa al grupo del mapa, justo detrás de 🔍 `#searchToggleBtn` y 🔄 `#refreshBtn` |
| `css/styles.css` | `row-gap` en `.toolbar-groups` al activarse el salto de línea (≤1024 px) y `row-gap`/`column-gap` en móvil (≤768 px); `.map-group` ya no se estira (antes se comía la fila y la leyenda caía sola), combo del mapa a 100 px (≤480 px) y apretado extra a 90 px con leyenda a 0.55 rem (≤360 px); `.price-legend` no se parte (`flex-wrap: nowrap`) |
| `sw.js`, `manifest.json` | `APP_VERSION` 56 → 57 y `?v=57` en los iconos (lo hace `bump-version.mjs`) |

### Por qué hacía falta

- Con el ✕ en su propia columna, el grupo se reservaba su `min-width` y
  empujaba a la leyenda verde/amarillo/rojo a una fila nueva en pantallas
  estrechas, dejando el toolbar con una línea de más.
- Los grupos se tocaban entre sí cuando el `flex-wrap` partía el toolbar en
  varias filas: sin separación vertical las filas parecían un único bloque
  apelotonado.

### Qué se hizo

- Se movió el botón de limpiar filtros al mismo grupo que refrescar, de forma
  que las tres acciones quedan contiguas y dejan de ocupar una columna propia.
- El grupo del mapa deja de estirarse a todo el ancho de su fila (`.map-group`
  con `flex: 0 1 auto`): con su ancho natural la leyenda entra a su derecha.
- En ≤480 px el combo del mapa baja a 100 px y en ≤360 px a 90 px (con botones
  y leyenda algo más compactos), de modo que la leyenda comparte la última
  fila incluso en móviles muy estrechos; el toolbar queda en 3 filas en vez
  de 4.
- Se añadió separación entre filas (y entre columnas en móvil) y se impidió
  que la leyenda se parta por dentro, para que ocupe una sola línea.
- Verificado con la suite completa (244 tests) y `check-syntax.mjs`.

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

### Por qué hacía falta

- Se verificó el catálogo contra las APIs reales el 2026-12-10: **los tres
  modelos de LLM7 que usaba la app ya no existen** (`codestral-latest`,
  `GLM-5.3-Flash`, `minimax-m2.7`), y el default de OpenRouter
  (`nemotron-3-super-120b-a12b:free`) también había desaparecido.
- LLM7 es el único proveedor que funciona **sin clave** (el que usa la suite y
  el que prueba un usuario recién instalado). Con el default muerto, el primer
  mensaje fallaba si el catálogo remoto no llegaba a cargar.
- El `/models` de LLM7 marca cada modelo con `tier`: de 89 modelos solo **3**
  son `turbo` (acceso gratis). Sin volver a medirlo, la lista fija invitaba a
  elegir modelos que dan 403.

### Qué se hizo

- Se consultó `/v1/models` de LLM7 y `/api/v1/models` de OpenRouter (ambos
  públicos) y se probó un chat real contra los tres `turbo` de LLM7 con
  `Bearer unused`: `gemma4:31b` respondió en ~0,6 s, `gpt-oss:20b` en ~0,7 s.
  `gemma4:31b` pasa a default por ser el más nuevo (256k de contexto, visión,
  `reasoning: false`).
- Groq, Mistral y Google responden 401/403 sin clave, y el Worker de NVIDIA ya
  no existe (`Error 1042`), así que **no se tocaron**: quedan con la
  verificación del 2026-09-26 y así se dice en el documento, en vez de fingir
  que están al día.
- La cuota anónima de LLM7 es por IP y 24 h: tras varias llamadas devuelve
  `429 free token allowance has been reached`. Los tests no la consumen porque
  mockean `fetch`.

### Verificación

- `node scripts/check-docs.mjs`: documentación sincronizada.
- `node check-syntax.mjs`: 21/21 ficheros OK.
- Suite completa: **244 tests** (237 HTTP + 7 file://), 244 ✅ 0 ❌.
- `node scripts/bump-version.mjs`: `APP_VERSION` 55 → 56, `BUILD_TIME`
  20261210-211213, `ASSETS` con los mismos 23 ficheros.

---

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

### Por qué hacía falta

- `AGENTS.md` se inyectaba entero en cada petición al agente (~14.000 tokens) y
  era el 80 % contexto irrelevante para el cambio en curso.
- Al partirlo en nueve documentos aparecía el riesgo contrario: nueve documentos
  que se quedan mentirosos en silencio. Los números volátiles (`~430 líneas`,
  contadores, tamaños de ring) ya estaban desfasados.
- `docs/dev/push.md` y `docs/PUSH_NOTIFICATIONS.md` contaban lo mismo con dos
  redacciones; en el siguiente cambio de push una se habría quedado atrás.

### Qué se hizo

- El corte fue **cortar y pegar**: cada frase movida se conserva literalmente.
  Un auditor comparó `0122f6d:AGENTS.md` contra `AGENTS.md` + `docs/dev/*.md`:
  670 spans de código, 286 identificadores y 15 números con unidad, sin
  pérdidas. Solo se fusionaron duplicados (dos bloques de comandos, dos bullets
  de "Reset filtros") y se distribuyeron las "Decisiones técnicas clave" por su área.
- La regla de `bump` se afinó: un commit de **solo documentación** no sube
  `APP_VERSION`, porque forzaría una actualización del SW en todos los clientes
  sin motivo.
- El push se unificó en `docs/PUSH_NOTIFICATIONS.md` con la checklist de
  suscripción que vivía en el documento de área.
- `check-docs.mjs` se apoya en `ALLOWED_SYMBOLS`/`ALLOWED_PATHS` para los
  anti-ejemplos (`dbClear`, `docs/mejoras-petrol.md`, `tabMap`…), de modo que
  documentar algo eliminado sigue siendo posible sin romper el test.

### Verificación

- `node scripts/check-docs.mjs`: 10 documentos (AGENTS.md + 9 de área), 478
  símbolos únicos, rutas, enlaces, comandos y cifras OK.
- `node check-syntax.mjs`: 21/21 ficheros OK.
- Suite completa: **244 tests** (237 HTTP + 7 file://), 244 ✅ 0 ❌.
- Sin cambios en `index.html`, `manifest.json` ni `sw.js`: **no** se ejecutó
  `npm run bump`.

---

## [2026-12-09] — La API del Ministerio cambia de dominio

| Cambio | Detalle |
|--------|---------|
| `js/api.js` | `API_BASE` pasa a `https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes/` (antes `sedeaplicaciones.minetur.gob.es`) |
| `sw.js` | `API_HOST` apunta a `energia.serviciosmin.gob.es` y `API_BASE` usa la grafía `ServiciosRestCarburantes`; la ruta `url.hostname === API_HOST` sigue cacheando las respuestas de la API. `CACHE` sube a `gasolineras-v4` para purgar las respuestas del host retirado |
| `docs/test/full_test.mjs` | El fixture offline reconoce el host nuevo; sin esto los tests no inyectaban datos cuando la API real no respondía |
| `docs/API.md` | Base URL y los 22 ejemplos `curl` actualizados al dominio y la ruta nuevos |

### Por qué hacía falta

- El host antiguo `sedeaplicaciones.minetur.gob.es` devuelve **503**: la app se quedaba sin provincias, sin estaciones y sin histórico aunque el resto del código estuviera bien.
- El Ministerio ha movido el servicio a `energia.serviciosmin.gob.es`, con la misma estructura de endpoints (`Listados/Provincias/`, `EstacionesTerrestres/…`, `EstacionesTerrestresHist/…`, `PostesMaritimos/…`) y los mismos campos (`IDPovincia`, `ListaEESSPrecio`, `Fecha`…), así que no hay que tocar el parseo ni las gráficas.

### Qué se hizo

- Se cambió solo la base: el dominio nuevo y la grafía `ServiciosRestCarburantes`. En el host nuevo responde igual con `REST` en mayúsculas, pero se adopta la forma publicada para no depender de una ruta heredada.
- Se dejaron intactos `js/compare.js` y `js/history.js` porque consumen la constante global `API_BASE` (definida en `js/api.js` en la página y en `sw.js` en el Service Worker).
- Se comprobó en vivo antes de tocar código: el host nuevo responde **200** con `Content-Type: application/json` y `Access-Control-Allow-Origin: *`, así que el `fetch` directo del navegador sigue funcionando sin proxy ni cambios de CORS. El antiguo responde **503**.
- `CACHE` pasa de `gasolineras-v3` a `gasolineras-v4`: las respuestas del host viejo dejan de servirse aunque sigan en IndexedDB/Cache Storage.

### Verificación

- `node scripts/bump-version.mjs`: `APP_VERSION` 54 → 55, `BUILD_TIME` 20261209-215101 y el test de `ASSETS` sigue cubriendo los 23 ficheros.
- `node check-syntax.mjs`: 21/21 ficheros OK (incluido el `<script>` inline de `index.html`).
- Suite completa: **243 tests** (236 HTTP + 7 file://), 243 ✅ 0 ❌.

---

## [2026-12-09] — Un solo CHANGELOG con la visión técnica y la funcional

| Cambio | Detalle |
|--------|---------|
| `CHANGELOG.md` | Absorbe `docs/mejoras-petrol.md`: cada entrada conserva su tabla de ficheros y verificación (visión técnica) y suma las secciones funcionales (por qué, qué se hizo, decisiones y notas de producto). Se eliminan de las tablas las referencias al fichero absorbido |
| `docs/mejoras-petrol.md` | **Eliminado**. Su contenido vive ahora, entrada por entrada, en `CHANGELOG.md` con la misma fecha y orden |
| `README.md` | La tabla de documentación deja de enlazar `mejoras-petrol.md` y describe el CHANGELOG como historial con las dos visiones |
| `CONTRIBUTING.md`, `AGENTS.md` | Se actualiza el flujo de documentación: ya no hay que mantener dos historiales en paralelo, solo el CHANGELOG |

### Por qué hacía falta

- `CHANGELOG.md` y `mejoras-petrol.md` contaban los mismos cambios con distinto
  nivel de detalle y las mismas fechas. Mantener los dos en paralelo obligaba a
  duplicar cada entrada y a que los contadores de tests cuadraran en ambos.
- Un único documento con la tabla técnica y la explicación funcional conserva toda
  la información sin desincronizarse: se lee el «qué cambió» y el «por qué» en el
  mismo sitio.

### Qué se hizo

- Se emparejaron las 25 entradas de `mejoras-petrol.md` con su equivalente del
  CHANGELOG por fecha y título.
- De cada pareja se conserva la tabla de ficheros y la verificación del CHANGELOG,
  y se añaden las secciones funcionales que aportaba mejoras: **Qué se hizo**,
  **Lo que se evitó a propósito**, **Cómo funciona** y notas de producto.
- Los párrafos de «por qué» y «decisiones» casi idénticos se deduplican; si
  mejoras aportaba un matiz distinto, se mantiene. Se conservan todas las
  secciones funcionales para no perder información.
- Las 13 entradas que solo existían en el CHANGELOG se quedan tal cual.

### Verificación

- Cambio solo de documentación (no toca `js/`, `css/`, `sw.js` ni `index.html`):
  `APP_VERSION` no cambia.
- Suite completa ejecutada tras la fusión: **243 tests** (236 HTTP + 7 file://),
  243 ✅ 0 ❌.
- Auditoría automática contra el backup de `mejoras-petrol.md`: los 88 párrafos
  del documento absorbido tienen contenido equivalente en el CHANGELOG; las
  únicas diferencias son contadores de tests antiguos y reformulaciones del mismo
  motivo.
- Comprobado que no quedan referencias a `docs/mejoras-petrol.md` en el repo y que
  cada entrada conserva tabla, motivo y verificación.

---

## [2026-12-08] — Documentación: roadmap fuera del README

| Cambio | Detalle |
|--------|---------|
| `docs/ROADMAP.md` | **Nuevo**: recoge las ideas futuras que estaban en el README (Chat IA y funcionalidades exploradas). Se quita «Comparativa entre modelos», ya entregada como pestaña General del chat |
| `README.md` | Se elimina la sección «Roadmap / Ideas futuras» del cuerpo y se enlaza el roadmap en dos sitios: el aviso superior (junto al enlace destacado al CHANGELOG) y la tabla de documentación. `docs/` pasa a describirse como «changelog, roadmap, push, mejoras y tests» |
| `CONTRIBUTING.md`, `AGENTS.md` | Se indica que las ideas de futuro viven en `docs/ROADMAP.md` y hay que actualizarlo al añadir o descartar una |

### Por qué hacía falta

- El README mezclaba presentación, funcionalidades y una lista larga de ideas
  futuras que se desactualiza sola. Separar el roadmap deja el README centrado en
  qué es la app y cómo usarla, y da al CHANGELOG un enlace visible como fuente de
  novedades por versión.

### Verificación

- Cambio solo de documentación: no toca `js/`, `css/`, `sw.js` ni `index.html`, así
  que no requiere `APP_VERSION` ni ejecutar el bump ni la suite.

---

## [2026-12-08] — El popup ya no se abre con el mapa oculto (texto cortado al volver de la tabla)

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | Nueva `mapTabActive()`: `updateMarkers()` ya no abre el popup cuando el mapa está oculto (`tab-table`, IA, Config). Leaflet medía el contenido a 0 y, al cambiar a Mapa, el fondo blanco del popup recortaba las letras |
| `js/main.js` | El click en una fila de la tabla solo abre el popup y hace `panTo` si la pestaña activa tiene mapa; si no, se limita a seleccionar la estación |
| `js/controls.js` | Al pasar de la tabla al mapa se conserva `STATE.selectedId` y el popup se abre dentro del `setTimeout` posterior a `invalidateSize()`, ya con tamaño real. Se comprueba si hay popup abierto con `map._popup.isOpen()` (Leaflet no pone `_popup` a `null` al cerrar) |
| `docs/test/full_test.mjs` | **2 tests nuevos**: desde la tabla no se abre el popup con el mapa oculto y, al volver al mapa, el popup de la estación elegida se abre medido (sin contenido desbordado) |
| `README.md`, `CHANGELOG.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Documentación y contadores a **243 tests** (236 HTTP + 7 file://) |

### Por qué hacía falta

- Al pulsar una fila de la tabla se abría el popup del marcador aunque el mapa
  estuviera en `display:none`. Leaflet lo medía con tamaño 0 y, al cambiar a la
  vista Mapa, el fondo blanco salía con la altura mínima y cortaba las letras.
  Ahora el popup se abre siempre con el mapa visible y su tamaño real.

### Qué se hizo

- `mapTabActive()` evita abrir popups con el mapa oculto (click de fila y
  reconstrucción de marcadores).
- Al pasar de la tabla al mapa se conserva la estación elegida y el popup se
  abre después de `invalidateSize()`, con su tamaño real.

### Verificación

- `node check-syntax.mjs`: 21/21 ficheros OK
- Suite completa: **243 tests** (236 HTTP + 7 file://) en verde
- `node scripts/bump-version.mjs`: `APP_VERSION` 53 → 54

---

## [2026-12-08] — Config: grupo IA con pestañas Claves / Pestañas / Prompts

| Cambio | Detalle |
|--------|---------|
| `index.html` | Las tarjetas «Claves API - IA», «Pestañas de IA» y «Prompts rápidos» se unifican en una sola tarjeta **🤖 IA** con tres pestañas (Claves API / Pestañas / Prompts), mismo diseño que las de **Caché de datos**. Los ids y el resto de campos no cambian |
| `css/styles.css` | Nuevas reglas `.config-ia-tabs` / `.config-ia-tab` (idénticas a las de caché y log) |
| `js/storage.js`, `js/main.js` | `initIaConfigTabs()` cambia de pestaña mostrando solo su panel; se inicializa junto a `initCacheTabs()` |
| `docs/test/full_test.mjs` | El test de prompts abre la pestaña Prompts antes de medir el auto-crecimiento (un panel oculto no tiene layout) |
| `README.md`, `CHANGELOG.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Documentación actualizada: Config pasa a **7 tarjetas** |

### Por qué hacía falta

- Config acumulaba tres tarjetas seguidas dedicadas a la IA, cada una con su
  cabecera y su bloque plegable. Agruparlas en una sola tarjeta con pestañas
  deja la lista más corta y mantiene cada ajuste a un clic, con el mismo aspecto
  que los tabs de Caché de datos.

### Qué se hizo

- Las tres se unifican en una tarjeta **🤖 IA** con pestañas **Claves API**,
  **Pestañas** y **Prompts**, con el mismo diseño que los tabs de
  **Caché de datos** (y `initIaConfigTabs()` para el cambio).
- No se toca ningún id ni la lógica de claves, proveedores o prompts: solo
  cambia dónde viven en el DOM.

### Verificación

- `node check-syntax.mjs`: 21/21 ficheros OK
- Suite completa: **241 tests** (234 HTTP + 7 file://) en verde
- `node scripts/bump-version.mjs`: `APP_VERSION` 52 → 53

---

## [2026-12-08] — La gráfica del popup del mapa se repinta con su tamaño real

| Cambio | Detalle |
|--------|---------|
| `js/map.js` | `drawPopupPriceChart()` guarda siempre la serie en `canvas._chartData` y **no dibuja si el canvas no tiene layout** (popup cerrado, mapa oculto en otra pestaña o tab de Histórico inactivo): antes caía al tamaño de respaldo de `chartSetupCanvas()` (280×160) y la gráfica salía cortada al volver. Nueva `redrawPopupCharts()` y repintado en `popupopen`, al redimensionar la ventana y en el tab Histórico ya cargado |
| `js/controls.js` | Al volver a `tab-map`/`tab-both`, tras `invalidateSize()`, se llama a `redrawPopupCharts()` para pintar el popup con el tamaño definitivo |
| `js/main.js` | Al activar el tab Histórico de un popup ya cargado se fuerza el repintado (antes solo se cargaba la primera vez) |
| `docs/test/full_test.mjs` | **1 test nuevo**: con el tab oculto la gráfica no cambia de tamaño y `redrawPopupCharts()` la pinta con el ancho real |
| `README.md`, `CHANGELOG.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Documentación y contadores a **241 tests** (234 HTTP + 7 file://) |

### Por qué hacía falta

- Si el histórico terminaba de cargar mientras el popup no se veía (cerrado o en
  otra pestaña), la gráfica se pintaba con el tamaño de respaldo y, al volver al
  mapa, aparecía cortada o descuadrada. Ahora se guarda la serie y se repinta en
  cuanto el canvas recupera su tamaño real.

### Qué se hizo

- La serie se guarda siempre en el canvas y solo se dibuja cuando tiene layout.
- `redrawPopupCharts()` repinta con el tamaño real al volver a la vista de mapa
  (tras `invalidateSize()`), al reabrir el popup, al pulsar el tab Histórico ya
  cargado y al redimensionar la ventana.

### Verificación

- `node check-syntax.mjs`: 21/21 ficheros OK
- Suite completa: **241 tests** (234 HTTP + 7 file://) en verde
- `node scripts/bump-version.mjs`: `APP_VERSION` 51 → 52

---

## [2026-12-08] — Config plegable y bloques de histórico destacados

| Cambio | Detalle |
|--------|---------|
| `index.html`, `js/storage.js`, `js/main.js` | Cada `.config-card` de Configuración es **colapsable**: su `<h3>` pasa a ser una cabecera clicable (también con teclado, Enter/Espacio) con un chevrón, y el contenido se envuelve en `.config-card-body`. Todos arrancan **plegados** y la nueva barra superior trae un botón (`#configToggleAllBtn`) que alterna «Abrir todos» / «Cerrar todos» |
| `css/styles.css` | Estilos del acordeón (cabecera, chevrón que gira al abrir, body oculto) y **cada provincia del histórico** pasa a ser una tarjeta con borde, fondo y cabecera tintada, con la lista de fechas dentro (antes solo había margen y las fechas no se distinguían del bloque) |
| `docs/test/full_test.mjs` | **2 tests nuevos**: los 9 bloques están plegados al entrar y las cabeceras abren su bloque (el botón pasa a «Cerrar todos»). Los tests que comprobaban la visibilidad de inputs de Config abren antes los bloques |
| `README.md`, `CHANGELOG.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Documentación y contadores a **240 tests** (233 HTTP + 7 file://) |

### Por qué hacía falta

- Config tenía nueve tarjetas seguidas y, con el histórico lleno, había que
  recorrer una lista larguísima para llegar a un ajuste. Plegadas por defecto y
  con un botón para abrirlas todas, se ve de un vistazo qué hay y se entra solo
  en lo que se necesita.
- En la ficha de caché, el histórico por provincia se veía como una sucesión de
  fechas sin grupo claro: no se distinguía dónde empezaba una provincia y dónde
  acababa. Ahora cada provincia es una tarjeta con su cabecera y sus fechas
  dentro.

### Qué se hizo

- Todas las tarjetas de Config son **colapsables**: la cabecera (`<h3>`) abre y
  cierra su bloque y un chevrón indica el estado. Arrancan plegadas y la barra
  superior trae un botón para **abrir o cerrar todas** a la vez.
- Cada provincia del histórico es ahora una **tarjeta propia** (borde, fondo,
  cabecera tintada) con su lista de fechas dentro, separada de las demás.

### Verificación

- `node check-syntax.mjs`: 21/21 ficheros OK
- Suite completa: **240 tests** (233 HTTP + 7 file://) en verde
- `node scripts/bump-version.mjs`: `APP_VERSION` 50 → 51

---

## [2026-12-08] — Icono 🔄 del toolbar y desplegable de marcas hacia la izquierda

| Cambio | Detalle |
|--------|---------|
| `css/styles.css` | El icono **🔄** (`#refreshBtn`) pasa a tener el **mismo tamaño que la lupa** (`#searchToggleBtn`): 0.85 rem en escritorio y 0.95 rem en móvil (≤768px), donde antes se quedaba con el tamaño de texto de `.filter-group .btn` |
| `js/main.js` | El desplegable de marcas (`#brandFilterDropdown`) se abre alineado a la izquierda del botón y, si se saldría por la derecha de la ventana, **se alinea por el borde derecho** del botón para que se vean todos los valores. Se mide el ancho después de abrirlo (`offsetWidth`) con un margen de 4px |
| `CHANGELOG.md` | Documentación del cambio |

### Por qué hacía falta

- El 🔄 comparte el tamaño de fuente de los botones con texto, así que en pantallas estrechas se leía peor que la lupa; ahora los dos iconos de acción van juntos en la misma regla y no se desincronizan.
- Con la Marca como uno de los últimos grupos del toolbar, en ventanas estrechas el panel (mínimo 260px) se salía por la derecha y quedaban ocultas las marcas del final. Ahora se abre hacia dentro.

### Qué se hizo

- `#searchToggleBtn` y `#refreshBtn` comparten tamaño (0.85 rem en escritorio,
  0.95 rem en móvil) en una sola regla, para que no vuelvan a desincronizarse.
- El panel de marcas se mide al abrirlo (`offsetWidth`) y, si `left + ancho`
  supera la ventana (margen de 4px), se **alinea por el borde derecho** del
  botón en vez de por el izquierdo. Sigue abriéndose hacia la derecha cuando hay
  sitio.

### Verificación

- `node check-syntax.mjs`: 21/21 ficheros OK
- Suite completa: **238 tests** (231 HTTP + 7 file://) en verde
- `node scripts/bump-version.mjs`: `APP_VERSION` 49 → 50

---

## [2026-12-06] — Changelog completo y revisión de datos personales

| Cambio | Detalle |
|--------|---------|
| `CHANGELOG.md` | Se añaden las etapas que faltaban del historial (**2026-06-20** a **2026-07-23**): versión inicial, Propuesta D, histórico de precios, tooltips, push v1/v2, Config de caché y logs, pestaña IA con 6 proveedores, contexto del chat, cancelar/editar y claves cifradas. El documento cubre ahora todas las releases relevantes |
| `CHANGELOG.md` | Se **elimina la clave privada VAPID** que estaba escrita en la entrada de push: la app no tiene backend y no la usa. Solo queda documentada la clave pública, que no es un secreto. También se sustituye la ruta local de ejemplo (`file:///e:/Temp/...`) por una instrucción genérica |
| `docs/legal/CLA-firmas.json` | El correo del titular pasa de la dirección personal a `jblancoantelo@users.noreply.github.com`: la firma del CLA sigue siendo válida (nombre, login y fecha se mantienen) y deja de publicarse un correo privado |
| Cabeceras SPDX, `LICENSE`, `NOTICE`, `CONTRIBUTING.md`, `docs/legal/CLA.md`, `package.json` | **Se mantienen** el nombre y el copyright de Juan Blanco Antelo: son la atribución legal exigida por la AGPLv3 y el propio CLA, no datos accidentales. No se deben borrar sin actualizar a la vez `LICENSE`, `NOTICE` y la documentación legal |

### 🔎 Revisión de datos personales

- **No hay** DNI/NIF, teléfono, dirección postal ni fecha de nacimiento en el
  código ni en la documentación: los formularios de `docs/legal/marca.md` y
  `docs/legal/CLA.md` solo tienen líneas en blanco para rellenar.
- El correo personal solo aparecía en `CLA-firmas.json` y en el historial de Git
  (autor de los commits). El primero ya está sustituido; el segundo no se puede
  cambiar sin reescribir el historial del repositorio.
- El usuario público de GitHub (`jblancoantelo`) aparece en las URLs del README,
  `package.json` y la app: es una identidad pública, no un dato privado.
- `_dbg-assist.cjs` y `prototipos_opencode_deepseekv4.1flashfree/` son ficheros
  **sin seguimiento** (no entran en el repositorio); el primero contiene una ruta
  local de desarrollo y no debería commitearse.

### 🧪 Verificación

- `node check-syntax.mjs`: 21/21 ficheros OK
- Suite completa: **238 tests** (231 HTTP + 7 file://) en verde
- `node scripts/check-cla.mjs jblancoantelo`: firma válida (1 firma)
- Cambio solo de documentación y del registro de firmas: `APP_VERSION` no cambia
  porque ningún asset del precaché se ve afectado.

---

## [2026-12-06] — Histórico inmutable, refresco manual y ficha de caché detallada

| Cambio | Detalle |
|--------|---------|
| `js/state.js` | `HISTORY_DAYS_MIN/MAX/DEFAULT` y **`HISTORY_RETENTION_DAYS = HISTORY_DAYS_MAX`** (180) como fuente única: combos, chat IA, purga y retención cambian a la vez si se toca el último valor de `HISTORY_DAYS_OPTIONS` |
| `js/history.js` | La caché del histórico pasa a ser **inmutable**: una fecha con precios no se vuelve a pedir ni se sobrescribe jamás (ni con 🔄). Solo se escriben fechas dentro del rango. Las respuestas `200` vacías **no** se guardan como precios: se marcan en `histfail_<idProv>_<dd-mm-aaaa>` con reintento (10 min red/5xx, 1 h recientes, 24 h antiguas). Nuevos `histmeta_` (ficha pequeña con estaciones y bytes), `HISTORY_FETCH_STATS` (`received`/`empty`/`errors`/`missing`), `refreshHistoryByProvinceId()` con `force` y **`pruneHistoryCache()`** (borra lo anterior a hoy − 180 días, marcadores caducados y meta huérfanos) |
| `js/db.js` | `PROVINCES_CACHE_TTL_DAYS = 7` compartido por validación y ficha de caché. `dbPut()`/`dbDelete()` resuelven en el **commit** de la transacción (`oncomplete`), no en `onsuccess`: un `dbGet` inmediato podía leer el valor anterior y la fila borrada seguía apareciendo en Config. Nuevos `dbGetMany()`/`dbDeleteMany()`: leen o borran varias claves en **una sola transacción** (la ficha y las limpiezas masivas ya no abren una conexión por clave) |
| `js/api.js` | `fetchProvinceData(provincia, { force, keepFilters, fitBounds })` devuelve si fue bien y conserva filtros/pestaña/zoom al refrescar; nuevo `refreshCurrentData()` (🔄: datos vivos frescos + huecos del histórico + purga). `apiFetch()` enciende el aviso rojo con red caída o 5xx y lo apaga en cuanto el servidor responde (cualquier status < 500). `clearLiveCache()`, `clearHistoryCache()`, `deleteCacheEntry()` y `deleteProvinceHistory()`; `clearCache()` sigue borrando todo |
| `js/storage.js` | `renderProvinceCacheInfo()` rediseñada: resumen de entradas y tamaño, uso del sitio con barra vivos/histórico, datos vivos con **caducidad de cada entrada** (`prov_*` y `provinces_list`), histórico por provincia y fecha (más reciente primero) con ✕ individual, retención visible y «sin datos» para los `histfail_` o fichas huérfanas. La ficha solo se pinta al abrir Config (la etiqueta de caducidad de la barra se actualiza aparte). localStorage agrupado y **claves de IA enmascaradas**. `populateHistoryDaysSelect()` genera el combo de días |
| `index.html`, `js/map.js` | Botón **🔄** junto a 🔍, `<span id="apiStatus">` junto a la expiración, `#chartMeta` bajo la gráfica y combos de días **generados** desde `HISTORY_DAYS_OPTIONS` (ya no hay `<option>` a mano) |
| `js/table.js`, `js/map.js`, `js/ai-chat.js` | Nota «N de M días con datos» bajo la gráfica (modal y popup), mensajes que distinguen API caída / sin publicación / estación sin precios, y cachés en memoria con `stats`/`missing` (huecos no aplazados) para no dar por completa una descarga que acaba de fallar |
| `js/main.js`, `css/styles.css` | Arranque con purga, 🗑️ con confirmación, persistencia de `historyDays` y estilos de la ficha (`.cache-*`), aviso rojo y spinner del 🔄 |
| `docs/test/full_test.mjs` | **15 tests nuevos** (sección 19): inmutabilidad, fecha no repetida, 200 vacío, 503, estadísticas, 🔄, purga en el límite, ficha de caché, borrado por fecha, enmascarado de claves y aviso rojo. `formatBytes()` con coma decimal. Fixture local de emergencia si la API devuelve 503/CORS: el wrapper intenta siempre la petición real y avisa por consola cuando usa datos de prueba |
| `README.md`, `docs/API.md`, `docs/PUSH_NOTIFICATIONS.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Documentación y contadores a **238 tests** (231 HTTP + 7 file://) |

### Por qué hacía falta

La API devuelve `503` o listas vacías con cierta frecuencia. La app guardaba esa
lista vacía como si fuera un precio (`if (cached && cached.data)` da `true` para
`[]`), no la volvía a pedir nunca y luego avisaba de «insuficientes datos». Un
fallo de red tampoco se distinguía de «el Ministerio aún no ha publicado»: los
`404/503` se ignoraban en silencio. Ahora lo publicado es intocable, lo que
falta se marca y se reintenta, lo viejo se purga solo a los 180 días y el usuario
puede ver y borrar la caché fecha a fecha.

Además, la caché no se podía inspeccionar: solo decía «N entradas» y no se podía
borrar un día concreto sin borrarlo todo.

### Qué se hizo

- **Lo publicado es intocable**: un `hist_` con estaciones no se vuelve a pedir,
  no se sobrescribe y no caduca. Solo se completan las fechas que faltan.
- **Los huecos se marcan**: `histfail_<idProv>_<fecha>` con reintento (10 min si
  fue red/5xx, 1 h si es reciente, 24 h si es antiguo). El 🔄 los ignora y
  reintenta en el momento.
- **Un vacío no es un precio**: no se escribe `hist_` con listas vacías; las
  heredadas se descartan y se sustituyen por la respuesta buena.
- **Purga automática**: se borra lo anterior a `hoy − 180 días`, el mismo máximo
  que ofrecen los combos y el chat IA (`HISTORY_RETENTION_DAYS`). Se ejecuta al
  arrancar y al terminar el 🔄.
- **Botón 🔄** junto a 🔍: datos vivos frescos sin esperar al TTL, relleno de
  huecos y purga, **sin perder** filtros, pestaña ni zoom.
- **Aviso rojo** en la barra inferior si la API responde 5xx o no hay red. Se
  apaga con la siguiente respuesta correcta y no se enciende por un `404` de un
  día sin publicar.
- **«N de M días con datos»** bajo la gráfica del modal y del popup.
- **Ficha de caché**: resumen de entradas/tamaño, uso del sitio con barra
  vivos vs histórico, datos vivos con su caducidad (incluida `provinces_list`),
  histórico por provincia y fecha con ✕ individual, retención visible y claves
  de IA enmascaradas en localStorage.
- **`formatBytes()`** y `formatCacheDate()` en `helpers.js`; los `histmeta_`
  evitan leer los `hist_` grandes para pintar la ficha.

### Decisiones

- `HISTORY_DAYS_MAX` es el último valor de `HISTORY_DAYS_OPTIONS`: cambiar 180
  en `state.js` actualiza combos, IA, refresco y retención. Los dos combos se
  generan en JS (ya no hay `<option>` escritos a mano).
- `dbPut()`/`dbDelete()` resuelven al **commit** de la transacción: resolver en
  `onsuccess` hacía que un `dbGet` inmediato leyera el valor anterior y la fila
  borrada reapareciera en Config.
- Las entradas antiguas sin `histmeta_` muestran el tamaño como «—»; se pueden
  borrar desde la ficha y las nuevas ya nacen con su detalle.

### Verificación

- `node check-syntax.mjs`: 21/21 ficheros OK
- Suite completa: **238 tests** (231 HTTP + 7 file://) en verde
- `APP_VERSION`: 47 → **49**

---

## [2026-11-15] — Ajustes de UI del comparador: alineación, teclado e iconos

| Cambio | Detalle |
|--------|---------|
| `css/styles.css` | `.compare-controls` pasa a `align-items: flex-start`: las etiquetas «Litros» y «Favoritas» quedan a la misma altura. En ≤768 px los iconos del toolbar (`#favToggleBtn`, `#pushNotifBtn`, `#compareBtn`, `#geolocBtn`, `#searchToggleBtn`, `#resetFiltersBtn`) suben a 0.95 rem. Los emoji de combustible, provincia, localidad, marca y mapa van en `.filter-ico` (0.9 rem, 1 rem en móvil) y los puntos verde/amarillo/rojo de la leyenda pasan de 6 a 7 px |
| `index.html` | El emoji de cada filtro se envuelve en `<span class="filter-ico">` para agrandarlo sin tocar el texto en mayúsculas; se quita el `style` inline del botón ✕ |
| `js/compare.js` | `openCompareModal()` ya **no** hace foco en `#compareLiters`: en móvil abría el teclado nada más abrir la modal |
| `docs/test/full_test.mjs` | El test 18.2 comprueba además que al abrir el foco **no** queda en los litros |
| `README.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Notas de alineación, teclado e iconos |

### Verificación

- `node check-syntax.mjs`: 21/21 ficheros OK
- Suite completa: **223 tests** (216 HTTP + 7 file://) en verde en el primer commit de UI; el segundo ajuste (tamaños de iconos y puntos) es solo CSS/HTML y no se volvió a pasar por petición expresa
- `APP_VERSION`: 45 → **47** (46 con el primer ajuste y 47 con el segundo)

---

## [2026-11-14] — Comparador de precios por litros en las favoritas

| Cambio | Detalle |
|--------|---------|
| `js/compare.js` | **Nuevo**. Modal del comparador: coge las N primeras favoritas, resuelve sus datos (provincia ya cargada → caché → API), aplica el combustible del filtro activo y calcula el total de X litros. Ordena de más barata a más cara y resume el ahorro |
| `index.html` | Botón **🧮** junto a la campana (solo icono) + markup del modal (`compareOverlay`, `compareModal`, litros, contador de favoritas y cuerpo) + `<script src="js/compare.js">` antes de `main.js` |
| `css/styles.css` | Estilos del comparador: overlay y modal centrados (`z-index` 20000/20001), tarjetas con extremos en verde/rojo, stepper de favoritas y ajustes en ≤480 px |
| `js/state.js`, `js/storage.js`, `js/main.js` | `STATE.compareLiters: 25` y `STATE.compareCount: 5` entran en `saveState()`/`loadState()`; `initCompare()` engancha los eventos al arrancar |
| `docs/test/full_test.mjs` | **Nuevos tests 18.1-18.7**: botón icono junto a la campana, aviso sin favoritas, 5 tarjetas ordenadas con extremos, 50 L duplica los totales, litraje persistido en `gasolineras_state`, contador de favoritas 5→2→3 y combustible del filtro + cierre con ✕ |
| `README.md`, `docs/test/TEST_PLAN.md`, `AGENTS.md` | Funcionalidad, convenios y contadores a **223 tests** (216 HTTP + 7 file://) |

### Por qué hacía falta

Comparar dos o tres gasolineras obligaba a abrir cada detalle y multiplicar a
mano el precio por los litros. El comparador lo hace en una sola vista, con el
combustible que ya tienes filtrado y tus favoritas, que es justo lo que se
consulta al decidir dónde repostar.

### Qué se hizo

- Botón **🧮** en el toolbar, junto a la campana, que abre una modal centrada.
- Coge las **5 primeras favoritas** y deja cambiar cuántas entran con −/+
  (o escribiendo el número); el valor se recuerda entre sesiones.
- Litros editables con **25 L** por defecto; cambiar el litraje recalcula los
  totales al momento y también se guarda.
- Usa el precio de `getSelectedFuelPrice()`, o sea **el filtro de combustible
  activo y los descuentos por marca**, igual que la tabla.
- Ordena las tarjetas de más barata a más cara, marca la más barata en verde y
  la más cara en rojo, y resume el ahorro en € y %.
- Si una favorita es de otra provincia, se buscan sus datos en la caché de esa
  provincia y, si no está, se piden a la API sin cambiar la provincia cargada.
- Al abrir no se enfoca el campo de litros (en el móvil saltaría el teclado); los
  controles quedan alineados arriba y los iconos del toolbar se ven más grandes
  en pantallas pequeñas.

### Decisiones

- El número de favoritas y el litraje viven en `STATE` y en `gasolineras_state`:
  el ajuste se recuerda tras F5 como el TTL de caché.
- Las favoritas de otras provincias se resuelven con `getCachedProvinceData()`
  y, si no hay caché, con una llamada a la API por provincia; así no hace falta
  cambiar de provincia para comparar.
- Si el filtro es un grupo o «Todos», cada tarjeta muestra el combustible real
  que se ha usado (`getSelectedFuelName()`), para que el total no sea ambiguo.
- Sin favoritas el modal explica cómo marcarlas y desactiva el contador.

### Lo que se evitó a propósito

No se reutiliza el panel de detalle para el comparador: es una comparación
**entre** estaciones, no la ficha de una, y necesita su propio espacio con los
controles de litros y número de favoritas. Tampoco se comparan todas las
gasolineras de la provincia: el objetivo es decidir entre las que ya te
interesan, y así el cálculo no depende de tener una provincia cargada.

### Verificación

- `node check-syntax.mjs`: 21/21 ficheros OK
- Suite completa: **223 tests** (216 HTTP + 7 file://), 7 nuevos
- `APP_VERSION` 44 → **45** (nuevo asset `js/compare.js` en `ASSETS`)

---

## [2026-11-08] — El TTL de caché deja de resetearse a 12 h al reabrir la app

| Cambio | Detalle |
|--------|---------|
| `js/state.js` | **Nuevo** `STATE.cacheTtl: 12`: el TTL pasa a ser estado de la app, no solo un valor del DOM |
| `js/storage.js` | `saveState()` guarda `cacheTtl` en `gasolineras_state`; `getCacheTtl()` usa el input y, si no existe o no es válido, cae a `STATE.cacheTtl` en vez de forzar 12 |
| `js/main.js` | `loadState()` restaura `STATE.cacheTtl` **y el valor del input** antes del `setPushConfig()` inicial (era el que sobrescribía IndexedDB con 12); el `change` del input actualiza `STATE` y llama a `saveState()`; el bloque de arranque también sincroniza el input por si no hay estado guardado |
| `docs/test/full_test.mjs` | **Nuevos tests 12.3 y 12.4**: cambiar el TTL a 24 h → se persiste en localStorage → tras F5 el input, `STATE.cacheTtl` y el `push_config` de IndexedDB siguen en 24 h. Al terminar el test se devuelve a 12 |
| `README.md`, `docs/test/TEST_PLAN.md` | Contadores a **216 tests** (209 HTTP + 7 file://) |

### Por qué hacía falta

El input `#cacheTtl` tenía `value="12"` en el HTML y **nadie** lo restauraba al
arrancar. Su único `change` volcaba el valor en el `push_config` de IndexedDB,
pero el arranque siguiente leía el DOM (12), lo escribía en `IndexedDB` y
machacaba el valor guardado. Ahora el TTL va en `saveState()`/`loadState()` como
`checkInterval` y `priceFallDays`.

### Qué se hizo

- `cacheTtl` pasa a `STATE.cacheTtl` y entra en `saveState()`/`loadState()`,
  igual que `checkInterval` y `priceFallDays`, que sí se recordaban.
- La restauración ocurre **antes** del sync inicial a IndexedDB; era ese orden
  el que provocaba el machaque.
- `getCacheTtl()` mantiene el input como fuente mientras exista, pero ya no
  fuerza 12 si el elemento no está disponible: usa `STATE.cacheTtl`.

### Lo que se evitó a propósito

No se migró el valor antiguo de IndexedDB porque cada arranque lo había
sobrescrito ya con 12: no quedaba nada que recuperar. Se prioriza que a partir
de ahora el valor elegido sobreviva, con test de regresión incluido.

### Verificación

- `node check-syntax.mjs`: 20/20 ficheros OK
- Suite completa: **216 tests** (209 HTTP + 7 file://), 2 nuevos

---

## [2026-10-31] — Guía para registrar la marca en la OEPM

| Cambio | Detalle |
|--------|---------|
| `docs/legal/marca.md` | **Nuevo**. Guía completa: búsqueda de anterioridades (Localizador OEPM, TMview, EUIPO eSearch), clases **9 y 42** con las listas de productos/servicios listas para pegar, tasas vigentes desde el 1-abr-2026 (**127,88 €** la 1.ª + **82,84 €** la 2.ª = **210,72 €** por vía electrónica), paso a paso en la sede, plazos (**2 meses** de oposición, **12/20 meses** de resolución), obligaciones (uso en 5 años, renovación a 10) y alternativa EUIPO (900 € las dos clases) |
| `docs/legal/README.md` | La marca deja de ser un «pendiente» y enlaza a la guía, con el resumen (denominativa, clases 9 y 42, 210,72 €) |
| `README.md` | `docs/legal/marca.md` en la tabla de documentación |

### Por qué hacía falta

La AGPL deja el código libre por diseño: cualquiera puede hacer un fork legal y
publicarlo. Lo que **no** puede es llamarlo igual. Sin una marca registrada, un
fork puede usar «Localiza tu Gasolinera» y confundir a los usuarios, y al vender
el negocio no hay ningún activo de propiedad industrial que transmitir. El
`NOTICE` ya avisa de que la licencia no concede derechos de marca, pero un aviso
no sustituye a un registro.

### Qué contiene la guía

- **Búsqueda de anterioridades** obligatoria de facto: Localizador de la OEPM,
  TMview y EUIPO eSearch, con las variantes que hay que buscar (`localiza`,
  `localizatu`, `gasolinera`) y cómo interpretar cada resultado. La tasa no se
  devuelve si la marca se deniega.
- **Clases 9 y 42** con las listas redactadas y listas para pegar, más las
  opcionales (35 si hay publicidad, 38 casi nunca).
- **Tasas reales** desde el 1-abr-2026: 127,88 € + 82,84 € = **210,72 €** por
  vía electrónica (247,93 € en papel), frente a los 900 € de la EUIPO.
- **Trámite completo**: sede electrónica con Cl@ve/certificado, publicación en
  el BOPI, 2 meses de oposición, 12 meses de resolución sin incidencias (20 con
  oposiciones).
- **Obligaciones posteriores**: uso real en 5 años o caducidad, renovación cada
  10, vigilancia del BOPI y qué hacer si un fork usa el nombre.

### Lo que se evitó a propósito

No se documenta un «registro exprés» ni se dan por buenas las cifras de blogs:
las tasas se contrastaron con el cuadro oficial de la OEPM en vigor desde el
1 de abril de 2026, y las de la EUIPO con su tarifa en línea.

### Verificación

- Suite completa: **214 tests** (207 HTTP + 7 file://), sin cambios: solo documentación. `APP_VERSION` no se toca porque ningún asset del precaché ha cambiado

---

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

### Por qué hacía falta

El `package.json` declaraba `ISC`, pero no había fichero `LICENSE`, ni aviso de
copyright, ni ninguna vía para que terceros aportaran código. Con un proyecto
que se quiere poder **vender** en el futuro eso es un problema doble: sin
licencia explícita nadie sabe qué puede hacer con el código, y sin CLA cualquier
aportación externa quedaría atada a la licencia pública, de modo que una edición
comercial futura tendría que excluirla o pedir permiso a cada contribuyente.

### AGPLv3 y no MIT

La app se sirve por red, así que la AGPL es la licencia que encaja: obliga a
quien la modifique y la ofrezca como servicio a publicar su código, y a la vez
**permite cobrar** por el software, el alojamiento o el soporte. Se fija como
`AGPL-3.0-only` (no `or-later`) para no ceder el control sobre versiones futuras
de la licencia.

### El CLA, en una frase

El contribuyente **conserva su copyright** y concede al titular una licencia
**no exclusiva, perpetua, irrevocable y transferible** con derecho a
**relicenciar** —incluida una licencia propietaria—. Es el modelo de doble
licencia de MySQL, Qt o Grafana. Se descartó la cesión de copyright: en España
la cesión en exclusiva tiene límites (art. 46 TRLPI) y espanta a los
contribuyentes y a sus empresas, sin aportar nada extra para poder vender.

### Lo que se añadió

- `LICENSE` (texto literal de la AGPLv3), `NOTICE` y cabecera **SPDX** en los 26
  ficheros fuente: el copyright queda claro fichero a fichero.
- `docs/legal/CLA.md` con anexos individual y corporativo, y
  `docs/legal/CLA-firmas.json` como registro de firmas.
- `scripts/check-cla.mjs` + workflow `cla.yml`: el bot avisa en la PR si falta la
  firma. Se ejecuta con `pull_request_target` **sin hacer checkout del código de
  la PR**, así el token de escritura nunca ejecuta código de un fork.
- `docs/legal/README.md` con los escenarios de venta (SaaS, venta del repo,
  edición «Pro» cerrada) y el checklist previo a vender, incluida la cláusula 13
  de la AGPL, que en una PWA exige ofrecer el código fuente a los usuarios.
- Enlace **«Código fuente (AGPLv3)»** en Config → Actualización de la app, para
  cumplir esa cláusula 13 sin depender de que el usuario busque el repositorio.

### Pendiente recomendado

- Registrar la marca en la OEPM: la licencia no concede derechos de marca.

### Verificación

- `node check-syntax.mjs`: 20/20 ficheros OK
- Suite completa: **214 tests** (207 HTTP + 7 file://)
- `node scripts/check-cla.mjs --list`: 1 firma (titular)

---

## [2026-10-11] — Móvil: modo apaisado, 5 columnas en vertical y PWA que se actualiza sola

| Cambio | Detalle |
|--------|---------|
| `manifest.json` | `orientation` de `portrait-primary` a **`any`**: la PWA instalada ya gira a apaisado |
| `css/styles.css` | En ≤480px se **elimina el ocultado de las columnas Localidad y Calle**: `.table-wrap` deja crecer la tabla (`width: max-content`) y añade **scroll horizontal**, así en un móvil vertical se ven las 5 columnas |
| `index.html` | **Recarga automática al activarse un SW nuevo**: listener de `controllerchange` → `location.reload()` (una sola vez), para no quedarse con el CSS/JS viejos ya parseados en memoria |
| `sw.js` | **`manifest.json` network-first**: el fetch intenta la red, guarda la última copia en caché y en caída usa la cacheada. Motivo: con el precaché de siempre, al reinstalar Android seguía leyendo el manifest viejo (orientation…) |

### Por qué hacía falta

En un móvil vertical las columnas Localidad y Calle se ocultaban a ≤480px para que la
tabla cupiese, pero el usuario perdía justo los datos que distinguen una gasolinera de
otra. Además la PWA instalada se quedaba con el manifest y los assets viejos: Android
relee el manifest al reinstalar desde el precaché, así que forzar la orientación
`portrait-primary` incluso después de cambiarla seguía rompiendo en apaisado.

### La tabla se adapta, no se corta

- Se eliminó el `display: none` de las columnas 4 y 5 en ≤480px: ahora `.table-wrap` deja
  crecer la tabla (`width: max-content; min-width: 100%`) y el contenedor se desplaza con
  scroll horizontal. En vertical se ven las 5 columnas.
- `orientation: any` en el manifest: la PWA ya gira a apaisado como el resto.

### La actualización llega sola

- `sw.js` ya pedía el nuevo `sw.js` con `reg.update()`, pero al activarse el SW nuevo
  (`skipWaiting` + `clients.claim()`) los CSS/JS viejos seguían parseados en memoria: el
  usuario veía una mezcla. Ahora `index.html` escucha `controllerchange` y hace un solo
  `location.reload()` cuando el SW nuevo toma el control.
- El `manifest.json` se servía del precaché; Android lo relee al reinstalar y se quedaba
  con la configuración vieja (orientation, iconos…). Ahora es **network-first** en el SW:
  intenta la red, guarda la última copia y en caída usa la cacheada.

### Verificación

- `node check-syntax.mjs`: 19/19 ficheros OK
- Suite completa: **208 tests** (201 HTTP + 7 file://)
- `node docs/test/full_test.mjs`: 208 ✅ 0 ❌

---

## [2026-10-11] — La gráfica histórica llega hasta el día actual

La API del Ministerio publica el histórico con un día de retraso, así que la serie
del modal de detalle y del popup del mapa acababa ayer y el tooltip no llegaba al
precio de hoy.

| Cambio | Detalle |
|--------|---------|
| `js/history.js` | **Nuevo** `currentStationFuelPrice(station, fuelName)`: precio en vivo de la estación para el combustible o grupo pedido, con la misma prioridad que `getStationHistory()` |
| `js/history.js` | **Nuevo** `appendTodayPrice(series, station, fuelName)`: añade `{ date: hoy, price }` al final de la serie de la gráfica si la última fecha no es ya hoy |
| `js/table.js` | `loadChartForFuel()` (panel de detalle) pasa la serie por `appendTodayPrice()` |
| `js/map.js` | `loadPopupChartForFuel()` (gráfica del popup) igual |

### Por qué hacía falta

La API del Ministerio publica el histórico con un día de retraso, así que la serie del
modal y del popup acababa ayer: el tooltip no llegaba al precio de hoy y la tendencia se
veía cortada en el último dato publicado.

### Solución

- `appendTodayPrice()` en `js/history.js`: añade `{ date: hoy, price }` al final de la
  serie usando el **precio en vivo** de la estación (`currentStationFuelPrice()`, con la
  misma prioridad de combustibles que `getStationHistory()`, incluidos los grupos).
- No duplica la fecha si el histórico ya llega a hoy, y no pinta nada si la estación no
  tiene precio para ese combustible.
- Se aplica a las dos gráficas (detalle y popup), que comparten el motor de `js/history.js`.

### Verificación

- Suite completa: **208 tests** (201 HTTP + 7 file://), sin nuevos: ambas gráficas ya
  comparten el motor de `js/history.js`, así que el punto de hoy entra solo.

---

## [2026-10-08] — Mapa: 10 vistas con respaldo de proveedor, nombres de A a Z y clave CARTO

### Por qué hacía falta

La vista Calle se quedaba **en gris** cuando el host de CARTO no devolvía tiles: no había
ningún respaldo, así que un bloqueo o caída dejaba la vista inutilizable. Y con las URLs
de CARTO **sin `?key=`** el problema era peor: su raster devuelve un tile de marca de
agua con status **200** (ETag `wm-`) que no dispara `tileerror`, así que un respaldo por
errores no habría llegado a actuar.

### Cada vista se defiende sola

La vista Calle se quedaba en gris cuando el host de CARTO no devolvía tiles. Ahora
cada vista admite varios proveedores y, si el primero falla, salta al siguiente en
vez de dejar el mapa en gris.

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

### Workflow de ejemplo de GitHub Actions

| Cambio | Detalle |
|--------|---------|
| `.github/workflows/demo-secret.yml` | **Nuevo**: workflow manual que lee el secreto `API_KEY` del repositorio con `env:` y muestra solo su longitud (el valor aparece enmascarado en el log). Ejemplo de cómo pasar secretos sin volcarlos en los logs |

### Verificación

- Suite completa: **208 tests** (201 HTTP + 7 file://), 7 nuevos en la sección Mapa.
- `node docs/test/full_test.mjs`: 208 ✅ 0 ❌

---

## [2026-10-08] — Historial de conversación por proveedor en localStorage

### Por qué hacía falta

Los mensajes vivían **solo en el DOM**: al recargar (F5) cada pestaña volvía a su mensaje de bienvenida y la conversación entera se perdía. Y como las 8 pestañas comparten pantalla, tampoco había ninguna forma de limpiar el chat de un proveedor concreto sin esperar a que se fuera.

### El chat IA recuerda la conversación entre sesiones

Antes los mensajes vivían solo en el DOM: al recargar (F5) cada pestaña
volvía a su mensaje de bienvenida y la conversación se perdía.

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Nuevo** `AI_CHAT_HISTORY_PREFIX = 'gasolineras_ai_chat_'`: cada pestaña guarda sus mensajes en una **clave propia** (`gasolineras_ai_chat_llm7`, …, `_general`) como `[{role, content}]` con el Markdown original, máx. 100 mensajes |
| `js/ai-chat.js` | **Nuevo** `persistAiChat()` vuelca solo los mensajes reales (user/assistant, con `data-raw`): errores, loading y el `.empty` no se guardan. Se llama en `handleAiSend()` (tras el usuario y tras la respuesta), `handleAiGeneralSend()`/`generalAsk()` y `editAiMessage()` |
| `js/ai-chat.js` | **Nuevo** `restoreAiChatHistory()` en `initAiChat()`, antes del chequeo de chat vacío, que reconstruye con `addAiMessage()` (Markdown + botón ✎) |
| `js/ai-chat.js` | **Nuevo** `clearAiChatHistory()` + delegación del botón 🗑 en `initAiChat()` |
| `index.html` | Botón 🗑 (`.ia-clear-btn`, `data-iaclear`) en la fila `.ia-config` de los 8 paneles (General y los 7 proveedores) |
| `css/styles.css` | `.ia-clear-btn` alineado a la derecha de la fila de configuración |
| `js/storage.js` | Sin cambios: las claves nuevas aparecen solas en Config → Caché → `localStorage` (prefijo `gasolineras_`) con su ✕ |

### Una clave de localStorage por pestaña

- `AI_CHAT_HISTORY_PREFIX = 'gasolineras_ai_chat_'` → `gasolineras_ai_chat_llm7`, `gasolineras_ai_chat_general`, … Cada clave guarda `[{ role, content }]` con el **Markdown original** de `data-raw`, hasta `AI_CHAT_HISTORY_MAX = 100` mensajes. Una clave por proveedor = se puede borrar una sin tocar las demás, y las 8 aparecen solas en Config → Caché → `localStorage` con su ✕.
- `persistAiChat(provider)` vuelca el DOM leyendo **solo** `.ia-msg.user` y `.ia-msg.assistant`: los errores, los avisos, el "Pensando..." y el `.empty` de bienvenida no se guardan, porque se recargarían solos al abrir la app.
- Se llama donde el historial cambia de verdad: `handleAiSend()` tras el mensaje del usuario (así una pregunta sobrevive a un fallo o a un Cancelar) y tras la respuesta, `handleAiGeneralSend()`/`generalAsk()` con la clave `general`, y `editAiMessage()` (que borra ese mensaje y todos los posteriores).
- `restoreAiChatHistory()` se llama en `initAiChat()` **antes** del chequeo `children.length === 0`: si no, se crearía el mensaje de bienvenida encima. Reconstruye con `addAiMessage()`, así que repite `data-raw`, el Markdown renderizado y el botón ✎, sin lógica de pintado duplicada.
- Botón 🗑 (`.ia-clear-btn` + `data-iaclear="<proveedor>"`) en la fila `.ia-config` de **los 8 paneles**, enganchado una sola vez en `initAiChat()`; `clearAiChatHistory()` borra su clave, vacía el contenedor y repone el `.empty`.

### Verificación

- `node check-syntax.mjs`: 19/19 ficheros OK
- Suite completa: **201 tests** (194 HTTP + 7 file://), 4 nuevos:
  - al enviar se guarda la conversación en una clave por proveedor sin tocar la de los demás
  - los mensajes internos (error) no entran en el historial
  - al volver a abrir la app el chat se reconstruye (Markdown + botón editar)
  - hay un botón 🗑 por pestaña y borra solo el historial de su proveedor
- Limpieza ampliada en `testAiChat()`: se borran todas las claves `gasolineras_ai_chat_`
- `node docs/test/full_test.mjs`: 201 ✅ 0 ❌

---

## [2026-10-07] — Modelos en orden alfabético y último modelo recordado por proveedor

### 🔤 Los desplegables de modelos se ordenan alfabéticamente

Los `<option>` venían en el orden en que se escribieron, así que un modelo nuevo
o uno que llegaba del catálogo remoto aparecía donde tocaba y no había forma de
encontrar rápido uno concreto.

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Nuevo** `sortAiModelEntries()`: `populateAiModelSelect()` pinta la lista fija + el catálogo remoto **ordenado por la etiqueta visible** con `localeCompare(…, 'es')` insensible a mayúsculas. Ordenar por el id agruparía la lista por prefijo de proveedor (`moonshotai/`, `z-ai/`, `nvidia/…`) |
| `js/ai-chat.js` | `initAiChat()` repuebla cada desplegable al cargar (vacía antes `select.value` para que no se quede con la primera opción del HTML) mezclando la caché de catálogo, así el orden vale desde el primer pintado |
| `index.html` | Los `<option>` de los 6 proveedores van ya en orden alfabético y el `defaultModel` viene marcado con `selected` (ya no hace falta que sea el primero) |

### 🧠 Cada proveedor recuerda el último modelo usado

Antes, al reabrir la app todos los proveedores volvían a su `defaultModel`,
aunque se hubiera estado usando otro.

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Nuevo** `AI_LAST_MODEL_KEY = 'gasolineras_ai_last_models'` con `loadAiLastModels()`, `saveAiLastModel()`, `lastAiModel()` y `restoreAiLastModel()` |
| `js/ai-chat.js` | `saveAiLastModel()` se llama en `handleAiSend()` **al enviar**, no al mover el desplegable: lo recordado es el modelo con el que se respondió por última vez |
| `js/ai-chat.js` | `populateAiModelSelect()` elige, sin selección previa, el último modelo del proveedor y, si ya no está en la lista, el `defaultModel`. Con selección previa se conserva como antes |
| `js/ai-chat.js` | La clave es `{ proveedor: modelo }` en `localStorage`, así que aparece en Config → Caché → `localStorage` y se puede borrar desde ahí |

### 🧪 Verificación

- `node check-syntax.mjs`: 19/19 ficheros OK
- Suite completa: **180 tests** (173 HTTP + 7 file://), 5 nuevos:
  - orden alfabético de `populateAiModelSelect()` con catálogo remoto
  - sin selección previa se mantiene el `defaultModel`, no la primera opción alfabética
  - `handleAiSend()` guarda el modelo enviado como el último de su proveedor
  - al poblar se restaura el último modelo (uno de lista fija y otro del catálogo remoto)
  - si el último modelo desapareció de la lista se vuelve al `defaultModel`
- Test ajustado: `defaultModel` ya no se compara con el primer `<option>` (el orden es alfabético), se comprueba que **existe y viene elegido**
- `node docs/test/full_test.mjs`: 180 ✅ 0 ❌

---

## [2026-10-04] — NVIDIA: la URL del proxy se valida antes de hacer fetch

### Por qué hacía falta

`AI_PROXY_NVIDIA_DEFAULT = 'https://petrol-nvidia-proxy.workers.dev'` **no puede existir**: Cloudflare publica cada Worker como `<worker>.<subdominio-de-la-cuenta>.workers.dev`, así que el valor de ejemplo solo tiene tres etiquetas y su host nunca resuelve. El chat de NVIDIA moría siempre con *"NetworkError when attempting to fetch resource"* y el mensaje de ayuda devolvía un placeholder literal (`https://petrol-nvidia-proxy..workers.dev`, el `<tu-subdominio>` vacío), que no sirve de nada si no tienes cuenta de Cloudflare — y sin cuenta no hay despliegue posible.

### El proveedor NVIDIA fallaba siempre

`AI_PROXY_NVIDIA_DEFAULT = 'https://petrol-nvidia-proxy.workers.dev'` **no puede
existir**: Cloudflare publica cada Worker como `<worker>.<subdominio-de-la-cuenta>.workers.dev`,
así que el valor de ejemplo se queda sin ese subdominio. Resultado: cada consulta al
catálogo y cada mensaje morían con `NetworkError when attempting to fetch resource`, y el
mensaje de ayuda devolvía un placeholder literal (`https://petrol-nvidia-proxy..workers.dev`)
que no permite descubrir nada.

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Nuevo** `aiProxyUrlIssue(url)` → `'nourl'` / `'placeholder'` / `'invalid'` / `'nosubdomain'` / `''`, y `aiProxyUrlIssueMessage()` con la explicación de cada motivo |
| `js/ai-chat.js` | `aiProxyUrlIssue()` detecta el caso de Chromium, que **no** lanza con espacios en el host sino que los percent-codifica (`mi%20proxy`, que tampoco resuelve) |
| `js/ai-chat.js` | Se valida **antes** de cualquier fetch: `aiProviderUrl()` lanza con el motivo (fuera del `try` del `send()` de NVIDIA), `aiProxyDiagnostics()` responde `kind: 'invalidurl'` sin tocar la red, `isAiProviderReady()` devuelve `false`, `updateAiStatus()` avisa y `autoRefreshAiModels()` rotula el desplegable |
| `js/ai-chat.js` | **Nuevo** `markAiProxyUrlInput()`: el campo de Config se pinta rojo/verde con el motivo en el `title`. `AI_PROXY_URL_ISSUES` da la versión corta para los rótulos |
| `js/ai-chat.js` | **Nuevo** `AI_PROXY_NVIDIA_SHAPE = 'https://petrol-nvidia-proxy.mi-cuenta.workers.dev'` sustituye al placeholder `<tu-subdominio>` en todos los mensajes |
| `index.html` | Config → IA explica que la URL por defecto es **un ejemplo**, que hace falta una cuenta de Cloudflare (gratuita) y que el resto de proveedores no dependen del proxy. Placeholder del campo con la forma real |
| `workers/wrangler.toml` | Comentario corregido: la URL que imprime `wrangler deploy` es `https://<name>.<subdominio>.workers.dev`, no `https://<name>.workers.dev` |

Motivo: sin una URL con subdominio no hay nada que consultar, así que es mejor decirlo
antes de fetchear que dejar un error de red sin contexto.

### aiProxyUrlIssue() — validar antes de hacer fetch

- Motivos: `nourl`, `placeholder` (lo de `<…>` de la documentación), `invalid` (URL que ni el parser acepta; Chromium percent-codifica los espacios en vez de fallar, `mi%20proxy`, y eso tampoco resuelve) y `nosubdomain` (`*.workers.dev` con tres etiquetas).
- Se comprueba **antes** de cualquier petición, así que no se gasta un fetch a un host imposible:
  - `aiProviderUrl()` lanza con el motivo (fuera del `try` del `send()` de NVIDIA, para que `aiFetchError()` no le añada el sufijo `— proxy: …`)
  - `aiProxyDiagnostics()` devuelve `kind: 'invalidurl'` + `issue` sin llegar a la red → el botón 🔎 Probar explica qué pegar
  - `isAiProviderReady('nvidia')` devuelve `false`, así que el chat avisa en vez de enviar y `refreshAiModels()` responde `nokey` con **0 fetch**
  - `updateAiStatus()` muestra `⚠️ URL sin el subdominio de tu cuenta — ve a Config → IA` en vez de `✅ Proxy por defecto`
  - `autoRefreshAiModels()` rotula el desplegable con el motivo en vez de dejarlo mudo
- `markAiProxyUrlInput()` pinta el campo de Config en rojo/verde según la URL, con el motivo en el `title`.
- `AI_PROXY_NVIDIA_SHAPE = 'https://petrol-nvidia-proxy.mi-cuenta.workers.dev'` sustituye al placeholder en todos los mensajes: `mi-cuenta` se lee como ejemplo, no como algo que copiar.
- El botón ↺ y el valor de ejemplo se mantienen; lo que cambia es que ya no se envían peticiones ni se muestran estados verdes falsos.
- Config → IA explica que la URL por defecto es un ejemplo, que hace falta una cuenta de Cloudflare (gratuita) y que el resto de proveedores no dependen de nada de esto.

### Verificación

- Suite completa: **174 tests** (167 HTTP + 7 file://), 11 nuevos:
  - 2 de `aiProxyUrlIssue()`: motivo de la URL de ejemplo y distinción de `placeholder` / `nourl` / `invalid` / sin esquema
  - 6 de integración: NVIDIA no listo con el valor de ejemplo, estado del panel, rótulo del desplegable, color del campo, errores del chat y del catálogo con el motivo en vez de `NetworkError`, 0 peticiones
  - 1 de `🔎 Probar`: con la URL de ejemplo o un placeholder no llega a la red y explica qué pegar
  - 2 de reescritura: los que usaban `petrol-nv.workers.dev` (3 etiquetas) pasan a `petrol-nv.mi-cuenta.workers.dev`, que es la única forma que puede funcionar
- `node docs/test/full_test.mjs`: 174 ✅ 0 ❌

---

## [2026-10-04] — Motor gráfico unificado, histórico compartido con el SW y precaché generado

### Por qué hacía falta

El histórico de precios estaba implementado **tres veces**: en `api.js` para la página, en `sw.js` para el chequeo de push y con otro comparador de fechas dentro del chat de IA. Las dos gráficas (detalle y popup del mapa) tenían el mismo código de canvas duplicado, incluido el tooltip. Y el precaché del Service Worker estaba escrito a mano, así que se desincronizó por dos veces.

### Un solo motor de gráficas y un solo histórico

Había dos gráficas (panel de detalle y popup del mapa) con el mismo código de canvas
duplicado, y **tres** copias de la descarga del histórico: una en `api.js` para la
página, otra en `sw.js` para el chequeo de push y una tercera (comparador de fechas
distinto) en el chat de IA. El SW tenía su propio `sort()` de fechas `dd-mm-aaaa` que
se olvidaba del unary `+` en el año.

| Cambio | Detalle |
|--------|---------|
| `js/chart-core.js` | **Nuevo**: primitivas de canvas compartidas por las dos gráficas — `chartSetupCanvas()` (devicePixelRatio + fallback a los atributos si la pestaña oculta no da layout), `chartScale()`, `chartAxes()`, `chartMinMax()`, `chartIndices()` y `drawTooltip()` |
| `js/chart-engine.js` | `drawPriceChart()` pasa de ~90 líneas a las primitivas de `chart-core.js`. El tooltip se dibuja una sola vez (antes `drawPopupTooltip()` era una copia) |
| `js/map.js` | `drawPopupPriceChart()` usa `chartSetupCanvas()`, `chartIndices()` y `chartMinMax()`; el hover llama al `drawTooltip()` compartido |
| `js/history.js` | **Nuevo**: fuente única del histórico (página + chat IA + SW): `formatDateDDMMYYYY()`, `sortHistoryDates()`, `historyDateList()`, `fetchHistoryByProvinceId()` (caché IndexedDB + lotes de 3) y `getStationHistory()` |
| `js/api.js` | Se quedan solo `fetchProvinceHistory()` (nombre → id de provincia) y `apiFetch()`. `formatDateDDMMYYYY`, `sortHistoryDates` y `getStationHistory` salen de aquí |
| `sw.js` | `importScripts` añade `js/history.js` y borra `fetchProvinceHistorySW()` / `getStationHistorySW()` (≈90 líneas duplicadas con el comparador de fechas arreglado) |
| `index.html` | `js/history.js` se carga tras `js/db.js` y `js/chart-core.js` antes de `js/chart-engine.js` |

Motivo: la duplication de fechas era una bomba de relojería — el `sort()` del SW
ordenaba `dd-mm-aaaa` como texto y el unary `+` del año desaparecía.

### Logs de actividad con buffer circular

| Cambio | Detalle |
|--------|---------|
| `js/storage.js` | **Nuevo** `createRingLog(max)`: `push()` (descarta la más antigua al llegar a `max`), `all()` (devuelve copia), `clear()` y `load()` (recorta a `max`) |
| `js/api.js` | `API_LOG[]` → `API_LOG_RING` (30). Los errores de red guardan además `error: e.message` |
| `js/push-notifications.js` | `PUSH_LOG[]` → `PUSH_LOG_RING` (30) |

El ring guarda de más antiguo a más reciente, así que el render hace `.slice().reverse()`
y lo que se persiste en `localStorage` va en ese orden (igual que antes, que ya usaba
`unshift` + reverse al pintar).

### Correcciones

| Bug | Síntoma | Fix |
|-----|---------|-----|
| **"Limpiar caché" no borraba nada** | `dbGetAllKeys()` y `dbDelete()` se llamaban sin el nombre del store, así que IndexedDB lanzaba `NotFoundError` y el `catch` lo resolvía en silencio | `storeName` siempre como primer argumento (`dbGetAllKeys('cache')`, `dbDelete('cache', key)`) en `clearCache()` y `renderCacheInfo()` |
| **Log de push muerto** | Al migrarlo al ring quedó `if (PUSH_LOG.length > 30)` referencing el array ya borrado → `ReferenceError` en cada `logPushEvent()` | Línea eliminada; `PUSH_LOG_RING` es el único estado |
| **Logs no se restauraban tras F5** | `main.js` hacía `window.API_LOG_RING.load(...)`, pero las `const` de nivel superior de un script clásico viven en el entorno léxico global, **no** en `window` | Se referencian por su identificador con `typeof … !== 'undefined'` |
| **`icons/icon-512.svg` fuera del precaché** | El script de sync solo leía `index.html`, y ese icono solo se declara en `manifest.json` | El sync lee también `manifest.json` (con el patrón `"src":`) y el precaché queda con los 4 iconos |
| Check de assets que no comprobaba nada nuevo | La validación de `importScripts` solo se ejecutaba si la lista había cambiado | Se comprueba siempre, y `--check` no escribe pero sí valida |
| `updateDetail()` y `isLocalStorageAvailable()` | Código muerto | Eliminados (junto con `dbClear()`) |

### Precaché y versión generados por script

| Cambio | Detalle |
|--------|---------|
| `scripts/sync-sw-assets.mjs` | **Nuevo**: reconstruye el bloque `// assets:start … // assets:end` de `sw.js` desde `index.html` + `manifest.json`, con orden estable (html → manifest → css → js → iconos) y **error si algún `importScripts` no queda precacheado** |
| `scripts/bump-version.mjs` | Llama a `syncAssets()` antes de subir `APP_VERSION`, así que un script nuevo entra en el precaché por el mismo comando |
| `package.json` | Scripts `test`, `bump`, `sync-assets` y `check-assets` (antes `npm test` fallaba con "no test specified") |
| `check-syntax.mjs` | Ampliado: valida los `scripts/*.mjs` con `node --check` sobre una copia temporal y los `<script>` **inline** de `index.html` (donde se registra el SW), que ningún test alcanzaba |
| `sw.js` | `ASSETS` regenerado (21 ficheros, ya sin editar a mano) y `APP_VERSION` 18 → 19 |

Motivo: el precaché estaba escrito a mano y se desincronizó dos veces (se colaron
ficheros ausentes y se cayó `icon-512.svg`). Con el test "Build > ASSETS de sw.js
cubre…" ya no puede volver a pasar en silencio.

### js/history.js — fuente única del histórico

- Descarga, caché y serie por estación en un solo fichero, importado por el SW con `importScripts`, lo que **prohíbe** que el cliente y el SW vuelvan a divergir.
- `sortHistoryDates()` sustituye a los dos comparadores que había: el del SW usaba `new Date(ya, …)` sin el unary `+`, así que ordenaba mal los años de dos cifras y el histórico de push comparaba precios de fechas desordenadas.
- `historyRequest()` delega en `apiFetch()` cuando existe (la descarga queda en el log de la API) y cae a un `fetch` simple en el SW, que no tiene esa función.
- Se borran ≈90 líneas del SW y ≈100 de `api.js`. `fetchProvinceHistory()` se queda en `api.js` porque solo sabe resolver el nombre de la provincia a su id.

### js/chart-core.js — un solo motor de gráficas

- Primitivas compartidas por `chart-engine.js` (detalle) y `map.js` (popup): `chartSetupCanvas()`, `chartScale()`, `chartAxes()`, `chartMinMax()`, `chartIndices()` y `drawTooltip()`.
- `chartSetupCanvas()` además **cae a los atributos `width`/`height`** cuando el canvas todavía no tiene layout (pestaña oculta): antes la gráfica medía 0 y no se veía hasta cambiar de tab.
- `chartIndices()` decide qué fechas llevan etiqueta, así las etiquetas no se solapan ni en 60 días ni en el popup de 7.
- El tooltip era una copia literal de 40 líneas en `map.js`: ahora es `drawTooltip()`.

### createRingLog() — los dos logs con la misma estructura

- Un buffer circular con `push()`/`all()`/`clear()`/`load()` sustituye a los arrays con `unshift` + recorte manual de `API_LOG[]` y `PUSH_LOG[]`.
- `all()` devuelve copia, que es lo que evita que el render o la persistencia muten el log por accidente.
- `load()` recorta a `max` al restaurar, que es justo lo que pasa con los 45 registros sembrados en el test.

### Precaché autogenerado

- `scripts/sync-sw-assets.mjs` reconstruye `ASSETS` desde `index.html` + `manifest.json` y **falla con error** si algún `importScripts` del SW no queda precacheado (pasó con `js/ai-chat.js`: el SW arrancaba sin sus funciones).
- `npm run bump` regenera la lista y sube `APP_VERSION` en el mismo paso, así que añadir un script no obliga a recordar dos cosas.
- `npm run check-assets` verifica sin escribir, y un test de la suite falla si la lista queda desfasada.
- El sync ahora lee también `manifest.json`, que es donde se declara `icons/icon-512.svg`: `index.html` no lo referencia y el icono se había caído del precaché.

### Bugs que salieron por el camino

- **"Limpiar caché" no borraba nada**: `dbGetAllKeys()`/`dbDelete()` se llamaban sin el nombre del store, IndexedDB lanzaba `NotFoundError` y el `catch` lo comía. Ahora el nombre del store es obligatorio en la firma documentada y hay un test que siembra claves y comprueba que desaparecen.
- **El log de push estaba muerto**: al migrarlo al ring quedó una línea que tocaba el array viejo → `ReferenceError` en cada evento.
- **Los logs no volvían tras F5**: la restauración buscaba `window.API_LOG_RING`, pero las `const` de nivel superior de un script clásico no cuelgan de `window`.

### Verificación

- Suite completa: **163 tests** (156 HTTP + 7 file://), 10 nuevos:
  - 7 de ring logs: `createRingLog()` conserva las últimas N y `all()` devuelve copia, `load()` recorta y `clear()` vacía, `logPushEvent()` registra + persiste + pinta, orden inverso en la UI, y la restauración desde `localStorage` (30 entradas, la más reciente arriba)
  - 3 de build: `ASSETS` cubre `index.html`/`manifest.json`, todo lo que el SW importa está precacheado y `APP_VERSION`/`BUILD_TIME` tienen formato válido
- `node check-syntax.mjs`: 19/19 ficheros OK
- `node docs/test/full_test.mjs`: 163 ✅ 0 ❌

---

## [2026-09-27] — La app dice si la URL del proxy de NVIDIA es la buena

### Por qué hacía falta

La URL por defecto (`https://petrol-nvidia-proxy.workers.dev`) casi nunca es la buena: Cloudflare da a cada cuenta su propio subdominio de `workers.dev`, así que lo que imprime `wrangler deploy` es `https://petrol-nvidia-proxy.<tu-subdominio>.workers.dev`. Con la URL equivocada el chat moría con un seco "Failed to fetch" y el catálogo no cargaba, sin decir qué mirar.

### Comprobación del proxy desde Config → IA

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Nuevo** `aiProxyDiagnostics(provider, urlOverride)`: un `GET /v1/models` **sin coste de tokens** que clasifica el resultado en `dns` (el host no existe), `notfound` (el host responde pero no hay Worker), `nokey` (Worker sin `NVIDIA_API_KEY`), `badauth` (401/403), `quota` (429), `http<status>` y `ok` con el nº de modelos, con una explicación en castellano de qué revisar en cada caso |
| `index.html` | Botón **🔎 Probar** (`iaProxyTestBtn`) y su cuadro de estado (`iaProxyTestStatus`) junto a `iaProxyNvidia`. Si la comprobación va bien, guarda la URL, refresca el estado del panel e invalida el catálogo |
| `js/ai-chat.js` | **Nuevo** `aiFetchError(provider, err)`: en los proveedores `viaProxy` un host inexistente solo produce "Failed to fetch", así que el `send()` de NVIDIA lo reescribe con la URL usada, la forma que debe tener y dónde cambiarla |
| `js/ai-chat.js` | `fetchAiModels()` con `viaProxy` ahora diagnostica antes de lanzar: el fallo del catálogo nombra el motivo en vez de mostrar un error de red |
| `js/ai-chat.js` | El mensaje de `dns` recuerda que `tu-subdominio` en la documentación es un literal: la URL real la imprime `wrangler deploy` |

Motivo: Cloudflare asigna a cada cuenta un subdominio propio de `workers.dev`, así que `https://petrol-nvidia-proxy.workers.dev` (el valor por defecto) casi nunca es el host real y respondía "Servidor no encontrado" sin explicar nada.

### Botón "Probar" en Config → IA

- `aiProxyDiagnostics(provider, urlOverride)`: un `GET /v1/models` que **no gasta tokens** y devuelve una explicación por cada resultado posible:
  - `dns` — no se pudo ni conectar: ese host no existe, con la forma de URL que hay que pegar
  - `notfound` — el host responde pero no hay Worker detrás (subdominio equivocado)
  - `nokey` — el Worker existe pero sin `NVIDIA_API_KEY`
  - `badauth` — NVIDIA rechazó la clave (401/403), típico tras rotarla sin volver a publicarla
  - `quota` — 429: el proxy está bien, es cuota
  - `ok` — "el proxy responde con N modelos"
- Botón `iaProxyTestBtn` + estado `iaProxyTestStatus`. Si responde bien, guarda la URL, actualiza el estado del panel e invalida el catálogo de modelos.

### Errores descriptivos en los dos caminos

- `aiFetchError()` en el `send()` de NVIDIA: si el host no responde, el mensaje pasa de "Failed to fetch" a "No se pudo conectar con el proxy de NVIDIA en <url> … la URL que imprime wrangler deploy tiene esta forma: …".
- `fetchAiModels()` con `viaProxy` diagnostica antes de propagar, así que el fallo del catálogo también explica la causa.
- El botón ↺ Usar la predefinida y el valor por defecto se mantienen: solo se añadieron la comprobación y los mensajes.

### Verificación

- Suite completa: **152 tests** (0 fallos), 5 nuevos sobre el diagnóstico (host inexistente, 404 sin Worker, Worker sin clave, 401/403, 429, OK con nº de modelos) y el error descriptivo en el chat y en el catálogo.

---

## [2026-09-27] — Histórico de la IA con los rangos del modal + URL NVIDIA por defecto

### El histórico del chat ya usa los mismos datos y rangos que el modal

| Cambio | Detalle |
|--------|---------|
| `js/state.js` | **Nuevo**: `HISTORY_DAYS_OPTIONS = [7, 14, 21, 30, 60, 90, 180]` y `HISTORY_DAYS_DEFAULT = 14`, la misma lista que los combos de la app |
| `js/ai-chat.js` | `resolveAiHistoryDays(userText)`: si la pregunta trae rango explícito (`60 días`, `21 jornadas`, `6 semanas`, `3 meses`, `1 año`, `semestre`) se respeta, si no se usa el seleccionado en el modal (`STATE.historyDays`), y siempre se acota al rango de la app (7–180 días) |
| `js/ai-chat.js` | `getAiHistoryData(days)`: reutiliza `window._historyCache` (modal de detalle y popup del mapa) si cubre el rango pedido, y guarda `window._aiHistoryCache` para no repetir descargas al ampliarlo. Un rango menor recorta la caché en vez de volver a pedir fechas |
| `js/ai-chat.js` | `aiHistoryFuelName()`: con el modal de histórico abierto se usa su combustible (`#historyFuel`), si no el filtro de la app. `stationSeries()` ahora llama a `getStationHistory()`, o sea **la misma serie que dibuja la gráfica**, con soporte de grupos de combustibles y descuento por marca |
| `js/ai-chat.js` | `stationHistoryBlock()` añade el precio actual con tu descuento, la media, el mínimo/máximo con fecha y la variación, e indica el grupo de combustibles usado |
| `js/ai-chat.js` | El bloque del periodo declara el rango usado y si lo estás viendo ("los que has pedido" o "el que tienes seleccionado en el histórico de la app") |
| `js/ai-chat.js` | `wantsStationHistory()` también dispara con un rango explícito, no solo con palabras clave: "¿cuál era el precio hace 3 meses?" ya no se queda sin datos |
| `js/api.js` | `sortHistoryDates()`: las fechas del Ministerio (`dd-mm-aaaa`) no ordenan bien con `sort()`; el comparador correcto se comparte con `getStationHistory()` y con el chat |
| `js/ai-chat.js` | Corrección de las flechas: `📉` para la mayor bajada y `📈` para la mayor subida del periodo (estaban invertidas) |
| `sw.js` | `APP_VERSION` 16 → 17 |

### NVIDIA con URL predefinida (sigue siendo editable)

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | `AI_PROXY_NVIDIA_DEFAULT = 'https://petrol-nvidia-proxy.workers.dev'`: si no hay nada en `gasolineras_ai_nvidia_proxy` se usa esa, así que el proveedor funciona sin configurar nada |
| `index.html` | Botón **↺ Usar la predefinida** (`iaProxyResetBtn`) junto al campo `iaProxyNvidia`, valor inicial y aviso de que la URL cambia al desplegar el Worker |
| `js/ai-chat.js` | Estado del proveedor: "✅ Proxy por defecto (cámbialo en Config → IA)" o "✅ Proxy configurado" |
| `js/ai-chat.js` | Cambiar o restablecer la URL invalida el catálogo de modelos cacheado y refresca los desplegables |

### Rango de días dinámico (7 a 180)

- `HISTORY_DAYS_OPTIONS = [7, 14, 21, 30, 60, 90, 180]` en `js/state.js`: la lista oficial de la app, la misma que los combos del modal de detalle y del popup del mapa.
- `resolveAiHistoryDays()` respeta el rango que pidas en la pregunta (`60 días`, `21 jornadas`, `6 semanas` ×7, `3 meses` ×30, `1 año`/`semestre` → 180), lo acota al rango de la app y, si no dices nada, usa el que tengas seleccionado en el modal (`STATE.historyDays`).
- `wantsStationHistory()` ahora también dispara con un rango explícito, así que "¿cuál era el precio hace 3 meses?" ya no se queda sin datos.
- Antes el chat pedía siempre 14 días como mínimo; con 60 días descargas 60 fechas y al preguntar por 7 días **no vuelve a descargar**: recorta la caché en memoria.

### Los mismos datos que la gráfica del modal

- `getAiHistoryData()` reutiliza `window._historyCache` (lo que cargan el modal de detalle y el popup del mapa) si cubre el rango, y guarda `window._aiHistoryCache` para ampliarlo sin repetir peticiones.
- `stationSeries()` llama a `getStationHistory()`, la misma función que dibuja la gráfica, con lo que hereda los grupos de combustibles; `aiHistoryFuelName()` usa el combustible del modal si está abierto y si no el filtro de la app.
- `sortHistoryDates()` en `js/api.js`: las fechas del Ministerio son `dd-mm-aaaa` y un `sort()` normal las desordena ("29-08" > "01-09"), lo que alteraba mínimos y máximos. El comparador correcto se comparte con `getStationHistory()`.
- El bloque del periodo indica el rango usado y si lo pediste tú o viene del combo del modal, y cada estación incluye el precio actual con tu descuento por marca.
- Corregidas las flechas del periodo: `📉` para la mayor bajada y `📈` para la mayor subida (estaban al revés).

### NVIDIA con URL predefinida

- `AI_PROXY_NVIDIA_DEFAULT = 'https://petrol-nvidia-proxy.workers.dev'`: si no has configurado nada, el proveedor funciona sin tocar Config; el botón **↺ Usar la predefinida** (`iaProxyResetBtn`) la restablece y vuelve a invalidar el catálogo.
- El estado del proveedor distingue "Proxy por defecto (cámbialo en Config → IA)" de "Proxy configurado". Recuerda: si `wrangler deploy` devuelve una URL con subdominio, hay que copiarla al campo `iaProxyNvidia`.

### Verificación

- Suite completa: **147 tests** (0 fallos), 8 nuevos sobre rango dinámico, reutilización de caché, combustible del modal y orden de fechas.
- El rango se recorta sobre la caché amplia: 60 días descargados y una segunda pregunta de 7 días con **0 peticiones** adicionales.

---

## [2026-09-27] — NVIDIA NIM vía Cloudflare Worker + histórico de gasolineras en el chat IA

### Proveedor NVIDIA NIM (proxy propio)

| Cambio | Detalle |
|--------|---------|
| `workers/nvidia-proxy.js` | **Nuevo**: Worker que reenvía solo `POST /v1/chat/completions` y `GET /v1/models` a `integrate.api.nvidia.com` con el secreto `NVIDIA_API_KEY`. Responde 204 al preflight y propaga el estado/cuerpo de NVIDIA (401/404/429) reescribiendo solo la cabecera CORS |
| `workers/wrangler.toml` | **Nuevo**: nombre del Worker, entrypoint y `ALLOWED_ORIGIN` opcional (sin él responde `*`) |
| `js/ai-chat.js` | `AI_PROVIDERS.nvidia` con `viaProxy: true` y rutas **relativas** (`/v1/chat/completions`, `/v1/models`) resueltas por `aiProviderUrl()`; 7 modelos de chat verificados y `max_tokens: 2048` (varios son *reasoning*) |
| `js/ai-chat.js` | `AI_PROXY_KEY = 'gasolineras_ai_nvidia_proxy'`, `normalizeAiProxyUrl()`, `getAiProxyUrl()`, `setAiProxyUrl()`, `aiProviderUrl()` |
| `js/ai-chat.js` | NVIDIA **no** tiene clave en el navegador: sin campo, sin `AI_KEY_PREFIXES` y sin `AI_ENCRYPTED_KEYS`. `isAiProviderReady('nvidia')` depende de la URL del proxy |
| `js/ai-chat.js` | `aiModelReply(model, data, alternativeModel)` compartido: avisa cuando el modelo solo razonó y se quedó sin tokens en vez de devolver un mensaje vacío |
| `index.html` | Pestaña y panel NVIDIA (`iaModelNvidia`, `iaInputNvidia`, `iaSendNvidia`, `iaMessagesNvidia`, `iaStatusNvidia`, `iaRefreshModelsNvidia`, `iaModelsStatusNvidia`) y campo `iaProxyNvidia` en Config → IA |
| `sw.js` | `APP_VERSION` 15 → 16 |

### El modelo ya puede consultar el histórico de las gasolineras

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | `wantsStationHistory(userText, stations)`: descarga el histórico si la pregunta usa palabras clave (`AI_HISTORY_WORDS`) **o** si nombra la marca de alguna estación cargada. Antes solo la opción "media/mín/máx por día" |
| `js/ai-chat.js` | `buildAiHistoryLines()`: sección `=== HISTÓRICO DE PRECIOS` con periodo real, evolución de la provincia (media/mín/máx/nº estaciones, la más barata de cada día, tendencia en €/L y %, mínimo histórico) y **hasta 12 gasolineras** con su serie de precios fechada + resumen (actual, mín/máx con fecha, media, variación en €/L y %, nº de días) |
| `js/ai-chat.js` | `stationSeries()` y `stationHistoryBlock()` para cruzar cada `IDEESS` con los listados diarios; las estaciones nombradas en la pregunta van primero, luego favoritos y las más baratas |
| `js/ai-chat.js` | Nuevas "mayores subidas y bajadas" del periodo (`📈`/`📉`) sobre una muestra de las 60 más baratas |
| `js/ai-chat.js` | `AI_CONTEXT_INSTRUCTION` y el Top 30 incluyen el `IDEESS` y las reglas de formato (fecha `dd-mm-aaaa`, 3 decimales) para que la IA cite la estación y la fecha |

### NVIDIA con proxy propio

- `workers/nvidia-proxy.js` (nuevo): solo reenvía `POST /v1/chat/completions` y `GET /v1/models`, responde al preflight con 204 y propaga los errores de NVIDIA (401/404/429) para que la app distinga cuota de modelo retirado. La clave viaja como secreto `NVIDIA_API_KEY`; el navegador no la ve.
- `workers/wrangler.toml` (nuevo): nombre del Worker y `ALLOWED_ORIGIN` opcional (sin él responde `*`, necesario si la app se abre desde `file://`, `localhost` o cualquier hosting).
- `AI_PROVIDERS.nvidia`: `viaProxy: true` con rutas **relativas** (`/v1/chat/completions`, `/v1/models`) resueltas por `aiProviderUrl()` contra la URL guardada en `gasolineras_ai_nvidia_proxy`.
- `isAiProviderReady('nvidia')` depende de la URL, no de una clave: sin proxy el chat avisa y `refreshAiModels()` no llama a nada.
- Config → IA: campo `iaProxyNvidia`; al cambiarlo se normaliza (`https://` añadido, barra final quitada) y se invalida el catálogo cacheado.
- 7 modelos de chat verificados: Nemotron 3 Ultra 550B (default), Nemotron 3 Super, Nemotron 3.5 Lightning, `moonshotai/kimi-k3`, `z-ai/glm-5.3`, `z-ai/glm-5.3-flash`, `openai/gpt-oss-20b`. `max_tokens: 2048` porque varios son *reasoning*.

### Verificación

- Suite completa: **139 tests** (0 fallos).
- Clave NVIDIA validada contra la API real: 82 modelos en el catálogo; el Worker se probó localmente (preflight 204, `/v1/models` 200, chat 200 y 404 propagado).
- El Service Worker queda descartado como causa del fallo de CORS: registrando y desregistrando el SW el resultado es idéntico.

---

## [2026-09-27] — Chat IA: LLM7.io (sin clave) + catálogo de modelos automático

### Proveedor LLM7.io

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | Nuevo `AI_PROVIDERS.llm7`: `api.llm7.io/v1`, **clave opcional** (`keyOptional` + `anonymousKey: 'unused'`), sin entrada en `AI_KEY_PREFIXES` ni clave cifrada |
| `js/ai-chat.js` | `listModelsNoAuth: true`: su `GET /v1/models` solo admite `If-None-Match` y `Content-Type` en el preflight, así que se pide sin `Authorization` (con ella devolvía `ERR_FAILED`) |
| `js/ai-chat.js` | `parseModels()` filtra `tier === 'turbo'` (los `pro` dan 403 sin suscripción) y excluye `DeepSeek-V4-Flash-0731` (turbo pero 401) |
| `index.html` | Pestaña y panel `.ia-provider-panel[data-iapanel="llm7"]`, con `#iaKeyLlm7` opcional |
| — | `fetchAiModels()` hace `await parse.call(config, data)`: sin el `await` fallaba con `.filter is not a function` en todo proveedor con `parseModels` propio, y sin `.call` se perdía `this.unavailable` |

### Catálogo de modelos automático

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | `refreshAiModels(provider, {force})` con caché en `localStorage` (`gasolineras_ai_models`, TTL 24 h) |
| `js/ai-chat.js` | `populateAiModelSelect()` une catálogo remoto + lista fija sin duplicar y conserva la selección; si el modelo desaparece lo marca "⚠️ no disponible" y `warnAiModelUnavailable()` ofrece refrescar |
| `js/ai-chat.js` | `AI_MODEL_ERROR_RE` distingue "el modelo ya no existe" de red/401/429/500 (un 429 no debe borrar la selección) |
| `js/main.js` | `initAiModelRefreshButtons()` + `autoRefreshAiModels()` al cargar y al abrir la pestaña de un proveedor |
| `css/styles.css` | Estilos de `.ia-msg.info`, `.ia-msg.warn`, `.ia-warn-btn`, `.ia-refresh-btn`, `.ia-models-count` |

### Correcciones

- `AI_NON_CHAT_RE`: se quitó `nemo-` del filtro, que colgaba también de `mistral-Nemo-Instruct-2407` (un modelo de chat válido de LLM7). Los NeMo de NVIDIA siguen fuera por `embed`/`parse`.
- `AI_MODEL_ERROR_RE` reconoce el mensaje real de LLM7 (`Model 'x' is currently unavailable.`), que antes caía en error genérico en vez de ofrecer el botón de refresco.

### Criterio: CORS medido en navegador real, no con curl

La app es una PWA estática sin backend, así que un proveedor solo sirve si el
navegador acepta su preflight. Se comprobó con Chromium (preflight `OPTIONS` +
petición real con `Origin`) y **el Service Worker se descartó como causa**:
registrando y desregistrando el SW el resultado fue idéntico.

### Descartados por CORS en llamada directa (el navegador rechaza el preflight)

| Proveedor | Endpoint | Preflight |
|-----------|----------|-----------|
| NVIDIA NIM | `integrate.api.nvidia.com/v1` | sin `access-control-allow-origin` → **resuelto con Worker** (ver más abajo) |
| Cerebras | `api.cerebras.ai/v1` | sin CORS |
| Chutes | `llm.chutes.ai/v1` | sin CORS |
| Z.ai (Zhipu) | `api.z.ai/api/paas/v4` | sin CORS |
| SambaNova | `api.sambanova.ai/v1` | `allow-origin: null` |
| Cloudflare Workers AI | `api.cloudflare.com/client/v4/.../ai/run` | sin CORS |
| Pollinations | `text.pollinations.ai/openai` | responde, pero Turnstile en el navegador |

### NVIDIA NIM: viable con proxy propio

Su gateway solo devuelve `Access-Control-Allow-Origin` para el origen
`https://build.nvidia.com`, así que la llamada directa desde la app es
imposible (comprobado con `OPTIONS` y en Chromium real). Como la app no tiene
backend, la solución es un Cloudflare Worker (`workers/nvidia-proxy.js`):

| Pieza | Dónde | Contenido |
|-------|-------|-----------|
| Worker | `workers/nvidia-proxy.js` | reenvía solo `/v1/chat/completions` y `/v1/models` con el secreto `NVIDIA_API_KEY`; el navegador nunca ve la clave |
| Config | `wrangler.toml` | nombre del Worker; `ALLOWED_ORIGIN` opcional para limitar qué orígenes lo usan |
| App | `AI_PROVIDERS.nvidia` | `viaProxy: true` + rutas relativas; la URL se guarda en `gasolineras_ai_nvidia_proxy` y se pide en Config → IA |

Despliegue: `wrangler secret put NVIDIA_API_KEY` y `wrangler deploy`. La clave
nunca se escribe en el repo. Catálogo verificado (82 modelos), 7 de chat
verificados: Nemotron 3 Ultra/Super/3.5 Lightning, `moonshotai/kimi-k3`,
`z-ai/glm-5.3`, `z-ai/glm-5.3-flash`, `openai/gpt-oss-20b`.

### Viable sin backend

| Proveedor | Endpoint | Clave | Notas |
|-----------|----------|-------|-------|
| **LLM7.io** (integrado) | `api.llm7.io/v1` | **opcional** | 64 modelos, sin signup |
| HuggingFace | `router.huggingface.co/v1` (`hf_`) | sí | $0.10/mes de crédito, 100k+ modelos OSS |
| SiliconFlow | `api.siliconflow.cn/v1` (`sk-`) | sí (requiere SMS) | Qwen / DeepSeek / GLM a $0 |

### LLM7.io: quirks descubiertos contra la API real

1. **La clave es opcional.** Sin ella se manda el literal `Bearer unused` y se
   accede en modo anónimo (500k tokens/24 h, 1 req/s, 10/min, 60/h). Con un
   token gratuito de `dash.llm7.io` el límite sube a 1M/día. Por eso es el
   único proveedor sin prefijo obligatorio en `AI_KEY_PREFIXES`.
2. **`GET /v1/models` solo admite `If-None-Match` y `Content-Type` en el
   preflight.** Si se manda `Authorization` el navegador responde `ERR_FAILED`.
   El catálogo es público, así que se pide sin cabecera (`listModelsNoAuth`) y la
   clave se reserva para el chat, cuyo `POST` sí admite `authorization`.
3. **Solo los modelos `tier: "turbo"`** son accesibles sin pagar: los `pro`
   (claude, gpt-5.5, kimi-k3...) devuelven 403. `/models` marca el tier, así que
   `parseModels()` filtra por él y el desplegable no se llena de 59 modelos
   rotos.
4. **`DeepSeek-V4-Flash-0731` figura como `turbo` pero devuelve 401** aunque la
   clave sea válida, así que está en la lista de ids excluidos.
5. **`GLM-5.3-Flash` y `minimax-m2.7` son *reasoning*:** con pocos tokens
   devuelven contenido vacío. Se piden `max_tokens: 1024` y, si aun así llega
   `reasoning_content` sin contenido, se avisa en vez de dejar el chat en blanco.

### Auto-refresh del catálogo

Los modelos gratuitos rotan con mucha frecuencia, así que el catálogo se
descarga en vez de depender solo de la lista fija:
- Caché en `localStorage` (`gasolineras_ai_models`) con TTL de 24 h. Con caché
  válida no se vuelve a pedir, y el botón 🔄 fuerza la descarga.
- El desplegable une catálogo remoto + lista fija, sin duplicar, y **conserva la
  selección**. Si el modelo elegido desaparece, se marca con "⚠️ no disponible"
  sin cambiar lo seleccionado.
- Si `/models` falla (500 o red caída) se avisa **sin romper el desplegable**:
  los errores de red, 401 y 429 no se confunden con "el modelo ya no existe"
  (ver `AI_MODEL_ERROR_RE`), porque un 429 no debe borrar la selección.

### Verificación

- Suite completa: **114 tests** (0 fallos), nueva sección 15 de Chat IA.
- E2E real contra `api.llm7.io` sin clave: catálogo de 4 modelos, caché reutilizada sin peticiones y respuesta correcta con datos de la provincia.

---

## [2026-09-26] — Chat IA: claves cifradas por proveedor + modelos resucitados

### Claves de API

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | `AI_KEY_PREFIXES` + `isAiKeyFormatValid()`: validación de prefijo **por proveedor** (`google`→`AIza`, `groq`→`gsk_`, `mistral`→`cMHt`, `openrouter`→`sk-or-v1-`) |
| `js/ai-chat.js` | `tryDecryptDefaultKeys()` ahora devuelve `{ keys, invalid }`; devuelve `null` solo si **ningún** descifrado es válido (= contraseña incorrecta) |
| `js/ai-chat.js` | `handleLoadDefaultKeys()` no persiste las claves con formato incorrecto y avisa: *"N clave(s) con formato incorrecto (…)"* |
| `js/ai-chat.js` | `updateAiStatus()` muestra `❌ Formato de clave incorrecto para <provider>` en el panel |
| `js/ai-chat.js` | `saveAiApiKeys()` ignora claves vacías (dejaban la UI creyendo que había claves cargadas) |
| `js/ai-chat.js` | Clave de Google re-cifrada: el blob anterior contenía un token OAuth (`AQ.…`) en vez de una API key `AIza…` |
| `js/ai-chat.js` | Clave de Groq re-cifrada (la anterior devolvía `401 invalid_api_key`) |

Motivo: la validación anterior era una lista global de prefijos (`['AIza','AQ.','gsk_','cMHt','sk-or-']`), así que una clave del proveedor equivocado pasaba el check como "contraseña correcta" y solo fallaba al enviar la petición, sin avisar.

### Modelos por proveedor (verificados contra las APIs)

| Proveedor | Antes | Ahora |
|-----------|-------|-------|
| Groq | `llama-3.3-70b-versatile` (404), `llama-4-scout`, `llama-3.1-8b`, `mixtral-8x7b`, `gemma2-9b` | `qwen/qwen3.8-27b` (default), `openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `allam-2-7b` |
| Mistral | `mistral-small-latest` (default), `mistral-large-latest` (*not available in your subscription tier*), `open-mistral-nemo` | `open-mistral-nemo` (default), `ministral-8b-latest`, `codestral-latest`, `mistral-small-latest`, `mistral-medium-latest` |
| OpenRouter | `nvidia/nemotron-3-ultra-550b-a55b` (**ya de pago**), `poolside/laguna-m.1` (**no existe**) | `nvidia/nemotron-3-ultra-550b-a55b:free` (default), `nvidia/nemotron-3-super-120b-a12b:free` |
| Google | `gemini-2.5-flash` (*no longer available to new users*), `gemini-2.0-flash`, `gemini-1.5-flash`, `gemini-1.5-pro` (404) | `gemini-3.8-flash` (default), `gemini-3.5-flash`, `gemini-3.5-flash-lite`, `gemini-3.7-flash` |

- `defaultModel` sincronizado con el primer `<option>` de cada `#iaModel<Provider>` en `index.html`
- `openai/gpt-oss-*` son modelos *reasoning*: pueden devolver `content` vacío al gastar el `max_tokens` en `reasoning`, por eso no son el default de Groq

### Documentación

| Archivo | Cambio |
|---------|--------|
| `AGENTS.md` | Sección "Validación de formato por proveedor" + modelos verificados + avisos de caducidad |
| `CHANGELOG.md` | Entrada de esta corrección |

### Diagnóstico: por qué fallaban los chats

Las cuatro claves fallaban, pero por **motivos distintos**. El cifrado (XOR + base64) nunca estuvo roto: la contraseña es correcta y 3 de 4 blobs descifraban bien. Los fallos eran de las **claves** y de los **modelos** configurados:

| Proveedor | Clave | Resultado real |
|-----------|-------|----------------|
| Groq | `gsk_…` (antigua) | `401 invalid_api_key` — revocada |
| Google | prefijo `AQ.` | `401 UNAUTHENTICATED` — era un token OAuth, no una API key `AIza…` |
| Mistral | prefijo `cMHt` | Válida, pero `429 Rate limit exceeded` intermitente |
| OpenRouter | prefijo `sk-or-v1-` | Correcta |

### Validación de formato por proveedor

- El check anterior usaba una lista **global** de prefijos (`['AIza','AQ.','gsk_','cMHt','sk-or-']`). La clave OAuth de Google empezaba por `AQ.`, así que pasaba como "contraseña correcta" y se guardaba: el error solo aparecía al enviar.
- Ahora `AI_KEY_PREFIXES` + `isAiKeyFormatValid()` validan **por proveedor**, `tryDecryptDefaultKeys()` devuelve `{ keys, invalid }` y `null` únicamente si ningún descifrado es válido (contraseña incorrecta).
- Las claves con formato incorrecto no se persisten, y el panel del proveedor avisa: `❌ Formato de clave incorrecto para google (debe empezar por AIza)`.
- `saveAiApiKeys()` ya no guarda claves vacías (dejaban la UI diciendo "claves cargadas" sin ninguna).

### Modelos: 11 de 15 estaban muertos

Verificados uno a uno contra las APIs (`/models` + llamada de chat real):

- **Google**: los 4 fallaban. `gemini-2.5-flash` → *"no longer available to new users"*; `gemini-2.0-flash`, `gemini-1.5-flash`, `gemini-1.5-pro` → 404. Ahora `gemini-3.8-flash` (default), `3.5-flash`, `3.5-flash-lite`, `3.7-flash`.
- **OpenRouter**: `poolside/laguna-m.1` no existe y `nemotron-3-ultra-550b-a55b` (sin sufijo) **ya cobra** (0.0000006/0.0000024). Ahora solo variantes `:free`.
- **Groq**: los 5 modelos de la lista no existen en la cuenta → 404. Ahora `qwen/qwen3.8-27b` (default) + `gpt-oss`.
- **Mistral**: `mistral-large-latest` → *"not available in your subscription tier"*. Default movido a `open-mistral-nemo`.
- `defaultModel` sincronizado con el primer `<option>` de cada desplegable en `index.html`.
- `openai/gpt-oss-*` son reasoning: devuelven `content` vacío al gastar el `max_tokens` en `reasoning`, por eso no van como default.

### Nota de entorno

`node_modules` estaba vacío (Playwright no resoluble) y el suite fallaba con `exit -1`. Resuelto con `npm install`. Si vuelve a aparecer un crash raro del suite, comprobar el puerto 8080 y que `npm install` esté al día.

### Verificación

- 66 tests (59 HTTP + 7 file://) en verde

---

## [2026-07-23] — Chat IA con contexto real de la app, cancelar y editar mensajes

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Contexto automático** (`getAiContext()`): provincia activa, nº de estaciones cargadas, Top 30 con `[IDEESS]`, precio, localidad y dirección, favoritos y origen de los datos (caché o API). Se inyecta como *system message* antes del primer mensaje del usuario |
| `js/ai-chat.js` | **Cancelar** con `AbortController`: el mensaje de carga ofrece un botón que aborta el `fetch` y desaparece al completar o fallar la petición |
| `js/ai-chat.js` | **Editar** (✎) en cada mensaje del usuario: recupera el texto en el input, elimina ese mensaje y todos los posteriores del DOM y del historial para corregir y reenviar |
| `js/ai-chat.js` | **Claves cifradas**: `handleLoadDefaultKeys()` descifra las claves por defecto con la contraseña de Config y las reparte entre los proveedores; los campos de cada panel guardan su clave en `localStorage` al instante |
| `js/ai-chat.js` | `gemini-studio` y `gemini-api` se unifican en un único proveedor **Google** (`google`); `chrome-nano` queda como proveedor nativo aparte |
| `index.html`, `css/styles.css` | Paneles de proveedor con selector de modelo, estado, caja de mensajes y botón de envío; estilos `.ia-*` |
| `sw.js` | `APP_VERSION` 10 → **11** |

### 🧪 Verificación

- `node check-syntax.mjs`: 14/14 ficheros OK
- Suite completa en verde (sin sección de IA todavía: la sección 15 llega con LLM7)

---

## [2026-07-22] — Pestaña IA con 6 proveedores, BUILD_TIME y ajustes de caché

| Cambio | Detalle |
|--------|---------|
| `js/ai-chat.js` | **Nuevo**. Chat de IA dentro de la app con pestañas por proveedor: Chrome Built-in AI (`chrome-nano`), Google Gemini Studio, Groq, Mistral, Gemini API y OpenRouter. Cada proveedor define endpoint, lista de modelos, `defaultModel` y su propio `send()` |
| `index.html`, `css/styles.css` | Nueva pestaña **IA** en `.bottom-tabs`, paneles `.ia-provider-tab`/`.ia-provider-panel`, selector de modelo, caja de mensajes y estilos |
| `js/controls.js`, `js/main.js` | Cambio de pestaña de proveedor y arranque del chat |
| `scripts/bump-version.mjs` | **Nuevo**: incrementa `APP_VERSION` (+1) en `sw.js` al preparar una release |
| `sw.js` | **`BUILD_TIME`** con formato `aaaammdd-hhmmss`: el handler `get-version` devuelve versión y fecha de compilación, y Config las muestra |
| `js/main.js`, `js/api.js`, `js/push-notifications.js` | Los logs de API y Push se persisten en `localStorage` (`gasolineras_api_log`, `gasolineras_push_log`) y se restauran al recargar la app |
| `js/main.js` | El TTL de caché (`#cacheTtl`) se puede cambiar desde Config y se aplica a las siguientes descargas de provincia |
| `css/styles.css` | Corrige la leyenda de precios en móvil |

### 🧪 Verificación

- Suite completa en verde (49 tests en esa etapa)
- `APP_VERSION` 7 → **9** entre la pestaña IA y `BUILD_TIME`

---

## [2026-07-22] — Search toggle con lupa + responsive compacto

| Cambio | Detalle |
|--------|---------|
| `index.html` | Añadido `#searchToggleBtn` (🔍) en grupo Mapa con separador `.filter-sep`; `.search-row` empieza oculto (`.hide`) |
| `css/styles.css` | Nuevo `.filter-sep` (línea vertical 1px); `.search-row.hide`; responsive: actions-group ya no fuerza fila completa (`flex: 0 1 auto`), min-width reducidos, padding/gaps más ajustados, leyenda precios más pequeña, rango medio oculto en ≤480px, separador oculto en ≤768px |
| `js/main.js` | Event listener `#searchToggleBtn` toggle search row; reset filtros también oculta search row y botón 🔍 |
| `docs/test/full_test.mjs` | Tests actualizados: click en 🔍 antes de verificar input visible |
| `docs/test/validate.mjs` | Ídem |
| `AGENTS.md` | Nueva sección "Search toggle (🔍)", actualizado orden toolbar, test count 63, reset filtros |

### Filtro de búsqueda con lupa (🔍)

- El input de texto (`#search`) ya no se muestra siempre en el toolbar
- Se añadió un botón 🔍 en el grupo de filtro Mapa, con un separador vertical (`<span class="filter-sep">`) entre el selector de tipo de mapa y la lupa
- Al hacer clic en 🔍 se muestra/oculta la fila de búsqueda, con auto-foco en el input
- La fila empieza oculta (clase `.hide`)
- Al resetear filtros (✕) también se oculta la búsqueda

### Responsive — mejor aprovechamiento del espacio

- **≤1024px**: El grupo de leyenda de precios ya no fuerza una fila completa (`flex: 1 0 100%` → `flex: 0 1 auto`), ahora se acopla al lado de otros grupos. Min-width de filtros reducido de 100px a 80px.
- **≤768px**: Min-width a 55px, padding/gaps mínimos, leyenda de precios más pequeña (`0.6rem`), separador vertical oculto.
- **≤480px**: Min-width a 40px, selects/inputs más angostos (`max-width: 65px`), se oculta el rango medio de la leyenda (solo可见 verde y rojo).

### Verificación

- 63 tests (56 HTTP + 7 file://), todos pasando.
- Tests de búsqueda actualizados: ahora hacen clic en 🔍 antes de verificar visibilidad del input.

---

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

### 🧪 Verificación

- Suite completa en verde, incluida la sección 14 de push

---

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

### 🧪 Verificación

- Suite completa en verde

---

## [2026-07-18] — Logs API/Push con tabs y registro detallado

### Registro de actividad (tabs API/Push)

| Cambio | Detalle |
|--------|---------|
| `index.html` | Tarjeta "Registro de llamadas API" reemplazada por "Registro de actividad" con tabs `.config-log-tab` (API/Push) |
| `css/styles.css` | Estilos `.config-log-tab`/`.config-log-panel` (mismo diseño que cache tabs) |
| `js/storage.js` | Nueva función `initLogTabs()` para manejar cambio entre tabs |
| `js/helpers.js` | Nueva función `formatLogTime()` — formato `dd/mm/yy hh:mm:ss` |

- Nueva tarjeta "Registro de actividad" en Config con tabs `.config-log-tab` (API/Push).
- `initLogTabs()` en `storage.js` maneja el cambio entre tabs.
- **API**: `API_LOG[]` en `api.js`, render en `#apiLogEntries`, máximo 30 entradas, botón de borrado.
- **Push**: `PUSH_LOG[]` en `push-notifications.js`, render en `#pushLogEntries`, máximo 30 entradas, botón de borrado.
- Timestamps con `formatLogTime()` (`dd/mm/yy hh:mm:ss`).

### Push Log — registro detallado de eventos

| Cambio | Detalle |
|--------|---------|
| `js/push-notifications.js` | Nuevo array `PUSH_LOG[]` + funciones `logPushEvent()`, `renderPushLog()`, `clearPushLog()` |
| `js/push-notifications.js` | Instrumentadas `requestNotificationPermission()`, `subscribeUserToPush()`, `unsubscribeUserFromPush()` con logs |
| `js/push-notifications.js` | Subscribe loguea endpoint completo + claves p256dh y auth |
| `js/main.js` | Log de: toggle 🔔 bajada/subida, toolbar, estado inicial, checkInterval, priceFallDays, PeriodicSync, setInterval, test notifications |
| `js/main.js` | SW message handler extiende para recibir `push-log` events |
| `sw.js` | Nueva función `sendPushLog(event, detail)` envía eventos al cliente via postMessage |
| `sw.js` | `checkPrices()` con log por estación: skip/alerta/motivo, texto exacto de notificación |
| `sw.js` | `periodicsync`, `trigger-price-check`, `push`, `notificationclick` con motivo y detalles |
| `js/api.js` | Timestamps cambiados a `formatLogTime()` |

### Push Log — registro detallado

- `logPushEvent()` / `renderPushLog()` / `clearPushLog()` en `push-notifications.js`.
- Instrumentadas todas las funciones push con logs.
- SW envía eventos al cliente via `postMessage({type:'push-log',...})` + `sendPushLog()` en `sw.js`.

### Verificación

| Archivo | Cambio |
|---------|--------|
| `docs/test/full_test.mjs` | 49 tests — sin regresiones |

---

## [2026-07-17] — Push SW-Based + Tests + Cleanup

### Cambios en Push Notifications (v2)

**Arquitectura**: Toda la lógica de chequeo ahora corre en el Service Worker, no en el cliente.

| Cambio | Detalle |
|--------|---------|
| `sw.js` | `checkPrices()` con fetch directo a API + comparación + notificación |
| `sw.js` | `importScripts('js/state.js', 'js/helpers.js', 'js/db.js')` |
| `sw.js` | Fix URL matching en `notificationclick` (`new URL(client.url).pathname`) |
| `sw.js` | Añadido handler `push` + handler `message` |
| `sw.js` | `clients.openWindow` usa scope del SW en vez de `/` hardcodeado |
| `js/db.js` | NUEVO: Funciones IndexedDB compartidas (cliente + SW) |
| `js/db.js` | Store `favorites` con `{ id, provinceName, provinceId, brand }` |
| `js/db.js` | Store `config` con configuración push |
| `js/helpers.js` | `comparePrices()` como función pura |
| `js/helpers.js` | Eliminado `checkFavoritePrices()` (movido a SW) |
| `js/controls.js` | `toggleFavorite()` escribe en IndexedDB |
| `js/push-notifications.js` | Eliminado timeout de 3s en `subscribeUserToPush()` |
| `js/push-notifications.js` | `unsubscribeUserFromPush()` desregistra `periodicSync` |
| `js/main.js` | `setInterval` fallback envía `postMessage` al SW |
| `js/main.js` | Push config sincronizada con IndexedDB (`setPushConfig()`) |
| `js/main.js` | Botón test envía `trigger-price-check` al SW |
| `js/main.js` | Eliminado listener `trigger-price-check` (lo maneja SW) |
| `js/storage.js` | Ahora usa `db.js` para IndexedDB (eliminados duplicados) |
| `js/storage.js` | Versión DB actualizada a v2 (nuevos stores) |
| `index.html` | Añadido `js/db.js` en orden de carga |

### Documentación

| Archivo | Cambio |
|---------|--------|
| `docs/PUSH_NOTIFICATIONS.md` | Reescrita: nueva arquitectura SW-based |
| `docs/PUSH_NOTIFICATIONS_QUICK_START.md` | Actualizada con nuevo flujo |
| `AGENTS.md` | Sección Push actualizada |

### Arquitectura

- Toda la lógica de chequeo de precios corre en el Service Worker.
- `checkPrices()` en `sw.js` con fetch directo a API + comparación + notificación.
- `db.js` compartido entre cliente y SW (IndexedDB stores: cache, favorites, config).
- `comparePrices()` como función pura en `helpers.js`.

### Suscripción

- Botón 🔔 en toolbar → `subscribeUserToPush()`.
- Periodic Background Sync (Android) con `setInterval` fallback (escritorio).
- Config push sincronizada a IndexedDB store `config` para acceso del SW.

### Notificaciones

- Click en notificación → URL matching corregido → abre app + detalle estación.

### Verificación

| Archivo | Cambio |
|---------|--------|
| `docs/test/TEST_PLAN.md` | Nueva sección 14 (10 tests push) |
| `docs/test/full_test.mjs` | Tests 14.1–14.10 implementados |

---

## [2026-07-11] — Code Review Fixes

### Bugs Corregidos

#### `checkFavoritePrices()` — `self.registration.showNotification()` en página
- **Síntoma**: TypeError al mostrar notificación porque `self.registration` solo existe en Service Worker
- **Solución**: Reemplazado por `navigator.serviceWorkerContainer.ready.then(r => r.showNotification(...))`

#### `checkFavoritePrices()` — Comparación incorrecta de precios
- **Síntoma**: Comparaba `oldestPrice` vs `latestPrice` (ambos del histórico) en vez de `currentPrice` vs `oldestPrice`
- **Solución**: Ahora compara el precio actual (de `STATE.data`) con el más antiguo del histórico

#### `checkFavoritePrices()` — Código muerto
- **Síntoma**: Variable `currentData` construida con fetch + parse HTML pero nunca usada
- **Solución**: Eliminado bloque de fetch/parse HTML redundante

#### `push-notifications.js` — `navigator.serviceWorker.controller` null
- **Síntoma**: TypeError si el SW no ha activado aún
- **Solución**: Añadido null check antes de acceder a `pushManager`

### Push Notifications (v1 inicial)

- Web Push API con Periodic Background Sync.
- Config: intervalo 1-24h, umbral caída 0-90 días.
- Archivos: `js/push-notifications.js`, `docs/PUSH_NOTIFICATIONS.md`.

---

## [2026-07-11] — Push Notifications & Bug Fixes

### ✅ Implementado

#### Push Notifications (Nuevo)
- **Web Push API** con Periodic Background Sync para Android
- **Configuración flexible**:
  - Intervalo de chequeo: 1-24 horas (default 8)
  - Umbral de caída de precio: 0-90 días (default 3)
  - Habilitar/deshabilitar desde UI (Config tab)

#### Archivos Nuevos
- `js/push-notifications.js` - Gestión suscripción Web Push
- `docs/PUSH_NOTIFICATIONS.md` - Documentación técnica completa
- `.env` / `.env.example` - VAPID keys

#### Modificaciones

**`js/state.js`**:
```javascript
pushNotificationsEnabled: false
checkInterval: 8          // horas
priceFallDays: 3          // días
```

**`sw.js`**:
- Event `periodicsync` con tag 'check-favorite-prices'
- Event `notificationclick` para abrir app al click

**`js/main.js`**:
- Restauración de estado push notifications
- Event listeners para botón 🔔 y inputs de config
- `registerPeriodicSync()` para registrar background sync
- `updatePushNotifStatus()` para actualizar UI
- ⚠️ **FIX CRÍTICO**: Cerrado evento `DOMContentLoaded` con `});`

**`js/helpers.js`**:
- Función `checkFavoritePrices()` - chequea precios favoritos vs histórico

**`index.html`**:
- Botón 🔔 en toolbar
- Config card con toggle + inputs + status indicator

**`js/storage.js`**:
- Persistencia de checkInterval, priceFallDays, pushNotificationsEnabled

**`AGENTS.md`**:
- Documentación arquitectura push notifications
- Debugging guide
- Tabla de archivos actualizada

### 🐛 Bugs Corregidos

#### DOMContentLoaded Event Not Closing
- **Síntoma**: Página no cargaba, error JavaScript durante carga
- **Causa**: Faltaba cerrar el evento `DOMContentLoaded` en `main.js` con `});`
- **Solución**: Agregado cierre correcto
- **Impacto**: Crítico - bloqueaba carga de toda la app

### 📋 Verificación

```powershell
# Tests
node docs/test/full_test.mjs

# Validación manual
# 1. Abrir index.html en el navegador (o servirlo con un servidor local)
# 2. Verificar carga sin errores
# 3. Click 🔔 en toolbar
# 4. Verificar subscription en localStorage (DevTools)
# 5. Modificar checkInterval/priceFallDays
# 6. DevTools → Application → Service Workers → Periodic Sync → Dispatch
```

### 📚 Documentación

Ver:
- [docs/PUSH_NOTIFICATIONS.md](./PUSH_NOTIFICATIONS.md) - Arquitectura técnica
- [AGENTS.md](../AGENTS.md) - Push Notifications section
- Inline comments en `js/push-notifications.js`

### ⏭️ Próximos Pasos

1. ✅ Testing full ciclo en Android device (requiere HTTPS + PWA real)
2. ✅ Validar Notification Permission flow
3. ✅ Testing Periodic Background Sync real (8+ horas)
4. ✅ Optimization: cache histórico para reducir fetches

### 🔐 VAPID Keys

- **Clave pública**: es la única que necesita el navegador para suscribirse y está
  hardcodeada en `js/push-notifications.js` (no es un secreto).
- **Clave privada**: se generó con `web-push` para un posible backend, pero **la app
  no tiene backend y no la usa**. No se guarda en el repositorio: si algún día hace
  falta, se genera de nuevo y se almacena como secreto del entorno, nunca en el
  código ni en la documentación.

---

## [2026-07-10] — Histórico en los tooltips, log de API y filtros reordenados

| Cambio | Detalle |
|--------|---------|
| `js/chart-engine.js` | **Nuevo**. Gráfica del histórico de precios en el panel de detalle (Canvas 2D, sin librerías) |
| `js/map.js` | El popup del mapa incorpora la gráfica del histórico y el tooltip muestra la evolución de la estación |
| `js/table.js`, `js/controls.js`, `index.html`, `css/styles.css` | El panel de detalle carga el histórico al abrir la ficha; la toolbar reorganiza sus grupos de filtros |
| `js/api.js`, `js/storage.js` | **Log de llamadas a la API** visible en Config, con hora, duración y estado |
| `docs/API.md`, `docs/test/*` | La documentación y la suite se mueven a `docs/`; se retiran los prototipos de layout de `propuestas/` |
| `js/state.js` | El combustible seleccionado entra en el estado compartido |

### 🧪 Verificación

- Suite completa en verde (la sección de histórico se amplía en las siguientes releases)

---

## [2026-07-07] — Histórico de precios por fecha y fechas `dd-mm-aaaa` correctas

| Cambio | Detalle |
|--------|---------|
| `js/api.js` | **Nuevo** `fetchProvinceHistory()`: obtiene el listado de una provincia para una fecha concreta y lo cachea en IndexedDB |
| `js/api.js` | `formatDateDDMMYYYY()` y `sortHistoryDates()`: el Ministerio publica `dd-mm-aaaa` y un `sort()` de texto desordenaba la serie |
| `js/api.js` | Se **excluye el día actual** del histórico (la API publica con retraso) y los errores se capturan con aviso en vez de romper la gráfica |
| `js/chart-engine.js`, `js/table.js`, `js/map.js` | La gráfica del panel y la del popup usan la serie ordenada y muestran el tooltip con fecha y precio |
| `test/full_test.mjs`, `test/TEST_PLAN.md` | Tests del histórico y del formato de fechas |

### 🧪 Verificación

- Suite completa en verde

---

## [2026-07-05] — Propuesta D: toolbar, pestañas inferiores, persistencia y primera suite de tests

| Cambio | Detalle |
|--------|---------|
| `index.html`, `css/styles.css`, `js/controls.js` | Se adopta la **Propuesta D**: toolbar de filtros arriba y `.bottom-tabs` (Mapa / Tabla / Ambos / Config) abajo. Se corrige el mismatch de clases CSS de las pestañas |
| `js/storage.js`, `js/api.js` | **Persistencia de filtros por provincia** en `localStorage` (`gasolineras_prov_filters_<provincia>`) |
| `js/main.js` | `loadState()` restaura `selectedProv` **antes** de `setActiveTab()`: el microtask de `saveState()` borraba la provincia tras F5 |
| `js/main.js`, `js/state.js` | Se persisten `selectedFuel`, `selectedLoc`, la posición GPS y `maxDistance` entre sesiones |
| `js/controls.js`, `js/map.js`, `js/table.js` | **Favoritos**: estrella en el tooltip del mapa, `data-id` en la tabla y estilos globales |
| `index.html`, `css/styles.css` | Se quita la cabecera del toolbar y el código/CSS de `resultCount` |
| `test/full_test.mjs`, `test/TEST_PLAN.md`, `test/server.js`, `test/validate.mjs` | **Primera suite completa**: servidor HTTP inline, Playwright headless y tests de UI, persistencia, tabs y favoritos |
| `AGENTS.md` | **Nuevo**. Convenios del proyecto, workflow y reglas de persistencia |

### 🧪 Verificación

- Suite completa en verde (base de la que salen las 238 actuales)
- Test específico de persistencia F5: provincia seleccionada → recarga → sigue seleccionada

---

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

---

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

