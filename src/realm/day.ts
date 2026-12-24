// The Realm's day. In the morning each side gives its orders, with no clock running; then the day plays out
// for both sides at the same moment, and nobody can touch it. Everything here is whole numbers.
import { worth } from '../kinds';
import { SK } from './skills';
import { loreOf, studyBlock, studyCost } from './lore';
import { ARTIFACTS, DWELLINGS, REALM, SPELLS, TB, GUARDS, bandOf, buildingCost, classOf, creatureCost, dwellingHolds, growGuards, grownBy, isMine, levelName, marketLot, needsOf, pay, people, peopleOf, short, xpFor } from './data';
import { fallenWorth, fought } from './fight';
import { findPath, nearestTo, type PathStep } from './path';
import {
  addHero, arms, copyArmy, creatureIn, give, growthIn, makeoverIn, heroAt, heroesAt, heroesOf, honedBy, honedOf, income, inOwnTown, manaOf, mpOf, castCost, gainsOf, goingOf, hasCap, loreIncome, relearn, spellRoom, picksWaiting, reveal, siteAt, skillOf, skillsOf, take, townOf, townsOf, towerSpells, unhired, watch, worthOf,
} from './state';
import { RES, ST, type Purse, type DayEvent, type DayLog, type FightAsk, type FightPart, type FightReport, type FightSeat, type FightSetup, type Hero, type Order, type Outcome, type Realm, type Site, type Stack, type Town } from './types';

const whole = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n);

/** How many stops a hero's road may have after the first. */
export const STOPS = 5;

/** Experience, and the levels it brings. */
export function learn(g: Realm, h: Hero, xp: number, log?: DayEvent[], tick = 0): void {
  h.xp += Math.max(0, Math.trunc((xp * (100 + 25 * skillOf(h, SK.learning))) / 100));
  while (h.lvl < REALM.levelMax && h.xp >= xpFor(h.lvl)) {
    h.xp -= xpFor(h.lvl);
    h.lvl++;
    log?.push({ t: 'level', tick, hero: h.id, lvl: h.lvl });
  }
}

const ROMAN = ['', 'I', 'II', 'III', 'IV'];

/** Why a town can't put this building up (or raise it a level) this morning, or '' if it can. */
export function buildBlock(g: Realm, t: Town, b: number): string {
  const P = people(t.people), B = P.buildings[b];
  if (!B) return 'No such building';
  const level = t.built[b] ?? 0;
  if (level >= B.gold.length) return 'Built';
  // One of a pair: a town that has taken the other can never have this.
  if (B.or !== undefined && (t.built[B.or] ?? 0) > 0) return `The town has its ${P.buildings[B.or]!.name}`;
  if (t.builtOn === g.day) return 'One building a day';
  for (const [need, lvl] of needsOf(B, level)) if ((t.built[need] ?? 0) < lvl) return `Needs the ${levelName(P.buildings[need]!, lvl)}${lvl > 1 && !P.buildings[need]!.levels ? ` ${ROMAN[lvl]}` : ''}`;
  const side = g.sides[g.sites[t.site]!.owner];
  if (!side) return 'Not yours';
  // The level only one town of a ruler's may be built up to.
  if (B.only === level + 1 && townsOf(g, side.id).some((q) => q !== t && (q.built[b] ?? 0) >= B.only!)) return 'Only one of your towns may have it';
  const cost = buildingCost(B, level), lack = short(side, cost);
  return lack ? `Needs ${cost[lack]} ${lack}` : '';
}

/** The hero that another travels with, if it still can: one of its own side, on the map, and not itself following anyone. */
export function leaderOf(g: Realm, h: Hero): Hero | undefined {
  const l = h.with >= 0 ? g.heroes[h.with] : undefined;
  return l && l.id !== h.id && l.owner === h.owner && l.down === 0 && l.with < 0 ? l : undefined;
}

/** A hero and those who travel with it and stand where it stands: they move as one and fight as one. */
export function band(g: Realm, h: Hero): Hero[] {
  return [h, ...g.heroes.filter((o) => o.id !== h.id && o.down === 0 && o.owner === h.owner && o.with === h.id && o.x === h.x && o.y === h.y)];
}

/** The realm as a road sees it from a stop: a place a hero will be standing on by then is ground like any other. */
export const from = (g: Realm, x: number, y: number): Realm => (siteAt(g, x, y) ? { ...g, sites: g.sites.map((s) => (s.x === x && s.y === y ? { ...s, gone: true } : s)) } : g);

/** Why a town can't hire a hero this morning, or '' if it can. */
export function hireBlock(g: Realm, t: Town): string {
  const s = g.sites[t.site]!, side = g.sides[s.owner];
  if (!side) return 'Not yours';
  if ((t.built[TB.tavern] ?? 0) < 1) return `Needs the ${people(t.people).buildings[TB.tavern]!.name}`;
  const have = heroesOf(g, s.owner).length;
  if (have >= REALM.heroMax) return 'Five heroes at most';
  // Three to a people: for more there are the towns of the other peoples, whose Taverns call their own.
  if (unhired(g, s.owner, t.people).length === 0) return 'All three of its heroes are yours';
  if (side.gold < REALM.heroPrice[have]!) return `Needs ${REALM.heroPrice[have]} gold`;
  return '';
}

/**
 * Where a hero may leave an artifact, and take up one that lies: the place it stands on, if that is a town of
 * its own side or a barrow that is open (its guards gone).
 */
export function lyingAt(g: Realm, h: Hero): Site | undefined {
  const s = h.down ? undefined : siteAt(g, h.x, h.y);
  if (!s) return undefined;
  if (s.kind === ST.Town) return s.owner === h.owner ? s : undefined;
  return s.kind === ST.Barrow && s.guards.length === 0 ? s : undefined;
}

/**
 * The spells a hero could learn where it stands: what the Mages' Tower of a town of its own side teaches, or
 * the spell of a shrine whose guards are gone.
 */
export function teachesAt(g: Realm, h: Hero): number[] {
  const s = h.down ? undefined : siteAt(g, h.x, h.y);
  if (!s) return [];
  if (s.kind === ST.Town) return s.owner === h.owner ? towerSpells(g, townOf(g, s.id)!) : [];
  return s.kind === ST.Shrine && s.guards.length === 0 && s.spell >= 0 ? [s.spell] : [];
}

/** The dwelling a hero could hire at this morning: the one it stands on, once nobody holds it against it. */
export function hiresAt(g: Realm, h: Hero): Site | undefined {
  const s = h.down ? undefined : siteAt(g, h.x, h.y);
  return s && s.kind === ST.Dwelling && !s.gone && s.guards.length === 0 ? s : undefined;
}

/**
 * A hero's march, worked out again when what it carries has changed in the morning: boots handed over go on
 * the other hero's feet today.
 */
function refit(h: Hero): void {
  const was = h.mpMax;
  h.mpMax = mpOf(h);
  h.mp = Math.max(0, h.mp + h.mpMax - was);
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
  /** The hero an order about a town means: the one named if it stands there, or else the first of yours that does. */
  const inTown = (t: Town, id: number | undefined): Hero | undefined => {
    const s = g.sites[t.site]!, here = heroesAt(g, o.p, s.x, s.y);
    return id === undefined ? here[0] : here.find((h) => h.id === id);
  };
  const { w, h: mh } = g.map;
  const onMap = (x: unknown, y: unknown): boolean => whole(x) && whole(y) && x >= 0 && y >= 0 && x < w && y < mh;
  switch (o.t) {
    case 'go': {
      const h = heroOf(o.hero);
      if (!h || h.down) return 'No such hero';
      if (!onMap(o.x, o.y)) return 'Off the map';
      const here = o.x === h.x && o.y === h.y;
      let { x, y } = o;
      if (!here && !findPath(g, o.p, h.x, h.y, x, y, goingOf(h))) {
        // Somewhere seen and out of reach is refused. Ground nobody has seen may be a mountainside or the
        // middle of a lake: there the road is to the nearest ground to it that a hero can stand on.
        if (side.seen[y * w + x] === 1) return 'No way there that you know of';
        const near = nearestTo(g, o.p, h.x, h.y, x, y, goingOf(h));
        if (near.x === h.x && near.y === h.y) return 'No way there that you know of';
        ({ x, y } = near);
      }
      h.with = -1;
      h.hunt = -1;
      h.then = [];
      h.gx = here ? -1 : x;
      h.gy = here ? -1 : y;
      h.fog = !here && side.seen[y * w + x] === 0;
      return '';
    }
    case 'then': {
      const h = heroOf(o.hero);
      if (!h || h.down) return 'No such hero';
      if (!onMap(o.x, o.y)) return 'Off the map';
      if (h.gx < 0) return order(g, { t: 'go', p: o.p, hero: o.hero, x: o.x, y: o.y });
      if (h.then.length >= STOPS) return 'Six stops at most';
      const last = h.then[h.then.length - 1] ?? { x: h.gx, y: h.gy };
      if (last.x === o.x && last.y === o.y) return 'It stops there already';
      let { x, y } = o;
      if (!findPath(from(g, last.x, last.y), o.p, last.x, last.y, x, y, goingOf(h))) {
        if (side.seen[y * w + x] === 1) return 'No way there that you know of';
        const near = nearestTo(from(g, last.x, last.y), o.p, last.x, last.y, x, y, goingOf(h));
        if (near.x === last.x && near.y === last.y) return 'No way there that you know of';
        ({ x, y } = near);
      }
      h.then.push({ x, y, fog: side.seen[y * w + x] === 0 });
      return '';
    }
    case 'undo': {
      const h = heroOf(o.hero);
      if (!h) return 'No such hero';
      if (h.then.length > 0) h.then.pop();
      else {
        h.gx = h.gy = -1;
        h.fog = false;
      }
      return '';
    }
    case 'halt': {
      const h = heroOf(o.hero);
      if (!h) return 'No such hero';
      h.gx = h.gy = -1;
      h.fog = false;
      h.hunt = -1;
      h.then = [];
      h.with = -1;
      return '';
    }
    case 'hunt': {
      const h = heroOf(o.hero), foe = whole(o.foe) ? g.heroes[o.foe] : undefined;
      if (!h || h.down) return 'No such hero';
      if (!foe || foe.owner === o.p || foe.down) return 'No such hero to go after';
      // Only one that is in sight this morning: nobody sets out after a rumour.
      if (side.vis[foe.y * w + foe.x] !== 1) return 'It is not in sight';
      if (!findPath(g, o.p, h.x, h.y, foe.x, foe.y, goingOf(h))) return 'No way there that you know of';
      h.with = -1;
      h.then = [];
      h.gx = foe.x;
      h.gy = foe.y;
      h.fog = false;
      h.hunt = foe.id;
      return '';
    }
    case 'with': {
      const h = heroOf(o.hero);
      if (!h || h.down) return 'No such hero';
      if (o.other === -1) {
        h.with = -1;
        return '';
      }
      const l = heroOf(o.other);
      if (!l || l.id === h.id || l.down) return 'No such hero';
      h.hunt = -1;
      // Whoever leads travels on its own account: it stops following, and nobody who followed this hero still does.
      l.with = -1;
      for (const q of g.heroes) if (q.owner === o.p && q.with === h.id) q.with = -1;
      h.with = l.id;
      h.gx = h.gy = -1;
      h.fog = false;
      h.then = [];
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
      pay(side, buildingCost(B, level));
      t.built[o.b] = level + 1;
      t.builtOn = g.day;
      // A new dwelling comes with its first week's creatures.
      if (B.dwelling >= 0 && level === 0) t.pool[B.dwelling] = (t.pool[B.dwelling] ?? 0) + growthIn(t, B.dwelling);
      return '';
    }
    case 'recruit': {
      const t = townOfMine(o.town);
      if (!t || !whole(o.slot) || !whole(o.n) || o.n <= 0) return 'No such town';
      const c = creatureIn(t, o.slot);
      if (!c) return 'No such creature';
      const n = Math.min(o.n, t.pool[o.slot] ?? 0);
      if (n <= 0) return 'None left this week';
      const lack = short(side, creatureCost(c, n));
      if (lack) return `Not enough ${lack}`;
      const h = o.to === 1 ? inTown(t, o.hero) : undefined;
      if (o.to === 1 && !h) return 'No hero in town';
      pay(side, creatureCost(c, n));
      t.pool[o.slot]! -= n;
      give(h ? h.army : t.garrison, c.kind, n);
      return '';
    }
    case 'shift': {
      const t = townOfMine(o.town);
      if (!t || !whole(o.kind) || !whole(o.n) || o.n <= 0) return 'No such town';
      const h = inTown(t, o.hero);
      if (!h) return 'No hero in town';
      const src = o.to === 1 ? t.garrison : h.army, to = o.to === 1 ? h.army : t.garrison;
      const n = take(src, o.kind as never, o.n);
      if (n === 0) return 'None to move';
      give(to, o.kind as never, n);
      return '';
    }
    case 'makeover': {
      const t = townOfMine(o.town);
      if (!t || !whole(o.kind) || !whole(o.n) || o.n <= 0) return 'No such town';
      const how = makeoverIn(t, o.kind);
      if (!how) return 'Nothing better is raised here';
      const h = o.hero !== undefined && o.hero >= 0 ? inTown(t, o.hero) : undefined;
      if (o.hero !== undefined && o.hero >= 0 && !h) return 'No hero in town';
      const army = h ? h.army : t.garrison, n = Math.min(o.n, army.find((s) => s.kind === o.kind)?.n ?? 0);
      if (n <= 0) return 'None to make over';
      const bill: Purse = { gold: how.cost.gold * n, timber: how.cost.timber * n, iron: how.cost.iron * n, crystal: how.cost.crystal * n }, lack = short(side, bill);
      if (lack) return `Not enough ${lack}`;
      pay(side, bill);
      take(army, o.kind as never, n);
      give(army, how.to, n);
      return '';
    }
    case 'hire': {
      const t = townOfMine(o.town);
      if (!t) return 'No such town';
      const why = hireBlock(g, t);
      if (why) return why;
      side.gold -= REALM.heroPrice[heroesOf(g, o.p).length]!;
      const hired = addHero(g, o.p, t, whole(o.who) ? o.who : undefined);
      // A Training Ground's hero has been at it a while: it begins at level 3, with two skills to pick.
      if (hired && (t.built[TB.drill] ?? 0) > 0) hired.lvl = Math.max(hired.lvl, REALM.drillLevel);
      reveal(g);
      return '';
    }
    case 'study': {
      if (!whole(o.id)) return 'No such thing to learn';
      if (loreIncome(g, o.p) === 0) return `Needs the ${people(side.people).buildings[TB.academy]!.name}`;
      const why = studyBlock(side.people, side.known, o.id);
      if (why) return why;
      side.study = o.id;
      return '';
    }
    case 'between': {
      const h = heroOf(o.hero);
      if (!h || h.down) return 'No such hero';
      if (!loreOf(side.known).between) return 'Nobody here knows the way between';
      if (!townsOf(g, o.p).some((t) => g.sites[t.site]!.x === h.x && g.sites[t.site]!.y === h.y)) return 'It must stand in a town of yours';
      const to = townsOf(g, o.p).find((t) => t.site === o.to), at = to && g.sites[to.site]!;
      if (!at) return 'That is no town of yours';
      if (at.x === h.x && at.y === h.y) return 'It is there already';
      if (h.mana < REALM.betweenMana) return `Needs ${REALM.betweenMana} mana`;
      h.mana -= REALM.betweenMana;
      // Whoever travels with it and stands with it goes too, as they do by The Way Home.
      for (const q of g.heroes) if (q === h || (q.owner === o.p && !q.down && q.with === h.id && q.x === h.x && q.y === h.y)) {
        q.x = at.x;
        q.y = at.y;
        q.gx = q.gy = -1;
        q.fog = false;
        q.hunt = -1;
        q.then = [];
      }
      h.with = -1;
      reveal(g);
      return '';
    }
    case 'skill': {
      const h = heroOf(o.hero);
      if (!h || ![0, 1, 2, 3].includes(o.pick)) return 'No such hero';
      if (picksWaiting(h) <= 0) return 'Nothing to pick';
      // The next rank of that branch. What it is worth at once (deeper mana, a longer march) it has at once.
      const mana = manaOf(h);
      h.ranks[o.pick] = (h.ranks[o.pick] ?? 0) + 1;
      h.mana += Math.max(0, manaOf(h) - mana);
      h.mpMax = mpOf(h);
      return '';
    }
    case 'chest': {
      const h = heroOf(o.hero);
      if (!h || (o.pick !== 0 && o.pick !== 1)) return 'No such hero';
      const tier = h.chests.shift();
      if (tier === undefined) return 'No chest to open';
      if (o.pick === 0) {
        const gold = Math.trunc((REALM.chestGold[tier]! * (100 + 30 * skillOf(h, SK.treasure) + loreOf(h.lore).spoils)) / 100);
        side.gold += gold;
        side.stats.gold += gold;
      } else learn(g, h, Math.trunc((REALM.chestXp[tier]! * (100 + loreOf(h.lore).spoils)) / 100));
      return '';
    }
    case 'hand': {
      const h = heroOf(o.hero), to = heroOf(o.to);
      if (!h || h.down || !to || to.down || to.id === h.id) return 'No such hero';
      if (!whole(o.slot) || ARTIFACTS[h.items[o.slot] ?? -1] === undefined) return 'Nothing to hand over';
      if (to.x !== h.x || to.y !== h.y) return 'They must stand together';
      if (to.items.length >= REALM.carry) return 'It carries all it can';
      to.items.push(...h.items.splice(o.slot, 1));
      refit(h);
      refit(to);
      reveal(g);
      return '';
    }
    case 'drop': {
      const h = heroOf(o.hero);
      if (!h || h.down) return 'No such hero';
      if (!whole(o.slot) || ARTIFACTS[h.items[o.slot] ?? -1] === undefined) return 'Nothing to leave';
      const s = lyingAt(g, h);
      if (!s) return 'Only in a town of yours, or an open barrow';
      s.items.push(...h.items.splice(o.slot, 1));
      refit(h);
      reveal(g);
      return '';
    }
    case 'pick': {
      const h = heroOf(o.hero);
      if (!h || h.down) return 'No such hero';
      const s = lyingAt(g, h);
      if (!s || !whole(o.i) || ARTIFACTS[s.items[o.i] ?? -1] === undefined) return 'Nothing lies here';
      if (h.items.length >= REALM.carry) return 'It carries all it can';
      h.items.push(...s.items.splice(o.i, 1));
      // A barrow with nothing left in it is a hole in the ground.
      if (s.kind === ST.Barrow && s.items.length === 0) s.gone = true;
      refit(h);
      reveal(g);
      return '';
    }
    case 'learn': {
      const h = heroOf(o.hero);
      if (!h || h.down) return 'No such hero';
      const sp = whole(o.spell) ? SPELLS[o.spell] : undefined;
      if (!sp) return 'No such spell';
      if (h.spells.includes(o.spell)) return 'It knows that already';
      if (!teachesAt(g, h).includes(o.spell)) return 'Nobody teaches that here';
      if (h.spells.length >= spellRoom(h)) return 'It has no room for another spell';
      h.spells.push(o.spell);
      return '';
    }
    case 'trade': {
      const t = townOfMine(o.town);
      if (!t || !whole(o.n) || o.n <= 0) return 'No such town';
      if ((t.built[TB.market] ?? 0) < 1) return `Needs the ${people(t.people).buildings[TB.market]!.name}`;
      if (!RES.includes(o.give) || !RES.includes(o.take) || o.give === o.take) return 'No such trade';
      const [gives, takes] = marketLot(o.give, o.take, loreOf(side.known).trade);
      if (side[o.give] < gives * o.n) return `Not enough ${o.give}`;
      side[o.give] -= gives * o.n;
      side[o.take] += takes * o.n;
      return '';
    }
    case 'enlist': {
      const h = heroOf(o.hero);
      if (!h || h.down) return 'No such hero';
      const s = hiresAt(g, h);
      if (!s) return 'Nobody is for hire here';
      const d = DWELLINGS[s.tier % DWELLINGS.length]!, side = g.sides[o.p]!;
      if (!whole(o.n) || o.n <= 0) return 'How many?';
      if (o.n > (s.pool ?? 0)) return 'Not that many wait here';
      if (side.gold < d.gold * o.n) return 'Not enough gold';
      side.gold -= d.gold * o.n;
      s.pool = (s.pool ?? 0) - o.n;
      give(h.army, d.kind, o.n);
      return '';
    }
    case 'forget': {
      const h = heroOf(o.hero);
      if (!h) return 'No such hero';
      const i = h.spells.indexOf(o.spell);
      if (i < 0) return 'It does not know that';
      h.spells.splice(i, 1);
      return '';
    }
    case 'cast': {
      const h = heroOf(o.hero);
      if (!h || h.down) return 'No such hero';
      const sp = h.spells.includes(o.spell) ? SPELLS[o.spell] : undefined;
      if (!sp || sp.kind !== 'road') return 'It knows no such spell of the road';
      const costs = castCost(h, o.spell);
      if (h.mana < costs) return `Needs ${costs} mana`;
      if (sp.march) {
        if (h.wind > 0) return 'It has the wind at its back already';
        h.wind = sp.march;
        refit(h);
      } else if (sp.sight) {
        if (h.eye > 0) return 'It sees as far as it can already';
        h.eye = sp.sight;
      } else if (sp.home) {
        // To the town it names, of its side's; to the first of them when it names none.
        const towns = townsOf(g, o.p), home = (o.to !== undefined ? towns.find((t) => t.site === o.to) : undefined) ?? (o.to === undefined ? towns[0] : undefined);
        const at = home ? g.sites[home.site]! : undefined;
        if (!at) return towns.length > 0 ? 'That is no town of yours' : 'There is no town to go home to';
        if (at.x === h.x && at.y === h.y) return 'It is there already';
        // Whoever travels with it and stands with it goes too (a company crosses a country as one, and comes
        // home as one), and whatever road they were on is behind them. It follows nobody there itself.
        const company = g.heroes.filter((q) => q.owner === o.p && !q.down && q.with === h.id && q.x === h.x && q.y === h.y);
        for (const q of [h, ...company]) {
          q.x = at.x;
          q.y = at.y;
          q.gx = q.gy = -1;
          q.fog = false;
          q.hunt = -1;
          q.then = [];
        }
        h.with = -1;
      }
      h.mana -= costs;
      reveal(g);
      return '';
    }
  }
}

// ---------------------------------------------------------------- fights

const merged = (parts: readonly FightPart[]): Stack[] => {
  const out: Stack[] = [];
  for (const pt of parts) for (const s of pt.army) give(out, s.kind, s.n);
  return out;
};

/**
 * A hero and its army as one company of a fight. What it carries counts on the battlefield as what it has
 * learnt does, and it brings its mana and the battle spells it knows.
 */
const partOf = (h: Hero): FightPart => ({ hero: h.id, lead: { kind: h.kind, lvl: h.lvl, skills: skillsOf(h), ranks: [...h.ranks], who: h.who, mana: h.mana, spells: h.spells.filter((i) => SPELLS[i]?.kind === 'battle') }, army: copyArmy(h.army) });

/**
 * Heroes that stand together, as one side of a fight: each leads its own. The first of them says whether they
 * fall back. `forge` is each side's blades and mail as they were when the tick began: a town that changes hands
 * on a tick does not take its Smithy's work off soldiers who are fighting on that same tick somewhere else.
 */
function seatOfHeroes(g: Realm, heroes: readonly Hero[], forge?: readonly Forge[]): FightSeat {
  const first = heroes[0]!, parts = heroes.map(partOf), f = forge ? forge[first.owner]! : forgeOf(g, first.owner);
  // A Chapel of its side within reach of where it stands: some of its fallen will get up, if it wins.
  const mend = f.chapels.some((c) => Math.max(Math.abs(c.x - first.x), Math.abs(c.y - first.y)) <= REALM.chapelReach) ? REALM.chapelMend : 0;
  return {
    owner: first.owner, hero: first.id, people: g.sides[first.owner]!.people, army: merged(parts), parts,
    arms: f.arms, walls: 0, stance: first.stance, lead: parts[0]!.lead,
    ...(f.honed.length > 0 ? { honed: f.honed } : {}), ...(mend > 0 ? { mend } : {}), ...(g.sides[first.owner]!.known.length > 0 ? { lore: [...g.sides[first.owner]!.known] } : {}),
  };
}

/**
 * What a side's towns do for its soldiers wherever they fight: blades and mail (its best Smithy), the kinds
 * an order or a guild has honed, and where its Chapels stand.
 */
interface Forge {
  arms: number;
  honed: number[];
  chapels: { x: number; y: number }[];
}
const forgeOf = (g: Realm, p: number): Forge => ({
  arms: arms(g, p), honed: honedOf(g, p),
  chapels: townsOf(g, p).filter((t) => (t.built[TB.chapel] ?? 0) > 0).map((t) => ({ x: g.sites[t.site]!.x, y: g.sites[t.site]!.y })),
});

const seatOfGuards = (s: Site): FightSeat => ({ owner: -1, hero: -1, people: 'knight', army: copyArmy(s.guards), parts: [{ hero: -1, army: copyArmy(s.guards) }], arms: 0, walls: 0, stance: -1 });

/** Who defends a town: every hero of its side inside it, its garrison, and its walls. Null if nobody is home. */
function seatOfTown(g: Realm, s: Site): FightSeat | null {
  const t = townOf(g, s.id)!, inside = s.owner >= 0 ? heroesAt(g, s.owner, s.x, s.y) : [];
  const parts = inside.map(partOf);
  if (t.garrison.length > 0) parts.push({ hero: -1, army: copyArmy(t.garrison) });
  if (parts.length === 0) return null;
  return {
    owner: s.owner, hero: inside[0]?.id ?? -1, people: t.people, army: merged(parts), parts, arms: t.built[TB.smithy] ?? 0, stance: -1,
    // (A hero with the last rank of its Guard, or its Hold, is worth a level of walls.)
    walls: Math.min(3, (t.built[TB.walls] ?? 0) + (inside.some((h) => hasCap(h, 'keep')) ? 1 : 0)),
    lead: inside[0] ? parts[0]!.lead : undefined,
    // A town's defenders fight by what the town itself has: its own Smithy, its own order or guild, its own Chapel.
    ...(honedBy(t).length > 0 ? { honed: honedBy(t) } : {}), ...(s.owner >= 0 && (t.built[TB.chapel] ?? 0) > 0 ? { mend: REALM.chapelMend } : {}), ...(t.lore ? { lore: [...t.lore] } : {}),
  };
}

/** Side 0 stands on the left of every battlefield and side 1 on the right; whoever they fight takes the other end. */
const seated = (mine: FightSeat, other: FightSeat): [FightSeat, FightSeat] => (mine.owner === 1 || (mine.owner !== 0 && other.owner === 0) ? [other, mine] : [mine, other]);

/**
 * A fight, ready to be fought: `mine` comes to `other`, who stands at a tile of the map, and it is fought on
 * that ground. The ground is the place's, whoever fights there and whenever: its number comes from the tile
 * (and is the same for a place and its twin on the far half of the map).
 */
function staged(g: Realm, mine: FightSeat, other: FightSeat, x: number, y: number): FightSetup {
  const { w, h, ground, biome } = g.map, i = y * w + x, twin = (h - 1 - y) * w + (w - 1 - x), seats = seated(mine, other);
  return { seats, first: seats[0] === mine ? 0 : 1, place: ((g.seed & 0xffff) * 31 + Math.min(i, twin)) & 0x3fffffff, ground: ground[i] ?? 0, biome: biome[i] ?? 0 };
}

/** A fallen hero: off the map, and back at a town of its side some mornings later with nobody under its banner. */
function fall(g: Realm, h: Hero, log: DayEvent[], tick: number, keep: Stack[] | null): void {
  // Whoever saw it fall knows its host is no more (`Side.met`).
  for (const side of g.sides) if (side.id !== h.owner && side.vis[h.y * g.map.w + h.x] === 1) side.met = side.met.filter((m) => m.hero !== h.id);
  // (With safe conduct, a beaten hero is home the next morning, and a fifth of its army with it.)
  const safe = loreOf(h.lore).home;
  h.army = keep ?? (safe ? h.army.map((s) => ({ kind: s.kind, n: Math.trunc(s.n / 5) })).filter((s) => s.n > 0) : []);
  h.down = g.day + (keep || safe ? 1 : REALM.heroBack);
  h.gx = h.gy = -1;
  h.fog = false;
  h.then = [];
  h.with = -1;
  log.push({ t: 'fall', tick, hero: h.id, back: h.down });
}

/**
 * Fights a staged battle and writes what came of it into the realm: each hero's army cut down to who is left
 * of it, heroes taught or sent home, the winners' First aid. Returns the report; the caller sees to the place
 * it was over, and to anyone in it that no hero leads (a garrison, wild things).
 */
function settle(g: Realm, { setup, x, y, site, tick }: FightAsk, out: Outcome, log: DayEvent[]): FightReport {
  const report: FightReport = { x, y, site, setup, winner: out.winner, rounds: out.rounds, fled: out.fled, after: out.after, parts: out.parts, spent: out.spent, mended: [], xp: [0, 0] };
  for (let k = 0; k < 2; k++) {
    const seat = setup.seats[k]!, foe = setup.seats[1 - k]!;
    if (seat.owner >= 0) {
      const st = g.sides[seat.owner]!.stats;
      st.fights++;
      if (out.winner === k) st.won++;
      else if (out.winner === 1 - k) st.lost++;
    }
    const led = seat.parts.filter((pt) => pt.hero >= 0).length;
    // What the winners learn: the worth of what fell, and something for every hero beaten, shared between them.
    const xp = out.winner === k && led > 0 ? Math.trunc((fallenWorth(foe.army, out.after[1 - k]!) + foe.parts.reduce((s, pt) => s + (pt.lead ? 150 * pt.lead.lvl : 0), 0)) / led) : 0;
    report.xp[k] = xp;
    // So many in a hundred of a company's fallen get up again, when its side has won.
    const raise = (pt: FightPart, left: Stack[], aid: number) => {
      if (aid > 0) for (const b of pt.army) {
        const back = Math.trunc(((b.n - (left.find((s) => s.kind === b.kind)?.n ?? 0)) * aid) / 100);
        if (back > 0) {
          give(left, b.kind, back);
          give(report.after[k]!, b.kind, back);
          give(report.mended, b.kind, back);
        }
      }
    };
    seat.parts.forEach((pt, i) => {
      const h = pt.hero >= 0 ? g.heroes[pt.hero]! : undefined;
      if (!h) {
        // Soldiers nobody leads have a Chapel's care, where one is near, and nothing else.
        if (out.winner === k) raise(pt, out.parts[k]![i]!, seat.mend ?? 0);
        return;
      }
      // What it cast is paid for, win or lose.
      h.mana = Math.max(0, h.mana - (out.spent[k]![i] ?? 0));
      const left = out.parts[k]![i]!;
      if (out.winner === k) {
        // First aid (learnt or carried), a Healer's own gift, and a Chapel near by: some of this hero's fallen
        // get up again.
        raise(pt, left, 12 * (pt.lead?.skills[SK.firstAid] ?? 0) + classOf(h.kind, h.who).mend + gainsOf(h).mend + loreOf(h.lore).mend + (seat.mend ?? 0));
        // A friend of beasts: some of the wild things it beat go with it, the great ones never.
        if (foe.owner < 0 && foe.walls === 0 && hasCap(h, 'charm') && !report.joined) {
          report.joined = foe.army.filter((st) => worth(st.kind) < REALM.guardGreat).map((st) => ({ kind: st.kind, n: Math.trunc(st.n / REALM.charmed) })).filter((st) => st.n > 0);
          for (const st of report.joined) give(left, st.kind, st.n);
        }
        learn(g, h, xp, log, tick);
        h.army = copyArmy(left);
        return;
      }
      // Not the winner. Beaten outright, it is off the map for a while; fallen back, it is home tomorrow with
      // what it has left; and where nobody won, it stays where it is if anyone still stands on its side.
      if (out.winner === 1 - k) fall(g, h, log, tick, out.fled ? left : null);
      else if (out.fled) fall(g, h, log, tick, left);
      else if (out.after[k]!.length === 0) fall(g, h, log, tick, null);
      else h.army = copyArmy(left);
    });
  }
  log.push({ t: 'fight', tick, fight: report });
  return report;
}

/** What is left of a seat's soldiers that no hero leads: a garrison's, or wild things'. */
const loose = (r: FightReport, k: number): Stack[] => {
  const out: Stack[] = [];
  r.setup.seats[k]!.parts.forEach((pt, i) => {
    if (pt.hero < 0) for (const s of r.parts[k]![i]!) give(out, s.kind, s.n);
  });
  return out;
};

/** What stands in a hero's way at a tile, as a fight: null if nothing would be fought there. */
function fightAt(g: Realm, h: Hero, x: number, y: number): { setup: FightSetup; site: number; foe: FightSeat } | null {
  const s = siteAt(g, x, y);
  const mine = seatOfHeroes(g, band(g, leaderOf(g, h) ?? h));
  let foe: FightSeat | null = null;
  if (s && s.kind === ST.Town) {
    if (s.owner !== h.owner) foe = seatOfTown(g, s);
  } else if (s && s.guards.length > 0) foe = seatOfGuards(s);
  else {
    const o = heroAt(g, x, y);
    if (o && o.owner !== h.owner) foe = seatOfHeroes(g, heroesAt(g, o.owner, x, y));
  }
  if (!foe) return null;
  return { setup: staged(g, mine, foe, x, y), site: s ? s.id : -1, foe };
}

export interface Forecast {
  /** What would be fought: wild things, a town's defenders, or a hero. */
  what: 'guards' | 'town' | 'hero';
  foe: Stack[];
  /** The level of the walls they stand behind. */
  walls: number;
  /** Whether a hero leads them, and its level. */
  lead: number;
  /** 0 easy, 1 a fair fight, 2 costly, 3 deadly, 4 too close to call. */
  verdict: number;
  /** What the hero and those with it would lose, if they fought now with what they have. */
  losses: Stack[];
  /** False when the side can't see who is there just now, and the rest is what it last knew or nothing. */
  known: boolean;
}

/** How a fight at a tile would go for a hero (and those with it) if it were fought this minute: what a scout would tell you. */
export function forecast(g: Realm, h: Hero, x: number, y: number): Forecast | null {
  const side = g.sides[h.owner]!;
  // Nothing can be said of a place nobody has seen.
  if (side.seen[y * g.map.w + x] === 0) return null;
  const f = fightAt(g, h, x, y);
  if (!f) return null;
  const s = f.site >= 0 ? g.sites[f.site]! : undefined;
  const what = s ? (s.kind === ST.Town ? 'town' : 'guards') : 'hero';
  // Wild things are plain to see from anywhere once found; a town's defenders and a hero only while in sight.
  const known = what === 'guards' || side.vis[y * g.map.w + x] === 1;
  if (!known) return { what, foe: [], walls: 0, lead: 0, verdict: 4, losses: [], known };
  const out = fought(f.setup);
  const k = f.setup.seats[0]!.owner === h.owner ? 0 : 1;
  const mine = f.setup.seats[k]!.army;
  const had = worthOf(mine), left = worthOf(out.after[k]!);
  const lost = had === 0 ? 100 : Math.trunc(((had - left) * 100) / had);
  const losses: Stack[] = [];
  for (const st of mine) {
    const n = st.n - (out.after[k]!.find((a) => a.kind === st.kind)?.n ?? 0);
    if (n > 0) losses.push({ kind: st.kind, n });
  }
  const verdict = out.winner === k ? (lost < 12 ? 0 : lost < 40 ? 1 : 2) : out.winner === 1 - k ? 3 : 4;
  return { what, foe: copyArmy(f.foe.army), walls: f.foe.walls, lead: f.foe.lead?.lvl ?? 0, verdict, losses, known };
}

// ---------------------------------------------------------------- the day

/** The most a hero may spend today: its own movement, or the least of the company it sets out in, so they keep together. */
export function dayCap(g: Realm, h: Hero): number {
  const b = band(g, leaderOf(g, h) ?? h);
  return b.includes(h) ? Math.min(...b.map((q) => q.mp)) : h.mp;
}

/** Plays a day out for every side at once, and leaves the realm at the next morning. Every battle is fought by captains. */
export function runDay(g: Realm): DayLog {
  const day = dayPlay(g);
  for (let r = day.next(); ; r = day.next(fought(r.value.setup))) if (r.done) return r.value;
}

/**
 * The same day a battle at a time: it stops at every battle, says what it is, and goes on when it is told how it
 * came out, whoever fought it. `log` is written as the day goes, so that what has happened so far can be shown
 * before the battle is.
 */
export function* dayPlay(g: Realm, log: DayEvent[] = []): Generator<FightAsk, DayLog, Outcome> {
  const day = g.day;
  if (g.winner !== -1) return { day, events: log };
  const { w } = g.map;
  const paths = new Map<number, PathStep[]>();
  const spent = new Map<number, number>();
  const cap = new Map<number, number>();
  let tick = 0;
  const end = (h: Hero) => {
    paths.delete(h.id);
    h.gx = h.gy = -1;
    h.fog = false;
    h.then = [];
  };
  /**
   * Works out a hero's road from where it stands, by what its side knows now. One that travels with another
   * makes for it. One whose stop is reached goes on to its next; one whose stop turns out to be beyond its
   * reach makes for the nearest ground to it that is not.
   */
  const plan = (h: Hero): void => {
    paths.delete(h.id);
    if (h.down) return;
    if (h.with >= 0) {
      const l = leaderOf(g, h);
      if (!l) h.with = -1;
      else {
        if (l.x !== h.x || l.y !== h.y) {
          const p = findPath(from(g, l.x, l.y), h.owner, h.x, h.y, l.x, l.y, goingOf(h));
          if (p && p.length > 0) paths.set(h.id, p);
        }
        return;
      }
    }
    const seen = g.sides[h.owner]!.seen;
    // After a rival hero: while it is in sight the road ends wherever it stands now; out of sight, where it
    // was last seen. One that has fallen, or that somebody else has seen off, is not gone after any more.
    let quarry: Hero | undefined;
    if (h.hunt >= 0) {
      quarry = g.heroes[h.hunt];
      if (!quarry || quarry.down || quarry.owner === h.owner) {
        quarry = undefined;
        h.hunt = -1;
        const next = h.then.shift();
        h.gx = next ? next.x : -1;
        h.gy = next ? next.y : -1;
        h.fog = next ? next.fog : false;
      } else if (g.sides[h.owner]!.vis[quarry.y * w + quarry.x] === 1) {
        h.gx = quarry.x;
        h.gy = quarry.y;
        h.fog = false;
      } else quarry = undefined;
    }
    for (let guard = 0; guard < STOPS + 2 && h.gx >= 0; guard++) {
      let p = findPath(g, h.owner, h.x, h.y, h.gx, h.gy, goingOf(h));
      if (!p) {
        const near = nearestTo(g, h.owner, h.x, h.y, h.gx, h.gy, goingOf(h));
        h.gx = near.x;
        h.gy = near.y;
        h.fog = false;
        p = findPath(g, h.owner, h.x, h.y, h.gx, h.gy, goingOf(h));
      }
      // Sent into the fog, and a fight turns out to wait where it was sent: it draws up beside the place, and
      // the fight is left for its ruler to order or not.
      if (p && p.length > 0 && h.fog && seen[h.gy * w + h.gx] === 1 && fightAt(g, h, h.gx, h.gy)) {
        p.pop();
        const stop = p[p.length - 1] ?? h;
        h.gx = stop.x;
        h.gy = stop.y;
        h.fog = false;
      }
      // After a hero that has gone to ground behind its own walls: it draws up beside the town, and whether to
      // storm it is its ruler's to say.
      if (p && p.length > 0 && quarry && inOwnTown(g, quarry) && quarry.x === h.gx && quarry.y === h.gy) {
        p.pop();
        const stop = p[p.length - 1] ?? h;
        h.gx = stop.x;
        h.gy = stop.y;
        h.hunt = -1;
        quarry = undefined;
      }
      if (p && p.length > 0) {
        paths.set(h.id, p);
        return;
      }
      // There already: on to the next stop, or the journey is over. (And where its quarry was last seen, with
      // no quarry in sight: the trail is cold.)
      h.hunt = -1;
      quarry = undefined;
      const next = h.then.shift();
      if (next) {
        h.gx = next.x;
        h.gy = next.y;
        h.fog = next.fog;
      } else {
        h.gx = h.gy = -1;
        h.fog = false;
        if (tick > 0) log.push({ t: 'arrive', tick, hero: h.id });
      }
    }
  };
  for (const h of g.heroes) if (!h.down) cap.set(h.id, dayCap(g, h));
  for (const h of g.heroes) plan(h);
  /** Takes a step: the hero's own, or one taken beside the hero it travels with. */
  const stepTo = (h: Hero, s: PathStep) => {
    log.push({ t: 'step', tick, hero: h.id, fx: h.x, fy: h.y, x: s.x, y: s.y });
    h.x = s.x;
    h.y = s.y;
    h.mp -= s.cost;
    spent.set(h.id, (spent.get(h.id) ?? 0) + s.cost);
    const path = paths.get(h.id);
    if (path && path[0] && path[0].x === s.x && path[0].y === s.y) path.shift();
  };
  /** A hero steps, and those travelling with it who stand with it and can pay for the step go too. */
  const march = (s: PathStep, who: readonly Hero[]) => {
    for (const q of who) if (q.down === 0 && q.mp >= s.cost) stepTo(q, s);
  };
  const next = (h: Hero): PathStep | undefined => {
    const s = h.down ? undefined : paths.get(h.id)?.[0];
    const used = spent.get(h.id) ?? 0;
    return !s || s.cost > h.mp || used + s.cost > (cap.get(h.id) ?? h.mp + used) ? undefined : s;
  };
  const drawn = new Set<number>();
  for (tick = 1; tick <= REALM.dayTicks; tick++) {
    // Who is due a step this tick, judged by where everyone stood when it began.
    const now: { h: Hero; s: PathStep }[] = [];
    let waiting = false;
    for (const h of g.heroes) {
      const s = next(h);
      if (!s) continue;
      waiting = true;
      if (((spent.get(h.id) ?? 0) + s.cost) * REALM.dayTicks <= h.mpMax * tick) now.push({ h, s });
    }
    if (!waiting) break;
    if (now.length === 0) continue;
    // Whoever is catching another up steps first, so that one step behind is not one step behind for ever.
    now.sort((a, b) => (b.h.with >= 0 ? 1 : 0) - (a.h.with >= 0 ? 1 : 0));
    const stood = new Map<number, number>();
    for (const h of g.heroes) if (!h.down) stood.set(h.y * w + h.x, (stood.get(h.y * w + h.x) ?? 0) | (1 << h.owner));
    // Each side's blades and mail, as they are when the tick begins: every fight of the tick is fought by them.
    const forge = g.sides.map((side) => forgeOf(g, side.id));
    // Ground that both sides would step onto this tick is given to neither: they fight for it from where they
    // stand, a place and its guards included, and whoever is left goes on. (Whoever came first by some order
    // of the rules' own would otherwise fight the guards alone, and be met tired by the other.) A hero inside
    // its own town claims nothing against one outside: it stays behind its walls.
    const claim = new Map<number, number>();
    for (const { h, s } of now) if (!inOwnTown(g, h)) claim.set(s.y * w + s.x, (claim.get(s.y * w + s.x) ?? 0) | (1 << h.owner));
    const clash = new Set<number>();
    for (const a of now) for (const b of now) {
      if (a.h.id < b.h.id && a.h.owner !== b.h.owner && a.s.x === b.s.x && a.s.y === b.s.y && !inOwnTown(g, a.h) && !inOwnTown(g, b.h)) clash.add(a.h.id * 64 + b.h.id);
    }
    const arrivals: { h: Hero; s: PathStep; site: Site; who: Hero[] }[] = [];
    let changed = false;
    for (const { h, s } of now) {
      // (It may have gone along with the hero it travels with already this tick.)
      if (paths.get(h.id)?.[0] !== s || h.mp < s.cost) continue;
      if ((claim.get(s.y * w + s.x) ?? 0) & ~(1 << h.owner)) continue;
      const who = band(g, h);
      const site = siteAt(g, s.x, s.y);
      if (site) {
        arrivals.push({ h, s, site, who });
        continue;
      }
      // Heroes of one side walk past each other and stand together freely. Where one of the other side stood,
      // nobody steps: the two are next to each other, and that is a fight.
      if ((stood.get(s.y * w + s.x) ?? 0) & ~(1 << h.owner)) continue;
      march(s, who);
      changed = true;
    }
    if (changed) reveal(g);
    // Heroes of different sides that now stand next to each other, or reached for the same ground, fight, each
    // with everyone of its side that stands where it stands, unless one is behind its own walls.
    const done = new Set<number>();
    for (const a of g.heroes) for (const b of g.heroes) {
      if (a.id >= b.id || a.owner === b.owner || a.down || b.down || done.has(a.id) || done.has(b.id) || drawn.has(a.id * 64 + b.id)) continue;
      if (((Math.abs(a.x - b.x) > 1 || Math.abs(a.y - b.y) > 1) && !clash.has(a.id * 64 + b.id)) || inOwnTown(g, a) || inOwnTown(g, b)) continue;
      const A = heroesAt(g, a.owner, a.x, a.y), B = heroesAt(g, b.owner, b.x, b.y);
      // Whoever walked up to the other came to it; when both did, or reached for the same ground, the day decides.
      const went = (l: readonly Hero[]) => l.some((q) => now.some((s) => s.h.id === q.id)), pa = went(A), pb = went(B);
      const [come, stood] = pa === pb ? ((g.day & 1) === 1 ? [A, B] : [B, A]) : pa ? [A, B] : [B, A];
      const at = stood[0]!, ask: FightAsk = { setup: staged(g, seatOfHeroes(g, come, forge), seatOfHeroes(g, stood, forge), at.x, at.y), x: at.x, y: at.y, site: -1, tick };
      const r = settle(g, ask, yield ask, log);
      // Two that fought to no end leave each other be until tomorrow.
      for (const p of A) for (const q of B) {
        if (r.winner === -1) drawn.add(Math.min(p.id, q.id) * 64 + Math.max(p.id, q.id));
        done.add(p.id);
        done.add(q.id);
      }
      changed = true;
    }
    // Arrivals at places. Heroes of a side that reach a place on the same tick, from the same tile, take it on together.
    const seenTo = new Set<number>();
    for (const { h, s, site, who } of arrivals) {
      if (h.down || site.gone || seenTo.has(h.id) || h.mp < s.cost) continue;
      const party = who.filter((q) => q.down === 0 && q.x === h.x && q.y === h.y);
      for (const o of arrivals) if (o.h !== h && o.site === site && o.h.owner === h.owner && o.h.down === 0 && o.h.x === h.x && o.h.y === h.y) for (const q of o.who) if (q.down === 0 && q.x === h.x && q.y === h.y && !party.includes(q)) party.push(q);
      for (const q of party) seenTo.add(q.id);
      changed = true;
      const stopAll = () => { for (const q of party) if (q.down === 0) end(q); };
      if (site.kind === ST.Town) {
        if (site.owner === h.owner) {
          march(s, party);
          continue;
        }
        const was = site.owner, t = townOf(g, site.id)!;
        const foe = seatOfTown(g, site);
        if (foe) {
          const mine = seatOfHeroes(g, party, forge);
          const ask: FightAsk = { setup: staged(g, mine, foe, site.x, site.y), x: site.x, y: site.y, site: site.id, tick }, k = ask.setup.first;
          const r = settle(g, ask, yield ask, log);
          if (r.winner !== k) {
            // The town held (or nobody won): its garrison goes back to its posts, and the attackers' journey ends.
            t.garrison = loose(r, 1 - k);
            stopAll();
            continue;
          }
          t.garrison = [];
        }
        site.owner = h.owner;
        relearn(g);
        g.sides[h.owner]!.stats.taken++;
        log.push({ t: 'town', tick, site: site.id, owner: h.owner, was });
        march(s, party);
        reveal(g);
        continue;
      }
      // A place where one of the other side stands is not walked onto: they are next to each other, and fight.
      if (g.heroes.some((o) => o.down === 0 && o.owner !== h.owner && o.x === s.x && o.y === s.y)) continue;
      if (site.guards.length > 0) {
        const mine = seatOfHeroes(g, party, forge);
        const ask: FightAsk = { setup: staged(g, mine, seatOfGuards(site), site.x, site.y), x: site.x, y: site.y, site: site.id, tick }, k = ask.setup.first;
        const r = settle(g, ask, yield ask, log);
        site.guards = r.winner === k ? [] : loose(r, 1 - k);
        if (r.winner !== k) {
          stopAll();
          continue;
        }
      }
      if (site.kind === ST.Chest) {
        site.gone = true;
        h.chests.push(site.tier);
        log.push({ t: 'chest', tick, hero: h.id, site: site.id });
      } else if (site.kind === ST.Den) {
        site.gone = true;
        const up = 100 + 30 * skillOf(h, SK.treasure) + loreOf(h.lore).spoils;
        const gold = Math.trunc((REALM.denGold[site.tier]! * up) / 100), crystal = REALM.denCrystal[site.tier]!;
        const side = g.sides[h.owner]!;
        side.gold += gold;
        side.crystal += crystal;
        side.stats.gold += gold;
        side.stats.crystal += crystal;
        const lore = REALM.denLore[site.tier]!;
        side.lore += lore;
        log.push({ t: 'clear', tick, hero: h.id, site: site.id, gold, crystal, lore });
      } else if (site.kind === ST.Camp || site.kind === ST.Lair) {
        // A band broken at the crossroads, or a lair cleared out: it pays, and the crossroads is a crossroads
        // again. A lair whose band was broken sends another in its time; a lair that is gone sends none (a band
        // of its own already out sits where it is until somebody breaks it).
        site.gone = true;
        const lair = site.kind === ST.Lair;
        const up = 100 + 30 * skillOf(h, SK.treasure) + loreOf(h.lore).spoils;
        const gold = Math.trunc(((lair ? REALM.lairGold : REALM.campGold)[site.tier]! * up) / 100), crystal = lair ? REALM.lairCrystal[site.tier]! : 0;
        const side = g.sides[h.owner]!;
        side.gold += gold;
        side.crystal += crystal;
        side.stats.gold += gold;
        side.stats.crystal += crystal;
        if (!lair) {
          const from = lairOf(g, site);
          if (from) from.at = g.day + REALM.bandEvery;
        }
        const lore = lair ? REALM.lairLore[site.tier]! : 0;
        side.lore += lore;
        log.push({ t: 'clear', tick, hero: h.id, site: site.id, gold, crystal, ...(lore > 0 ? { lore } : {}) });
      } else if (site.kind === ST.Barrow) {
        // What lies here goes to whoever of the party has room for it, the first of them first. What nobody
        // can carry lies here still, and the barrow stands open for whoever comes with a free hand.
        for (const q of party) while (q.down === 0 && site.items.length > 0 && q.items.length < REALM.carry) {
          const item = site.items.shift()!;
          q.items.push(item);
          // Beside it lies what somebody once knew: a grave is worth more to scholars the deeper it lies.
          const lore = REALM.graveLore[site.tier]!;
          g.sides[q.owner]!.lore += lore;
          log.push({ t: 'found', tick, hero: q.id, site: site.id, item, last: site.items.length === 0, lore });
        }
        if (site.items.length === 0) site.gone = true;
        else log.push({ t: 'full', tick, hero: h.id, site: site.id });
      } else if (site.kind === ST.Shrine) {
        // Everyone of the party who does not know the shrine's spell learns it, if there is room in its head.
        for (const q of party) if (q.down === 0 && site.spell >= 0 && !q.spells.includes(site.spell)) {
          const room = q.spells.length < spellRoom(q);
          if (room) q.spells.push(site.spell);
          log.push({ t: 'shrine', tick, hero: q.id, site: site.id, spell: site.spell, learnt: room });
        }
      } else if (site.kind === ST.Well) {
        for (const q of party) if (q.down === 0 && q.mana < manaOf(q)) {
          q.mana = manaOf(q);
          log.push({ t: 'well', tick, hero: q.id, site: site.id });
        }
      } else if (site.kind === ST.Dwelling) {
        // Nobody's, and it stays so: whoever stands here in the morning may hire (`hiresAt`).
      } else if (site.owner !== h.owner) {
        const was = site.owner;
        site.owner = h.owner;
        log.push({ t: 'flag', tick, hero: h.id, site: site.id, owner: h.owner, was });
      }
      march(s, party);
      reveal(g);
    }
    // Everyone looks at the road again: the fog has lifted, the hero ahead has moved, a stop has been reached.
    if (changed) for (const h of g.heroes) if (!h.down && (h.gx >= 0 || h.with >= 0)) plan(h);
  }
  dusk(g, log);
  return { day, events: log };
}

/** The lair a crossroads' bands come out of, or the crossroads a lair's bands sit at: the other of the pair in the same region. */
export function lairOf(g: Realm, s: Site): Site | undefined {
  const { w, region } = g.map, r = region[s.y * w + s.x], other = s.kind === ST.Camp ? ST.Lair : ST.Camp;
  return g.sites.find((q) => q.kind === other && region[q.y * w + q.x] === r);
}

/** The crossroads of the region a place is in, where a band of that region sits: none if the region has no lair. */
export function crossroadsOf(g: Realm, s: { x: number; y: number }): Site | undefined {
  const { w, region } = g.map, r = region[s.y * w + s.x];
  return g.sites.find((q) => q.kind === ST.Camp && region[q.y * w + q.x] === r);
}

/** The mine a band at this crossroads would take tonight if its waiting were over: the nearest flagged one of its region that nobody watches. */
export function bandsMark(g: Realm, camp: Site): Site | undefined {
  const { w, region } = g.map, r = region[camp.y * w + camp.x];
  let best: Site | undefined, least = 1 << 30;
  for (const m of g.sites) {
    if (!isMine(m.kind) || m.owner < 0 || m.gone || region[m.y * w + m.x] !== r) continue;
    // Watched: a hero of the side whose flag it flies is on it or beside it.
    if (g.heroes.some((h) => h.down === 0 && h.owner === m.owner && Math.max(Math.abs(h.x - m.x), Math.abs(h.y - m.y)) <= REALM.bandWatch)) continue;
    // (Of two as near, the one earlier in the list: a place and its twin are listed together, so the far end of
    // the country chooses the twin.)
    const d = (m.x - camp.x) * (m.x - camp.x) + (m.y - camp.y) * (m.y - camp.y);
    if (d < least) [best, least] = [m, d];
  }
  return best;
}

/**
 * The wild in the night (M8): bands. While a lair stands, a band comes out of it when its time has come and
 * sits at the crossroads of its region, where everyone who has seen the crossroads can see it. When a mine of
 * the region flies a flag and nobody watches it, the band marks it (`marked`: the ruler is told), and
 * `REALM.bandWaits` days later, if there is still such a mine, takes the nearest: the flag comes down and the
 * band holds the mine. With nothing to mark it sits where it is. A band is its row as the weeks have grown it
 * when it comes out (`grownBy`), and grows on with every other wild thing.
 */
function bands(g: Realm, log: DayEvent[], tick: number): void {
  if (g.map.regions.length === 0) return;
  for (const lair of g.sites) {
    if (lair.kind !== ST.Lair) continue;
    const camp = lairOf(g, lair);
    if (!camp) continue;
    if (camp.gone) {
      if (lair.gone || g.day < (lair.at ?? REALM.bandFirst)) continue;
      // Not onto a crossroads somebody is standing on: it waits a night.
      if (g.heroes.some((h) => h.down === 0 && h.x === camp.x && h.y === camp.y)) continue;
      const by = grownBy(Math.trunc((g.day - 1) / REALM.week) + 1);
      const band: Stack[] = GUARDS[bandOf(g.map.sites[lair.id]!.guard)]!.map((st) => ({ kind: st.kind, n: Math.trunc((st.n * by) / 100) }));
      camp.gone = false;
      camp.guards = band;
      camp.at = -1;
      log.push({ t: 'band', tick, site: camp.id, lair: lair.id, guards: copyArmy(band) });
    }
    const mine = bandsMark(g, camp);
    if (!mine) camp.at = -1;
    else if ((camp.at ?? -1) < 0) {
      camp.at = g.day;
      log.push({ t: 'marked', tick, site: mine.id, camp: camp.id });
    } else if (g.day - camp.at! >= REALM.bandWaits) {
      const was = mine.owner;
      mine.owner = -1;
      mine.guards = camp.guards;
      camp.guards = [];
      camp.gone = true;
      camp.at = -1;
      lair.at = g.day + REALM.bandEvery;
      log.push({ t: 'retaken', tick, site: mine.id, camp: camp.id, was, guards: copyArmy(mine.guards) });
    }
  }
}

/** Draws the map of the region a hero stands in for its side; where a map has no regions, the country within twenty tiles of it. */
function chart(g: Realm, side: Realm['sides'][number], h: Hero): void {
  const { w, h: H, region, regions } = g.map, r = regions.length > 0 ? region[h.y * w + h.x] : -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (r === -1 ? (x - h.x) ** 2 + (y - h.y) ** 2 <= 400 : region[i] === r) side.seen[i] = 1;
  }
}

/** The end of a day: what came in, a new week if it is one, heroes home from their beds, and whether anyone has lost. */
function dusk(g: Realm, log: DayEvent[]): void {
  const tick = REALM.dayTicks;
  for (const side of g.sides) {
    if (side.out) continue;
    const inc = income(g, side.id);
    side.gold += inc.gold;
    side.crystal += inc.crystal;
    side.timber += inc.timber;
    side.iron += inc.iron;
    side.stats.gold += inc.gold;
    side.stats.crystal += inc.crystal;
    log.push({ t: 'income', tick, p: side.id, gold: inc.gold, crystal: inc.crystal, timber: inc.timber, iron: inc.iron });
    // The scholars: lore from every Academy, and when there is enough of it for what the realm is studying, it is learnt.
    const made = loreIncome(g, side.id);
    side.lore += made;
    if (side.study >= 0 && made > 0 && side.lore >= studyCost(side.study)) {
      side.lore -= studyCost(side.study);
      side.known.push(side.study);
      log.push({ t: 'study', tick, p: side.id, id: side.study });
      side.study = -1;
      relearn(g);
    }
    // Mapmakers: the country round every hero is drawn by nightfall, to the edge of the region it stands in.
    if (loreOf(side.known).maps) for (const h of g.heroes) if (h.owner === side.id && !h.down) chart(g, side, h);
  }
  g.day++;
  if ((g.day - 1) % REALM.week === 0) {
    const week = (g.day - 1) / REALM.week + 1;
    for (const t of g.towns) {
      // A town that is nobody's keeps no creatures waiting: its garrison grows, as wild things do.
      if (g.sites[t.site]!.owner < 0) {
        growGuards(t.garrison, week);
        continue;
      }
      const P = people(t.people);
      P.buildings.forEach((b, i) => {
        if (b.dwelling >= 0 && (t.built[i] ?? 0) > 0) t.pool[b.dwelling] = (t.pool[b.dwelling] ?? 0) + growthIn(t, b.dwelling);
      });
      // A citadel's watch comes in.
      for (const st of watch(t)) give(t.garrison, st.kind, st.n);
    }
    for (const s of g.sites) if (!s.gone) growGuards(s.guards, week);
    // More come to every dwelling, up to what it keeps waiting.
    for (const s of g.sites) {
      if (s.kind !== ST.Dwelling) continue;
      const d = DWELLINGS[s.tier % DWELLINGS.length]!;
      s.pool = Math.min(dwellingHolds(d), (s.pool ?? 0) + d.growth);
    }
    // Leadership: volunteers find their way to a hero's banner each week.
    for (const h of g.heroes) {
      const n = 2 * skillOf(h, SK.leadership) + loreOf(h.lore).volunteers;
      if (n > 0 && h.down === 0) give(h.army, people(peopleOf(h.kind)).creatures[0]!.kind, n);
      // And a household guard: half a week's growth of its people's third creature, wherever it is.
      const third = people(peopleOf(h.kind)).creatures[2]!;
      if (h.down === 0 && hasCap(h, 'household')) give(h.army, third.kind, Math.ceil(third.growth / 2));
    }
    log.push({ t: 'week', tick, week: (g.day - 1) / REALM.week + 1 });
  }
  bands(g, log, tick);
  for (const side of g.sides) {
    if (!side.out && townsOf(g, side.id).length === 0) {
      side.out = true;
      log.push({ t: 'out', tick, p: side.id });
    }
  }
  for (const h of g.heroes) {
    if (h.down > 0 && h.down <= g.day && !g.sides[h.owner]!.out) {
      // Home is the side's first town, whoever else is in it: a town has room for all its heroes.
      const home = townsOf(g, h.owner)[0];
      if (home) {
        h.x = g.sites[home.site]!.x;
        h.y = g.sites[home.site]!.y;
        h.down = 0;
        log.push({ t: 'back', tick, hero: h.id });
      }
    }
    if (h.with >= 0 && !leaderOf(g, h)) h.with = -1;
    // The morning's spells have blown over; a night's rest brings some mana back, and all of it in a town of
    // its own side that has a Mages' Tower.
    h.wind = 0;
    h.eye = 0;
    const at = siteAt(g, h.x, h.y);
    const tower = h.down === 0 && at && at.kind === ST.Town && at.owner === h.owner && (townOf(g, at.id)!.built[TB.tower] ?? 0) > 0;
    h.mana = tower || hasCap(h, 'whole') ? manaOf(h) : Math.min(manaOf(h), h.mana + REALM.manaNight + loreOf(h.lore).night);
    h.mpMax = mpOf(h);
    h.mp = h.mpMax;
  }
  reveal(g);
  const left = g.sides.filter((s) => !s.out);
  if (left.length === 1) g.winner = left[0]!.id;
  else if (left.length === 0) g.winner = -2;
}
