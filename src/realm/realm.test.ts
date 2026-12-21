import { describe, expect, it } from 'vitest';
import { BOT_LEVELS, dawnOrders, realmBot } from '../ai/realm';
import { survivors } from '../sim/battle';
import { step } from '../sim/step';
import { SPECS, def } from '../sim/data';
import { playRealm } from '../ai/selfplay';
import { ended, fought, stage } from './fight';
import { K } from '../sim/types';
import { wake } from '../app/realm/save';
import { ARTIFACTS, DWELLINGS, EITHER, GUARDS, HALL_PAY, HONES, PEOPLES, PLAYABLE, REALM, RES, SPELLS, STEP, TB, levelName, needsOf, passable, affords, buildingCost, creatureCost, isMine, marketLot, bandOf, classOf, dwellingHolds, guardGrowthAt, growGuards, grownBy, heroCard, people, rivalOf } from './data';
import { bandsMark, buildBlock, castOf, forecast, hiresAt, lairOf, learn, order, runDay } from './day';
import { RING, country } from './gen';
import { greywater } from './map';
import { findPath, flood } from './path';
import { addHero, chapelNear, cloneRealm, createRealm, creatureIn, growthIn, hallPay, hashRealm, heroesOf, honedBy, honedOf, income, manaOf, mpOf, picksWaiting, reveal, sightOf, skillOf, taught, towerSpells, townOf, townsOf, unhired, worthOf } from './state';
import { GR, ST, type DayEvent, type FightSeat, type Hero, type Realm, type Stack } from './types';

const twin = (g: Realm, x: number, y: number) => ({ x: g.map.w - 1 - x, y: g.map.h - 1 - y });

describe('Greywater Vale', () => {
  const m = greywater();
  it('is the same country seen from either town', () => {
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      expect(m.ground[y * m.w + x]).toBe(m.ground[(m.h - 1 - y) * m.w + (m.w - 1 - x)]);
    }
    for (const s of m.sites) {
      const t = m.sites.find((q) => q.x === m.w - 1 - s.x && q.y === m.h - 1 - s.y);
      expect(t, `${s.name} has a twin`).toBeTruthy();
      expect(t!.kind).toBe(s.kind);
      expect(t!.tier).toBe(s.tier);
      expect(t!.guard).toBe(s.guard);
    }
  });
  it('puts every place on ground a hero can stand on, with a way to it from its own town', () => {
    const g = createRealm(1);
    for (const side of [0, 1]) {
      const town = g.sites.find((s) => s.kind === ST.Town && s.owner === side)!;
      const f = flood(g, -1, town.x, town.y);
      for (const s of g.sites) {
        expect(m.ground[s.y * m.w + s.x] === GR.Mountain || m.ground[s.y * m.w + s.x] === GR.Water).toBe(false);
        // The far side's places lie beyond the bridges, which are held: only its own half is in reach at first.
        const mine = side === 0 ? s.turn === 0 : s.turn === 2 || (s.x === 30 && s.y === 19);
        if (mine) expect(f.cost[s.y * m.w + s.x], `${s.name} from side ${side}`).toBeGreaterThan(-1);
      }
    }
  });
  it('is two halves joined only by its three bridges, each held', () => {
    const g = createRealm(1);
    const a = g.sites.find((s) => s.kind === ST.Town && s.owner === 0)!, b = g.sites.find((s) => s.kind === ST.Town && s.owner === 1)!;
    expect(flood(g, -1, a.x, a.y).cost[b.y * m.w + b.x]).toBe(-1);
    const dens = g.sites.filter((s) => s.kind === ST.Den);
    expect(dens.length).toBe(3);
    for (const d of dens) {
      for (const s of dens) s.gone = s !== d ? false : true;
      expect(flood(g, -1, a.x, a.y).cost[b.y * m.w + b.x], `over ${d.name}`).toBeGreaterThan(-1);
    }
  });
});

describe('a morning and a day', () => {
  it('starts each side with a town, a hero, and a week of swordsmen to recruit', () => {
    const g = createRealm(7);
    expect(g.heroes.length).toBe(2);
    expect(townsOf(g, 0).length).toBe(1);
    expect(townsOf(g, 0)[0]!.pool[0]).toBe(8);
    expect(income(g, 0).gold).toBe(300);
    // The far side's hero stands where this side's does, turned half a circle.
    expect({ x: g.heroes[1]!.x, y: g.heroes[1]!.y }).toEqual(twin(g, g.heroes[0]!.x, g.heroes[0]!.y));
  });
  it('walks a hero to a mine, raises a flag on it, and pays from the next morning', () => {
    const g = createRealm(7);
    const mine = g.sites.find((s) => s.kind === ST.Gold && s.turn === 0 && s.guards.length === 0)!;
    expect(order(g, { t: 'go', p: 0, hero: 0, x: mine.x, y: mine.y })).toBe('');
    const log = runDay(g);
    expect(log.events.some((e) => e.t === 'flag' && e.site === mine.id)).toBe(true);
    expect(mine.owner).toBe(0);
    expect(g.day).toBe(2);
    expect(income(g, 0).gold).toBe(300 + REALM.goldMine);
    expect(g.heroes[0]!.gx).toBe(-1);
    expect(g.heroes[0]!.mp).toBe(g.heroes[0]!.mpMax);
  });
  it('sends a hero into country nobody has seen: it finds its way as the fog lifts, and starts no fight it was not sent to', () => {
    const g = createRealm(7), h = g.heroes[0]!;
    const chest = g.sites.find((s) => s.kind === ST.Chest && s.x === 19 && s.y === 13)!;
    expect(chest.guards.length).toBeGreaterThan(0);
    expect(g.sides[0]!.seen[chest.y * g.map.w + chest.x]).toBe(0);
    expect(order(g, { t: 'go', p: 0, hero: 0, x: chest.x, y: chest.y })).toBe('');
    expect(h.fog).toBe(true);
    const logs = [runDay(g)];
    // A whole day's march on the first day, though the road was not known when it set out.
    expect(logs[0]!.events.filter((e) => e.t === 'step').length).toBeGreaterThan(7);
    for (let d = 0; d < 4 && h.gx >= 0; d++) logs.push(runDay(g));
    // It draws up beside what it finds there, and the fight is left to its ruler.
    expect(logs.some((l) => l.events.some((e) => e.t === 'fight'))).toBe(false);
    expect(chest.gone).toBe(false);
    expect(Math.max(Math.abs(h.x - chest.x), Math.abs(h.y - chest.y))).toBe(1);
    // Sent again, now that the place has been seen, it fights for it.
    expect(order(g, { t: 'go', p: 0, hero: 0, x: chest.x, y: chest.y })).toBe('');
    expect(h.fog).toBe(false);
    expect(runDay(g).events.some((e) => e.t === 'fight')).toBe(true);
  });
  it('a hero sent somewhere that turns out to be a lake goes as near as it can, and only what is known to be out of reach is refused', () => {
    const g = createRealm(7), h = g.heroes[0]!, { w, ground } = g.map;
    expect(ground[7 * w + 14]).toBe(GR.Water);
    expect(order(g, { t: 'go', p: 0, hero: 0, x: 14, y: 7 })).toBe('');
    for (let d = 0; d < 6 && h.gx >= 0; d++) runDay(g);
    expect(h.gx).toBe(-1);
    expect(h.down).toBe(0);
    expect(Math.max(Math.abs(h.x - 14), Math.abs(h.y - 7))).toBeLessThanOrEqual(2);
    expect(order(g, { t: 'go', p: 0, hero: 0, x: 14, y: 7 })).not.toBe('');
    expect(order(g, { t: 'go', p: 0, hero: 0, x: -1, y: 7 })).not.toBe('');
  });
  it('walks a road with several stops as far as the day goes, and keeps the rest of it for tomorrow', () => {
    const g = createRealm(7), h = g.heroes[0]!;
    const chest = g.sites.find((s) => s.kind === ST.Chest && s.guards.length === 0 && s.turn === 0)!;
    const mine = g.sites.find((s) => s.kind === ST.Gold && s.guards.length === 0 && s.turn === 0)!;
    expect(order(g, { t: 'go', p: 0, hero: 0, x: chest.x, y: chest.y })).toBe('');
    expect(order(g, { t: 'then', p: 0, hero: 0, x: h.x, y: h.y })).toBe('');
    expect(order(g, { t: 'then', p: 0, hero: 0, x: h.x, y: h.y })).not.toBe('');
    expect(order(g, { t: 'then', p: 0, hero: 0, x: mine.x, y: mine.y })).toBe('');
    expect(order(g, { t: 'undo', p: 0, hero: 0 })).toBe('');
    expect(h.then).toEqual([{ x: 8, y: 19, fog: false }]);
    expect(order(g, { t: 'then', p: 0, hero: 0, x: mine.x, y: mine.y })).toBe('');
    const log = runDay(g);
    // The chest is in the saddlebag before noon, and the hero walks on with what is left of the day.
    const got = log.events.findIndex((e) => e.t === 'chest');
    expect(got).toBeGreaterThan(-1);
    expect(log.events.slice(got).filter((e) => e.t === 'step').length).toBeGreaterThan(2);
    expect(h.mp).toBe(h.mpMax);
    for (let d = 0; d < 3 && h.gx >= 0; d++) runDay(g);
    expect(mine.owner).toBe(0);
    expect(h.then).toEqual([]);
    expect({ x: h.x, y: h.y }).toEqual({ x: mine.x, y: mine.y });
  });
  it('lets heroes of one side share a town and pass on a road, travel as one, and fight side by side', () => {
    const g = createRealm(7), t = townsOf(g, 0)[0]!;
    g.sides[0]!.gold = 9000;
    expect(order(g, { t: 'build', p: 0, town: t.site, b: 8 })).toBe('');
    // A second hero is hired with the first still in town, and either can be given the recruits.
    expect(order(g, { t: 'hire', p: 0, town: t.site })).toBe('');
    const [a, b] = heroesOf(g, 0) as [Hero, Hero];
    expect({ x: b.x, y: b.y }).toEqual({ x: a.x, y: a.y });
    const count = (army: readonly { n: number }[]) => army.reduce((n, st) => n + st.n, 0);
    const before = count(b.army);
    expect(order(g, { t: 'recruit', p: 0, town: t.site, slot: 0, n: 5, to: 1, hero: b.id })).toBe('');
    expect(count(b.army)).toBe(before + 5);
    expect(count(a.army)).toBe(13);
    expect(order(g, { t: 'shift', p: 0, town: t.site, kind: K.Swordsman, n: 2, to: 0, hero: b.id })).toBe('');
    expect(count(b.army)).toBe(before + 3);
    expect(order(g, { t: 'shift', p: 0, town: t.site, kind: K.Swordsman, n: 2, to: 1, hero: a.id })).toBe('');
    expect(count(a.army)).toBe(15);
    // One stands up the road and comes home while the other goes out: they walk past each other.
    b.x = 14;
    expect(order(g, { t: 'go', p: 0, hero: a.id, x: 14, y: 19 })).toBe('');
    expect(order(g, { t: 'go', p: 0, hero: b.id, x: 8, y: 19 })).toBe('');
    runDay(g);
    expect({ x: a.x, y: a.y }).toEqual({ x: 14, y: 19 });
    expect({ x: b.x, y: b.y }).toEqual({ x: 8, y: 19 });
    // Told to travel with the other, it catches it up, and from then on they keep together.
    expect(order(g, { t: 'with', p: 0, hero: b.id, other: a.id })).toBe('');
    runDay(g);
    expect({ x: b.x, y: b.y }).toEqual({ x: a.x, y: a.y });
    g.sides[0]!.seen.fill(1);
    const chest = g.sites.find((s) => s.kind === ST.Chest && s.x === 19 && s.y === 13)!;
    const fc = forecast(g, a, chest.x, chest.y)!;
    expect(order(g, { t: 'go', p: 0, hero: a.id, x: chest.x, y: chest.y })).toBe('');
    const had = count(a.army) + count(b.army);
    let fight;
    for (let d = 0; d < 4 && !fight; d++) fight = runDay(g).events.find((e) => e.t === 'fight');
    expect(fight && fight.t === 'fight').toBe(true);
    if (!fight || fight.t !== 'fight') return;
    const f = fight.fight, k = f.setup.seats[0]!.owner === 0 ? 0 : 1;
    // Both were in it, each leading its own; what each has left is its own, and together what the report says.
    expect(f.setup.seats[k]!.parts.map((pt) => pt.hero)).toEqual([a.id, b.id]);
    expect(f.winner).toBe(k);
    expect(count(a.army)).toBe(count(f.parts[k]![0]!));
    expect(count(b.army)).toBe(count(f.parts[k]![1]!));
    expect(count(a.army) + count(b.army)).toBe(count(f.after[k]!));
    // The scout's word was for the two of them together.
    expect(had - count(f.after[k]!)).toBe(count(fc.losses));
    expect(a.xp).toBeGreaterThan(0);
    expect(b.xp).toBe(a.xp);
    expect({ x: b.x, y: b.y }).toEqual({ x: chest.x, y: chest.y });
    expect({ x: a.x, y: a.y }).toEqual({ x: chest.x, y: chest.y });
    // Told to go its own way again, it does.
    expect(order(g, { t: 'go', p: 0, hero: b.id, x: 14, y: 19 })).toBe('');
    expect(b.with).toBe(-1);
  });
  it('everyone in a town defends it together, heroes and garrison, and each gets its own back', () => {
    const g = createRealm(7), t = townsOf(g, 0)[0]!;
    g.sides[0]!.gold = 9000;
    order(g, { t: 'build', p: 0, town: t.site, b: 8 });
    order(g, { t: 'hire', p: 0, town: t.site });
    expect(order(g, { t: 'recruit', p: 0, town: t.site, slot: 0, n: 8, to: 0 })).toBe('');
    const [a, b] = heroesOf(g, 0) as [Hero, Hero];
    const count = (army: readonly { n: number }[]) => army.reduce((n, st) => n + st.n, 0);
    const rival = g.heroes.find((h) => h.owner === 1)!;
    g.sides[1]!.seen.fill(1);
    rival.x = 11;
    rival.y = 19;
    expect(order(g, { t: 'go', p: 1, hero: rival.id, x: 8, y: 19 })).toBe('');
    const log = runDay(g);
    const fight = log.events.find((e) => e.t === 'fight');
    expect(fight && fight.t === 'fight').toBe(true);
    if (!fight || fight.t !== 'fight') return;
    const f = fight.fight, k = f.setup.seats[0]!.owner === 0 ? 0 : 1;
    expect(f.setup.seats[k]!.parts.map((pt) => pt.hero)).toEqual([a.id, b.id, -1]);
    expect(f.winner).toBe(k);
    expect(g.sites[t.site]!.owner).toBe(0);
    expect(rival.down).toBeGreaterThan(0);
    expect(count(a.army) + count(b.army) + count(t.garrison)).toBe(count(f.after[k]!));
    expect(count(t.garrison)).toBe(count(f.parts[k]![2]!));
    expect(count(t.garrison)).toBeLessThanOrEqual(8);
  });
  it('fights wild things for what they guard, by the battlefield rules, and the forecast says how it will go', () => {
    const g = createRealm(7);
    const chest = g.sites.find((s) => s.kind === ST.Chest && s.turn === 0 && s.guards.length > 0 && s.tier === 0)!;
    // Show the hero the way: the test lifts the fog.
    g.sides[0]!.seen.fill(1);
    const f = forecast(g, g.heroes[0]!, chest.x, chest.y)!;
    expect(f.what).toBe('guards');
    expect(f.verdict).toBeLessThanOrEqual(1);
    order(g, { t: 'go', p: 0, hero: 0, x: chest.x, y: chest.y });
    let fight;
    for (let d = 0; d < 6 && !fight; d++) fight = runDay(g).events.find((e) => e.t === 'fight');
    expect(fight).toBeTruthy();
    expect(chest.gone).toBe(true);
    expect(g.heroes[0]!.chests).toEqual([0]);
    const lost = f.losses.reduce((s, st) => s + st.n, 0);
    const had = 13, left = g.heroes[0]!.army.reduce((s, st) => s + st.n, 0);
    expect(had - left).toBe(lost);
    const gold = g.sides[0]!.gold;
    expect(order(g, { t: 'chest', p: 0, hero: 0, pick: 0 })).toBe('');
    expect(g.sides[0]!.gold).toBe(gold + REALM.chestGold[0]!);
  });
  it('builds one thing a day, and a new dwelling brings its first creatures', () => {
    const g = createRealm(7);
    const t = townsOf(g, 0)[0]!;
    expect(order(g, { t: 'build', p: 0, town: t.site, b: 2 })).toBe('');
    expect(t.pool[1]).toBe(6);
    expect(order(g, { t: 'build', p: 0, town: t.site, b: 8 })).toBe('One building a day');
    expect(order(g, { t: 'recruit', p: 0, town: t.site, slot: 1, n: 6, to: 1 })).toBe('');
    expect(g.heroes[0]!.army.find((s) => s.kind === K.Archer)!.n).toBe(11);
    runDay(g);
    expect(order(g, { t: 'build', p: 0, town: t.site, b: 8 })).toBe('');
  });
  it('grows creatures and wild things at the start of each week', () => {
    const g = createRealm(7);
    const den = g.sites.find((s) => s.kind === ST.Den)!;
    const before = den.guards[0]!.n;
    for (let d = 0; d < 7; d++) runDay(g);
    expect(g.day).toBe(8);
    expect(townsOf(g, 0)[0]!.pool[0]).toBe(16);
    expect(den.guards[0]!.n).toBeGreaterThan(before);
  });
  it('plays the same day the same way twice, and the two sides alike', () => {
    const play = () => {
      const g = createRealm(11);
      g.sides[0]!.seen.fill(1);
      g.sides[1]!.seen.fill(1);
      const mine = g.sites.find((s) => s.kind === ST.Gold && s.turn === 0 && s.guards.length > 0)!;
      const far = twin(g, mine.x, mine.y);
      order(g, { t: 'go', p: 0, hero: 0, x: mine.x, y: mine.y });
      order(g, { t: 'go', p: 1, hero: 1, x: far.x, y: far.y });
      for (let d = 0; d < 5; d++) runDay(g);
      return g;
    };
    const a = play(), b = play();
    expect(hashRealm(a)).toBe(hashRealm(b));
    // Whatever befell one hero befell the other: the same place turned, the same army left, the same level.
    const [h0, h1] = a.heroes as [typeof a.heroes[0], typeof a.heroes[0]];
    expect(h1.down > 0).toBe(h0.down > 0);
    if (!h0.down) expect({ x: h1.x, y: h1.y }).toEqual(twin(a, h0.x, h0.y));
    expect(h1.army).toEqual(h0.army);
    expect(h1.xp).toBe(h0.xp);
    expect(a.sides[1]!.gold).toBe(a.sides[0]!.gold);
  });
  it('offers a hero two skills at each level', () => {
    const g = createRealm(7);
    const h = g.heroes[0]!;
    h.lvl = 3;
    expect(picksWaiting(h)).toBe(2);
    expect(order(g, { t: 'skill', p: 0, hero: 0, pick: 1 })).toBe('');
    expect(order(g, { t: 'skill', p: 0, hero: 0, pick: 0 })).toBe('');
    expect(picksWaiting(h)).toBe(0);
    expect(order(g, { t: 'skill', p: 0, hero: 0, pick: 0 })).not.toBe('');
    // Logistics, the first of the second pair, lengthens the day's march.
    expect(h.mpMax).toBeGreaterThan(REALM.mp);
  });
});

describe('who beats whom', () => {
  // What How to play says of the creatures, held to at the Realm's own prices: so much gold of one against as
  // much of the other, on an open field with nobody leading.
  const P = people('knight');
  const price = (kind: number) => P.creatures.find((c) => c.kind === kind)?.gold ?? def(kind as never).cost;
  const host = (kind: number, gold: number): FightSeat => {
    const army = [{ kind: kind as never, n: Math.max(1, Math.round(gold / price(kind))) }];
    return { owner: -1, hero: -1, people: 'knight', army, parts: [{ hero: -1, army }], arms: 0, towers: 0, stance: 0 };
  };
  const meet = (a: number, b: number, gold = 3300) => {
    const out = fought({ seed: 1, seats: [host(a, gold), host(b, gold)] });
    return { winner: out.winner, left: out.after[out.winner]?.[0]?.n ?? 0, of: Math.max(1, Math.round(gold / price(out.winner === 0 ? a : b))) };
  };
  it('Pikemen break Knights, and Ogres worth as much as they are', () => {
    expect(meet(K.Pikeman, K.Knight).winner).toBe(0);
    expect(meet(K.Pikeman, K.Knight, 6600).winner).toBe(0);
    // (Wild things have no price: an Ogre counts for what it is worth in a fight, which is four Pikemen's worth.)
    const ogres = fought({ seed: 1, seats: [host(K.Pikeman, 40 * price(K.Pikeman)), host(K.Ogre, 10 * def(K.Ogre).cost)] });
    expect(ogres.winner).toBe(0);
  });
  it('Knights trample foot soldiers', () => {
    for (const foot of [K.Swordsman, K.Archer]) {
      const r = meet(K.Knight, foot);
      expect(r.winner).toBe(0);
      expect(r.left).toBe(r.of);
    }
  });
  it('a Dragon flies over everything but arrows', () => {
    for (const ground of [K.Swordsman, K.Pikeman, K.Knight]) {
      const r = meet(K.Dragon, ground);
      expect(r.winner).toBe(0);
      expect(r.left).toBe(r.of);
    }
    expect(meet(K.Archer, K.Dragon).winner).toBe(0);
  });
  it('Swordsmen hold a line against Pikemen and Archers, and Archers shoot Pikemen down', () => {
    expect(meet(K.Swordsman, K.Pikeman).winner).toBe(0);
    expect(meet(K.Swordsman, K.Archer).winner).toBe(0);
    expect(meet(K.Archer, K.Pikeman).winner).toBe(0);
  });
  it('Catapults outrange Archers, and are overrun by whoever reaches them', () => {
    expect(meet(K.Catapult, K.Archer).winner).toBe(0);
    expect(meet(K.Catapult, K.Swordsman).winner).toBe(1);
  });
  it('the wild things of a country: only what shoots touches what flies, pikes break what is armoured, and Wraiths are the end of Knights', () => {
    // What flies (Harpies, Wyverns, an old Dragon) is touched only by what shoots: arrows bring down more than half of them, win or lose.
    for (const flyer of [K.Harpy, K.Wyvern, K.Wyrm]) {
      const name = def(flyer as never).name;
      for (const ground of [K.Swordsman, K.Pikeman, K.Knight]) {
        const r = meet(flyer, ground);
        expect(r.winner, `${name} over ${def(ground as never).name}`).toBe(0);
        expect(r.left).toBe(r.of);
      }
      const r = meet(flyer, K.Archer);
      expect(r.winner === 1 || r.left * 2 < r.of, `${name} under arrows: ${r.left} of ${r.of} left`).toBe(true);
    }
    // Trolls and Stone Golems are armoured: pikes break them, and blades and bows do not.
    for (const great of [K.Troll, K.Golem]) {
      for (const gold of [3300, 6600]) expect(meet(K.Pikeman, great, gold).winner, def(great as never).name).toBe(0);
      expect(meet(great, K.Swordsman).winner, def(great as never).name).toBe(0);
      expect(meet(great, K.Archer).winner, def(great as never).name).toBe(0);
    }
    // A Giant is an Ogre and more: pikes break Giants worth as much as ten Ogres are.
    const giants = fought({ seed: 1, seats: [host(K.Pikeman, 40 * price(K.Pikeman)), host(K.HillGiant, 4 * def(K.HillGiant).cost)] });
    expect(giants.winner).toBe(0);
    // Neither a Giant nor a Golem can reach what flies.
    for (const tall of [K.HillGiant, K.Golem]) expect(meet(K.Dragon, tall).left).toBe(meet(K.Dragon, tall).of);
    // Spiders and Skeletons come in numbers, at bows and pikes; a line of Swordsmen cuts them down, and Knights ride over them.
    for (const many of [K.Spider, K.Skeleton]) for (const gold of [3300, 6600]) {
      expect(meet(many, K.Archer, gold).winner, def(many as never).name).toBe(0);
      expect(meet(many, K.Pikeman, gold).winner, def(many as never).name).toBe(0);
      expect(meet(K.Swordsman, many, gold).winner, def(many as never).name).toBe(0);
      expect(meet(K.Knight, many, gold).winner, def(many as never).name).toBe(0);
    }
    // Wraiths pass through mail: Knights fall to them, and Swordsmen hold.
    for (const gold of [3300, 6600]) {
      expect(meet(K.Wraith, K.Knight, gold).winner).toBe(0);
      expect(meet(K.Swordsman, K.Wraith, gold).winner).toBe(0);
    }
    // A Lich burns bows from further than they shoot, and they never reach it.
    const lich = meet(K.Lich, K.Archer);
    expect(lich.winner).toBe(0);
    expect(lich.left).toBe(lich.of);
  });
});

describe('heroes with character', () => {
  const led = (who: number, army: [number, number][], lvl = 3): FightSeat => {
    const stacks = army.map(([kind, n]) => ({ kind: kind as never, n }));
    const lead = { kind: K.Champion, lvl, skills: [], who };
    return { owner: who === 0 ? 0 : 1, hero: 0, people: 'knight', army: stacks, parts: [{ hero: 0, lead, army: stacks }], arms: 0, towers: 0, stance: 0, lead };
  };
  it('a side has a Knight, a Ranger and a Healer, and the Tavern hires whichever of them is asked for', () => {
    const g = createRealm(7), t = townsOf(g, 0)[0]!;
    expect(classOf(K.Champion, g.heroes[0]!.who).key).toBe('knight');
    expect(classOf(K.Champion, g.heroes[1]!.who).key).toBe('knight');
    g.sides[0]!.gold = 9000;
    order(g, { t: 'build', p: 0, town: t.site, b: 8 });
    expect(unhired(g, 0)).toEqual([1, 2]);
    // The Healer is asked for first, though the Ranger is next in line.
    expect(order(g, { t: 'hire', p: 0, town: t.site, who: 2 })).toBe('');
    const healer = heroesOf(g, 0)[1]!;
    expect(classOf(healer.kind, healer.who).key).toBe('healer');
    expect(heroCard('knight', 0, healer.who).name).toBe('Brother Osric');
    // Nobody is hired twice: asked for again, the one still to be had comes.
    expect(order(g, { t: 'hire', p: 0, town: t.site, who: 2 })).toBe('');
    expect(heroesOf(g, 0).map((h) => h.who)).toEqual([0, 2, 1]);
    expect(unhired(g, 0)).toEqual([]);
    expect(order(g, { t: 'hire', p: 0, town: t.site })).toBe('Three heroes at most');
    // A Ranger sees further on the road.
    const ranger = heroesOf(g, 0)[2]!;
    expect(sightOf(ranger)).toBe(sightOf(g.heroes[0]!) + 2);
  });
  it('the Knight is known for blades: the same soldiers hit harder under a Knight than under a Healer', () => {
    const blades: [number, number][] = [[K.Swordsman, 14], [K.Pikeman, 6]];
    const a = fought({ seed: 1, seats: [led(0, blades), led(2, blades)] });
    expect(a.winner).toBe(0);
    // Turned round, the Knight still wins: it is the banner, not the end of the field.
    const b = fought({ seed: 1, seats: [led(2, blades), led(0, blades)] });
    expect(b.winner).toBe(1);
    expect(b.after[1]).toEqual(a.after[0]);
  });
  it('the Ranger is known for the bow: Archers under a Ranger outshoot the same Archers under a Knight', () => {
    const bows: [number, number][] = [[K.Archer, 16]];
    const r = fought({ seed: 1, seats: [led(1, bows), led(0, bows)] });
    expect(r.winner).toBe(0);
    expect(r.after[0]![0]!.n).toBeGreaterThan(4);
    // The bow is all the Ranger is known for: its Swordsmen are Swordsmen.
    const plain = fought({ seed: 1, seats: [led(1, [[K.Swordsman, 12]]), led(2, [[K.Swordsman, 12]])] });
    expect(plain.winner).toBeLessThan(0);
  });
  it('the Healer is known for the morning after: one in five of its fallen get up again', () => {
    const g = createRealm(7), h = g.heroes[0]!;
    g.sides[0]!.seen.fill(1);
    h.who = 2;
    h.army = [{ kind: K.Swordsman, n: 30 }, { kind: K.Archer, n: 14 }, { kind: K.Pikeman, n: 10 }];
    const den = g.sites.find((s) => s.kind === ST.Den && s.tier === 2)!;
    h.x = den.x - 1;
    h.y = den.y;
    order(g, { t: 'go', p: 0, hero: 0, x: den.x, y: den.y });
    const fight = runDay(g).events.find((e) => e.t === 'fight');
    expect(fight && fight.t === 'fight' && fight.fight.winner).toBe(0);
    if (!fight || fight.t !== 'fight') return;
    const f = fight.fight, had = f.setup.seats[0]!.army;
    let fell = 0, due = 0;
    for (const st of had) {
      const mended = f.mended.find((m) => m.kind === st.kind)?.n ?? 0;
      const lost = st.n - ((f.after[0]!.find((a) => a.kind === st.kind)?.n ?? 0) - mended);
      fell += lost;
      due += Math.trunc((lost * 20) / 100);
    }
    expect(fell).toBeGreaterThanOrEqual(5);
    expect(f.mended.reduce((n, st) => n + st.n, 0)).toBe(due);
    expect(due).toBeGreaterThan(0);
  });
});

describe('treasure', () => {
  const art = (key: string) => ARTIFACTS.findIndex((a) => a.key === key);
  const barrow = (g: Realm, name: string) => g.sites.find((s) => s.kind === ST.Barrow && s.name === name)!;
  it('buries one thing in every barrow, of its own rarity, the same in a barrow and its twin, and not the same in every game', () => {
    const g = createRealm(7), barrows = g.sites.filter((s) => s.kind === ST.Barrow);
    expect(barrows.length).toBe(8);
    for (const s of barrows) {
      expect(s.items.length).toBe(1);
      expect(ARTIFACTS[s.items[0]!]!.tier).toBe(s.tier);
      expect(s.guards.length).toBeGreaterThan(0);
      const t = twin(g, s.x, s.y);
      expect(g.sites.find((q) => q.x === t.x && q.y === t.y)!.items).toEqual(s.items);
    }
    // The two trinkets on a side are two different things.
    expect(new Set(barrows.filter((s) => s.turn === 0 && s.tier === 0).map((s) => s.items[0])).size).toBe(2);
    const games = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) games.add(createRealm(seed).sites.filter((s) => s.kind === ST.Barrow && s.turn === 0).map((s) => s.items[0]).join());
    expect(games.size).toBeGreaterThan(5);
    // Every artifact says what it does, and is of a rarity a barrow can have.
    for (const a of ARTIFACTS) expect(a.says.length > 0 && a.tier >= 0 && a.tier <= 2).toBe(true);
  });
  it('a hero that beats a barrow\'s guards carries off what lies in it, and marches further for a pair of boots', () => {
    const g = createRealm(7), h = g.heroes[0]!, b = barrow(g, 'Alder Barrow');
    g.sides[0]!.seen.fill(1);
    b.items = [art('boots')];
    h.army = [{ kind: K.Swordsman, n: 30 }];
    h.x = b.x + 1;
    h.y = b.y;
    expect(forecast(g, h, b.x, b.y)!.what).toBe('guards');
    order(g, { t: 'go', p: 0, hero: 0, x: b.x, y: b.y });
    const log = runDay(g).events;
    expect(log.some((e) => e.t === 'fight')).toBe(true);
    expect(log.find((e) => e.t === 'found')).toMatchObject({ hero: 0, site: b.id, item: art('boots'), last: true });
    expect(b.gone).toBe(true);
    expect(h.items).toEqual([art('boots')]);
    expect([h.x, h.y]).toEqual([b.x, b.y]);
    // The next morning it has a tenth more of a day's march, as if it had learnt Logistics, though it has learnt nothing.
    expect(h.mpMax).toBe(Math.trunc((REALM.mp * 110) / 100));
    expect(h.mp).toBe(h.mpMax);
    expect(picksWaiting(h)).toBe(Math.max(0, h.lvl - 1));
  });
  it('what a hero carries counts: a spyglass on the road, a purse every morning, a sword in battle', () => {
    const g = createRealm(7), a = g.heroes[0]!, b = g.heroes[1]!;
    g.sides[0]!.seen.fill(1);
    g.sides[0]!.vis.fill(1);
    const far = sightOf(a), pay = income(g, 0);
    a.items = [art('spyglass'), art('purse'), art('heart')];
    expect(sightOf(a)).toBe(far + 2);
    expect(income(g, 0)).toEqual({ ...pay, gold: pay.gold + 75, crystal: pay.crystal + 1 });
    expect(income(g, 1)).toEqual(pay);
    // Two heroes alike, with armies alike, met on a road: nobody would win. The Sword of the Dawn settles it.
    a.items = [];
    a.army = [{ kind: K.Swordsman, n: 20 }];
    b.army = [{ kind: K.Swordsman, n: 20 }];
    b.x = a.x + 3;
    b.y = a.y;
    expect(forecast(g, a, b.x, b.y)!.verdict).toBeGreaterThanOrEqual(3);
    a.items = [art('sword')];
    expect(skillOf(a, 0)).toBe(2);
    expect(forecast(g, a, b.x, b.y)!.verdict).toBeLessThan(3);
    order(g, { t: 'go', p: 0, hero: 0, x: b.x, y: b.y });
    const fight = runDay(g).events.find((e) => e.t === 'fight');
    expect(fight && fight.t === 'fight' && fight.fight.winner).toBe(0);
    // And the one it beat comes home with what it carried: a beaten hero keeps its things.
    b.items = [art('shield')];
    expect(b.down).toBeGreaterThan(0);
    for (let d = 0; d < 3; d++) runDay(g);
    expect(b.down).toBe(0);
    expect(b.items).toEqual([art('shield')]);
  });
  it('a hero carries four: a fifth lies where it was found until a hand is free, and things can be swapped, handed on, or left in a town', () => {
    const g = createRealm(7), h = g.heroes[0]!, b = barrow(g, 'Alder Barrow'), t = townsOf(g, 0)[0]!, town = g.sites[t.site]!;
    g.sides[0]!.seen.fill(1);
    g.sides[0]!.gold = 9000;
    order(g, { t: 'build', p: 0, town: t.site, b: 8 });
    order(g, { t: 'hire', p: 0, town: t.site, who: 1 });
    const m = heroesOf(g, 0)[1]!;
    b.guards = [];
    b.items = [art('whetstone')];
    h.items = [art('boots'), art('shield'), art('spyglass'), art('purse')];
    h.x = b.x + 1;
    h.y = b.y;
    order(g, { t: 'go', p: 0, hero: h.id, x: b.x, y: b.y });
    const log = runDay(g).events;
    expect(log.some((e) => e.t === 'full' && e.site === b.id)).toBe(true);
    expect(log.some((e) => e.t === 'found')).toBe(false);
    expect(b.gone).toBe(false);
    expect(b.items).toEqual([art('whetstone')]);
    expect([h.x, h.y]).toEqual([b.x, b.y]);
    expect(h.mpMax).toBe(1650);
    // In the morning: no hand free. One thing put down, the other taken up, and the barrow holds what was left.
    expect(order(g, { t: 'pick', p: 0, hero: h.id, i: 0 })).toBe('It carries all it can');
    expect(order(g, { t: 'drop', p: 0, hero: h.id, slot: 1 })).toBe('');
    expect(order(g, { t: 'pick', p: 0, hero: h.id, i: 0 })).toBe('');
    expect(h.items).toEqual([art('boots'), art('spyglass'), art('purse'), art('whetstone')]);
    expect(b.items).toEqual([art('shield')]);
    expect(b.gone).toBe(false);
    // Handing on: only to a hero of yours standing with it. The boots go on the other's feet this morning.
    expect(order(g, { t: 'hand', p: 0, hero: h.id, slot: 0, to: m.id })).toBe('They must stand together');
    expect(order(g, { t: 'hand', p: 0, hero: h.id, slot: 0, to: g.heroes[1]!.id })).toBe('No such hero');
    m.x = h.x;
    m.y = h.y;
    expect(order(g, { t: 'hand', p: 0, hero: h.id, slot: 0, to: m.id })).toBe('');
    expect(m.items).toEqual([art('boots')]);
    expect([h.mpMax, h.mp, m.mpMax, m.mp]).toEqual([1500, 1500, 1650, 1650]);
    // The other takes the last thing out of the barrow, and the barrow is a hole in the ground.
    expect(order(g, { t: 'pick', p: 0, hero: m.id, i: 0 })).toBe('');
    expect(b.gone).toBe(true);
    // Nothing is left by the roadside; in a town of yours it is, for whoever of yours comes for it.
    m.x = town.x + 2;
    m.y = town.y;
    expect(order(g, { t: 'drop', p: 0, hero: m.id, slot: 0 })).toBe('Only in a town of yours, or an open barrow');
    m.x = town.x;
    expect(order(g, { t: 'drop', p: 0, hero: m.id, slot: 1 })).toBe('');
    expect(town.items).toEqual([art('shield')]);
    expect(order(g, { t: 'pick', p: 0, hero: h.id, i: 0 })).toBe('Nothing lies here');
    h.x = town.x;
    h.y = town.y;
    expect(order(g, { t: 'pick', p: 0, hero: h.id, i: 0 })).toBe('');
    expect(town.items).toEqual([]);
    expect(town.gone).toBe(false);
    // Nobody reaches into the other side's pockets, or into a slot with nothing in it.
    expect(order(g, { t: 'drop', p: 1, hero: h.id, slot: 0 })).toBe('No such hero');
    expect(order(g, { t: 'drop', p: 0, hero: h.id, slot: 7 })).toBe('Nothing to leave');
  });
  it('a realm kept by an older build wakes onto the map as it is now: with the graves, and later the shrines, that were not there', () => {
    const g = createRealm(7);
    for (let d = 0; d < 9; d++) runDay(g);
    const kept = (before: number, lacking: string[]) => {
      const realm = JSON.parse(JSON.stringify({ ...g, map: g.map.id, sides: g.sides.map((s) => ({ ...s, seen: '', vis: '' })) }));
      // The older build's map ended where this kind of place begins, and it had not heard of these things.
      realm.sites = realm.sites.slice(0, realm.sites.findIndex((s: { kind: number }) => s.kind === before));
      for (const o of [...realm.sites, ...realm.heroes]) for (const k of lacking) delete o[k];
      return { v: 1 as const, commit: 'older', level: 1, whim: 0, realm, cam: { x: 0, y: 0, zoom: 40 }, sel: 0 };
    };
    for (const old of [kept(ST.Barrow, ['items', 'spell', 'mana', 'spells', 'ready', 'wind', 'eye']), kept(ST.Shrine, ['spell', 'mana', 'spells', 'ready', 'wind', 'eye'])]) {
      expect(old.realm.sites.length).toBeLessThan(g.sites.length);
      const woke = wake(old)!;
      expect(woke.sites.map((s) => [s.kind, s.x, s.y, s.items, s.spell, s.guards])).toEqual(g.sites.map((s) => [s.kind, s.x, s.y, s.items, s.spell, s.guards]));
      expect(woke.heroes.map((h) => [h.items, h.mana, h.spells, h.ready, h.wind, h.eye])).toEqual(g.heroes.map(() => [[], REALM.mana, [], -1, 0, 0]));
      expect(runDay(woke).day).toBe(10);
    }
    // A realm from some other map altogether is not woken at all.
    const other = kept(ST.Barrow, []);
    other.realm.sites[3].x += 1;
    expect(wake(other)).toBe(null);
  });
});

describe('magic', () => {
  const sp = (key: string) => SPELLS.findIndex((q) => q.key === key);
  it('a game teaches the same magic at both ends: two spells at a tower, the other two of the first circle at the shrines', () => {
    const g = createRealm(7), t = taught(7);
    // Two of the four dealt, and the Fireball, which every tower teaches.
    expect(t.tower[0]!.length).toBe(3);
    expect(t.tower[0]![2]).toBe(SPELLS.findIndex((q) => q.key === 'fireball'));
    expect(t.shrines.length).toBe(2);
    expect([...t.tower[0]!, ...t.shrines].sort()).toEqual(SPELLS.map((q, i) => (q.circle === 1 ? i : -1)).filter((i) => i >= 0));
    expect(t.tower[1]!.every((i) => SPELLS[i]!.circle === 2)).toBe(true);
    const shrines = g.sites.filter((s) => s.kind === ST.Shrine);
    expect(shrines.filter((s) => s.turn === 0).map((s) => s.spell)).toEqual(t.shrines);
    for (const s of shrines) {
      const o = twin(g, s.x, s.y);
      expect(g.sites.find((q) => q.x === o.x && q.y === o.y)!.spell).toBe(s.spell);
    }
    expect(g.sites.filter((s) => s.kind === ST.Well).length).toBe(2);
    const towers = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) towers.add([...taught(seed).tower[0]!].sort().join());
    for (let seed = 1; seed <= 12; seed++) expect(taught(seed).shrines.some((i) => SPELLS[i]!.strike)).toBe(false);
    expect(towers.size).toBeGreaterThan(2);
    // Both towns' towers teach alike, a level at a time.
    for (const town of g.towns) {
      expect(towerSpells(g, town)).toEqual([]);
      town.built[10] = 1;
      expect(towerSpells(g, town)).toEqual(t.tower[0]);
      town.built[10] = 2;
      expect(towerSpells(g, town)).toEqual([...t.tower[0]!, ...t.tower[1]!]);
    }
  });
  it('a hero learns at the Mages\' Tower of its own town, as many spells as it has room for', () => {
    const g = createRealm(7), h = g.heroes[0]!, t = townsOf(g, 0)[0]!;
    g.sides[0]!.gold = 9000;
    g.sides[0]!.crystal = 9;
    const [a, b] = taught(7).tower[0] as [number, number];
    expect(order(g, { t: 'learn', p: 0, hero: 0, spell: a })).toBe('Nobody teaches that here');
    expect(order(g, { t: 'build', p: 0, town: t.site, b: 10 })).toBe('');
    expect(g.sides[0]!.crystal).toBe(8);
    expect(order(g, { t: 'learn', p: 0, hero: 0, spell: a })).toBe('');
    expect(order(g, { t: 'learn', p: 0, hero: 0, spell: a })).toBe('It knows that already');
    expect(order(g, { t: 'learn', p: 0, hero: 0, spell: taught(7).tower[1]![0]! })).toBe('Nobody teaches that here');
    expect(order(g, { t: 'learn', p: 1, hero: 0, spell: b })).toBe('No such hero');
    expect(order(g, { t: 'learn', p: 0, hero: 0, spell: b })).toBe('');
    expect(h.spells).toEqual([a, b]);
    // The first battle spell it learns is the one it has ready, until it says otherwise.
    const battle = [a, b].find((i) => SPELLS[i]!.kind === 'battle');
    expect(h.ready).toBe(battle ?? -1);
    // Not on the road, and not in the other side's town.
    h.spells = [];
    h.x += 2;
    expect(order(g, { t: 'learn', p: 0, hero: 0, spell: a })).toBe('Nobody teaches that here');
  });
  it('spells of the road: a Tailwind is a third more of a day, a Hawk\'s Eye four tiles of sight, and both are gone by dusk', () => {
    const g = createRealm(7), h = g.heroes[0]!;
    h.spells = [sp('tailwind'), sp('hawk')];
    h.x += 3;
    const far = sightOf(h);
    expect(h.mana).toBe(12);
    expect(order(g, { t: 'cast', p: 0, hero: 0, spell: sp('tailwind') })).toBe('');
    expect([h.mana, h.mpMax, h.mp]).toEqual([7, 1995, 1995]);
    expect(order(g, { t: 'cast', p: 0, hero: 0, spell: sp('tailwind') })).toBe('It has the wind at its back already');
    expect(order(g, { t: 'cast', p: 0, hero: 0, spell: sp('hawk') })).toBe('');
    expect([h.mana, sightOf(h)]).toEqual([4, far + 4]);
    expect(g.sides[0]!.vis[h.y * g.map.w + h.x + far + 3]).toBe(1);
    expect(order(g, { t: 'cast', p: 0, hero: 0, spell: sp('fury') })).toBe('It knows no such spell of the road');
    expect(order(g, { t: 'cast', p: 0, hero: 0, spell: sp('home') })).toBe('It knows no such spell of the road');
    // It walks the longer day, and wakes without the wind, with three mana more.
    order(g, { t: 'go', p: 0, hero: 0, x: h.x + 13, y: h.y });
    runDay(g);
    expect(h.x).toBeGreaterThan(8 + 3 + 12);
    expect([h.wind, h.eye, h.mpMax, h.mana, sightOf(h)]).toEqual([0, 0, 1500, 7, far]);
    h.mana = 1;
    expect(order(g, { t: 'cast', p: 0, hero: 0, spell: sp('tailwind') })).toBe('Needs 5 mana');
  });
  it('the Way Home brings a hero to its town at once, alone, and a night in a town with a tower makes its mana whole', () => {
    const g = createRealm(7), h = g.heroes[0]!, t = townsOf(g, 0)[0]!, town = g.sites[t.site]!;
    h.spells = [sp('home')];
    expect(order(g, { t: 'cast', p: 0, hero: 0, spell: sp('home') })).toBe('It is there already');
    h.x = 20;
    h.y = 20;
    order(g, { t: 'go', p: 0, hero: 0, x: 24, y: 20 });
    expect(order(g, { t: 'cast', p: 0, hero: 0, spell: sp('home') })).toBe('');
    expect([h.x, h.y, h.gx, h.mana]).toEqual([town.x, town.y, -1, 2]);
    runDay(g);
    expect(h.mana).toBe(5);
    t.built[10] = 1;
    runDay(g);
    expect(h.mana).toBe(manaOf(h));
    // A hero that has learnt more can hold more.
    h.lvl = 4;
    expect(manaOf(h)).toBe(18);
  });
  it('a battle spell made ready is cast as a fight begins: the forecast counts it, and only the fight pays for it', () => {
    const g = createRealm(7), a = g.heroes[0]!, b = g.heroes[1]!;
    g.sides[0]!.seen.fill(1);
    g.sides[0]!.vis.fill(1);
    a.army = [{ kind: K.Swordsman, n: 20 }];
    b.army = [{ kind: K.Swordsman, n: 20 }];
    b.x = a.x + 3;
    b.y = a.y;
    expect(forecast(g, a, b.x, b.y)!.verdict).toBeGreaterThanOrEqual(3);
    a.spells = [sp('hawk'), sp('fury')];
    expect(order(g, { t: 'ready', p: 0, hero: 0, spell: sp('hawk') })).toBe('It knows no such battle spell');
    expect(order(g, { t: 'ready', p: 0, hero: 0, spell: sp('stoneskin') })).toBe('It knows no such battle spell');
    expect(order(g, { t: 'ready', p: 0, hero: 0, spell: sp('fury') })).toBe('');
    expect(castOf(a)).toBe(sp('fury'));
    expect(forecast(g, a, b.x, b.y)!.verdict).toBeLessThan(3);
    expect(a.mana).toBe(12);
    order(g, { t: 'go', p: 0, hero: 0, x: b.x, y: b.y });
    const fight = runDay(g).events.find((e) => e.t === 'fight');
    expect(fight && fight.t === 'fight' && fight.fight.winner).toBe(0);
    if (!fight || fight.t !== 'fight') return;
    expect(fight.fight.setup.seats[0]!.parts[0]!.cast).toBe(sp('fury'));
    expect(fight.fight.setup.seats[1]!.parts[0]!.cast).toBe(undefined);
    // Five for the spell, three back in the night.
    expect(a.mana).toBe(12 - 5 + 3);
    // Without the mana there is no spell; a spell forgotten is no longer ready.
    a.mana = 4;
    expect(castOf(a)).toBe(-1);
    a.mana = 9;
    expect(order(g, { t: 'forget', p: 0, hero: 0, spell: sp('fury') })).toBe('');
    expect([a.ready, castOf(a), a.spells]).toEqual([-1, -1, [sp('hawk')]]);
    expect(order(g, { t: 'forget', p: 0, hero: 0, spell: sp('fury') })).toBe('It does not know that');
  });
  it('a shrine teaches whoever comes to it and has room, and stays; a well makes a hero\'s mana whole', () => {
    const g = createRealm(7), h = g.heroes[0]!;
    g.sides[0]!.seen.fill(1);
    const shrine = g.sites.find((s) => s.name === 'the Wayside Shrine')!, well = g.sites.find((s) => s.name === 'the Greenwell')!;
    expect(shrine.guards).toEqual([]);
    h.x = shrine.x + 1;
    h.y = shrine.y;
    order(g, { t: 'go', p: 0, hero: 0, x: shrine.x, y: shrine.y });
    expect(runDay(g).events.find((e) => e.t === 'shrine')).toMatchObject({ hero: 0, site: shrine.id, spell: shrine.spell, learnt: true });
    expect(h.spells).toEqual([shrine.spell]);
    expect([shrine.gone, h.x, h.y]).toEqual([false, shrine.x, shrine.y]);
    // A head full of other spells has no room: it learns the shrine's when it has put one of them out of mind.
    h.spells = SPELLS.map((_, i) => i).filter((i) => i !== shrine.spell).slice(0, 4);
    h.x = shrine.x + 1;
    order(g, { t: 'go', p: 0, hero: 0, x: shrine.x, y: shrine.y });
    expect(runDay(g).events.find((e) => e.t === 'shrine')).toMatchObject({ learnt: false });
    expect(order(g, { t: 'learn', p: 0, hero: 0, spell: shrine.spell })).toBe('It has no room for another spell');
    expect(order(g, { t: 'forget', p: 0, hero: 0, spell: h.spells[0]! })).toBe('');
    expect(order(g, { t: 'learn', p: 0, hero: 0, spell: shrine.spell })).toBe('');
    expect(h.spells.length).toBe(4);
    // The well.
    h.mana = 1;
    h.x = well.x + 1;
    h.y = well.y;
    order(g, { t: 'go', p: 0, hero: 0, x: well.x, y: well.y });
    expect(runDay(g).events.some((e) => e.t === 'well' && e.hero === 0)).toBe(true);
    expect(h.mana).toBe(manaOf(h));
    expect(well.gone).toBe(false);
  });
});

describe('fights and the rival', () => {
  it('stages a fight the same way twice: what the screen replays is what the rules fought', () => {
    const g = createRealm(7);
    g.sides[0]!.seen.fill(1);
    const den = g.sites.find((s) => s.kind === ST.Den && s.tier === 1 && s.turn === 0)!;
    order(g, { t: 'go', p: 0, hero: 0, x: den.x, y: den.y });
    let fight;
    for (let d = 0; d < 8 && !fight; d++) fight = runDay(g).events.find((e) => e.t === 'fight');
    expect(fight && fight.t === 'fight').toBe(true);
    if (!fight || fight.t !== 'fight') return;
    const f = fight.fight, again = stage(f.setup);
    while (!ended(again, f.setup)) step(again);
    expect(again.tick).toBe(f.ticks);
    for (const k of [0, 1]) {
      const left = survivors(again, k).reduce((s, st) => s + st.n, 0);
      expect(left).toBe(f.after[k]!.reduce((s, st) => s + st.n, 0) - (f.winner === k ? f.mended.reduce((s, st) => s + st.n, 0) : 0));
    }
  });
  it('a fight is the same fight whatever its seed: a battle has no dice, so a fight fought once need not be fought again', () => {
    const g = createRealm(7);
    g.sides[0]!.seen.fill(1);
    const den = g.sites.find((s) => s.kind === ST.Den && s.tier === 1 && s.turn === 0)!;
    order(g, { t: 'go', p: 0, hero: 0, x: den.x, y: den.y });
    let fight;
    for (let d = 0; d < 8 && !fight; d++) fight = runDay(g).events.find((e) => e.t === 'fight');
    if (!fight || fight.t !== 'fight') throw new Error('no fight');
    const setup = fight.fight.setup;
    // Staged with other seeds and stepped by hand (asking `fought` would only be told what it remembers).
    const ends = [setup.seed, 1, 987654321].map((seed) => {
      const b = stage({ ...setup, seed });
      while (!ended(b, setup)) step(b);
      return [b.tick, ended(b, setup)!.winner, survivors(b, 0), survivors(b, 1)];
    });
    expect(ends[1]).toEqual(ends[0]);
    expect(ends[2]).toEqual(ends[0]);
    // And what it remembers is its own to hand out: changing an answer does not change the next one.
    const a = fought(setup);
    a.after[0].length = 0;
    a.parts[0].length = 0;
    expect(fought({ ...setup, seed: 5 }).after[0].length).toBeGreaterThan(0);
    expect(fought(setup).ticks).toBe(ends[0]![0]);
  });
  it('wild things grow more slowly after the sixth week, and never by less than three in the hundred', () => {
    expect([2, 3, 7, 8, 9, 12, 14, 20, 28, 40].map(guardGrowthAt)).toEqual([12, 12, 12, 10, 9, 7, 6, 4, 3, 3]);
    const g = createRealm(3);
    const den = g.sites.find((s) => s.kind === ST.Den && s.tier === 2)!, at = (): number => den.guards[0]!.n;
    let n = at();
    for (let week = 2; week <= 12; week++) {
      while ((g.day - 1) / REALM.week + 1 < week) runDay(g);
      n += Math.max(1, Math.trunc((n * guardGrowthAt(week)) / 100));
      expect(at(), `week ${week}`).toBe(n);
    }
  });
  it('the great ones among wild things grow by their share and no faster: one old Dragon is not two a week later', () => {
    const grown = (kind: number, n: number, weeks: number): number => {
      const band: Stack[] = [{ kind: kind as never, n }];
      for (let w = 2; w <= weeks; w++) growGuards(band, w);
      return band[0]!.n;
    };
    // A Goblin's band gains one at the least every week; a Dragon, worth forty of them, gains one when its share has come to one.
    expect(grown(K.Goblin, 1, 2)).toBe(2);
    expect(grown(K.Goblin, 8, 2)).toBe(9);
    expect([2, 7, 10, 11, 20].map((w) => grown(K.Wyrm, 1, w))).toEqual([1, 1, 1, 2, 2]);
    // Two of them are three by the seventh week, not five; and whatever the number, by week twenty they are
    // no more than the share makes of it (4.24 times over) and not much less (whole ones only breed whole ones).
    expect([4, 7, 14, 20].map((w) => grown(K.Wyrm, 2, w))).toEqual([2, 3, 5, 7]);
    for (const n of [2, 3, 4, 5, 6, 8, 12, 20]) {
      const by = grown(K.Lich, n, 20);
      expect(by, `${n} Liches`).toBeGreaterThanOrEqual(Math.floor(n * 3.5));
      expect(by, `${n} Liches`).toBeLessThanOrEqual(Math.ceil(n * 4.24));
    }
    expect(grown(K.Goblin, 20, 20)).toBe(68);
    for (const [kind, great] of [[K.Goblin, false], [K.Ogre, false], [K.Spider, false], [K.Wraith, false], [K.Skeleton, false], [K.Troll, true], [K.HillGiant, true], [K.Wyvern, true], [K.Golem, true], [K.Wyrm, true], [K.Lich, true]] as const) {
      expect(def(kind).cost >= REALM.guardGreat, def(kind).name).toBe(great);
    }
    // What is left of a share is part of the realm: two realms that differ in it are not the same realm.
    const a = createRealm(7, country('L', 7)), b = createRealm(7, country('L', 7));
    expect(hashRealm(b)).toBe(hashRealm(a));
    b.sites.find((s) => s.guards.some((q) => q.kind === K.Troll))!.guards.find((q) => q.kind === K.Troll)!.rest = 24;
    expect(hashRealm(b)).not.toBe(hashRealm(a));
  });
  it('a hero that falls back keeps what it has left and is home the next morning', () => {
    const g = createRealm(7);
    g.sides[0]!.seen.fill(1);
    const bridge = g.sites.find((s) => s.kind === ST.Den && s.tier === 2)!;
    const h = g.heroes[0]!;
    h.x = 28;
    h.y = 19;
    order(g, { t: 'stance', p: 0, hero: 0, s: 1 });
    expect(forecast(g, h, bridge.x, bridge.y)!.verdict).toBe(3);
    order(g, { t: 'go', p: 0, hero: 0, x: bridge.x, y: bridge.y });
    const log = runDay(g);
    const fight = log.events.find((e) => e.t === 'fight');
    expect(fight && fight.t === 'fight' && fight.fight.fled).toBe(true);
    // Home at the next dawn, with whoever got away; the wild things are cut down but still hold the bridge.
    expect(h.down).toBe(0);
    expect({ x: h.x, y: h.y }).toEqual({ x: 8, y: 19 });
    expect(h.army.reduce((s, st) => s + st.n, 0)).toBeGreaterThan(0);
    expect(bridge.gone).toBe(false);
  });
  it('two heroes that reach for the same place on the same tick fight each other for it, and neither gets there first', () => {
    const g = createRealm(7);
    g.sides[0]!.seen.fill(1);
    g.sides[1]!.seen.fill(1);
    const bridge = g.sites.find((s) => s.kind === ST.Den && s.tier === 2)!;
    const [a, b] = g.heroes as [Hero, Hero];
    a.x = bridge.x - 2;
    b.x = bridge.x + 2;
    a.y = b.y = bridge.y;
    order(g, { t: 'go', p: 0, hero: a.id, x: bridge.x, y: bridge.y });
    order(g, { t: 'go', p: 1, hero: b.id, x: bridge.x, y: bridge.y });
    const fights = runDay(g).events.filter((e) => e.t === 'fight');
    // The first fight of the day is between the two of them, not between whichever the rules looked at first
    // and the wild things; and with armies alike, what befell one befell the other.
    expect(fights.length).toBeGreaterThan(0);
    const first = fights[0]!;
    expect(first.t === 'fight' && first.fight.setup.seats.map((s) => s.owner)).toEqual([0, 1]);
    expect(b.down > 0).toBe(a.down > 0);
    expect(b.army).toEqual(a.army);
    expect(bridge.gone).toBe(false);
  });
  it('two rivals that storm each other\'s towns on the same tick fight the same fight: neither loses its Smithy\'s work first', () => {
    const g = createRealm(7);
    g.sides[0]!.seen.fill(1);
    g.sides[1]!.seen.fill(1);
    const [a, b] = g.heroes as [Hero, Hero];
    for (const t of g.towns) {
      t.built[9] = 1;
      t.garrison = [{ kind: K.Swordsman, n: 10 }, { kind: K.Archer, n: 6 }];
    }
    const home = g.sites[townsOf(g, 0)[0]!.site]!, away = g.sites[townsOf(g, 1)[0]!.site]!;
    for (const h of [a, b]) h.army = [{ kind: K.Swordsman, n: 16 }, { kind: K.Archer, n: 10 }];
    a.x = away.x - 1;
    a.y = away.y;
    b.x = home.x + 1;
    b.y = home.y;
    order(g, { t: 'go', p: 0, hero: a.id, x: away.x, y: away.y });
    order(g, { t: 'go', p: 1, hero: b.id, x: home.x, y: home.y });
    const fights = runDay(g).events.flatMap((e) => (e.t === 'fight' ? [e.fight] : []));
    expect(fights.length).toBe(2);
    const [first, second] = fights as [typeof fights[0], typeof fights[0]];
    // One is the other turned round: as long, and with as many left to whoever won it.
    expect(second.ticks).toBe(first.ticks);
    expect(second.winner).toBe(1 - first.winner);
    expect(second.after[second.winner]).toEqual(first.after[first.winner]);
    expect(b.army).toEqual(a.army);
  });
  it('a town with nobody home is taken by walking in, and a side with no town has lost', () => {
    const g = createRealm(7);
    g.sides[0]!.seen.fill(1);
    for (const s of g.sites) if (s.kind === ST.Den) s.gone = true;
    const rival = g.heroes[1]!, town = g.sites.find((s) => s.kind === ST.Town && s.owner === 1)!;
    // The rival's hero is away; yours stands at its gate.
    rival.x = 50;
    rival.y = 30;
    g.heroes[0]!.x = town.x - 2;
    g.heroes[0]!.y = town.y;
    order(g, { t: 'go', p: 0, hero: 0, x: town.x, y: town.y });
    const log = runDay(g);
    expect(log.events.some((e) => e.t === 'town' && e.owner === 0)).toBe(true);
    expect(g.sides[1]!.out).toBe(true);
    expect(g.winner).toBe(0);
  });
  it('the rival plays by the rules, sees only what its side has seen, and the game goes somewhere', () => {
    const g = createRealm(21);
    for (let d = 0; d < 12; d++) {
      realmBot(g, 0, 1, 5);
      realmBot(g, 1, 0, 9);
      runDay(g);
    }
    // Both have flagged a mine, built in town and fought something by the end of the second week.
    for (const p of [0, 1]) {
      expect(income(g, p).gold, `side ${p}'s income`).toBeGreaterThan(300);
      expect(g.sides[p]!.stats.fights, `side ${p}'s fights`).toBeGreaterThan(0);
      expect(townsOf(g, p)[0]!.built.reduce((s, v) => s + v, 0)).toBeGreaterThan(2);
    }
    // What it can't see can't sway it: change the far side's army and treasury, out of its sight, and it
    // gives the same orders.
    const a = structuredClone(g), b = structuredClone(g);
    b.heroes[0]!.army = [{ kind: K.Dragon, n: 9 }];
    b.sides[0]!.gold += 9999;
    expect(a.sides[1]!.vis[b.heroes[0]!.y * a.map.w + b.heroes[0]!.x]).toBe(0);
    realmBot(a, 1, 1, 9);
    realmBot(b, 1, 1, 9);
    const said = (r: Realm) => JSON.stringify([r.heroes.filter((h) => h.owner === 1).map((h) => [h.gx, h.gy, h.army]), r.towns.map((t) => [t.built, t.pool, t.garrison]), r.sides[1]!.gold]);
    expect(said(b)).toBe(said(a));
  });
  it('a Normal rival looks to its own town: it meets a hero that threatens it if the fight looks good, and comes home if not', () => {
    const scene = (mine: number) => {
      const g = createRealm(7), you = g.heroes[0]!, it = g.heroes[1]!, home = g.sites[townsOf(g, 1)[0]!.site]!;
      // Your hero stands six tiles from Thornwall with a real army, in sight of the town; its own hero is off to the south.
      you.x = home.x - 6;
      you.y = home.y;
      you.army = [{ kind: K.Swordsman, n: 40 }];
      it.x = home.x - 7;
      it.y = home.y + 7;
      it.army = [{ kind: K.Swordsman, n: mine }];
      g.sides[1]!.seen.fill(1);
      reveal(g);
      expect(g.sides[1]!.vis[you.y * g.map.w + you.x]).toBe(1);
      return { g, you, it, home };
    };
    const goes = (g: Realm, level: number) => dawnOrders(g, 1, level, 0).filter((o) => o.t === 'go').map((o) => (o.t === 'go' ? [o.x, o.y] : []));
    // Outnumbered five to one, it makes for home.
    const weak = scene(8);
    expect(goes(weak.g, 1)).toEqual([[weak.home.x, weak.home.y]]);
    // With twice your numbers, it comes for your hero instead.
    const strong = scene(80);
    expect(goes(strong.g, 1)).toEqual([[strong.you.x, strong.you.y]]);
    // An Easy rival has other things on its mind: it does not go looking for your hero.
    expect(BOT_LEVELS.map((l) => l.guards)).toEqual([false, true]);
    expect(goes(strong.g, 0)).not.toEqual([[strong.you.x, strong.you.y]]);
    // And home, with the danger still in sight, it stays.
    weak.it.x = weak.home.x;
    weak.it.y = weak.home.y;
    reveal(weak.g);
    for (const o of dawnOrders(weak.g, 1, 1, 0)) order(weak.g, o);
    expect([weak.it.gx, weak.it.x, weak.it.y]).toEqual([-1, weak.home.x, weak.home.y]);
  });
  it('a side remembers the heroes it has seen: where, when and what they led; and forgets one it saw fall', () => {
    const g = createRealm(7), you = g.heroes[0]!, it = g.heroes[1]!, home = g.sites[townsOf(g, 1)[0]!.site]!;
    expect(g.sides.map((s) => s.met)).toEqual([[], []]);
    // Your hero in sight of Thornwall: the rival has seen it, and what it leads.
    you.x = home.x - 6;
    you.y = home.y;
    you.army = [{ kind: K.Swordsman, n: 40 }];
    reveal(g);
    expect(g.sides[1]!.met).toEqual([{ hero: you.id, x: you.x, y: you.y, day: 1, worth: 40 * def(K.Swordsman).cost }]);
    // Gone from sight, it is remembered as it was; and what a side remembers is not part of the rules' checksum.
    const seenAt = [you.x, you.y];
    you.x = 8;
    you.y = 19;
    you.army = [{ kind: K.Swordsman, n: 8 }, { kind: K.Archer, n: 5 }];
    g.day = 4;
    reveal(g);
    expect(g.sides[1]!.met.map((m) => [m.x, m.y, m.day, m.worth])).toEqual([[...seenAt, 1, 40 * def(K.Swordsman).cost]]);
    g.day = 1;
    const bare = cloneRealm(g);
    for (const side of bare.sides) side.met = [];
    expect(hashRealm(bare)).toBe(hashRealm(g));
    // A realm put down and picked up remembers; one kept by a build from before this has met nobody.
    const kept = JSON.parse(JSON.stringify({ v: 1, commit: '', level: 1, whim: 0, cam: { x: 0, y: 0, zoom: 1 }, sel: 0, realm: { ...g, map: g.map.id, sides: g.sides.map((s) => ({ ...s, seen: '', vis: '' })) } }));
    expect(wake(kept)!.sides[1]!.met).toEqual(g.sides[1]!.met);
    for (const side of kept.realm.sides) delete side.met;
    expect(wake(kept)!.sides.map((s) => s.met)).toEqual([[], []]);
    // Seen again, the memory is of now; and when it falls where the rival can see, the rival knows it is gone.
    const g2 = createRealm(7), mine = g2.heroes[1]!, yours = g2.heroes[0]!, t = g2.sites[townsOf(g2, 1)[0]!.site]!;
    yours.x = t.x - 3;
    yours.y = t.y;
    yours.army = [{ kind: K.Swordsman, n: 2 }];
    mine.army = [{ kind: K.Swordsman, n: 60 }];
    g2.sides[0]!.seen.fill(1);
    g2.sides[1]!.seen.fill(1);
    reveal(g2);
    expect(g2.sides[1]!.met.length).toBe(1);
    order(g2, { t: 'go', p: 1, hero: mine.id, x: yours.x, y: yours.y });
    runDay(g2);
    expect(yours.down).toBeGreaterThan(0);
    expect(g2.sides[1]!.met).toEqual([]);
  });
  it('a Normal rival in a country keeps a leash by the hosts it remembers: home before one that has come out could be there', () => {
    const scene = () => {
      const g = createRealm(7, country('L', 7)), it = g.heroes[1]!, you = g.heroes[0]!, home = g.sites[townsOf(g, 1)[0]!.site]!;
      g.sides[1]!.seen.fill(1);
      g.day = 30;
      // Its leader is out at a mine of its home country, with a fair army; nobody is in sight.
      const mine = g.sites.find((s) => s.kind === ST.Gold && g.map.region[s.y * g.map.w + s.x] === 2 && s.guards.length === 0)!;
      it.x = mine.x;
      it.y = mine.y;
      it.army = [{ kind: K.Swordsman, n: 30 }];
      mine.owner = 1;
      reveal(g);
      return { g, it, you, home };
    };
    const goes = (g: Realm) => dawnOrders(g, 1, 1, 0).filter((o) => o.t === 'go').map((o) => (o.t === 'go' ? [o.x, o.y] : []));
    // With nothing to remember it goes about its business, which is not at home.
    const free = scene();
    expect(goes(free.g)).not.toEqual([[free.home.x, free.home.y]]);
    // A host far stronger than its garrison, seen yesterday ten tiles from its town: home, today.
    const near = scene();
    near.g.sides[1]!.met.push({ hero: near.you.id, x: near.home.x - 10, y: near.home.y, day: 29, worth: 20000 });
    expect(goes(near.g)).toEqual([[near.home.x, near.home.y]]);
    // The same host seen at its own end of the country has not come out: no leash.
    const far = scene();
    far.g.sides[1]!.met.push({ hero: far.you.id, x: far.g.map.w - 1 - far.home.x + 4, y: far.g.map.h - 1 - far.home.y, day: 29, worth: 20000 });
    expect(goes(far.g)).toEqual(goes(free.g));
    // One its garrison and walls would turn away is no matter either; nor one long overdue, which went elsewhere.
    const small = scene();
    small.g.sides[1]!.met.push({ hero: small.you.id, x: small.home.x - 10, y: small.home.y, day: 29, worth: 5 });
    expect(goes(small.g)).toEqual(goes(free.g));
    const stale = scene();
    stale.g.sides[1]!.met.push({ hero: stale.you.id, x: stale.home.x - 10, y: stale.home.y, day: 8, worth: 20000 });
    expect(goes(stale.g)).toEqual(goes(free.g));
    // An Easy rival keeps no such watch, and on Greywater Vale nobody does (its games are as they were).
    expect(dawnOrders(near.g, 1, 0, 0).filter((o) => o.t === 'go').map((o) => (o.t === 'go' ? [o.x, o.y] : []))).not.toEqual([[near.home.x, near.home.y]]);
  });
  it('bands: out of a lair to the crossroads, a mine marked and three days later taken back, unless it is watched or the band broken', () => {
    const scene = () => {
      const g = createRealm(7, country('L', 7)), w = g.map.w, reg = (s: { x: number; y: number }) => g.map.region[s.y * w + s.x]!;
      const lair = g.sites.find((s) => s.kind === ST.Lair)!, camp = lairOf(g, lair)!;
      const mine = g.sites.find((s) => (s.kind === ST.Gold || s.kind === ST.Crystal) && reg(s) === reg(lair))!;
      // Both heroes are kept out of the way; nobody gives an order.
      const days = (n: number): DayEvent[] => {
        const all: DayEvent[] = [];
        for (let i = 0; i < n; i++) all.push(...runDay(g).events);
        return all;
      };
      return { g, lair, camp, mine, days, me: g.heroes[0]! };
    };
    // A crossroads is nothing at all until the third week begins; then a band sits there, as its row has grown by then.
    const a = scene();
    expect([a.camp.gone, a.camp.guards.length, a.lair.at]).toEqual([true, 0, REALM.bandFirst]);
    expect(lairOf(a.g, a.camp)).toBe(a.lair);
    expect(a.days(13).filter((e) => e.t === 'band')).toEqual([]);
    const out = a.days(1).filter((e) => e.t === 'band');
    expect(a.g.day).toBe(15);
    expect(out.length).toBe(a.g.sites.filter((s) => s.kind === ST.Lair).length);
    const row = GUARDS[bandOf(a.g.map.sites[a.lair.id]!.guard)]!, by = grownBy(3);
    expect(by).toBe(125);
    expect([a.camp.gone, a.camp.at]).toEqual([false, -1]);
    expect(a.camp.guards).toEqual(row.map((st) => ({ kind: st.kind, n: Math.trunc((st.n * by) / 100) })));
    // With no flag in its country it sits, and goes on sitting.
    expect(a.days(6).filter((e) => e.t === 'marked' || e.t === 'retaken')).toEqual([]);
    // A flag goes up over a mine and nobody stays by it: marked that night, and three nights later taken back.
    a.mine.owner = 0;
    a.mine.guards = [];
    expect(bandsMark(a.g, a.camp)).toBe(a.mine);
    const marked = a.days(1).filter((e) => e.t === 'marked');
    expect(marked).toEqual([{ t: 'marked', tick: REALM.dayTicks, site: a.mine.id, camp: a.camp.id }]);
    const since = a.g.day, band = a.camp.guards.map((st) => ({ ...st }));
    expect(a.days(REALM.bandWaits - 1).filter((e) => e.t === 'retaken')).toEqual([]);
    expect(a.mine.owner).toBe(0);
    const took = a.days(1).find((e) => e.t === 'retaken')!;
    expect(a.g.day).toBe(since + REALM.bandWaits);
    expect(took).toMatchObject({ site: a.mine.id, camp: a.camp.id, was: 0 });
    expect([a.mine.owner, a.camp.gone, a.camp.guards, a.lair.at]).toEqual([-1, true, [], a.g.day + REALM.bandEvery]);
    // (The band holds the mine now, grown by a week if one turned while it waited.)
    expect(a.mine.guards.map((st) => st.kind)).toEqual(band.map((st) => st.kind));
    expect(a.mine.guards.every((st, i) => st.n >= band[i]!.n)).toBe(true);
    // And the lair sends another when its time has come.
    expect(a.days(REALM.bandEvery - 1).filter((e) => e.t === 'band' && e.lair === a.lair.id)).toEqual([]);
    expect(a.days(1).filter((e) => e.t === 'band' && e.lair === a.lair.id).length).toBe(1);

    // A hero standing by the mine keeps it: the band marks nothing while it is watched, and its count begins again after.
    const b = scene();
    b.days(14);
    b.mine.owner = 0;
    b.mine.guards = [];
    b.days(2);
    expect(b.camp.at).toBeGreaterThan(0);
    b.me.x = b.mine.x + REALM.bandWatch;
    b.me.y = b.mine.y;
    expect(bandsMark(b.g, b.camp)).toBeUndefined();
    expect(b.days(4).filter((e) => e.t === 'retaken')).toEqual([]);
    expect([b.mine.owner, b.camp.at]).toEqual([0, -1]);
    b.me.x = b.mine.x + REALM.bandWatch + 1;
    expect(b.days(1).filter((e) => e.t === 'marked').length).toBe(1);
    expect(b.days(REALM.bandWaits - 1).filter((e) => e.t === 'retaken')).toEqual([]);
    expect(b.days(1).filter((e) => e.t === 'retaken').length).toBe(1);

    // Breaking the band at the crossroads pays, and the lair sends the next in its time; clearing the lair ends them.
    const c = scene();
    c.days(14);
    const send = (to: { x: number; y: number }): DayEvent[] => {
      c.g.sides[0]!.seen.fill(1);
      c.me.army = [{ kind: K.Swordsman, n: 200 }, { kind: K.Archer, n: 100 }];
      c.me.x = to.x - 1;
      c.me.y = to.y;
      // (Beside it, on ground a hero can stand on.)
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, -1], [1, 1], [-1, 1], [1, -1]] as const) {
        const gr = c.g.map.ground[(to.y + dy) * c.g.map.w + to.x + dx];
        if (gr !== GR.Mountain && gr !== GR.Water && !c.g.sites.some((s) => !s.gone && s.x === to.x + dx && s.y === to.y + dy)) {
          c.me.x = to.x + dx;
          c.me.y = to.y + dy;
          break;
        }
      }
      reveal(c.g);
      expect(order(c.g, { t: 'go', p: 0, hero: c.me.id, x: to.x, y: to.y })).toBe('');
      return c.days(1);
    };
    const gold = c.g.sides[0]!.gold;
    const broke = send(c.camp).find((e) => e.t === 'clear')!;
    expect(broke).toMatchObject({ site: c.camp.id, gold: REALM.campGold[c.camp.tier], crystal: 0 });
    expect([c.camp.gone, c.lair.at]).toEqual([true, c.g.day - 1 + REALM.bandEvery]);
    expect(c.g.sides[0]!.gold).toBeGreaterThanOrEqual(gold + REALM.campGold[c.camp.tier]!);
    const cleared = send(c.lair).find((e) => e.t === 'clear')!;
    expect(cleared).toMatchObject({ site: c.lair.id, gold: REALM.lairGold[c.lair.tier], crystal: REALM.lairCrystal[c.lair.tier] });
    expect(c.lair.gone).toBe(true);
    c.me.x = c.g.sites[townsOf(c.g, 0)[0]!.site]!.x;
    c.me.y = c.g.sites[townsOf(c.g, 0)[0]!.site]!.y;
    expect(c.days(30).filter((e) => e.t === 'band' && e.lair === c.lair.id)).toEqual([]);
    expect(c.camp.gone).toBe(true);
    // Greywater Vale has no lairs, and nothing of this touches it.
    expect(createRealm(7).sites.some((s) => s.kind === ST.Lair || s.kind === ST.Camp || s.at !== undefined)).toBe(false);
  });
  it('towns that are nobody\'s stand in the deeps: a garrison that grows, and a town of its own people for whoever takes it', () => {
    for (const [key, pairs] of [['L', 2], ['H', 3]] as const) {
      const g = createRealm(7, country(key, 7)), w = g.map.w;
      const holds = g.sites.filter((s) => s.kind === ST.Town && s.owner < 0);
      expect(holds.length, key).toBe(pairs * 2);
      // Each pair of another people (all three in a huge country), each in the deeps, a town and its twin of the same.
      const whose = holds.map((s) => townOf(g, s.id)!.people);
      expect(new Set(whose).size, key).toBe(pairs);
      for (const s of holds) {
        expect(g.map.regions[g.map.region[s.y * w + s.x]!]!.ring).toBe(RING.Deeps);
        const twin = holds.find((q) => q.x === w - 1 - s.x && q.y === g.map.h - 1 - s.y)!;
        expect(townOf(g, twin.id)!.people).toBe(townOf(g, s.id)!.people);
        // A hall, its first three dwellings and walls; two weeks of those three creatures inside; nothing waiting.
        const t = townOf(g, s.id)!, P = people(t.people);
        expect(t.built.map((lvl, b) => (lvl > 0 ? b : -1)).filter((b) => b >= 0)).toEqual([TB.hall, TB.barracks, TB.range, TB.pikeyard, TB.walls]);
        expect(t.garrison).toEqual(P.creatures.slice(0, 3).map((c) => ({ kind: c.kind, n: c.growth * REALM.holdWeeks })));
        expect(t.pool.every((n) => n === 0)).toBe(true);
      }
      // The two rulers' own towns are the first two in the list, as they were.
      expect(g.towns.slice(0, 2).map((t) => g.sites[t.site]!.owner)).toEqual([0, 1]);
    }
    const g = createRealm(7, country('L', 7)), me = g.heroes[0]!;
    const hold = g.sites.find((s) => s.kind === ST.Town && s.owner < 0)!, t = townOf(g, hold.id)!, P = people(t.people);
    expect(t.people).not.toBe(g.sides[0]!.people);
    // A week on, the garrison has grown as wild things do, and still nothing waits to be recruited.
    const before = worthOf(t.garrison);
    for (let d = 0; d < 7; d++) runDay(g);
    expect(worthOf(t.garrison)).toBeGreaterThan(before);
    expect(t.pool.every((n) => n === 0)).toBe(true);
    // Taken, it is yours: the garrison is gone, it pays its hall's gold, and you are not out while you hold it.
    g.sides[0]!.seen.fill(1);
    me.army = [{ kind: K.Swordsman, n: 300 }, { kind: K.Archer, n: 150 }];
    for (const [dx, dy] of [[-3, 0], [3, 0], [0, 3], [0, -3]] as const) {
      const gr = g.map.ground[(hold.y + dy) * g.map.w + hold.x + dx];
      if (gr !== GR.Mountain && gr !== GR.Water && !g.sites.some((s) => !s.gone && s.x === hold.x + dx && s.y === hold.y + dy)) {
        me.x = hold.x + dx;
        me.y = hold.y + dy;
        break;
      }
    }
    reveal(g);
    const fc = forecast(g, me, hold.x, hold.y)!;
    expect([fc.what, fc.known, fc.towers]).toEqual(['town', true, 2]);
    const pay = income(g, 0).gold;
    expect(order(g, { t: 'go', p: 0, hero: me.id, x: hold.x, y: hold.y })).toBe('');
    const events = runDay(g).events;
    expect(events.find((e) => e.t === 'town')).toMatchObject({ site: hold.id, owner: 0, was: -1 });
    expect([hold.owner, t.garrison]).toEqual([0, []]);
    expect(income(g, 0).gold).toBeGreaterThan(pay);
    expect(townsOf(g, 0).map((q) => q.site)).toEqual([g.towns[0]!.site, hold.id]);
    // When the week turns its builders' creatures wait there, and a ruler of another people recruits them and builds.
    while ((g.day - 1) % REALM.week !== 0) runDay(g);
    expect(t.pool.slice(0, 3)).toEqual(P.creatures.slice(0, 3).map((c) => c.growth));
    me.x = hold.x;
    me.y = hold.y;
    g.sides[0]!.gold = 50000;
    g.sides[0]!.crystal = 50;
    expect(order(g, { t: 'recruit', p: 0, town: hold.id, slot: 2, n: 2, to: 1, hero: me.id })).toBe('');
    expect(me.army.find((st) => st.kind === P.creatures[2]!.kind)?.n).toBe(2);
    const b = P.buildings.findIndex((_, i) => (t.built[i] ?? 0) === 0 && buildBlock(g, t, i) === '');
    expect(b).toBeGreaterThanOrEqual(0);
    expect(order(g, { t: 'build', p: 0, town: hold.id, b })).toBe('');
    // Your first town falls: you are not out while you hold another.
    g.sites[g.towns[0]!.site]!.owner = 1;
    runDay(g);
    expect([g.sides[0]!.out, g.winner]).toEqual([false, -1]);
    // Greywater Vale has two towns, as it always had.
    expect(createRealm(7).towns.length).toBe(2);
  });
  it('dwellings in the marches: a few creatures wait for whoever pays, more come each week, and the place stays nobody\'s', () => {
    const g = createRealm(7, country('H', 7)), w = g.map.w, me = g.heroes[0]!;
    const all = g.sites.filter((s) => s.kind === ST.Dwelling);
    expect(all.length).toBeGreaterThanOrEqual(4);
    // Each in the marches, with its twin of the same kind, a week's creatures waiting, and wild things holding it.
    for (const s of all) {
      expect(g.map.regions[g.map.region[s.y * w + s.x]!]!.ring).toBe(RING.Marches);
      const twin = all.find((q) => q.x === w - 1 - s.x && q.y === g.map.h - 1 - s.y)!;
      expect([twin.tier, twin.pool]).toEqual([s.tier, s.pool]);
      expect(s.pool).toBe(DWELLINGS[s.tier]!.growth);
      expect(s.guards.length).toBeGreaterThan(0);
    }
    // A country has as many kinds as it has pairs of dwellings.
    expect(new Set(all.map((s) => s.tier)).size).toBe(all.length / 2);
    const s = all[0]!, d = DWELLINGS[s.tier]!;
    // Nobody hires while wild things hold it, or from anywhere but the place itself.
    me.x = s.x;
    me.y = s.y;
    expect(hiresAt(g, me)).toBeUndefined();
    expect(order(g, { t: 'enlist', p: 0, hero: me.id, n: 1 })).toBe('Nobody is for hire here');
    s.guards = [];
    expect(hiresAt(g, me)).toBe(s);
    g.sides[0]!.gold = d.gold * 2;
    expect(order(g, { t: 'enlist', p: 0, hero: me.id, n: d.growth + 1 })).toBe('Not that many wait here');
    expect(order(g, { t: 'enlist', p: 0, hero: me.id, n: 3 })).toBe('Not enough gold');
    expect(order(g, { t: 'enlist', p: 0, hero: me.id, n: 2 })).toBe('');
    expect([g.sides[0]!.gold, s.pool, me.army.find((st) => st.kind === d.kind)?.n]).toEqual([0, d.growth - 2, 2]);
    // The week's turn brings more, up to two weeks' worth and no further; and the place is nobody's still.
    while ((g.day - 1) % REALM.week !== 0 || g.day === 1) runDay(g);
    expect(s.pool).toBe(Math.min(d.growth * 2, d.growth - 2 + d.growth));
    for (let i = 0; i < 14; i++) runDay(g);
    expect(s.pool).toBe(dwellingHolds(d));
    expect(s.owner).toBe(-1);
    // A hero that walks onto one raises no flag over it.
    const other = all.find((q) => q !== s && q.x !== w - 1 - s.x)!;
    other.guards = [];
    g.sides[0]!.seen.fill(1);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]] as const) {
      const gr = g.map.ground[(other.y + dy) * w + other.x + dx];
      if (gr !== GR.Mountain && gr !== GR.Water && !g.sites.some((q) => !q.gone && q.x === other.x + dx && q.y === other.y + dy)) {
        me.x = other.x + dx;
        me.y = other.y + dy;
        break;
      }
    }
    reveal(g);
    expect(order(g, { t: 'go', p: 0, hero: me.id, x: other.x, y: other.y })).toBe('');
    const day = runDay(g).events;
    expect([me.x, me.y, other.owner, other.gone]).toEqual([other.x, other.y, -1, false]);
    expect(day.some((e) => e.t === 'flag')).toBe(false);
    expect(hiresAt(g, me)).toBe(other);
    // The three that have no dwelling in a Dwarven town, by their names here.
    expect([K.Runner, K.Flak, K.Gunship].map((k) => def(k).plural)).toEqual(['Boar Riders', 'Bolt Throwers', 'Gyrocopters']);
    expect(DWELLINGS.slice(0, 3).map((q) => q.kind)).toEqual([K.Runner, K.Flak, K.Gunship]);
    // Bolt Throwers shoot at nothing but what flies: Dragons never reach them, and Swordsmen walk through them.
    const fight = (a: [number, number], b: [number, number]) => {
      const seat = ([kind, n]: [number, number]): FightSeat => ({ owner: -1, hero: -1, people: 'knight', army: [{ kind: kind as never, n }], parts: [{ hero: -1, army: [{ kind: kind as never, n }] }], arms: 0, towers: 0, stance: 0 });
      return fought({ seed: 1, seats: [seat(a), seat(b)] });
    };
    const bolts = fight([K.Flak, 17], [K.Dragon, 3]);
    expect([bolts.winner, bolts.after[0]![0]!.n]).toEqual([0, 17]);
    expect(fight([K.Flak, 17], [K.Swordsman, 47]).winner).toBe(1);
    // Gyrocopters fly: nothing on foot touches them but what shoots.
    const gyros = fight([K.Gunship, 9], [K.Pikeman, 30]);
    expect([gyros.winner, gyros.after[0]![0]!.n]).toEqual([0, 9]);
    expect(fight([K.Gunship, 9], [K.Archer, 41]).winner).toBe(1);
    // Greywater Vale has no dwellings.
    expect(createRealm(7).sites.some((q) => q.kind === ST.Dwelling || q.pool !== undefined)).toBe(false);
  });
  it('two rivals of one mind, on a map that is the same from both ends, play mirror images of each other', () => {
    const g = createRealm(33);
    for (let d = 0; d < 10; d++) {
      for (const o of [...dawnOrders(g, 0, 1, 0), ...dawnOrders(g, 1, 1, 0)]) order(g, o);
      runDay(g);
      const [h0, h1] = g.heroes as [typeof g.heroes[0], typeof g.heroes[0]];
      expect({ x: h1.x, y: h1.y }, `day ${g.day}`).toEqual(twin(g, h0.x, h0.y));
      expect(h1.army).toEqual(h0.army);
      expect(g.sides[1]!.gold).toBe(g.sides[0]!.gold);
    }
  });
});

describe('the town tree (M8, gate 2, build 2)', () => {
  /** A realm whose first side wants for nothing, and its first town. */
  const rich = (f: 'knight' | 'dino' | 'green' = 'knight') => {
    const g = createRealm(7, undefined, [f, f === 'knight' ? 'dino' : 'knight']), side = g.sides[0]!, t = townsOf(g, 0)[0]!;
    Object.assign(side, { gold: 500000, timber: 5000, iron: 5000, crystal: 5000 });
    return { g, side, t };
  };
  /** Builds a place up to a level, a morning at a time, and says why not if it cannot. */
  const raise = (g: Realm, t: ReturnType<typeof townsOf>[number], b: number, lvl = 1): string => {
    while ((t.built[b] ?? 0) < lvl) {
      t.builtOn = -1;
      const why = order(g, { t: 'build', p: g.sites[t.site]!.owner, town: t.site, b });
      if (why) return why;
    }
    return '';
  };
  /** Why a place cannot be built, on a morning when nothing has been built yet. */
  const block = (g: Realm, t: ReturnType<typeof townsOf>[number], b: number): string => {
    t.builtOn = -1;
    return buildBlock(g, t, b);
  };
  /** The day's first fight, as it was reported. */
  const fightOf = (g: Realm) => {
    const e = runDay(g).events.find((q) => q.t === 'fight');
    if (!e || e.t !== 'fight') throw new Error('no fight');
    return e.fight;
  };

  it('every people has the same tree: nineteen places, the same needs, the same prices, and names of its own', () => {
    const names = new Set<string>();
    for (const f of PLAYABLE) {
      const B = people(f).buildings, C = people('knight').buildings;
      expect(B.length).toBe(19);
      // Twenty-seven levels on the list, of which a town can hold twenty-four: one of each pair.
      expect(B.reduce((n, b) => n + b.gold.length, 0)).toBe(27);
      B.forEach((b, i) => {
        expect([b.key === C[i]!.key || i < 7, b.gold, b.timber, b.iron, b.crystal, b.needs, b.needsAt, b.or, b.only, b.dwelling]).toEqual([true, C[i]!.gold, C[i]!.timber, C[i]!.iron, C[i]!.crystal, C[i]!.needs, C[i]!.needsAt, C[i]!.or, C[i]!.only, C[i]!.dwelling]);
        for (const r of ['timber', 'iron', 'crystal'] as const) expect(b[r].length).toBe(b.gold.length);
        if (i > TB.market) names.add(`${f}:${b.name}`);
      });
      // The pairs shut each other out, both ways.
      for (const [a, b] of EITHER) expect([B[a]!.or, B[b]!.or]).toEqual([b, a]);
      // Three levels of walls, each with a name; the hall's fourth is for one town.
      expect([B[TB.walls]!.levels!.length, B[TB.walls]!.gold.length, B[TB.hall]!.gold.length, B[TB.hall]!.only]).toEqual([3, 3, 4, 4]);
      // The top of the tree is where crystal goes.
      expect(B[TB.hall]!.crystal[3]! + B[TB.walls]!.crystal[2]!).toBeGreaterThan(30);
    }
    expect(names.size).toBe(3 * 7);
    expect(HALL_PAY.length).toBe(5);
    expect(levelName(people('knight').buildings[TB.walls]!, 3)).toBe('Citadel');
    expect(levelName(people('green').buildings[TB.walls]!, 1)).toBe('Earthwork');
    expect(levelName(people('dino').buildings[TB.hall]!, 4)).toBe('Sun Stone');
  });

  it('a level needs what the tree says: the hall its tavern, then its market, then its citadel', () => {
    for (const f of PLAYABLE) {
      const { g, t } = rich(f), B = people(f).buildings;
      expect(block(g, t, TB.hall)).toBe(`Needs the ${B[TB.tavern]!.name}`);
      expect(block(g, t, TB.market)).toBe(`Needs the ${B[TB.hall]!.name} II`);
      expect(raise(g, t, TB.tavern)).toBe('');
      expect(raise(g, t, TB.hall, 2)).toBe('');
      expect(block(g, t, TB.hall)).toBe(`Needs the ${B[TB.market]!.name}`);
      expect(block(g, t, TB.store)).toBe(`Needs the ${B[TB.market]!.name}`);
      expect(raise(g, t, TB.market)).toBe('');
      expect(raise(g, t, TB.hall, 3)).toBe('');
      expect(raise(g, t, TB.store)).toBe('');
      // The greatest creature waits for the hall's third level and for the fourth dwelling.
      expect(needsOf(B[TB.lair]!, 0)).toEqual([[TB.stable, 1], [TB.hall, 3]]);
      // The fourth level waits for the third level of walls, by its own name.
      expect(block(g, t, TB.hall)).toBe(`Needs the ${B[TB.walls]!.levels![2]}`);
      expect(raise(g, t, TB.walls, 3)).toBe('');
      expect(raise(g, t, TB.hall, 4)).toBe('');
      expect(block(g, t, TB.hall)).toBe('Built');
      expect(hallPay(t)).toBe(1300);
    }
  });

  it('one of two: a town that takes one of a pair can never have the other, and the choice is each town\'s own', () => {
    const { g, t } = rich();
    expect(raise(g, t, TB.tavern)).toBe('');
    expect(raise(g, t, TB.chapel)).toBe('');
    expect(block(g, t, TB.drill)).toBe('The town has its Chapel');
    expect(order(g, { t: 'build', p: 0, town: t.site, b: TB.drill })).toBe('The town has its Chapel');
    expect(t.built[TB.drill] ?? 0).toBe(0);
    // Another town of the same ruler is built as it pleases.
    const other = townsOf(g, 1)[0]!;
    g.sites[other.site]!.owner = 0;
    expect(raise(g, other, TB.tavern)).toBe('');
    expect(raise(g, other, TB.drill)).toBe('');
    expect(block(g, other, TB.chapel)).toBe(`The town has its ${people(other.people).buildings[TB.drill]!.name}`);
  });

  it('only one of a ruler\'s towns may be built up to the hall\'s fourth level', () => {
    const { g, t } = rich(), other = townsOf(g, 1)[0]!;
    g.sites[other.site]!.owner = 0;
    for (const q of [t, other]) {
      for (const [b, lvl] of [[TB.tavern, 1], [TB.hall, 2], [TB.market, 1], [TB.hall, 3], [TB.walls, 3]] as const) expect(raise(g, q, b, lvl)).toBe('');
      q.builtOn = -1;
    }
    expect(block(g, other, TB.hall)).toBe('');
    expect(raise(g, t, TB.hall, 4)).toBe('');
    expect(block(g, other, TB.hall)).toBe('Only one of your towns may have it');
    // A town taken with its fourth level standing keeps it.
    other.built[TB.hall] = 4;
    expect(income(g, 0).gold).toBeGreaterThanOrEqual(2600);
  });

  it('a storehouse brings timber and iron, a mint a fifth more gold from its hall', () => {
    const { g, t } = rich(), before = income(g, 0);
    for (const [b, lvl] of [[TB.tavern, 1], [TB.hall, 2], [TB.market, 1], [TB.store, 1]] as const) expect(raise(g, t, b, lvl)).toBe('');
    const stored = income(g, 0);
    expect([stored.timber - before.timber, stored.iron - before.iron, stored.gold - before.gold]).toEqual([1, 1, 300]);
    expect(raise(g, t, TB.mint)).toBe('');
    expect(hallPay(t)).toBe(720);
    expect(income(g, 0).gold - stored.gold).toBe(120);
  });

  it('a muster field grows half again of a town\'s first three creatures, from the week it is built', () => {
    for (const f of PLAYABLE) {
      const { g, t } = rich(f), C = people(f).creatures;
      for (const [b, lvl] of [[TB.tavern, 1], [TB.hall, 2], [TB.range, 1], [TB.pikeyard, 1], [TB.smithy, 1], [TB.stable, 1]] as const) expect(raise(g, t, b, lvl)).toBe('');
      expect([0, 1, 2, 3].map((slot) => growthIn(t, slot))).toEqual([0, 1, 2, 3].map((slot) => C[slot]!.growth));
      expect(raise(g, t, TB.muster)).toBe('');
      expect([0, 1, 2, 3].map((slot) => growthIn(t, slot))).toEqual([Math.trunc(C[0]!.growth * 1.5), Math.trunc(C[1]!.growth * 1.5), Math.trunc(C[2]!.growth * 1.5), C[3]!.growth]);
      const was = [...t.pool];
      while (g.day % 7 !== 1 || g.day === 1) runDay(g);
      expect([0, 1, 2, 3].map((slot) => t.pool[slot]! - was[slot]!)).toEqual([0, 1, 2, 3].map((slot) => growthIn(t, slot)));
    }
  });

  it('an order or a guild: its creature costs less in that town, and every one of its ruler\'s hits harder', () => {
    for (const f of PLAYABLE) for (const b of [TB.order, TB.guild]) {
      const { g, side, t } = rich(f), slot = HONES[b]!, c = people(f).creatures[slot]!;
      for (const [q, lvl] of [[TB.range, 1], [TB.smithy, 1], [TB.stable, 1]] as const) expect(raise(g, t, q, lvl)).toBe('');
      expect([creatureIn(t, slot)!.gold, honedOf(g, 0)]).toEqual([c.gold, []]);
      expect(raise(g, t, b)).toBe('');
      expect(creatureIn(t, slot)!.gold).toBe(Math.trunc((c.gold * 85) / 100));
      expect([honedBy(t), honedOf(g, 0), honedOf(g, 1)]).toEqual([[c.kind], [c.kind], []]);
      // It is the town's price that is paid.
      const gold = side.gold;
      expect(order(g, { t: 'recruit', p: 0, town: t.site, slot, n: 1, to: 0 })).toBe('');
      expect(gold - side.gold).toBe(Math.trunc((c.gold * 85) / 100));
      // And a hero of that side takes honed arms into the field, wherever it fights.
      const h = g.heroes[0]!;
      h.army = [{ kind: c.kind, n: 60 }];
      g.sides[0]!.seen.fill(1);
      const den = g.sites.find((s) => s.kind === ST.Den)!;
      den.guards = [{ kind: K.Goblin, n: 6 }];
      Object.assign(h, { x: den.x - 1, y: den.y });
      order(g, { t: 'go', p: 0, hero: 0, x: den.x, y: den.y });
      expect(fightOf(g).setup.seats.find((st) => st.owner === 0)!.honed).toEqual([c.kind]);
    }
  });

  it('honed arms count on the battlefield: the same fight is won by more, and fairly to both ends', () => {
    const seat = (owner: number, honed?: number[]): FightSeat => ({ owner, hero: -1, people: 'knight', army: [{ kind: K.Knight, n: 12 }], parts: [{ hero: -1, army: [{ kind: K.Knight, n: 12 }] }], arms: 0, towers: 0, stance: 0, ...(honed ? { honed } : {}) });
    const even = fought({ seed: 5, seats: [seat(0), seat(1)] });
    const mine = fought({ seed: 5, seats: [seat(0, [K.Knight]), seat(1)] }), theirs = fought({ seed: 5, seats: [seat(0), seat(1, [K.Knight])] });
    expect(even.winner).toBeLessThan(0);
    expect([mine.winner, theirs.winner]).toEqual([0, 1]);
    // The same fight with the seats swapped: to the tick and the last rider.
    expect([mine.ticks, mine.after[0]]).toEqual([theirs.ticks, theirs.after[1]]);
    // Honing another kind does nothing for these.
    expect(fought({ seed: 5, seats: [seat(0, [K.Archer]), seat(1)] })).toEqual(even);
  });

  it('a citadel has six towers, and a watch that comes in as a week begins, up to three weeks\' worth', () => {
    const { g, t } = rich(), C = people('knight').creatures;
    for (const [b, lvl] of [[TB.range, 1], [TB.walls, 2]] as const) expect(raise(g, t, b, lvl)).toBe('');
    t.garrison = [];
    const weekOn = () => { do runDay(g); while (g.day % 7 !== 1); };
    weekOn();
    expect(t.garrison).toEqual([]);
    expect(raise(g, t, TB.walls, 3)).toBe('');
    weekOn();
    // Half a week's growth of each of its first three whose dwelling stands: it has no Pike Yard.
    expect(t.garrison).toEqual([{ kind: K.Swordsman, n: C[0]!.growth / 2 }, { kind: K.Archer, n: C[1]!.growth / 2 }]);
    for (let w = 0; w < 9; w++) weekOn();
    const sw = t.garrison.find((st) => st.kind === K.Swordsman)!.n;
    expect(sw).toBeGreaterThanOrEqual(C[0]!.growth * 3);
    expect(sw).toBeLessThan(C[0]!.growth * 3 + C[0]!.growth / 2);
    // Its walls: two towers a level stand with whoever defends it.
    const foe = g.heroes.find((h) => h.owner === 1)!, s = g.sites[t.site]!;
    g.sides[1]!.seen.fill(1);
    Object.assign(foe, { x: s.x + 1, y: s.y });
    order(g, { t: 'go', p: 1, hero: foe.id, x: s.x, y: s.y });
    const f = fightOf(g);
    expect(f.setup.seats.find((st) => st.owner === 0)!.towers).toBe(6);
    expect(stage(f.setup).ents.filter((e) => def(e.kind).building).length).toBe(6);
  });

  it('a chapel: after a fight won within eight tiles of it, a tenth of the fallen get up, and not further off', () => {
    const fight = (dx: number, chapel: boolean) => {
      const { g, t } = rich(), h = g.heroes[0]!, s = g.sites[t.site]!;
      if (chapel) for (const [b, lvl] of [[TB.tavern, 1], [TB.chapel, 1]] as const) expect(raise(g, t, b, lvl)).toBe('');
      g.sides[0]!.seen.fill(1);
      h.army = [{ kind: K.Swordsman, n: 40 }];
      // Wild things on open ground so many tiles east of the town, and the hero beside them.
      const den = g.sites.find((q) => q.kind === ST.Den)!;
      let x = s.x + dx;
      while (!passable(g.map.ground[s.y * g.map.w + x]!) || !passable(g.map.ground[s.y * g.map.w + x - 1]!) || g.sites.some((q) => q !== den && !q.gone && q.y === s.y && (q.x === x || q.x === x - 1))) x++;
      Object.assign(den, { x, y: s.y, guards: [{ kind: K.Ogre, n: 3 }] });
      Object.assign(h, { x: x - 1, y: s.y });
      expect(chapelNear(g, 0, h.x, h.y)).toBe(chapel && h.x - s.x <= REALM.chapelReach);
      order(g, { t: 'go', p: 0, hero: 0, x, y: s.y });
      const f = fightOf(g), fell = 40 - ((f.after[0]![0]?.n ?? 0) - (f.mended[0]?.n ?? 0));
      return { near: h.x - s.x <= REALM.chapelReach, winner: f.winner, fell, mended: f.mended[0]?.n ?? 0 };
    };
    const near = fight(3, true), far = fight(12, true), none = fight(3, false);
    expect([near.winner, far.winner, none.winner]).toEqual([0, 0, 0]);
    expect(near.fell).toBeGreaterThanOrEqual(10);
    expect([near.near, near.mended]).toEqual([true, Math.trunc(near.fell / 10)]);
    expect([far.near, far.mended, none.mended]).toEqual([false, 0, 0]);
  });

  it('a training ground: a hero hired there begins at level 3, with two skills to pick', () => {
    const { g, t } = rich();
    for (const [b, lvl] of [[TB.tavern, 1], [TB.drill, 1]] as const) expect(raise(g, t, b, lvl)).toBe('');
    expect(order(g, { t: 'hire', p: 0, town: t.site, who: 1 })).toBe('');
    const h = heroesOf(g, 0)[1]!;
    expect([h.lvl, picksWaiting(h)]).toEqual([3, 2]);
    // One hired where there is none begins as heroes always did.
    const plain = rich();
    expect(raise(plain.g, plain.t, TB.tavern)).toBe('');
    expect(order(plain.g, { t: 'hire', p: 0, town: plain.t.site, who: 1 })).toBe('');
    expect(heroesOf(plain.g, 0)[1]!.lvl).toBe(1);
  });

  it('the rival builds up the tree, and never waits for what a town can never have', () => {
    const { g, t } = rich();
    // A town taken from somebody who built it the other way: it has a Mint where the rival would muster.
    for (const [b, lvl] of [[TB.range, 1], [TB.tavern, 1], [TB.hall, 2], [TB.smithy, 3], [TB.stable, 1], [TB.pikeyard, 1], [TB.walls, 2], [TB.tower, 2], [TB.market, 1], [TB.hall, 3], [TB.workshop, 1], [TB.lair, 1], [TB.store, 1], [TB.mint, 1]] as const) expect(raise(g, t, b, lvl)).toBe('');
    t.builtOn = -1;
    const build = dawnOrders(g, 0, 1, 0).find((o) => o.t === 'build');
    expect(build && build.t === 'build' && build.b).toBe(TB.order);
    // And a whole game's worth of mornings later its town has everything a town can have.
    const far = rich();
    for (let d = 0; d < 40; d++) {
      Object.assign(far.side, { gold: 500000, timber: 5000, iron: 5000, crystal: 5000 });
      for (const o of dawnOrders(far.g, 0, 1, 0)) if (o.t === 'build') order(far.g, o);
      far.g.day++;
    }
    const B = people('knight').buildings;
    expect(B.every((b, i) => (far.t.built[i] ?? 0) >= b.gold.length || (b.or !== undefined && (far.t.built[b.or] ?? 0) > 0))).toBe(true);
    expect(far.t.built.reduce((n, v) => n + (v ?? 0), 0)).toBe(24);
  });

  it('a town kept by an older build has no level for the new places, and can build them', () => {
    const { g, t } = rich();
    t.built.length = 11;
    expect([hallPay(t), growthIn(t, 0), honedBy(t), creatureIn(t, 1)!.gold]).toEqual([300, 8, [], 80]);
    for (const [b, lvl] of [[TB.tavern, 1], [TB.hall, 2], [TB.market, 1], [TB.store, 1], [TB.mint, 1]] as const) expect(raise(g, t, b, lvl)).toBe('');
    const kept = JSON.parse(JSON.stringify(t.built)) as (number | null)[];
    expect([kept[TB.store], kept[TB.mint], kept[TB.muster] ?? 0]).toEqual([1, 1, 0]);
    expect(income(g, 0).timber).toBeGreaterThanOrEqual(1);
  });
});

describe("Kyle's notes of Dec 21: getting about, going after a rival, levels, and the way home", () => {
  const sp = (key: string) => SPELLS.findIndex((q) => q.key === key);
  it('a road is twice as fast as a meadow, and everyone sees nearly twice as far', () => {
    expect([STEP[GR.Road]! * 2, STEP[GR.Bridge]! * 2]).toEqual([STEP[GR.Open], STEP[GR.Open]]);
    expect(Math.floor(REALM.mp / STEP[GR.Road]!)).toBe(20);
    const g = createRealm(7), h = g.heroes[0]!, t = g.sites[townsOf(g, 0)[0]!.site]!;
    expect(sightOf(h)).toBe(9);
    expect([REALM.townSight, REALM.mineSight, REALM.lookoutSight]).toEqual([12, 5, 18]);
    // The town sees twelve tiles each way on its first morning, and no further.
    const seen = (x: number, y: number) => g.sides[0]!.seen[y * g.map.w + x];
    expect([seen(t.x + 12, t.y), seen(t.x + 13, t.y)]).toEqual([1, 0]);
  });

  it('a road into the fog is the road that is really there: the lie of the land is known, and what stands on it is not', () => {
    const map = country('L', 7), g = createRealm(7, map), h = g.heroes[0]!, w = map.w;
    // A way out of the home region that nobody has seen: by its den's place.
    const way = map.ways.find((v) => v.a === 1 || v.b === 1)!, den = g.sites[way.site]!;
    expect(g.sides[0]!.seen[den.y * w + den.x]).toBe(0);
    const road = findPath(g, 0, h.x, h.y, den.x, den.y)!, truth = findPath(g, -1, h.x, h.y, den.x, den.y)!;
    expect(road.length).toBeGreaterThan(12);
    // Step for step what a side that has seen all of it would walk, and never over mountain or water.
    expect(road.map((s) => [s.x, s.y])).toEqual(truth.map((s) => [s.x, s.y]));
    for (const s of road) expect(passable(map.ground[s.y * w + s.x]!)).toBe(true);
    // What stands in the fog is not known: the den closes nothing until it is seen. A place beyond it is
    // reached through it in the plan, and the hero finds out when it gets there.
    const beyond = map.regions[way.a === 1 ? way.b : way.a]!;
    const far = findPath(g, 0, h.x, h.y, beyond.x, beyond.y)!;
    expect(far.some((s) => s.x === den.x && s.y === den.y)).toBe(true);
    g.sides[0]!.seen[den.y * w + den.x] = 1;
    const now = findPath(g, 0, h.x, h.y, beyond.x, beyond.y);
    expect(now === null || !now.some((s) => s.x === den.x && s.y === den.y)).toBe(true);
    // A mountainside in the fog is not somewhere to stand: the hero is sent to the nearest ground to it.
    let rock = -1;
    for (let i = 0; i < map.ground.length && rock < 0; i++) if (map.ground[i] === GR.Mountain && map.region[i] === 1 && g.sides[0]!.seen[i] === 0 && i % w > 2 && i % w < w - 3) rock = i;
    expect(rock).toBeGreaterThan(0);
    expect(order(g, { t: 'go', p: 0, hero: 0, x: rock % w, y: Math.floor(rock / w) })).toBe('');
    expect(passable(map.ground[h.gy * w + h.gx]!)).toBe(true);
    expect(Math.hypot(h.gx - (rock % w), h.gy - Math.floor(rock / w))).toBeLessThan(6);
    // And a day's march into the fog wastes none of the day: the hero has gone as far along that road as its march allows.
    order(g, { t: 'go', p: 0, hero: 0, x: den.x, y: den.y });
    const first = findPath(g, 0, h.x, h.y, den.x, den.y)!;
    let afford = 0, spent = 0;
    for (const s of first.slice(0, -1)) {
      if (spent + s.cost > h.mp) break;
      spent += s.cost;
      afford++;
    }
    runDay(g);
    const left = findPath(g, 0, h.x, h.y, den.x, den.y)!;
    expect(first.length - left.length).toBeGreaterThanOrEqual(Math.min(afford, first.length - 1) - 1);
  });

  it('a hero goes on levelling past twelve, and every level is another skill to pick', () => {
    const g = createRealm(7), h = g.heroes[0]!;
    expect(REALM.levelMax).toBeGreaterThanOrEqual(30);
    h.lvl = 12;
    h.xp = 0;
    learn(g, h, REALM.levelXp * 12 + REALM.levelXp * 13);
    expect(h.lvl).toBe(14);
    for (let i = 0; i < 13; i++) expect(order(g, { t: 'skill', p: 0, hero: 0, pick: i % 2 })).toBe('');
    expect(h.skills.reduce((a, b) => a + b, 0)).toBe(13);
    expect(order(g, { t: 'skill', p: 0, hero: 0, pick: 0 })).toBe('Nothing to pick');
    expect(manaOf(h)).toBe(REALM.mana + REALM.manaLvl * 13);
  });

  it('a hero sent after a rival hero follows it where it goes, and a hero sent to where it stood does not', () => {
    const setup = () => {
      const g = createRealm(7), a = g.heroes[0]!, b = g.heroes[1]!;
      // Out in the open south of the Greywater road, eight tiles apart, in plain sight of each other.
      Object.assign(a, { x: 14, y: 30 });
      Object.assign(b, { x: 22, y: 30 });
      a.army = [{ kind: K.Swordsman, n: 30 }];
      b.army = [{ kind: K.Swordsman, n: 6 }];
      reveal(g);
      return { g, a, b };
    };
    // The rival walks five tiles off to the side this morning.
    {
      const { g, a, b } = setup();
      expect(g.sides[0]!.vis[b.y * g.map.w + b.x]).toBe(1);
      expect(order(g, { t: 'go', p: 1, hero: b.id, x: 22, y: 25 })).toBe('');
      expect(order(g, { t: 'go', p: 0, hero: a.id, x: 22, y: 30 })).toBe('');
      const log = runDay(g);
      expect(log.events.some((e) => e.t === 'fight')).toBe(false);
      expect([a.x, a.y]).toEqual([22, 30]);
    }
    {
      const { g, a, b } = setup();
      expect(order(g, { t: 'hunt', p: 0, hero: a.id, foe: a.id })).toBe('No such hero to go after');
      expect(order(g, { t: 'hunt', p: 0, hero: a.id, foe: b.id })).toBe('');
      expect([a.hunt, a.gx, a.gy]).toEqual([b.id, 22, 30]);
      expect(order(g, { t: 'go', p: 1, hero: b.id, x: 22, y: 25 })).toBe('');
      // Through the woods it is a day and a bit: the hunt goes on the next morning with no new order.
      let fight = runDay(g).events.find((e) => e.t === 'fight');
      expect([a.hunt, a.gx, a.gy]).toEqual(fight ? [-1, -1, -1] : [b.id, 22, 25]);
      if (!fight) fight = runDay(g).events.find((e) => e.t === 'fight');
      expect(fight).toBeDefined();
      // Caught where it had got to, not where it stood in the morning; and with it beaten, nothing is hunted.
      expect(b.down).toBeGreaterThan(0);
      expect(Math.max(Math.abs(a.x - 22), Math.abs(a.y - 30))).toBeGreaterThan(1);
      expect([a.hunt, a.gx]).toEqual([-1, -1]);
    }
    // Any other road puts an end to it; so does the rival going out of sight, once the hero is where it was last seen.
    {
      const { g, a, b } = setup();
      order(g, { t: 'hunt', p: 0, hero: a.id, foe: b.id });
      expect(order(g, { t: 'go', p: 0, hero: a.id, x: 14, y: 28 })).toBe('');
      expect(a.hunt).toBe(-1);
      order(g, { t: 'hunt', p: 0, hero: a.id, foe: b.id });
      order(g, { t: 'halt', p: 0, hero: a.id });
      expect([a.hunt, a.gx]).toEqual([-1, -1]);
      // Not in sight: nobody sets out after a rumour.
      Object.assign(b, { x: 40, y: 30 });
      reveal(g);
      expect(order(g, { t: 'hunt', p: 0, hero: a.id, foe: b.id })).toBe('It is not in sight');
    }
    // One that goes to ground in its own town is not followed in: the hero draws up beside it, and storms nothing.
    {
      const { g, a, b } = setup();
      const home = g.sites[townsOf(g, 1)[0]!.site]!;
      Object.assign(a, { x: home.x - 6, y: home.y });
      Object.assign(b, { x: home.x - 2, y: home.y });
      a.army = [{ kind: K.Swordsman, n: 4 }];
      b.army = [{ kind: K.Swordsman, n: 4 }];
      reveal(g);
      expect(order(g, { t: 'hunt', p: 0, hero: a.id, foe: b.id })).toBe('');
      order(g, { t: 'go', p: 1, hero: b.id, x: home.x, y: home.y });
      const log = runDay(g);
      expect(log.events.some((e) => e.t === 'fight')).toBe(false);
      expect([b.x, b.y]).toEqual([home.x, home.y]);
      expect(home.owner).toBe(1);
      expect(Math.max(Math.abs(a.x - home.x), Math.abs(a.y - home.y))).toBe(1);
      expect(a.hunt).toBe(-1);
    }
  });

  it('the Way Home leads to the town it is told, and whoever travels with the hero comes too', () => {
    const map = country('L', 7), g = createRealm(7, map), a = g.heroes[0]!, home = g.sites[townsOf(g, 0)[0]!.site]!;
    const b = addHero(g, 0, townsOf(g, 0)[0]!), c = addHero(g, 0, townsOf(g, 0)[0]!);
    // A town that is nobody's, taken: a second town to go home to.
    const hold = g.sites.find((s) => s.kind === ST.Town && s.owner < 0)!;
    hold.owner = 0;
    hold.guards = [];
    expect(townsOf(g, 0).map((t) => t.site)).toEqual([home.id, hold.id]);
    for (const q of [a, b, c]) Object.assign(q, { x: home.x + 5, y: home.y });
    a.spells = [sp('home')];
    a.mana = 30;
    b.with = a.id;
    // The third hero stands there too, and travels with nobody: it stays.
    expect(order(g, { t: 'cast', p: 0, hero: a.id, spell: sp('home'), to: g.sites.find((s) => s.kind === ST.Town && s.owner === 1)!.id })).toBe('That is no town of yours');
    expect(order(g, { t: 'cast', p: 0, hero: a.id, spell: sp('home'), to: hold.id })).toBe('');
    expect([a.x, a.y, b.x, b.y]).toEqual([hold.x, hold.y, hold.x, hold.y]);
    expect([c.x, c.y]).toEqual([home.x + 5, home.y]);
    expect([b.with, a.mana]).toEqual([a.id, 20]);
    // Left out, it is the first of your towns, as it always was.
    expect(order(g, { t: 'cast', p: 0, hero: a.id, spell: sp('home') })).toBe('');
    expect([a.x, a.y, b.x, b.y]).toEqual([home.x, home.y, home.x, home.y]);
  });

  it('a Normal ruler takes up nothing within a day of a host it can see and would lose to', () => {
    const g = createRealm(7), a = g.heroes[0]!, b = g.heroes[1]!;
    for (let d = 0; d < 3; d++) runDay(g);
    // The other side's host, far the stronger, stands by a chest that this hero could have today.
    const chest = g.sites.find((s) => s.kind === ST.Chest && !s.gone && s.guards.length === 0 && s.x < g.map.w / 2)!;
    Object.assign(a, { x: chest.x - 4, y: chest.y, gx: -1, gy: -1 });
    Object.assign(b, { x: chest.x + 3, y: chest.y, gx: -1, gy: -1 });
    b.army = [{ kind: K.Knight, n: 40 }];
    reveal(g);
    const near = (o: { t: string; x?: number; y?: number }) => o.t === 'go' && Math.max(Math.abs(o.x! - b.x), Math.abs(o.y! - b.y)) <= 10;
    const home = g.sites[townsOf(g, 0)[0]!.site]!;
    const orders = dawnOrders(g, 0, 1, 0).filter((o) => (o.t === 'go' || o.t === 'then') && (o as { hero: number }).hero === a.id) as { t: string; x: number; y: number }[];
    for (const o of orders) expect(near(o) && !(o.x === home.x && o.y === home.y), `${o.t} ${o.x},${o.y}`).toBe(false);
    // An Easy one knows no better, and one that is the stronger goes for the chest.
    b.army = [{ kind: K.Swordsman, n: 1 }];
    reveal(g);
    expect(dawnOrders(g, 0, 1, 0).some((o) => o.t === 'go' && near(o as { t: string; x: number; y: number }))).toBe(true);
  });
});

describe('timber and iron', () => {
  it('a realm begins with a little of each, and a building is paid for in everything it is made of or not built', () => {
    const g = createRealm(7), side = g.sides[0]!, t = townsOf(g, 0)[0]!;
    expect([side.timber, side.iron]).toEqual([REALM.startTimber, REALM.startIron]);
    // An Archery Range is 700 gold and 5 timber.
    expect(buildingCost(people('knight').buildings[TB.range]!, 0)).toEqual({ gold: 700, timber: 5, iron: 0, crystal: 0 });
    side.timber = 4;
    expect(buildBlock(g, t, TB.range)).toBe('Needs 5 timber');
    expect(order(g, { t: 'build', p: 0, town: t.site, b: TB.range })).toBe('Needs 5 timber');
    expect(side.gold).toBe(REALM.startGold);
    side.timber = 5;
    expect(order(g, { t: 'build', p: 0, town: t.site, b: TB.range })).toBe('');
    expect([side.gold, side.timber, side.iron, side.crystal]).toEqual([REALM.startGold - 700, 0, REALM.startIron, 0]);
    // A Pike Yard wants iron as well, and says which it is short of: gold first, then timber, then iron.
    runDay(g);
    Object.assign(side, { gold: 5000, timber: 5, iron: 1 });
    expect(buildBlock(g, t, TB.pikeyard)).toBe('Needs 2 iron');
    side.timber = 0;
    expect(buildBlock(g, t, TB.pikeyard)).toBe('Needs 5 timber');
    // Early buildings want timber, arms and engines iron, the top of a town crystal: for every people.
    for (const f of PLAYABLE) {
      const B = people(f).buildings, sum = (b: number, r: 'timber' | 'iron' | 'crystal') => B[b]![r].reduce((s, v) => s + v, 0);
      for (const b of [TB.barracks, TB.range, TB.tavern]) expect([sum(b, 'timber') > 0, sum(b, 'iron'), sum(b, 'crystal')]).toEqual([true, 0, 0]);
      for (const b of [TB.stable, TB.workshop, TB.smithy]) expect(sum(b, 'iron')).toBeGreaterThan(0);
      for (const b of [TB.lair, TB.tower]) expect(sum(b, 'crystal')).toBeGreaterThan(0);
    }
  });

  it('a sawmill and an iron mine are mines: a flag over one pays every morning, at both ends of the map alike', () => {
    const g = createRealm(7), mills = g.sites.filter((s) => s.kind === ST.Sawmill), pits = g.sites.filter((s) => s.kind === ST.IronMine);
    expect([mills.length, pits.length]).toEqual([2, 2]);
    // Greywater's sawmill stands by the town with nobody over it; wolves keep the iron. Each has its twin.
    const mill = mills[0]!, pit = pits[0]!, t = g.sites[townsOf(g, 0)[0]!.site]!;
    expect(mill.guards).toEqual([]);
    expect(Math.hypot(mill.x - t.x, mill.y - t.y)).toBeLessThan(6);
    expect(pit.guards.length).toBeGreaterThan(0);
    expect([mills[1]!.x, mills[1]!.y, pits[1]!.x, pits[1]!.y]).toEqual([g.map.w - 1 - mill.x, g.map.h - 1 - mill.y, g.map.w - 1 - pit.x, g.map.h - 1 - pit.y]);
    expect(pits[1]!.guards).toEqual(pit.guards);
    expect([isMine(ST.Sawmill), isMine(ST.IronMine), isMine(ST.Gold), isMine(ST.Lookout)]).toEqual([true, true, true, false]);
    expect(income(g, 0)).toMatchObject({ timber: 0, iron: 0 });
    // A hero is there on the first day, and the mill pays from the next morning.
    order(g, { t: 'go', p: 0, hero: 0, x: mill.x, y: mill.y });
    runDay(g);
    expect(mill.owner).toBe(0);
    const had = g.sides[0]!.timber, log = runDay(g);
    expect(g.sides[0]!.timber).toBe(had + REALM.sawmill);
    expect(log.events.find((e) => e.t === 'income' && e.p === 0)).toMatchObject({ timber: REALM.sawmill, iron: 0 });
    pit.guards = [];
    pit.owner = 0;
    expect(income(g, 0)).toMatchObject({ timber: REALM.sawmill, iron: REALM.ironMine });
    expect(income(g, 1)).toMatchObject({ timber: 0, iron: 0 });
  });

  it('engines are made of iron: a Catapult, a Mortar or a Colossus is not to be had without it', () => {
    const g = createRealm(7), side = g.sides[0]!, t = townsOf(g, 0)[0]!, cat = people('knight').creatures[4]!;
    expect(cat.kind).toBe(K.Catapult);
    expect(creatureCost(cat, 2)).toEqual({ gold: 760, timber: 0, iron: 2, crystal: 0 });
    for (const [f, slot] of [['green', 4], ['green', 5]] as const) expect(people(f).creatures[slot]!.iron).toBeGreaterThan(0);
    // Nothing that is alive is made of it.
    for (const c of people('dino').creatures) expect(c.iron ?? 0).toBe(0);
    t.built[TB.workshop] = 1;
    t.pool[4] = 2;
    Object.assign(side, { gold: 5000, iron: 1 });
    expect(affords(side, cat, 2)).toBe(1);
    expect(order(g, { t: 'recruit', p: 0, town: t.site, slot: 4, n: 2, to: 0 })).toBe('Not enough iron');
    expect(order(g, { t: 'recruit', p: 0, town: t.site, slot: 4, n: 1, to: 0 })).toBe('');
    expect([side.gold, side.iron, t.pool[4]]).toEqual([5000 - 380, 0, 1]);
  });

  it('a Market trades any of the four for another, by the lot and always at a loss', () => {
    const g = createRealm(7), side = g.sides[0]!, t = townsOf(g, 0)[0]!;
    // Whatever is taken costs twice its worth: 160 gold a timber, and 40 gold for one sold.
    expect([marketLot('gold', 'timber'), marketLot('gold', 'iron'), marketLot('gold', 'crystal')]).toEqual([[160, 1], [320, 1], [480, 1]]);
    expect([marketLot('timber', 'gold'), marketLot('iron', 'gold'), marketLot('crystal', 'gold')]).toEqual([[1, 40], [1, 80], [1, 120]]);
    expect([marketLot('timber', 'iron'), marketLot('iron', 'timber'), marketLot('iron', 'crystal'), marketLot('crystal', 'iron')]).toEqual([[4, 1], [1, 1], [3, 1], [2, 1]]);
    // Nobody gains by going round: there and back again leaves half at the most.
    for (const a of RES) for (const b of RES) if (a !== b) {
      const [ga, tb] = marketLot(a, b), [gb, ta] = marketLot(b, a);
      expect((tb * ta) / (ga * gb), `${a} to ${b} and back`).toBeLessThanOrEqual(0.5);
    }
    // It needs a second level of the hall, and without it there is no trading.
    const trade = (give: 'gold' | 'timber' | 'iron' | 'crystal', take: 'gold' | 'timber' | 'iron' | 'crystal', n: number) => order(g, { t: 'trade', p: 0, town: t.site, give, take, n });
    expect(buildBlock(g, t, TB.market)).toBe('Needs the Town Hall II');
    expect(trade('gold', 'timber', 1)).toBe('Needs the Market');
    for (const f of PLAYABLE) expect(people(f).buildings[TB.market]!.key).toBe('market');
    t.built[TB.market] = 1;
    side.gold = 500;
    expect(trade('gold', 'timber', 3)).toBe('');
    expect([side.gold, side.timber]).toEqual([20, REALM.startTimber + 3]);
    expect(trade('gold', 'timber', 1)).toBe('Not enough gold');
    expect(trade('timber', 'timber', 1)).toBe('No such trade');
    expect(trade('timber', 'iron', 2)).toBe('');
    expect([side.timber, side.iron]).toEqual([REALM.startTimber - 5, REALM.startIron + 2]);
    expect(trade('crystal', 'gold', 1)).toBe('Not enough crystal');
    // Only in a town of your own.
    expect(order(g, { t: 'trade', p: 1, town: t.site, give: 'gold', take: 'timber', n: 1 })).toBe('No such town');
  });

  it('a rival with a full treasury and no timber raises a Market, and buys there what its next building lacks', () => {
    const g = createRealm(7), side = g.sides[1]!, t = townsOf(g, 1)[0]!;
    runDay(g);
    t.built[TB.hall] = 2;
    Object.assign(side, { gold: 9000, timber: 0 });
    const first = dawnOrders(g, 1, 1, 0);
    expect(first.find((o) => o.t === 'build')).toMatchObject({ b: TB.market });
    expect(first.some((o) => o.t === 'trade')).toBe(false);
    for (const o of first) expect(order(g, o)).toBe('');
    expect(t.built[TB.market]).toBe(1);
    runDay(g);
    // The next morning: timber bought for what it means to build, and the building built.
    side.timber = 0;
    const next = dawnOrders(g, 1, 1, 0), bought = next.find((o) => o.t === 'trade'), built = next.find((o) => o.t === 'build');
    expect(bought).toMatchObject({ give: 'gold', take: 'timber' });
    expect(next.indexOf(bought!)).toBeLessThan(next.indexOf(built!));
    for (const o of next) expect(order(g, o)).toBe('');
    expect(side.timber).toBe(0);
    // A poor one waits for its sawmill, and buys nothing.
    runDay(g);
    Object.assign(side, { gold: 900, timber: 0 });
    expect(dawnOrders(g, 1, 1, 0).some((o) => o.t === 'trade')).toBe(false);
  });

  it('a country kept from before there were sawmills has none: there a ruler\'s town brings in timber and iron', () => {
    const now = country('L', 7), home = now.sites.filter((s) => now.region[s.y * now.w + s.x] === 1);
    expect(home.some((s) => s.kind === ST.Sawmill && s.guard < 0)).toBe(true);
    expect(home.some((s) => s.kind === ST.IronMine)).toBe(true);
    expect(income(createRealm(7, now), 0)).toMatchObject({ timber: 0, iron: 0 });
    const old = { ...now, sites: now.sites.filter((s) => s.kind !== ST.Sawmill && s.kind !== ST.IronMine) };
    const g = createRealm(7, old);
    expect(income(g, 0)).toMatchObject({ timber: REALM.oldTimber, iron: REALM.oldIron });
    expect(income(g, 1)).toMatchObject({ timber: REALM.oldTimber, iron: REALM.oldIron });
    runDay(g);
    expect(g.sides[0]!.timber).toBe(REALM.startTimber + REALM.oldTimber);
  });

  it('a realm kept by a build from before timber and iron wakes with what a new one begins with, and the mill and the pit on its map', () => {
    const g = createRealm(7);
    for (let d = 0; d < 5; d++) runDay(g);
    const realm = JSON.parse(JSON.stringify({ ...g, map: g.map.id, sides: g.sides.map((s) => ({ ...s, seen: '', vis: '' })) }));
    realm.sites = realm.sites.slice(0, realm.sites.findIndex((s: { kind: number }) => s.kind === ST.Sawmill));
    for (const s of realm.sides) {
      delete s.timber;
      delete s.iron;
    }
    const woke = wake({ v: 1, commit: 'older', level: 1, whim: 0, realm, cam: { x: 0, y: 0, zoom: 40 }, sel: 0 })!;
    expect(woke.sides.map((s) => [s.timber, s.iron])).toEqual([[REALM.startTimber, REALM.startIron], [REALM.startTimber, REALM.startIron]]);
    expect(woke.sites.filter((s) => isMine(s.kind)).length).toBe(g.sites.filter((s) => isMine(s.kind)).length);
    expect(runDay(woke).day).toBe(6);
  });
});

describe('peoples', () => {
  const saurians = people('dino');
  const price = (kind: number) => PLAYABLE.flatMap((f) => people(f).creatures).find((c) => c.kind === kind)!.gold;
  const host = (kind: number, gold: number): FightSeat => {
    const army = [{ kind: kind as never, n: Math.max(1, Math.round(gold / price(kind))) }];
    return { owner: -1, hero: -1, people: 'knight', army, parts: [{ hero: -1, army }], arms: 0, towers: 0, stance: 0 };
  };
  /** So much gold of one creature against as much of another, nobody leading: who wins. */
  const beats = (a: number, b: number, gold = 3000) => fought({ seed: 1, seats: [host(a, gold), host(b, gold)] }).winner === 0;

  it('every people builds from the same list of places: a hall, six dwellings from the least creature to the greatest, and the rest', () => {
    for (const f of PLAYABLE) {
      const P = people(f);
      expect(P.key).toBe(f);
      expect(P.buildings).toHaveLength(people('knight').buildings.length);
      expect(P.creatures).toHaveLength(6);
      P.buildings.forEach((b, i) => {
        // What a place is for is read by where it stands in the list (`TB`), whoever built it.
        expect(b.dwelling, `${P.name}: ${b.name}`).toBe(i >= TB.barracks && i <= TB.lair ? i - 1 : -1);
        expect(b.gold.length).toBe(people('knight').buildings[i]!.gold.length);
        expect(b.crystal.length).toBe(b.gold.length);
        // Every level has its price in timber and iron too, and they are the same for every people's place.
        expect([b.timber, b.iron]).toEqual([people('knight').buildings[i]!.timber, people('knight').buildings[i]!.iron]);
        expect([b.timber.length, b.iron.length]).toEqual([b.gold.length, b.gold.length]);
      });
      // Dearer creatures are rarer, and a retinue is made of its own people.
      for (let i = 1; i < 6; i++) {
        expect(P.creatures[i]!.gold).toBeGreaterThan(P.creatures[i - 1]!.gold);
        expect(P.creatures[i]!.growth).toBeLessThanOrEqual(P.creatures[i - 1]!.growth);
      }
      for (const st of P.retinue) expect(P.creatures.some((c) => c.kind === st.kind)).toBe(true);
      // Three heroes a side, each of a class of its own, and no class shared with another people.
      const specs = [0, 1, 2].map((who) => classOf(P.hero, who).spec);
      expect(new Set(specs).size).toBe(3);
      for (const sp of specs) expect(SPECS[sp]).toBeDefined();
      for (const other of PLAYABLE) if (other !== f) for (const who of [0, 1, 2]) expect(specs).not.toContain(classOf(people(other).hero, who).spec);
      expect(new Set([0, 1, 2].flatMap((who) => [heroCard(f, 0, who).name, heroCard(f, 1, who).name])).size).toBe(6);
      // Your rival is always of another people, whatever the seed.
      for (let seed = 0; seed < 9; seed++) {
        expect(rivalOf(f, seed)).not.toBe(f);
        expect(PLAYABLE).toContain(rivalOf(f, seed));
      }
    }
    expect(Object.keys(PEOPLES).sort()).toEqual([...PLAYABLE].sort());
  });

  it('a realm of two peoples: each has its own town, hero, retinue and dwellings, and a town recruits its builders\' creatures', () => {
    const g = createRealm(7, undefined, ['dino', 'knight']);
    const [mine, theirs] = [townsOf(g, 0)[0]!, townsOf(g, 1)[0]!];
    expect(g.sites[mine.site]!.name).toBe('Sunstone Hollow');
    expect(g.sites[theirs.site]!.name).toBe('Thornwall');
    expect(createRealm(7, undefined, ['knight', 'dino']).sites.filter((q) => q.kind === ST.Town).map((q) => q.name)).toEqual(['Aldermere', 'Redfen Hollow']);
    const [h, foe] = [g.heroes[0]!, g.heroes[1]!];
    expect(h.kind).toBe(K.Alpha);
    expect(foe.kind).toBe(K.Champion);
    expect(h.army).toEqual(saurians.retinue);
    expect(classOf(h.kind, h.who).name).toBe('Hunt-lord');
    expect(heroCard('dino', 0, h.who).name).toBe('Ssarak');
    expect(heroCard('knight', 1, foe.who).name).toBe('Lady Isolde');
    // Raptors wait in the Raptor Run from the first morning, and the Hornback Pen brings Hornbacks.
    expect(mine.pool[0]).toBe(saurians.creatures[0]!.growth);
    expect(order(g, { t: 'recruit', p: 0, town: mine.site, slot: 0, n: 5, to: 1 })).toBe('');
    expect(h.army.find((st) => st.kind === K.Raptor)!.n).toBe(saurians.retinue[0]!.n + 5);
    expect(g.sides[0]!.gold).toBe(REALM.startGold - 5 * saurians.creatures[0]!.gold);
    expect(order(g, { t: 'build', p: 0, town: mine.site, b: TB.pikeyard })).toBe('');
    expect(mine.pool[2]).toBe(saurians.creatures[2]!.growth);
    // A hero is called at the Hunters' Fire, and the town says so by its own name.
    expect(order(g, { t: 'hire', p: 0, town: mine.site })).toBe("Needs the Hunters' Fire");
    // The game goes the same way twice from one seed, and the realm's checksum knows whose people is whose.
    expect(playRealm(11, 12, 1, 1, ['dino', 'knight'])).toEqual(playRealm(11, 12, 1, 1, ['dino', 'knight']));
    expect(playRealm(11, 12, 1, 1, ['dino', 'knight']).hash).not.toBe(playRealm(11, 12, 1, 1, ['knight', 'knight']).hash);
  });

  it('the Saurians\' three: a Hunt-lord for teeth, a Stalker for the road, a Shaman for the morning after', () => {
    const g = createRealm(7, undefined, ['dino', 'knight']), t = townsOf(g, 0)[0]!;
    g.sides[0]!.gold = 9000;
    order(g, { t: 'build', p: 0, town: t.site, b: TB.tavern });
    expect(order(g, { t: 'hire', p: 0, town: t.site, who: 1 })).toBe('');
    expect(order(g, { t: 'hire', p: 0, town: t.site, who: 2 })).toBe('');
    const [lord, stalker, shaman] = heroesOf(g, 0) as [Hero, Hero, Hero];
    expect([lord, stalker, shaman].map((h) => classOf(h.kind, h.who).name)).toEqual(['Hunt-lord', 'Stalker', 'Shaman']);
    // The Stalker marches a sixth further from its first morning, and sees two tiles further.
    expect(mpOf(lord)).toBe(REALM.mp);
    expect(mpOf(stalker)).toBe(Math.trunc((REALM.mp * 116) / 100));
    expect(stalker.mp).toBe(mpOf(stalker));
    expect(sightOf(stalker)).toBe(sightOf(lord) + 2);
    expect(classOf(shaman.kind, shaman.who).mend).toBe(20);
    // The same pack bites harder under a Hunt-lord than under a Shaman, from whichever end of the field.
    const led = (who: number): FightSeat => {
      const army = [{ kind: K.Raptor, n: 30 }, { kind: K.Horn, n: 5 }], lead = { kind: K.Alpha, lvl: 3, skills: [], who };
      return { owner: who === 0 ? 0 : 1, hero: 0, people: 'dino', army, parts: [{ hero: 0, lead, army }], arms: 0, towers: 0, stance: 0, lead };
    };
    const a = fought({ seed: 1, seats: [led(0), led(2)] }), b = fought({ seed: 1, seats: [led(2), led(0)] });
    expect(a.winner).toBe(0);
    expect(b.winner).toBe(1);
    expect(b.after[1]).toEqual(a.after[0]);
  });

  it('who beats whom, the Saurians and the Castle: what How to play says of each, at the Realm\'s own prices', () => {
    // Raptors run at whatever shoots, and a line of Swordsmen cuts them down.
    expect(beats(K.Raptor, K.Archer)).toBe(true);
    expect(beats(K.Raptor, K.Pikeman)).toBe(true);
    expect(beats(K.Swordsman, K.Raptor)).toBe(true);
    // Hornbacks shrug off arrows and break Knights, and fall to pikes. (Against Swordsmen it is an even fight, which
    // goes one way or the other with the numbers: nothing is claimed of it.)
    expect(beats(K.Horn, K.Archer)).toBe(true);
    expect(beats(K.Horn, K.Knight)).toBe(true);
    expect(beats(K.Pikeman, K.Horn)).toBe(true);
    // Skywings fly over a line: only arrows, spit and fire reach them.
    for (const foot of [K.Swordsman, K.Pikeman, K.Knight, K.Catapult, K.Raptor, K.Horn, K.Bronto, K.Rex]) {
      const out = fought({ seed: 1, seats: [host(K.Ptero, 3000), host(foot, 3000)] });
      expect(out.winner, def(foot as never).name).toBe(0);
      expect(out.after[0]![0]!.n, def(foot as never).name).toBe(Math.round(3000 / price(K.Ptero)));
    }
    expect(beats(K.Archer, K.Ptero)).toBe(true);
    expect(beats(K.Spitter, K.Ptero)).toBe(true);
    // Thunderers trample crowds; a Tyrant tears through Knights, and pikes are its end.
    expect(beats(K.Bronto, K.Swordsman)).toBe(true);
    expect(beats(K.Bronto, K.Raptor)).toBe(true);
    expect(beats(K.Rex, K.Knight, 4200)).toBe(true);
    expect(beats(K.Pikeman, K.Rex, 4200)).toBe(true);
  });

  it('is fair to both ends whoever the peoples are: Saurians at both ends play mirror images, and a mixed fight is the same fight turned', () => {
    const g = createRealm(33, undefined, ['dino', 'dino']);
    for (let d = 0; d < 10; d++) {
      for (const o of [...dawnOrders(g, 0, 1, 0), ...dawnOrders(g, 1, 1, 0)]) order(g, o);
      runDay(g);
      const [h0, h1] = g.heroes as [Hero, Hero];
      expect({ x: h1.x, y: h1.y }, `day ${g.day}`).toEqual(twin(g, h0.x, h0.y));
      expect(h1.army).toEqual(h0.army);
      expect(g.sides[1]!.gold).toBe(g.sides[0]!.gold);
    }
    // A Saurian host and a Castle army, each led, with their seats swapped: the same fight to the tick and the last soldier.
    const seat = (f: 'dino' | 'knight', owner: number): FightSeat => {
      const army = f === 'dino'
        ? [{ kind: K.Raptor, n: 24 }, { kind: K.Spitter, n: 6 }, { kind: K.Horn, n: 6 }, { kind: K.Ptero, n: 4 }, { kind: K.Bronto, n: 1 }]
        : [{ kind: K.Swordsman, n: 16 }, { kind: K.Archer, n: 12 }, { kind: K.Pikeman, n: 8 }, { kind: K.Knight, n: 4 }, { kind: K.Catapult, n: 1 }];
      const lead = { kind: people(f).hero, lvl: 3, skills: [], who: 0 };
      return { owner, hero: owner, people: f, army, parts: [{ hero: owner, lead, army }], arms: 1, towers: 0, stance: 0, lead };
    };
    const a = fought({ seed: 1, seats: [seat('dino', 0), seat('knight', 1)] }), b = fought({ seed: 1, seats: [seat('knight', 0), seat('dino', 1)] });
    expect(a.winner).not.toBe(-1);
    expect(b.winner).toBe(1 - a.winner);
    expect(b.ticks).toBe(a.ticks);
    expect(b.after).toEqual([a.after[1], a.after[0]]);
  });

  it('the rival builds as its people build: a Saurian one raises its Hornback Pen before anything else', () => {
    const g = createRealm(7, undefined, ['dino', 'knight']);
    const builds = (p: number, level: number) => dawnOrders(g, p, level, 0).filter((o) => o.t === 'build').map((o) => (o.t === 'build' ? o.b : -1));
    expect(builds(0, 1)).toEqual([TB.pikeyard]);
    expect(builds(1, 1)).toEqual([TB.range]);
    expect(builds(0, 0)).toEqual([TB.walls]);
    expect(BOT_LEVELS.every((l) => l.builds?.dino !== undefined)).toBe(true);
  });

  it('the Dwarves: a hold, guns and engines, and three heroes of their own', () => {
    const dwarves = people('green');
    const g = createRealm(7, undefined, ['green', 'dino']), t = townsOf(g, 0)[0]!;
    expect(g.sites.filter((q) => q.kind === ST.Town).map((q) => q.name)).toEqual(['Anvilgate', 'Redfen Hollow']);
    expect(createRealm(7, undefined, ['knight', 'green']).sites.filter((q) => q.kind === ST.Town).map((q) => q.name)).toEqual(['Aldermere', 'Coldforge']);
    expect(g.heroes[0]!.kind).toBe(K.Captain);
    expect(g.heroes[0]!.army).toEqual(dwarves.retinue);
    expect(heroCard('green', 0, 0).name).toBe('Dorrin Hammerfell');
    expect(heroCard('green', 1, 2).name).toBe('Vorn the Grey');
    expect(t.pool[0]).toBe(dwarves.creatures[0]!.growth);
    expect(order(g, { t: 'hire', p: 0, town: t.site })).toBe('Needs the Mead Hall');
    g.sides[0]!.gold = 9000;
    order(g, { t: 'build', p: 0, town: t.site, b: TB.tavern });
    expect(order(g, { t: 'hire', p: 0, town: t.site, who: 1 })).toBe('');
    expect(order(g, { t: 'hire', p: 0, town: t.site, who: 2 })).toBe('');
    const [thane, engineer, runesmith] = heroesOf(g, 0) as [Hero, Hero, Hero];
    expect([thane, engineer, runesmith].map((h) => classOf(h.kind, h.who).name)).toEqual(['Thane', 'Engineer', 'Runesmith']);
    // A Runesmith's mana runs deeper by ten, from the morning it is hired.
    expect(manaOf(thane)).toBe(REALM.mana);
    expect(manaOf(runesmith)).toBe(REALM.mana + 10);
    expect(runesmith.mana).toBe(manaOf(runesmith));
    // The same clansfolk hit harder under a Thane than under a Runesmith, and the same engines under an Engineer.
    const led = (who: number, army: Stack[]): FightSeat => {
      const lead = { kind: K.Captain, lvl: 3, skills: [], who };
      return { owner: who === 2 ? 1 : 0, hero: 0, people: 'green', army, parts: [{ hero: 0, lead, army }], arms: 0, towers: 0, stance: 0, lead };
    };
    const folk: Stack[] = [{ kind: K.Bayonet, n: 14 }, { kind: K.Trooper, n: 10 }], engines: Stack[] = [{ kind: K.Tank, n: 5 }, { kind: K.Jugger, n: 1 }];
    for (const [who, army] of [[0, folk], [1, engines]] as [number, Stack[]][]) {
      const a = fought({ seed: 1, seats: [led(who, army), led(2, army)] }), b = fought({ seed: 1, seats: [led(2, army), led(who, army)] });
      expect(a.winner, classOf(K.Captain, who).name).toBe(0);
      expect(b.winner).toBe(1);
      expect(b.after[1]).toEqual(a.after[0]);
    }
  });

  it('who beats whom, the Dwarves: what How to play says of each, at the Realm\'s own prices', () => {
    // Axemen hold a line against bows and pikes, and Swordsmen cut through them.
    expect(beats(K.Bayonet, K.Archer)).toBe(true);
    expect(beats(K.Bayonet, K.Pikeman)).toBe(true);
    expect(beats(K.Swordsman, K.Bayonet)).toBe(true);
    // Handgunners bring down flyers.
    expect(beats(K.Trooper, K.Ptero)).toBe(true);
    expect(beats(K.Trooper, K.Dragon)).toBe(true);
    // Longrifles: their shot goes through armour, and anything on foot in numbers overruns them.
    for (const armoured of [K.Knight, K.Horn, K.Rex, K.Jugger]) expect(beats(K.Lancer, armoured), def(armoured as never).name).toBe(true);
    for (const foot of [K.Swordsman, K.Archer, K.Raptor, K.Bayonet]) expect(beats(foot, K.Lancer), def(foot as never).name).toBe(true);
    // Steam Wagons burst shells among crowds, and fall to pikes and Hornbacks.
    for (const crowd of [K.Swordsman, K.Archer, K.Knight, K.Raptor]) expect(beats(K.Tank, crowd), def(crowd as never).name).toBe(true);
    expect(beats(K.Pikeman, K.Tank)).toBe(true);
    expect(beats(K.Horn, K.Tank)).toBe(true);
    // Mortars shell bows and guns from further than those can answer, and are helpless once anything reaches them.
    expect(beats(K.Mortar, K.Archer)).toBe(true);
    expect(beats(K.Mortar, K.Trooper)).toBe(true);
    expect(beats(K.Swordsman, K.Mortar)).toBe(true);
    expect(beats(K.Raptor, K.Mortar)).toBe(true);
    // An Iron Colossus breaks most things that walk; pikes, Longrifles and anything that flies are its end.
    for (const walker of [K.Swordsman, K.Knight, K.Horn, K.Bayonet]) expect(beats(K.Jugger, walker), def(walker as never).name).toBe(true);
    for (const end of [K.Pikeman, K.Ptero, K.Dragon]) expect(beats(end, K.Jugger), def(end as never).name).toBe(true);
  });

  it('is fair to both ends with guns and engines too: Dwarves at both ends play mirror images, and their fights are the same fights turned', () => {
    const g = createRealm(33, undefined, ['green', 'green']);
    for (let d = 0; d < 10; d++) {
      for (const o of [...dawnOrders(g, 0, 1, 0), ...dawnOrders(g, 1, 1, 0)]) order(g, o);
      runDay(g);
      const [h0, h1] = g.heroes as [Hero, Hero];
      expect({ x: h1.x, y: h1.y }, `day ${g.day}`).toEqual(twin(g, h0.x, h0.y));
      expect(h1.army).toEqual(h0.army);
      expect(g.sides[1]!.gold).toBe(g.sides[0]!.gold);
    }
    // Every Dwarven soldier and engine, mortars that must set up and cannot shoot close among them, against each
    // other people's host, with the seats swapped: the same fight to the tick and the last soldier.
    const hosts: Record<string, Stack[]> = {
      green: [{ kind: K.Bayonet, n: 14 }, { kind: K.Trooper, n: 10 }, { kind: K.Lancer, n: 6 }, { kind: K.Tank, n: 3 }, { kind: K.Mortar, n: 3 }, { kind: K.Jugger, n: 1 }],
      knight: [{ kind: K.Swordsman, n: 16 }, { kind: K.Archer, n: 12 }, { kind: K.Pikeman, n: 8 }, { kind: K.Knight, n: 4 }, { kind: K.Catapult, n: 2 }, { kind: K.Dragon, n: 1 }],
      dino: [{ kind: K.Raptor, n: 30 }, { kind: K.Spitter, n: 8 }, { kind: K.Horn, n: 6 }, { kind: K.Ptero, n: 4 }, { kind: K.Bronto, n: 2 }, { kind: K.Rex, n: 1 }],
    };
    const seat = (f: 'green' | 'knight' | 'dino', owner: number): FightSeat => {
      const army = hosts[f]!.map((st) => ({ ...st })), lead = { kind: people(f).hero, lvl: 3, skills: [], who: 0 };
      return { owner, hero: owner, people: f, army, parts: [{ hero: owner, lead, army }], arms: 1, towers: f === 'green' ? 2 : 0, stance: 0, lead };
    };
    for (const foe of ['knight', 'dino', 'green'] as const) {
      const a = fought({ seed: 1, seats: [seat('green', 0), seat(foe, 1)] }), b = fought({ seed: 1, seats: [seat(foe, 0), seat('green', 1)] });
      expect(b.winner, foe).toBe(a.winner === -1 ? -1 : 1 - a.winner);
      expect(b.ticks, foe).toBe(a.ticks);
      expect(b.after, foe).toEqual([a.after[1], a.after[0]]);
    }
    expect(BOT_LEVELS[1]!.builds?.green).toBeDefined();
  });
});

