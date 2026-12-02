import { forwardRef, useState } from 'react';

interface Props {
  value: string;
  onChange: (v: string) => void;
  /** Appelé avec le texte saisi, ou la suggestion choisie. */
  onSubmit: (v: string) => void;
  suggestions: string[];
  placeholder?: string;
  maxLength?: number;
  autoFocus?: boolean;
  id?: string;
}

/** Champ de saisie avec liste de suggestions (flèches ↑ ↓, Entrée, Échap, clic). */
export const Autocomplete = forwardRef<HTMLInputElement, Props>(function Autocomplete(p, ref) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const list = open ? p.suggestions : [];
  const pick = (v: string) => { setOpen(false); setHi(-1); p.onSubmit(v); };
  return (
    <div className="ac">
      <input ref={ref} id={p.id} className="mc" autoComplete="off" autoFocus={p.autoFocus} maxLength={p.maxLength ?? 60}
        placeholder={p.placeholder} value={p.value}
        onChange={e => { p.onChange(e.target.value); setOpen(true); setHi(-1); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' && list.length) { e.preventDefault(); setHi(h => (h + 1) % list.length); }
          else if (e.key === 'ArrowUp' && list.length) { e.preventDefault(); setHi(h => (h <= 0 ? list.length - 1 : h - 1)); }
          else if (e.key === 'Enter') { e.preventDefault(); pick(hi >= 0 && list[hi] ? list[hi] : p.value); }
          else if (e.key === 'Escape' && list.length) { e.stopPropagation(); setOpen(false); }
        }} />
      {list.length > 0 && (
        <ul className="acl" role="listbox">
          {list.map((s, i) => (
            // onMouseDown (et non onClick) : le champ ne perd pas le focus avant le choix
            <li key={s} role="option" aria-selected={i === hi} className={i === hi ? 'on' : ''} onMouseDown={e => { e.preventDefault(); pick(s); }}>{s}</li>
          ))}
        </ul>
      )}
    </div>
  );
});
