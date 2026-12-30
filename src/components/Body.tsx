import { useRef, useState, type FormEvent, type PointerEvent as RPointerEvent } from 'react';
import { BODY_START, removeMeasure, saveMeasure } from '../actions';
import { keyOf } from '../lib/periods';
import { useAppState } from '../store';
import { setView } from '../ui';

const VW = 760, VH = 230, ML = 52, MR = 16, MT = 16, MB = 30;
const dn = (k: string): number => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
const dlabel = (k: string, long = false): string => {
  const [y, m, d] = k.split('-').map(Number), o = new Date(y, m - 1, d);
  const s = long ? o.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : `${d}/${m}`;
  return long ? s.charAt(0).toUpperCase() + s.slice(1) : s;
};
const fmt = (v10: number, unit: string): string => `${(v10 / 10).toFixed(1).replace('.', ',')} ${unit}`;
const signed = (d10: number, unit: string): string => `${d10 > 0 ? '+' : d10 < 0 ? '−' : ''}${(Math.abs(d10) / 10).toFixed(1).replace('.', ',')} ${unit}`;

interface Pt { day: string; v: number }

/** Courbe d'une mesure au fil des semaines ; survole un point pour le détail. */
function Chart({ pts, unit, color, id }: { pts: Pt[]; unit: string; color: string; id: string }) {
  const [hov, setHov] = useState<number | null>(null);
  const box = useRef<SVGSVGElement>(null);
  const vals = pts.map(p => p.v), lo0 = Math.min(...vals), hi0 = Math.max(...vals);
  const pad = Math.max(10, Math.round((hi0 - lo0) * 0.2)), lo = Math.floor((lo0 - pad) / 10) * 10, hi = Math.ceil((hi0 + pad) / 10) * 10;
  const d0 = dn(pts[0].day), d1 = dn(pts[pts.length - 1].day);
  const X = (day: string) => ML + (d1 === d0 ? 0.5 : (dn(day) - d0) / (d1 - d0)) * (VW - ML - MR);
  const Y = (v: number) => MT + (1 - (v - lo) / Math.max(1, hi - lo)) * (VH - MT - MB);
  const step = Math.max(10, Math.ceil((hi - lo) / 5 / 10) * 10), yt: number[] = []; for (let v = lo; v <= hi + 0.1; v += step) yt.push(v);
  const nX = Math.min(pts.length, 6), xt = Array.from({ length: nX }, (_, i) => pts[Math.round(i * (pts.length - 1) / Math.max(1, nX - 1))]);
  const path = pts.map((p, i) => (i ? 'L' : 'M') + X(p.day).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join(' ');
  const move = (e: RPointerEvent<SVGSVGElement>) => {
    const r = box.current!.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * VW, y = (e.clientY - r.top) / r.height * VH;
    let best: number | null = null, bd = 30;
    pts.forEach((p, i) => { const d = Math.hypot(X(p.day) - x, Y(p.v) - y); if (d < bd) { bd = d; best = i; } });
    setHov(best);
  };
  const h = hov != null ? pts[hov] : null, prev = hov != null && hov > 0 ? pts[hov - 1] : null;
  return (
    <div className="chartwrap">
      <svg ref={box} id={id} className="chart" viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label={'Courbe ' + unit} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHov(null)}>
        {yt.map(v => <g key={v}><line x1={ML} x2={VW - MR} y1={Y(v)} y2={Y(v)} stroke="#555" /><text x={ML - 6} y={Y(v) + 4} textAnchor="end" className="ct">{(v / 10).toFixed(1).replace('.', ',')}</text></g>)}
        {xt.map((p, i) => <text key={i} x={X(p.day)} y={VH - 10} textAnchor="middle" className="ct">{dlabel(p.day)}</text>)}
        {pts.length > 1 && <path d={path} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" />}
        {pts.map((p, i) => <rect key={p.day} className="bpt" x={X(p.day) - (hov === i ? 7 : 5)} y={Y(p.v) - (hov === i ? 7 : 5)} width={hov === i ? 14 : 10} height={hov === i ? 14 : 10} fill={color} stroke="#000" strokeWidth={2} />)}
      </svg>
      {h && <div className="ctip" style={{ left: `${X(h.day) / VW * 100}%`, top: `${Y(h.v) / VH * 100}%` }}>
        <b>{dlabel(h.day, true)}</b><br /><span className="v">{fmt(h.v, unit)}</span>{prev && <><br /><span className="msub">{signed(h.v - prev.v, unit)} vs précédente</span></>}
      </div>}
    </div>
  );
}

function Stats({ pts, unit }: { pts: Pt[]; unit: string }) {
  const last = pts[pts.length - 1], first = pts[0], prev = pts.length > 1 ? pts[pts.length - 2] : null;
  return (
    <div className="mstats">
      <div className="mst"><div className="ml">Dernière mesure</div><div className="mv">{fmt(last.v, unit)}</div><div className="msub">{dlabel(last.day)}</div></div>
      <div className="mst"><div className="ml">Départ</div><div className="mv">{fmt(first.v, unit)}</div><div className="msub">{dlabel(first.day)}</div></div>
      <div className="mst blue"><div className="ml">Évolution totale</div><div className="mv">{signed(last.v - first.v, unit)}</div></div>
      <div className="mst violet"><div className="ml">Depuis la semaine dernière</div><div className="mv">{prev ? signed(last.v - prev.v, unit) : '—'}</div></div>
    </div>
  );
}

/** Page « Suivi poids & taille » : une pesée par semaine, courbes d'évolution. */
export function Body() {
  const S = useAppState();
  const now = new Date(), today = keyOf('daily', now), week = keyOf('weekly', now);
  const open = today >= BODY_START;
  const cur = S.measures.find(m => m.id === week);
  const [w, setW] = useState(cur?.w != null ? String(cur.w / 10) : ''), [c, setC] = useState(cur?.c != null ? String(cur.c / 10) : '');
  const [err, setErr] = useState('');
  const sorted = [...S.measures].sort((a, b) => (a.day < b.day ? -1 : 1));
  const wp: Pt[] = sorted.filter(m => m.w != null).map(m => ({ day: m.day, v: m.w! }));
  const cp: Pt[] = sorted.filter(m => m.c != null).map(m => ({ day: m.day, v: m.c! }));
  const parse = (s: string): number | null => { const v = parseFloat(s.replace(',', '.')); return Number.isFinite(v) && v > 0 ? Math.round(v * 10) : null; };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const wv = parse(w), cv = parse(c);
    if (wv == null && cv == null) { setErr('Saisis au moins une valeur (poids ou tour de taille).'); return; }
    if ((w.trim() && wv == null) || (c.trim() && cv == null)) { setErr('Valeur invalide.'); return; }
    setErr(''); saveMeasure(wv, cv);
  };
  return (
    <div id="giftpage">
      <div id="gifthead">
        <h1>⚖️ Suivi poids &amp; tour de taille</h1>
        <button className="btn" id="gHome" onClick={() => setView('main')}>🏠 Page principale</button>
      </div>
      <section className="bodycard" id="bform">
        <div className="qsh"><div className="qst">Saisie de la semaine</div><div className="qcount">{cur ? `déjà saisie le ${dlabel(cur.day)} · modifiable` : open ? 'à saisir' : ''}</div></div>
        {!open ? <div className="qnone">La première saisie aura lieu le 1ᵉʳ janvier 2027. Reviens ce jour-là !</div> : (
          <form autoComplete="off" onSubmit={submit}>
            <div className="brow">
              <label>Poids<input className="mc" id="bw" inputMode="decimal" placeholder="ex. 78,4" value={w} onChange={e => setW(e.target.value)} /><span>kg</span></label>
              <label>Tour de taille<input className="mc" id="bc" inputMode="decimal" placeholder="ex. 92" value={c} onChange={e => setC(e.target.value)} /><span>cm</span></label>
              <button className="btn gold" id="bsave" type="submit">{cur ? 'Modifier' : 'Enregistrer'}</button>
            </div>
            <div className="qreset" style={{ color: err ? '#ff8a8a' : '#aaa' }}>{err || 'Une saisie par semaine (du lundi au dimanche) : enregistrer à nouveau dans la même semaine remplace la valeur.'}</div>
          </form>
        )}
      </section>
      <section className="bodycard">
        <div className="qsh"><div className="qst">📉 Poids</div></div>
        {wp.length ? <><Chart pts={wp} unit="kg" color="#6fb4ff" id="wchart" /><Stats pts={wp} unit="kg" /></> : <div className="qnone">Aucune mesure de poids pour l’instant.</div>}
      </section>
      <section className="bodycard">
        <div className="qsh"><div className="qst">📏 Tour de taille</div></div>
        {cp.length ? <><Chart pts={cp} unit="cm" color="#b88aff" id="cchart" /><Stats pts={cp} unit="cm" /></> : <div className="qnone">Aucune mesure de tour de taille pour l’instant.</div>}
      </section>
      {sorted.length > 0 && (
        <section className="bodycard">
          <div className="qsh"><div className="qst">🗓 Historique des saisies</div></div>
          <div className="hist2">
            {[...sorted].reverse().map(m => (
              <div key={m.id} className="hit"><span className="hd">{dlabel(m.day, true)}</span>
                <span className="ht">{m.w != null ? fmt(m.w, 'kg') : '—'} · {m.c != null ? fmt(m.c, 'cm') : '—'}</span>
                <button className="btn mini" title="Supprimer cette saisie" aria-label="Supprimer cette saisie" onClick={() => { if (window.confirm('Supprimer cette saisie ?')) removeMeasure(m.id); }}>✕</button></div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
