import { useMemo, useState } from 'react';
import { useLibrary } from '../lib/LibraryContext';
import { useAuth } from '../auth/AuthContext';
import { computeAuthorsData, expandVolumes, getBookTypes, groupBooksByAuthor, type AuthorDatum } from '../lib/aggregations';
import { renameAuthor, setBooksCountryByAuthor, upsertAuthor } from '../lib/data';
import { GENDER_CHOICES, NOBEL_FIRST_YEAR, type Gender } from '../lib/types';
import { STATUS_LABELS, errMsg, fmtYear, normalizeText, stars } from '../lib/format';
import CountrySelect from '../components/CountrySelect';

type Sort = 'rating' | 'books' | 'alpha' | 'country' | 'birth' | 'nobel';
type NobelFilter = 'todos' | 'so';

/** "1899 – 1961" if both, "n. 1899" if only birth, "†1961" if only death. Years
 *  may be BC (negative), rendered by fmtYear. */
function lifeSpan(a: AuthorDatum): string {
  const hasB = a.birth_year != null;
  const hasD = a.death_year != null;
  if (hasB && hasD) return `${fmtYear(a.birth_year)} – ${fmtYear(a.death_year)}`;
  if (hasB) return `n. ${fmtYear(a.birth_year)}`;
  if (hasD) return `†${fmtYear(a.death_year)}`;
  return '';
}

/** "faleceu aos 61" if deceased, "125 anos" if living; '' if birth unknown. */
function ageText(a: AuthorDatum): string {
  if (a.birth_year == null) return '';
  if (a.death_year != null) return `faleceu aos ${a.death_year - a.birth_year}`;
  return `${new Date().getFullYear() - a.birth_year} anos`;
}

export default function Authors() {
  const { books, authors, loading, error, reload } = useLibrary();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('todos');
  const [country, setCountry] = useState('todos');
  const [nobel, setNobel] = useState<NobelFilter>('todos');
  const [sort, setSort] = useState<Sort>('rating');
  const [detail, setDetail] = useState<AuthorDatum | null>(null);
  const [editing, setEditing] = useState<AuthorDatum | null>(null);

  const types = useMemo(() => getBookTypes(books), [books]);
  const booksByAuthor = useMemo(() => groupBooksByAuthor(books), [books]);
  // Per-author counts expand omnibus volumes, matching the Overview KPIs.
  const data = useMemo(() => computeAuthorsData(expandVolumes(books), authors), [books, authors]);
  const countries = useMemo(
    () => [...new Set(data.map((a) => a.country).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [data],
  );

  const visible = useMemo(() => {
    const q = normalizeText(query.trim());
    const list = data.filter((a) =>
      (q === '' || normalizeText(a.name).includes(q)) &&
      (type === 'todos' || a.tipos.includes(type)) &&
      (country === 'todos' || a.country === country) &&
      (nobel === 'todos' || a.nobel_year != null));
    const cmp: Record<Sort, (a: AuthorDatum, b: AuthorDatum) => number> = {
      rating: (a, b) => b.avg_rating - a.avg_rating,
      books: (a, b) => b.books - a.books,
      alpha: (a, b) => a.name.localeCompare(b.name),
      country: (a, b) => a.country.localeCompare(b.country),
      // chronological by birth year; authors without one sort to the end
      birth: (a, b) => (a.birth_year ?? 999999) - (b.birth_year ?? 999999),
      // chronological by year won; authors who never won sort to the end
      nobel: (a, b) => (a.nobel_year ?? 999999) - (b.nobel_year ?? 999999),
    };
    return [...list].sort(cmp[sort]);
  }, [data, query, type, country, nobel, sort]);

  if (loading) return <div className="loading">Carregando…</div>;
  if (error) return <div className="auth-error">{error}</div>;

  return (
    <div className="authors-tab-wrapper">
      <div className="authors-controls">
        <div className="control-group">
          <label htmlFor="author-search">Buscar</label>
          <input
            id="author-search"
            className="filter-search-input"
            type="search"
            value={query}
            placeholder="Nome do autor…"
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="control-group">
          <label>Tipo</label>
          <select className="sort-select" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="todos">Todos</option>
            {types.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="control-group">
          <label>País</label>
          <select className="sort-select" value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="todos">Todos</option>
            {countries.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="control-group">
          <label>Nobel</label>
          <select className="sort-select" value={nobel} onChange={(e) => setNobel(e.target.value as NobelFilter)}>
            <option value="todos">Todos</option>
            <option value="so">Só laureados</option>
          </select>
        </div>
        <div className="control-group">
          <label>Ordenar</label>
          <select className="sort-select" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="rating">Nota média</option>
            <option value="books">Livros lidos</option>
            <option value="alpha">A-Z</option>
            <option value="country">País</option>
            <option value="birth">Nascimento (cronológico)</option>
            <option value="nobel">Ano do Nobel</option>
          </select>
        </div>
        <div className="my-books-count">{visible.length} autores</div>
      </div>

      {visible.length === 0 && (
        <div className="book-search-hint">Nenhum autor encontrado com esses filtros.</div>
      )}

      <div className="authors-grid">
        {visible.map((a, i) => (
          <div key={a.name} className={`author-card${a.nobel_year != null ? ' author-card--nobel' : ''}`}>
            <div className="author-header" onClick={() => setDetail(a)} style={{ cursor: 'pointer' }}>
              <div className="author-avatar-wrapper">
                {a.photo ? <img className="author-avatar" src={a.photo} alt={a.name} />
                  : <div className="author-avatar-placeholder">{a.name.slice(0, 1)}</div>}
                <span className="author-rank">#{i + 1}</span>
              </div>
              <div className="author-title-group">
                <div className="author-name">
                  {a.name}
                  {a.death_year != null && <span title="Falecido(a)" style={{ marginLeft: 6, color: '#94a3b8' }}>✝</span>}
                </div>
                <div className="author-country">
                  {a.country || '—'}{lifeSpan(a) ? ` · ${lifeSpan(a)}` : ''}
                </div>
                {a.nobel_year != null && (
                  <span className="author-nobel-badge" title={`Prêmio Nobel em ${a.nobel_year}`}>
                    🏅 Nobel {a.nobel_year}
                  </span>
                )}
              </div>
            </div>
            <div className="author-stats">
              <div className="stat-row"><span>Nota média</span><span className="stat-highlight">{a.avg_rating || '—'} {a.avg_rating ? stars(a.avg_rating) : ''}</span></div>
              <div className="stat-row"><span>Lidos</span><span>{a.books}</span></div>
              <div className="stat-row"><span>Páginas</span><span>{a.pages}</span></div>
              {ageText(a) && <div className="stat-row"><span>Idade</span><span>{ageText(a)}</span></div>}
              {a.unread > 0 && <div className="stat-row"><span>A ler</span><span style={{ color: '#f59e0b' }}>{a.unread}</span></div>}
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
              {detail.nobel_year != null && (
                <span className="author-nobel-badge">🏅 Nobel {detail.nobel_year}</span>
              )}
              <div className="modal-author-quick-stats">
                <span>{detail.books} lidos</span>{detail.unread > 0 && <span>{detail.unread} a ler</span>}<span>{detail.pages} págs</span>{detail.avg_rating > 0 && <span>{detail.avg_rating} ★</span>}
              </div>
            </div>
            <div className="modal-right">
              {(() => {
                const all = booksByAuthor[detail.name] ?? [];
                const read = all.filter((b) => b.status === 'lido');
                const unread = all.filter((b) => b.status !== 'lido');
                return (
                  <>
                    <div className="modal-books-list">
                      {read.map((b) => (
                        <div key={b.id} className="modal-book-item">
                          {b.cover_url ? <img className="modal-book-cover" src={b.cover_url} alt={b.title} />
                            : <div className="modal-book-cover-placeholder">{b.title.slice(0, 1)}</div>}
                          <div className="modal-book-details">
                            <div className="modal-book-title">{b.title}</div>
                            <div className="modal-book-meta">{stars(b.rating)} · {b.pages || '—'} págs</div>
                          </div>
                        </div>
                      ))}
                      {read.length === 0 && <div className="book-search-hint">Nenhum livro lido.</div>}
                    </div>
                    {unread.length > 0 && (
                      <>
                        <div className="shelf-section-title" style={{ marginTop: 20 }}>Na fila</div>
                        <div className="modal-books-list">
                          {unread.map((b) => (
                            <div key={b.id} className="modal-book-item" style={{ opacity: 0.6 }}>
                              {b.cover_url ? <img className="modal-book-cover" src={b.cover_url} alt={b.title} />
                                : <div className="modal-book-cover-placeholder">{b.title.slice(0, 1)}</div>}
                              <div className="modal-book-details">
                                <div className="modal-book-title">{b.title}</div>
                                <div className="modal-book-meta" style={{ color: '#f59e0b' }}>{STATUS_LABELS[b.status]}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                );
              })()}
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
  const [name, setName] = useState(author.name);
  const [country, setCountry] = useState(author.country);
  const [gender, setGender] = useState<Gender>((author.gender as Gender) ?? '');
  const [photo, setPhoto] = useState(author.photo);
  const [birth, setBirth] = useState(author.birth_year != null ? String(author.birth_year) : '');
  const [death, setDeath] = useState(author.death_year != null ? String(author.death_year) : '');
  const [nobelYear, setNobelYear] = useState(author.nobel_year != null ? String(author.nobel_year) : '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    const newName = name.trim();
    if (!newName) { setErr('O nome não pode ficar vazio.'); return; }
    const ny = nobelYear.trim() ? parseInt(nobelYear, 10) : null;
    const thisYear = new Date().getFullYear();
    if (ny != null && (Number.isNaN(ny) || ny < NOBEL_FIRST_YEAR || ny > thisYear)) {
      setErr(`Ano do Nobel inválido (${NOBEL_FIRST_YEAR}–${thisYear}).`);
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      // Renaming cascades to the author's metadata row and all their books.
      if (newName !== author.name) await renameAuthor(author.name, newName);
      await upsertAuthor(userId, {
        name: newName,
        country,
        photo_url: photo,
        gender,
        birth_year: birth.trim() ? parseInt(birth, 10) : null,
        death_year: death.trim() ? parseInt(death, 10) : null,
        nobel_year: ny,
      });
      // Book country is derived from the author, so keep their books in sync.
      await setBooksCountryByAuthor(newName, country);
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
        <h2>Editar autor</h2>
        {err && <div className="auth-error">{err}</div>}
        <div className="modal-field"><label>Nome</label><input value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="modal-field"><label>País</label><CountrySelect value={country} onChange={setCountry} /></div>
        <div className="modal-field"><label>Gênero</label>
          <select value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
            {GENDER_CHOICES.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </div>
        <div className="modal-field"><label>Ano de nascimento (negativo = a.C.)</label><input type="number" value={birth} placeholder="ex: 1899 ou -800" onChange={(e) => setBirth(e.target.value)} /></div>
        <div className="modal-field"><label>Ano de falecimento (vazio = vivo)</label><input type="number" value={death} placeholder="ex: 1961 ou -750" onChange={(e) => setDeath(e.target.value)} /></div>
        <div className="modal-field"><label>Foto (URL)</label><input value={photo} onChange={(e) => setPhoto(e.target.value)} /></div>
        <div className="modal-field"><label>Ano do Nobel (vazio = não ganhou)</label><input type="number" value={nobelYear} placeholder="ex: 1998" onChange={(e) => setNobelYear(e.target.value)} /></div>
        <div className="modal-actions">
          <button type="button" className="btn-modal-cancel" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn-modal-confirm" disabled={busy} onClick={() => void save()}>{busy ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </div>
    </div>
  );
}
