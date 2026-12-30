import type { IngKind, Measure, Rect, Status, ThemeId, Zone } from './types';
import { findIngredient, groceryId, ingKey, mkIngredient } from './lib/ingredients';
import { coinRain } from './lib/coinRain';
import { keyOf, PER, prevKeyOf } from './lib/periods';
import { addCoins, kc, newSync, nodeReward, normalize, sample, emptyState, sumLedger } from './lib/state';
import { attach, cleanLinks, detach, isDesc, isLocked, linkError, prereqs, removeNode as rmNode, rootOf } from './lib/tree';
import { uid } from './lib/util';
import { dayTotal } from './lib/earnings';
import { smokeInfo } from './lib/smoke';
import { deviceId, getState, mutate, replaceState } from './store';
import { closeModal, coinFx, openModal, toast, toRect } from './ui';

/* ---------- succès ---------- */
export function setStatus(id: string, wanted: Status, rect: Rect): void {
  const n0 = getState().nodes[id]; if (!n0) return;
  if (!n0.parent) return; // la racine d'un arbre n'est pas un succès à valider
  const was = n0.status;
  const st: Status = wanted !== 'todo' && was === wanted ? 'todo' : wanted; // re-cliquer annule
  if (st === 'done' && was !== 'done' && isLocked(getState(), n0)) { // on ne valide qu'après tous les prérequis
    const miss = prereqs(getState(), n0).filter(p => p.status !== 'done').map(p => '« ' + p.title + ' »').join(', ');
    toast({ title: n0.title, icon: { t: 'emoji', v: '🔒' } }, 'Valide d’abord : ' + miss);
    return;
  }
  let gain = 0;
  mutate(S => {
    const n = S.nodes[id];
    n.status = st; n.doneAt = st === 'done' ? Date.now() : null;
    if (st === 'done' && was !== 'done') { gain = nodeReward(n); n.paid = gain; }
    else if (st !== 'done' && was === 'done') { gain = -n.paid; n.paid = 0; } // on retire ce qui avait été gagné
    addCoins(S, gain, (gain > 0 ? 'Succès : ' : 'Annulé : ') + n.title);
  });
  if (gain > 0) toast(n0, null, gain);
  if (gain) coinFx(gain, rect);
  if (gain > 0) coinRain(18 + gain * 4); // 2 → 26 pièces, 5 → 38, 10 → 58
}
export function moveNode(id: string, tid: string, zone: Zone): void {
  const S0 = getState();
  if (id === tid || !S0.nodes[id] || !S0.nodes[tid] || isDesc(S0, id, tid)) return;
  mutate(S => { detach(S, id); attach(S, id, tid, zone); S.active = rootOf(S, id); cleanLinks(S); });
}
export function removeNode(id: string): void { mutate(S => rmNode(S, id)); }
export function setActive(id: string): void { if (getState().active !== id) mutate(S => { S.active = id; }); }
export function detachToNewTab(id: string): void {
  if (!getState().nodes[id]?.parent) return;
  mutate(S => { detach(S, id); S.roots.push(id); S.active = id; const n = S.nodes[id]; n.status = 'todo'; n.doneAt = null; n.paid = 0; n.reward = 0; cleanLinks(S); });
}
/** Liaison : `src` devient un prérequis supplémentaire de `target` (plusieurs branches peuvent ainsi se rejoindre). */
export function addLink(target: string, src: string): boolean {
  const err = linkError(getState(), target, src);
  if (err) { toast({ title: 'Liaison impossible', icon: { t: 'emoji', v: '🔗' } }, err); return false; }
  mutate(S => { S.nodes[target].needs.push(src); });
  return true;
}
export function removeLink(target: string, src: string): void {
  mutate(S => { const n = S.nodes[target]; if (n) n.needs = n.needs.filter(x => x !== src); });
}
export function loadSample(): void { replaceState(sample(), true); }

/* ---------- quêtes ---------- */
export function toggleQuest(id: string, rect: Rect): void {
  const q0 = getState().quests.find(x => x.id === id); if (!q0) return;
  const now = new Date(), cur = keyOf(q0.period, now), c = PER[q0.period].c;
  let gain = 0;
  mutate(S => {
    const q = S.quests.find(x => x.id === id)!;
    if (q.last === cur) { q.last = q.pLast; q.streak = q.pStreak; q.total = Math.max(0, q.total - 1); gain = -c; }
    else {
      q.pLast = q.last; q.pStreak = q.streak;
      q.streak = (q.last === prevKeyOf(q.period, now) ? q.streak : 0) + 1;
      q.last = cur; q.total++; gain = c;
    }
    addCoins(S, gain, (gain > 0 ? 'Quête : ' : 'Annulée : ') + q.title);
  });
  if (gain > 0) toast(q0, 'Quête accomplie !', c);
  coinFx(gain, rect);
}

/* ---------- tâches ponctuelles ---------- */
export function addTodo(title: string): void {
  const v = title.trim().slice(0, 120); if (!v) return;
  mutate(S => { S.todos.push({ id: uid(), title: v }); });
}
/** done = true : la tâche est terminée (V) et entre dans l'historique ; abandonnée (X) : elle disparaît simplement. */
export function removeTodo(id: string, done = false): void {
  mutate(S => {
    const t = S.todos.find(x => x.id === id);
    if (t && done) { S.done.push({ id: uid(), t: Date.now(), title: t.title }); addCoins(S, 1, 'Tâche : ' + t.title); }
    S.todos = S.todos.filter(x => x.id !== id);
  });
}

/* ---------- idées en vrac (même principe que les tâches, sans récompense) ---------- */
export function addIdea(title: string): void {
  const v = title.trim().slice(0, 120); if (!v) return;
  mutate(S => { S.ideas.push({ id: uid(), title: v }); });
}
export function removeIdea(id: string): void { mutate(S => { S.ideas = S.ideas.filter(t => t.id !== id); }); }

/* ---------- menu de la semaine ---------- */
/** Place une recette sur un jour (0 = lundi … 6 = dimanche) ou la remet dans la réserve (-1). Plusieurs recettes possibles par jour. */
export function setMenuDay(id: string, day: number): void {
  const week = keyOf('weekly', new Date());
  mutate(S => {
    const e = S.menu.find(m => m.id === id && m.week === week); if (!e) return;
    e.day = day;
  });
}
export function removeMenuEntry(id: string): void { mutate(S => { S.menu = S.menu.filter(m => m.id !== id); }); }
/** Nouvelle semaine : on retire les recettes des semaines passées. */
export function pruneMenu(): void {
  const week = keyOf('weekly', new Date());
  if (getState().menu.some(m => m.week !== week)) mutate(S => { S.menu = S.menu.filter(m => m.week === week); });
}

/* ---------- liste du lutin sérieux (cadeaux) ---------- */
export function addGiftPerson(name: string): void {
  const n = name.trim().slice(0, 60); if (!n) return;
  mutate(S => { if (!S.giftPeople.some(p => p.name.toLowerCase() === n.toLowerCase())) S.giftPeople.push({ id: uid(), name: n }); });
}
export function removeGiftPerson(id: string): void {
  mutate(S => { S.giftPeople = S.giftPeople.filter(p => p.id !== id); S.gifts = S.gifts.filter(g => g.pid !== id); });
}
export function addGift(pid: string, text: string): void {
  const t = text.trim().slice(0, 200); if (!t) return;
  mutate(S => { if (S.giftPeople.some(p => p.id === pid)) S.gifts.push({ id: uid(), pid, text: t, done: false }); });
}
export function toggleGift(id: string): void { mutate(S => { const g = S.gifts.find(x => x.id === id); if (g) g.done = !g.done; }); }
export function removeGift(id: string): void { mutate(S => { S.gifts = S.gifts.filter(g => g.id !== id); }); }

/* ---------- suivi du corps (poids / tour de taille) ---------- */
export const BODY_START = '2027-01-01'; // première saisie autorisée
/** Enregistre la pesée de la semaine en cours (remplace celle de la semaine si elle existe). Valeurs en dixièmes. Retourne false si refusé. */
export function saveMeasure(w: number | null, c: number | null): boolean {
  const now = new Date(), day = keyOf('daily', now), week = keyOf('weekly', now);
  if (day < BODY_START || (w == null && c == null)) return false;
  mutate(S => {
    const m: Measure = { id: week, week, day, w, c };
    const i = S.measures.findIndex(x => x.id === week);
    if (i >= 0) S.measures[i] = m; else S.measures.push(m);
  });
  return true;
}
export function removeMeasure(id: string): void { mutate(S => { S.measures = S.measures.filter(m => m.id !== id); }); }

/* ---------- rappels ---------- */
export function addReminder(at: string, text: string): void {
  const t = text.trim().slice(0, 200); if (!t || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at)) return;
  mutate(S => { S.reminders.push({ id: uid(), at, text: t }); });
}
export function removeReminder(id: string): void { mutate(S => { S.reminders = S.reminders.filter(r => r.id !== id); }); }

/* ---------- gains du jour (en centimes) ---------- */
export function addEarning(deltaCents: number): void {
  const day = keyOf('daily', new Date()), dev = deviceId(), id = day + '~' + dev;
  const total = dayTotal(getState().earnings, day);
  const d = deltaCents < 0 ? -Math.min(-deltaCents, total) : deltaCents; // jamais en dessous de 0 € sur la journée
  if (!d) return;
  mutate(S => {
    const e = S.earnings.find(x => x.id === id);
    if (e) e.c += d; else S.earnings.push({ id, day, dev, c: d });
  });
}

/* ---------- compteurs de séries (cigarettes, malices) ---------- */
export type CounterKey = 'smokes' | 'malices';
const CTR = { smokes: { pre: 'smoke', label: 'cigarette', toast: 'Série sans cigarette !', emoji: '🚭' }, malices: { pre: 'malice', label: 'malice', toast: 'Série sans malice !', emoji: '😇' } } as const;
export function addCount(key: CounterKey, delta: number, startOnly = false): void {
  const day = keyOf('daily', new Date()), dev = deviceId(), id = day + '~' + dev;
  const total = dayTotal(getState()[key], day);
  const d = delta < 0 ? -Math.min(-delta, total) : delta;
  if (!d && !startOnly) return;
  mutate(S => {
    const e = S[key].find(x => x.id === id);
    if (e) e.c += d; else S[key].push({ id, day, dev, c: d });
  });
}
/** 10 Kekocoins par série de 7 jours révolus sans événement (idempotent : un id déterministe par palier). */
export function checkRewards(key: CounterKey): void {
  const c = CTR[key];
  const { rewards } = smokeInfo(getState()[key], keyOf('daily', new Date()), c.pre);
  const have = new Set(getState().ledger.map(e => e.id));
  const todo = rewards.filter(r => !have.has(r.id));
  if (!todo.length) return;
  mutate(S => {
    todo.forEach(r => {
      if (S.ledger.some(e => e.id === r.id)) return;
      S.ledger.push({ id: r.id, t: Date.now(), d: 10, r: `Série de ${r.days} jours sans ${c.label}` });
    });
    S.coins = sumLedger(S.ledger);
  });
  toast({ title: c.toast, icon: { t: 'emoji', v: c.emoji } }, `${todo[todo.length - 1].days} jours sans ${c.label}`, 10 * todo.length);
  coinRain(18 + 10 * todo.length * 4);
}

/* ---------- thème (enregistré sur le compte) ---------- */
export function setTheme(theme: ThemeId): void { if (getState().prefs.theme !== theme) mutate(S => { S.prefs.theme = theme; }); }

/* ---------- boutique ---------- */
export function buyItem(id: string): void {
  const S0 = getState(), it = S0.shop.find(x => x.id === id);
  if (!it || S0.coins < it.price) return;
  if (!confirm(`Dépenser ${it.price} ${kc(it.price)} pour « ${it.title} » ?`)) return;
  mutate(S => {
    const x = S.shop.find(s => s.id === id)!;
    addCoins(S, -x.price, 'Achat : ' + x.title); x.count++;
    S.log.push({ id: uid(), t: Date.now(), title: x.title, price: x.price }); S.log = S.log.slice(-50);
  });
  const w = document.getElementById('wallet');
  coinFx(-it.price, w ? toRect(w.getBoundingClientRect()) : null);
  toast(it, 'Récompense débloquée !', -it.price);
}
export const openShop = (): void => openModal({ kind: 'shop' });

/* ---------- sauvegarde / import / effacement ---------- */
export function exportData(): void {
  const blob = new Blob([JSON.stringify(getState(), null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  const t = new Date(), p = (x: number) => String(x).padStart(2, '0');
  a.download = `succes-${t.getFullYear()}${p(t.getMonth() + 1)}${p(t.getDate())}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function importFile(f: File, done: () => void): void {
  const rd = new FileReader();
  rd.onload = () => {
    let o: ReturnType<typeof normalize> = null; try { const raw = JSON.parse(String(rd.result)); o = normalize(raw); if (o && !(raw && raw.prefs)) o.prefs = getState().prefs; } catch { /* fichier invalide */ }
    if (!o) alert('Fichier invalide.');
    else if (confirm('Remplacer toutes tes données actuelles (sur tous tes appareils synchronisés) par celles du fichier ?')) {
      o.sync = newSync(); o.sync.epoch = Date.now(); // « epoch » récent : les autres appareils adoptent ce contenu tel quel
      closeModal(); replaceState(o, true);
    }
    done();
  };
  rd.readAsText(f);
}
export function resetAll(): void {
  if (confirm('Tout effacer : succès, quêtes, tâches, boutique, Kekocoins, courses, recettes, gains, cigarettes, malices, rappels, menu, historique, liste du lutin et suivi du corps ? (Pense à exporter une sauvegarde avant.)')) {
    const s = emptyState(); s.sync.epoch = Date.now(); s.prefs = getState().prefs; // le thème est conservé
    closeModal(); replaceState(s, true);
  }
}

/* ---------- liste de courses & recettes ---------- */
/** Ajoute un article à la liste. Renvoie 'need-kind' si l'article est inconnu et que son type (Alimentaire / Autre) n'est pas encore choisi. */
export function addGrocery(name: string, kind?: IngKind): 'added' | 'exists' | 'need-kind' | 'empty' {
  const n = name.trim();
  if (!ingKey(n)) return 'empty';
  const ing = findIngredient(getState(), n);
  if (!ing && !kind) return 'need-kind';
  const ref = ing || mkIngredient(n, kind);
  const cur = getState().groceries.find(g => g.id === groceryId(ref.id));
  if (cur && !cur.checked) return 'exists';
  mutate(S => {
    if (!S.ingredients.some(i => i.id === ref.id)) S.ingredients.push(ref);
    const g = S.groceries.find(x => x.id === groceryId(ref.id));
    if (g) g.checked = false; else S.groceries.push({ id: groceryId(ref.id), ing: ref.id, checked: false });
  });
  return 'added';
}
export function toggleGrocery(id: string): void { mutate(S => { const g = S.groceries.find(x => x.id === id); if (g) g.checked = !g.checked; }); }
export function removeGrocery(id: string): void { mutate(S => { S.groceries = S.groceries.filter(g => g.id !== id); }); }
export function finishShopping(): void {
  const g = getState().groceries;
  if (!g.length || !g.every(x => x.checked)) return;
  mutate(S => { S.groceries = []; });
}
/** Ajoute à la liste tous les ingrédients des recettes choisies (sans doublon). Renvoie le nombre d'articles ajoutés. */
export function addRecipesToList(recipeIds: string[]): number {
  let added = 0;
  mutate(S => {
    const ids = new Set<string>();
    S.recipes.filter(r => recipeIds.includes(r.id)).forEach(r => r.ingredients.forEach(i => ids.add(i)));
    ids.forEach(ing => {
      if (!S.ingredients.some(i => i.id === ing)) return;
      const g = S.groceries.find(x => x.id === groceryId(ing));
      if (!g) { S.groceries.push({ id: groceryId(ing), ing, checked: false }); added++; }
      else if (g.checked) { g.checked = false; added++; }
    });
    // les recettes ajoutées rejoignent le menu de la semaine en cours
    const week = keyOf('weekly', new Date());
    S.menu = S.menu.filter(m => m.week === week);
    S.recipes.filter(r => recipeIds.includes(r.id)).forEach(r => {
      const id = week + '~' + r.id;
      if (!S.menu.some(m => m.id === id)) S.menu.push({ id, week, rid: r.id, title: r.title, day: -1 });
    });
  });
  return added;
}
/** Crée ou modifie une recette ; les ingrédients inconnus sont ajoutés au catalogue (et un article « Autre » utilisé en recette devient alimentaire). */
export function saveRecipe(id: string | undefined, title: string, names: string[]): void {
  mutate(S => {
    const ids: string[] = [];
    names.forEach(n => {
      const ref = mkIngredient(n);
      const have = S.ingredients.find(i => i.id === ref.id);
      if (!have) S.ingredients.push(ref); else if (have.kind !== 'food') have.kind = 'food';
      if (!ids.includes(ref.id)) ids.push(ref.id);
    });
    const r = id ? S.recipes.find(x => x.id === id) : undefined;
    if (r) { r.title = title; r.ingredients = ids; }
    else S.recipes.push({ id: 'r-' + uid(), title, ingredients: ids });
  });
}
export function deleteRecipe(id: string): void { mutate(S => { S.recipes = S.recipes.filter(r => r.id !== id); }); }
