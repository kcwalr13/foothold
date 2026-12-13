// A realm in progress, kept on the phone every morning and whenever the app is left: a slow game is put down
// and picked up many times. A realm is plain numbers, so it is kept whole.
import { realmMap } from '../../realm/map';
import type { Realm } from '../../realm/types';

const KEY = 'foothold.realm';

export interface SavedRealm {
  v: 1;
  commit: string;
  level: number;
  /** The opponent's own taste: the same realm resumed plays on as it would have. */
  whim: number;
  /** The realm, with its map left out (it is drawn again from its id) and what each side has seen packed small. */
  realm: Omit<Realm, 'map' | 'sides'> & { map: string; sides: (Omit<Realm['sides'][number], 'seen' | 'vis'> & { seen: string; vis: string })[] };
  cam: { x: number; y: number; zoom: number };
  sel: number;
}

/** A row of 0s and 1s as text: one character for every six tiles. */
function pack(a: Uint8Array): string {
  let out = '';
  for (let i = 0; i < a.length; i += 6) {
    let v = 0;
    for (let k = 0; k < 6; k++) v |= (a[i + k] ?? 0) << k;
    out += String.fromCharCode(48 + v);
  }
  return out;
}
function unpack(s: string, n: number): Uint8Array {
  const a = new Uint8Array(n);
  for (let i = 0; i < n; i++) a[i] = ((s.charCodeAt(Math.floor(i / 6)) - 48) >> (i % 6)) & 1;
  return a;
}

export function saveRealm(g: Realm, level: number, whim: number, cam: SavedRealm['cam'], sel: number, commit: string): void {
  if (g.winner !== -1) return clearRealm();
  const saved: SavedRealm = {
    v: 1, commit, level, whim, cam: { ...cam }, sel,
    realm: { ...g, map: g.map.id, sides: g.sides.map((s) => ({ ...s, seen: pack(s.seen), vis: pack(s.vis) })) },
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Private browsing or a full store: the realm simply isn't kept.
  }
}

export function loadRealm(): SavedRealm | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SavedRealm | null;
    if (!v || v.v !== 1 || !v.realm || typeof v.realm.day !== 'number' || !Array.isArray(v.realm.heroes) || !Array.isArray(v.realm.sides)) return null;
    return v;
  } catch {
    return null;
  }
}

/** The realm a save holds, whole again; or null if this build's map has changed under it. */
export function wake(s: SavedRealm): Realm | null {
  const map = realmMap(s.realm.map);
  const n = map.w * map.h;
  if (map.id !== s.realm.map || s.realm.sites.length !== map.sites.length) return null;
  return {
    ...s.realm, map,
    // (A realm kept by a build from before roads had stops, or heroes company, has neither.)
    heroes: s.realm.heroes.map((h) => ({ ...h, then: Array.isArray(h.then) ? h.then : [], with: typeof h.with === 'number' ? h.with : -1, fog: h.fog === true })),
    sides: s.realm.sides.map((side) => ({ ...side, seen: unpack(side.seen, n), vis: unpack(side.vis, n) })),
  };
}

export function clearRealm(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing kept, nothing to clear.
  }
}
