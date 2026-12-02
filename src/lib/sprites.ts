import type { CSSProperties } from 'react';
import type { Icon, ThemeKey } from '../types';

export const PAL: Record<string, string> = { k: '#2b2b2b', w: '#ffffff', g: '#b5b5b5', G: '#6e6e6e', b: '#9b6a3a', d: '#5a3a1a', y: '#ffd23f', Y: '#d99a00', r: '#d63a3a', R: '#8f1f1f', c: '#4fe3e3', C: '#1f9aa8', l: '#58b34a', L: '#2f7a2a', o: '#f08a24', u: '#3f6fd8', m: '#9b4fd8', p: '#f4a6c0' };
export const SPR: Record<string, string[]> = {
  sword: ['.....gww', '....gww.', '...gww..', '.G.gw...', '..Gw....', '..bG....', '.bb.....', 'bb......'],
  pickaxe: ['..gggg..', '.gG..Gg.', 'gG.b..Gg', 'G..b...G', '...b....', '...b....', '...d....', '...d....'],
  heart: ['.rr..rr.', 'rwrrrrrr', 'rrrrrrrr', 'rrrrrrrR', '.rrrrrR.', '..rrrR..', '...rR...', '........'],
  star: ['...yy...', '...yy...', 'yyyyyyyy', '.yyyyyY.', '..yyyY..', '.yyyyyY.', '.yy..yY.', 'yY....Yy'],
  diamond: ['..cccc..', '.cwccCc.', 'cwcccCCc', '.cccCCc.', '..ccCC..', '...cC...', '........', '........'],
  book: ['.dddddd.', 'dbbbbbbd', 'dbyyyybd', 'dbbbbbbd', 'dbwwwwbd', 'dbwwwwbd', 'dbbbbbbd', '.dddddd.'],
  apple: ['....L...', '...Ll...', '.rrLlrr.', 'rwrrrrrr', 'rrrrrrrr', 'rrrrrrrR', '.rrrrrR.', '..RR.RR.'],
  house: ['...RR...', '..RRRR..', '.RRRRRR.', 'RRRRRRRR', '.wwwwww.', '.wbwwbw.', '.wbwwbw.', '.wbwwbw.'],
  key: ['.yyy....', 'y...y...', 'y...y...', '.yyy....', '..y.....', '..yy....', '..y.....', '..yy....'],
  coin: ['..yyyy..', '.yyyyyY.', 'yywyyyYY', 'yyyyyyYY', 'yyyyyyYY', 'yyyyyyYY', '.yyyyYY.', '..YYYY..'],
  dumbbell: ['........', '.g....g.', 'ggbbbbgg', 'GgbbbbgG', '.g....g.', '........', '........', '........'],
  flag: ['.rrrr...', '.rrrrrr.', '.rrrrR..', '.b......', '.b......', '.b......', '.b......', 'bbb.....'],
  tree: ['..llll..', '.llLlll.', 'llllllLl', '.lLllll.', '..llll..', '...bb...', '...bb...', '...dd...'],
  trophy: ['yyyyyyyy', 'y.yyyY.y', 'y.yyyY.y', '.yyyyYY.', '..yyYY..', '...yY...', '..yyYY..', '.yyyyYY.'],
  flame: ['...o....', '..oo....', '.ooo.o..', '.ooyoo..', 'oooyyoo.', 'oooyyooo', '.ooyyoo.', '..oooo..'],
};
export const EMOJIS = ['🏃', '🏋️', '🧘', '🚴', '🏊', '🚶', '😴', '🥗', '💧', '🚭', '📚', '🎓', '💼', '💻', '📞', '🤝', '📝', '🧠', '💡', '🎯', '🏆', '🚀', '⭐', '🔥', '💰', '🛒', '🏠', '🧹', '🌱', '🌍', '✈️', '🎨', '🎸', '🎮', '🍳', '🐶', '❤️', '⏰', '🗓️', '🎁'];

const spriteCache: Record<string, string> = {};
export function spriteURL(name: string): string {
  if (spriteCache[name]) return spriteCache[name];
  const rows = SPR[name] || SPR.star;
  const c = document.createElement('canvas'); c.width = 8; c.height = 8;
  const g = c.getContext('2d')!;
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); } }));
  return (spriteCache[name] = c.toDataURL());
}

export function okIcon(i: unknown): Icon {
  const x = i as { t?: unknown; v?: unknown } | null | undefined;
  if (x && x.t === 'px' && typeof x.v === 'string' && SPR[x.v]) return { t: 'px', v: x.v };
  if (x && x.t === 'emoji' && typeof x.v === 'string' && x.v.length <= 10) return { t: 'emoji', v: x.v };
  if (x && x.t === 'img' && typeof x.v === 'string' && x.v.startsWith('data:image/')) return { t: 'img', v: x.v };
  return { t: 'px', v: 'star' };
}

/* ---------- Textures de fond ---------- */
function rng(a: number) {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export const THEMES: Record<ThemeKey, { n: string; c: string[] }> = {
  stone: { n: 'Pierre', c: ['#7d7d7d', '#8a8a8a', '#6f6f6f', '#969696', '#767676'] },
  dirt: { n: 'Terre', c: ['#866043', '#79553a', '#8f6a4a', '#6d4b31', '#9b7653'] },
  wood: { n: 'Planches', c: ['#9c7a4a', '#a98652', '#8d6d40', '#b08e5a'] },
  nether: { n: 'Nether', c: ['#6f2b2b', '#7e3333', '#5f2323', '#8a3a3a', '#4e1c1c'] },
  end: { n: 'End', c: ['#dfe0a3', '#d4d594', '#c9ca86', '#e8e9b5'] },
};
export const THEME_KEYS = Object.keys(THEMES) as ThemeKey[];
export const isTheme = (k: unknown): k is ThemeKey => typeof k === 'string' && Object.prototype.hasOwnProperty.call(THEMES, k);

const tileCache: Record<string, string> = {};
function tileURL(th: ThemeKey): string {
  if (tileCache[th]) return tileCache[th];
  const cols = (THEMES[th] || THEMES.stone).c, r = rng(th.length * 977 + cols.length * 31);
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d')!;
  for (let y = 0; y < 16; y += 2) for (let x = 0; x < 16; x += 2) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y, 2, 2); }
  for (let i = 0; i < 14; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(Math.floor(r() * 16), Math.floor(r() * 16), 1, 1); }
  return (tileCache[th] = c.toDataURL());
}
/** Style CSS d'un fond texturé assombri. */
export function bgStyle(th: ThemeKey, dark: number, attachment = 'local,local'): CSSProperties {
  return {
    backgroundImage: `linear-gradient(rgba(0,0,0,${dark}),rgba(0,0,0,${dark})),url(${tileURL(th)})`,
    backgroundSize: 'auto,64px 64px',
    backgroundAttachment: attachment,
  };
}

/* ---------- Kekocoin 16×16 (pièce d'or + arête de poisson) ---------- */
const COIN_ROWS = [
  '....kkkkkkkk....',
  '..kkhhhhhhhhkk..',
  '.khhwyyyyyyyyYk.',
  '.khwyyyyyyyyyYk.',
  'khhyyyyyyyyyyYYk',
  'khyyyyyyyyyyyYYk',
  'khyyyyyyyyyyyYYk',
  'khyyyyyyyyyyyYYk',
  'khyyyyyyyyyyyYYk',
  'khyyyyyyyyyyyYYk',
  'khyyyyyyyyyyyYYk',
  'khyyyyyyyyyyyYYk',
  '.kyyyyyyyyyyYYk.',
  '.kYyyyyyyyyYYYk.',
  '..kkYYYYYYYYkk..',
  '....kkkkkkkk....'];
const COIN_PAL: Record<string, string> = { k: '#3a2205', h: '#ffe08a', w: '#fffbe0', y: '#e8a21f', Y: '#b36b0a' };
let coinData: string | null = null;
export function coinURL(): string {
  if (coinData) return coinData;
  const bone: Array<[number, number]> = [[3, 5], [4, 5], [2, 6], [4, 6], [2, 7], [3, 7], [4, 7], [2, 8], [3, 8], [4, 8], [3, 9], [4, 9], [13, 5], [12, 6], [12, 8], [13, 9]];
  for (let x = 5; x <= 12; x++) bone.push([x, 7]);
  for (let y = 4; y <= 10; y++) bone.push([6, y]);
  for (let y = 5; y <= 9; y++) bone.push([8, y]);
  for (let y = 6; y <= 8; y++) bone.push([10, y]);
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d')!;
  COIN_ROWS.forEach((r, y) => [...r].forEach((ch, x) => { if (COIN_PAL[ch]) { g.fillStyle = COIN_PAL[ch]; g.fillRect(x, y, 1, 1); } }));
  g.fillStyle = '#5c3606'; bone.forEach(([x, y]) => g.fillRect(x, y, 1, 1));
  return (coinData = c.toDataURL());
}

/* ---------- Paquet cadeau 16×16 ---------- */
let giftData: string | null = null;
export function giftURL(): string {
  if (giftData) return giftData;
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d')!;
  const R = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R(2, 8, 12, 8, '#2b2b2b'); R(3, 8, 10, 7, '#3f6fd8'); R(3, 8, 1, 7, '#7fa0f0'); R(12, 8, 1, 7, '#24408a'); R(3, 14, 10, 1, '#24408a');
  R(1, 4, 14, 5, '#2b2b2b'); R(2, 5, 12, 3, '#5a86e8'); R(2, 5, 12, 1, '#9bb8f5'); R(2, 7, 12, 1, '#2f55b0');
  R(7, 5, 2, 10, '#d63a3a'); R(8, 5, 1, 10, '#8f1f1f');
  R(2, 0, 5, 4, '#2b2b2b'); R(3, 1, 3, 2, '#d63a3a'); R(9, 0, 5, 4, '#2b2b2b'); R(10, 1, 3, 2, '#d63a3a');
  R(7, 1, 2, 4, '#d63a3a'); R(7, 1, 1, 1, '#ff8a8a'); R(8, 3, 1, 2, '#8f1f1f');
  return (giftData = c.toDataURL());
}

/* ---------- Livre enchanté 16×16 ---------- */
const BOOK_ROWS = [
  '.............s..',
  '...kkkkkkkkkkk..',
  '..kmmMMMMMMMMnk.',
  '..kmmMMMMMMMMnk.',
  '..kmmMMyyMMMMnk.',
  '..kmmMyyyyMMMnk.',
  '..kmmMMyyMMMMnk.',
  '..kmmMMMMMMMMnk.',
  's.kmmMMMMMMMMnk.',
  '..kmmMMMMMMMMnk.',
  '..kmmMMMMMMMMnk.',
  '..kmmMMMMMMMMnk.',
  '..kwwwwwwwwwwwk.',
  '..kWWWWWWWWWWWk.',
  '.s.kkkkkkkkkkk..',
  '................'];
const BOOK_PAL: Record<string, string> = { k: '#1a0f2e', m: '#7a3fc0', M: '#a56ae8', n: '#4b2080', w: '#f3e9d2', W: '#cdbf9a', y: '#ffd23f', s: '#e8c8ff' };
let bookData: string | null = null;
export function bookURL(): string {
  if (bookData) return bookData;
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d')!;
  BOOK_ROWS.forEach((r, y) => [...r].forEach((ch, x) => { if (BOOK_PAL[ch]) { g.fillStyle = BOOK_PAL[ch]; g.fillRect(x, y, 1, 1); } }));
  return (bookData = c.toDataURL());
}
