import { useState, type FormEvent } from 'react';
import { addGift, addGiftPerson, removeGift, removeGiftPerson, toggleGift } from '../actions';
import { useAppState } from '../store';
import { setView } from '../ui';

function AddGift({ pid }: { pid: string }) {
  const [t, setT] = useState('');
  const go = (e: FormEvent) => { e.preventDefault(); if (t.trim()) { addGift(pid, t); setT(''); } };
  return (
    <form className="gform" autoComplete="off" onSubmit={go}>
      <input className="mc" maxLength={200} placeholder="Nouvelle idée de cadeau…" value={t} onChange={e => setT(e.target.value)} aria-label="Idée de cadeau" />
      <button className="btn gold" type="submit" title="Ajouter">+</button>
    </form>
  );
}

/** Page « Liste du lutin sérieux » : une sous-liste d'idées de cadeaux par proche (sans Kekocoins). */
export function Gifts() {
  const S = useAppState();
  const [name, setName] = useState('');
  const addP = (e: FormEvent) => { e.preventDefault(); if (name.trim()) { addGiftPerson(name); setName(''); } };
  const askDel = (id: string, n: string, cnt: number) => {
    if (cnt === 0 || window.confirm(`Supprimer « ${n} » et ses ${cnt} idée${cnt > 1 ? 's' : ''} de cadeau ?`)) removeGiftPerson(id);
  };
  return (
    <div id="giftpage">
      <div id="gifthead">
        <h1>🎄 Liste du lutin sérieux</h1>
        <button className="btn" id="gHome" onClick={() => setView('main')}>🏠 Page principale</button>
      </div>
      <form id="giftadd" autoComplete="off" onSubmit={addP}>
        <input className="mc" id="gperson" maxLength={60} placeholder="Ajouter un proche (prénom)…" value={name} onChange={e => setName(e.target.value)} aria-label="Nom du proche" />
        <button className="btn gold" type="submit">Ajouter</button>
      </form>
      {!S.giftPeople.length && <div className="qnone" style={{ margin: '16px 0' }}>Aucun proche pour l’instant : ajoute le premier pour noter des idées de cadeaux. Touche une idée quand le cadeau est fait pour la griser.</div>}
      <div id="giftgrid">
        {S.giftPeople.map(p => {
          const list = S.gifts.filter(g => g.pid === p.id), left = list.filter(g => !g.done).length;
          return (
            <section key={p.id} className="giftcard" data-pid={p.id}>
              <div className="qsh"><div className="qst">🎁 {p.name}</div>
                <div className="qcount">{list.length ? `${left} à faire / ${list.length}` : ''}<button className="btn mini" title="Supprimer ce proche" aria-label={'Supprimer ' + p.name} onClick={() => askDel(p.id, p.name, list.length)}>✕</button></div>
              </div>
              <div className="glist">
                {!list.length && <div className="qnone">Aucune idée pour l’instant.</div>}
                {list.map(g => (
                  <div key={g.id} className={'grow' + (g.done ? ' done' : '')} onClick={() => toggleGift(g.id)} title={g.done ? 'Cadeau fait · touche pour réactiver' : 'Touche quand le cadeau est fait'}>
                    <span className="gchk">{g.done ? '✔' : ''}</span><span className="gtxt">{g.text}</span>
                    <button className="btn mini" title="Supprimer cette idée" aria-label="Supprimer cette idée" onClick={e => { e.stopPropagation(); removeGift(g.id); }}>✕</button>
                  </div>
                ))}
              </div>
              <AddGift pid={p.id} />
            </section>
          );
        })}
      </div>
    </div>
  );
}
