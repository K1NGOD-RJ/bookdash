// Client-side Google Books search, replacing the old Django book_search view.
// This is a public API call (no key needed for basic volume search) — not scraping.

export interface GBResult {
  title: string;
  authors: string;
  cover: string;
  isbn: string;
  language: string;
  publisher: string;
  published_date: string;
  pages: number;
}

interface GBVolumeInfo {
  title?: string;
  authors?: string[];
  imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  industryIdentifiers?: { type: string; identifier: string }[];
  language?: string;
  publisher?: string;
  publishedDate?: string;
  pageCount?: number;
}

export async function searchGoogleBooks(query: string): Promise<GBResult[]> {
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=10`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Google Books: ${res.status}`);
  const data = (await res.json()) as { items?: { volumeInfo: GBVolumeInfo }[] };
  return (data.items ?? []).map(({ volumeInfo: v }) => {
    const isbn13 = v.industryIdentifiers?.find((i) => i.type === 'ISBN_13')?.identifier;
    const isbn10 = v.industryIdentifiers?.find((i) => i.type === 'ISBN_10')?.identifier;
    const cover = (v.imageLinks?.thumbnail ?? v.imageLinks?.smallThumbnail ?? '').replace('http://', 'https://');
    return {
      title: v.title ?? '',
      authors: (v.authors ?? []).join(' & '),
      cover,
      isbn: isbn13 ?? isbn10 ?? '',
      language: v.language ?? '',
      publisher: v.publisher ?? '',
      published_date: v.publishedDate ?? '',
      pages: v.pageCount ?? 0,
    };
  });
}
