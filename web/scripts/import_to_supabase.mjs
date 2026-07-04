// One-off migration: load backup/books_authors_all_users.json into Supabase.
//
// Prereqs:
//   - Supabase project created and schema.sql applied.
//   - backup produced by tools/export_backup.py.
//
// Usage (from web/):
//   SUPABASE_URL=https://xxx.supabase.co \
//   SUPABASE_SERVICE_ROLE_KEY=eyJ... \
//   node scripts/import_to_supabase.mjs ../backup/books_authors_all_users.json
//
// The service-role key bypasses RLS (server-side only — never ship it to the browser).
// For each user in the backup we find-or-create the auth user by email, then insert
// their authors and books with the resulting user_id.

import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const URL = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const backupPath = process.argv[2] ?? '../backup/books_authors_all_users.json';
const DEFAULT_PASSWORD = process.env.MIGRATION_DEFAULT_PASSWORD ?? 'ChangeMe!123';

if (!URL || !KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY env vars.');
  process.exit(1);
}

const supabase = createClient(URL, KEY, { auth: { autoRefreshToken: false, persistSession: false } });

async function findOrCreateUser(email) {
  // Paginate through existing users to find a match (Admin API has no getByEmail).
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const found = data.users.find((u) => (u.email ?? '').toLowerCase() === email.toLowerCase());
    if (found) return found.id;
    if (data.users.length < 200) break;
  }
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: DEFAULT_PASSWORD,
    email_confirm: true,
  });
  if (error) throw error;
  console.log(`  created auth user ${email} (temp password: ${DEFAULT_PASSWORD} — user should reset)`);
  return data.user.id;
}

async function main() {
  const backup = JSON.parse(readFileSync(backupPath, 'utf-8'));
  const users = backup.users ?? {};

  for (const [email, u] of Object.entries(users)) {
    console.log(`\nUser: ${email}`);
    const userId = await findOrCreateUser(email);

    const authors = (u.authors ?? []).map((a) => ({
      user_id: userId,
      name: a.name,
      country: a.country ?? '',
      photo_url: a.photo_url ?? '',
      gender: a.gender ?? '',
      prizes: a.prizes ?? [],
    }));
    if (authors.length) {
      const { error } = await supabase.from('authors').upsert(authors, { onConflict: 'user_id,name' });
      if (error) throw error;
    }

    const books = (u.books ?? []).map((b) => ({
      user_id: userId,
      title: b.title,
      author_name: b.author_name ?? '',
      country: b.country ?? '',
      completion_date: b.completion_date || null,
      rating: b.rating ?? 0,
      pages: b.pages ?? 0,
      format: b.format || 'Físico',
      language: b.language || 'Português',
      book_type: b.book_type || 'Ficção',
      cover_url: b.cover_url ?? '',
      isbn: b.isbn ?? '',
      arrival_date: b.arrival_date || null,
      release_year: b.release_year ?? null,
      publisher: b.publisher ?? '',
      status: b.status || 'lido',
    }));
    if (books.length) {
      const { error } = await supabase.from('books').insert(books);
      if (error) throw error;
    }

    console.log(`  imported ${authors.length} authors, ${books.length} books`);
  }

  console.log('\nDone.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
