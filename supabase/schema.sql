-- BookDash → Supabase schema
-- Mirrors the kept Django models (dashboard/models.py): Book and Author only.
-- Wishlist / WishlistTarget are intentionally dropped.
-- Run this in the Supabase SQL editor. It is idempotent: safe on a fresh
-- project and safe to re-run on an existing one to pick up new columns.

-- ---------------------------------------------------------------------------
-- authors
-- ---------------------------------------------------------------------------
create table if not exists public.authors (
    id         uuid primary key default gen_random_uuid(),
    user_id    uuid not null references auth.users (id) on delete cascade,
    name       text not null,
    country    text not null default '',
    photo_url  text not null default '',
    gender     text not null default ''
               check (gender in ('M', 'F', 'NB', '')),
    prizes     jsonb not null default '[]'::jsonb,
    birth_year integer,  -- negative = BC
    death_year integer,  -- set => deceased
    nobel_year integer,  -- year the Nobel was won; null = never won
    created_at timestamptz not null default now(),
    unique (user_id, name)
);

-- Columns added after the first deploy. `create table if not exists` above is a
-- no-op on an existing table, so new columns need explicit adds to land on a
-- database that was created from an older version of this file.
alter table public.authors add column if not exists prizes     jsonb not null default '[]'::jsonb;
alter table public.authors add column if not exists birth_year integer;  -- negative = BC
alter table public.authors add column if not exists death_year integer;  -- set => deceased
alter table public.authors add column if not exists nobel_year integer;  -- year won; null = never

-- `prizes` is intentionally kept: the app no longer reads or writes it (author
-- awards are now just the Nobel year), but dropping it would destroy old data.

create index if not exists authors_user_id_idx on public.authors (user_id);

-- ---------------------------------------------------------------------------
-- books
-- ---------------------------------------------------------------------------
create table if not exists public.books (
    id              uuid primary key default gen_random_uuid(),
    user_id         uuid not null references auth.users (id) on delete cascade,
    title           text not null,
    author_name     text not null default '',
    country         text not null default '',
    completion_date date,
    rating          real not null default 0,
    pages           integer not null default 0,
    format          text not null default 'Físico'
                    check (format in ('Físico', 'Ebook', 'Audiobook')),
    language        text not null default 'Português',
    book_type       text not null default 'Ficção'
                    check (book_type in ('Ficção', 'Não-Ficção', 'Filosofia', 'Técnico', 'Outro')),
    cover_url       text not null default '',
    isbn            text not null default '',
    arrival_date    date,
    release_year    smallint,
    publisher       text not null default '',
    status          text not null default 'lido'
                    check (status in ('lido', 'lendo', 'quero_ler')),
    created_at      timestamptz not null default now()
);

-- Works contained in one volume: an omnibus holds whole books (kind 'livro'),
-- a short-story collection holds pieces (kind 'parte'). Shape per element:
--   { "title": text, "kind": "livro"|"parte", "pages": int, "lido": bool }
alter table public.books add column if not exists sub_books jsonb not null default '[]'::jsonb;

create index if not exists books_user_id_idx on public.books (user_id);
create index if not exists books_status_idx  on public.books (user_id, status);

-- ---------------------------------------------------------------------------
-- Row-Level Security: each user only sees/edits their own rows.
-- Replaces the objects.filter(user=user) pattern from dashboard/views.py.
-- ---------------------------------------------------------------------------
alter table public.authors enable row level security;
alter table public.books   enable row level security;

drop policy if exists "authors are owner-only" on public.authors;
create policy "authors are owner-only"
    on public.authors for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

drop policy if exists "books are owner-only" on public.books;
create policy "books are owner-only"
    on public.books for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);
