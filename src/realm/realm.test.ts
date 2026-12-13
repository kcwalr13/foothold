import { describe, expect, it } from 'vitest';
import { realmBot } from '../ai/realm';
import { survivors } from '../sim/battle';
import { step } from '../sim/step';
import { ended, stage } from './fight';
import { K } from '../sim/types';
import { REALM } from './data';
import { forecast, order, runDay } from './day';
import { greywater } from './map';
import { flood } from './path';
import { createRealm, hashRealm, income, picksWaiting, townsOf } from './state';
import { GR, ST, type Realm } from './types';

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
  it('refuses a journey into country nobody has seen', () => {
    const g = createRealm(7);
    expect(order(g, { t: 'go', p: 0, hero: 0, x: 50, y: 19 })).not.toBe('');
    expect(order(g, { t: 'go', p: 1, hero: 0, x: 10, y: 19 })).not.toBe('');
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
  it('two rivals of one mind, on a map that is the same from both ends, play mirror images of each other', () => {
    const g = createRealm(33);
    for (let d = 0; d < 10; d++) {
      realmBot(g, 0, 1, 0);
      realmBot(g, 1, 1, 0);
      runDay(g);
      const [h0, h1] = g.heroes as [typeof g.heroes[0], typeof g.heroes[0]];
      expect({ x: h1.x, y: h1.y }, `day ${g.day}`).toEqual(twin(g, h0.x, h0.y));
      expect(h1.army).toEqual(h0.army);
      expect(g.sides[1]!.gold).toBe(g.sides[0]!.gold);
    }
  });
});
