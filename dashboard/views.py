import json
import os
import re
import unicodedata
from pathlib import Path

from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from .data_service import get_dashboard_data, get_wishlist_data
from tools.fetch_wishlist import fetch_and_cache_wishlist

BASE_DIR = Path(__file__).resolve().parent.parent
TARGETS_FILE = os.path.join(os.path.dirname(__file__), 'data', 'wishlist_targets.json')
WISHLISTS_FILE = os.path.join(os.path.dirname(__file__), 'data', 'wishlists.json')


def _load_targets():
    try:
        with open(TARGETS_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return {}


def _load_wishlists():
    try:
        with open(WISHLISTS_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return []


def _save_wishlists(wishlists):
    with open(WISHLISTS_FILE, 'w', encoding='utf-8') as f:
        json.dump(wishlists, f, ensure_ascii=False, indent=2)


def _slugify(text):
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode()
    text = re.sub(r'[^\w\s-]', '', text.lower())
    return re.sub(r'[-\s]+', '-', text).strip('-')


def _count_below_target(wishlist_id: str, targets: dict) -> int:
    cache_file = BASE_DIR / '.tmp' / f'wishlist_cache_{wishlist_id}.json'
    if not cache_file.exists():
        return 0
    try:
        with open(cache_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        return sum(
            1 for item in data.get('items', [])
            if item.get('price_value') and item.get('asin')
            and targets.get(item['asin'])
            and item['price_value'] <= targets[item['asin']]
        )
    except Exception:
        return 0


def overview(request):
    data = get_dashboard_data()
    context = {
        'kpis': data['kpis'],
        'country_data': data['country_data'],
        'timeline_annual': data['timeline_annual'],
        'timeline_monthly': data['timeline_monthly'],
        'format_data': data['format_data'],
        'language_data': data['language_data'],
        'books_by_country': data['books_by_country'],
        'active_tab': 'geral',
    }
    return render(request, 'dashboard/overview.html', context)


def authors(request):
    data = get_dashboard_data()
    context = {
        'kpis': data['kpis'],
        'authors_data': data['authors_data'],
        'book_types': data['book_types'],
        'books_by_author': data['books_by_author'],
        'active_tab': 'autores',
    }
    return render(request, 'dashboard/authors.html', context)


def wishlist(request, wishlist_id=None):
    wishlists = _load_wishlists()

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
        return redirect('wishlist_detail', wishlist_id=wishlists[0]['id'])

    active = next((w for w in wishlists if w['id'] == wishlist_id), wishlists[0])

    force = request.GET.get('refresh') == '1'
    data = fetch_and_cache_wishlist(wishlist_id=active['id'], url=active['url'], force=True) \
        if force else get_wishlist_data(active['id'], active['url'])

    targets = _load_targets()
    items = data['items']
    for item in items:
        item['target_price'] = targets.get(item['asin']) or None

    enriched_wishlists = [
        {**wl, 'below_target_count': _count_below_target(wl['id'], targets)}
        for wl in wishlists
    ]

    return render(request, 'dashboard/wishlist.html', {
        'wishlists': enriched_wishlists,
        'active_wishlist': active,
        'wishlist_items': items,
        'wishlist_error': data.get('error'),
        'wishlist_count': len(items),
        'active_tab': 'wishlist',
    })


@csrf_exempt
@require_POST
def add_wishlist(request):
    name = request.POST.get('name', '').strip()
    url = request.POST.get('url', '').strip()
    if not name or not url:
        return redirect('wishlist')
    wishlists = _load_wishlists()
    slug = _slugify(name) or 'lista'
    existing_ids = {w['id'] for w in wishlists}
    base, counter = slug, 2
    while slug in existing_ids:
        slug = f'{base}-{counter}'
        counter += 1
    wishlists.append({'id': slug, 'name': name, 'url': url})
    _save_wishlists(wishlists)
    return redirect('wishlist_detail', wishlist_id=slug)


@csrf_exempt
@require_POST
def edit_wishlist(request, wishlist_id):
    name = request.POST.get('name', '').strip()
    url = request.POST.get('url', '').strip()
    if not name or not url:
        return redirect('wishlist_detail', wishlist_id=wishlist_id)
    wishlists = _load_wishlists()
    for wl in wishlists:
        if wl['id'] == wishlist_id:
            wl['name'] = name
            wl['url'] = url
            break
    _save_wishlists(wishlists)
    return redirect('wishlist_detail', wishlist_id=wishlist_id)


@csrf_exempt
@require_POST
def delete_wishlist(request, wishlist_id):
    wishlists = _load_wishlists()
    wishlists = [w for w in wishlists if w['id'] != wishlist_id]
    _save_wishlists(wishlists)
    cache_file = BASE_DIR / '.tmp' / f'wishlist_cache_{wishlist_id}.json'
    cache_file.unlink(missing_ok=True)
    if wishlists:
        return redirect('wishlist_detail', wishlist_id=wishlists[0]['id'])
    return redirect('wishlist')


@csrf_exempt
@require_POST
def set_wishlist_target(request):
    try:
        body = json.loads(request.body)
        asin = str(body.get('asin', '')).strip()
        target = body.get('target')
        if not asin:
            return JsonResponse({'ok': False, 'error': 'missing asin'}, status=400)
        targets = _load_targets()
        if target:
            targets[asin] = float(target)
        else:
            targets.pop(asin, None)
        os.makedirs(os.path.dirname(TARGETS_FILE), exist_ok=True)
        with open(TARGETS_FILE, 'w', encoding='utf-8') as f:
            json.dump(targets, f, ensure_ascii=False, indent=2)
        return JsonResponse({'ok': True})
    except (ValueError, TypeError) as e:
        return JsonResponse({'ok': False, 'error': str(e)}, status=400)
