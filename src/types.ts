export type IconKind = 'px' | 'emoji' | 'img';
export interface Icon { t: IconKind; v: string }
export type Frame = 'task' | 'goal' | 'challenge';
export type Status = 'todo' | 'done' | 'fail';
export type ThemeKey = 'stone' | 'dirt' | 'wood' | 'nether' | 'end';
export type ThemeId = 'classic' | 'backrooms' | 'nether' | 'ocean' | 'forest';
export interface Prefs { theme: ThemeId }
export type Period = 'daily' | 'weekly' | 'monthly';
export type Zone = 'child' | 'before' | 'after';

export interface TreeNode {
  id: string; title: string; desc: string; icon: Icon; frame: Frame; status: Status;
  doneAt: number | null; parent: string | null; children: string[]; bg: ThemeKey; paid: number; reward: number;
  /** Liaisons : prérequis supplémentaires (en plus du parent) qui doivent être réalisés avant celui-ci. */
  needs: string[];
}
export interface Quest {
  id: string; title: string; desc: string; icon: Icon; period: Period;
  last: string | null; streak: number; pLast: string | null; pStreak: number; total: number;
}
export interface ShopItem { id: string; title: string; desc: string; icon: Icon; price: number; count: number }
export interface LogEntry { id: string; t: number; title: string; price: number }
export interface Todo { id: string; title: string }
export interface LedgerEntry { id: string; t: number; d: number; r: string }
export interface SyncMeta {
  u: Record<string, number>;
  h: Record<string, string>;
  tomb: Record<string, number>;
  epoch: number;
  freshSig: string | null;
}
export interface AppState {
  nodes: Record<string, TreeNode>;
  roots: string[];
  active: string | null;
  quests: Quest[];
  coins: number;
  shop: ShopItem[];
  log: LogEntry[];
  todos: Todo[];
  ideas: Todo[];
  earnings: Earning[];
  /** Cigarettes fumées : mêmes compteurs jour/appareil que les gains (c = nombre de cigarettes). */
  smokes: Earning[];
  /** Compteur « Malices » (même principe que les cigarettes). */
  malices: Earning[];
  reminders: Reminder[];
  menu: MenuEntry[];
  done: DoneTask[];
  giftPeople: GiftPerson[];
  gifts: GiftIdea[];
  measures: Measure[];
  prefs: Prefs;
  ledger: LedgerEntry[];
  ingredients: Ingredient[];
  recipes: Recipe[];
  groceries: GroceryItem[];
  sync: SyncMeta;
}

export type IngKind = 'food' | 'other';
/** Catalogue d'ingrédients / articles connus (id déterminé par le nom : identique sur tous les appareils). */
export interface Ingredient { id: string; name: string; kind: IngKind }
export interface Recipe { id: string; title: string; ingredients: string[] }
/** Un article de la liste de courses (id = « g- » + id de l'ingrédient : pas de doublon possible). */
export interface GroceryItem { id: string; ing: string; checked: boolean }

/** Gain du jour saisi depuis un appareil (en centimes). Un compteur par jour ET par appareil : le total du jour = la somme,
 *  donc deux appareils qui saisissent en même temps ne s'écrasent jamais. */
export interface Earning { id: string; day: string; dev: string; c: number }

/** Rappel : date/heure locale « AAAA-MM-JJTHH:MM » (minutes multiples de 5). */
export interface Reminder { id: string; at: string; text: string }

/** Recette du menu d'une semaine (week = lundi « AAAA-MM-JJ »). day : 0 = lundi … 6 = dimanche, -1 = pas encore placée. */
export interface MenuEntry { id: string; week: string; rid: string; title: string; day: number }

/** Tâche simple terminée (historique consultable depuis le menu). t = horodatage en ms. */
export interface DoneTask { id: string; t: number; title: string }

/** « Liste du lutin sérieux » : un proche, et les idées de cadeaux notées pour lui (done = déjà offert/acheté, grisé). */
export interface GiftPerson { id: string; name: string }
export interface GiftIdea { id: string; pid: string; text: string; done: boolean }

/** Pesée hebdomadaire : une seule saisie par semaine (id = lundi de la semaine). w = poids en dixièmes de kg, c = tour de taille en dixièmes de cm (null = non saisi). */
export interface Measure { id: string; week: string; day: string; w: number | null; c: number | null }

export interface Rect { left: number; top: number; right: number; bottom: number; width: number; height: number }

export interface CloudUser { uid: string; email?: string | null; name?: string | null }
export interface CloudAdapter {
  onAuth(cb: (u: CloudUser | null) => void): () => void;
  signIn(): Promise<unknown>;
  signOut(): Promise<unknown>;
  /** Lit le document, laisse `fn` calculer la nouvelle version (ou null = ne rien écrire), puis l'écrit. */
  update(uid: string, fn: (cur: string | null) => string | null, by: string): Promise<unknown>;
  subscribe(uid: string, cb: (data: string | null, by: string | null) => void, onErr: (e: unknown) => void): () => void;
}
declare global {
  interface Window { __cloudAdapter?: CloudAdapter }
}
