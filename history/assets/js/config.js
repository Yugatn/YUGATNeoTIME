/* YUGATNeoTIME History — конфигурация модуля.
 * Здесь нет исторических данных: только пути, размеры, цвета и пороги.
 * Любой компонент читает конфигурацию отсюда, а не из захардкоженных значений. */

export const CONFIG = Object.freeze({
  version: '0.1.0-mvp',
  storagePrefix: 'yugatneo.history.v1.',

  // Пути данных (относительно history/index.html)
  paths: {
    meta: './data/meta.json',
    sources: './data/sources.json',
    trunk: (id) => `./data/trunks/${id}.json`,
    relations: (file) => `./data/relations/${file}`,
    routes: './data/routes/routes.json',
    searchIndex: './data/core/search-index.json',
    stats: './data/core/stats.json',
    bundles: './data/core/trunk-bundles.json',
    searchWorker: './components/search/search-worker.js',
    // архивный слой (существующие данные репозитория, только поиск)
    archiveManifest: './data/meta.json',
    archiveCenturies: ['early', '0800', '0900', '1000', '1100', '1200', '1300', '1400', '1500', '1600', '1700', '1800', '1900', '2000'],
    archiveBase: '../calendar/history/',
    archiveCurated: '../data/historical-events.json',
    // исходные тематические наборы репозитория (адаптеры)
    legacy: {
      cosmic: '../data/cosmic-to-ai-atlas.json',
      philosophical: '../data/philosophical-continuity.json',
      socratesPlato: '../data/socrates-plato-starter.json',
      aristotlePath: '../data/aristotle-transmission-path.json',
      culturalTraces: '../data/cultural-traces.json',
      culturalRelations: '../data/cultural-relations.json',
      historicalEvents: '../data/historical-events.json',
    },
  },

  // Пороги масштаба (в единицах мира/экрана)
  view: {
    minZoom: 0.12,
    maxZoom: 6,
    initialZoom: 0.42,
    labelZoom: 0.95,       // при каком масштабе подписывать узлы
    branchLabelZoom: 0.5,  // подписи ветвей
    clusterZoom: 0.3,      // ниже этого порога узлы показываются кластерами
    hitRadius: 14,         // радиус попадания в пикселях экрана
    animationMs: 320,
    emphasisMs: 220,
  },

  layout: {
    trunkRing: 1000,       // радиус кольца магистралей
    branchRing: 250,       // радиус кольца ветвей внутри магистрали
    nodeSpread: 78,        // базовый радиус разброса узлов внутри ветви
    nodeSpacing: 34,       // прирост радиуса на узел (sqrt)
    nodeBaseRadius: 9,
    nodeMaxRadius: 22,
    clusterRadius: 46,
  },

  // Цвета магистралей (узлы) и линий
  colors: {
    background: '#05080b',
    grid: 'rgba(52, 211, 153, 0.05)',
    lineGreen: '#34d399',
    lineTeal: '#2dd4bf',
    lineDim: 'rgba(148, 163, 184, 1)',
    text: '#e6f1ea',
    textDim: '#93a4a0',
    selected: '#ffffff',
    trunk: {
      A: '#7c8cf8', B: '#4ade80', C: '#fbbf24', D: '#f472b6', E: '#38bdf8',
      F: '#c084fc', G: '#fb923c', H: '#f87171', I: '#2dd4bf',
    },
    // семейства связей: цвет + пунктир
    edgeFamily: {
      causal:    { color: '#34d399', dash: [], width: 1.5 },
      order:     { color: '#2dd4bf', dash: [], width: 1.0 },
      parallel:  { color: '#22d3ee', dash: [7, 6], width: 1.2 },
      contact:   { color: '#60a5fa', dash: [2, 5], width: 1.2 },
      conflict:  { color: '#f87171', dash: [], width: 1.3 },
      dispute:   { color: '#fbbf24', dash: [3, 5], width: 1.3 },
      structure: { color: '#94a3b8', dash: [1, 4], width: 1.0 },
      hypothesis:{ color: '#fbbf24', dash: [2, 6], width: 1.1 },
      unknown:   { color: '#64748b', dash: [4, 4], width: 1.0 },
    },
  },

  // Категории объектов для карточки и фильтров
  typeLabels: {
    historical_event: 'Событие',
    scientific_process: 'Природный процесс',
    document: 'Документ',
    artifact: 'Артефакт',
    concept: 'Идея / концепция',
    technology: 'Технология',
    discovery: 'Открытие / изобретение',
    civilization: 'Цивилизация / общество',
    person: 'Личность',
    institution: 'Институт / организация',
  },

  epistemicLabels: {
    OBSERVED: 'OBSERVED · наблюдалось',
    DERIVED: 'DERIVED · выведено',
    CLAIMED: 'CLAIMED · заявлено источником',
    NOT_TESTED: 'NOT_TESTED · не проверено',
    CONFLICTED: 'CONFLICTED · противоречивые данные',
    RESIDUAL: 'RESIDUAL · неизвестное / остаток',
  },

  confidenceLabels: {
    high: 'высокая',
    medium: 'средняя',
    low: 'низкая',
    unverified: 'не проверена',
  },

  dateBasisLabels: {
    'documented': 'документированная дата',
    'scientific-estimate': 'научная оценка (датирование)',
    'scholarly-estimate': 'научная реконструкция',
    'traditional-date': 'традиционная датировка',
    'unknown': 'неизвестно',
  },

  search: {
    limit: 40,
    minQuery: 2,
    debounceMs: 160,
  },
});
