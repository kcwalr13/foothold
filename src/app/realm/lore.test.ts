import { describe, expect, it } from 'vitest';
import { DWELLINGS, PLAYABLE, people } from '../../realm/data';
import { fought } from '../../realm/fight';
import type { FightSeat } from '../../realm/types';
import { def } from '../../sim/data';
import { K } from '../../sim/types';
import { saysOf } from './Creature';
import { LORE } from './lore';

describe("a creature's card", () => {
  const price = (kind: number): number => PLAYABLE.flatMap((f) => people(f).creatures).find((c) => c.kind === kind)?.gold ?? DWELLINGS.find((d) => d.kind === kind)?.gold ?? def(kind as never).cost;
  const host = (kind: number, gold: number): FightSeat => {
    const army = [{ kind: kind as never, n: Math.max(1, Math.round(gold / price(kind))) }];
    return { owner: -1, hero: -1, people: 'knight', army, parts: [{ hero: -1, army }], arms: 0, towers: 0, stance: 0 };
  };
  it('says whom it beats and whom it falls to as the battles go (a sample of the table; lab/_lore.ts makes all of it)', () => {
    let n = 0;
    for (const [k, l] of Object.entries(LORE)) {
      const kind = Number(k), a = l.beats[Number(k) % Math.max(1, l.beats.length)], b = l.falls[Number(k) % Math.max(1, l.falls.length)];
      if (a !== undefined) { n++; expect(fought({ seed: 3, seats: [host(kind, 4000), host(a, 4000)] }).winner, `${def(kind as never).name} beats ${def(a as never).name}`).toBe(0); }
      if (b !== undefined) { n++; expect(fought({ seed: 3, seats: [host(kind, 4000), host(b, 4000)] }).winner, `${def(kind as never).name} falls to ${def(b as never).name}`).toBe(1); }
    }
    expect(n).toBeGreaterThan(60);
  });
  it('every creature a realm can hold has a card with something to say', () => {
    const kinds = [...PLAYABLE.flatMap((f) => people(f).creatures.map((c) => c.kind as number)), ...DWELLINGS.map((d) => d.kind as number), K.Goblin, K.Brigand, K.Spider, K.Troll, K.Wraith, K.HillGiant, K.Wyvern, K.Golem, K.Wyrm, K.Lich, K.Skeleton];
    for (const k of kinds) { expect(LORE[k], def(k as never).name).toBeDefined(); expect(saysOf(k).length, def(k as never).name).toBeGreaterThan(10); }
  });
});
