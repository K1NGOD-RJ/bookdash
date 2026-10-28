import { useMemo, useState } from 'react';
import { useLibrary } from '../lib/LibraryContext';
import { setBookStatus } from '../lib/data';
import { publisherOptions } from '../lib/options';
import { expandVolumes, isStandIn } from '../lib/aggregations';
import { type Book, type BookStatus } from '../lib/types';
import BookDetailModal from '../components/BookDetailModal';
import EditBookModal from '../components/EditBookModal';
import AddBookModal from '../components/AddBookModal';

const SECTIONS: { status: BookStatus; label: string; btnLabel: string }[] = [
  { status: 'lido', label: 'Lidos', btnLabel: 'Lido ✓' },
  { status: 'lendo', label: 'Lendo', btnLabel: 'Lendo…' },
  { status: 'quero_ler', label: 'Quero Ler', btnLabel: 'A Ler' },
];

type Sort = 'default' | 'alpha' | 'alpha-desc' | 'rating-desc' | 'rating-asc' | 'date-desc' | 'date-asc' | 'pages-desc' | 'pages-asc' | 'year-asc' | 'year-desc';

// Stable pseudo-random hue per book id, for the cover-wrap backing colour.
function hue(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

export default function Bookshelf() {
  const { books, loading, error, reload } = useLibrary();
  const [format, setFormat] = useState('todos');
  const [publisher, setPublisher] = useState('todas');
  const [sort, setSort] = useState<Sort>('default');
  const [expanded, setExpanded] = useState(false);
  const publisherOpts = useMemo(() => publisherOptions(books), [books]);
  const [selected, setSelected] = useState<Book | null>(null);
  const [editing, setEditing] = useState<Book | null>(null);
  const [adding, setAdding] = useState(false);

  // In expanded mode a volume is replaced by the works inside it -- both kinds
  // and regardless of `lido`, since the shelf shows what you own rather than
  // what you finished. Each stand-in shelves itself by its own read state.
  const shelfBooks = useMemo(
    () => (expanded
      ? expandVolumes(books, { kinds: ['livro', 'parte'], onlyRead: false, statusFromLido: true })
      : books),
    [books, expanded],
  );

  const counts = useMemo(() => {
    const c = { total: shelfBooks.length, lido: 0, lendo: 0, quero_ler: 0 } as Record<string, number>;
    for (const b of shelfBooks) c[b.status] += 1;
    return c;
  }, [shelfBooks]);

  const sortFn = useMemo(() => {
    const cmp: Record<Sort, (a: Book, b: Book) => number> = {
      'default': () => 0,
      'alpha': (a, b) => a.title.localeCompare(b.title),
      'alpha-desc': (a, b) => b.title.localeCompare(a.title),
      'rating-desc': (a, b) => b.rating - a.rating,
      'rating-asc': (a, b) => a.rating - b.rating,
      'date-desc': (a, b) => (b.completion_date ?? '').localeCompare(a.completion_date ?? ''),
      'date-asc': (a, b) => (a.completion_date ?? '').localeCompare(b.completion_date ?? ''),
      'pages-desc': (a, b) => b.pages - a.pages,
      'pages-asc': (a, b) => a.pages - b.pages,
      // release year; books without a year sort to the end either way
      'year-asc': (a, b) => (a.release_year ?? 99999) - (b.release_year ?? 99999),
      'year-desc': (a, b) => (b.release_year ?? -1) - (a.release_year ?? -1),
    };
    return cmp[sort];
  }, [sort]);

  async function cycleStatus(b: Book) {
    // lido → quero_ler → lendo → lido (matches the original shelf toggle)
    const next: Record<BookStatus, BookStatus> = { lido: 'quero_ler', quero_ler: 'lendo', lendo: 'lido' };
    await setBookStatus(b.id, next[b.status]);
    await reload();
  }

  if (loading) return <div className="loading">Carregando…</div>;
  if (error) return <div className="auth-error">{error}</div>;

  return (
    <>
      <div className="shelf-header">
        <div className="shelf-counts">
          <span className="shelf-badge"><strong>{counts.total}</strong> total</span>
          <span className="shelf-badge"><strong style={{ color: '#4ade80' }}>{counts.lido}</strong> lidos</span>
          <span className="shelf-badge"><strong style={{ color: '#60a5fa' }}>{counts.lendo}</strong> lendo</span>
          <span className="shelf-badge"><strong style={{ color: '#f59e0b' }}>{counts.quero_ler}</strong> a ler</span>
        </div>
        <button type="button" className="btn-add-book" onClick={() => setAdding(true)}>+ Adicionar Livro</button>
      </div>

      <div className="shelf-controls">
        <div className="shelf-filter-tabs">
          {['todos', 'Físico', 'Ebook', 'Audiobook'].map((f) => (
            <button key={f} type="button" className={`shelf-tab ${format === f ? 'active' : ''}`} onClick={() => setFormat(f)}>
              {f === 'todos' ? 'Todos' : f}
            </button>
          ))}
        </div>
        <div className="shelf-filter-tabs">
          <button type="button" className={`shelf-tab ${!expanded ? 'active' : ''}`}
            onClick={() => setExpanded(false)} title="Mostrar cada volume como um livro">
            Volumes
          </button>
          <button type="button" className={`shelf-tab ${expanded ? 'active' : ''}`}
            onClick={() => setExpanded(true)} title="Substituir cada volume pelas obras que contém">
            Expandido
          </button>
        </div>
        <div className="shelf-sort-wrap">
          <label className="shelf-sort-label" htmlFor="shelf-publisher">Editora:</label>
          <select id="shelf-publisher" className="sort-select shelf-sort-select" value={publisher} onChange={(e) => setPublisher(e.target.value)}>
            <option value="todas">Todas</option>
            {publisherOpts.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <label className="shelf-sort-label" htmlFor="shelf-sort">Ordenar:</label>
          <select id="shelf-sort" className="sort-select shelf-sort-select" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="default">Padrão</option>
            <option value="alpha">A → Z</option>
            <option value="alpha-desc">Z → A</option>
            <option value="rating-desc">Melhor Nota</option>
            <option value="rating-asc">Pior Nota</option>
            <option value="date-desc">Conclusão Recente</option>
            <option value="date-asc">Conclusão Antiga</option>
            <option value="year-asc">Lançamento (antigo → novo)</option>
            <option value="year-desc">Lançamento (novo → antigo)</option>
            <option value="pages-desc">Mais Páginas</option>
            <option value="pages-asc">Menos Páginas</option>
          </select>
        </div>
      </div>

      {SECTIONS.map((section) => {
        let shelf = shelfBooks.filter((b) =>
          b.status === section.status &&
          (format === 'todos' || b.format === format) &&
          (publisher === 'todas' || b.publisher === publisher));
        if (sort !== 'default') shelf = [...shelf].sort(sortFn);
        return (
          <div key={section.status} className="shelf-section">
            <div className="shelf-section-title">{section.label}</div>
            <div className="bookshelf-grid">
              {shelf.map((b) => (
                <div key={b.id} className="book-spine">
                  <div className="book-cover-wrap" style={{ background: `hsl(${hue(b.id)},45%,28%)` }} onClick={() => setSelected(b)}>
                    {b.cover_url
                      ? <img src={b.cover_url} alt={b.title} loading="lazy" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                      : <div className="book-cover-placeholder">{b.title.slice(0, 30)}</div>}
                    <div className="book-tooltip">
                      <div className="book-tooltip-title">{b.title}</div>
                      <div className="book-tooltip-author">{b.author_name}</div>
                      <div className="book-tooltip-meta">
                        {b.rating ? `★ ${b.rating}` : ''}{b.completion_date ? ` · ${b.completion_date.slice(0, 4)}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="book-spine-label">{b.title.slice(0, 18)}</div>
                  {isStandIn(b) ? (
                    // Status lives on the sub-book inside its volume; toggling here
                    // would write to the parent row, so edit it in the volume instead.
                    <span className="btn-status-toggle is-sub" title="Obra dentro de um volume — edite pelo volume">
                      sub-livro
                    </span>
                  ) : (
                    <button type="button" className={`btn-status-toggle ${b.status}`} onClick={() => void cycleStatus(b)}>
                      {section.btnLabel}
                    </button>
                  )}
                </div>
              ))}
              {shelf.length === 0 && <div className="empty-shelf">Nenhum livro aqui.</div>}
            </div>
          </div>
        );
      })}

      {selected && (
        <BookDetailModal
          book={selected}
          onClose={() => setSelected(null)}
          onEdit={isStandIn(selected)
            ? undefined
            : () => { setEditing(selected); setSelected(null); }}
        />
      )}
      {editing && (
        <EditBookModal book={editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await reload(); }} />
      )}
      {adding && (
        <AddBookModal onClose={() => setAdding(false)} onSaved={async () => { setAdding(false); await reload(); }} />
      )}
    </>
  );
}
