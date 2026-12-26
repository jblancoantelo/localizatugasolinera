# Histórico de precios y su caché

Una sola implementación en `js/history.js`, compartida por página, chat IA y SW.

## Histórico — combos

- Vista tabla: combo combustible + combo días (14 por defecto), alineados a la izquierda.
- Vista mapa popup: combo combustible (100px) + combo días (el de `STATE.historyDays`, 14 por defecto), estilizados como filtros.
- **Los `<option>` se generan desde `HISTORY_DAYS_OPTIONS`** (`populateHistoryDaysSelect()` y `popupHtml()`): no escribir días a mano en `index.html` ni en `map.js`. `HISTORY_DAYS_MIN/MAX`, `HISTORY_DAYS_DEFAULT` y `HISTORY_RETENTION_DAYS` viven en `js/state.js`; cambiar el último valor actualiza combos, IA, 🔄, purga y retención.

## Caché del histórico — claves y reglas

| Clave (store `cache`) | Contenido | Vida |
|---|---|---|
| `hist_<idProv>_<dd-mm-aaaa>` | Snapshot del día `{ data, timestamp, bytes }` | **Inmutable**: no se reescribe ni se vuelve a pedir |
| `histmeta_<idProv>_<dd-mm-aaaa>` | `{ stations, bytes, timestamp }` para pintar la ficha sin leer el `hist_` grande | Igual que su `hist_` |
| `histfail_<idProv>_<dd-mm-aaaa>` | `{ timestamp, retryAt, reason }` | 10 min (red/5xx), 1 h reciente, 24 h antiguo |

- Una respuesta `200` con lista vacía **no** es un precio: no se escribe `hist_`, se marca `histfail_`. Los `hist_` vacíos heredados se descartan.
- No se piden fechas que ya tengan `hist_`; 🔄 solo reintenta huecos (`refreshHistoryByProvinceId`) y **nunca** toca una fecha con datos.
- `pruneHistoryCache()` borra lo estrictamente anterior a `hoy − HISTORY_RETENTION_DAYS`, los `histfail_` caducados y los `histmeta_` huérfanos. Corre al arrancar y al terminar el 🔄.
- `HISTORY_FETCH_STATS` (memoria) distingue `received`/`empty`/`errors`/`missing` y alimenta los mensajes de la gráfica y la nota «N de M días con datos».

## Reglas de uso

- `js/history.js` usa `historyRequest()`, que delega en `apiFetch()` si existe (para que la descarga quede en el log de la API) y hace un `fetch` simple en el SW. **No llames a `fetch` directamente para el histórico.**
- Las fechas del Ministerio son `dd-mm-aaaa`: ordena con `sortHistoryDates()`, nunca con `sort()`.
- **Histórico**: una sola implementación en `js/history.js` (página, chat IA y SW), fetch por cada fecha con clave `hist_{provId}_{dd-mm-aaaa}` y peticiones agrupadas de 5 en 5. `fetchHistoryByProvinceId()` acepta `options.onProgress(done, total)`, que el modal y el popup usan para pintar «23 de 60 días» mientras descargan. Días configurables por vista (la tabla y el popup del mapa arrancan con `STATE.historyDays`, 14 por defecto; el popup recuerda en la sesión pestaña, combustible y días al abrir otra estación —aunque el combustible no sea el del filtro principal— y la ficha recuerda su combustible). **La caché es inmutable**: solo se completan fechas ausentes; los huecos se marcan en `histfail_` y lo viejo se purga a los 180 días. Botón 🔄 (`refreshCurrentData()`) para forzar datos vivos + huecos sin perder filtros ni zoom.
- **Gráfica hasta hoy**: la API del histórico publica con un día de retraso, así que `appendTodayPrice()` (`js/history.js`) remata la serie con el precio **en vivo** (`currentStationFuelPrice()`) si la última fecha no es ya hoy. Lo usan `loadChartForFuel()` (table) y `loadPopupChartForFuel()` (map).
