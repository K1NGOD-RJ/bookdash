import { useMemo, useState } from 'react';
import { useLibrary } from '../lib/LibraryContext';
import { useAuth } from '../auth/AuthContext';
import { computeAuthorsData, getBookTypes, groupBooksByAuthor, type AuthorDatum } from '../lib/aggregations';
import { upsertAuthor } from '../lib/data';
import { GENDER_CHOICES, type Gender } from '../lib/types';
import { errMsg, stars } from '../lib/format';
import CountrySelect from '../components/CountrySelect';

type Sort = 'rating' | 'books' | 'alpha' | 'country';

export default function Authors() {
  const { books, authors, loading, error, reload } = useLibrary();
  const { user } = useAuth();
  const [type, setType] = useState('todos');
  const [sort, setSort] = useState<Sort>('rating');
  const [detail, setDetail] = useState<AuthorDatum | null>(null);
  const [editing, setEditing] = useState<AuthorDatum | null>(null);

  const types = useMemo(() => getBookTypes(books), [books]);
  const booksByAuthor = useMemo(() => groupBooksByAuthor(books), [books]);
  const data = useMemo(() => computeAuthorsData(books, authors), [books, authors]);

  const visible = useMemo(() => {
    const list = data.filter((a) => type === 'todos' || a.tipos.includes(type));
    const cmp: Record<Sort, (a: AuthorDatum, b: AuthorDatum) => number> = {
      rating: (a, b) => b.avg_rating - a.avg_rating,
      books: (a, b) => b.books - a.books,
      alpha: (a, b) => a.name.localeCompare(b.name),
      country: (a, b) => a.country.localeCompare(b.country),
    };
    return [...list].sort(cmp[sort]);
  }, [data, type, sort]);

  if (loading) return <div className="loading">Carregando…</div>;
  if (error) return <div className="auth-error">{error}</div>;

  return (
    <div className="authors-tab-wrapper">
      <div className="authors-controls">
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
            <option value="rating">Nota média</option>
            <option value="books">Livros lidos</option>
            <option value="alpha">A-Z</option>
            <option value="country">País</option>
          </select>
        </div>
        <div className="my-books-count">{visible.length} autores</div>
      </div>

      <div className="authors-grid">
        {visible.map((a, i) => (
          <div key={a.name} className="author-card">
            <div className="author-header" onClick={() => setDetail(a)} style={{ cursor: 'pointer' }}>
              <div className="author-avatar-wrapper">
                {a.photo ? <img className="author-avatar" src={a.photo} alt={a.name} />
                  : <div className="author-avatar-placeholder">{a.name.slice(0, 1)}</div>}
                <span className="author-rank">#{i + 1}</span>
              </div>
              <div className="author-title-group">
                <div className="author-name">{a.name}</div>
                <div className="author-country">{a.country || '—'}</div>
              </div>
            </div>
            <div className="author-stats">
              <div className="stat-row"><span>Nota média</span><span className="stat-highlight">{a.avg_rating || '—'} {stars(a.avg_rating)}</span></div>
              <div className="stat-row"><span>Livros</span><span>{a.books}</span></div>
              <div className="stat-row"><span>Páginas</span><span>{a.pages}</span></div>
              {a.prizes.length > 0 && <div className="stat-row"><span>Prêmios</span><span>{a.prizes.length}</span></div>}
            </div>
            <button type="button" className="btn-edit-author" title="Editar autor" onClick={() => setEditing(a)}>
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      {detail && (
        <div className="modal-overlay" onClick={() => setDetail(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setDetail(null)}>×</button>
            <div className="modal-left">
              {detail.photo ? <img className="modal-author-img" src={detail.photo} alt={detail.name} />
                : <div className="modal-author-img-placeholder">{detail.name.slice(0, 1)}</div>}
              <h2 className="modal-author-name">{detail.name}</h2>
              <p className="modal-author-country">{detail.country || '—'}</p>
              <div className="modal-author-quick-stats">
                <span>{detail.books} livros</span><span>{detail.pages} págs</span><span>{detail.avg_rating} ★</span>
              </div>
            </div>
            <div className="modal-right">
              <div className="modal-books-list">
                {(booksByAuthor[detail.name] ?? []).map((b) => (
                  <div key={b.id} className="modal-book-item">
                    {b.cover_url ? <img className="modal-book-cover" src={b.cover_url} alt={b.title} />
                      : <div className="modal-book-cover-placeholder">{b.title.slice(0, 1)}</div>}
                    <div className="modal-book-details">
                      <div className="modal-book-title">{b.title}</div>
                      <div className="modal-book-meta">{stars(b.rating)} · {b.pages || '—'} págs</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {editing && user && (
        <EditAuthorModal
          author={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await reload(); }}
          userId={user.id}
        />
      )}
    </div>
  );
}

function EditAuthorModal({
  author, userId, onClose, onSaved,
}: { author: AuthorDatum; userId: string; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [country, setCountry] = useState(author.country);
  const [gender, setGender] = useState<Gender>((author.gender as Gender) ?? '');
  const [photo, setPhoto] = useState(author.photo);
  const [prizes, setPrizes] = useState(author.prizes.join(', '));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setErr(null);
    try {
      await upsertAuthor(userId, {
        name: author.name,
        country,
        photo_url: photo,
        gender,
        prizes: prizes.split(',').map((p) => p.trim()).filter(Boolean),
      });
      await onSaved();
    } catch (e) {
      setErr(errMsg(e));
      setBusy(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose}>×</button>
        <h2>Editar {author.name}</h2>
        {err && <div className="auth-error">{err}</div>}
        <div className="modal-field"><label>País</label><CountrySelect value={country} onChange={setCountry} /></div>
        <div className="modal-field"><label>Gênero</label>
          <select value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
            {GENDER_CHOICES.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </div>
        <div className="modal-field"><label>Foto (URL)</label><input value={photo} onChange={(e) => setPhoto(e.target.value)} /></div>
        <div className="modal-field"><label>Prêmios (separados por vírgula)</label><input value={prizes} onChange={(e) => setPrizes(e.target.value)} /></div>
        <div className="modal-actions">
          <button type="button" className="btn-modal-cancel" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn-modal-confirm" disabled={busy} onClick={() => void save()}>{busy ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </div>
    </div>
  );
}
