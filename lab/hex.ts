// Battles by turns, fought in the lab.
//   npx tsx lab/hex.ts show            a battle told a turn at a time
//   npx tsx lab/hex.ts even 3000       every creature against 3,000 gold's worth of every other, by captains
//   npx tsx lab/hex.ts speed           how long a battle takes to fight, and how many rounds and turns it has
//   npx tsx lab/hex.ts armies 6        each people's army of so many weeks against each other's
import { K, def, worth, type Kind } from '../src/kinds';
import { bare, bandOf, copyBattle, doing, pool } from '../src/hex/battle';
import { plan, play, think } from '../src/hex/captain';
import { hexDef } from '../src/hex/data';
import { begin, leftOf, type HexSetup } from '../src/hex/field';
import { ROW, X2 } from '../src/hex/grid';
import type { Backing, Battle, Ev } from '../src/hex/types';
import { PEOPLES, PLAYABLE, creatureCost } from '../src/realm/data';
import type { Stack } from '../src/realm/types';

export const name = (k: number): string => def(k).name;
export const setupOf = (a: Stack[], c: Stack[], more: Partial<HexSetup> = {}, backs: [Backing, Backing] = [bare(), bare()]): HexSetup => ({ place: 5, ground: 0, biome: 0, first: 0, holds: -1, walls: 0, sides: [{ army: a, back: backs[0] }, { army: c, back: backs[1] }], ...more });
const value = (st: Stack[]): number => st.reduce((n, s) => n + s.n * worth(s.kind), 0);
/** What a creature costs in gold, crystal and iron counted at what a Market would ask. */
export const price = (k: Kind): number => { for (const f of PLAYABLE) for (const c of PEOPLES[f]!.creatures) if (c.kind === k) { const p = creatureCost(c); return p.gold + p.crystal * 240 + p.iron * 160; } return worth(k); };

export function picture(b: Battle): string {
  const rows: string[] = [];
  for (let r = 0; r < 7; r++) {
    let l = r & 1 ? '   ' : '';
    for (let h = 0; h < 88; h++) if (ROW[h] === r) { const s = b.bands.find((q) => q.n > 0 && q.at === h); l += (s ? `${s.side ? '<' : '>'}${name(s.kind).slice(0, 2)}${s.n}` : ' .#wm^WG_'[b.ground[h]! + 1]!).padEnd(6); }
    rows.push(l);
  }
  return rows.join('\n');
}
export const say = (b: Battle, e: Ev): string => {
  const who = (id: number) => { const s = bandOf(b, id); return s ? `${s.side ? 'R' : 'B'} ${name(s.kind)}` : 'nobody'; };
  if (e.t === 'harm') return `  ${e.how} ${who(e.from)} -> ${who(e.id)}: ${e.harm}, ${e.fell} fall, ${e.left} left`;
  if ('id' in e) return `  ${e.t} ${who(e.id)} ${JSON.stringify({ ...e, t: undefined, id: undefined })}`;
  return `  ${JSON.stringify(e)}`;
};

const [mode, arg] = process.argv.slice(2);
if (mode === 'show') {
  const b = begin(setupOf([{ kind: K.Swordsman, n: 30 }, { kind: K.Archer, n: 20 }, { kind: K.Pikeman, n: 12 }, { kind: K.Knight, n: 6 }], [{ kind: K.Raptor, n: 60 }, { kind: K.Spitter, n: 20 }, { kind: K.Horn, n: 9 }, { kind: K.Ptero, n: 6 }], { ground: Number(arg ?? 0) }));
  console.log(picture(b));
  for (let i = 0; i < 400 && b.over < 0; i++) {
    const evs: Ev[] = [], c = process.argv[4] === 'plan' && bandOf(b, b.now)!.side === 0 ? plan(b) : think(b), s = bandOf(b, b.now)!;
    console.log(`r${b.round} ${s.side ? 'R' : 'B'} ${name(s.kind)} x${s.n}: ${JSON.stringify(c)}`);
    doing(b, c, evs);
    for (const e of evs) if (e.t !== 'move') console.log(say(b, e));
    if (evs.some((e) => e.t === 'round')) console.log(picture(b));
  }
  console.log('won', b.over, leftOf(b, 0), leftOf(b, 1));
} else if (mode === 'even') {
  // Each kind against so much gold's worth of every other, each side coming to the other in turn: what the winner has left, less what the loser has.
  const gold = Number(arg ?? 3000), kinds: Kind[] = PLAYABLE.flatMap((f) => PEOPLES[f]!.creatures.map((c) => c.kind)), rows: [string, number, number[]][] = [];
  for (const a of kinds) {
    const line = kinds.map((c) => {
      let sum = 0;
      for (const [first, place] of [[0, 5], [1, 5], [0, 9], [1, 9]] as const) {
        const b = play(begin(setupOf([{ kind: a, n: Math.max(1, Math.round(gold / price(a))) }], [{ kind: c, n: Math.max(1, Math.round(gold / price(c))) }], { first, place })));
        const f = (k: number) => { const s = b.bands.find((q) => q.side === k && !q.called)!; return Math.round((pool(s) * 100) / (s.n0 * hexDef(s.kind).hp)); };
        sum += f(0) - f(1);
      }
      return Math.round(sum / 4);
    });
    rows.push([name(a), Math.round(line.reduce((x, y) => x + y, 0) / line.length), line]);
  }
  console.log(''.padEnd(16), 'mean', ...kinds.map((k) => name(k).slice(0, 5).padStart(6)));
  for (const [n, m, l] of rows) console.log(n.padEnd(16), String(m).padStart(4), ...l.map((v) => String(v).padStart(6)));
} else if (mode === 'armies') {
  const weeks = Number(arg ?? 6);
  // Everything a people's dwellings grow in so many weeks, the later dwellings later: a week's growth of each from the week it could stand.
  const army = (f: (typeof PLAYABLE)[number]): Stack[] => PEOPLES[f]!.creatures.map((c, i) => ({ kind: c.kind, n: Math.max(0, weeks - [0, 0, 1, 2, 2, 4][i]!) * c.growth })).filter((s) => s.n > 0);
  for (const a of PLAYABLE) for (const c of PLAYABLE) {
    if (a === c) continue;
    let won = 0, left = 0, n = 0, rounds = 0;
    // At equal gold: the dearer host is thinned to the other's price.
    const A = army(a), C = army(c), pa = A.reduce((s, x) => s + x.n * price(x.kind), 0), pc = C.reduce((s, x) => s + x.n * price(x.kind), 0), m = Math.min(pa, pc);
    const thin = (st: Stack[], p: number) => st.map((s) => ({ kind: s.kind, n: Math.max(1, Math.round((s.n * m) / p)) }));
    for (let place = 1; place <= 12; place++) for (const first of [0, 1]) {
      const b = play(begin(setupOf(thin(A, pa), thin(C, pc), { place, first, ground: [0, 2, 3][place % 3]! })));
      if (b.over === 0) won++;
      const l0 = value(leftOf(b, 0)) / value(thin(A, pa)), l1 = value(leftOf(b, 1)) / value(thin(C, pc));
      left += l0 - l1; n++; rounds += b.round;
    }
    console.log(`${a} v ${c} at ${m} gold: ${won}/${n} won, ${Math.round((left * 100) / n)} points ahead, ${(rounds / n).toFixed(1)} rounds`);
  }
} else if (mode === 'speed') {
  const mk = () => begin(setupOf([{ kind: K.Swordsman, n: 60 }, { kind: K.Archer, n: 40 }, { kind: K.Pikeman, n: 30 }, { kind: K.Knight, n: 15 }, { kind: K.Catapult, n: 8 }, { kind: K.Dragon, n: 2 }], [{ kind: K.Bayonet, n: 70 }, { kind: K.Trooper, n: 60 }, { kind: K.Lancer, n: 30 }, { kind: K.Tank, n: 14 }, { kind: K.Mortar, n: 8 }, { kind: K.Jugger, n: 2 }]));
  let t = performance.now(), n = 0, acts = 0, rounds = 0;
  while (performance.now() - t < 2000) { const b = mk(); while (b.over < 0) { doing(b, think(b)); acts++; } rounds += b.round; n++; }
  console.log(`${((performance.now() - t) / n).toFixed(2)} ms a battle, ${(rounds / n).toFixed(1)} rounds, ${(acts / n).toFixed(1)} turns`);
  const b = mk(); t = performance.now(); n = 0; let worst = 0;
  while (b.over < 0) { const u = performance.now(); doing(b, bandOf(b, b.now)!.side === 1 ? plan(b) : think(b)); worst = Math.max(worst, performance.now() - u); n++; }
  console.log(`planned: ${((performance.now() - t) / n).toFixed(1)} ms a turn, ${worst.toFixed(1)} at the worst; won ${b.over}`);
  void copyBattle;
}
