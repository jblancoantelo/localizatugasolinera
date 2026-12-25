# Roadmap / Ideas futuras

Ideas y mejoras exploradas para **Localiza tu Gasolinera**. No son compromisos de
entrega: es una lista viva de lo que podría venir. Lo ya entregado está en
[`CHANGELOG.md`](../CHANGELOG.md) (detalle técnico por release) y en
[`README.md`](../README.md) (visión técnica y funcional de cada cambio).

## Chat IA — Próximas mejoras consideradas

- **Streaming de respuestas** (SSE) para mostrar el texto en tiempo real
- **Prompt personalizado** por el usuario en la UI de Config
- **Selección de temperatura / max_tokens** por proveedor
- **Exportar conversación** (JSON / texto)
- **Entrada por voz** (Web Speech API)
- **Imagen y análisis visual** con Gemini Vision (modelos multimodales)
- **RAG de gasolineras**: búsqueda semántica sobre los datos cargados
- **Atajo de teclado** para enfoque rápido del input de chat
- **Auto-detección** del proveedor más rápido disponible

## Otras funcionalidades exploradas

- Logos de más marcas de gasolineras más allá del top 40 (y logo local para Petrocat y GM Oil)
- Conteo de tokens (tiktoken) para no exceder límites de contexto
- Chat dentro del panel de detalle de cada estación
- Sugerencias de preguntas frecuentes sobre precios

## Histórico — caché provisional del día actual

Hoy el precio del día solo existe en memoria: `appendTodayPrice()` pinta el punto
con los datos vivos de la provincia. Si no hay red o la API del histórico falla,
el punto de hoy desaparece y la gráfica puede quedarse con un solo valor. Además,
el día deja de estar disponible hasta que el Ministerio publica su histórico
(retraso de un día).

Idea: guardar el snapshot diario de la provincia también como **caché
provisional por fecha** (p. ej. `histprov_<provId>_<dd-mm-aaaa>`), separada de
`hist_`:

- **Escritura**: cada snapshot diario sobrescribe la provisional de ese día (gana
  el último del día, el más cercano al oficial). No hace falta red extra: el
  snapshot ya está en `prov_<provincia>`.
- **Lectura**: `hist_` oficial siempre primero. La provisional solo cubre el
  hueco si el oficial no existe y la petición falló o devolvió vacío.
- **Nunca sustituye a `hist_`**: la fecha se sigue pidiendo al Ministerio
  mientras no haya oficial. Al llegar el oficial se escribe `hist_` y se borra
  la provisional. Es la diferencia clave con la caché inmutable.
- **Purga**: misma retención que el histórico y borrado en cuanto exista su
  `hist_`.
- **UI/stats**: contador propio (`provisional`), sin contarlo como «día con
  datos» oficial; se puede marcar el punto como provisional en el tooltip.
- **Gráfica**: `appendTodayPrice()` podría usar la provisional de ayer cuando no
  haya datos vivos, lo que arregla la lectura offline.

Beneficios: gráfica completa sin red, menos huecos cuando cae la API del
histórico y el caso «histórico caído + diario OK» deja de colapsar a un punto.

Riesgos y coste: rompe el invariante de inmutabilidad (hay que tocarlo con
cuidado), puede mostrar un salto entre el punto provisional de ayer y el precio
vivo de hoy hasta que llegue el oficial, y afecta a `js/history.js`,
`js/api.js`, `sw.js`, `js/storage.js` (ficha de caché), tests de la sección 19 y
la documentación de histórico. Cambio mediano → rama corta + PR.

Alternativa mínima: reutilizar el snapshot de `prov_<provincia>` como fallback
del punto de hoy cuando `STATE.data` esté vacío. Arregla el caso offline de hoy
pero no rellena ayer si el histórico falla.

## Plan de mejoras pendientes (MoSCoW)

Lista heredada del antiguo plan de mejoras, revisada el 19/07/2026 y actualizada
el 12/10/2026. El identificador (`T-xx` técnico, `F-xx` funcional) se mantiene
para poder referenciarlo. Lo ya entregado (**T-01** parcial, **T-05**, **T-06**)
vive en [`CHANGELOG.md`](../CHANGELOG.md); aquí solo queda lo que sigue abierto.

### P1 — Must (calidad crítica, bugs potenciales)

| ID | Mejora | Archivos afectados | Esfuerzo |
|----|--------|--------------------|----------|
| T-02 | tests unitarios para `comparePrices()`, `parsePrice()`, `getDiscountedPrice()` | `tests/unit/helpers.test.mjs` (nuevo) | 3 h |
| T-03 | log de errores IndexedDB no silencioso | `js/db.js`, `js/logger.js` | 1 h |
| T-04 | estado offline real (servir datos cacheados en vez de `offline.html`) | `sw.js` | 2 h |

- **T-01 (a medias)**: `scripts/sync-sw-assets.mjs` + `scripts/bump-version.mjs`
  ya regeneran `ASSETS` y suben `APP_VERSION`/`BUILD_TIME`, con test que falla si
  se desincroniza. Falta derivar la versión de un hash de los assets: hoy es un
  entero que incrementa el script.
- **T-02**: cubrir con `node:test` + `assert` los casos límite de precios
  (`"1,459"`, vacío, `null`, descuento mayor que el precio), `formatLogTime()` y
  los grupos de `FUEL_GROUPS`.
- **T-03**: los `catch` de IndexedDB resuelven `null` sin dejar rastro; pasa a un
  `js/logger.js` con niveles (`logError(context, error)`), compartido por
  `db.js`, `api.js`, `storage.js`.
- **T-04**: cuando la API falla y no hay respuesta en caché, el SW cae a
  `offline.html` aunque haya datos en IndexedDB. La idea es cachear también la
  respuesta de la API y mostrar esos datos antes que la página offline.

### P2 — Should (mantenibilidad)

| ID | Mejora | Archivos afectados | Esfuerzo | Dependencias |
|----|--------|--------------------|----------|-------------|
| T-07 | sustituir `window._historyCache` (y `window._aiHistoryCache`) por caché formal en `db.js` | `js/table.js`, `js/map.js`, `js/db.js`, `js/ai-chat.js` | 2 h | T-06 ✅ |
| T-08 | mover constantes duplicadas a `js/constants.js` | `js/state.js`, `sw.js`, `js/api.js`, `js/db.js`, `js/storage.js`, `js/push-notifications.js` | 1 h | T-10 |
| T-09 | gestión de errores centralizada (`logger.js`) | `js/logger.js` (nuevo), todos los `.js` | 3 h | — |

- **T-07**: el chat de IA ya no usa solo `window._historyCache`, también
  `window._aiHistoryCache` para ampliar el rango sin repetir descargas. Migrar
  ambas a una caché con el rango como parte de la clave (conviven peticiones de
  7 a 180 días) o, mejor, a un único caché con el rango máximo cargado recortado
  en memoria, como ya hace `buildAiHistoryLines()`.
- **T-08**: `APP_VERSION`, `API_BASE`, nombres de caché, claves de localStorage,
  `DB_NAME`/`DB_VERSION` viven repetidos en varios ficheros; concentrarlos en
  `js/constants.js` cargado con `importScripts` en el SW.
- **T-09**: ver T-03; el logger acaba siendo el punto único de errores.

### P3 — Could (features de UX con alta visibilidad)

| ID | Mejora | Archivos afectados | Esfuerzo | Dependencias |
|----|--------|--------------------|----------|-------------|
| F-01 | mostrar horario en detail panel y popup | `js/table.js`, `js/map.js`, `index.html`, `css/styles.css` | 30 min | — (popup ✅ v90; falta detail panel) |
| F-02 | filtro por código postal | `index.html`, `js/controls.js` | 1 h | — |
| F-03 | compartir estación (Web Share API + copia al portapapeles) | `js/table.js`, `js/map.js`, `index.html` | 1 h | — |
| F-04 | calculadora de coste de repostaje | `js/table.js`, `index.html`, `css/styles.css` | 1 h | — |
| F-05 | indicador de tendencia en tabla (▲/▼ 7 d) | `js/table.js`, `js/controls.js`, `css/styles.css` | 3 h | T-06 ✅ |
| F-06 | filtro 24 h (solo gasolineras abiertas 24 h) | `index.html`, `js/controls.js` | 1 h | — |
| F-07 | modo oscuro (variables CSS + `prefers-color-scheme` + toggle en Config) | `css/styles.css`, `index.html` | 3 h | — |
| F-08 | clustering de marcadores (Leaflet.markercluster por CDN) | `js/map.js`, `index.html` | 4 h | — |

### P4 — Won't (siguiente iteración)

| ID | Mejora | Esfuerzo | Notas |
|----|--------|----------|-------|
| T-10 | ES Modules + build step (esbuild) | 12 h | Requiere reestructurar todo el JS |
| T-11 | dividir `main.js` en 3 archivos | 6 h | Más fácil tras T-10 |
| T-12 | `STATE` reactivo con `Proxy` | 8 h | Tras T-10 y T-11 |
| T-13 | dividir `storage.js` en 3 archivos | 3 h | Tras T-10 |
| T-14 | exportación CSV | 2 h | — |
| F-09 | comparativa entre provincias | 6 h | Requiere caché multi-provincia |
| F-10 | más baratos por localidad | 2 h | — |
| F-11 | detail panel arrastrable | 4 h | — |
| F-12 | autocompletado en la búsqueda | 1 h | — |

### Orden de implementación recomendado

1. **Quick wins** (~4,5 h): F-01, F-02, F-03, F-04, F-06 y cerrar T-01.
2. **Refactor técnico** (~15 h): T-08 → T-09/T-03 → T-07 → T-04.
3. **UX** (~14 h): F-05, F-07, F-08.
4. **Arquitectura** (~35 h): T-10 → T-11, T-12, T-13.

## Descartado

- **App Android nativa** (12/12/2026). Se evaluó durante semanas una app Kotlin
  con Compose, MapLibre, Room y WorkManager, con paridad estricta y sin IA. Se
  descartó por el doble mantenimiento con un solo desarrollador: no añade
  ninguna función sobre la PWA salvo presencia en Play y alertas fiables, y
  Play se consigue igual con un TWA. El análisis completo, las mediciones y el
  plan por fases quedan en [`decision-android.md`](./dev/decision-android.md).
- **TWA para entrar en Play**. Viable en días y sin duplicar código, pero la
  experiencia sigue siendo web y no arregla las alertas; queda como la vía
  barata si Play se vuelve imprescindible. Exige publicar el fichero de enlaces
  de activos en la raíz del origen, no en la ruta del proyecto.
- **Emisor de Web Push propio** (Worker más cron). Daría alertas sin APK, pero
  reintroduce un servidor y la custodia de claves VAPID. Descartado mientras las
  alertas no sean el núcleo del producto.
