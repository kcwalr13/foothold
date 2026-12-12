// A faction headline broken down by the plan each side picked and by how long the match ran. By default the
// Dino Pack against the Green Army; `--pair=knight,green` for another pairing (the first is the one counted),
// `--map=roads` for another map. The seeds are the official headline's.
import type { Faction } from '../src/sim/types';
import { playAll, type Job } from './pool';
const args = process.argv.filter((a) => !a.startsWith('--'));
const n = Number(args[2] ?? 216);
const flag = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const [A, B] = (flag('pair') ?? 'dino,green').split(',') as [Faction, Faction];
const map = flag('map') ?? 'twin';
const jobs: Job[] = [];
for (let i = 0; i < n; i++) {
  const seed = i * 37 + 11 + 1049 * (216 + i);
  jobs.push(i % 2 === 0 ? { seed, a: { level: 1 }, b: { level: 1 }, maxTicks: 18000, factions: [A, B], map } : { seed, a: { level: 1 }, b: { level: 1 }, maxTicks: 18000, factions: [B, A], map });
}
const rs = await playAll(jobs);
const by = new Map<string, [number, number]>();
const add = (k: string, won: boolean) => { const v = by.get(k) ?? [0, 0]; v[0] += won ? 1 : 0; v[1]++; by.set(k, v); };
let wins = 0, fin = 0;
const made: [Record<string, number>, Record<string, number>] = [{}, {}];
rs.forEach((r, i) => {
  const d = i % 2 === 0 ? 0 : 1;
  for (const [k, v] of Object.entries(r.made[d]!)) made[0][k] = (made[0][k] ?? 0) + v;
  for (const [k, v] of Object.entries(r.made[1 - d]!)) made[1][k] = (made[1][k] ?? 0) + v;
  if (r.winner < 0) return;
  fin++;
  const won = r.winner === d;
  if (won) wins++;
  add(`${A} ${r.schemes[d]}`, won);
  add(`${B}${A === B ? '2' : ''} ${r.schemes[1 - d]}`, won);
  add(`len ${r.ticks < 3000 ? 'a <5' : r.ticks < 4800 ? 'b 5-8' : r.ticks < 7200 ? 'c 8-12' : 'd 12+'}`, won);
  add(`half ${i < n / 2 ? 1 : 2}`, won);
});
console.log(`${A === 'dino' ? 'Dino' : A} ${Math.round((100 * wins) / fin)}% of ${fin}${A === 'dino' && B === 'green' ? '' : ` against ${B}`}${map === 'twin' ? '' : ` on ${map}`}${fin < n ? `, ${n - fin} unfinished` : ''}`);
for (const [k, v] of [...by].sort((a, b) => (a[0] < b[0] ? -1 : 1))) console.log(`  ${k.padEnd(18)} ${String(Math.round((100 * v[0]) / v[1])).padStart(3)}% of ${v[1]}`);
for (const s of [0, 1]) console.log(`  ${s === 0 ? A : B} made a match: ${Object.entries(made[s]!).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / n).toFixed(1)}`).join(', ')}`);
