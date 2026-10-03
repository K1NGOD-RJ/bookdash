import type { BookStatus } from './types';

export const STATUS_LABELS: Record<BookStatus, string> = {
  lido: 'Lido',
  lendo: 'Lendo',
  quero_ler: 'Quero Ler',
};

export function stars(rating: number): string {
  const full = Math.round(rating);
  return '★'.repeat(full) + '☆'.repeat(Math.max(0, 5 - full));
}

/** Extract a readable message from any thrown value (Supabase errors are plain
 *  objects with a `message` field, not Error instances). */
export function errMsg(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message);
  return String(e);
}

/** Lowercase and strip diacritics for forgiving text search, so "Cortazar"
 *  matches "Cortázar" and "jose" matches "José". */
export function normalizeText(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Year with BC suffix: -800 → "800 a.C.", 1961 → "1961", null → "". */
export function fmtYear(y: number | null | undefined): string {
  if (y == null) return '';
  return y < 0 ? `${-y} a.C.` : String(y);
}

/** ISO yyyy-mm-dd → dd/mm/yyyy (display). */
export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}
