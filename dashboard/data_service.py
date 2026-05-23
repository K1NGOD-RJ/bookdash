"""
Bridge between Django views and WAT tools.
Calls tools/, returns all processed data for the dashboard.
"""

import os
import sys

# Ensure project root is on sys.path so 'tools' is importable
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from dotenv import load_dotenv
load_dotenv()

from tools.fetch_books import fetch_and_cache_books
from tools.fetch_authors import fetch_and_cache_authors
from tools.fetch_wishlist import fetch_and_cache_wishlist
from tools import process_data

CACHE_TTL = int(os.getenv('CACHE_TTL', '1800'))
WISHLIST_CACHE_TTL = int(os.getenv('WISHLIST_CACHE_TTL', '3600'))


def get_wishlist_data(wishlist_id: str, url: str) -> dict:
    return fetch_and_cache_wishlist(wishlist_id=wishlist_id, url=url, ttl=WISHLIST_CACHE_TTL)


def get_dashboard_data(user=None) -> dict:
    if user is not None and user.is_authenticated:
        from dashboard.models import Book, Author
        books = [
            {
                'TITULO': b.title,
                'AUTOR': b.author_name,
                'PAIS': b.country,
                'DATA_TERMINO': b.completion_date.strftime('%d/%m/%Y') if b.completion_date else '',
                'NOTA': b.rating,
                'NUM_PAG': b.pages,
                'FORMATO': b.format,
                'IDIOMA': b.language,
                'TIPO': b.book_type,
                'URL_CAPA': b.cover_url,
            }
            for b in Book.objects.filter(user=user, status='lido')
        ]
        authors_meta = [
            {'Nome': a.name, 'Pais': a.country, 'Url_foto': a.photo_url, 'Genero': a.gender, 'Premios': a.prizes}
            for a in Author.objects.filter(user=user)
        ]
    else:
        books = fetch_and_cache_books(ttl=CACHE_TTL)
        authors_meta = fetch_and_cache_authors(ttl=CACHE_TTL)

    return {
        'kpis': process_data.compute_kpis(books),
        'country_data': process_data.compute_country_data(books),
        'timeline_annual': process_data.compute_timeline_data(books, view='ano'),
        'timeline_monthly': process_data.compute_timeline_data(books, view='mes'),
        'format_data': process_data.compute_format_data(books),
        'language_data': process_data.compute_language_data(books),
        'authors_data': process_data.compute_authors_data(books, authors_meta),
        'book_types': process_data.get_book_types(books),
        'books_by_country': process_data.get_books_by_country(books),
        'books_by_author': process_data.get_books_by_author(books),
    }
