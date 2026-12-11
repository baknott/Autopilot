import type { Earning } from '../types';

export const GOAL = 10000;       // objectif quotidien : 100 € (en centimes)
export const CHARGES = 0.26;     // charges retirées pour obtenir le net
export type GoalColor = 'red' | 'yellow' | 'green';

/** Rouge sous 85 €, jaune de 85 € à moins de 100 €, vert à partir de 100 €. */
export const goalColor = (c: number): GoalColor => (c < 8500 ? 'red' : c < GOAL ? 'yellow' : 'green');

/** « 84,50 » (ou « 84 » si le montant est rond). */
export function fmtAmount(c: number): string {
  const v = c / 100;
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',');
}
/** « 84,50 € » avec toujours deux décimales (stats). */
export const fmtEUR = (c: number): string => (c / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

/** Total par jour (somme des compteurs de tous les appareils), jamais négatif. */
export function dayTotals(list: Earning[]): Map<string, number> {
  const m = new Map<string, number>();
  list.forEach(e => m.set(e.day, (m.get(e.day) || 0) + e.c));
  m.forEach((v, k) => { if (v < 0) m.set(k, 0); });
  return m;
}
export const dayTotal = (list: Earning[], day: string): number => Math.max(0, list.filter(e => e.day === day).reduce((a, e) => a + e.c, 0));

export interface MonthStats {
  /** Jours avec un gain > 0 (les jours chômés sont ignorés). */
  days: Array<{ day: number; c: number }>;
  daysInMonth: number;
  worked: number;
  total: number;
  avg: number;
  top: { day: number; c: number } | null;
  net: number;
}
/** Statistiques d'un mois « AAAA-MM » : seuls les jours dont le gain est supérieur à 0 sont comptés. */
export function monthStats(totals: Map<string, number>, ym: string): MonthStats {
  const [y, m] = ym.split('-').map(Number);
  const days: MonthStats['days'] = [];
  totals.forEach((c, k) => { if (k.startsWith(ym + '-') && c > 0) days.push({ day: Number(k.slice(8)), c }); });
  days.sort((a, b) => a.day - b.day);
  const total = days.reduce((a, d) => a + d.c, 0);
  const top = days.reduce<MonthStats['top']>((t, d) => (!t || d.c > t.c ? d : t), null);
  return {
    days, daysInMonth: new Date(y, m, 0).getDate(), worked: days.length, total,
    avg: days.length ? Math.round(total / days.length) : 0, top, net: Math.round(total * (1 - CHARGES)),
  };
}
export const monthLabel = (ym: string): string => {
  const [y, m] = ym.split('-').map(Number);
  const s = new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export const shiftMonth = (ym: string, d: number): string => {
  const [y, m] = ym.split('-').map(Number);
  const t = new Date(y, m - 1 + d, 1);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`;
};
