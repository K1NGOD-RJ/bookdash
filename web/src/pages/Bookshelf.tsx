import { useMemo, useState } from 'react';
import { useLibrary } from '../lib/LibraryContext';
import { setBookStatus } from '../lib/data';
import { STATUS_CHOICES, type Book, type BookStatus } from '../lib/types';
import BookDetailModal from '../components/BookDetailModal';

const SECTIONS: { status: BookStatus; label: string }[] = [
  { status: 'lido', label: 'Lidos' },
  { status: 'lendo', label: 'Lendo' },
  { status: 'quero_ler', label: 'Quero Ler' },
];

export default function Bookshelf() {
  const { books, loading, error, reload } = useLibrary();
  const [format, setFormat] = useState('Todos');
  const [selected, setSelected] = useState<Book | null>(null);

  const counts = useMemo(() => {
    const c = { total: books.length, lido: 0, lendo: 0, quero_ler: 0 } as Record<string, number>;
    for (const b of books) c[b.status] += 1;
    return c;
  }, [books]);

  const filtered = useMemo(
    () => books.filter((b) => format === 'Todos' || b.format === format),
    [books, format],
  );

  async function cycleStatus(b: Book) {
    const order: BookStatus[] = ['quero_ler', 'lendo', 'lido'];
    const next = order[(order.indexOf(b.status) + 1) % order.length];
    await setBookStatus(b.id, next);
    await reload();
  }

  if (loading) return <div className="loading">Carregando…</div>;
  if (error) return <div className="auth-error">{error}</div>;

  return (
    <div className="authors-tab-wrapper">
      <div className="authors-controls">
        <div className="wishlist-summary">
          <span className="wishlist-count-badge">Total: {counts.total}</span>
          <span className="wishlist-count-badge">Lidos: {counts.lido}</span>
          <span className="wishlist-count-badge">Lendo: {counts.lendo}</span>
          <span className="wishlist-count-badge">Quero ler: {counts.quero_ler}</span>
        </div>
        <div className="control-group">
          <label>Formato</label>
          <select className="sort-select" value={format} onChange={(e) => setFormat(e.target.value)}>
            {['Todos', 'Físico', 'Ebook', 'Audiobook'].map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
      </div>

      {SECTIONS.map((section) => {
        const shelf = filtered.filter((b) => b.status === section.status);
        return (
          <div key={section.status} className="my-books-section">
            <h3 className="my-books-title">{section.label} <span className="my-books-count">{shelf.length}</span></h3>
            <div className="book-list" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              {shelf.map((b) => (
                <div key={b.id} className="book-item" style={{ width: 120 }}>
                  <div onClick={() => setSelected(b)} style={{ cursor: 'pointer' }}>
                    {b.cover_url ? <img className="book-cover-img" src={b.cover_url} alt={b.title} />
                      : <div className="book-cover-placeholder">{b.title.slice(0, 1)}</div>}
                    <div className="book-title">{b.title}</div>
                    <div className="book-author">{b.author_name}</div>
                  </div>
                  <button type="button" className="btn-set-target" onClick={() => void cycleStatus(b)}>
                    {STATUS_CHOICES.find((s) => s.value === b.status)?.label}
                  </button>
                </div>
              ))}
              {shelf.length === 0 && <div className="panel-empty">Nenhum livro aqui.</div>}
            </div>
          </div>
        );
      })}

      {selected && <BookDetailModal book={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
