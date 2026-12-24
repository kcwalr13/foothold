// The ground a battle is fought on, and the two hosts drawn up on it. The ground is laid out from the place on the
// map where the armies met, so it is the same ground every time anybody fights there; and it is the same turned
// half a circle, so neither end of it is the better one (a town's walls are the one thing that is not).
import { type Kind } from '../kinds';
import { GR, type Stack } from '../realm/types';
import { advance, newBand } from './battle';
import { HEXR, hexDef } from './data';
import { BESIDE, HEXES, X2, hexAt, turnedHex } from './grid';
import { HG, type Backing, type Battle, type Ev } from './types';

export interface HexSide {
  army: readonly Stack[];
  back: Backing;
  /** Wild things do not stand in one great heap: each kind is drawn up in several stacks. */
  wild?: boolean;
}
/** Everything a battle is made from: begin it twice and it is the same battle. */
export interface HexSetup {
  /** Which ground: a number for the place, what the map's ground is there, and the country's look (which the rules never read). */
  place: number;
  ground: number;
  biome: number;
  /** The side that came to the other. */
  first: number;
  /** The side behind walls, and how good they are; -1 and 0 in the open. */
  holds: number;
  walls: number;
  sides: readonly [HexSide, HexSide];
}

/** Whole-number dice for laying out ground. */
const dice = (seed: number): ((n: number) => number) => {
  let a = (seed | 0) ^ 0x5bd1e995;
  return (n) => {
    a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d);
    a = Math.imul(a ^ (a >>> 12), 0x297a2d39);
    a ^= a >>> 15;
    a = (a + 0x6d2b79f5) | 0;
    return (a >>> 0) % n;
  };
};

/** The hexes of a town's wall, and the ditch before it, for whichever side holds it. */
export function wallHexes(holds: number): { wall: number[]; gate: number; ditch: number[] } {
  const turn = (h: number) => (holds === 1 ? h : turnedHex(h)), wall: number[] = [], ditch: number[] = [];
  for (let r = 0; r < 7; r++) {
    if (r !== 3) {
      wall.push(turn(hexAt(16 + (r & 1), r)));
      ditch.push(turn(hexAt(14 + (r & 1), r)));
    }
  }
  return { wall, gate: turn(hexAt(17, 3)), ditch };
}

/** The ground at a place. `walls` 1 to 3 is a town's; the rest goes by what the map has there. */
export function layGround(place: number, ground: number, holds: number, walls: number): number[] {
  const g = new Array<number>(HEXES).fill(HG.Open), roll = dice(place * 31 + 7);
  // How many clumps of each thing (each has its twin on the far half of the field).
  let rocks = 1, woods = 1 + roll(2), marsh = roll(2), rise = roll(2);
  if (ground === GR.Forest) { woods = 4; rocks = 1; }
  else if (ground === GR.Rough) { rocks = 2 + roll(2); rise = 2; woods = roll(2); }
  else if (ground === GR.Bridge) { marsh = 0; rocks = 0; woods = 1; rise = 0; }
  const town = holds >= 0 && walls > 0;
  if (town) { rocks = 0; woods = 1 + roll(2); marsh = roll(2); rise = 0; }
  // Clear ground is left before both hosts: four hexes and a bit at each end.
  const put = (kind: number, size: number) => {
    let h = -1;
    for (let tries = 0; tries < 12 && h < 0; tries++) {
      const r = roll(7), x = 6 + roll(7), q = hexAt(x + ((x ^ r) & 1), r);
      if (q >= 0 && g[q] === HG.Open && q !== turnedHex(q)) h = q;
    }
    for (let i = 0; i < size && h >= 0; i++) {
      if (X2[h]! < 6 || X2[h]! > 18 || (g[h] !== HG.Open && g[h] !== kind) || h === turnedHex(h)) break;
      g[h] = kind;
      g[turnedHex(h)] = kind;
      h = BESIDE[h]![roll(BESIDE[h]!.length)]!;
    }
  };
  if (ground === GR.Bridge && !town) {
    // A river runs down the middle, shallow enough to wade, with the bridge over it.
    for (let r = 0; r < 7; r++) if (r !== 3) g[hexAt(12 - ((r & 1) ? (r < 3 ? 1 : -1) : 0), r)] = HG.Marsh;
  }
  for (let i = 0; i < marsh; i++) put(HG.Marsh, 2 + roll(2));
  for (let i = 0; i < woods; i++) put(HG.Woods, 1 + roll(3));
  for (let i = 0; i < rise; i++) put(HG.Rise, 1 + roll(2));
  for (let i = 0; i < rocks; i++) put(HG.Rock, 1 + roll(2));
  // A way through on foot there must be: rocks that close the field are taken up.
  const seen = new Uint8Array(HEXES), go = [38];
  seen[38] = 1;
  while (go.length > 0) for (const q of BESIDE[go.pop()!]!) if (!seen[q] && g[q] !== HG.Rock) { seen[q] = 1; go.push(q); }
  if (seen[49] === 0) for (let h = 0; h < HEXES; h++) if (g[h] === HG.Rock) g[h] = HG.Open;
  if (town) {
    const w = wallHexes(holds);
    // Behind the wall and at its foot nothing grows.
    for (let h = 0; h < HEXES; h++) if ((holds === 1 ? X2[h]! : 24 - X2[h]!) >= 13) g[h] = HG.Open;
    for (const h of w.wall) g[h] = HG.Wall;
    g[w.gate] = HG.Gate;
    if (walls >= 2) for (const h of w.ditch) g[h] = HG.Ditch;
  }
  return g;
}

/**
 * The rows so many stacks are drawn up in, the middle ones first: spread out while there is room, since a crowd is
 * what fire and swords are for. (The same rows from either end of the field.)
 */
const ROWS_FOR: readonly (readonly number[])[] = [[], [3], [2, 4], [3, 1, 5], [2, 4, 0, 6], [3, 2, 4, 0, 6], [2, 4, 1, 5, 0, 6], [3, 2, 4, 1, 5, 0, 6]];
/** The places so many stacks of a line stand on, for side 0: `c` hexes in from the edge, and further in again for more than seven. */
const drawnUp = (n: number, c: readonly number[]): number[] => {
  const out: number[] = [];
  for (let i = 0; n > 0 && i < c.length; i++, n -= 7) for (const r of ROWS_FOR[Math.min(7, n)]!) out.push(hexAt(2 * c[i]! + (r & 1), r));
  return out;
};

/** Wild things drawn up: the biggest stack parted in two until there are five, or nobody is worth parting: four of anything great, eight of anything else. */
function parted(army: { kind: number; n: number; w: number }[]): { kind: number; n: number; w: number }[] {
  const out = army.map((s) => ({ ...s }));
  while (out.length < 5) {
    const s = out.filter((q) => q.n >= (hexDef(q.kind).hp >= 200 ? 4 : 8)).sort((p, q) => q.w - p.w || p.kind - q.kind)[0];
    if (!s) break;
    const n = Math.trunc(s.n / 2), w = Math.trunc((s.w * n) / s.n);
    out.push({ kind: s.kind, n, w });
    s.n -= n;
    s.w -= w;
  }
  return out.sort((p, q) => q.w - p.w || p.kind - q.kind || q.n - p.n);
}

/** How many kinds of creature have room on the field: any more than this many stand off it, the least of them. */
export const ROOM = 21;

/** Draws two hosts up and begins the battle: the first turn is somebody's when this returns. */
export function begin(setup: HexSetup, evs?: Ev[]): Battle {
  const ground = layGround(setup.place, setup.ground, setup.holds, setup.walls);
  const back = (k: number): Backing => { const q = setup.sides[k]!.back; return { ...q, casters: q.casters.map((c) => ({ ...c, spells: [...c.spells] })) }; };
  // Walls stand so many blows: more where the holder's masons know their work, fewer where the other side's sappers do.
  const own = setup.holds >= 0 ? setup.sides[setup.holds]!.back.lore : undefined, other = setup.holds >= 0 ? setup.sides[1 - setup.holds]!.back.lore : undefined;
  const stands = Math.max(1, setup.walls + HEXR.wall + (own?.stone ?? 0) - (other?.breach ?? 0));
  const eager = [0, 1].map((k) => setup.sides[k]!.back.lore?.eager === true);
  const b: Battle = {
    ground, wall: ground.map((g) => (g === HG.Wall || g === HG.Gate ? stands : 0)), thorns: new Array<number>(HEXES).fill(0), bands: [], backs: [back(0), back(1)],
    shells: [], first: eager[0] === eager[1] ? setup.first : eager[0] ? 0 : 1, holds: setup.walls > 0 ? setup.holds : -1, walls: setup.walls, tower: 0, round: 1, now: -1, cast: [false, false], again: [false, false], hurt: 1, next: 0, over: -1, fled: false,
  };
  for (const side of [0, 1]) {
    // The strongest in the middle; whoever shoots behind whoever does not.
    let army = setup.sides[side]!.army.filter((s) => s.n > 0).map((s) => ({ kind: s.kind as number, n: s.n, w: s.n * hexDef(s.kind).hp })).sort((p, q) => q.w - p.w || p.kind - q.kind).slice(0, ROOM);
    if (setup.sides[side]!.wild) army = parted(army);
    const near = army.filter((q) => !hexDef(q.kind).shoots), far = army.filter((q) => hexDef(q.kind).shoots);
    // Whoever strikes in front, whoever shoots behind; more than seven of either stand in a line of their own.
    const front = drawnUp(near.length, near.length > 7 ? [1, 2] : [1]), rear = drawnUp(far.length, far.length > 7 && near.length <= 7 ? [0, 2] : [0]);
    const taken = new Set([...front, ...rear.slice(0, 7)]), spare = drawnUp(21, [2, 1, 0]).filter((h) => !taken.has(h));
    for (const [line, at] of [[near, front], [far, rear]] as const) line.forEach((s, i) => { const h = at[i] ?? spare.shift()!; b.bands.push(newBand(0, side, s.kind as Kind, s.n, side === 1 ? turnedHex(h) : h)); });
  }
  // Under a hero with light feet everyone goes a hex further, all battle long.
  for (const s of b.bands) if (b.backs[s.side]!.caps?.includes('pace')) s.quick = 1;
  for (const s of b.bands) s.quick += b.backs[s.side]!.lore?.quick[s.kind] ?? 0;
  // Numbers of their own, side by side: side 0's from 0, side 1's from 100, whoever is called after from 200.
  let i = 0, j = 100;
  for (const s of b.bands) s.id = s.side === 0 ? i++ : j++;
  b.next = 200;
  if (b.holds >= 0) {
    const host = b.bands.filter((s) => s.side !== b.holds).reduce((n, s) => n + s.n * hexDef(s.kind).hp, 0);
    b.tower = Math.trunc(((HEXR.tower + Math.trunc((host * HEXR.towerShare) / 1000)) * (100 + (own?.archers ?? 0)) * (100 - (other?.towers ?? 0))) / 10000);
  }
  evs?.push({ t: 'round', n: 1 });
  advance(b, evs);
  return b;
}

/** Who is left of a side, as the realm counts them: nobody called onto the field, and nobody who never fell in. */
export function leftOf(b: Battle, side: number, setup?: HexSetup): Stack[] {
  const out: Stack[] = [];
  for (const s of b.bands) {
    if (s.side !== side || s.called || s.n <= 0) continue;
    const o = out.find((q) => q.kind === s.kind);
    if (o) o.n += s.n;
    else out.push({ kind: s.kind, n: s.n });
  }
  if (setup) for (const s of setup.sides[side]!.army) if (s.n > 0 && !b.bands.some((q) => q.side === side && !q.called && q.kind === s.kind)) out.push({ kind: s.kind, n: s.n });
  return out;
}
