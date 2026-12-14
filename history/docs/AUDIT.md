# AUDIT — отчёт о базовой линии, реализации и проверках

Дата: 2026-12-14 · Ветка: `feature/neural-history-atlas` · База: `main` @ `94b191c`

## 1. Базовая линия (до наших изменений)

| Проверка | Результат на `main` | Комментарий |
|---|---|---|
| `.github/scripts/check_repository_basics.py` | PASS | структура репозитория в порядке |
| `node tests/calendar-engine.test.cjs` и др. | pass | — |
| `node tests/calendar-notes.test.cjs` | **fail** (предсуществовало) | падает на `main` до наших изменений; не чинили (чужой сбой, зафиксирован) |
| `python3 scripts/validate_art_idea_scenarios.py` | **fail** (предсуществовало) | «notice must state that this is not an empirical forecast»; не наш файл |
| Существующие приложения | без изменений | ни один файл вне `history/` не изменён, кроме `.github/workflows/publish-pages.yml` (добавлены путь/шаг/копирование для history) |

## 2. Что создано (только в `history/`, плюс правка workflow)

- **Документация и промт**: `docs/PROMPT_V2.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`,
  `docs/HISTORICAL_METHODOLOGY.md`, `docs/SOURCE_POLICY.md`, `docs/DEVELOPMENT_ROADMAP.md`,
  `docs/AUDIT.md`, `README.md`.
- **Схемы**: `schemas/{event,person,civilization,discovery,relationship,source}.schema.json`.
- **Ядро (9 модулей + адаптер архива, без DOM)**: `core/{graph-engine,graph-state,graph-navigation,graph-layout,history-engine,chronology-engine,relationship-engine,search-engine,source-engine}.js`, `core/archive-adapter.js` (архивный слой `calendar/history/*.v1.json` — только поиск/карточка с пометкой «машинный перевод, требует проверки»; в граф не входит).
- **Данные**: `data/meta.json` (9 магистралей, 56 ветвей, 7 эпох, 13 регионов, 8 семейств связей),
  `data/sources.json` (228 источников, все URL — HTTP 200), `data/trunks/{A..I}.json` (204 узла),
  `data/relations/{A..I}.json` (264 связи), `data/routes/routes.json` (8 маршрутов),
  `data/core/{search-index,trunk-bundles,stats}.json`.
- **Инструменты**: `tools/validate-data.mjs` (валидатор: схемы, целостность, источники, даты,
  маршруты), `tools/build-core-data.mjs` (сборка индекса/пучков/статистики),
  `tools/generators/*.py` (детерминированные генераторы стартовой базы).
- **UI**: `index.html`, `manifest.webmanifest`, `sw.js`, 5 CSS-файлов, 4 JS-файла `assets/js/`,
  иконки (svg + 192/512 png), 16 файлов компонентов (`components/**`).
- **Тесты**: `tests/{graph-engine,chronology,relationships,data-validation,integration,independence,archive-adapter,personal-routes}.test.mjs` (57 тестов).

## 3. Результаты прогонов (после изменений)

| Проверка | Команда | Результат |
|---|---|---|
| Валидатор данных | `node history/tools/validate-data.mjs` | **PASS**, 0 ошибок, 0 предупреждений; 204 узла, 264 связи, 228 источников, 9 магистралей, 8 маршрутов |
| Тесты модуля | `node --test history/tests/` | **57 тестов, 57 pass** |
| Интерактивные проверки (Playwright) | драг узла, Backspace-назад, личный маршрут + перезагрузка, архивный поиск | работают, 0 ошибок консоли |
| Сборка лёгких данных | `node history/tools/build-core-data.mjs` | индекс: 204 docs, 3340 постингов, 16 межмагистральных пар |
| Существующие тесты | `node --test tests/` | 21 pass, 1 fail (`calendar-notes`) — предсуществующий |
| Проверка репозитория | `python3 .github/scripts/check_repository_basics.py` | PASS |
| Браузерный смоук | Playwright (headless Chromium, локальный http.server) | загрузка, обзор, раскрытие магистрали/ветви, поиск, карточка, 4 режима исследования, сравнение эпох, география, фильтры, маршруты (шаги 1→2, завершение), легенда — **0 ошибок консоли** |
| Мобильный вид | Playwright, 390×800 | рендер без ошибок; боковая панель выдвижная, инфопанель на всю ширину |

## 4. Честные ограничения

1. Валидатор и тесты проверяют **структуру, целостность и правила**, а не историческую истинность:
   экспертное ревью содержания — следующий шаг.
2. 22 узла из 204 не имеют причинных/контактных связей в базе (честные пробелы; интерфейс
   показывает это отключением кнопок и текстом в карточке). Полный список — в
   `HISTORICAL_METHODOLOGY.md`.
3. Полные обходы («происхождение / последствия / вся цепочка») требуют догрузки всех магистралей
   (≈0,6 МБ JSON) — при первом нажатии показывается тост; это осознанный компромисс ради
   честности обходов.
4. E2E-тесты в CI не запускаются (нет браузера в CI-контейнере): браузерная проверка выполнена
   локально в headless Chromium; в CI работают валидатор и `node --test`.
5. `person`/`civilization`/`discovery`-схемы существуют и валидны как JSON Schema, но узлы
   валидируются схемой `event` (единая форма узла); отдельные схемы — для совместимости и
   расширения.
6. Координаты на карту не наносятся: географический режим — список мест и названий.

## 5. Изменённые файлы вне `history/`

- `.github/workflows/publish-pages.yml`: добавлен путь `history/**` в триггер, шаг
  «Run neural history atlas checks» (`validate-data.mjs` + `node --test history/tests/`) и
  копирование `history/` в `site/` с проверками наличия файлов.
- (Это единственная правка вне модуля; существующие приложения, данные и тесты не изменялись.)

## 6. Следующие шаги

См. `DEVELOPMENT_ROADMAP.md` (этапы 5–6): расширение базы, экспертное ревью, сохранение
состояния между сессиями, экспорт вида, сравнение двух объектов, расширенные подписи.
