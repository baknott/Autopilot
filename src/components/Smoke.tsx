import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { addCount, checkRewards, type CounterKey } from '../actions';
import { dayTotals, monthLabel, shiftMonth } from '../lib/earnings';
import { BONUS, smokeInfo, STREAK } from '../lib/smoke';
import { keyOf } from '../lib/periods';
import { useAppState } from '../store';
import { useTick } from './Quests';

const VW = 760, VH = 220, ML = 36, MR = 14, MT = 14, MB = 28;

function Chart({ totals, ym, upTo, id, label: unitLabel }: { totals: Map<string, number>; ym: string; upTo: number; id: string; label: string }) {
  const [hov, setHov] = useState<number | null>(null);
  const box = useRef<SVGSVGElement>(null);
  const [y, m] = ym.split('-').map(Number), dim = new Date(y, m, 0).getDate();
  const pts = Array.from({ length: Math.min(dim, upTo) }, (_, i) => ({ day: i + 1, c: totals.get(`${ym}-${String(i + 1).padStart(2, '0')}`) || 0 }));
  const ymax = Math.max(5, Math.ceil(Math.max(...pts.map(p => p.c), 0) / 5) * 5);
  const X = (d: number) => ML + (d - 1) / Math.max(1, dim - 1) * (VW - ML - MR);
  const Y = (c: number) => MT + (1 - c / ymax) * (VH - MT - MB);
  const path = pts.map((p, i) => (i ? 'L' : 'M') + X(p.day).toFixed(1) + ' ' + Y(p.c).toFixed(1)).join(' ');
  const move = (e: RPointerEvent<SVGSVGElement>) => {
    const r = box.current!.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * VW, yy = (e.clientY - r.top) / r.height * VH;
    let best: number | null = null, bd = 28;
    pts.forEach(p => { const d = Math.hypot(X(p.day) - x, Y(p.c) - yy); if (d < bd) { bd = d; best = p.day; } });
    setHov(best);
  };
  const h = pts.find(p => p.day === hov);
  const label = (d: number) => { const s = new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); return s.charAt(0).toUpperCase() + s.slice(1); };
  const col = (c: number) => (c === 0 ? '#5fe05f' : c <= 5 ? '#ffd23f' : '#ff5a5a');
  const ticks: number[] = []; for (let v = 0; v <= ymax; v += ymax > 20 ? 10 : 5) ticks.push(v);
  return (
    <div className="chartwrap">
      <svg ref={box} id={id + '-chart'} className="chart" viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label={unitLabel + 's par jour'} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHov(null)}>
        {ticks.map(v => <g key={v}><line x1={ML} x2={VW - MR} y1={Y(v)} y2={Y(v)} stroke="#555" /><text x={ML - 6} y={Y(v) + 4} textAnchor="end" className="ct">{v}</text></g>)}
        {Array.from({ length: dim }, (_, i) => i + 1).map(d => <text key={d} x={X(d)} y={VH - 10} textAnchor="middle" className="ct">{d}</text>)}
        {pts.length > 1 && <path d={path} fill="none" stroke="#d8d8d8" strokeWidth={3} strokeLinejoin="round" />}
        {pts.map(p => <rect key={p.day} className="spt" x={X(p.day) - (hov === p.day ? 7 : 5)} y={Y(p.c) - (hov === p.day ? 7 : 5)} width={hov === p.day ? 14 : 10} height={hov === p.day ? 14 : 10} fill={col(p.c)} stroke="#000" strokeWidth={2} />)}
      </svg>
      {h && <div className="ctip" style={{ left: `${X(h.day) / VW * 100}%`, top: `${Y(h.c) / VH * 100}%` }}><b>{label(h.day)}</b><br /><span className="v">{h.c} {unitLabel}{h.c > 1 ? 's' : ''}</span></div>}
    </div>
  );
}

export interface CounterCfg { key: CounterKey; id: string; pre: string; emoji: string; title: string; unit: string; units: string; none: string; chartLabel: string; freeLabel: string }
export const SMOKE_CFG: CounterCfg = { key: 'smokes', id: 'smoke', pre: 'smoke', emoji: '🚭', title: 'Cigarettes du jour', unit: 'clope', units: 'clopes', none: 'sans cigarette', chartLabel: 'cigarette', freeLabel: 'Jours sans clope' };
export const MALICE_CFG: CounterCfg = { key: 'malices', id: 'malice', pre: 'malice', emoji: '😇', title: 'Malices du jour', unit: 'malice', units: 'malices', none: 'sans malice', chartLabel: 'malice', freeLabel: 'Jours sans malice' };

export function Counter({ cfg }: { cfg: CounterCfg }) {
  const S = useAppState();
  useTick(15000);
  const now = new Date(), today = keyOf('daily', now), curYM = today.slice(0, 7);
  const totals = dayTotals(S[cfg.key]), x = totals.get(today) || 0;
  const info = smokeInfo(S[cfg.key], today, cfg.pre);
  // attribution automatique des Kekocoins (au chargement, à minuit, après synchro)
  useEffect(() => { if (info.rewards.length) checkRewards(cfg.key); }, [info.rewards.length, S.ledger.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const [sel, setSel] = useState(curYM);
  const first = info.start ? info.start.slice(0, 7) : curYM;
  const ym = sel > curYM ? curYM : sel < first ? first : sel;
  const months: string[] = []; for (let m = curYM; m >= first && months.length < 600; m = shiftMonth(m, -1)) months.push(m);
  const [yy, mm] = ym.split('-').map(Number), dim = new Date(yy, mm, 0).getDate();
  const upTo = ym === curYM ? Number(today.slice(8)) : dim;
  const startDay = info.start && info.start.startsWith(ym) ? Number(info.start.slice(8)) : 1;
  const days = Array.from({ length: Math.max(0, Math.min(dim, upTo) - startDay + 1) }, (_, i) => totals.get(`${ym}-${String(startDay + i).padStart(2, '0')}`) || 0);
  const total = days.reduce((a, b) => a + b, 0), free = days.filter(c => c === 0).length;
  const avg = days.length ? total / days.length : 0;
  const dayName = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <section id={cfg.id} className="ctr">
      <div className="qsh"><div className="qst">{cfg.emoji} {cfg.title}</div><div className="qcount">{dayName}</div></div>
      {!info.start ? (
        <div id="mtoday"><div className="qnone">Le suivi démarre dès aujourd’hui : {STREAK} jours révolus {cfg.none} = {BONUS} Kekocoins.</div>
          <button className="btn gold" id={cfg.id + '-start'} onClick={() => addCount(cfg.key, 0, true)}>Commencer le suivi</button></div>
      ) : (<>
        <div id="mtoday">
          <div id="mnum" className={x === 0 ? 'green' : x <= 5 ? 'yellow' : 'red'} aria-live="polite"><span className="cnum">{x}</span> <span className="unit">{x > 1 ? cfg.units : cfg.unit}</span></div>
          <div id="mbtns">
            <button className="btn gold" onClick={() => addCount(cfg.key, 1)}>+1</button>
            <button className="btn mini" title="Retirer 1" disabled={x < 1} onClick={() => addCount(cfg.key, -1)}>−1</button>
          </div>
        </div>
        <div id="mmsg" className={info.streak > 0 && x === 0 ? 'green' : ''}>
          {x > 0 ? 'La série repart demain : tiens bon.' : `🔥 Série en cours : ${info.streak} jour${info.streak > 1 ? 's' : ''} — plus que ${info.toNext} jour${info.toNext > 1 ? 's' : ''} avant +${BONUS} Kekocoins.`}
        </div>
        <div className="qsh" style={{ marginTop: 14 }}>
          <div className="qst">📉 Stats du mois</div>
          <div id="mnav">
            <button className="btn mini" aria-label="Mois précédent" disabled={ym <= first} onClick={() => setSel(shiftMonth(ym, -1))}>◀</button>
            <select className="mc" aria-label="Historique des mois" value={ym} onChange={e => setSel(e.target.value)}>{months.map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}</select>
            <button className="btn mini" aria-label="Mois suivant" disabled={ym >= curYM} onClick={() => setSel(shiftMonth(ym, 1))}>▶</button>
          </div>
        </div>
        <Chart totals={totals} ym={ym} upTo={upTo} id={cfg.id} label={cfg.chartLabel} />
        <div id="mstats">
          <div className="mst"><div className="ml">Moyenne / jour</div><div className="mv k-avg">{avg.toFixed(1).replace('.', ',')}</div></div>
          <div className="mst blue"><div className="ml">Total du mois</div><div className="mv k-tot">{total}</div></div>
          <div className="mst gold"><div className="ml">{cfg.freeLabel}</div><div className="mv k-free">{free}</div><div className="msub">sur {days.length}</div></div>
          <div className="mst violet"><div className="ml">Record de série</div><div className="mv k-best">{info.best} j</div><div className="msub">en cours : {info.streak} j</div></div>
        </div>
      </>)}
    </section>
  );
}
