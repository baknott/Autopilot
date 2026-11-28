import type { Period } from '../types';
import { p2 } from './util';

export interface PeriodInfo { n: string; s: string; r: string; u: [string, string]; c: number }
export const PER: Record<Period, PeriodInfo> = {
  daily: { n: 'Quotidiennes', s: 'Quotidienne', r: 'chaque jour à minuit', u: ['jour', 'jours'], c: 1 },
  weekly: { n: 'Hebdomadaires', s: 'Hebdomadaire', r: 'chaque lundi à minuit', u: ['semaine', 'semaines'], c: 3 },
  monthly: { n: 'Mensuelles', s: 'Mensuelle', r: 'le 1er de chaque mois à minuit', u: ['mois', 'mois'], c: 10 },
};
export const PERIODS = Object.keys(PER) as Period[];
export const isPeriod = (p: unknown): p is Period => typeof p === 'string' && Object.prototype.hasOwnProperty.call(PER, p);

const dKey = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
/** Clé de la période en cours (jour / lundi de la semaine / mois), en heure locale. */
export function keyOf(per: Period, d: Date): string {
  if (per === 'daily') return dKey(d);
  if (per === 'weekly') return dKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)));
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`;
}
export function prevKeyOf(per: Period, d: Date): string {
  if (per === 'daily') return keyOf(per, new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
  if (per === 'weekly') return keyOf(per, new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7));
  return keyOf(per, new Date(d.getFullYear(), d.getMonth() - 1, 1));
}
export function nextReset(per: Period, d: Date): Date {
  if (per === 'daily') return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  if (per === 'weekly') return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 - ((d.getDay() + 6) % 7));
  return new Date(d.getFullYear(), d.getMonth() + 1, 1);
}
export function fmtLeft(ms: number): string {
  const m = Math.max(1, Math.ceil(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mm = m % 60;
  return d ? `${d}j ${h}h` : h ? `${h}h ${p2(mm)}min` : `${mm}min`;
}
