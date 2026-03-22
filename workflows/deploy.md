# Workflow: Deploy BookDash

## Objective
Run the Django BookDash dashboard locally or on a server.

## Prerequisites
- Python 3.10+
- `.env` file configured (see below)
- Internet access to reach Google Sheets URLs

## Setup

### 1. Install dependencies
```bash
pip install -r requirements.txt
```

### 2. Configure .env
Copy `.env` and set the correct values:
```
BOOKS_CSV_URL=<Google Sheets CSV export URL for books tab>
AUTHORS_CSV_URL=<Google Sheets CSV export URL for authors tab>
CACHE_TTL=1800
SECRET_KEY=<generate with: python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())">
DEBUG=True
```

### 3. Create .tmp directory
The cache directory is created automatically by the fetch tools when first run.
It is gitignored — do not commit cache files.

### 4. Run the development server
```bash
python manage.py runserver
```
Open http://localhost:8000

## Data Refresh
Data is cached for `CACHE_TTL` seconds (default 30 min).
To force immediate refresh:
```bash
python tools/fetch_books.py --force
python tools/fetch_authors.py --force
```
Then reload the page.

## Production Notes
- Set `DEBUG=False` in `.env`
- Set a strong `SECRET_KEY`
- Set `ALLOWED_HOSTS` to your domain in `bookdash/settings.py`
- Run `python manage.py collectstatic` and serve `/staticfiles/` via Nginx/Apache
- Use gunicorn: `gunicorn bookdash.wsgi:application`
