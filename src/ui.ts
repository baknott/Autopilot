import { useSyncExternalStore, type ReactNode } from 'react';
import type { Frame, Icon, Period, Rect, Zone } from './types';
import { createStore } from './lib/util';

/* ---------- fenêtre modale (éditeurs, boutique) & menu au clic ---------- */
export type ModalState =
  | null
  | { kind: 'node'; mode: 'new' | 'edit'; id?: string; target?: string; zone?: Zone }
  | { kind: 'quest'; id?: string; period?: Period }
  | { kind: 'shop' }
  | { kind: 'shopEdit'; id?: string }
  | { kind: 'history' }
  | { kind: 'recipes' }
  | { kind: 'recipe'; id?: string };
export type PopState = null | { kind: 'node' | 'todo' | 'idea'; id: string; rect: Rect };

export const ui = createStore<{ modal: ModalState; pop: PopState }>({ modal: null, pop: null });
export const useUI = () => useSyncExternalStore(ui.subscribe, ui.get);

export const isModalOpen = (): boolean => ui.get().modal !== null;
export const closePop = (): void => { if (ui.get().pop) ui.set(s => ({ ...s, pop: null })); };
export const setPop = (pop: PopState): void => { tip.hide(); ui.set(s => ({ ...s, pop })); };
export const openModal = (modal: Exclude<ModalState, null>): void => { tip.hide(); ui.set({ modal, pop: null }); };
export const closeModal = (): void => ui.set(s => ({ ...s, modal: null }));
export const toRect = (r: DOMRect): Rect => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height });

/** Page affichée : le tableau de bord, ou la « Liste du lutin sérieux ». */
export type View = 'main' | 'gifts' | 'body';
export const view = createStore<View>('main');
export const useView = () => useSyncExternalStore(view.subscribe, view.get);
export const setView = (v: View): void => { tip.hide(); closePop(); view.set(v); window.scrollTo(0, 0); };

/** Mode « liaison » : id du succès qui recevra un prérequis supplémentaire (le prochain clic sur un succès le choisit). */
export const linkMode = createStore<string | null>(null);
export const useLinkMode = () => useSyncExternalStore(linkMode.subscribe, linkMode.get);

/* ---------- infobulle ---------- */
interface TipState { key: string | null; content: ReactNode; x: number; y: number }
const tipStore = createStore<TipState>({ key: null, content: null, x: 0, y: 0 });
export const useTip = () => useSyncExternalStore(tipStore.subscribe, tipStore.get);
export const tip = {
  /** Affiche (ou déplace) l'infobulle ; le contenu n'est recalculé que si `key` change ou si elle était masquée. */
  at(key: string, content: () => ReactNode, e: { clientX: number; clientY: number }) {
    const cur = tipStore.get();
    if (cur.key !== key || cur.content == null) tipStore.set({ key, content: content(), x: e.clientX, y: e.clientY });
    else tipStore.set({ ...cur, x: e.clientX, y: e.clientY });
  },
  hide() { if (tipStore.get().content != null || tipStore.get().key != null) tipStore.set({ key: null, content: null, x: 0, y: 0 }); },
};

/* ---------- toasts, pièces flottantes, rebond du portefeuille ---------- */
export interface ToastNode { title: string; icon: Icon; frame?: Frame }
export interface ToastItem { id: number; node: ToastNode; label: string; gain?: number }
let seq = 0;
export const toasts = createStore<ToastItem[]>([]);
export const useToasts = () => useSyncExternalStore(toasts.subscribe, toasts.get);
export function toast(node: ToastNode, label: string | null, gain?: number): void {
  toasts.set(l => [...l, { id: ++seq, node, label: label || 'Succès réalisé !', gain }]);
}
export const removeToast = (id: number): void => toasts.set(l => l.filter(t => t.id !== id));

export interface FloatItem { id: number; g: number; left: number; top: number }
export const floats = createStore<FloatItem[]>([]);
export const useFloats = () => useSyncExternalStore(floats.subscribe, floats.get);
export const bumps = createStore<number>(0);
export const useBumps = () => useSyncExternalStore(bumps.subscribe, bumps.get);
export function coinFx(g: number, rect?: Pick<Rect, 'left' | 'top' | 'width'> | null): void {
  bumps.set(n => n + 1);
  if (!rect) return;
  const id = ++seq;
  floats.set(l => [...l, { id, g, left: rect.left + rect.width / 2, top: Math.max(8, rect.top) }]);
  setTimeout(() => floats.set(l => l.filter(f => f.id !== id)), 1300);
}

/* ---------- glisser-déposer ---------- */
export type Drag = { kind: 'new' } | { kind: 'move'; id: string };
/** Glisser en cours (valeur non réactive, lue dans les gestionnaires d'évènements). */
export const dnd: { cur: Drag | null } = { cur: null };
export const dragUI = createStore<{ id: string | null; over: string | null }>({ id: null, over: null });
export const useDragUI = () => useSyncExternalStore(dragUI.subscribe, dragUI.get);
export function endDrag(): void { dnd.cur = null; dragUI.set({ id: null, over: null }); }

/** Recettes cochées dans le livre (conservées quand on ouvre l'éditeur, vidées à la fermeture). */
export const recipeSel = createStore<string[]>([]);
export const useRecipeSel = () => useSyncExternalStore(recipeSel.subscribe, recipeSel.get);
