import { SUB_BOOK_KIND_CHOICES, type SubBook, type SubBookKind } from '../lib/types';

const EMPTY_ROW: SubBook = {
  title: '', kind: 'livro', pages: 0, lido: false,
  rating: 0, release_year: null, completion_date: null, author_name: '',
};

/** Edit the works contained in one volume: whole books in a complete-works
 *  edition ('livro'), or pieces in a collection ('parte').
 *
 *  A 'livro' entry stands in for what would otherwise be its own book row, so
 *  it carries the same statistical fields — rating, release year, completion
 *  date. That is eight controls, laid out as two lines per entry (identity,
 *  then numbers) rather than one cramped wrapping row.
 *
 *  Rows are positional — the list is small and hand-ordered — so edits address
 *  an index. */
export default function SubBooksEditor({
  value, onChange, authors = [],
}: {
  value: SubBook[];
  onChange: (next: SubBook[]) => void;
  /** The volume's authors. With two or more, each work can be credited to one
   *  of them; with a single author there is nothing to choose, so the picker
   *  is hidden rather than shown with one option. */
  authors?: string[];
}) {
  const rows = value ?? [];
  const multiAuthor = authors.length > 1;

  const update = (i: number, patch: Partial<SubBook>) =>
    onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const remove = (i: number) => onChange(rows.filter((_, j) => j !== i));

  const readCount = rows.filter((r) => r.lido).length;

  return (
    <div className="sub-books">
      <div className="sub-books-head">
        <label>Sub-livros</label>
        {rows.length > 0 && (
          <span className="sub-books-summary">{readCount}/{rows.length} lidos</span>
        )}
      </div>

      {rows.map((row, i) => (
        <div key={i} className="sub-book-row">
          <div className="sub-book-line">
            <input
              className="sub-book-title"
              value={row.title}
              placeholder="Título da obra"
              onChange={(e) => update(i, { title: e.target.value })}
            />
            <select
              className="sub-book-kind"
              value={row.kind}
              onChange={(e) => update(i, { kind: e.target.value as SubBookKind })}
            >
              {SUB_BOOK_KIND_CHOICES.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
            </select>
            <button type="button" className="sub-book-remove" title="Remover" onClick={() => remove(i)}>×</button>
          </div>

          <div className="sub-book-line sub-book-line--meta">
            <label className="sub-book-mini">
              <span>Págs</span>
              <input
                type="number" min="0" value={row.pages || ''} placeholder="—"
                onChange={(e) => update(i, { pages: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="sub-book-mini">
              <span>Ano</span>
              <input
                type="number" value={row.release_year ?? ''} placeholder="—"
                title="Ano de lançamento (negativo = a.C.)"
                onChange={(e) => update(i, { release_year: e.target.value ? Number(e.target.value) : null })}
              />
            </label>
            <label className="sub-book-mini">
              <span>Nota</span>
              <input
                type="number" step="0.5" min="0" max="5" value={row.rating || ''} placeholder="—"
                onChange={(e) => update(i, { rating: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="sub-book-mini sub-book-mini--date">
              <span>Concluído</span>
              <input
                type="date" value={row.completion_date ?? ''}
                onChange={(e) => update(i, { completion_date: e.target.value || null })}
              />
            </label>
            {multiAuthor && (
              <label className="sub-book-mini sub-book-mini--author">
                <span>Autor</span>
                <select
                  value={row.author_name ?? ''}
                  onChange={(e) => update(i, { author_name: e.target.value })}
                >
                  <option value="">Todos</option>
                  {authors.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </label>
            )}
            <label className="sub-book-lido" title="Lido">
              <input
                type="checkbox" checked={row.lido}
                onChange={(e) => update(i, { lido: e.target.checked })}
              />
              lido
            </label>
          </div>
        </div>
      ))}

      <button type="button" className="btn-link" onClick={() => onChange([...rows, { ...EMPTY_ROW }])}>
        + Adicionar sub-livro
      </button>
    </div>
  );
}
