// A realm in progress, kept on the phone every morning and whenever the app is left: a slow game is put down
// and picked up many times. A realm is plain numbers, so it is kept whole.
import { REALM, growGuards } from '../../realm/data';
import { realmMap } from '../../realm/map';
import type { RealmMap } from '../../realm/types';
import { buried, newSite, shrined } from '../../realm/state';
import type { Cmd } from '../../hex/types';
import type { Order, Outcome, Realm } from '../../realm/types';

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
  /** What the rival decided at the dawn of the morning the realm was put down in, if it was put down in one. */
  plot?: Order[] | null;
  /**
   * The country, when it was made from a seed: kept whole with the realm that is played in it, so that a later
   * build that makes countries differently still picks the realm up where it was put down. (A map drawn by hand
   * is drawn again from its id.)
   */
  land?: PackedMap;
  /** Whether the realm was put down in the middle of a day: it is kept as the day began, orders given, and played on from there (`DayKept`). */
  playing?: boolean;
}

/** A day in progress: how the battles fought by hand in it came out, and the commands given in the one that was going on. */
export interface DayKept { day: number; outs: Outcome[]; cmds: Cmd[] }
const DAY = 'foothold.realm.day';
export function saveDay(d: DayKept): void {
  try { localStorage.setItem(DAY, JSON.stringify(d)); } catch { /* as with the realm itself */ }
}
/** The day that goes with a realm put down on it, or an empty one: then it is played from its beginning. */
export function loadDay(day: number): DayKept {
  try {
    const d = JSON.parse(localStorage.getItem(DAY) ?? 'null') as DayKept | null;
    if (d && d.day === day && Array.isArray(d.outs) && Array.isArray(d.cmds)) return d;
  } catch { /* nothing kept */ }
  return { day, outs: [], cmds: [] };
}

/** A country packed small: a character to a tile for the ground, the biome and the region, and roads as whole tiles. */
export interface PackedMap {
  id: string; name: string; w: number; h: number; ground: string; biome: string; region: string;
  sites: RealmMap['sites']; roads: number[][]; labels: RealmMap['labels']; regions: RealmMap['regions']; ways: RealmMap['ways'];
}
const chars = (a: Uint8Array): string => {
  let out = '';
  for (let i = 0; i < a.length; i += 4096) out += String.fromCharCode(...Array.from(a.subarray(i, i + 4096), (v) => 48 + v));
  return out;
};
const bytes = (s: string, n: number): Uint8Array => {
  const a = new Uint8Array(n);
  for (let i = 0; i < n && i < s.length; i++) a[i] = s.charCodeAt(i) - 48;
  return a;
};
export function packMap(m: RealmMap): PackedMap {
  return {
    id: m.id, name: m.name, w: m.w, h: m.h, ground: chars(m.ground), biome: chars(m.biome), region: chars(m.region), sites: m.sites, labels: m.labels, regions: m.regions, ways: m.ways,
    // A road is kept by the tiles it runs through (the painter draws it through the middle of each).
    roads: m.roads.map((r) => r.flatMap((p) => [Math.floor(p.x), Math.floor(p.y)])),
  };
}
export function unpackMap(p: PackedMap): RealmMap | null {
  const n = p.w * p.h;
  if (!(n > 0) || typeof p.ground !== 'string' || p.ground.length !== n || p.biome.length !== n || !Array.isArray(p.sites) || !Array.isArray(p.roads)) return null;
  return {
    id: p.id, name: p.name, w: p.w, h: p.h, ground: bytes(p.ground, n), biome: bytes(p.biome, n), region: bytes(p.region ?? '', (p.region ?? '').length), sites: p.sites,
    labels: p.labels ?? [], regions: p.regions ?? [], ways: p.ways ?? [],
    roads: p.roads.map((r) => {
      const out: { x: number; y: number }[] = [];
      for (let i = 0; i + 1 < r.length; i += 2) out.push({ x: r[i]! + 0.5, y: r[i + 1]! + 0.5 });
      return out;
    }),
  };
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

/** A country is packed once and kept: it does not change, and a realm is kept every morning. */
const PACKED = new WeakMap<RealmMap, PackedMap>();
function packed(m: RealmMap): PackedMap {
  let p = PACKED.get(m);
  if (!p) PACKED.set(m, (p = packMap(m)));
  return p;
}

export function saveRealm(g: Realm, level: number, whim: number, cam: SavedRealm['cam'], sel: number, commit: string, plot: Order[] | null = null, playing = false): void {
  if (g.winner !== -1) return clearRealm();
  const saved: SavedRealm = {
    v: 1, commit, level, whim, cam: { ...cam }, sel, plot, playing,
    realm: { ...g, map: g.map.id, sides: g.sides.map((s) => ({ ...s, seen: pack(s.seen), vis: pack(s.vis) })) },
    land: g.map.regions.length > 0 ? packed(g.map) : undefined,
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

/**
 * The realm a save holds, whole again; or null if this build's map is not the one it was played on. A map may
 * have gained places since (they are added at the end of its list): a realm kept before they were there wakes
 * with them on it as they would stand by now, their wild things grown by the weeks that have passed.
 */
export function wake(s: SavedRealm): Realm | null {
  // A country made from a seed comes out of the save as it went in; a map drawn by hand is drawn again.
  const map = s.land ? unpackMap(s.land) : /^gen/.test(s.realm.map) ? null : realmMap(s.realm.map);
  if (!map) return null;
  const n = map.w * map.h, had = s.realm.sites.length;
  if (map.id !== s.realm.map || had > map.sites.length) return null;
  if (s.realm.sites.some((q, i) => q.kind !== map.sites[i]!.kind || q.x !== map.sites[i]!.x || q.y !== map.sites[i]!.y)) return null;
  const lies = buried(map, s.realm.seed), teach = shrined(map, s.realm.seed), weeks = Math.floor((s.realm.day - 1) / REALM.week);
  const sites = s.realm.sites.map((q) => ({ ...q, items: Array.isArray(q.items) ? q.items : [], spell: typeof q.spell === 'number' ? q.spell : -1 }));
  for (let id = had; id < map.sites.length; id++) {
    const site = newSite(map.sites[id]!, id, lies[id]!, teach[id]!);
    for (let w = 0; w < weeks; w++) growGuards(site.guards, w + 2);
    sites.push(site);
  }
  return {
    ...s.realm, map, sites,
    // (A realm kept by a build from before roads had stops, heroes company, anyone anything to carry, or magic, has none.)
    heroes: s.realm.heroes.map((h) => ({
      ...h, ranks: Array.isArray(h.ranks) ? h.ranks : [1, 0, 0, 0], then: Array.isArray(h.then) ? h.then : [], with: typeof h.with === 'number' ? h.with : -1, fog: h.fog === true, hunt: typeof h.hunt === 'number' ? h.hunt : -1, items: Array.isArray(h.items) ? h.items : [],
      mana: typeof h.mana === 'number' ? h.mana : REALM.mana + REALM.manaLvl * (h.lvl - 1), spells: Array.isArray(h.spells) ? h.spells : [],
      wind: typeof h.wind === 'number' ? h.wind : 0, eye: typeof h.eye === 'number' ? h.eye : 0,
    })),
    // (A realm kept by a build from before a side remembered whom it had seen has met nobody.)
    sides: s.realm.sides.map((side) => ({ ...side, seen: unpack(side.seen, n), vis: unpack(side.vis, n), met: Array.isArray(side.met) ? side.met : [],
      // (And one from before timber and iron has what a new realm begins with.)
      timber: typeof side.timber === 'number' ? side.timber : REALM.startTimber, iron: typeof side.iron === 'number' ? side.iron : REALM.startIron,
      // (And from before anybody studied.)
      lore: typeof side.lore === 'number' ? side.lore : 0, study: typeof side.study === 'number' ? side.study : -1, known: Array.isArray(side.known) ? side.known : [],
    })),
  };
}

export function clearRealm(): void {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(DAY);
  } catch {
    // Nothing kept, nothing to clear.
  }
}
