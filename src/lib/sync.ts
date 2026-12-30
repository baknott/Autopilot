import type { AppState, LedgerEntry, LogEntry } from '../types';
import { normalize, normSync, stateSig } from './state';
import { canon, cloneJ, hash } from './util';

/* Principe : chaque appareil garde sa copie locale (fonctionne hors connexion) ; les modifications sont
   fusionnées avec le cloud élément par élément (dernier modifié gagne), les suppressions sont propagées
   (tombes), et les Kekocoins sont un journal dont le solde est la somme : aucun gain ne se perd. */
const DAY = 86400000;

function entities(st: AppState): Array<[string, unknown]> {
  const out: Array<[string, unknown]> = [];
  Object.values(st.nodes).forEach(o => out.push(['n:' + o.id, o]));
  st.quests.forEach(o => out.push(['q:' + o.id, o]));
  st.todos.forEach(o => out.push(['t:' + o.id, o]));
  st.ideas.forEach(o => out.push(['d:' + o.id, o]));
  st.earnings.forEach(o => out.push(['e:' + o.id, o]));
  st.smokes.forEach(o => out.push(['k:' + o.id, o]));
  st.malices.forEach(o => out.push(['m:' + o.id, o]));
  st.reminders.forEach(o => out.push(['a:' + o.id, o]));
  st.menu.forEach(o => out.push(['w:' + o.id, o]));
  st.done.forEach(o => out.push(['h:' + o.id, o]));
  st.giftPeople.forEach(o => out.push(['l:' + o.id, o]));
  st.gifts.forEach(o => out.push(['f:' + o.id, o]));
  st.measures.forEach(o => out.push(['b:' + o.id, o]));
  out.push(['p:prefs', st.prefs]);
  st.shop.forEach(o => out.push(['s:' + o.id, o]));
  st.ingredients.forEach(o => out.push(['i:' + o.id, o]));
  st.recipes.forEach(o => out.push(['r:' + o.id, o]));
  st.groceries.forEach(o => out.push(['g:' + o.id, o]));
  return out;
}
/** À chaque sauvegarde : repère ce qui a changé (horodatage) et ce qui a été supprimé (tombes). */
export function stamp(S: AppState): void {
  const sy = S.sync, now = Date.now(), seen = new Set<string>();
  entities(S).forEach(([k, o]) => {
    seen.add(k);
    const h = hash(canon(o));
    if (sy.h[k] !== h) { sy.h[k] = h; sy.u[k] = now; delete sy.tomb[k]; }
  });
  Object.keys(sy.h).forEach(k => { if (!seen.has(k)) { delete sy.h[k]; delete sy.u[k]; sy.tomb[k] = now; } });
}
function rehash(st: AppState): void { st.sync.h = {}; entities(st).forEach(([k, o]) => { st.sync.h[k] = hash(canon(o)); }); }
/** Exemple jamais modifié ? */
export const isPristine = (st: AppState): boolean => !!st.sync.freshSig && st.sync.freshSig === stateSig(st);

export function wireStr(st: AppState): string {
  return canon({
    v: 2, nodes: st.nodes, roots: st.roots, quests: st.quests, shop: st.shop, todos: st.todos, ideas: st.ideas, earnings: st.earnings, smokes: st.smokes, malices: st.malices, reminders: st.reminders, menu: st.menu, done: st.done, giftPeople: st.giftPeople, gifts: st.gifts, measures: st.measures, prefs: st.prefs, ledger: st.ledger, log: st.log, ingredients: st.ingredients, recipes: st.recipes, groceries: st.groceries,
    sync: { u: st.sync.u, tomb: st.sync.tomb, epoch: st.sync.epoch || 0 },
  });
}

/** Remet l'arbre d'aplomb après une fusion (parents disparus, cycles, listes d'enfants incomplètes). */
function repairTree(M: AppState): void {
  const N = M.nodes, u = M.sync.u, now = Date.now();
  const touch = (id: string) => { u['n:' + id] = Math.max(u['n:' + id] || 0, now); };
  Object.values(N).forEach(n => { if (n.parent && !N[n.parent]) { n.parent = null; touch(n.id); } });
  Object.values(N).forEach(n => {
    let p = n.parent, steps = 0;
    while (p && N[p] && steps < 5000) { if (p === n.id) { n.parent = null; touch(n.id); break; } p = N[p].parent; steps++; }
  });
  const kids: Record<string, string[]> = {};
  Object.values(N).forEach(n => { if (n.parent) (kids[n.parent] = kids[n.parent] || []).push(n.id); });
  const fix = (cur: string[] | undefined, want: string[]): string[] => {
    const w = new Set(want), seen = new Set<string>(), out: string[] = [];
    (cur || []).forEach(id => { if (w.has(id) && !seen.has(id)) { seen.add(id); out.push(id); } });
    want.filter(id => !seen.has(id)).sort().forEach(id => out.push(id));
    return out;
  };
  Object.values(N).forEach(n => {
    const f = fix(n.children, kids[n.id] || []);
    if (canon(f) !== canon(n.children || [])) { n.children = f; touch(n.id); }
  });
  M.roots = fix(M.roots, Object.values(N).filter(n => !n.parent).map(n => n.id));
}
function finalizeState(M: AppState, L: AppState): AppState {
  repairTree(M);
  M.sync.freshSig = null;
  M.active = L ? L.active : null;
  const o = normalize(M)!;
  rehash(o);
  return o;
}

export function mergeStates(L: AppState, R: AppState): AppState {
  const le = L.sync.epoch || 0, re = R.sync.epoch || 0;
  if (re > le) return finalizeState(cloneJ(R), L); // « Tout effacer » / import plus récent : il l'emporte en bloc
  if (le > re) return finalizeState(cloneJ(L), L);
  const lu = L.sync.u, ru = R.sync.u, now = Date.now();
  const tomb: Record<string, number> = {};
  [R.sync.tomb, L.sync.tomb].forEach(t => Object.keys(t).forEach(k => { tomb[k] = Math.max(tomb[k] || 0, t[k]); }));
  const M: AppState = { nodes: {}, roots: [], active: L.active, quests: [], shop: [], todos: [], ideas: [], earnings: [], smokes: [], malices: [], reminders: [], menu: [], done: [], giftPeople: [], gifts: [], measures: [], prefs: L.prefs, ledger: [], log: [], ingredients: [], recipes: [], groceries: [], coins: 0, sync: { u: {}, h: {}, tomb: {}, epoch: le, freshSig: null } };
  const pick = <T>(key: string, lo: T | undefined, ro: T | undefined): T | null => {
    const a = lo ? (lu[key] || 0) : -1, b = ro ? (ru[key] || 0) : -1;
    const w = a >= b ? lo : ro, wu = Math.max(a, b);
    if (!w) return null;
    if (tomb[key] !== undefined && tomb[key] >= wu) return null; // supprimé après sa dernière modification
    M.sync.u[key] = wu; return cloneJ(w);
  };
  Object.keys(Object.assign({}, L.nodes, R.nodes)).forEach(id => { const o = pick('n:' + id, L.nodes[id], R.nodes[id]); if (o) M.nodes[id] = o; });
  const list = <T extends { id: string }>(pre: string, a: T[], b: T[], fix?: (o: T, x: T | undefined, y: T | undefined) => void): T[] => {
    const A: Record<string, T> = {}, B: Record<string, T> = {};
    a.forEach(x => { A[x.id] = x; }); b.forEach(x => { B[x.id] = x; });
    const order = a.map(x => x.id).concat(b.map(x => x.id).filter(id => !A[id])), out: T[] = [];
    order.forEach(id => { const o = pick(pre + id, A[id], B[id]); if (o) { if (fix) fix(o, A[id], B[id]); out.push(o); } });
    return out;
  };
  M.quests = list('q:', L.quests, R.quests);
  M.todos = list('t:', L.todos, R.todos);
  M.ideas = list('d:', L.ideas, R.ideas);
  M.earnings = list('e:', L.earnings, R.earnings);
  M.smokes = list('k:', L.smokes, R.smokes);
  M.malices = list('m:', L.malices, R.malices);
  M.reminders = list('a:', L.reminders, R.reminders);
  M.menu = list('w:', L.menu, R.menu);
  M.done = list('h:', L.done, R.done);
  M.giftPeople = list('l:', L.giftPeople, R.giftPeople);
  M.gifts = list('f:', L.gifts, R.gifts);
  M.measures = list('b:', L.measures, R.measures);
  M.prefs = pick('p:prefs', L.prefs, R.prefs) ?? cloneJ(L.prefs); // réglages (thème) : le plus récent gagne
  M.shop = list('s:', L.shop, R.shop, (o, x, y) => { o.count = Math.max(x ? x.count : 0, y ? y.count : 0); });
  M.ingredients = list('i:', L.ingredients, R.ingredients);
  M.recipes = list('r:', L.recipes, R.recipes);
  M.groceries = list('g:', L.groceries, R.groceries);
  const union = <T extends LedgerEntry | LogEntry>(a: T[], b: T[]): T[] => {
    const m: Record<string, T> = {};
    a.concat(b).forEach(e => { if (!m[e.id]) m[e.id] = e; });
    return Object.values(m).sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1));
  };
  M.ledger = union(L.ledger, R.ledger);
  M.log = union(L.log, R.log).slice(-50);
  M.roots = [...new Set(L.roots.concat(R.roots))];
  Object.keys(tomb).forEach(k => { if (M.sync.u[k] === undefined && now - tomb[k] < 180 * DAY) M.sync.tomb[k] = tomb[k]; });
  return finalizeState(M, L);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function parseRemote(str: string): AppState | null {
  let w: any; try { w = JSON.parse(str); } catch { return null; }
  if (!w || typeof w !== 'object' || !w.nodes || typeof w.nodes !== 'object' || !Array.isArray(w.roots)) return null;
  w.sync = normSync(w.sync);
  ['quests', 'shop', 'todos', 'ideas', 'earnings', 'smokes', 'malices', 'reminders', 'menu', 'done', 'giftPeople', 'gifts', 'measures', 'ledger', 'log'].forEach(k => { if (!Array.isArray(w[k])) w[k] = []; });
  repairTree(w);
  const o = normalize(w); if (!o) return null;
  rehash(o); return o;
}
/** Que faire du local et du distant ? null = rien à envoyer / rien à adopter. */
export function reconcile(local: AppState, remote: AppState | null): AppState | null {
  if (!remote) return isPristine(local) ? null : local; // rien dans le cloud : on envoie, sauf si c'est juste l'exemple
  if (isPristine(local)) return remote;                 // appareil neuf : on prend le contenu du cloud
  return mergeStates(local, remote);
}
export function errText(e: unknown): string {
  const x = e as { code?: string; message?: string } | null;
  const c = (x && x.code) || '';
  if (/permission-denied/.test(c)) return 'accès refusé : publie les règles de sécurité Firestore';
  if (c === 'auth/unauthorized-domain') return 'domaine non autorisé (Firebase > Authentication > Paramètres > Domaines autorisés)';
  if (c === 'auth/operation-not-allowed') return 'connexion Google non activée dans Firebase';
  if (c === 'unavailable' || c === 'auth/network-request-failed') return 'pas de connexion';
  return x && x.message ? String(x.message).slice(0, 140) : String(e);
}
