// One kind of creature against another, gold for gold: what the lab makes the creature cards' table from, and the
// tests sample it by. Nothing in the game's own rules asks this.
import { bare, pool } from '../hex/battle';
import { play } from '../hex/captain';
import { HEX, hexDef } from '../hex/data';
import { begin } from '../hex/field';
import { worth, type Kind } from '../kinds';
import { DWELLINGS, PLAYABLE, bettered, people } from './data';

/** What one costs whoever raises it, crystal and iron counted at a little under what a Market asks; or what it hires for; or what it is worth. */
export function priceOf(kind: number): number {
  for (const f of PLAYABLE) for (const q of people(f).creatures) for (const c of [q, bettered(q)]) if (c.kind === kind) return c.gold + c.crystal * 200 + (c.iron ?? 0) * 120;
  return DWELLINGS.find((d) => d.kind === kind)?.gold ?? worth(kind);
}

/** How it goes for `a`, from 1 (won without loss) to -1, over two sizes of host, each coming to the other in turn. */
function goes(a: number, b: number): number {
  let sum = 0;
  for (const gold of [4000, 9000]) for (const first of [0, 1]) {
    const host = (kind: number) => ({ army: [{ kind: kind as Kind, n: Math.max(1, Math.round(gold / priceOf(kind))) }], back: bare() });
    const f = play(begin({ place: 5, ground: 1, biome: 0, first, holds: -1, walls: 0, sides: [host(a), host(b)] }));
    for (const s of f.bands) if (!s.called) sum += ((s.side === 0 ? 1 : -1) * pool(s)) / (s.n0 * hexDef(s.kind).hp);
  }
  return sum / 4;
}

/**
 * Whom each creature is at its best against, and whom at its worst: every kind against every other, and what is
 * left when how each does against everybody is taken away. (Two heaps of one kind each are not a battle: a heap of
 * bows beats most heaps. What is worth knowing is who is a better answer to whom than its price says.)
 */
export function matches(): Record<number, { best: number[]; worst: number[] }> {
  const kinds = [...new Set<number>([...PLAYABLE.flatMap((f) => people(f).creatures.map((c) => c.kind as number)), ...DWELLINGS.map((d) => d.kind as number), ...Object.keys(HEX).map(Number)])];
  const v = new Map<string, number>(), mean = new Map<number, number>();
  for (let i = 0; i < kinds.length; i++) for (let j = i + 1; j < kinds.length; j++) {
    const g = goes(kinds[i]!, kinds[j]!);
    v.set(`${kinds[i]}:${kinds[j]}`, g);
    v.set(`${kinds[j]}:${kinds[i]}`, -g);
  }
  for (const a of kinds) mean.set(a, kinds.reduce((s, b) => s + (v.get(`${a}:${b}`) ?? 0), 0) / (kinds.length - 1));
  const out: Record<number, { best: number[]; worst: number[] }> = {};
  for (const a of kinds) {
    const l = kinds.filter((b) => b !== a).map((b) => ({ b, k: Math.round((v.get(`${a}:${b}`)! - mean.get(a)! + mean.get(b)!) * 1000) })).sort((p, q) => q.k - p.k || p.b - q.b);
    out[a] = { best: l.filter((q) => q.k > 250).map((q) => q.b), worst: l.filter((q) => q.k < -250).reverse().map((q) => q.b) };
  }
  return out;
}
