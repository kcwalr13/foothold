// The peoples against each other and against the wild: what a week's growth, a retinue and a gold purse of
// each is worth on the battlefield. `npx tsx lab/_peoples.ts`
import { createBattle, survivors, type BattleSide } from '../src/sim/battle';
import { step } from '../src/sim/step';
import { worth } from '../src/sim/data';
import { K, type Faction } from '../src/sim/types';
import { GUARDS, PEOPLES, classOf, people } from '../src/realm/data';

type Army = { kind: number; n: number }[];
const worthOf = (a: Army) => a.reduce((w, s) => w + worth(s.kind as never) * s.n, 0);
function fight(a: BattleSide, b: BattleSide) {
  const g = createBattle(1, [a, b]);
  while (g.winner === -1 && g.tick < 1800) step(g);
  return { winner: g.winner, ticks: g.tick, left: [worthOf(survivors(g, 0)), worthOf(survivors(g, 1))] };
}
const side = (f: Faction, army: Army, who = -1, lvl = 1): BattleSide => ({
  faction: f, weapons: 0, armour: 0, towers: 0,
  parts: [{ army: army as never, hero: who < 0 ? undefined : { kind: people(f).hero, lvl, spec: classOf(people(f).hero, who).spec, skills: [] } }],
});
/** Fought from both ends, since a seat is not quite nothing: percent of its own worth each side has left. */
function both(fa: Faction, a: Army, fb: Faction, b: Army, who = 0, lvl = 1): string {
  const r1 = fight(side(fa, a, who, lvl), side(fb, b, fb === fa || PEOPLES[fb] ? who : -1, lvl));
  const pa = Math.round((100 * r1.left[0]!) / worthOf(a)), pb = Math.round((100 * r1.left[1]!) / worthOf(b));
  return `${pa > 0 && pb === 0 ? 'A' : pb > 0 && pa === 0 ? 'B' : '-'} ${String(pa).padStart(3)}% v ${String(pb).padStart(3)}%  (${r1.ticks} ticks)`;
}
const F: Faction[] = ['knight', 'dino'];
const name = (f: Faction) => people(f).name;
const purse = (f: Faction, gold: number, slots: number[]): Army => {
  // Spend a purse evenly over the given creatures.
  const P = people(f), each = gold / slots.length;
  return slots.map((s) => ({ kind: P.creatures[s]!.kind, n: Math.max(1, Math.round(each / P.creatures[s]!.gold)) }));
};
const weeks = (f: Faction, slots: number[], w: number): Army => slots.map((s) => ({ kind: people(f).creatures[s]!.kind, n: people(f).creatures[s]!.growth * w }));

console.log('--- a retinue against the first guards (who is left of the retinue, percent of worth) ---');
for (const f of F) {
  const P = people(f), ret = P.retinue.map((s) => ({ ...s }));
  const row = GUARDS.map((gd, i) => {
    const r = fight(side(f, ret, 0), { faction: 'knight', weapons: 0, armour: 0, towers: 0, parts: [{ army: gd.map((s) => ({ ...s })) as never }] });
    return `${i}:${r.winner === 0 ? Math.round((100 * r.left[0]!) / worthOf(ret)) : 'x'}`;
  });
  console.log(name(f).padEnd(14), `worth ${worthOf(ret)}`, row.join('  '));
}
console.log('--- each creature, a week of it, in gold and worth ---');
for (const f of F) {
  const P = people(f);
  let gw = 0, ww = 0;
  for (const c of P.creatures) { gw += c.gold * c.growth; ww += worth(c.kind) * c.growth; }
  console.log(name(f).padEnd(14), P.creatures.map((c) => `${c.growth}x${c.gold}g(w${worth(c.kind)})`).join(' '), `| a week: ${gw} gold, worth ${ww}`);
}
console.log('--- one people against the other (A is the first named) ---');
const sets: [string, (f: Faction) => Army][] = [
  ['retinue', (f) => people(f).retinue.map((s) => ({ ...s }))],
  ['1000 gold of the first two', (f) => purse(f, 1000, [0, 1])],
  ['2000 gold of the first three', (f) => purse(f, 2000, [0, 1, 2])],
  ['4000 gold of the first four', (f) => purse(f, 4000, [0, 1, 2, 3])],
  ['two weeks of the first three', (f) => weeks(f, [0, 1, 2], 2)],
  ['two weeks of the first five', (f) => weeks(f, [0, 1, 2, 3, 4], 2)],
  ['three weeks of all six', (f) => weeks(f, [0, 1, 2, 3, 4, 5], 3)],
];
for (const [label, make] of sets) {
  for (const [fa, fb] of [['knight', 'dino'], ['dino', 'knight']] as [Faction, Faction][]) {
    const a = make(fa), b = make(fb);
    console.log(label.padEnd(30), `${name(fa)} (${worthOf(a)}) v ${name(fb)} (${worthOf(b)}):`.padEnd(50), both(fa, a, fb, b));
  }
}
console.log('--- a creature against a creature, 1500 gold a side, no heroes (percent of worth left: row v column) ---');
const all = F.flatMap((f) => people(f).creatures.map((c) => ({ f, c })));
console.log(''.padEnd(10), all.map((x) => String(x.c.kind).padStart(9)).join(''));
for (const x of all) {
  const cells = all.map((y) => {
    const a: Army = [{ kind: x.c.kind, n: Math.max(1, Math.round(1500 / x.c.gold)) }], b: Army = [{ kind: y.c.kind, n: Math.max(1, Math.round(1500 / y.c.gold)) }];
    const r = fight(side(x.f, a), side(y.f, b));
    const pa = Math.round((100 * r.left[0]!) / worthOf(a)), pb = Math.round((100 * r.left[1]!) / worthOf(b));
    return (pa > 0 && pb === 0 ? `+${pa}` : pb > 0 && pa === 0 ? `-${pb}` : `=${pa}/${pb}`).padStart(9);
  });
  console.log(String(x.c.kind).padEnd(10), cells.join(''));
}
void K;
