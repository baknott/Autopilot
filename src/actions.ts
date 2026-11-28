import type { Rect, Status, Zone } from './types';
import { coinRain } from './lib/coinRain';
import { keyOf, PER, prevKeyOf } from './lib/periods';
import { addCoins, kc, newSync, nodeReward, normalize, sample, emptyState } from './lib/state';
import { attach, detach, isDesc, removeNode as rmNode, rootOf } from './lib/tree';
import { uid } from './lib/util';
import { getState, mutate, replaceState } from './store';
import { closeModal, coinFx, openModal, toast, toRect } from './ui';

/* ---------- succès ---------- */
export function setStatus(id: string, wanted: Status, rect: Rect): void {
  const n0 = getState().nodes[id]; if (!n0) return;
  const was = n0.status;
  const st: Status = wanted !== 'todo' && was === wanted ? 'todo' : wanted; // re-cliquer annule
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
  mutate(S => { detach(S, id); attach(S, id, tid, zone); S.active = rootOf(S, id); });
}
export function removeNode(id: string): void { mutate(S => rmNode(S, id)); }
export function setActive(id: string): void { if (getState().active !== id) mutate(S => { S.active = id; }); }
export function detachToNewTab(id: string): void {
  if (!getState().nodes[id]?.parent) return;
  mutate(S => { detach(S, id); S.roots.push(id); S.active = id; });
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
export function removeTodo(id: string): void { mutate(S => { S.todos = S.todos.filter(t => t.id !== id); }); }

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
    let o: ReturnType<typeof normalize> = null; try { o = normalize(JSON.parse(String(rd.result))); } catch { /* fichier invalide */ }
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
  if (confirm('Tout effacer : succès, quêtes, tâches, boutique et Kekocoins ? (Pense à exporter une sauvegarde avant.)')) {
    const s = emptyState(); s.sync.epoch = Date.now();
    closeModal(); replaceState(s, true);
  }
}
