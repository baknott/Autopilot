import { useRef, useState } from 'react';
import { addRecipesToList, deleteRecipe, saveRecipe } from '../actions';
import { ingKey, suggest } from '../lib/ingredients';
import { useAppState } from '../store';
import { closeModal, openModal, recipeSel, toast, useRecipeSel } from '../ui';
import { Autocomplete } from './Autocomplete';
import { shake } from './Icons';

const close = () => { recipeSel.set([]); closeModal(); };

/** Livre de recettes : liste alphabétique, sélection multiple, ajout à la liste de courses. */
export function RecipeList() {
  const S = useAppState();
  const sel = useRecipeSel();
  const name = (id: string) => S.ingredients.find(i => i.id === id)?.name;
  const sorted = [...S.recipes].sort((a, b) => a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' }));
  const picked = sel.filter(id => S.recipes.some(r => r.id === id));
  const toggle = (id: string) => recipeSel.set(l => (l.includes(id) ? l.filter(x => x !== id) : [...l, id]));
  const add = () => {
    const n = addRecipesToList(picked);
    recipeSel.set([]); closeModal();
    toast({ title: n ? `${n} article${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''} à la liste` : 'Déjà tout dans la liste', icon: { t: 'emoji', v: '🛒' } }, 'Courses');
  };
  return (
    <>
      <div className="rhead">
        <h2>Mes recettes</h2>
        <button className="btn qadd" id="rnew" title="Nouvelle recette" onClick={() => openModal({ kind: 'recipe' })}>+</button>
      </div>
      <div className="shophint">Coche une ou plusieurs recettes, puis ajoute leurs ingrédients à ta liste de courses.</div>
      {!sorted.length && <div className="shophint">Aucune recette pour l’instant : utilise le « + » pour en créer une.</div>}
      {sorted.map(r => (
        <div key={r.id} data-id={r.id} className={'rrow' + (sel.includes(r.id) ? ' picked' : '')} onClick={() => toggle(r.id)}>
          <div className="rtx">
            <div className="rn">{r.title}</div>
            <div className="ri">{r.ingredients.map(name).filter(Boolean).join(', ')}</div>
          </div>
          <button className="qedit" title="Modifier" onClick={e => { e.stopPropagation(); openModal({ kind: 'recipe', id: r.id }); }}>✎</button>
        </div>
      ))}
      <div className="mbtns">
        <button className="btn gold" id="radd" disabled={!picked.length} onClick={add}>{'Ajouter à ma liste de courses' + (picked.length ? ` (${picked.length})` : '')}</button>
        <button className="btn" onClick={close}>Fermer</button>
      </div>
    </>
  );
}

/** Création / modification d'une recette : titre + ingrédients avec autocomplétion. */
export function RecipeEditor({ id }: { id?: string }) {
  const S = useAppState();
  const r = id ? S.recipes.find(x => x.id === id) : undefined;
  const edit = !!r;
  const [title, setTitle] = useState(r ? r.title : '');
  const [names, setNames] = useState<string[]>(() => (r ? r.ingredients.map(i => S.ingredients.find(x => x.id === i)?.name).filter((n): n is string => !!n) : []));
  const [text, setText] = useState('');
  const ti = useRef<HTMLInputElement>(null), ii = useRef<HTMLInputElement>(null);
  const back = () => openModal({ kind: 'recipes' });

  const known = (n: string) => S.ingredients.some(i => ingKey(i.name) === ingKey(n));
  const addNames = (raw: string) => {
    const parts = raw.split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
    if (!parts.length) return;
    setNames(cur => {
      const out = [...cur];
      parts.forEach(p => {
        const k = ingKey(p);
        if (k && !out.some(o => ingKey(o) === k)) out.push(S.ingredients.find(i => ingKey(i.name) === k)?.name ?? p);
      });
      return out;
    });
    setText(''); ii.current?.focus();
  };
  const taken = new Set(names.map(n => ingKey(n)));
  const sugg = suggest(S.ingredients, text, ['food']).filter(n => !taken.has(ingKey(n)));

  const save = () => {
    const t = title.trim();
    if (!t) { shake(ti.current); return; }
    const all = text.trim() ? [...names, text.trim()] : names; // un ingrédient en cours de saisie est pris en compte
    if (!all.length) { shake(ii.current); return; }
    const uniq = all.filter((n, i) => all.findIndex(m => ingKey(m) === ingKey(n)) === i);
    saveRecipe(id, t, uniq); back();
  };
  const del = () => { if (r && confirm(`Supprimer la recette « ${r.title} » ?`)) { deleteRecipe(r.id); recipeSel.set(l => l.filter(x => x !== r.id)); back(); } };

  return (
    <>
      <h2>{edit ? 'Modifier la recette' : 'Nouvelle recette'}</h2>
      <label>Titre</label>
      <input ref={ti} className="mc" maxLength={80} value={title} autoFocus placeholder="Ex. : Gratin dauphinois"
        onChange={e => setTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); ii.current?.focus(); } }} />
      <label>Ingrédients</label>
      <div id="chips">
        {names.map(n => (
          <span key={n} className={'chip' + (known(n) ? '' : ' new')} title={known(n) ? '' : 'Nouvel ingrédient : il sera ajouté à ta base'}>
            {n}{!known(n) && <b>*</b>}
            <button type="button" aria-label={'Retirer ' + n} onClick={() => setNames(cur => cur.filter(x => x !== n))}>✕</button>
          </span>
        ))}
        {!names.length && <span className="shophint">Aucun ingrédient pour l’instant.</span>}
      </div>
      <Autocomplete ref={ii} id="rin" value={text} onChange={setText} onSubmit={addNames} suggestions={sugg} placeholder="Ajouter un ingrédient (Entrée)…" />
      <div className="shophint" style={{ marginTop: 6 }}>Tape le début d’un ingrédient déjà connu pour le retrouver. <b>*</b> = nouvel ingrédient, ajouté automatiquement à ta base.</div>
      <div className="mbtns">
        {edit && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={del}>🗑 Supprimer</button>}
        <button className="btn" onClick={back}>Annuler</button>
        <button className="btn gold" id="rsave" onClick={save}>Enregistrer</button>
      </div>
    </>
  );
}
