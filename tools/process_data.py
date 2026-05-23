"""
WAT Tool: process_data.py
Pure Python data aggregation. No Django imports — callable from anywhere.
Mirrors the useMemo computations in App.jsx.
"""

import sys
import warnings
from collections import defaultdict

from tools.country_map import COUNTRY_NAME_TO_ISO


def compute_kpis(books: list[dict]) -> dict:
    total_books = len(books)
    total_pages = sum(b.get('NUM_PAG') or 0 for b in books)
    ratings = [b.get('NOTA') or 0 for b in books if (b.get('NOTA') or 0) > 0]
    avg_rating = round(sum(ratings) / len(ratings), 1) if ratings else 0.0
    countries = {b.get('PAIS', '').strip() for b in books if b.get('PAIS', '').strip()}
    return {
        'total_books': total_books,
        'total_pages': total_pages,
        'avg_rating': avg_rating,
        'countries_count': len(countries),
    }


def compute_country_data(books: list[dict]) -> list[dict]:
    counts: dict[str, int] = defaultdict(int)
    for book in books:
        country = (book.get('PAIS') or 'Unknown').strip()
        counts[country] += 1

    result = []
    unmapped = []
    for name, count in sorted(counts.items(), key=lambda x: -x[1]):
        iso = COUNTRY_NAME_TO_ISO.get(name)
        if iso is None:
            unmapped.append(name)
        result.append({'name': name, 'count': count, 'iso': iso})

    if unmapped:
        print(
            f"[process_data] WARNING: No ISO mapping for countries: {unmapped}. "
            "Add them to tools/country_map.py to show on the map.",
            file=sys.stderr
        )

    return result


def compute_timeline_data(books: list[dict], view: str = 'ano') -> list[dict]:
    """
    view: 'ano' for annual, 'mes' for monthly
    Returns list of {label, count} sorted by period.
    """
    MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
              'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

    counts: dict[str, int] = defaultdict(int)
    for book in books:
        date_str = (book.get('DATA_TERMINO') or '').strip()
        if not date_str or '/' not in date_str:
            continue
        parts = date_str.split('/')
        if len(parts) < 3:
            continue
        day, month, year = parts[0], parts[1], parts[2]
        key = year if view == 'ano' else f"{year}-{month.zfill(2)}"
        counts[key] += 1

    result = []
    for key in sorted(counts.keys()):
        if view == 'mes' and '-' in key:
            year, month_num = key.split('-')
            label = f"{MONTHS[int(month_num) - 1]}/{year}"
        else:
            label = key
        result.append({'label': label, 'count': counts[key]})

    return result


def compute_format_data(books: list[dict]) -> list[dict]:
    counts: dict[str, int] = defaultdict(int)
    for book in books:
        fmt = (book.get('FORMATO') or 'Não informado').strip()
        counts[fmt] += 1
    return sorted(
        [{'name': k, 'value': v} for k, v in counts.items()],
        key=lambda x: -x['value']
    )


def compute_language_data(books: list[dict]) -> list[dict]:
    counts: dict[str, int] = defaultdict(int)
    for book in books:
        lang = (book.get('IDIOMA') or 'Não informado').strip()
        counts[lang] += 1
    return sorted(
        [{'name': k, 'value': v} for k, v in counts.items()],
        key=lambda x: -x['value']
    )


def get_book_types(books: list[dict]) -> list[str]:
    types = set()
    for book in books:
        tipo = (book.get('TIPO') or '').strip()
        if tipo:
            types.add(tipo)
    return sorted(types)


def compute_authors_data(books: list[dict], authors_meta: list[dict]) -> list[dict]:
    """
    Merge book stats with author metadata.
    Returns all authors with: name, books, pages, avg_rating, photo, country, tipos (list).
    Filter and sort are handled client-side in authors.js.
    """
    meta_lookup = {m['Nome']: m for m in authors_meta}

    stats: dict[str, dict] = {}
    for book in books:
        author = (book.get('AUTOR') or 'Desconhecido').strip()
        if author not in stats:
            stats[author] = {
                'name': author,
                'books': 0,
                'pages': 0,
                'rating_sum': 0.0,
                'tipos': set(),
            }
        stats[author]['books'] += 1
        stats[author]['pages'] += book.get('NUM_PAG') or 0
        stats[author]['rating_sum'] += book.get('NOTA') or 0.0
        tipo = (book.get('TIPO') or '').strip()
        if tipo:
            stats[author]['tipos'].add(tipo)

    result = []
    for a in stats.values():
        meta = meta_lookup.get(a['name'], {})
        avg = round(a['rating_sum'] / a['books'], 1) if a['books'] else 0.0
        result.append({
            'name': a['name'],
            'books': a['books'],
            'pages': a['pages'],
            'avg_rating': avg,
            'photo': meta.get('Url_foto') or '',
            'country': meta.get('Pais') or '',
            'gender': meta.get('Genero') or '',
            'prizes': meta.get('Premios') or [],
            'tipos': sorted(a['tipos']),  # list for JSON serialization
        })

    return result


def get_books_by_author(books: list[dict]) -> dict[str, list[dict]]:
    result: dict[str, list[dict]] = defaultdict(list)
    for book in books:
        author = (book.get('AUTOR') or 'Desconhecido').strip()
        result[author].append(book)
    return dict(result)


def get_books_by_country(books: list[dict]) -> dict[str, list[dict]]:
    result: dict[str, list[dict]] = defaultdict(list)
    for book in books:
        country = (book.get('PAIS') or 'Unknown').strip()
        result[country].append(book)
    return dict(result)
