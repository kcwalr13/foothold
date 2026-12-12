// Equal-cost armies with their heroes at the head, against the same armies without.
import { def, worth } from '../src/sim/data';
import { createGame, maxHp, schedule, spawn } from '../src/sim/state';
import { step } from '../src/sim/step';
import { K, O, TILE, type Kind } from '../src/sim/types';
function fight(a: [Kind, number][], b: [Kind, number][], heroes: boolean, lv = 1): string {
  const g = createGame(1, undefined, ['green', 'dino']);
  const W = g.map.w * TILE, H = g.map.h * TILE;
  const AX = g.map.w / 2 - 7.5, AY = g.map.h / 2 + 2;
  const put = (side: [Kind, number][], owner: number) => {
    let i = 0;
    for (const [kind, n] of side) for (let k = 0; k < n; k++) {
      const x = Math.round((AX + ((i % 3) - 1) * 0.7) * TILE), y = Math.round((AY + Math.floor(i / 3) * 0.7) * TILE);
      (owner === 0 ? spawn(g, kind, 0, x, y) : spawn(g, kind, 1, W - x, H - y)).group = 0;
      i++;
    }
    const h = g.ents.find((e) => e.owner === owner && e.lead > 0)!;
    if (heroes) {
      const x = Math.round((AX - 1.5) * TILE), y = Math.round((AY + 0.33) * TILE);
      h.x = h.px = h.ax = owner === 0 ? x : W - x;
      h.y = h.py = h.ay = owner === 0 ? y : H - y;
      h.lvl = lv;
      h.hp = maxHp(h);
    } else h.group = 1;
  };
  put(a, 0);
  put(b, 1);
  const tx = Math.round(AX * TILE), ty = Math.round((AY + 1.5) * TILE);
  schedule(g, { t: 'order', p: 0, group: 0, mode: O.Attack, x: W - tx, y: H - ty });
  schedule(g, { t: 'order', p: 1, group: 0, mode: O.Attack, x: tx, y: ty });
  const value = (o: number) => g.ents.filter((e) => e.owner === o && e.group === 0 && !e.lead).reduce((s, e) => s + Math.round((worth(e.kind) * e.hp) / def(e.kind).hp), 0);
  const start = [value(0), value(1)];
  let l = start;
  while (g.tick < 1500 && l[0]! > 0 && l[1]! > 0) { step(g); l = [value(0), value(1)]; }
  const hs = [0, 1].map((o) => g.ents.find((e) => e.owner === o && e.lead > 0)?.hp ?? 0);
  return `${String(Math.round(100 * (l[0]! / start[0]! - l[1]! / start[1]!))).padStart(4)}  (heroes left ${hs.join('/')}, ${Math.round(g.tick / 10)} s)`;
}
const n = (k: Kind, blocks: number): [Kind, number] => [k, Math.round(blocks / worth(k))];
const cases: [string, [Kind, number][], [Kind, number][]][] = [
  ['Troopers v Raptors 500', [n(K.Trooper, 500)], [n(K.Raptor, 500)]],
  ['Troopers v Raptors 1500', [n(K.Trooper, 1500)], [n(K.Raptor, 1500)]],
  ['T+L v R+S 1500', [n(K.Trooper, 900), n(K.Lancer, 600)], [n(K.Raptor, 900), n(K.Spitter, 600)]],
  ['Mix 3000', [n(K.Trooper, 1500), n(K.Lancer, 800), n(K.Tank, 700)], [n(K.Raptor, 1500), n(K.Spitter, 800), n(K.Horn, 700)]],
  ['Tanks v Horns 2400', [n(K.Tank, 2400)], [n(K.Horn, 2400)]],
  ['Tanks+T v Horns+S 3000', [n(K.Tank, 2000), n(K.Trooper, 1000)], [n(K.Horn, 2000), n(K.Spitter, 1000)]],
  ['Gunships v Spitters 2400', [n(K.Gunship, 2400)], [n(K.Spitter, 2400)]],
  ['Gunships v R+S 2400', [n(K.Gunship, 2400)], [n(K.Raptor, 1000), n(K.Spitter, 1400)]],
  ['T+L v Pteros 2400', [n(K.Trooper, 1200), n(K.Lancer, 1200)], [n(K.Ptero, 2400)]],
  ['Late 5000', [n(K.Trooper, 1200), n(K.Tank, 1800), n(K.Mortar, 1000), n(K.Flak, 1000)], [n(K.Raptor, 1200), n(K.Horn, 1800), n(K.Spitter, 1000), n(K.Bronto, 1000)]],
];
for (const [name, a, b] of cases) console.log(name.padEnd(26), 'none', fight(a, b, false), '| L1', fight(a, b, true), '| L5', fight(a, b, true, 5));
