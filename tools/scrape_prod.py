"""
Recover a user's BookDash library from the LIVE Django app (Oracle prod) by
parsing its rendered pages, since the SSH key to the box was lost and Run Command
is unavailable. Uses the user's own session cookie (they authorize the pull).

Per user it reads:
  /estante/  -> every book (all statuses) via <div class="book-spine" data-*>,
               grouped by the <div class="shelf-section" data-section="..."> it sits in.
  /          -> <script id="books-by-country"> JSON to enrich read books with
               language (IDIOMA) and type (TIPO), which the spines don't carry.
  /autores/  -> <script id="authors-data"> JSON for author metadata.

Fields not exposed anywhere on this (older) prod build — publisher, isbn,
release_year, arrival_date — come out empty/null. Everything else is preserved.

Usage (run once per user, merges into the shared backup file):
    python tools/scrape_prod.py <sessionid_cookie> <email> [out_json]

Default out_json = backup/books_authors_all_users.json
"""

import html
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timezone

BASE = "http://163.176.209.171:8080"


def fetch(path, cookie):
    req = urllib.request.Request(BASE + path, headers={"Cookie": f"sessionid={cookie}"})
    with urllib.request.urlopen(req, timeout=45) as r:
        return r.read().decode("utf-8")


def parse_date(d):
    """dd/mm/yyyy -> yyyy-mm-dd, else None."""
    d = (d or "").strip()
    if "/" not in d:
        return None
    p = d.split("/")
    if len(p) != 3:
        return None
    return f"{p[2]}-{p[1].zfill(2)}-{p[0].zfill(2)}"


def scrape_user(cookie, email):
    estante = fetch("/estante/", cookie)
    overview = fetch("/", cookie)
    autores = fetch("/autores/", cookie)

    # (title, author) -> {language, book_type} for read books
    enrich = {}
    m = re.search(r'<script id="books-by-country" type="application/json">(.*?)</script>', overview, re.S)
    if m:
        for _country, lst in json.loads(html.unescape(m.group(1))).items():
            for b in lst:
                key = (b.get("TITULO", "").strip(), b.get("AUTOR", "").strip())
                enrich[key] = {
                    "language": b.get("IDIOMA") or "Português",
                    "book_type": b.get("TIPO") or "Ficção",
                }

    books = []
    # split by shelf section so each spine inherits the section's status
    parts = re.split(r'<div class="shelf-section" data-section="([a-z_]+)">', estante)
    for i in range(1, len(parts), 2):
        status = parts[i]
        content = parts[i + 1]
        for mm in re.finditer(r'<div class="book-spine"([^>]*)>', content):
            attrs = mm.group(1)

            def g(name, a=attrs):
                r = re.search(rf'data-{name}="([^"]*)"', a)
                return html.unescape(r.group(1)) if r else ""

            title, author = g("title"), g("author")
            enr = enrich.get((title.strip(), author.strip()), {})
            rating = (g("rating") or "0").replace(",", ".")
            pages = re.sub(r"[^0-9]", "", g("pages") or "") or "0"
            books.append({
                "title": title,
                "author_name": author,
                "country": g("country"),
                "completion_date": parse_date(g("date")),
                "rating": float(rating or 0),
                "pages": int(pages),
                "format": g("format") or "Físico",
                "language": enr.get("language", "Português"),
                "book_type": enr.get("book_type", "Ficção"),
                "cover_url": g("cover"),
                "isbn": "",
                "arrival_date": None,
                "release_year": None,
                "publisher": "",
                "status": status,
            })

    authors = []
    ma = re.search(r'<script id="authors-data" type="application/json">(.*?)</script>', autores, re.S)
    if ma:
        for a in json.loads(html.unescape(ma.group(1))):
            authors.append({
                "name": a.get("name", ""),
                "country": a.get("country", "") or "",
                "photo_url": a.get("photo", "") or "",
                "gender": a.get("gender", "") or "",
                "prizes": a.get("prizes", []) or [],
            })

    return {"email": email, "books": books, "authors": authors}


def main():
    if len(sys.argv) < 3:
        sys.exit("Usage: python tools/scrape_prod.py <sessionid_cookie> <email> [out_json]")
    cookie, email = sys.argv[1], sys.argv[2]
    out = sys.argv[3] if len(sys.argv) > 3 else os.path.join("backup", "books_authors_all_users.json")

    user = scrape_user(cookie, email)

    # per-status summary
    counts = {}
    for b in user["books"]:
        counts[b["status"]] = counts.get(b["status"], 0) + 1
    print(f"{email}: {len(user['books'])} books {counts}, {len(user['authors'])} authors")

    # merge into shared backup
    if os.path.exists(out):
        data = json.load(open(out, encoding="utf-8"))
    else:
        data = {"exported_at": datetime.now(timezone.utc).isoformat(),
                "source": "scraped from live prod app", "users": {}}
    data["users"][email] = {"email": email, "books": user["books"], "authors": user["authors"]}
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    json.dump(data, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(f"merged into {out} (now {len(data['users'])} user(s))")


if __name__ == "__main__":
    main()
