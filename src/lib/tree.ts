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
  cleanLinks(S);
  if (!S.active || !S.nodes[S.active]) S.active = S.roots[0] || null;
}
/** Prérequis d'un succès : son parent (sauf la racine) et ses liaisons. */
export function prereqs(S: Pick<AppState, 'nodes'>, n: TreeNode): TreeNode[] {
  const out: TreeNode[] = [];
  const p = n.parent ? S.nodes[n.parent] : null;
  if (p && p.parent) out.push(p);
  (n.needs || []).forEach(i => { const x = S.nodes[i]; if (x && !out.includes(x)) out.push(x); });
  return out;
}
/** Verrouillé tant que tous ses prérequis (parent + liaisons) ne sont pas réalisés. */
export const isLocked = (S: AppState, n: TreeNode): boolean => prereqs(S, n).some(p => p.status !== 'done');

/** `to` est-il atteignable depuis `from` en suivant enfants et liaisons (donc lier `from` ← `to` créerait une boucle) ? */
export function reaches(S: Pick<AppState, 'nodes'>, from: string, to: string): boolean {
  const seen = new Set<string>(), st = [from];
  while (st.length) {
    const i = st.pop()!; if (i === to) return true; if (seen.has(i)) continue; seen.add(i);
    const n = S.nodes[i]; if (!n) continue;
    n.children.forEach(c => st.push(c));
    Object.values(S.nodes).forEach(m => { if (m.needs && m.needs.includes(i)) st.push(m.id); });
  }
  return false;
}
/** Raison pour laquelle `src` ne peut pas être prérequis de `target`, ou null si la liaison est possible. */
export function linkError(S: AppState, target: string, src: string): string | null {
  const t = S.nodes[target], s = S.nodes[src];
  if (!t || !s) return 'Succès introuvable.';
  if (!t.parent || !s.parent) return 'Le titre de l’arbre ne peut pas être lié.';
  if (target === src) return 'Un succès ne peut pas se lier à lui-même.';
  if (rootOf(S as AppState, target) !== rootOf(S as AppState, src)) return 'Les deux succès doivent être dans le même arbre.';
  if (t.parent === src || t.needs.includes(src)) return 'Ce succès est déjà un prérequis.';
  if (reaches(S, target, src)) return 'Impossible : ce succès vient après (boucle).';
  return null;
}
/** Retire les liaisons devenues invalides (succès supprimé, déplacé dans un autre arbre, boucle…). */
export function cleanLinks(S: Pick<AppState, 'nodes' | 'roots'>): void {
  const all = Object.values(S.nodes), want = new Map<string, string[]>();
  all.forEach(n => { want.set(n.id, n.needs || []); n.needs = []; });
  all.forEach(n => {
    (want.get(n.id) || []).forEach(i => {
      const x = S.nodes[i]; if (!x || i === n.id || !x.parent || !n.parent || n.parent === i || n.needs.includes(i)) return;
      if (rootOf(S as AppState, i) !== rootOf(S as AppState, n.id)) return;
      if (reaches(S, n.id, i)) return;
      n.needs.push(i);
    });
  });
}

export function addNode(S: AppState, title: string, desc: string, icon: Icon, frame: Frame, parent: string | null, bg: ThemeKey = 'stone'): string {
  const id = uid();
  S.nodes[id] = { id, title, desc, icon, frame, status: 'todo', doneAt: null, parent: parent || null, children: [], bg, paid: 0, needs: [], reward: parent ? ({ task: 2, goal: 5, challenge: 10 } as const)[frame] : 0 };
  if (parent) S.nodes[parent].children.push(id); else S.roots.push(id);
  return id;
}

export interface Pos { d: number; y: number }
export function layout(S: AppState, rootId: string): { pos: Record<string, Pos>; w: number; h: number } {
  const pos: Record<string, Pos> = {};
  // colonne d'un succès = après tous ses prérequis (parent et liaisons)
  const dep: Record<string, number> = {};
  const depth = (id: string): number => {
    if (dep[id] != null) return dep[id];
    const n = S.nodes[id]; dep[id] = 0; // garde-fou contre une boucle
    const ps = [n.parent, ...(n.needs || [])].filter((x): x is string => !!x && !!S.nodes[x]);
    return (dep[id] = ps.length ? 1 + Math.max(...ps.map(depth)) : 0);
  };
  let leaf = 0, maxD = 0;
  (function rec(id: string) {
    const n = S.nodes[id], d = depth(id); maxD = Math.max(maxD, d);
    if (!n.children.length) { pos[id] = { d, y: leaf++ }; return; }
    n.children.forEach(rec);
    pos[id] = { d, y: (pos[n.children[0]].y + pos[n.children[n.children.length - 1]].y) / 2 };
  })(rootId);
  return { pos, w: PAD * 2 + maxD * HGAP + NODE, h: PAD * 2 + Math.max(leaf - 1, 0) * VGAP + NODE };
}
export const NX = (p: Pos): number => PAD + p.d * HGAP;
export const NY = (p: Pos): number => PAD + p.y * VGAP;
