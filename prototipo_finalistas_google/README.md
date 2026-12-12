<!-- SPDX-License-Identifier: AGPL-3.0-only -->
<!-- Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera -->
# Prototipo Finalistas Google · Síntesis Completa

Carpeta `prototipo_finalistas_google/` con **3 prototipos funcionales** que sintetizan lo mejor de todos los talleres de prototipos anteriores (`prototipo_finalistas`, `deepseekv4.1flashfree`, `bigpickle`, `glm5.3flash`, `musespark1.3free`, `mimov2.6flashfree`, `nemotron3.5supervlfree`, `nvidia_nemotron3.5supervl120ba12b`) y cubren **todas las funcionalidades actuales de `main`**.

## Shells incluidas

| # | Archivo | Enfoque |
|---|---------|---------|
| 01 | `finalista-01-pulso-mapa.html` | **Pulso & Mapa Vivo** (móvil una mano, mapa fullscreen, carrusel sincronizado, hoja arrastrable peek/half/full, Material 3) |
| 02 | `finalista-02-torre-control.html` | **Torre de Control Pro** (escritorio 3 columnas: rail + split/tabla/comparador/plan/IA + inspector ficha/insights, `Ctrl+K`) |
| 03 | `finalista-03-evolucion-app.html` | **Una App Evolucionada** (continuidad con pestañas kebab-case `tab-map`/`tab-table`/`tab-both`/`tab-ia`/`tab-config` y toolbar responsive) |

Abre `index.html` directamente (doble clic, `file://`) para ver la galería, la matriz de paridad **32/32** y qué aporta cada taller.

## Qué cubre respecto a la app actual (`main`)

- **10 combustibles + 2 grupos** (`Gasolina`, `Gasóleo`, G95 E5, G98 E5, Gasóleo A, Gasóleo Premium, Gasóleo B, GLP, AdBlue, G95 E10, G98 E10, Hidrógeno).
- **Filtros**: provincia, localidad en cascada, marca multi-selección con conteos, distancia máxima + GPS + punto manual en mapa, solo favoritas, búsqueda textual con toggle 🔍, limpiar filtros sin re-fetch, leyenda dinámica por percentiles.
- **Mapa**: 10 estilos en orden A–Z (`Satélite` por defecto), pines coloreados con ★, círculo de distancia, punto manual y **popup con Info / Histórico (7d) + tooltip**.
- **Tabla**: 5 columnas (`Marca`, `Precio`, `Distancia`, `Localidad`, `Calle`) con sort dual asc/desc y paginación configurable (`5/10` + `15/30/50/100/150/300/Todas`), con scroll horizontal en móvil.
- **Histórico**: 7–180 días, último punto **hoy en vivo**, huecos simulados y nota `N de M días con datos` + línea opcional de precio objetivo.
- **Doble Comparador**:
  1. **Favoritas por litros (🧮)** (`js/compare.js` parity: 1–1000 L, stepper de favoritas, extremos, ahorro € y %, persistencia F5).
  2. **Coste real del desvío (⚖️)** (2–3 estaciones, desvío ida/vuelta + consumo + gráfica multi-serie superpuesta + veredicto neto).
- **Planificador 7d + Trayecto en ruta (Madrid → Valencia)** + **Asistente guiado** + **Insights** + **Modo Conducción AMOLED (🚗 + voz)**.
- **Chat IA**: General en paralelo + 7 proveedores, 5 prompts rápidos, Markdown seguro, editar ✎, cancelar, borrar 🗑, historial persistido por pestaña, marca de agua `⏱ modelo · tiempo` y validación proxy NVIDIA.
- **Config en acordeón colapsable** (`#configToggleAllBtn`): Descuentos por marca, Caché detallada (`.cache-prov`/`.cache-scroll`, vivos/histórico/todo, TTL), Paginación, Logs API/Push, Push (bajada/subida/Promedio-Consecutivos/Probar), IA (tabs Claves/Pestañas/Prompts), Actualización/Tema/API 503.

## Validación

```powershell
node prototipo_finalistas_google/_validar.mjs
```
