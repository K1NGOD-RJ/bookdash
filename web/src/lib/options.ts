// Helpers for the book form: autocomplete options from existing entries, and
// deriving a book's country from its author.

import type { Author, Book } from './types';

// A book's author_name may hold multiple authors joined by " & ".
export function splitAuthors(name: string): string[] {
  return name.split('&').map((s) => s.trim()).filter(Boolean);
}
export function joinAuthors(names: string[]): string {
  return names.map((s) => s.trim()).filter(Boolean).join(' & ');
}

/** Distinct individual author names from the authors table + book authors. */
export function authorOptions(books: Book[], authors: Author[]): string[] {
  const set = new Set<string>();
  for (const a of authors) if (a.name.trim()) set.add(a.name.trim());
  for (const b of books) for (const n of splitAuthors(b.author_name)) set.add(n);
  return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

/** Distinct non-empty publishers the user has used before. */
export function publisherOptions(books: Book[]): string[] {
  const set = new Set<string>();
  for (const b of books) if (b.publisher.trim()) set.add(b.publisher.trim());
  return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

/** The (first) author's country (book country is derived from it); '' if unknown. */
export function countryForAuthor(authors: Author[], authorName: string): string {
  const first = (splitAuthors(authorName)[0] ?? '').toLowerCase();
  return authors.find((a) => a.name.trim().toLowerCase() === first)?.country ?? '';
}
