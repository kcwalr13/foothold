// Who beats whom, by the game's own battles: every creature the Realm has against every other, gold for gold (a
// people's at its price in town, a dwelling's at its hire, a wild thing at what it is worth), nobody leading, at
// two sizes of army. What a creature's card says is what comes out of this and nothing else:
//   npx tsx lab/_lore.ts > src/app/realm/lore.ts      (two or three minutes; src/app/realm/lore.test.ts samples it)
import { DWELLINGS, PLAYABLE, people } from '../src/realm/data';
import { fought } from '../src/realm/fight';
import type { FightSeat } from '../src/realm/types';
import { def } from '../src/sim/data';
import { K } from '../src/sim/types';

const price = new Map<number, number>();
for (const f of PLAYABLE) for (const c of people(f).creatures) price.set(c.kind, c.gold);
for (const d of DWELLINGS) if (!price.has(d.kind)) price.set(d.kind, d.gold);
for (const k of [K.Goblin, K.Brigand, K.Spider, K.Troll, K.Wraith, K.HillGiant, K.Wyvern, K.Golem, K.Wyrm, K.Lich, K.Skeleton]) price.set(k, def(k).cost);
const kinds = [...price.keys()];
const host = (kind: number, gold: number): FightSeat => {
  const army = [{ kind: kind as never, n: Math.max(1, Math.round(gold / price.get(kind)!)) }];
  return { owner: -1, hero: -1, people: 'knight', army, parts: [{ hero: -1, army }], arms: 0, towers: 0, stance: 0 };
};
/** How it goes for `a`: 1 is a win without loss, -1 a defeat that cost the other nothing. */
const goes = (a: number, b: number, gold: number): number => {
  const sa = host(a, gold), sb = host(b, gold), out = fought({ seed: 1, seats: [sa, sb] });
  if (out.winner === -1) return 0;
  const w = out.winner, left = (out.after[w]?.[0]?.n ?? 0) / (w === 0 ? sa : sb).army[0]!.n;
  return w === 0 ? Math.max(0.01, left) : -Math.max(0.01, left);
};
const table = new Map<number, Map<number, number>>(kinds.map((k) => [k, new Map()]));
for (let i = 0; i < kinds.length; i++) for (let j = i + 1; j < kinds.length; j++) {
  const [a, b] = [kinds[i]!, kinds[j]!], small = goes(a, b, 4000), big = goes(a, b, 8000);
  // Said only of what comes out the same way at both sizes, and clearly.
  const clear = small * big > 0 && Math.min(Math.abs(small), Math.abs(big)) > 0.22 ? (small + big) / 2 : 0;
  table.get(a)!.set(b, clear); table.get(b)!.set(a, -clear);
}
const lines = kinds.map((k) => {
  const all = [...table.get(k)!].sort((p, q) => q[1] - p[1]);
  return `  [K.${Object.entries(K).find(([, v]) => v === k)![0]}]: { beats: [${all.filter(([, v]) => v > 0).map(([q]) => q).join(', ')}], falls: [${all.filter(([, v]) => v < 0).reverse().map(([q]) => q).join(', ')}] },`;
});
console.log(`// Made by lab/_lore.ts from the game's own battles: who beats whom, gold for gold, the clearest first. Not to be edited by hand.
import { K } from '../../sim/types';

export const LORE: Readonly<Record<number, { beats: readonly number[]; falls: readonly number[] }>> = {
${lines.join('\n')}
};`);
