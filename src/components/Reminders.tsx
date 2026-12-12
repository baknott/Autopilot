import { useState, type FormEvent } from 'react';
import { addReminder, removeReminder } from '../actions';
import { useAppState } from '../store';
import { useTick } from './Quests';

const p2 = (n: number): string => String(n).padStart(2, '0');
const HOURS = Array.from({ length: 24 }, (_, i) => p2(i));
const MINS = Array.from({ length: 12 }, (_, i) => p2(i * 5));
const toDate = (at: string): Date => { const [d, t] = at.split('T'), [y, m, j] = d.split('-').map(Number), [h, mi] = t.split(':').map(Number); return new Date(y, m - 1, j, h, mi); };
const dayKey = (d: Date): string => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const fmtWhen = (at: string): string => { const d = toDate(at), s = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }); return `${s} · ${p2(d.getHours())}h${p2(d.getMinutes())}`; };
function left(ms: number): string {
  const m = Math.max(0, Math.ceil(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mi = m % 60;
  return d ? `${d} j ${h} h` : h ? `${h} h ${p2(mi)} min` : `${mi} min`;
}
const upcoming = (list: { id: string; at: string; text: string }[], now: number) =>
  list.map(r => ({ ...r, ms: toDate(r.at).getTime() })).filter(r => r.ms > now).sort((a, b) => a.ms - b.ms);

/** Bandeau fixe sous l'entête : rappels qui ont lieu dans moins de 24 h, jusqu'à ce qu'ils soient passés. */
export function RemindBar() {
  const S = useAppState();
  useTick(15000);
  const now = Date.now(), soon = upcoming(S.reminders, now).filter(r => r.ms - now <= 86400000);
  if (!soon.length) return null;
  return (
    <div id="remindbar" role="status">
      {soon.map(r => (
        <div key={r.id} className="rb"><span className="rbi">🔔</span><b>{r.text}</b><span className="rbw"> — {fmtWhen(r.at)} · dans {left(r.ms - now)}</span></div>
      ))}
    </div>
  );
}

export function Reminders() {
  const S = useAppState();
  useTick(15000);
  const now = new Date(), nowMs = now.getTime();
  const [date, setDate] = useState(dayKey(now)), [h, setH] = useState(p2(Math.min(23, now.getHours() + 1))), [mi, setMi] = useState('00'), [text, setText] = useState('');
  const list = upcoming(S.reminders, nowMs);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !date) return;
    addReminder(`${date}T${h}:${mi}`, text); setText('');
  };
  return (
    <aside id="reminders">
      <div className="qsh"><div className="qst">🔔 Rappels</div><div className="qcount">{list.length ? String(list.length) : ''}</div></div>
      <div className="qreset" style={{ color: '#aaa' }}>Affiché en haut 24 h avant</div>
      <form id="rform" autoComplete="off" onSubmit={submit}>
        <div className="rrow">
          <input className="mc" id="rdate" type="date" value={date} min={dayKey(now)} onChange={e => setDate(e.target.value)} aria-label="Date" />
          <select className="mc" id="rh" value={h} onChange={e => setH(e.target.value)} aria-label="Heure">{HOURS.map(x => <option key={x}>{x}</option>)}</select>
          <span>h</span>
          <select className="mc" id="rm" value={mi} onChange={e => setMi(e.target.value)} aria-label="Minutes">{MINS.map(x => <option key={x}>{x}</option>)}</select>
        </div>
        <div className="rrow">
          <input className="mc" id="rtext" maxLength={200} placeholder="Description du rappel…" value={text} onChange={e => setText(e.target.value)} />
          <button className="btn gold" type="submit" title="Ajouter">+</button>
        </div>
      </form>
      <div id="rlist">
        {!list.length && <div className="qnone">Aucun rappel à venir.</div>}
        {list.map(r => (
          <div key={r.id} className="rit"><div><div className="rwhen">{fmtWhen(r.at)}</div><div className="rtxt">{r.text}</div></div>
            <button className="btn mini" title="Supprimer" aria-label="Supprimer le rappel" onClick={() => removeReminder(r.id)}>✕</button></div>
        ))}
      </div>
    </aside>
  );
}
