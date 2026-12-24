import { createRealm, heroesOf, townsOf, worthOf, siteAt } from '../src/realm/state';
import { country } from '../src/realm/gen';
import { dawnOrders } from '../src/ai/realm';
import { order, runDay } from '../src/realm/day';
const s = Number(process.argv[2] ?? 2), a = Number(process.argv[3] ?? 105), b = Number(process.argv[4] ?? 140);
const g = createRealm(s, country('L', s), ['knight', 'knight']);
while (g.winner === -1 && g.day <= b) {
  for (const o of [...dawnOrders(g, 0, 1, 1000 + s), ...dawnOrders(g, 1, 0, 2000 + s)]) order(g, o);
  const h = heroesOf(g, 0)[0]!, e = heroesOf(g, 1)[0]!, at = h.gx >= 0 ? siteAt(g, h.gx, h.gy) : undefined;
  if (g.day >= a) console.log(`d${g.day} ${Math.round(worthOf(h.army) / 1000)}k at ${h.x},${h.y} mp${h.mpMax} -> ${h.gx},${h.gy} ${at ? at.name + (at.owner >= 0 ? ` (${at.owner})` : '') : ''}${h.then.length ? ' then ' + h.then.map((q) => `${q.x},${q.y}`).join(' ') : ''} | foe ${Math.round(worthOf(e.army) / 1000)}k at ${e.x},${e.y}${e.down ? ' down' : ''} | towns ${g.towns.map((t) => `${g.sites[t.site]!.owner}:${Math.round(worthOf(t.garrison) / 1000)}k`).join(' ')} | met ${g.sides[0]!.met.map((m) => `${m.x},${m.y} d${m.day} ${Math.round(m.worth / 1000)}k`)}`);
  runDay(g);
}
