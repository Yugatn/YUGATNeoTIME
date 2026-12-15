# Модель данных

Все исторические данные — JSON-файлы в `history/data/`. Схемы — в `history/schemas/` (JSON Schema
Draft 2020-12). Валидация: `node history/tools/validate-data.mjs`.

## 1. Файлы

| Файл | Назначение | Объём (стартовая база) |
|---|---|---|
| `meta.json` | магистрали A–I (ветви, цвета), эпохи, регионы, семейства связей, статус набора | 9 магистралей, 7 эпох, 13 регионов |
| `sources.json` | реестр источников: url, тип, что подтверждает, ограничения | 228 записей |
| `trunks/<A..I>.json` | узлы магистрали | 204 узла всего |
| `relations/<A..I>.json` | типизированные связи (отдельно от узлов) | 264 связи всего |
| `routes/routes.json` | исследовательские маршруты — ссылки на реальные id узлов | 8 маршрутов |
| `core/search-index.json` | сериализованный поисковый индекс (строится офлайн) | 204 docs, 3340 постингов |
| `core/trunk-bundles.json` | агрегат межмагистральных связей (для обзора) | 16 пар |
| `core/stats.json` | счётчики по магистралям | — |
| `core/archive-adapter.js` | адаптер архивного слоя `../calendar/history/*.v1.json` (только поиск/список, с пометкой «машинный перевод, требует проверки»; не граф) | 19 734 архивные записи в 14 файлах (лениво) |

## 2. Узел (`trunks/*.json → nodes[]`, схема `event.schema.json`)

```jsonc
{
  "id": "d-rome-republic",            // уникален; префикс = буква магистрали (a-…, b-…, …)
  "type": "civilization",              // historical_event | scientific_process | document | artifact |
                                       // concept | technology | discovery | civilization | person | institution
  "trunk": "D", "branch": "rome",      // магистраль и ветвь (ветви описаны в meta.json)
  "title": "Римская республика",
  "date": {                            // НИКОГДА не строка: только структурированная модель
    "start": -509, "end": -27,
    "calendar": "bce_ce",              // bce_ce (отрицательные = до н.э., года 0 нет) | deep-time (лет назад)
    "precision": "range",              // day | year | decade | century | millennium | approximate | range | unknown
    "display": "509–27 до н. э.",      // человекочитаемая строка для показа
    "alternatives": ["…"],             // необязательно: альтернативные датировки (текст)
    "originalText": "…"                // необязательно: как дата записана в источнике
  },
  "dateBasis": "documented",           // documented | scientific-estimate | scholarly-estimate |
                                       // traditional-date | unknown
  "region": ["mediterranean"],         // id регионов из meta.json (или "global")
  "locations": [{ "name": "Рим", "modern": "Италия", "historicalNames": ["Roma"] }],
  "actors": ["…"], "summary": "…", "context": "…",
  "causes": ["…"], "consequences": ["…"],   // краткие текстовые пометки (не заменяют связи!)
  "tags": ["…"],
  "sources": ["wiki-roman-republic"],  // каждый id обязан быть в sources.json
  "epistemicStatus": "CLAIMED",        // OBSERVED | DERIVED | CLAIMED | NOT_TESTED | CONFLICTED | RESIDUAL
  "confidence": "high",                // high | medium | low | unverified
  "alternatives": ["…"],               // альтернативные трактовки (текст)
  "lastReviewed": "2026-12-14"
}
```

### Эпистемические статусы

- `OBSERVED` — непосредственное наблюдение/измерение (для исторических событий почти не используется).
- `DERIVED` — логически выведено из наблюдений/данных.
- `CLAIMED` — утверждается источником (обычный статус исторического факта/оценки).
- `NOT_TESTED` — гипотеза/связь, не проверенная независимо.
- `CONFLICTED` — источники противоречат друг другу.
- `RESIDUAL` — остаточное знание: следы, следствия или фрагменты без ясной интерпретации.

## 3. Связь (`relations/*.json → relations[]`, схема `relationship.schema.json`)

```jsonc
{
  "id": "d-rel-uruk-sumer",
  "from": "c-uruk", "to": "d-mesopotamia-sumer",   // from — источник/происхождение, to — результат
  "type": "developed_from",                         // см. таблицу типов
  "rationale": "Городские центры Урука — часть шумерской цивилизации…",  // 15–700 символов, обязательна
  "sources": ["wiki-uruk", "wiki-sumer"],           // для причинных типов обязательны
  "confidence": "medium",
  "epistemicStatus": "CLAIMED",
  "alternatives": ["…"]                             // необязательно; у слабых причинных связей — автопометка
}
```

### 15 типов связей + гипотеза

| Тип | Семейство | Направление | Смысл (to ← from) | Источник обязателен |
|---|---|---|---|---|
| `chronological` | order | → | «предшествует» (НЕ причинность) | нет |
| `caused_by` | causal | → | «вызвано» | да |
| `influenced_by` | causal | → | «испытало влияние» | да |
| `developed_from` | causal | → | «развилось из» | да |
| `transmitted_through` | contact | → | «передано через» | да |
| `adapted_from` | causal | → | «адаптировано из» | да |
| `translated_from` | contact | → | «переведено с» | да |
| `teacher_of` | causal | → | «ученик / преемник» | да |
| `independent_invention` | parallel | ↔ | «независимое изобретение» | нет |
| `parallel_development` | parallel | ↔ | «параллельное развитие» | нет |
| `trade_contact` | contact | ↔ | «торговый контакт» | нет |
| `migration` | contact | → | «миграция» | нет |
| `cooperation` | contact | ↔ | «сотрудничество» | нет |
| `conflict` | conflict | ↔ | «конфликт» | нет |
| `contradicts` | dispute | ↔ | «противоречит» | нет |
| `hypothesis` | hypothesis | ↔ | «гипотеза о связи» (доп. тип для слабых связей) | нет |

Правила:
- Отсутствие источника у причинного типа — **ошибка валидатора**.
- Связь с `confidence: low|unverified` без `alternatives` — предупреждение валидатора.
- Хронологическое совпадение, общий тег или география **не являются связью** и в граф не попадают.
- «Пробел» в базе честно показывается: у узла может не быть входящих причинных связей — тогда
  кнопка «Показать происхождение» отключена, а в карточке написано, что связей нет.

## 4. Источник (`sources.json`, схема `source.schema.json`)

```jsonc
{ "id": "wiki-hammurabi", "title": "Code of Hammurabi", "organization": "Wikipedia",
  "url": "https://en.wikipedia.org/wiki/Hammurabi", "sourceType": "encyclopedia",
  "published": null, "accessed": "2026-12-14",
  "supports": "что подтверждает", "limits": "ограничения (обязательны)", "language": "en" }
```

Все URL проверены (HTTP 200) на дату обращения. `limits` обязателен: у каждого источника
указано, чего он не доказывает.

## 5. Маршрут (`routes/routes.json`)

```jsonc
{ "id": "route-writing-to-ai", "title": "…", "summary": "…",
  "nodeIds": ["i-writing", "i-alphabet", …],   // только реальные id узлов
  "tags": ["…"] }
```

Маршрут — подборка ссылок; соседние шаги не утверждают прямую связь (это указано в `notice`).

## 6. Инварианты (проверяются `tools/validate-data.mjs` и `tests/data-validation.test.mjs`)

1. id узлов и связей уникальны; `from`/`to` существуют; самоссылок нет.
2. Каждый id в `sources` узла или связи есть в `sources.json`.
3. Для дат `bce_ce` нет года 0 и `end ≥ start`; для `deep-time` `start ≥ 0` и `end ≤ start`.
4. `trunk` узла совпадает с файлом, в котором он лежит; ветвь описана в `meta.json`
   (иначе — предупреждение).
5. Маршруты ссылаются только на существующие узлы.
6. `core/search-index.json` синхронен с узлами (число docs = числу узлов).

## 7. Как добавить данные

- **Событие/цивилизацию**: добавить объект в `nodes` соответствующего `trunks/<буква>.json`
  (или в новый файл магистрали, зарегистрированный в `meta.json`).
- **Связь**: добавить объект в `relations/<буква>.json` (лучше — в файл магистрали-источника,
  но валидатор проверяет глобально).
- **Тип связи**: расширить `RELATION_TYPES` в `core/relationship-engine.js` (и таблицу в этом
  документе) — ядро и рендерер подхватят его без других правок.
- **Магистраль**: запись в `meta.json` (`trunks[]`), два файла `trunks/<id>.json` и
  `relations/<id>.json`, прогон `node history/tools/build-core-data.mjs` (пересоберёт индекс,
  пучки и статистику).
- **Перегенерация стартовой базы**: `python3 history/tools/generators/gen_trunk_*.py` — генераторы
  детерминированы и служат инструментом подготовки данных; сайт читает только JSON.
