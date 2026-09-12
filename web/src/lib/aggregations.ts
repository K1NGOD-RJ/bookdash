// Client-side data aggregations. Ported from tools/process_data.py, but operating
// on native Supabase Book/Author objects (ISO dates, English field names).

import type { Author, Book } from './types';
import { isoForCountry } from './countryMap';
import { splitAuthors } from './options';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export interface Kpis {
  total_books: number;
  total_pages: number;
  avg_rating: number;
  countries_count: number;
}

export function computeKpis(books: Book[]): Kpis {
  const total_books = books.length;
  const total_pages = books.reduce((sum, b) => sum + (b.pages || 0), 0);
  const ratings = books.map((b) => b.rating || 0).filter((r) => r > 0);
  const avg_rating = ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : 0;
  const countries = new Set(books.map((b) => (b.country || '').trim()).filter(Boolean));
  return { total_books, total_pages, avg_rating, countries_count: countries.size };
}

export interface CountryDatum {
  name: string;
  count: number;
  iso: string | null;
}

export function computeCountryData(books: Book[]): CountryDatum[] {
  const counts = new Map<string, number>();
  for (const b of books) {
    const country = (b.country || 'Unknown').trim();
    counts.set(country, (counts.get(country) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count, iso: isoForCountry(name) }));
}

export interface TimelineDatum {
  label: string;
  count: number;
}

/** view: 'ano' (annual) or 'mes' (monthly). Reads ISO completion_date (yyyy-mm-dd). */
export function computeTimelineData(books: Book[], view: 'ano' | 'mes' = 'ano'): TimelineDatum[] {
  const counts = new Map<string, number>();
  for (const b of books) {
    const date = (b.completion_date || '').trim();
    if (!date || date.length < 7) continue;
    const year = date.slice(0, 4);
    const month = date.slice(5, 7);
    const key = view === 'ano' ? year : `${year}-${month}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.keys()]
    .sort()
    .map((key) => {
      let label = key;
      if (view === 'mes' && key.includes('-')) {
        const [year, monthNum] = key.split('-');
        label = `${MONTHS[parseInt(monthNum, 10) - 1]}/${year}`;
      }
      return { label, count: counts.get(key)! };
    });
}

export interface NameValue {
  name: string;
  value: number;
}

function countBy(books: Book[], pick: (b: Book) => string): NameValue[] {
  const counts = new Map<string, number>();
  for (const b of books) {
    const key = (pick(b) || 'Não informado').trim() || 'Não informado';
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export const computeFormatData = (books: Book[]) => countBy(books, (b) => b.format);
export const computeLanguageData = (books: Book[]) => countBy(books, (b) => b.language);
export const computeGenderData = (authors: AuthorDatum[]): NameValue[] => {
  const labels: Record<string, string> = { M: 'Masculino', F: 'Feminino', NB: 'Não-Binário', '': 'Não informado' };
  const counts = new Map<string, number>();
  for (const a of authors) {
    const key = labels[a.gender] ?? 'Não informado';
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
};

export function getBookTypes(books: Book[]): string[] {
  return [...new Set(books.map((b) => (b.book_type || '').trim()).filter(Boolean))].sort();
}

export interface AuthorDatum {
  name: string;
  books: number;      // read (lido) count
  pages: number;      // pages of read books
  avg_rating: number; // average over rated read books
  unread: number;     // lendo + quero_ler count
  photo: string;
  country: string;
  gender: string;
  birth_year: number | null;
  death_year: number | null;
  nobel_year: number | null;
  tipos: string[];
}

/** Merge book stats with author metadata. Stats (count, pages, average) are based
 *  on READ books only; unread books are tracked separately as `unread`. */
export function computeAuthorsData(books: Book[], authors: Author[]): AuthorDatum[] {
  const metaByName = new Map(authors.map((a) => [a.name, a]));

  interface Stat {
    name: string;
    read: number;
    pages: number;
    ratingSum: number;
    ratedCount: number;
    unread: number;
    tipos: Set<string>;
  }
  const stats = new Map<string, Stat>();

  for (const b of books) {
    const names = splitAuthors(b.author_name);
    if (names.length === 0) names.push('Desconhecido');
    for (const author of names) {
      let s = stats.get(author);
      if (!s) {
        s = { name: author, read: 0, pages: 0, ratingSum: 0, ratedCount: 0, unread: 0, tipos: new Set() };
        stats.set(author, s);
      }
      if (b.status === 'lido') {
        s.read += 1;
        s.pages += b.pages || 0;
        if ((b.rating || 0) > 0) {
          s.ratingSum += b.rating;
          s.ratedCount += 1;
        }
        const tipo = (b.book_type || '').trim();
        if (tipo) s.tipos.add(tipo);
      } else {
        s.unread += 1;
      }
    }
  }

  return [...stats.values()].map((s) => {
    const meta = metaByName.get(s.name);
    return {
      name: s.name,
      books: s.read,
      pages: s.pages,
      avg_rating: s.ratedCount ? Math.round((s.ratingSum / s.ratedCount) * 10) / 10 : 0,
      unread: s.unread,
      photo: meta?.photo_url ?? '',
      country: meta?.country ?? '',
      gender: meta?.gender ?? '',
      birth_year: meta?.birth_year ?? null,
      death_year: meta?.death_year ?? null,
      nobel_year: meta?.nobel_year ?? null,
      tipos: [...s.tipos].sort(),
    };
  });
}

export function groupBooksByAuthor(books: Book[]): Record<string, Book[]> {
  const out: Record<string, Book[]> = {};
  for (const b of books) {
    const names = splitAuthors(b.author_name);
    if (names.length === 0) names.push('Desconhecido');
    for (const author of names) (out[author] ??= []).push(b);
  }
  return out;
}

export function groupBooksByCountry(books: Book[]): Record<string, Book[]> {
  const out: Record<string, Book[]> = {};
  for (const b of books) {
    const country = (b.country || 'Unknown').trim();
    (out[country] ??= []).push(b);
  }
  return out;
}
