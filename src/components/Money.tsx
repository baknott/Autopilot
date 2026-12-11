import { useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { addEarning } from '../actions';
import { dayTotals, fmtAmount, fmtEUR, GOAL, goalColor, monthLabel, monthStats, shiftMonth, CHARGES, type MonthStats } from '../lib/earnings';
import { keyOf } from '../lib/periods';
import { useAppState } from '../store';
import { useTick } from './Quests';

const VW = 760, VH = 250, ML = 46, MR = 14, MT = 14, MB = 28; // zone de dessin du graphique (unités du viewBox)
const COLORS = { red: '#ff5a5a', yellow: '#ffd23f', green: '#5fe05f' };

/** Courbe des gains par jour (jours chômés ignorés) ; survole un point pour voir le montant exact. */
function Chart({ st, ym }: { st: MonthStats; ym: string }) {
  const [hov, setHov] = useState<number | null>(null);
  const box = useRef<SVGSVGElement>(null);
  const max = Math.max(GOAL, ...st.days.map(d => d.c));
  const ymax = Math.ceil(max * 1.1 / 2500) * 2500;
  const X = (day: number) => ML + (day - 1) / Math.max(1, st.daysInMonth - 1) * (VW - ML - MR);
  const Y = (c: number) => MT + (1 - c / ymax) * (VH - MT - MB);
  const ticks: number[] = []; for (let v = 0; v <= ymax; v += 2500) ticks.push(v);
  const path = st.days.map((d, i) => (i ? 'L' : 'M') + X(d.day).toFixed(1) + ' ' + Y(d.c).toFixed(1)).join(' ');
  const [, mo] = ym.split('-').map(Number), yr = Number(ym.slice(0, 4));
  const dateLabel = (day: number) => { const s = new Date(yr, mo - 1, day).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); return s.charAt(0).toUpperCase() + s.slice(1); };

  const move = (e: RPointerEvent<SVGSVGElement>) => {
    const r = box.current!.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * VW, y = (e.clientY - r.top) / r.height * VH;
    let best: number | null = null, bd = 28; // rayon de capture (unités du viewBox)
    st.days.forEach(d => { const dist = Math.hypot(X(d.day) - x, Y(d.c) - y); if (dist < bd) { bd = dist; best = d.day; } });
    setHov(best);
  };
  const h = hov != null ? st.days.find(d => d.day === hov) : undefined;
  return (
    <div className="chartwrap">
      <svg ref={box} id="chart" className="chart" viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label="Gains par jour" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHov(null)}>
        {ticks.map(v => (
          <g key={v}>
            <line x1={ML} x2={VW - MR} y1={Y(v)} y2={Y(v)} stroke={v === GOAL ? '#5fe05f' : '#555'} strokeWidth={v === GOAL ? 2 : 1} strokeDasharray={v === GOAL ? '8 5' : undefined} />
            <text x={ML - 6} y={Y(v) + 4} textAnchor="end" className="ct">{v / 100}€</text>
          </g>
        ))}
        {Array.from({ length: st.daysInMonth }, (_, i) => i + 1).map(d => (
          <text key={d} x={X(d)} y={VH - 10} textAnchor="middle" className="ct">{d}</text>
        ))}
        {st.days.length > 1 && <path d={path} fill="none" stroke="#d8d8d8" strokeWidth={3} strokeLinejoin="round" />}
        {st.days.map(d => (
          <rect key={d.day} className="cpt" x={X(d.day) - (hov === d.day ? 7 : 5)} y={Y(d.c) - (hov === d.day ? 7 : 5)} width={hov === d.day ? 14 : 10} height={hov === d.day ? 14 : 10}
            fill={COLORS[goalColor(d.c)]} stroke="#000" strokeWidth={2} data-day={d.day} data-amount={d.c} />
        ))}
      </svg>
      {h && (
        <div className="ctip" style={{ left: `${X(h.day) / VW * 100}%`, top: `${Y(h.c) / VH * 100}%` }}>
          <b>{dateLabel(h.day)}</b><br /><span className={'v ' + goalColor(h.c)}>{fmtEUR(h.c)}</span>
        </div>
      )}
    </div>
  );
}

export function Money() {
  const S = useAppState();
  useTick(15000); // à minuit, le compteur repart de 0
  const now = new Date(), today = keyOf('daily', now), curYM = today.slice(0, 7);
  const totals = dayTotals(S.earnings);
  const x = totals.get(today) || 0, col = goalColor(x);

  const [sel, setSel] = useState(curYM);
  const first = [...totals.keys()].filter(k => (totals.get(k) || 0) > 0).sort()[0]?.slice(0, 7) ?? curYM;
  const ym = sel > curYM ? curYM : sel;
  const months: string[] = []; for (let m = curYM; m >= first && months.length < 600; m = shiftMonth(m, -1)) months.push(m);
  const st = monthStats(totals, ym);
  const dayName = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <section id="money">
      <div className="qsh"><div className="qst">💶 Gains du jour</div><div className="qcount">{dayName}</div></div>
      <div id="mtoday">
        <div id="mnum" className={col} aria-live="polite">{fmtAmount(x)}/{GOAL / 100} €</div>
        <div id="mbtns">
          <button className="btn gold" onClick={() => addEarning(100)}>+1 €</button>
          <button className="btn gold" onClick={() => addEarning(10)}>+0,10 €</button>
          <button className="btn mini" title="Retirer 1 €" disabled={x < 1} onClick={() => addEarning(-100)}>−1 €</button>
          <button className="btn mini" title="Retirer 0,10 €" disabled={x < 1} onClick={() => addEarning(-10)}>−0,10 €</button>
        </div>
      </div>
      <div id="mbar"><div className={col} style={{ width: Math.min(100, x / GOAL * 100) + '%' }} /></div>
      <div id="mmsg" className={col}>
        {x >= GOAL ? `🎉 Objectif atteint${x > GOAL ? ` : +${fmtEUR(x - GOAL)} au-dessus de ${GOAL / 100} €` : ''} !` : `Encore ${fmtEUR(GOAL - x)} pour atteindre l’objectif.`}
      </div>

      <div className="qsh" style={{ marginTop: 14 }}>
        <div className="qst">📈 Stats du mois</div>
        <div id="mnav">
          <button className="btn mini" aria-label="Mois précédent" disabled={ym <= first} onClick={() => setSel(shiftMonth(ym, -1))}>◀</button>
          <select className="mc" aria-label="Historique des mois" value={ym} onChange={e => setSel(e.target.value)}>
            {months.map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
          <button className="btn mini" aria-label="Mois suivant" disabled={ym >= curYM} onClick={() => setSel(shiftMonth(ym, 1))}>▶</button>
        </div>
      </div>
      {st.worked ? <Chart st={st} ym={ym} /> : <div className="qnone">Aucun gain enregistré pour {monthLabel(ym).toLowerCase()}.</div>}
      <div id="mstats">
        <div className="mst"><div className="ml">Moyenne gain / jour</div><div className="mv" id="s-avg">{fmtEUR(st.avg)}</div><div className="msub">{st.worked} jour{st.worked > 1 ? 's' : ''} travaillé{st.worked > 1 ? 's' : ''}</div></div>
        <div className="mst gold"><div className="ml">Top gain du mois</div><div className="mv" id="s-top">{st.top ? fmtEUR(st.top.c) : '—'}</div><div className="msub">{st.top ? `le ${st.top.day} ${monthLabel(ym).split(' ')[0].toLowerCase()}` : ''}</div></div>
        <div className="mst blue"><div className="ml">Gain total brut</div><div className="mv" id="s-gross">{fmtEUR(st.total)}</div></div>
        <div className="mst violet"><div className="ml">Gain total net</div><div className="mv" id="s-net">{fmtEUR(st.net)}</div><div className="msub">après {Math.round(CHARGES * 100)} % de charges</div></div>
      </div>
    </section>
  );
}
