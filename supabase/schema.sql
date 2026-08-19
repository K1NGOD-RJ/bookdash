-- BookDash → Supabase schema
-- Mirrors the kept Django models (dashboard/models.py): Book and Author only.
-- Wishlist / WishlistTarget are intentionally dropped.
-- Run this in the Supabase SQL editor on a fresh project.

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
    created_at timestamptz not null default now(),
    unique (user_id, name)
);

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

create index if not exists books_user_id_idx on public.books (user_id);
create index if not exists books_status_idx  on public.books (user_id, status);

-- ---------------------------------------------------------------------------
-- Row-Level Security: each user only sees/edits their own rows.
-- Replaces the objects.filter(user=user) pattern from dashboard/views.py.
-- ---------------------------------------------------------------------------
alter table public.authors enable row level security;
alter table public.books   enable row level security;

create policy "authors are owner-only"
    on public.authors for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

create policy "books are owner-only"
    on public.books for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);
