import { useEffect, useMemo, useRef, useState } from 'react';
import { addBook } from '../lib/data';
import { useLibrary } from '../lib/LibraryContext';
import { authorOptions, publisherOptions, countryForAuthor, splitAuthors, joinAuthors } from '../lib/options';
import { errMsg } from '../lib/format';
import ComboInput from './ComboInput';
import MultiAuthorInput from './MultiAuthorInput';
import SubBooksEditor from './SubBooksEditor';
import { searchGoogleBooks, type GBResult } from '../lib/googleBooks';
import {
  FORMAT_CHOICES, PHYSICAL_FORMAT, STATUS_CHOICES, TYPE_CHOICES,
  type BookFormat, type BookInput, type BookStatus, type BookType,
} from '../lib/types';

type Stage = 'search' | 'form';

const EMPTY: BookInput = {
  title: '', author_name: '', country: '', completion_date: null, rating: 0, pages: 0,
  format: 'Físico', language: 'Português', book_type: 'Ficção', cover_url: '', isbn: '',
  arrival_date: null, release_year: null, publisher: '', status: 'quero_ler', sub_books: [],
};

export default function AddBookModal({
  onClose, onSaved, prefill,
}: { onClose: () => void; onSaved: () => void | Promise<void>; prefill?: Partial<BookInput> }) {
  const { books, authors } = useLibrary();
  const authorOpts = useMemo(() => authorOptions(books, authors), [books, authors]);
  const publisherOpts = useMemo(() => publisherOptions(books), [books]);
  const [stage, setStage] = useState<Stage>('search');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GBResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [form, setForm] = useState<BookInput>({ ...EMPTY, ...prefill });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const debounce = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (stage !== 'search' || query.trim().length < 3) { setResults([]); return; }
    window.clearTimeout(debounce.current);
    debounce.current = window.setTimeout(async () => {
      setSearching(true);
      try { setResults(await searchGoogleBooks(query)); }
      catch { setResults([]); }
      finally { setSearching(false); }
    }, 400);
    return () => window.clearTimeout(debounce.current);
  }, [query, stage]);

  function choose(r: GBResult) {
    setForm({
      ...EMPTY, ...prefill,
      title: r.title, author_name: r.authors, cover_url: r.cover, isbn: r.isbn,
      pages: r.pages, publisher: r.publisher, language: r.language || 'Português',
      release_year: r.published_date ? parseInt(r.published_date.slice(0, 4), 10) || null : null,
    });
    setStage('form');
  }

  const set = <K extends keyof BookInput>(k: K, v: BookInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setBusy(true);
    setErr(null);
    try {
      // Book country is derived from its author.
      await addBook({ ...form, country: countryForAuthor(authors, form.author_name) || form.country });
      await onSaved();
    } catch (e) {
      setErr(errMsg(e));
      setBusy(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box modal-book" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose}>×</button>
        <h2>Adicionar livro</h2>
        {err && <div className="auth-error">{err}</div>}

        {stage === 'search' ? (
          <>
            <input className="book-search-bar" placeholder="Buscar por título ou ISBN…" value={query}
              autoFocus onChange={(e) => setQuery(e.target.value)} />
            <div className="book-search-results">
              {searching && <div className="book-search-hint">Buscando…</div>}
              {!searching && results.map((r, i) => (
                <div key={i} className="book-result-item">
                  {r.cover ? <img className="book-result-cover" src={r.cover} alt="" />
                    : <div className="book-result-cover-placeholder">{r.title.slice(0, 1)}</div>}
                  <div className="book-result-info">
                    <div className="book-result-title">{r.title}</div>
                    <div className="book-result-meta">{r.authors} · {r.pages || '—'} págs</div>
                  </div>
                  <button type="button" className="btn-select-book" onClick={() => choose(r)}>Selecionar</button>
                </div>
              ))}
            </div>
            <p className="manual-register-hint">
              Não encontrou? <button type="button" className="btn-link" onClick={() => { setForm({ ...EMPTY, ...prefill }); setStage('form'); }}>Registrar manualmente</button>
            </p>
          </>
        ) : (
          <div className="book-form-grid">
            <div className="book-form-field book-form-field--full"><label>Título</label>
              <input value={form.title} onChange={(e) => set('title', e.target.value)} /></div>
            <div className="book-form-field book-form-field--full"><label>Autor(es)</label>
              <MultiAuthorInput value={splitAuthors(form.author_name)} options={authorOpts}
                onChange={(list) => set('author_name', joinAuthors(list))} /></div>
            <div className="book-form-field"><label>Formato</label>
              <select value={form.format} onChange={(e) => set('format', e.target.value as BookFormat)}>
                {FORMAT_CHOICES.map((f) => <option key={f} value={f}>{f}</option>)}</select></div>
            <div className="book-form-field"><label>Tipo</label>
              <select value={form.book_type} onChange={(e) => set('book_type', e.target.value as BookType)}>
                {TYPE_CHOICES.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
            <div className="book-form-field"><label>Status</label>
              <select value={form.status} onChange={(e) => set('status', e.target.value as BookStatus)}>
                {STATUS_CHOICES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
            <div className="book-form-field"><label>Idioma</label>
              <input value={form.language} onChange={(e) => set('language', e.target.value)} /></div>
            <div className="book-form-field"><label>Páginas</label>
              <input type="number" value={form.pages} onChange={(e) => set('pages', Number(e.target.value))} /></div>
            <div className="book-form-field"><label>Nota</label>
              <input type="number" step="0.5" min="0" max="5" value={form.rating} onChange={(e) => set('rating', Number(e.target.value))} /></div>
            <div className="book-form-field"><label>Concluído em</label>
              <input type="date" value={form.completion_date ?? ''} onChange={(e) => set('completion_date', e.target.value || null)} /></div>
            {form.format === PHYSICAL_FORMAT && (
              <div className="book-form-field"><label>Data de entrada</label>
                <input type="date" value={form.arrival_date ?? ''} onChange={(e) => set('arrival_date', e.target.value || null)} /></div>
            )}
            <div className="book-form-field"><label>Editora</label>
              <ComboInput listId="add-publisher-list" value={form.publisher} options={publisherOpts}
                onChange={(v) => set('publisher', v)} /></div>
            <div className="book-form-field"><label>Ano de lançamento (negativo = a.C.)</label>
              <input type="number" placeholder="ex: 2019 ou -800" value={form.release_year ?? ''} onChange={(e) => set('release_year', e.target.value ? Number(e.target.value) : null)} /></div>
            <div className="book-form-field book-form-field--full">
              <SubBooksEditor value={form.sub_books ?? []} onChange={(v) => set('sub_books', v)}
                authors={splitAuthors(form.author_name)} /></div>
            <div className="book-form-field book-form-field--full"><label>Capa (URL)</label>
              <input value={form.cover_url} onChange={(e) => set('cover_url', e.target.value)} /></div>
            <div className="modal-actions book-form-field--full">
              <button type="button" className="btn-modal-cancel" onClick={() => setStage('search')}>Voltar</button>
              <button type="button" className="btn-modal-confirm" disabled={busy || !form.title} onClick={() => void save()}>
                {busy ? 'Salvando…' : 'Adicionar'}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
