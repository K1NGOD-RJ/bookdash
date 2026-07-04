"""
One-off migration backup: dump every user's books + authors from a Django
SQLite database to a single JSON file, keyed by user email.

This is the safety net and the migration input for the move to Supabase.
Wishlist data is intentionally NOT exported (the feature is being dropped).

Usage:
    python tools/export_backup.py [path/to/db.sqlite3] [path/to/output.json]

Defaults:
    db      = ./prod_db.sqlite3  (the DB pulled down from Oracle Cloud)
    output  = ./backup/books_authors_all_users.json

The output structure is:
{
  "exported_at": "<iso timestamp>",
  "source_db": "<path>",
  "users": {
    "<email>": {
      "email": "...",
      "is_superuser": bool,
      "date_joined": "...",
      "books": [ { ...all book fields... }, ... ],
      "authors": [ { ...all author fields... }, ... ]
    },
    ...
  }
}
"""

import json
import os
import sqlite3
import sys
from datetime import datetime, timezone


BOOK_FIELDS = [
    "title", "author_name", "country", "completion_date", "rating", "pages",
    "format", "language", "book_type", "cover_url", "isbn", "created_at",
    "status", "arrival_date", "publisher", "release_year",
]

AUTHOR_FIELDS = ["name", "country", "photo_url", "gender", "prizes"]


def _rows(cur, table, fields, user_id):
    cols = ", ".join(fields)
    cur.execute(f"SELECT {cols} FROM {table} WHERE user_id = ?", (user_id,))
    out = []
    for row in cur.fetchall():
        item = dict(zip(fields, row))
        # prizes is stored as a JSON string (Django JSONField); decode it.
        if "prizes" in item and isinstance(item["prizes"], str):
            try:
                item["prizes"] = json.loads(item["prizes"]) if item["prizes"] else []
            except (ValueError, TypeError):
                item["prizes"] = []
        out.append(item)
    return out


def export(db_path, out_path):
    if not os.path.exists(db_path):
        sys.exit(f"ERROR: database not found: {db_path}\n"
                 f"Pull the production DB from Oracle Cloud first "
                 f"(e.g. scp opc@<host>:/path/db.sqlite3 ./prod_db.sqlite3).")

    conn = sqlite3.connect(db_path)
    cur = conn.cursor()

    cur.execute("SELECT id, email, username, is_superuser, date_joined FROM auth_user")
    users_rows = cur.fetchall()

    data = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "source_db": os.path.abspath(db_path),
        "users": {},
    }

    total_books = total_authors = 0
    for uid, email, username, is_superuser, date_joined in users_rows:
        # username == email in this app, but fall back to username if email blank.
        key = email or username
        books = _rows(cur, "dashboard_book", BOOK_FIELDS, uid)
        authors = _rows(cur, "dashboard_author", AUTHOR_FIELDS, uid)
        total_books += len(books)
        total_authors += len(authors)
        data["users"][key] = {
            "email": key,
            "is_superuser": bool(is_superuser),
            "date_joined": date_joined,
            "books": books,
            "authors": authors,
        }
        print(f"  {key}: {len(books)} books, {len(authors)} authors")

    conn.close()

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    print(f"\nExported {len(users_rows)} users, "
          f"{total_books} books, {total_authors} authors")
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    db = sys.argv[1] if len(sys.argv) > 1 else "prod_db.sqlite3"
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join("backup", "books_authors_all_users.json")
    export(db, out)
