// When the opponents reach each tier, and put up the first building that waits for one.
import { playMatch, mmss } from './match';
import { FACTIONS, def, tierOf } from '../src/sim/data';
import type { Faction } from '../src/sim/types';
const n = Number(process.argv.filter((a) => !a.startsWith('--'))[2] ?? 4);
const pair = (process.argv.find((a) => a.startsWith('--pair='))?.slice(7) ?? 'green,dino').split(',') as [Faction, Faction];
const pairs: [Faction, Faction][] = [pair, [pair[1], pair[0]]];
for (let i = 0; i < n; i++) {
  const f = pairs[i % 2]!;
  const at: Record<string, number>[] = [{}, {}];
  const r = playMatch(100 + i * 13, { level: 1 }, { level: 1 }, 18000, (g) => {
    for (const pl of g.players) {
      const t = tierOf(pl);
      if (t >= 2 && at[pl.id]!.t2 === undefined) at[pl.id]!.t2 = g.tick;
      if (t >= 3 && at[pl.id]!.t3 === undefined) at[pl.id]!.t3 = g.tick;
      for (const e of g.ents) if (e.owner === pl.id && def(e.kind).building && def(e.kind).tier > 1 && at[pl.id]![def(e.kind).short] === undefined) at[pl.id]![def(e.kind).short] = g.tick;
    }
  }, f);
  console.log(f.join(' v '), r.schemes.join('/'), 'winner', r.winner, mmss(r.ticks), JSON.stringify(r.made), at.map((a, p) => `${FACTIONS[f[p]!].name}: ${Object.entries(a).map(([k, v]) => `${k} ${mmss(v)}`).join(', ')}`).join(' | '));
}
