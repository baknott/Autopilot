import type { AppState, DoneTask, Measure, GiftIdea, GiftPerson, MenuEntry, Earning, Reminder, GroceryItem, Icon, Ingredient, LedgerEntry, LogEntry, Quest, Recipe, ShopItem, SyncMeta, Todo, TreeNode } from '../types';
import { groceryId, ingId } from './ingredients';
import { isThemeId } from './themes';
import { seedData } from './seed';
import { isPeriod, PER } from './periods';
import { isTheme, okIcon } from './sprites';
import { addNode, cleanLinks } from './tree';
import { canon, hash, uid } from './util';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = any;

/** Gain par succès selon la forme du bloc. */
export const REW = { task: 2, goal: 5, challenge: 10 } as const;
/** Kekocoins gagnés à l'accomplissement : valeur saisie sur le succès (ancien : selon la forme). */
export const nodeReward = (n: Pick<TreeNode, 'frame'> & { reward?: number }): number => (Number.isFinite(n.reward) && n.reward! >= 0 ? n.reward! : REW[n.frame] || REW.task);
export const kc = (n: number): string => (Math.abs(n) > 1 ? 'Kekocoins' : 'Kekocoin');

export function normQuests(a: Raw): Quest[] {
  if (!Array.isArray(a)) return [];
  const ids = new Set<string>();
  const ks = (v: unknown) => (typeof v === 'string' ? v.slice(0, 12) : null);
  const ints = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  return a.filter((s: Raw) => s && typeof s === 'object').map((s: Raw): Quest => {
    const id = typeof s.id === 'string' && s.id && !ids.has(s.id) ? s.id : uid(); ids.add(id);
    return {
      id, title: String(s.title || 'Sans titre').slice(0, 80), desc: String(s.desc || '').slice(0, 600), icon: okIcon(s.icon),
      period: isPeriod(s.period) ? s.period : 'daily', last: ks(s.last), streak: ints(s.streak), pLast: ks(s.pLast), pStreak: ints(s.pStreak), total: ints(s.total),
    };
  });
}
export function normShop(a: Raw): ShopItem[] {
  const ids = new Set<string>();
  return a.filter((s: Raw) => s && typeof s === 'object').map((s: Raw): ShopItem => {
    const id = typeof s.id === 'string' && s.id && !ids.has(s.id) ? s.id : uid(); ids.add(id);
    const pr = Number.isFinite(s.price) ? Math.floor(s.price) : 10;
    return {
      id, title: String(s.title || 'Récompense').slice(0, 80), desc: String(s.desc || '').slice(0, 300), icon: okIcon(s.icon),
      price: Math.max(1, Math.min(99999, pr)), count: Number.isFinite(s.count) && s.count > 0 ? Math.floor(s.count) : 0,
    };
  });
}
export function defaultShop(): ShopItem[] {
  const em = (v: string): Icon => ({ t: 'emoji', v });
  return normShop([
    { title: 'Une pâtisserie', desc: 'Un petit plaisir bien mérité.', icon: em('🍰'), price: 8 },
    { title: 'Une soirée jeux vidéo', desc: 'Sans culpabiliser.', icon: em('🎮'), price: 15 },
    { title: 'Une séance de ciné', desc: '', icon: em('🎬'), price: 25 },
    { title: 'Un bon resto', desc: '', icon: em('🍽️'), price: 30 },
    { title: 'Une journée off', desc: 'Zéro tâche, zéro quête.', icon: em('🛋️'), price: 50 },
  ]);
}
export function normLog(a: Raw): LogEntry[] {
  if (!Array.isArray(a)) return [];
  return a.filter((l: Raw) => l && typeof l === 'object' && Number.isFinite(l.t)).slice(-50)
    .map((l: Raw): LogEntry => ({ id: typeof l.id === 'string' && l.id ? l.id : 'l' + l.t + '-' + String(l.title || '').length, t: l.t, title: String(l.title || '').slice(0, 80), price: Number.isFinite(l.price) ? Math.floor(l.price) : 0 }));
}
export function normTodos(a: Raw): Todo[] {
  if (!Array.isArray(a)) return [];
  const ids = new Set<string>();
  return a.filter((t: Raw) => t && typeof t === 'object' && String(t.title || '').trim()).map((t: Raw): Todo => {
    const id = typeof t.id === 'string' && t.id && !ids.has(t.id) ? t.id : uid(); ids.add(id);
    return { id, title: String(t.title).trim().slice(0, 120) };
  });
}
export function normLedger(a: Raw): LedgerEntry[] {
  if (!Array.isArray(a)) return [];
  const ids = new Set<string>();
  return a.filter((e: Raw) => e && typeof e === 'object' && typeof e.id === 'string' && e.id && Number.isFinite(e.d) && Number.isFinite(e.t) && !ids.has(e.id) && ids.add(e.id))
    .map((e: Raw): LedgerEntry => ({ id: e.id, t: e.t, d: Math.trunc(e.d), r: String(e.r || '').slice(0, 90) }));
}
export function normIngredients(a: Raw): Ingredient[] {
  if (!Array.isArray(a)) return [];
  const ids = new Set<string>();
  return a.filter((i: Raw) => i && typeof i === 'object' && String(i.name || '').trim()).map((i: Raw): Ingredient => {
    const name = String(i.name).trim().replace(/\s+/g, ' ').slice(0, 60);
    return { id: ingId(name), name, kind: i.kind === 'other' ? 'other' : 'food' };
  }).filter((i: Ingredient) => !ids.has(i.id) && ids.add(i.id));
}
export function normRecipes(a: Raw, known: Set<string>): Recipe[] {
  if (!Array.isArray(a)) return [];
  const ids = new Set<string>();
  return a.filter((r: Raw) => r && typeof r === 'object' && String(r.title || '').trim()).map((r: Raw): Recipe => {
    const id = typeof r.id === 'string' && r.id && !ids.has(r.id) ? r.id : 'r-' + uid(); ids.add(id);
    const list: string[] = Array.isArray(r.ingredients) ? r.ingredients.filter((x: unknown): x is string => typeof x === 'string' && known.has(x)) : [];
    return { id, title: String(r.title).trim().slice(0, 80), ingredients: [...new Set(list)] };
  });
}
export function normGroceries(a: Raw, known: Set<string>): GroceryItem[] {
  if (!Array.isArray(a)) return [];
  const ids = new Set<string>();
  return a.filter((g: Raw) => g && typeof g === 'object' && typeof g.ing === 'string' && known.has(g.ing))
    .map((g: Raw): GroceryItem => ({ id: groceryId(g.ing), ing: g.ing, checked: !!g.checked }))
    .filter((g: GroceryItem) => !ids.has(g.id) && ids.add(g.id));
}
export function normReminders(a: Raw): Reminder[] {
  if (!Array.isArray(a)) return [];
  const ids = new Set<string>();
  return a.filter((r: Raw) => r && typeof r === 'object' && typeof r.at === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(r.at))
    .map((r: Raw): Reminder => { const id = typeof r.id === 'string' && r.id && !ids.has(r.id) ? r.id : uid(); ids.add(id); return { id, at: r.at, text: String(r.text || '').slice(0, 200) }; });
}
export function normMenu(a: Raw): MenuEntry[] {
  if (!Array.isArray(a)) return [];
  const m = new Map<string, MenuEntry>();
  a.forEach((e: Raw) => {
    if (!e || typeof e !== 'object' || typeof e.week !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.week) || typeof e.rid !== 'string' || !e.rid) return;
    const id = e.week + '~' + e.rid, day = Number.isInteger(e.day) && e.day >= 0 && e.day <= 6 ? e.day : -1;
    m.set(id, { id, week: e.week, rid: e.rid, title: String(e.title || 'Recette').slice(0, 80), day });
  });
  return [...m.values()];
}
export function normMeasures(a: Raw): Measure[] {
  if (!Array.isArray(a)) return [];
  const re = /^\d{4}-\d{2}-\d{2}$/, num = (v: Raw): number | null => (Number.isFinite(v) && v > 0 && v < 100000 ? Math.round(v) : null);
  const m = new Map<string, Measure>();
  a.forEach((e: Raw) => {
    if (!e || typeof e !== 'object' || typeof e.week !== 'string' || !re.test(e.week)) return;
    const w = num(e.w), c = num(e.c); if (w == null && c == null) return;
    m.set(e.week, { id: e.week, week: e.week, day: typeof e.day === 'string' && re.test(e.day) ? e.day : e.week, w, c });
  });
  return [...m.values()];
}
export function normGifts(pa: Raw, ga: Raw): { giftPeople: GiftPerson[]; gifts: GiftIdea[] } {
  const ids = new Set<string>();
  const giftPeople: GiftPerson[] = (Array.isArray(pa) ? pa : []).filter((p: Raw) => p && typeof p.name === 'string' && p.name.trim())
    .map((p: Raw): GiftPerson => { const id = typeof p.id === 'string' && p.id && !ids.has(p.id) ? p.id : uid(); ids.add(id); return { id, name: p.name.trim().slice(0, 60) }; });
  const known = new Set(giftPeople.map(p => p.id)), gi = new Set<string>();
  const gifts: GiftIdea[] = (Array.isArray(ga) ? ga : []).filter((g: Raw) => g && typeof g.text === 'string' && g.text.trim() && known.has(g.pid))
    .map((g: Raw): GiftIdea => { const id = typeof g.id === 'string' && g.id && !gi.has(g.id) ? g.id : uid(); gi.add(id); return { id, pid: g.pid, text: g.text.trim().slice(0, 200), done: !!g.done }; });
  return { giftPeople, gifts };
}
export function normDone(a: Raw): DoneTask[] {
  if (!Array.isArray(a)) return [];
  const ids = new Set<string>();
  return a.filter((d: Raw) => d && typeof d === 'object' && Number.isFinite(d.t) && typeof d.title === 'string')
    .map((d: Raw): DoneTask => { const id = typeof d.id === 'string' && d.id && !ids.has(d.id) ? d.id : uid(); ids.add(id); return { id, t: d.t, title: d.title.slice(0, 120) }; });
}
export function normEarnings(a: Raw): Earning[] {
  if (!Array.isArray(a)) return [];
  const m = new Map<string, Earning>();
  a.forEach((e: Raw) => {
    if (!e || typeof e !== 'object' || typeof e.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.day) || typeof e.dev !== 'string' || !e.dev || !Number.isFinite(e.c)) return;
    const dev = e.dev.slice(0, 24), id = e.day + '~' + dev;
    m.set(id, { id, day: e.day, dev, c: Math.max(-100000000, Math.min(100000000, Math.trunc(e.c))) });
  });
  return [...m.values()];
}
export const sumLedger = (l: LedgerEntry[]): number => l.reduce((a, e) => a + e.d, 0);

function numMap(o: Raw): Record<string, number> {
  const r: Record<string, number> = {};
  if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (Number.isFinite(o[k])) r[k] = o[k]; });
  return r;
}
export function newSync(): SyncMeta { return { u: {}, h: {}, tomb: {}, epoch: 0, freshSig: null }; }
export function normSync(s: Raw): SyncMeta {
  s = s && typeof s === 'object' ? s : {};
  const h: Record<string, string> = {};
  if (s.h && typeof s.h === 'object') Object.keys(s.h).forEach(k => { if (typeof s.h[k] === 'string') h[k] = s.h[k]; });
  return { u: numMap(s.u), h, tomb: numMap(s.tomb), epoch: Number.isFinite(s.epoch) ? s.epoch : 0, freshSig: typeof s.freshSig === 'string' ? s.freshSig : null };
}

export function emptyState(): AppState {
  return { nodes: {}, roots: [], active: null, quests: [], coins: 0, shop: [], log: [], todos: [], ideas: [], earnings: [], smokes: [], malices: [], reminders: [], menu: [], done: [], giftPeople: [], gifts: [], measures: [], prefs: { theme: 'classic' }, ledger: [], ingredients: [], recipes: [], groceries: [], sync: newSync() };
}
export function addCoins(S: AppState, d: number, why: string): void {
  if (!d) return;
  S.ledger.push({ id: uid(), t: Date.now(), d: Math.trunc(d), r: String(why || '').slice(0, 90) });
  S.coins = sumLedger(S.ledger);
}

/** Nettoie / migre une sauvegarde (ancien format, import, cloud). Renvoie null si inutilisable. */
export function normalize(o: Raw): AppState | null {
  if (!o || typeof o !== 'object' || !o.nodes || typeof o.nodes !== 'object' || !Array.isArray(o.roots)) return null;
  const N: Record<string, TreeNode> = {}, seen = new Set<string>(), roots: string[] = [];
  const clean = (id: unknown, parent: string | null): boolean => {
    if (typeof id !== 'string' || seen.has(id)) return false;
    const s = o.nodes[id]; if (!s || typeof s !== 'object') return false;
    seen.add(id);
    const n: TreeNode = {
      id, title: String(s.title || 'Sans titre').slice(0, 80), desc: String(s.desc || '').slice(0, 600), icon: okIcon(s.icon),
      frame: ['task', 'goal', 'challenge'].includes(s.frame) ? s.frame : 'task',
      status: ['done', 'fail'].includes(s.status) ? s.status : 'todo',
      doneAt: typeof s.doneAt === 'number' ? s.doneAt : null, parent, children: [], bg: isTheme(s.bg) ? s.bg : 'stone',
      paid: Number.isFinite(s.paid) && s.paid > 0 ? Math.floor(s.paid) : 0, reward: 0,
      needs: Array.isArray(s.needs) ? s.needs.filter((x: unknown): x is string => typeof x === 'string').slice(0, 30) : [],
    };
    n.reward = Number.isFinite(s.reward) && s.reward >= 0 ? Math.min(99999, Math.floor(s.reward)) : nodeReward(n);
    if (!parent) { n.status = 'todo'; n.doneAt = null; n.paid = 0; n.reward = 0; } // racine : simple titre, ni validée ni récompensée
    N[id] = n;
    (Array.isArray(s.children) ? s.children : []).forEach((c: unknown) => { if (clean(c, id)) n.children.push(c as string); });
    return true;
  };
  o.roots.forEach((r: unknown) => { if (clean(r, null)) roots.push(r as string); });
  cleanLinks({ nodes: N, roots });
  const quests = normQuests(o.quests);
  let ledger: LedgerEntry[] | null = Array.isArray(o.ledger) ? normLedger(o.ledger) : null;
  if (!ledger) { // sauvegarde d'avant le journal : le solde existant devient une première écriture
    let coins: number;
    if (Number.isFinite(o.coins)) coins = Math.floor(o.coins);
    else { // très ancienne sauvegarde sans Kekocoins : on crédite rétroactivement ce qui est déjà accompli
      coins = 0;
      Object.values(N).forEach(n => { if (n.status === 'done') { n.paid = nodeReward(n); coins += n.paid; } });
      quests.forEach(q => { coins += q.total * PER[q.period].c; });
    }
    ledger = coins ? [{ id: 'init-' + uid(), t: Date.now(), d: coins, r: 'Reprise des données existantes' }] : [];
  }
  // courses & recettes : sauvegarde d'avant leur création => recettes de départ (identifiants identiques sur tous les appareils)
  let ingredients = normIngredients(o.ingredients), recipes: Recipe[];
  if (Array.isArray(o.recipes)) recipes = normRecipes(o.recipes, new Set(ingredients.map(i => i.id)));
  else {
    const seed = seedData(), have = new Set(ingredients.map(i => i.id));
    ingredients = ingredients.concat(seed.ingredients.filter(i => !have.has(i.id)));
    recipes = seed.recipes;
  }
  const knownIng = new Set(ingredients.map(i => i.id));
  return {
    ingredients, recipes, groceries: normGroceries(o.groceries, knownIng),
    nodes: N, roots, active: roots.includes(o.active) ? o.active : (roots[0] || null), quests, coins: sumLedger(ledger), ledger,
    shop: Array.isArray(o.shop) ? normShop(o.shop) : defaultShop(), log: normLog(o.log), todos: normTodos(o.todos), ideas: normTodos(o.ideas), earnings: normEarnings(o.earnings), smokes: normEarnings(o.smokes), malices: normEarnings(o.malices), reminders: normReminders(o.reminders), menu: normMenu(o.menu), done: normDone(o.done), ...normGifts(o.giftPeople, o.gifts), measures: normMeasures(o.measures), prefs: { theme: isThemeId(o.prefs && o.prefs.theme) ? o.prefs.theme : 'classic' }, sync: normSync(o.sync),
  };
}

export function stateSig(st: AppState): string {
  return hash(canon({ nodes: st.nodes, roots: st.roots, quests: st.quests, shop: st.shop, todos: st.todos, ideas: st.ideas, earnings: st.earnings, smokes: st.smokes, malices: st.malices, reminders: st.reminders, menu: st.menu, done: st.done, giftPeople: st.giftPeople, gifts: st.gifts, measures: st.measures, coins: st.coins, ingredients: st.ingredients, recipes: st.recipes, groceries: st.groceries }));
}

/** Arbre d'exemple affiché au tout premier lancement. */
export function sample(): AppState {
  const S = emptyState();
  S.shop = defaultShop();
  const seed = seedData(); S.ingredients = seed.ingredients; S.recipes = seed.recipes;
  const px = (v: string): Icon => ({ t: 'px', v }), em = (v: string): Icon => ({ t: 'emoji', v });
  const add = (t: string, d: string, ic: Icon, fr: 'task' | 'goal' | 'challenge', parent: string | null, bg: 'stone' = 'stone') => addNode(S, t, d, ic, fr, parent, bg);
  const r = add('Ma nouvelle vie', 'Le point de départ de mon grand changement.', px('tree'), 'challenge', null);
  const sa = add('Prendre soin de moi', 'Retrouver la forme et l’énergie.', px('heart'), 'goal', r);
  add('Marcher 30 min par jour', 'Pendant une semaine complète.', em('🚶'), 'task', sa);
  add('Courir 5 km', 'Sans m’arrêter !', px('dumbbell'), 'task', sa);
  add('Dormir 8 h', '7 nuits d’affilée.', em('😴'), 'task', sa);
  const ca = add('Carrière', 'Construire un métier qui me ressemble.', px('book'), 'goal', r);
  add('Mettre à jour mon CV', '', px('book'), 'task', ca);
  add('Contacter 5 personnes', 'Anciens collègues, amis, recruteurs…', em('📞'), 'task', ca);
  add('Décrocher un entretien', '', px('trophy'), 'challenge', ca);
  const fi = add('Finances', 'Reprendre le contrôle de mon argent.', px('coin'), 'goal', r);
  add('Faire mon budget', '', em('📝'), 'task', fi);
  add('Épargner 1 000 €', 'Ma première réserve.', px('diamond'), 'challenge', fi);
  const ma = add('Cadre de vie', 'Un endroit où je me sens bien.', px('house'), 'goal', r);
  add('Trier mes affaires', '', em('🧹'), 'task', ma);
  S.active = r;
  S.quests = normQuests([
    { title: 'Boire 2 L d’eau', desc: 'Une gourde toujours à portée de main.', icon: em('💧'), period: 'daily' },
    { title: 'Marcher 30 minutes', desc: '', icon: em('🚶'), period: 'daily' },
    { title: 'Faire le bilan de ma semaine', desc: 'Ce qui a marché, ce que je change.', icon: em('📝'), period: 'weekly' },
    { title: 'Séance de sport', desc: '', icon: px('dumbbell'), period: 'weekly' },
    { title: 'Mettre de l’argent de côté', desc: 'Même un petit montant.', icon: px('coin'), period: 'monthly' },
  ]);
  S.sync.freshSig = stateSig(S); // tant que rien n'est modifié, l'exemple ne sera jamais envoyé au cloud
  return S;
}
