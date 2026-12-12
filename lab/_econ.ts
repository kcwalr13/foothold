// Many matches of one pairing: what each side has at 4, 6 and 8 minutes (Workers, halls, army in what it cost),
// and what it has lost by then (Workers, soldiers by cost). Run: npx tsx lab/_econ.ts 16 --pair=knight,dino
import { playMatch } from './match';
import { def, isHall, isWorker, worth } from '../src/sim/data';
import { K, type Faction } from '../src/sim/types';
const flag = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const n = Number(process.argv.filter((a) => !a.startsWith('--'))[2] ?? 12);
const pair = (flag('pair') ?? 'knight,dino').split(',') as [Faction, Faction];
const marks = [2400, 3600, 4800];
type Row = { wk: number; hq: number; army: number; lostWk: number; lostArmy: number; n: number };
const rows: Row[][] = [0, 1].map(() => marks.map(() => ({ wk: 0, hq: 0, army: 0, lostWk: 0, lostArmy: 0, n: 0 })));
let wins = 0, games = 0;
for (let seed = 1; seed <= n; seed++) {
  const lost = [{ wk: 0, army: 0 }, { wk: 0, army: 0 }];
  let last = new Map<number, [number, number]>();
  const r = playMatch(seed * 31 + 7, { level: 1 }, { level: 1 }, 9000, (g) => {
    const now = new Map<number, [number, number]>();
    for (const e of g.ents) if (e.hp > 0 && e.owner >= 0 && !def(e.kind).building && e.kind !== K.Egg && !e.lead) now.set(e.id, [e.owner, e.kind]);
    for (const [id, [o, k]] of last) if (!now.has(id) && !g.ents.some((e) => e.id === id && e.hp > 0)) {
      if (isWorker(k)) lost[o]!.wk++; else lost[o]!.army += worth(k);
    }
    last = now;
    const i = marks.indexOf(g.tick);
    if (i < 0) return;
    for (const p of [0, 1]) {
      const mine = g.ents.filter((e) => e.owner === p && e.hp > 0);
      const row = rows[p]![i]!;
      row.wk += mine.filter((e) => isWorker(e.kind)).length;
      row.hq += mine.filter((e) => isHall(e.kind)).length;
      row.army += mine.filter((e) => !def(e.kind).building && !isWorker(e.kind) && e.kind !== K.Egg && !e.lead).reduce((s, e) => s + worth(e.kind), 0);
      row.lostWk += lost[p]!.wk;
      row.lostArmy += lost[p]!.army;
      row.n++;
    }
  }, pair);
  games++;
  if (r.winner === 0) wins++;
}
console.log(`${pair[0]} won ${wins} of ${games} against ${pair[1]}`);
for (const p of [0, 1]) for (let i = 0; i < marks.length; i++) {
  const r = rows[p]![i]!, d = Math.max(1, r.n);
  console.log(`  ${pair[p]!.padEnd(6)} at ${marks[i]! / 600}:00 (${r.n} matches)  Workers ${(r.wk / d).toFixed(1)}  halls ${(r.hq / d).toFixed(1)}  army ${Math.round(r.army / d)}  lost: Workers ${(r.lostWk / d).toFixed(1)}  army ${Math.round(r.lostArmy / d)}`);
}
