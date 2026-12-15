// The peoples against each other and against the wild, on the battlefield: what a retinue, a purse of gold and
// a few weeks' growth of each is worth. This is what a creature's price is set by (a league between two rivals
// swings on their timetables more than on prices: docs/BALANCE.md).
//   npx tsx lab/_peoples.ts [--prices=green:65,80,120,340,380,1150] [--matrix]
import { worth } from '../src/sim/data';
import type { Faction } from '../src/sim/types';
import { GUARDS, PLAYABLE, people } from '../src/realm/data';
import { fought } from '../src/realm/fight';
import type { FightSeat, Stack } from '../src/realm/types';

for (const arg of process.argv.filter((a) => a.startsWith('--prices='))) {
  const [f, list] = arg.slice(9).split(':') as [Faction, string];
  list.split(',').map(Number).forEach((gold, i) => { (people(f).creatures as unknown as { gold: number }[])[i]!.gold = gold; });
}
const worthOf = (a: readonly Stack[]) => a.reduce((w, s) => w + worth(s.kind) * s.n, 0);
const name = (f: Faction) => people(f).name;
/** A seat: an army of a people, led by its first hero at level 3 (or by nobody). */
function seat(f: Faction, owner: number, army: Stack[], led = true): FightSeat {
  const lead = led ? { kind: people(f).hero, lvl: 3, skills: [], who: 0 } : undefined;
  return { owner: led ? owner : -1, hero: led ? owner : -1, people: f, army, parts: [{ hero: led ? owner : -1, lead, army }], arms: 0, towers: 0, stance: 0, lead };
}
/** Who wins, and what the winner has left, in percent of its worth. */
function meet(fa: Faction, a: Stack[], fb: Faction, b: Stack[], led = true): string {
  const out = fought({ seed: 1, seats: [seat(fa, 0, a, led), seat(fb, 1, b, led)] });
  const left = (k: number, army: Stack[]) => Math.round((100 * worthOf(out.after[k]!)) / worthOf(army));
  return out.winner === 0 ? `${name(fa)}, ${left(0, a)}% left` : out.winner === 1 ? `${name(fb)}, ${left(1, b)}% left` : 'nobody';
}
/** A purse spent evenly over some of a people's creatures. */
const purse = (f: Faction, gold: number, slots: number[]): Stack[] =>
  slots.map((s) => ({ kind: people(f).creatures[s]!.kind, n: Math.max(1, Math.round(gold / slots.length / people(f).creatures[s]!.gold)) }));
const weeks = (f: Faction, slots: number[], w: number): Stack[] => slots.map((s) => ({ kind: people(f).creatures[s]!.kind, n: people(f).creatures[s]!.growth * w }));
const count = (a: Stack[]) => a.map((s) => s.n).join('/');

console.log('--- a retinue, led, against each of the guards: what is left of it, in percent of its worth (x: it loses) ---');
for (const f of PLAYABLE) {
  const ret = people(f).retinue.map((s) => ({ ...s }));
  const row = GUARDS.map((gd, i) => {
    const out = fought({ seed: 1, seats: [seat(f, 0, ret), { owner: -1, hero: -1, people: 'knight', army: gd.map((s) => ({ ...s })), parts: [{ hero: -1, army: gd.map((s) => ({ ...s })) }], arms: 0, towers: 0, stance: 0 }] });
    return `${i}:${out.winner === 0 ? Math.round((100 * worthOf(out.after[0]!)) / worthOf(ret)) : 'x'}`;
  });
  console.log(name(f).padEnd(14), `worth ${worthOf(ret)}`.padEnd(11), row.join('  '));
}
console.log('--- a week of each creature: how many, at what gold (and what each is worth in a fight) ---');
for (const f of PLAYABLE) {
  const P = people(f);
  let gw = 0, ww = 0;
  for (const c of P.creatures) { gw += c.gold * c.growth; ww += worth(c.kind) * c.growth; }
  console.log(name(f).padEnd(14), P.creatures.map((c) => `${c.growth}x${c.gold}g(w${worth(c.kind)})`).join(' '), `| a week: ${gw} gold, worth ${ww}; the first three: ${P.creatures.slice(0, 3).reduce((g, c) => g + c.gold * c.growth, 0)} gold`);
}
const sets: [string, (f: Faction) => Stack[]][] = [
  ['retinues', (f) => people(f).retinue.map((s) => ({ ...s }))],
  ['1500 gold of the first two', (f) => purse(f, 1500, [0, 1])],
  ['2500 gold of the first three', (f) => purse(f, 2500, [0, 1, 2])],
  ['4000 gold of the first four', (f) => purse(f, 4000, [0, 1, 2, 3])],
  ['6000 gold of the first five', (f) => purse(f, 6000, [0, 1, 2, 3, 4])],
  ['9000 gold of all six', (f) => purse(f, 9000, [0, 1, 2, 3, 4, 5])],
  ['two weeks of the first three', (f) => weeks(f, [0, 1, 2], 2)],
  ['two weeks of the first five', (f) => weeks(f, [0, 1, 2, 3, 4], 2)],
  ['three weeks of all six', (f) => weeks(f, [0, 1, 2, 3, 4, 5], 3)],
];
for (let i = 0; i < PLAYABLE.length; i++) for (let j = i + 1; j < PLAYABLE.length; j++) {
  const fa = PLAYABLE[i]!, fb = PLAYABLE[j]!;
  console.log(`--- ${name(fa)} against ${name(fb)}, each led: who wins ---`);
  for (const [label, make] of sets) {
    const a = make(fa), b = make(fb);
    console.log(' ', label.padEnd(30), meet(fa, a, fb, b).padEnd(28), `[${count(a)} v ${count(b)}]`);
  }
}
if (process.argv.includes('--matrix')) {
  console.log('--- a creature against a creature, 3000 gold a side, nobody leading: + the row wins (percent of worth left), - the column ---');
  const all = PLAYABLE.flatMap((f) => people(f).creatures.map((c) => ({ f, c })));
  console.log(''.padEnd(14), all.map((x) => String(x.c.kind).padStart(6)).join(''));
  for (const x of all) {
    const cells = all.map((y) => {
      const a: Stack[] = [{ kind: x.c.kind, n: Math.max(1, Math.round(3000 / x.c.gold)) }], b: Stack[] = [{ kind: y.c.kind, n: Math.max(1, Math.round(3000 / y.c.gold)) }];
      const out = fought({ seed: 1, seats: [seat(x.f, 0, a, false), seat(y.f, 1, b, false)] });
      const pa = Math.round((100 * worthOf(out.after[0]!)) / worthOf(a)), pb = Math.round((100 * worthOf(out.after[1]!)) / worthOf(b));
      return (out.winner === 0 ? `+${pa}` : out.winner === 1 ? `-${pb}` : '=').padStart(6);
    });
    console.log(String(x.c.kind).padEnd(14), cells.join(''));
  }
}
