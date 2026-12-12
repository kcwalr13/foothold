// What the opponents do with the map: when camps fall and to whom, flags held, loot and flag pay. Run: npx tsx lab/_mapstats.ts [matches] [--map=]
import { playMatch } from './match';
import type { Game } from '../src/sim/state';
const args = process.argv.filter((a) => !a.startsWith('--'));
const n = Number(args[2] ?? 12), map = (process.argv.find((a) => a.startsWith('--map='))?.slice(6) ?? 'twin') as 'twin';
const verbose = process.argv.includes('--v');
let dinoWins = 0, fin = 0;
const sum = { taken: [0, 0, 0], when: [0, 0, 0], loot: [0, 0], pay: [0, 0], flags5: [0, 0], flags10: [0, 0], len: 0 };
for (let i = 0; i < n; i++) {
  const seed = i * 37 + 11 + 1049 * (216 + i);
  const d = i % 2 === 0 ? 0 : 1;
  const log: string[] = [];
  let last: Game | undefined;
  const watch = (g: Game) => {
    last = g;
    for (const ev of g.events) {
      if (ev.t === 'loot') {
        const c = g.camps[ev.camp]!;
        sum.taken[c.tier]!++;
        sum.when[c.tier]! += g.tick;
        log.push(`${(g.tick / 600).toFixed(1)}m T${c.tier + 1}>${ev.owner === d ? 'dino' : 'green'}`);
      } else if (ev.t === 'flag') log.push(`${(g.tick / 600).toFixed(1)}m flag>${ev.owner === d ? 'dino' : 'green'}`);
    }
    if (g.tick === 3000 || g.tick === 6000) for (const o of [0, 1]) (g.tick === 3000 ? sum.flags5 : sum.flags10)[o === d ? 0 : 1]! += g.ents.filter((e) => e.kind === 42 && e.lvl === o + 1).length;
  };
  const r = playMatch(seed, { level: 1 }, { level: 1 }, 18000, watch, d === 0 ? ['dino', 'green'] : ['green', 'dino'], map);
  if (r.winner >= 0) { fin++; if (r.winner === d) dinoWins++; }
  sum.len += r.ticks;
  for (const o of [0, 1]) { sum.loot[o === d ? 0 : 1]! += last!.players[o]!.stats.loot; sum.pay[o === d ? 0 : 1]! += last!.players[o]!.stats.flagPay; }
  if (verbose) console.log(`#${i} ${r.winner === d ? 'dino' : 'green'} wins at ${(r.ticks / 600).toFixed(1)}m: ${log.join(' ')}`);
}
const per = (x: number) => (x / n).toFixed(1);
console.log(`Dino ${Math.round((100 * dinoWins) / fin)}% of ${fin}; mean ${(sum.len / n / 600).toFixed(1)} min`);
console.log(`camps taken a match: small ${per(sum.taken[0]!)} (at ${(sum.when[0]! / Math.max(1, sum.taken[0]!) / 600).toFixed(1)}m), middle ${per(sum.taken[1]!)} (at ${(sum.when[1]! / Math.max(1, sum.taken[1]!) / 600).toFixed(1)}m), big ${per(sum.taken[2]!)} (at ${(sum.when[2]! / Math.max(1, sum.taken[2]!) / 600).toFixed(1)}m), of 2 each`);
console.log(`chests: dino ${per(sum.loot[0]!)}, green ${per(sum.loot[1]!)}; flag pay: dino ${per(sum.pay[0]!)}, green ${per(sum.pay[1]!)}; flags at 5:00 dino ${per(sum.flags5[0]!)} green ${per(sum.flags5[1]!)}, at 10:00 dino ${per(sum.flags10[0]!)} green ${per(sum.flags10[1]!)}`);
