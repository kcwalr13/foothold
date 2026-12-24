// A realm's state: making one, looking things up in it, and the small sums everything else leans on.
import { plainOf, worth, type Faction, type Kind } from '../kinds';
import { SK } from './skills';
import { gains, type Cap, type Totals } from './trees';
import { loreOf } from './lore';
import { GOING } from './path';
import { ARTIFACTS, DWELLINGS, GUARDS, HALL_PAY, HOLD_BUILT, HONES, PLAYABLE, REALM, SPELLS, TB, bettered, classOf, creatureCost, people, type Creature, type Purse } from './data';
import { greywater, speck } from './map';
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

/** Everything a hero's ranks have given it (`trees.ts`). */
export const gainsOf = (h: Hero): Totals => gains(classOf(h.kind, h.who).spec, h.ranks);
/** How ground goes for a hero (`GOING` in path.ts). */
export const goingOf = (h: Hero): number => { const L = loreOf(h.lore); return (hasCap(h, 'pathfinder') ? GOING.easy : 0) + (L.roads ? GOING.roads : 0) + (L.tracks ? GOING.tracks : 0); };
/** Whether a hero has a capstone. */
export const hasCap = (h: Hero, c: Cap): boolean => gainsOf(h).caps.includes(c);
/** How much of a skill a hero has learnt itself: by its ranks, and by picks made before there were any. */
export const learntOf = (h: Hero, i: number): number => (h.skills[i] ?? 0) + gainsOf(h).skills[i]!;
/** How good a hero is at a skill: what it has learnt, and what the artifacts it carries are worth. Every rule reads this. */
export function skillOf(h: Hero, i: number): number {
  let n = learntOf(h, i);
  for (const id of h.items) for (const [sk, picks] of ARTIFACTS[id]?.skills ?? []) if (sk === i) n += picks;
  return n;
}
/** A hero's eight skills as the battlefield is told them: learnt and carried together. */
export const skillsOf = (h: Hero): number[] => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => skillOf(h, i));
/** Ranks a hero has taken (the one it began with left out), and picks from before there were ranks. */
export const picked = (h: Hero): number => h.ranks.reduce((s, v) => s + v, 0) - 1 + h.skills.reduce((s, v) => s + v, 0);
/** Ranks a hero has waiting: one for each level past the first, less those it has made. */
export const picksWaiting = (h: Hero): number => Math.max(0, h.lvl - 1 - picked(h));
/** What a spell of the road costs a hero to cast: The Way Home nothing, for one that is gone by morning. */
export const castCost = (h: Hero, id: number): number => (SPELLS[id]!.home && hasCap(h, 'home') ? 0 : Math.max(1, SPELLS[id]!.cost - loreOf(h.lore).thrift));
/** How many spells a hero can know. */
export const spellRoom = (h: Hero): number => REALM.spells + loreOf(h.lore).spells;

/** A day's march: Logistics, what it carries, and a Tailwind if one was cast this morning. */
export const mpOf = (h: Hero): number => Math.trunc((REALM.mp * (100 + REALM.logistics * skillOf(h, SK.logistics) + h.wind + classOf(h.kind, h.who).march + gainsOf(h).march + loreOf(h.lore).march)) / 100);
/** The mana a hero can hold: more with every level. */
export const manaOf = (h: Hero): number => REALM.mana + REALM.manaLvl * (h.lvl - 1) + classOf(h.kind, h.who).mana + gainsOf(h).mana + loreOf(h.lore).mana + REALM.sorceryMana * skillOf(h, SK.sorcery);

/**
 * Which spells a game teaches where, by its seed. The first circle is shuffled: Fireball and the first three of
 * the rest are what a Mages' Tower teaches at its first level, and the others are taught by the map's shrines,
 * in turn. The second level of a tower teaches the second circle, and the third the third. Both sides' towers
 * teach the same, and a shrine and its twin: the two ends of the map have the same magic to find.
 */
export function taught(seed: number): { tower: number[][]; shrines: number[] } {
  const circle = (c: number) => SPELLS.map((sp, i) => ({ sp, i })).filter(({ sp }) => sp.circle === c).map(({ i }) => i);
  const fire = SPELLS.findIndex((sp) => sp.key === 'fireball'), first = circle(1).filter((i) => i !== fire).sort((a, b) => speck(a, 91, seed) - speck(b, 91, seed) || a - b);
  return { tower: [[...first.slice(0, 3), fire], circle(2), circle(3)], shrines: first.slice(3) };
}

/** The spells a town's Mages' Tower teaches, at the level it stands at. */
export function towerSpells(g: Realm, t: Town): number[] {
  const level = t.built[TB.tower] ?? 0;
  return taught(g.seed).tower.slice(0, level).flat();
}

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

/**
 * The town tree's places, read where the rules need them (M8, gate 2, build 2). A creature as this town sells
 * it: an order's knights and a guild's bows cost less where the order or the guild stands.
 */
export function creatureIn(t: Town, slot: number): Creature | undefined {
  const c = people(t.people).creatures[slot];
  return c && sold(t, slot, housed(t, slot) >= 2 ? bettered(c) : c);
}
/** The level of a creature's dwelling in a town: 0 for none, 2 where the better form of it is raised (M8, gate 2). */
export const housed = (t: Town, slot: number): number => t.built[people(t.people).buildings.findIndex((B) => B.dwelling === slot)] ?? 0;
const sold = (t: Town, slot: number, c: Creature): Creature => {
  for (const b of [TB.order, TB.guild]) if (HONES[b] === slot && (t.built[b] ?? 0) > 0) return { ...c, gold: Math.trunc((c.gold * (100 - REALM.guildOff)) / 100) };
  return c;
};
/**
 * What a creature can be made over into in a town, and what that costs apiece: the better form its dwelling
 * there raises, for the difference between the two as the town sells them. Nothing where the dwelling has only
 * its first level, or is of another people.
 */
export function makeoverIn(t: Town, kind: number): { to: Kind; cost: Purse } | undefined {
  const slot = people(t.people).creatures.findIndex((c) => c.kind === kind);
  if (slot < 0 || housed(t, slot) < 2) return undefined;
  const c = people(t.people).creatures[slot]!, was = creatureCost(sold(t, slot, c)), up = sold(t, slot, bettered(c)), now = creatureCost(up);
  return { to: up.kind, cost: { gold: now.gold - was.gold, timber: 0, iron: now.iron - was.iron, crystal: now.crystal - was.crystal } };
}
/** How many of a creature come to this town as a week begins: half again of its first three where a Muster Field stands. */
export function growthIn(t: Town, slot: number): number {
  const n = people(t.people).creatures[slot]?.growth ?? 0;
  // A Muster Field's half again, and what its ruler has learnt (granaries, hatcheries, one more Dragon).
  let more = slot < 3 && (t.built[TB.muster] ?? 0) > 0 ? REALM.musterGrowth : 0, plus = 0;
  for (const q of loreOf(t.lore).growth) if (q.slots.includes(slot) && (q.people === undefined || q.people === t.people)) [more, plus] = [more + q.more, plus + q.plus];
  return Math.trunc((n * (100 + more)) / 100) + plus;
}
/** What a town's hall pays each morning: a fifth more where a Mint stands. */
export function hallPay(t: Town): number {
  const pay = HALL_PAY[t.built[TB.hall] ?? 0] ?? 0;
  return (t.built[TB.mint] ?? 0) > 0 ? Math.trunc((pay * (100 + REALM.mintGold)) / 100) : pay;
}
/** The kinds a town's own order or guild has honed: they hit harder on a battlefield (`RULES.honed`). */
export function honedBy(t: Town): number[] {
  const out: number[] = [];
  for (const b of [TB.order, TB.guild]) if ((t.built[b] ?? 0) > 0) out.push(people(t.people).creatures[HONES[b]!]!.kind);
  return out;
}
/** Every kind a side's towns have honed between them. */
export function honedOf(g: Realm, p: number): number[] {
  const out = new Set<number>();
  for (const t of townsOf(g, p)) for (const k of honedBy(t)) out.add(k);
  return [...out].sort((a, b) => a - b);
}
/** Whether a side has a Chapel near enough to this ground for some of its fallen to get up there. */
export function chapelNear(g: Realm, p: number, x: number, y: number): boolean {
  return townsOf(g, p).some((t) => {
    const s = g.sites[t.site]!;
    return (t.built[TB.chapel] ?? 0) > 0 && Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) <= REALM.chapelReach;
  });
}
/**
 * A citadel's watch, as a week begins: a share of the week's growth of the town's first three creatures joins
 * its garrison, free, while it holds fewer of them than a few weeks' growth. (A town's third level of walls.)
 */
export function watch(t: Town): Stack[] {
  if ((t.built[TB.walls] ?? 0) < 3) return [];
  const P = people(t.people), out: Stack[] = [];
  for (let slot = 0; slot < 3; slot++) {
    if (housed(t, slot) === 0) continue;
    // (It counts those of both forms, and whoever joins is of the form the dwelling raises now.)
    const c = creatureIn(t, slot)!, have = t.garrison.reduce((sum, st) => sum + (plainOf(st.kind) === P.creatures[slot]!.kind ? st.n : 0), 0), n = Math.trunc((c.growth * REALM.watchShare) / 100);
    if (n > 0 && have < c.growth * REALM.watchWeeks) out.push({ kind: c.kind, n });
  }
  return out;
}

/** What a gold mine pays a side each morning: half as much again once its shafts are deep. */
export const minePay = (g: Realm, p: number): number => Math.trunc((REALM.goldMine * (100 + loreOf(g.sides[p]!.known).mines)) / 100);

/** What a side takes in each morning. */
export function income(g: Realm, p: number): Purse {
  let gold = 0, crystal = 0, timber = 0, iron = 0;
  const L = loreOf(g.sides[p]!.known);
  for (const t of townsOf(g, p)) {
    gold += hallPay(t) + L.tax;
    if ((t.built[TB.store] ?? 0) > 0) {
      timber += REALM.storeTimber;
      iron += REALM.storeIron;
    }
  }
  for (const s of g.sites) {
    if (s.owner !== p || s.gone) continue;
    if (s.kind === ST.Gold) gold += minePay(g, p);
    else if (s.kind === ST.Crystal) crystal += REALM.crystalMine;
    else if (s.kind === ST.Sawmill) timber += REALM.sawmill;
    else if (s.kind === ST.IronMine) iron += REALM.ironMine;
  }
  // A country made before there were sawmills: a side that holds a town has timber and iron from it.
  if (!hasMills(g.map) && townsOf(g, p).length > 0) {
    timber += REALM.oldTimber;
    iron += REALM.oldIron;
  }
  // What its heroes carry: a purse that is never empty, a stone that grows crystal.
  for (const h of g.heroes) if (h.owner === p) for (const id of h.items) {
    gold += ARTIFACTS[id]?.gold ?? 0;
    crystal += ARTIFACTS[id]?.crystal ?? 0;
  }
  // And a hero with a trail of gold behind it sends some home, wherever it is.
  for (const h of g.heroes) if (h.owner === p && !h.down && hasCap(h, 'tithe')) gold += REALM.tithe;
  if (townsOf(g, p).length > 0) iron += L.iron;
  if (L.bank) gold += Math.min(REALM.bankMost, Math.trunc(g.sides[p]!.gold / REALM.bankShare));
  return { gold, timber, iron, crystal };
}

/** Whether a map has sawmills at all: every map does, but for a country kept from before there were any. */
const MILLS = new WeakMap<RealmMap, boolean>();
export function hasMills(map: RealmMap): boolean {
  let v = MILLS.get(map);
  if (v === undefined) MILLS.set(map, (v = map.sites.some((s) => s.kind === ST.Sawmill)));
  return v;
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
      mark(side, w, h, s.x, s.y, s.kind === ST.Town ? REALM.townSight : s.kind === ST.Lookout ? REALM.lookoutSight + loreOf(side.known).lookout : REALM.mineSight);
    }
    // And it remembers the heroes of other sides it has in sight: where, when, and what they led.
    for (const o of g.heroes) {
      if (o.owner === side.id || o.down !== 0 || side.vis[o.y * w + o.x] !== 1) continue;
      const was = side.met.find((m) => m.hero === o.id), worth = worthOf(o.army);
      if (was) [was.x, was.y, was.day, was.worth] = [o.x, o.y, g.day, worth];
      else side.met.push({ hero: o.id, x: o.x, y: o.y, day: g.day, worth });
    }
  }
}

function newHero(g: Realm, owner: number, f: Faction, who: number, x: number, y: number, army: readonly Stack[]): Hero {
  const h: Hero = {
    id: g.heroes.length, owner, who, kind: people(f).hero, x, y, mp: REALM.mp, mpMax: REALM.mp, army: copyArmy(army),
    lvl: 1, xp: 0, ranks: [1, 0, 0, 0], skills: [], gx: -1, gy: -1, fog: false, hunt: -1, then: [], with: -1, stance: 0, down: 0, chests: [], items: [],
    mana: REALM.mana, spells: [], wind: 0, eye: 0,
  };
  // (A Stalker marches further from its first morning, and a Runesmith's mana runs deeper.)
  h.mpMax = h.mp = mpOf(h);
  h.mana = manaOf(h);
  g.heroes.push(h);
  if (g.sides[owner]!.known.length > 0) {
    relearn(g);
    h.mpMax = h.mp = mpOf(h);
    h.mana = manaOf(h);
  }
  return h;
}

/**
 * Which of a people's three heroes are not yet in a side's service, in order: its own people's, or (M8, gate 3) those
 * of a town another people built, whose Tavern calls its own.
 */
export const unhired = (g: Realm, owner: number, f: Faction = g.sides[owner]!.people): number[] => [0, 1, 2].filter((who) => !g.heroes.some((h) => h.owner === owner && h.who === who && h.kind === people(f).hero));

/**
 * A side's next hero, standing in one of its towns: the one asked for if it is still to be had, or else the
 * next in line. The first of a side comes with a full retinue; the hired, with half of one.
 */
export function addHero(g: Realm, owner: number, town: Town, want?: number): Hero {
  const s = g.sites[town.site]!, f = town.people;
  const free = unhired(g, owner, f), first = heroesOf(g, owner).length === 0;
  const who = want !== undefined && free.includes(want) ? want : free[0] ?? heroesOf(g, owner).length;
  const army = people(f).retinue.map((st) => ({ kind: st.kind, n: first ? st.n : Math.max(1, Math.trunc(st.n / 2)) }));
  return newHero(g, owner, f, who, s.x, s.y, army);
}

/** How far a hero sees on the road, in tiles: a Ranger further, and further still with a spyglass. */
export const sightOf = (h: Hero): number => REALM.heroSight + classOf(h.kind, h.who).sight + gainsOf(h).sight + loreOf(h.lore).sight + h.eye + h.items.reduce((s, id) => s + (ARTIFACTS[id]?.sight ?? 0), 0);

/**
 * What lies in each barrow of a map in a game with this seed, by place. Each tier's artifacts are shuffled by
 * the seed and dealt in turn to the barrows of that tier, so two games bury different things; and a barrow and
 * its twin across the map hold the same thing, so the two sides have the same country to dig in.
 */
export function buried(map: RealmMap, seed: number): number[][] {
  const out: number[][] = map.sites.map(() => []);
  const dealt = [0, 0, 0];
  map.sites.forEach((d, id) => {
    if (d.kind !== ST.Barrow) return;
    if (d.turn === 2) {
      // The twin of the barrow before it in the list.
      out[id] = [...out[id - 1]!];
      return;
    }
    const pool = ARTIFACTS.map((a, i) => ({ a, i })).filter(({ a }) => a.tier === d.tier).map(({ i }) => i);
    pool.sort((a, b) => speck(a, d.tier, seed) - speck(b, d.tier, seed) || a - b);
    if (pool.length > 0) out[id] = [pool[dealt[d.tier]!++ % pool.length]!];
  });
  return out;
}

/** The spell each shrine of a map teaches in a game with this seed, by place (-1 for places that are not shrines). */
export function shrined(map: RealmMap, seed: number): number[] {
  const pool = taught(seed).shrines;
  let n = 0;
  const out: number[] = [];
  map.sites.forEach((d, id) => {
    out.push(d.kind !== ST.Shrine ? -1 : d.turn === 2 ? out[id - 1]! : pool[n++ % Math.max(1, pool.length)] ?? -1);
  });
  return out;
}

/** A place as it stands on the first morning. */
export function newSite(d: RealmMap['sites'][number], id: number, items: readonly number[], spell = -1): Site {
  const site: Site = {
    id, kind: d.kind, x: d.x, y: d.y, tier: d.tier, owner: d.kind === ST.Town ? d.side : -1, gone: d.kind === ST.Camp, name: d.name, turn: d.turn,
    guards: d.guard >= 0 ? GUARDS[d.guard]!.map((s) => ({ kind: s.kind, n: s.n })) : [], items: [...items], spell,
  };
  // A crossroads is nothing until a band sits there; a lair sends its first when the third week begins.
  if (d.kind === ST.Lair) site.at = REALM.bandFirst;
  // A dwelling has a week's creatures waiting when a realm begins.
  if (d.kind === ST.Dwelling) site.pool = DWELLINGS[d.tier % DWELLINGS.length]!.growth;
  return site;
}

/** A new game: each side in its town with a hero, a week's swordsmen waiting, and the country under fog. */
export function createRealm(seed: number, map: RealmMap = greywater(), peoples: readonly Faction[] = ['knight', 'knight']): Realm {
  const n = map.w * map.h;
  const g: Realm = {
    seed, rng: (seed * 2654435761) >>> 0, day: 1, map, sites: [], towns: [], heroes: [], winner: -1,
    sides: peoples.map((f, id) => ({
      id, people: f, gold: REALM.startGold, crystal: REALM.startCrystal, timber: REALM.startTimber, iron: REALM.startIron, lore: 0, study: -1, known: [], seen: new Uint8Array(n), vis: new Uint8Array(n), met: [], out: false,
      stats: { gold: 0, crystal: 0, fights: 0, won: 0, lost: 0, taken: 0 },
    })),
  };
  const lies = buried(map, seed), teach = shrined(map, seed);
  map.sites.forEach((d, id) => g.sites.push(newSite(d, id, lies[id]!, teach[id]!)));
  for (const s of g.sites) {
    if (s.kind !== ST.Town) continue;
    if (s.owner < 0) {
      // A town that is nobody's (M8): of the people its place on the map says, with a hall, its first three
      // dwellings and walls, and a garrison of its own creatures that grows as wild things do. Nothing waits
      // to be recruited there until somebody holds it.
      const whose = PLAYABLE[s.tier % PLAYABLE.length]!, Q = people(whose);
      const built = Q.buildings.map(() => 0);
      for (const [b, lvl] of HOLD_BUILT) built[b] = lvl;
      const garrison: Stack[] = Q.creatures.slice(0, 3).map((c) => ({ kind: c.kind, n: c.growth * REALM.holdWeeks }));
      g.towns.push({ site: s.id, people: whose, built, pool: Q.creatures.map(() => 0), garrison, builtOn: 0 });
      continue;
    }
    const P = people(g.sides[Math.max(0, s.owner)]!.people);
    // A town is called what its people call it.
    if (s.owner >= 0) s.name = P.towns[s.owner === 0 ? 0 : 1];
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

/** Lore a side's Academies make every morning. */
export const loreIncome = (g: Realm, p: number): number => townsOf(g, p).reduce((n, t) => n + ((t.built[TB.academy] ?? 0) > 0 ? REALM.academyLore : 0), 0);
/** Tells a side's heroes and towns what their side has learnt: when it learns something, when it hires, when a town changes hands. */
export function relearn(g: Realm): void {
  for (const h of g.heroes) { const k = g.sides[h.owner]!.known; if (k.length > 0) h.lore = k; else delete h.lore; }
  for (const t of g.towns) { const s = g.sites[t.site]!, k = s.owner >= 0 ? g.sides[s.owner]!.known : []; if (k.length > 0) t.lore = k; else delete t.lore; }
}

/** A realm copied whole, to be tried things on: everything but its map, which nothing changes. */
export function cloneRealm(g: Realm): Realm {
  const copy = (v: unknown): unknown =>
    v instanceof Uint8Array ? v.slice() : Array.isArray(v) ? v.map(copy) : v !== null && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)])) : v;
  return { ...(copy({ ...g, map: null }) as Realm), map: g.map };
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
    for (const s of a) {
      mix(s.kind * 4096 + s.n);
      // (Only the great ones among wild things have any: a realm without them hashes as it always did.)
      if (s.rest) mix(s.rest + 7);
    }
  };
  mix(g.day);
  mix(g.rng);
  mix(g.winner + 2);
  for (const s of g.sides) {
    mix(s.gold);
    mix(s.crystal + (s.out ? 65536 : 0));
    mix(s.timber * 4096 + s.iron);
    // (Only for a side that has any: a realm where nobody studies hashes as it always did.)
    if (s.lore > 0 || s.known.length > 0 || s.study >= 0) { mix(s.lore + 53); mix(s.study + 2); for (const id of s.known) mix(id + 97); }
    let seen = 0;
    for (let i = 0; i < s.seen.length; i++) seen += s.seen[i]!;
    mix(seen);
  }
  for (const s of g.sites) {
    mix(s.owner + 2 + (s.gone ? 8 : 0));
    // (Only lairs and their crossroads have any: a realm without them hashes as it always did.)
    if (s.at !== undefined) mix(s.at + 11);
    if (s.pool !== undefined) mix(s.pool + 13);
    army(s.guards);
    for (const it of s.items) mix(it + 29);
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
    // (Only a hero that is after another: a realm with no hunt in it hashes as it always did.)
    if (hero.hunt >= 0) mix(hero.hunt + 211);
    mix(hero.down * 4 + hero.stance);
    for (const v of hero.skills) mix(v ?? 0);
    for (const v of hero.ranks) mix(v + 41);
    for (const c of hero.chests) mix(c + 7);
    for (const it of hero.items) mix(it + 61);
    mix(hero.mana * 4096 + hero.wind + hero.eye * 128);
    for (const sp of hero.spells) mix(sp + 97);
    army(hero.army);
  }
  return h >>> 0;
}
