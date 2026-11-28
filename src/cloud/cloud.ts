import { useSyncExternalStore } from 'react';
import type { AppState, CloudAdapter, CloudUser } from '../types';
import { emptyState, newSync, stateSig } from '../lib/state';
import { errText, parseRemote, reconcile, wireStr } from '../lib/sync';
import { rootOf } from '../lib/tree';
import { createStore, uid } from '../lib/util';
import { getState, persist, replaceState, UKEY } from '../store';
import { closePop, isModalOpen } from '../ui';

export type CloudState = 'load' | 'na' | 'out' | 'sync' | 'ok' | 'err';
export interface CloudStatus { state: CloudState; msg: string; last: Date | null; user: CloudUser | null }

const status = createStore<CloudStatus>({ state: 'load', msg: '', last: null, user: null });
export const useCloudStatus = () => useSyncExternalStore(status.subscribe, status.get);

/** Contrôleur de synchronisation multi-appareils (voir lib/sync.ts pour la fusion). */
class CloudController {
  private ad: CloudAdapter | null = null;
  private user: CloudUser | null = null;
  private cid = uid() + uid();               // identifiant de cet appareil/onglet (pour ignorer ses propres écritures)
  private t: ReturnType<typeof setTimeout> | undefined;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private busy = false;
  private again = false;
  private unsub: (() => void) | null = null;
  private pending: AppState | null = null;
  private started = false;

  init(ad: CloudAdapter | null): void {
    if (this.started) return;
    this.started = true;
    this.ad = ad;
    if (!ad) { this.set('na'); return; }
    this.set('out');
    ad.onAuth(u => { void this.onUser(u); });
  }
  private set(s: CloudState, msg?: string): void {
    const cur = status.get();
    status.set({ state: s, msg: msg || '', last: s === 'ok' ? new Date() : cur.last, user: this.user });
  }
  private async onUser(u: CloudUser | null): Promise<void> {
    if (this.unsub) { try { this.unsub(); } catch { /* ignore */ } this.unsub = null; }
    if (!u) { this.user = null; this.set('out'); return; }
    let prev: string | null = null; try { prev = localStorage.getItem(UKEY); } catch { /* ignore */ }
    if (prev && prev !== u.uid) {
      if (!confirm('Un autre compte était connecté sur cet appareil. Remplacer les données de cet appareil par celles de ce compte ?')) {
        try { await this.ad!.signOut(); } catch { /* ignore */ }
        return;
      }
      const fresh = emptyState(); fresh.sync = newSync();
      fresh.sync.freshSig = stateSig(fresh); // vide = « intact » : on prendra le contenu du cloud
      replaceState(fresh, false);
    }
    try { localStorage.setItem(UKEY, u.uid); } catch { /* ignore */ }
    this.user = u;
    this.set('sync');
    await this.push();
    if (this.user === u) this.unsub = this.ad!.subscribe(u.uid, (str, by) => this.onRemote(str, by), e => this.set('err', errText(e)));
  }
  private onRemote(str: string | null, by: string | null): void {
    if (!str || by === this.cid) return;
    const remote = parseRemote(str); if (!remote) return;
    const m = reconcile(getState(), remote); if (!m) return;
    this.adopt(m);
    if (wireStr(m) !== wireStr(remote)) this.touch(); // il reste des modifications locales à envoyer
  }
  private adopt(m: AppState): void {
    const cur = getState();
    if (wireStr(m) === wireStr(cur)) return;
    if (isModalOpen()) { this.pending = m; return; } // fenêtre ouverte : on applique à sa fermeture
    const keep = cur.active;
    m.active = keep && m.nodes[keep] ? rootOf(m, keep) : (m.roots[0] || null);
    closePop();
    replaceState(m, false);
  }
  /** À appeler quand une fenêtre se ferme : applique la version du cloud mise en attente. */
  flush(): void {
    const m = this.pending; this.pending = null;
    if (m) { const mm = reconcile(getState(), m); if (mm) this.adopt(mm); }
  }
  /** Planifie un envoi (anti-rebond). */
  touch(): void {
    if (!this.user) return;
    if (status.get().state === 'ok') this.set('sync');
    clearTimeout(this.t); this.t = setTimeout(() => { void this.push(); }, 900);
  }
  private async push(): Promise<void> {
    if (!this.user || !this.ad) return;
    if (this.busy) { this.again = true; return; }
    this.busy = true; this.set('sync');
    try {
      persist();
      let result: AppState | null = null, used: AppState | null = null;
      await this.ad.update(this.user.uid, cur => {
        const remote = cur ? parseRemote(cur) : null;
        if (cur && !remote) throw new Error('données du cloud illisibles');
        used = getState();
        result = reconcile(used, remote);
        if (!result) return null;
        const out = wireStr(result);
        if (out.length > 900000) throw new Error('données trop volumineuses pour la synchronisation');
        return out === cur ? null : out;
      }, this.cid);
      if (result && result !== used) { const m = reconcile(getState(), result); if (m) this.adopt(m); }
      this.set('ok');
    } catch (e) {
      this.set('err', errText(e));
      clearTimeout(this.retry); this.retry = setTimeout(() => this.touch(), 20000);
    } finally {
      this.busy = false;
      if (this.again) { this.again = false; this.touch(); }
    }
  }
  async signIn(): Promise<void> {
    try { await this.ad!.signIn(); }
    catch (e) {
      const c = (e as { code?: string } | null)?.code;
      if (c !== 'auth/popup-closed-by-user' && c !== 'auth/cancelled-popup-request') alert('Connexion impossible : ' + errText(e));
    }
  }
  async signOut(): Promise<void> {
    if (confirm('Se déconnecter ? Tes données restent sur cet appareil mais ne seront plus synchronisées.')) { try { await this.ad!.signOut(); } catch { /* ignore */ } }
  }
}
export const Cloud = new CloudController();
