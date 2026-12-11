import { useSyncExternalStore } from 'react';
import type { AppState } from './types';
import { normalize, sample } from './lib/state';
import { stamp } from './lib/sync';
import { cloneJ, createStore } from './lib/util';

export const DEVKEY = 'autopilot-device';
/** Identifiant stable de cet appareil/navigateur (sert aux compteurs de gains). */
export function deviceId(): string {
  try {
    let d = localStorage.getItem(DEVKEY);
    if (!d || !/^[a-z0-9]{4,24}$/.test(d)) { d = Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4); localStorage.setItem(DEVKEY, d); }
    return d;
  } catch { return memDev; }
}
const memDev = Math.random().toString(36).slice(2, 10);
export const KEY = 'mc-succes-v1';
export const UKEY = 'mc-succes-uid';

function load(): AppState | null {
  try { const r = localStorage.getItem(KEY); if (!r) return null; return normalize(JSON.parse(r)); } catch { return null; }
}

const store = createStore<AppState>(load() ?? sample());
let onSaved: () => void = () => {};

export const getState = (): AppState => store.get();
export const useAppState = (): AppState => useSyncExternalStore(store.subscribe, store.get);
/** Appelé après chaque sauvegarde locale (sert à déclencher la synchro cloud). */
export const setSavedHook = (fn: () => void): void => { onSaved = fn; };

/** Écrit l'état courant dans le navigateur (en mettant à jour les horodatages de synchro). */
export function persist(): boolean {
  try { stamp(store.get()); localStorage.setItem(KEY, JSON.stringify(store.get())); return true; }
  catch {
    alert("Impossible d'enregistrer dans le navigateur (stockage bloqué ou plein). Pense à utiliser « Exporter » pour sauvegarder.");
    return false;
  }
}
/** Modifie une copie de l'état, la sauvegarde puis notifie l'interface et le cloud. */
export function mutate(fn: (draft: AppState) => void): void {
  const d = cloneJ(store.get());
  fn(d);
  store.set(d);
  persist();
  onSaved();
}
/** Remplace tout l'état (import, effacement, adoption d'une version du cloud). */
export function replaceState(s: AppState, notifyCloud: boolean): void {
  store.set(s);
  persist();
  if (notifyCloud) onSaved();
}
persist(); // première sauvegarde (exemple ou migration)
