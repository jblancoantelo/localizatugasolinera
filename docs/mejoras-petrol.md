# Mejoras realizadas — Precios Gasolina España

## 2026-12-08 — Config: la IA en una sola tarjeta con pestañas

### Por qué hacía falta
- Las claves, la visibilidad de proveedores y los prompts rápidos ocupaban tres
  tarjetas seguidas de Config: la lista crecía y para pasar de una a otra había
  que abrir y cerrar bloques.

### Qué se hizo
- Las tres se unifican en una tarjeta **🤖 IA** con pestañas **Claves API**,
  **Pestañas** y **Prompts**, con el mismo diseño que los tabs de
  **Caché de datos** (y `initIaConfigTabs()` para el cambio).
- No se toca ningún id ni la lógica de claves, proveedores o prompts: solo
  cambia dónde viven en el DOM.

## 2026-12-08 — El popup del mapa no se abre a escondidas

### Por qué hacía falta
- Pulsar una fila de la tabla abría el popup del marcador aunque el mapa
  estuviera oculto. Leaflet medía el contenido a 0 y, al cambiar a Mapa, el
  fondo blanco aparecía recortando las letras.

### Qué se hizo
- `mapTabActive()` evita abrir popups con el mapa oculto (click de fila y
  reconstrucción de marcadores).
- Al pasar de la tabla al mapa se conserva la estación elegida y el popup se
  abre después de `invalidateSize()`, con su tamaño real.

## 2026-12-08 — La gráfica del popup del mapa no se queda cortada

### Por qué hacía falta
- El histórico del popup se pide de forma asíncrona. Si terminaba de cargar con
  el popup cerrado, el mapa oculto (otra pestaña) o el tab de Histórico inactivo,
  el canvas medía 0 y se dibujaba con el tamaño de respaldo: al volver al mapa la
  gráfica aparecía cortada o descuadrada.

### Qué se hizo
- La serie se guarda siempre en el canvas y solo se dibuja cuando tiene layout.
- `redrawPopupCharts()` repinta con el tamaño real al volver a la vista de mapa
  (tras `invalidateSize()`), al reabrir el popup, al pulsar el tab Histórico ya
  cargado y al redimensionar la ventana.

## 2026-12-08 — Configuración plegable e histórico agrupado por provincia

### Por qué hacía falta
- La pestaña Config acumula nueve tarjetas. Para llegar a «Actualización de la
  app» o a «Pestañas de IA» había que bajar por todas, y con la caché cargada de
  histórico el recorrido se hacía muy largo.
- En la tarjeta de caché, el histórico se pintaba como una lista continua de
  fechas: no se veía con claridad a qué provincia pertenecía cada grupo ni dónde
  terminaba.

### Qué se hizo
- Todas las tarjetas de Config son **colapsables**: la cabecera (`<h3>`) abre y
  cierra su bloque y un chevrón indica el estado. Arrancan plegadas y la barra
  superior trae un botón para **abrir o cerrar todas** a la vez.
- Cada provincia del histórico es ahora una **tarjeta propia** (borde, fondo,
  cabecera tintada) con su lista de fechas dentro, separada de las demás.

## 2026-12-08 — Toolbar más legible y desplegable de marcas siempre visible

### Por qué hacía falta
- El botón 🔄 (actualizar datos) heredaba el tamaño de fuente de los botones
  con texto y quedaba más pequeño que la lupa 🔍, que es el otro botón de solo
  icono de ese grupo.
- El desplegable de **Marca** es uno de los últimos grupos del toolbar y su
  panel mide 260px como mínimo. En ventanas estrechas se abría hacia la derecha
  desde el botón y se salía de la ventana: las últimas marcas de la lista no se
  podían ver.

### Qué se hizo
- `#searchToggleBtn` y `#refreshBtn` comparten tamaño (0.85 rem en escritorio,
  0.95 rem en móvil) en una sola regla, para que no vuelvan a desincronizarse.
- El panel de marcas se mide al abrirlo (`offsetWidth`) y, si `left + ancho`
  supera la ventana (margen de 4px), se **alinea por el borde derecho** del
  botón en vez de por el izquierdo. Sigue abriéndose hacia la derecha cuando hay
  sitio.

## 2026-12-06 — Histórico fiable y caché transparente

### Por qué hacía falta
Cuando el Ministerio devuelve `503` o una lista vacía, la app se quedaba con la
sensación de que "no hay datos" para siempre. Pasaba por tres motivos:

- Una respuesta `200` con `ListaEESSPrecio: []` se guardaba en IndexedDB como si
  fuera un precio y, al ser un array vacío, seguía siendo *truthy*: nunca se
  volvía a pedir.
- Los `404/503` se ignoraban con un `if (r.ok)` sin `else`, así que una API caída
  se mostraba igual que "aún no hay publicación", con el mensaje engañoso de
  «insuficientes datos históricos».
- Una descarga parcial se guardaba en memoria como si estuviera completa.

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

### Tests
- 15 tests nuevos (sección 19): inmutabilidad, fechas no repetidas, `200` vacío,
  `503`, estadísticas, 🔄, purga en el límite, ficha de caché, borrado por fecha,
  claves enmascaradas y aviso rojo.
- La suite incorpora un fixture local que solo se usa si la API real falla
  (503/CORS) y avisa por consola; con la API sana se siguen usando datos reales.

## 2026-11-14 — Comparar el coste real de repostar en tus favoritas

### Por qué hacía falta
Saber que una gasolinera está a 1,455 €/L y otra a 1,475 €/L no responde a la
pregunta que uno se hace antes de repostar: **cuánto me cuesta llenar el
depósito**. Había que abrir el detalle de cada estación y multiplicar a mano.
El comparador pone ese número en una sola vista, con el combustible que ya
tienes filtrado.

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

### Lo que se evitó a propósito
No se reutiliza el panel de detalle para el comparador: es una comparación
**entre** estaciones, no la ficha de una, y necesita su propio espacio con los
controles de litros y número de favoritas. Tampoco se comparan todas las
gasolineras de la provincia: el objetivo es decidir entre las que ya te
interesan, y así el cálculo no depende de tener una provincia cargada.

### Tests
- 223 tests (216 HTTP + 7 file://) en verde, 7 nuevos en el Comparador: botón,
  aviso sin favoritas, orden y extremos con datos sembrados, litros ×2,
  persistencia del litraje, contador 5→2→3, combustible del filtro y cierre.

## 2026-11-08 — El TTL de caché se recuerda entre sesiones

### Por qué hacía falta
En Config → Caché de datos se puede elegir cuántas horas vale la caché de una
provincia, pero el valor solo vivía en el input del HTML (`value="12"`) y en el
`push_config` de IndexedDB. Al reabrir la app el input volvía a 12 y el
`setPushConfig()` del arranque **sobrescribía con 12** el valor que el usuario
había puesto. Es decir: el ajuste no solo se perdía en pantalla, también se
destruía en la base de datos del Service Worker.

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

### Tests
- 216 tests (209 HTTP + 7 file://) en verde, 2 nuevos en Persistencia: guardado
  de `cacheTtl` en `gasolineras_state` y supervivencia tras F5 en input, estado
  e IndexedDB.

## 2026-10-31 — La marca en la OEPM: el nombre también hay que protegerlo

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

## 2026-10-30 — Licencia AGPLv3 y CLA para poder vender el proyecto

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

## 2026-10-17 — Seis prototipos de rediseño para decidir la próxima UI

### Por qué hacía falta

La app actual funciona bien pero su interfaz es heredera de un diseño de tabla +
mapa pensado para escritorio: en móvil hay que alternar entre pestañas, el
histórico se abre en un modal y el espacio del mapa queda muy competido. Antes
de tocar la app real hicieron falta **prototipos que se puedan ver y tocar** con
datos fake, para decidir con evidencia en qué dirección va la interfaz.

### Qué es exactamente

Una carpeta nueva `prototipos_opencode_mimov2.6flashfree/`, **fuera del alcance de la app real** (no
carga `js/`, ni `sw.js`, ni la API del Ministerio): páginas estáticas que abren
con doble clic y navegan con 14 estaciones falsas deterministas. Seis conceptos
que se pueden mezclar, no seis apps:

| Concepto | Idea central | Lo que aporta al UX |
|----------|--------------|---------------------|
| **c1-flow** | Mobile-first con tarjetas | Un flujo vertical único con bottom nav y bottom sheet con snaps (peek/half/full). En escritorio despliega 3 paneles (rail + lista + mapa) |
| **c2-atlas** | Mapa-héroe tipo Uber | El mapa ocupa la pantalla entero y la hoja inferior sube a 3 alturas. Mínima fricción para "dónde hay cerca" |
| **c3-nocturne** | Tema oscuro | Alto contraste para conducir de noche, targets XXL y acentos cálidos. Sirve como tema, no como app |
| **c4-radar** | Comparador | KPIs, recomendación "¿repostar hoy?", ranking con barras relativas, ahorro por tanque y comparador multi-estación con gráfica |
| **c5-cockpit** | Escritorio-primero | 3 columnas (filtros · mapa · detalle) + IA lateral. La contraparte para quien usa la app en el portátil |
| **c6-gesture** | Experimental | Swipe horizontal entre vistas, tarjetas apiladas y pull-to-refresh. Para medir los límites de los gestos |

### Bugs de diseño que salieron al revisar las capturas

El smoke-test automatizado no ve lo que "se ve mal", así que la revisión a ojo
de las capturas fue lo que encontró estos problemas, todos corregidos:

- **C5 no disponía las columnas en fila**: `.ck` era `flex-direction: column` y
  nunca cambiaba a `row` en escritorio, así que rail, centro y detalle se
  apilaban verticalmente y el mapa central quedaba sin altura. Añadido
  `flex-direction: row` en el `@media ≥900px` y `.ck-map > .mf-wrap` con
  `position: absolute; inset: 0` para no depender de la cadena de alturas
- **C6 recortaba los chips de combustible**: `.gs-chips` colapsaba a 12 px y
  `.gs-track` (sus páginas) quedaba por encima y los tapaba. El doble
  `#gsChips` que había en el HTML también hacía que el JS poblara el contenedor
  equivocado. Fijado `flex: 0 0 auto` + `z-index: 21` y eliminado el duplicado
- **C1 en escritorio** mostraba el atajo `.map-fab` (redundante con la nav
  inferior + rail) y la etiqueta "más barata" se partía a dos líneas: oculto el
  fab y `white-space: nowrap` en el chip
- La **galería** tapaba la nav inferior de las previsualizaciones con la
  etiqueta "previsualización viva": movida al borde superior

### Verificación

- `node prototipos_opencode_mimov2.6flashfree/_test-prototipos.mjs`: los 6 conceptos + galería cargan
  **sin `console.error` ni `pageerror`** en móvil (390×844) y escritorio
  (1400×900), con capturas en `prototipos_opencode_mimov2.6flashfree/_shots/`
- `node prototipos_opencode_mimov2.6flashfree/_test-interaccion.mjs`: smoke-test de interacción con
  Playwright — el bottom sheet abre, el filtro por combustible re-pinta, el
  comparador despliega y el swipe cambia de vista, todo sin errores JS
- Ambos scripts viven junto a los prototipos y **no forman parte de la suite**
  `full_test.mjs`, que sigue intacta en 208 tests

### Siguiente paso

Elegir de qué conceptos se combinan piezas para la nueva UI real y sólo entonces
tocar `index.html`, `css/styles.css` y `js/`.

## 2026-10-11 — Móvil apaisado, 5 columnas en vertical y PWA que se actualiza sola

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

### Tests
- 208 tests (201 HTTP + 7 file://) en verde, sin nuevos: son cambios de CSS, manifest y
  registro del SW que ya cubren los tests de build y de carga existentes.

---

## 2026-10-11 — Las gráficas históricas llegan hasta el día actual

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

### Tests
- 208 tests (201 HTTP + 7 file://) en verde; el dato de hoy entra solo porque el punto se
  añade en la fuente compartida, sin duplicar lógica por vista.

---

## 2026-10-08 — Mapa: 10 vistas, respaldo de proveedor, orden A-Z y clave CARTO

### Por qué hacía falta
La vista Calle se quedaba **en gris** cuando el host de CARTO no devolvía tiles: no había
ningún respaldo, así que un bloqueo o caída dejaba la vista inutilizable. Y con las URLs
de CARTO **sin `?key=`** el problema era peor: su raster devuelve un tile de marca de
agua con status **200** (ETag `wm-`) que no dispara `tileerror`, así que un respaldo por
errores no habría llegado a actuar.

### Cada vista se defiende sola
- `TILE_CONFIGS` agrupa **varios proveedores por vista** (`urls`): tras 4 tiles fallidos
  sin ninguno cargado se pasa al siguiente (Calle→CARTO→Esri Street→OSM, Oscuro→CARTO
  Dark→Esri Dark Gray, Satélite→dos hosts de Esri, Topo→Esri→OpenTopoMap→OSM…).
- `TILE_URL_PREFERRED` recuerda el proveedor que funcionó, así no se reintenta el host
  caído cada vez que se cambia de vista.
- Se añaden **Hybrid** (satélite + etiquetas), **Humanitario** (HOT), **Oscuro**,
  **Topográfico**, **NatGeo** y **Relieve**: 10 vistas en total.
- **CARTO key**: las vistas Calle y Oscuro añaden `?key=` (clave gratuita de
  `carto.com/basemaps/apikey`, 5M tiles/mes) — sin ella el respaldo por `tileerror` no
  saltaría.
- **NatGeo** baja a `maxNativeZoom: 12` (solo tiene datos reales hasta z12): antes
  pintaba un lienzo vacío en zoom alto.
- El satélite deja de ser la primera opción pero sigue siendo la **por defecto**
  (`selected` en el `<option>` y `selectedTile: 'satellite'` en `state.js`); el orden es
  A-Z, y "Sat. nombres" pasa a **"Satélite con nombres"** para que se entienda. El combo
  crece a 145px (125 en móvil).

### Tests
- 208 tests (201 HTTP + 7 file://) en verde, 7 nuevos en la sección Mapa: catálogo
  completo, satélite por defecto aunque no sea la primera opción, etiquetas A-Z, respaldo
  al fallar el proveedor (se dispara `tileerror` y el mapa cambia de URL), todas las
  vistas se aplican al elegirlas y la clave en las URLs de CARTO.

---

## 2026-10-08 — El chat IA recuerda la conversación y puedes borrarla por pestaña

### Por qué hacía falta
Los mensajes vivían **solo en el DOM**: al recargar (F5) cada pestaña volvía a su mensaje de bienvenida y la conversación entera se perdía. Y como las 8 pestañas comparten pantalla, tampoco había ninguna forma de limpiar el chat de un proveedor concreto sin esperar a que se fuera.

### Una clave de localStorage por pestaña
- `AI_CHAT_HISTORY_PREFIX = 'gasolineras_ai_chat_'` → `gasolineras_ai_chat_llm7`, `gasolineras_ai_chat_general`, … Cada clave guarda `[{ role, content }]` con el **Markdown original** de `data-raw`, hasta `AI_CHAT_HISTORY_MAX = 100` mensajes. Una clave por proveedor = se puede borrar una sin tocar las demás, y las 8 aparecen solas en Config → Caché → `localStorage` con su ✕.
- `persistAiChat(provider)` vuelca el DOM leyendo **solo** `.ia-msg.user` y `.ia-msg.assistant`: los errores, los avisos, el "Pensando..." y el `.empty` de bienvenida no se guardan, porque se recargarían solos al abrir la app.
- Se llama donde el historial cambia de verdad: `handleAiSend()` tras el mensaje del usuario (así una pregunta sobrevive a un fallo o a un Cancelar) y tras la respuesta, `handleAiGeneralSend()`/`generalAsk()` con la clave `general`, y `editAiMessage()` (que borra ese mensaje y todos los posteriores).
- `restoreAiChatHistory()` se llama en `initAiChat()` **antes** del chequeo `children.length === 0`: si no, se crearía el mensaje de bienvenida encima. Reconstruye con `addAiMessage()`, así que repite `data-raw`, el Markdown renderizado y el botón ✎, sin lógica de pintado duplicada.
- Botón 🗑 (`.ia-clear-btn` + `data-iaclear="<proveedor>"`) en la fila `.ia-config` de **los 8 paneles**, enganchado una sola vez en `initAiChat()`; `clearAiChatHistory()` borra su clave, vacía el contenedor y repone el `.empty`.

### Tests
- 201 tests (194 HTTP + 7 file://) en verde, 4 nuevos: guardado por clave aislada (no toca la de otro proveedor), que un error no se cuela en el historial, reconstrucción del chat desde `localStorage` (Markdown + ✎) y que el 🗑 borra solo su clave dejando la de los demás.
- Limpieza en `testAiChat()` por prefijo (`gasolineras_ai_chat_`), igual que ya se hacía con `AI_LAST_MODEL_KEY`, porque los tests maquillan el DOM directamente con `msgs.innerHTML = …`.

---

## 2026-10-04 — NVIDIA deja de fallar con un NetworkError y te dice qué URL poner

### Por qué hacía falta
`AI_PROXY_NVIDIA_DEFAULT = 'https://petrol-nvidia-proxy.workers.dev'` **no puede existir**: Cloudflare publica cada Worker como `<worker>.<subdominio-de-la-cuenta>.workers.dev`, así que el valor de ejemplo solo tiene tres etiquetas y su host nunca resuelve. El chat de NVIDIA moría siempre con *"NetworkError when attempting to fetch resource"* y el mensaje de ayuda devolvía un placeholder literal (`https://petrol-nvidia-proxy..workers.dev`, el `<tu-subdominio>` vacío), que no sirve de nada si no tienes cuenta de Cloudflare — y sin cuenta no hay despliegue posible.

### `aiProxyUrlIssue()` — validar antes de hacer fetch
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

### Tests
- 174 tests (167 HTTP + 7 file://) en verde, 11 nuevos: detección de cada motivo de URL inválida (incluido el caso de Chromium que percent-codifica espacios), NVIDIA no listo + 0 fetch con el valor de ejemplo, errores del chat y del catálogo con el motivo en vez de `NetworkError`, `🔎 Probar` sin red para ejemplo/placeholder, estado y color del campo de Config.

---

## 2026-10-04 — Un solo motor de gráficas, un solo histórico y precaché que se autogenera

### Por qué hacía falta
El histórico de precios estaba implementado **tres veces**: en `api.js` para la página, en `sw.js` para el chequeo de push y con otro comparador de fechas dentro del chat de IA. Las dos gráficas (detalle y popup del mapa) tenían el mismo código de canvas duplicado, incluido el tooltip. Y el precaché del Service Worker estaba escrito a mano, así que se desincronizó por dos veces.

### `js/history.js` — fuente única del histórico
- Descarga, caché y serie por estación en un solo fichero, importado por el SW con `importScripts`, lo que **prohíbe** que el cliente y el SW vuelvan a divergir.
- `sortHistoryDates()` sustituye a los dos comparadores que había: el del SW usaba `new Date(ya, …)` sin el unary `+`, así que ordenaba mal los años de dos cifras y el histórico de push comparaba precios de fechas desordenadas.
- `historyRequest()` delega en `apiFetch()` cuando existe (la descarga queda en el log de la API) y cae a un `fetch` simple en el SW, que no tiene esa función.
- Se borran ≈90 líneas del SW y ≈100 de `api.js`. `fetchProvinceHistory()` se queda en `api.js` porque solo sabe resolver el nombre de la provincia a su id.

### `js/chart-core.js` — un solo motor de gráficas
- Primitivas compartidas por `chart-engine.js` (detalle) y `map.js` (popup): `chartSetupCanvas()`, `chartScale()`, `chartAxes()`, `chartMinMax()`, `chartIndices()` y `drawTooltip()`.
- `chartSetupCanvas()` además **cae a los atributos `width`/`height`** cuando el canvas todavía no tiene layout (pestaña oculta): antes la gráfica medía 0 y no se veía hasta cambiar de tab.
- `chartIndices()` decide qué fechas llevan etiqueta, así las etiquetas no se solapan ni en 60 días ni en el popup de 7.
- El tooltip era una copia literal de 40 líneas en `map.js`: ahora es `drawTooltip()`.

### `createRingLog()` — los dos logs con la misma estructura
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

### Tests
- 163 tests (156 HTTP + 7 file://) en verde, 10 nuevos: 7 de ring logs (recorte, copia, `load()`, orden de render, persistencia y restauración) y 3 de build (cobertura de `ASSETS`, precaché de lo que importa el SW y formato de `APP_VERSION`/`BUILD_TIME`).
- `node check-syntax.mjs` valida 19 ficheros, incluidos los dos scripts y los `<script>` inline del HTML.
- `docs/test/TEST_PLAN.md` actualizado a 163 tests y con las secciones 16 (ring logs) y 17 (build). `docs/test/validate.mjs` queda **marcado como legado**: usaba los `data-tab` en camelCase (`tabMap`) y habría dado falsos fallos; la suite que se mantiene es `docs/test/full_test.mjs`.
- `docs/API.md` corregido: el histórico va en la ruta con **`dd-mm-aaaa`**, no con barras (comprobado contra la API real: `FiltroProvincia/28-09-2026/28` responde 200 y `FiltroProvincia/28/09/2026/28` responde 404).

---

## 2026-09-27 — La app te dice si la URL del proxy de NVIDIA es la buena

### Por qué hacía falta
La URL por defecto (`https://petrol-nvidia-proxy.workers.dev`) casi nunca es la buena: Cloudflare da a cada cuenta su propio subdominio de `workers.dev`, así que lo que imprime `wrangler deploy` es `https://petrol-nvidia-proxy.<tu-subdominio>.workers.dev`. Con la URL equivocada el chat moría con un seco "Failed to fetch" y el catálogo no cargaba, sin decir qué mirar.

### 🔎 Botón "Probar" en Config → IA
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

### Tests
- 152 tests (145 HTTP + 7 file://) en verde. Nuevos: las 5 clasificaciones del diagnóstico, que exista el botón y su cuadro de estado, y que tanto el chat como el catálogo devuelvan un error descriptivo en vez de "Failed to fetch".

---

## 2026-09-27 — El histórico de la IA usa los mismos rangos y datos que el modal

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

### Tests
- 147 tests (140 HTTP + 7 file://) en verde. Nuevos: parsing de rangos ("60 días", "21 jornadas", "6 semanas", "3 meses", "1 año", recorte a 7–180), coincidencia de `HISTORY_DAYS_OPTIONS` con los combos del modal y del popup, rango pedido llegando al contexto, recorte sin peticiones nuevas, combustible del modal y orden correcto de fechas.

---

## 2026-09-27 — NVIDIA NIM vía Cloudflare Worker + histórico detallado en el chat IA

### NVIDIA con proxy propio
- `workers/nvidia-proxy.js` (nuevo): solo reenvía `POST /v1/chat/completions` y `GET /v1/models`, responde al preflight con 204 y propaga los errores de NVIDIA (401/404/429) para que la app distinga cuota de modelo retirado. La clave viaja como secreto `NVIDIA_API_KEY`; el navegador no la ve.
- `workers/wrangler.toml` (nuevo): nombre del Worker y `ALLOWED_ORIGIN` opcional (sin él responde `*`, necesario si la app se abre desde `file://`, `localhost` o cualquier hosting).
- `AI_PROVIDERS.nvidia`: `viaProxy: true` con rutas **relativas** (`/v1/chat/completions`, `/v1/models`) resueltas por `aiProviderUrl()` contra la URL guardada en `gasolineras_ai_nvidia_proxy`.
- `isAiProviderReady('nvidia')` depende de la URL, no de una clave: sin proxy el chat avisa y `refreshAiModels()` no llama a nada.
- Config → IA: campo `iaProxyNvidia`; al cambiarlo se normaliza (`https://` añadido, barra final quitada) y se invalida el catálogo cacheado.
- 7 modelos de chat verificados: Nemotron 3 Ultra 550B (default), Nemotron 3 Super, Nemotron 3.5 Lightning, `moonshotai/kimi-k3`, `z-ai/glm-5.3`, `z-ai/glm-5.3-flash`, `openai/gpt-oss-20b`. `max_tokens: 2048` porque varios son *reasoning*.

### El modelo ya puede consultar el histórico de las gasolineras
- `wantsStationHistory()` decide si se descarga el histórico: `true` si la pregunta usa palabras clave (`AI_HISTORY_WORDS`: historial, evolución, tendencia, antes, subida, mínimo, gráfica, cuándo…) **o** si nombra la marca de alguna estación cargada. Con `false` no se lanza ninguna petición.
- `buildAiHistoryLines()` genera la sección `=== HISTÓRICO DE PRECIOS` con:
  - periodo real disponible y el aviso de que un día sin precio no significa precio constante,
  - **provincia**: media/mín/máx/nº de estaciones y la más barata de las últimas 10 jornadas, tendencia en €/L y % y el mínimo histórico provincial,
  - **por gasolinera** (máx. 12, empezando por las nombradas en la pregunta, luego favoritos y las más baratas): `[IDEESS] marca | localidad | dirección`, serie de hasta 10 precios con fecha y resumen con precio actual, mín/máx con su fecha, media, variación en €/L y % y nº de días con precio,
  - **mayores subidas y bajadas** del periodo con `📈`/`📉`.
- `AI_CONTEXT_INSTRUCTION` y el `Top 30` incluyen ahora el `IDEESS`, para que la IA pueda citar la estación concreta.
- `fmtEur()` formatea a 3 decimales con coma (precios y porcentajes).

### Tests
- 139 tests (132 HTTP + 7 file://) en verde. Nuevos: proxy de NVIDIA (normalización de URL, ausencia de clave en el navegador, envío y catálogo vía proxy, 404 propagado, invalidación al cambiar la URL) y contexto histórico (serie con fecha, mín/máx/media/variación, favoritos incluidos, subidas y bajadas, y que sin palabras clave no se pida histórico).

---

## 2026-09-27 — Chat IA: LLM7.io integrado + auto-refresh del catálogo de modelos

### Criterio: CORS medido en navegador real, no con `curl`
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

---

## 2026-09-26 — Chat IA: claves por proveedor + modelos resucitados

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

### Archivos modificados
| Archivo | Cambio |
|---------|--------|
| `js/ai-chat.js` | `AI_KEY_PREFIXES`, `isAiKeyFormatValid()`, `tryDecryptDefaultKeys()` → `{keys, invalid}`, `saveAiApiKeys()` con `invalid`, `updateAiStatus()` con aviso, blobs de google y groq re-cifrados, listas de modelos de los 4 proveedores |
| `index.html` | `<option>` de los 4 selectores de modelo sincronizados |
| `AGENTS.md` | Sección de validación por proveedor + modelos verificados |
| `docs/CHANGELOG.md`, `docs/mejoras-petrol.md` | Esta entrada |

### Tests
- 66 tests en verde. Verificado además en navegador real: contraseña incorrecta, contraseña correcta, clave del proveedor equivocado, persistencia tras F5.

### Nota de entorno
`node_modules` estaba vacío (Playwright no resoluble) y el suite fallaba con `exit -1`. Resuelto con `npm install`. Si vuelve a aparecer un crash raro del suite, comprobar el puerto 8080 y que `npm install` esté al día.

---

## 2026-07-22 — Lupa search toggle + responsive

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

### Tests
- 63 tests (56 HTTP + 7 file://), todos pasando.
- Tests de búsqueda actualizados: ahora hacen clic en 🔍 antes de verificar visibilidad del input.

### Archivos modificados
| Archivo | Cambio |
|---------|--------|
| `index.html` | 🔍 + `.filter-sep` en grupo Mapa; search row oculto por defecto |
| `css/styles.css` | `.filter-sep`, `.search-row.hide`, responsive tuning |
| `js/main.js` | Toggle search row; reset oculta search row |
| `docs/test/full_test.mjs` | Click 🔍 antes de check input |
| `docs/test/validate.mjs` | Click 🔍 antes de check input |
| `AGENTS.md` | Sección search toggle, orden toolbar actualizado |

---

## 2026-07-18 — Logs API/Push con tabs y registro detallado

### Registro de actividad (tabs API/Push)
- Nueva tarjeta "Registro de actividad" en Config con tabs `.config-log-tab` (API/Push).
- `initLogTabs()` en `storage.js` maneja el cambio entre tabs.
- **API**: `API_LOG[]` en `api.js`, render en `#apiLogEntries`, máximo 30 entradas, botón de borrado.
- **Push**: `PUSH_LOG[]` en `push-notifications.js`, render en `#pushLogEntries`, máximo 30 entradas, botón de borrado.
- Timestamps con `formatLogTime()` (`dd/mm/yy hh:mm:ss`).

### Push Log — registro detallado
- `logPushEvent()` / `renderPushLog()` / `clearPushLog()` en `push-notifications.js`.
- Instrumentadas todas las funciones push con logs.
- SW envía eventos al cliente via `postMessage({type:'push-log',...})` + `sendPushLog()` en `sw.js`.

---

## 2026-07-17 — Push Notifications SW-Based + Tests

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

### Tests
- Tests 14.1–14.10 integrados en `full_test.mjs`.
- Eliminados archivos obsoletos: `plan-push.md`, `.env`, debug tests.

---

## 2026-07-11 — Code Review + Push Notifications

### Bugs corregidos
- `checkFavoritePrices()`: TypeError al mostrar notificación fuera del SW.
- Comparación incorrecta de precios (usaba oldestPrice vs latestPrice en vez de currentPrice vs oldestPrice).
- Código muerto (fetch/parse HTML redundante).
- `navigator.serviceWorker.controller` null check.
- DOMContentLoaded no cerrado correctamente en `main.js` (crítico).

### Push Notifications (v1 inicial)
- Web Push API con Periodic Background Sync.
- Config: intervalo 1-24h, umbral caída 0-90 días.
- Archivos: `js/push-notifications.js`, `docs/PUSH_NOTIFICATIONS.md`.
