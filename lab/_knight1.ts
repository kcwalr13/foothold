// A handful of matches with the Castle Knights in, one at a time, to see that they play at all.
import { playMatch, mmss } from './match';
import type { Faction } from '../src/sim/types';
const pairs: [Faction, Faction][] = [['knight', 'green'], ['dino', 'knight'], ['knight', 'knight']];
const n = Number(process.argv[2] ?? 1);
for (const f of pairs) for (let i = 0; i < n; i++) {
  const t0 = Date.now();
  const r = playMatch(31 + i * 7, { level: 1 }, { level: 1 }, 18000, undefined, f);
  console.log(f.join(' v '), 'seed', 31 + i * 7, 'winner', r.winner, mmss(r.ticks), r.schemes.join('/'), JSON.stringify(r.made), 'hqs', r.hqs.join(','), 'research', r.research.join(','), r.studied.join(','), `${Date.now() - t0}ms`);
}
