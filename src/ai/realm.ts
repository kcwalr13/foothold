// The Realm's opponent. Each morning it does what the player does: builds one thing, recruits, and tells its
// heroes where to go. It gives its orders through `order`, as the player does, so it can't do anything the
// player couldn't; and it reads the realm only through what its side has seen (`known`, `inSight`).
import { worth, type Faction } from '../kinds';
import { DWELLINGS, REALM, SPELLS, TB, affords, buildingCost, creatureCost, isMine, marketLot, pay, people, type Purse, type Res } from '../realm/data';
import { buildBlock, forecast, hireBlock, hiresAt, order as carry, teachesAt } from '../realm/day';
import { speck } from '../realm/map';
import { flood } from '../realm/path';
import { studyBlock, studyId } from '../realm/lore';
import { cloneRealm, creatureIn, heroAt, goingOf, heroesAt, heroesOf, inOwnTown, loreIncome, makeoverIn, mpOf, picked, picksWaiting, sightOf, siteAt, townsOf, worthOf } from '../realm/state';
import { ST, type Hero, type Order, type Realm, type Site, type Town } from '../realm/types';

/**
 * The top of the tree, the same for every people and both levels (M8, gate 2, build 2): a storehouse, the
 * three choices, a citadel and the hall's fourth level. More of its first three creatures (it has gold it
 * cannot spend), riders that hit harder (it buys the dearest first), and a Chapel (it fights by its town).
 */
const TREE: readonly (readonly [number, number])[] = [[TB.store, 1], [TB.muster, 1], [TB.order, 1], [TB.chapel, 1], [TB.walls, 3], [TB.pikeyard, 2], [TB.workshop, 2], [TB.lair, 2], [TB.tower, 3], [TB.hall, 4]];

/**
 * What the Castle's opponent builds, in order: [building, level]. It builds the first of these it lacks and can.
 * The Pike Yard before the Stable: with the Stable first, which was right while battles fought themselves, it won
 * 58 games of 144 against the Dwarves on the hex field, and this way 78 (`docs/BALANCE.md`). The Workshop late:
 * early, it put 2,000 gold into Catapults about when the armies met.
 * In every order the better Archers, Knights and Swordsmen (or whoever has their places) come as soon as the Smithy's
 * second level allows: over eighteen large countries a rival that raised them then won five games and lost two
 * against one that raised them after its greatest creature.
 */
const BUILD: readonly (readonly [number, number])[] = [
  [TB.range, 1], [TB.tavern, 1], [TB.hall, 2], [TB.smithy, 1], [TB.pikeyard, 1], [TB.stable, 1], [TB.walls, 1], [TB.tower, 1],
  [TB.market, 1], [TB.hall, 3], [TB.academy, 1], [TB.smithy, 2], [TB.range, 2], [TB.stable, 2], [TB.barracks, 2], [TB.workshop, 1], [TB.lair, 1], [TB.walls, 2], [TB.smithy, 3], [TB.tower, 2],
  ...TREE,
];

/**
 * The branch it takes its next rank from, by how many it has taken (`trees.ts`: 0 to 2 its class's own, 3 the road):
 * a longer march early, then what it is known for to the end, then its second branch, and round and round after.
 */
const TAKE: readonly number[] = [0, 3, 0, 1, 0, 1, 0, 1, 1, 1, 3, 2, 2, 2, 2, 2, 3, 3, 3];

/**
 * What it studies, in order, as [shelf, place] (`lore.ts`; 4 is its people's own): an army that is hurt less and gold
 * for it first, then its own people's, and the magic it uses least last. It takes the first it does not know and could.
 */
const STUDIES: readonly (readonly [number, number])[] = [
  [0, 0], [1, 0], [0, 1], [4, 0], [1, 1], [4, 1], [0, 2], [0, 3], [4, 2], [1, 2], [1, 3], [1, 4], [4, 3], [0, 4], [0, 5], [4, 4], [1, 5],
  [3, 0], [3, 1], [3, 2], [3, 3], [2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [3, 4], [3, 5], [2, 5],
];

/**
 * What an Easy opponent builds: walls and a pike yard before it thinks of its income, and never an Academy (nor do its
 * heroes learn to any plan: a rank of each branch in turn). With both, a Normal ruler could not get into its towns: 35
 * large-country games of 72 won and 37 unfinished, where it had won 47.
 */
const BUILD_EASY: readonly (readonly [number, number])[] = [
  [TB.walls, 1], [TB.range, 1], [TB.pikeyard, 1], [TB.tavern, 1], [TB.smithy, 1], [TB.hall, 2], [TB.stable, 1], [TB.workshop, 1],
  [TB.walls, 2], [TB.smithy, 2], [TB.range, 2], [TB.stable, 2], [TB.barracks, 2], [TB.tower, 1], [TB.market, 1], [TB.hall, 3], [TB.lair, 1], [TB.smithy, 3], [TB.tower, 2],
  ...TREE,
];

/**
 * What it builds in a Saurian town. The places in a town's list mean the same for every people (`TB`), so these
 * read in the Castle's names: the pike yard is the Hornback Pen, the stable the Eyrie, the workshop the Wallow,
 * the range the Spitting Pools. Hornbacks and Spitters before anything else: something that stands and something
 * that shoots, which is what a battle by turns asks of an army. (Measured, of 144 games against the other two: with
 * the pools last, as it was while battles fought themselves, 36 won; with them fifth, 43; with them second, 74.
 * With the Castle's order, 41.)
 */
const BUILD_SAURIAN: readonly (readonly [number, number])[] = [
  [TB.pikeyard, 1], [TB.range, 1], [TB.tavern, 1], [TB.hall, 2], [TB.smithy, 1], [TB.stable, 1], [TB.walls, 1], [TB.workshop, 1], [TB.tower, 1],
  [TB.market, 1], [TB.hall, 3], [TB.academy, 1], [TB.smithy, 2], [TB.range, 2], [TB.stable, 2], [TB.barracks, 2], [TB.lair, 1], [TB.walls, 2], [TB.smithy, 3], [TB.tower, 2],
  ...TREE,
];
const BUILD_SAURIAN_EASY: readonly (readonly [number, number])[] = [
  [TB.walls, 1], [TB.pikeyard, 1], [TB.range, 1], [TB.tavern, 1], [TB.smithy, 1], [TB.hall, 2], [TB.stable, 1], [TB.workshop, 1],
  [TB.walls, 2], [TB.smithy, 2], [TB.range, 2], [TB.stable, 2], [TB.barracks, 2], [TB.tower, 1], [TB.market, 1], [TB.hall, 3], [TB.lair, 1], [TB.smithy, 3], [TB.tower, 2],
  ...TREE,
];

/**
 * What it builds in a Dwarven hold (in the Castle's names again: the range is the Gunsmith, the stable the Engine
 * Shed, the pike yard the Rifle Gallery, the workshop the Foundry). Handgunners first, for a line with guns
 * behind it; then its income, and Steam Wagons as soon as it can; Longrifles after its walls, since they are a
 * counter to armour and not an army.
 */
const BUILD_DWARF: readonly (readonly [number, number])[] = [
  [TB.range, 1], [TB.tavern, 1], [TB.hall, 2], [TB.smithy, 1], [TB.stable, 1], [TB.walls, 1], [TB.pikeyard, 1], [TB.workshop, 1], [TB.tower, 1],
  [TB.market, 1], [TB.hall, 3], [TB.academy, 1], [TB.smithy, 2], [TB.range, 2], [TB.stable, 2], [TB.barracks, 2], [TB.lair, 1], [TB.walls, 2], [TB.smithy, 3], [TB.tower, 2],
  ...TREE,
];

export interface BotLevel {
  /** It leaves a fight alone unless the forecast is at least this good: 0 easy, 1 a fair fight, 2 costly. */
  dare: number;
  /** It builds only on days that are a multiple of this (1 for every day). */
  buildEvery: number;
  /** Its heroes take no new orders on days that are a multiple of this (0 for never): a ruler with other things on its mind. */
  rest: number;
  /** The day from which its leader makes for the other town, unasked. */
  campaign: number;
  build: readonly (readonly [number, number])[];
  /** What it builds when its town is of another people than the Castle's, where that people has an order of its own. */
  builds?: Partial<Record<Faction, readonly (readonly [number, number])[]>>;
  /** It hires a second hero from this day on (0 for never). */
  second: number;
  /** Whether it goes after what lies in old graves. Easy leaves them be: the more for whoever crosses the river. */
  digs: boolean;
  /**
   * Whether it looks to its own town: when a hero of the other side is in sight of it with more than the town
   * could turn away, its leader meets that hero if the fight looks good, and otherwise comes home and stays.
   */
  guards: boolean;
  /** What a day spent looking at ground it has not seen is worth to it, in a country of regions (a mine is 900). */
  looks: number;
}
export const BOT_LEVELS: readonly BotLevel[] = [
  { dare: 0, buildEvery: 2, rest: 3, campaign: 29, build: BUILD_EASY, builds: { dino: BUILD_SAURIAN_EASY }, second: 0, digs: false, guards: false, looks: 200 },
  { dare: 1, buildEvery: 1, rest: 0, campaign: 15, build: BUILD, builds: { dino: BUILD_SAURIAN, green: BUILD_DWARF }, second: 0, digs: true, guards: true, looks: 300 },
];

/** Every order the opponent gives goes through here, so that `dawnOrders` can write them down. */
let said: Order[] | null = null;
function order(g: Realm, o: Order): string {
  said?.push(o);
  return carry(g, o);
}

/**
 * What side `p` would order this morning, worked out on a copy of the realm as it stands now: the realm itself
 * is not touched. Both rulers decide at dawn, and neither sees what the other does with its morning: the game
 * asks for the rival's orders before the player has given any, and gives them when the morning ends; the lab
 * asks for both sides' before giving either. (Asked in turn on the realm itself, whoever was asked second saw
 * what the first had recruited that morning, and the first walked into a town that was fuller than it looked.)
 */
export function dawnOrders(g: Realm, p: number, level = 1, whim = 0): Order[] {
  const out: Order[] = [];
  said = out;
  try {
    realmBot(cloneRealm(g), p, level, whim);
  } finally {
    said = null;
  }
  return out;
}

/**
 * Gives side `p` its orders for the morning. `whim` is this opponent's own taste (0 for none): it leans a
 * little toward one errand or another by it, so that two games are not the same game, and two opponents with
 * different whims are not each other's mirror image.
 */
export function realmBot(g: Realm, p: number, level = 1, whim = 0): void {
  const side = g.sides[p];
  if (!side || side.out || g.winner !== -1) return;
  const L = BOT_LEVELS[Math.max(0, Math.min(BOT_LEVELS.length - 1, level))]!;
  const { w } = g.map;
  const known = (s: Site) => side.seen[s.y * w + s.x] === 1;
  const inSight = (x: number, y: number) => side.vis[y * w + x] === 1;

  // What its scholars are at.
  if (side.study < 0 && loreIncome(g, p) > 0) {
    const next = STUDIES.map(([shelf, i]) => studyId(side.people, shelf, i)).find((id) => studyBlock(side.people, side.known, id) === '');
    if (next !== undefined) order(g, { t: 'study', p, id: next });
  }
  // What its heroes have waiting.
  for (const h of heroesOf(g, p)) {
    // A Normal ruler's heroes fall back from a fight that is going badly, and keep what they can of an army.
    if (L.guards && !h.down && h.stance !== 1) order(g, { t: 'stance', p, hero: h.id, s: 1 });
    for (let i = 0; i < 4 && h.chests.length > 0; i++) order(g, { t: 'chest', p, hero: h.id, pick: g.day <= 10 ? 0 : 1 });
    // A Normal ruler's have a plan (`TAKE`); an Easy one's take a rank of each branch in turn.
    for (let i = 0; i < 12 && picksWaiting(h) > 0; i++) order(g, { t: 'skill', p, hero: h.id, pick: (L.guards ? TAKE[picked(h)] : undefined) ?? picked(h) % 4 });
    // Magic: it learns whatever is taught where it stands, the spells of battle first (the first of them is
    // the one it has ready).
    const offered = teachesAt(g, h).filter((i) => !h.spells.includes(i)).sort((a, b) => (SPELLS[a]!.kind === 'battle' ? 0 : 1) - (SPELLS[b]!.kind === 'battle' ? 0 : 1) || a - b);
    for (const i of offered) order(g, { t: 'learn', p, hero: h.id, spell: i });
  }

  // The towns: one building, then recruits.
  for (const t of townsOf(g, p)) {
    if (g.day % L.buildEvery === 0 || g.day === 1) {
      // The first thing in its order that this town lacks, leaving out what it can never have: the other of a
      // pair it has taken already (a town it captured may have been built the other way), and the level of
      // the hall that another of its towns holds.
      const B = people(t.people).buildings;
      const never = (b: number, lvl: number) => (B[b]!.or !== undefined && (t.built[B[b]!.or!] ?? 0) > 0) || (B[b]!.only === lvl && townsOf(g, p).some((q) => q !== t && (q.built[b] ?? 0) >= lvl));
      const next = (L.builds?.[t.people] ?? L.build).find(([b, lvl]) => (t.built[b] ?? 0) < lvl && !never(b, lvl));
      if (next) {
        // Short of timber, iron or crystal for it, and gold to spare: that is what a Market is for. It buys what
        // is lacking if it has one, and raises one (in place of today's building) if it has not.
        if (!supply(g, p, t, next[0]) && wantsMarket(g, p, t, next[0])) order(g, { t: 'build', p, town: t.site, b: TB.market });
        else if (buildBlock(g, t, next[0]) === '') order(g, { t: 'build', p, town: t.site, b: next[0] });
      }
    }
    if (L.second > 0 && g.day >= L.second && heroesOf(g, p).length < 2 && hireBlock(g, t) === '') order(g, { t: 'hire', p, town: t.site });
    recruit(g, p, t);
    makeOver(g, p, t, L);
  }

  if (L.rest > 0 && g.day % L.rest === 0) return;
  const heroes = heroesOf(g, p).filter((h) => h.down === 0);
  // The strongest leads; any other gathers what is free for the taking.
  heroes.sort((a, b) => worthOf(b.army) - worthOf(a.army) || a.id - b.id);
  const taken = new Set<number>();
  heroes.forEach((h, i) => {
    const town = townsOf(g, p).find((t) => g.sites[t.site]!.x === h.x && g.sites[t.site]!.y === h.y);
    // The leader, in town, takes the garrison with it: all of it in the first week, and after that all but a
    // home guard, so that a town is never an open door.
    if (town && i === 0) {
      // In a town it has taken it leaves enough to keep it, if it can spare so many; at home, a home guard.
      const hold = L.guards && town !== townsOf(g, p)[0] ? toHold(g, p, town, h) : 0;
      let keep = Math.max(g.day < 8 ? 0 : homeGuard(h), hold);
      for (const st of [...town.garrison]) {
        const each = worthOf([{ kind: st.kind, n: 1 }]);
        const stay = Math.min(st.n, Math.ceil(Math.max(0, keep) / each));
        keep -= stay * each;
        if (st.n - stay > 0) order(g, { t: 'shift', p, town: town.site, kind: st.kind, n: st.n - stay, to: 1 });
      }
      // (The commonest of its soldiers first: they are the ones a wall makes the most of.)
      if (hold > 0) for (const st of [...h.army].sort((a, b) => worthOf([{ kind: a.kind, n: 1 }]) - worthOf([{ kind: b.kind, n: 1 }]))) {
        if (keep <= 0) break;
        const each = worthOf([{ kind: st.kind, n: 1 }]), n = Math.min(st.n, Math.ceil(keep / each));
        keep -= n * each;
        order(g, { t: 'shift', p, town: town.site, kind: st.kind, n, to: 0, hero: h.id });
      }
    }
    // Standing on a dwelling, it hires all it can pay for (its towns have had their gold first).
    const hires = hiresAt(g, h);
    if (hires) {
      const d = DWELLINGS[hires.tier % DWELLINGS.length]!, n = Math.min(hires.pool ?? 0, Math.trunc(g.sides[p]!.gold / d.gold));
      if (n > 0) order(g, { t: 'enlist', p, hero: h.id, n });
    }
    const goal = choose(g, h, i === 0, L, known, inSight, taken, whim);
    if (goal) {
      taken.add(goal.y * w + goal.x);
      if (h.gx !== goal.x || h.gy !== goal.y || goal.then || h.then.length > 0) order(g, { t: 'go', p, hero: h.id, x: goal.x, y: goal.y });
      for (const q of goal.then ?? []) order(g, { t: 'then', p, hero: h.id, x: q.x, y: q.y });
      // With somewhere to go, a Tailwind, if it knows one and would still have the mana for the spell it has ready.
      const wind = h.spells.find((i) => SPELLS[i]!.march), held = h.spells.some((i) => SPELLS[i]!.kind === 'battle') ? 10 : 0;
      if (wind !== undefined && h.mana >= SPELLS[wind]!.cost + held) order(g, { t: 'cast', p, hero: h.id, spell: wind });
    } else if (h.gx >= 0) order(g, { t: 'halt', p, hero: h.id });
  });
}

/** How many days after a host it remembers could have been at its town it goes on expecting it. */
const REMEMBERS = 4;

/**
 * What would hold a town it has taken against the strongest host it remembers, behind the walls the town has; or 0, if
 * leaving that many would leave its leader no match for the same host. (Until Dec 24 it left a home guard anywhere, and
 * the other ruler's one hero went round behind it: of five large-country games watched, three ended with two towns
 * changing hands every five days while 90,000 stood in its home.)
 */
/** The strongest host of another ruler that a side remembers. */
const strongest = (g: Realm, p: number): number => g.sides[p]!.met.reduce((m, q) => (g.heroes[q.hero]!.owner !== p ? Math.max(m, q.worth) : m), 0);
function toHold(g: Realm, p: number, t: Town, h: Hero): number {
  const host = strongest(g, p);
  // (Half as much again and a little over: whoever storms it has a hero, and nobody leads a garrison.)
  const need = Math.trunc((host * 165) / [100, 130, 150, 180][t.built[TB.walls] ?? 0]!), all = worthOf(h.army) + worthOf(t.garrison);
  return need > 0 && all - need >= Math.trunc((host * 6) / 5) ? need : 0;
}

/** What it leaves at home when its leader marches: worth a sixth of the leader's army, and something besides. */
const homeGuard = (h: Hero): number => 250 + Math.trunc(worthOf(h.army) / 6);

/**
 * Buys what the town has waiting, the dearest first, for the hero standing in it or else for the garrison.
 * After the first week the garrison is brought up to a home guard before the hero gets anyone.
 */
function recruit(g: Realm, p: number, t: Town): void {
  const s = g.sites[t.site]!, side = g.sides[p]!, P = people(t.people);
  const h = heroAt(g, s.x, s.y);
  const mine = h && h.owner === p ? h : undefined;
  let short = mine && g.day >= 8 ? homeGuard(mine) - worthOf(t.garrison) : 0;
  for (let slot = P.creatures.length - 1; slot >= 0; slot--) {
    const c = creatureIn(t, slot)!, have = t.pool[slot] ?? 0;
    const n = affords(side, c, have);
    if (n <= 0) continue;
    const each = worthOf([{ kind: c.kind, n: 1 }]);
    // Foot soldiers and bows make the guard; knights and engines go with the army.
    const home = mine ? (slot <= 2 ? Math.min(n, Math.ceil(Math.max(0, short) / each)) : 0) : n;
    short -= home * each;
    if (home > 0) order(g, { t: 'recruit', p, town: t.site, slot, n: home, to: 0 });
    if (n - home > 0) order(g, { t: 'recruit', p, town: t.site, slot, n: n - home, to: 1 });
  }
}

/**
 * Makes over what stands in a town into the better form its dwellings raise there, the leader's first, with the gold
 * that the town's next building does not want.
 */
function makeOver(g: Realm, p: number, t: Town, L: BotLevel): void {
  const s = g.sites[t.site]!, side = g.sides[p]!, B = people(t.people).buildings;
  const next = (L.builds?.[t.people] ?? L.build).find(([b, lvl]) => (t.built[b] ?? 0) < lvl), keep = next ? B[next[0]]!.gold[t.built[next[0]] ?? 0] ?? 0 : 0;
  const armies = [...heroesAt(g, p, s.x, s.y).map((h) => ({ hero: h.id, army: h.army })), { hero: -1, army: t.garrison }];
  for (const a of armies) for (const st of [...a.army]) {
    const how = makeoverIn(t, st.kind);
    if (!how) continue;
    const n = Math.min(st.n, how.cost.gold > 0 ? Math.trunc((side.gold - keep) / how.cost.gold) : st.n, how.cost.crystal > 0 ? Math.trunc(side.crystal / how.cost.crystal) : st.n);
    if (n > 0) order(g, { t: 'makeover', p, town: t.site, kind: st.kind, n, hero: a.hero });
  }
}

/** What a town's next level of a building lacks of timber, iron and crystal, and what the lot would cost at a Market in gold. */
function lacking(g: Realm, p: number, t: Town, b: number): { need: [Res, number][]; gold: number; cost: Purse } | null {
  const B = people(t.people).buildings[b], side = g.sides[p]!;
  if (!B || (t.built[b] ?? 0) >= B.gold.length) return null;
  const cost = buildingCost(B, t.built[b] ?? 0), need: [Res, number][] = [];
  let gold = 0;
  for (const r of ['timber', 'iron', 'crystal'] as const) {
    const d = cost[r] - side[r];
    if (d <= 0) continue;
    need.push([r, d]);
    gold += d * marketLot('gold', r)[0];
  }
  return { need, gold, cost };
}

/**
 * Buys at a Market what the building it means to put up next is short of, when it has gold for that and for
 * the building too. True when nothing is lacking any more (or nothing was). A ruler with a sawmill and time
 * needs no Market; one with a full treasury and no timber, which is what a ruler in a big country is, does.
 */
function supply(g: Realm, p: number, t: Town, b: number): boolean {
  const lack = lacking(g, p, t, b);
  if (!lack || lack.need.length === 0) return true;
  const market = townsOf(g, p).find((q) => (q.built[TB.market] ?? 0) > 0);
  if (!market || g.sides[p]!.gold < lack.gold + lack.cost.gold) return false;
  for (const [r, d] of lack.need) order(g, { t: 'trade', p, town: market.site, give: 'gold', take: r, n: d });
  return true;
}

/** Whether to raise a Market today: none yet, this town can, and there is gold for it, for what is lacking and for the building after. */
function wantsMarket(g: Realm, p: number, t: Town, b: number): boolean {
  const lack = lacking(g, p, t, b);
  if (!lack || lack.need.length === 0 || townsOf(g, p).some((q) => (q.built[TB.market] ?? 0) > 0)) return false;
  const M = people(t.people).buildings[TB.market]!;
  return buildBlock(g, t, TB.market) === '' && g.sides[p]!.gold >= M.gold[0]! + lack.gold + lack.cost.gold;
}

/** What waits in a town for a hero to collect: what it could recruit this morning, and any garrison beyond the home guard. */
function waiting(g: Realm, p: number, t: Town, h: Hero): number {
  const P = people(t.people), side = g.sides[p]!;
  const purse: Purse = { gold: side.gold, timber: side.timber, iron: side.iron, crystal: side.crystal };
  // (What was left to hold a town it has taken is not waiting for anybody.)
  let worth = Math.max(0, worthOf(t.garrison) - Math.max(g.day < 8 ? 0 : homeGuard(h), t === townsOf(g, p)[0] ? 0 : toHold(g, p, t, h)));
  for (let slot = P.creatures.length - 1; slot >= 0; slot--) {
    // Only what it could pay for, in crystal and iron as in gold: a Dragon it has no crystal for is not waiting
    // for it. (It walked home for one, every other day, for the rest of a game.)
    const c = creatureIn(t, slot)!, n = affords(purse, c, t.pool[slot] ?? 0);
    pay(purse, creatureCost(c, n));
    worth += worthOf([{ kind: c.kind, n }]);
  }
  return worth;
}

/** Where a hero should be going: the place worth the most for the days it takes, among those it can take. */
function choose(
  g: Realm, h: Hero, leader: boolean, L: BotLevel, known: (s: Site) => boolean, inSight: (x: number, y: number) => boolean, taken: ReadonlySet<number>, whim: number,
): { x: number; y: number; then?: { x: number; y: number }[] } | null {
  const p = h.owner, { w, h: mh } = g.map, side = g.sides[p]!;
  // It reckons only with roads it knows for certain; the fog is for looking into, not for counting on.
  const f = flood(g, p, h.x, h.y, 1 << 30, -1, true, goingOf(h));
  const mp = mpOf(h);
  const days = (x: number, y: number): number => {
    const c = f.cost[y * w + x]!;
    return c < 0 ? -1 : Math.max(0, Math.ceil((c - h.mp) / mp)) + 1;
  };
  const mine = worthOf(h.army);
  // (A side knows when it has beaten a hero: it was there.)
  const foeDown = g.heroes.some((o) => o.owner !== p) && g.heroes.every((o) => o.owner === p || o.down > 0);
  // Everything it might do is put forward first, with what it would be worth if any fight there went well;
  // then the best is found, working out a battle only for what could still be the best. (Fighting every battle
  // it knew of, every morning, was most of a morning's thinking, and in a big country far too much of it.)
  const offers: { x: number; y: number; value: number; fight: boolean; top: number }[] = [];
  const stuck = (x: number, y: number, v: number, d: number): number => {
    // Keep to what it is already doing unless something is clearly better; and a little by its own taste.
    const taste = whim === 0 ? 100 : 90 + (speck(x, y, whim) % 21);
    return Math.trunc(((x === h.gx && y === h.gy ? 130 : 100) * v * taste) / (d * 100));
  };
  let leash: { back: Int32Array; due: number } | null = null;
  // A host in plain sight that would beat this hero in the open: nothing is taken up within a day's march of
  // it, but going home. (With sight nearly doubled, an Easy ruler saw a Normal one's thinner army coming from
  // nine tiles off and fell on it: Normal lost 17 games of 72 to Easy that way, where it had lost none.)
  const dread: { x: number; y: number; r: number }[] = [];
  if (L.guards) for (const o of g.heroes) {
    if (o.owner === p || o.down || !inSight(o.x, o.y) || inOwnTown(g, o)) continue;
    const fc = forecast(g, h, o.x, o.y);
    if (fc && fc.known && fc.verdict >= 3) dread.push({ x: o.x, y: o.y, r: Math.ceil(mpOf(o) / 150) + 1 });
  }
  const shunned = (x: number, y: number): boolean => {
    if (dread.length === 0 || !dread.some((o) => Math.max(Math.abs(o.x - x), Math.abs(o.y - y)) <= o.r)) return false;
    const s = siteAt(g, x, y);
    return !(s && s.kind === ST.Town && s.owner === p);
  };
  const offerUp = (x: number, y: number, value: number, fight: boolean) => {
    const d = days(x, y);
    if (d < 0 || value <= 0 || taken.has(y * w + x) || shunned(x, y)) return;
    if (leash) {
      const c = leash.back[y * w + x]!;
      if (c < 0 || d + Math.ceil(c / mp) + 1 > leash.due) return;
    }
    offers.push({ x, y, value, fight, top: stuck(x, y, value, d) });
  };
  /** What an offer is worth once any fight there has been looked at: 0 for one it will not take. */
  const weigh = (o: { x: number; y: number; value: number; fight: boolean }): number => {
    let v = o.value;
    if (o.fight) {
      const fc = forecast(g, h, o.x, o.y);
      if (fc) {
        if (!fc.known) {
          // A town it can't see into: it goes only when it is far stronger than a town is likely to be by now,
          // or when it has just beaten the hero that would have defended it.
          if (mine < (foeDown ? 300 + 40 * g.day : 600 + 120 * g.day)) return 0;
        } else if (fc.verdict > L.dare) return 0;
        else v = Math.trunc((v * (fc.verdict === 0 ? 100 : fc.verdict === 1 ? 70 : 35)) / 100);
      }
    }
    return stuck(o.x, o.y, v, days(o.x, o.y));
  };
  /** The best of what was put forward: the most it is worth, and of equals the first put forward. */
  const pick = (): { x: number; y: number } | null => {
    const order = offers.map((_, i) => i).sort((a, b) => offers[b]!.top - offers[a]!.top || a - b);
    let best = -1, bestScore = 0;
    for (const i of order) {
      const o = offers[i]!;
      if (o.top < bestScore || (o.top === bestScore && best >= 0 && i > best)) break;
      const score = weigh(o);
      if (score > bestScore || (score === bestScore && score > 0 && i < best)) [best, bestScore] = [i, score];
    }
    return best < 0 ? null : { x: offers[best]!.x, y: offers[best]!.y };
  };
  const holds = (kind: number): boolean => g.sites.some((q) => q.owner === p && q.kind === kind);
  for (const s of g.sites) {
    if (s.gone || !known(s) || (s.x === h.x && s.y === h.y)) continue;
    const guarded = s.guards.length > 0;
    // Wild things far beyond it are not worth working out a battle for.
    if (guarded && worthOf(s.guards) > mine * 2) continue;
    switch (s.kind) {
      case ST.Gold: if (s.owner !== p) offerUp(s.x, s.y, 900, guarded); break;
      // Iron opens the stable, the workshop and the smithy's work: it is worth going a long way for, as crystal
      // was when those were made of it. Timber is what everything early is made of. Crystal is for the top.
      // A ruler with no sawmill at all wants one before anything; with one, another is worth what a gold mine is and a little more.
      case ST.IronMine: if (s.owner !== p) offerUp(s.x, s.y, holds(ST.IronMine) ? 1500 : 2400, guarded); break;
      case ST.Sawmill: if (s.owner !== p) offerUp(s.x, s.y, holds(ST.Sawmill) ? 1200 : 3000, guarded); break;
      case ST.Crystal: if (s.owner !== p) offerUp(s.x, s.y, 1800, guarded); break;
      case ST.Chest: offerUp(s.x, s.y, 350 + 350 * s.tier, guarded); break;
      case ST.Lookout: if (s.owner !== p) offerUp(s.x, s.y, 200, guarded); break;
      // An artifact is worth a walk, to a hero with a hand free to carry it, but not an army: it digs only where
      // the fight looks easy. (Taking a fair fight for a relic and then another for a bridge left it too thin to
      // meet the other hero: it lost two games in twelve to Easy that way.)
      // An artifact is worth a fight to a ruler who digs, if a hero has a hand free to carry it.
      case ST.Barrow: if (L.digs && h.items.length < REALM.carry && s.items.length > 0) offerUp(s.x, s.y, 800 + 1000 * s.tier, guarded); break;
      // A crossing is worth opening once there is little left to take at home, and only for the leader.
      case ST.Den: if (leader) offerUp(s.x, s.y, 250 + 250 * s.tier + (g.day > 10 ? 600 : 0), true); break;
      // A dwelling: worth opening for what waits there, and worth the walk whenever it could pay for some of it
      // (as its own town is when enough waits there).
      case ST.Dwelling: {
        if (!leader) break;
        const d = DWELLINGS[s.tier % DWELLINGS.length]!, n = Math.min(s.pool ?? 0, Math.trunc(side.gold / d.gold));
        if (guarded) offerUp(s.x, s.y, 300 + n * worth(d.kind), true);
        else if (n > 0 && (h.x !== s.x || h.y !== s.y)) offerUp(s.x, s.y, n * worth(d.kind) * 2, false);
        break;
      }
      // A band at a crossroads is worth breaking, and most of all where it has a mine of this side's to take;
      // the lair it came out of is worth more, since that is the end of its bands.
      case ST.Camp:
      case ST.Lair: {
        if (!leader) break;
        const r = g.map.region[s.y * w + s.x], held = g.sites.some((q) => q.owner === p && isMine(q.kind) && g.map.region[q.y * w + q.x] === r);
        offerUp(s.x, s.y, (s.kind === ST.Lair ? 500 + 400 * s.tier : 200 + 200 * s.tier) + (held ? 900 : 0), true);
        break;
      }
      case ST.Town:
        if (s.owner !== p && leader) {
          // A town it cannot see into from where it stands, it does not storm on a guess: it comes up to
          // within sight of the walls first, and decides there the next morning. (With a road twice as fast
          // as a meadow it could be at the walls from beyond its own sight in a day, and it stormed towns held
          // by nearly twice what it led.) One whose defender it has just beaten it goes straight in at.
          let at = s.y * w + s.x;
          if (L.guards && !foeDown && !inSight(s.x, s.y) && f.cost[at]! > 0) {
            const near = sightOf(h) - 2;
            while (f.from[at]! >= 0 && Math.max(Math.abs((at % w) - s.x), Math.abs(Math.floor(at / w) - s.y)) < near) at = f.from[at]!;
            if (at !== h.y * w + h.x) offerUp(at % w, Math.floor(at / w), 4000, false);
          } else offerUp(s.x, s.y, 6000, true);
        } else if (s.owner === p && leader) {
          // Home, when enough waits there to be worth the walk.
          const t = g.towns.find((q) => q.site === s.id)!;
          const there = waiting(g, p, t, h);
          // (Leading half as much again as the strongest host it remembers, or with that host just beaten, it has enough: what waits is an errand like
          // another. Before, what had gathered at home was always worth more than the other ruler's last town, and a
          // leader of 70,000 went back across the country for 90,000 more, week after week.)
          const host = strongest(g, p), enough = L.guards && (foeDown || (host > 0 ? mine * 2 >= host * 3 : mine >= 600 + 120 * g.day));
          if (there >= Math.max(300, mine / 3)) offerUp(s.x, s.y, enough ? Math.min(1200, there * 2) : there * 2, false);
        }
        break;
      default:
    }
  }
  // Its own town in danger: a hero of the other side in sight within a day and a half of it, leading more than
  // those at home (and their walls) could turn away. (It lost games to an opponent that walked into its town,
  // in plain sight for two days, while its own stronger hero went on to flag a mine.)
  const mine0 = townsOf(g, p)[0], hs = mine0 ? g.sites[mine0.site]! : undefined;
  let threat: Hero | undefined;
  // In a country it also goes by what it remembers (`Side.met`): a host it saw two days ago behind a hill is
  // still coming. `due` is how many days the nearest such host, by what it led when last seen, would need to
  // be at this town, if it has marched for it ever since: its leash. (It had a host in sight 27 tiles from its
  // town, went home, took the garrison out again the next morning, and lost the town four days later.)
  let due = 1 << 30;
  if (L.guards && leader && mine0 && hs) {
    const inside = worthOf(mine0.garrison) + heroesAt(g, p, hs.x, hs.y).filter((q) => q.id !== h.id).reduce((n, q) => n + worthOf(q.army), 0);
    const holds = Math.trunc((inside * (100 + 40 * (mine0.built[TB.walls] ?? 0))) / 100);
    for (const o of g.heroes) {
      if (o.owner === p || o.down || !inSight(o.x, o.y)) continue;
      if (Math.max(Math.abs(o.x - hs.x), Math.abs(o.y - hs.y)) > 16 || worthOf(o.army) <= holds) continue;
      if (!threat || worthOf(o.army) > worthOf(threat.army)) threat = o;
    }
    if (g.map.regions.length > 0) for (const m of side.met) {
      const o = g.heroes[m.hero];
      if (!o || o.owner === p || m.worth <= holds) continue;
      // Only a host that has come out: one seen nearer this town than its own (which is this one's, turned).
      const far = Math.max(Math.abs(m.x - hs.x), Math.abs(m.y - hs.y)), fromIts = Math.max(Math.abs(m.x - (w - 1 - hs.x)), Math.abs(m.y - (mh - 1 - hs.y)));
      if (far >= fromIts) continue;
      // As the crow flies, at a day's march over middling ground: it is not to be late for.
      const march = Math.ceil((far * 125) / mp), left = march - (g.day - m.day);
      // Not seen again long after it could have come: it went elsewhere. (A host comes slowly, by ways it has
      // to find and open: one seen 39 tiles off was nine days coming, and one 64 off, twelve.)
      if (left < -(REMEMBERS + 2 * march)) continue;
      if (left < due) {
        due = left;
        if (!threat && !o.down && inSight(o.x, o.y)) threat = o;
      }
    }
  }
  // That comes before every errand: it meets the hero if the fight looks good, and failing that goes home, and
  // there it stays while the danger is in sight.
  if (threat && hs && (due === 1 << 30 || due <= days(hs.x, hs.y) + 1 || Math.max(Math.abs(threat.x - hs.x), Math.abs(threat.y - hs.y)) <= 16)) {
    const fc = forecast(g, h, threat.x, threat.y);
    if (fc && fc.known && fc.verdict <= L.dare && days(threat.x, threat.y) > 0) return { x: threat.x, y: threat.y };
    if (days(hs.x, hs.y) > 0) return { x: hs.x, y: hs.y };
  }
  // A host it remembers could be at its town as soon as it could itself: home, and stay.
  if (hs && due <= days(hs.x, hs.y) + 1 && days(hs.x, hs.y) > 0) return { x: hs.x, y: hs.y };
  // And nothing is worth going for that it could not be home from before that host could be there.
  if (hs && due < 1 << 30) {
    const back = flood(g, p, hs.x, hs.y), kept = offers.filter((o) => {
      const c = back.cost[o.y * w + o.x]!;
      return c >= 0 && days(o.x, o.y) + Math.ceil(c / mp) + 1 <= due;
    });
    offers.length = 0;
    offers.push(...kept);
    leash = { back: back.cost, due };
  }
  // A hero of the other side in plain sight: fought if the fight looks good.
  if (leader) for (const o of g.heroes) {
    if (o.owner === p || o.down || !inSight(o.x, o.y)) continue;
    offerUp(o.x, o.y, 1200 + worthOf(o.army), true);
  }
  // The other town is across the river, where this side's own would be if the map were turned round. Once the
  // early pickings are in, or the hero that guards it has been beaten, the leader makes for it: by the road if
  // it knows one, and otherwise toward the edge of what it knows that lies nearest it.
  const home = townsOf(g, p)[0];
  const campaign = leader && home !== undefined && (foeDown || (g.day >= L.campaign && (!L.guards || g.map.regions.length > 0 || mine >= 600 + 120 * g.day)));
  const fx = home ? w - 1 - g.sites[home.site]!.x : 0, fy = home ? mh - 1 - g.sites[home.site]!.y : 0;
  const n = w * mh;
  // Ground that wild things hold is not ground to go and look from: to arrive there is to fight them. (In a
  // country of regions the nearest ground it had not seen past was, often enough, the far side of a den, and
  // it walked into one held by twice what it led.)
  const held = new Set<number>();
  for (const s of g.sites) if (!s.gone && s.guards.length > 0 && known(s)) held.add(s.y * w + s.x);
  const home0 = townsOf(g, p)[0], homeAt = home0 ? g.map.region[g.sites[home0.site]!.y * w + g.sites[home0.site]!.x] : -1;
  const frontier = (cost: Int32Array, clear: (i: number) => boolean, mine: boolean): { x: number; y: number } | null => {
    let at: { x: number; y: number } | null = null, least = 1 << 30;
    for (let k = 0; k < n; k++) {
      const i = p === 1 ? n - 1 - k : k, x = i % w, y = (i - x) / w;
      if (x < 1 || y < 1 || x >= w - 1 || y >= mh - 1) continue;
      const c = cost[i]!;
      if (c <= 0 || c >= least || taken.has(i) || held.has(i) || !clear(i) || (mine && g.map.region[i] !== homeAt)) continue;
      if (side.seen[i + 1] === 0 || side.seen[i - 1] === 0 || side.seen[i + w] === 0 || side.seen[i - w] === 0) {
        at = { x, y };
        least = c;
      }
    }
    return at;
  };
  // In a country it does not march on the other town while there is ground of its own home it has not looked
  // at: what a ruler has not found at home (its crystal, as often as not) it marches without. (At day 15, with
  // a quarter of its home unseen, it set off for a town four dens away and never came back to look.)
  const homeLeft = g.map.regions.length > 0 && !foeDown && frontier(f.cost, () => true, true) !== null;
  let toward: { x: number; y: number } | null = null;
  if (campaign && !homeLeft && side.seen[fy * w + fx] === 0) {
    let least = 1 << 30;
    for (let k = 0; k < n; k++) {
      const i = p === 1 ? n - 1 - k : k, x = i % w, y = (i - x) / w;
      if (x < 1 || y < 1 || x >= w - 1 || y >= mh - 1 || f.cost[i]! <= 0 || held.has(i)) continue;
      if (side.seen[i + 1] === 1 && side.seen[i - 1] === 1 && side.seen[i + w] === 1 && side.seen[i - w] === 1) continue;
      const d = (x - fx) * (x - fx) + (y - fy) * (y - fy);
      if (d < least) {
        least = d;
        toward = { x, y };
      }
    }
    // Worth more than most errands, and more still with the way open.
    if (toward) offerUp(toward.x, toward.y, foeDown ? 5000 : 1500, false);
  }
  // The nearest edge of the map it knows. (Looked for from its own end of the map, so the far side's choice is
  // the near side's turned.)
  let edge: { x: number; y: number } | null = null, edgeCost = 1 << 30;
  for (let k = 0; k < n; k++) {
    const i = p === 1 ? n - 1 - k : k, x = i % w, y = (i - x) / w;
    if (x < 1 || y < 1 || x >= w - 1 || y >= mh - 1) continue;
    const c = f.cost[i]!;
    if (c <= 0 || c >= edgeCost || taken.has(i) || held.has(i)) continue;
    if (side.seen[i + 1] === 0 || side.seen[i - 1] === 0 || side.seen[i + w] === 0 || side.seen[i - w] === 0) {
      edge = { x, y };
      edgeCost = c;
    }
  }
  // In a country of regions there is always more to find than it has found: looking is an errand like any
  // other, and not only what is left when there is nothing to take. (Without it a ruler took what it happened
  // to walk past, and at day 60 had one mine of the four in its own region.) Its own home comes first: the
  // nearest edge of what it knows of that is worth half as much again as any other. And a day's looking is a
  // day's march: from the first edge it goes on to the next that the first will not already have shown it.
  const looks: { x: number; y: number }[] = [];
  if (g.map.regions.length > 0) {
    const near = frontier(f.cost, () => true, true) ?? edge;
    // The other ruler's first town is taken and it rules on, from somewhere nobody here has seen: there is nothing
    // left worth as much as finding out where. (A leader of 60,000 went on opening chests for forty days.)
    const hidden = leader && g.sites.some((s) => s.kind === ST.Town && s.x === fx && s.y === fy && s.owner === p) && !g.sites.some((s) => s.kind === ST.Town && known(s) && s.owner >= 0 && s.owner !== p);
    if (near) {
      looks.push(near);
      offerUp(near.x, near.y, hidden ? 4000 : g.map.region[near.y * w + near.x] === homeAt ? Math.trunc((L.looks * 3) / 2) : L.looks, false);
    }
  }
  const best = pick();
  if (best && toward && g.map.regions.length > 0 && best.x === toward.x && best.y === toward.y) {
    // Marching on the other town through country it has not seen: from the edge of what it knows it goes on
    // into the fog, toward the town, as far as the day goes (a hero sent into the fog starts no fight it was
    // not sent to). Stopping at the edge every morning, it crossed a region at five tiles a day.
    const dx = fx - toward.x, dy = fy - toward.y, far = Math.max(Math.abs(dx), Math.abs(dy), 1);
    const on = { x: Math.max(1, Math.min(w - 2, toward.x + Math.trunc((dx * 10) / far))), y: Math.max(1, Math.min(mh - 2, toward.y + Math.trunc((dy * 10) / far))) };
    return side.seen[on.y * w + on.x] === 0 ? { ...best, then: [on] } : best;
  }
  if (best && looks[0] && best.x === looks[0].x && best.y === looks[0].y) {
    // Going to look: as far as the day goes. Each stop is beyond what the last one sees.
    const reach = REALM.heroSight + 2;
    let spent = f.cost[best.y * w + best.x]!;
    for (let k = 0; k < 3 && spent < h.mp; k++) {
      const from = looks[looks.length - 1]!, f2 = flood(g, p, from.x, from.y, 1 << 30, -1, true);
      const next = frontier(f2.cost, (i) => looks.every((q) => Math.max(Math.abs((i % w) - q.x), Math.abs(Math.floor(i / w) - q.y)) > reach), false);
      if (!next) break;
      spent += f2.cost[next.y * w + next.x]!;
      looks.push(next);
    }
    return { ...best, then: looks.slice(1) };
  }
  if (best) return best;
  // Nothing to take: look.
  return edge;
}

