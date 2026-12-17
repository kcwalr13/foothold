// The wild things against each people's creatures, on the battlefield, at equal worth: what a wild thing's `cost`
// (its worth in a fight) is set by. A cell is what the winner has left, in percent of its worth: plain when the
// creature in the column wins, in brackets when the wild thing does, `=` when neither is left or time runs out.
//   npx tsx lab/_wild.ts [worth] [--rows]     (--rows: each row of GUARDS against a host of each people's of its worth)
import { def, worth } from '../src/sim/data';
import { K, type Faction, type Kind } from '../src/sim/types';
import { GUARDS, PLAYABLE, people } from '../src/realm/data';
import { fought } from '../src/realm/fight';
import type { FightSeat, Stack } from '../src/realm/types';

export const WILD: Kind[] = [K.Goblin, K.Wolf, K.Brigand, K.Spider, K.Ogre, K.Troll, K.Harpy, K.Wraith, K.Skeleton, K.HillGiant, K.Wyvern, K.Golem, K.Lich, K.Wyrm];
const budget = Number(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 3000);
const worthOf = (a: readonly Stack[]) => a.reduce((w, s) => w + worth(s.kind) * s.n, 0);
const seat = (f: Faction, owner: number, army: Stack[], lvl = 0): FightSeat => {
  const lead = lvl > 0 ? { kind: people(f).hero, lvl, skills: [], who: 0 } : undefined;
  return { owner: lvl > 0 ? owner : -1, hero: lvl > 0 ? owner : -1, people: f, army, parts: [{ hero: lvl > 0 ? owner : -1, lead, army }], arms: 0, towers: 0, stance: 0, lead };
};
const many = (k: Kind, w: number): Stack[] => [{ kind: k, n: Math.max(1, Math.round(w / worth(k))) }];
/** The creature's side is seat 0, the wild seat 1: what the winner has left. */
function cell(f: Faction, mine: Stack[], wild: Stack[], lvl = 0): string {
  const out = fought({ seed: 1, seats: [seat(f, 0, mine, lvl), seat('knight', 1, wild)] });
  const left = (k: number, a: Stack[]) => Math.round((100 * worthOf(out.after[k]!)) / worthOf(a));
  return out.winner === 0 ? String(left(0, mine)) : out.winner === 1 ? `(${left(1, wild)})` : '=';
}
const pad = (s: string | number, n = 7) => String(s).padStart(n);

if (process.argv.includes('--rows')) {
  // A host of each people's first three creatures in the numbers a town grows them, to the worth of the row
  // (and half as much again), led by a hero of level 3 (level 6 from row 7 on).
  const host = (f: Faction, w: number): Stack[] => {
    const cs = people(f).creatures.slice(0, w >= 2500 ? 5 : 3), week = cs.reduce((s, c) => s + worth(c.kind) * c.growth, 0);
    return cs.map((c) => ({ kind: c.kind, n: Math.max(1, Math.round((c.growth * w) / week)) }));
  };
  console.log('row'.padEnd(46) + PLAYABLE.map((f) => pad(people(f).name.replace('the ', ''), 10) + pad('x1.5', 8)).join(''));
  GUARDS.forEach((row, i) => {
    const w = worthOf(row);
    const cells = PLAYABLE.map((f) => [1, 1.5].map((k) => pad(cell(f, host(f, w * k), row.map((s) => ({ ...s })), i >= 7 ? 6 : 3), k === 1 ? 10 : 8)).join(''));
    console.log(`${String(i).padStart(2)} ${row.map((s) => `${s.n} ${s.n === 1 ? def(s.kind).name : def(s.kind).plural}`).join(', ').slice(0, 36).padEnd(37)}${String(w).padStart(6)}${cells.join('')}`);
  });
} else {
  for (const f of PLAYABLE) {
    const P = people(f);
    console.log(`\n${P.name}: ${budget} worth a side, nobody led. ` + P.creatures.map((c) => `${many(c.kind, budget)[0]!.n} ${def(c.kind).short}`).join(', '));
    console.log(pad('', 16) + P.creatures.map((c) => pad(def(c.kind).short.slice(0, 6))).join('') + pad('first 3') + pad('all six'));
    for (const k of process.argv.includes('--new') ? WILD.filter((q) => q >= K.Spider) : WILD) {
      const wild = many(k, budget);
      const first = P.creatures.slice(0, 3).map((c) => many(c.kind, budget / 3)[0]!), all = P.creatures.map((c) => many(c.kind, budget / 6)[0]!);
      console.log(pad(`${wild[0]!.n} ${def(k).short}`, 16) + P.creatures.map((c) => pad(cell(f, many(c.kind, budget), wild.map((s) => ({ ...s }))))).join('') + pad(cell(f, first, wild.map((s) => ({ ...s })))) + pad(cell(f, all, wild.map((s) => ({ ...s })))));
    }
  }
}
