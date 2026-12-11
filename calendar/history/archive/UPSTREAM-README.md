# Wikipedia On This Day dataset

`events.jsonl` is a JSON Lines dataset of historical and future events, with one JSON object per line. It combines:

- historical events from English Wikipedia's daily "On this day" pages;
- future solar eclipses and Olympic Games from Wikidata; and
- four clearly labelled synthetic milestones that exercise dates through the year 9999.

The dataset contains 19,860 rows and is designed to demonstrate ClickHouse's extended `DateTime64` range.

## Schema

Each row contains:

- `date`: event date in `YYYY-MM-DD` format;
- `year`, `month`, `day`: numeric date components;
- `event`: event description;
- `category`: `history`, `solar eclipse`, `olympics`, or `milestone`;
- `source`: the event's provenance; and
- `source_url` and `license`: attribution fields present on Wikipedia-derived rows.

For example:

```json
{"date":"2026-01-01","year":2026,"month":1,"day":1,"event":"Bulgaria officially adopts the Euro, becoming the 21st Eurozone country.","category":"history","source":"Wikipedia contributors","source_url":"https://en.wikipedia.org/wiki/January_1","license":"CC BY-SA 4.0"}
```

## Usage

Query the JSONL file directly with `clickhouse-local`:

```bash
curl https://clickhouse.com | sh
```

```bash
./clickhouse --query "
    SELECT
        accurateCast(date, 'DateTime64(0)') AS happened,
        event,
        category,
        source
    FROM file('events.jsonl', JSONEachRow)
    ORDER BY happened
    LIMIT 10
"
```

For example, count events by source and show the date range covered by each:

```bash
clickhouse-local --query "
    SELECT
        source,
        count() AS events,
        min(accurateCast(date, 'DateTime64(0)')) AS earliest,
        max(accurateCast(date, 'DateTime64(0)')) AS latest
    FROM file('events.jsonl', JSONEachRow)
    GROUP BY source
    ORDER BY earliest
"
```

## Attribution and license

Wikipedia-derived text is attributed to Wikipedia contributors and distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See [NOTICE.md](NOTICE.md) for links to all 366 source pages and full attribution details.

Wikidata content is available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Synthetic rows are identified by `"source": "synthetic"`.
