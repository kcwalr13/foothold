// What the two heroes do in bot matches: levels, falls, and who wins. Run: npx tsx lab/_herostats.ts [matches]
import { playMatch } from './match';
import type { Game } from '../src/sim/state';
import { RULES, worth } from '../src/sim/data';
const n = Number(process.argv[2] ?? 36);
const sum = { dino: { lvl5: 0, lvl8: 0, falls: 0, falls5: 0, end: 0 }, green: { lvl5: 0, lvl8: 0, falls: 0, falls5: 0, end: 0 } };
let dinoWins = 0, fin = 0;
const up = { dino: [0, 0, 0, 0], green: [0, 0, 0, 0] }; // fighting value: in the aura, out of it (hero up), hero down, levels summed over in-aura value
for (let i = 0; i < n; i++) {
  const seed = i * 37 + 11 + 1049 * (216 + i);
  const d = i % 2 === 0 ? 0 : 1;
  const was = [true, true];
  const falls = [0, 0], falls5 = [0, 0], l5 = [1, 1], l8 = [1, 1], last = [1, 1];
  const watch = (g: Game) => {
    if (g.tick % 5 === 0) for (const o of [0, 1]) {
      const h = g.ents.find((e) => e.owner === o && e.lead > 0);
      const u = up[o === d ? 'dino' : 'green'];
      for (const e of g.ents) {
        if (e.owner !== o || e.tgt === 0 || e.lead > 0 || e.group < 0) continue;
        const w = worth(e.kind);
        if (e.group !== 0) { u[1]! += w; continue; }
        if (!h) u[2]! += w;
        else if (Math.hypot(e.x - h.x, e.y - h.y) <= RULES.auraReach) { u[0]! += w; u[3]! += w * h.lvl; }
        else u[1]! += w;
      }
    }
    for (const o of [0, 1]) {
      const h = g.ents.find((e) => e.owner === o && e.lead > 0);
      if (was[o] && !h) { falls[o]!++; if (g.tick <= 3000) falls5[o]!++; }
      was[o] = !!h;
      const lvl = h ? h.lvl : (g.players[o]!.bench[0]?.lvl ?? last[o]!);
      last[o] = lvl;
      if (g.tick === 3000) l5[o] = lvl;
      if (g.tick === 4800) l8[o] = lvl;
    }
  };
  const r = playMatch(seed, { level: 1 }, { level: 1 }, 18000, watch, d === 0 ? ['dino', 'green'] : ['green', 'dino']);
  if (r.ticks < 4800) { l8[0] = last[0]!; l8[1] = last[1]!; }
  if (r.ticks < 3000) { l5[0] = last[0]!; l5[1] = last[1]!; }
  if (r.winner >= 0) { fin++; if (r.winner === d) dinoWins++; }
  for (const [name, o] of [['dino', d], ['green', 1 - d]] as const) {
    const s = sum[name];
    s.lvl5 += l5[o]!; s.lvl8 += l8[o]!; s.falls += falls[o]!; s.falls5 += falls5[o]!; s.end += last[o]!;
  }
}
const per = (x: number) => (x / n).toFixed(2);
console.log(`Dino ${Math.round((100 * dinoWins) / fin)}% of ${fin}`);
for (const name of ['dino', 'green'] as const) {
  const s = sum[name];
  const u = up[name], tot = u[0]! + u[1]! + u[2]!;
  console.log(`  ${name.padEnd(6)} fighting value in the aura ${Math.round((100 * u[0]!) / tot)}%, out of reach or in another group ${Math.round((100 * u[1]!) / tot)}%, hero down ${Math.round((100 * u[2]!) / tot)}%; mean level over the fighting in the aura ${(u[3]! / u[0]!).toFixed(2)}`);
  console.log(`  ${name.padEnd(6)} level at 5:00 ${per(s.lvl5)}, at 8:00 ${per(s.lvl8)}, at the end ${per(s.end)}; falls ${per(s.falls)} (by 5:00 ${per(s.falls5)})`);
}
