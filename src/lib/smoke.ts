import type { Earning } from '../types';
import { dayTotals } from './earnings';

export const STREAK = 7;      // jours révolus sans cigarette pour un bonus
export const BONUS = 10;      // Kekocoins par série
const dn = (k: string): number => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
export const dayKey = (n: number): string => new Date(n * 86400000).toISOString().slice(0, 10);

export interface SmokeInfo {
  start: string | null;     // premier jour de suivi
  streak: number;           // jours révolus consécutifs sans cigarette (aujourd'hui exclu tant qu'il n'est pas fini)
  best: number;             // meilleure série (jours révolus)
  anchor: string | null;    // premier jour de la série en cours
  toNext: number;           // jours restants avant le prochain bonus
  rewards: Array<{ id: string; days: number }>;
}
/** Le suivi démarre au premier jour enregistré ; une série = jours entiers écoulés à 0 cigarette depuis la dernière fumée. */
export function smokeInfo(list: Earning[], today: string, pre = 'smoke'): SmokeInfo {
  if (!list.length) return { start: null, streak: 0, best: 0, anchor: null, toNext: STREAK, rewards: [] };
  const totals = dayTotals(list);
  const start = [...totals.keys()].sort()[0], s = dn(start), t = dn(today);
  let anchor = s, best = 0;
  for (let d = s; d < t; d++) { // jours révolus uniquement
    if ((totals.get(dayKey(d)) || 0) > 0) anchor = d + 1;
    else best = Math.max(best, d - anchor + 1);
  }
  if ((totals.get(today) || 0) > 0) anchor = t + 1; // fumé aujourd'hui : la série repart demain
  const streak = Math.max(0, t - anchor);
  const rewards: SmokeInfo['rewards'] = [];
  for (let k = 1; k <= Math.floor(streak / STREAK); k++) rewards.push({ id: `${pre}-${dayKey(anchor)}-${k}`, days: k * STREAK });
  return { start, streak, best: Math.max(best, streak), anchor: dayKey(anchor), toNext: STREAK - (streak % STREAK), rewards };
}
