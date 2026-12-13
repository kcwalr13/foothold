// The Realm's day. In the morning each side gives its orders, with no clock running; then the day plays out
// for both sides at the same moment, and nobody can touch it. Everything here is whole numbers.
import { SK } from '../sim/data';
import { REALM, TB, people } from './data';
import { fallenWorth, fought } from './fight';
import { findPath, type PathStep } from './path';
import {
  addHero, arms, copyArmy, give, heroAt, heroesOf, income, inOwnTown, mpOf, offer, picksWaiting, reveal, roll, siteAt, skillOf, take, townOf, townsOf, worthOf,
} from './state';
import { ST, type DayEvent, type DayLog, type FightReport, type FightSeat, type FightSetup, type Hero, type Order, type Realm, type Site, type Stack, type Town } from './types';

const whole = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n);

/** Experience, and the levels it brings. */
export function learn(g: Realm, h: Hero, xp: number, log?: DayEvent[], tick = 0): void {
  h.xp += Math.max(0, Math.trunc((xp * (100 + 25 * skillOf(h, SK.learning))) / 100));
  while (h.lvl < REALM.levelMax && h.xp >= REALM.levelXp * h.lvl) {
    h.xp -= REALM.levelXp * h.lvl;
    h.lvl++;
    log?.push({ t: 'level', tick, hero: h.id, lvl: h.lvl });
  }
}

/** Why a town can't put this building up (or raise it a level) this morning, or '' if it can. */
export function buildBlock(g: Realm, t: Town, b: number): string {
  const P = people(t.people), B = P.buildings[b];
  if (!B) return 'No such building';
  const level = t.built[b] ?? 0;
  if (level >= B.gold.length) return 'Built';
  if (t.builtOn === g.day) return 'One building a day';
  for (const [need, lvl] of B.needs) if ((t.built[need] ?? 0) < lvl) return `Needs the ${P.buildings[need]!.name}`;
  const side = g.sides[g.sites[t.site]!.owner];
  if (!side) return 'Not yours';
  if (side.gold < B.gold[level]!) return `Needs ${B.gold[level]} gold`;
  if (side.crystal < B.crystal[level]!) return `Needs ${B.crystal[level]} crystal`;
  return '';
}

/** Gives an order. Returns '' if it was carried out, or why it was not. */
export function order(g: Realm, o: Order): string {
  if (g.winner !== -1) return 'The game is over';
  const side = g.sides[o.p];
  if (!side || side.out) return 'No such side';
  const heroOf = (id: number): Hero | undefined => {
    const h = whole(id) ? g.heroes[id] : undefined;
    return h && h.owner === o.p ? h : undefined;
  };
  const townOfMine = (site: number): Town | undefined => {
    const t = whole(site) ? townOf(g, site) : undefined;
    return t && g.sites[t.site]!.owner === o.p ? t : undefined;
  };
  switch (o.t) {
    case 'go': {
      const h = heroOf(o.hero);
      if (!h || h.down) return 'No such hero';
      const { w, h: hh } = g.map;
      if (!whole(o.x) || !whole(o.y) || o.x < 0 || o.y < 0 || o.x >= w || o.y >= hh) return 'Off the map';
      if (side.seen[o.y * w + o.x] === 0) return 'Nobody has been there yet';
      if (o.x === h.x && o.y === h.y) {
        h.gx = h.gy = -1;
        return '';
      }
      if (!findPath(g, o.p, h.x, h.y, o.x, o.y)) return 'No way there that you know of';
      h.gx = o.x;
      h.gy = o.y;
      return '';
    }
    case 'halt': {
      const h = heroOf(o.hero);
      if (!h) return 'No such hero';
      h.gx = h.gy = -1;
      return '';
    }
    case 'stance': {
      const h = heroOf(o.hero);
      if (!h || (o.s !== 0 && o.s !== 1)) return 'No such hero';
      h.stance = o.s;
      return '';
    }
    case 'build': {
      const t = townOfMine(o.town);
      if (!t || !whole(o.b)) return 'No such town';
      const why = buildBlock(g, t, o.b);
      if (why) return why;
      const B = people(t.people).buildings[o.b]!, level = t.built[o.b] ?? 0;
      side.gold -= B.gold[level]!;
      side.crystal -= B.crystal[level]!;
      t.built[o.b] = level + 1;
      t.builtOn = g.day;
      // A new dwelling comes with its first week's creatures.
      if (B.dwelling >= 0 && level === 0) t.pool[B.dwelling] = (t.pool[B.dwelling] ?? 0) + people(t.people).creatures[B.dwelling]!.growth;
      return '';
    }
    case 'recruit': {
      const t = townOfMine(o.town);
      if (!t || !whole(o.slot) || !whole(o.n) || o.n <= 0) return 'No such town';
      const c = people(t.people).creatures[o.slot];
      if (!c) return 'No such creature';
      const n = Math.min(o.n, t.pool[o.slot] ?? 0);
      if (n <= 0) return 'None left this week';
      if (side.gold < c.gold * n || side.crystal < c.crystal * n) return 'Not enough gold';
      const s = g.sites[t.site]!;
      const h = o.to === 1 ? heroAt(g, s.x, s.y) : undefined;
      if (o.to === 1 && (!h || h.owner !== o.p)) return 'No hero in town';
      side.gold -= c.gold * n;
      side.crystal -= c.crystal * n;
      t.pool[o.slot]! -= n;
      give(h ? h.army : t.garrison, c.kind, n);
      return '';
    }
    case 'shift': {
      const t = townOfMine(o.town);
      if (!t || !whole(o.kind) || !whole(o.n) || o.n <= 0) return 'No such town';
      const s = g.sites[t.site]!, h = heroAt(g, s.x, s.y);
      if (!h || h.owner !== o.p) return 'No hero in town';
      const from = o.to === 1 ? t.garrison : h.army, to = o.to === 1 ? h.army : t.garrison;
      const n = take(from, o.kind as never, o.n);
      if (n === 0) return 'None to move';
      give(to, o.kind as never, n);
      return '';
    }
    case 'hire': {
      const t = townOfMine(o.town);
      if (!t) return 'No such town';
      const why = hireBlock(g, t);
      if (why) return why;
      side.gold -= REALM.heroPrice[heroesOf(g, o.p).length]!;
      addHero(g, o.p, t);
      reveal(g);
      return '';
    }
    case 'skill': {
      const h = heroOf(o.hero);
      if (!h || (o.pick !== 0 && o.pick !== 1)) return 'No such hero';
      if (picksWaiting(h) <= 0) return 'Nothing to pick';
      const sk = offer(h)[o.pick]!;
      while (h.skills.length < 8) h.skills.push(0);
      h.skills[sk]!++;
      h.mpMax = mpOf(h);
      return '';
    }
    case 'chest': {
      const h = heroOf(o.hero);
      if (!h || (o.pick !== 0 && o.pick !== 1)) return 'No such hero';
      const tier = h.chests.shift();
      if (tier === undefined) return 'No chest to open';
      if (o.pick === 0) {
        const gold = Math.trunc((REALM.chestGold[tier]! * (100 + 30 * skillOf(h, SK.treasure))) / 100);
        side.gold += gold;
        side.stats.gold += gold;
      } else learn(g, h, REALM.chestXp[tier]!);
      return '';
    }
  }
}

/** Why a town can't hire a hero this morning, or '' if it can. */
export function hireBlock(g: Realm, t: Town): string {
  const s = g.sites[t.site]!, side = g.sides[s.owner];
  if (!side) return 'Not yours';
  if ((t.built[TB.tavern] ?? 0) < 1) return 'Needs the Tavern';
  const have = heroesOf(g, s.owner).length;
  if (have >= REALM.heroMax) return 'Three heroes at most';
  if (heroAt(g, s.x, s.y)) return 'A hero is in the way: send it out first';
  if (side.gold < REALM.heroPrice[have]!) return `Needs ${REALM.heroPrice[have]} gold`;
  return '';
}

// ---------------------------------------------------------------- fights

const merged = (a: readonly Stack[], b: readonly Stack[]): Stack[] => {
  const out = copyArmy(a);
  for (const s of b) give(out, s.kind, s.n);
  return out;
};

function seatOfHero(g: Realm, h: Hero): FightSeat {
  return {
    owner: h.owner, hero: h.id, people: g.sides[h.owner]!.people, army: copyArmy(h.army), arms: arms(g, h.owner), towers: 0, stance: h.stance,
    lead: { kind: h.kind, lvl: h.lvl, skills: [...h.skills] },
  };
}

const seatOfGuards = (s: Site): FightSeat => ({ owner: -1, hero: -1, people: 'knight', army: copyArmy(s.guards), arms: 0, towers: 0, stance: 0 });

/** Who defends a town: its garrison, the hero inside if there is one, and its walls. Null if nobody is home. */
function seatOfTown(g: Realm, s: Site): FightSeat | null {
  const t = townOf(g, s.id)!, inside = heroAt(g, s.x, s.y);
  const h = inside && inside.owner === s.owner ? inside : undefined;
  const army = merged(t.garrison, h ? h.army : []);
  if (army.length === 0 && !h) return null;
  return {
    owner: s.owner, hero: h ? h.id : -1, people: t.people, army, arms: t.built[TB.smithy] ?? 0, towers: (t.built[TB.walls] ?? 0) * 2, stance: 0,
    lead: h ? { kind: h.kind, lvl: h.lvl, skills: [...h.skills] } : undefined,
  };
}

/** Side 0 stands on the left of every battlefield and side 1 on the right; whoever they fight takes the other end. */
const seated = (mine: FightSeat, other: FightSeat): [FightSeat, FightSeat] => (mine.owner === 1 || (mine.owner !== 0 && other.owner === 0) ? [other, mine] : [mine, other]);

/** A fallen hero: off the map, and back at a town of its side some mornings later with nobody under its banner. */
function fall(g: Realm, h: Hero, log: DayEvent[], tick: number, keep: Stack[] | null): void {
  h.army = keep ?? [];
  h.down = g.day + (keep ? 1 : REALM.heroBack);
  h.gx = h.gy = -1;
  log.push({ t: 'fall', tick, hero: h.id, back: h.down });
}

/**
 * Fights a staged battle and writes what came of it into the realm: armies cut down to who is left, heroes
 * taught or sent home, the winner's First aid. Returns the report; the caller sees to the place it was over.
 */
function settle(g: Realm, setup: FightSetup, x: number, y: number, site: number, log: DayEvent[], tick: number): FightReport {
  const out = fought(setup);
  const report: FightReport = { x, y, site, setup, winner: out.winner, ticks: out.ticks, fled: out.fled, after: out.after, mended: [], xp: [0, 0] };
  for (let k = 0; k < 2; k++) {
    const seat = setup.seats[k]!, foe = setup.seats[1 - k]!;
    if (seat.owner >= 0) {
      const st = g.sides[seat.owner]!.stats;
      st.fights++;
      if (out.winner === k) st.won++;
      else if (out.winner === 1 - k) st.lost++;
    }
    const h = seat.hero >= 0 ? g.heroes[seat.hero]! : undefined;
    let left = out.after[k]!;
    if (out.winner === k && h) {
      // First aid: some of the winner's fallen get up again.
      const aid = 12 * skillOf(h, SK.firstAid);
      if (aid > 0) for (const b of seat.army) {
        const back = Math.trunc(((b.n - (left.find((s) => s.kind === b.kind)?.n ?? 0)) * aid) / 100);
        if (back > 0) {
          give(left, b.kind, back);
          give(report.mended, b.kind, back);
        }
      }
      const xp = fallenWorth(foe.army, out.after[1 - k]!) + (foe.lead ? 150 * foe.lead.lvl : 0);
      learn(g, h, xp, log, tick);
      report.xp[k] = xp;
    }
    report.after[k] = left;
    if (!h || out.winner === k) continue;
    // Not the winner. Beaten outright, it is off the map for a while; fallen back, it is home tomorrow with what
    // it has left; and where nobody won, it stays where it is if anyone still stands with it.
    if (out.winner === 1 - k) fall(g, h, log, tick, out.fled ? left : null);
    else if (out.fled) fall(g, h, log, tick, left);
    else if (left.length === 0) fall(g, h, log, tick, null);
  }
  log.push({ t: 'fight', tick, fight: report });
  return report;
}

/** Hands a seat's survivors back: to its hero first, up to what each stack of its had, and the rest to the garrison. */
function handBack(h: Hero | undefined, garrison: Stack[] | undefined, left: readonly Stack[]): void {
  const pool = copyArmy(left);
  if (h && h.down === 0) {
    const had = copyArmy(h.army);
    h.army = [];
    for (const s of had) give(h.army, s.kind, take(pool, s.kind, s.n));
    if (!garrison) for (const s of pool) give(h.army, s.kind, s.n);
  }
  if (garrison) {
    garrison.length = 0;
    for (const s of pool) give(garrison, s.kind, s.n);
  }
}

/** What stands in a hero's way at a tile, as a fight: null if nothing would be fought there. */
function fightAt(g: Realm, h: Hero, x: number, y: number): { setup: FightSetup; site: number; foe: FightSeat } | null {
  const s = siteAt(g, x, y);
  const mine = seatOfHero(g, h);
  let foe: FightSeat | null = null;
  if (s && s.kind === ST.Town) {
    if (s.owner !== h.owner) foe = seatOfTown(g, s);
  } else if (s && s.guards.length > 0) foe = seatOfGuards(s);
  else {
    const o = heroAt(g, x, y);
    if (o && o.owner !== h.owner) foe = seatOfHero(g, o);
  }
  if (!foe) return null;
  return { setup: { seed: g.rng, seats: seated(mine, foe) }, site: s ? s.id : -1, foe };
}

export interface Forecast {
  /** What would be fought: wild things, a town's defenders, or a hero. */
  what: 'guards' | 'town' | 'hero';
  foe: Stack[];
  towers: number;
  /** Whether a hero leads them, and its level. */
  lead: number;
  /** 0 easy, 1 a fair fight, 2 costly, 3 deadly, 4 too close to call. */
  verdict: number;
  /** What the hero would lose, if it fought now with what it has. */
  losses: Stack[];
  /** False when the side can't see who is there just now, and the rest is what it last knew or nothing. */
  known: boolean;
}

/** How a fight at a tile would go for a hero if it were fought this minute: what a scout would tell you. */
export function forecast(g: Realm, h: Hero, x: number, y: number): Forecast | null {
  const f = fightAt(g, h, x, y);
  if (!f) return null;
  const side = g.sides[h.owner]!, s = f.site >= 0 ? g.sites[f.site]! : undefined;
  const what = s ? (s.kind === ST.Town ? 'town' : 'guards') : 'hero';
  // Wild things are plain to see from anywhere once found; a town's defenders and a hero only while in sight.
  const known = what === 'guards' || side.vis[y * g.map.w + x] === 1;
  if (!known) return { what, foe: [], towers: 0, lead: 0, verdict: 4, losses: [], known };
  const out = fought(f.setup);
  const k = f.setup.seats[0]!.hero === h.id ? 0 : 1;
  const had = worthOf(h.army), left = worthOf(out.after[k]!);
  const lost = had === 0 ? 100 : Math.trunc(((had - left) * 100) / had);
  const losses: Stack[] = [];
  for (const st of h.army) {
    const n = st.n - (out.after[k]!.find((a) => a.kind === st.kind)?.n ?? 0);
    if (n > 0) losses.push({ kind: st.kind, n });
  }
  const verdict = out.winner === k ? (lost < 12 ? 0 : lost < 40 ? 1 : 2) : out.winner === 1 - k ? 3 : 4;
  return { what, foe: copyArmy(f.foe.army), towers: f.foe.towers, lead: f.foe.lead?.lvl ?? 0, verdict, losses, known };
}

// ---------------------------------------------------------------- the day

/** Plays a day out for every side at once, and leaves the realm at the next morning. */
export function runDay(g: Realm): DayLog {
  const log: DayEvent[] = [];
  const day = g.day;
  if (g.winner !== -1) return { day, events: log };
  const { w } = g.map;
  // Roads are chosen at dawn, by what each side knew then.
  const paths = new Map<number, PathStep[]>();
  const spent = new Map<number, number>();
  for (const h of g.heroes) {
    if (h.down || h.gx < 0) continue;
    const p = findPath(g, h.owner, h.x, h.y, h.gx, h.gy);
    if (p && p.length > 0) paths.set(h.id, p);
    else h.gx = h.gy = -1;
  }
  const stepTo = (h: Hero, s: PathStep, tick: number) => {
    log.push({ t: 'step', tick, hero: h.id, fx: h.x, fy: h.y, x: s.x, y: s.y });
    h.x = s.x;
    h.y = s.y;
    h.mp -= s.cost;
    spent.set(h.id, (spent.get(h.id) ?? 0) + s.cost);
    paths.get(h.id)!.shift();
  };
  const drawn = new Set<number>();
  const stop = (h: Hero) => {
    paths.delete(h.id);
    h.gx = h.gy = -1;
  };
  for (let tick = 1; tick <= REALM.dayTicks; tick++) {
    // Who is due a step this tick, judged by where everyone stood when it began.
    const due: { h: Hero; s: PathStep }[] = [];
    for (const h of g.heroes) {
      const path = h.down ? undefined : paths.get(h.id);
      const s = path?.[0];
      if (!s || s.cost > h.mp) continue;
      if (((spent.get(h.id) ?? 0) + s.cost) * REALM.dayTicks > h.mpMax * tick) continue;
      due.push({ h, s });
    }
    if (due.length === 0 && tick > 1) {
      // Nothing can move any more today unless someone is only waiting for the clock: look ahead cheaply.
      let waiting = false;
      for (const h of g.heroes) {
        const s = h.down ? undefined : paths.get(h.id)?.[0];
        if (s && s.cost <= h.mp) waiting = true;
      }
      if (!waiting) break;
      continue;
    }
    const stood = new Set<number>();
    for (const h of g.heroes) if (!h.down) stood.add(h.y * w + h.x);
    const claimed = new Set<number>();
    const arrivals: { h: Hero; s: PathStep; site: Site }[] = [];
    let moved = false;
    for (const { h, s } of due) {
      const at = s.y * w + s.x;
      const site = siteAt(g, s.x, s.y);
      if (site) {
        arrivals.push({ h, s, site });
        continue;
      }
      // Two heroes never share a tile: whoever would step where another stands, or is stepping, waits a tick.
      if (stood.has(at) || claimed.has(at)) continue;
      claimed.add(at);
      stepTo(h, s, tick);
      moved = true;
    }
    if (moved) reveal(g);
    // Heroes of different sides that now stand next to each other fight, unless one is behind its own walls.
    for (const a of g.heroes) for (const b of g.heroes) {
      if (a.id >= b.id || a.owner === b.owner || a.down || b.down || drawn.has(a.id * 64 + b.id)) continue;
      if (Math.abs(a.x - b.x) > 1 || Math.abs(a.y - b.y) > 1 || inOwnTown(g, a) || inOwnTown(g, b)) continue;
      const setup: FightSetup = { seed: roll(g, 1 << 30), seats: seated(seatOfHero(g, a), seatOfHero(g, b)) };
      const first = setup.seats[0]!.hero === a.id ? a : b;
      const r = settle(g, setup, first.x, first.y, -1, log, tick);
      // Two that fought to no end leave each other be until tomorrow.
      if (r.winner === -1) drawn.add(a.id * 64 + b.id);
      for (let k = 0; k < 2; k++) {
        const h = g.heroes[setup.seats[k]!.hero]!;
        if (h.down === 0) handBack(h, undefined, r.after[k]!);
        else stop(h);
      }
    }
    // Arrivals at places.
    for (const { h, s, site } of arrivals) {
      if (h.down || site.gone) continue;
      const other = heroAt(g, s.x, s.y);
      if (site.kind === ST.Town) {
        if (site.owner === h.owner) {
          if (!other) stepTo(h, s, tick);
          continue;
        }
        const was = site.owner, t = townOf(g, site.id)!;
        const foe = seatOfTown(g, site);
        if (foe) {
          const mine = seatOfHero(g, h);
          const setup: FightSetup = { seed: roll(g, 1 << 30), seats: seated(mine, foe) };
          const k = setup.seats[0] === mine ? 0 : 1;
          const r = settle(g, setup, site.x, site.y, site.id, log, tick);
          const inside = foe.hero >= 0 ? g.heroes[foe.hero]! : undefined;
          if (h.down === 0) handBack(h, undefined, r.after[k]!);
          if (r.winner !== k) {
            // The town held (or nobody won): its defenders go back to their posts, and the attacker's journey ends.
            handBack(inside, t.garrison, r.after[1 - k]!);
            stop(h);
            continue;
          }
          t.garrison.length = 0;
        }
        site.owner = h.owner;
        g.sides[h.owner]!.stats.taken++;
        log.push({ t: 'town', tick, site: site.id, owner: h.owner, was });
        if (!heroAt(g, s.x, s.y)) stepTo(h, s, tick);
        reveal(g);
        continue;
      }
      if (other && other.id !== h.id) continue;
      if (site.guards.length > 0) {
        const mine = seatOfHero(g, h);
        const setup: FightSetup = { seed: roll(g, 1 << 30), seats: seated(mine, seatOfGuards(site)) };
        const k = setup.seats[0] === mine ? 0 : 1;
        const r = settle(g, setup, site.x, site.y, site.id, log, tick);
        site.guards = r.winner === k ? [] : copyArmy(r.after[1 - k]!);
        if (h.down === 0) handBack(h, undefined, r.after[k]!);
        if (r.winner !== k) {
          if (h.down === 0) stop(h);
          continue;
        }
      }
      if (site.kind === ST.Chest) {
        site.gone = true;
        h.chests.push(site.tier);
        log.push({ t: 'chest', tick, hero: h.id, site: site.id });
      } else if (site.kind === ST.Den) {
        site.gone = true;
        const up = 100 + 30 * skillOf(h, SK.treasure);
        const gold = Math.trunc((REALM.denGold[site.tier]! * up) / 100), crystal = REALM.denCrystal[site.tier]!;
        const side = g.sides[h.owner]!;
        side.gold += gold;
        side.crystal += crystal;
        side.stats.gold += gold;
        side.stats.crystal += crystal;
        log.push({ t: 'clear', tick, hero: h.id, site: site.id, gold, crystal });
      } else if (site.owner !== h.owner) {
        const was = site.owner;
        site.owner = h.owner;
        log.push({ t: 'flag', tick, hero: h.id, site: site.id, owner: h.owner, was });
      }
      stepTo(h, s, tick);
      reveal(g);
    }
    // Journeys' ends.
    for (const h of g.heroes) {
      const path = paths.get(h.id);
      if (path && path.length === 0 && !h.down) {
        stop(h);
        log.push({ t: 'arrive', tick, hero: h.id });
      }
    }
  }
  dusk(g, log);
  return { day, events: log };
}

/** The end of a day: what came in, a new week if it is one, heroes home from their beds, and whether anyone has lost. */
function dusk(g: Realm, log: DayEvent[]): void {
  const tick = REALM.dayTicks;
  for (const side of g.sides) {
    if (side.out) continue;
    const inc = income(g, side.id);
    side.gold += inc.gold;
    side.crystal += inc.crystal;
    side.stats.gold += inc.gold;
    side.stats.crystal += inc.crystal;
    log.push({ t: 'income', tick, p: side.id, gold: inc.gold, crystal: inc.crystal });
  }
  g.day++;
  if ((g.day - 1) % REALM.week === 0) {
    for (const t of g.towns) {
      const P = people(t.people);
      P.buildings.forEach((b, i) => {
        if (b.dwelling >= 0 && (t.built[i] ?? 0) > 0) t.pool[b.dwelling] = (t.pool[b.dwelling] ?? 0) + P.creatures[b.dwelling]!.growth;
      });
    }
    for (const s of g.sites) if (!s.gone) for (const st of s.guards) st.n += Math.max(1, Math.trunc((st.n * REALM.guardGrowth) / 100));
    // Leadership: volunteers find their way to a hero's banner each week.
    for (const h of g.heroes) {
      const n = 2 * skillOf(h, SK.leadership);
      if (n > 0 && h.down === 0) give(h.army, people(g.sides[h.owner]!.people).creatures[0]!.kind, n);
    }
    log.push({ t: 'week', tick, week: (g.day - 1) / REALM.week + 1 });
  }
  for (const side of g.sides) {
    if (!side.out && townsOf(g, side.id).length === 0) {
      side.out = true;
      log.push({ t: 'out', tick, p: side.id });
    }
  }
  for (const h of g.heroes) {
    if (h.down > 0 && h.down <= g.day && !g.sides[h.owner]!.out) {
      const home = townsOf(g, h.owner).find((t) => !heroAt(g, g.sites[t.site]!.x, g.sites[t.site]!.y));
      if (home) {
        h.x = g.sites[home.site]!.x;
        h.y = g.sites[home.site]!.y;
        h.down = 0;
        log.push({ t: 'back', tick, hero: h.id });
      }
    }
    h.mpMax = mpOf(h);
    h.mp = h.mpMax;
  }
  reveal(g);
  const left = g.sides.filter((s) => !s.out);
  if (left.length === 1) g.winner = left[0]!.id;
  else if (left.length === 0) g.winner = -2;
}

