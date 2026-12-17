import { describe, expect, it } from 'vitest';
import { dawnOrders } from '../ai/realm';
import { playRealm } from '../ai/selfplay';
import { packMap, unpackMap, wake, type SavedRealm } from '../app/realm/save';
import { def } from '../sim/data';
import { K } from '../sim/types';
import { ARTIFACTS, GUARDS } from './data';
import { order, runDay } from './day';
import { COUNTRIES, RING, country, countryId, mapOf } from './gen';
import { flood } from './path';
import { createRealm, hashRealm } from './state';
import { GR, ST, type RealmMap } from './types';

/** A number for a whole country: its ground, its regions and every place in it. */
function sum(m: RealmMap): number {
  let h = 2166136261;
  const eat = (v: number) => {
    h = Math.imul(h ^ (v & 0xffff), 16777619) >>> 0;
  };
  for (let i = 0; i < m.ground.length; i++) eat(m.ground[i]! * 64 + m.region[i]! + m.biome[i]! * 512);
  for (const s of m.sites) for (const v of [s.kind, s.x, s.y, s.tier, s.guard + 1, s.side + 1, s.turn, s.name.length]) eat(v);
  for (const w of m.ways) for (const v of [w.a, w.b, w.site]) eat(v);
  return h;
}

const DRAWN: [string, number][] = [['L', 1], ['L', 2], ['L', 7], ['L', 100], ['L', 4242], ['H', 1], ['H', 3], ['H', 77]];

describe('a country made from a seed', () => {
  it('is the same country seen from either town: ground, regions and every place', () => {
    for (const [key, seed] of DRAWN) {
      const m = country(key, seed), n = m.w * m.h;
      expect(m.w % 2).toBe(1);
      expect(m.w).toBe(m.h);
      for (let i = 0; i < n; i++) {
        if (m.ground[i] !== m.ground[n - 1 - i]) throw new Error(`${m.id}: the ground at ${i} is not its twin's`);
        if (m.regions[m.region[i]!]!.twin !== m.region[n - 1 - i]) throw new Error(`${m.id}: the region at ${i} is not its twin's`);
      }
      for (const s of m.sites) {
        const t = m.sites.find((q) => q.x === m.w - 1 - s.x && q.y === m.h - 1 - s.y);
        expect(t, `${m.id}: ${s.name} has a twin`).toBeTruthy();
        expect([t!.kind, t!.tier, t!.guard]).toEqual([s.kind, s.tier, s.guard]);
      }
      // Each ruler's own town is where the other's would be with the map turned round.
      const [a, b] = m.sites.filter((s) => s.kind === ST.Town);
      expect([a!.side, b!.side, b!.x, b!.y]).toEqual([0, 1, m.w - 1 - a!.x, m.h - 1 - a!.y]);
    }
  });

  it('is always the same country from the same seed, and another from another; its id makes it again', () => {
    for (const [key, seed] of [['L', 7], ['H', 7]] as const) {
      const a = country(key, seed), b = country(key, seed), c = country(key, seed + 1), again = mapOf(a.id);
      expect(a.id).toBe(countryId(key, seed));
      expect(sum(b)).toBe(sum(a));
      expect(sum(again)).toBe(sum(a));
      expect(again.sites).toEqual(a.sites);
      expect(sum(c)).not.toBe(sum(a));
      expect(a.regions.length).toBe(COUNTRIES.find((q) => q.key === key)!.regions);
    }
    // Pinned: these change only when the way countries are made does, and that is to be said out loud (a realm
    // kept in one carries its own country, so nobody's game is lost by it; the browser tests' games change).
    expect([sum(country('L', 7)), sum(country('H', 7))]).toEqual(PINNED);
    // A map drawn by hand is still found by its name.
    expect(mapOf('greywater').name).toBe('Greywater Vale');
  });

  it('walls every region off: with the dens standing a ruler reaches its own home and nothing else, and with them gone, everything', () => {
    for (const [key, seed] of DRAWN) {
      const g = createRealm(seed, country(key, seed)), m = g.map;
      for (const side of [0, 1]) {
        const town = g.sites.find((s) => s.kind === ST.Town && s.owner === side)!, home = m.region[town.y * m.w + town.x]!;
        expect(m.regions[home]!.ring).toBe(RING.Home);
        expect(m.regions[home]!.side).toBe(side);
        const f = flood(g, -1, town.x, town.y);
        for (let i = 0; i < m.w * m.h; i++) if (f.cost[i]! >= 0 && m.region[i] !== home) throw new Error(`${m.id}: side ${side} walks out of its home at ${i % m.w},${Math.floor(i / m.w)}`);
        // Everything in its home can be walked to, and stands on ground, with ground on every side of it.
        for (const s of g.sites) {
          if (m.region[s.y * m.w + s.x] !== home) continue;
          expect(f.cost[s.y * m.w + s.x], `${m.id}: ${s.name}`).toBeGreaterThan(-1);
        }
      }
      for (const s of g.sites) {
        expect(m.ground[s.y * m.w + s.x] === GR.Mountain || m.ground[s.y * m.w + s.x] === GR.Water).toBe(false);
        if (s.kind === ST.Den) continue;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const q = m.ground[(s.y + dy) * m.w + s.x + dx];
          expect(q === GR.Mountain || q === GR.Water, `${m.id}: ${s.name} has room about it`).toBe(false);
        }
      }
      for (const s of g.sites) if (s.kind === ST.Den) s.gone = true;
      const town = g.sites.find((s) => s.kind === ST.Town && s.owner === 0)!;
      const f = flood(g, -1, town.x, town.y);
      for (const s of g.sites) expect(f.cost[s.y * m.w + s.x], `${m.id}: ${s.name} with the ways open`).toBeGreaterThan(-1);
    }
  });

  it('has a heart, two homes, marches about them and deeps beyond, and holds each way by how deep it leads', () => {
    for (const [key, seed] of DRAWN) {
      const m = country(key, seed);
      const rings = [0, 1, 2, 3].map((r) => m.regions.filter((q) => q.ring === r).length);
      expect([rings[0], rings[3]]).toEqual([2, 1]);
      expect(rings[1]).toBeGreaterThanOrEqual(2);
      expect(rings[2]).toBeGreaterThanOrEqual(2);
      const out = (r: number) => m.ways.filter((w) => w.a === r || w.b === r);
      expect(out(1).length, `${m.id}: ways out of home`).toBeGreaterThanOrEqual(1);
      expect(out(0).length, `${m.id}: ways into the heart`).toBeGreaterThanOrEqual(2);
      for (const w of m.ways) {
        const den = m.sites[w.site]!, a = m.regions[w.a]!, b = m.regions[w.b]!, deeper = Math.max(a.ring, b.ring);
        expect(den.kind).toBe(ST.Den);
        // A home's own ways are held lightly; nothing leads from a home straight to the heart or to the other home.
        expect(Math.min(a.ring, b.ring) === RING.Home && deeper !== RING.Marches, `${m.id}: ${den.name}`).toBe(false);
        // A way between the two rulers' ends of the country is held as the deeps are, at the least.
        const frontier = a.side >= 0 && b.side >= 0 && a.side !== b.side;
        const depth = frontier ? Math.max(deeper, RING.Deeps) : deeper;
        // (Out of a home, Brigands and their like; into the deeps, Ogres or Stone Golems; into the heart, Giants and worse.)
        expect([[], [3, 4], [6, 7, 18, 20], [8, 9, 21, 22]][depth]!.includes(den.guard), `${m.id}: ${den.name} is held by row ${den.guard}`).toBe(true);
        expect(den.guard).toBeLessThan(GUARDS.length);
      }
      // What a home has, at the least: a mine nobody holds, near the town, and crystal to be fought for.
      const t = m.sites[0]!, mine = m.sites.filter((s) => m.region[s.y * m.w + s.x] === 1);
      expect(mine.some((s) => s.kind === ST.Gold && s.guard < 0 && Math.hypot(s.x - t.x, s.y - t.y) <= 13.5), `${m.id}: a free mine`).toBe(true);
      expect(mine.some((s) => s.kind === ST.Crystal), `${m.id}: crystal at home`).toBe(true);
    }
  });

  it('is held by wilder things the deeper it goes: Spiders at home, Trolls and Wraiths in the marches, Giants in the deeps, a Dragon and a Lich at the heart', () => {
    // The kinds a ring may hold: its own, and those of the rings before it.
    const OWN: readonly (readonly number[])[] = [
      [K.Goblin, K.Wolf, K.Brigand, K.Spider],
      [K.Ogre, K.Troll, K.Harpy, K.Wraith],
      [K.HillGiant, K.Wyvern, K.Golem, K.Skeleton],
      [K.Wyrm, K.Lich],
    ];
    const seen = new Set<number>();
    for (const [key, seed] of DRAWN) {
      const m = country(key, seed), way = new Map(m.ways.map((w) => [w.site, w] as const));
      for (const [i, s] of m.sites.entries()) {
        if (s.guard < 0) continue;
        const w = way.get(i);
        // (A way is held as the deeper of the two regions it joins is, and between the rulers' ends as the deeps are.)
        const ring = w ? Math.max(m.regions[w.a]!.ring, m.regions[w.b]!.ring, m.regions[w.a]!.side !== m.regions[w.b]!.side ? RING.Deeps : 0) : m.regions[m.region[s.y * m.w + s.x]!]!.ring;
        const may = OWN.slice(0, ring + 1).flat();
        for (const g of GUARDS[s.guard]!) {
          seen.add(g.kind);
          expect(may.includes(g.kind), `${m.id}: ${def(g.kind).plural} at ${s.name}, ring ${ring}`).toBe(true);
        }
      }
      // The Tomb of Kings, on the middle tile: a Lich and its host.
      const tomb = m.sites.find((s) => s.x === (m.w - 1) / 2 && s.y === (m.h - 1) / 2)!;
      expect(GUARDS[tomb.guard]!.some((g) => g.kind === K.Lich), `${m.id}: the Tomb`).toBe(true);
      // Every ruler meets Giant Spiders at home, on its second mine; and every heart has an old Dragon on a hoard.
      const holds = (region: number, kind: number) => m.sites.some((s) => s.guard >= 0 && m.region[s.y * m.w + s.x] === region && GUARDS[s.guard]!.some((g) => g.kind === kind));
      expect(holds(1, K.Spider) && holds(2, K.Spider), `${m.id}: Giant Spiders at home`).toBe(true);
      expect(holds(0, K.Wyrm), `${m.id}: an old Dragon at the heart`).toBe(true);
    }
    // Between them, eight countries have every kind of wild thing there is.
    for (const kind of OWN.flat()) expect(seen.has(kind), def(kind as never).name).toBe(true);
  });

  it('gives every home what a ruler begins with, and every region its mine, in any country at all', () => {
    // Many countries, since the dice decide where things go: of the first 400 large ones drawn with the dice
    // alone, 17 had no mine near the town that nobody held, and the tests' own eight were not among them.
    for (const [key, many] of [['L', 60], ['H', 30]] as const) for (let seed = 201; seed <= 200 + many; seed++) {
      const m = country(key, seed), t = m.sites[0]!;
      const at = (r: number) => m.sites.filter((s) => m.region[s.y * m.w + s.x] === r && s.kind !== ST.Den);
      const home = at(1);
      expect(home.some((s) => s.kind === ST.Gold && s.guard < 0 && Math.hypot(s.x - t.x, s.y - t.y) <= 13.5), `${m.id}: a mine nobody holds, near the town`).toBe(true);
      expect(home.some((s) => s.kind === ST.Crystal), `${m.id}: crystal at home`).toBe(true);
      // (M8, gate 2) Timber by the town with nobody over it, and iron behind Goblins or Wolves.
      expect(home.some((s) => s.kind === ST.Sawmill && s.guard < 0 && Math.hypot(s.x - t.x, s.y - t.y) <= 14.5), `${m.id}: a sawmill nobody holds, near the town`).toBe(true);
      expect(home.some((s) => s.kind === ST.IronMine && (s.guard === 0 || s.guard === 1)), `${m.id}: iron at home`).toBe(true);
      expect(home.length, `${m.id}: places at home`).toBeGreaterThanOrEqual(12);
      // (M8, build 2) Giant Spiders on a mine at home, and an old Dragon on a hoard at the heart.
      expect(home.some((s) => s.kind === ST.Gold && s.guard >= 0 && GUARDS[s.guard]!.some((g) => g.kind === K.Spider)), `${m.id}: the Spiders' mine`).toBe(true);
      expect(at(0).some((s) => s.kind === ST.Chest && s.guard >= 0 && GUARDS[s.guard]!.some((g) => g.kind === K.Wyrm)), `${m.id}: a Dragon's hoard`).toBe(true);
      for (let r = 0; r < m.regions.length; r++) {
        expect(at(r).some((s) => s.kind === ST.Gold), `${m.id}: a gold mine in ${m.regions[r]!.name}`).toBe(true);
        if (m.regions[r]!.ring >= RING.Deeps) expect(at(r).some((s) => s.kind === ST.Crystal), `${m.id}: crystal in ${m.regions[r]!.name}`).toBe(true);
      }
      // And the twin of everything is where it should be.
      const n = m.w * m.h;
      for (let i = 0; i < n; i++) if (m.ground[i] !== m.ground[n - 1 - i]) throw new Error(`${m.id}: the ground at ${i} is not its twin's`);
    }
  });

  it('buries no more than there is to bury: every grave has one thing in it, and no two pairs of graves the same thing', () => {
    for (const [key, seed] of DRAWN) {
      const g = createRealm(seed, country(key, seed));
      const graves = g.sites.filter((s) => s.kind === ST.Barrow);
      expect(graves.length).toBeGreaterThan(6);
      for (const s of graves) expect(s.items.length, `${g.map.id}: ${s.name}`).toBe(1);
      for (const tier of [0, 1, 2]) {
        const things = graves.filter((s) => s.tier === tier && s.turn === 0).map((s) => s.items[0]!);
        expect(new Set(things).size, `${g.map.id}: tier ${tier}`).toBe(things.length);
        for (const i of things) expect(ARTIFACTS[i]!.tier).toBe(tier);
      }
    }
  });

  it('two rivals of one mind play mirror images of each other in it', () => {
    const g = createRealm(7, country('L', 7));
    // (Forty days: past the morning the bands come out, and through the first mines they mark and take back.)
    const bands: string[] = [];
    for (let d = 0; d < 40; d++) {
      for (const o of [...dawnOrders(g, 0, 1, 0), ...dawnOrders(g, 1, 1, 0)]) order(g, o);
      for (const e of runDay(g).events) if (e.t === 'band' || e.t === 'marked' || e.t === 'retaken') bands.push(e.t);
      const h0 = g.heroes.find((h) => h.owner === 0)!, h1 = g.heroes.find((h) => h.owner === 1)!;
      expect({ x: h1.x, y: h1.y }, `day ${g.day}`).toEqual({ x: g.map.w - 1 - h0.x, y: g.map.h - 1 - h0.y });
      expect(h1.army).toEqual(h0.army);
      expect(g.sides[1]!.gold).toBe(g.sides[0]!.gold);
      // Every place is as its twin is, the far side's flag for the near side's.
      for (const s of g.sites) {
        const t = g.sites.find((q) => q.x === g.map.w - 1 - s.x && q.y === g.map.h - 1 - s.y)!;
        expect([t.gone, t.guards, t.at, t.owner < 0 ? -1 : 1 - t.owner], `day ${g.day}: ${s.name} and ${t.name}`).toEqual([s.gone, s.guards, s.at, s.owner]);
      }
    }
    // And the bands did come out, each with its twin.
    expect(bands.filter((t) => t === 'band').length).toBeGreaterThanOrEqual(2);
    expect(bands.filter((t) => t === 'band').length % 2).toBe(0);
  });

  it('the rival finds its way about it: it looks, takes mines, opens a way out of its home, and never walks into wild things that beat it', () => {
    const g = createRealm(100, country('L', 100));
    const cleared = [0, 0];
    for (let d = 0; d < 36 && g.winner === -1; d++) {
      for (const o of [...dawnOrders(g, 0, 1, 1000), ...dawnOrders(g, 1, 1, 2000)]) order(g, o);
      for (const e of runDay(g).events) {
        if (e.t !== 'fight' || e.fight.site < 0) continue;
        const site = g.sites[e.fight.site]!, seat = e.fight.setup.seats.findIndex((s) => s.owner >= 0);
        // (Looking past a den for ground it had not seen, it used to walk into the den.)
        if (site.kind !== ST.Town) expect(e.fight.winner, `day ${g.day - 1}: ${site.name}`).toBe(seat);
        if (site.kind === ST.Den && e.fight.winner === seat) cleared[e.fight.setup.seats[seat]!.owner]!++;
      }
    }
    for (const p of [0, 1]) {
      expect(g.sites.filter((s) => (s.kind === ST.Gold || s.kind === ST.Crystal) && s.owner === p).length, `side ${p}'s mines`).toBeGreaterThanOrEqual(2);
      expect(cleared[p], `ways side ${p} has opened`).toBeGreaterThanOrEqual(1);
      // And it has seen most of its own home.
      const home = p + 1;
      let seen = 0, all = 0;
      for (let i = 0; i < g.map.w * g.map.h; i++) if (g.map.region[i] === home && g.map.ground[i] !== GR.Mountain && g.map.ground[i] !== GR.Water) {
        all++;
        seen += g.sides[p]!.seen[i]!;
      }
      expect(seen / all, `side ${p} has seen of the ground of its home`).toBeGreaterThan(0.85);
    }
  });

  it('plays the same game from the same seed', () => {
    const a = playRealm(5, 20, 1, 0, ['dino', 'green'], 'L');
    expect(playRealm(5, 20, 1, 0, ['dino', 'green'], 'L')).toEqual(a);
    expect(playRealm(5, 20, 1, 0, ['dino', 'green'], '').hash).not.toBe(a.hash);
  });

  it('is kept whole with the realm played in it, and wakes as it was, whatever countries a later build would make', () => {
    const g = createRealm(9, country('H', 9));
    for (let d = 0; d < 3; d++) runDay(g);
    const packed = packMap(g.map), back = unpackMap(JSON.parse(JSON.stringify(packed)))!;
    expect(sum(back)).toBe(sum(g.map));
    expect(back.sites).toEqual(g.map.sites);
    expect(back.roads).toEqual(g.map.roads);
    expect([back.id, back.name, back.labels, back.regions, back.ways]).toEqual([g.map.id, g.map.name, g.map.labels, g.map.regions, g.map.ways]);
    // Small enough to keep every morning.
    expect(JSON.stringify(packed).length).toBeLessThan(200_000);
    const kept = (land: boolean): SavedRealm => JSON.parse(JSON.stringify({
      v: 1, commit: 'x', level: 1, whim: 0, cam: { x: 0, y: 0, zoom: 40 }, sel: 0, land: land ? packed : undefined,
      realm: { ...g, map: g.map.id, sides: g.sides.map((s) => ({ ...s, seen: '', vis: '' })) },
    }));
    const woke = wake(kept(true))!;
    expect(sum(woke.map)).toBe(sum(g.map));
    expect(woke.sites.map((s) => [s.kind, s.x, s.y, s.guards])).toEqual(g.sites.map((s) => [s.kind, s.x, s.y, s.guards]));
    const next = structuredClone(g);
    woke.sides.forEach((s, i) => {
      s.seen = next.sides[i]!.seen.slice();
      s.vis = next.sides[i]!.vis.slice();
    });
    runDay(woke);
    runDay(next);
    expect(hashRealm(woke)).toBe(hashRealm(next));
    // A country that was not kept with its realm is not guessed at.
    expect(wake(kept(false))).toBe(null);
  });
});

const PINNED = [1201603343, 2294571033];
