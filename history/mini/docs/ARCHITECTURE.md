# Архитектура мини-аппа

## Поток

```
index.html
  └─ js/app.js
       ├─ data.js      → data/*.json + history/data/*.json (fetch, кэш в памяти)
       ├─ storage.js   → localStorage (префикс yugatneo.history.mini.v1.)
       ├─ search.js    → history/core/search-engine.js (общий с десктопом)
       ├─ telegram.js  → Telegram WebApp SDK (асинхронно, опционально)
       ├─ router.js    → hash-адрес + History API (state.idx)
       └─ modules/*    → renderX(container, ctx, ...) → DOM в #screen
```

`app.js` единственное место, где модули соединяются: он создаёт `ctx`
`{data, storage, search, toast, go, refreshNav, router}` и в `show(route)` вызывает
нужный модуль. Модули импортируют только `js/*` и получают данные через `ctx.data`.

## Контракт модулей

Каждый экран экспортирует функцию вида:

```js
renderSomething(container: HTMLElement, ctx: Context, param?: string): void | Promise<void>
```

- Рисует только в переданный `container`; `#screen` подменяется целиком после рендера
  (race-guard по `renderToken` в `app.js`).
- Ссылки — обычные `<a href="#/...">` либо `ctx.go('/...')`.
- Побочные эффекты (история просмотра, «продолжить») — через `ctx.storage`.

## Маршруты

| Адрес | Модуль | Экран |
|---|---|---|
| `#/` | `modules/home` | Обзор |
| `#/eras` | `modules/eras/eras.js` | Список эпох |
| `#/era/<id>` | `modules/eras/eras.js` | Эпоха |
| `#/sections` | `modules/eras/sections.js` | Тематические разделы |
| `#/section/<id>` | `modules/eras/sections.js` | Раздел |
| `#/object/<id>` | `modules/objects/object-page.js` | Объект |
| `#/connections` / `#/connections/<id>` | `modules/connections` | Связи |
| `#/map` | `modules/map` | Карта/регионы/места |
| `#/me` | `modules/me` | Моё |
| `#/route/<id>` | `modules/me` | Маршрут |
| `#/search?q=` | `modules/search` | Поиск |

## Данные

- `history/data/` — источник истины (204 объекта, 264 связи, 228 источников).
  Валидируется `history/tools/validate-data.mjs` и тестами `history/tests/`.
- `history/mini/data/` — производные срезы, генерируются `tools/gen_meta.py`
  детерминированно (без случайности и времени). CI проверяет, что они совпадают
  с результатом повторного запуска.

## Безопасность

- DOM собирается через `ui.js` (`el()` → `createElement` + `textContent`),
  без `innerHTML` — пользовательские заметки и будущие данные не могут внедрить разметку.
- Внешних запросов, кроме загрузки SDK Telegram и собственных JSON, нет.
- Telegram `initData` не проверяется сервером и не используется.

## Стили

- `base.css` — переменные палитры (`--bg #05080b`, акценты `#34d399`/`#2dd4bf`, текст
  `#e6f1ea`), сброс, safe-area, фокус, `prefers-reduced-motion`.
- `app.css` — каркас: topbar, экран, нижняя панель, сайдбар, тосты.
- `pages.css` — компоненты экранов (карточки, аккордеоны, строки объектов, схема связей).

## Тесты

`node --test history/mini/tests/` — 14 тестов:
данные (23 эпохи / 22 раздела / покрытие / ссылки home / места и регионы),
хранилище (избранное, эпохи, заметки, история, повреждённые данные),
роутер (разбор, сборка, стек, back/popstate на моке history),
поиск (объекты/эпохи/места, ё→е), утилиты дат, независимость кода от исторических данных.
