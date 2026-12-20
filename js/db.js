// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

const DB_NAME = 'gasolineras_db';
const DB_VERSION = 2;
const provinceCacheMap = new Map();
// TTL de la lista de provincias. Fuente única: se usa para validar la caché y
// para pintar su fecha de expiración en Config → Caché → Datos vivos.
const PROVINCES_CACHE_TTL_DAYS = 7;
const PROVINCES_CACHE_TTL_MS = PROVINCES_CACHE_TTL_DAYS * 24 * 60 * 60 * 1000;

// Conexión compartida: abrir IndexedDB es caro y el histórico hace cientos de
// lecturas/escrituras seguidas (hasta 180 fechas × 2 claves). Antes cada
// operación abría y cerraba su propia conexión. Se cachea la PROMESA (no la
// conexión) para que dos llamadas simultáneas no abran dos conexiones.
let _dbPromise = null;

function openDB() {
  if (_dbPromise) return _dbPromise;
  _dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('cache')) {
        db.createObjectStore('cache');
      }
      if (!db.objectStoreNames.contains('favorites')) {
        db.createObjectStore('favorites', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('config')) {
        db.createObjectStore('config');
      }
    };
    req.onsuccess = (e) => {
      const db = e.target.result;
      // Otra pestaña (o un cambio de DB_VERSION) pide actualizar/borrar: hay
      // que soltar la conexión o la operación se queda bloqueada. La próxima
      // llamada vuelve a abrir con la versión nueva.
      db.onversionchange = () => {
        try { db.close(); } catch (err) {}
        _dbPromise = null;
      };
      db.onclose = () => { _dbPromise = null; };
      resolve(db);
    };
    req.onerror = (e) => { _dbPromise = null; console.warn('IndexedDB error:', e.target.error); reject(e.target.error); };
  });
  return _dbPromise;
}

// ---- Operaciones genéricas ----
// OJO: storeName es obligatorio en todas. Pasar solo la clave (como
// dbGet('prov_Madrid')) abre una transaction() sobre un store inexistente y
// falla en silencio (el catch resuelve null), que es como "Limpiar caché"
// llevaba tiempo sin borrar nada.

function dbGet(storeName, key) {
  return new Promise(async (resolve) => {
    try {
      const db = await openDB();
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => { resolve(req.result); };
      req.onerror = () => { resolve(null); };
    } catch(e) { resolve(null); }
  });
}

function dbPut(storeName, key, value) {
  return new Promise(async (resolve) => {
    try {
      const db = await openDB();
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      if (key !== undefined) store.put(value, key); else store.put(value);
      // Resolver al COMMIT (tx.oncomplete), no al onsuccess de la petición: si
      // se resuelve antes, un dbGet inmediato puede leer el valor antiguo.
      tx.oncomplete = () => { resolve(); };
      tx.onerror = tx.onabort = () => { resolve(); };
    } catch(e) { resolve(); }
  });
}

function dbDelete(storeName, key) {
  return new Promise(async (resolve) => {
    try {
      const db = await openDB();
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.delete(key);
      tx.oncomplete = () => { resolve(); };
      tx.onerror = tx.onabort = () => { resolve(); };
    } catch(e) { resolve(); }
  });
}



// Lee varias claves en UNA sola transacción. La ficha de caché lo necesita
// para pintar decenas de `histmeta_` sin abrir una conexión por clave.
function dbGetMany(storeName, keys) {
  return new Promise(async (resolve) => {
    try {
      const list = Array.isArray(keys) ? keys : [];
      if (!list.length) { resolve({}); return; }
      const db = await openDB();
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const out = {};
      let pending = list.length;
      const done = () => { if (--pending === 0) { resolve(out); } };
      for (const key of list) {
        const req = store.get(key);
        req.onsuccess = () => { if (req.result !== undefined) out[key] = req.result; done(); };
        req.onerror = done;
      }
    } catch(e) { resolve({}); }
  });
}

// Borra varias claves en UNA sola transacción (limpiezas y purga masiva).
function dbDeleteMany(storeName, keys) {
  return new Promise(async (resolve) => {
    try {
      const list = Array.isArray(keys) ? keys : [];
      if (!list.length) { resolve(); return; }
      const db = await openDB();
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const key of list) store.delete(key);
      tx.oncomplete = () => { resolve(); };
      tx.onerror = tx.onabort = () => { resolve(); };
    } catch(e) { resolve(); }
  });
}

function dbGetAllKeys(storeName) {
  return new Promise(async (resolve) => {
    try {
      const db = await openDB();
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAllKeys();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve([]);
    } catch(e) { resolve([]); }
  });
}

function dbGetAll(storeName) {
  return new Promise(async (resolve) => {
    try {
      const db = await openDB();
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve([]);
    } catch(e) { resolve([]); }
  });
}

// ---- Cache operations (store: 'cache') ----

// Entrada completa de la caché de una provincia (datos + timestamp + TTL).
// El Map evita releer IndexedDB y guarda el registro entero para poder saber
// si está caducado sin perder los datos.
async function getCachedProvinceEntry(province) {
  if (provinceCacheMap.has(province)) return provinceCacheMap.get(province);
  try {
    const cached = await dbGet('cache', 'prov_' + province);
    if (!cached || !cached.timestamp || !Array.isArray(cached.data)) return null;
    const entry = {
      data: cached.data,
      timestamp: cached.timestamp,
      ttl: typeof cached.ttl === 'number' ? cached.ttl : 12
    };
    provinceCacheMap.set(province, entry);
    return entry;
  } catch(e) { return null; }
}

// `allowStale` devuelve también la caché caducada: es el respaldo cuando la
// API del Ministerio falla (mejor un precio de hace horas que un mapa vacío).
// Una entrada caducada NO se borra al leerla: antes se borraba y se perdía
// justo cuando hacía falta. Sigue visible en ámbar en Config → Caché y se
// sobrescribe en el siguiente refresco bueno.
async function getCachedProvinceData(province, opts) {
  const entry = await getCachedProvinceEntry(province);
  if (!entry) return null;
  const fresh = Date.now() - entry.timestamp <= entry.ttl * 3600000;
  if (!fresh && !(opts && opts.allowStale)) return null;
  return entry.data;
}

async function cacheProvinceData(province, data, ttl) {
  if (!province || !data) return;
  const t = ttl || 12;
  const timestamp = Date.now();
  provinceCacheMap.set(province, { data, timestamp, ttl: t });
  try {
    await dbPut('cache', 'prov_' + province, { data, timestamp, ttl: t });
  } catch(e) {}
}

// La lista de provincias no cambia, así que `allowStale` es el respaldo natural
// si la API no responde. Igual que con las provincias, no se borra al caducar.
async function getCachedProvinces(opts) {
  try {
    const cached = await dbGet('cache', 'provinces_list');
    if (!cached || !cached.timestamp || !Array.isArray(cached.data)) return null;
    const stale = Date.now() - cached.timestamp > PROVINCES_CACHE_TTL_MS;
    if (stale && !(opts && opts.allowStale)) return null;
    return cached.data;
  } catch(e) { return null; }
}

async function setCachedProvinces(data) {
  try {
    await dbPut('cache', 'provinces_list', { data, timestamp: Date.now(), ttlDays: PROVINCES_CACHE_TTL_DAYS });
  } catch(e) {}
}

function clearProvinceCacheMap() {
  provinceCacheMap.clear();
}

// ---- Favorites operations (store: 'favorites') ----

async function dbGetAllFavorites() {
  try {
    return await dbGetAll('favorites');
  } catch(e) { return []; }
}

async function dbAddFavorite(fav) {
  if (!fav || !fav.id) return;
  try {
    await dbPut('favorites', undefined, fav);
  } catch(e) {}
}

async function dbRemoveFavorite(id) {
  if (!id) return;
  try {
    await dbDelete('favorites', id);
  } catch(e) {}
}

// ---- Config operations (store: 'config') ----

async function getPushConfig() {
  try {
    const cfg = await dbGet('config', 'push_config');
    return cfg || { checkInterval: 8, priceFallDays: 14, cacheTtl: 12, pushNotificationsEnabled: false, pushOnPriceRise: false, priceCheckMode: 'average' };
  } catch(e) { return { checkInterval: 8, priceFallDays: 14, cacheTtl: 12, pushNotificationsEnabled: false, pushOnPriceRise: false, priceCheckMode: 'average' }; }
}

async function setPushConfig(config) {
  if (!config) return;
  try {
    await dbPut('config', 'push_config', config);
  } catch(e) {}
}
