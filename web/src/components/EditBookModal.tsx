import { useMemo, useState } from 'react';
import { deleteBook, updateBook } from '../lib/data';
import { useLibrary } from '../lib/LibraryContext';
import { authorOptions, publisherOptions, countryForAuthor, splitAuthors, joinAuthors } from '../lib/options';
import { errMsg } from '../lib/format';
import ComboInput from './ComboInput';
import MultiAuthorInput from './MultiAuthorInput';
import SubBooksEditor from './SubBooksEditor';
import {
  FORMAT_CHOICES, PHYSICAL_FORMAT, STATUS_CHOICES, TYPE_CHOICES,
  type Book, type BookFormat, type BookStatus, type BookType,
} from '../lib/types';

export default function EditBookModal({
  book, onClose, onSaved,
}: { book: Book; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const { books, authors } = useLibrary();
  const authorOpts = useMemo(() => authorOptions(books, authors), [books, authors]);
  const publisherOpts = useMemo(() => publisherOptions(books), [books]);
  const [form, setForm] = useState<Book>({ ...book });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const set = <K extends keyof Book>(k: K, v: Book[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setBusy(true);
    setErr(null);
    try {
      await updateBook(book.id, {
        title: form.title,
        author_name: form.author_name,
        country: countryForAuthor(authors, form.author_name) || form.country, // derived from author
        completion_date: form.completion_date,
        arrival_date: form.arrival_date,
        rating: form.rating,
        pages: form.pages,
        format: form.format,
        language: form.language,
        book_type: form.book_type,
        cover_url: form.cover_url,
        publisher: form.publisher,
        release_year: form.release_year,
        status: form.status,
        sub_books: form.sub_books ?? [],
      });
      await onSaved();
    } catch (e) {
      setErr(errMsg(e));
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm(`Excluir "${book.title}"?`)) return;
    setBusy(true);
    setErr(null);
    try {
      await deleteBook(book.id);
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
        <h2>Editar livro</h2>
        {err && <div className="auth-error">{err}</div>}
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
            <ComboInput listId="edit-publisher-list" value={form.publisher} options={publisherOpts}
              onChange={(v) => set('publisher', v)} /></div>
          <div className="book-form-field"><label>Ano de lançamento (negativo = a.C.)</label>
            <input type="number" placeholder="ex: 2019 ou -800" value={form.release_year ?? ''} onChange={(e) => set('release_year', e.target.value ? Number(e.target.value) : null)} /></div>
          <div className="book-form-field book-form-field--full">
            <SubBooksEditor value={form.sub_books ?? []} onChange={(v) => set('sub_books', v)}
                authors={splitAuthors(form.author_name)} /></div>
          <div className="book-form-field book-form-field--full"><label>Capa (URL)</label>
            <input value={form.cover_url} onChange={(e) => set('cover_url', e.target.value)} /></div>
          <div className="modal-actions book-form-field--full">
            <button type="button" className="btn-modal-delete" disabled={busy} onClick={() => void remove()}>Excluir</button>
            <button type="button" className="btn-modal-cancel" onClick={onClose}>Cancelar</button>
            <button type="button" className="btn-modal-confirm" disabled={busy || !form.title} onClick={() => void save()}>
              {busy ? 'Salvando…' : 'Salvar'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
