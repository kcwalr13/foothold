// Finds numbers for the hex field that make every creature worth its price, by fighting.
//   npx tsx lab/hextune.ts 12          so many rounds of adjustment, the peoples first and then the wild
//   npx tsx lab/hextune.ts 0           only says where things stand
// A creature is worth its price when a host that puts twice as much of its gold into it does as well as one that
// spreads its gold evenly, against the even hosts of all three peoples, early and late.
import { K, betterOf, worth, type Kind } from '../src/kinds';
import { bare } from '../src/hex/battle';
import { play } from '../src/hex/captain';
import { HEX, type HexDef } from '../src/hex/data';
import { begin, leftOf, type HexSetup } from '../src/hex/field';
import { DWELLINGS, PEOPLES, PLAYABLE, bettered, creatureCost } from '../src/realm/data';
import type { Stack } from '../src/realm/types';

const T = HEX as unknown as Record<number, { -readonly [k in keyof HexDef]: HexDef[k] }>;
const price = (k: Kind): number => {
  for (const f of PLAYABLE) for (const q of PEOPLES[f]!.creatures) for (const c of [q, bettered(q)]) if (c.kind === k) { const p = creatureCost(c); return p.gold + p.crystal * 200 + p.iron * 120; }
  return DWELLINGS.find((d) => d.kind === k)?.gold ?? worth(k);
};
const value = (st: Stack[]): number => st.reduce((n, s) => n + s.n * price(s.kind), 0);
const host = (kinds: Kind[], gold: number, more?: Kind): Stack[] => {
  const share = more === undefined ? kinds.map(() => 1 / kinds.length) : kinds.map((k) => (k === more ? 2.2 / (kinds.length + 1.2) : 1 / (kinds.length + 1.2)));
  return kinds.map((k, i) => ({ kind: k, n: Math.max(1, Math.round((gold * share[i]!) / price(k))) }));
};
/** Points `a` is ahead by when it is over, over a few fields, each coming to the other in turn, at each end in turn. */
function points(a: Stack[], c: Stack[], fields = 3, wild = false): number {
  let sum = 0, n = 0;
  for (let i = 0; i < fields; i++) for (const first of [0, 1]) for (const end of [0, 1]) {
    const setup: HexSetup = { place: 11 + i * 7, ground: [0, 2, 3, 6][i % 4]!, biome: 0, first, holds: -1, walls: 0, sides: end === 0 ? [{ army: a, back: bare(), wild }, { army: c, back: bare() }] : [{ army: c, back: bare() }, { army: a, back: bare(), wild }] };
    const b = play(begin(setup));
    sum += (value(leftOf(b, end)) * 100) / value(a) - (value(leftOf(b, 1 - end)) * 100) / value(c);
    n++;
  }
  return sum / n;
}
const SIZES: [number, number][] = [[3, 1500], [6, 14000]];
const kindsOf = (f: (typeof PLAYABLE)[number], many: number): Kind[] => PEOPLES[f]!.creatures.slice(0, many).map((c) => c.kind);

function peoples(): Map<Kind, number> {
  const out = new Map<Kind, number>();
  for (const f of PLAYABLE) for (const [many, gold] of SIZES) {
    const mine = kindsOf(f, many);
    for (const k of mine) {
      let s = 0;
      for (const o of PLAYABLE) s += points(host(mine, gold, k), host(kindsOf(o, many), gold)) - (o === f ? 0 : 0);
      out.set(k, (out.get(k) ?? 0) + s / 3 / (many === 3 || !kindsOf(f, 3).includes(k) ? (kindsOf(f, 3).includes(k) ? 2 : 1) : 2));
    }
  }
  return out;
}
const scale = (k: Kind, by: number) => { const u = T[k]!; u.hp = u.hp * by; u.dmg = u.dmg * by; };
const settle = () => { for (const k of Object.keys(T)) { const u = T[Number(k)]!; u.hp = Math.max(1, Math.round(u.hp)); u.dmg = Math.max(1, Math.round(u.dmg)); } };

/**
 * The better forms: a host with one of its creatures made over, at the same gold, against the three even hosts, less
 * what the plain host does. Nought is a creature that is worth its price: what it is dearer by it is better by.
 */
function better(f: (typeof PLAYABLE)[number], slot: number, many: number, gold: number): number {
  const mine = kindsOf(f, many), up = betterOf(mine[slot]!)!;
  let s = 0;
  for (const o of PLAYABLE) s += points(host(mine.map((k, i) => (i === slot ? up : k)), gold, up), host(kindsOf(o, many), gold)) - points(host(mine, gold, mine[slot]), host(kindsOf(o, many), gold));
  return s / 3;
}

const WILD: Kind[] = [K.Goblin, K.Wolf, K.Brigand, K.Ogre, K.Spider, K.Troll, K.Harpy, K.Wraith, K.HillGiant, K.Wyvern, K.Golem, K.Wyrm, K.Lich, K.Skeleton, K.Runner, K.Flak, K.Gunship];
/** What a stack of a wild thing does against each people's even host of the same worth: the target is that it falls with the host badly cut about. */
const TARGET = -22;
function wild(k: Kind): number {
  let s = 0, n = 0;
  for (const f of PLAYABLE) for (const [many, gold] of [[3, 1500], [6, 9000]] as const) {
    if (price(k) > gold / 2) continue;
    s += points([{ kind: k, n: Math.round(gold / price(k)) }], host(kindsOf(f, many), gold), 2, true);
    n++;
  }
  return s / n;
}

const turns = Number(process.argv[2] ?? 0);
if (process.argv[3] === 'better') {
  for (let i = 0; i <= turns; i++) for (const f of PLAYABLE) {
    const line: string[] = [];
    for (let slot = 0; slot < 6; slot++) {
      const v = slot < 3 ? (better(f, slot, 3, 2500) + better(f, slot, 6, 16000)) / 2 : better(f, slot, 6, 16000), up = betterOf(kindsOf(f, 6)[slot]!)!;
      line.push(`${Object.entries(K).find(([, q]) => q === up)![0]} ${v.toFixed(0)}`);
      if (i < turns) scale(up, 1 - Math.max(-0.08, Math.min(0.08, v * (i > turns / 2 ? 0.003 : 0.005))));
    }
    if (i % 3 === 0 || i === turns) console.log(i, line.join('  '));
  }
  settle();
  for (const k of Object.keys(T)) if (Number(k) > 100) { const u = T[Number(k)]!; console.log(`${Object.entries(K).find(([, v]) => v === Number(k))![0]} ${u.hp} ${u.dmg}`); }
  process.exit(0);
}
for (let i = 0; i <= turns; i++) {
  const p = peoples();
  const means = PLAYABLE.map((f) => { const l = kindsOf(f, 6).map((k) => p.get(k)!); return l.reduce((a, b) => a + b, 0) / 6; });
  console.log(`-- ${i}: ${PLAYABLE.map((f, j) => `${f} ${means[j]!.toFixed(1)}`).join('  ')}`);
  if (i === turns || i % 4 === 0) for (const f of PLAYABLE) console.log(kindsOf(f, 6).map((k) => `${Object.entries(K).find(([, v]) => v === k)![0]} ${p.get(k)!.toFixed(0)}`).join('  '));
  if (i === turns) break;
  // (A host that puts more into one stack is a little better off whichever stack it is: what counts is who gains more by it than the rest.)
  const mean = [...p.values()].reduce((a, b) => a + b, 0) / p.size, step = i > turns / 2 ? 0.002 : 0.0035;
  for (const [k, v] of p) scale(k, 1 - Math.max(-0.08, Math.min(0.08, (v - mean) * step)));
}
settle();
if (process.argv[3] !== 'peoples') for (let i = 0; i < Math.max(1, turns); i++) {
  const line: string[] = [];
  for (const k of WILD) {
    const v = wild(k);
    line.push(`${Object.entries(K).find(([, q]) => q === k)![0]} ${v.toFixed(0)}`);
    if (turns > 0) scale(k, 1 - Math.max(-0.1, Math.min(0.1, (v - TARGET) * 0.004)));
  }
  if (i % 4 === 0 || i === turns - 1) console.log(line.join('  '));
}
settle();
for (const k of Object.keys(T)) { const u = T[Number(k)]!; console.log(`${Object.entries(K).find(([, v]) => v === Number(k))![0]} ${u.hp} ${u.dmg}`); }
