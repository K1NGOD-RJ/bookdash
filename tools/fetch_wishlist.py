"""
WAT Tool: fetch_wishlist.py
Scrapes a public Amazon Brazil wishlist using a headless browser (Playwright/Chromium)
and caches items to .tmp/wishlist_cache_{wishlist_id}.json.

Playwright is required because Amazon's bot detection blocks plain HTTP clients.
One-time setup: python -m playwright install chromium

Usage:
    python tools/fetch_wishlist.py          # fetch all wishlists in wishlists.json
    python tools/fetch_wishlist.py --force  # force re-scrape all
"""

import json
import os
import re
import sys
import time
from pathlib import Path

from bs4 import BeautifulSoup
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent
WISHLISTS_FILE = BASE_DIR / 'dashboard' / 'data' / 'wishlists.json'


class ScrapingBlockedError(Exception):
    pass


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def fetch_and_cache_wishlist(wishlist_id: str, url: str, ttl: int = 3600, force: bool = False) -> dict:
    """
    Returns:
        {
            'items': list[dict],   # wishlist items
            'error': str | None,   # error message if scraping failed
            'scraped_at': float,
        }
    Uses per-wishlist cache if fresh, otherwise re-scrapes Amazon with a headless browser.
    """
    cache_file = BASE_DIR / '.tmp' / f'wishlist_cache_{wishlist_id}.json'

    if not force and cache_file.exists():
        age = time.time() - cache_file.stat().st_mtime
        if age < ttl:
            with open(cache_file, 'r', encoding='utf-8') as f:
                return json.load(f)

    print(f'[fetch_wishlist] Scraping wishlist "{wishlist_id}"...', file=sys.stderr)
    result = _scrape_all_pages(url)
    _save_cache(cache_file, result)

    if result['error']:
        print(f'[fetch_wishlist] Failed: {result["error"]}', file=sys.stderr)
    else:
        print(f'[fetch_wishlist] Cached {len(result["items"])} items for "{wishlist_id}".', file=sys.stderr)

    return result


# ---------------------------------------------------------------------------
# Scraping logic
# ---------------------------------------------------------------------------

def _build_url(base: str, page: int = 1) -> str:
    sep = '&' if '?' in base else '?'
    params = 'sort=custom&layout=standard&viewType=list'
    if page > 1:
        params += f'&page={page}'
    return base + sep + params


def _scrape_all_pages(wishlist_url: str) -> dict:
    MAX_PAGES = 10
    all_items = []
    error = None

    try:
        if not wishlist_url:
            raise ValueError('Wishlist URL is empty')

        from playwright.sync_api import sync_playwright

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(
                locale='pt-BR',
                user_agent=(
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) '
                    'AppleWebKit/537.36 (KHTML, like Gecko) '
                    'Chrome/124.0.0.0 Safari/537.36'
                ),
            )
            page = context.new_page()

            seen_asins = set()
            for page_num in range(1, MAX_PAGES + 1):
                url = _build_url(wishlist_url, page_num)
                page.goto(url, wait_until='domcontentloaded', timeout=30000)

                try:
                    page.wait_for_selector('ul#g-items', timeout=8000)
                except Exception:
                    title = page.title()
                    if 'Algo deu errado' in title or 'Something went wrong' in title:
                        raise ScrapingBlockedError(
                            f'Amazon returned an error page: {title!r}'
                        )
                    break

                html = page.content()
                soup = BeautifulSoup(html, 'html.parser')

                if 'captcha' in html.lower():
                    raise ScrapingBlockedError('Amazon returned a CAPTCHA page')

                items = _parse_items(soup)
                new_items = [it for it in items if it['asin'] not in seen_asins]
                if not new_items:
                    break  # empty page or redirect loop (duplicate ASINs)
                all_items.extend(new_items)
                seen_asins.update(it['asin'] for it in new_items)

                has_next = bool(soup.select_one('li.a-last:not(.a-disabled)'))
                if not has_next:
                    break

                if page_num < MAX_PAGES:
                    time.sleep(1.5)

            browser.close()

    except ScrapingBlockedError as e:
        error = str(e)
    except Exception as e:
        error = f'Scraping error: {e}'

    return {
        'items': all_items,
        'error': error,
        'scraped_at': time.time(),
    }


def _parse_items(soup) -> list:
    results = []

    container = soup.select_one('ul#g-items')
    if not container:
        return results

    for li in container.select('li[data-itemid]'):
        # Title + URL first (href is needed for ASIN fallback extraction)
        title_tag = li.select_one('a[id^="itemName_"]')
        if not title_tag:
            continue
        title = title_tag.get_text(strip=True)
        if not title:
            continue
        href = title_tag.get('href', '')
        url = ('https://www.amazon.com.br' + href) if href.startswith('/') else href

        # ASIN — prefer data-asin attr, fall back to /dp/ segment in URL
        asin = li.get('data-asin', '')
        if not asin:
            m = re.search(r'/dp/([A-Z0-9]{10})', href)
            if m:
                asin = m.group(1)

        price_tag = li.select_one('.a-price .a-offscreen')
        if not price_tag:
            price_tag = li.select_one('span[id^="itemPrice_"]')
        price_text = price_tag.get_text(strip=True) if price_tag else ''
        price_value = _parse_price(price_text)

        image_url = ''
        img_tag = li.select_one('img')
        if img_tag:
            candidate = img_tag.get('data-src') or img_tag.get('src') or ''
            if candidate and 'transparent-pixel' not in candidate and not candidate.endswith('.gif'):
                # Upgrade Amazon thumbnail size codes (e.g. _SS135_, _SX300_) to _SL500_
                image_url = re.sub(r'\._[A-Z]{2}\d+_(?:\.[A-Z]{2}\d+_)*', '._SL500_', candidate)

        results.append({
            'title': title,
            'price_text': price_text,
            'price_value': price_value,
            'url': url,
            'image_url': image_url,
            'asin': asin,
        })

    return results


def _parse_price(text: str) -> float:
    if not text:
        return 0.0
    cleaned = re.sub(r'[^\d,]', '', text)
    cleaned = cleaned.replace('.', '').replace(',', '.')
    try:
        return float(cleaned)
    except ValueError:
        return 0.0


def _save_cache(cache_file: Path, data: dict) -> None:
    cache_file.parent.mkdir(parents=True, exist_ok=True)
    with open(cache_file, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False)


if __name__ == '__main__':
    force = '--force' in sys.argv
    try:
        with open(WISHLISTS_FILE, 'r', encoding='utf-8') as f:
            wishlists = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        wishlists = []

    if not wishlists:
        print('No wishlists configured in dashboard/data/wishlists.json')
        sys.exit(1)

    for wl in wishlists:
        print(f'\n--- {wl["name"]} ({wl["id"]}) ---')
        data = fetch_and_cache_wishlist(wishlist_id=wl['id'], url=wl['url'], force=force)
        if data['error']:
            print(f'ERROR: {data["error"]}')
        else:
            print(f'Loaded {len(data["items"])} items.')
            for i, item in enumerate(data['items'], 1):
                price = item['price_text'] or 'no price'
                print(f'  {i:2}. {item["title"][:60]} — {price}')
