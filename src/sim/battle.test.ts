// The battlefield: the old game's rules engine, kept for the Realm's fights. A battle has no dice, so the same
// two armies always fight the same fight; these tests hold it to that, to fairness between its two ends, and
// to a handful of checksums that say when a change to the rules has changed how battles go.
import { describe, expect, it } from 'vitest';
import { ARENA, FIGURES, battleScale, createBattle, groupsOf, heroStands, survivors, type BattlePart, type BattleSide } from './battle';
import { STRIKES, def, strikeDmg } from './data';
import { hash, maxHp, standing } from './state';
import { step } from './step';
import { K, TILE, type Kind } from './types';

type Army = [Kind, number][];
const part = (army: Army, hero?: { lvl: number; skills?: number[]; strike?: number }): BattlePart => ({
  army: army.map(([kind, n]) => ({ kind, n })),
  hero: hero ? { kind: K.Champion, lvl: hero.lvl, skills: hero.skills ?? [], strike: hero.strike } : undefined,
});
const side = (parts: BattlePart[], towers = 0, arms = 0): BattleSide => ({ faction: 'knight', parts, weapons: arms, armour: arms, towers });
const count = (army: readonly { n: number }[]) => army.reduce((s, st) => s + st.n, 0);

function fight(a: BattleSide, b: BattleSide, seed = 1) {
  const g = createBattle(seed, [a, b]);
  while (g.winner === -1 && g.tick < 1800) step(g);
  return { g, winner: g.winner, ticks: g.tick, left: [survivors(g, 0), survivors(g, 1)] as const, heroes: [heroStands(g, 0), heroStands(g, 1)] as const, hash: hash(g) };
}

const RETINUE = side([part([[K.Swordsman, 8], [K.Archer, 5]], { lvl: 1 })]);
const HOST = side([part([[K.Swordsman, 20], [K.Archer, 14], [K.Pikeman, 10], [K.Knight, 6], [K.Catapult, 3], [K.Dragon, 1]], { lvl: 5, skills: [2, 1, 1, 0] })], 0, 1);
const WILD = side([part([[K.Ogre, 4], [K.Brigand, 12], [K.Wolf, 8]])]);
const COMPANY = side([part([[K.Swordsman, 14], [K.Archer, 10], [K.Pikeman, 6]], { lvl: 3, skills: [1, 1] }), part([[K.Swordsman, 10], [K.Archer, 8], [K.Catapult, 2]], { lvl: 2 })]);
const TOWN = side([part([[K.Swordsman, 10], [K.Archer, 8]], { lvl: 2 }), part([[K.Swordsman, 6], [K.Pikeman, 5]])], 4, 1);

describe('a battle', () => {
  it('is the same fight every time it is fought', () => {
    const a = fight(HOST, WILD), b = fight(HOST, WILD);
    expect(b.hash).toBe(a.hash);
    expect(b.ticks).toBe(a.ticks);
    expect(b.left).toEqual(a.left);
    // The seed is only a name for the fight: nothing in a battle is rolled for.
    expect(fight(HOST, WILD, 99).left).toEqual(a.left);
  });
  it('is fair to both ends of the field: the same two armies with their seats swapped fight the same fight turned round', () => {
    const pairs: [BattleSide, BattleSide][] = [[RETINUE, WILD], [HOST, COMPANY], [COMPANY, TOWN], [HOST, TOWN], [side([part([[K.Dragon, 3]])]), side([part([[K.Archer, 30]])])]];
    for (const [x, y] of pairs) {
      const a = fight(x, y), b = fight(y, x);
      expect(b.ticks).toBe(a.ticks);
      expect(b.winner).toBe(a.winner < 0 ? a.winner : 1 - a.winner);
      expect(b.left[0]).toEqual(a.left[1]);
      expect(b.left[1]).toEqual(a.left[0]);
      expect(b.heroes).toEqual([a.heroes[1], a.heroes[0]]);
    }
  });
  it('and to the wild things of a country: what flies, what throws, what bursts among a crowd', () => {
    const wild = (...a: [number, number][]) => side([part(a as never)]);
    const pairs: [BattleSide, BattleSide][] = [
      [RETINUE, wild([K.Spider, 6], [K.Goblin, 6])],
      [COMPANY, wild([K.Troll, 3], [K.Goblin, 10])],
      [COMPANY, wild([K.Harpy, 10], [K.Brigand, 6])],
      [HOST, wild([K.Wraith, 16], [K.Skeleton, 30])],
      [HOST, wild([K.HillGiant, 3], [K.Wyvern, 4])],
      [HOST, wild([K.Golem, 4], [K.Troll, 2], [K.Wolf, 12])],
      [HOST, wild([K.Wyrm, 1], [K.Wyvern, 4])],
      [HOST, wild([K.Lich, 3], [K.Skeleton, 40], [K.Wraith, 12])],
      [wild([K.Wyrm, 1], [K.Harpy, 8]), wild([K.Lich, 2], [K.Troll, 3], [K.Brigand, 10])],
    ];
    for (const [x, y] of pairs) {
      const a = fight(x, y), b = fight(y, x);
      expect(b.ticks).toBe(a.ticks);
      expect(b.winner).toBe(a.winner < 0 ? a.winner : 1 - a.winner);
      expect(b.left[0]).toEqual(a.left[1]);
      expect(b.left[1]).toEqual(a.left[0]);
      expect(b.heroes).toEqual([a.heroes[1], a.heroes[0]]);
      // (And somebody wins it: a fight nobody can finish would be a fight nobody can be sent to.)
      expect(a.winner).toBeGreaterThanOrEqual(0);
    }
  });
  it('between two armies alike ends with nobody the winner', () => {
    const r = fight(RETINUE, RETINUE);
    expect(r.winner).toBeLessThan(0);
    expect(r.left[0]).toEqual(r.left[1]);
  });
  it('stands each company under its own banner: a hero leads its own soldiers, and those nobody leads fight as one', () => {
    const parts = [part([[K.Swordsman, 4]], { lvl: 2 }), part([[K.Archer, 3]]), part([[K.Pikeman, 5]], { lvl: 1 }), part([[K.Swordsman, 2]])];
    expect(groupsOf(parts)).toEqual([0, 3, 1, 3]);
    const g = createBattle(1, [side(parts), WILD]);
    const mine = g.ents.filter((e) => e.owner === 0);
    expect(mine.filter((e) => e.lead > 0).map((e) => [e.lead, e.group, e.lvl]).sort()).toEqual([[1, 0, 2], [2, 1, 1]]);
    expect(count(survivors(g, 0, 0))).toBe(4);
    expect(count(survivors(g, 0, 1))).toBe(5);
    expect(count(survivors(g, 0, 3))).toBe(5);
    expect(count(survivors(g, 0))).toBe(14);
    // Nothing stands exactly on the line between two tiles, where the rules would have to favour one side.
    for (const e of g.ents) expect(e.x % 256 !== 0 || e.y % 256 !== 0).toBe(true);
    // After the fight, what is left of the companies is what is left of the side.
    const r = fight(COMPANY, WILD);
    expect(count(survivors(r.g, 0, 0)) + count(survivors(r.g, 0, 1)) + count(survivors(r.g, 0, 3))).toBe(count(r.left[0]));
  });
  it('is harder to win against walls: arrow towers cost the attacker more', () => {
    const attackers = side([part([[K.Swordsman, 12], [K.Archer, 8]])]);
    const home = (towers: number) => side([part([[K.Swordsman, 8], [K.Archer, 6]])], towers);
    const open = fight(attackers, home(0)), walls = fight(attackers, home(2)), keep = fight(attackers, home(4));
    expect(count(walls.left[0])).toBeLessThan(count(open.left[0]));
    expect(count(keep.left[0])).toBeLessThanOrEqual(count(walls.left[0]));
  });
  it('goes to the better led of two armies alike', () => {
    const led = (lvl: number, skills: number[] = []) => side([part([[K.Swordsman, 10], [K.Archer, 6]], { lvl, skills })]);
    const r = fight(led(1), led(6, [2, 1]));
    expect(r.winner).toBe(1);
    expect(count(r.left[1])).toBeGreaterThan(8);
  });
  it('still comes out as it did: a change to these checksums is a change to how battles are fought', () => {
    const sums = [fight(RETINUE, side([part([[K.Goblin, 8]])])), fight(HOST, WILD), fight(COMPANY, TOWN), fight(HOST, HOST), fight(side([part([[K.Dragon, 3]])]), side([part([[K.Archer, 30]])]))].map((r) => [r.winner, r.ticks, r.hash]);
    expect(sums).toEqual(PINNED);
  });
});

describe('spells that strike', () => {
  const FIRE = 1, BOLT = 2;
  type Seen = { t: string; tick: number; owner?: number; x?: number; y?: number; x2?: number; y2?: number; r?: number };
  /** Steps a battle to its end, keeping every event it makes and the tick it was made on. */
  function watch(a: BattleSide, b: BattleSide): Seen[] {
    const g = createBattle(1, [a, b]);
    const seen: Seen[] = [];
    while (g.winner === -1 && g.tick < 1800) {
      step(g);
      for (const e of g.events) seen.push({ ...(e as object), t: e.t, tick: g.tick });
    }
    return seen;
  }
  /** The same battle fought to a tick with and without a spell: who has been hurt by the spell alone. */
  function harmed(a: (strike?: number) => BattleSide, b: BattleSide, strike: number, tick: number) {
    const w = createBattle(1, [a(strike), b]), o = createBattle(1, [a(), b]);
    while (w.tick < tick) {
      step(w);
      step(o);
    }
    return o.ents.filter((e) => e.owner === 1).map((e) => ({ kind: e.kind, lead: e.lead, lost: e.hp - (w.byId.get(e.id)?.hp ?? 0) })).filter((e) => e.lost > 0);
  }
  it('a hero with a Fireball casts it once, when the enemy is in reach, and it lands a moment later where it was thrown', () => {
    const foe = side([part([[K.Archer, 18]])]);
    const seen = watch(side([part([[K.Swordsman, 10]], { lvl: 3, strike: FIRE })]), foe);
    const cast = seen.filter((e) => e.t === 'spell'), struck = seen.filter((e) => e.t === 'struck');
    expect([cast.length, struck.length]).toEqual([1, 1]);
    const c = cast[0]!, l = struck[0]!;
    expect(c.owner).toBe(0);
    expect(c.tick).toBeGreaterThanOrEqual(10);
    expect(l.tick).toBe(c.tick + STRIKES[FIRE]!.delay);
    expect([l.x, l.y]).toEqual([c.x2, c.y2]);
    // 38 harm at level 3, which is not quite the 40 an Archer has: it kills nobody by itself, but the Swordsmen
    // who then reach those Archers lose fewer of their own.
    expect(strikeDmg(STRIKES[FIRE]!, 3)).toBe(38);
    const plain = fight(side([part([[K.Swordsman, 10]], { lvl: 3 })]), foe), fire = fight(side([part([[K.Swordsman, 10]], { lvl: 3, strike: FIRE })]), foe);
    expect(count(fire.left[0])).toBeGreaterThan(count(plain.left[0]));
  });
  it('is aimed where it does the most harm, and at soldiers only: not at a hero, not at a tower', () => {
    // Two Ogres in front, a crowd of Goblins behind them, a hero and two towers: the fire is for the crowd.
    const mine = (strike?: number) => side([part([[K.Archer, 6]], { lvl: 1, strike })]);
    const foe = side([part([[K.Ogre, 2], [K.Goblin, 24]], { lvl: 2 })], 2);
    const l = watch(mine(FIRE), foe).find((e) => e.t === 'struck')!;
    const hurt = harmed(mine, foe, FIRE, l.tick);
    expect(hurt.every((e) => e.lead === 0 && (e.kind === K.Goblin || e.kind === K.Ogre))).toBe(true);
    expect(hurt.filter((e) => e.kind === K.Goblin).length).toBeGreaterThanOrEqual(6);
    expect(hurt.filter((e) => e.kind === K.Goblin).length).toBeGreaterThan(hurt.filter((e) => e.kind === K.Ogre).length);
  });
  it('a Thunderbolt falls on the dearest soldier of the enemy, and of two as dear the healthier', () => {
    const mine = (strike?: number) => side([part([[K.Swordsman, 10]], { lvl: 1, strike })]);
    const foe = side([part([[K.Swordsman, 12], [K.Knight, 2], [K.Catapult, 1]])]);
    const l = watch(mine(BOLT), foe).find((e) => e.t === 'struck')!;
    expect(l.r).toBe(0);
    // A Knight and a Catapult are worth the same; the Knight has more to lose, so it is the Knight: 150 of its 300.
    const hurt = harmed(mine, foe, BOLT, l.tick);
    expect(hurt.map((e) => [e.kind, e.lost])).toEqual([[K.Knight, 150]]);
  });
  it('is fair to both ends: two armies that strike, with their seats swapped, fight the same fight turned round', () => {
    const pairs: [BattleSide, BattleSide][] = [
      [side([part([[K.Swordsman, 16], [K.Archer, 8]], { lvl: 3, strike: FIRE })]), side([part([[K.Archer, 14], [K.Pikeman, 8], [K.Knight, 2]], { lvl: 2, strike: BOLT })])],
      [side([part([[K.Swordsman, 12], [K.Archer, 10]], { lvl: 4, strike: FIRE })]), side([part([[K.Swordsman, 12], [K.Archer, 10]], { lvl: 2, strike: FIRE })])],
      [side([part([[K.Swordsman, 10]], { lvl: 2, strike: FIRE }), part([[K.Archer, 9]], { lvl: 2, strike: BOLT })]), WILD],
      [side([part([[K.Swordsman, 14], [K.Catapult, 2]], { lvl: 5, strike: BOLT })]), TOWN],
    ];
    for (const [x, y] of pairs) {
      const a = fight(x, y), b = fight(y, x);
      expect(b.ticks).toBe(a.ticks);
      expect(b.winner).toBe(a.winner < 0 ? a.winner : 1 - a.winner);
      expect(b.left[0]).toEqual(a.left[1]);
      expect(b.left[1]).toEqual(a.left[0]);
    }
    // Two armies alike, each with a Fireball, burn each other alike: nobody wins.
    const twin = side([part([[K.Swordsman, 10], [K.Archer, 8]], { lvl: 3, strike: FIRE })]);
    const r = fight(twin, twin);
    expect(r.winner).toBeLessThan(0);
    expect(r.left[0]).toEqual(r.left[1]);
  });
  it('a fight with no spell in it is the fight it always was', () => {
    const host = (strike?: number) => side([part([[K.Swordsman, 20], [K.Archer, 14], [K.Pikeman, 10], [K.Knight, 6], [K.Catapult, 3], [K.Dragon, 1]], { lvl: 5, skills: [2, 1, 1, 0], strike })], 0, 1);
    expect(fight(host(0), WILD).hash).toBe(fight(HOST, WILD).hash);
    expect(fight(host(FIRE), WILD).hash).not.toBe(fight(HOST, WILD).hash);
  });
});

/** Winner, length and checksum of five set battles. They change only when the battlefield's rules do: say so when they do. */
const PINNED: number[][] = [[0, 36, 3815387999], [0, 72, 201406817], [0, 147, 4057974988], [-2, 340, 44341783], [1, 70, 2153425135]];

describe('a battle too big for its field (M8: "Battle becomes weird when you have hundreds of units")', () => {
  const BIG = side([part([[K.Swordsman, 120], [K.Archer, 100], [K.Pikeman, 60], [K.Knight, 24], [K.Dragon, 6]], { lvl: 9, skills: [2, 2, 0, 1] })], 0, 1);
  const HORDE = side([part([[K.Brigand, 140], [K.Wolf, 90], [K.Ogre, 50], [K.Harpy, 16], [K.Troll, 4]])]);

  it('an army of up to seventy-two is stood a soldier to a figure, as it always was; a bigger one, several to a figure', () => {
    const of = (n: number) => battleScale([side([part([[K.Swordsman, n]])]), side([part([[K.Archer, 10]])])]);
    expect([of(1), of(FIGURES), of(FIGURES + 1), of(300), of(1000)]).toEqual([1, 1, 2, 5, 14]);
    // The bigger army sets the measure for both.
    expect(battleScale([RETINUE, BIG])).toBe(5);
    for (const e of createBattle(1, [HOST, WILD]).ents) expect(e.many).toBe(1);
  });

  it('every soldier is on the field, in health and in harm: a figure has the health of all it stands for and hits as hard as those still standing', () => {
    const g = createBattle(1, [BIG, HORDE]);
    for (const [p, s] of [[0, BIG], [1, HORDE]] as const) {
      const mine = g.ents.filter((e) => e.owner === p && e.lead === 0);
      // No more figures than the field holds (and one over for each kind, whose last figure may be a short one).
      expect(mine.length).toBeLessThanOrEqual(FIGURES + s.parts[0]!.army.length);
      for (const st of s.parts[0]!.army) {
        const of = mine.filter((e) => e.kind === st.kind);
        expect(of.reduce((n, e) => n + e.many, 0), `${def(st.kind).plural}`).toBe(st.n);
        expect(of.reduce((n, e) => n + e.hp, 0)).toBe(st.n * def(st.kind).hp);
        // As nearly of a size as whole soldiers allow.
        expect(Math.max(...of.map((e) => e.many)) - Math.min(...of.map((e) => e.many))).toBeLessThanOrEqual(1);
      }
      expect(survivors(g, p)).toEqual(s.parts[0]!.army.map((st) => ({ kind: st.kind, n: st.n })).sort((a, b) => survivors(g, p).findIndex((x) => x.kind === a.kind) - survivors(g, p).findIndex((x) => x.kind === b.kind)));
    }
    // Nobody is stood off the edge of the field (where the thirty-fourth rank of three hundred used to be).
    for (const e of g.ents) expect(e.x >= 0 && e.y >= 0 && e.x < ARENA.w * TILE && e.y < ARENA.h * TILE).toBe(true);
    // A figure of five with the health of two and a bit left is three soldiers standing.
    const f = g.ents.find((e) => e.many === 5)!;
    expect([maxHp(f), standing(f)]).toEqual([5 * def(f.kind).hp, 5]);
    f.hp = 2 * def(f.kind).hp + 1;
    expect(standing(f)).toBe(3);
    f.hp = 1;
    expect(standing(f)).toBe(1);
  });

  it('is fought to an end well inside its time, and is the same fight from either end of the field', () => {
    const a = fight(BIG, HORDE), b = fight(HORDE, BIG);
    expect(a.winner).toBeGreaterThanOrEqual(0);
    expect(a.ticks).toBeLessThan(600);
    expect([b.winner, b.ticks]).toEqual([1 - a.winner, a.ticks]);
    expect(b.left[1 - a.winner]).toEqual(a.left[a.winner]);
    // Nobody ends with more than it began with, of any kind.
    const began = (s: BattleSide) => new Map(s.parts[0]!.army.map((st) => [st.kind, st.n]));
    for (const [k, s] of [[0, BIG], [1, HORDE]] as const) for (const st of a.left[k]) expect(st.n).toBeLessThanOrEqual(began(s).get(st.kind)!);
    expect(count(a.left[a.winner]!)).toBeGreaterThan(0);
    // And the same fight twice is the same fight.
    expect(fight(BIG, HORDE).hash).toBe(a.hash);
  });

  it('comes out much as the same fight a quarter of the size does: the measure changes how finely it is drawn, not who wins', () => {
    const small = (s: BattleSide, d: number): BattleSide => ({ ...s, parts: s.parts.map((pt) => ({ ...pt, army: pt.army.map((st) => ({ kind: st.kind, n: Math.max(1, Math.round(st.n / d)) })) })) });
    const a = fight(BIG, HORDE), q = fight(small(BIG, 4), small(HORDE, 4));
    expect(battleScale([small(BIG, 4), small(HORDE, 4)])).toBeLessThan(battleScale([BIG, HORDE]));
    expect(q.winner).toBe(a.winner);
    const share = (r: typeof a, s: BattleSide) => count(r.left[r.winner]!) / count(s.parts[0]!.army);
    const big = a.winner === 0 ? BIG : HORDE;
    expect(Math.abs(share(a, big) - share(q, small(big, 4)))).toBeLessThan(0.2);
  });

  it('a Thunderbolt called down on a figure fells no more than one of the soldiers it stands for', () => {
    const caster = side([part([[K.Archer, 4]], { lvl: 10, strike: 2 })]);
    const g = createBattle(1, [caster, side([part([[K.Swordsman, 400]])])]);
    expect(battleScale([caster, side([part([[K.Swordsman, 400]])])])).toBe(6);
    const one = def(K.Swordsman).hp;
    expect(strikeDmg(STRIKES[2]!, 10)).toBeGreaterThan(one);
    let before = new Map(g.ents.filter((e) => e.owner === 1).map((e) => [e.id, e.hp]));
    let struck = false;
    while (g.winner === -1 && g.tick < 400 && !struck) {
      before = new Map(g.ents.filter((e) => e.owner === 1).map((e) => [e.id, e.hp]));
      step(g);
      struck = g.events.some((e) => e.t === 'struck');
    }
    expect(struck).toBe(true);
    // Whatever else hit it on that tick, an arrow or two, the bolt itself took one soldier's health and no more.
    const worst = Math.max(...g.ents.filter((e) => e.owner === 1 && before.has(e.id)).map((e) => before.get(e.id)! - e.hp));
    expect(worst).toBeLessThan(one + 4 * def(K.Archer).dmg * 2 + 60);
    expect(worst).toBeGreaterThanOrEqual(Math.min(one, 1));
  });
});
