/* Адаптер архивного слоя: существующий архив репозитория calendar/history/*.v1.json
 * (≈19,7 тыс. событий, машинный перевод Википедии) подключается ТОЛЬКО как слой поиска/списка
 * с явной пометкой «машинный перевод, не классифицировано, требует проверки».
 *
 * Правила (см. docs/PROMPT_V2.md):
 *   - архив не вливается в граф как проверенные факты и не участвует в причинных связях;
 *   - у записей архива нет id графа, нет типизированных причинных связей, нет проверенных источников;
 *   - адаптер нормализует запись в лёгкий объект {id, date, region, title, summary, url, category, notice}.
 *
 * Файлы архива лежат в ../calendar/history/ и грузятся лениво: только по запросу поиска. */

export const ARCHIVE_NOTICE = 'Архив: машинный перевод Википедии; категория не классифицирована; '
  + 'датировка и формулировки требуют проверки по источникам. Запись не участвует в причинных связях графа.';

/* Годы вида «0417-01-01», «1903» → {year:number|null, bce:boolean, precision} */
export function parseArchiveYear(value) {
  const s = String(value ?? '').trim();
  const m = s.match(/^(-?\d{1,5})(?:-(\d{2})(?:-(\d{2}))?)?/);
  if (!m) return null;
  let y = Number(m[1]);
  if (!Number.isFinite(y)) return null;
  const precision = m[3] ? 'day' : m[2] ? 'month' : 'year';
  return { year: y, precision };
}

/* Нормализация записи архива: [date, region, title, summary, url, category, origEn?] */
export function adaptArchiveEvent(ev, century, index) {
  const [date, region, title, summary, url, category, origEn] = ev;
  const parsed = parseArchiveYear(date);
  return {
    archiveId: `archive:${century || 'x'}:${index}`,
    dateRaw: date || null,
    year: parsed?.year ?? null,
    datePrecision: parsed?.precision ?? 'unknown',
    region: region || 'WORLD',
    title: String(title || '').trim(),
    summary: String(summary || '').trim(),
    url: url || null,
    category: category || 'unclassified',
    origEn: origEn || null,
    notice: ARCHIVE_NOTICE,
  };
}

/* Поиск по массиву записей архива: простой подстрочный фильтр (без индекса — архив не в графе). */
export function searchArchive(records, query, { limit = 30 } = {}) {
  const q = String(query || '').toLowerCase().replace(/ё/g, 'е').trim();
  if (q.length < 3) return [];
  const out = [];
  for (const r of records) {
    const hay = `${r.title} ${r.summary}`.toLowerCase().replace(/ё/g, 'е');
    if (hay.includes(q)) out.push(r);
    if (out.length >= limit) break;
  }
  return out;
}

/* Загрузка архива в браузере/Node (инъекция fetch) — только по требованию. */
export function createArchiveLoader({ fetchImpl, base, centuries, curatedUrl = null, curatedCentury = 'curated' }) {
  const doFetch = fetchImpl || ((...args) => globalThis.fetch(...args));
  const cache = new Map();
  async function json(url) {
    if (cache.has(url)) return cache.get(url);
    const p = (async () => {
      try {
        const res = await doFetch(url);
        if (!res.ok) return null;
        return await res.json();
      } catch { return null; }
    })();
    cache.set(url, p);
    return p;
  }
  return {
    async loadCentury(century) {
      const data = await json(`${base}${century}.v1.json`);
      if (!data?.events) return [];
      return data.events.map((ev, i) => adaptArchiveEvent(ev, century, i));
    },
    async loadCurated() {
      if (!curatedUrl) return [];
      const data = await json(curatedUrl);
      const list = Array.isArray(data) ? data : (data?.events || []);
      return list.map((ev, i) => adaptArchiveEvent(Array.isArray(ev) ? ev : [ev.date, ev.region, ev.title, ev.summary, ev.url, ev.category], curatedCentury, i));
    },
    async search(query, { limit = 30 } = {}) {
      // последовательный поиск по векам (лениво, с остановкой при достижении лимита)
      const out = [];
      for (const century of centuries) {
        const recs = await this.loadCentury(century);
        out.push(...searchArchive(recs, query, { limit: limit - out.length }));
        if (out.length >= limit) break;
      }
      return out.slice(0, limit);
    },
    clearCache() { cache.clear(); },
    async loadAll() {
      const out = [];
      for (const century of centuries) out.push(...await this.loadCentury(century));
      return out;
    },
  };
}
