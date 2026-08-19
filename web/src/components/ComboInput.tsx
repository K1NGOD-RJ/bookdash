/** Text input with a datalist of existing values: pick a previous entry from the
 *  dropdown or type a brand-new one. */
export default function ComboInput({
  value, onChange, options, listId, placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  listId: string;
  placeholder?: string;
}) {
  return (
    <>
      <input list={listId} value={value} placeholder={placeholder} style={{ width: '100%' }}
        onChange={(e) => onChange(e.target.value)} />
      <datalist id={listId}>
        {options.map((o) => <option key={o} value={o} />)}
      </datalist>
    </>
  );
}
