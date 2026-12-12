# Roadmap / Ideas futuras

Ideas y mejoras exploradas para **Localiza tu Gasolinera**. No son compromisos de
entrega: es una lista viva de lo que podría venir. Lo ya entregado está en
[`CHANGELOG.md`](./CHANGELOG.md) (detalle técnico por release) y en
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
