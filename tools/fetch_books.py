"""
WAT Tool: fetch_books.py
Fetches the books CSV from Google Sheets and caches it to .tmp/books_cache.json.
Respects TTL: only re-downloads if cache is stale or missing.

Usage:
    python tools/fetch_books.py          # fetch and cache
    python tools/fetch_books.py --force  # force re-fetch even if cache is fresh
"""

import csv
import io
import json
import os
import sys
import time
from pathlib import Path

import requests
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent
CACHE_FILE = BASE_DIR / '.tmp' / 'books_cache.json'
CSV_URL = os.getenv('BOOKS_CSV_URL', '')


def fetch_and_cache_books(ttl: int = 1800, force: bool = False) -> list[dict]:
    """Return parsed books list. Uses cache if fresh, otherwise re-downloads."""
    if not force and CACHE_FILE.exists():
        age = time.time() - CACHE_FILE.stat().st_mtime
        if age < ttl:
            with open(CACHE_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)

    print(f"[fetch_books] Downloading from Google Sheets...", file=sys.stderr)
    books = _download_books()
    _save_cache(books)
    print(f"[fetch_books] Cached {len(books)} books.", file=sys.stderr)
    return books


def _download_books() -> list[dict]:
    if not CSV_URL:
        raise ValueError("BOOKS_CSV_URL not set in .env")

    response = requests.get(CSV_URL, timeout=30)
    response.raise_for_status()

    # Try utf-8 first, fall back to latin-1 (Google Sheets sometimes uses latin-1)
    raw = response.content
    try:
        content = raw.decode('utf-8-sig')
    except UnicodeDecodeError:
        content = raw.decode('latin-1')
    reader = csv.DictReader(io.StringIO(content))

    books = []
    for row in reader:
        titulo = (row.get('TITULO') or '').strip()
        if not titulo:
            continue  # skip empty rows

        books.append({
            'TITULO': titulo,
            'AUTOR': (row.get('AUTOR') or '').strip(),
            'PAIS': (row.get('PAIS') or '').strip(),
            'DATA_TERMINO': (row.get('DATA_TERMINO') or '').strip(),
            'NOTA': _to_float(row.get('NOTA')),
            'NUM_PAG': _to_int(row.get('NUM_PAG')),
            'FORMATO': (row.get('FORMATO') or '').strip(),
            'IDIOMA': (row.get('IDIOMA') or '').strip(),
            'TIPO': (row.get('TIPO') or '').strip(),
            'URL_CAPA': (row.get('URL_CAPA') or '').strip(),
        })

    return books


def _save_cache(data: list[dict]) -> None:
    CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(CACHE_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False)


def _to_float(value) -> float:
    try:
        return float(str(value).replace(',', '.'))
    except (TypeError, ValueError):
        return 0.0


def _to_int(value) -> int:
    try:
        return int(float(str(value).replace(',', '.')))
    except (TypeError, ValueError):
        return 0


if __name__ == '__main__':
    force = '--force' in sys.argv
    books = fetch_and_cache_books(force=force)
    print(f"Loaded {len(books)} books.")
    if books:
        print("Sample:", books[0])
