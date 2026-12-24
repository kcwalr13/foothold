import { describe, expect, it } from 'vitest';
import { K, def } from '../../kinds';
import { hexDef } from '../../hex/data';
import { DWELLINGS, PLAYABLE, people } from '../../realm/data';
import { matches } from '../../realm/duel';
import { saysOf } from './Creature';
import { LORE } from './lore';

describe("a creature's card", () => {
  it('says whom it is best and worst against as the battles go (out of date? lab/_lore.ts makes the table again)', () => {
    expect(LORE).toEqual(matches());
  });
  it('pikes are the answer to riders and great beasts', () => {
    expect(LORE[K.Pikeman]!.best).toContain(K.Knight);
    expect(LORE[K.Pikeman]!.best.slice(0, 8).filter((k) => hexDef(k).great).length).toBeGreaterThan(3);
    expect(LORE[K.Knight]!.worst.slice(0, 3)).toContain(K.Pikeman);
  });
  it('every creature a realm can hold has a card with something to say', () => {
    const kinds = [...PLAYABLE.flatMap((f) => people(f).creatures.map((c) => c.kind as number)), ...DWELLINGS.map((d) => d.kind as number), K.Goblin, K.Brigand, K.Spider, K.Troll, K.Wraith, K.HillGiant, K.Wyvern, K.Golem, K.Wyrm, K.Lich, K.Skeleton];
    for (const k of kinds) { expect(LORE[k], def(k).name).toBeDefined(); expect(saysOf(k).length, def(k).name).toBeGreaterThan(10); }
  });
});
