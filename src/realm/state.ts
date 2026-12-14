// A realm's state: making one, looking things up in it, and the small sums everything else leans on.
import { SK, SKILL_PICKS, worth } from '../sim/data';
import type { Faction, Kind } from '../sim/types';
import { GUARDS, HALL_PAY, REALM, TB, classOf, people } from './data';
import { greywater } from './map';
import { ST, type Hero, type Realm, type RealmMap, type Side, type Site, type Stack, type Town } from './types';

/** A whole number from 0 to n - 1 off the realm's dice. */
export function roll(g: Realm, n: number): number {
  g.rng = (Math.imul(g.rng, 1664525) + 1013904223) >>> 0;
  return (g.rng >>> 8) % Math.max(1, n);
}

export const siteAt = (g: Realm, x: number, y: number): Site | undefined => g.sites.find((s) => !s.gone && s.x === x && s.y === y);
export const townOf = (g: Realm, site: number): Town | undefined => g.towns.find((t) => t.site === site);
export const heroAt = (g: Realm, x: number, y: number): Hero | undefined => g.heroes.find((h) => h.down === 0 && h.x === x && h.y === y);
/** A side's heroes standing on a tile, in the order they were hired. Heroes of one side may share a tile, in town or on the road. */
export const heroesAt = (g: Realm, owner: number, x: number, y: number): Hero[] => g.heroes.filter((h) => h.owner === owner && h.down === 0 && h.x === x && h.y === y);
export const heroesOf = (g: Realm, p: number): Hero[] => g.heroes.filter((h) => h.owner === p);
export const townsOf = (g: Realm, p: number): Town[] => g.towns.filter((t) => g.sites[t.site]!.owner === p);

/** A hero inside a town of its own side: it is behind the walls, and is fought only by an attack on the town. */
export function inOwnTown(g: Realm, h: Hero): boolean {
  const s = siteAt(g, h.x, h.y);
  return !!s && s.kind === ST.Town && s.owner === h.owner;
}

export const skillOf = (h: Hero, i: number): number => h.skills[i] ?? 0;
export const picked = (h: Hero): number => h.skills.reduce((s, v) => s + v, 0);
/** Skill picks a hero has waiting: one for each level past the first, less those it has made. */
export const picksWaiting = (h: Hero): number => Math.max(0, h.lvl - 1 - picked(h));
/** The two skills a hero's next pick offers: the same pairs as ever, round and round. */
export const offer = (h: Hero): readonly [number, number] => SKILL_PICKS[picked(h) % SKILL_PICKS.length]!;

export const mpOf = (h: Hero): number => Math.trunc((REALM.mp * (100 + REALM.logistics * skillOf(h, SK.logistics))) / 100);

/** What an army is worth, by the battlefield's own prices. */
export const worthOf = (army: readonly Stack[]): number => army.reduce((s, st) => s + worth(st.kind) * st.n, 0);
export const countOf = (army: readonly Stack[]): number => army.reduce((s, st) => s + st.n, 0);

export function give(army: Stack[], kind: Kind, n: number): void {
  if (n <= 0) return;
  const had = army.find((s) => s.kind === kind);
  if (had) had.n += n;
  else army.push({ kind, n });
}

/** Takes up to `n` of a kind out of an army, and says how many it took. */
export function take(army: Stack[], kind: Kind, n: number): number {
  const i = army.findIndex((s) => s.kind === kind);
  if (i < 0 || n <= 0) return 0;
  const got = Math.min(n, army[i]!.n);
  army[i]!.n -= got;
  if (army[i]!.n === 0) army.splice(i, 1);
  return got;
}

export const copyArmy = (army: readonly Stack[]): Stack[] => army.filter((s) => s.n > 0).map((s) => ({ kind: s.kind, n: s.n }));

/** The level of a town's best smithy on a side: what its soldiers' blades and mail are. */
export function arms(g: Realm, p: number): number {
  let best = 0;
  for (const t of townsOf(g, p)) best = Math.max(best, t.built[TB.smithy] ?? 0);
  return best;
}

/** What a side takes in each morning. */
export function income(g: Realm, p: number): { gold: number; crystal: number } {
  let gold = 0, crystal = 0;
  for (const t of townsOf(g, p)) gold += HALL_PAY[t.built[TB.hall] ?? 0] ?? 0;
  for (const s of g.sites) {
    if (s.owner !== p || s.gone) continue;
    if (s.kind === ST.Gold) gold += REALM.goldMine;
    else if (s.kind === ST.Crystal) crystal += REALM.crystalMine;
  }
  return { gold, crystal };
}

/** Marks a disc of tiles as seen by a side. */
function mark(side: Side, w: number, h: number, cx: number, cy: number, r: number): void {
  for (let y = Math.max(0, cy - r); y <= Math.min(h - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(w - 1, cx + r); x++) {
    const dx = x - cx, dy = y - cy;
    if (dx * dx + dy * dy <= r * r + r) {
      side.vis[y * w + x] = 1;
      side.seen[y * w + x] = 1;
    }
  }
}

/** Works out again what each side sees: round its heroes and towns, and the mines and lookouts that fly its flag. */
export function reveal(g: Realm): void {
  const { w, h } = g.map;
  for (const side of g.sides) {
    side.vis.fill(0);
    for (const hero of g.heroes) if (hero.owner === side.id && hero.down === 0) mark(side, w, h, hero.x, hero.y, sightOf(hero));
    for (const s of g.sites) {
      if (s.owner !== side.id || s.gone) continue;
      mark(side, w, h, s.x, s.y, s.kind === ST.Town ? REALM.townSight : s.kind === ST.Lookout ? REALM.lookoutSight : REALM.mineSight);
    }
  }
}

function newHero(g: Realm, owner: number, f: Faction, who: number, x: number, y: number, army: readonly Stack[]): Hero {
  const h: Hero = {
    id: g.heroes.length, owner, who, kind: people(f).hero, x, y, mp: REALM.mp, mpMax: REALM.mp, army: copyArmy(army),
    lvl: 1, xp: 0, skills: [], gx: -1, gy: -1, fog: false, then: [], with: -1, stance: 0, down: 0, chests: [],
  };
  g.heroes.push(h);
  return h;
}

/** Which of a side's three heroes are not yet in its service, in order. */
export const unhired = (g: Realm, owner: number): number[] => [0, 1, 2].filter((who) => !g.heroes.some((h) => h.owner === owner && h.who === who));

/**
 * A side's next hero, standing in one of its towns: the one asked for if it is still to be had, or else the
 * next in line. The first of a side comes with a full retinue; the hired, with half of one.
 */
export function addHero(g: Realm, owner: number, town: Town, want?: number): Hero {
  const side = g.sides[owner]!, s = g.sites[town.site]!;
  const free = unhired(g, owner), first = heroesOf(g, owner).length === 0;
  const who = want !== undefined && free.includes(want) ? want : free[0] ?? heroesOf(g, owner).length;
  const army = people(side.people).retinue.map((st) => ({ kind: st.kind, n: first ? st.n : Math.max(1, Math.trunc(st.n / 2)) }));
  return newHero(g, owner, side.people, who, s.x, s.y, army);
}

/** How far a hero sees on the road, in tiles: a Ranger further. */
export const sightOf = (h: Hero): number => REALM.heroSight + classOf(h.who).sight;

/** A new game: each side in its town with a hero, a week's swordsmen waiting, and the country under fog. */
export function createRealm(seed: number, map: RealmMap = greywater(), peoples: readonly Faction[] = ['knight', 'knight']): Realm {
  const n = map.w * map.h;
  const g: Realm = {
    seed, rng: (seed * 2654435761) >>> 0, day: 1, map, sites: [], towns: [], heroes: [], winner: -1,
    sides: peoples.map((f, id) => ({
      id, people: f, gold: REALM.startGold, crystal: REALM.startCrystal, seen: new Uint8Array(n), vis: new Uint8Array(n), out: false,
      stats: { gold: 0, crystal: 0, fights: 0, won: 0, lost: 0, taken: 0 },
    })),
  };
  map.sites.forEach((d, id) => {
    g.sites.push({
      id, kind: d.kind, x: d.x, y: d.y, tier: d.tier, owner: d.kind === ST.Town ? d.side : -1, gone: false, name: d.name, turn: d.turn,
      guards: d.guard >= 0 ? GUARDS[d.guard]!.map((s) => ({ kind: s.kind, n: s.n })) : [],
    });
  });
  for (const s of g.sites) {
    if (s.kind !== ST.Town) continue;
    const P = people(g.sides[Math.max(0, s.owner)]!.people);
    const built = P.buildings.map(() => 0);
    for (const [b, lvl] of P.start) built[b] = lvl;
    const pool = P.creatures.map((c, slot) => (P.buildings.some((b, i) => b.dwelling === slot && built[i]! > 0) ? c.growth : 0));
    g.towns.push({ site: s.id, people: g.sides[Math.max(0, s.owner)]!.people, built, pool, garrison: [], builtOn: 0 });
  }
  // One hero for each side in turn, so the same hero has its place in the list on either side.
  for (const side of g.sides) {
    const t = townsOf(g, side.id)[0];
    if (t) addHero(g, side.id, t);
  }
  reveal(g);
  return g;
}

/** A checksum of everything the rules go by. Two realms that agree on it are the same realm. */
export function hashRealm(g: Realm): number {
  let h = 0x811c9dc5;
  const mix = (v: number) => {
    h ^= v & 0xffff;
    h = Math.imul(h, 0x01000193);
    h ^= (v >>> 16) & 0xffff;
    h = Math.imul(h, 0x01000193);
  };
  const army = (a: readonly Stack[]) => {
    mix(a.length);
    for (const s of a) mix(s.kind * 4096 + s.n);
  };
  mix(g.day);
  mix(g.rng);
  mix(g.winner + 2);
  for (const s of g.sides) {
    mix(s.gold);
    mix(s.crystal + (s.out ? 65536 : 0));
    let seen = 0;
    for (let i = 0; i < s.seen.length; i++) seen += s.seen[i]!;
    mix(seen);
  }
  for (const s of g.sites) {
    mix(s.owner + 2 + (s.gone ? 8 : 0));
    army(s.guards);
  }
  for (const t of g.towns) {
    for (const b of t.built) mix(b);
    for (const p of t.pool) mix(p);
    army(t.garrison);
    mix(t.builtOn);
  }
  for (const hero of g.heroes) {
    mix(hero.x * 256 + hero.y);
    mix(hero.mp);
    mix(hero.lvl * 65536 + hero.xp);
    mix((hero.gx + 1) * 256 + hero.gy + 1);
    mix(hero.with + 2 + hero.then.length * 16 + (hero.fog ? 256 : 0));
    for (const t of hero.then) mix(t.x * 512 + t.y * 2 + (t.fog ? 1 : 0));
    mix(hero.down * 4 + hero.stance);
    for (const v of hero.skills) mix(v ?? 0);
    for (const c of hero.chests) mix(c + 7);
    army(hero.army);
  }
  return h >>> 0;
}
