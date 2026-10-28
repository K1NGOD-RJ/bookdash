import { useMemo, useState } from 'react';
import { useLibrary } from '../lib/LibraryContext';
import { getBookTypes } from '../lib/aggregations';
import { STATUS_LABELS, formatDate, normalizeText, stars } from '../lib/format';
import { FORMAT_CHOICES, PHYSICAL_FORMAT, entryDate, type Book } from '../lib/types';
import BookDetailModal from '../components/BookDetailModal';
import EditBookModal from '../components/EditBookModal';

type Sort = 'date-desc' | 'date-asc' | 'entry-desc' | 'entry-asc'
  | 'rating-desc' | 'rating-asc' | 'alpha' | 'alpha-desc' | 'pages-desc';

/** Order by the day the book was acquired. Books with no entry date — including
 *  every non-physical format — always sort last, in both directions, so they
 *  stay visible to be filled in rather than leading the list. */
function byEntryDate(dir: 1 | -1) {
  return (a: Book, b: Book) => {
    const x = entryDate(a);
    const y = entryDate(b);
    if (!x && !y) return 0;
    if (!x) return 1;
    if (!y) return -1;
    return dir * x.localeCompare(y);
  };
}

export default function BooksList() {
  const { books, loading, error, reload } = useLibrary();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('todos');
  const [format, setFormat] = useState('todos');
  const [type, setType] = useState('todos');
  const [sort, setSort] = useState<Sort>('date-desc');
  const [selected, setSelected] = useState<Book | null>(null);
  const [editing, setEditing] = useState<Book | null>(null);

  const types = useMemo(() => getBookTypes(books), [books]);

  const visible = useMemo(() => {
    const q = normalizeText(query.trim());
    const list = books.filter(
      (b) =>
        // one box searches both fields, so "saramago" and "ensaio" both land
        (q === '' || normalizeText(b.title).includes(q) || normalizeText(b.author_name).includes(q)) &&
        (status === 'todos' || b.status === status) &&
        (format === 'todos' || b.format === format) &&
        (type === 'todos' || b.book_type === type),
    );
    const cmp: Record<Sort, (a: Book, b: Book) => number> = {
      'date-desc': (a, b) => (b.completion_date ?? '').localeCompare(a.completion_date ?? ''),
      'date-asc': (a, b) => (a.completion_date ?? '').localeCompare(b.completion_date ?? ''),
      'entry-desc': byEntryDate(-1),
      'entry-asc': byEntryDate(1),
      'rating-desc': (a, b) => b.rating - a.rating,
      'rating-asc': (a, b) => a.rating - b.rating,
      'alpha': (a, b) => a.title.localeCompare(b.title),
      'alpha-desc': (a, b) => b.title.localeCompare(a.title),
      'pages-desc': (a, b) => b.pages - a.pages,
    };
    return [...list].sort(cmp[sort]);
  }, [books, query, status, format, type, sort]);

  if (loading) return <div className="loading">Carregando…</div>;
  if (error) return <div className="auth-error">{error}</div>;

  return (
    <div className="authors-tab-wrapper">
      <div className="authors-controls">
        <div className="control-group">
          <label htmlFor="book-search">Buscar</label>
          <input
            id="book-search"
            className="filter-search-input"
            type="search"
            value={query}
            placeholder="Título ou autor…"
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="control-group">
          <label>Status</label>
          <select className="sort-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="todos">Todos</option>
            {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="control-group">
          <label>Formato</label>
          <select className="sort-select" value={format} onChange={(e) => setFormat(e.target.value)}>
            <option value="todos">Todos</option>
            {FORMAT_CHOICES.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <div className="control-group">
          <label>Tipo</label>
          <select className="sort-select" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="todos">Todos</option>
            {types.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="control-group">
          <label>Ordenar</label>
          <select className="sort-select" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="date-desc">Data (recente)</option>
            <option value="date-asc">Data (antiga)</option>
            <option value="entry-desc">Entrada (recente)</option>
            <option value="entry-asc">Entrada (antiga)</option>
            <option value="rating-desc">Nota (maior)</option>
            <option value="rating-asc">Nota (menor)</option>
            <option value="alpha">A-Z</option>
            <option value="alpha-desc">Z-A</option>
            <option value="pages-desc">Páginas</option>
          </select>
        </div>
        <div className="my-books-count">{visible.length} livros</div>
      </div>

      {visible.length === 0 && (
        <div className="book-search-hint">Nenhum livro encontrado com esses filtros.</div>
      )}

      <div className="authors-grid">
        {visible.map((b) => (
          <div key={b.id} className="author-card" onClick={() => setSelected(b)} style={{ cursor: 'pointer' }}>
            <div className="author-header">
              {b.cover_url ? (
                <img className="author-avatar" src={b.cover_url} alt={b.title} />
              ) : (
                <div className="author-avatar-placeholder">{b.title.slice(0, 1)}</div>
              )}
              <div className="author-title-group">
                <div className="author-name">{b.title}</div>
                <div className="author-country">{b.author_name}</div>
              </div>
            </div>
            <div className="author-stats">
              <div className="stat-row"><span>{stars(b.rating)}</span><span className="stat-highlight">{b.rating || '—'}</span></div>
              <div className="stat-row"><span>Status</span><span>{STATUS_LABELS[b.status]}</span></div>
              <div className="stat-row"><span>Formato</span><span>{b.format}</span></div>
              <div className="stat-row"><span>Páginas</span><span>{b.pages || '—'}</span></div>
              {(b.sub_books ?? []).length > 0 && (
                <div className="stat-row"><span>Sub-livros</span>
                  <span>{b.sub_books.filter((s) => s.lido).length}/{b.sub_books.length}</span></div>
              )}
              {b.format === PHYSICAL_FORMAT && (
                <div className="stat-row"><span>Entrada</span><span>{formatDate(b.arrival_date)}</span></div>
              )}
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <BookDetailModal
          book={selected}
          onClose={() => setSelected(null)}
          onEdit={() => { setEditing(selected); setSelected(null); }}
        />
      )}
      {editing && (
        <EditBookModal
          book={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await reload(); }}
        />
      )}
    </div>
  );
}
