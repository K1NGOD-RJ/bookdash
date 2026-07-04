# BookDash (React + Vite + Supabase)

The rebuilt BookDash frontend. Replaces the old Django app: no server, no web
scraping, no wishlist. Data lives in Supabase (Postgres + Auth), the SPA is
hosted on Netlify.

## Stack
- React + TypeScript + Vite
- Supabase (`@supabase/supabase-js`) — Postgres, email/password auth, Row-Level Security
- react-router-dom, react-chartjs-2 / chart.js, react-leaflet / leaflet
- Google Books API called directly from the browser (add-book search)

## Local development
```bash
cd web
cp .env.example .env      # fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

## One-time backend setup
1. Create a Supabase project. Copy the Project URL + anon key into `web/.env`.
2. In the Supabase SQL editor, run [`../supabase/schema.sql`](../supabase/schema.sql)
   (creates `books` + `authors` tables, RLS policies, constraints).
3. Enable Email auth (Authentication → Providers → Email).

## Data migration (lose nothing)
The production data with all users lives on the **Oracle Cloud** deployment, not
locally. Steps:

```bash
# 1. Pull the live DB down from Oracle (adjust host/path):
scp opc@<oracle-host>:/path/to/bookdash/db.sqlite3 ./prod_db.sqlite3

# 2. Export every user's books + authors to a JSON backup:
python tools/export_backup.py prod_db.sqlite3 backup/books_authors_all_users.json

# 3. Import into Supabase (service-role key bypasses RLS; never ship it to the browser):
cd web
SUPABASE_URL=https://xxx.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=eyJ... \
node scripts/import_to_supabase.mjs ../backup/books_authors_all_users.json
```
Each existing user is created by email with a temporary password and should reset
it (Django password hashes can't be migrated). Data re-associates by email.

Verify: row counts in Supabase `books`/`authors` per user == counts in the backup JSON.

## Deploy (Netlify)
- `netlify.toml` at the repo root sets base `web`, build `npm run build`, publish
  `web/dist`, and the SPA fallback redirect.
- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Netlify env vars.
- Add the Netlify domain to Supabase → Authentication → URL configuration.

## Structure
```
src/
  auth/AuthContext.tsx      session + sign in/up/out
  lib/
    supabase.ts             client
    types.ts                Book / Author types
    data.ts                 CRUD over Supabase (RLS-scoped)
    LibraryContext.tsx      shared books+authors loader
    aggregations.ts         KPIs/timeline/charts (ported from tools/process_data.py)
    countryMap.ts           name → ISO (ported from tools/country_map.py)
    googleBooks.ts          client-side book search
    format.ts               display helpers
  components/               Layout, ProtectedRoute, MapPanel, charts, modals
  pages/                    Login, Register, Overview, BooksList, Authors, Bookshelf
```
