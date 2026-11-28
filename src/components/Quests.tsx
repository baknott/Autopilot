import { useEffect, useState, type MouseEvent as RMouseEvent } from 'react';
import { toggleQuest } from '../actions';
import { fmtLeft, isPeriod, keyOf, nextReset, PER, PERIODS, prevKeyOf } from '../lib/periods';
import { kc } from '../lib/state';
import type { Quest } from '../types';
import { getState, useAppState } from '../store';
import { openModal, tip, toRect } from '../ui';
import { Block, Coin, RewardLine } from './Icons';

/** Force un nouveau rendu régulièrement et au retour sur l'onglet : les quêtes se réinitialisent seules. */
export function useTick(ms: number): void {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set(n => n + 1);
    const i = setInterval(f, ms);
    const vis = () => { if (!document.hidden) f(); };
    document.addEventListener('visibilitychange', vis); window.addEventListener('focus', f);
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', vis); window.removeEventListener('focus', f); };
  }, [ms]);
}

const isDoneQ = (q: Quest, now: Date) => q.last === keyOf(q.period, now);
const streakOf = (q: Quest, now: Date) => (q.last === keyOf(q.period, now) || q.last === prevKeyOf(q.period, now) ? q.streak : 0);

function questTip(q: Quest) {
  const now = new Date(), dn = isDoneQ(q, now), P = PER[q.period], st = streakOf(q, now);
  return (
    <>
      <div className={'tt ' + (dn ? 'done' : '')}>{q.title}</div>
      {q.desc && <div className="td">{q.desc}</div>}
      <div className={'ts ' + (dn ? 'done' : 'todo')}>{dn ? '✔ Faite pour cette période' : 'À faire'}</div>
      <RewardLine text={(dn ? 'Gagné : +' : 'Récompense : +') + P.c + ' ' + kc(P.c)} />
      <div className="ts sub">{P.s + ' · se réinitialise ' + P.r}</div>
      {st > 0 && <div className="ts done">{'🔥 Série : ' + st + ' ' + P.u[st > 1 ? 1 : 0]}</div>}
      {q.total > 0 && <div className="ts todo">{'Réalisée ' + q.total + ' fois au total'}</div>}
    </>
  );
}

export function Quests() {
  const S = useAppState();
  useTick(15000);
  const now = new Date();

  const onMove = (e: RMouseEvent) => {
    const r = (e.target as HTMLElement).closest<HTMLElement>('.qrow');
    if (!r || (e.target as HTMLElement).closest('.qedit')) { tip.hide(); return; }
    const id = r.dataset.id!;
    tip.at('q:' + id, () => { const q = getState().quests.find(x => x.id === id); return q ? questTip(q) : null; }, e);
  };
  return (
    <aside id="quests" onMouseMove={onMove} onMouseLeave={() => tip.hide()}>
      <div className="qhead">Quêtes</div>
      {PERIODS.map(per => {
        const list = S.quests.filter(q => q.period === per && isPeriod(q.period));
        const nd = list.filter(q => isDoneQ(q, now)).length, P = PER[per];
        return (
          <div className="qsec" key={per}>
            <div className="qsh">
              <div className="qst">{P.n}</div>
              <div className="qcount">{list.length ? `${nd}/${list.length}` : ''}</div>
              <button className="btn qadd" title={'Ajouter une quête ' + P.s.toLowerCase()} onClick={() => openModal({ kind: 'quest', period: per })}>+</button>
            </div>
            <div className="qreset" data-per={per}>{'Réinitialisation dans ' + fmtLeft(nextReset(per, now).getTime() - now.getTime())}</div>
            {!list.length && <div className="qnone">Aucune quête.</div>}
            {list.map(q => {
              const dn = isDoneQ(q, now), st = streakOf(q, now);
              return (
                <div key={q.id} data-id={q.id} className={'qrow' + (dn ? ' done' : '')} onClick={e => toggleQuest(q.id, toRect(e.currentTarget.getBoundingClientRect()))}>
                  <Block icon={q.icon} small done={dn}>{dn && <div className="chk">✔</div>}</Block>
                  <div className="qtx">
                    <div className="qt">{q.title}</div>
                    {st > 1 && <div className="qs">{'🔥 ' + st + ' ' + P.u[1] + ' de suite'}</div>}
                  </div>
                  <div className="rw" title={dn ? 'Récompense obtenue' : 'Récompense : +' + P.c + ' ' + kc(P.c)}>
                    {dn ? '✔ ' + P.c : '+' + P.c}<Coin size={20} />
                  </div>
                  <button className="qedit" title="Modifier" onClick={e => { e.stopPropagation(); openModal({ kind: 'quest', id: q.id }); }}>✎</button>
                </div>
              );
            })}
          </div>
        );
      })}
    </aside>
  );
}
