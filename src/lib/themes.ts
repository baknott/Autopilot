import type { ThemeId } from '../types';

export interface ThemeInfo { id: ThemeId; name: string; swatch: [string, string] }
export const THEME_LIST: ThemeInfo[] = [
  { id: 'classic', name: 'Classique', swatch: ['#8b8b8b', '#e8a21f'] },
  { id: 'backrooms', name: 'Backrooms', swatch: ['#cdbc5c', '#8a7a2c'] },
  { id: 'nether', name: 'Nether', swatch: ['#6f2b2b', '#e0701a'] },
  { id: 'ocean', name: 'Océan', swatch: ['#3f9488', '#7ff3e0'] },
  { id: 'forest', name: 'Forêt', swatch: ['#3a7d32', '#a98458'] },
];
export const isThemeId = (t: unknown): t is ThemeId => THEME_LIST.some(x => x.id === t);

function rng(a: number) {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function pixelTile(cols: string[], seed: number): string {
  const r = rng(seed), c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d')!;
  for (let y = 0; y < 16; y += 2) for (let x = 0; x < 16; x += 2) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y, 2, 2); }
  for (let i = 0; i < 14; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(Math.floor(r() * 16), Math.floor(r() * 16), 1, 1); }
  return c.toDataURL();
}
/** Papier peint des Backrooms : jaune sale, bandes verticales, petits motifs répétés. */
function backroomsTile(): string {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d')!;
  g.fillStyle = '#cdbc5c'; g.fillRect(0, 0, 32, 32);
  g.fillStyle = '#bfae4e'; g.fillRect(0, 0, 2, 32); g.fillRect(16, 0, 2, 32);
  g.fillStyle = '#d9c96c'; g.fillRect(2, 0, 1, 32); g.fillRect(18, 0, 1, 32);
  g.fillStyle = '#a8963f';
  for (const [x, y] of [[8, 6], [24, 22]]) { g.fillRect(x, y, 2, 2); g.fillRect(x - 2, y + 2, 2, 2); g.fillRect(x + 2, y + 2, 2, 2); g.fillRect(x, y + 4, 2, 2); }
  g.fillStyle = '#b7a547'; g.fillRect(8, 24, 2, 2); g.fillRect(24, 8, 2, 2);
  return c.toDataURL();
}
const TILES: Record<Exclude<ThemeId, 'classic'>, () => string> = {
  backrooms: backroomsTile,
  nether: () => pixelTile(['#6f2b2b', '#7e3333', '#5f2323', '#8a3a3a', '#4e1c1c'], 41),
  ocean: () => pixelTile(['#4aa595', '#3f9488', '#5cc0ad', '#58b8a6', '#388a80'], 7),
  forest: () => pixelTile(['#2f6b2a', '#3a7d32', '#285c25', '#44883a', '#2b6227', '#5a4a2a'], 19),
};
const cache: Partial<Record<ThemeId, string>> = {};

/** Applique un thème : l'attribut `data-theme` active les règles de themes.css, la texture est passée en variable CSS. */
export function applyTheme(id: ThemeId): void {
  const root = document.documentElement;
  if (id === 'classic') { root.removeAttribute('data-theme'); root.style.removeProperty('--wall'); return; }
  const url = cache[id] ?? (cache[id] = TILES[id]());
  root.style.setProperty('--wall', `url(${url})`);
  root.setAttribute('data-theme', id);
}
