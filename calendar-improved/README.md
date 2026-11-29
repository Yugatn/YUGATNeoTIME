# YUGATNeoTIME Calendar — Improved

Модульная версия календаря из [Yugatn/YUGATNeoTIME](https://github.com/Yugatn/YUGATNeoTIME).

**Оригинал (монолит):** https://yugatn.github.io/YUGATNeoTIME/calendar/  
**Эта сборка:** `calendar-improved/` в том же репозитории.

## Зачем отдельная папка

Оригинальный `calendar/index.html` (~684 KB) сохранён.  
`calendar-improved/` — параллельная модульная реализация с тем же дизайном и смыслом, но другой архитектурой данных.

## IndexedDB v2

| Store | Назначение |
|-------|------------|
| `kv` | settings, meta |
| `notes` | одна запись = одна заметка; индексы `by_date`, `by_priority`, `by_updated` |
| `balance` | ключ = дата дня |
| `cache` | курсы/погода с TTL |

- Миграция с blob v1 / localStorage при первом запуске  
- Батч-записи в одной транзакции  
- In-memory кэш (до 64 ключей)  
- Multi-tab: BroadcastChannel  
- localStorage только для мелких settings (большие коллекции не зеркалятся)

## Функции

Календарь (месяц/неделя/день), заметки, повестка, ICS, колесо дня, история (JSON оригинала), таймеры, курсы, погода, калькулятор, единицы, бэкап JSON, простой режим, PWA shell.

## Запуск локально

```bash
cd calendar-improved
python3 -m http.server 8765
```

## GitHub Pages

После деплоя main:  
`https://yugatn.github.io/YUGATNeoTIME/calendar-improved/`

Колесо дня — самооценка, не диагноз.
