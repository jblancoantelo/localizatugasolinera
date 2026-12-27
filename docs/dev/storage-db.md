# Almacenamiento, configuración y logs

IndexedDB, `localStorage`, tarjetas de Config y registros de actividad.

## IndexedDB (`js/db.js`)

- `dbGet`, `dbPut`, `dbDelete`, `dbGetAll`, `dbGetAllKeys` exigen **siempre `storeName` como primer argumento**: `dbGet('cache', 'prov_Madrid')`, nunca `dbGet('prov_Madrid')`.
- Motivo: `db.transaction(storeName, …)` con una clave donde va el nombre del store lanza `NotFoundError`, y como las funciones resuelven en el `catch` el fallo era silencioso. Pasó con `clearCache()` y con `renderCacheInfo()`: "Limpiar caché" no borraba nada.
- `dbPut`/`dbDelete` resuelven en **`tx.oncomplete`** (commit), no en `req.onsuccess`: resolver antes permitía que un `dbGet` inmediato leyera el valor antiguo (la fila borrada seguía saliendo en Config). `dbGet` sí puede resolver en `onsuccess`.
- `dbGetMany(store, keys)` y `dbDeleteMany(store, keys)` hacen la operación en **una sola transacción**: úsalos para lotes (ficha de caché, purga, limpiezas). Abrir una conexión por clave multiplicaba el coste. No existe `dbClear()` (se eliminó por estar sin usar).
- **Caché caducada como respaldo**: `getCachedProvinceData()` y `getCachedProvinces()` no borran las entradas caducadas al leerlas. Sin opciones devuelven `null` (comportamiento de «caché fresca»), pero con `{ allowStale: true }` devuelven los datos antiguos. `fetchProvinces()` y `fetchProvinceData()` los usan si la API falla o directamente mientras refrescan en segundo plano (`refreshProvincesInBackground()`, `refreshProvinceInBackground()`), para que el mapa y los filtros no se queden vacíos. La ficha de Config ya pintaba las caducadas en ámbar y la barra muestra «caché del … (caducada)». `provinceCacheMap` guarda `{ data, timestamp, ttl }` (no solo los datos) para poder calcular la caducidad sin releer IndexedDB. `compare.js` y `ai-context.js` también caen a la caché caducada si la API no responde.
- `openDB()` cachea la **promesa** de conexión (`_dbPromise`), no la conexión: dos llamadas simultáneas comparten la misma apertura y las operaciones posteriores reutilizan el `db`. Antes cada `dbGet`/`dbPut` abría y cerraba su propia conexión, y el histórico hace cientos de operaciones seguidas. `onversionchange` y `onclose` sueltan la caché para que la próxima llamada reabra con la versión nueva: no cerrar la conexión a mano en cada operación ni guardar una referencia `db` fuera de `openDB()`.

## Persistencia estado tras F5

- `loadState()` en `main.js` DEBE restaurar `STATE.selectedProv` ANTES de `setActiveTab()`
- Razón: `setActiveTab()` llama a `saveState()` vía microtask (`Promise.resolve().then()`)
- Si `selectedProv` no se restaura primero, el microtask sobrescribe localStorage con `''`
- `tryAutoRestoreProvince()` (en api.js) lee después de IndexedDB (macrotask) y encuentra el valor borrado

Orden correcto en `main.js`:

```js
if (saved.selectedProv) STATE.selectedProv = saved.selectedProv;
if (saved.activeTab) setActiveTab(saved.activeTab);
```

**Regla general**: cada propiedad guardada en `saveState()` (storage.js) debe tener su restauración correspondiente en `loadState()` (`main.js`). Las que no necesitan restauración en `loadState` se restauran desde `loadProvinceFilters` dentro de `fetchProvinceData()`.

`columnOrder` y `columnWidths` (orden y anchos de las columnas de las tablas) siguen la misma regla: se guardan en `saveState()`, se restauran en `main.js` y `initTableColumns()` (`js/table.js`) valida el orden contra `TABLE_COLUMNS` y descarta anchos incompletos antes de aplicarlos.

Caso que costó un bug: el TTL de caché (`#cacheTtl`) vivía solo en el input (`value="12"` en el HTML) y en el `push_config` de IndexedDB. Al arrancar nadie restauraba el input y el `setPushConfig()` inicial escribía 12 en IndexedDB, borrando la preferencia. Ahora `STATE.cacheTtl` entra en `saveState()`/`loadState()` y el input se restaura **antes** de ese `setPushConfig()`. Si añades otro ajuste de Config que solo toque IndexedDB, guárdalo también en `STATE` o se perderá igual.

### Flag `STATE.booting` — segunda barrera

- `STATE.booting` arranca en `true` (`state.js`) y `saveProvinceFilters()` hace `if (!prov || STATE.booting) return;`
- Motivo: el microtask de `saveState()` se dispara en el arranque (vía `setActiveTab()`) y escribía `gasolineras_prov_filters_{prov}` con valores por defecto **antes** de que `loadProvinceFilters()` los leyera. Perdía `showFavoritesOnly`, `selectedBrands` y `search`
- Se pone a `false` en dos sitios de `api.js`: tras restaurar los filtros en `fetchProvinceData()` y en el `catch` de `fetchProvinces()` (para no dejarlo colgado si falla la red)
- **Al añadir una llamada a `saveState()` durante el arranque, restaurar el flag si hace falta**: restaurarla en `loadState()` sigue siendo obligatorio (defensa en profundidad), pero el flag protege el resto de filtros sin tocar `main.js`

## TTL de caché de datos vivos (`#cacheTtl`)

El ajuste «horas de caché de precios por provincia (no afecta al resto)»
vive en Config → Caché, **entre los datos vivos y el histórico**. Su alcance exacto:

- **Solo cubre las entradas `prov_<provincia>`** de IndexedDB, las que guardan los
  precios vivos de una provincia como `{ data, timestamp, ttl }`.
- El valor se graba al guardar datos frescos desde:
  - `fetchProvinceData()` (`js/api.js`), carga normal de una provincia.
  - `cmpLoadProvince()` (`js/compare.js`), provincias de favoritas en el comparador.
  - `aiResolveFavoriteStation()` (`js/ai-context.js`), provincias de favoritas para la IA.
  - `checkPrices()` del SW (`sw.js`), que copia `config.cacheTtl` al guardar los precios frescos del chequeo push.
- `getCachedProvinceData()` (`js/db.js`) considera fresca una entrada mientras
  `Date.now() - timestamp <= ttl * 3600000`.
- **Solo afecta a los guardados/descargas siguientes**: cada entrada conserva el
  `ttl` con el que se escribió; cambiar el input no recalcula las existentes.
- **No afecta** al histórico `hist_<idProvincia>_<dd-mm-aaaa>` (inmutable, se poda a los
  180 días), a `provinces_list` (TTL fijo de 7 días), a los marcadores `histfail_*`
  (reintentos fijos de 10 min / 1 h / 24 h), al catálogo de modelos de IA en
  `localStorage` (TTL 24 h) ni a la caché de assets del SW. Tampoco borra la caché
  caducada: se conserva como respaldo (`allowStale`) y se refresca en segundo plano.
- El botón 🔄 (`refreshCurrentData()`) ignora el TTL y fuerza datos frescos.
- **Valor 0**: la UI lo admite, pero `cacheProvinceData()` (`ttl || 12`) y
  `checkPrices()` (`config.cacheTtl || 12`) lo convierten en **12 h** al guardar.
  Si se quiere caducidad inmediata de verdad hay que corregir ambos `|| 12`.

## Config — tarjetas

Todas son **colapsables** (`initConfigAccordion()` en `storage.js`): el `<h3>` se
convierte en `.config-card-head` clicable (Enter/Espacio también) y envuelve el
resto en `.config-card-body`. Arrancan plegadas (`sin .open`) y
`#configToggleAllBtn` abre/cierra todas. Para añadir una tarjeta basta con
`.config-card` + `<h3>`: el acordeón la detecta solo.

1. Descuentos por marca
2. Caché de datos (tabs IndexedDB / localStorage): resumen de entradas/tamaño, uso del sitio, datos vivos con caducidad, histórico por provincia/fecha con ✕ y borrados separados (vivos / histórico / todo)
3. Paginación
4. Registro de actividad (con tabs API / Push)
5. Notificaciones push
6. IA (tabs Claves API / Pestañas / Prompts, mismo diseño que Caché de datos):
   - **Claves API**: contraseña + carga de claves cifradas
   - **Pestañas**: checkbox por proveedor (`#aiProviderVisibility`)
   - **Prompts**: prompts rápidos (`#aiPromptsConfig`)
7. Actualización de la app: versión instalada (`#appCurrentVersion`), **Buscar actualizaciones**, **Descargar la nueva versión**, desplegable con los cambios de la versión (`#currentChanges`) y botón al historial completo (`#showChangelogBtn` → modal `#changelogModal`)

Las tabs del grupo IA usan `.config-ia-tabs` / `.config-ia-tab` (`data-iacfg`) y
los paneles `.config-ia-panel` (`data-iacfgpanel`), cambiados por
`initIaConfigTabs()` en `storage.js`. No reutilizan `data-cachetab` ni
`data-iapanel` (este último es de las pestañas de proveedores del chat).

En la caché, cada provincia del histórico se pinta como `.cache-prov` (tarjeta
con borde, fondo y cabecera tintada) y su lista de fechas va dentro de
`.cache-scroll`.

## Caché — tabs IndexedDB / localStorage

- `initCacheTabs()` en `storage.js` maneja cambio entre tabs.
- IndexedDB: lista provincias cacheadas (con nº gasolineras y expiración), histórico (conteo) y otras claves.
- localStorage: solo claves con prefijo `gasolineras_`, cada una con botón ✕ para borrar individualmente.

## Log de actividad (tabs API / Push)

- Tarjeta "Registro de actividad" en config con tabs `.config-log-tab` (API/Push) igual que los de caché.
- `initLogTabs()` en `storage.js` maneja el cambio entre tabs.
- **Buffer circular** `createRingLog(max)` en `storage.js`: `push()` (descarta la más antigua al llegar a `max`), `all()` (**devuelve una copia**), `clear()`, `load(lista)` (recorta a `max`).
- **API**: `API_LOG_RING` en `api.js` (max 30), render en `#apiLogEntries`, botón `#clearApiLogBtn`. Cada entrada guarda `url`, `ms`, `time`, `ok`, `http`, y cuando la respuesta es JSON `n` + `kind` (`estaciones` para `ListaEESSPrecio`, `items` para listados como `Listados/Provincias`). Un **200 con 0 registros** se marca `ok:false` + `empty:true` y se pinta como **KO** con el contador `0 …` en ámbar (`apiResponseSummary()` clona la respuesta para contarla sin consumir el cuerpo). El render muestra `OK`/`KO`, duración, `N estaciones`/`N regs.`, `HTTP 5xx` o el error de red, y la ruta sin la base del Ministerio (`apiLogShortUrl()`), con la URL completa en `title`.
- **Push**: `PUSH_LOG_RING` en `push-notifications.js` (max 30), render en `#pushLogEntries`, botón `#clearPushLogBtn`.
- El ring guarda **de más antiguo a más reciente**, así que el render hace `.slice().reverse()`; lo que se persiste en `localStorage` (`gasolineras_api_log`, `gasolineras_push_log`) va en ese mismo orden y `load()` lo restaura recortando.
- ⚠️ **`API_LOG_RING` y `PUSH_LOG_RING` son `const` de nivel superior en scripts clásicos**: viven en el entorno léxico global, **no en `window`**. `main.js` los referencia por su identificador; escribir `window.API_LOG_RING` da `undefined` y el log no se restaura tras F5 (pasó).
- Timestamps con formato `dd/mm/yy hh:mm:ss` usando `formatLogTime()` en `helpers.js`.

## Decisiones de almacenamiento

- **Persistencia filtros**: `localStorage` clave `gasolineras_prov_filters_{provName}` — simple, síncrono, <1KB
- **Favoritos**: IndexedDB `gasolineras-db` / `favorites` store — persistente entre sesiones
- **Caché datos provincia**: IndexedDB + TTL configurable desde UI
- **Caché config**: tabs IndexedDB (provincias/histórico) + localStorage (solo claves `gasolineras_`)
- **Log de actividad**: tabs API/Push en config (`.config-log-tab`/`.config-log-panel`, mismo estilo que cache tabs). `initLogTabs()` en storage.js
- **API Log**: `API_LOG_RING` (buffer circular de 30) con timestamp, duración, estado OK/KO, nº de registros devueltos y ruta. Visible en config
- **Push Log**: `PUSH_LOG_RING` (buffer circular de 30). `logPushEvent()` en push-notifications.js. El SW envía eventos al cliente via `postMessage({type:'push-log',...})` y la función `sendPushLog()` en sw.js
- **Timestamp logs**: formato `dd/mm/yy hh:mm:ss` mediante `formatLogTime()` en helpers.js
