// What it takes to clear a camp: an army sent at each tier, how long it takes and what it loses.
// Run: npx tsx lab/_camp.ts
import { def, worth } from '../src/sim/data';
import { createGame, maxHp, schedule, spawn } from '../src/sim/state';
import { step } from '../src/sim/step';
import { K, O, TILE, type Faction, type Kind } from '../src/sim/types';

function take(tier: number, faction: Faction, units: [Kind, number][], heroLvl: number): string {
  const g = createGame(5, undefined, [faction, faction]);
  const c = g.camps[tier]!;
  const h = g.ents.find((e) => e.owner === 0 && e.lead === 1)!;
  h.lvl = heroLvl;
  h.hp = maxHp(h);
  h.x = h.px = h.dx = c.x + 9 * TILE;
  h.y = h.py = h.dy = c.y + 3 * TILE;
  let i = 0, cost = 0;
  for (const [kind, n] of units) for (let k = 0; k < n; k++, i++) {
    const e = spawn(g, kind, 0, c.x + Math.round((9 + (i % 6) * 0.7) * TILE), c.y + Math.round((4 + Math.floor(i / 6) * 0.7) * TILE));
    e.group = 0;
    cost += worth(kind);
  }
  schedule(g, { t: 'order', p: 0, group: 0, mode: O.Attack, x: c.x, y: c.y });
  let t = 0;
  for (; t < 1500 && c.taken === -1; t++) {
    step(g);
    if (!g.ents.some((e) => e.owner === 0 && e.group === 0 && e.lead === 0)) break;
  }
  const left = g.ents.filter((e) => e.owner === 0 && e.group === 0 && e.lead === 0).reduce((s, e) => s + worth(e.kind), 0);
  const hero = g.ents.find((e) => e.owner === 0 && e.lead === 1);
  return `${c.taken === 0 ? `taken in ${(t / 10).toFixed(0)}s` : 'FAILED'}, lost ${cost - left} of ${cost}${hero ? `, hero L${hero.lvl}` : ', hero fell'}`;
}
const armies: [string, Faction, [Kind, number][], number][] = [
  ['6 Troopers', 'green', [[K.Trooper, 6]], 1],
  ['10 Troopers', 'green', [[K.Trooper, 10]], 1],
  ['8 Troopers 4 Lancers', 'green', [[K.Trooper, 8], [K.Lancer, 4]], 2],
  ['12 Troopers 6 Lancers 2 Tanks', 'green', [[K.Trooper, 12], [K.Lancer, 6], [K.Tank, 2]], 3],
  ['10 Raptors', 'dino', [[K.Raptor, 10]], 1],
  ['16 Raptors', 'dino', [[K.Raptor, 16]], 1],
  ['12 Raptors 5 Spitters', 'dino', [[K.Raptor, 12], [K.Spitter, 5]], 2],
  ['16 Raptors 6 Spitters 3 Horns', 'dino', [[K.Raptor, 16], [K.Spitter, 6], [K.Horn, 3]], 3],
];
for (const [name, f, units, lvl] of armies) console.log(name.padEnd(32), [0, 1, 2].map((tier) => `T${tier + 1}: ${take(tier, f, units, lvl)}`).join(' | '));
void def;
