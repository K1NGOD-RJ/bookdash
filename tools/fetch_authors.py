"""
WAT Tool: fetch_authors.py
Fetches the authors metadata CSV from Google Sheets and caches to .tmp/authors_cache.json.
Respects TTL: only re-downloads if cache is stale or missing.

Usage:
    python tools/fetch_authors.py          # fetch and cache
    python tools/fetch_authors.py --force  # force re-fetch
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
CACHE_FILE = BASE_DIR / '.tmp' / 'authors_cache.json'
CSV_URL = os.getenv('AUTHORS_CSV_URL', '')


def fetch_and_cache_authors(ttl: int = 1800, force: bool = False) -> list[dict]:
    """Return parsed authors list. Uses cache if fresh, otherwise re-downloads."""
    if not force and CACHE_FILE.exists():
        age = time.time() - CACHE_FILE.stat().st_mtime
        if age < ttl:
            with open(CACHE_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)

    print(f"[fetch_authors] Downloading from Google Sheets...", file=sys.stderr)
    authors = _download_authors()
    _save_cache(authors)
    print(f"[fetch_authors] Cached {len(authors)} authors.", file=sys.stderr)
    return authors


def _download_authors() -> list[dict]:
    if not CSV_URL:
        raise ValueError("AUTHORS_CSV_URL not set in .env")

    response = requests.get(CSV_URL, timeout=30)
    response.raise_for_status()

    raw = response.content
    try:
        content = raw.decode('utf-8-sig')
    except UnicodeDecodeError:
        content = raw.decode('latin-1')
    reader = csv.DictReader(io.StringIO(content))

    authors = []
    for row in reader:
        name = (row.get('Nome') or '').strip()
        if not name:
            continue

        # Normalize country field: the column may be "Pais", "País", or "PAIS"
        country = (
            row.get('Pais') or
            row.get('País') or
            row.get('PAIS') or
            ''
        ).strip()

        authors.append({
            'Nome': name,
            'Pais': country,
            'Url_foto': (row.get('Url_foto') or '').strip(),
        })

    return authors


def _save_cache(data: list[dict]) -> None:
    CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(CACHE_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False)


if __name__ == '__main__':
    force = '--force' in sys.argv
    authors = fetch_and_cache_authors(force=force)
    print(f"Loaded {len(authors)} authors.")
    if authors:
        print("Sample:", authors[0])
