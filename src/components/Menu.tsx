import { useEffect, useState, type DragEvent } from 'react';
import { pruneMenu, removeMenuEntry, setMenuDay } from '../actions';
import { keyOf } from '../lib/periods';
import { useAppState } from '../store';
import { useTick } from './Quests';

const NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

/** Menu de la semaine : les recettes ajoutées à la liste de courses arrivent ici, à glisser sur un jour (une recette par jour). */
export function Menu() {
  const S = useAppState();
  useTick(30000); // bascule seule au changement de semaine
  const now = new Date(), week = keyOf('weekly', now);
  const [sel, setSel] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);
  useEffect(() => { pruneMenu(); }, [week, S.menu.length]);

  const cur = S.menu.filter(m => m.week === week);
  const pool = cur.filter(m => m.day < 0);
  const [y, mo, d] = week.split('-').map(Number);
  const dates = NAMES.map((_, i) => new Date(y, mo - 1, d + i));
  const todayI = (now.getDay() + 6) % 7;

  const drop = (day: number) => (e: DragEvent) => {
    e.preventDefault(); setOver(null);
    const id = e.dataTransfer.getData('text/plain') || sel;
    if (id) { setMenuDay(id, day); setSel(null); }
  };
  const allow = (day: number) => (e: DragEvent) => { e.preventDefault(); setOver(day); };
  const chip = (m: { id: string; title: string }, inDay: boolean) => (
    <div key={m.id} className={'mrec' + (sel === m.id ? ' sel' : '')} draggable data-id={m.id} title={m.title}
      onDragStart={e => { e.dataTransfer.setData('text/plain', m.id); e.dataTransfer.effectAllowed = 'move'; setSel(null); }}
      onClick={e => { e.stopPropagation(); setSel(sel === m.id ? null : m.id); }}>
      <span className="mrt">{m.title}</span>
      {inDay && <button className="mrx" title="Remettre dans les recettes" aria-label="Retirer du jour" onClick={e => { e.stopPropagation(); setMenuDay(m.id, -1); }}>↩</button>}
      {!inDay && <button className="mrx" title="Retirer du menu" aria-label="Retirer du menu" onClick={e => { e.stopPropagation(); removeMenuEntry(m.id); }}>✕</button>}
    </div>
  );
  return (
    <section id="weekmenu">
      <div className="qsh"><div className="qst">🍽 Menu de la semaine</div><div className="qcount">{cur.filter(m => m.day >= 0).length}/{cur.length}</div></div>
      <div className="qreset" style={{ color: '#aaa' }}>Les recettes ajoutées à la liste de courses arrivent ici · glisse-les sur un jour, autant que tu veux par jour (ou touche, puis touche un jour) · remis à zéro chaque lundi à minuit</div>
      <div id="mpool" className={over === -1 ? 'over' : ''} onDragOver={allow(-1)} onDragLeave={() => setOver(null)} onDrop={drop(-1)}>
        {pool.length ? pool.map(m => chip(m, false)) : <div className="qnone">{cur.length ? 'Toutes les recettes sont placées.' : 'Ajoute des recettes à ta liste de courses : elles apparaîtront ici.'}</div>}
      </div>
      <div id="mdays">
        {NAMES.map((n, i) => {
          const ms = cur.filter(x => x.day === i);
          return (
            <div key={n} className={'mday' + (i === todayI ? ' today' : '') + (over === i ? ' over' : '') + (sel ? ' ready' : '')} data-day={i}
              onDragOver={allow(i)} onDragLeave={() => setOver(null)} onDrop={drop(i)} onClick={() => { if (sel) { setMenuDay(sel, i); setSel(null); } }}>
              <div className="mdh"><b>{n}</b><span>{dates[i].getDate()}/{dates[i].getMonth() + 1}</span></div>
              {ms.map(m => chip(m, true))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
