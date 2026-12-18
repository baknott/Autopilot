import { useEffect, useRef, useState, type FormEvent } from 'react';
import { addTodo } from '../actions';
import { setPop, toRect, useUI } from '../ui';
import { useAppState } from '../store';

export function Todos() {
  const S = useAppState();
  const { pop } = useUI();
  const [text, setText] = useState('');
  const added = useRef(false), box = useRef<HTMLElement>(null), inp = useRef<HTMLInputElement>(null);

  useEffect(() => { // après un ajout, on descend en bas de la liste
    if (added.current && box.current) { box.current.scrollTop = box.current.scrollHeight; }
    added.current = false;
  }, [S.todos.length]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    added.current = true; addTodo(text); setText(''); inp.current?.focus();
  };
  return (
    <aside id="todo" ref={box}>
      <div className="qsh"><div className="qst">À faire</div><div className="qcount" id="tcount">{S.todos.length ? String(S.todos.length) : ''}</div></div>
      <div className="qreset" style={{ color: '#aaa' }}>Tâches ponctuelles · 1 Kekocoin chacune</div>
      <form id="tform" autoComplete="off" onSubmit={submit}>
        <input ref={inp} className="mc" id="tin" maxLength={120} placeholder="Nouvelle tâche…" value={text} onChange={e => setText(e.target.value)} />
        <button className="btn gold" type="submit" title="Ajouter">+</button>
      </form>
      <div id="tlist">
        {!S.todos.length && <div className="qnone">Rien à faire pour le moment.</div>}
        {S.todos.map(t => (
          <div key={t.id} data-id={t.id} className={'trow' + (pop && pop.kind === 'todo' && pop.id === t.id ? ' sel' : '')}
            onClick={e => setPop({ kind: 'todo', id: t.id, rect: toRect(e.currentTarget.getBoundingClientRect()) })}>
            <div className="tbox" /><div className="tt2">{t.title}</div>
          </div>
        ))}
      </div>
    </aside>
  );
}
