// The field of a battle: seven rows of hexes, thirteen across and twelve in every other row, so that the field
// turned half a circle is the same field. Whole numbers only, like every rule in this game: no DOM, no Date, no
// Math.random, and nothing that could come out differently on another phone.
//
// A hex is a number, 0 to 87, counted along the rows from the top left. Turned half a circle, hex h is 87 - h.

export const ROWS = 7;
export const HEXES = 88;
const START = [0, 13, 25, 38, 50, 63, 75, 88] as const;

/** The row a hex is in, and how far along the field it is in halves of a hex (0 to 24): odd rows stand half a hex in. */
export const ROW: readonly number[] = Array.from({ length: HEXES }, (_, h) => START.findIndex((s) => s > h) - 1);
export const X2: readonly number[] = Array.from({ length: HEXES }, (_, h) => 2 * (h - START[ROW[h]!]!) + (ROW[h]! & 1));

/** The hex at a row and a place along it in halves, or -1 off the field. */
export function hexAt(x2: number, row: number): number {
  if (row < 0 || row >= ROWS || x2 < 0 || x2 > 24 || (x2 & 1) !== (row & 1)) return -1;
  return START[row]! + ((x2 - (row & 1)) >> 1);
}

export const turnedHex = (h: number): number => HEXES - 1 - h;
/** A hex as a side counts it: side 0 from the top left, side 1 from the bottom right. Every tie on the field is settled by it. */
export const asSeen = (side: number, h: number): number => (side === 1 ? HEXES - 1 - h : h);

/** The six ways out of a hex, clockwise from the right, in halves of a hex and rows. */
export const WAYS: readonly (readonly [number, number])[] = [[2, 0], [1, 1], [-1, 1], [-2, 0], [-1, -1], [1, -1]];
/** The hexes beside each hex (fewer at the edges). */
export const BESIDE: readonly (readonly number[])[] = Array.from({ length: HEXES }, (_, h) => WAYS.map(([dx, dy]) => hexAt(X2[h]! + dx, ROW[h]! + dy)).filter((n) => n >= 0));

export function distance(a: number, b: number): number {
  const dy = Math.abs(ROW[a]! - ROW[b]!), dx = Math.abs(X2[a]! - X2[b]!);
  return dy + (dx > dy ? (dx - dy) >> 1 : 0);
}
export const beside = (a: number, b: number): boolean => distance(a, b) === 1;

/** The hex on the far side of `b` from `a`, which stands beside it; or -1 off the field. */
export const behind = (a: number, b: number): number => hexAt(2 * X2[b]! - X2[a]!, 2 * ROW[b]! - ROW[a]!);

/**
 * The hexes a straight shot from one hex to another passes over, the two ends left out. Where the line runs
 * just between two hexes there are two answers, one to each side, and a shot is stopped only if both are.
 */
const LINES = new Map<number, readonly [readonly number[], readonly number[]]>();
export function line(a: number, b: number): readonly [readonly number[], readonly number[]] {
  const key = a * HEXES + b;
  let l = LINES.get(key);
  if (l) return l;
  const n = distance(a, b), one: number[] = [], two: number[] = [];
  // In sixths of a hex across and quarters of a row down, nudged by a hair to each side.
  for (let i = 1; i < n; i++) for (const [out, e] of [[one, 0.01], [two, -0.01]] as const) out.push(nearest(X2[a]! + ((X2[b]! - X2[a]!) * i) / n + e, ROW[a]! + ((ROW[b]! - ROW[a]!) * i) / n + e * 0.7));
  LINES.set(key, (l = [one, two]));
  return l;
}
/** The hex whose middle is nearest to a point given in halves of a hex and rows. */
function nearest(x: number, y: number): number {
  let best = 0, least = 1e9;
  for (let h = 0; h < HEXES; h++) {
    // (A row is 0.866 of a hex's width below the last: 1.732 halves, whose square is 3.)
    const dx = x - X2[h]!, dy = y - ROW[h]!, d = dx * dx + 3 * dy * dy;
    if (d < least) { least = d; best = h; }
  }
  return best;
}
