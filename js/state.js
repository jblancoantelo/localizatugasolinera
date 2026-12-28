// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Localiza tu Gasolinera

// Columnas de las tablas (#table y #tableBoth) en su orden por defecto. El orden
// y el ancho que elija el usuario viven en STATE.columnOrder / STATE.columnWidths.
const TABLE_COLUMNS = ['Rótulo', 'Precio', 'Distancia', 'Localidad', 'Dirección', 'Horario'];

const STATE = {
  data: [], filtered: [], sortCol: 'Precio', sortDir: 'asc',
  columnOrder: [...TABLE_COLUMNS], columnWidths: {},
  selectedFuel: '', selectedProv: '', selectedLoc: '', selectedBrands: [],
  userLat: null, userLng: null, map: null, markers: [], userMarker: null,
  liveGpsActive: false, liveGpsFollowing: false, liveGpsMarker: null, liveGpsAccuracy: null,
  _pendingLiveGpsCenter: false, _lastLiveGps: null,
  markerMap: {}, tileLayer: null, tileOverlay: null,
  selectedId: null, activeTab: 'tab-both', selectedTile: 'satellite',
  discounts: {}, page: 1, pageSize: 30, maxDistance: '',
  favorites: [], showFavoritesOnly: false, historyDays: 14,
  compareLiters: 25, compareCount: 0, compareCountCustom: false,
  provinces: [], provinceIdMap: {},
  booting: true,
  pushNotificationsEnabled: false, pushOnPriceRise: false, checkInterval: 8, priceFallDays: 14, priceCheckMode: 'average', cacheTtl: 12,
  _prevFilteredIds: '', _prevSelectedId: null, _prevRenderedData: null, _prevFavoritesKey: '', _prevLegendSig: ''
};

const FUEL_KEYS = {
  'Gasolina 95 E5': 'Precio Gasolina 95 E5',
  'Gasolina 98 E5': 'Precio Gasolina 98 E5',
  'Gasóleo A': 'Precio Gasoleo A',
  'Gasóleo Premium': 'Precio Gasoleo Premium',
  'Gasóleo B': 'Precio Gasoleo B',
  'GLP': 'Precio Gases licuados del petróleo',
  'AdBlue': 'Precio Adblue',
  'Gasolina 95 E10': 'Precio Gasolina 95 E10',
  'Gasolina 98 E10': 'Precio Gasolina 98 E10',
  'Hidrógeno': 'Precio Hidrogeno',
};

const FUEL_NAMES = Object.entries(FUEL_KEYS);

// Rangos de días que ofrecen los combos de histórico (modal de detalle y popup
// del mapa). Fuente única de verdad: los dos combos se GENERAN desde esta lista
// (index.html y popupHtml() ya no llevan <option> escritos a mano), el chat de
// IA acota con HISTORY_DAYS_MIN/MAX y la purga de caché usa el mismo máximo.
// Para ampliar el rango basta con cambiar el último valor de esta lista.
const HISTORY_DAYS_OPTIONS = [7, 14, 21, 30, 60, 90, 180];
const HISTORY_DAYS_MIN = HISTORY_DAYS_OPTIONS[0];
const HISTORY_DAYS_MAX = HISTORY_DAYS_OPTIONS[HISTORY_DAYS_OPTIONS.length - 1];
const HISTORY_DAYS_DEFAULT = 14;
// Retención del histórico en IndexedDB: todo `hist_` anterior a
// hoy - HISTORY_RETENTION_DAYS se purga automáticamente. Va pegado al máximo
// consultable para no guardar nunca fechas que ya no se pueden pedir.
const HISTORY_RETENTION_DAYS = HISTORY_DAYS_MAX;

const FUEL_GROUPS = {
  'Gasolina': ['Gasolina 95 E5', 'Gasolina 98 E5', 'Gasolina 95 E10', 'Gasolina 98 E10'],
  'Gasóleo': ['Gasóleo A', 'Gasóleo Premium', 'Gasóleo B'],
};
const GROUP_MEMBERS = new Set(Object.values(FUEL_GROUPS).flat());
