import { createBattle, survivors, heroStands, type BattleSide } from '../src/sim/battle';
import { step } from '../src/sim/step';
import { hash } from '../src/sim/state';
import { K } from '../src/sim/types';

function run(a: BattleSide, b: BattleSide, seed = 1) {
  const g = createBattle(seed, [a, b]);
  const t0 = performance.now();
  while (g.winner === -1 && g.tick < 1800) step(g);
  const ms = performance.now() - t0;
  return { winner: g.winner, ticks: g.tick, a: survivors(g, 0), b: survivors(g, 1), heroes: [heroStands(g, 0), heroStands(g, 1)], ms: Math.round(ms), hash: hash(g) };
}
const hero = { kind: K.Champion, lvl: 1, skills: [] };
const start: BattleSide = { faction: 'knight', parts: [{ army: [{ kind: K.Swordsman, n: 8 }, { kind: K.Archer, n: 5 }], hero }], weapons: 0, armour: 0, towers: 0 };
const wild = (army: { kind: number; n: number }[]): BattleSide => ({ faction: 'knight', parts: [{ army: army as never }], weapons: 0, armour: 0, towers: 0 });
const show = (name: string, r: ReturnType<typeof run>) => console.log(name.padEnd(34), 'winner', r.winner, 'ticks', r.ticks, 'left', JSON.stringify(r.a.map((s) => `${s.n}x${s.kind}`)), 'v', JSON.stringify(r.b.map((s) => `${s.n}x${s.kind}`)), 'heroes', r.heroes.join('/'), r.ms + 'ms');
show('start v 8 goblins', run(start, wild([{ kind: K.Goblin, n: 8 }])));
show('start v 6 wolves', run(start, wild([{ kind: K.Wolf, n: 6 }])));
show('start v 10 gob + 5 wolves', run(start, wild([{ kind: K.Goblin, n: 10 }, { kind: K.Wolf, n: 5 }])));
show('start v 8 brig + 8 gob', run(start, wild([{ kind: K.Brigand, n: 8 }, { kind: K.Goblin, n: 8 }])));
show('start v 10 wolves + 8 brig', run(start, wild([{ kind: K.Wolf, n: 10 }, { kind: K.Brigand, n: 8 }])));
show('start v 2 ogres + 14 gob', run(start, wild([{ kind: K.Ogre, n: 2 }, { kind: K.Goblin, n: 14 }])));
show('start v 4 ogre 12 brig 8 wolf', run(start, wild([{ kind: K.Ogre, n: 4 }, { kind: K.Brigand, n: 12 }, { kind: K.Wolf, n: 8 }])));
show('wild side 0: 8 gob v start', run(wild([{ kind: K.Goblin, n: 8 }]), start));
show('mirror start v start', run(start, start));
const big: BattleSide = { faction: 'knight', parts: [{ army: [{ kind: K.Swordsman, n: 20 }, { kind: K.Archer, n: 14 }, { kind: K.Pikeman, n: 10 }, { kind: K.Knight, n: 6 }, { kind: K.Catapult, n: 3 }, { kind: K.Dragon, n: 1 }], hero: { kind: K.Champion, lvl: 5, skills: [2, 1, 1, 0] } }], weapons: 1, armour: 1, towers: 0 };
show('big v big', run(big, big));
show('big v start+4 towers', run(big, { ...start, towers: 4 }));
show('start v big+2 towers', run(start, { ...big, towers: 2 }));
show('big v 4 ogre 12 brig 8 wolf', run(big, wild([{ kind: K.Ogre, n: 4 }, { kind: K.Brigand, n: 12 }, { kind: K.Wolf, n: 8 }])));
