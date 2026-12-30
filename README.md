# Gasolineras — Precios de Gasolina en España

Aplicación web progresiva (PWA) para consultar **precios de carburantes en estaciones de servicio de España** en tiempo real, usando datos oficiales del [Geoportal de Hidrocarburos](https://geoportalgasolineras.es/) del Ministerio para la Transición Ecológica.

[![Licencia: AGPL-3.0-only](https://img.shields.io/badge/licencia-AGPL--3.0--only-blue)](./LICENSE)
[![Contribuciones: CLA v1.0](https://img.shields.io/badge/contribuciones-CLA%20v1.0-green)](./docs/legal/CLA.md)

> 🧪 Este proyecto ha sido desarrollado íntegramente con **[OpenCode](https://opencode.ai)** usando modelos de lenguaje libres (DeepSeek), sin depender de APIs de pago ni modelos propietarios.

---

> 🚀 **[Abrir la aplicación → https://jblancoantelo.github.io/localizatugasolinera/](https://jblancoantelo.github.io/localizatugasolinera/)**

> 📝 **Novedades y versiones:** consulta el **[CHANGELOG](./CHANGELOG.md)** para ver qué cambia en cada release (y el [roadmap](./docs/ROADMAP.md) para lo que está por venir).

## Funcionalidades

### 🔍 Consulta de precios
- Datos en tiempo real desde la API oficial del Ministerio (actualización cada 30 minutos)
- Filtros por **provincia**, **localidad**, **combustible** (jerárquico: Gasolina/Gasóleo u 95/98 por separado), **marca** y **distancia máxima**; en móvil los tres desplegables de combustible, provincia y localidad comparten fila para no gastar una línea extra
- Búsqueda textual por localidad, dirección o nombre de estación (toggle con 🔍 en toolbar), insensible a tildes y con **debounce de 200 ms** para no repintar en cada tecla
- Leyenda dinámica de precios (verde < naranja < rojo) según percentiles

### 🗺️ Vista Mapa
- Mapa interactivo con **Leaflet** (OpenStreetMap + CartoDB + ESRI + CyclOSM), con marcadores reutilizados por `IDEESS` entre renders
- 10 estilos de mapa en el desplegable, ordenados de A a Z: calle, ciclismo, estándar, humanitario, NatGeo, oscuro, relieve, satélite (por defecto), satélite con nombres y topográfico
- Si el proveedor de una vista no devuelve tiles (host bloqueado o caído) se cambia solo al proveedor de respaldo en vez de dejar el mapa en gris
- Al cargar una provincia el mapa encuadra **todas** sus estaciones (aunque la provincia se cargue con el mapa oculto y se entre después), en vez de quedarse con un zoom erróneo sobre una zona mínima
- Marcadores con el **logo local de la marca** (top 40 de estaciones más Carbugal y Petrocash, 41 logos en `icons/brands/`) o el icono de surtidor si la marca no tiene logo, y borde verde/naranja/rojo según el precio (chapa SVG, más grande y con halo amarillo en la estación seleccionada y una estrella dorada en la esquina si es favorita); el mismo icono abre la fila de la tabla, la ficha y el popup
- Logos = marcas registradas de sus titulares, uso informativo; fuentes, autores y licencias (dominio público, web oficial o CC BY-SA 4.0) en [`icons/brands/SOURCES.md`](./icons/brands/SOURCES.md)
- Popup y ficha de la tabla con el **mismo bloque de información** (misma tipografía y tamaños: marca, 🧭 Cómo llegar, dirección, horario con los días en negrita debajo de la dirección y combustibles); el popup añade el histórico de precios y **recuerda** en la sesión la pestaña (Información/Histórico), el combustible y los días elegidos al abrir otra estación; la ficha también recuerda el combustible del histórico
- Enlace **🧭 Cómo llegar** en el popup (y en la ficha de la tabla): abre Google Maps con la ruta en coche desde tu posición actual, sin pedir permiso de geolocalización
- Posicionamiento manual (clic derecho) y geolocalización automática
- Filtro de distancia radial desde tu ubicación
- **Seguimiento GPS en tiempo real (botón con punto azul)**: función aparte del 📍 de cercanas; en el mapa se pinta una flecha grande con un halo azul pulsante que gira indicando la dirección de avance (rumbo del dispositivo o deducido del desplazamiento) y un círculo con el radio de precisión; centra el mapa mientras te desplazas (deja de centrar si arrastras el mapa y se reanuda con 🎯 o tocando la flecha) y corta el seguimiento al ocultar la pestaña; no modifica tu ubicación de filtrado ni dispara el repintado de estaciones

### 📋 Vista Tabla
- Columnas: Marca, Precio, Distancia, Localidad, Calle, Horario
- El horario va en la última columna (días en negrita) y se puede ordenar como cualquier otra
- **Columnas redimensionables y reordenables**: se arrastra el borde derecho de una cabecera para cambiar su ancho y la propia cabecera para mover la columna (ambas tablas comparten orden y anchos); doble clic en el borde restablece los anchos. Se recuerda entre sesiones (`columnOrder` y `columnWidths` en `gasolineras_state`)
- En móvil vertical se ven **las 6 columnas** (la tabla hace scroll horizontal en vez de ocultar Localidad y Calle)
- Ordenación ascendente/descendente por cualquier columna
- Paginación configurable (30 filas por defecto)
- Panel de detalle con histórico de precios y gráfica canvas
- Favoritos con persistencia en IndexedDB

### 👁️ Vista Ambos
- Mapa y tabla sincronizados en pantalla dividida
- Paginación compartida con la tabla (30 filas por defecto; 0 = todas)
- En la vista Ambos (escritorio y móvil), pulsar una fila abre solo el popup del mapa sin superponer la ficha flotante sobre la tabla

### 📊 Histórico de precios
- Gráfica de evolución de precios en canvas (sin librerías externas)
- Tooltip interactivo al pasar el ratón, que solo repinta cuando cambia el punto señalado (no en cada píxel)
- Combustible y número de días configurables (7-180 días)
- El popup recuerda la pestaña y el combustible/días del histórico aunque no coincidan con el filtro principal; la ficha recuerda el combustible del histórico
- La serie llega **hasta el día actual**: la API del Ministerio publica el histórico con un día de retraso, así que la gráfica cierra el último punto con el precio en vivo de la estación
- Disponible en panel de detalle y popup del mapa, con el **mismo motor de dibujo** (`js/chart-core.js`) y **el mismo código de histórico** (`js/history.js`) para el chat de IA y el Service Worker
- Descarga por fecha con caché en IndexedDB (clave `hist_<idProvincia>_<dd-mm-aaaa>`), peticiones agrupadas de 5 en 5 y progreso «N de M días» en el modal y el popup
- El rango se recorta en memoria si la caché ya cubre más días: no vuelve a descargar

### 💾 Caché y persistencia
- **IndexedDB**: datos de provincia, histórico, favoritos y configuración (stores `cache`, `favorites`, `config`)
- **localStorage**: estado de la UI, filtros por provincia, logs de actividad y el historial de cada chat de IA (una clave por pestaña)
- **TTL de precios configurable** junto a los datos vivos (12 h por defecto): el input «horas de caché de precios por provincia» solo afecta a la caducidad de la caché viva `prov_*` y a los guardados siguientes; no al resto (histórico inmutable de 180 días, lista de provincias de 7 días, marcadores de reintento ni catálogo de modelos de IA de 24 h). Detalle en [`docs/dev/storage-db.md`](./docs/dev/storage-db.md)
- **Respaldo si la API falla**: la caché caducada ya no se borra; se usa como respaldo (lista de provincias, provincia seleccionada, favoritas y comparador) y se intenta refrescar en segundo plano. La barra inferior indica «caché del … (caducada)»
- El estado se restaura tras recargar la página (F5)
- Descuentos por marca (¢/litro)

### 🔔 Notificaciones Push
- **Arquitectura Service Worker**: el chequeo de precios corre en el SW, no en el cliente
- **Periodic Background Sync** (Android) con fallback `setInterval` (escritorio)
- Dos modos de alerta: **bajada de precio** y **subida de precio**
- Dos modos de detección: **promedio histórico** y **tendencia consecutiva**
- Notificaciones interactivas: al hacer clic abre la app, carga la provincia de la favorita si hace falta y muestra su detalle
- La suscripción se reconcilia con la del navegador (`pushManager.getSubscription()`): si se revoca desde Chrome, la app deja de mostrarse como suscrita
- Panel de configuración: intervalo (1-24h), días de ventana (2-90), modo de cálculo
- Botón de prueba para verificar el funcionamiento sin esperar horas
- Log de actividad con todos los eventos en la UI de configuración

### 📝 Registro de actividad
- **Log de llamadas API**: últimas 30 llamadas resumidas con timestamp, estado **OK/KO**, duración, nº de registros devueltos (`N estaciones` / `N regs.`), HTTP/error y ruta. Un 200 con la lista vacía sale como KO
- **Log de Push**: últimas 30 notificaciones y eventos del SW
- Tabs en la UI de configuración para alternar entre ambos
- Ambos logs usan el mismo buffer circular (`createRingLog()`): guardan de más antiguo a más reciente, se pintan invertidos y se restauran tras F5 desde `localStorage`

### ⭐ Favoritos
- Marca/desmarca estaciones como favoritas con persistencia en IndexedDB
- Filtro "solo favoritos" en toolbar
- Las notificaciones push monitorizan exclusivamente las estaciones favoritas

### 🧮 Comparador de litros
- Botón **🧮** en el toolbar, junto a la campana: abre una modal que calcula lo que cuesta repostar **X litros** (25 por defecto, editable) en tus estaciones favoritas
- Compara por defecto **todas las favoritas que tengan precio para el filtro activo** (da igual cuántas sean y en qué orden estén); el contador permite limitar cuántas entran con −/+ o escribiendo el número
- Usa el **combustible del filtro activo** (y muestra el combustible real de cada estación si el filtro es un grupo o "Todos"); aplica los descuentos por marca
- Ordena de **más barata a más cara**, marca los extremos y resume el ahorro en € y % frente a la más cara
- Los litros y el número de favoritas **se recuerdan** entre sesiones (`gasolineras_state`); las favoritas de otras provincias se resuelven desde la caché o la API sin cambiar la provincia cargada
- Al abrirse **no se enfoca el campo de litros**, así en el móvil no salta el teclado; los controles van alineados arriba y los iconos del toolbar, los filtros y la barra de navegación se ven más grandes en escritorio (y algo más aún en pantallas pequeñas)

### 📱 Progressive Web App (PWA)
- Service Worker con caché de assets para funcionamiento offline parcial
- **Precaché generado**: la lista `ASSETS` de `sw.js` no se escribe a mano, se genera con `node scripts/sync-sw-assets.mjs` a partir de lo que referencian `index.html` y `manifest.json`, más `CHANGELOG.md` y todos los logos de `icons/brands/` (así un script o icono nuevo nunca se queda fuera)
- Instalable en el dispositivo (manifest.json con iconos SVG + PNG con `?v=APP_VERSION` para forzar su re-descarga, los cuatro precacheados); con `orientation: any` la app instalada gira a apaisado
- Página offline (`offline.html`)
- **Actualización manual con aviso**: cada release publica `version.json` (`version` + `buildTime`); al detectar una compilación nueva el Service Worker queda esperando y aparece un aviso con botón **Descargar la nueva versión**. Nada se recarga hasta que el usuario lo decide. El `manifest.json` y `version.json` se sirven **network-first**
- En Config → Actualización de la app se muestra la versión instalada con su fecha, **Buscar actualizaciones**, **Descargar la nueva versión** y los cambios de la versión actual; **📜 Ver historial de cambios** abre el `CHANGELOG.md` completo parseado en un modal (también sin conexión)

### 🤖 Chat IA integrado
- **8 pestañas**: General (misma pregunta a todos los proveedores visibles, en paralelo) + Groq, Mistral, OpenRouter, LLM7.io, NVIDIA, Google Gemini y Chrome Built-in AI
- Las API Keys se guardan cifradas (XOR + base64) en el código fuente y se descargan en Config con una contraseña
- **LLM7.io funciona sin clave**: sin API Key accede en modo anónimo (500k tokens/24 h). Además incluye un token por defecto cifrado (como el resto de proveedores) y admite una clave gratuita de `dash.llm7.io` (1M/día)
- **NVIDIA NIM vía Cloudflare Worker**: su API solo habilita el origen `build.nvidia.com`, así que la llamada directa desde el navegador es imposible. Se incluye `workers/nvidia-proxy.js`, que reenvía `/v1/chat/completions` y `/v1/models` con la clave guardada como secreto del Worker (`wrangler secret put NVIDIA_API_KEY`); en Config solo se pega la URL, con **🔎 Probar** para comprobar si es la buena (no gasta tokens) y **↺ Usar la predefinida** para volver a la de por defecto
- **Catálogo de modelos automático**: los modelos gratuitos rotan con frecuencia, así que el desplegable se descarga de la API de cada proveedor (caché 24 h, botón 🔄 para refrescar) y avisa si el modelo elegido ya no está disponible. Los modelos salen **en orden alfabético** (mezclando catálogo remoto y lista fija) y cada proveedor **recuerda el último modelo con el que se le envió un mensaje**, aunque cambies de pestaña o recargues la app
- **Contexto automático**: cada mensaje incluye los datos actuales de la app (provincia, gasolineras, precios y favoritos con sus precios reales, resolviendo su provincia si no está cargada) y el `IDEESS` de cada estación
- **Histórico para la IA**: si la pregunta pide evolución, tendencia, nombra una marca concreta o trae un rango ("en 60 días", "3 meses"), se cargan esos días del Ministerio —los mismos 7/14/21/30/60/90/180 que el combo del modal, reutilizando su caché— y se le pasan las medias de la provincia, la serie de precios con fecha de hasta 12 gasolineras (con mín/máx/variación) y las mayores subidas y bajadas
- Botón **Cancelar** para abortar mensaje en curso (AbortController)
- Botón **✎ Editar** en mensajes enviados para corregir y reenviar
- **Respuesta formateada**: el Markdown que devuelve el modelo (negrita, cursiva, títulos, listas, tablas, código y saltos de línea) se convierte a HTML con `renderAiMarkdown()`, en vez de pintarse tal cual y amontonarse en un bloque. El texto original se guarda en `data-raw` — así el historial que se reenvía al modelo y la edición recuperan el Markdown, no el HTML— y lo que teclea el usuario se escapa para que una etiqueta no se inyecte
- **Marca de agua en cada respuesta**: bajo el mensaje del asistente se muestra el modelo usado y el tiempo que tardó (`⏱ gemma4:31b · 0,6 s`), sin entrar en lo que se reenvía al modelo
- **Pestañas de IA ocultables**: en Config → IA → "Pestañas" hay un checkbox por proveedor; por defecto están los 7 y los que desmarques dejan de aparecer en la pestaña IA (su chat y sus claves se conservan). Siempre debe quedar al menos una
- **Historial por pestaña**: cada conversación se guarda en `localStorage` con una clave propia (`gasolineras_ai_chat_<proveedor>`) al enviar, recibir o editar un mensaje, así que al recargar la app se restaura con su Markdown y el botón ✎. El botón 🗑 de cada panel borra **solo** la de ese proveedor (también es borrable desde Config → Caché → `localStorage`); los errores, los avisos y el mensaje de bienvenida no se guardan
- Modelos gratuitos por proveedor (sin coste de API)

### ⚙️ Panel de Configuración
- **Bloques plegables**: todas las tarjetas arrancan cerradas y se abren al pulsar su cabecera; el botón superior abre o cierra todas a la vez
- **Descuentos por marca**: descuento en céntimos/litro para ajustar precios
- **Caché de datos**: tabs IndexedDB / localStorage con resumen de entradas y tamaño, datos vivos con su caducidad, ajuste de horas de caché de precios por provincia junto a los datos vivos (no afecta al resto), histórico por provincia/fecha con borrado individual y retención de 180 días (cada provincia se muestra como una tarjeta con sus fechas)
- **Histórico inmutable**: los días ya publicados no se vuelven a descargar; los que faltan se marcan y se reintentan (**🔄** junto a 🔍 para forzar la actualización)
- **Aviso de API caída**: indicador rojo junto a la expiración de la barra inferior si el Ministerio responde 5xx o no hay red; los errores al cargar provincias o estaciones también salen en rojo en la barra de estado. Si hay datos en caché (aunque estén caducados), el mapa y los filtros siguen mostrándose con ellos en lugar de quedarse vacíos
- **Paginación**: número de filas por página en las dos tablas (tabla y vista Ambos; 0 = todas)
- **Registro de actividad**: tabs API / Push
- **Notificaciones push**: activación, intervalo, días, modo de detección
- **IA (una tarjeta con tres pestañas, mismo diseño que Caché de datos)**:
  - **Claves API**: campo de contraseña para cargar claves cifradas, con opción "Volver a cargar"
  - **Pestañas**: checkbox por proveedor para quitar del chat los que no uses
  - **Prompts**: hasta 5 prompts rápidos que aparecen como botones en la pestaña General
- **Actualización de la app**: versión instalada, buscador de actualizaciones, descarga manual de la versión nueva y visor del historial de cambios

---

## Comandos

```powershell
npm install                # playwright (dev)

npm test                   # 322 tests (315 HTTP + 7 file://) - suite completa
node check-syntax.mjs      # sintaxis de todo el JS (incluye el <script> inline del HTML)
npm run bump               # regenera ASSETS de sw.js + version.json + incrementa APP_VERSION y BUILD_TIME
npm run sync-assets        # solo regenera la lista ASSETS de sw.js
npm run check-assets       # verifica ASSETS sin escribir (sale con 1 si no cuadra)
npm run check-docs         # valida que AGENTS.md y docs/dev/*.md no se han desincronizado del código
```

La CI (`.github/workflows/ci.yml`) ejecuta `check-syntax.mjs`, `sync-sw-assets.mjs --check` y `check-docs.mjs` en cada push a `main` y en cada PR.

`npm run bump` es obligatorio antes de cada commit **que toque `index.html`, `manifest.json`, `sw.js` o un asset**: si no sube `APP_VERSION`, el Service Worker no detecta el cambio y los usuarios se quedan con los assets viejos. Un commit de solo documentación no lo necesita.

---

## Estructura del proyecto

| Ruta | Contenido |
|------|-----------|
| `index.html` | App shell: toolbar, contenido, bottom tabs y todos los `<script>` en orden |
| `css/styles.css` | Estilos responsive |
| `js/state.js` | `STATE` global, combustibles, descuentos, `HISTORY_DAYS_OPTIONS` |
| `js/helpers.js` | Precios, distancia, descuentos, `escapeHtml()`, `comparePrices()`, `formatLogTime()` |
| `js/db.js` | IndexedDB compartido cliente + SW (stores `cache`, `favorites`, `config`) |
| `js/history.js` | **Histórico compartido**: fechas `dd-mm-aaaa`, caché inmutable (`hist_`), huecos (`histfail_`), ficha (`histmeta_`), purga y serie por estación (página, chat IA y SW) |
| `js/brand-logos.js` | Logos locales de marca: `BRAND_LOGOS`, alias, `brandLogoSlug()`, `brandBadgeHtml()`, `detailBrandHtml()` y `stationInfoHtml()` (bloque Información compartido por ficha y popup) |
| `icons/brands/` | Logos de las principales marcas + `SOURCES.md` (fuente y licencia de cada uno) |
| `js/chart-core.js` | **Primitivas de gráfica compartidas**: canvas, escala, ejes, mín/máx y tooltip |
| `js/chart-engine.js` | Gráfica del panel de detalle (usa `chart-core.js`) |
| `js/map.js` | Mapa Leaflet, marcadores, popups y su gráfica |
| `js/table.js` | Tabla, `showDetail()`, histórico del modal |
| `js/controls.js` | `render()`, `setActiveTab()`, filtros, favoritos |
| `js/api.js` | Fetch de datos, `apiFetch()` con log, `tryAutoRestoreProvince()` |
| `js/storage.js` | localStorage, `createRingLog()`, tabs de caché y de logs |
| `js/ai-providers.js` | Chat IA: proveedores, claves cifradas, proxy NVIDIA y catálogo de modelos |
| `js/ai-config.js` | Config → IA: claves, proxy, prompts, pestañas visibles e `initAiChat()` |
| `js/ai-context.js` | Contexto, favoritos e histórico para la IA |
| `js/ai-markdown.js` | Renderizador Markdown del chat (`escapeAiHtml()`, `renderAiMarkdown()`) |
| `js/ai-chat.js` | Historial por proveedor, envío, edición y mensajes del chat |
| `js/push-notifications.js` | Suscripción Web Push + log de eventos |
| `js/compare.js` | Comparador de precios por litros: modal de favoritas, resolución de sus datos y cálculo de totales |
| `js/main.js` | Eventos, arranque y restauración de estado |
| `sw.js` | Caché, periodicsync, `checkPrices()`, notificaciones + `APP_VERSION` |
| `workers/` | Worker de Cloudflare que hace de proxy de NVIDIA |
| `scripts/` | `bump-version.mjs` y `sync-sw-assets.mjs` |
| `check-syntax.mjs` | Comprobación de sintaxis de todo el JS del repo |
| `docs/` | API del Ministerio, changelog con ambas visiones, roadmap, push y tests |

---

## Stack técnico

| Componente | Tecnología |
|------------|------------|
| App shell | HTML5 + CSS3 responsive (ver `css/styles.css`) |
| Mapas | [Leaflet](https://leafletjs.com/) 1.9.4 con tiles OSM / CartoDB / ESRI / CyclOSM / OpenTopoMap / NatGeo / HOT, con proveedor de respaldo por vista |
| Gráficas | Canvas 2D nativo — sin librerías de charts (`chart-core.js` compartido por las dos vistas) |
| Persistencia | IndexedDB + localStorage |
| Notificaciones | Web Push API + Periodic Background Sync |
| Service Worker | Cache-first + Network-first híbrido, precaché generado por script |
| Chat IA | Pestaña **General** (misma pregunta a todos los proveedores visibles, en paralelo) + 7 proveedores (Groq, Mistral, OpenRouter, LLM7.io, NVIDIA vía Worker, Google Gemini, Chrome Built-in AI) |
| Tests | Playwright (322 tests, servidor HTTP inline) |
| Desarrollo | [OpenCode](https://opencode.ai) con modelos DeepSeek (libres) |

---

## Documentación

| Documento | Contenido |
|-----------|-----------|
| [AGENTS.md](./AGENTS.md) | Núcleo de convenciones y reglas; el detalle por área vive en [`docs/dev/`](./docs/dev/) |
| [docs/dev/](./docs/dev/) | Documentación por área (chat IA, histórico, almacenamiento, mapa, build, push, trampas, playbooks…) |
| [docs/API.md](./docs/API.md) | Endpoints del Ministerio con ejemplos reales de respuesta |
| [CHANGELOG.md](./CHANGELOG.md) | Historial de cambios con visión técnica (tabla de ficheros y cambios) y funcional (por qué hacía falta, qué se hizo y versión) |
| [docs/ROADMAP.md](./docs/ROADMAP.md) | Roadmap: ideas futuras y funcionalidades exploradas |
| [docs/PUSH_NOTIFICATIONS.md](./docs/PUSH_NOTIFICATIONS.md) | Arquitectura push (SW-based) y depuración |
| [docs/test/TEST_PLAN.md](./docs/test/TEST_PLAN.md) | Plan de pruebas y cobertura |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Cómo contribuir: entorno, reglas, tests y firma del CLA |
| [docs/legal/README.md](./docs/legal/README.md) | Estrategia legal: qué permite la AGPL, cómo vender y qué protege el CLA |
| [docs/legal/CLA.md](./docs/legal/CLA.md) | Acuerdo de Licencia de Contribuyente (v1.0) |
| [docs/legal/marca.md](./docs/legal/marca.md) | Cómo registrar la marca en la OEPM: búsqueda, clases 9 y 42, tasas y trámite |
| [NOTICE](./NOTICE) | Titular del copyright, código fuente y licencias de terceros |

---

## Contribuir

Las aportaciones son bienvenidas. Antes de enviar código, lee
[`CONTRIBUTING.md`](./CONTRIBUTING.md): hay que aceptar el
[CLA v1.0](./docs/legal/CLA.md) añadiendo una entrada a
[`docs/legal/CLA-firmas.json`](./docs/legal/CLA-firmas.json) y escribiendo
*«Acepto el CLA v1.0 del Proyecto.»* en el pull request.

El CLA **no te quita la autoría**: sigues siendo el autor de tu código y puedes
reutilizarlo donde quieras. Solo concede al titular una licencia no exclusiva y
transferible que le permite relicenciar el proyecto en el futuro (por ejemplo,
para una edición comercial), sin dejar de publicar siempre el código bajo
AGPLv3.

---

## Licencia

Este proyecto se distribuye bajo la **GNU Affero General Public License v3.0,
solo versión 3 (`AGPL-3.0-only`)**. El texto completo está en
[`LICENSE`](./LICENSE) y el aviso de copyright en [`NOTICE`](./NOTICE).

```
Copyright (C) 2026 Juan Blanco Antelo

Este programa es software libre: puedes redistribuirlo y/o modificarlo
bajo los términos de la GNU Affero General Public License, versión 3.
Se distribuye SIN NINGUNA GARANTÍA.
```

En resumen:

- **Puedes** usar, copiar, modificar y vender el software, y cobrar por soporte
  o alojamiento.
- **Debes** entregar el código fuente completo —incluidas tus modificaciones— a
  quien lo use, también si lo ofreces como servicio web (cláusula 13). La app
  enlaza al repositorio desde **Config → Actualización de la app**.
- **Debes** mantener los avisos de copyright y de licencia.
- La licencia **no concede derechos de marca**: el nombre «Localiza tu
  Gasolinera» y sus iconos no se pueden usar para identificar un fork.

Los datos de precios provienen del [Geoportal de
Hidrocarburos](https://geoportalgasolineras.es/) del Ministerio para la
Transición Ecológica y tienen sus propias condiciones de reutilización. Las
licencias de terceros (Leaflet, teselas de mapa, proveedores de IA) están
detalladas en [`NOTICE`](./NOTICE).
