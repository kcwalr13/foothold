// All Lancers (or another one-trick build) against the Normal opponent of each faction. Run: npx tsx lab/_trick.ts [trick] [seeds]
import { SCHEMES } from '../src/ai/bot';
import { playAll, type Job } from './pool';
const trick = (process.argv[2] ?? 'lancers') as any, each = Number(process.argv[3] ?? 3);
for (const foe of ['green', 'dino'] as const) {
  const jobs: Job[] = [];
  let k = 0;
  for (const scheme of SCHEMES) for (let s = 1; s <= each; s++) {
    jobs.push({ seed: s * 61 + 5 + 1031 * k++, a: { trick, level: 1 }, b: { scheme, level: 1 }, maxTicks: 18000, factions: ['green', foe] });
    jobs.push({ seed: s * 61 + 6 + 1031 * k++, a: { scheme, level: 1 }, b: { trick, level: 1 }, maxTicks: 18000, factions: [foe, 'green'] });
  }
  const rs = await playAll(jobs);
  let w = 0, n = 0, len = 0;
  rs.forEach((r, i) => { if (r.winner < 0) return; n++; len += r.ticks; if (r.winner === i % 2) w++; });
  console.log(`${trick} against ${foe}: ${Math.round((100 * w) / n)}% of ${n}, mean ${(len / n / 600).toFixed(1)} min`);
}
