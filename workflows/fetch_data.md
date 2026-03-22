# Workflow: Fetch BookDash Data

## Objective
Download and cache the two Google Sheets CSV exports to `.tmp/` for use by the Django dashboard.

## Required Inputs
- `BOOKS_CSV_URL` from `.env` — published CSV link for the books sheet
- `AUTHORS_CSV_URL` from `.env` — published CSV link for the authors metadata sheet
- `CACHE_TTL` from `.env` (default 1800 seconds / 30 minutes)

## Tools
- `tools/fetch_books.py`
- `tools/fetch_authors.py`

## Steps
1. Check if `.tmp/books_cache.json` exists and its `mtime` is less than `CACHE_TTL` seconds ago
2. If fresh: load from cache file directly
3. If stale or absent: call `tools/fetch_books.py` which re-downloads CSV and overwrites cache
4. Repeat steps 1–3 for `tools/fetch_authors.py` → `.tmp/authors_cache.json`

## Edge Cases
- **Google Sheets returns HTML error page**: Happens when the sheet is private or the link is wrong.
  - Check that the sheet is published to web: File → Share → Publish to web → CSV
  - Verify `Content-Type` header is `text/csv`, not `text/html`
- **BOM character at CSV start**: Some Google Sheets exports include a UTF-8 BOM.
  - Fixed: tools use `utf-8-sig` encoding which strips BOM automatically
- **Empty rows at end of CSV**: Google Sheets sometimes appends blank rows.
  - Fixed: tools skip rows where `TITULO` (or `Nome` for authors) is empty
- **Column name variations for country**: The authors sheet uses `Pais`, `País`, or `PAIS`.
  - Fixed: `fetch_authors.py` checks all three variants

## Outputs
- `.tmp/books_cache.json` — list of book dicts with keys: TITULO, AUTOR, PAIS, DATA_TERMINO, NOTA, NUM_PAG, FORMATO, IDIOMA, TIPO, URL_CAPA
- `.tmp/authors_cache.json` — list of author dicts with keys: Nome, Pais, Url_foto

## Manual Refresh
To force a re-fetch bypassing the cache:
```bash
python tools/fetch_books.py --force
python tools/fetch_authors.py --force
```
