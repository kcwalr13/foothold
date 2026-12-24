// What a Normal ruler comes to know in a large country, and when: ranks of its first hero, studies, lore unspent.
import { createRealm, heroesOf, townsOf } from '../src/realm/state';
import { country } from '../src/realm/gen';
import { dawnOrders } from '../src/ai/realm';
import { order, runDay } from '../src/realm/day';
import { TB } from '../src/realm/data';
const P = ['knight', 'dino', 'green'] as const;
for (let s = 1; s <= Number(process.argv[2] ?? 6); s++) {
  const f = P[s % 3]!, g = createRealm(s, country('L', s), [f, P[(s + 1) % 3]!]); let acad = 0; const out: string[] = [];
  while (g.winner === -1 && g.day <= 120) {
    for (const o of [...dawnOrders(g, 0, 1, 1000 + s), ...dawnOrders(g, 1, 0, 2000 + s)]) order(g, o);
    runDay(g);
    if (!acad && townsOf(g, 0).some((t) => (t.built[TB.academy] ?? 0) > 0)) acad = g.day;
    if ([30, 60, 90, 120].includes(g.day)) { const h = heroesOf(g, 0)[0]!; out.push(`d${g.day}: lvl ${h.lvl} [${h.ranks}] ${g.sides[0]!.known.length} studies, lore ${g.sides[0]!.lore}, ${townsOf(g, 0).length} towns`); }
  }
  console.log(s, f, 'academy', acad, 'end', g.day, 'won by', g.winner, '|', out.join(' | '));
}
