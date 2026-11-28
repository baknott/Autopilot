export const uid = (): string => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
export const cloneJ = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T;
export const p2 = (x: number): string => String(x).padStart(2, '0');

/** JSON à clés triées : même contenu => même texte, quel que soit l'appareil. */
export function canon(v: unknown): string {
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return '{' + Object.keys(o).sort().filter(k => o[k] !== undefined).map(k => JSON.stringify(k) + ':' + canon(o[k])).join(',') + '}';
  }
  return JSON.stringify(v);
}

/** cyrb53 */
export function hash(str: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export function createStore<T>(init: T) {
  let v = init;
  const subs = new Set<() => void>();
  return {
    get: (): T => v,
    set(n: T | ((p: T) => T)) {
      v = typeof n === 'function' ? (n as (p: T) => T)(v) : n;
      subs.forEach(f => f());
    },
    subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  };
}
