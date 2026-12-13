// The battlefield: the old game's rules engine, kept for the Realm's fights. A battle has no dice, so the same
// two armies always fight the same fight; these tests hold it to that, to fairness between its two ends, and
// to a handful of checksums that say when a change to the rules has changed how battles go.
import { describe, expect, it } from 'vitest';
import { createBattle, groupsOf, heroStands, survivors, type BattlePart, type BattleSide } from './battle';
import { hash } from './state';
import { step } from './step';
import { K, type Kind } from './types';

type Army = [Kind, number][];
const part = (army: Army, hero?: { lvl: number; skills?: number[] }): BattlePart => ({
  army: army.map(([kind, n]) => ({ kind, n })),
  hero: hero ? { kind: K.Champion, lvl: hero.lvl, skills: hero.skills ?? [] } : undefined,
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

/** Winner, length and checksum of five set battles. They change only when the battlefield's rules do: say so when they do. */
const PINNED: number[][] = [[0, 36, 3815387999], [0, 72, 201406817], [0, 147, 4057974988], [-2, 340, 44341783], [1, 70, 2153425135]];
