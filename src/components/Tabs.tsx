import type { DragEvent, MouseEvent as RMouseEvent } from 'react';
import { detachToNewTab, moveNode, setActive } from '../actions';
import { getState, useAppState } from '../store';
import { dnd, dragUI, endDrag, openModal, tip, useDragUI } from '../ui';
import { IconView } from './Icons';
import { nodeTip, validTarget } from './TreeView';

const tabEl = (e: { target: EventTarget | null }) => (e.target as HTMLElement).closest<HTMLElement>('.tab');

export function Tabs() {
  const S = useAppState();
  const { over } = useDragUI();

  const onMove = (e: RMouseEvent) => {
    const t = tabEl(e);
    if (!t || dnd.cur) { tip.hide(); return; }
    if (t.dataset.plus) {
      tip.at('plus', () => <><div className="tt">Nouvelle branche</div><div className="td">Crée un nouvel arbre de succès.</div></>, e);
    } else {
      const id = t.dataset.id!;
      tip.at('t:' + id, () => { const s = getState(), n = s.nodes[id]; return n ? nodeTip(s, n) : null; }, e);
    }
  };
  const onDragOver = (e: DragEvent) => {
    if (!dnd.cur) return;
    const t = tabEl(e); if (!t) return;
    if (!t.dataset.plus && !validTarget(t.dataset.id!)) return;
    e.preventDefault();
    const k = t.dataset.plus ? 'plus' : t.dataset.id!;
    if (dragUI.get().over !== k) dragUI.set(d => ({ ...d, over: k }));
  };
  const onDragLeave = (e: DragEvent) => {
    const t = tabEl(e);
    if (t && !t.contains(e.relatedTarget as Node | null)) dragUI.set(d => ({ ...d, over: null }));
  };
  const onDrop = (e: DragEvent) => {
    const d = dnd.cur; if (!d) return;
    const t = tabEl(e); if (!t) return;
    e.preventDefault();
    endDrag();
    if (t.dataset.plus) {
      if (d.kind === 'new') openModal({ kind: 'node', mode: 'new' }); else detachToNewTab(d.id);
    } else {
      const rid = t.dataset.id!;
      if (d.kind === 'new') openModal({ kind: 'node', mode: 'new', target: rid, zone: 'child' }); else moveNode(d.id, rid, 'child');
    }
  };
  return (
    <div id="tabs" onMouseMove={onMove} onMouseLeave={() => tip.hide()} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      {S.roots.map(id => (
        <div key={id} data-id={id} className={'tab' + (id === S.active ? ' active' : '') + (over === id ? ' over' : '')} onClick={() => setActive(id)}>
          <div className="ico"><IconView icon={S.nodes[id].icon} /></div>
        </div>
      ))}
      <div className={'tab plus' + (over === 'plus' ? ' over' : '')} data-plus="1" onClick={() => openModal({ kind: 'node', mode: 'new' })}>+</div>
    </div>
  );
}
