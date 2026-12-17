// The Realm's league: the opponent against itself, to see how long a game is and what happens in one.
//   npx tsx lab/realm.ts [games] [levelA] [levelB] [--trace] [--first=N] [--peoples=knight,dino] [--country=L|H] [--days=N]
import { dawnOrders } from '../src/ai/realm';
import { order, runDay } from '../src/realm/day';
import { country } from '../src/realm/gen';
import { createRealm, hashRealm, income, townsOf, worthOf } from '../src/realm/state';
import { isMine } from '../src/realm/data';
import type { Faction } from '../src/sim/types';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const games = Number(args[0] ?? 8), la = Number(args[1] ?? 1), lb = Number(args[2] ?? 1);
const trace = process.argv.includes('--trace');
const first = Number(process.argv.find((a) => a.startsWith('--first='))?.slice(8) ?? 0);
const peoples = (process.argv.find((a) => a.startsWith('--peoples='))?.slice(10) ?? 'knight,knight').split(',') as Faction[];
const land = process.argv.find((a) => a.startsWith('--country='))?.slice(10);
const limit = Number(process.argv.find((a) => a.startsWith('--days='))?.slice(7) ?? (land === 'H' ? 200 : land ? 140 : 70));
let wins = [0, 0, 0], days = 0, ms = 0;
for (let i = first; i < first + games; i++) {
  const g = createRealm(100 + i, land ? country(land, 100 + i) : undefined, peoples);
  const t0 = performance.now();
  let fights = 0;
  while (g.winner === -1 && g.day <= limit) {
    // Both decide at dawn, each without sight of the other's morning.
    for (const o of [...dawnOrders(g, 0, la, 1000 + i), ...dawnOrders(g, 1, lb, 2000 + i)]) order(g, o);
    const log = runDay(g);
    fights += log.events.filter((e) => e.t === 'fight').length;
    if (trace && i === first) {
      const s = (p: number) => `${g.sides[p]!.gold}g ${g.sides[p]!.timber}t ${g.sides[p]!.iron}i ${g.sides[p]!.crystal}c +${income(g, p).gold} army ${g.heroes.filter((h) => h.owner === p).map((h) => (h.down ? 'down' : `${worthOf(h.army)}@${h.x},${h.y} L${h.lvl}`)).join('/')} town ${townsOf(g, p).map((t) => t.built.join('')).join(' ')}`;
      console.log(`day ${g.day - 1}: A ${s(0)} | B ${s(1)}`);
      for (const e of log.events) {
        if (e.t === 'fight') console.log(`   fight at ${e.fight.site >= 0 ? g.sites[e.fight.site]!.name : 'the road'}: seats ${e.fight.setup.seats.map((q) => `${q.owner}:${worthOf(q.army)}`).join(' v ')} winner seat ${e.fight.winner} in ${e.fight.ticks}`);
        if (e.t === 'town') console.log(`   town ${g.sites[e.site]!.name} to ${e.owner}`);
        if (e.t === 'clear') console.log(`   cleared ${g.sites[e.site]!.name}`);
      }
    }
  }
  ms += performance.now() - t0;
  wins[g.winner === 0 ? 0 : g.winner === 1 ? 1 : 2]!++;
  days += g.day;
  const mines = (p: number) => g.sites.filter((s) => isMine(s.kind) && s.owner === p).length;
  console.log(`game ${i}: winner ${g.winner} on day ${g.day}, ${fights} fights, mines ${mines(0)}/${mines(1)}, hash ${hashRealm(g)}`);
}
console.log(`A (${peoples[0]}, level ${la}) ${wins[0]}, B (${peoples[1]}, level ${lb}) ${wins[1]}, unfinished ${wins[2]}; ${Math.round(days / games)} days a game; ${Math.round(ms / games)} ms a game`);
