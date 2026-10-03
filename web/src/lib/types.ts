// Domain types, mirroring the Supabase `books` and `authors` tables
// (which mirror the old Django Book / Author models).

export type BookFormat = 'Físico' | 'Ebook' | 'Audiobook';
export type BookType = 'Ficção' | 'Não-Ficção' | 'Filosofia' | 'Técnico' | 'Outro';
export type BookStatus = 'lido' | 'lendo' | 'quero_ler';
export type Gender = 'M' | 'F' | 'NB' | '';

export interface Book {
  id: string;
  user_id: string;
  title: string;
  author_name: string;
  country: string;
  completion_date: string | null; // ISO yyyy-mm-dd
  rating: number;
  pages: number;
  format: BookFormat;
  language: string;
  book_type: BookType;
  cover_url: string;
  isbn: string;
  arrival_date: string | null; // ISO yyyy-mm-dd
  release_year: number | null;
  publisher: string;
  status: BookStatus;
  created_at: string;
}

export interface Author {
  id: string;
  user_id: string;
  name: string;
  country: string;
  photo_url: string;
  gender: Gender;
  birth_year: number | null; // negative = BC (e.g. -800 = 800 BC)
  death_year: number | null; // set => deceased
  nobel_year: number | null; // year the Nobel was won; null = never won
  created_at: string;
}

// Payload for insert/update (no id/user_id/created_at — those are set server-side or by RLS default).
export type BookInput = Omit<Book, 'id' | 'user_id' | 'created_at'>;
export type AuthorInput = Omit<Author, 'id' | 'user_id' | 'created_at'>;

export const FORMAT_CHOICES: BookFormat[] = ['Físico', 'Ebook', 'Audiobook'];

/** Only a physical copy has a day you actually received it, so `arrival_date`
 *  is captured and shown for this format alone. */
export const PHYSICAL_FORMAT: BookFormat = 'Físico';

/** `arrival_date`, but only where it means something. A book that used to be
 *  physical can keep a stale date after a format change; reading it through
 *  this helper keeps that out of sorting and display without erasing it. */
export function entryDate(b: Pick<Book, 'format' | 'arrival_date'>): string | null {
  return b.format === PHYSICAL_FORMAT ? b.arrival_date : null;
}

export const TYPE_CHOICES: BookType[] = ['Ficção', 'Não-Ficção', 'Filosofia', 'Técnico', 'Outro'];
export const STATUS_CHOICES: { value: BookStatus; label: string }[] = [
  { value: 'lido', label: 'Lido' },
  { value: 'lendo', label: 'Lendo' },
  { value: 'quero_ler', label: 'Quero Ler' },
];
export const NOBEL_FIRST_YEAR = 1901; // the prize did not exist before this
export const GENDER_CHOICES: { value: Gender; label: string }[] = [
  { value: '', label: 'Não informado' },
  { value: 'M', label: 'Masculino' },
  { value: 'F', label: 'Feminino' },
  { value: 'NB', label: 'Não-Binário' },
];
