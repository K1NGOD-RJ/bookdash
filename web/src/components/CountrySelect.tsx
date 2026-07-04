import { COUNTRIES } from '../lib/countryMap';

/** País dropdown. Keeps the current value even if it isn't in the canonical list
 *  (e.g. legacy data), so editing never silently drops an unknown country. */
export default function CountrySelect({
  value, onChange,
}: { value: string; onChange: (v: string) => void }) {
  const options = value && !COUNTRIES.includes(value) ? [value, ...COUNTRIES] : COUNTRIES;
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— País —</option>
      {options.map((c) => <option key={c} value={c}>{c}</option>)}
    </select>
  );
}
