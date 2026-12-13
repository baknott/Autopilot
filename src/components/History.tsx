import { closeModal } from '../ui';
import { useAppState } from '../store';
import { monthLabel } from '../lib/earnings';

const p2 = (n: number): string => String(n).padStart(2, '0');

/** Historique des tâches simples terminées, par mois (le plus récent d'abord). */
export function History() {
  const S = useAppState();
  const sorted = [...S.done].sort((a, b) => b.t - a.t);
  const groups: Array<{ ym: string; items: typeof sorted }> = [];
  sorted.forEach(d => {
    const o = new Date(d.t), ym = `${o.getFullYear()}-${p2(o.getMonth() + 1)}`;
    const g = groups[groups.length - 1];
    if (g && g.ym === ym) g.items.push(d); else groups.push({ ym, items: [d] });
  });
  return (
    <>
      <h2>📜 Historique des tâches</h2>
      <div className="qreset" style={{ color: '#aaa' }}>{sorted.length} tâche{sorted.length > 1 ? 's' : ''} terminée{sorted.length > 1 ? 's' : ''} · bravo pour le travail accompli !</div>
      <div id="hist">
        {!groups.length && <div className="qnone">Rien pour l’instant : les tâches simples que tu termines (V) s’afficheront ici.</div>}
        {groups.map(g => (
          <div key={g.ym} className="hmon">
            <div className="hmh"><b>{monthLabel(g.ym)}</b><span>{g.items.length} tâche{g.items.length > 1 ? 's' : ''}</span></div>
            {g.items.map(d => {
              const o = new Date(d.t);
              return <div key={d.id} className="hit"><span className="hd">{o.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })} · {p2(o.getHours())}h{p2(o.getMinutes())}</span><span className="ht">✔ {d.title}</span></div>;
            })}
          </div>
        ))}
      </div>
      <div className="mbtns"><button className="btn" onClick={closeModal}>Fermer</button></div>
    </>
  );
}
