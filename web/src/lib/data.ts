// Data-access helpers over Supabase. RLS guarantees rows are scoped to the
// current user, so we never filter by user_id in the client — Postgres does it.

import { supabase } from './supabase';
import type { Author, AuthorInput, Book, BookInput, BookStatus } from './types';

export async function fetchBooks(): Promise<Book[]> {
  const { data, error } = await supabase
    .from('books')
    .select('*')
    .order('completion_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Book[];
}

export async function fetchAuthors(): Promise<Author[]> {
  const { data, error } = await supabase.from('authors').select('*').order('name');
  if (error) throw error;
  return (data ?? []) as Author[];
}

export async function addBook(input: BookInput): Promise<Book> {
  // RLS requires user_id = auth.uid() on insert; the column has no default,
  // so we must set it explicitly to the current user.
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Sessão expirada. Entre novamente.');
  const { data, error } = await supabase
    .from('books')
    .insert({ ...input, user_id: auth.user.id })
    .select()
    .single();
  if (error) throw error;
  return data as Book;
}

export async function updateBook(id: string, patch: Partial<BookInput>): Promise<Book> {
  const { data, error } = await supabase.from('books').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data as Book;
}

export async function deleteBook(id: string): Promise<void> {
  const { error } = await supabase.from('books').delete().eq('id', id);
  if (error) throw error;
}

export const setBookStatus = (id: string, status: BookStatus) => updateBook(id, { status });
export const setBookCover = (id: string, cover_url: string) => updateBook(id, { cover_url });

/** Book country is derived from its author, so when an author's country changes,
 *  propagate it to all of that author's books (RLS scopes this to the user). */
export async function setBooksCountryByAuthor(authorName: string, country: string): Promise<void> {
  const { error } = await supabase.from('books').update({ country }).eq('author_name', authorName);
  if (error) throw error;
}

/** Rename an author everywhere: the author metadata row (if any) and every book
 *  by that author. Throws if the new name already exists as another author. */
export async function renameAuthor(oldName: string, newName: string): Promise<void> {
  if (oldName === newName) return;
  // Rename the metadata row first; a unique (user_id, name) violation here means
  // the target name already exists, and we surface that before touching books.
  const { error: aErr } = await supabase.from('authors').update({ name: newName }).eq('name', oldName);
  if (aErr) throw aErr;
  const { error: bErr } = await supabase.from('books').update({ author_name: newName }).eq('author_name', oldName);
  if (bErr) throw bErr;
}

/** Upsert author metadata by (user_id, name). user_id is filled by the DB default via RLS check;
 *  we must include it for the unique conflict target, so callers pass the current user id. */
export async function upsertAuthor(userId: string, input: AuthorInput): Promise<Author> {
  const { data, error } = await supabase
    .from('authors')
    .upsert({ ...input, user_id: userId }, { onConflict: 'user_id,name' })
    .select()
    .single();
  if (error) throw error;
  return data as Author;
}
