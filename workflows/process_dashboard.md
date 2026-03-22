# Workflow: Process Dashboard Data

## Objective
Transform raw books and authors data into structured datasets for all dashboard visualizations.

## Required Inputs
- Cached books list from `.tmp/books_cache.json`
- Cached authors list from `.tmp/authors_cache.json`

## Tools
- `tools/process_data.py` — all aggregation logic
- `tools/country_map.py` — Portuguese country name → ISO alpha-2 mapping

## Processing Pipeline

### 1. KPIs (compute_kpis)
- `total_books`: count of all valid books
- `total_pages`: sum of NUM_PAG (0 for missing values)
- `avg_rating`: mean of NOTA values > 0, rounded to 1 decimal
- `countries_count`: count of unique non-empty PAIS values

### 2. Country Data (compute_country_data)
- Group books by PAIS, count per country
- Sort by count descending
- Enrich each entry with ISO alpha-2 code from `country_map.py`
- Countries not in `country_map.py` get `iso: null` — they appear in charts but not on the map
- **Warning logged** for any unmapped country names

### 3. Timeline Data (compute_timeline_data)
- Parse `DATA_TERMINO` in DD/MM/YYYY format
- Annual view (`view='ano'`): group by year
- Monthly view (`view='mes'`): group by YYYY-MM, display as "Mon/YYYY"
- Both datasets computed at request time and embedded in page for client-side toggle

### 4. Format & Language Data
- Group by FORMATO and IDIOMA respectively
- Sort by count descending
- Missing values labeled "Não informado"

### 5. Authors Data (compute_authors_data)
- Aggregate per author: books count, total pages, sum of ratings, set of TIPOs
- Merge with authors_meta to get photo URL and country
- `avg_rating` = rating_sum / books, rounded to 1 decimal
- `tipos` stored as sorted list (JSON-serializable)
- **No filter/sort applied here** — done client-side in `authors.js`

## Field Notes
- `DATA_TERMINO` format is DD/MM/YYYY — not ISO 8601
- `NOTA` can be stored as float or string; `fetch_books.py` normalizes to float
- `NUM_PAG` can be stored as int or string; normalized to int
- Some books have 0 pages or 0 rating — these are included but excluded from averages where appropriate

## Extending country_map.py
If a country appears in the books but not in the map, you'll see a warning like:
```
[process_data] WARNING: No ISO mapping for countries: ['Egito']. Add them to tools/country_map.py
```
Add the entry to `tools/country_map.py` → it will be reflected on next page load.
