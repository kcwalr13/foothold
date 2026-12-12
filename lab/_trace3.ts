// One match, a window of it, every five seconds: where the first side's army is, what it faces, and what fell.
// Run: npx tsx lab/_trace3.ts [seed] --pair=knight,green --a=rush --b=raider --from=210 --to=280
import { playMatch } from './match';
import { def, isWorker, worth } from '../src/sim/data';
import { K, TILE, type Faction } from '../src/sim/types';
const flag = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const seed = Number(process.argv.filter((a) => !a.startsWith('--'))[2] ?? 11);
const pair = (flag('pair') ?? 'knight,green').split(',') as [Faction, Faction];
const a = flag('a'), b = flag('b'), from = Number(flag('from') ?? 0) * 10, to = Number(flag('to') ?? 900) * 10;
let last = new Map<number, string>();
const r = playMatch(seed, { level: 1, ...(a ? { scheme: a as never } : {}) }, { level: 1, ...(b ? { scheme: b as never } : {}) }, to + 1, (g) => {
  if (g.tick < from || g.tick % 50 !== 0) return;
  const now = new Map<number, string>();
  for (const e of g.ents) if (e.hp > 0 && e.owner >= 0) now.set(e.id, `${e.owner}:${def(e.kind).short}`);
  const fell = new Map<string, number>();
  for (const [id, s] of last) if (!now.has(id)) fell.set(s, (fell.get(s) ?? 0) + 1);
  last = now;
  const line = [0, 1].map((p) => {
    const mine = g.ents.filter((e) => e.owner === p && e.hp > 0);
    const army = mine.filter((e) => !def(e.kind).building && !isWorker(e.kind) && e.kind !== K.Egg);
    const cx = army.length ? Math.round(army.reduce((s, e) => s + e.x, 0) / army.length / TILE) : -1;
    const cy = army.length ? Math.round(army.reduce((s, e) => s + e.y, 0) / army.length / TILE) : -1;
    const guns = mine.filter((e) => def(e.kind).building && def(e.kind).range > 0).map((e) => `${def(e.kind).short}@${Math.round(e.x / TILE)},${Math.round(e.y / TILE)}${e.built ? '' : '?'}`);
    const h = mine.find((e) => e.lead > 0);
    return `${army.length} units ${army.reduce((s, e) => s + worth(e.kind), 0)} at ${cx},${cy} hero ${h ? `L${h.lvl} ${h.hp}hp` : 'down'} guns [${guns.join(' ')}]`;
  });
  console.log(`${Math.floor(g.tick / 600)}:${String(Math.floor((g.tick % 600) / 10)).padStart(2, '0')}`, line.join(' | '), 'fell', [...fell].map(([k, n]) => `${k}x${n}`).join(' '));
}, pair);
console.log('winner', r.winner, r.schemes, r.ticks);
