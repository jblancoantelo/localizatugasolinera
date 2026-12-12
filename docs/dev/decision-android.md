# Decisión: app Android nativa descartada

Registro del análisis que llevó a **no** construir una app Android nativa y a
mantener la PWA como único producto. Aquí queda lo que se auditó, lo que se
midió, el contraste con los documentos de arquitectura que se redactaron y el
motivo de la decisión.

No hay código asociado: el proyecto Android se abandonó antes de la primera
fase y su repositorio se borró. Este documento conserva las conclusiones y el
plan, por si algún día se retoma.

## Resumen ejecutivo

- Se evaluó una app **nativa** (Kotlin + Compose) con paridad estricta con la
  web, sin IA y sin backend, distribuible en Google Play.
- Se auditó la web, se midió la API del Ministerio y se contrastaron **diez
  documentos** de arquitectura externos.
- La conclusión técnica era viable: el plan llegó a detallarse por fases, con
  stack, caché y tests. La conclusión económica no lo era.
- El nativo solo aporta dos cosas que la web no tiene: **presencia en Play** y
  **alertas fiables en segundo plano**. Play se consigue igual con un TWA en
  días; las alertas no son el núcleo del producto.
- Con un solo desarrollador, el **doble mantenimiento** y los requisitos
  anuales de Play no se justifican.
- Decisión (12/12/2026): **abandonar el APK nativo**, quedarse con la PWA y
  dejar escritas las vías de retorno.

## Contexto

- Producto actual: PWA en
  https://jblancoantelo.github.io/localizatugasolinera/ (project site de GitHub
  Pages), licencia AGPL-3.0-only, un único desarrollador.
- Objetivo inicial del proyecto Android: paridad funcional con la web
  (**sin** la sección de IA), offline-first, sin servidor propio y publicación
  en Play más adelante.
- Restricciones reales: sin backend, sin cuenta de Play al empezar y sin
  presupuesto para infraestructura.

## Punto de partida: qué hace hoy la web

| Área | Qué hay |
|---|---|
| Pestañas | Mapa, Tabla, Ambos, IA y Config |
| Combustibles | 10 en `FUEL_KEYS`, de los 23 campos `Precio*` que expone la API |
| Mapa | 10 vistas Leaflet (Esri, CARTO, OSM, CyclOSM, HOT, OpenTopo, NatGeo…), varias con clave |
| Histórico | 7–180 días (por defecto 14), caché inmutable, huecos y ficha por fecha |
| Filtros | búsqueda, combustible, provincia, localidad, marcas, distancia, favoritas y tamaño de página (30) |
| Descuentos | marca → céntimos por litro, con coincidencia exacta de `Rótulo` |
| Comparador | por litros y número de favoritas, resolviendo provincias cruzadas |
| Alertas | `checkPrices()` en `sw.js`: favoritas, subida/bajada, media o rachas, intervalo 1–24 h, ventana 2–90 días |
| Persistencia | 27 claves de estado más filtros recordados por provincia |
| Caché | catálogo por provincia con TTL de 12 h, refresco manual y borrados selectivos |
| Logs | dos rings: peticiones a la API y eventos de notificación |

La versión web en el momento del análisis era la 63.

## Los diez documentos externos y su destino

| Documento | Qué proponía | Destino |
|---|---|---|
| 00 · Plan maestro | Arquitectura multimódulo, fases y stack | Adoptado con correcciones: TTL de 30 min → 12 h, endpoint obsoleto y versiones desfasadas |
| 01 · Dominio | Modelos, `GeoMath`, cálculo de distancias | Adoptado; corregido el enum de **6** combustibles (la web soporta 10) |
| 02 · Red y persistencia | Retrofit o Ktor, Room, offline-first | Adoptado el enfoque; corregidos el histórico y el DTO |
| 03 · Seguridad | Keystore, Play Integrity, Tink | **Descartado**: solo existía para custodiar claves de IA |
| 04 · UI y mapas | Compose, MapLibre, agrupación de marcadores | Adoptado el clustering y el intent `geo:`; rechazados Esri, CARTO y los tiles públicos |
| 05 · Asistente IA | Chat, claves, proxy | **Descartado**: fuera de alcance |
| 06 · Segundo plano | WorkManager y alertas | Adoptado; corregido el modelo de alertas para reutilizar la caché de histórico |
| 07 · Tests y Play | Pirámide de tests y checklist de tienda | Adoptado; corregida la comprobación de 16 KB |
| 08 · Backlog | Issues ordenadas por fases | Adaptado, sin las de IA |
| AGENTS externo | Convenios de trabajo | Adoptado; corregidos el idioma (español) y la licencia |

## Contraste: coincidencias y choques

Coincidencias que se dieron por buenas: app nativa, offline-first, sin backend,
Room más WorkManager, MapLibre en lugar de Leaflet, agrupación de marcadores y
el riesgo legal de los tiles de terceros.

Choques y cómo se resolvieron:

| Punto | Lo que decían | La realidad | Resolución |
|---|---|---|---|
| TTL del catálogo | 30 min | 12 h por defecto y configurable | 12 h |
| Endpoint base | El antiguo de `minetur` | Devuelve 503; el vigente es `energia.serviciosmin.gob.es` | El vigente |
| Combustibles | 6 | 23 campos `Precio*`, 10 soportados por la web | 10 |
| Histórico | Provincia y día | 960 KB por día; por municipio y producto, entre 1 y 88 KB | Municipio y producto |
| Mapas | Esri, CARTO y tiles públicos | Sin licencia clara para Play | OpenFreeMap más IGN |
| 16 KB | Contar las `.so` alineadas | No demuestra la alineación | `zipalign -c -P 16` y `readelf` |
| Alertas | Web Push con servidor | No hay emisor en el repo | Notificaciones locales |
| Seguridad | Custodia de claves y atestación | Solo tenía sentido por la IA | Fuera |

### La paridad no estaba cubierta

Los documentos daban la paridad por hecha, pero la auditoría de la interfaz real
encontró once detalles que ninguno recogía:

| Detalle real de la web | Consecuencia |
|---|---|
| Filtros recordados por provincia (búsqueda, combustible, localidad, marcas, distancia, favoritas y página) | Modelo propio de filtros por provincia |
| 27 ajustes persistidos: orden, pestaña, estilo de mapa, centro y zoom, días, litros, TTL… | Estado completo con las mismas claves |
| Ficha con pestañas Info e Histórico | Se porta tal cual |
| Popup del mapa con pestañas y **7 días** por defecto (distinto del global de 14) | Se porta la diferencia |
| «X de Y días con datos» y tres mensajes de error distintos | Se portan literalmente |
| Precio de hoy superpuesto a la serie histórica | Se porta |
| Lista de todos los combustibles con punto de color y descuento aplicado | Se porta |
| Botones de prueba de notificación (bajada y subida) | Se portan, útiles para QA |
| Borrado de logs de API y de notificaciones | Se portan |
| Reset de filtros, tamaño de página, toggle de búsqueda, ubicación y refresco | Se portan |
| «Comprobar actualización» | No se porta: en Play las actualizaciones son automáticas |

### Hallazgos colaterales

- `priceFallDays` declara 3 en el HTML pero el valor efectivo es 14 en
  `js/db.js`; los documentos se fijaron en el 3 equivocado.
- No existe «modo nacional»: elegir «Todas» en el selector de provincia no
  carga nada. La app arranca sin datos hasta que se elige una provincia.
- La búsqueda web no pliega tildes: «avila» no encuentra «Ávila». En Android se
  habría corregido y documentado como mejora.
- La API responde UTF-8 correcto y sin caracteres de reemplazo. El `Rótulo`
  roto que se veía era la consola de PowerShell, no los datos.
- La API no envía gzip, ni ETag, ni Last-Modified: cada refresco descarga el
  payload completo.

## Datos medidos

Mediciones reales contra la API del Ministerio, con la base
`https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes/`:

| Petición | Tamaño | Tiempo | Estaciones |
|---|---|---|---|
| Nacional | 12.267.920 B | ~13 s | Todas |
| Provincia (Madrid, id 28) | 946.938 B | 1,2 s | 897 |
| Municipio 4354 y producto 4 (Madrid) | 88.381 B | 0,39 s | 230 |
| Municipio 4495 y producto 4 | 1.056 B | — | Pocas |
| Histórico de provincia y día | 960.609 B | — | — |
| Catálogo de productos | 2.760 B | — | — |

Conclusión: pedir por **provincia** el catálogo y por **municipio más
producto** el histórico reduce el consumo entre uno y tres órdenes de magnitud
frente al enfoque por provincia y día.

## Las tres vías

| | PWA | TWA | APK nativo |
|---|---|---|---|
| Presencia en Play | No | Sí | Sí |
| Alertas fiables sin servidor | No | No | Sí |
| UI y rendimiento nativos | No | No | Sí |
| Un solo código | Sí | Sí | No |
| Esfuerzo | Nada | Días | Ocho fases |
| Coste de tienda | Ninguno | 25 $ y 12 testers | 25 $ y 12 testers |
| iOS y escritorio | Sí | Sí | No |
| Actualizaciones | Instantáneas | Instantáneas | Revisión de Play |

Sobre las alertas: la PWA usa `periodicsync`, exclusivo de Chrome, que exige la
app instalada y engagement, y que Google documenta como mejor esfuerzo. Tiene
además un listener de push y una suscripción con `VAPID_PUBLIC_KEY`, pero **no
hay emisor**: en `workers/` solo vive el proxy de NVIDIA. El `setInterval` solo
corre con la página abierta. Es decir, hoy las alertas de la web no son
fiables, y el nativo con WorkManager sí lo sería, con un mínimo de 15 minutos y
sujeto a Doze.

Sobre el TWA: la verificación exige el fichero de enlaces de activos en la raíz
del origen (https://jblancoantelo.github.io/.well-known/assetlinks.json), no en
la ruta del proyecto. Al ser un project site hay que crear el repositorio de
usuario, usar un dominio propio o servir la web desde otro host.

## Decisión

Abandonar la app Android nativa.

Motivos, por orden de peso:

1. **La PWA ya es el producto completo**: mapa, tabla, histórico, favoritas,
   comparador, descuentos, ajustes, caché, logs y offline real.
2. **El nativo no añade función nueva**. Solo añade Play y alertas fiables.
3. **Play tiene una vía mucho más barata**: el TWA, en días y sin duplicar
   código.
4. **Doble mantenimiento con una sola persona** es el coste que no se puede
   pagar: cada cambio de la web habría que replicarlo, y la versión de Play se
   quedaría atrás.
5. **Requisitos anuales**: API objetivo 36 (obligatoria desde el 31 de agosto
   de 2026), alineación de 16 KB, R8 y `mapping.txt`, firma, política de
   privacidad, Data Safety y clasificación de contenido.
6. **Coste de oportunidad**: el tiempo del APK es tiempo que no va al producto
   que ya usan los usuarios.

La pregunta que decidió: **¿se van a mantener dos aplicaciones?** No.

## Qué se pierde y qué se gana

| Se pierde | Se gana |
|---|---|
| Listing en Play y sus reseñas | Un solo código y un solo sitio donde arreglar bugs |
| Alertas fiables en segundo plano | Cero mantenimiento duplicado |
| Icono adaptativo, canales, acciones y deep links | Actualizaciones instantáneas, sin revisión |
| Almacenamiento menos evictable que la caché del navegador | iOS y escritorio siguen cubiertos |
| Independencia del navegador y del fabricante | Cero coste de tienda y cero requisitos anuales |

## Cuándo revisar la decisión

- Play pasa de «ya vendrá» a objetivo con fecha.
- Las alertas de precio se convierten en el núcleo del producto.
- Aparece un colaborador dispuesto a mantener el código Android.
- El Ministerio publica push o una API por municipio más barata, que baje el
  coste del sondeo periódico.
- La PWA encuentra un techo que el navegador no puede superar (por ejemplo,
  ejecución en segundo plano real).

## Si se retoma

### Opción 1: TWA

Barata y sin duplicar código. Bubblewrap genera el proyecto Android desde
`manifest.json`, se firma un AAB y se publica el fichero de enlaces de activos
en la raíz del origen. No arregla las alertas y la experiencia sigue siendo web.

### Opción 2: emisor de Web Push

Un Worker pequeño con cron que envíe los avisos. Devuelve al problema del
servidor propio y de la custodia de claves VAPID, justo lo que se quería evitar.

### Opción 3: nativo, con el plan ya corregido

Ocho fases, con las decisiones que ya estaban cerradas:

| Fase | Contenido |
|---|---|
| 0 | Esqueleto, catálogo de versiones, CI con ktlint, detekt, lint y tests, comprobación real de 16 KB |
| 1 | Datos: Retrofit más OkHttp, `kotlinx.serialization`, Room, DataStore, catálogo por provincia con TTL de 12 h |
| 2 | Mapa: MapLibre con OpenFreeMap e IGN, seis estilos legales, agrupación de marcadores |
| 3 | Ficha e histórico por municipio y producto, caché inmutable, huecos y reintentos |
| 4 | Favoritas, comparador por litros y descuentos por marca |
| 5 | Ajustes, caché, logs y borrados selectivos |
| 6 | Alertas con WorkManager reutilizando la caché de histórico |
| 7 | Diseño visual definitivo |
| 8 | Documentación, firma, AAB y Play |

Decisiones cerradas del plan nativo, para no reabrirlas: `minSdk` 26, objetivo
36, identificador `com.localizatugasolinera`, seis estilos de mapa, histórico
por municipio y producto, fechas en `dd-mm-aaaa`, 16 KB verificado con
`zipalign` y `readelf`, y envío de posición solo si el usuario lo autoriza.
