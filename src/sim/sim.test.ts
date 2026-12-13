import { describe, expect, it } from 'vitest';
import { fight } from '../../lab/arena';
import { firstBreak, seatSwap } from '../../lab/fair';
import { playMatch } from '../../lab/match';
import { Bot } from '../ai/bot';
import { DEFS, FACTIONS, FACTION_LIST, FRENZY_FACTIONS, LEADERS, RULES, SK, SKILLS, SKILL_PICKS, TECH, def, isHall, leaderHp, picksWaiting, researchCost, skill, techBlurb, techLevel, tierOf, worth } from './data';
import { CLASSIC_MAPS, classicMap, twinRidges } from './map';
import { buildBlock, canPlace, createGame, hash, maxHp, researchBlock, schedule, spawn, tileIndex, visibleTo } from './state';
import { step } from './step';
import { makeView, power } from './view';
import { boost, forgetBoosts, speedOf } from './tech';
import { K, O, TILE, W, type Entity, type Faction, type Kind, type Player } from './types';

const run = (g: ReturnType<typeof createGame>, n: number) => { for (let i = 0; i < n; i++) step(g); };

describe('the map', () => {
  it('is the same turned half a circle', () => {
    const m = twinRidges();
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      expect(m.rock[y * m.w + x]).toBe(m.rock[(m.h - 1 - y) * m.w + (m.w - 1 - x)]);
      expect(m.high[y * m.w + x]).toBe(m.high[(m.h - 1 - y) * m.w + (m.w - 1 - x)]);
    }
    expect(m.bases.filter((b) => b.side === 0).length).toBe(m.bases.filter((b) => b.side === 1).length);
    const g = createGame(1);
    const ents = (k: number) => g.ents.filter((e) => e.kind === k).map((e) => `${e.x},${e.y},${e.amount}`).sort();
    const turned = (k: number) => g.ents.filter((e) => e.kind === k).map((e) => `${m.w * TILE - e.x},${m.h * TILE - e.y},${e.amount}`).sort();
    for (const k of [K.Pile, K.Cell, K.Tower]) expect(ents(k)).toEqual(turned(k));
    expect(ents(K.Cell).length).toBe(10);
    expect(ents(K.Tower).length).toBe(4);
  });

  it('has a ramp up onto each ridge, and a main that is high ground', () => {
    const g = createGame(1);
    const m = g.map;
    const from = m.bases[0]!;
    const field = g.nav.field(99998, () => [(from.hy + 5) * m.w + from.hx + 5]);
    const top = 19 * m.w + 52; // on top of the north-west ridge
    expect(m.high[top]).toBe(1);
    expect(field[top]).toBeLessThan(0xffff);
    expect(field[(m.h - 1 - 19) * m.w + (m.w - 1 - 52)]).toBeLessThan(0xffff);
    expect(m.high[(from.hy + 1) * m.w + from.hx + 1]).toBe(1);
    expect(m.high[58 * m.w + 30]).toBe(0); // the ramp itself is low
    const nat = m.bases[1]!;
    expect(m.high[(nat.hy + 1) * m.w + nat.hx + 1]).toBe(0);
  });

  it('lets a Worker walk from every base to every other', () => {
    const g = createGame(1);
    const from = g.map.bases[0]!;
    const field = g.nav.field(99999, () => [(from.hy + 5) * g.map.w + from.hx + 5]);
    for (const b of g.map.bases) expect(field[(b.hy + 5 > g.map.h - 1 ? b.hy - 1 : b.hy + 5) * g.map.w + b.hx + 1]).toBeLessThan(0xffff);
  });
  for (const { id, name, make } of CLASSIC_MAPS) {
    it(`${name}: the same turned half a circle, every base laid out whole on open ground and walkable from either main`, () => {
      const m = make();
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        expect(m.rock[y * m.w + x]).toBe(m.rock[(m.h - 1 - y) * m.w + (m.w - 1 - x)]);
        expect(m.high[y * m.w + x]).toBe(m.high[(m.h - 1 - y) * m.w + (m.w - 1 - x)]);
      }
      expect(m.bases.filter((b) => b.side === 0).length).toBe(m.bases.filter((b) => b.side === 1).length);
      const g = createGame(1, classicMap(id), ['green', 'dino']);
      // Each side's main is high ground, and a Headquarters fits on every site, its piles and packs all on open tiles.
      for (const side of [0, 1]) {
        const main = m.bases.find((b) => b.side === side && b.tier === 0)!;
        expect(m.high[(main.hy + 1) * m.w + main.hx + 1]).toBe(1);
      }
      for (const b of m.bases) {
        for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) expect(m.rock[(b.hy + dy) * m.w + b.hx + dx], `${name} ${b.name} ${b.side}`).toBe(0);
        for (const p of b.piles) expect(m.rock[p.ty * m.w + p.tx], `${name} ${b.name} pile`).toBe(0);
        for (const c of b.cells) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) expect(m.rock[(c.ty + dy) * m.w + c.tx + dx]).toBe(0);
      }
      for (const side of [0, 1]) {
        const from = m.bases.find((b) => b.side === side && b.tier === 0)!;
        const field = g.nav.field(99990 + side, () => [(from.hy + 5) * m.w + from.hx + 5]);
        for (const b of m.bases) expect(field[(b.hy + 5 > m.h - 1 ? b.hy - 1 : b.hy + 5) * m.w + b.hx + 1], `${name}: ${b.name} of side ${b.side} from side ${side}`).toBeLessThan(0xffff);
      }
      // The opponent can play the map: two copies play a few minutes and each finishes a second base (which may
      // not stand for long: it is a fight).
      const bots = [new Bot(0, 3, { faction: 'green', foe: 'dino' }), new Bot(1, 4, { faction: 'dino', foe: 'green' })];
      const bases = [0, 0];
      while (g.tick < 3000 && g.winner === -1) {
        for (const b of bots) for (const c of b.think(makeView(g, b.p))) schedule(g, c);
        step(g);
        for (const ev of g.events) if (ev.t === 'done' && isHall(ev.kind)) bases[ev.owner]!++;
      }
      expect(bases, `${name}: second bases finished`).toEqual([expect.any(Number), expect.any(Number)]);
      for (const side of [0, 1]) expect(bases[side], `${name}: side ${side}'s second base`).toBeGreaterThan(0);
    });
  }
});

describe('economy', () => {
  it('Workers haul Blocks without being told', () => {
    const g = createGame(1);
    run(g, 300);
    expect(g.players[0]!.blocks).toBeGreaterThan(200);
    expect(g.players[0]!.blocks).toBe(g.players[1]!.blocks);
  });

  it('a base has work for about 12 Workers', () => {
    const rate = (workers: number) => {
      const g = createGame(1);
      for (let i = 8; i < workers; i++) schedule(g, { t: 'train', p: 0, kind: K.Worker });
      g.players[0]!.blocks = 5000;
      run(g, 1500);
      const before = g.players[0]!.stats.gathered;
      run(g, 600);
      return g.players[0]!.stats.gathered - before;
    };
    const twelve = rate(12), twenty = rate(20);
    expect(twelve).toBeGreaterThan(600);
    expect(twenty).toBeLessThan(twelve * 1.25);
  });

  it('training costs Blocks and supply, and a full cap refuses', () => {
    const g = createGame(1);
    g.players[0]!.blocks = 100000;
    for (let i = 0; i < 60; i++) {
      schedule(g, { t: 'train', p: 0, kind: K.Worker });
      run(g, 110);
    }
    expect(g.players[0]!.supply).toBe(g.players[0]!.cap);
    expect(g.players[0]!.cap).toBe(def(K.HQ).provides);
  });
});

describe('a Brutal opponent', () => {
  it('earns a quarter more on every load, in whole numbers with the hundredths kept, and nobody else anything', () => {
    const g = createGame(1, undefined, ['green', 'green'], [0, RULES.brutalBonus]);
    run(g, 1800);
    const [a, b] = g.players as [Player, Player];
    // Both sides hauled the same (the map and the rules are fair); only the Brutal side was paid more for it.
    expect(b.stats.gathered).toBe(a.stats.gathered);
    expect(a.stats.gathered).toBeGreaterThan(300);
    expect(a.blocks).toBe(RULES.startBlocks + a.stats.gathered);
    expect(a.bonusLeft).toEqual([0, 0]);
    const extra = (b.stats.gathered * RULES.brutalBonus - b.bonusLeft[0]) / 100;
    expect(Number.isInteger(extra)).toBe(true);
    expect(b.blocks).toBe(RULES.startBlocks + b.stats.gathered + extra);
    expect(b.bonusLeft[0]).toBeLessThan(100);
  });
  it('takes the bonus as a command would be taken: clamped to whole percents from 0 to 100', () => {
    const g = createGame(1, undefined, ['green', 'green'], [-5, 250.7]);
    expect(g.players.map((p) => p.bonus)).toEqual([0, 100]);
    expect(createGame(1).players.map((p) => p.bonus)).toEqual([0, 0]);
  });
});

describe('conceding', () => {
  it('ends a Classic match on the next tick, for the other side; two sides conceding together both lose', () => {
    const g = createGame(1);
    run(g, 50);
    schedule(g, { t: 'concede', p: 1 });
    step(g);
    expect(g.winner).toBe(0);
    const h = createGame(1);
    schedule(h, { t: 'concede', p: 0 });
    schedule(h, { t: 'concede', p: 1 });
    step(h);
    expect(h.winner).toBe(-2);
  });
  it('is not a way out of a Frenzy round, and a concession from nobody is nothing', () => {
    const g = createGame(3, undefined, ['green', 'dino', 'green', 'dino']);
    schedule(g, { t: 'concede', p: 2 });
    schedule(g, { t: 'concede', p: 7 });
    run(g, 5);
    expect(g.winner).toBe(-1);
    expect(g.players.some((p) => p.out)).toBe(false);
    const h = createGame(1);
    schedule(h, { t: 'concede', p: 2 });
    schedule(h, { t: 'concede', p: -1 });
    run(h, 5);
    expect(h.winner).toBe(-1);
  });
});

describe('Batteries', () => {
  const rich = () => {
    const g = createGame(1);
    g.players[0]!.blocks = 5000;
    g.players[0]!.gas = 5000;
    return g;
  };

  it('a Refinery goes on a battery pack and nowhere else', () => {
    const g = rich();
    expect(canPlace(g, 0, K.Refinery, 6, 62)).toBe(true);
    expect(canPlace(g, 0, K.Refinery, 13, 53)).toBe(false);
    expect(canPlace(g, 0, K.Barracks, 6, 62)).toBe(false);
    schedule(g, { t: 'build', p: 0, kind: K.Refinery, tx: 13, ty: 53 });
    schedule(g, { t: 'build', p: 0, kind: K.Refinery, tx: 6, ty: 62 });
    schedule(g, { t: 'build', p: 0, kind: K.Refinery, tx: 6, ty: 62 });
    run(g, 2);
    expect(g.ents.filter((e) => e.kind === K.Refinery).length).toBe(1);
    expect(canPlace(g, 0, K.Refinery, 6, 62)).toBe(false);
  });

  it('takes three Workers and brings Batteries in', () => {
    const g = rich();
    g.players[0]!.gas = 0;
    schedule(g, { t: 'build', p: 0, kind: K.Refinery, tx: 6, ty: 62 });
    run(g, def(K.Refinery).time + 400);
    const r = g.ents.find((e) => e.kind === K.Refinery)!;
    expect(r.built).toBe(true);
    expect(g.ents.filter((e) => e.kind === K.Worker && e.pile === r.id).length).toBe(RULES.perRefinery);
    const before = g.players[0]!.gas;
    expect(before).toBeGreaterThan(0);
    run(g, 600);
    // Three Workers bring in something like 180 Batteries a minute.
    const perMinute = g.players[0]!.gas - before;
    expect(perMinute).toBeGreaterThan(140);
    expect(perMinute).toBeLessThan(220);
    expect(g.players[0]!.stats.gathered2).toBe(g.players[0]!.gas);
  });

  it('the pack outlives its Refinery, cancelled or destroyed', () => {
    const g = rich();
    schedule(g, { t: 'build', p: 0, kind: K.Refinery, tx: 6, ty: 62 });
    run(g, 2);
    const site = g.ents.find((e) => e.kind === K.Refinery)!;
    schedule(g, { t: 'cancel', p: 0, id: site.id });
    run(g, 2);
    expect(g.players[0]!.blocks).toBe(5000);
    expect(canPlace(g, 0, K.Refinery, 6, 62)).toBe(true);
    expect(g.nav.isBlocked(6, 62)).toBe(true);
    schedule(g, { t: 'build', p: 0, kind: K.Refinery, tx: 6, ty: 62 });
    run(g, def(K.Refinery).time + 100);
    const r = g.ents.find((e) => e.kind === K.Refinery)!;
    expect(r.built).toBe(true);
    r.hp = 0;
    run(g, 2);
    expect(g.ents.some((e) => e.kind === K.Refinery)).toBe(false);
    expect(canPlace(g, 0, K.Refinery, 6, 62)).toBe(true);
    run(g, 200);
    expect(g.ents.filter((e) => e.owner === 0 && e.kind === K.Worker && e.cargo === 1 && e.carry === 0).length).toBe(0);
  });

  it('new buildings and units need what comes before them, and cost Batteries', () => {
    const g = rich();
    schedule(g, { t: 'build', p: 0, kind: K.Factory, tx: 13, ty: 53 });
    run(g, 2);
    expect(g.ents.some((e) => e.kind === K.Factory)).toBe(false);
    const at = (tx: number, ty: number) => [(tx + 1.5) * TILE, (ty + 1.5) * TILE] as const;
    spawn(g, K.Barracks, 0, ...at(13, 53));
    spawn(g, K.Factory, 0, ...at(17, 53));
    schedule(g, { t: 'build', p: 0, kind: K.Heavy, tx: 13, ty: 61 });
    run(g, 2);
    expect(g.ents.some((e) => e.kind === K.Heavy)).toBe(false); // no Armory yet
    schedule(g, { t: 'train', p: 0, kind: K.Jugger });
    schedule(g, { t: 'train', p: 0, kind: K.Tank });
    run(g, 2);
    const f = g.ents.find((e) => e.kind === K.Factory)!;
    expect(f.queue).toEqual([K.Tank]);
    expect(g.players[0]!.gas).toBe(5000 - def(K.Tank).gas);
    g.players[0]!.gas = 0;
    schedule(g, { t: 'train', p: 0, kind: K.Tank });
    run(g, 2);
    expect(f.queue.length).toBe(1);
    spawn(g, K.Armory, 0, ...at(13, 61));
    spawn(g, K.Heavy, 0, ...at(17, 61));
    g.players[0]!.gas = 1000;
    schedule(g, { t: 'train', p: 0, kind: K.Jugger });
    run(g, 2);
    expect(f.queue).toEqual([K.Tank, K.Jugger]);
  });

  it('research is bought a level at a time at the Armory, and changes what a hit does', () => {
    const g = rich();
    schedule(g, { t: 'research', p: 0, kind: K.Weapons });
    run(g, 2);
    expect(g.players[0]!.blocks).toBe(5000); // no Armory
    const lab = spawn(g, K.Armory, 0, 14.5 * TILE, 54.5 * TILE);
    schedule(g, { t: 'research', p: 0, kind: K.Weapons });
    schedule(g, { t: 'research', p: 0, kind: K.Weapons });
    schedule(g, { t: 'research', p: 0, kind: K.Trooper });
    run(g, 2);
    expect(lab.studies).toEqual([K.Weapons]);
    run(g, researchCost(K.Weapons, 0).time);
    expect(g.players[0]!.weapons).toBe(1);
    // The second level waits for the second tier.
    schedule(g, { t: 'research', p: 0, kind: K.Weapons });
    run(g, 2);
    expect(lab.studies.length).toBe(0);
    g.players[0]!.tech[K.TierG - 100] = 1;
    schedule(g, { t: 'research', p: 0, kind: K.Weapons });
    run(g, researchCost(K.Weapons, 1).time + 2);
    expect(g.players[0]!.weapons).toBe(2);
    schedule(g, { t: 'research', p: 0, kind: K.Weapons });
    run(g, 2);
    expect(lab.studies.length).toBe(0);
    expect(g.players[0]!.gas).toBe(5000 - researchCost(K.Weapons, 0).gas - researchCost(K.Weapons, 1).gas);

    // Ten Troopers shoot one Tank for five seconds: with research, more of it is gone; with its armour, less.
    const shot = (weapons: number, armour: number) => {
      const h = createGame(1);
      h.players[0]!.weapons = weapons;
      h.players[1]!.armour = armour;
      for (let i = 0; i < 10; i++) spawn(h, K.Trooper, 0, 55 * TILE, (46 + i * 0.6) * TILE);
      const tank = spawn(h, K.Tank, 1, 59 * TILE, 49 * TILE);
      tank.mode = O.Hold;
      run(h, 50);
      return def(K.Tank).hp - tank.hp;
    };
    const plain = shot(0, 0);
    expect(shot(2, 0)).toBeGreaterThan(plain * 1.25);
    expect(shot(0, 2)).toBeLessThan(plain * 0.85);
    expect(shot(2, 2)).toBeGreaterThan(plain * 0.95);
  });
});

describe('supply, recycling and the late game', () => {
  const rich = (factions: [Faction, Faction] = ['green', 'green']) => {
    const g = createGame(1, undefined, factions);
    g.players[0]!.blocks = 20000;
    g.players[0]!.gas = 20000;
    return g;
  };
  const mine = (g: ReturnType<typeof createGame>, kind: number, p = 0) => g.ents.filter((e) => e.owner === p && e.kind === kind);

  it('supply tops out at 200: five Headquarters, and a sixth adds nothing', () => {
    const g = rich();
    for (let i = 0; i < 4; i++) spawn(g, K.HQ, 0, (20 + i * 5) * TILE, 40 * TILE);
    run(g, 1);
    expect(g.players[0]!.cap).toBe(5 * def(K.HQ).provides);
    expect(g.players[0]!.cap).toBe(RULES.supplyMax);
    spawn(g, K.HQ, 0, 40 * TILE, 40 * TILE);
    run(g, 1);
    expect(g.players[0]!.cap).toBe(200);
  });

  it('a recycled Worker walks home, frees its supply at once and gives back half its price, and is no loss', () => {
    const g = rich();
    run(g, 60);
    const before = g.players[0]!.supply;
    const blocks = g.players[0]!.blocks - g.players[0]!.stats.gathered;
    schedule(g, { t: 'recycle', p: 0, n: 2 });
    run(g, 2);
    expect(g.players[0]!.supply).toBe(before - 2);
    // One already at the door is taken back at once; the rest are on their way.
    expect(mine(g, K.Worker).filter((e) => e.ws === W.Recycled).length + RULES.startWorkers - mine(g, K.Worker).length).toBe(2);
    run(g, 200);
    expect(mine(g, K.Worker).length).toBe(RULES.startWorkers - 2);
    expect(g.players[0]!.stats.lostUnits).toBe(0);
    // Half of 50 each, on top of whatever the other six and the two loads brought in.
    expect(g.players[0]!.blocks - blocks - g.players[0]!.stats.gathered).toBe(2 * Math.trunc((def(K.Worker).cost * RULES.recycleRefund) / 100));
  });

  it('the Workers with least to do go first, never one that is building, and nonsense is ignored', () => {
    const g = rich();
    // Twelve Workers on six piles: four more than the piles serve well.
    for (let i = 0; i < 4; i++) spawn(g, K.Worker, 0, 9 * TILE, 52 * TILE);
    run(g, 120);
    schedule(g, { t: 'build', p: 0, kind: K.Barracks, tx: 13, ty: 53 });
    run(g, 3);
    const builder = mine(g, K.Worker).find((e) => e.ws === W.ToSite || e.ws === W.Build)!;
    expect(builder).toBeDefined();
    for (const n of [0, -1, 1.5, Number.NaN]) schedule(g, { t: 'recycle', p: 0, n });
    run(g, 2);
    expect(mine(g, K.Worker).some((e) => e.ws === W.Recycled)).toBe(false);
    schedule(g, { t: 'recycle', p: 0, n: 30 });
    run(g, 2);
    expect(builder.ws).not.toBe(W.Recycled);
    expect(mine(g, K.Worker).filter((e) => e.ws === W.Recycled).length).toBe(mine(g, K.Worker).length - 1);
    // Recycling in Frenzy is nothing: it has no Workers.
    const f = createGame(1, undefined, ['green', 'dino', 'green', 'dino']);
    const h = hash(f);
    schedule(f, { t: 'recycle', p: 0, n: 3 });
    const f2 = createGame(1, undefined, ['green', 'dino', 'green', 'dino']);
    run(f, 20);
    run(f2, 20);
    expect(hash(f)).toBe(hash(f2));
    expect(h).toBeGreaterThan(0);
  });

  it('a Gatherer is recycled at a Nest the same way', () => {
    const g = rich(['dino', 'green']);
    run(g, 60);
    schedule(g, { t: 'recycle', p: 0, n: 1 });
    run(g, 250);
    expect(mine(g, K.Gatherer).length).toBe(RULES.startWorkers - 1);
    expect(g.players[0]!.stats.lostUnits).toBe(0);
  });

  it('the Tech tab has fourteen items a faction, each studied at its own building once what it needs stands', () => {
    for (const f of FACTION_LIST) {
      expect(FACTIONS[f].tech.length).toBe(14);
      expect(FACTIONS[f].tech[0]).toBe(FACTIONS[f].tier);
      // No more than eight to a tier besides the tier itself: a page of the Tech tab holds nine buttons.
      for (const n of [1, 2, 3]) expect(FACTIONS[f].tech.filter((k) => k !== FACTIONS[f].tier && def(k).tier === n).length).toBeLessThanOrEqual(7);
      for (const k of FACTIONS[f].tech) {
        expect(def(k).madeAt).toBeDefined();
        expect(FACTIONS[f].buildings).toContain(def(k).madeAt);
      }
    }
    const g = rich();
    const at = (tx: number, ty: number) => [(tx + 1.5) * TILE, (ty + 1.5) * TILE] as const;
    const rax = spawn(g, K.Barracks, 0, ...at(13, 53));
    schedule(g, { t: 'research', p: 0, kind: K.LongRifles });
    run(g, 2);
    expect(rax.studies).toEqual([]); // no Armory
    spawn(g, K.Armory, 0, ...at(17, 53));
    schedule(g, { t: 'research', p: 0, kind: K.LongRifles });
    schedule(g, { t: 'research', p: 0, kind: K.AcidSpit }); // the other faction's
    run(g, 2);
    expect(rax.studies).toEqual([K.LongRifles]);
    run(g, def(K.LongRifles).time);
    expect(techLevel(g.players[0]!, K.LongRifles)).toBe(1);
    expect(boost(g, 0, K.Trooper).range).toBe(TILE);
    expect(boost(g, 1, K.Trooper).range).toBe(0);
    schedule(g, { t: 'research', p: 0, kind: K.LongRifles });
    run(g, 2);
    expect(rax.studies).toEqual([]); // one level only
  });

  it('Weapons and Armour have a third level, which waits for the third tier', () => {
    const g = rich();
    const lab = spawn(g, K.Armory, 0, 14.5 * TILE, 54.5 * TILE);
    g.players[0]!.weapons = 2;
    g.players[0]!.tech[K.TierG - 100] = 1;
    schedule(g, { t: 'research', p: 0, kind: K.Weapons });
    run(g, 2);
    expect(lab.studies).toEqual([]);
    expect(researchBlock(g, 0, K.Weapons)).toBe('Level 3 needs tier 3');
    g.players[0]!.tech[K.TierG - 100] = 2;
    schedule(g, { t: 'research', p: 0, kind: K.Weapons });
    run(g, researchCost(K.Weapons, 2).time + 3);
    expect(g.players[0]!.weapons).toBe(3);
    schedule(g, { t: 'research', p: 0, kind: K.Weapons });
    run(g, 2);
    expect(lab.studies).toEqual([]);
  });

  it('a tier is studied at a Headquarters, and opens the buildings and research that wait for it', () => {
    for (const f of FACTION_LIST) {
      const g = rich([f, f]);
      const F = FACTIONS[f], pl = g.players[0]!;
      const hall = mine(g, F.hall)[0]!;
      const at = (tx: number, ty: number) => [(tx + 1.5) * TILE, (ty + 1.5) * TILE] as const;
      const second = F.buildings.filter((k) => def(k).tier === 2), third = F.buildings.filter((k) => def(k).tier === 3);
      expect([second.length, third.length]).toEqual([2, 1]);
      expect(third[0]).toBe(F.top);
      expect(tierOf(pl)).toBe(1);
      // Nothing to study a tier with until the first army building stands.
      expect(researchBlock(g, 0, F.tier)).toBe(`Needs a ${def(F.first).name}`);
      spawn(g, F.first, 0, ...at(13, 53));
      expect(buildBlock(g, 0, second[0]!)).toBe('Needs tier 2');
      schedule(g, { t: 'build', p: 0, kind: second[0]!, tx: 17, ty: 53 });
      run(g, 1);
      expect(g.events.some((e) => e.t === 'refused' && e.why === 'Needs tier 2 first')).toBe(true);
      run(g, 1);
      expect(mine(g, second[0]!).length).toBe(0);
      schedule(g, { t: 'research', p: 0, kind: F.tier });
      run(g, 2);
      expect(hall.studies).toEqual([F.tier]);
      expect(pl.blocks).toBe(20000 - researchCost(F.tier, 0).cost);
      // A Headquarters goes on training while it studies.
      schedule(g, { t: 'train', p: 0, kind: F.worker });
      run(g, researchCost(F.tier, 0).time + 1);
      expect(tierOf(pl)).toBe(2);
      expect(g.ents.filter((e) => e.owner === 0 && (e.kind === F.worker || e.kind === K.Egg)).length).toBeGreaterThan(RULES.startWorkers);
      for (const k of second) expect(buildBlock(g, 0, k)).toBe('');
      // The third tier waits for the research building, and the top building for the third tier.
      expect(researchBlock(g, 0, F.tier)).toBe(`Needs ${'AEIOU'.includes(def(F.lab).name[0]!) ? 'an' : 'a'} ${def(F.lab).name}`);
      spawn(g, F.lab, 0, ...at(21, 53));
      for (const k of second) spawn(g, k, 0, ...at(13 + 4 * second.indexOf(k), 48));
      expect(buildBlock(g, 0, F.top)).toBe('Needs tier 3');
      schedule(g, { t: 'research', p: 0, kind: F.tier });
      run(g, researchCost(F.tier, 1).time + 3);
      expect(tierOf(pl)).toBe(3);
      expect(buildBlock(g, 0, F.top)).toBe('');
      expect(researchBlock(g, 0, F.tier)).toBe('Tier 3 is the top tier');
      // What each tier brings to study is refused below it and allowed at it.
      const h = rich([f, f]);
      for (const k of F.buildings) if (!isHall(k) && k !== F.refinery) spawn(h, k, 0, (10 + 4 * F.buildings.indexOf(k)) * TILE, 44.5 * TILE);
      for (const k of F.tech) {
        if (k === F.tier || def(k).levels > 1) continue;
        expect(researchBlock(h, 0, k)).toBe(def(k).tier > 1 ? `Needs tier ${def(k).tier}` : '');
      }
      h.players[0]!.tech[F.tier - 100] = 2;
      for (const k of F.tech) if (k !== F.tier) expect(researchBlock(h, 0, k)).toBe('');
      expect(techBlurb(F.tier)).toContain(`the ${def(second[0]!).name}`);
      expect(techBlurb(F.tier)).toContain(`the ${def(F.top).name}`);
    }
    // A match of Frenzy has no tiers: nothing waits for one.
    expect(makeView(createGame(1, undefined, ['green', 'dino', 'green', 'dino']), 0).tier).toBe(3);
  });

  it('the higher tiers\' research does what it says', () => {
    const on = (g: ReturnType<typeof createGame>, k: Kind, p = 0) => { g.players[p]!.tech[k - 100] = 1; forgetBoosts(g.players[p]!); };
    const g = createGame(1, undefined, ['green', 'dino']);
    on(g, K.Engines); on(g, K.Sidearms); on(g, K.Plate); on(g, K.Rockets);
    on(g, K.Legs, 1); on(g, K.Teeth, 1); on(g, K.Jaws, 1); on(g, K.Talons, 1);
    const tank = spawn(g, K.Tank, 0, 20 * TILE, 40 * TILE), bronto = spawn(g, K.Bronto, 1, 100 * TILE, 30 * TILE);
    expect(speedOf(g, tank)).toBe(Math.trunc((def(K.Tank).speed * 115) / 100));
    expect(speedOf(g, bronto)).toBe(Math.trunc((def(K.Bronto).speed * 115) / 100));
    expect(speedOf(g, spawn(g, K.Trooper, 0, 21 * TILE, 40 * TILE))).toBe(def(K.Trooper).speed);
    expect([boost(g, 0, K.Runner).dmg, boost(g, 0, K.Gunship).dmg, boost(g, 0, K.Jugger).taken, boost(g, 0, K.Flak).taken]).toEqual([25, 20, 15, 15]);
    expect([boost(g, 1, K.Raptor).dmg, boost(g, 1, K.Ptero).dmg, boost(g, 1, K.Rex).dmg, boost(g, 1, K.Bronto).dmg]).toEqual([25, 20, 15, 15]);
    // And nothing for the other side's units of the same kind.
    expect(boost(g, 1, K.Tank).speed).toBe(0);
  });

  /** Ten Troopers of side 0 shoot a Tank of side 1 that holds still, with some research set first. */
  const volley = (setup: (h: ReturnType<typeof createGame>) => void, gap = 4, kind: Kind = K.Trooper, n = 10) => {
    const h = createGame(1);
    setup(h);
    for (const pl of h.players) forgetBoosts(pl);
    for (let i = 0; i < n; i++) spawn(h, kind, 0, 55 * TILE, (46 + i * 0.6) * TILE).mode = O.Hold;
    const tank = spawn(h, K.Tank, 1, (55 + gap) * TILE + def(K.Tank).radius + def(kind).range, 49 * TILE);
    tank.mode = O.Hold;
    run(h, 50);
    return def(K.Tank).hp - tank.hp;
  };

  it('Long Rifles reach a tile further, Heavy Shells hit harder, and Thick Skulls and Concrete take less', () => {
    // Out of reach by half a tile without Long Rifles, in reach with them.
    const set = (k: Kind, p = 0) => (h: ReturnType<typeof createGame>) => { h.players[p]!.tech[k - 100] = 1; };
    expect(volley(() => {}, 0.5)).toBe(0);
    expect(volley(set(K.LongRifles), 0.5)).toBeGreaterThan(0);
    const plain = volley(() => {}, -1, K.Tank, 3);
    expect(volley(set(K.HeavyShells), -1, K.Tank, 3)).toBeGreaterThanOrEqual(Math.floor(plain * 1.18));
    // Concrete: a Turret under the same fire loses less.
    const turret = (concrete: boolean) => {
      const h = createGame(1);
      if (concrete) h.players[1]!.tech[K.Concrete - 100] = 1;
      forgetBoosts(h.players[1]!);
      for (let i = 0; i < 2; i++) spawn(h, K.Lancer, 0, 55 * TILE, (47 + i * 0.6) * TILE).mode = O.Hold;
      const t = spawn(h, K.Turret, 1, 55 * TILE + def(K.Lancer).range + def(K.Turret).radius - TILE, 48 * TILE);
      run(h, 40);
      expect(t.hp).toBeGreaterThan(0);
      return def(K.Turret).hp - t.hp;
    };
    expect(turret(true)).toBeLessThan(turret(false) * 0.75);
  });

  it('Swift Feet and the wings make what they name faster, and nothing else; Helmets make infantry take less', () => {
    const g = rich(['dino', 'green']);
    const raptor = spawn(g, K.Raptor, 0, 20 * TILE, 40 * TILE), horn = spawn(g, K.Horn, 0, 22 * TILE, 40 * TILE);
    const before = speedOf(g, raptor);
    g.players[0]!.tech[K.SwiftFeet - 100] = 1;
    forgetBoosts(g.players[0]!);
    expect(speedOf(g, raptor)).toBe(Math.trunc((def(K.Raptor).speed * (100 + TECH[K.SwiftFeet]!.speed!)) / 100));
    expect(speedOf(g, raptor)).toBeGreaterThan(before);
    expect(speedOf(g, horn)).toBe(def(K.Horn).speed);
    // Ten Troopers lose less of a Tank's fire with Helmets.
    const shelled = (helmets: boolean) => {
      const h = createGame(1);
      if (helmets) h.players[1]!.tech[K.Helmets - 100] = 1;
      forgetBoosts(h.players[1]!);
      const tank = spawn(h, K.Tank, 0, 55 * TILE, 48 * TILE);
      tank.mode = O.Hold;
      const men = Array.from({ length: 10 }, (_, i) => spawn(h, K.Trooper, 1, 55 * TILE + def(K.Tank).range - TILE, (45 + i * 0.6) * TILE));
      for (const m of men) m.mode = O.Hold;
      run(h, 60);
      return men.reduce((s2, m) => s2 + def(K.Trooper).hp - Math.max(0, m.hp), 0);
    };
    expect(shelled(true)).toBeLessThan(shelled(false));
  });

  it('Field Repair mends a unit left alone, a little each second; a unit still under fire does not mend', () => {
    const g = rich();
    const t = spawn(g, K.Tank, 0, 20 * TILE, 40 * TILE);
    t.hp = 100;
    run(g, 100);
    expect(t.hp).toBe(100);
    g.players[0]!.tech[K.FieldRepair - 100] = 1;
    forgetBoosts(g.players[0]!);
    t.hurt = g.tick;
    run(g, RULES.mendWait - 5);
    expect(t.hp).toBe(100);
    run(g, 100);
    expect(t.hp).toBeGreaterThan(100);
    expect(t.hp).toBeLessThanOrEqual(def(K.Tank).hp);
    run(g, 3000);
    expect(t.hp).toBe(def(K.Tank).hp);
  });

  it('Big Loads and Big Mouths bring in a Block more a trip', () => {
    for (const [f, k] of [['green', K.BigLoads], ['dino', K.BigMouths]] as const) {
      const take = (on: boolean) => {
        const g = createGame(1, undefined, [f, f]);
        if (on) g.players[0]!.tech[k - 100] = 1;
        forgetBoosts(g.players[0]!);
        run(g, 900);
        return g.players[0]!.stats.gathered;
      };
      expect(take(true)).toBeGreaterThan(take(false) * 1.12);
    }
  });
});

describe('heroes and armies', () => {
  type G = ReturnType<typeof createGame>;
  const heroOf = (g: G, p: number, army = 0) => g.ents.find((e) => e.owner === p && e.lead === army + 1)!;
  const put = (e: Entity, tx: number, ty: number) => {
    e.x = e.px = e.ax = e.dx = Math.round(tx * TILE);
    e.y = e.py = e.ay = e.dy = Math.round(ty * TILE);
    return e;
  };
  const troop = (g: G, p: number, group: number, tx: number, ty: number, kind: Kind = K.Trooper) => {
    const u = spawn(g, kind, p, Math.round(tx * TILE), Math.round(ty * TILE));
    u.group = group;
    return u;
  };

  it('an opponent sizes a hero up as a real fighter, more with each level and less when it is hurt, though it costs nothing', () => {
    const g = createGame(1, undefined, ['green', 'dino']);
    const cap = heroOf(g, 0), alpha = heroOf(g, 1);
    expect(worth(K.Captain)).toBe(0);
    expect([power(cap), power(alpha)]).toEqual([RULES.heroPower + RULES.heroPowerPer, RULES.heroPower + RULES.heroPowerPer]);
    cap.lvl = 5;
    cap.hp = maxHp(cap);
    expect(power(cap)).toBe(RULES.heroPower + 5 * RULES.heroPowerPer);
    cap.hp = Math.trunc(maxHp(cap) / 2);
    expect(power(cap)).toBe(Math.round(((RULES.heroPower + 5 * RULES.heroPowerPer) * cap.hp) / maxHp(cap)));
    // Frenzy's heroes are sized up as they always were.
    const f = createGame(1, undefined, ['green', 'dino', 'green', 'dino']);
    expect(power(f.ents.find((e) => e.kind === K.Captain)!)).toBe(0);
  });

  it('each side starts with a level 1 hero leading its first army, on open ground on every map, and it takes no supply', () => {
    for (const { id } of CLASSIC_MAPS) {
      const g = createGame(1, classicMap(id), ['green', 'dino']);
      const a = heroOf(g, 0), b = heroOf(g, 1);
      expect(a.kind).toBe(K.Captain);
      expect(b.kind).toBe(K.Alpha);
      for (const h of [a, b]) {
        expect([h.lvl, h.group, h.hp]).toEqual([1, 0, leaderHp(h.kind, 1)]);
        expect(g.nav.blockedAt(h.x, h.y)).toBe(false);
      }
      // The far side's stands where the near side's would, turned half a circle about its own Headquarters.
      const hq = (p: number) => g.ents.find((e) => e.owner === p && isHall(e.kind))!;
      expect([a.x - hq(0).x, a.y - hq(0).y]).toEqual([hq(1).x - b.x, hq(1).y - b.y]);
      run(g, 1);
      expect(g.players[0]!.supply).toBe(RULES.startWorkers);
    }
  });

  it("a hero's own army, near it, hits harder and takes less, more with each level; another army gets nothing", () => {
    // Ten Troopers shoot a Barracks, which does not shoot back.
    const dealt = (group: number, lvl: number) => {
      const g = createGame(1);
      const h = put(heroOf(g, 0), 52, 49);
      h.lvl = lvl;
      h.mode = O.Hold;
      for (let i = 0; i < 10; i++) troop(g, 0, group, 55, 46 + i * 0.6).mode = O.Hold;
      const rax = spawn(g, K.Barracks, 1, 59.5 * TILE, 49.5 * TILE);
      run(g, 120);
      return def(K.Barracks).hp - rax.hp;
    };
    const plain = dealt(2, 1);
    expect(plain).toBeLessThan(def(K.Barracks).hp);
    expect(dealt(0, 1)).toBeGreaterThan(plain);
    expect(dealt(0, 8)).toBeGreaterThanOrEqual(Math.floor((plain * (100 + 8 * RULES.auraDmg)) / 100) - 10);
    expect(dealt(2, 8)).toBe(plain);
    // A Turret shoots a Tank, which takes less in an army whose hero is near.
    const taken = (group: number, lvl: number) => {
      const g = createGame(1);
      const foe = put(heroOf(g, 1), 62.5, 49);
      foe.lvl = lvl;
      foe.mode = O.Hold;
      spawn(g, K.Turret, 0, 55 * TILE, 49 * TILE);
      const tank = troop(g, 1, group, 59, 49, K.Tank);
      tank.mode = O.Hold;
      run(g, 60);
      return def(K.Tank).hp - tank.hp;
    };
    expect(taken(0, 8)).toBeLessThan(taken(2, 8) * 0.9);
    expect(taken(0, 8)).toBeGreaterThan(0);
  });

  it('a hero is the last thing a soldier aims at: one with a soldier in reach shoots the soldier', () => {
    const g = createGame(1);
    const foe = put(heroOf(g, 1), 58, 49);
    foe.mode = O.Hold;
    const man = troop(g, 1, 2, 59.5, 49), mine = troop(g, 0, 2, 55, 49);
    man.mode = mine.mode = O.Hold;
    run(g, 12);
    expect(mine.tgt).toBe(man.id);
    expect(foe.hp).toBe(leaderHp(K.Captain, 1));
    // With no soldier there, the hero is shot at like anything else.
    man.hp = 0;
    run(g, 12);
    expect(mine.tgt).toBe(foe.id);
  });

  it('every weapon takes a hero at face value: a Lancer does it no more harm than its plain shot, a Trooper no less, and neither is drawn to it', () => {
    const shot = (kind: Kind) => {
      const g = createGame(1);
      const foe = put(heroOf(g, 1), 58, 49);
      foe.mode = O.Hold;
      const mine = troop(g, 0, 2, 54, 49, kind);
      mine.mode = O.Hold;
      const full = foe.hp;
      for (let i = 0; i < 40 && foe.hp === full; i++) step(g);
      return full - foe.hp;
    };
    // Against anything else armoured a Lancer does 170% and a Trooper 50%.
    expect(def(K.Captain).cls).toBe(def(K.Tank).cls);
    expect(shot(K.Lancer)).toBe(def(K.Lancer).dmg);
    expect(shot(K.Trooper)).toBe(def(K.Trooper).dmg);
    // A Lancer with a hero four tiles off and a Trooper seven tiles off shoots the Trooper, poor target though it is.
    const g = createGame(1);
    const foe = put(heroOf(g, 1), 58, 49);
    const man = troop(g, 1, 2, 61, 49), mine = troop(g, 0, 2, 54, 49, K.Lancer);
    foe.mode = man.mode = mine.mode = O.Hold;
    run(g, 12);
    expect(mine.tgt).toBe(man.id);
  });

  it('a hero learns from soldiers and heroes that fall near it, not from Workers or buildings', () => {
    const g = createGame(1);
    const h = put(heroOf(g, 0), 54, 49);
    const worker = spawn(g, K.Worker, 1, 56 * TILE, 49 * TILE), hut = spawn(g, K.Barracks, 1, 57 * TILE, 52 * TILE);
    worker.hp = hut.hp = 0;
    step(g);
    expect([h.lvl, h.xp]).toEqual([1, 0]);
    const man = troop(g, 1, 2, 56, 49);
    man.hp = 0;
    step(g);
    expect(h.xp).toBe(worth(K.Trooper));
    // A fallen hero teaches by its level.
    const foe = put(heroOf(g, 1), 56, 50);
    foe.lvl = 2;
    foe.hp = 0;
    step(g);
    expect(h.lvl * 1000 + h.xp).toBe(worth(K.Trooper) + 2 * RULES.heroBounty >= RULES.heroXp ? 2000 + worth(K.Trooper) + 2 * RULES.heroBounty - RULES.heroXp : 1000 + worth(K.Trooper) + 2 * RULES.heroBounty);
  });

  it('a hero learns from enemies that fall near it, and each level makes it tougher', () => {
    const g = createGame(1);
    const h = put(heroOf(g, 0), 54, 49);
    for (let i = 0; i < 6; i++) troop(g, 0, 0, 55, 47 + i * 0.6, K.Tank);
    for (let i = 0; i < 12; i++) troop(g, 1, 2, 59, 46 + i * 0.5).mode = O.Hold;
    const before = h.hp;
    let levels = 0;
    for (let i = 0; i < 400; i++) {
      step(g);
      levels += g.events.filter((e) => e.t === 'level' && e.owner === 0).length;
    }
    // Twelve Troopers are worth 600: 250 of it for level 2, and 350 toward the 500 that level 3 needs.
    expect(g.ents.filter((e) => e.owner === 1 && e.kind === K.Trooper).length).toBe(0);
    expect([h.lvl, h.xp, levels]).toEqual([2, 600 - RULES.heroXp, 1]);
    expect(maxHp(h)).toBe(leaderHp(K.Captain, 2));
    expect(h.hp).toBeGreaterThan(before - 60);
    // The other side's hero, far away at home, learnt nothing.
    expect(heroOf(g, 1).lvl).toBe(1);
  });

  it('a hero picks one of two skills at each level after the first, and keeps them through a fall', () => {
    const g = createGame(1);
    const h = put(heroOf(g, 0), 54, 49);
    expect(SKILL_PICKS.length).toBe(RULES.heroLevels - 1);
    expect(picksWaiting(h)).toBe(0);
    schedule(g, { t: 'skill', p: 0, army: 0, pick: 0 });
    run(g, 2);
    expect(h.skills).toEqual([]); // nothing to pick at level 1
    h.lvl = 3;
    expect(picksWaiting(h)).toBe(2);
    // The first pick is Offence or Defence; the second Logistics or Leadership. A pick that is neither 0 nor 1 is ignored.
    schedule(g, { t: 'skill', p: 0, army: 0, pick: 2 });
    schedule(g, { t: 'skill', p: 0, army: 1, pick: 0 }); // no hero leads the second army
    schedule(g, { t: 'skill', p: 1, army: 0, pick: 0 }); // the other side's hero has nothing to pick
    run(g, 2);
    expect(picksWaiting(h)).toBe(2);
    expect(heroOf(g, 1).skills).toEqual([]);
    schedule(g, { t: 'skill', p: 0, army: 0, pick: 1 });
    run(g, 1);
    expect([skill(h, SK.offence), skill(h, SK.defence), picksWaiting(h)]).toEqual([0, 1, 1]);
    expect(g.events.some((e) => e.t === 'skill' && e.owner === 0 && e.skill === SK.defence)).toBe(true);
    schedule(g, { t: 'skill', p: 0, army: 0, pick: 0 });
    run(g, 2);
    expect([skill(h, SK.logistics), skill(h, SK.leadership), picksWaiting(h)]).toEqual([1, 0, 0]);
    // Two picks sent on one tick are two picks, taken in turn.
    h.lvl = 6;
    h.hp = maxHp(h);
    schedule(g, { t: 'skill', p: 0, army: 0, pick: 1 }); // Learning
    schedule(g, { t: 'skill', p: 0, army: 0, pick: 1 }); // Defence again
    run(g, 2);
    expect([skill(h, SK.learning), skill(h, SK.defence), picksWaiting(h)]).toEqual([1, 2, 1]);
    // Vitality is health at once.
    const before = maxHp(h);
    schedule(g, { t: 'skill', p: 0, army: 0, pick: 1 });
    run(g, 2);
    expect(maxHp(h)).toBe(Math.trunc((before * (100 + SKILLS[SK.vitality].per)) / 100));
    expect(maxHp(h)).toBe(leaderHp(K.Captain, 6, 1));
    expect(h.hp).toBe(maxHp(h));
    // It falls, and comes back with what it had learnt.
    const learnt = [...h.skills];
    h.hp = 0;
    step(g);
    expect(g.players[0]!.bench[0]!.skills).toEqual(learnt);
    run(g, RULES.heroBack + RULES.heroBackPer * 6 + 2);
    expect(heroOf(g, 0).skills).toEqual(learnt);
    expect(maxHp(heroOf(g, 0))).toBe(leaderHp(K.Captain, 6, 1));
  });

  it('each skill does what it says for the hero\'s own army, and for no other', () => {
    // Ten Troopers of army 0 shoot a Tank that holds still, beside their hero, with a skill or without.
    const volley = (set: (h: Entity, foe: Entity) => void, far = false) => {
      const g = createGame(1);
      const h = put(heroOf(g, 0), far ? 30 : 54, 49);
      h.mode = O.Hold;
      set(h, heroOf(g, 1));
      for (let i = 0; i < 10; i++) troop(g, 0, 0, 55, 46 + i * 0.6).mode = O.Hold;
      const tank = troop(g, 1, 0, 59, 49, K.Tank);
      tank.mode = O.Hold;
      put(heroOf(g, 1), far ? 110 : 60, 50).mode = O.Hold;
      run(g, 50);
      return def(K.Tank).hp - tank.hp;
    };
    const plain = volley(() => {});
    const offence = volley((h) => { h.skills[SK.offence] = 3; });
    expect(offence).toBeGreaterThan(plain * 1.08);
    expect(volley((h) => { h.skills[SK.offence] = 3; }, true)).toBe(volley(() => {}, true)); // a hero far away adds nothing
    expect(volley((_, foe) => { foe.skills[SK.defence] = 3; })).toBeLessThan(plain * 0.95);

    // Logistics: the army marches faster, the Reserve and the other side do not; Leadership: felt from further off.
    const g = createGame(1);
    const h = put(heroOf(g, 0), 54, 49);
    const man = troop(g, 0, 0, 55, 49), spare = troop(g, 0, RULES.reserve, 56, 49), foe = troop(g, 1, 0, 100, 30);
    h.skills[SK.logistics] = 2;
    step(g);
    expect(speedOf(g, man)).toBe(Math.trunc((def(K.Trooper).speed * (100 + 2 * SKILLS[SK.logistics].per)) / 100));
    expect(speedOf(g, h)).toBe(Math.trunc((def(K.Captain).speed * (100 + 2 * SKILLS[SK.logistics].per)) / 100));
    expect([speedOf(g, spare), speedOf(g, foe)]).toEqual([def(K.Trooper).speed, def(K.Trooper).speed]);
    // A fallen hero's army marches at its own pace again.
    h.hp = 0;
    run(g, 2);
    expect(speedOf(g, man)).toBe(def(K.Trooper).speed);

    // First aid: a hurt soldier of the army, left alone near its hero, mends; one far off, or of the Reserve, does not.
    const a = createGame(1);
    const doc = put(heroOf(a, 0), 30, 40);
    doc.skills[SK.firstAid] = 1;
    const near = troop(a, 0, 0, 31, 40, K.Tank), away = troop(a, 0, 0, 60, 40, K.Tank), home = troop(a, 0, RULES.reserve, 32, 41, K.Tank);
    for (const u of [near, away, home]) { u.hp = 100; u.mode = O.Hold; }
    run(a, RULES.mendWait + 60);
    expect(near.hp).toBeGreaterThan(100);
    expect([away.hp, home.hp]).toEqual([100, 100]);

    // Learning: more from every fight. Treasure hunting: more in a chest taken with the hero near.
    const b = createGame(1);
    const quick = put(heroOf(b, 0), 54, 49);
    quick.skills[SK.learning] = 1;
    const dead = troop(b, 1, 2, 56, 49);
    dead.hp = 0;
    step(b);
    expect(quick.xp).toBe(Math.trunc((worth(K.Trooper) * (100 + SKILLS[SK.learning].per)) / 100));
    const chest = (hunt: number, withHero: boolean) => {
      const c = createGame(1);
      const camp = c.camps[0]!;
      const hero = put(heroOf(c, 0), camp.x / TILE + (withHero ? 1 : 40), camp.y / TILE + 3);
      hero.skills[SK.treasure] = hunt;
      const start = c.players[0]!.blocks;
      camp.harm[0] = 10;
      for (const e of c.ents) if (e.camp === camp.id + 1) e.hp = 0;
      step(c);
      return c.players[0]!.blocks - start;
    };
    const small = RULES.campLoot[0]![0];
    expect(chest(0, true)).toBe(small);
    expect(chest(1, true)).toBe(Math.trunc((small * (100 + SKILLS[SK.treasure].per)) / 100));
    expect(chest(1, false)).toBe(small);
  });

  it('the opponent picks a skill as soon as its hero has one to pick, by its plan', () => {
    for (const scheme of ['rush', 'fortress'] as const) {
      const g = createGame(4);
      const bots = [new Bot(0, 7, { scheme }), new Bot(1, 8, { scheme })];
      heroOf(g, 0).lvl = 4;
      for (let i = 0; i < 40; i++) {
        for (const b of bots) for (const c of b.think(makeView(g, b.p))) schedule(g, c);
        step(g);
      }
      const h = heroOf(g, 0);
      expect(picksWaiting(h)).toBe(0);
      // A plan that goes forward takes the first of each pair; one that builds up at home, the second.
      const want = scheme === 'rush' ? [SK.offence, SK.logistics, SK.firstAid] : [SK.defence, SK.leadership, SK.learning];
      for (const k of want) expect(skill(h, k)).toBe(1);
    }
  });

  it('a fallen hero comes back at a Headquarters after a wait, at the level it had, leading the same army', () => {
    const g = createGame(1);
    const h = put(heroOf(g, 0), 54, 49);
    h.lvl = 3;
    h.hp = 0;
    step(g);
    expect(g.ents.includes(h)).toBe(false);
    expect(g.events.some((e) => e.t === 'hero' && !e.up && e.owner === 0)).toBe(true);
    expect(g.players[0]!.bench).toHaveLength(1);
    const wait = RULES.heroBack + RULES.heroBackPer * 3;
    run(g, wait - 2);
    expect(g.ents.some((e) => e.owner === 0 && e.lead > 0)).toBe(false);
    run(g, 3);
    const back = heroOf(g, 0);
    const hq = g.ents.find((e) => e.owner === 0 && e.kind === K.HQ)!;
    expect([back.lvl, back.group, back.hp]).toEqual([3, 0, leaderHp(K.Captain, 3)]);
    expect(Math.hypot(back.x - hq.x, back.y - hq.y)).toBeLessThan(5 * TILE);
    expect(g.players[0]!.bench).toHaveLength(0);
  });

  it('a fallen hero comes back at a Headquarters with no enemy at its door, if there is one', () => {
    const g = createGame(1);
    const main = g.ents.find((e) => e.owner === 0 && e.kind === K.HQ)!;
    // A second Headquarters at the natural, and the hero falls beside it with enemy soldiers all round.
    const nat = spawn(g, K.HQ, 0, 42 * TILE, 63 * TILE);
    nat.built = true;
    const h = put(heroOf(g, 0), 46, 61);
    for (let i = 0; i < 4; i++) troop(g, 1, 2, 47 + i * 0.6, 60).mode = O.Hold;
    h.hp = 0;
    run(g, 1 + RULES.heroBack + RULES.heroBackPer + 2);
    let back = heroOf(g, 0);
    expect(Math.hypot(back.x - main.x, back.y - main.y)).toBeLessThan(5 * TILE);
    // With the natural quiet again it comes back there, nearest where it fell.
    for (const e of g.ents) if (e.owner === 1 && e.kind === K.Trooper) e.hp = 0;
    put(back, 46, 61).hp = 0;
    run(g, 1 + RULES.heroBack + RULES.heroBackPer + 2);
    back = heroOf(g, 0);
    expect(Math.hypot(back.x - nat.x, back.y - nat.y)).toBeLessThan(5 * TILE);
    // And if every Headquarters has enemies at its door, at the nearest all the same.
    for (let i = 0; i < 3; i++) {
      troop(g, 1, 2, 47 + i * 0.6, 60).mode = O.Hold;
      troop(g, 1, 2, main.x / TILE + 5 + i * 0.6, main.y / TILE - 4).mode = O.Hold;
    }
    put(back, 46, 61).hp = 0;
    run(g, 1 + RULES.heroBack + RULES.heroBackPer + 2);
    back = heroOf(g, 0);
    expect(back).toBeDefined();
    expect(Math.hypot(back.x - nat.x, back.y - nat.y)).toBeLessThan(5 * TILE);
  });

  it('a second and a third hero are hired at the Headquarters, each dearer, each for the next army; a fourth is refused', () => {
    const g = createGame(1);
    const pl = g.players[0]!;
    pl.blocks = 5000;
    pl.gas = 5000;
    schedule(g, { t: 'train', p: 0, kind: K.Alpha }); // the other faction's
    schedule(g, { t: 'train', p: 0, kind: K.Captain });
    run(g, 2);
    expect([pl.blocks, pl.gas]).toEqual([5000 - RULES.heroPrice[1]![0], 5000 - RULES.heroPrice[1]![1]]);
    run(g, RULES.heroTime + 2);
    expect(heroOf(g, 0, 1).lvl).toBe(1);
    schedule(g, { t: 'train', p: 0, kind: K.Captain });
    schedule(g, { t: 'train', p: 0, kind: K.Captain });
    run(g, RULES.heroTime + 4);
    expect(g.ents.filter((e) => e.owner === 0 && e.lead > 0).map((e) => e.lead).sort()).toEqual([1, 2, 3]);
    expect(pl.gas).toBe(5000 - RULES.heroPrice[1]![1] - RULES.heroPrice[2]![1]);
    // A hero cannot be moved to another army.
    schedule(g, { t: 'assign', p: 0, from: 0, to: 3, kind: 0, count: 0 });
    run(g, 2);
    expect(heroOf(g, 0).group).toBe(0);
  });

  it('reinforcements walk to their hero, wherever it goes, and fall in when they reach it', () => {
    const g = createGame(1);
    const h = put(heroOf(g, 0), 46, 66);
    const men = Array.from({ length: 6 }, (_, i) => troop(g, 0, RULES.reserve, 13 + (i % 3), 52 + Math.floor(i / 3)));
    schedule(g, { t: 'assign', p: 0, from: RULES.reserve, to: 0, kind: 0, count: 0 });
    run(g, 2);
    expect(men.every((u) => u.join === 1 && u.group === 0)).toBe(true);
    run(g, 100);
    // The hero moves on before they arrive: they change course for where it is now.
    put(h, 36, 66);
    run(g, 600);
    expect(men.every((u) => u.join === 0)).toBe(true);
    for (const u of men) expect(Math.hypot(u.x - h.x, u.y - h.y)).toBeLessThan(RULES.joinReach + 2 * TILE);
  });

  it('a side that says where its new units go has them join that army: each walks to its hero and falls in; one that never says gathers them as before', () => {
    const g = createGame(1);
    g.players[0]!.blocks = 5000;
    g.players[1]!.blocks = 5000;
    schedule(g, { t: 'build', p: 0, kind: K.Barracks, tx: 13, ty: 53 });
    schedule(g, { t: 'build', p: 1, kind: K.Barracks, tx: g.map.w - 13 - def(K.Barracks).size, ty: g.map.h - 53 - def(K.Barracks).size });
    // Player 0 says Army 1 (what the app says for a player on the first tick); player 1, like the opponent, says nothing.
    schedule(g, { t: 'rally', p: 0, group: 0 });
    run(g, def(K.Barracks).time + 80);
    expect([g.players[0]!.fallIn, g.players[1]!.fallIn]).toEqual([true, false]);
    // Both heroes are away at their Naturals.
    const h = put(heroOf(g, 0), 46, 66);
    put(heroOf(g, 1), g.map.w - 1 - 46, g.map.h - 1 - 66);
    for (const p of [0, 1]) for (let i = 0; i < 2; i++) schedule(g, { t: 'train', p, kind: K.Trooper });
    run(g, def(K.Trooper).time + 10);
    const first = (p: number) => g.ents.filter((e) => e.owner === p && e.kind === K.Trooper);
    expect(first(0).map((u) => [u.group, u.join])).toEqual([[0, 1]]);
    expect(first(1).map((u) => [u.group, u.join])).toEqual([[0, 0]]);
    run(g, def(K.Trooper).time + 700);
    const men = first(0);
    expect(men.length).toBe(2);
    expect(men.every((u) => u.join === 0)).toBe(true);
    for (const u of men) expect(Math.hypot(u.x - h.x, u.y - h.y)).toBeLessThan(RULES.joinReach + 2 * TILE);
    // The side that never said: its soldiers gathered by their Barracks, a long way from their hero.
    const h1 = heroOf(g, 1);
    for (const u of first(1)) expect(Math.hypot(u.x - h1.x, u.y - h1.y)).toBeGreaterThan(20 * TILE);
    // Sent to the Reserve, a new unit waits at home.
    schedule(g, { t: 'rally', p: 0, group: RULES.reserve });
    schedule(g, { t: 'train', p: 0, kind: K.Trooper });
    run(g, def(K.Trooper).time + 60);
    const kept = g.ents.find((e) => e.owner === 0 && e.kind === K.Trooper && e.group === RULES.reserve)!;
    expect(kept.join).toBe(0);
    expect(Math.hypot(kept.x - 15 * TILE, kept.y - 55 * TILE)).toBeLessThan(10 * TILE);
    // Sent to an army whose hero has fallen, it gathers as it always did: nobody walks across the map to nobody.
    schedule(g, { t: 'rally', p: 0, group: 0 });
    h.hp = 0;
    run(g, 2);
    schedule(g, { t: 'train', p: 0, kind: K.Trooper });
    run(g, def(K.Trooper).time + 10);
    const late = g.ents.filter((e) => e.owner === 0 && e.kind === K.Trooper && e.group === 0 && !men.includes(e));
    expect(late.length).toBe(1);
    expect(late[0]!.join).toBe(0);
  });

  it('the Reserve answers an attack on its side by itself and walks back after; units told to hold, and armies, stay put', () => {
    const g = createGame(1);
    const guards = Array.from({ length: 5 }, (_, i) => troop(g, 0, RULES.reserve, 13 + i * 0.7, 52));
    const posts = guards.map((u) => [u.x, u.y]);
    const army = troop(g, 0, 1, 13, 54), held = troop(g, 0, RULES.reserve, 15, 54);
    held.mode = O.Hold;
    // A Barracks out by the natural, and a Runner come to knock it down.
    const rax = spawn(g, K.Barracks, 0, 34.5 * TILE, 60.5 * TILE);
    const raider = troop(g, 1, 2, 36.6, 60.5, K.Runner);
    run(g, 30);
    expect(rax.hp).toBeLessThan(def(K.Barracks).hp);
    expect(guards.every((u) => u.guard === 1)).toBe(true);
    let ticks = 0;
    while (raider.hp > 0 && ticks++ < 600) step(g);
    expect(raider.hp).toBeLessThanOrEqual(0);
    run(g, 600);
    guards.forEach((u, i) => {
      expect(u.guard).toBe(0);
      expect(Math.hypot(u.x - posts[i]![0]!, u.y - posts[i]![1]!)).toBeLessThan(2 * TILE);
    });
    for (const u of [army, held]) expect(Math.hypot(u.x - u.ax, u.y - u.ay)).toBeLessThan(TILE);
    expect(Math.hypot(army.x - 13 * TILE, army.y - 54 * TILE)).toBeLessThan(TILE);
  });

  it('is fair to both sides: mirrored Reserves, raids and reinforcements stay mirror images', () => {
    const g = createGame(1);
    const W = g.map.w * TILE, H = g.map.h * TILE;
    const both = (kind: Kind, owner: number, group: number, tx: number, ty: number) => {
      const x = Math.round(tx * TILE), y = Math.round(ty * TILE);
      const a = spawn(g, kind, owner, x, y), b = spawn(g, kind, 1 - owner, W - x, H - y);
      a.group = b.group = group;
    };
    for (let i = 0; i < 5; i++) both(K.Trooper, 0, RULES.reserve, 13.3 + i * 0.7, 52.3);
    for (let i = 0; i < 4; i++) both(K.Lancer, 0, RULES.reserve, 13.3 + i * 0.7, 53.3);
    both(K.Barracks, 0, -1, 34.5, 60.5);
    for (let i = 0; i < 3; i++) both(K.Runner, 1, 2, 36.6, 59.7 + i * 0.6);
    for (let t = 0; t < 900; t++) {
      if (t === 250) for (const p of [0, 1]) schedule(g, { t: 'assign', p, from: RULES.reserve, to: 0, kind: K.Lancer, count: 0 });
      if (t === 300) {
        schedule(g, { t: 'order', p: 0, group: 0, mode: O.Attack, x: 30 * TILE, y: 56 * TILE });
        schedule(g, { t: 'order', p: 1, group: 0, mode: O.Attack, x: W - 30 * TILE, y: H - 56 * TILE });
      }
      step(g);
      const key = (e: Entity, flip: boolean) => `${e.kind}:${flip ? W - e.x : e.x}:${flip ? H - e.y : e.y}:${e.hp}:${e.guard}:${e.join}`;
      const mine = g.ents.filter((e) => e.owner === 0).map((e) => key(e, false)).sort();
      const theirs = g.ents.filter((e) => e.owner === 1).map((e) => key(e, true)).sort();
      expect(theirs, `tick ${g.tick}`).toEqual(mine);
    }
  });
});

describe('camps and flags', () => {
  type G = ReturnType<typeof createGame>;
  const army = (g: G, p: number, n: number, tx: number, ty: number, kind: Kind = K.Trooper) =>
    Array.from({ length: n }, (_, i) => {
      const e = spawn(g, kind, p, Math.round((tx + (i % 4) * 0.7) * TILE), Math.round((ty + Math.floor(i / 4) * 0.7) * TILE));
      e.group = 2;
      return e;
    });
  const guardsOf = (g: G, camp: number) => g.ents.filter((e) => e.camp === camp + 1);

  it('every Classic map has its camps and Watchtowers on open ground, each the twin of one across the map, and all can be walked to', () => {
    for (const { id } of CLASSIC_MAPS) {
      const g = createGame(1, classicMap(id));
      const m = g.map, Wd = m.w * TILE, Ht = m.h * TILE;
      expect(g.camps.length, id).toBe(6);
      expect(g.camps.map((c) => c.tier), id).toEqual([0, 1, 2, 0, 1, 2]);
      const from = m.bases[0]!;
      const field = g.nav.field(99997, () => [(from.hy + 5) * m.w + from.hx + 5]);
      for (const c of g.camps) {
        // The chest's tile is open and can be walked to; no guard stands on rock, a pile or another guard.
        const tx = Math.floor(c.x / TILE), ty = Math.floor(c.y / TILE);
        expect(m.rock[ty * m.w + tx], `${id} camp ${c.id}`).toBe(0);
        expect(field[ty * m.w + tx], `${id} camp ${c.id}`).toBeLessThan(0xffff);
        const twin = g.camps[(c.id + 3) % 6]!;
        expect([twin.x, twin.y, twin.tier, twin.turn], id).toEqual([Wd - c.x, Ht - c.y, c.tier, 2 - c.turn]);
        const mine = guardsOf(g, c.id), theirs = guardsOf(g, twin.id);
        expect(mine.length).toBe([3, 3, 5][c.tier]);
        expect(c.left).toBe(mine.length);
        mine.forEach((e, i) => {
          expect([theirs[i]!.kind, theirs[i]!.x, theirs[i]!.y], id).toEqual([e.kind, Wd - e.x, Ht - e.y]);
          const size = def(e.kind).size, x0 = Math.floor((e.x - (size * TILE) / 2) / TILE), y0 = Math.floor((e.y - (size * TILE) / 2) / TILE);
          for (let y = y0; y < y0 + size; y++) for (let x = x0; x < x0 + size; x++) expect(m.rock[y * m.w + x], `${id} guard at ${x},${y}`).toBe(0);
        });
      }
      const tiles = new Set<number>();
      for (const e of g.ents) if (e.camp > 0 || e.kind === K.Tower || e.kind === K.Pile || e.kind === K.Cell || def(e.kind).building) {
        const size = Math.max(1, def(e.kind).size), x0 = Math.floor((e.x - (size * TILE) / 2) / TILE), y0 = Math.floor((e.y - (size * TILE) / 2) / TILE);
        for (let y = y0; y < y0 + size; y++) for (let x = x0; x < x0 + size; x++) {
          expect(tiles.has(y * m.w + x), `${id}: two things on ${x},${y}`).toBe(false);
          tiles.add(y * m.w + x);
        }
      }
      // Every Watchtower can be stood beside, and the ones with a camp at their foot know it.
      const towers = g.ents.filter((e) => e.kind === K.Tower);
      expect(towers.length, id).toBe(id === 'twin' ? 4 : 2);
      for (const t of towers) {
        const tx = Math.floor(t.x / TILE), ty = Math.floor(t.y / TILE);
        expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => field[(ty + dy!) * m.w + tx + dx!]! < 0xffff), `${id} tower ${tx},${ty}`).toBe(true);
        expect(t.site, `${id} tower ${tx},${ty}`).toBeGreaterThan(0);
        expect(g.camps[t.site - 1]!.tier).toBeGreaterThan(0);
      }
    }
    // A Frenzy round has none of it.
    expect(createGame(1, undefined, ['green', 'dino', 'green', 'dino']).camps.length).toBe(0);
  });

  it('guards keep to themselves until an army is sent at them: nobody is shot for walking by, and nobody goes looking for them unasked', () => {
    const g = createGame(1);
    const c = g.camps[0]!;
    // Soldiers standing right beside the camp are left alone, and leave it alone.
    const men = army(g, 0, 4, c.x / TILE + 4, c.y / TILE - 2);
    const at = men.map((e) => e.x);
    run(g, 80);
    expect(men.map((e) => e.x)).toEqual(at);
    expect(men.every((e) => e.hp === def(K.Trooper).hp)).toBe(true);
    expect(guardsOf(g, 0).every((e) => e.hp === def(e.kind).hp)).toBe(true);
    // Sent somewhere else nearby (further from the chest than a camp's own ground), they still leave it alone.
    schedule(g, { t: 'order', p: 0, group: 2, mode: O.Attack, x: c.x + 6 * TILE, y: c.y - 5 * TILE });
    run(g, 80);
    expect(guardsOf(g, 0).every((e) => e.hp === def(e.kind).hp)).toBe(true);
    expect(c.wake).toBe(0);
    // Sent to the camp, they take it on; the guards wake and shoot back; soldiers of the same side standing
    // near are shot at too, and turn on the guards themselves.
    const idle = spawn(g, K.Trooper, 0, c.x - 4 * TILE, c.y + 3 * TILE);
    idle.group = 3;
    schedule(g, { t: 'order', p: 0, group: 2, mode: O.Attack, x: c.x, y: c.y });
    run(g, 60);
    expect(men.some((e) => g.byId.get(e.tgt)?.camp === 1)).toBe(true);
    expect(c.wake).toBeGreaterThan(g.tick);
    run(g, 60);
    expect(guardsOf(g, 0).some((e) => e.hp < def(e.kind).hp) || c.left < 3).toBe(true);
    expect(men.some((e) => e.hp < def(K.Trooper).hp) || idle.hp < def(K.Trooper).hp).toBe(true);
    // Left alone again, the guards go back to sleep.
    const h = createGame(1), d = h.camps[0]!;
    const one = spawn(h, K.Trooper, 0, d.x + 5 * TILE, d.y - 2 * TILE);
    one.group = 2;
    one.hp = 100000;
    schedule(h, { t: 'order', p: 0, group: 2, mode: O.Attack, x: d.x, y: d.y });
    run(h, 60);
    expect(d.wake).toBeGreaterThan(h.tick);
    schedule(h, { t: 'order', p: 0, group: 2, mode: O.Move, x: d.x + 30 * TILE, y: d.y - 2 * TILE });
    run(h, RULES.campAwake + 80);
    expect(h.tick).toBeGreaterThan(d.wake);
    const hp = one.hp;
    run(h, 30);
    expect(one.hp).toBe(hp);
    // Guards leave Workers and buildings alone even when woken, and a Turret leaves guards alone.
    const worker = spawn(h, K.Worker, 0, d.x + 3 * TILE, d.y - TILE), turret = spawn(h, K.Turret, 0, d.x + 4 * TILE, d.y + 3 * TILE);
    d.wake = h.tick + 200;
    run(h, 60);
    expect([worker.hp, turret.hp]).toEqual([def(K.Worker).hp, def(K.Turret).hp]);
    // Every weapon does a guard its plain harm: a Lancer's shot is worth 40% against other light things.
    const k = createGame(1), f = k.camps[0]!;
    const lancer = spawn(k, K.Lancer, 0, f.x + 5 * TILE, f.y - 2 * TILE);
    lancer.group = 2;
    lancer.hp = 100000;
    schedule(k, { t: 'order', p: 0, group: 2, mode: O.Attack, x: f.x, y: f.y });
    for (let i = 0; i < 80 && guardsOf(k, 0).every((e) => e.hp === def(e.kind).hp); i++) step(k);
    expect(def(K.Sentry).hp - Math.min(...guardsOf(k, 0).map((e) => e.hp))).toBe(def(K.Lancer).dmg);
  });

  it('when the last guard falls the chest goes to the side that did the most harm, and a hero that was there learns from every guard', () => {
    const g = createGame(1);
    const c = g.camps[0]!;
    const hero = g.ents.find((e) => e.owner === 0 && e.lead === 1)!;
    hero.x = hero.px = c.x + 6 * TILE;
    hero.y = hero.py = c.y;
    hero.dx = hero.x;
    hero.dy = hero.y;
    hero.mode = O.Hold;
    army(g, 0, 12, c.x / TILE + 5, c.y / TILE - 2);
    const [b0, g0] = [g.players[0]!.stats.loot, g.players[0]!.gas];
    schedule(g, { t: 'order', p: 0, group: 2, mode: O.Attack, x: c.x, y: c.y });
    const seen: string[] = [];
    for (let i = 0; i < 600 && c.taken === -1; i++) {
      step(g);
      for (const ev of g.events) if (ev.t === 'loot') seen.push(`${ev.owner}:${ev.camp}:${ev.blocks}:${ev.gas}`);
    }
    expect([c.left, c.taken]).toEqual([0, 0]);
    expect(c.harm[0]).toBe(3 * def(K.Sentry).hp);
    expect(c.harm[1]).toBe(0);
    expect(g.players[0]!.stats.loot - b0).toBe(RULES.campLoot[0]![0]);
    expect(g.players[0]!.gas - g0).toBe(RULES.campLoot[0]![1]);
    expect(seen).toEqual([`0:0:${RULES.campLoot[0]![0]}:${RULES.campLoot[0]![1]}`]);
    expect(hero.lvl * 1000 + hero.xp).toBe(1000 + 3 * worth(K.Sentry));
    // The guards' ground is open again.
    expect(g.nav.isBlocked(Math.floor(c.x / TILE), Math.floor(c.y / TILE) - 2)).toBe(false);
    // Two sides that did the same harm share the chest.
    const d = g.camps[1]!;
    const before = [g.players[0]!.blocks, g.players[1]!.blocks, g.players[0]!.gas, g.players[1]!.gas];
    d.harm = [500, 500];
    for (const e of guardsOf(g, 1)) e.hp = 0;
    step(g);
    expect(d.taken).toBe(-2);
    const earned = (p: number) => g.players[p]!.stats.loot;
    expect(earned(1)).toBe((RULES.campLoot[1]![0] + RULES.campLoot[1]![1]) / 2);
    expect(g.players[1]!.gas - before[3]!).toBe(RULES.campLoot[1]![1] / 2);
    expect(g.players[0]!.gas - before[2]!).toBe(RULES.campLoot[1]![1] / 2);
  });

  it('guards left alone wind themselves up again, and a Watchtower with guards at its foot cannot be flagged', () => {
    const g = createGame(1);
    const giant = g.ents.find((e) => e.kind === K.Giant)!;
    giant.hp = 100;
    giant.hurt = g.tick;
    run(g, RULES.campMendWait - 10);
    expect(giant.hp).toBe(100);
    run(g, 30);
    expect(giant.hp).toBeGreaterThan(100);
    run(g, 400);
    expect(giant.hp).toBe(def(K.Giant).hp);
    const tower = g.ents.find((e) => e.kind === K.Tower)!;
    const man = spawn(g, K.Trooper, 0, tower.x, tower.y - TILE);
    man.mode = O.Hold;
    man.hp = 100000;
    run(g, RULES.flagTicks + 10);
    expect([tower.busy, tower.lvl]).toEqual([1, 0]);
    for (const e of g.ents) if (e.camp === tower.site) e.hp = 0;
    run(g, RULES.flagTicks + 4);
    expect(tower.lvl).toBe(1);
  });

  it('is fair to both sides: two armies that take twin camps the same way stay mirror images, guards and all', () => {
    for (const tier of [0, 1, 2]) {
      const g = createGame(3);
      const Wd = g.map.w * TILE, Ht = g.map.h * TILE;
      const a = g.camps[tier]!, b = g.camps[tier + 3]!;
      const n = [8, 14, 24][tier]!;
      for (let i = 0; i < n; i++) {
        const kind = i % 3 === 2 ? K.Lancer : K.Trooper;
        const x = a.x + Math.round((7 + (i % 5) * 0.7) * TILE), y = a.y + Math.round((2 + Math.floor(i / 5) * 0.7) * TILE);
        const u = spawn(g, kind, 0, x, y), v = spawn(g, kind, 1, Wd - x, Ht - y);
        u.group = v.group = 2;
      }
      schedule(g, { t: 'order', p: 0, group: 2, mode: O.Attack, x: a.x, y: a.y });
      schedule(g, { t: 'order', p: 1, group: 2, mode: O.Attack, x: b.x, y: b.y });
      for (let t = 0; t < 700; t++) {
        step(g);
        const key = (e: Entity, flip: boolean) => `${e.kind}:${flip ? Wd - e.x : e.x}:${flip ? Ht - e.y : e.y}:${e.hp}`;
        const mine = g.ents.filter((e) => e.owner === 0).map((e) => key(e, false)).sort();
        const theirs = g.ents.filter((e) => e.owner === 1).map((e) => key(e, true)).sort();
        expect(theirs, `tier ${tier} tick ${g.tick}`).toEqual(mine);
        const near = g.ents.filter((e) => e.camp === a.id + 1).map((e) => key(e, false)).sort();
        const far = g.ents.filter((e) => e.camp === b.id + 1).map((e) => key(e, true)).sort();
        expect(far, `tier ${tier} tick ${g.tick}`).toEqual(near);
      }
      expect([a.taken, b.taken], `tier ${tier}`).toEqual([0, 1]);
      expect(g.players[0]!.blocks).toBe(g.players[1]!.blocks);
    }
  });
});

describe('building', () => {
  it('goes anywhere on open ground, blocks movement, and can be cancelled for a refund', () => {
    const g = createGame(1);
    g.players[0]!.blocks = 1000;
    expect(canPlace(g, 0, K.Barracks, 13, 53)).toBe(true);
    expect(canPlace(g, 0, K.Barracks, 5, 55)).toBe(false); // on the Headquarters
    expect(canPlace(g, 0, K.Barracks, 29, 50)).toBe(false); // on the cliff
    schedule(g, { t: 'build', p: 0, kind: K.Barracks, tx: 13, ty: 53 });
    run(g, 2);
    const site = g.ents.find((e) => e.kind === K.Barracks)!;
    expect(site.built).toBe(false);
    expect(g.nav.isBlocked(14, 54)).toBe(true);
    expect(g.players[0]!.blocks).toBe(1000 - def(K.Barracks).cost);
    schedule(g, { t: 'cancel', p: 0, id: site.id });
    run(g, 2);
    expect(g.players[0]!.blocks).toBe(1000);
    expect(g.nav.isBlocked(14, 54)).toBe(false);
  });

  it('a Worker walks over and finishes it, then goes back to hauling', () => {
    const g = createGame(1);
    g.players[0]!.blocks = 1000;
    schedule(g, { t: 'build', p: 0, kind: K.Barracks, tx: 13, ty: 53 });
    run(g, def(K.Barracks).time + 80);
    const b = g.ents.find((e) => e.kind === K.Barracks)!;
    expect(b.built).toBe(true);
    expect(b.hp).toBe(def(K.Barracks).hp);
    run(g, 100);
    expect(g.ents.filter((e) => e.owner === 0 && e.kind === K.Worker && e.site !== 0).length).toBe(0);
  });

  it('a Turret needs a Barracks first, and a wall of buildings closes a ramp', () => {
    const g = createGame(1);
    g.players[0]!.blocks = 5000;
    schedule(g, { t: 'build', p: 0, kind: K.Turret, tx: 15, ty: 59 });
    run(g, 2);
    expect(g.ents.some((e) => e.kind === K.Turret)).toBe(false);
    // The ramp is six tiles tall: three Barracks side by side in front of it leave no way through.
    schedule(g, { t: 'build', p: 0, kind: K.Barracks, tx: 27, ty: 55 });
    schedule(g, { t: 'build', p: 0, kind: K.Barracks, tx: 27, ty: 58 });
    schedule(g, { t: 'build', p: 0, kind: K.Barracks, tx: 27, ty: 61 });
    run(g, 2);
    expect(g.ents.filter((e) => e.kind === K.Barracks).length).toBe(3);
    const inside = 58 * g.map.w + 12, outside = 58 * g.map.w + 38;
    const field = g.nav.field(88888, () => [inside]);
    expect(field[outside]).toBe(0xffff);
  });
});

describe('orders', () => {
  it('a group attack-moves across the map and arrives', () => {
    const g = createGame(1);
    g.players[0]!.blocks = 5000;
    schedule(g, { t: 'build', p: 0, kind: K.Barracks, tx: 13, ty: 53 });
    run(g, def(K.Barracks).time + 80);
    for (let i = 0; i < 4; i++) schedule(g, { t: 'train', p: 0, kind: K.Trooper });
    run(g, def(K.Trooper).time * 4 + 20);
    const troopers = () => g.ents.filter((e) => e.owner === 0 && e.kind === K.Trooper);
    expect(troopers().length).toBe(4);
    schedule(g, { t: 'order', p: 0, group: 0, mode: O.Move, x: 72 * TILE, y: 40 * TILE });
    run(g, 700);
    for (const u of troopers()) {
      expect(Math.abs(u.x - 72 * TILE)).toBeLessThan(3 * TILE);
      expect(Math.abs(u.y - 40 * TILE)).toBeLessThan(3 * TILE);
      expect(u.arrived).toBe(true);
    }
  });

  it('bad commands are ignored', () => {
    const g = createGame(1);
    const before = hash(g);
    schedule(g, { t: 'order', p: 0, group: 9, mode: O.Attack, x: 0, y: 0 });
    schedule(g, { t: 'order', p: 0, group: 0, mode: O.Attack, x: NaN, y: 0 });
    schedule(g, { t: 'build', p: 0, kind: K.Trooper, tx: 13, ty: 34 });
    schedule(g, { t: 'build', p: 0, kind: K.Barracks, tx: -3, ty: 900 });
    schedule(g, { t: 'train', p: 1, kind: K.HQ });
    schedule(g, { t: 'cancel', p: 0, id: 1 });
    schedule(g, { t: 'assign', p: 0, from: 0, to: 0, kind: 0, count: 0 });
    schedule(g, { t: 'research', p: 0, kind: K.Tank });
    schedule(g, { t: 'research', p: 7, kind: K.Weapons });
    schedule(g, { t: 'repeat', p: 0, kind: K.Weapons, on: true });
    schedule(g, { t: 'train', p: 0, kind: K.Weapons });
    schedule(g, { t: 'build', p: 0, kind: K.Cell, tx: 13, ty: 34 });
    const h = createGame(1);
    step(g);
    step(h);
    expect(hash(g)).toBe(hash(h));
    expect(before).not.toBe(0);
  });
});

describe('the unit table', () => {
  const beats = (a: [number, number], b: [number, number]) => {
    const r = fight([{ kind: a[0] as never, n: a[1] }], [{ kind: b[0] as never, n: b[1] }]);
    const s = fight([{ kind: b[0] as never, n: b[1] }], [{ kind: a[0] as never, n: a[1] }]);
    return r.left[0] > 0 && r.left[1] === 0 && s.left[1] > 0 && s.left[0] === 0;
  };
  it('Troopers beat Runners at equal cost', () => expect(beats([K.Trooper, 6], [K.Runner, 5])).toBe(true));
  it('Troopers beat Lancers at equal cost', () => expect(beats([K.Trooper, 6], [K.Lancer, 4])).toBe(true));
  it('Runners beat Lancers at equal cost', () => expect(beats([K.Runner, 5], [K.Lancer, 4])).toBe(true));
  it('a Turret beats its cost in Troopers and in Runners', () => {
    expect(fight([{ kind: K.Trooper, n: 2 }], [{ kind: K.Turret, n: 1 }], 1).left[0]).toBe(0);
    expect(fight([{ kind: K.Runner, n: 2 }], [{ kind: K.Turret, n: 1 }], 1).left[0]).toBe(0);
  });
  it('Lancers outrange a Turret and take it down without a loss', () => {
    const r = fight([{ kind: K.Lancer, n: 2 }], [{ kind: K.Turret, n: 1 }], 1);
    expect(r.left[1]).toBe(0);
    expect(r.left[0]).toBe(2 * def(K.Lancer).cost);
  });
});

describe('the full arsenal', () => {
  const duel = (a: Kind, na: number, b: Kind, nb: number) => {
    const r = fight([{ kind: a, n: na }], [{ kind: b, n: nb }]);
    const s = fight([{ kind: b, n: nb }], [{ kind: a, n: na }]);
    return r.left[0] > 0 && r.left[1] === 0 && s.left[1] > 0 && s.left[0] === 0;
  };
  const price = (k: Kind) => def(k).cost + def(k).gas;
  /** `a` beats `b` when both sides spend the same. */
  const beats = (a: Kind, b: Kind, budget = 1800) => duel(a, Math.round(budget / price(a)), b, Math.round(budget / price(b)));

  it('Tanks beat Troopers and Runners; Lancers beat Tanks', () => {
    expect(beats(K.Tank, K.Trooper)).toBe(true);
    expect(beats(K.Tank, K.Runner)).toBe(true);
    expect(beats(K.Lancer, K.Tank)).toBe(true);
  });
  it('Gunships beat Tanks, Lancers and Juggernauts; Flak Tracks and massed Troopers beat Gunships', () => {
    expect(beats(K.Gunship, K.Tank)).toBe(true);
    expect(beats(K.Gunship, K.Lancer)).toBe(true);
    expect(beats(K.Gunship, K.Jugger)).toBe(true);
    expect(beats(K.Flak, K.Gunship)).toBe(true);
    expect(beats(K.Trooper, K.Gunship)).toBe(true);
  });
  it('Mortars beat Lancers; Runners and Tanks beat Mortars', () => {
    expect(beats(K.Mortar, K.Lancer)).toBe(true);
    expect(beats(K.Runner, K.Mortar)).toBe(true);
    expect(beats(K.Tank, K.Mortar)).toBe(true);
  });
  it('Juggernauts beat Tanks and Troopers; massed Lancers beat Juggernauts', () => {
    expect(beats(K.Jugger, K.Tank)).toBe(true);
    expect(beats(K.Jugger, K.Trooper)).toBe(true);
    expect(beats(K.Lancer, K.Jugger)).toBe(true);
  });
  it('Mortars outrange a Turret and take it down without a loss', () => {
    const r = fight([{ kind: K.Mortar, n: 2 }], [{ kind: K.Turret, n: 1 }], 1);
    expect(r.left[1]).toBe(0);
    expect(r.left[0]).toBe(2 * price(K.Mortar));
  });

  it('a Mortar fires only after two seconds standing still, and never at what is right beside it', () => {
    const shots = (gap: number) => {
      const g = createGame(1);
      spawn(g, K.Mortar, 0, 40 * TILE, 42 * TILE);
      const t = spawn(g, K.Jugger, 1, (40 + gap) * TILE, 42 * TILE);
      t.mode = O.Hold;
      g.players[1]!.vis.fill(0);
      let first = -1;
      for (let i = 0; i < 80 && first < 0; i++) {
        step(g);
        if (g.events.some((e) => e.t === 'shot' && e.kind === K.Mortar)) first = g.tick;
      }
      return first;
    };
    expect(shots(9)).toBeGreaterThanOrEqual(def(K.Mortar).setup);
    expect(shots(9)).toBeLessThan(def(K.Mortar).setup + 8);
    expect(shots(3)).toBe(-1);
  });

  it('a Tank shell hurts the Troopers standing beside its target', () => {
    const g = createGame(1);
    const tank = spawn(g, K.Tank, 0, 44 * TILE, 42 * TILE);
    tank.mode = O.Hold;
    const a = spawn(g, K.Trooper, 1, 49 * TILE, 42 * TILE);
    const b = spawn(g, K.Trooper, 1, 49 * TILE + 140, 42 * TILE);
    const far = spawn(g, K.Trooper, 1, 49 * TILE, 45 * TILE);
    for (const u of [a, b, far]) u.mode = O.Hold;
    let fired = false;
    for (let i = 0; i < 40 && !fired; i++) {
      step(g);
      fired = g.events.some((e) => e.t === 'shot' && e.kind === K.Tank);
    }
    expect(fired).toBe(true);
    const lost = [a, b].map((u) => def(K.Trooper).hp - u.hp).sort((x, y) => x - y);
    expect(lost).toEqual([Math.trunc((def(K.Tank).dmg * RULES.splashShare) / 100), def(K.Tank).dmg]);
    expect(far.hp).toBe(def(K.Trooper).hp);
  });

  it('a Gunship flies straight over the cliff, and Lancers can do nothing about it', () => {
    const g = createGame(1);
    const ship = spawn(g, K.Gunship, 0, 12 * TILE, 54 * TILE);
    ship.group = 1;
    schedule(g, { t: 'order', p: 0, group: 1, mode: O.Move, x: 40 * TILE, y: 54 * TILE });
    let overRock = false;
    for (let i = 0; i < 120; i++) {
      step(g);
      if (g.map.rock[tileIndex(g, ship.x, ship.y)] === 1) overRock = true;
    }
    expect(overRock).toBe(true);
    expect(Math.abs(ship.x - 40 * TILE)).toBeLessThan(TILE);
    expect(Math.abs(ship.y - 54 * TILE)).toBeLessThan(TILE);
    const lancers = [0, 1, 2].map((i) => spawn(g, K.Lancer, 1, 42 * TILE, (53 + i) * TILE));
    run(g, 200);
    expect(ship.hp).toBe(def(K.Gunship).hp);
    expect(lancers.every((l) => l.hp <= 0)).toBe(true);
  });
});

describe('high ground and watchtowers', () => {
  it('from below you cannot see up; from above you see down and shoot further', () => {
    const g = createGame(1);
    const up = spawn(g, K.Trooper, 0, 28 * TILE + 128, 52 * TILE + 128);
    const down = spawn(g, K.Trooper, 1, 34 * TILE + 128, 52 * TILE + 128);
    up.mode = O.Hold;
    down.mode = O.Hold;
    run(g, 2);
    expect(visibleTo(g, 0, down)).toBe(true);
    expect(visibleTo(g, 1, up)).toBe(false);
    run(g, 40);
    // Six tiles apart: out of a Trooper's reach on the level, inside it from the high ground.
    expect(down.hp).toBeLessThan(def(K.Trooper).hp);
    expect(up.hp).toBe(def(K.Trooper).hp);
    // A flyer overhead shows the high ground to everyone below, and then they can shoot back.
    spawn(g, K.Gunship, 1, 33 * TILE, 50 * TILE).mode = O.Hold;
    run(g, 2);
    expect(visibleTo(g, 1, up)).toBe(true);
  });

  it('a flyer is seen from any height', () => {
    const g = createGame(1);
    const ship = spawn(g, K.Gunship, 1, 57 * TILE, 20 * TILE); // over the north-west ridge
    ship.mode = O.Hold;
    const below = spawn(g, K.Trooper, 0, 57 * TILE, 11 * TILE);
    below.mode = O.Hold;
    run(g, 2);
    expect(g.map.high[tileIndex(g, ship.x, ship.y)]).toBe(1);
    expect(visibleTo(g, 0, ship)).toBe(true);
    expect(g.players[0]!.vis[tileIndex(g, ship.x, ship.y)]).toBe(0);
  });

  it('a Watchtower flies the flag of the side that stood by it alone: it shows that side the road and pays it, until the other side takes it', () => {
    const g = createGame(1);
    const tower = g.ents.find((e) => e.kind === K.Tower)!;
    // Its camp is cleared away first: a guarded tower can't be flagged (that is tested with the camps).
    for (const e of g.ents) if (e.camp === tower.site) e.hp = 0;
    const far = tileIndex(g, tower.x + 10 * TILE, tower.y);
    run(g, 2);
    expect(g.players[0]!.vis[far]).toBe(0);
    const mine = spawn(g, K.Runner, 0, tower.x, tower.y - TILE);
    mine.mode = O.Hold;
    run(g, 4);
    expect([tower.busy, tower.lvl]).toEqual([1, 0]);
    expect(g.players[0]!.vis[far]).toBe(0);
    run(g, RULES.flagTicks);
    expect(tower.lvl).toBe(1);
    expect(g.players[0]!.vis[far]).toBe(1);
    // It pays every ten seconds, and keeps flying when the Runner has gone.
    mine.hp = 0;
    const before = g.players[0]!.stats.flagPay;
    run(g, 2 * RULES.flagEvery);
    expect(g.players[0]!.stats.flagPay - before).toBe(2 * RULES.flagPay);
    expect([tower.busy, tower.lvl]).toEqual([0, 1]);
    expect(g.players[0]!.vis[far]).toBe(1);
    // Two sides standing by it change nothing; the other side alone takes it in its turn.
    const theirs = spawn(g, K.Jugger, 1, tower.x + TILE, tower.y - 2 * TILE);
    theirs.mode = O.Hold;
    const back = spawn(g, K.Runner, 0, tower.x, tower.y - TILE);
    back.mode = O.Hold;
    back.hp = theirs.hp = 100000;
    run(g, RULES.flagTicks + 10);
    expect([tower.busy, tower.lvl]).toEqual([0, 1]);
    back.hp = 0;
    run(g, RULES.flagTicks + 6);
    expect(tower.lvl).toBe(2);
    expect(g.players[0]!.vis[far]).toBe(0);
    expect(g.players[1]!.vis[far]).toBe(1);
    expect(g.players[1]!.stats.flagPay).toBe(0);
  });
});

describe('the Dino Pack', () => {
  const dino = () => createGame(1, undefined, ['dino', 'green']);
  const mine = (g: ReturnType<typeof createGame>, kind: number, p = 0) => g.ents.filter((e) => e.owner === p && e.kind === kind);
  const order = (g: ReturnType<typeof createGame>, cmd: Parameters<typeof schedule>[1]) => { schedule(g, cmd); step(g); };
  /** A finished Den beside the Nest, with Blocks and Batteries to spare. */
  const withDen = () => {
    const g = dino();
    g.players[0]!.blocks = 3000;
    g.players[0]!.gas = 3000;
    order(g, { t: 'build', p: 0, kind: K.Den, tx: 13, ty: 53 });
    run(g, 500);
    expect(mine(g, K.Den)[0]?.built).toBe(true);
    return g;
  };

  it('starts with a Nest and eight Gatherers, who haul Blocks as Workers do', () => {
    const g = dino();
    expect(mine(g, K.Nest).length).toBe(1);
    expect(mine(g, K.Gatherer).length).toBe(8);
    expect(mine(g, K.HQ).length + mine(g, K.Worker).length).toBe(0);
    expect(g.players[0]!.supply).toBe(8);
    expect(g.players[0]!.cap).toBe(def(K.Nest).provides);
    run(g, 300);
    expect(g.players[0]!.blocks).toBe(g.players[1]!.blocks);
    expect(g.players[0]!.blocks).toBeGreaterThan(200);
  });

  it('a Nest lays an egg every few seconds and holds three', () => {
    const g = dino();
    const nest = mine(g, K.Nest)[0]!;
    expect(nest.eggs).toBe(RULES.eggStart);
    run(g, RULES.eggTicks);
    expect(nest.eggs).toBe(RULES.eggStart + 1);
    run(g, RULES.eggTicks * 5);
    expect(nest.eggs).toBe(RULES.eggMax);
  });

  it('every unit hatches from an egg, several at once, and nothing hatches without one', () => {
    const g = dino();
    g.players[0]!.blocks = 1000;
    const nest = mine(g, K.Nest)[0]!;
    nest.eggs = 2;
    for (let i = 0; i < 3; i++) schedule(g, { t: 'train', p: 0, kind: K.Gatherer });
    step(g);
    // Two eggs, two Gatherers on the way; the third is refused and costs nothing.
    expect(nest.eggs).toBe(0);
    expect(mine(g, K.Egg).length).toBe(2);
    expect(g.players[0]!.blocks).toBe(1000 - 2 * def(K.Gatherer).cost);
    expect(g.events.some((e) => e.t === 'refused' && e.why === 'No egg ready yet')).toBe(true);
    expect(g.players[0]!.supply).toBe(10);
    // The eggs lie outside the Nest, apart from each other, and hatch together.
    const [a, b] = mine(g, K.Egg);
    expect(Math.abs(a!.x - b!.x) + Math.abs(a!.y - b!.y)).toBeGreaterThan(TILE / 2);
    run(g, def(K.Gatherer).time + 1);
    expect(mine(g, K.Egg).length).toBe(0);
    expect(mine(g, K.Gatherer).length).toBe(10);
    expect(g.players[0]!.stats.lostUnits).toBe(0);
    run(g, 200);
    expect(mine(g, K.Gatherer).every((w) => w.ws !== 0)).toBe(true);
  });

  it('a Gatherer becomes the building, which then grows by itself', () => {
    const g = dino();
    g.players[0]!.blocks = 500;
    order(g, { t: 'build', p: 0, kind: K.Den, tx: 13, ty: 53 });
    const den = mine(g, K.Den)[0]!;
    expect(den.built).toBe(false);
    expect(g.players[0]!.blocks).toBe(500 - def(K.Den).cost);
    run(g, 120);
    // The Gatherer has walked over and is gone: seven left, and its supply is free again.
    expect(mine(g, K.Gatherer).length).toBe(7);
    expect(den.builder).toBe(-1);
    expect(den.progress).toBeGreaterThan(0);
    expect(g.players[0]!.supply).toBe(7);
    expect(g.players[0]!.stats.lostUnits).toBe(0);
    run(g, def(K.Den).time);
    expect(den.built).toBe(true);
    expect(den.hp).toBe(def(K.Den).hp);
    expect(mine(g, K.Gatherer).length).toBe(7);
  });

  it('cancelling a Dino building gives the Gatherer back', () => {
    const g = dino();
    g.players[0]!.blocks = 500;
    order(g, { t: 'build', p: 0, kind: K.Den, tx: 13, ty: 53 });
    run(g, 150);
    expect(mine(g, K.Gatherer).length).toBe(7);
    order(g, { t: 'cancel', p: 0, id: mine(g, K.Den)[0]!.id });
    expect(mine(g, K.Den).length).toBe(0);
    expect(mine(g, K.Gatherer).length).toBe(8);
    run(g, 100);
    expect(mine(g, K.Gatherer).every((w) => w.ws !== 0 && !g.nav.blockedAt(w.x, w.y))).toBe(true);
  });

  it('builds only on nesting ground near a finished Nest, except for a new Nest', () => {
    const g = dino();
    g.players[0]!.blocks = 5000;
    const nest = mine(g, K.Nest)[0]!;
    const near = { tx: Math.round(nest.x / TILE) + 4, ty: Math.round(nest.y / TILE) - 6 };
    expect(canPlace(g, 0, K.Den, near.tx, near.ty)).toBe(true);
    // Open ground by the natural is no good for a Den, and fine for a Nest.
    const nat = g.map.bases.find((b) => b.side === 0 && b.tier === 1)!;
    expect(canPlace(g, 0, K.Den, nat.hx - 4, nat.hy)).toBe(false);
    expect(canPlace(g, 0, K.Nest, nat.hx, nat.hy)).toBe(true);
    order(g, { t: 'build', p: 0, kind: K.Den, tx: nat.hx - 4, ty: nat.hy });
    expect(g.events.some((e) => e.t === 'refused' && e.why.includes('nesting ground'))).toBe(true);
    // The Green Army builds where it likes, and neither side can use the other's buildings.
    expect(canPlace(g, 1, K.Barracks, nat.hx - 4, nat.hy)).toBe(true);
    order(g, { t: 'build', p: 0, kind: K.Barracks, tx: near.tx, ty: near.ty });
    order(g, { t: 'train', p: 0, kind: K.Worker });
    order(g, { t: 'train', p: 1, kind: K.Raptor });
    expect(mine(g, K.Barracks).length + mine(g, K.Worker).length + mine(g, K.Egg, 1).length).toBe(0);
    // Once a Nest stands at the natural, the ground around it is nesting ground too.
    order(g, { t: 'build', p: 0, kind: K.Nest, tx: nat.hx, ty: nat.hy });
    run(g, 900);
    expect(mine(g, K.Nest).length).toBe(2);
    expect(mine(g, K.Nest).every((n) => n.built)).toBe(true);
    expect(canPlace(g, 0, K.Den, nat.hx - 4, nat.hy)).toBe(true);
    expect(g.players[0]!.cap).toBe(2 * def(K.Nest).provides);
  });

  it('dinosaurs need their Dens, and Raptors hatch two to an egg', () => {
    const g = dino();
    g.players[0]!.blocks = 3000;
    g.players[0]!.gas = 3000;
    order(g, { t: 'train', p: 0, kind: K.Raptor });
    expect(g.events.some((e) => e.t === 'refused' && e.why === 'Needs a Den')).toBe(true);
    order(g, { t: 'build', p: 0, kind: K.Wallow, tx: 13, ty: 53 });
    expect(g.events.some((e) => e.t === 'refused' && e.why === 'Needs a Den first')).toBe(true);
    const g2 = withDen();
    const supply = g2.players[0]!.supply, blocks = g2.players[0]!.blocks;
    order(g2, { t: 'train', p: 0, kind: K.Raptor });
    expect(g2.players[0]!.supply).toBe(supply + 2);
    expect(g2.players[0]!.blocks).toBe(blocks - def(K.Raptor).cost);
    run(g2, def(K.Raptor).time + 1);
    const raptors = mine(g2, K.Raptor);
    expect(raptors.length).toBe(2);
    expect(raptors.every((r) => r.group === 0)).toBe(true);
    run(g2, 30);
    expect(Math.abs(raptors[0]!.x - raptors[1]!.x) + Math.abs(raptors[0]!.y - raptors[1]!.y)).toBeGreaterThan(TILE / 4);
    order(g2, { t: 'train', p: 0, kind: K.Horn });
    expect(g2.events.some((e) => e.t === 'refused' && e.why === 'Needs a Wallow')).toBe(true);
    order(g2, { t: 'train', p: 0, kind: K.Rex });
    expect(g2.events.some((e) => e.t === 'refused' && e.why === 'Needs a Great Cave')).toBe(true);
  });

  it('a Dig on a battery pack brings Batteries in, and Claws and Hide are researched at the Bone Pit', () => {
    const g = withDen();
    const pack = g.ents.filter((e) => e.kind === K.Cell).sort((a, b) => (a.x - mine(g, K.Nest)[0]!.x) ** 2 + (a.y - mine(g, K.Nest)[0]!.y) ** 2 - (b.x - mine(g, K.Nest)[0]!.x) ** 2 - (b.y - mine(g, K.Nest)[0]!.y) ** 2)[0]!;
    order(g, { t: 'build', p: 0, kind: K.Dig, tx: pack.x / TILE - 1, ty: pack.y / TILE - 1 });
    order(g, { t: 'build', p: 0, kind: K.BonePit, tx: 9, ty: 51 });
    order(g, { t: 'research', p: 0, kind: K.Weapons });
    order(g, { t: 'research', p: 0, kind: K.Claws });
    expect(g.events.some((e) => e.t === 'refused' && e.why === 'Needs a Bone Pit')).toBe(true);
    const before = g.players[0]!.stats.gathered2;
    run(g, 700);
    expect(mine(g, K.Dig)[0]?.built).toBe(true);
    expect(g.players[0]!.stats.gathered2).toBeGreaterThan(before);
    order(g, { t: 'research', p: 0, kind: K.Claws });
    order(g, { t: 'research', p: 0, kind: K.Hide });
    run(g, researchCost(K.Claws, 0).time + researchCost(K.Hide, 0).time + 5);
    expect(g.players[0]!.weapons).toBe(1);
    expect(g.players[0]!.armour).toBe(1);
  });

  it('teeth must reach: a Raptor bites what it touches, a building at any wall, and gains no range from a cliff', () => {
    const g = createGame(1, undefined, ['dino', 'green']);
    const r = spawn(g, K.Raptor, 0, 56 * TILE, 38 * TILE);
    const t = spawn(g, K.Trooper, 1, 56 * TILE + TILE * 3, 38 * TILE);
    t.mode = O.Hold;
    r.group = 3;
    step(g);
    expect(t.hp).toBe(def(K.Trooper).hp);
    run(g, 30);
    // It closed the gap and bit; it didn't hit from three tiles off.
    expect(t.hp).toBeLessThan(def(K.Trooper).hp);
    expect(Math.abs(r.x - t.x)).toBeLessThan(TILE);
    // A Raptor at the corner of a Barracks can bite it.
    const g2 = createGame(1, undefined, ['dino', 'green']);
    g2.players[1]!.blocks = 1000;
    const b = spawn(g2, K.Barracks, 1, 57 * TILE + TILE / 2, 38 * TILE + TILE / 2);
    g2.nav.setRect(56, 37, 3, 1);
    const r2 = spawn(g2, K.Raptor, 0, 55 * TILE + TILE / 2, 36 * TILE + TILE / 2);
    r2.group = 3;
    run(g2, 40);
    expect(b.hp).toBeLessThan(def(K.Barracks).hp);
  });

  it('a Horn charges the last few steps, and a Bronto stomp hurts everything around its target', () => {
    const g = createGame(1, undefined, ['dino', 'green']);
    const h = spawn(g, K.Horn, 0, 54 * TILE, 38 * TILE);
    h.group = 3;
    const far = spawn(g, K.Trooper, 1, 59 * TILE, 38 * TILE);
    far.mode = O.Hold;
    far.hp = 9999;
    step(g);
    const x0 = h.x;
    run(g, 4);
    expect((h.x - x0) / 4).toBeGreaterThan(def(K.Horn).speed);
    const g2 = createGame(1, undefined, ['dino', 'green']);
    const br = spawn(g2, K.Bronto, 0, 56 * TILE, 38 * TILE);
    br.group = 3;
    const ts = [0, 1, 2].map((i) => spawn(g2, K.Trooper, 1, 57 * TILE + i * 150, 38 * TILE + (i - 1) * 120));
    for (const t of ts) t.mode = O.Hold;
    run(g2, 45);
    expect(ts.filter((t) => t.hp < def(K.Trooper).hp).length).toBe(3);
  });

  it('a Ptero flies, and fights flyers as well as the ground', () => {
    const g = createGame(1, undefined, ['dino', 'green']);
    const p = spawn(g, K.Ptero, 0, 30 * TILE, 12 * TILE);
    p.group = 3;
    const gs = spawn(g, K.Gunship, 1, 36 * TILE, 16 * TILE);
    gs.mode = O.Hold;
    // The Gunship is over the ridge; the Ptero goes straight at it over the rock, and the Gunship can't answer.
    schedule(g, { t: 'order', p: 0, group: 3, mode: O.Attack, x: 36 * TILE, y: 16 * TILE });
    run(g, 60);
    expect(gs.hp).toBeLessThan(def(K.Gunship).hp);
    expect(p.hp).toBe(def(K.Ptero).hp);
  });

  it('a side with no Nest left has lost, and an egg can be broken before it hatches', () => {
    const g = dino();
    g.players[0]!.blocks = 500;
    order(g, { t: 'train', p: 0, kind: K.Gatherer });
    const egg = mine(g, K.Egg)[0]!;
    egg.hp = 0;
    step(g);
    expect(mine(g, K.Egg).length).toBe(0);
    expect(g.players[0]!.stats.lostUnits).toBe(1);
    run(g, 200);
    expect(mine(g, K.Gatherer).length).toBe(8);
    mine(g, K.Nest)[0]!.hp = 0;
    step(g);
    expect(g.winner).toBe(1);
  });

  it('keeps hatching what it is told to keep coming, taking turns for the eggs', () => {
    const g = withDen();
    schedule(g, { t: 'repeat', p: 0, kind: K.Gatherer, on: true });
    schedule(g, { t: 'repeat', p: 0, kind: K.Raptor, on: true });
    run(g, 900);
    expect(mine(g, K.Gatherer).length).toBeGreaterThan(9);
    expect(mine(g, K.Raptor).length).toBeGreaterThan(3);
  });
});

describe('the Dino unit table', () => {
  const duel = (a: Kind, na: number, b: Kind, nb: number) => {
    const r = fight([{ kind: a, n: na }], [{ kind: b, n: nb }]);
    const s = fight([{ kind: b, n: nb }], [{ kind: a, n: na }]);
    return r.left[0] > 0 && r.left[1] === 0 && s.left[1] > 0 && s.left[0] === 0;
  };
  /** `a` beats `b` when both sides spend the same; a Raptor is priced as half its egg. */
  const beats = (a: Kind, b: Kind, budget = 1800) => duel(a, Math.round(budget / worth(a)), b, Math.round(budget / worth(b)));
  const alone = (kind: Kind, n: number, against: Kind) => fight([{ kind, n }], [{ kind: against, n: 1 }], 1).left;

  it('Raptors beat slow shooters; splash, flyers, Turrets and Volcanoes beat Raptors', () => {
    expect(beats(K.Raptor, K.Lancer)).toBe(true);
    expect(beats(K.Raptor, K.Mortar)).toBe(true);
    expect(beats(K.Tank, K.Raptor)).toBe(true);
    expect(beats(K.Bronto, K.Raptor)).toBe(true);
    expect(beats(K.Gunship, K.Raptor)).toBe(true);
    expect(beats(K.Ptero, K.Raptor)).toBe(true);
    // Eight Raptors are twice the price of a Turret, and still lose to one.
    expect(alone(K.Raptor, 8, K.Turret)[0]).toBe(0);
    expect(alone(K.Raptor, 8, K.Volcano)[0]).toBe(0);
  });
  it('Spitters beat flyers and Light at range, Troopers narrowly; splash, Horns and Raptors up close beat Spitters', () => {
    expect(beats(K.Spitter, K.Gunship)).toBe(true);
    expect(beats(K.Spitter, K.Ptero)).toBe(true);
    expect(beats(K.Spitter, K.Lancer)).toBe(true);
    expect(beats(K.Spitter, K.Runner)).toBe(true);
    expect(beats(K.Spitter, K.Trooper)).toBe(true);
    expect(beats(K.Tank, K.Spitter)).toBe(true);
    expect(beats(K.Horn, K.Spitter)).toBe(true);
    expect(beats(K.Raptor, K.Spitter)).toBe(true);
  });
  it('Horns beat Light and break a Turret; Lancers and flyers beat Horns', () => {
    expect(beats(K.Horn, K.Trooper)).toBe(true);
    expect(beats(K.Horn, K.Raptor)).toBe(true);
    expect(beats(K.Horn, K.Runner)).toBe(true);
    expect(alone(K.Horn, 1, K.Turret)[1]).toBe(0);
    expect(beats(K.Lancer, K.Horn)).toBe(true);
    expect(beats(K.Gunship, K.Horn)).toBe(true);
  });
  it('Pteros beat Gunships and slow shooters; Troopers, Spitters, Flak Tracks and Turrets beat Pteros', () => {
    expect(beats(K.Ptero, K.Gunship)).toBe(true);
    expect(beats(K.Ptero, K.Lancer)).toBe(true);
    expect(beats(K.Ptero, K.Mortar)).toBe(true);
    expect(beats(K.Trooper, K.Ptero)).toBe(true);
    expect(beats(K.Spitter, K.Ptero)).toBe(true);
    expect(beats(K.Flak, K.Ptero)).toBe(true);
    expect(alone(K.Ptero, 1, K.Turret)[0]).toBe(0);
  });
  it('Brontos beat massed Light and break a Turret; Lancers and flyers beat Brontos', () => {
    expect(beats(K.Bronto, K.Trooper)).toBe(true);
    expect(beats(K.Bronto, K.Spitter)).toBe(true);
    expect(alone(K.Bronto, 1, K.Turret)[1]).toBe(0);
    expect(beats(K.Lancer, K.Bronto)).toBe(true);
    expect(beats(K.Ptero, K.Bronto)).toBe(true);
  });
  it('a Rex beats everything Armoured, Juggernauts included; massed Lancers and flyers beat a Rex', () => {
    expect(beats(K.Rex, K.Tank, 2000)).toBe(true);
    expect(beats(K.Rex, K.Horn, 1500)).toBe(true);
    expect(beats(K.Rex, K.Bronto, 3500)).toBe(true);
    expect(duel(K.Rex, 4, K.Jugger, 4)).toBe(true);
    expect(beats(K.Lancer, K.Rex, 2000)).toBe(true);
    expect(beats(K.Gunship, K.Rex)).toBe(true);
  });
});

describe('the Castle Knights', () => {
  const knights = (foe: 'green' | 'dino' | 'knight' = 'green') => createGame(1, undefined, ['knight', foe]);
  const mine = (g: ReturnType<typeof createGame>, kind: number, p = 0) => g.ents.filter((e) => e.owner === p && e.kind === kind);
  const order = (g: ReturnType<typeof createGame>, cmd: Parameters<typeof schedule>[1]) => { schedule(g, cmd); step(g); };
  const duel = (a: Kind, na: number, b: Kind, nb: number) => {
    const r = fight([{ kind: a, n: na }], [{ kind: b, n: nb }]);
    const s = fight([{ kind: b, n: nb }], [{ kind: a, n: na }]);
    return r.left[0] > 0 && r.left[1] === 0 && s.left[1] > 0 && s.left[0] === 0;
  };
  /** `a` beats `b` when both sides spend the same. */
  const beats = (a: Kind, b: Kind, budget = 1800) => duel(a, Math.round(budget / worth(a)), b, Math.round(budget / worth(b)));

  it('is a third faction for Classic, with a hero of its own and no Frenzy round', () => {
    expect(FACTION_LIST).toEqual(['green', 'dino', 'knight']);
    expect(FRENZY_FACTIONS).toEqual(['green', 'dino']);
    const F = FACTIONS.knight;
    expect([F.hall, F.worker, F.refinery, F.turret, F.lab, F.top, F.first, F.hero]).toEqual([K.Castle, K.Peasant, K.Mill, K.Bastion, K.Smithy, K.Lair, K.Garrison, K.Champion]);
    expect(F.frenzy).toEqual([]);
    expect(LEADERS[K.Champion]).toBeDefined();
    // Every kind it has belongs to it alone.
    for (const k of [...F.units, ...F.buildings, ...F.tech]) for (const o of ['green', 'dino'] as const) {
      expect([...FACTIONS[o].units, ...FACTIONS[o].buildings, ...FACTIONS[o].tech]).not.toContain(k);
    }
  });

  it('starts with a Castle, eight Peasants and a Champion at the head of its first army, and its Peasants haul and build as Workers do', () => {
    const g = knights();
    expect([mine(g, K.Castle).length, mine(g, K.Peasant).length, mine(g, K.Champion).length]).toEqual([1, 8, 1]);
    expect(mine(g, K.Champion)[0]!.lead).toBe(1);
    expect(maxHp(mine(g, K.Champion)[0]!)).toBe(LEADERS[K.Champion]!.hp);
    expect(g.players[0]!.supply).toBe(8);
    expect(g.players[0]!.cap).toBe(def(K.Castle).provides);
    run(g, 300);
    // The same income as a Green Army across the map, to the Block.
    expect(g.players[0]!.blocks).toBe(g.players[1]!.blocks);
    expect(g.players[0]!.blocks).toBeGreaterThan(200);
    // A Garrison is put up by a Peasant who walks over, and who goes back to work after.
    g.players[0]!.blocks = 1000;
    order(g, { t: 'build', p: 0, kind: K.Garrison, tx: 13, ty: 53 });
    const site = mine(g, K.Garrison)[0]!;
    expect(site.built).toBe(false);
    expect(mine(g, K.Peasant).length).toBe(8);
    run(g, def(K.Garrison).time + 200);
    expect(site.built).toBe(true);
    // Swordsmen, Archers and Pikemen train there; a Knight needs a Stable, and a Stable the second tier.
    for (const k of [K.Swordsman, K.Archer, K.Pikeman]) schedule(g, { t: 'train', p: 0, kind: k });
    order(g, { t: 'train', p: 0, kind: K.Knight });
    expect(g.events.some((e) => e.t === 'refused' && e.why === 'Needs a Stable')).toBe(true);
    expect(site.queue).toEqual([K.Swordsman, K.Archer, K.Pikeman]);
    order(g, { t: 'build', p: 0, kind: K.Stable, tx: 17, ty: 53 });
    expect(g.events.some((e) => e.t === 'refused' && e.why === 'Needs tier 2 first')).toBe(true);
  });

  it('a Castle shoots for itself: a raider at its Peasants is driven off with no soldier near, and a Bastion hits harder', () => {
    const g = knights();
    const castle = mine(g, K.Castle)[0]!;
    mine(g, K.Champion)[0]!.x += 40 * TILE; // the hero is away with the army
    const raider = spawn(g, K.Runner, 1, castle.x + 4 * TILE, castle.y - 3 * TILE);
    raider.mode = O.Hold;
    const before = raider.hp;
    run(g, 60);
    expect(g.events.length).toBeGreaterThanOrEqual(0);
    expect(raider.hp).toBeLessThan(before);
    expect(def(K.Castle).dmg).toBeLessThan(def(K.Bastion).dmg);
    expect(def(K.Castle).range).toBeLessThanOrEqual(def(K.Bastion).range);
    // An opponent counts a Castle's arrows as a little defence, not as its price in Turrets.
    expect(power(castle)).toBeLessThan(power(spawn(g, K.Bastion, 0, castle.x + 6 * TILE, castle.y + 8 * TILE)));
    expect(power(castle)).toBeGreaterThan(0);
  });

  it('the foot fight hand to hand and the Pikeman has a long reach; a Knight charges; a Catapult must set up; a Dragon flies and burns a crowd', () => {
    for (const k of [K.Swordsman, K.Pikeman, K.Knight]) expect(def(k).melee).toBe(true);
    expect(def(K.Pikeman).range).toBeGreaterThan(def(K.Swordsman).range);
    expect(def(K.Knight).charge).toBeGreaterThan(0);
    expect(def(K.Archer).melee).toBe(false);
    expect(def(K.Archer).vs[2]).toBeGreaterThan(0);
    expect(def(K.Catapult).setup).toBeGreaterThan(0);
    expect(def(K.Catapult).minRange).toBeGreaterThan(0);
    expect([def(K.Dragon).air, def(K.Dragon).splash > 0, def(K.Dragon).vs[2]! > 0]).toEqual([true, true, true]);
    // A Swordsman out of reach does nothing; next to its target it cuts.
    const g = createGame(1);
    const sword = spawn(g, K.Swordsman, 0, 60 * TILE, 40 * TILE), tank = spawn(g, K.Tank, 1, 63 * TILE, 40 * TILE);
    sword.mode = O.Hold;
    tank.mode = O.Hold;
    tank.cd = 9999;
    run(g, 30);
    expect(tank.hp).toBe(def(K.Tank).hp);
    sword.x = sword.px = tank.x - def(K.Tank).radius - def(K.Swordsman).radius - 10;
    run(g, 30);
    expect(tank.hp).toBeLessThan(def(K.Tank).hp);
    // A Catapult that has just stopped holds its fire; one that has stood a moment throws, and never at what is close.
    const h = createGame(1);
    const cat = spawn(h, K.Catapult, 0, 60 * TILE, 40 * TILE), far = spawn(h, K.Barracks, 1, 70.5 * TILE, 40.5 * TILE), near = spawn(h, K.Trooper, 1, 62 * TILE, 40 * TILE);
    cat.mode = O.Hold;
    near.mode = O.Hold;
    near.cd = 9999;
    run(h, def(K.Catapult).setup - 2);
    expect(far.hp).toBe(def(K.Barracks).hp);
    run(h, 60);
    expect(far.hp).toBeLessThan(def(K.Barracks).hp);
    expect(near.hp).toBe(def(K.Trooper).hp);
  });

  it('the unit table holds: each piece beats what it is for, at equal cost', () => {
    // Swordsmen beat the light foot that must stand and shoot them, and Pikemen; armour and splash beat Swordsmen.
    expect(beats(K.Swordsman, K.Trooper)).toBe(true);
    expect(beats(K.Swordsman, K.Lancer)).toBe(true);
    expect(beats(K.Swordsman, K.Pikeman)).toBe(true);
    expect(beats(K.Tank, K.Swordsman)).toBe(true);
    expect(beats(K.Bronto, K.Swordsman)).toBe(true);
    // Archers shoot flyers down; whatever reaches them beats them.
    expect(beats(K.Archer, K.Gunship)).toBe(true);
    expect(beats(K.Archer, K.Ptero)).toBe(true);
    expect(beats(K.Archer, K.Dragon)).toBe(true);
    expect(beats(K.Knight, K.Archer)).toBe(true);
    expect(beats(K.Tank, K.Archer)).toBe(true);
    // Pikemen break armour; light units beat Pikemen.
    expect(beats(K.Pikeman, K.Knight)).toBe(true);
    expect(beats(K.Pikeman, K.Horn)).toBe(true);
    expect(beats(K.Pikeman, K.Rex)).toBe(true);
    expect(beats(K.Trooper, K.Pikeman)).toBe(true);
    expect(beats(K.Raptor, K.Pikeman)).toBe(true);
    // Knights run infantry down; what breaks armour beats Knights.
    expect(beats(K.Knight, K.Trooper)).toBe(true);
    expect(beats(K.Knight, K.Raptor)).toBe(true);
    expect(beats(K.Knight, K.Spitter)).toBe(true);
    expect(beats(K.Lancer, K.Knight)).toBe(true);
    expect(beats(K.Rex, K.Knight)).toBe(true);
    // A Dragon beats whatever can't shoot up, and loses to what is made to.
    expect(beats(K.Dragon, K.Tank)).toBe(true);
    expect(beats(K.Dragon, K.Rex)).toBe(true);
    expect(beats(K.Flak, K.Dragon)).toBe(true);
    expect(beats(K.Trooper, K.Dragon)).toBe(true);
    expect(beats(K.Spitter, K.Dragon)).toBe(true);
  });

  it('its research does what it says, and a hero levels and picks skills like any other', () => {
    const g = knights('dino');
    const on = (k: Kind) => { g.players[0]!.tech[k - 100] = 1; forgetBoosts(g.players[0]!); };
    for (const k of [K.Stonework, K.Longbows, K.Shields, K.Handcarts, K.Lances, K.Oxen, K.Fletching, K.Whetstones, K.Healers, K.Barding, K.Dragonfire]) on(k);
    expect([boost(g, 0, K.Bastion).taken, boost(g, 0, K.Bastion).range, boost(g, 0, K.Archer).range, boost(g, 0, K.Archer).dmg]).toEqual([30, TILE, TILE, 15]);
    expect([boost(g, 0, K.Swordsman).taken, boost(g, 0, K.Swordsman).dmg, boost(g, 0, K.Pikeman).dmg, boost(g, 0, K.Peasant).carry]).toEqual([10, 15, 15, 1]);
    expect([boost(g, 0, K.Knight).dmg, boost(g, 0, K.Knight).taken, boost(g, 0, K.Catapult).speed, boost(g, 0, K.Dragon).dmg, boost(g, 0, K.Swordsman).mend]).toEqual([20, 15, 20, 20, 2]);
    // Blades and Mail are its Weapons and Armour: three levels, a level a tier, kept where the others' are.
    const lab = spawn(g, K.Smithy, 0, 14.5 * TILE, 54.5 * TILE);
    g.players[0]!.blocks = g.players[0]!.gas = 5000;
    schedule(g, { t: 'research', p: 0, kind: K.Blades });
    run(g, researchCost(K.Blades, 0).time + 3);
    expect(g.players[0]!.weapons).toBe(1);
    expect(researchBlock(g, 0, K.Blades)).toBe('Level 2 needs tier 2');
    expect(lab.studies).toEqual([]);
    const hero = mine(g, K.Champion)[0]!;
    hero.lvl = 2;
    schedule(g, { t: 'skill', p: 0, army: 0, pick: 0 });
    run(g, 2);
    expect(skill(hero, SK.offence)).toBe(1);
  });

  it('the opponent plays it: a tier, a Stable and Knights on the field inside eight minutes, and a match it can win or lose', () => {
    const g = createGame(5, undefined, ['knight', 'green']);
    const bots = [new Bot(0, 5, { scheme: 'armour', faction: 'knight', foe: 'green' }), new Bot(1, 6, { scheme: 'expand', faction: 'green', foe: 'knight' })];
    let knightsSeen = 0;
    while (g.winner === -1 && g.tick < 4800) {
      for (const b of bots) for (const c of b.think(makeView(g, b.p))) schedule(g, c);
      step(g);
      knightsSeen = Math.max(knightsSeen, mine(g, K.Knight).length);
    }
    expect(tierOf(g.players[0]!)).toBeGreaterThanOrEqual(2);
    expect(knightsSeen).toBeGreaterThan(0);
    expect(g.ents.filter((e) => e.owner === 0 && [K.Swordsman, K.Archer, K.Pikeman].includes(e.kind as never)).length + g.players[0]!.stats.lostUnits).toBeGreaterThan(10);
  });

  it('is fair to both sides: a Castle Knights mirror stays a mirror, and a match against each other faction is the same with the seats swapped', () => {
    for (const scheme of ['armour', 'rush'] as const) {
      const r = firstBreak(scheme, 5000, 99, 'knight');
      expect(r.tick < 0 ? 'a mirror' : `${scheme} breaks at tick ${r.tick}: ${r.detail.join('; ')}`).toBe('a mirror');
    }
    for (const foe of ['green', 'dino'] as const) {
      const r = seatSwap({ scheme: 'raider', dice: 1006 }, { scheme: 'armour', dice: 2006 }, 6, 5000, 'knight', foe);
      expect(r.tick < 0 ? 'the same match' : `against ${foe} differs at tick ${r.tick}: ${r.detail.join('; ')}`).toBe('the same match');
    }
  });
});

describe('fair to both sides', () => {
  it('a fight between two mirrored armies is a mirror to the last shot, whichever side was made first', () => {
    for (const first of [0, 1]) {
      const g = createGame(1);
      const W = g.map.w * TILE, H = g.map.h * TILE, cx = g.map.w / 2, cy = g.map.h / 2;
      const pairs: [ReturnType<typeof spawn>, ReturnType<typeof spawn>][] = [];
      const kinds: Kind[] = [K.Trooper, K.Trooper, K.Lancer, K.Tank, K.Runner, K.Trooper, K.Mortar, K.Trooper, K.Lancer, K.Tank, K.Jugger, K.Trooper];
      kinds.forEach((kind, i) => {
        const x = Math.round((cx - 10 + (i % 4) * 0.8) * TILE), y = Math.round((cy + 6 + Math.floor(i / 4) * 0.8) * TILE);
        const a = first === 0 ? spawn(g, kind, 0, x, y) : undefined;
        const b = spawn(g, kind, 1, W - x, H - y);
        const a2 = a ?? spawn(g, kind, 0, x, y);
        a2.group = 3;
        b.group = 3;
        pairs.push([a2, b]);
      });
      schedule(g, { t: 'order', p: 0, group: 3, mode: O.Attack, x: W - (cx - 8) * TILE, y: H - (cy + 7) * TILE });
      schedule(g, { t: 'order', p: 1, group: 3, mode: O.Attack, x: (cx - 8) * TILE, y: (cy + 7) * TILE });
      let fought = false;
      for (let t = 0; t < 600; t++) {
        step(g);
        if (g.events.some((e) => e.t === 'shot')) fought = true;
        for (const [a, b] of pairs) {
          expect([a.x, a.y, a.hp]).toEqual([W - b.x, H - b.y, b.hp]);
        }
      }
      expect(fought).toBe(true);
      expect(pairs.every(([a, b]) => (a.hp <= 0) === (b.hp <= 0))).toBe(true);
    }
  });

  it('a whole match between two copies of one opponent stays a mirror image of itself', () => {
    // Same plan, same dice, opposite ends of the map: ten minutes of building, scouting, flying and fighting
    // in which neither side may ever be a single step or hit point ahead. `npx tsx lab/fair.ts` runs all twelve.
    for (const scheme of ['raider', 'air'] as const) {
      const r = firstBreak(scheme, 6000);
      expect(r.tick < 0 ? 'a mirror' : `${scheme} breaks at tick ${r.tick}: ${r.detail.join('; ')}`).toBe('a mirror');
    }
  });

  it('two different opponents play the same match whichever end of the map each starts at', () => {
    // A rush against a safe expansion into Tanks, and then the same two with their seats swapped: every unit
    // of the second match must stand, tick for tick, where the first match's stands turned half a circle.
    const r = seatSwap({ scheme: 'rush', dice: 1006 }, { scheme: 'armour', dice: 2006 }, 6, 7000);
    expect(r.tick < 0 ? 'the same match' : `differs at tick ${r.tick}: ${r.detail.join('; ')}`).toBe('the same match');
    expect(r.ticks).toBeGreaterThan(3000);
  });

  it('when both sides claim the same ground on the same tick, neither gets it', () => {
    const g = createGame(1);
    g.players[0]!.blocks = g.players[1]!.blocks = 1000;
    for (const p of [0, 1]) spawn(g, K.Worker, p, 48 * TILE, 24 * TILE);
    schedule(g, { t: 'build', p: 1, kind: K.Barracks, tx: 47, ty: 23 });
    schedule(g, { t: 'build', p: 0, kind: K.Barracks, tx: 48, ty: 24 });
    step(g);
    expect(g.ents.filter((e) => e.kind === K.Barracks).length).toBe(0);
    expect(g.events.filter((e) => e.t === 'refused').length).toBe(2);
    // On their own, either is fine.
    schedule(g, { t: 'build', p: 1, kind: K.Barracks, tx: 47, ty: 23 });
    step(g);
    expect(g.ents.filter((e) => e.kind === K.Barracks).length).toBe(1);
  });
});

describe('fog of war', () => {
  it('the opponent is shown only what its own units can see', () => {
    const g = createGame(3);
    const bots = [new Bot(0, 3, { plan: 'standard' }), new Bot(1, 4, { plan: 'rush' })];
    for (let i = 0; i < 2600; i++) {
      for (const b of bots) for (const c of b.think(makeView(g, b.p))) schedule(g, c);
      step(g);
      if (i % 50 !== 0) continue;
      for (const p of [0, 1]) {
        const v = makeView(g, p);
        for (const e of v.enemies) expect(visibleTo(g, p, e)).toBe(true);
        for (const e of v.own) expect(e.owner).toBe(p);
        expect(v.ghosts.every((gh) => gh.owner !== p)).toBe(true);
      }
    }
  });

  it('nothing is seen at the start but your own base', () => {
    const g = createGame(1);
    const v = makeView(g, 0);
    expect(v.enemies.length).toBe(0);
    expect(v.ghosts.length).toBe(0);
  });
});

describe('the opponent finishes what it starts', () => {
  it('searches every enemy base site: a last Nest on the fifth site of Three Roads is found, and the match ends', () => {
    // This match once ran to the 30-minute limit: the winner walked four of the loser's five sites, over and over.
    // (Who wins it has changed with the rules since; that it ends is the point. The lab counts unfinished matches on every map.)
    const r = playMatch(232025, { level: 1 }, { level: 1 }, 18000, undefined, ['green', 'dino'], 'roads');
    expect(r.winner).toBeGreaterThanOrEqual(0);
    expect(r.ticks).toBeLessThan(18000);
  }, 60000);
});

describe('determinism', () => {
  it('the same seed and commands give the identical match', () => {
    const a = playMatch(42, { plan: 'standard' }, { plan: 'greedy' }, 4000);
    const b = playMatch(42, { plan: 'standard' }, { plan: 'greedy' }, 4000);
    expect(a.hash).toBe(b.hash);
    expect(a.ticks).toBe(b.ticks);
    expect(a.commands).toBe(b.commands);
  });

  it('a long match with Tanks, Gunships and research on the field is identical too', () => {
    const play = (seed: number) => playMatch(seed, { plan: 'standard', tech: 'armour' }, { plan: 'standard', tech: 'air' }, 7000);
    // Which seed gives a match this full shifts every time the opponent is retuned, so look for one.
    let seed = 3;
    let a = play(seed);
    const full = () => a.ticks > 5000 && (a.made[0].Tank ?? 0) > 0 && (a.made[1].Gunship ?? 0) > 0 && a.research[0]! + a.research[1]! > 0;
    while (!full() && seed < 12) a = play(++seed);
    expect(full()).toBe(true);
    const b = play(seed);
    expect(a.hash).toBe(b.hash);
    expect(a.commands).toBe(b.commands);
    expect(a.batteries[0]).toBeGreaterThan(500);
  });

  it('a match replays exactly from its command log', () => {
    const g = createGame(9);
    const bots = [new Bot(0, 9), new Bot(1, 10)];
    for (let i = 0; i < 2500; i++) {
      for (const b of bots) for (const c of b.think(makeView(g, b.p))) schedule(g, c);
      step(g);
    }
    const replay = createGame(9);
    const log = [...g.log];
    let k = 0;
    for (let i = 0; i < 2500; i++) {
      while (k < log.length && log[k]!.tick === replay.tick + 1) replay.pending.push({ tick: replay.tick + 1, cmd: log[k++]!.cmd });
      step(replay);
    }
    expect(hash(replay)).toBe(hash(g));
  });

  it('uses whole numbers only, with either faction on the field', () => {
    for (const sides of [['green', 'green'], ['dino', 'green'], ['dino', 'dino']] as const) {
      const g = createGame(5, undefined, sides);
      const bots = [new Bot(0, 5, { faction: sides[0], foe: sides[1] }), new Bot(1, 6, { faction: sides[1], foe: sides[0] })];
      for (let i = 0; i < 1500; i++) {
        for (const b of bots) for (const c of b.think(makeView(g, b.p))) schedule(g, c);
        step(g);
      }
      for (const e of g.ents) {
        expect(Number.isInteger(e.x) && Number.isInteger(e.y) && Number.isInteger(e.hp)).toBe(true);
        expect(Number.isInteger(e.frac) && Number.isInteger(e.amount) && Number.isInteger(e.eggs)).toBe(true);
      }
      for (const pl of g.players) expect(Number.isInteger(pl.blocks) && Number.isInteger(pl.gas) && Number.isInteger(pl.supply)).toBe(true);
    }
  });

  it('a match with dinosaurs on the field is identical on a re-run and on a replay from its command log', () => {
    const sides = ['dino', 'green'] as const;
    const a = playMatch(42, { plan: 'standard', tech: 'armour' }, { plan: 'standard', tech: 'armour' }, 4500, undefined, sides);
    const b = playMatch(42, { plan: 'standard', tech: 'armour' }, { plan: 'standard', tech: 'armour' }, 4500, undefined, sides);
    expect(a.hash).toBe(b.hash);
    expect(a.commands).toBe(b.commands);
    expect((a.made[0].Raptor ?? 0) + (a.made[0].Horn ?? 0)).toBeGreaterThan(20);
    // And once more from the orders alone.
    const g = createGame(9, undefined, sides);
    const bots = [new Bot(0, 9, { faction: 'dino', foe: 'green' }), new Bot(1, 10, { faction: 'green', foe: 'dino' })];
    for (let i = 0; i < 2500; i++) {
      for (const bot of bots) for (const c of bot.think(makeView(g, bot.p))) schedule(g, c);
      step(g);
    }
    const again = createGame(9, undefined, sides);
    const log = [...g.log];
    let k = 0;
    for (let i = 0; i < 2500; i++) {
      while (k < log.length && log[k]!.tick === again.tick + 1) again.pending.push({ tick: again.tick + 1, cmd: log[k++]!.cmd });
      step(again);
    }
    expect(hash(again)).toBe(hash(g));
  });
});

describe('content', () => {
  it('every unit has a place to be trained and sane numbers', () => {
    for (const d of Object.values(DEFS)) expect(d.hp).toBeGreaterThan(0);
    for (const f of FACTION_LIST.map((x) => FACTIONS[x])) {
      for (const k of f.units) {
        const d = def(k);
        expect(d.building).toBe(false);
        expect(f.buildings).toContain(d.madeAt);
        expect(d.speed).toBeGreaterThan(0);
        expect(d.supply).toBeGreaterThan(0);
        expect(d.short.length).toBeLessThanOrEqual(8);
        for (const need of d.needs) expect(f.buildings).toContain(need);
        // Everything that fights can be hurt by something, in its own faction and in the other.
        for (const foe of FACTION_LIST.map((x) => FACTIONS[x])) {
          expect(foe.units.some((o) => def(o).vs[d.cls]! > 0 && def(o).range > 0)).toBe(true);
        }
      }
      for (const k of f.buildings) {
        expect(def(k).building).toBe(true);
        expect(def(k).size).toBeGreaterThan(0);
        expect(def(k).short.length).toBeLessThanOrEqual(8);
        for (const need of def(k).needs) expect(f.buildings).toContain(need);
      }
      // Eight buildings fit a three-by-three panel; so do nine Green units and seven dinosaurs.
      expect(f.buildings.length).toBe(8);
      expect(f.units.length).toBeLessThanOrEqual(9);
    }
    expect(FACTIONS.green.units.length).toBe(9);
    expect(FACTIONS.dino.units.length).toBe(7);
    expect(FACTIONS.knight.units.length).toBe(7);
    expect(RULES.groups).toBe(4);
  });
});
