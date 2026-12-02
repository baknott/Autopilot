import type { AppState, IngKind, Ingredient } from '../types';
import { hash } from './util';

/** Texte sans majuscules, accents ni ligatures (« Bœuf » → « boeuf »). */
export const plain = (s: string): string =>
  s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();

/** Clé de comparaison : « Champignons », « champignon » et « CHAMPIGNON » donnent la même clé (pluriel simple ignoré). */
export const ingKey = (name: string): string =>
  plain(name).split(' ').map(w => (w.length > 3 && /[sx]$/.test(w) ? w.slice(0, -1) : w)).join(' ');

export const cap = (s: string): string => { const t = s.trim().replace(/\s+/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
export const ingId = (name: string): string => 'i-' + hash(ingKey(name));
export const groceryId = (ing: string): string => 'g-' + ing;
export const mkIngredient = (name: string, kind: IngKind = 'food'): Ingredient => ({ id: ingId(name), name: cap(name).slice(0, 60), kind });

export const findIngredient = (S: Pick<AppState, 'ingredients'>, name: string): Ingredient | undefined => {
  const id = ingId(name);
  return S.ingredients.find(i => i.id === id);
};

/** Suggestions pendant la saisie : début du nom d'abord, puis début d'un mot, puis contenu. */
export function suggest(list: Ingredient[], query: string, kinds: IngKind[], exclude: Set<string> = new Set(), max = 6): string[] {
  const q = plain(query);
  if (!q) return [];
  const scored: Array<[number, string]> = [];
  list.forEach(i => {
    if (!kinds.includes(i.kind) || exclude.has(i.id)) return;
    const n = plain(i.name);
    const sc = n.startsWith(q) ? 0 : n.split(' ').some(w => w.startsWith(q)) ? 1 : (q.length >= 3 && n.includes(q)) ? 2 : -1;
    if (sc >= 0) scored.push([sc, i.name]);
  });
  scored.sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1], 'fr'));
  return scored.slice(0, max).map(x => x[1]);
}
