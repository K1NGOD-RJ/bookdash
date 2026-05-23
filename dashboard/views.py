import json
import re
import unicodedata
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from .data_service import get_dashboard_data, get_wishlist_data
from .models import Author, Book, Wishlist, WishlistTarget
from tools.fetch_wishlist import fetch_and_cache_wishlist
from tools.country_map import COUNTRY_NAME_TO_ISO

_LANG_MAP = {
    'pt': 'Português', 'en': 'Inglês', 'es': 'Espanhol', 'fr': 'Francês',
    'de': 'Alemão', 'it': 'Italiano', 'ja': 'Japonês', 'zh': 'Chinês',
    'ru': 'Russo', 'ar': 'Árabe', 'ko': 'Coreano',
}

# Deduplicated country list (one name per ISO code, alphabetical)
def _country_list():
    seen = set()
    names = []
    for name, iso in COUNTRY_NAME_TO_ISO.items():
        if iso not in seen:
            seen.add(iso)
            names.append(name)
    return sorted(names)

BASE_DIR = Path(__file__).resolve().parent.parent


def _slugify(text):
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode()
    text = re.sub(r'[^\w\s-]', '', text.lower())
    return re.sub(r'[-\s]+', '-', text).strip('-')


def _count_below_target(wishlist_pk: int, user) -> int:
    cache_file = BASE_DIR / '.tmp' / f'wishlist_cache_{wishlist_pk}.json'
    if not cache_file.exists():
        return 0
    try:
        with open(cache_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        targets = {t.asin: t.target_price for t in WishlistTarget.objects.filter(user=user)}
        return sum(
            1 for item in data.get('items', [])
            if item.get('price_value') and item.get('asin')
            and targets.get(item['asin'])
            and item['price_value'] <= targets[item['asin']]
        )
    except Exception:
        return 0


# ── Auth views ────────────────────────────────────────────────────────────────

def login_view(request):
    if request.user.is_authenticated:
        return redirect('overview')
    error = None
    if request.method == 'POST':
        email = request.POST.get('email', '').strip().lower()
        password = request.POST.get('password', '')
        user = authenticate(request, email=email, password=password)
        if user:
            login(request, user)
            return redirect(request.GET.get('next') or 'overview')
        error = 'E-mail ou senha inválidos.'
    return render(request, 'dashboard/login.html', {'error': error})


def logout_view(request):
    logout(request)
    return redirect('login')


def register_view(request):
    if request.user.is_authenticated:
        return redirect('overview')
    error = None
    if request.method == 'POST':
        email = request.POST.get('email', '').strip().lower()
        password = request.POST.get('password', '')
        if not email or not password:
            error = 'Preencha todos os campos.'
        elif User.objects.filter(email=email).exists():
            error = 'Este e-mail já está em uso.'
        else:
            user = User.objects.create_user(username=email, email=email, password=password)
            login(request, user)
            return redirect('overview')
    return render(request, 'dashboard/register.html', {'error': error})


# ── Dashboard views ───────────────────────────────────────────────────────────

@login_required
def overview(request):
    data = get_dashboard_data(request.user)
    user_books = Book.objects.filter(user=request.user).select_related()
    _gender_label = {'M': 'Masculino', 'F': 'Feminino', 'NB': 'Não-Binário'}
    gender_counts = {}
    for book in Book.objects.filter(user=request.user, status='lido'):
        author = Author.objects.filter(user=request.user, name=book.author_name).first()
        g = (author.gender if author else '') or ''
        label = _gender_label.get(g, 'Não informado')
        gender_counts[label] = gender_counts.get(label, 0) + 1
    gender_data = [{'name': k, 'value': v} for k, v in gender_counts.items()]
    context = {
        'kpis': data['kpis'],
        'country_data': data['country_data'],
        'timeline_annual': data['timeline_annual'],
        'timeline_monthly': data['timeline_monthly'],
        'format_data': data['format_data'],
        'language_data': data['language_data'],
        'books_by_country': data['books_by_country'],
        'gender_data': gender_data,
        'user_books': user_books,
        'country_list': _country_list(),
        'active_tab': 'geral',
    }
    return render(request, 'dashboard/overview.html', context)


@login_required
def authors(request):
    data = get_dashboard_data(request.user)
    user_authors = Author.objects.filter(user=request.user)
    context = {
        'kpis': data['kpis'],
        'authors_data': data['authors_data'],
        'book_types': data['book_types'],
        'books_by_author': data['books_by_author'],
        'user_authors': user_authors,
        'country_list': _country_list(),
        'active_tab': 'autores',
    }
    return render(request, 'dashboard/authors.html', context)


@login_required
def book_search(request):
    q = request.GET.get('q', '').strip()
    if not q:
        return JsonResponse({'items': []})
    clean = re.sub(r'[-\s]', '', q)
    query = f'isbn:{clean}' if re.match(r'^\d{10,13}$', clean) else q
    url = ('https://www.googleapis.com/books/v1/volumes?'
           + urllib.parse.urlencode({
               'q': query,
               'maxResults': 8,
               'fields': 'items(volumeInfo(title,authors,publisher,pageCount,language,imageLinks,industryIdentifiers))',
           }))
    try:
        with urllib.request.urlopen(url, timeout=6) as resp:
            data = json.loads(resp.read())
    except Exception:
        return JsonResponse({'items': [], 'error': 'Falha na busca. Tente novamente.'})
    items = []
    for item in data.get('items', []):
        vi = item.get('volumeInfo', {})
        isbn = next(
            (x['identifier'] for x in vi.get('industryIdentifiers', [])
             if x['type'] in ('ISBN_13', 'ISBN_10')),
            '',
        )
        items.append({
            'title': vi.get('title', ''),
            'authors': vi.get('authors', []),
            'publisher': vi.get('publisher', ''),
            'pages': vi.get('pageCount') or 0,
            'language': _LANG_MAP.get(vi.get('language', ''), vi.get('language', 'Português')),
            'cover': vi.get('imageLinks', {}).get('thumbnail', '').replace('http:', 'https:'),
            'isbn': isbn,
            'published_date': vi.get('publishedDate', ''),
        })
    return JsonResponse({'items': items})


@login_required
@require_POST
def add_book(request):
    title = request.POST.get('title', '').strip()
    author_name = request.POST.get('author_name', '').strip()
    if not title or not author_name:
        return redirect('overview')
    country = request.POST.get('country', '').strip()
    format_ = request.POST.get('format', 'Físico')
    book_type = request.POST.get('book_type', 'Ficção')
    language = request.POST.get('language', 'Português')
    pages = int(request.POST.get('pages') or 0)
    rating = float(request.POST.get('rating') or 0)
    isbn = request.POST.get('isbn', '').strip()
    cover_url = request.POST.get('cover_url', '').strip()
    status = request.POST.get('status', 'lido')
    if status not in ('lido', 'lendo', 'quero_ler'):
        status = 'lido'
    date_str = request.POST.get('completion_date', '').strip()
    completion_date = None
    if date_str:
        try:
            completion_date = datetime.strptime(date_str, '%Y-%m-%d').date()
        except ValueError:
            pass
    arrival_date_str = request.POST.get('arrival_date', '').strip()
    arrival_date = None
    if arrival_date_str:
        try:
            arrival_date = datetime.strptime(arrival_date_str, '%Y-%m-%d').date()
        except ValueError:
            pass
    release_year_str = request.POST.get('release_year', '').strip()
    release_year = int(release_year_str) if release_year_str.isdigit() else None
    publisher = request.POST.get('publisher', '').strip()
    Book.objects.create(
        user=request.user, title=title, author_name=author_name,
        country=country, completion_date=completion_date, rating=rating,
        pages=pages, format=format_, language=language, book_type=book_type,
        cover_url=cover_url, isbn=isbn, status=status,
        arrival_date=arrival_date, release_year=release_year, publisher=publisher,
    )
    Author.objects.get_or_create(
        user=request.user, name=author_name,
        defaults={'country': country},
    )
    return redirect('overview')


@login_required
@require_POST
def delete_book(request, book_id):
    Book.objects.filter(user=request.user, pk=book_id).delete()
    return redirect('overview')


@login_required
@require_POST
def edit_book(request, book_id):
    from datetime import date as date_type
    book = get_object_or_404(Book, pk=book_id, user=request.user)
    book.title = request.POST.get('title', book.title).strip() or book.title
    book.author_name = request.POST.get('author_name', book.author_name).strip() or book.author_name
    book.country = request.POST.get('country', book.country).strip()
    book.language = request.POST.get('language', book.language).strip()
    book.format = request.POST.get('format', book.format).strip()
    book.book_type = request.POST.get('book_type', book.book_type).strip()
    book.pages = int(request.POST.get('pages') or book.pages)
    rating_str = request.POST.get('rating', '').strip()
    book.rating = float(rating_str) if rating_str else book.rating
    cover_str = request.POST.get('cover_url', '').strip()
    book.cover_url = cover_str if cover_str else book.cover_url
    status = request.POST.get('status', book.status)
    if status in ('lido', 'lendo', 'quero_ler'):
        book.status = status
    date_str = request.POST.get('completion_date', '').strip()
    book.completion_date = date_type.fromisoformat(date_str) if date_str else None
    arrival_str = request.POST.get('arrival_date', '').strip()
    book.arrival_date = date_type.fromisoformat(arrival_str) if arrival_str else None
    release_year_str = request.POST.get('release_year', '').strip()
    book.release_year = int(release_year_str) if release_year_str.isdigit() else None
    book.publisher = request.POST.get('publisher', '').strip()
    book.save()
    return redirect('overview')


@login_required
def books_list(request):
    user_books = Book.objects.filter(user=request.user)
    books_data = [
        {
            'id': b.pk,
            'title': b.title,
            'author': b.author_name,
            'cover': b.cover_url,
            'rating': b.rating,
            'pages': b.pages,
            'format': b.format,
            'status': b.status,
            'book_type': b.book_type,
            'country': b.country,
            'language': b.language,
            'completion_date': b.completion_date.strftime('%d/%m/%Y') if b.completion_date else '',
            'publisher': b.publisher,
            'release_year': b.release_year or '',
            'arrival_date': b.arrival_date.strftime('%d/%m/%Y') if b.arrival_date else '',
        }
        for b in user_books
    ]
    context = {
        'books_data': books_data,
        'active_tab': 'livros',
    }
    return render(request, 'dashboard/books_list.html', context)


@login_required
def bookshelf(request):
    books = Book.objects.filter(user=request.user)
    context = {
        'books': books,
        'total': books.count(),
        'lidos': books.filter(status='lido').count(),
        'lendo': books.filter(status='lendo').count(),
        'quero_ler': books.filter(status='quero_ler').count(),
        'country_list': _country_list(),
        'active_tab': 'estante',
    }
    return render(request, 'dashboard/bookshelf.html', context)


@login_required
@require_POST
def set_book_status(request, book_id):
    status = request.POST.get('status', 'lido')
    if status not in ('lido', 'lendo', 'quero_ler'):
        status = 'lido'
    Book.objects.filter(user=request.user, pk=book_id).update(status=status)
    next_url = request.POST.get('next', '')
    return redirect(next_url if next_url else 'bookshelf')


@login_required
@require_POST
def edit_book_cover(request, book_id):
    cover_url = request.POST.get('cover_url', '').strip()
    Book.objects.filter(user=request.user, pk=book_id).update(cover_url=cover_url)
    return redirect('overview')


@login_required
@require_POST
def edit_author(request):
    name = request.POST.get('author_name', '').strip()
    country = request.POST.get('country', '').strip()
    photo_url = request.POST.get('photo_url', '').strip()
    gender = request.POST.get('gender', '').strip()
    prizes_raw = request.POST.get('prizes', '').strip()
    prizes = [p.strip() for p in prizes_raw.split(',') if p.strip()] if prizes_raw else []
    Author.objects.filter(user=request.user, name=name).update(
        country=country, photo_url=photo_url, gender=gender, prizes=prizes,
    )
    return redirect('authors')


@login_required
def wishlist(request, wishlist_id=None):
    wishlists = list(Wishlist.objects.filter(user=request.user))

    if not wishlists:
        return render(request, 'dashboard/wishlist.html', {
            'wishlists': [],
            'active_wishlist': None,
            'wishlist_items': [],
            'wishlist_error': None,
            'wishlist_count': 0,
            'active_tab': 'wishlist',
        })

    if wishlist_id is None:
        return redirect('wishlist_detail', wishlist_id=wishlists[0].slug)

    active = next((w for w in wishlists if w.slug == wishlist_id), wishlists[0])

    force = request.GET.get('refresh') == '1'
    data = fetch_and_cache_wishlist(wishlist_id=str(active.pk), url=active.url, force=True) \
        if force else get_wishlist_data(str(active.pk), active.url)

    targets = {t.asin: t.target_price for t in WishlistTarget.objects.filter(user=request.user)}
    items = data['items']
    for item in items:
        item['target_price'] = targets.get(item['asin']) or None

    enriched = [
        {
            'id': w.slug,
            'name': w.name,
            'url': w.url,
            'below_target_count': _count_below_target(w.pk, request.user),
        }
        for w in wishlists
    ]
    active_dict = {'id': active.slug, 'name': active.name, 'url': active.url}

    return render(request, 'dashboard/wishlist.html', {
        'wishlists': enriched,
        'active_wishlist': active_dict,
        'wishlist_items': items,
        'wishlist_error': data.get('error'),
        'wishlist_count': len(items),
        'active_tab': 'wishlist',
    })


@login_required
@require_POST
def add_wishlist(request):
    name = request.POST.get('name', '').strip()
    url = request.POST.get('url', '').strip()
    if not name or not url:
        return redirect('wishlist')
    slug = _slugify(name) or 'lista'
    existing = set(Wishlist.objects.filter(user=request.user).values_list('slug', flat=True))
    base, counter = slug, 2
    while slug in existing:
        slug = f'{base}-{counter}'
        counter += 1
    Wishlist.objects.create(user=request.user, slug=slug, name=name, url=url)
    return redirect('wishlist_detail', wishlist_id=slug)


@login_required
@require_POST
def edit_wishlist(request, wishlist_id):
    name = request.POST.get('name', '').strip()
    url = request.POST.get('url', '').strip()
    if not name or not url:
        return redirect('wishlist_detail', wishlist_id=wishlist_id)
    Wishlist.objects.filter(user=request.user, slug=wishlist_id).update(name=name, url=url)
    return redirect('wishlist_detail', wishlist_id=wishlist_id)


@login_required
@require_POST
def delete_wishlist(request, wishlist_id):
    wl = Wishlist.objects.filter(user=request.user, slug=wishlist_id).first()
    if wl:
        cache_file = BASE_DIR / '.tmp' / f'wishlist_cache_{wl.pk}.json'
        cache_file.unlink(missing_ok=True)
        wl.delete()
    remaining = list(Wishlist.objects.filter(user=request.user))
    if remaining:
        return redirect('wishlist_detail', wishlist_id=remaining[0].slug)
    return redirect('wishlist')


@login_required
def wishlist_items_json(request, wishlist_id):
    """Cache-only JSON endpoint for fast tab switching. Never triggers scraping."""
    try:
        wishlist_obj = Wishlist.objects.get(user=request.user, slug=wishlist_id)
    except Wishlist.DoesNotExist:
        return JsonResponse({'ok': False, 'error': 'Not found'}, status=404)

    cache_file = BASE_DIR / '.tmp' / f'wishlist_cache_{wishlist_obj.pk}.json'
    if cache_file.exists():
        try:
            with open(cache_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
        except Exception:
            data = {'items': [], 'error': 'Erro ao ler cache'}
    else:
        data = {'items': [], 'error': None}

    targets = {t.asin: t.target_price for t in WishlistTarget.objects.filter(user=request.user)}
    items = data.get('items', [])
    for item in items:
        item['target_price'] = targets.get(item.get('asin', '')) or None

    return JsonResponse({
        'ok': True,
        'items': items,
        'count': len(items),
        'error': data.get('error'),
    })


@csrf_exempt
@login_required
@require_POST
def set_wishlist_target(request):
    try:
        body = json.loads(request.body)
        asin = str(body.get('asin', '')).strip()
        target = body.get('target')
        if not asin:
            return JsonResponse({'ok': False, 'error': 'missing asin'}, status=400)
        if target:
            WishlistTarget.objects.update_or_create(
                user=request.user,
                asin=asin,
                defaults={'target_price': float(target)},
            )
        else:
            WishlistTarget.objects.filter(user=request.user, asin=asin).delete()
        return JsonResponse({'ok': True})
    except (ValueError, TypeError) as e:
        return JsonResponse({'ok': False, 'error': str(e)}, status=400)


@csrf_exempt
@login_required
@require_POST
def refresh_wishlist(request, wishlist_id):
    """Refresh a specific wishlist and return updated items."""
    try:
        wishlist = Wishlist.objects.get(user=request.user, slug=wishlist_id)
        # Force refresh from Amazon
        data = fetch_and_cache_wishlist(wishlist_id=str(wishlist.pk), url=wishlist.url, force=True)
        
        if data.get('error'):
            return JsonResponse({'ok': False, 'error': data['error']}, status=400)
        
        # Enrich items with target prices
        targets = {t.asin: t.target_price for t in WishlistTarget.objects.filter(user=request.user)}
        items = data['items']
        for item in items:
            item['target_price'] = targets.get(item['asin']) or None
        
        return JsonResponse({
            'ok': True,
            'items': items,
            'count': len(items),
        })
    except Wishlist.DoesNotExist:
        return JsonResponse({'ok': False, 'error': 'Wishlist not found'}, status=404)
    except Exception as e:
        return JsonResponse({'ok': False, 'error': str(e)}, status=500)


@csrf_exempt
@login_required
@require_POST
def refresh_all_wishlists(request, wishlist_id):
    """Refresh all wishlists and return updated data for the active wishlist."""
    try:
        # Get all wishlists for the user
        all_wishlists = list(Wishlist.objects.filter(user=request.user))
        
        # Get the active wishlist
        active_wishlist = Wishlist.objects.get(user=request.user, slug=wishlist_id)
        
        # Refresh all wishlists
        errors = []
        for wl in all_wishlists:
            try:
                fetch_and_cache_wishlist(wishlist_id=str(wl.pk), url=wl.url, force=True)
            except Exception as e:
                errors.append(f'{wl.name}: {str(e)}')
        
        # Get the active wishlist's updated data
        active_data = fetch_and_cache_wishlist(wishlist_id=str(active_wishlist.pk), url=active_wishlist.url, force=False)
        
        if active_data.get('error'):
            return JsonResponse({'ok': False, 'error': active_data['error']}, status=400)
        
        # Enrich items with target prices
        targets = {t.asin: t.target_price for t in WishlistTarget.objects.filter(user=request.user)}
        items = active_data['items']
        for item in items:
            item['target_price'] = targets.get(item['asin']) or None
        
        # Get badge counts for all wishlists
        badge_counts = {}
        for wl in all_wishlists:
            badge_counts[wl.slug] = _count_below_target(wl.pk, request.user)
        
        return JsonResponse({
            'ok': True,
            'items': items,
            'count': len(items),
            'badge_counts': badge_counts,
            'errors': errors,
        })
    except Wishlist.DoesNotExist:
        return JsonResponse({'ok': False, 'error': 'Wishlist not found'}, status=404)


# ── Superuser config panel ────────────────────────────────────────────────────

def _superuser_required(view_func):
    """Decorator: redirects non-superusers to overview."""
    from functools import wraps
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated or not request.user.is_superuser:
            return redirect('overview')
        return view_func(request, *args, **kwargs)
    return wrapper


@_superuser_required
def config_panel(request):
    users = User.objects.all().order_by('date_joined')
    user_stats = []
    for u in users:
        user_stats.append({
            'user': u,
            'books_lido': Book.objects.filter(user=u, status='lido').count(),
            'books_lendo': Book.objects.filter(user=u, status='lendo').count(),
            'books_quero': Book.objects.filter(user=u, status='quero_ler').count(),
        })
    return render(request, 'dashboard/config.html', {
        'user_stats': user_stats,
        'active_tab': 'config',
    })


@_superuser_required
@require_POST
def config_set_password(request, user_id):
    target = get_object_or_404(User, pk=user_id)
    password = request.POST.get('password', '').strip()
    if password:
        target.set_password(password)
        target.save()
    return redirect('config_panel')


@_superuser_required
@require_POST
def config_update_user(request, user_id):
    target = get_object_or_404(User, pk=user_id)
    email = request.POST.get('email', '').strip().lower()
    is_active = request.POST.get('is_active') == '1'
    if email:
        target.email = email
        target.username = email
    target.is_active = is_active
    target.save()
    return redirect('config_panel')


@_superuser_required
@require_POST
def config_delete_user(request, user_id):
    if request.user.pk == user_id:
        return redirect('config_panel')  # can't delete yourself
    User.objects.filter(pk=user_id).delete()
    return redirect('config_panel')
