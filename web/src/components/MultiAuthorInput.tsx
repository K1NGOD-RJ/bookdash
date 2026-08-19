import { useState } from 'react';
import ComboInput from './ComboInput';

/** Edit a list of authors: each row autocompletes from existing authors, with
 *  add/remove. Rows (including blank ones) are kept in local state so a freshly
 *  added empty row survives; the parent joins them for storage. */
export default function MultiAuthorInput({
  value, onChange, options,
}: { value: string[]; onChange: (v: string[]) => void; options: string[] }) {
  const [rows, setRows] = useState<string[]>(value.length ? value : ['']);

  function update(next: string[]) {
    const rowsOrOne = next.length ? next : [''];
    setRows(rowsOrOne);
    onChange(rowsOrOne);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {rows.map((name, i) => (
        <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
            <ComboInput listId="author-options" value={name} options={options}
              onChange={(v) => update(rows.map((x, j) => (j === i ? v : x)))} />
          </div>
          {rows.length > 1 && (
            <button type="button" className="btn-modal-cancel" style={{ padding: '4px 10px' }}
              onClick={() => update(rows.filter((_, j) => j !== i))}>×</button>
          )}
        </div>
      ))}
      <button type="button" className="btn-link" style={{ alignSelf: 'flex-start' }}
        onClick={() => update([...rows, ''])}>
        + Adicionar autor
      </button>
    </div>
  );
}
