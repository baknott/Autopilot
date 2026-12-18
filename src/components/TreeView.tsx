import { useEffect, useRef, type DragEvent, type MouseEvent as RMouseEvent, type PointerEvent as RPointerEvent } from 'react';
import type { AppState, TreeNode, Zone } from '../types';
import { addLink, loadSample, moveNode } from '../actions';
import { bgStyle } from '../lib/sprites';
import { kc, nodeReward } from '../lib/state';
import { count, isDesc, isLocked, layout, prereqs, NODE, NX, NY, HGAP, type Pos } from '../lib/tree';
import { getState, useAppState } from '../store';
import { closePop, dnd, dragUI, endDrag, linkMode, openModal, setPop, tip, toRect, useDragUI } from '../ui';
import { IconView, RewardLine } from './Icons';

const COLS = ['#6e6e6e', '#e6e6e6', '#f0b030'];
interface Seg { x: number; y: number; w: number; h: number; pr: number }

export function nodeTip(S: AppState, n: TreeNode) {
  const st = n.status === 'done' ? '✔ Réalisé' + (n.doneAt ? ' le ' + new Date(n.doneAt).toLocaleDateString('fr-FR') : '')
    : n.status === 'fail' ? '✖ Abandonné'
    : (isLocked(S, n) ? '🔒 À réaliser après : ' + prereqs(S, n).filter(p => p.status !== 'done').map(p => '« ' + p.title + ' »').join(', ') : 'À réaliser');
  const [d, t] = count(S, n.id);
  if (!n.parent) return (
    <>
      <div className="tt">{n.title}</div>
      {n.desc && <div className="td">{n.desc}</div>}
      {t > 0 && <div className="ts sub">{`Succès : ${d}/${t}`}</div>}
    </>
  );
  return (
    <>
      <div className={'tt ' + n.status}>{n.title}</div>
      {n.desc && <div className="td">{n.desc}</div>}
      <div className={'ts ' + n.status}>{st}</div>
      {n.status === 'done' && <RewardLine text={'Gagné : +' + n.paid + ' ' + kc(n.paid)} />}
      {n.status === 'todo' && <RewardLine text={'Récompense : +' + nodeReward(n) + ' ' + kc(nodeReward(n))} />}
      {t > 1 && <div className="ts sub">{`Sous-succès : ${d - (n.status === 'done' ? 1 : 0)}/${t - 1}`}</div>}
    </>
  );
}

const nodeEl = (e: { target: EventTarget | null }) => (e.target as HTMLElement).closest<HTMLElement>('.node');
export const validTarget = (tid: string): boolean => {
  const d = dnd.cur, S = getState();
  return !!d && !!S.nodes[tid] && (d.kind === 'new' || (d.id !== tid && !isDesc(S, d.id, tid)));
};

export function TreeView() {
  const S = useAppState();
  const { id: dragId } = useDragUI();
  const vp = useRef<HTMLDivElement>(null), ind = useRef<HTMLDivElement>(null);
  const pan = useRef<{ x: number; y: number; sl: number; st: number } | null>(null);
  const root = S.active ? S.nodes[S.active] : null;

  useEffect(() => {
    const mv = (e: PointerEvent) => { const p = pan.current, v = vp.current; if (!p || !v) return; v.scrollLeft = p.sl - (e.clientX - p.x); v.scrollTop = p.st - (e.clientY - p.y); };
    const up = () => { pan.current = null; vp.current?.classList.remove('panning'); };
    const de = () => { endDrag(); hideInd(); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); document.addEventListener('dragend', de);
    return () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); document.removeEventListener('dragend', de); };
  }, []);

  const hideInd = () => { if (ind.current) ind.current.style.display = 'none'; };
  const showInd = (nd: HTMLElement, zone: Zone) => {
    const i = ind.current; if (!i) return;
    const l = nd.offsetLeft, t = nd.offsetTop;
    i.className = zone === 'child' ? 'child' : 'bar'; i.style.display = 'block';
    if (zone === 'child') Object.assign(i.style, { left: l - 8 + 'px', top: t - 8 + 'px', width: NODE + 16 + 'px', height: NODE + 16 + 'px' });
    else Object.assign(i.style, { left: l - 8 + 'px', top: (zone === 'before' ? t - 14 : t + NODE + 8) + 'px', width: NODE + 16 + 'px', height: '6px' });
  };
  const zoneFor = (nd: HTMLElement, e: DragEvent): Zone => {
    const n = getState().nodes[nd.dataset.id!];
    if (!n || !n.parent) return 'child';
    const r = nd.getBoundingClientRect(), f = (e.clientY - r.top) / r.height;
    return f < .25 ? 'before' : f > .75 ? 'after' : 'child';
  };

  /* ----- panoramique ----- */
  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    const v = vp.current!, t = e.target as HTMLElement;
    if (e.button !== 0 || (t !== v && t.id !== 'world' && !t.classList.contains('ln'))) return;
    if (t === v && (e.nativeEvent.offsetX >= v.clientWidth || e.nativeEvent.offsetY >= v.clientHeight)) return;
    pan.current = { x: e.clientX, y: e.clientY, sl: v.scrollLeft, st: v.scrollTop };
    v.classList.add('panning');
  };

  /* ----- infobulle & clic ----- */
  const onMouseMove = (e: RMouseEvent) => {
    const nd = nodeEl(e);
    if (!nd || dnd.cur) { tip.hide(); return; }
    const id = nd.dataset.id!;
    tip.at('n:' + id, () => { const s = getState(), n = s.nodes[id]; return n ? nodeTip(s, n) : null; }, e);
  };
  const onClick = (e: RMouseEvent) => {
    const nd = nodeEl(e); if (!nd) return;
    const lm = linkMode.get();
    if (lm) { if (nd.dataset.id !== lm && addLink(lm, nd.dataset.id!)) linkMode.set(null); return; }
    setPop({ kind: 'node', id: nd.dataset.id!, rect: toRect(nd.getBoundingClientRect()) });
  };

  /* ----- glisser-déposer ----- */
  const onDragStart = (e: DragEvent) => {
    const nd = nodeEl(e); if (!nd) return;
    dnd.cur = { kind: 'move', id: nd.dataset.id! };
    e.dataTransfer.setData('text/plain', nd.dataset.id!); e.dataTransfer.effectAllowed = 'move';
    const id = nd.dataset.id!;
    setTimeout(() => { if (dnd.cur) dragUI.set(d => ({ ...d, id })); }, 0);
    tip.hide(); closePop();
  };
  const onDragOver = (e: DragEvent) => {
    if (!dnd.cur) return;
    const nd = nodeEl(e);
    if (!nd || !validTarget(nd.dataset.id!)) { hideInd(); return; }
    e.preventDefault(); e.dataTransfer.dropEffect = dnd.cur.kind === 'new' ? 'copy' : 'move';
    showInd(nd, zoneFor(nd, e));
  };
  const onDrop = (e: DragEvent) => {
    const d = dnd.cur; if (!d) return;
    const nd = nodeEl(e);
    if (!nd || !validTarget(nd.dataset.id!)) return;
    e.preventDefault();
    const zone = zoneFor(nd, e), tid = nd.dataset.id!;
    endDrag(); hideInd();
    if (d.kind === 'move') moveNode(d.id, tid, zone); else openModal({ kind: 'node', mode: 'new', target: tid, zone });
  };
  const autoScroll = (e: DragEvent) => { // défilement auto près des bords
    if (!dnd.cur) return;
    const v = vp.current!, r = v.getBoundingClientRect(), m = 44;
    if (e.clientX < r.left + m) v.scrollLeft -= 18; else if (e.clientX > r.right - m) v.scrollLeft += 18;
    if (e.clientY < r.top + m) v.scrollTop -= 18; else if (e.clientY > r.bottom - m) v.scrollTop += 18;
  };

  /* ----- rendu ----- */
  let content;
  let size: { width: number | string; height: number | string };
  if (!root) {
    size = { width: '100%', height: 300 };
    content = (
      <div className="empty">
        <div>Aucun succès pour l’instant.</div>
        <div className="row">
          <button className="btn gold" onClick={() => openModal({ kind: 'node', mode: 'new' })}>Créer mon premier succès</button>
          <button className="btn" onClick={loadSample}>Charger l’exemple</button>
        </div>
      </div>
    );
  } else {
    const { pos, w, h } = layout(S, root.id);
    size = { width: w, height: h };
    const segs: Seg[] = [];
    const push = (x: number, y: number, ww: number, hh: number, pr: number) => segs.push({ x, y, w: ww, h: hh, pr });
    Object.keys(pos).forEach(cid => {
      const c = S.nodes[cid], cp = pos[cid];
      [c.parent, ...(c.needs || [])].forEach((pid, k) => {
        const p = pid ? S.nodes[pid] : null, pp = pid ? pos[pid] : null; if (!p || !pp) return;
        const pr = c.status === 'done' ? 2 : (p.status === 'done' || !p.parent ? 1 : 0);
        const x1 = NX(pp) + NODE, py = NY(pp) + NODE / 2, cx = NX(cp), cy = NY(cp) + NODE / 2, xm = cx - (c.needs && c.needs.length ? 12 : (HGAP - NODE) / 2); // un succès « croisé » a son propre point de jonction
        push(x1 - 2, py - 2, Math.max(0, xm - x1) + 4, 4, pr);
        push(xm - 2, Math.min(py, cy) - 2, 4, Math.abs(cy - py) + 4, pr);
        push(xm - 2, cy - 2, cx - xm + 4, 4, pr);
        void k;
      });
    });
    content = (
      <>
        {segs.map((s, i) => <div key={'b' + i} className="ln" style={{ left: s.x - 2, top: s.y - 2, width: s.w + 4, height: s.h + 4, background: '#000' }} />)}
        {segs.slice().sort((a, b) => a.pr - b.pr).map((s, i) => <div key={'c' + i} className="ln" style={{ left: s.x, top: s.y, width: s.w, height: s.h, background: COLS[s.pr] }} />)}
        {Object.keys(pos).map(id => {
          const n = S.nodes[id], p = pos[id];
          return (
            <div key={id} data-id={id} draggable
              className={'node ' + n.frame + ' ' + n.status + (n.parent ? '' : ' rootn') + (isLocked(S, n) ? ' locked' : '') + (dragId === id ? ' dragging' : '')}
              style={{ left: NX(p), top: NY(p) }}>
              <div className="face"><div className="ico"><IconView icon={n.icon} /></div>{n.status === 'fail' && <div className="xmark">X</div>}</div>
            </div>
          );
        })}
        <div id="ind" ref={ind} />
      </>
    );
  }
  return (
    <div id="viewport" ref={vp} style={bgStyle(root ? root.bg : 'stone', .55)} onPointerDown={onPointerDown} onDragOver={autoScroll}>
      <div id="world" style={size} onMouseMove={onMouseMove} onMouseLeave={() => tip.hide()} onClick={onClick}
        onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop}>
        {content}
      </div>
    </div>
  );
}
