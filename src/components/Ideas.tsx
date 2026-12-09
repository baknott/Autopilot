import { useEffect, useRef, useState, type FormEvent } from 'react';
import { addIdea } from '../actions';
import { setPop, toRect, useUI } from '../ui';
import { useAppState } from '../store';

/** « Liste d'idées en vrac » : comme les tâches ponctuelles, sans récompense. */
export function Ideas() {
  const S = useAppState();
  const { pop } = useUI();
  const [text, setText] = useState('');
  const inp = useRef<HTMLInputElement>(null);
  const added = useRef(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { // après un ajout, on garde le champ visible
    if (added.current) end.current?.scrollIntoView({ block: 'nearest' });
    added.current = false;
  }, [S.ideas.length]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    added.current = true; addIdea(text); setText(''); inp.current?.focus();
  };
  return (
    <aside id="ideas">
      <div className="qsh"><div className="qst">💡 Liste d’idées en vrac</div><div className="qcount" id="icount">{S.ideas.length ? String(S.ideas.length) : ''}</div></div>
      <div className="qreset" style={{ color: '#aaa' }}>Idées à garder sous la main · sans récompense</div>
      <form id="iform" autoComplete="off" onSubmit={submit}>
        <input ref={inp} className="mc" id="iin" maxLength={120} placeholder="Nouvelle idée…" value={text} onChange={e => setText(e.target.value)} />
        <button className="btn gold" type="submit" title="Ajouter">+</button>
      </form>
      <div id="ilist">
        {!S.ideas.length && <div className="qnone">Aucune idée pour le moment.</div>}
        {S.ideas.map(t => (
          <div key={t.id} data-id={t.id} className={'trow' + (pop && pop.kind === 'idea' && pop.id === t.id ? ' sel' : '')}
            onClick={e => setPop({ kind: 'idea', id: t.id, rect: toRect(e.currentTarget.getBoundingClientRect()) })}>
            <div className="tbox" /><div className="tt2">{t.title}</div>
          </div>
        ))}
        <div ref={end} />
      </div>
    </aside>
  );
}
