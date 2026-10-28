import { useEffect } from 'react';
import { PHYSICAL_FORMAT, type Book } from '../lib/types';
import { STATUS_LABELS, fmtYear, formatDate, stars } from '../lib/format';

export default function BookDetailModal({ book, onClose, onEdit }: { book: Book; onClose: () => void; onEdit?: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose}>×</button>
        <div className="modal-left">
          {book.cover_url ? (
            <img className="modal-author-img" src={book.cover_url} alt={book.title} />
          ) : (
            <div className="modal-author-img-placeholder">{book.title.slice(0, 1)}</div>
          )}
        </div>
        <div className="modal-right">
          <h2 className="modal-author-name">{book.title}</h2>
          <p className="modal-author-country">{book.author_name}{book.country ? ` · ${book.country}` : ''}</p>
          <div className="modal-author-quick-stats">
            <span title="Avaliação">{stars(book.rating)}</span>
            <span>{book.pages || 0} págs</span>
            <span>{book.format}</span>
            <span>{book.book_type}</span>
            <span>{STATUS_LABELS[book.status]}</span>
          </div>
          <div className="book-meta">
            <div>Idioma: {book.language || '—'}</div>
            <div>Editora: {book.publisher || '—'}</div>
            <div>Ano: {book.release_year != null ? fmtYear(book.release_year) : '—'}</div>
            <div>Concluído: {formatDate(book.completion_date)}</div>
            {book.format === PHYSICAL_FORMAT && <div>Entrada: {formatDate(book.arrival_date)}</div>}
            {book.isbn && <div>ISBN: {book.isbn}</div>}
          </div>
          {(book.sub_books ?? []).length > 0 && (
            <div className="sub-books-view">
              <div className="sub-books-head">
                <label>Conteúdo</label>
                <span className="sub-books-summary">
                  {book.sub_books.filter((s) => s.lido).length}/{book.sub_books.length} lidos
                </span>
              </div>
              {book.sub_books.map((s, i) => (
                <div key={i} className={`sub-book-item${s.lido ? ' is-read' : ''}`}>
                  {/* Title owns its own line: on one row it was the only
                      flexible item among many fixed ones and collapsed away. */}
                  <div className="sub-book-item-main">
                    <span className="sub-book-item-mark">{s.lido ? '✓' : '○'}</span>
                    <span className="sub-book-item-title">{s.title || '—'}</span>
                    <span className={`sub-book-chip sub-book-chip--${s.kind}`}>
                      {s.kind === 'livro' ? 'Livro' : 'Parte'}
                    </span>
                  </div>
                  <div className="sub-book-item-meta">
                    {s.author_name && <span>{s.author_name}</span>}
                    {(s.rating ?? 0) > 0 && <span className="sub-book-item-rating">{stars(s.rating)}</span>}
                    {s.release_year != null && <span>{fmtYear(s.release_year)}</span>}
                    {s.pages > 0 && <span>{s.pages} págs</span>}
                    {s.completion_date && <span>lido {formatDate(s.completion_date)}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
          {onEdit && (
            <div className="modal-actions modal-actions--sticky">
              <button type="button" className="btn-modal-confirm" onClick={onEdit}>Editar</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
