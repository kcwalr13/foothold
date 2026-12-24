// Finding the way across a realm: the cheapest road from a hero to a tile, as its side knows the country.
import { DIAG, STEP, passable } from './data';
import { GR, type Realm } from './types';

export interface PathStep {
  x: number;
  y: number;
  /** What this step costs in movement. */
  cost: number;
}

const DIRS: readonly (readonly [number, number])[] = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

/**
 * How a hero goes (`goingOf` in state.ts), a bit for each: 1 a Pathfinder, to whom nothing costs more than a meadow; 2 a
 * realm of good roads, where a road costs a fifth less; 4 waymarks, by which woods and rough ground slow it half as much.
 */
export const GOING = { easy: 1, roads: 2, tracks: 4 } as const;
const STEPS: readonly (readonly number[])[] = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => STEP.map((c, i) => {
  if (c < STEP[0]!) return k & GOING.roads && (i === GR.Road || i === GR.Bridge) ? Math.trunc((c * 4) / 5) : c;
  return k & GOING.easy ? STEP[0]! : k & GOING.tracks ? STEP[0]! + ((c - STEP[0]!) >> 1) : c;
}));

/** What a flood found: the cost to reach each tile (-1 where it didn't) and the tile it was reached from. */
export interface Flood {
  cost: Int32Array;
  from: Int32Array;
}

/**
 * Floods outward from a tile, cheapest first, as side `p` knows the country (as it is, when `p` is -1). **The
 * lie of the land is known to everyone**: mountains, water, woods and roads are what they are whether or not a
 * side has seen them, so a road into the fog is the road a hero can really walk. (Until Dec 21 unseen ground
 * was taken for open meadow, and a hero sent into the fog walked up to the mountains between two regions and
 * along them: Kyle, "Pathing into and around fog of war is very bad and wastes lots of days of movement.")
 * What a side does not know is what stands there: a place it has not seen closes nothing, and the hero finds
 * out when it gets there (`runDay` plans again as the fog lifts). With `sure`, the fog is not entered at all:
 * only ways the side knows for certain. A place that still stands is not walked through:
 * it can only be a journey's end, so the flood reaches it and goes no further. Ties are settled in an order
 * turned with the side, so the far side's roads are the near side's turned half a circle.
 */
export function flood(g: Realm, p: number, sx: number, sy: number, limit = 1 << 30, goal = -1, sure = false, going = 0): Flood {
  const { w, h, ground } = g.map;
  const n = w * h;
  const cost = new Int32Array(n).fill(-1), from = new Int32Array(n).fill(-1);
  const seen = p >= 0 ? g.sides[p]!.seen : undefined;
  const site = new Uint8Array(n);
  for (const s of g.sites) if (!s.gone && (!seen || seen[s.y * w + s.x] === 1)) site[s.y * w + s.x] = 1;
  const open = (i: number): boolean => (sure && seen && seen[i] === 0 ? false : passable(ground[i]!));
  const step = STEPS[going] ?? STEP, costOf = (i: number): number => step[ground[i]!]!;
  const turn = p === 1;
  const key = (i: number) => (turn ? n - 1 - i : i);
  // A small heap of [cost, turned index] packed into one number.
  const heap: number[] = [];
  const push = (v: number) => {
    let i = heap.length;
    heap.push(v);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (heap[up]! <= v) break;
      heap[i] = heap[up]!;
      i = up;
    }
    heap[i] = v;
  };
  const pop = (): number => {
    const top = heap[0]!, last = heap.pop()!;
    if (heap.length > 0) {
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && heap[c + 1]! < heap[c]!) c++;
        if (heap[c]! >= last) break;
        heap[i] = heap[c]!;
        i = c;
      }
      heap[i] = last;
    }
    return top;
  };
  const start = sy * w + sx;
  cost[start] = 0;
  push(key(start));
  const done = new Uint8Array(n);
  while (heap.length > 0) {
    const v = pop();
    const c = Math.floor(v / 65536), k = v % 65536;
    const i = turn ? n - 1 - k : k;
    if (done[i]) continue;
    done[i] = 1;
    if (i === goal) break;
    // Nothing is walked through a place; the start is the one place a journey may begin from.
    if (site[i] === 1 && i !== start) continue;
    const x = i % w, y = (i - x) / w;
    for (let d = 0; d < 8; d++) {
      const dx = turn ? -DIRS[d]![0] : DIRS[d]![0], dy = turn ? -DIRS[d]![1] : DIRS[d]![1];
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (done[j] || !open(j)) continue;
      // No cutting a corner past something that can't be crossed.
      if (d >= 4 && (!open(y * w + nx) || !open(ny * w + x))) continue;
      const nc = c + (d >= 4 ? DIAG(costOf(j)) : costOf(j));
      if (nc > limit) continue;
      if (cost[j] === -1 || nc < cost[j]!) {
        cost[j] = nc;
        from[j] = i;
        push(nc * 65536 + key(j));
      }
    }
  }
  return { cost, from };
}

/** The way from a tile to another for side `p`, a step at a time (the start left out), or null if it knows of none. */
export function findPath(g: Realm, p: number, sx: number, sy: number, gx: number, gy: number, going = 0): PathStep[] | null {
  const { w, h, ground } = g.map;
  if (gx < 0 || gy < 0 || gx >= w || gy >= h) return null;
  if (!passable(ground[gy * w + gx]!)) return null;
  if (sx === gx && sy === gy) return [];
  const goal = gy * w + gx;
  const f = flood(g, p, sx, sy, 1 << 30, goal, false, going);
  if (f.cost[goal] === -1) return null;
  const out: PathStep[] = [];
  for (let i = goal; i !== sy * w + sx; i = f.from[i]!) {
    const prev = f.from[i]!;
    out.push({ x: i % w, y: Math.floor(i / w), cost: f.cost[i]! - f.cost[prev]! });
  }
  return out.reverse();
}

/**
 * The tile side `p` can get to from (sx, sy) that lies nearest (gx, gy) as the crow flies: where a hero ends
 * up when what it was sent to turns out to be beyond a river. Of two as near, the cheaper to reach.
 */
export function nearestTo(g: Realm, p: number, sx: number, sy: number, gx: number, gy: number, going = 0): { x: number; y: number } {
  const { w, h } = g.map, f = flood(g, p, sx, sy, 1 << 30, -1, false, going), n = w * h;
  let best = sy * w + sx, bd = (sx - gx) * (sx - gx) + (sy - gy) * (sy - gy), bc = 0;
  for (let k = 0; k < n; k++) {
    const i = p === 1 ? n - 1 - k : k, c = f.cost[i]!;
    if (c < 0) continue;
    const x = i % w, y = (i - x) / w, d = (x - gx) * (x - gx) + (y - gy) * (y - gy);
    if (d < bd || (d === bd && c < bc)) {
      best = i;
      bd = d;
      bc = c;
    }
  }
  void h;
  return { x: best % w, y: Math.floor(best / w) };
}
