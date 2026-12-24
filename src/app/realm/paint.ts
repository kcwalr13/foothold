// The Realm's ground: meadow, snow and heath, water between its banks, roads and bridges, painted once onto pieces
// the screen then slides about under everything that stands up. The land is worked out a point at a time (what
// lies there, how it slopes to the light, how deep the water is), and the small things on it are drawn over that.
import { BIO, GR, ST, type RealmMap } from '../../realm/types';
import { hashAt, seeded } from './noise';

/** Piece pixels to a tile, and how many of those the land's colour is worked out at: the rest is smoothing. */
export const PX = 80;
const FINE = 22;

/** Tiles to a side of a piece of ground. */
export const CHUNK = 8;
/** How far outside a piece a tile can still reach into it with a tuft or a stone. */
const REACH = 1;

/** A canvas, whether this is the page or the worker that paints for it. */
type Sheet = HTMLCanvasElement | OffscreenCanvas;
type Ctx = CanvasRenderingContext2D;
function canvasOf(w: number, h: number): Sheet {
  if (typeof document === 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
const pencil = (c: Sheet, read = false): Ctx => c.getContext('2d', read ? { willReadFrequently: true } : undefined) as unknown as Ctx;
/**
 * The canvases one hand paints every piece on: the roads', the rough of the land, and the piece itself.
 * A worker must keep a desk. Every canvas it makes, and every one it makes a new size, may stop to ask the page for
 * the graphics chip, and the page answers between two frames: with three new ones to a piece, a page that was busy
 * drawing had each piece three frames late, however fast it was painted (Dec 21, found on GitHub's machine).
 */
export interface Desk { road: Sheet; low: Sheet; mask: Sheet; coat: Sheet; piece: Sheet }
export function desk(tw = CHUNK, th = CHUNK): Desk {
  return { road: canvasOf((tw + 2) * FINE, (th + 2) * FINE), low: canvasOf(tw * FINE, th * FINE), mask: canvasOf(tw * FINE, th * FINE), coat: canvasOf(tw * PX, th * PX), piece: canvasOf(tw * PX, th * PX) };
}
/** What of a map its ground is painted from: all that the worker is sent. The fields are the towns' own (`fieldsOf`): a tile, and what grows on it. */
export type Land = Pick<RealmMap, 'w' | 'h' | 'ground' | 'biome' | 'roads'> & { fields?: readonly (readonly [number, number, number])[] };

/** The fields about a town: a few of them, each some tilled tiles that lie together on open meadow a short walk off, never on a road or beside another place. */
export function fieldsOf(map: RealmMap): [number, number, number][] {
  const out: [number, number, number][] = [], had = new Set<number>();
  const free = (x: number, y: number): boolean => x > 0 && y > 0 && x < map.w - 1 && y < map.h - 1 && map.ground[y * map.w + x] === GR.Open && map.biome[y * map.w + x] === BIO.Meadow && !had.has(y * map.w + x) && !map.sites.some((s) => Math.abs(s.x - x) <= 1 && Math.abs(s.y - y) <= 1);
  for (const t of map.sites) {
    if (t.kind !== ST.Town) continue;
    let made = 0;
    for (let i = 0; i < 24 && made < 3; i++) {
      const a = hashAt(t.x + i, t.y, 77) * 6.283, d = 2.9 + hashAt(t.x, t.y + i, 78) * 1.9, x = Math.round(t.x + Math.cos(a) * d * 1.2), y = Math.round(t.y + Math.sin(a) * d), [w, h] = [[3, 2], [2, 2], [3, 1]][i % 3]!;
      const all: [number, number][] = [];
      for (let dy = 0; dy < h!; dy++) for (let dx = 0; dx < w!; dx++) if (free(x + dx, y + dy)) all.push([x + dx, y + dy]);
      if (all.length < w! * h!) continue;
      for (const [q, r] of all) { had.add(r * map.w + q); out.push([q, r, made]); }
      // (A lane of grass is kept round it.)
      for (let dy = -1; dy <= h!; dy++) for (let dx = -1; dx <= w!; dx++) had.add((y + dy) * map.w + x + dx);
      made++;
    }
  }
  return out;
}

// ---------------------------------------------------------------- noise, on a sheet that comes round again

const NN = 256;
/** Soft noise of five sizes, -1 to 1, on a square that repeats: read at different scales it is all the noise the land needs. */
let CLOUD: Float32Array | null = null;
function cloud(): Float32Array {
  if (CLOUD) return CLOUD;
  const t = new Float32Array(NN * NN);
  let total = 0;
  for (const [cell, amp] of [[64, 1], [32, 0.6], [16, 0.38], [8, 0.24], [4, 0.15]] as const) {
    const m = NN / cell;
    total += amp;
    for (let y = 0; y < NN; y++) for (let x = 0; x < NN; x++) {
      const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy);
      let fx = gx - x0, fy = gy - y0;
      fx = fx * fx * (3 - 2 * fx);
      fy = fy * fy * (3 - 2 * fy);
      const at = (i: number, j: number) => hashAt(i % m, j % m, cell) * 2 - 1;
      t[y * NN + x]! += amp * ((at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy);
    }
  }
  for (let i = 0; i < t.length; i++) t[i]! /= total * 0.62;
  return (CLOUD = t);
}

type RGB = readonly [number, number, number];
/** The land of each country, from its hollows to its crowns. */
const LAND: readonly (readonly [RGB, RGB, RGB, RGB])[] = [
  [[64, 100, 46], [92, 130, 54], [122, 154, 68], [158, 178, 92]],
  [[206, 223, 243], [222, 234, 247], [237, 244, 251], [252, 254, 255]],
  [[150, 116, 58], [178, 144, 74], [198, 166, 92], [216, 188, 116]],
];
/** Under the trees, on broken ground, at the mountains' feet, and the shore. */
const FLOOR: readonly RGB[] = [[52, 74, 38], [150, 170, 186], [126, 92, 46]];
const SCREE: readonly RGB[] = [[142, 126, 92], [186, 196, 206], [168, 128, 82]];
const CRAG: readonly RGB[] = [[112, 106, 88], [164, 176, 190], [140, 100, 70]];
const SAND: readonly RGB[] = [[196, 176, 124], [214, 224, 232], [204, 176, 118]];
const BANK: readonly RGB[] = [[92, 72, 48], [120, 134, 152], [112, 76, 46]];
const EARTH: readonly RGB[] = [[176, 142, 96], [186, 180, 172], [186, 136, 86]];
const VERGE: readonly RGB[] = [[122, 112, 66], [176, 184, 194], [150, 112, 62]];
const SHALLOW: RGB = [104, 178, 186], DEEP: RGB = [24, 78, 118];

/**
 * Paints a piece of the map's ground: `tw` by `th` tiles from tile (`tx0`, `ty0`). A country can be far too big
 * for one sheet, so the screen paints it a piece at a time as it comes into view. Everything goes by where on
 * the map a point is and by dice of each tile's own, so a piece is the same picture whichever pieces are painted
 * round it and in whatever order, and the joins do not show. It is painted in the top left corner of the desk's
 * sheet (`tw` by `th` tiles of it), over whatever was there.
 */
export function paintGround(map: Land, tx0 = 0, ty0 = 0, tw = map.w, th = map.h, on: Desk = desk(tw, th)): Sheet {
  const { w, h, ground, biome } = map, C = cloud();
  const at = (tx: number, ty: number): number => (tx < 0 || ty < 0 || tx >= w || ty >= h ? GR.Mountain : ground[ty * w + tx]!);
  const bio = (tx: number, ty: number): number => biome[Math.max(0, Math.min(h - 1, ty)) * w + Math.max(0, Math.min(w - 1, tx))]!;

  // What lies in and about the piece, a number to a tile for each kind of ground: read between the tiles, each
  // is a soft hill, and where it crosses a line is the edge of the wood, the scree, the water.
  const M = 3, fw = tw + M * 2, fh = th + M * 2;
  const wood = new Float32Array(fw * fh), rough = new Float32Array(fw * fh), crag = new Float32Array(fw * fh), wet = new Float32Array(fw * fh), snow = new Float32Array(fw * fh), heath = new Float32Array(fw * fh);
  let any = false, hasWood = false, hasRough = false, hasCrag = false, hasSnow = false, hasHeath = false;
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    const g = at(tx0 - M + x, ty0 - M + y), b = bio(tx0 - M + x, ty0 - M + y), i = y * fw + x;
    if (g === GR.Forest) { wood[i] = 1; hasWood = true; }
    else if (g === GR.Rough) { rough[i] = 1; hasRough = true; }
    else if (g === GR.Mountain) { crag[i] = 1; hasCrag = true; }
    else if (g === GR.Water || g === GR.Bridge) { wet[i] = 1; any = true; }
    if (b === BIO.Snow) { snow[i] = 1; hasSnow = true; }
    else if (b === BIO.Heath) { heath[i] = 1; hasHeath = true; }
  }
  // (Woods and stones lie in rounded patches: each hill is let run into its neighbours before it is read.)
  const spread = (f: Float32Array): Float32Array => {
    const o = new Float32Array(f.length);
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      let v = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) v += f[Math.max(0, Math.min(fh - 1, y + dy)) * fw + Math.max(0, Math.min(fw - 1, x + dx))]! * (dx === 0 ? 2 : 1) * (dy === 0 ? 2 : 1);
      o[y * fw + x] = v / 16;
    }
    return o;
  };
  const woodS = spread(wood), roughS = spread(rough), cragS = spread(crag);
  // The roads, as how near a point is to the middle of one: strokes laid one on another, narrower and brighter.
  const near = map.roads.filter((_, i) => {
    const b = boundsOf(map)[i]!;
    return b[0] < tx0 + tw + 2 && b[2] > tx0 - 2 && b[1] < ty0 + th + 2 && b[3] > ty0 - 2;
  });
  const RM = 1, RW = (tw + RM * 2) * FINE, RH = (th + RM * 2) * FINE;
  let road: Uint8ClampedArray | null = null;
  if (near.length > 0) {
    const r2 = pencil(on.road, true);
    r2.setTransform(1, 0, 0, 1, 0, 0);
    r2.clearRect(0, 0, RW, RH);
    r2.scale(FINE, FINE);
    r2.translate(RM - tx0, RM - ty0);
    r2.lineCap = r2.lineJoin = 'round';
    for (let k = 1; k <= 10; k++) {
      const v = Math.round((k / 10) * 255);
      r2.strokeStyle = `rgb(${v},${v},${v})`;
      r2.lineWidth = 0.92 * (1 - (k - 1) / 10);
      for (const rd of near) {
        r2.beginPath();
        r2.moveTo(rd[0]!.x, rd[0]!.y);
        for (let i = 1; i + 1 < rd.length; i++) {
          const p = rd[i]!, q = rd[i + 1]!;
          r2.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
        }
        const last = rd[rd.length - 1]!;
        r2.lineTo(last.x, last.y);
        r2.stroke();
      }
    }
    road = r2.getImageData(0, 0, RW, RH).data;
  }
  const roadAt = (x: number, y: number): number => {
    const i = Math.floor((x - tx0 + RM) * FINE), j = Math.floor((y - ty0 + RM) * FINE);
    return i < 0 || j < 0 || i >= RW || j >= RH ? 0 : road![(j * RW + i) * 4]! / 255;
  };
  const read = (f: Float32Array, x: number, y: number): number => {
    // (x, y) in tiles of the map; a tile's own number stands at its middle.
    const gx = x - tx0 + M - 0.5, gy = y - ty0 + M - 0.5, x0 = Math.max(0, Math.min(fw - 2, Math.floor(gx))), y0 = Math.max(0, Math.min(fh - 2, Math.floor(gy)));
    const fx = Math.max(0, Math.min(1, gx - x0)), fy = Math.max(0, Math.min(1, gy - y0)), i = y0 * fw + x0;
    return (f[i]! * (1 - fx) + f[i + 1]! * fx) * (1 - fy) + (f[i + fw]! * (1 - fx) + f[i + fw + 1]! * fx) * fy;
  };
  const n = (x: number, y: number): number => C[((Math.floor(y) & 255) << 8) | (Math.floor(x) & 255)]!;
  const smooth = (x: number, y: number): number => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    return (n(x0, y0) * (1 - fx) + n(x0 + 1, y0) * fx) * (1 - fy) + (n(x0, y0 + 1) * (1 - fx) + n(x0 + 1, y0 + 1) * fx) * fy;
  };
  const edge = (v: number, a: number, b: number): number => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  const W = tw * FINE, H = th * FINE;
  const lx = pencil(on.low, true), id = lx.createImageData(W, H), px = id.data;
  // The lie of the land, long swells and short ones, worked out once with a margin and then read a little to
  // either side of a point for the slope there.
  const G = 5, GW = W + G * 2, GH = H + G * 2, long = new Float32Array(GW * GH), short = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const X = tx0 + (i - G + 0.5) / FINE, Y = ty0 + (j - G + 0.5) / FINE;
    long[j * GW + i] = smooth(X * 13, Y * 13);
    short[j * GW + i] = smooth(X * 44, Y * 44);
  }
  // How much of each country's own turf lies at a point, and of trodden earth: the textures are laid through these.
  const mask = [0, 1, 2, 3].map(() => new Uint8ClampedArray(W * H)), laid = [false, false, false, false];
  // (Everything a point needs is kept in these, outside the loop: thirty thousand points to a piece.)
  let r = 0, g = 0, b = 0, me = 1, sn = 0, he = 0;
  const over = (T: readonly RGB[], k: number): void => {
    if (k <= 0) return;
    const A = T[0]!, B = T[1]!, C2 = T[2]!;
    r += (A[0] * me + B[0] * sn + C2[0] * he - r) * k;
    g += (A[1] * me + B[1] * sn + C2[1] * he - g) * k;
    b += (A[2] * me + B[2] * sn + C2[2] * he - b) * k;
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const X = tx0 + (i + 0.5) / FINE, Y = ty0 + (j + 0.5) / FINE;
    // Nothing in a country has a straight edge: every line wanders.
    const w1 = smooth(X * 21, Y * 21), w2 = smooth(X * 21 + 97, Y * 21 + 31);
    const wx = X + w1 * 0.2, wy = Y + w2 * 0.2;
    const broad = smooth(X * 5.3 + 40, Y * 5.3), mid = smooth(X * 17 + 11, Y * 17 + 73), fine = n(X * 97, Y * 131);
    // Low swells, lit from the top left.
    const at0 = (j + G) * GW + i + G;
    const swell = (long[at0 - 4 * GW - 4]! - long[at0 + 4 * GW + 4]!) * 0.62 + (short[at0 - GW - 1]! - short[at0 + GW + 1]!) * 0.42;
    sn = hasSnow ? edge(read(snow, X + w1 * 0.7, Y + w2 * 0.7), 0.32, 0.68) : 0;
    he = hasHeath ? edge(read(heath, X + w2 * 0.7, Y + w1 * 0.7), 0.32, 0.68) : 0;
    me = Math.max(0, 1 - sn - he);
    let v = 0.5 + broad * 0.3 + mid * 0.2 + fine * 0.07;
    v = Math.max(0, Math.min(2.999, v * 3));
    const q = Math.floor(v), f = v - q;
    r = g = b = 0;
    for (let k = 0; k < 3; k++) {
      const s = k === 0 ? me : k === 1 ? sn : he;
      if (s <= 0) continue;
      const A = LAND[k]![q]!, B = LAND[k]![q + 1]!;
      r += (A[0] + (B[0] - A[0]) * f) * s;
      g += (A[1] + (B[1] - A[1]) * f) * s;
      b += (A[2] + (B[2] - A[2]) * f) * s;
    }
    const cr = hasCrag ? read(cragS, wx, wy) : 0;
    over(FLOOR, edge((hasWood ? read(woodS, wx, wy) : 0) + mid * 0.1 + fine * 0.05, 0.1, 0.52) * (0.72 + mid * 0.2));
    over(SCREE, edge((hasRough ? read(roughS, wx, wy) : 0) + mid * 0.2 + fine * 0.07, 0.2, 0.5) * 0.84);
    over(CRAG, edge(cr + mid * 0.16 + fine * 0.04, 0.1, 0.6) * 0.9);
    let bare = edge(cr, 0.16, 0.6), earth = 0;
    let light = 1 + swell * (sn > 0.5 ? 0.22 : he > 0.5 ? 0.6 : 0.8) + fine * 0.035 - edge(cr, 0.1, 0.9) * 0.14;
    if (road) {
      // A road: grass gives way to trodden earth, paler where the feet go, two ruts where the wheels do, and a
      // lip of shade on the side away from the light.
      const rd = roadAt(X + w1 * 0.09, Y + w2 * 0.09), t = rd + mid * 0.07 + fine * 0.09;
      if (rd > 0.02) {
        const on = edge(t, 0.42, 0.62), verge = edge(t, 0.12, 0.45) * (1 - on), lip = on - edge(roadAt(X + w1 * 0.09, Y + w2 * 0.09 - 0.07) + mid * 0.07 + fine * 0.09, 0.42, 0.62);
        over(VERGE, verge * 0.55);
        over(EARTH, on);
        earth = on;
        const crown = edge(rd, 0.62, 0.95), rut = 1 - edge(Math.abs(rd - 0.76), 0.03, 0.09);
        light += on * (crown * 0.13 - rut * 0.12 + mid * 0.1 + fine * 0.09) - Math.max(0, lip) * 0.3 + Math.max(0, -lip) * 0.12;
      }
    }
    if (any) {
      const we = read(wet, wx, wy);
      if (we > 0.16) {
        // The shore, wet where the water has been; then the water, by how deep it is.
        over(SAND, edge(we, 0.2, 0.33) * (0.85 + fine * 0.1));
        light -= edge(we, 0.3, 0.42) * 0.2;
        bare = Math.max(bare, edge(we, 0.18, 0.3));
        const north = read(wet, wx, wy - 0.24);
        if (we > 0.42) {
          const deep = edge(we + mid * 0.1, 0.45, 1.0);
          // Waves, small and slanting, and the glitter on them.
          const wave = smooth(X * 30 + Y * 9, Y * 74 + mid * 6);
          r = SHALLOW[0] + (DEEP[0] - SHALLOW[0]) * deep + wave * 9;
          g = SHALLOW[1] + (DEEP[1] - SHALLOW[1]) * deep + wave * 13;
          b = SHALLOW[2] + (DEEP[2] - SHALLOW[2]) * deep + wave * 14;
          if (sn > 0) {
            // Ice along the banks in the north.
            const ice = sn * (1 - edge(we + mid * 0.12, 0.42, 0.62));
            r += (222 - r) * ice; g += (236 - g) * ice; b += (244 - b) * ice;
          }
          light = 1;
          if (north < 0.42) {
            // The far bank stands over the water: its face, and its shade.
            const face = 1 - edge(north, 0.2, 0.42), T = BANK[he > 0.5 ? 2 : sn > 0.5 ? 1 : 0]!, k = 0.35 + 0.65 * face;
            const seam = 0.78 + 0.3 * n(X * 60, Y * 160);
            r += (T[0] * seam - r) * k; g += (T[1] * seam - g) * k; b += (T[2] * seam - b) * k;
          } else if (north < 0.72) light -= (1 - edge(north, 0.42, 0.72)) * 0.3;
          // Foam where it laps.
          const lap = 1 - edge(Math.abs(we - 0.455 - mid * 0.012), 0.006, 0.026);
          if (lap > 0 && north >= 0.42) { r += (236 - r) * lap * 0.75; g += (246 - g) * lap * 0.75; b += (246 - b) * lap * 0.75; }
        }
      }
    }
    const turf = 255 * (1 - bare) * (1 - earth), m0 = j * W + i;
    if (me > 0) { mask[0]![m0] = turf * me; laid[0] = true; }
    if (sn > 0) { mask[1]![m0] = turf * sn; laid[1] = true; }
    if (he > 0) { mask[2]![m0] = turf * he; laid[2] = true; }
    if (earth > 0) { mask[3]![m0] = 255 * earth; laid[3] = true; }
    const o = (j * W + i) * 4;
    px[o] = r * light;
    px[o + 1] = g * light;
    px[o + 2] = b * (light * 0.88 + 0.12);
    px[o + 3] = 255;
  }
  // (A piece at the map's far edge is narrower than its sheet: its last points are laid once more beyond it, or
  // what the piece before left there would show along the edge when it is stretched.)
  if (W < on.low.width) lx.putImageData(id, 1, 0);
  if (H < on.low.height) lx.putImageData(id, 0, 1);
  if (W < on.low.width && H < on.low.height) lx.putImageData(id, 1, 1);
  lx.putImageData(id, 0, 0);

  const c = on.piece, x = pencil(c), pw = tw * PX, ph = th * PX;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(on.low as CanvasImageSource, 0, 0, W, H, 0, 0, pw, ph);
  // The turf: blades, ripples, dry stalks and trodden grit at the full size of the piece, each through its mask.
  for (let k = 0; k < 4; k++) {
    if (!laid[k]) continue;
    // (Only the part of the piece that has any of it; and where all of that is whole turf, no mask is needed.)
    const from = mask[k]!;
    let l = W, t = H, e = -1, u = -1, whole = true;
    for (let j = 0, i = 0; j < H; j++) for (let q = 0; q < W; q++, i++) {
      const v = from[i]!;
      if (v < 250) whole = false;
      if (v < 6) continue;
      if (q < l) l = q;
      if (q > e) e = q;
      if (j < t) t = j;
      if (j > u) u = j;
    }
    if (e < 0) continue;
    if (whole) {
      x.save();
      x.translate(-tx0 * PX, -ty0 * PX);
      x.fillStyle = x.createPattern(turfOf(k) as CanvasImageSource, 'repeat')!;
      x.fillRect(tx0 * PX, ty0 * PX, pw, ph);
      x.restore();
      continue;
    }
    l = Math.max(0, l - 1); t = Math.max(0, t - 1); e = Math.min(W, e + 2); u = Math.min(H, u + 2);
    const mx = pencil(on.mask, true), md = mx.createImageData(e - l, u - t), cw = e - l, ch = u - t, q = PX / FINE;
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) md.data[(j * cw + i) * 4 + 3] = from[(j + t) * W + i + l]!;
    mx.clearRect(0, 0, on.mask.width, on.mask.height);
    mx.putImageData(md, 0, 0);
    const cx = pencil(on.coat), L = Math.floor(l * q), T = Math.floor(t * q), cw2 = Math.min(pw - L, Math.ceil(cw * q)), ch2 = Math.min(ph - T, Math.ceil(ch * q));
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalCompositeOperation = 'source-over';
    cx.clearRect(0, 0, cw2, ch2);
    cx.imageSmoothingEnabled = true;
    cx.drawImage(on.mask as CanvasImageSource, L / q - l, T / q - t, cw2 / q, ch2 / q, 0, 0, cw2, ch2);
    cx.globalCompositeOperation = 'source-in';
    cx.translate(-tx0 * PX - L, -ty0 * PX - T);
    cx.fillStyle = cx.createPattern(turfOf(k) as CanvasImageSource, 'repeat')!;
    cx.fillRect(tx0 * PX + L, ty0 * PX + T, cw2, ch2);
    x.drawImage(on.coat as CanvasImageSource, 0, 0, cw2, ch2, L, T, cw2, ch2);
  }
  x.translate(-tx0 * PX, -ty0 * PX);

  // The dice: thrown again from the start for every tile of every coat.
  let s = 1;
  const rnd = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const dice = (tx: number, ty: number, coat: number): void => {
    s = (Math.imul(tx + 7, 374761393) ^ Math.imul(ty + 13, 668265263) ^ Math.imul(coat + 1, 982451653)) >>> 0;
    rnd();
  };
  const dot = (cx: number, cy: number, rr: number, ry = rr) => {
    x.beginPath();
    x.ellipse(cx * PX, cy * PX, rr * PX, ry * PX, 0, 0, Math.PI * 2);
    x.fill();
  };
  const x0 = Math.max(0, tx0 - REACH), y0 = Math.max(0, ty0 - REACH), x1 = Math.min(w, tx0 + tw + REACH), y1 = Math.min(h, ty0 + th + REACH);
  let coats = 0;
  const each = (fn: (tx: number, ty: number, g: number, b: number) => void) => {
    const coat = coats++;
    for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) {
      dice(tx, ty, coat);
      fn(tx, ty, at(tx, ty), bio(tx, ty));
    }
  };
  const jit = (k: number) => (rnd() - 0.5) * k;
  x.lineCap = 'round';
  x.lineJoin = 'round';

  // The fields about a town: furrows with something growing in them, running on from tile to tile, and the grass
  // of the lane leaning in over their edges.
  const tilled = coats++, sown = (fx: number, fy: number, crop: number): boolean => map.fields?.some((q) => q[0] === fx && q[1] === fy && q[2] === crop) ?? false;
  for (const [fx, fy, crop] of map.fields ?? []) {
    if (fx < x0 || fx >= x1 || fy < y0 || fy >= y1) continue;
    dice(fx, fy, tilled);
    const L = sown(fx - 1, fy, crop) ? 0 : 0.1, R = sown(fx + 1, fy, crop) ? 0 : 0.1, T = sown(fx, fy - 1, crop) ? 0 : 0.12, B = sown(fx, fy + 1, crop) ? 0 : 0.1;
    const l = (fx + L) * PX, t = (fy + T) * PX, e = (fx + 1 - R) * PX, u = (fy + 1 - B) * PX, rows = 6;
    const [soil, dark, pale, sun] = crop === 0 ? ['#94702f', '#b48a34', '#dcbc55', '#f3dd8a'] : crop === 1 ? ['#6a5634', '#4c7a2e', '#7fae48', '#b4d472'] : ['#72563a', '#5b4229', '#8d6d49', '#a98a62'];
    // Its edge is no line: soil spilt a little way into the grass.
    x.fillStyle = 'rgba(74,54,28,0.5)';
    for (let i = 0; i < 26; i++) { const k = rnd(), side = i % 4; if ((side === 0 && !T) || (side === 1 && !B) || (side === 2 && !L) || (side === 3 && !R)) continue; const cx = side < 2 ? l + k * (e - l) : side === 2 ? l : e, cy = side === 0 ? t : side === 1 ? u : t + k * (u - t); x.beginPath(); x.ellipse(cx, cy, 5 + rnd() * 6, 2.5 + rnd() * 3, 0, 0, 6.2832); x.fill(); }
    x.fillStyle = soil!; x.globalAlpha = 0.86; x.fillRect(l, t, e - l, u - t); x.globalAlpha = 1;
    for (let i = 0; i < rows; i++) {
      const yy = (fy + (i + 0.72) / rows) * PX;
      if (yy < t + 3 || yy > u - 1) continue;
      x.strokeStyle = 'rgba(48,30,14,0.42)'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(l, yy + 2.6); x.lineTo(e, yy + 2.6); x.stroke();
      for (let k = 0; k < 22; k++) {
        if (crop === 1) {
          // Leaves in heads, not stalks.
          const hx = l + ((k + rnd() * 0.7) / 22) * (e - l), hy = yy - 2 + jit(2), hr = 3 + rnd() * 2.2;
          x.fillStyle = dark!; x.beginPath(); x.ellipse(hx, hy + 1, hr, hr * 0.74, 0, 0, 6.2832); x.fill();
          x.fillStyle = (rnd() < 0.7 ? pale : sun)!; x.beginPath(); x.ellipse(hx - 0.8, hy - 0.6, hr * 0.62, hr * 0.44, 0, 0, 6.2832); x.fill();
          continue;
        }
        const cx = l + ((k + rnd()) / 22) * (e - l), up = crop === 0 ? 8 + rnd() * 5 : 1.2, q = rnd();
        x.strokeStyle = (q < 0.42 ? dark : q < 0.84 ? pale : sun)!; x.lineWidth = crop === 0 ? 2 : 3.2;
        x.beginPath(); x.moveTo(cx, yy + 1); x.lineTo(cx + jit(3), yy - up); x.stroke();
      }
    }
    // The grass of the lane, over the edge of it.
    for (let i = 0; i < 90; i++) {
      const side = i % 4, k = rnd(); if ((side === 0 && !T) || (side === 1 && !B) || (side === 2 && !L) || (side === 3 && !R)) continue;
      const cx = side < 2 ? l + k * (e - l) : (side === 2 ? l - 3 : e + 1) + jit(7), cy = side === 0 ? t + 2 + jit(5) : side === 1 ? u + 5 + jit(5) : t + k * (u - t + 6), up = 5 + rnd() * 8;
      x.strokeStyle = ['rgba(44,82,28,0.9)', 'rgba(112,152,58,0.9)', 'rgba(74,118,40,0.9)'][i % 3]!; x.lineWidth = 1.4 + rnd();
      x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx, cy - up * 0.6, cx + jit(6), cy - up); x.stroke();
    }
  }

  // Stones that have worked up out of the roads.
  const grit = coats++;
  for (const rd of near) for (const p of rd) {
    const tx = Math.floor(p.x), ty = Math.floor(p.y);
    if (tx < x0 - 1 || tx > x1 || ty < y0 - 1 || ty > y1) continue;
    dice(tx, ty, grit);
    const b = bio(tx, ty);
    for (let i = 0; i < 9; i++) {
      const cx = p.x + jit(0.9), cy = p.y + jit(0.9), rr = 0.012 + rnd() * 0.022;
      if (roadAt(cx, cy) < 0.5) continue;
      x.fillStyle = 'rgba(60,44,28,0.5)';
      dot(cx + 0.009, cy + 0.012, rr, rr * 0.7);
      x.fillStyle = b === BIO.Snow ? '#dfe3e6' : b === BIO.Heath ? '#ddb88a' : '#d3c09a';
      dot(cx, cy, rr, rr * 0.7);
    }
  }

  // Bridges, lying the way the road runs: a deck of planks on trestles, a rail either side, all of it over its
  // own shadow on the water. One on the middle tile of the map is stone.
  each((tx, ty, g) => {
    if (g !== GR.Bridge) return;
    const stone = tx === (w - 1) / 2 && ty === (h - 1) / 2;
    const upright = at(tx - 1, ty) === GR.Water && at(tx + 1, ty) === GR.Water && at(tx, ty - 1) !== GR.Water && at(tx, ty + 1) !== GR.Water;
    x.save();
    x.translate((tx + 0.5) * PX, (ty + 0.5) * PX);
    if (upright) x.rotate(Math.PI / 2);
    const l = -0.8 * PX, t = -0.3 * PX, bw = 1.6 * PX, bh = 0.6 * PX;
    x.fillStyle = 'rgba(8,24,40,0.42)';
    x.fillRect(l + 5, t + 11, bw - 6, bh);
    const boards = stone ? 8 : 15, cw = bw / boards;
    for (let i = 0; i < boards; i++) {
      const k = rnd(), v = 0.86 + k * 0.28, [r, gg, b] = stone ? [172, 166, 150] : [150, 106, 64];
      x.fillStyle = `rgb(${r! * v},${gg! * v},${b! * v})`;
      const o = stone ? 0 : (rnd() - 0.5) * 3;
      x.fillRect(l + i * cw, t + o, cw - 1.2, bh);
      x.fillStyle = 'rgba(255,240,205,0.22)';
      x.fillRect(l + i * cw, t + o, 1.6, bh);
      x.fillStyle = 'rgba(30,18,8,0.4)';
      x.fillRect(l + (i + 1) * cw - 1.8, t + o, 1.8, bh);
      if (stone) for (let q = 1; q < 3; q++) x.fillRect(l + i * cw, t + (bh * (q + (i % 2) * 0.4)) / 3, cw - 1.2, 1.2);
    }
    for (const sy of [t - 2, t + bh - 4]) {
      x.fillStyle = 'rgba(20,12,6,0.45)';
      x.fillRect(l, sy + 5, bw, 3);
      x.fillStyle = stone ? '#8d8676' : '#5e3c20';
      x.fillRect(l, sy, bw, 6);
      x.fillStyle = stone ? '#d8d1bd' : '#9a6c3e';
      x.fillRect(l, sy, bw, 2.4);
      for (let i = 0; i < 5; i++) {
        x.fillStyle = stone ? '#a39b88' : '#6f4826';
        x.fillRect(l + (bw - 7) * (i / 4), sy - 4, 7, 11);
        x.fillStyle = stone ? '#e6dfcb' : '#b07f4c';
        x.fillRect(l + (bw - 7) * (i / 4), sy - 4, 7, 2.5);
      }
    }
    x.restore();
  });

  // Small things. Tufts are three blades and a shadow; flowers grow in drifts; the woods have leaves down, the
  // snow has its ripples, the heath its stones and dry stalks, the water its reeds and lilies.
  const blades = (cx: number, cy: number, big: number, dark: string, pale: string) => {
    x.strokeStyle = dark;
    x.lineWidth = 1.5 * big;
    const k = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < k; i++) {
      const o = (i - (k - 1) / 2) * 2.6 * big, lean = o * 0.7 + jit(3), up = (7 + rnd() * 6) * big;
      x.strokeStyle = i % 2 ? pale : dark;
      x.beginPath();
      x.moveTo(cx + o, cy);
      x.quadraticCurveTo(cx + o, cy - up * 0.6, cx + o + lean, cy - up);
      x.stroke();
    }
  };
  const trodden = (cx: number, cy: number): boolean => road !== null && roadAt(cx, cy) > 0.42;
  each((tx, ty, g, b) => {
    if (g !== GR.Open && g !== GR.Forest && g !== GR.Rough) return;
    const drift = smooth(tx * 9 + 60, ty * 9 + 14), many = g === GR.Forest ? 3 : drift < -0.1 ? 5 : 3, field = map.fields?.some((q) => q[0] === tx && q[1] === ty) ?? false;
    if (field) return;
    for (let i = 0; i < many; i++) {
      if (rnd() > 0.62) continue;
      const cx = (tx + rnd()) * PX, cy = (ty + rnd()) * PX, big = 0.5 + rnd() ** 2 * 0.95;
      if (trodden(cx / PX, cy / PX)) continue;
      if (b === BIO.Snow) {
        x.strokeStyle = rnd() < 0.5 ? 'rgba(120,150,190,0.32)' : 'rgba(255,255,255,0.75)';
        x.lineWidth = 1.6;
        x.beginPath();
        x.moveTo(cx - 13 * big, cy);
        x.quadraticCurveTo(cx, cy - 6 * big, cx + 15 * big, cy + 1);
        x.stroke();
        if (rnd() < 0.14) blades(cx, cy, big * 0.8, '#7f7a62', '#a8a282');
        continue;
      }
      if (b === BIO.Heath) blades(cx, cy, big, 'rgba(118,84,34,0.8)', 'rgba(226,196,116,0.85)');
      else blades(cx, cy, big, g === GR.Forest ? 'rgba(34,62,28,0.85)' : 'rgba(62,96,42,0.8)', g === GR.Forest ? 'rgba(78,112,48,0.8)' : 'rgba(164,182,96,0.8)');
    }
    if (g === GR.Forest && b !== BIO.Snow) for (let i = 0; i < 6; i++) {
      x.fillStyle = b === BIO.Heath ? ['#c06a2a', '#8f4320', '#d99a3c'][i % 3]! : ['#7d8a3c', '#4c5a28', '#9c7a3a'][i % 3]!;
      dot(tx + rnd(), ty + rnd(), 0.022, 0.014);
    }
    if (g === GR.Rough || (b === BIO.Heath && rnd() < 0.3)) for (let i = 0; i < 4; i++) {
      const cx = tx + rnd(), cy = ty + rnd(), rr = 0.025 + rnd() * 0.05;
      x.fillStyle = 'rgba(40,30,24,0.35)';
      dot(cx + 0.015, cy + 0.02, rr, rr * 0.6);
      x.fillStyle = b === BIO.Snow ? '#8d98a4' : b === BIO.Heath ? '#a87d56' : '#8b8576';
      dot(cx, cy, rr, rr * 0.66);
      x.fillStyle = b === BIO.Snow ? '#e4ebf1' : b === BIO.Heath ? '#dcb488' : '#bfb9a8';
      dot(cx - rr * 0.25, cy - rr * 0.22, rr * 0.55, rr * 0.3);
    }
    if (g === GR.Open && b === BIO.Meadow && drift > 0.22) {
      // A drift of flowers, all of one kind.
      const kind = Math.floor((smooth(tx * 3 + 9, ty * 3 + 80) + 1) * 2.5) % 4, C2 = [['#fffdf2', '#f3c93c'], ['#f7d64a', '#c98a1e'], ['#e88aa8', '#fff0c8'], ['#8f9ff0', '#f6e27a']][kind]!;
      const many2 = Math.floor((drift - 0.18) * 22 * rnd());
      for (let i = 0; i < many2; i++) {
        const cx = tx + rnd(), cy = ty + rnd();
        x.fillStyle = 'rgba(30,60,24,0.4)';
        dot(cx + 0.01, cy + 0.03, 0.03, 0.016);
        x.fillStyle = C2[0]!;
        for (let k = 0; k < 4; k++) dot(cx + Math.cos(k * 1.57 + 0.6) * 0.022, cy + Math.sin(k * 1.57 + 0.6) * 0.017, 0.017, 0.013);
        x.fillStyle = C2[1]!;
        dot(cx, cy, 0.011, 0.009);
      }
    }
  });
  each((tx, ty, g, b) => {
    // Reeds at the water's edge, lilies in the still of it.
    if (g === GR.Water) {
      let inside = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (at(tx + dx, ty + dy) === GR.Water || at(tx + dx, ty + dy) === GR.Bridge) inside++;
      if (b === BIO.Meadow && inside < 4 && rnd() < 0.2) for (let i = 0; i < 3; i++) {
        const cx = tx + 0.3 + rnd() * 0.4, cy = ty + 0.35 + rnd() * 0.4;
        x.fillStyle = 'rgba(8,40,40,0.35)';
        dot(cx + 0.01, cy + 0.02, 0.06, 0.036);
        x.fillStyle = '#5f9a52';
        dot(cx, cy, 0.058, 0.034);
        x.fillStyle = '#8cc26a';
        dot(cx - 0.012, cy - 0.008, 0.034, 0.018);
        if (i === 0) { x.fillStyle = '#fbe9f2'; dot(cx + 0.01, cy - 0.015, 0.022, 0.017); }
      }
      return;
    }
    if (g !== GR.Open || b === BIO.Snow || at(tx, ty - 1) !== GR.Water || rnd() < 0.35) return;
    for (let i = 0; i < 5; i++) {
      const cx = (tx + 0.1 + rnd() * 0.8) * PX, cy = (ty - 0.02 + rnd() * 0.1) * PX, up = 13 + rnd() * 11, lean = jit(7);
      x.strokeStyle = i % 2 ? '#7f9a44' : '#4f7034';
      x.lineWidth = 1.8;
      x.beginPath();
      x.moveTo(cx, cy);
      x.quadraticCurveTo(cx, cy - up * 0.6, cx + lean, cy - up);
      x.stroke();
      if (i % 2 === 0) {
        x.strokeStyle = '#6b4526';
        x.lineWidth = 3.4;
        x.beginPath();
        x.moveTo(cx + lean, cy - up);
        x.lineTo(cx + lean * 1.1, cy - up - 5);
        x.stroke();
      }
    }
  });

  // The tooth of the paint over it all: fine specks, laid as a pattern from the map's own corner, so it runs on
  // from one piece to the next.
  x.fillStyle = x.createPattern(grain() as CanvasImageSource, 'repeat')!;
  x.fillRect(tx0 * PX, ty0 * PX, pw, ph);
  // And the piece is finished now, as a picture: one pixel read back makes the browser do all of the above once.
  // (A browser without a graphics chip may otherwise keep a piece as the list of its several thousand strokes
  // and make every one of them again each time the piece is put on the screen: the touch tests ran at half
  // speed on the machine that ships the build.)
  x.getImageData(0, 0, 1, 1);
  return c;
}

/**
 * The turf of each country, and trodden earth: a square that comes round again, painted a blade at a time in light
 * and dark over nothing, to be laid through a mask over the land's own colours. 0 meadow, 1 snow, 2 heath, 3 earth.
 */
const TURF: Sheet[] = [];
function turfOf(k: number): Sheet {
  if (TURF[k]) return TURF[k];
  const n = 560, c = canvasOf(n, n), x = pencil(c), r = seeded(900 + k * 13);
  x.lineCap = 'round';
  /** Drawn again over the far edge wherever it crosses one, so that the square joins itself. */
  const round = (cx: number, cy: number, reach: number, fn: () => void) => {
    for (const dx of cx < reach ? [0, n] : cx > n - reach ? [0, -n] : [0]) for (const dy of cy < reach ? [0, n] : cy > n - reach ? [0, -n] : [0]) { x.setTransform(1, 0, 0, 1, dx, dy); fn(); }
  };
  const stroke = (col: string, w: number, a: number, b: number, dx: number, dy: number, bend: number) => round(a, b, 16, () => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + dx * 0.4 + bend, b + dy * 0.6, a + dx, b + dy); x.stroke(); });
  const spot = (col: string, a: number, b: number, rx: number, ry: number) => round(a, b, 20, () => { x.fillStyle = col; x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, 6.2832); x.fill(); });
  if (k === 0 || k === 2) {
    const DARK = k === 0 ? ['rgba(26,54,16,0.42)', 'rgba(38,70,24,0.36)', 'rgba(20,40,20,0.34)'] : ['rgba(92,58,20,0.4)', 'rgba(116,78,30,0.36)', 'rgba(74,50,26,0.32)'];
    const PALE = k === 0 ? ['rgba(190,214,104,0.4)', 'rgba(150,190,78,0.42)', 'rgba(224,226,140,0.28)'] : ['rgba(244,216,138,0.42)', 'rgba(226,186,98,0.42)', 'rgba(255,238,184,0.3)'];
    // Clumps first, darker; then blade over blade from the back to the front, as grass lies.
    for (let i = 0; i < 90; i++) { const a = r() * n, b = r() * n, q = 8 + r() * 16; for (let j = 0; j < 5; j++) spot(k === 0 ? 'rgba(30,62,20,0.075)' : 'rgba(110,70,26,0.07)', a + (r() - 0.5) * q, b + (r() - 0.5) * q * 0.6, q * 0.8, q * 0.5); }
    const all = Array.from({ length: k === 0 ? 7400 : 5600 }, () => [r() * n, r() * n] as const).sort((p, q) => p[1] - q[1]);
    for (const [a, b] of all) { const L = 4.5 + r() * 6.5, lean = (r() - 0.42) * 5.5; stroke((r() < 0.52 ? DARK : PALE)[Math.floor(r() * 3)]!, 0.9 + r() * 0.8, a, b, lean, -L, (r() - 0.5) * 2); }
    if (k === 2) { for (let i = 0; i < 260; i++) { const a = r() * n, b = r() * n, q = 1 + r() * 2.2; spot('rgba(70,44,20,0.4)', a + 0.8, b + 0.9, q, q * 0.7); spot('rgba(226,196,150,0.75)', a, b, q, q * 0.66); } }
    else for (let i = 0; i < 210; i++) { const a = r() * n, b = r() * n, col = r() < 0.6 ? 'rgba(236,240,190,0.55)' : 'rgba(120,168,70,0.7)'; spot(col, a, b, 1.1 + r(), 0.8 + r() * 0.6); }
  } else if (k === 1) {
    // Snow: long low ripples the wind has left, blue in their lee, and crystals that catch the light.
    for (let i = 0; i < 620; i++) { const a = r() * n, b = r() * n, L = 10 + r() * 30; round(a, b, 48, () => { x.strokeStyle = `rgba(122,152,196,${0.09 + r() * 0.12})`; x.lineWidth = 1.2 + r() * 1.6; x.beginPath(); x.moveTo(a - L / 2, b + 1.6); x.quadraticCurveTo(a, b - 2.4, a + L / 2, b + 2); x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(a - L / 2, b); x.quadraticCurveTo(a, b - 4.2, a + L / 2, b + 0.4); x.stroke(); }); }
    for (let i = 0; i < 1500; i++) spot(r() < 0.6 ? 'rgba(255,255,255,0.8)' : 'rgba(128,158,200,0.3)', r() * n, r() * n, 0.5 + r() * 0.8, 0.5 + r() * 0.6);
  } else {
    // Trodden earth: grit, small stones, the scratches of wheels and feet.
    for (let i = 0; i < 900; i++) stroke(r() < 0.55 ? 'rgba(74,48,24,0.2)' : 'rgba(255,232,190,0.2)', 0.8 + r() * 1.2, r() * n, r() * n, (r() - 0.5) * 14, (r() - 0.5) * 10, 0);
    for (let i = 0; i < 900; i++) { const a = r() * n, b = r() * n, q = 0.7 + r() * r() * 3; spot('rgba(58,38,20,0.45)', a + q * 0.35, b + q * 0.45, q, q * 0.72); spot(r() < 0.6 ? 'rgba(236,214,172,0.85)' : 'rgba(168,146,120,0.9)', a, b, q * 0.92, q * 0.66); }
  }
  return (TURF[k] = c);
}

/** A square of specks, a little darker or a little lighter than what they lie on. Made once. */
let GRAIN: Sheet | null = null;
function grain(): Sheet {
  if (GRAIN) return GRAIN;
  const c = canvasOf(256, 256), x = pencil(c), id = x.createImageData(256, 256), px = id.data, rnd = seeded(4242);
  for (let i = 0; i < px.length; i += 4) {
    const v = rnd() * 2 - 1, light = v > 0;
    px[i] = px[i + 1] = light ? 255 : 0;
    px[i + 2] = light ? 236 : 10;
    px[i + 3] = Math.round(Math.abs(v) * (light ? 16 : 20));
  }
  x.putImageData(id, 0, 0);
  return (GRAIN = c);
}

/** The corners of the box each road of a map lies in, worked out once: [left, top, right, bottom], in tiles. */
const BOUNDS = new WeakMap<Land, [number, number, number, number][]>();
function boundsOf(map: Land): [number, number, number, number][] {
  let b = BOUNDS.get(map);
  if (!b) {
    b = map.roads.map((road) => {
      let l = 1e9, t = 1e9, r = -1e9, d = -1e9;
      for (const p of road) [l, t, r, d] = [Math.min(l, p.x), Math.min(t, p.y), Math.max(r, p.x), Math.max(d, p.y)];
      return [l, t, r, d];
    });
    BOUNDS.set(map, b);
  }
  return b;
}

/** The whole of a map's ground a dot to a tile, stretched soft: what a piece is until it has been painted. */
function sketch(map: Land): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = map.w;
  c.height = map.h;
  const x = c.getContext('2d')!, id = x.createImageData(map.w, map.h);
  for (let i = 0; i < map.w * map.h; i++) {
    const g = map.ground[i]!, b = map.biome[i]!, [r, gg, bb] = g === GR.Water ? [58, 118, 146] : g === GR.Road || g === GR.Bridge ? EARTH[b]! : g === GR.Forest ? FLOOR[b]! : g === GR.Mountain ? CRAG[b]! : LAND[b]![1];
    id.data.set([r!, gg!, bb!, 255], i * 4);
  }
  x.putImageData(id, 0, 0);
  return c;
}

/** What the page asks of the worker that paints for it (`ground.worker.ts`), and what it gets back. */
export type GroundJob = { land: Land } | { /** The pieces to paint, the most wanted first. */ want: [number, number][]; /** How many of the hand's pieces had come when this was written. */ got: number };
export interface GroundDone { cx: number; cy: number; img: ImageBitmap }

interface Piece { img: CanvasImageSource; used: number; born: number }

/**
 * The ground of a map as the screen keeps it: pieces painted as they come into view, and the ones longest out of
 * sight let go when there are more than a phone has room for. The painting is a worker's, so that sliding the
 * map never waits for it: until a piece comes back its place is a soft sketch of itself, and then it fades in.
 * (Where there is no such worker the page paints them itself, one to a frame.)
 */
export class GroundSheet {
  private readonly pieces = new Map<number, Piece>();
  private readonly cols: number;
  private readonly rows: number;
  private readonly soft: HTMLCanvasElement;
  private frame = 0;
  /** Who paints, and how many pieces each has sent back. */
  private hands: { hand: Worker; got: number }[] = [];
  /** The page's own desk, for when it paints the ground itself: only the finished piece is a new sheet each time. */
  private own: Desk | null = null;
  /** The view the hands' lists were written for. */
  private listed = '';
  /** Whether the last frame had a piece in view that is not painted yet: the screen should be drawn again. */
  wanting = false;
  /** How many pieces are kept just now. */
  get kept(): number {
    return this.pieces.size;
  }

  constructor(private readonly map: Land) {
    this.cols = Math.ceil(map.w / CHUNK);
    this.rows = Math.ceil(map.h / CHUNK);
    this.soft = sketch(map);
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return;
    try {
      if (!new OffscreenCanvas(1, 1).getContext('2d')) return;
      const land: Land = { w: map.w, h: map.h, ground: map.ground, biome: map.biome, roads: map.roads, fields: map.fields };
      for (let i = 0; i < ((navigator.hardwareConcurrency || 2) > 4 ? 2 : 1); i++) {
        const hand = new Worker(new URL('./ground.worker.ts', import.meta.url), { type: 'module' });
        const h = { hand, got: 0 };
        hand.onmessage = (e: MessageEvent<GroundDone>) => {
          const k = e.data.cy * this.cols + e.data.cx;
          h.got++;
          this.pieces.set(k, { img: e.data.img, used: this.frame, born: performance.now() });
        };
        // A worker that cannot run leaves the painting to the page.
        hand.onerror = () => { this.stop(); };
        hand.postMessage({ land } satisfies GroundJob);
        this.hands.push(h);
      }
    } catch {
      this.stop();
    }
  }

  /** Lets the worker go. What has been painted stays. */
  stop(): void {
    for (const h of this.hands) h.hand.terminate();
    this.hands = [];
  }

  /** Paints a piece here and now, where there is nobody to hand it to. */
  private piece(cx: number, cy: number, now: number): void {
    const tw = Math.min(CHUNK, this.map.w - cx * CHUNK), th = Math.min(CHUNK, this.map.h - cy * CHUNK);
    const c = paintGround(this.map, cx * CHUNK, cy * CHUNK, tw, th, { ...(this.own ??= desk()), piece: canvasOf(tw * PX, th * PX) });
    this.pieces.set(cy * this.cols + cx, { img: c as CanvasImageSource, used: this.frame, born: now });
  }

  /**
   * Draws what of the ground is in view: the map's corner is at (`ox`, `oy`) on a screen `vw` by `vh`, a tile is
   * `z` across, and `dpr` is the device's pixels to one of the screen's (pieces are laid edge to edge on whole
   * device pixels, or a hair of what is under them shows between).
   */
  draw(x: CanvasRenderingContext2D, ox: number, oy: number, z: number, vw: number, vh: number, dpr: number): void {
    this.frame++;
    const now = performance.now();
    const c0 = Math.max(0, Math.floor(-ox / z / CHUNK)), c1 = Math.min(this.cols - 1, Math.floor((vw - ox) / z / CHUNK));
    const r0 = Math.max(0, Math.floor(-oy / z / CHUNK)), r1 = Math.min(this.rows - 1, Math.floor((vh - oy) / z / CHUNK));
    const px = (v: number): number => Math.round(v * dpr) / dpr;
    const want: [number, number, number][] = [], fading: [Piece, number, number, number, number, number][] = [];
    const mx = (c0 + c1) / 2, my = (r0 + r1) / 2;
    let sketched = false;
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const had = this.pieces.get(cy * this.cols + cx);
      if (!had) want.push([cx, cy, Math.hypot(cx - mx, cy - my)]);
      const age = had ? Math.min(1, (now - had.born) / 220) : 0;
      if (age < 1 && !sketched) {
        sketched = true;
        x.imageSmoothingEnabled = true;
        x.drawImage(this.soft, ox, oy, this.map.w * z, this.map.h * z);
      }
    }
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const had = this.pieces.get(cy * this.cols + cx);
      if (!had) continue;
      const tw = Math.min(CHUNK, this.map.w - cx * CHUNK), th = Math.min(CHUNK, this.map.h - cy * CHUNK);
      const l = px(ox + cx * CHUNK * z), t = px(oy + cy * CHUNK * z), r = px(ox + (cx * CHUNK + tw) * z), b = px(oy + (cy * CHUNK + th) * z), age = Math.min(1, (now - had.born) / 220);
      had.used = this.frame;
      if (age < 1) fading.push([had, l, t, r - l, b - t, age]);
      else x.drawImage(had.img, l, t, r - l, b - t);
    }
    for (const [p, l, t, w, h, age] of fading) {
      x.globalAlpha = age;
      x.drawImage(p.img, l, t, w, h);
    }
    x.globalAlpha = 1;
    this.wanting = want.length > 0;
    // What is in view first, from the middle of the screen out; then the ring about it, so that sliding the map
    // finds it ready.
    want.sort((a, b) => a[2] - b[2]);
    const ring: [number, number][] = [];
    for (let cy = Math.max(0, r0 - 1); cy <= Math.min(this.rows - 1, r1 + 1); cy++) for (let cx = Math.max(0, c0 - 1); cx <= Math.min(this.cols - 1, c1 + 1); cx++) {
      if (cx >= c0 && cx <= c1 && cy >= r0 && cy <= r1) continue;
      const had = this.pieces.get(cy * this.cols + cx);
      if (had) had.used = this.frame;
      else ring.push([cx, cy]);
    }
    if (this.hands.length > 0) {
      // A hand is given its whole list when the view moves, and paints down it whatever the page is doing. (Handed
      // out two at a time, as they came back, the ground came two pieces a frame: a screen that draws slowly reads
      // its post once a frame, and had its ground last of all.)
      const view = `${c0},${c1},${r0},${r1}`;
      if (view !== this.listed) {
        this.listed = view;
        const all = [...want.map(([cx, cy]): [number, number] => [cx, cy]), ...ring], n = this.hands.length;
        this.hands.forEach((h, i) => h.hand.postMessage({ want: all.filter(([cx, cy]) => (cx + cy) % n === i), got: h.got } satisfies GroundJob));
      }
    } else if (want.length > 0) this.piece(want[0]![0], want[0]![1], now);
    else if (ring.length > 0 && this.frame % 6 === 0) this.piece(ring[0]![0], ring[0]![1], now);
    // Room for what is in view, the ring round it, and a few more.
    const room = Math.max(34, (c1 - c0 + 3) * (r1 - r0 + 3) + 6);
    while (this.pieces.size > room) {
      let old = -1, age = this.frame;
      for (const [k, p] of this.pieces) if (p.used < age) [old, age] = [k, p.used];
      if (old < 0) break;
      (this.pieces.get(old)!.img as Partial<ImageBitmap>).close?.();
      this.pieces.delete(old);
    }
  }
}
