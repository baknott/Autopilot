import { useEffect, useLayoutEffect, useRef } from 'react';
import { removeIdea, removeNode, removeTodo, setStatus } from '../actions';
import { count } from '../lib/tree';
import type { Status } from '../types';
import { useAppState } from '../store';
import { closePop, coinFx, linkMode, openModal, toast, useUI } from '../ui';
import { coinRain } from '../lib/coinRain';

/** Petit menu au clic : V / X / ○ sur un succès, V / X sur une tâche ponctuelle. */
export function Pop() {
  const { pop } = useUI();
  const S = useAppState();
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const e = ref.current; if (!pop || !e) return;
    const r = pop.rect, gap = pop.kind === 'node' ? 10 : 6;
    let x = r.left, y = r.bottom + gap;
    if (x + e.offsetWidth > innerWidth - 8) x = innerWidth - e.offsetWidth - 8;
    if (y + e.offsetHeight > innerHeight - 8) y = Math.max(8, r.top - e.offsetHeight - gap);
    e.style.left = Math.max(8, x) + 'px'; e.style.top = y + 'px';
  }, [pop]);

  useEffect(() => {
    if (!pop) return;
    const pd = (ev: PointerEvent) => {
      const t = ev.target as HTMLElement;
      if (ref.current && !ref.current.contains(t) && !t.closest('.node')) closePop();
    };
    document.addEventListener('pointerdown', pd);
    return () => document.removeEventListener('pointerdown', pd);
  }, [pop]);

  if (!pop) return null;
  if (pop.kind === 'todo' || pop.kind === 'idea') {
    const idea = pop.kind === 'idea';
    const t = (idea ? S.ideas : S.todos).find(x => x.id === pop.id); if (!t) return null;
    const done = (v: boolean) => {
      closePop(); if (idea) removeIdea(t.id); else removeTodo(t.id, v);
      if (v) toast(idea ? { title: t.title, icon: { t: 'emoji', v: '💡' }, frame: 'task' } : { title: t.title, icon: { t: 'px', v: 'flag' }, frame: 'task' }, idea ? 'Idée réalisée !' : 'Tâche terminée !', idea ? undefined : 1);
      if (v && !idea) { coinFx(1, pop.rect); coinRain(10); }
    };
    return (
      <div id="pop" ref={ref} style={{ display: 'block' }} data-id={(idea ? 'i:' : 't:') + t.id}>
        <div className="pt">{t.title}</div>
        <div className="st">
          <button className="sq v" title={idea ? 'Réalisée' : 'Terminée'} onClick={() => done(true)}>V</button>
          <button className="sq x" title="Abandonnée" onClick={() => done(false)}>X</button>
        </div>
        <div className="phint">{idea ? 'V = réalisée · X = abandonnée. L’idée sort de la liste. Clique ailleurs pour annuler.' : 'V = terminée (+1 Kekocoin) · X = abandonnée. La tâche sort de la liste. Clique ailleurs pour annuler.'}</div>
      </div>
    );
  }
  const n = S.nodes[pop.id]; if (!n) return null;
  const set = (s: Status) => { closePop(); setStatus(n.id, s, pop.rect); };
  const del = () => {
    const [, t] = count(S, n.id, true);
    if (confirm(t > 1 ? `Supprimer « ${n.title} » et ses ${t - 1} sous-succès ?` : `Supprimer « ${n.title} » ?`)) { closePop(); removeNode(n.id); }
  };
  const btns: Array<['v' | 'x' | 'r', string, Status, string]> = [['v', 'V', 'done', 'Réalisé'], ['x', 'X', 'fail', 'Abandonné'], ['r', '○', 'todo', 'Remettre à faire']];
  return (
    <div id="pop" ref={ref} style={{ display: 'block' }} data-id={n.id}>
      <div className="pt">{n.title}</div>
      {n.parent ? <div className="st">
        {btns.map(([c, l, s, t]) => <button key={c} className={'sq ' + c + (n.status === s && s !== 'todo' ? ' cur' : '')} title={t} onClick={() => set(s)}>{l}</button>)}
      </div> : <div className="phint">Titre de l’arbre : rien à valider, il ne rapporte pas de Kekocoins.</div>}
      <div className="acts">
        <button className="btn" onClick={() => { closePop(); openModal({ kind: 'node', mode: 'edit', id: n.id }); }}>✎ Modifier</button>
        <button className="btn" onClick={() => { closePop(); openModal({ kind: 'node', mode: 'new', target: n.id, zone: 'child' }); }}>+ Ajouter un sous-succès</button>
        {n.parent && <button className="btn" id="bLink" onClick={() => { closePop(); linkMode.set(n.id); }}>🔗 Lier un prérequis…</button>}
        <button className="btn danger" onClick={del}>🗑 Supprimer</button>
      </div>
    </div>
  );
}
