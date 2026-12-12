// The faction headline broken down by the plan each side picked and by how long the match ran.
import { playAll, type Job } from './pool';
const args = process.argv.filter((a) => !a.startsWith('--'));
const n = Number(args[2] ?? 216);
const jobs: Job[] = [];
for (let i = 0; i < n; i++) {
  const seed = i * 37 + 11 + 1049 * (216 + i);
  jobs.push(i % 2 === 0 ? { seed, a: { level: 1 }, b: { level: 1 }, maxTicks: 18000, factions: ['dino', 'green'] } : { seed, a: { level: 1 }, b: { level: 1 }, maxTicks: 18000, factions: ['green', 'dino'] });
}
const rs = await playAll(jobs);
const by = new Map<string, [number, number]>();
const add = (k: string, won: boolean) => { const v = by.get(k) ?? [0, 0]; v[0] += won ? 1 : 0; v[1]++; by.set(k, v); };
let dino = 0, fin = 0;
rs.forEach((r, i) => {
  const d = i % 2 === 0 ? 0 : 1;
  if (r.winner < 0) return;
  fin++;
  const won = r.winner === d;
  if (won) dino++;
  add(`dino ${r.schemes[d]}`, won);
  add(`green ${r.schemes[1 - d]}`, won);
  add(`len ${r.ticks < 3000 ? 'a <5' : r.ticks < 4800 ? 'b 5-8' : r.ticks < 7200 ? 'c 8-12' : 'd 12+'}`, won);
  add(`half ${i < n / 2 ? 1 : 2}`, won);
});
console.log(`Dino ${Math.round((100 * dino) / fin)}% of ${fin}`);
for (const [k, v] of [...by].sort((a, b) => (a[0] < b[0] ? -1 : 1))) console.log(`  ${k.padEnd(18)} ${String(Math.round((100 * v[0]) / v[1])).padStart(3)}% of ${v[1]}`);
