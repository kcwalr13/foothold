// One match, every half minute: each side's army (count and what it cost), Workers, halls, tier and bank.
// Run: npx tsx lab/_trace2.ts [seed] --pair=knight,green --a=rush --b=expand
import { playMatch } from './match';
import { def, isHall, isWorker, tierOf, worth } from '../src/sim/data';
import { K, type Faction } from '../src/sim/types';
const flag = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const seed = Number(process.argv.filter((a) => !a.startsWith('--'))[2] ?? 11);
const pair = (flag('pair') ?? 'knight,green').split(',') as [Faction, Faction];
const a = flag('a'), b = flag('b');
const r = playMatch(seed, { level: 1, ...(a ? { scheme: a as never } : {}) }, { level: 1, ...(b ? { scheme: b as never } : {}) }, 9000, (g) => {
  if (g.tick % 300 !== 0) return;
  const line = [0, 1].map((p) => {
    const pl = g.players[p]!;
    const mine = g.ents.filter((e) => e.owner === p && e.hp > 0);
    const army = mine.filter((e) => !def(e.kind).building && !isWorker(e.kind) && e.kind !== K.Egg && !e.lead);
    const kinds = new Map<string, number>();
    for (const e of army) kinds.set(def(e.kind).short, (kinds.get(def(e.kind).short) ?? 0) + 1);
    const h = mine.find((e) => e.lead > 0);
    const bl = new Map<string, number>();
    for (const e of mine) if (def(e.kind).building && !isHall(e.kind) && def(e.kind).range === 0) bl.set(def(e.kind).short + (e.built ? '' : '?'), (bl.get(def(e.kind).short + (e.built ? '' : '?')) ?? 0) + 1);
    return `${pl.faction.slice(0, 2)} T${tierOf(pl)} hq${mine.filter((e) => isHall(e.kind)).length} wk${mine.filter((e) => isWorker(e.kind)).length} army ${army.reduce((s, e) => s + worth(e.kind), 0)} [${[...kinds].map(([k, v]) => `${k}${v}`).join(' ')}] ${h ? `L${h.lvl}` : 'hero down'} bank ${pl.blocks}/${pl.gas} lost ${pl.stats.lostUnits} {${[...bl].map(([k, v]) => `${k}${v}`).join(" ")}}`;
  });
  console.log(`${Math.floor(g.tick / 600)}:${String(Math.floor((g.tick % 600) / 10)).padStart(2, '0')}`, line.join(' | '));
}, pair);
console.log('winner', r.winner, r.schemes, r.ticks);
