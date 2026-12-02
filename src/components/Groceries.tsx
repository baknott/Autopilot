import { useRef, useState } from 'react';
import { addGrocery, finishShopping, removeGrocery, toggleGrocery } from '../actions';
import { suggest } from '../lib/ingredients';
import type { GroceryItem, IngKind } from '../types';
import { useAppState } from '../store';
import { Autocomplete } from './Autocomplete';

export function Groceries() {
  const S = useAppState();
  const [text, setText] = useState('');
  const [ask, setAsk] = useState<string | null>(null); // article inconnu : en attente du choix Alimentaire / Autre
  const inp = useRef<HTMLInputElement>(null);

  const rows = S.groceries.map(g => ({ g, ing: S.ingredients.find(i => i.id === g.ing) })).filter((r): r is { g: GroceryItem; ing: NonNullable<typeof r.ing> } => !!r.ing);
  const done = rows.filter(r => r.g.checked).length;
  const all = rows.length > 0 && done === rows.length;
  const inList = new Set(S.groceries.filter(g => !g.checked).map(g => g.ing));

  const submit = (v: string) => {
    const r = addGrocery(v);
    if (r === 'need-kind') { setAsk(v.trim()); return; }
    if (r !== 'empty') { setText(''); setAsk(null); }
    inp.current?.focus();
  };
  const choose = (kind: IngKind) => { if (ask) { addGrocery(ask, kind); } setAsk(null); setText(''); inp.current?.focus(); };

  const groups: Array<[IngKind, string]> = [['food', 'Alimentaire'], ['other', 'Autre']];
  const present = groups.filter(([k]) => rows.some(r => r.ing.kind === k));

  return (
    <section id="groceries">
      <div className="qsh"><div className="qst">🛒 Liste de courses</div><div className="qcount">{rows.length ? `${done}/${rows.length}` : ''}</div></div>
      <div className="qreset" style={{ color: '#aaa' }}>Sans récompense · coche au fur et à mesure</div>
      <div id="gform">
        <Autocomplete ref={inp} id="gin" value={text} placeholder="Ajouter un article…" onChange={v => { setText(v); setAsk(null); }}
          onSubmit={submit} suggestions={suggest(S.ingredients, text, ['food', 'other'], inList)} />
        <button className="btn gold" type="button" title="Ajouter" onClick={() => submit(text)}>+</button>
      </div>
      {ask && (
        <div id="gask">
          <span>« {ask} » est nouveau. C’est :</span>
          <button className="btn" type="button" onClick={() => choose('food')}>Alimentaire</button>
          <button className="btn" type="button" onClick={() => choose('other')}>Autre</button>
          <button className="qedit" type="button" title="Annuler" onClick={() => setAsk(null)}>✕</button>
        </div>
      )}
      <div id="glist">
        {!rows.length && <div className="qnone">La liste est vide. Ajoute un article ou ouvre le livre de recettes.</div>}
        {present.map(([k, label]) => (
          <div key={k}>
            {present.length > 1 && <div className="ghead">{label}</div>}
            {rows.filter(r => r.ing.kind === k).map(({ g, ing }) => (
              <div key={g.id} data-id={g.id} className={'grow' + (g.checked ? ' got' : '')} onClick={() => toggleGrocery(g.id)}>
                <div className={'tbox' + (g.checked ? ' on' : '')}>{g.checked ? '✔' : ''}</div>
                <div className="tt2">{ing.name}</div>
                <button className="qedit gdel" title="Retirer de la liste" onClick={e => { e.stopPropagation(); removeGrocery(g.id); }}>✕</button>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="gfoot">
        <button className="btn gold" id="gfinish" disabled={!all} title={all ? '' : 'Coche tous les articles pour terminer'} onClick={finishShopping}>Terminer les courses</button>
      </div>
    </section>
  );
}
