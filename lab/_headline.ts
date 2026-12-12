// The faction headline alone, quickly: both opponents pick their own plans. Run: npx tsx lab/_headline.ts [matches] [offset]
import { playAll, type Job } from './pool';
const n = Number(process.argv.filter((a) => !a.startsWith('--'))[2] ?? 72);
const off = Number(process.argv.filter((a) => !a.startsWith('--'))[3] ?? 0);
const jobs: Job[] = [];
for (let i = 0; i < n; i++) {
  // --factions: the very seeds of lab/factions.ts 12's headline.
  const seed = process.argv.includes('--factions') ? i * 37 + 11 + 1049 * (216 + i) : (i + off) * 37 + 11 + 1049 * (i + off + 500);
  jobs.push(i % 2 === 0 ? { seed, a: { level: 1 }, b: { level: 1 }, maxTicks: 18000, factions: ['dino', 'green'] } : { seed, a: { level: 1 }, b: { level: 1 }, maxTicks: 18000, factions: ['green', 'dino'] });
}
const rs = await playAll(jobs);
let dino = 0, fin = 0, len = 0;
const st = { dino: 0, green: 0 }, rc = { dino: 0, green: 0 }, wa = { dino: 0, green: 0 };
rs.forEach((r, i) => {
  const dinoSeat = i % 2 === 0 ? 0 : 1;
  if (r.winner >= 0) { fin++; if (r.winner === dinoSeat) dino++; }
  len += r.ticks;
  st.dino += r.studied[dinoSeat]!; st.green += r.studied[1 - dinoSeat]!;
  rc.dino += r.recycled[dinoSeat]!; rc.green += r.recycled[1 - dinoSeat]!;
  wa.dino += r.research[dinoSeat]!; wa.green += r.research[1 - dinoSeat]!;
});
const per = (x: number) => Math.round((x / n) * 10) / 10;
console.log(`Dino ${Math.round((100 * dino) / fin)}% of ${fin}; mean ${Math.round(len / n / 60) / 10} min; W/A levels dino ${per(wa.dino)} green ${per(wa.green)}; other research dino ${per(st.dino)} green ${per(st.green)}; recycled dino ${per(rc.dino)} green ${per(rc.green)}`);
