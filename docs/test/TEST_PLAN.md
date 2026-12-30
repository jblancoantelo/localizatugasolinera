# Plan de Pruebas

## Objetivo
Validar que la aplicación funciona correctamente tanto desde `file://` como desde servidor HTTP, y que todas las interacciones de usuario navegan sin errores.

## Cómo ejecutar las pruebas

```powershell
# Requisitos: Node.js v18+, Playwright (`npm install playwright`)
# Si falta Chromium: npx playwright install chromium

# 1. Limpia procesos Node previos (evita conflictos de puerto)
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force

# 2. Ejecuta el test suite autónomo
node docs/test/full_test.mjs
```

### Qué hace el script:
- Inicia servidor HTTP en :8080 sirviendo desde la raíz del proyecto
- Lanza Chromium headless
- Ejecuta 322 tests: 315 contra HTTP + 7 contra `file://`
- Empieza por la sección 18 (build), que lee ficheros del disco sin abrir el navegador
- Cierra servidor y navegador automáticamente
- Exit code 0 = todo OK, 1 = algún fallo

## Entornos de prueba

| Entorno | URL | Limitaciones |
|---------|-----|-------------|
| **HTTP** | `http://localhost:8080` | API funcional (CORS ok), Service Worker activo |
| **file://** | `../../index.html` (relativo a `docs/test/`) | API bloqueada por CORS, solo UI básica |

Si la API del Ministerio falla (5xx, red o un `200` con `ListaEESSPrecio` vacía), el fixture de emergencia de `full_test.mjs` sustituye las respuestas de estaciones y provincias por datos locales para que la suite HTTP pueda completarse.

## Casos de prueba

### 1. Carga inicial

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 1.1 | Abrir app | ✅ | ✅ | Sin errores de carga (network/console) |
| 1.2 | Toolbar visible | ✅ | ✅ | Barra superior con filtros visible |
| 1.3 | Bottom tabs visibles | ✅ | ✅ | 4 tabs inferiores (Mapa, Tabla, Ambos, Config) |
| 1.4 | Mensaje inicial | ✅ | ✅ | Content area muestra "Selecciona una provincia" |

### 2. Selección de provincia y datos

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 2.1 | Carga de provincias | ✅ | — | Selector poblado con 52 provincias desde API |
| 2.2 | Seleccionar provincia | ✅ | — | fetchProvinceData() carga estaciones de la provincia |
| 2.3 | Datos visibles | ✅ | — | STATE.data con estaciones (ej: 155 en Albacete) |
| 2.4 | Filtro combustible poblado y jerárquico | ✅ | — | `#fuelFilter` con `<optgroup>` (Gasolina / Gasóleo / Otros): cada grupo tiene su opción «todas» y sus subtipos (95/98, A/Premium/B…) seleccionables por separado |

### 3. Tabs — clase CSS + panel + botón activo

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 3.1 | Tab Mapa | ✅ | ✅ | Clase `.tab-map` en content, panel `#map` visible, botón activo |
| 3.2 | Tab Tabla | ✅ | ✅ | Clase `.tab-table`, panel `.table-area` visible |
| 3.3 | Tab Ambos | ✅ | ✅ | Clase `.tab-both`, panel `.both-table-area` visible |
| 3.4 | Tab Config | ✅ | ✅ | Clase `.tab-config`, panel `.config-area` visible |

### 4. Tabla (tab "Tabla")

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 4.1 | Filas visibles | ✅ | — | 30 filas en `#tableBody` (paginación por defecto) |
| 4.2 | Orden por defecto | ✅ | — | sortCol='Precio', sortDir='asc' |
| 4.3 | Toggle sort | ✅ | — | Click en columna Precio cambia a desc |
| 4.4 | Click en fila → detail | ✅ | — | Bottom sheet `#detailPanel` se abre |
| 4.5 | Contenido del detail | ✅ | — | `#detailBrand` contiene nombre + estrella favorito |
| 4.6 | Cerrar detail | ✅ | — | Click ✕ cierra panel, selectedId se limpia |
| 4.7 | Enlace Cómo llegar | ✅ | — | `#detailRoute` apunta a `google.com/maps/dir` con las coordenadas de la estación |
| 4.8 | Horario como última columna en ambas tablas | ✅ | — | La última `<th>` de `#table` y `#tableBoth` es `data-col="Horario"`; la última celda tiene `.cell-horario` con los días en `strong.horario-dias` |
| 4.9 | Columnas redimensionables y movibles con persistencia | ✅ | — | Arrastrar la cabecera `Localidad` antes de `Marca` reordena cabeceras y celdas en ambas tablas y guarda `columnOrder`; arrastrar el asa `.col-resize` de `Precio` ensancha la columna, activa `.cols-sized` (layout fijo) y guarda `columnWidths` |

### 5. Histórico de precios (detail panel)

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 5.1 | Tab Histórico se activa | ✅ | — | Click en tab "Histórico" lo marca como activo |
| 5.2 | Gráfica o error mostrado | ✅ | — | Canvas dibuja línea de precios o muestra error controlado |

### 6. Tabla "Ambos"

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 6.1 | Filas visibles | ✅ | — | #tableBothBody con todas las estaciones filtradas (155 filas) |
| 6.2 | Click en fila en escritorio (1280×800) | ✅ | — | No se abre la ficha flotante sobre la tabla; se abre el popup del mapa |
| 6.3 | Click en fila en móvil (390×844) | ✅ | — | No se abre la ficha flotante sobre la tabla; se abre el popup del mapa |

### 7. Config

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 7.1 | Tarjetas de configuración | ✅ | ✅ | ≥3 `.config-card` (hay 7: Descuentos, Caché, Paginación, Registro actividad, Push, IA —con pestañas Claves API / Pestañas / Prompts—, Actualización) |
| 7.2 | Bloques colapsables | ✅ | — | Cada `.config-card` tiene `.config-card-head` y arranca plegada; el botón `#configToggleAllBtn` dice «Abrir todos» |
| 7.3 | Abrir bloques | ✅ | — | Pulsar una cabecera abre su bloque y el botón pasa a «Cerrar todos» |
| 7.4 | Input TTL visible, junto a datos vivos y solo para precios | ✅ | ✅ | `#cacheTtl` está entre `#cacheLiveSection` y `#cacheHistorySection`; su etiqueta dice «por provincia (no afecta al resto)» |
| 7.5 | Tarjeta de actualización con versión, botones y cambios actuales | ✅ | — | `#checkUpdateBtn`, `#downloadUpdateBtn` y `#showChangelogBtn` existen; `#updateBanner` arranca oculto; `#currentChanges` visible con «Cambios de la versión N» y contenido |
| 7.6 | Buscar actualizaciones con la versión al día | ✅ | — | `#updateStatus` termina en «Tienes la última versión.» y el botón se reactiva |
| 7.7 | Historial de cambios en modal | ✅ | — | Pulsa `#showChangelogBtn`: abre `#changelogModal` con ≥50 entradas, la primera con badge `vN` y tabla; foco en `#changelogClose`; Escape cierra y devuelve el foco al botón |

### 8. Mapa

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 8.1 | Mapa activo | ✅ | — | Leaflet inicializado, zoom > 0 |
| 8.2 | Cambio de estilo | ✅ | — | Selector cambia a satélite y vuelve |
| 8.3 | Vista por defecto | ✅ | — | `satellite` es la por defecto aunque no sea la primera opción |
| 8.4 | Orden del desplegable | ✅ | — | Los nombres de las 10 vistas van de A a Z |
| 8.5 | Catálogo completo | ✅ | — | Las 10 opciones del combo tienen capa configurada en `TILE_CONFIGS` |
| 8.6 | Respaldo de proveedor | ✅ | — | Los `urls` de una vista admiten ≥2 proveedores; si el principal falla (`tileerror` ×4) se usa el siguiente |
| 8.7 | Aplicación de vistas | ✅ | — | Todas las vistas se aplican al elegirlas (`selectedTile`) |
| 8.8 | Clave CARTO | ✅ | — | Las URLs de Calle y Oscuro llevan `?key=` (sin ella la marca de agua no dispara `tileerror`)
| 8.9 | Encuadre de toda la provincia | ✅ | — | Al cargar la provincia todos los marcadores quedan dentro de `map.getBounds()` y del contenedor visible; `fitMapToBounds()` invalida el tamaño antes de `fitBounds()` y difiere el encuadre con `flushPendingMapFit()` si el mapa estaba oculto |

### 9. Geolocalización

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 9.1 | Botón visible | ✅ | — | `#geolocBtn` presente en toolbar |

### 10. Búsqueda

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 10.1 | Input visible | ✅ | ✅ | `#search` presente en toolbar |

### 11. Popup del mapa

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 11.1 | Click en marcador | ✅ | — | Popup Leaflet se abre con `.popup-container` |
| 11.2 | Barra de tabs en popup | ✅ | — | `.popup-tabs` con dos botones |
| 11.3 | Dos tabs | ✅ | — | Información + Histórico |
| 11.4 | Tab activo por defecto | ✅ | — | Información es el activo inicial |
| 11.5 | Click en Histórico | ✅ | — | Se activa el tab Histórico |
| 11.6 | Histórico en popup | ✅ | — | Canvas dibuja gráfica o muestra error controlado |
| 11.7 | Volver a Información | ✅ | — | Click en Información reactiva el tab |
| 11.8 | Gráfica oculta y repintado | ✅ | — | Oculta (popup cerrado / otra pestaña) no pinta con tamaño de respaldo y `redrawPopupCharts()` la repinta al tamaño real |
| 11.9 | Click en fila desde la tabla | ✅ | — | Con el mapa oculto (`tab-table`) no se abre el popup; `STATE.selectedId` se conserva |
| 11.10 | Tabla → Mapa | ✅ | — | Al volver a `tab-map` el popup se abre ya medido (sin texto fuera del fondo blanco) |
| 11.11 | Enlace Cómo llegar | ✅ | — | `.station-route` apunta a `google.com/maps/dir?…&destination=lat,lng&travelmode=driving`, va dentro de `.station-head` y abre en pestaña nueva |
| 11.12 | Combustibles iguales a la ficha | ✅ | — | El `.dot` del popup mide y se ve igual que el de la tabla y el nombre va en negrita en dos columnas |
| 11.13 | ✕ grande y separada | ✅ | — | La ✕ del popup mide ≥20 px y deja ≥8 px de hueco con el botón «Cómo llegar» |
| 11.14 | Horario en Información | ✅ | — | Debajo de la dirección (`.station-horario` tras `.station-addr`), sin pestaña propia, y los días en negrita (`.horario-dias`) |
| 11.15 | `formatHorarioHtml()` | ✅ | — | Marca los días de uno o varios tramos, escapa HTML y cae a «Horario no disponible» si falta |
| 11.16 | Ficha y popup unificados | ✅ | — | `showDetail()` y `popupHtml()` generan el mismo bloque `.station-info` (cabecera, dirección, horario y combustibles; salvo los ids de la ficha) |
| 11.17 | Tipografía idéntica en ficha y popup | ✅ | — | Tamaño, peso, interlineado, familia y color calculados coinciden para título, ruta, dirección, horario, días y combustibles |
| 11.18 | Memoria de pestaña y filtros del histórico | ✅ | — | Al abrir otra estación el popup conserva la pestaña activa (Información/Histórico), los días y el combustible del histórico aunque no sea el filtro principal; `restorePopupState()`/`applyPopupTab()` lo aplican y la ficha recuerda también su combustible (`window._lastDetailFuel`) |

### 12. Persistencia tras F5

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 12.1 | Recargar página | ✅ | — | Provincia seleccionada se restaura desde localStorage |
| 12.2 | Toggle solo favoritos + F5 | ✅ | — | `STATE.showFavoritesOnly === true` se mantiene tras recargar |
| 12.3 | Cambiar TTL de caché a 24 h | ✅ | — | Se guarda `cacheTtl: 24` en `gasolineras_state` (localStorage) |
| 12.4 | Recargar tras cambiar el TTL | ✅ | — | El input, `STATE.cacheTtl` y el `push_config` de IndexedDB siguen en 24 h |

### 17. Seguridad de la presentación (XSS, SRI y secretos)

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 17.1 | `escapeHtml()` con etiquetas, comillas, `&`, `null` y `undefined` | ✅ | — | Escapa los cinco caracteres y devuelve `''` con nulos |
| 17.2 | `popupHtml()` con `Rótulo`/`Dirección`/`Localidad`/`Horario` maliciosos | ✅ | — | No crea nodos `img`, `b` ni `script`; el texto queda escapado |
| 17.3 | `doSort()` con una estación maliciosa | ✅ | — | Las dos tablas escapan marca, localidad y dirección |
| 17.4 | Logs de push y API con HTML | ✅ | — | Los visores no inyectan nodos y muestran el texto literal |
| 17.5 | Envío a Gemini y listado de modelos | ✅ | — | La clave va en `x-goog-api-key`; nunca aparece `?key=` en la URL |
| 17.6 | Carga de Leaflet | ✅ | — | CSS y JS con `integrity` SHA-256, `crossorigin` y `defer` en el JS |
| 17.7 | `offline.html` | ✅ | — | Sin `href="javascript:"`; reintenta con un botón |

### 18. Correcciones de bugs (#17)

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 18.1 | Contexto de IA con una favorita cargada | ✅ | — | Incluye sus precios reales, no «(sin precios)» |
| 18.2 | Vista «Ambos» con 5 filas y 2 por página | ✅ | — | Pinta 2 filas en la pág. 1 y 1 en la 3 |
| 18.3 | Respuesta 5xx de la API en el SW | ✅ | — | Solo se cachea si `res.ok` |
| 18.4 | Suscripción push | ✅ | — | Se lee del navegador (`getSubscription`), no solo de localStorage |
| 18.5 | Chrome Built-in AI | ✅ | — | Usa `LanguageModel` + `initialPrompts`, sin la API retirada |
| 18.6 | Envío a Gemini con system + assistant | ✅ | — | Roles `user,model,user` y `systemInstruction` aparte |
| 18.7 | Histórico del popup con `STATE.historyDays = 30` | ✅ | — | La opción de 30 días aparece seleccionada |
| 18.8 | Campo «caída de precio» | ✅ | — | Nace en 14 días con mínimo 2 |
| 18.9 | Búsqueda «alcala» sobre «Alcalá» | ✅ | — | Coincide; campos vacíos no rompen |
| 18.10 | Descuento guardado como «Repsol» sobre «repsol» | ✅ | — | Se aplica igual |
| 18.11 | `open-favorite` de una favorita de Lugo | ✅ | — | Carga Lugo, abre la ficha y activa la tabla |
| 18.12 | `readAiMessages()` con error/info/warn | ✅ | — | Solo devuelve turnos `user`/`assistant` |
| 18.13 | `apiFetch()` | ✅ | — | Envía un `AbortSignal` con timeout de 30 s |

### 20. Rendimiento (#19)

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 20.1 | `debounce()` con tres llamadas seguidas + `cancel()` | ✅ | — | Solo ejecuta la última; `cancel()` descarta la pendiente |
| 20.2 | Escribir en `#search` | ✅ | — | No repinta al instante: un único render a los 200 ms |
| 20.3 | `mousemove` sobre la gráfica del detalle | ✅ | — | Repinta al entrar y al salir del punto, no en cada píxel |
| 20.4 | `mousemove` sobre la gráfica del popup | ✅ | — | Misma regla con `chartHoverKey` |

### 21. Marcadores reutilizados (#19, parte 2)

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 21.1 | Dos `updateMarkers()` seguidos con el mismo filtro | ✅ | — | Devuelve las mismas capas y retira solo la estación filtrada |
| 21.2 | `render()` con los mismos IDEESS pero `STATE.data` nuevo | ✅ | — | Reutiliza la capa y actualiza el SVG del icono (color nuevo) y el popup |
| 21.3 | Cambiar `STATE.selectedId` | ✅ | — | Mismo marcador con icono de 34 px y clase `selected` (halo amarillo) |
| 21.4 | Marcar y desmarcar una estación como favorita | ✅ | — | Mismo marcador; el SVG gana `polygon.fuel-pump-fav` (`#f9a825`, grande y sobresaliendo por la esquina) al marcarla y lo pierde al desmarcarla |

### 22. IndexedDB compartida y progreso del histórico (#19, parte 2b)

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 22.1 | `openDB()` tres veces con operaciones entre medias | ✅ | — | Devuelve la misma conexión y el valor escrito se lee |
| 22.2 | Dos `render()` seguidos sin cambiar filtro/combustible/descuentos | ✅ | — | Conserva el DOM de `#legend`; al cambiar un descuento, lo recalcula |
| 22.3 | Histórico de 7 días con `onProgress` | ✅ | — | Avisa por tandas de 5 y termina en `done === total === 7` |

### 23. Renderer único de gráficas y estilos (#20)

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 23.1 | `drawPriceChart()` y `drawPopupPriceChart()` sobre el mismo canvas | ✅ | — | Mismo renderer: `_chartCompact` false/true, 3 puntos y hover activo; el popup repinta por su función pública |
| 23.2 | Renderizar logs vacíos, con entradas y un popup | ✅ | — | El HTML generado usa clases CSS, sin atributos `style=` |

### 24. Accesibilidad y teclado (#18)

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 24.1 | Leer `aria-label` de los controles de icono y filtros; abrir/cerrar el buscador | ✅ | — | Todos tienen etiqueta y `aria-expanded` cambia con el estado |
| 24.2 | Llamar a `locateUser()` con geolocalización que falla | ✅ | — | El error aparece en `#infoText` y no se llama a `alert()` |
| 24.3 | Abrir el comparador, ciclar Tab y cerrar con Escape | ✅ | — | El foco entra en `#compareClose`, cicla dentro y vuelve al botón 🧮 |
| 24.4 | Enfocar una fila de la tabla y pulsar Enter | ✅ | — | La fila tiene `tabindex="0"` y abre el panel de detalle |
| 24.5 | Disparar `touchstart`/`touchend` sobre una gráfica | ✅ | — | Aparece el tooltip con el dedo y se borra al soltar |
| 24.6 | Mostrar un error de carga con `setInfoText(…, true)` y luego un mensaje normal | ✅ | — | `#infoText` lleva la clase `.error` con color rojo (`rgb(198, 40, 40)`) y la pierde al volver a un mensaje normal |

### 25. Logos de marca (mapa, tabla, ficha y popup)

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 25.1 | `brandLogoSlug()` con alias, prefijos, tildes, mojibake y marcas sin logo | ✅ | — | `BP NASSICA 365` → `bp`, `BONÀREA` → `bonarea`, `REPSOL ENERG�DA` → `repsol`, `GM OIL`/`PETROCAT`/`LA HAMBRE` → `null` |
| 25.2 | `brandBadgeHtml()` y `brandBadgeDims()` con logo, favorita, chapa oscura y sin logo | ✅ | — | El logo va dentro del SVG con el borde del semáforo; Fantasma cae al surtidor; `farruco` usa chapa `#1f2933`; el ancho crece con el `ratio` y no con las marcas sin logo |
| 25.3 | Render con una estación con logo y otra sin logo | ✅ | — | El logo aparece en `#tableBody`, `popupHtml()`, `#detailBrand` y `stationIcon()`; la estación sin logo usa el surtidor (`svg.fuel-pump`) |
| 25.4 | Abrir Config y leer `.config-legal` | ✅ | — | El aviso dice que los logos son marcas registradas, que no hay afiliación y que la AGPLv3 no cubre los logos; enlaza a `icons/brands/SOURCES.md` y a la vía de retirada |

### 26. Seguimiento GPS en tiempo real

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 26.1 | Pulsar `#liveGpsBtn` con `watchPosition` simulado | ✅ | — | Arranca un solo `watchPosition` con `enableHighAccuracy`, cambia `aria-pressed`/`aria-label` y `STATE.liveGpsActive`/`liveGpsFollowing`; el botón 📍 sigue existiendo |
| 26.2 | Entregar la primera posición (con rumbo) | ✅ | — | Crea `STATE.liveGpsMarker` (`.gps-marker` con `.gps-pulse` de halo pulsante —también con `reducedMotion: reduce`, duración 1.8 s e infinito— y `.gps-arrow` de 24 px a `rotate(90deg)`, caja 72×72 y sin `.gps-dot`) y `STATE.liveGpsAccuracy` (radio 25 m), ambos en el mapa; el botón lleva `.gps-btn-dot`; centra con `setView` y no llama a `render()`, ni toca `STATE.userLat`/`STATE.userLng`/`STATE.userMarker` |
| 26.3 | Entregar más posiciones (sin rumbo y con rumbo 180) | ✅ | — | Reutiliza el mismo marcador, círculo y nodo `.gps-arrow`; sin `heading` deduce la dirección del desplazamiento (~323° hacia el noroeste) y con rumbo 180 gira a `rotate(180deg)`; actualiza latitud/precisión y hace `panTo` una vez |
| 26.4 | Disparar `dragstart` en el mapa, pulsar `#liveGpsRecenter` y luego `#liveGpsBtn` | ✅ | — | Arrastrar pausa el centrado y muestra 🎯 (con `aria-label`); las posiciones ya no mueven el mapa; 🎯 reanuda con `setView`; el botón detiene el seguimiento, llama a `clearWatch`, retira las capas, quita la clase `active`, mantiene `.gps-btn-dot` y deja `aria-pressed="false"` sin tocar la ubicación de cercanas |
| 26.5 | Simular permiso denegado, ocultar/mostrar la pestaña y navegador sin geolocalización | ✅ | — | Permiso denegado detiene el watch y avisa en `#infoText` en rojo; al ocultar se llama a `clearWatch` y al volver se reanuda `watchPosition`; sin soporte avisa «no soportado»; sin `alert()` |
| 26.6 | Medir el `font-size` de `#liveGpsBtn` frente a `#geolocBtn`, la animación del punto y el orden de grupos/hermanos en la toolbar | ✅ | — | El punto azul del botón (doble círculo, más pequeño) es más grande que el 📍 y estático (`animation-name: none`); la caja de km va justo después del 📍 (`geolocBtn.nextElementSibling === maxDistance`), el GPS justo a la derecha de la caja y el grupo Marca es el hermano siguiente del grupo de acciones (a la derecha del GPS); los tests 26.2–26.4 comprueban que la flecha del mapa se deduce del desplazamiento (~323°) sin `heading`, gira con la brújula (`90deg`, `180deg`) y el marcador y el nodo de la flecha se reutilizan |

## Resultados actuales

**322 tests — 322 ✅ 0 ❌**

| Grupo | HTTP | file:// |
|-------|------|---------|
| Carga | 1 ✅ | 1 ✅ |
| Toolbar | 1 ✅ | 1 ✅ |
| Tabs (visibles) | 1 ✅ | 1 ✅ |
| Inicial (mensaje) | 1 ✅ | 1 ✅ |
| Provincias | 2 ✅ | — |
| Datos | 1 ✅ | — |
| Filtros | 1 ✅ | — |
| Tabs (clase+panel+btn) | 1 ✅ | 1 ✅ |
| Tabla | 5 ✅ | — |
| Detail | 4 ✅ | — |
| Histórico | 4 ✅ | — |
| Ambos | 3 ✅ | — |
| Config | 7 ✅ | 1 ✅ |
| Mapa | 10 ✅ | — |
| Geo | 1 ✅ | — |
| Búsqueda | 1 ✅ | 1 ✅ |
| Popup | 19 ✅ | — |
| Persistencia | 6 ✅ | — |
| Caché (limpiar caché borra de verdad) | 1 ✅ | — |
| Push Notifications | 8 ✅ | — |
| Helpers (norm/parsePrice/comparePrices) | 14 ✅ | — |
| Chat IA (sección 15) | 129 ✅ | — |
| Ring logs (sección 16) | 11 ✅ | — |
| Seguridad (sección 17) | 7 ✅ | — |
| Correcciones de bugs (#17) | 13 ✅ | — |
| Rendimiento (#19) | 4 ✅ | — |
| Marcadores reutilizados (#19) | 4 ✅ | — |
| IndexedDB y progreso (#19) | 3 ✅ | — |
| Renderer único y estilos (#20) | 2 ✅ | — |
| Accesibilidad y teclado (#18) | 6 ✅ | — |
| Seguimiento GPS (sección 26) | 6 ✅ | — |
| Build (sección 18) | 10 ✅ | — |
| Comparador de litros (sección 19) | 8 ✅ | — |
| Histórico inmutable, purga y ficha de caché (sección 19) | 16 ✅ | — |
| Logos de marca (sección 25) | 4 ✅ | — |
| **Total** | **315 ✅** | **7 ✅** |

## 15. Chat IA (automatizado)

Requiere la página real, pero **no** la API: `window.fetch` se sustituye en
`page.evaluate` (no con `page.route`, porque la página tiene Service Worker y
las peticiones que este intercepte nunca pasan por el interception de
Playwright). Solo se deja pasar lo que no sea `api.llm7.io` ni un `workers.dev`
(mockeado).

Cubierto: proveedor LLM7 sin clave (`Bearer unused`), `listModelsNoAuth` (su
`GET /models` rechaza `Authorization` en el preflight), `aiApiKey()`,
`isAiProviderReady()`, `updateAiStatus()`, `parseModels()` (filtro de `tier` y
exclusión del 401), `defaultModel` presente y elegido en el desplegable,
prefijos de clave, `xorDecryptBase64()` roundtrip, `AI_NON_CHAT_RE`,
`AI_MODEL_ERROR_RE`, `aiHttpError()`, `refreshAiModels()` (con y sin caché),
persistencia y borrado de la caché, `invalidateAiModelsCache()`, exclusión de
`chrome-nano`, `warnAiModelUnavailable()` con su botón, botón 🔄, degradación
cuando `/models` falla (500 y red caída), invalidación al cambiar la clave, y
`send()` con `max_tokens` y respuesta vacía por *reasoning*.

**Orden alfabético y último modelo** (5 tests nuevos): `populateAiModelSelect()`
pinta la lista fija + el catálogo remoto en orden alfabético (por la etiqueta,
con `localeCompare(…, 'es')` insensible a mayúsculas), sin selección previa
elige el `defaultModel` y no la primera opción alfabética, `handleAiSend()`
guarda el modelo enviado como el último de su proveedor en
`gasolineras_ai_last_models`, y al poblar de nuevo se restaura ese último modelo
—aunque venga del catálogo remoto— o se vuelve al `defaultModel` si ya no existe
en la lista.

**Prompts rápidos** (6 tests nuevos): Config → IA → pestaña Prompts tiene 5
`textarea` y guarda lo introducido, las cajas crecen en vertical con varias
líneas, solo los prompts rellenos generan botón (icono + número) a la izquierda
de la papelera, y pulsar uno lo ejecuta directamente en todos los proveedores
visibles.

**Formato de la respuesta (5 tests nuevos)**: el Markdown que devuelve el modelo
se pinta con `renderAiMarkdown()` en vez de verse literal en un bloque —títulos
(`#`), `**negrita**`, `*cursiva*`, párrafos y `<br>` por salto de línea—, y las
listas, el código (con y sin cerrar), los enlaces y las tablas se convierten a
HTML. El texto del usuario y el del modelo se escapan (`<img onerror>` no llega
a ejecutarse), `data-raw` conserva el Markdown original para que
`getMessagesForProvider()` lo reenvíe y `editAiMessage()` lo recupere en el
input (antes mandaba el HTML renderizado y el ✎ del botón de editar).

**Marca de agua (2 tests nuevos)**: `handleAiSend()` cronometra la llamada al
modelo y `addAiMessageMeta()` añade `<div class="ia-msg-meta">⏱ modelo · tiempo</div>`
como último hijo del mensaje; el test manda un `send()` que tarda 150 ms y
comprueba que aparece el modelo, el tiempo, que no se cuela en
`getMessagesForProvider()` y que el Markdown de la respuesta sigue pintándose.

**Fecha y hora (2 tests nuevos)**: los mensajes de usuario y asistente llevan
`<div class="ia-msg-time">🕐 dd/mm/aaaa hh:mm</div>` con el instante del envío o
de la respuesta; el test fija una fecha, comprueba el formato, que `ts` viaja en
el array de `localStorage` y se reconstruye con `restoreAiChatHistory()`, y que
la marca no entra en `data-raw` (el modelo no la recibe).

**Pestañas de IA ocultables (5 tests nuevos)**: Config trae 7 casillas (por
defecto todas marcadas), al desmarcar un proveedor se ocultan su pestaña y su
panel sin tocar el activo, si se oculta el activo se salta a la primera visible
con su panel, no se puede ocultar la última visible (la casilla se revierte y el
hint avisa) y al restaurarlas vuelven las 7 sin paneles ocultos.

**Historial de conversación por proveedor (4 tests nuevos)**: al enviar se
guarda la conversación en `localStorage` en una **clave propia por pestaña**
(`gasolineras_ai_chat_<proveedor>`) sin tocar la de los demás; los mensajes
internos (error) no se cuelan en el historial; al vaciar el contenedor y
llamar a `restoreAiChatHistory()` el chat se reconstruye con el Markdown
renderizado y el botón ✎; y hay un botón 🗑 por pestaña que borra su clave,
vuelve al mensaje de bienvenida y deja intacta la de otro proveedor.

**NVIDIA vía proxy** (25 tests nuevos): tab/panel y los 8 ids presentes, es el
único `viaProxy` con rutas relativas, sin clave en el navegador (ni campo, ni
prefijo, ni blob cifrado), `normalizeAiProxyUrl()` (añade `https://`, quita la
barra), estado del panel con y sin proxy, `send()` al Worker sin `Authorization`
y con `max_tokens: 2048`, respuesta vacía por *reasoning* y 404 propagado,
catálogo pedido al proxy con filtro de embeddings, unión con la lista fija,
invalidación al cambiar la URL, persistencia normalizada en `localStorage` y
`reason: 'nokey'` sin URL.

**Contexto histórico para el modelo** (7 tests nuevos): la sección
`=== HISTÓRICO DE PRECIOS` se genera con la serie fechada de la gasolinera
nombrada (10 puntos), el resumen con actual/mín/máx/media/variación y nº de
días, favoritos y más baratas incluidos, la tendencia provincial y las mayores
subidas/bajadas, y **no** se descarga nada si la pregunta no usa palabras clave
ni nombra una marca (`AI_HISTORY_WORDS`).

**Diagnóstico del proxy de NVIDIA** (5 tests nuevos): `aiProxyDiagnostics()`
clasifica el `GET /v1/models` sin coste de tokens en `dns` (host que no
responde, con la forma de URL que hay que pegar), `notfound` (host que responde
sin Worker), `nokey` (Worker sin `NVIDIA_API_KEY`), `badauth` (401/403), `quota`
(429) y `ok` con el nº de modelos; existen `iaProxyTestBtn` e
`iaProxyTestStatus`; y tanto el `send()` del chat como `fetchAiModels()`
devuelven un error descriptivo en vez de `Failed to fetch`.

**URL del proxy inválida** (11 tests nuevos): `aiProxyUrlIssue()` devuelve
`nosubdomain` para el valor de ejemplo (`petrol-nvidia-proxy.workers.dev` no
puede existir: Cloudflare publica `<worker>.<subdominio-cuenta>.workers.dev`),
`placeholder` para lo de `<…>` de la documentación, `invalid` para una URL que
ni parsea —incluido el caso en que Chromium **no** lanza y percent-codifica los
espacios (`mi%20proxy`)—, `nourl` para la vacía y `''` para una URL real o sin
esquema (que `normalizeAiProxyUrl()` arregla). Con el valor de ejemplo NVIDIA
queda **no listo**, no se hace **ni una petición**, el estado del panel avisa, el
campo de Config se marca en rojo, el desplegable de modelos rotula el motivo y
los errores del chat y del catálogo llevan la explicación en vez de
`NetworkError`. El botón 🔎 Probar responde `invalidurl` sin tocar la red para
ejemplo y placeholder; con una URL con subdominio el campo se marca en verde.
Los tests que necesitan un proxy funcional usan `petrol-nv.mi-cuenta.workers.dev`
(4 etiquetas), porque con 3 el proveedor ya no está listo.

**Rango de días del histórico** (4 tests nuevos): `resolveAiHistoryDays()`
entiende "60 días", "21 jornadas", "6 semanas", "3 meses" y "1 año"; acota al
rango de la app (1 día → 7, 400 días → 180) y sin cifra usa `STATE.historyDays`;
`HISTORY_DAYS_OPTIONS` coincide con los `<option>` del modal de detalle y del
popup del mapa; el rango pedido llega al contexto (60 jornadas) y al pedir 7
días se recorta la caché de 60 **sin nuevas peticiones**; con el modal de
histórico abierto la IA usa su combustible (`#historyFuel`).

Verificado además fuera de la suite, contra la API real sin clave: catálogo de 4
modelos, caché reutilizada sin peticiones y respuesta correcta con datos de la
provincia.

## 16. Ring logs (automatizado)

Los dos logs de actividad comparten `createRingLog(max)` de `js/storage.js`
(11 tests). Cubierto:

- `createRingLog(3)` conserva las **últimas N** entradas y descarta la más antigua,
  `all()` devuelve una **copia** (mutarla no toca el ring), `load()` recorta a N y
  `clear()` vacía
- `logPushEvent()` **no lanza**: antes, tras migrarlo al ring, quedaba una línea
  que usaba el array viejo y petaba con `ReferenceError` en cada evento
- El render del log de push muestra **del más reciente al más antiguo** y
  `clearPushLog()` vacía la UI
- La restauración desde `localStorage` funciona: se siembran 45 entradas de API,
  `load()` las recorta a 30 empezando por la correcta y el render muestra la más
  reciente. Ojo: `API_LOG_RING`/`PUSH_LOG_RING` son `const` de nivel superior, así
  que **no** existen en `window` y hay que referenciarlas por su identificador
- **Resumen del log de API** (4 tests nuevos): `apiFetch()` registra `OK` con el
  nº de estaciones de `ListaEESSPrecio` y la ruta corta; un `200` con la lista
  vacía se registra como **KO** con `0 estaciones` (`empty: true`, contador en
  ámbar); los listados por array cuentan `N regs.`; un `503` y un fallo de red se
  registran como KO con `HTTP 503` o el mensaje del error. `apiResponseSummary()`
  clona la respuesta para contarla sin consumir el cuerpo del llamante

## 17. Build (automatizado, sin navegador)

Lee los ficheros del disco antes de lanzar Chromium (10 tests):

- La lista `ASSETS` de `sw.js` cubre **todo** lo que referencian `index.html`,
  `manifest.json` y los logos de `icons/brands/` (los `src`/`href` del HTML,
  el `"src"` de los iconos del JSON y todos los ficheros de `icons/brands/`,
  recortando el `?v=` de query). Se comprueba con el mismo criterio que
  `scripts/sync-sw-assets.mjs`, así que el precaché no puede quedarse desfasado
  en silencio
- Cada logo declarado en `BRAND_LOGOS` (`js/brand-logos.js`) existe en
  `icons/brands/` y está precacheado en `ASSETS`
- Todo lo que el SW importa con `importScripts` está precacheado (si no, el SW
  arranca sin esas funciones)
- `APP_VERSION` y `BUILD_TIME` existen y `BUILD_TIME` tiene formato `aaaammdd-hhmmss`
- Los iconos del `manifest.json` llevan `?v=<APP_VERSION>`: sin la query Chrome
  (sobre todo Android) reutiliza el bitmap del icono cacheado por URL y el
  lanzador se queda con la imagen antigua. Lo escribe `bump-version.mjs`
- Los cinco módulos de IA (`ai-providers`, `ai-config`, `ai-context`,
  `ai-markdown`, `ai-chat`) se cargan **en ese orden** antes de `compare.js` y
  `main.js`, y todos llevan cabecera SPDX. Sin el test, reordenar los scripts
  rompería el arranque (son scripts clásicos que comparten ámbito global)
- `version.json` coincide con `APP_VERSION` y `BUILD_TIME` de `sw.js`: lo
  escribe `bump-version.mjs` y es lo que compara `js/update.js` para saber si
  hay una compilación publicada más nueva
- El `CHANGELOG.md` contiene la entrada `- Versión **N**.` de la versión actual
  y está precacheado en `ASSETS` (así el visor del historial funciona offline)
- El `install` del SW no llama a `skipWaiting()` (la compilación nueva espera a
  que el usuario acepte), atiende el mensaje `SKIP_WAITING` y consulta
  `version.json` desde la red
- **La documentación sigue sincronizada con el código**: `checkDocs()` (de
  `scripts/check-docs.mjs`) valida que los símbolos citados en `AGENTS.md` y
  `docs/dev/*.md` existen, que las rutas y enlaces no están rotos, que los
  comandos `npm run` tienen script y que las cifras declaradas (días de
  histórico, TTL, rings, tarjetas, paneles…) cuadran. Es la red que impide que
  el split de documentación se pudra en silencio

## 18. Comparador de precios por litros (automatizado)

El comparador vive en `js/compare.js` y se prueba con **datos sembrados** en
`STATE.data` (los tests de caché dejan la provincia vacía), así que no depende
de la red. 8 tests:

- Botón `#compareBtn` visible, con **solo el icono 🧮**, inmediatamente después
  de `#pushNotifBtn` en el toolbar
- Sin favoritas: el modal se abre, avisa de que no hay favoritas, desactiva el
  contador, **no deja el foco en los litros** (no salta el teclado) y se cierra
- Con 5 favoritas: una tarjeta por cada una, **de más barata a más cara**,
  marcando la primera (`.cheapest`) y la última (`.priciest`)
- Con 50 L los totales son exactamente el doble que con 25 L (tolerancia 0,01 €)
- El litraje se guarda en `gasolineras_state` (`compareLiters`)
- El contador de favoritas baja a 2 y sube a 3, y el DOM lo refleja
- Usa el combustible del filtro activo (`getSelectedFuelName()`) y se cierra con ✕
- Con filtro de combustible entran **todas** las favoritas que tienen precio para
  ese combustible (aunque pasen de la 5.ª) y el límite manual se aplica sobre
  esas, no sobre el orden de favoritas

Al terminar se restauran favoritas, datos, combustible, litros y contador.

## 19. Histórico inmutable, purga y ficha de caché (automatizado)

16 tests sin depender de la red: las peticiones de histórico se mockean con
`window.fetch` y las claves de prueba (`*_TEST_*`) se borran al terminar.

**Histórico (`hist_`)**
- Una fecha con precios **no se vuelve a pedir** (ni con 🔄) y su contenido no
  se sobrescribe: lo publicado es inmutable
- Un `200` con `ListaEESSPrecio: []` **no** se guarda como precio; se apunta
  `histfail_` con su reintento
- Un `503` tampoco escribe histórico y se marca con `reason: 'http'`
- `HISTORY_FETCH_STATS` distingue `received` / `empty` / `errors`
- 🔄 reintenta los huecos, escribe el `hist_` que faltaba y borra su `histfail_`
- `pruneHistoryCache()` borra lo **estrictamente anterior** a
  `hoy − HISTORY_RETENTION_DAYS` (con su `histmeta_`) y conserva justo el límite

**Ficha de Config → Caché**
- `formatBytes()` (0 B · 1,5 kB · 1,4 MB, coma decimal)
- Resumen con nº de entradas y tamaño
- Datos vivos con estaciones y **caducidad** (`prov_*` y `provinces_list`)
- Histórico por fecha con estaciones/tamaño y «sin datos» para `histfail_`
- Borrar una fecha elimina `hist_` **y** `histmeta_`
- Las claves de IA se muestran como «🔒 N claves guardadas», nunca el JSON

**API**
- Un `503` en `apiFetch()` enciende `#apiStatus` («no responde»)
- La siguiente respuesta correcta lo apaga

**Respaldo con caché caducada**
- Una entrada caducada (`prov_*` o `provinces_list`) no se borra al leerla: `getCachedProvinceData()`/`getCachedProvinces()` devuelven `null` sin `allowStale` y los datos con `{ allowStale: true }`, y siguen estando en IndexedDB como respaldo

## 13. Validación de claves IA (verificación manual asistida)

No automatizado en `full_test.mjs` (requiere el módulo real de IA). Verificado con Playwright evaluando `js/ai-chat.js` en la página.

| # | Acción | Resultado esperado |
|---|--------|-------------------|
| 13.1 | `tryDecryptDefaultKeys('roiroi')` | `{ keys, invalid: [] }` — 4/4 válidas |
| 13.2 | `tryDecryptDefaultKeys('malaclave')` | `null` — "❌ Contraseña incorrecta", no persiste nada |
| 13.3 | `tryDecryptDefaultKeys('roiroix')` | 3 válidas + `[openrouter]` en `invalid` (detección por proveedor) |
| 13.4 | Clave `AQ.…` en `#iaKeyGoogle` | `❌ Formato de clave incorrecto para google (debe empezar por AIza)` |
| 13.5 | Clave `sk-or-v1-…` en `#iaKeyGroq` | `❌ Formato de clave incorrecto para groq (debe empezar por gsk_)` |
| 13.6 | Vaciar un campo de clave | No se persiste `""`; `loadAiApiKeys()` no lo contiene |
| 13.7 | Cargar claves correctas + F5 | `✅ Claves cargadas desde almacenamiento`, botón "Volver a cargar" visible |
| 13.8 | `defaultModel` en el desplegable | Presente entre las opciones y marcado como elegido (el orden es alfabético) |

## 14. Push Notifications

| # | Acción | HTTP | file:// | Resultado esperado |
|---|--------|------|---------|-------------------|
| 14.1 | Botón 🔔 visible | ✅ | ✅ | `#pushNotifBtn` visible en toolbar |
| 14.2 | Suscripción | ✅ | — | Click 🔔 → localStorage tiene `gasolineras_push_subscription` |
| 14.3 | Status verde | ✅ | — | `#pushNotifStatus` texto "✓ Notificaciones activas" |
| 14.4 | Config inputs | ✅ | ✅ | `#checkInterval` + `#priceFallDays` visibles en Config tab (con los bloques abiertos) |
| 14.5 | Favorito en IndexedDB | ✅ | — | `toggleFavorite(id)` → IndexedDB store `favorites` contiene `{ id, provinceName, provinceId, brand }` |
| 14.6 | checkPrices ignora caché | ✅ | — | Mockear API: `fetchProvinceData` previa (llena caché) → `checkPrices()` llama API igualmente |
| 14.7 | Caché actualizada tras check | ✅ | — | `getCachedProvinceData(prov)` timestamp se refresca tras `checkPrices()` |
| 14.8 | Test notification sin error | ✅ | — | Click `#pushNotifTestBtn` → sin errores en consola |
| 14.9 | SW notificationclick URL matching | ✅ | — | `new URL(client.url).pathname` === `scopePath` evaluado como correcto |
| 14.10 | Unsubscribe desregistra periodicSync | ✅ | — | Click 🔔 estando suscrito → `periodicSync.getTags()` vacío |

**Notas**:
- Tests 14.1-14.10 automatizados en `full_test.mjs`
- 14.9 se evalua inyectando lógica en page context (no requiere notificación real)
- Para testing manual sin esperar X horas, ver [PUSH_NOTIFICATIONS.md](./PUSH_NOTIFICATIONS.md)

## Bugs conocidos y fixes aplicados

| Bug | Síntoma | Fix |
|-----|---------|-----|
| Dropdown marcas bajo el mapa | `#brandFilterWrap` con `position: relative` creaba stacking context incorrecto; dropdown `position: absolute` quedaba detrás del mapa | Dropdown movido a raíz de `.app`, reposicionado con `position: fixed` + `getBoundingClientRect()` en JS. `z-index: 10000` |
| `.bottom-tabs` z-index sin efecto | `z-index: 100` sin `position` no funciona en CSS | Añadido `position: relative` |
| `noProvinceMsg` oculto por especificidad | Selector `.content #noProvinceMsg` insuficiente | Cambiado a `#noProvinceMsg` con mayor especificidad |
| `setActiveTab()` borraba clase `no-province` | `className = 'content'` sobreescribía clases existentes | Usar `classList.add`/`remove` |
| `fn` undefined en tabla Ambos | Faltaba `const fn = getSelectedFuelName(d)` en la función map | Añadida declaración |
| `self.registration.showNotification()` en página | TypeError al mostrar notificación desde `checkFavoritePrices()` | Reemplazado por `navigator.serviceWorkerContainer.ready.then(r => r.showNotification(...))` |
| Comparación incorrecta de precios | `checkFavoritePrices()` comparaba `oldestPrice` vs `latestPrice` (ambos histórico) en vez de `currentPrice` vs `oldestPrice` | Ahora compara precio actual vs histórico |
| Código muerto en `checkFavoritePrices()` | Variable `currentData` construida con fetch+parse HTML pero nunca usada | Eliminado bloque redundante |
| `navigator.serviceWorker.controller` null | TypeError si SW no ha activado al suscribirse | Añadido null check en `push-notifications.js` |
| Validación global de prefijos de clave IA | `tryDecryptDefaultKeys()` usaba una lista global (`['AIza','AQ.','gsk_','cMHt','sk-or-']`): una clave del proveedor equivocado pasaba como "contraseña correcta" y solo fallaba al enviar | `AI_KEY_PREFIXES` por proveedor + `isAiKeyFormatValid()`; devuelve `{ keys, invalid }` y no persiste las inválidas |
| Modelos de IA obsoletos | 11 de 15 modelos devolvían 404 / no existían / eran de pago; los 4 chats fallaban | Listas resucitadas y verificadas contra las APIs reales (ver `CHANGELOG.md` 2026-09-26) |
| "Limpiar caché" no borraba nada | `dbGetAllKeys()`/`dbDelete()` sin el nombre del store → `NotFoundError` que el `catch` resolvía en silencio | `storeName` siempre primero; test que siembra claves `prov_*`/`hist_*` y comprueba que desaparecen |
| Log de push muerto | Quedó `if (PUSH_LOG.length > 30)` al migrar al ring: `ReferenceError` en cada `logPushEvent()` | Línea eliminada; test que registra dos eventos y comprueba la UI |
| Logs vacíos tras F5 | La restauración usaba `window.API_LOG_RING` y las `const` de nivel superior no existen en `window` | Se referencian por identificador; test con 45 entradas sembradas y recorte a 30 |
| `icons/icon-512.svg` fuera del precaché | El sync de assets solo leía `index.html`, y ese icono solo está en `manifest.json` | El sync lee también `manifest.json`; test que compara `ASSETS` con ambas fuentes |
| Histórico del SW con fechas desordenadas | Su `sort()` de `dd-mm-aaaa` como texto y sin el unary `+` del año | `sortHistoryDates()` compartido en `js/history.js`, importado por el SW |
| Buscador repintando por tecla | Cada `input` de `#search` llamaba a `render(false)` y recorría tabla, mapa y «Ambos» | `debounce(..., 200)` en `main.js`: un render cuando el usuario deja de escribir |
| Gráficas repintadas por píxel | Cada `mousemove` volvía a dibujar la gráfica entera aunque el punto señalado no cambiara | `chartNearestPoint()` + `chartHoverKey()` en `chart-core.js`; solo repinta al cambiar de punto o al salir |
| Marcadores con precios viejos tras 🔄 | El guard solo comparaba los IDEESS: con las mismas estaciones no se repintaban colores ni popups | Firma con `STATE.selectedId` + referencia de `STATE.data`; `updateMarkers()` actualiza las capas existentes in situ |
