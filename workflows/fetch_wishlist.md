# Workflow: Fetch Amazon Brazil Wishlist

## Objective
Scrape the public Amazon Brazil wishlist and cache items to `.tmp/wishlist_cache.json`
for display in the BookDash "Lista de Desejos" tab.

## Required Inputs
- `WISHLIST_URL` from `.env` — full public wishlist share URL
- `WISHLIST_CACHE_TTL` from `.env` (default 3600 seconds / 1 hour)

## Prerequisites
- `playwright` Python package installed: `pip install playwright`
- Chromium browser installed: `python -m playwright install chromium`

## Tool
- `tools/fetch_wishlist.py`

## Steps
1. Check if `.tmp/wishlist_cache.json` exists and its `mtime` is less than `WISHLIST_CACHE_TTL` seconds ago
2. If fresh: load from cache file — no browser launched
3. If stale or absent:
   a. Launch headless Chromium via Playwright (required — Amazon blocks plain HTTP clients)
   b. Set locale to `pt-BR` and a Chrome user-agent
   c. Navigate to `WISHLIST_URL` with `sort=custom&layout=standard&viewType=list` params
   d. Wait for `ul#g-items` to appear (max 8 seconds)
   e. If "Algo deu errado" title detected → raise `ScrapingBlockedError`
   f. Parse `ul#g-items li[data-itemid]` — extract title, price, image, ASIN, URL
   g. Check for pagination: if `li.a-last:not(.a-disabled)` exists, wait 1.5s and fetch next page
   h. Repeat up to 10 pages maximum
   i. Close browser
4. Save result dict `{items, error, scraped_at}` to `.tmp/wishlist_cache.json`
5. Return result

## Edge Cases
- **Amazon error page ("Algo deu errado")**: Amazon temporarily blocks the IP or detects automation.
  - Detected by checking the page title after navigation
  - Returns `error` field set with the page title; `items` will be empty or stale from cache
  - Resolution: Wait 10–30 minutes before retrying. Use "Tentar Novamente" in the UI or `--force` flag.
- **No `ul#g-items` found after waiting**: Wishlist is empty, or page structure changed.
  - If empty: returns empty list without error
  - If page structure changed: inspect live page source and update selectors in `_parse_items()`
- **Price not found**: Some items (pre-orders, out-of-stock) have no listed price.
  - `price_text` = empty string, `price_value` = 0.0
  - UI shows "Preço não disponível"
  - Sort by price puts these items at the end
- **Image lazy loading**: Amazon uses `data-src` for deferred images.
  - Parser checks `data-src` before `src`. Since Playwright waits for `domcontentloaded`,
    lazy images may not have loaded yet. If images appear as placeholders, increase the
    `wait_for_selector` timeout or add a brief `page.wait_for_timeout(2000)` after navigation.

## Outputs
`.tmp/wishlist_cache.json`:
```json
{
  "items": [
    {
      "title": "Nome do Livro",
      "price_text": "R$ 49,90",
      "price_value": 49.9,
      "url": "https://www.amazon.com.br/dp/XXXXXXXXXX",
      "image_url": "https://m.media-amazon.com/images/...",
      "asin": "XXXXXXXXXX"
    }
  ],
  "error": null,
  "scraped_at": 1711234567.0
}
```

## Manual Refresh
```bash
python tools/fetch_wishlist.py --force
```

Or visit `http://localhost:8000/lista-de-desejos/?refresh=1` in the browser.

## Rate Limiting Notes
- TTL defaults to 3600s (1 hour). Do not lower below 1800s.
- Playwright launches a full Chromium instance per scrape — this takes ~5–10 seconds.
  The cache ensures this only happens once per hour during normal use.
- If the dashboard receives many concurrent requests during a cache miss, multiple
  browser instances may launch simultaneously. This is unlikely in personal use.
