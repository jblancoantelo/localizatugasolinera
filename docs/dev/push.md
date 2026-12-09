# Push — operativa rápida

Resumen operativo (flujos, config y checklist). La documentación técnica
completa, con el log de eventos y los problemas conocidos, está en
[`../PUSH_NOTIFICATIONS.md`](../PUSH_NOTIFICATIONS.md).

## Arquitectura (v2 SW-based)

**Flujo Suscripción**:

1. User click botón 🔔 toolbar → `subscribeUserToPush()` (`push-notifications.js`)
2. SW crea PushSubscription, guardada en localStorage
3. `registerPeriodicSync('check-favorite-prices', minInterval: checkInterval horas)`
4. Config push (`checkInterval`, `priceFallDays`, `cacheTtl`) sincronizada a IndexedDB store `config`

**Flujo Background (SW)**:

1. Cada X horas: OS dispara `periodicsync` en SW (Android) o `setInterval` fallback (escritorio)
2. `sw.js` ejecuta `checkPrices()` directamente (sin depender del cliente):
   - Lee favoritos de IndexedDB store `favorites`
   - Agrupa por provincia
   - Para cada provincia: fetch FRESCO de API (ignora caché) + actualiza caché
   - Fetch histórico + compara precios (`comparePrices()`), con `fetchHistoryByProvinceId()` y `getStationHistory()` de `js/history.js` (importado con `importScripts`)
   - Si cayó: `self.registration.showNotification()`

**Flujo Notificación**:

1. User click notificación
2. `sw.js notificationclick` → URL matching corregido (`new URL(client.url).pathname`)
3. `clients.openWindow(scopePath)` + `postMessage('open-favorite', favoriteId)`
4. `main.js` abre `tab-table` + `showDetail(stationId)`

**Config UI** (Config tab, sincronizada a IndexedDB para acceso del SW):

- Toggle: enable/disable
- `checkInterval`: 1-24h (default 8)
- `priceFallDays`: 0-90d (default 3)
- `cacheTtl` (horas, se aplica tras cada actualización SW)
- Status: ✓ green / ✗ red

**VAPID Key**: hardcodeada en `push-notifications.js`. Sin backend — clave privada no usada.

## Debugging

**Testing sin esperar X horas**:

- DevTools → Application → Service Workers → Periodic Sync → Dispatch
- O en consola: `navigator.serviceWorker.controller.postMessage({ type: 'trigger-price-check' })`
- O usar botón "Probar" en Config tab

**Checklist**:

- [ ] Botón 🔔 visible en toolbar
- [ ] Service Worker registrado
- [ ] Suscripción en localStorage al click 🔔
- [ ] Config inputs actualizan STATE + localStorage + IndexedDB
- [ ] periodicSync registrado (getTags incluye 'check-favorite-prices')
- [ ] Notification permission='granted'
- [ ] Favoritos guardados en IndexedDB (`dbGetAll('favorites')`)
- [ ] Notificación aparece cuando precio cae X días
- [ ] Clic notificación abre app + detalle estación
