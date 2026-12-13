// Finding the way across a realm: the cheapest road from a hero to a tile, over ground its side has seen.
import { DIAG, STEP, passable } from './data';
import type { Realm } from './types';

export interface PathStep {
  x: number;
  y: number;
  /** What this step costs in movement. */
  cost: number;
}

const DIRS: readonly (readonly [number, number])[] = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

/** What a flood found: the cost to reach each tile (-1 where it didn't) and the tile it was reached from. */
export interface Flood {
  cost: Int32Array;
  from: Int32Array;
}

/**
 * Floods outward from a tile, cheapest first, over ground side `p` has seen (all of it when `p` is -1).
 * A place that still stands is not walked through: it can only be a journey's end, so the flood reaches it and
 * goes no further. Ties are settled in an order turned with the side, so the far side's roads are the near
 * side's turned half a circle.
 */
export function flood(g: Realm, p: number, sx: number, sy: number, limit = 1 << 30, goal = -1): Flood {
  const { w, h, ground } = g.map;
  const n = w * h;
  const cost = new Int32Array(n).fill(-1), from = new Int32Array(n).fill(-1);
  const site = new Uint8Array(n);
  for (const s of g.sites) if (!s.gone) site[s.y * w + s.x] = 1;
  const seen = p >= 0 ? g.sides[p]!.seen : undefined;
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
      if (done[j] || !passable(ground[j]!) || (seen && seen[j] === 0)) continue;
      // No cutting a corner past something that can't be crossed.
      if (d >= 4 && (!passable(ground[y * w + nx]!) || !passable(ground[ny * w + x]!))) continue;
      const step = d >= 4 ? DIAG(STEP[ground[j]!]!) : STEP[ground[j]!]!;
      const nc = c + step;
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
export function findPath(g: Realm, p: number, sx: number, sy: number, gx: number, gy: number): PathStep[] | null {
  const { w, h, ground } = g.map;
  if (gx < 0 || gy < 0 || gx >= w || gy >= h || !passable(ground[gy * w + gx]!)) return null;
  if (sx === gx && sy === gy) return [];
  const goal = gy * w + gx;
  const f = flood(g, p, sx, sy, 1 << 30, goal);
  if (f.cost[goal] === -1) return null;
  const out: PathStep[] = [];
  for (let i = goal; i !== sy * w + sx; i = f.from[i]!) {
    const prev = f.from[i]!;
    out.push({ x: i % w, y: Math.floor(i / w), cost: f.cost[i]! - f.cost[prev]! });
  }
  return out.reverse();
}
