import type { AppState, Frame, Icon, ThemeKey, TreeNode, Zone } from '../types';
import { uid } from './util';

export const NODE = 56, HGAP = 112, VGAP = 80, PAD = 44;

export function rootOf(S: AppState, id: string): string {
  let n = S.nodes[id];
  while (n.parent) n = S.nodes[n.parent];
  return n.id;
}
export function isDesc(S: AppState, anc: string, id: string): boolean {
  let n: TreeNode | null = S.nodes[id];
  while (n) { if (n.id === anc) return true; n = n.parent ? S.nodes[n.parent] : null; }
  return false;
}
/** [réalisés, total] : la racine d'un arbre (simple titre, ni à valider ni récompensée) n'est pas comptée. */
export function count(S: AppState, id: string, withRoot = false): [number, number] {
  let d = 0, t = 0;
  (function r(i: string) { const n = S.nodes[i]; if (n.parent || withRoot) { t++; if (n.status === 'done') d++; } n.children.forEach(r); })(id);
  return [d, t];
}
export function detach(S: AppState, id: string): void {
  const n = S.nodes[id];
  const l = n.parent ? S.nodes[n.parent].children : S.roots;
  const i = l.indexOf(id);
  if (i >= 0) l.splice(i, 1);
  n.parent = null;
}
export function attach(S: AppState, id: string, tid: string, zone: Zone): void {
  const n = S.nodes[id], t = S.nodes[tid];
  if (zone === 'child' || !t.parent) { n.parent = tid; t.children.push(id); }
  else {
    const p = S.nodes[t.parent], i = p.children.indexOf(tid);
    p.children.splice(zone === 'before' ? i : i + 1, 0, id);
    n.parent = p.id;
  }
}
export function removeNode(S: AppState, id: string): void {
  const ids: string[] = [];
  (function r(i: string) { ids.push(i); S.nodes[i].children.forEach(r); })(id);
  detach(S, id);
  ids.forEach(i => { delete S.nodes[i]; });
  if (!S.active || !S.nodes[S.active]) S.active = S.roots[0] || null;
}
/** Un succès est verrouillé tant que son parent n'est pas réalisé ; la racine de l'arbre, elle, n'a pas à l'être. */
export const isLocked = (S: AppState, n: TreeNode): boolean => { const p = n.parent ? S.nodes[n.parent] : null; return !!p && !!p.parent && p.status !== 'done'; };

export function addNode(S: AppState, title: string, desc: string, icon: Icon, frame: Frame, parent: string | null, bg: ThemeKey = 'stone'): string {
  const id = uid();
  S.nodes[id] = { id, title, desc, icon, frame, status: 'todo', doneAt: null, parent: parent || null, children: [], bg, paid: 0, reward: parent ? ({ task: 2, goal: 5, challenge: 10 } as const)[frame] : 0 };
  if (parent) S.nodes[parent].children.push(id); else S.roots.push(id);
  return id;
}

export interface Pos { d: number; y: number }
export function layout(S: AppState, rootId: string): { pos: Record<string, Pos>; w: number; h: number } {
  const pos: Record<string, Pos> = {};
  let leaf = 0, maxD = 0;
  (function rec(id: string, d: number) {
    const n = S.nodes[id]; maxD = Math.max(maxD, d);
    if (!n.children.length) { pos[id] = { d, y: leaf++ }; return; }
    n.children.forEach(c => rec(c, d + 1));
    pos[id] = { d, y: (pos[n.children[0]].y + pos[n.children[n.children.length - 1]].y) / 2 };
  })(rootId, 0);
  return { pos, w: PAD * 2 + maxD * HGAP + NODE, h: PAD * 2 + Math.max(leaf - 1, 0) * VGAP + NODE };
}
export const NX = (p: Pos): number => PAD + p.d * HGAP;
export const NY = (p: Pos): number => PAD + p.y * VGAP;
