// A town from the inside: every place on a town's list as its own people build it, each standing on (0, 0) with up
// as minus y, in tiles, in flat colours. The scene they stand in is ./townview.ts; the stones, roofs and timbers
// are the map's own (./places.ts). A place means the same for every people (`TB`), so there is one list of
// painters for each people, by that place.
import { TB } from '../../realm/data';
import type { Pen } from '../toys';
import { seeded } from './noise';
import { BONE, GOLD, type Banner } from './palette';
import { BRASS, DARK, GLASS, IRON, IRON_D, PLASTER, STONE, STONE_COOL, STONE_DARK, THATCH, WOOD, WOODC, WOODC_D, WOOD_D, crag, css, hanging, hex, lancet, merlons, pitched, spire, wall, yard, type RGB } from './places';
import { tufts } from './scenery';

/** What of a place moves or shines, by where it is on it: the scene draws these fresh. */
export interface Marks {
  windows: [number, number, number][];
  fires: [number, number, number][];
  smoke: [number, number, number][];
  flags: [number, number, number][];
  glows: [number, number, number, string][];
}
export const noMarks = (): Marks => ({ windows: [], fires: [], smoke: [], flags: [], glows: [] });

type Painter = (p: Pen, m: Marks, t: Banner, lvl: number) => void;

const SLATE_ACADEMY = hex('#46668a'), SLATE_BROWN = hex('#7c4632'), SLATE_RED = hex('#8f4a34'), SLATE_GREY = hex('#5f6a74'), SLATE_DEEP = hex('#4a5360'), REED: RGB = [190, 164, 88], MUD: RGB = [188, 148, 100], BLOCK: RGB = [178, 166, 132], MARBLE: RGB = [222, 214, 200];
const GRASS = ['#4d7a33', '#6b9a3f', '#3d6630'] as const;

// ---------------------------------------------------------------- parts

/** A plaster wall in a timber frame: posts, rails and braces. */
function framed(p: Pen, x0: number, y0: number, x1: number, y1: number, seed: number, c: RGB = PLASTER, posts = 0.3): void {
  const r = seeded(seed), w = x1 - x0, n = Math.max(2, Math.round(w / posts)), h = y1 - y0;
  p.b(css(c, 0.94), (x0 + x1) / 2, (y0 + y1) / 2, w, h);
  for (let i = 0; i < 9; i++) p.o(css(c, 0.84 + r() * 0.22), x0 + r() * w, y0 + r() * h, 0.05 + r() * 0.07, 0.03 + r() * 0.03);
  for (let i = 0; i <= n; i++) p.l(WOOD_D, 0.04, [x0 + (i / n) * w, y0, x0 + (i / n) * w, y1]);
  p.l(WOOD_D, 0.042, [x0, y0 + 0.01, x1, y0 + 0.01]);
  p.l(WOOD_D, 0.034, [x0, y0 + h * 0.52, x1, y0 + h * 0.52]);
  p.l(WOOD_D, 0.042, [x0, y1 - 0.01, x1, y1 - 0.01]);
  for (let i = 0; i < n; i++) if ((i + seed) % 2 === 0) { const a = x0 + (i / n) * w, b = x0 + ((i + 1) / n) * w; p.l(WOOD_D, 0.028, r() < 0.5 ? [a, y1, b, y0 + h * 0.52] : [b, y1, a, y0 + h * 0.52]); }
}
/** Upright planks. */
function planks(p: Pen, x0: number, y0: number, x1: number, y1: number, seed: number, c: RGB = WOODC): void {
  const r = seeded(seed), n = Math.max(2, Math.round((x1 - x0) / 0.1)), w = (x1 - x0) / n;
  p.b(css(c, 0.4), (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0);
  for (let i = 0; i < n; i++) p.b(css(c, 0.74 + r() * 0.34), x0 + (i + 0.5) * w, (y0 + y1) / 2 + r() * 0.01, w - 0.014, y1 - y0 - 0.01, 0.01);
}
/** The front of a roof seen end on: a gable, its wall behind the barge boards. */
function gable(p: Pen, cx: number, y: number, half: number, tall: number, face: RGB, roof: RGB, seed: number, timber = true): void {
  p.p(css(face, 0.92), [cx - half, y, cx, y - tall, cx + half, y]);
  if (timber) { p.l(WOOD_D, 0.034, [cx, y, cx, y - tall * 0.86]); p.l(WOOD_D, 0.03, [cx - half * 0.5, y - tall * 0.42, cx + half * 0.5, y - tall * 0.42]); p.l(WOOD_D, 0.026, [cx - half * 0.62, y, cx, y - tall * 0.42, cx + half * 0.62, y]); }
  const r = seeded(seed), n = Math.max(5, Math.round(Math.hypot(half, tall) / 0.075));
  for (const s of [-1, 1]) {
    p.p(css(roof, 0.36), [cx + s * (half + 0.12), y + 0.07, cx, y - tall - 0.1, cx, y - tall + 0.03, cx + s * (half - 0.02), y + 0.03]);
    for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; p.o(css(roof, (s < 0 ? 1.12 : 0.76) * (0.88 + r() * 0.24)), cx + s * (half + 0.075) * (1 - k), y + 0.03 - (tall + 0.09) * k, 0.055, 0.062, s * 0.8); }
  }
}
/** A window with a light behind it: square, in a frame. */
function pane(p: Pen, m: Marks, x: number, y: number, s = 1): void {
  p.b(WOOD_D, x, y, 0.17 * s, 0.2 * s, 0.012);
  p.b('#e8983a', x, y, 0.125 * s, 0.155 * s);
  p.b(GLASS, x - 0.02 * s, y - 0.025 * s, 0.06 * s, 0.07 * s);
  p.l(WOOD_D, 0.016 * s, [x, y - 0.08 * s, x, y + 0.08 * s]);
  p.l(WOOD_D, 0.016 * s, [x - 0.06 * s, y, x + 0.06 * s, y]);
  m.windows.push([x, y, 0.2 * s]);
}
function slit(p: Pen, m: Marks, x: number, y: number, s = 1): void { lancet(p, x, y, s); m.windows.push([x, y, 0.15 * s]); }
/** A door under an arch, planked and strapped. */
function door(p: Pen, x: number, y: number, w = 0.2, h = 0.36, frame: RGB = STONE, open = false): void {
  p.s(css(frame, 1.1), [x - w * 0.72, y + 0.02, x - w * 0.72, y - h * 0.72, x - w * 0.36, y - h * 1.1, x, y - h * 1.22, x + w * 0.36, y - h * 1.1, x + w * 0.72, y - h * 0.72, x + w * 0.72, y + 0.02]);
  p.s(DARK, [x - w * 0.52, y + 0.02, x - w * 0.52, y - h * 0.66, x - w * 0.26, y - h * 0.96, x, y - h * 1.04, x + w * 0.26, y - h * 0.96, x + w * 0.52, y - h * 0.66, x + w * 0.52, y + 0.02]);
  if (open) { p.s('#c9772c', [x - w * 0.36, y + 0.02, x - w * 0.36, y - h * 0.5, x, y - h * 0.84, x + w * 0.36, y - h * 0.5, x + w * 0.36, y + 0.02]); return; }
  for (let i = 0; i < 4; i++) p.b(css(WOODC, 0.72 + (i % 2) * 0.22), x + (i - 1.5) * w * 0.23, y - h * 0.4, w * 0.2, h * 0.84, 0.01);
  for (const q of [0.18, 0.62]) p.l(IRON_D, 0.022, [x - w * 0.42, y - h * q, x + w * 0.42, y - h * q]);
  p.o(BRASS, x + w * 0.22, y - h * 0.38, 0.018);
}
function chimney(p: Pen, m: Marks, x: number, top: number, bottom: number, w = 0.13, c: RGB = STONE_DARK, seed = 3, size = 0.5): void {
  wall(p, x - w / 2, top, x + w / 2, bottom, c, seed, false, 0.065);
  p.b(css(c, 1.24), x, top, w + 0.05, 0.05, 0.01);
  p.b(DARK, x, top - 0.03, w * 0.6, 0.025);
  m.smoke.push([x, top - 0.05, size]);
}
function barrel(p: Pen, x: number, y: number, s = 1, c: RGB = WOODC): void {
  p.b(css(c, 0.62), x, y - 0.1 * s, 0.17 * s, 0.2 * s, 0.05 * s);
  p.b(css(c, 1.06), x - 0.015 * s, y - 0.1 * s, 0.13 * s, 0.19 * s, 0.05 * s);
  for (const q of [0.045, 0.15]) p.l(IRON_D, 0.018 * s, [x - 0.082 * s, y - q * s, x + 0.082 * s, y - q * s]);
}
function crate(p: Pen, x: number, y: number, s = 1): void {
  p.b(css(WOODC_D, 0.7), x, y - 0.11 * s, 0.23 * s, 0.22 * s, 0.01);
  p.b(css(WOODC, 1.0), x, y - 0.11 * s, 0.19 * s, 0.18 * s, 0.01);
  p.l(css(WOODC, 0.66), 0.024 * s, [x - 0.09 * s, y - 0.02 * s, x + 0.09 * s, y - 0.2 * s]);
  p.b(css(WOODC, 1.2), x, y - 0.205 * s, 0.22 * s, 0.03 * s);
}
function logs(p: Pen, x: number, y: number, n = 3, s = 1): void {
  for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) {
    const cx = x + (i - (n - j - 1) / 2) * 0.13 * s, cy = y - 0.06 * s - j * 0.11 * s;
    p.o('#4a2f1a', cx, cy, 0.068 * s); p.o('#d2a468', cx, cy, 0.052 * s); p.o('#a87a44', cx, cy, 0.03 * s); p.o('#d2a468', cx, cy, 0.014 * s);
  }
}
function shield(p: Pen, x: number, y: number, s: number, t: Banner): void {
  p.o(IRON_D, x, y, 0.092 * s); p.o(t.main, x, y, 0.076 * s); p.p(t.light, [x - 0.014 * s, y - 0.074 * s, x + 0.014 * s, y - 0.074 * s, x + 0.014 * s, y + 0.074 * s, x - 0.014 * s, y + 0.074 * s]); p.o(GOLD, x, y, 0.026 * s);
}
/** A round straw butt on its easel, ringed for the bows. */
function butt(p: Pen, x: number, y: number, s = 1): void {
  p.l(WOOD_D, 0.035 * s, [x - 0.12 * s, y, x, y - 0.46 * s, x + 0.12 * s, y]);
  for (const [r, c] of [[0.17, css(THATCH, 0.62)], [0.155, '#efe4c8'], [0.115, '#c0392b'], [0.075, '#efe4c8'], [0.036, '#c0392b']] as const) p.o(c, x, y - 0.3 * s, r * s);
  p.l('#5a3a20', 0.014 * s, [x + 0.02 * s, y - 0.31 * s, x + 0.16 * s, y - 0.4 * s]);
  p.l('#e9e4d8', 0.026 * s, [x + 0.13 * s, y - 0.385 * s, x + 0.17 * s, y - 0.405 * s]);
}
function fence(p: Pen, x0: number, x1: number, y: number, h = 0.26): void {
  const n = Math.max(2, Math.round((x1 - x0) / 0.24));
  for (const q of [0.3, 0.76]) { p.l(css(WOODC_D, 0.7), 0.046, [x0, y - h * q + 0.01, x1, y - h * q + 0.01]); p.l(css(WOODC, 1.12), 0.026, [x0, y - h * q, x1, y - h * q]); }
  for (let i = 0; i <= n; i++) { const x = x0 + (i / n) * (x1 - x0); p.l(css(WOODC_D, 0.7), 0.054, [x + 0.008, y + 0.01, x + 0.008, y - h]); p.l(css(WOODC, 1.05), 0.03, [x - 0.004, y, x - 0.004, y - h]); }
}
/** A striped awning on two poles, a counter of goods beneath. */
function stall(p: Pen, x: number, y: number, w: number, a: string, b: string, seed: number): void {
  const r = seeded(seed), h = 0.56;
  for (const s of [-1, 1]) p.l(WOOD_D, 0.04, [x + s * w * 0.46, y, x + s * w * 0.46, y - h]);
  p.b(DARK, x, y - 0.3, w * 0.9, 0.34);
  planks(p, x - w * 0.48, y - 0.18, x + w * 0.48, y, seed);
  p.b(css(WOODC, 1.25), x, y - 0.19, w * 1.02, 0.035);
  const goods = ['#c0392b', '#e0a02e', '#7aa53c', '#d8c49a', '#8a5aa8', '#e8e0d0'];
  for (let i = 0; i < Math.round(w / 0.085); i++) p.o(goods[Math.floor(r() * goods.length)]!, x - w * 0.42 + i * 0.085, y - 0.23 - r() * 0.02, 0.042, 0.04);
  const n = Math.max(4, Math.round(w / 0.11));
  for (let i = 0; i < n; i++) {
    const l = x - w * 0.56 + (i / n) * w * 1.12, e = l + (w * 1.12) / n;
    p.p(i % 2 ? a : b, [x + (l - x) * 0.82, y - h - 0.18, x + (e - x) * 0.82, y - h - 0.18, e, y - h + 0.05, l, y - h + 0.05]);
    p.o(i % 2 ? a : b, (l + e) / 2, y - h + 0.05, (e - l) / 2, 0.035);
  }
}
/** A fire in a ring of stones. */
function campfire(p: Pen, m: Marks, x: number, y: number, s = 1): void {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; p.o(css(STONE_COOL, 0.8 + (i % 3) * 0.12), x + Math.cos(a) * 0.2 * s, y + Math.sin(a) * 0.07 * s, 0.05 * s, 0.038 * s); }
  for (const a of [-0.5, 0.1, 0.6]) p.l('#3d2716', 0.05 * s, [x - a * 0.26 * s, y + 0.03 * s, x + a * 0.2 * s, y - 0.12 * s]);
  p.s('#e06a1e', [x - 0.11 * s, y, x - 0.08 * s, y - 0.2 * s, x, y - 0.34 * s, x + 0.09 * s, y - 0.18 * s, x + 0.11 * s, y]);
  p.s('#ffd060', [x - 0.06 * s, y, x - 0.03 * s, y - 0.12 * s, x + 0.01 * s, y - 0.2 * s, x + 0.06 * s, y - 0.1 * s, x + 0.06 * s, y]);
  m.fires.push([x, y - 0.12 * s, s]); m.smoke.push([x, y - 0.35 * s, 0.6 * s]);
}
/** A pool, its far bank first: `c` deep, middle, bright. */
function pool(p: Pen, x: number, y: number, rx: number, ry: number, c: readonly [string, string, string], seed: number, rim: RGB = STONE_COOL): void {
  const r = seeded(seed), n = Math.round(rx * 22);
  p.o(css(rim, 0.4), x, y + 0.015, rx * 1.1, ry * 1.22);
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; p.o(css(rim, 0.8 + r() * 0.36), x + Math.cos(a) * rx * 1.04, y + Math.sin(a) * ry * 1.08, 0.055 + r() * 0.03, 0.036 + r() * 0.02); }
  p.o(c[0], x, y, rx * 0.96, ry * 0.92); p.o(c[1], x + rx * 0.05, y + ry * 0.1, rx * 0.82, ry * 0.72); p.o(c[2], x - rx * 0.2, y - ry * 0.12, rx * 0.34, ry * 0.16);
}
function frond(p: Pen, x: number, y: number, s: number, seed: number): void {
  const r = seeded(seed);
  p.l('#5e4526', 0.05 * s, [x, y, x + 0.03 * s, y - 0.5 * s]);
  for (let i = 0; i < 9; i++) {
    const a = -2.9 + (i / 8) * 2.7, L = (0.32 + r() * 0.1) * s, tx = x + 0.03 * s + Math.cos(a) * L, ty = y - 0.52 * s + Math.sin(a) * L * 0.62 + 0.1 * s;
    p.s(i % 2 ? '#3f7a3a' : '#2c5a30', [x + 0.02 * s, y - 0.54 * s, (x + tx) / 2, (y - 0.52 * s + ty) / 2 - 0.1 * s, tx, ty, (x + tx) / 2 + 0.02, (y - 0.5 * s + ty) / 2 - 0.01 * s]);
    p.l('#86b04c', 0.012 * s, [x + 0.02 * s, y - 0.53 * s, (x + tx) / 2, (y - 0.52 * s + ty) / 2 - 0.06 * s, tx, ty]);
  }
}
/** A horned skull of some great beast: horns that sweep out and up, sockets far apart, a long muzzle. */
function skull(p: Pen, x: number, y: number, s = 1): void {
  for (const q of [-1, 1]) {
    p.s('#6e5836', [x + q * 0.07 * s, y - 0.08 * s, x + q * 0.2 * s, y - 0.07 * s, x + q * 0.31 * s, y - 0.13 * s, x + q * 0.35 * s, y - 0.3 * s, x + q * 0.26 * s, y - 0.17 * s, x + q * 0.17 * s, y - 0.14 * s, x + q * 0.07 * s, y - 0.15 * s]);
    p.s('#c9ae7c', [x + q * 0.08 * s, y - 0.1 * s, x + q * 0.19 * s, y - 0.09 * s, x + q * 0.29 * s, y - 0.14 * s, x + q * 0.34 * s, y - 0.27 * s, x + q * 0.26 * s, y - 0.18 * s, x + q * 0.17 * s, y - 0.13 * s]);
  }
  p.s('#9c8a62', [x - 0.12 * s, y - 0.15 * s, x + 0.12 * s, y - 0.15 * s, x + 0.12 * s, y - 0.02 * s, x + 0.065 * s, y + 0.07 * s, x + 0.055 * s, y + 0.2 * s, x - 0.055 * s, y + 0.2 * s, x - 0.065 * s, y + 0.07 * s, x - 0.12 * s, y - 0.02 * s]);
  p.s(BONE, [x - 0.1 * s, y - 0.14 * s, x + 0.09 * s, y - 0.14 * s, x + 0.085 * s, y - 0.03 * s, x + 0.04 * s, y + 0.06 * s, x + 0.03 * s, y + 0.18 * s, x - 0.05 * s, y + 0.18 * s, x - 0.055 * s, y + 0.06 * s, x - 0.1 * s, y - 0.03 * s]);
  for (const q of [-1, 1]) { p.s(DARK, [x + q * 0.035 * s, y - 0.06 * s, x + q * 0.095 * s, y - 0.09 * s, x + q * 0.095 * s, y - 0.02 * s, x + q * 0.05 * s, y - 0.01 * s]); p.o(DARK, x + q * 0.02 * s, y + 0.14 * s, 0.01 * s, 0.018 * s); }
}
/** A Saurian hut: mud brick under a great shaggy head of reeds, a tusk through its ridge. */
function hut(p: Pen, m: Marks, x: number, y: number, w: number, seed: number, tall = 0.3): void {
  const r = seeded(seed), h = tall;
  wall(p, x - w * 0.44, y - h - 0.04, x + w * 0.44, y, MUD, seed, false, 0.09);
  for (const s of [-1, 1]) p.l(css(WOODC_D, 0.9), 0.06, [x + s * w * 0.44, y, x + s * w * 0.44, y - h - 0.08]);
  const top = y - h - w * 0.62;
  p.s(css(REED, 0.46), [x - w * 0.66, y - h + 0.1, x - w * 0.44, y - h - w * 0.32, x, top - 0.08, x + w * 0.44, y - h - w * 0.32, x + w * 0.66, y - h + 0.1]);
  const rows = Math.max(4, Math.round(w / 0.14));
  for (let j = 0; j < rows; j++) for (let i = 0; i < 16; i++) {
    const k = j / (rows - 1), t = (i + 0.5) / 16 - 0.5, y0 = top + 0.03 + k * (y - h - top - 0.06), sp = w * (0.16 + k * 1.02);
    p.l(css(REED, (0.92 - t * 0.5) * (0.82 + r() * 0.4)), 0.042, [x + t * sp * 0.86, y0, x + t * sp * 1.14, y0 + 0.17 - Math.abs(t) * 0.06]);
  }
  p.s(BONE, [x - 0.05, top + 0.05, x - 0.02, top - 0.12, x + 0.09, top - 0.26, x + 0.06, top - 0.08, x + 0.05, top + 0.05]);
  p.s(DARK, [x - 0.1, y + 0.01, x - 0.1, y - 0.2, x, y - 0.3, x + 0.1, y - 0.2, x + 0.1, y + 0.01]);
  p.s('#d8772a', [x - 0.06, y + 0.01, x - 0.05, y - 0.1, x, y - 0.17, x + 0.05, y - 0.1, x + 0.06, y + 0.01]);
  m.windows.push([x, y - 0.08, 0.24]);
}
/** A standing stone, with a rune cut in it that shines. */
function menhir(p: Pen, m: Marks, x: number, y: number, w: number, h: number, seed: number, rune = '', c: RGB = STONE_COOL): void {
  const r = seeded(seed), lean = (r() - 0.5) * 0.08;
  p.p(css(c, 0.56), [x - w, y + 0.03, x - w * 0.86 + lean, y - h * 0.72, x - w * 0.3 + lean, y - h, x + w * 0.5 + lean, y - h * 0.95, x + w * 0.92 + lean, y - h * 0.62, x + w, y + 0.03]);
  p.p(css(c, 1.06), [x - w * 0.9, y + 0.02, x - w * 0.76 + lean, y - h * 0.7, x - w * 0.26 + lean, y - h * 0.97, x + w * 0.16 + lean, y - h * 0.92, x + w * 0.3, y + 0.02]);
  for (let i = 0; i < 5; i++) p.o('#7d9a4a', x - w * 0.6 + r() * w * 1.1, y - h * r() * 0.5, 0.026, 0.016);
  if (rune) {
    const ry = y - h * 0.58, q = w * 0.42;
    for (const [lw, col] of [[0.05, css(c, 0.4)], [0.028, rune]] as const) { p.l(col, lw, [x - q * 0.6 + lean, ry + h * 0.16, x - q * 0.6 + lean, ry - h * 0.16, x + q * 0.7 + lean, ry - h * 0.03, x - q * 0.6 + lean, ry + h * 0.04, x + q * 0.7 + lean, ry + h * 0.17]); }
    m.glows.push([x + lean, ry, h * 0.5, rune === '#ffb84a' ? '255,170,70' : '110,200,255']);
  }
}
/** A Dwarf building: a front of dressed stone with a flat gable, brass along its courses, a door that means it. */
function delve(p: Pen, m: Marks, x: number, y: number, w: number, h: number, seed: number, t: Banner | null, windows = 2, gab = 0.26, doorW = 0.24): void {
  const l = x - w / 2, e = x + w / 2;
  wall(p, l, y - h, e, y + 0.02, STONE_COOL, seed, false, 0.13);
  for (const s of [l + 0.05, e - 0.05]) wall(p, s - 0.08, y - h - 0.02, s + 0.08, y + 0.04, STONE, seed + 3, false, 0.15);
  p.b(css(STONE, 1.16), x, y - h * 0.04, w + 0.12, 0.07, 0.01);
  p.p(css(STONE, 0.6), [l - 0.12, y - h + 0.02, l - 0.06, y - h - 0.1, x - w * 0.2, y - h - gab - 0.06, x + w * 0.2, y - h - gab - 0.06, e + 0.06, y - h - 0.1, e + 0.12, y - h + 0.02]);
  p.p(css(SLATE_GREY, 1.1), [l - 0.08, y - h - 0.02, l - 0.03, y - h - 0.09, x - w * 0.19, y - h - gab, x + w * 0.19, y - h - gab, e + 0.03, y - h - 0.09, e + 0.08, y - h - 0.02]);
  p.p(css(SLATE_GREY, 0.8), [x + w * 0.02, y - h - 0.02, x + w * 0.02, y - h - gab, x + w * 0.19, y - h - gab, e + 0.03, y - h - 0.09, e + 0.08, y - h - 0.02]);
  for (let i = 1; i < 4; i++) p.l(css(SLATE_GREY, 0.66), 0.014, [l - 0.04 + i * 0.06 * w, y - h - 0.03 - (gab * i) / 4, e + 0.04 - i * 0.06 * w, y - h - 0.03 - (gab * i) / 4]);
  p.l(BRASS, 0.04, [l - 0.09, y - h, e + 0.09, y - h]);
  p.p(css(STONE, 1.14), [x - doorW * 0.86, y + 0.03, x - doorW * 0.86, y - h * 0.52, x - doorW * 0.44, y - h * 0.74, x + doorW * 0.44, y - h * 0.74, x + doorW * 0.86, y - h * 0.52, x + doorW * 0.86, y + 0.03]);
  p.p(DARK, [x - doorW * 0.6, y + 0.03, x - doorW * 0.6, y - h * 0.48, x - doorW * 0.32, y - h * 0.63, x + doorW * 0.32, y - h * 0.63, x + doorW * 0.6, y - h * 0.48, x + doorW * 0.6, y + 0.03]);
  for (const s of [-1, 1]) { p.p(s < 0 ? '#76808b' : '#646d78', [x + s * 0.012, y + 0.02, x + s * 0.012, y - h * 0.57, x + s * doorW * 0.28, y - h * 0.57, x + s * doorW * 0.5, y - h * 0.45, x + s * doorW * 0.5, y + 0.02]); }
  for (const q of [0.14, 0.36]) p.b(BRASS, x, y - h * q, doorW * 0.94, 0.034);
  for (let i = 0; i < windows; i++) for (const s of [-1, 1]) {
    const wx = x + s * (doorW * 0.95 + (i + 0.55) * ((w / 2 - doorW * 0.95 - 0.12) / windows)), wy = y - h * 0.5;
    p.b(css(STONE, 1.1), wx, wy, 0.15, 0.24, 0.02); p.b(DARK, wx, wy, 0.105, 0.19); p.b('#e8832a', wx, wy + 0.01, 0.08, 0.15); p.l(IRON_D, 0.014, [wx, wy - 0.09, wx, wy + 0.09]);
    m.windows.push([wx, wy, 0.2]);
  }
  if (t) hanging(p, x, y - h - gab * 0.5, 0.2, 0.26, t);
}
function bowl(p: Pen, m: Marks, x: number, y: number, s = 1): void {
  p.b(IRON_D, x, y - 0.1 * s, 0.07 * s, 0.22 * s, 0.02); p.b(IRON, x, y - 0.22 * s, 0.22 * s, 0.07 * s, 0.03);
  p.s('#f08a2e', [x - 0.09 * s, y - 0.25 * s, x - 0.05 * s, y - 0.42 * s, x, y - 0.35 * s, x + 0.04 * s, y - 0.48 * s, x + 0.09 * s, y - 0.25 * s]);
  p.o('#ffe07a', x, y - 0.29 * s, 0.036 * s, 0.055 * s); m.fires.push([x, y - 0.32 * s, 0.7 * s]);
}
function anvil(p: Pen, x: number, y: number, s = 1): void {
  p.b(css(WOODC_D), x, y - 0.06 * s, 0.17 * s, 0.13 * s, 0.02); p.p(IRON_D, [x - 0.07 * s, y - 0.12 * s, x + 0.07 * s, y - 0.12 * s, x + 0.045 * s, y - 0.18 * s, x - 0.045 * s, y - 0.18 * s]);
  p.p('#8b949e', [x - 0.12 * s, y - 0.25 * s, x + 0.1 * s, y - 0.25 * s, x + 0.2 * s, y - 0.225 * s, x + 0.09 * s, y - 0.18 * s, x - 0.1 * s, y - 0.18 * s]);
}
/** A sign on an iron arm, with whatever is painted on it. */
function sign(p: Pen, x: number, y: number, s: number, dev: (p: Pen, x: number, y: number) => void): void {
  p.l(IRON_D, 0.03, [x, y, x + 0.28 * s, y]); p.l(IRON_D, 0.018, [x, y + 0.12 * s, x + 0.12 * s, y]);
  p.b(css(WOODC_D, 0.7), x + 0.17 * s, y + 0.17 * s, 0.26 * s, 0.24 * s, 0.03); p.b(css(WOODC, 1.12), x + 0.165 * s, y + 0.165 * s, 0.22 * s, 0.2 * s, 0.03);
  dev(p, x + 0.165 * s, y + 0.165 * s);
}
function gear(p: Pen, x: number, y: number, r: number, c = BRASS): void {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; p.b(c, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.38, r * 0.34, 0.01, a); }
  p.o(c, x, y, r * 0.96); p.o('#8a6420', x, y, r * 0.62); p.o(c, x, y, r * 0.44); p.o(DARK, x, y, r * 0.17);
}
function pennon(p: Pen, x: number, y: number, h: number, t: Banner, flip = 1): void {
  p.l('#20140d', 0.046, [x, y, x, y - h]); p.l('#b98a58', 0.022, [x - 0.006, y, x - 0.006, y - h]); p.p('#c9d2dc', [x - 0.03, y - h, x, y - h - 0.12, x + 0.03, y - h]);
  p.p(t.main, [x, y - h + 0.02, x + flip * 0.3, y - h + 0.09, x, y - h + 0.17]); p.p(t.light, [x, y - h + 0.03, x + flip * 0.2, y - h + 0.08, x, y - h + 0.08]);
}
function tent(p: Pen, x: number, y: number, w: number, h: number, t: Banner): void {
  p.p(t.dark, [x - w / 2, y, x, y - h, x + w / 2, y]);
  for (let i = 0; i < 4; i++) p.p(i % 2 ? t.main : '#e6dcc4', [x - w / 2 + (i * w) / 4, y, x, y - h, x - w / 2 + ((i + 1) * w) / 4, y]);
  p.p(DARK, [x - w * 0.1, y, x, y - h * 0.5, x + w * 0.1, y]); p.o(GOLD, x, y - h - 0.02, 0.03);
}
function coins(p: Pen, x: number, y: number, w: number, h: number, seed: number): void {
  const r = seeded(seed);
  p.s('#8a5c12', [x - w / 2, y, x - w * 0.3, y - h * 0.7, x, y - h, x + w * 0.3, y - h * 0.7, x + w / 2, y]);
  for (let i = 0; i < w * h * 700; i++) { const a = r() * 2 - 1, k = r() * (1 - Math.abs(a) ** 1.4); p.o(['#f2c744', '#ffe48a', '#d49a24'][Math.floor(r() * 3)]!, x + a * w * 0.48, y - k * h * 0.95, 0.03, 0.018, r()); }
}

// ---------------------------------------------------------------- the Castle

/** The keep of the Castle's town, higher and prouder with every level of the hall. */
const castleHall: Painter = (p, m, t, lvl) => {
  const H = 1.12 + lvl * 0.2, blue = t.main;
  if (lvl > 1) for (const s of lvl > 2 ? [-1, 1] : [1]) {
    // Wings, and slim towers at the ends of them.
    wall(p, s > 0 ? 0.4 : -1.16, -0.98, s > 0 ? 1.16 : -0.4, 0, STONE, 110 + s, false);
    pitched(p, s > 0 ? 0.36 : -1.24, s > 0 ? 1.24 : -0.36, -0.98, 0.42, 0.2, hex(blue), 112 + s, false);
    for (const q of [0.62, 0.92]) slit(p, m, s * q, -0.58, 1);
    p.b(css(STONE, 1.14), s * 0.78, -0.3, 0.8, 0.045);
  }
  if (lvl > 2) for (const s of [-1, 1]) {
    const x = s * 1.24, top = -1.5 - (lvl > 3 ? 0.24 : 0);
    wall(p, x - 0.17, top, x + 0.17, 0.02, STONE_COOL, 120 + s, true); merlons(p, x - 0.2, x + 0.2, top, STONE_COOL, 0.08); spire(p, x, top - 0.08, 0.25, 0.56, blue, 122 + s);
    slit(p, m, x, top + 0.42, 0.9); slit(p, m, x, -0.7, 0.8); m.flags.push([x, top - 0.68, 0.7]);
  }
  wall(p, -0.46, -H, 0.46, 0.02, STONE, 101);
  for (const s of [-1, 1]) { wall(p, s * 0.46 - 0.09, -H - 0.06, s * 0.46 + 0.09, 0.03, STONE_COOL, 103 + s, true, 0.1); }
  merlons(p, -0.5, 0.5, -H, STONE, 0.1);
  spire(p, 0, -H - 0.06, 0.5, 0.62 + lvl * 0.06, blue, 105);
  m.flags.push([0, -H - 0.7 - lvl * 0.06, 1]);
  if (lvl > 3) for (const s of [-1, 1]) { spire(p, s * 0.46, -H - 0.06, 0.16, 0.42, blue, 107 + s); p.l(GOLD, 0.03, [-0.5, -H + 0.05, 0.5, -H + 0.05]); }
  for (const x of [-0.22, 0.22]) { slit(p, m, x, -H + 0.36, 1.1); slit(p, m, x, -H + 0.78, 0.9); }
  hanging(p, 0, -H + 0.16, 0.24, 0.52, t);
  // The great door at the head of its steps.
  door(p, 0, -0.1, 0.3, 0.42, STONE);
  for (let i = 0; i < 3; i++) p.b(css(STONE, 1.16 - i * 0.08), 0, -0.07 + i * 0.05, 0.5 + i * 0.14, 0.052, 0.01);
  for (const s of [-1, 1]) { p.l(IRON_D, 0.026, [s * 0.3, -0.3, s * 0.3, -0.44]); p.o('#ff9a2e', s * 0.3, -0.48, 0.03, 0.05); m.fires.push([s * 0.3, -0.48, 0.5]); }
  yard(p, -0.72, 0.08, 6); yard(p, 0.74, 0.08, 9); tufts(p, 101, 1.3, GRASS, 14);
};

const CASTLE: Readonly<Record<number, Painter>> = {
  [TB.hall]: castleHall,
  [TB.barracks]: (p, m, t) => {
    chimney(p, m, 0.62, -1.18, -0.6, 0.15, STONE_DARK, 4, 0.5);
    wall(p, -0.92, -0.34, 0.92, 0.02, STONE_COOL, 201); framed(p, -0.92, -0.66, 0.92, -0.32, 202);
    pitched(p, -1.04, 1.04, -0.64, 0.52, 0.24, SLATE_BROWN, 203, false);
    gable(p, 0, -0.62, 0.34, 0.5, PLASTER, SLATE_BROWN, 204); pane(p, m, 0, -0.74, 0.9);
    door(p, 0, 0, 0.26, 0.38);
    for (const x of [-0.7, -0.4, 0.4, 0.7]) shield(p, x, -0.2, 1.05, t);
    for (const x of [-0.6, 0.6]) pane(p, m, x, -0.49, 0.8);
    // A rack of blades, and a post to hack at.
    p.l(WOOD_D, 0.04, [0.98, 0.06, 0.98, -0.3]); p.l(WOOD_D, 0.04, [1.3, 0.06, 1.3, -0.3]); p.l(WOOD, 0.036, [0.94, -0.26, 1.34, -0.26]);
    for (const x of [1.04, 1.13, 1.22]) { p.l('#d5dde6', 0.028, [x, 0.02, x + 0.02, -0.38]); p.l(GOLD, 0.03, [x - 0.03, -0.3, x + 0.06, -0.3]); }
    p.l(WOOD_D, 0.07, [-1.2, 0.08, -1.2, -0.42]); p.l(WOOD_D, 0.05, [-1.36, -0.28, -1.04, -0.28]); p.o(css(THATCH, 0.9), -1.2, -0.48, 0.09); shield(p, -1.06, -0.26, 0.8, t);
    m.flags.push([0, -1.12, 0.6]); tufts(p, 21, 1.2, GRASS, 12);
  },
  [TB.range]: (p, m, t) => {
    framed(p, -1.0, -0.5, -0.16, 0.02, 212); pitched(p, -1.12, -0.04, -0.48, 0.46, 0.22, THATCH, 213, true);
    door(p, -0.76, 0, 0.2, 0.32, WOODC); pane(p, m, -0.4, -0.28, 0.9);
    sign(p, -0.12, -0.44, 1, (q, x, y) => { q.r('#5a3a20', 0.03, x - 0.03, y, 0.085, -1.3, 1.3); q.l('#efe4c8', 0.012, [x - 0.01, y - 0.08, x - 0.01, y + 0.08]); });
    // An open gallery to loose from, and three butts down the green.
    for (const x of [0.02, 0.46, 0.9, 1.3]) p.l(WOOD_D, 0.05, [x, -0.08, x, -0.62]);
    pitched(p, -0.04, 1.4, -0.58, 0.24, 0.12, THATCH, 216, true);
    butt(p, 0.26, 0.0, 1.05); butt(p, 0.7, 0.04, 1.15); butt(p, 1.14, 0.0, 1.05);
    barrel(p, -1.18, 0.05); for (const q of [-1.22, -1.17, -1.12]) p.l('#e9e4d8', 0.02, [q, -0.14, q + 0.02, -0.34]);
    m.flags.push([-0.58, -0.96, 0.55]); hanging(p, 0.02, -0.5, 0.13, 0.26, t); tufts(p, 22, 1.3, GRASS, 14);
  },
  [TB.pikeyard]: (p, m, t) => {
    wall(p, -0.76, -0.62, 0.3, 0.02, STONE, 221); merlons(p, -0.8, 0.34, -0.62, STONE, 0.09); pitched(p, -0.7, 0.24, -0.7, 0.36, 0.26, hex(t.main), 222, false);
    door(p, -0.24, 0, 0.28, 0.4); slit(p, m, -0.56, -0.34); slit(p, m, 0.1, -0.34); hanging(p, -0.24, -0.6, 0.15, 0.2, t);
    // Pikes in ranks behind a rail.
    for (let i = 0; i < 9; i++) { const x = 0.42 + i * 0.1; p.l(WOOD_D, 0.034, [x, 0.02, x + 0.03, -1.1 - (i % 3) * 0.05]); p.l('#a5764a', 0.018, [x, 0.02, x + 0.03, -1.1 - (i % 3) * 0.05]); p.p('#dfe6ee', [x + 0.0, -1.1 - (i % 3) * 0.05, x + 0.034, -1.26 - (i % 3) * 0.05, x + 0.066, -1.1 - (i % 3) * 0.05]); }
    fence(p, 0.36, 1.34, 0.05, 0.34); fence(p, -1.34, -0.8, 0.05, 0.3); pennon(p, -1.06, 0.03, 0.86, t); m.flags.push([-0.23, -1.06, 0.6]); tufts(p, 23, 1.3, GRASS, 12);
  },
  [TB.stable]: (p, m) => {
    planks(p, -1.08, -0.52, 1.08, 0.02, 231); for (const x of [-1.08, -0.38, 0.32, 1.06]) p.b(css(WOODC_D, 0.8), x, -0.27, 0.08, 0.58, 0.01);
    pitched(p, -1.22, 1.22, -0.5, 0.6, 0.3, THATCH, 233, true);
    gable(p, -0.03, -0.52, 0.32, 0.46, WOODC, THATCH, 234); p.s(DARK, [-0.14, -0.56, -0.14, -0.7, -0.03, -0.78, 0.08, -0.7, 0.08, -0.56]); p.l(css(THATCH, 1.1), 0.06, [-0.12, -0.58, 0.06, -0.57]);
    // Three stalls, a horse looking out of two of them.
    for (const [x, coat] of [[-0.72, '#8a5a3a'], [-0.03, ''], [0.7, '#d9d4c8']] as const) {
      p.s(DARK, [x - 0.24, 0.02, x - 0.24, -0.3, x, -0.46, x + 0.24, -0.3, x + 0.24, 0.02]);
      if (coat) { p.s(coat, [x - 0.08, 0.0, x - 0.1, -0.26, x + 0.02, -0.38, x + 0.18, -0.24, x + 0.2, -0.14, x + 0.1, -0.15, x + 0.06, 0.0]); p.o(DARK, x + 0.06, -0.27, 0.014); p.l('#3a2416', 0.04, [x - 0.08, -0.08, x - 0.09, -0.24, x, -0.37]); }
      planks(p, x - 0.23, -0.14, x + 0.23, 0.03, 236); p.l(css(WOODC, 1.2), 0.03, [x - 0.24, -0.15, x + 0.24, -0.15]);
    }
    m.windows.push([-0.03, -0.18, 0.3]); fence(p, 1.12, 1.44, 0.07); yard(p, -1.28, 0.07, 14); barrel(p, 1.2, 0.1, 0.9); m.smoke.push([1.4, -0.9, 0.01]); tufts(p, 24, 1.3, GRASS, 12);
  },
  [TB.workshop]: (p, m) => {
    chimney(p, m, -0.9, -1.06, -0.4, 0.16, STONE_DARK, 7, 0.7);
    framed(p, -1.16, -0.6, -0.3, 0.02, 241); pitched(p, -1.26, -0.2, -0.58, 0.42, 0.2, SLATE_RED, 242, false); door(p, -0.94, 0, 0.2, 0.32, WOODC); pane(p, m, -0.54, -0.3);
    // A yard with a hoist, wheels, an arm being shaped on the trestles.
    p.l(WOOD_D, 0.08, [0.0, 0.05, 0.36, -1.16]); p.l(WOOD_D, 0.08, [0.74, 0.05, 0.4, -1.16]); p.l(WOOD, 0.036, [0.02, -0.02, 0.36, -1.12]); p.l(WOOD_D, 0.05, [0.14, -0.4, 0.62, -0.4]); p.o(IRON_D, 0.38, -1.1, 0.075); p.l('#c9a870', 0.022, [0.38, -1.06, 0.38, -0.62]);
    p.l(css(WOODC, 1.15), 0.1, [0.02, -0.5, 0.78, -0.64]); p.o('#8b8478', 0.8, -0.68, 0.1); p.o('#b8b0a2', 0.78, -0.7, 0.06);
    for (const [x, y, r] of [[1.06, -0.16, 0.22], [1.3, -0.1, 0.17]] as const) { p.r(WOOD_D, 0.07, x, y, r); p.r(css(WOODC, 1.1), 0.03, x, y, r); for (let i = 0; i < 4; i++) { const a = i * 0.785; p.l(WOOD, 0.03, [x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r]); } p.o(IRON_D, x, y, 0.045); }
    for (const [x, y] of [[0.24, 0.02], [0.4, 0.05], [0.32, -0.08]] as const) { p.o('#6f685e', x, y, 0.09, 0.08); p.o('#a59c8e', x - 0.02, y - 0.02, 0.055, 0.045); }
    logs(p, -0.12, 0.08, 3, 0.9); tufts(p, 25, 1.3, GRASS, 10);
  },
  [TB.lair]: (p, m) => {
    crag(p, [[-0.7, -0.3, 0.7, 0.9], [0.66, -0.3, 0.76, 1.1], [0.0, -0.5, 0.9, 1.3], [-1.0, 0, 0.66, 0.8], [1.02, 0, 0.7, 0.9], [-0.6, 0, 0.5, 0.6], [0.66, 0, 0.5, 0.5]], [126, 116, 122], 18);
    p.s('#0f0a09', [-0.46, 0.03, -0.5, -0.4, -0.28, -0.74, 0.04, -0.82, 0.36, -0.6, 0.44, 0.03]); p.s('#54200f', [-0.32, 0.03, -0.34, -0.28, -0.14, -0.5, 0.06, -0.52, 0.26, -0.34, 0.28, 0.03]); p.s('#c2541a', [-0.2, 0.03, -0.18, -0.16, 0, -0.28, 0.16, -0.18, 0.18, 0.03]);
    coins(p, 0.02, 0.06, 0.76, 0.2, 5); for (const [x, y] of [[-0.62, 0.1], [0.7, 0.12]] as const) p.l(BONE, 0.034, [x - 0.1, y, x + 0.1, y - 0.04]);
    m.fires.push([0, -0.18, 1.7]); m.smoke.push([0.1, -0.92, 0.9]); tufts(p, 26, 1.2, GRASS, 8);
  },
  [TB.tavern]: (p, m) => {
    chimney(p, m, 0.5, -1.4, -0.8, 0.15, STONE_DARK, 9, 0.7);
    wall(p, -0.66, -0.4, 0.66, 0.02, STONE_COOL, 281); framed(p, -0.74, -0.8, 0.74, -0.38, 282); p.b(css(WOODC_D, 0.8), 0, -0.38, 1.56, 0.06);
    pitched(p, -0.88, 0.88, -0.78, 0.5, 0.26, SLATE_RED, 283, false); gable(p, -0.3, -0.76, 0.28, 0.42, PLASTER, SLATE_RED, 284); pane(p, m, -0.3, -0.86, 0.8);
    door(p, 0.18, 0, 0.26, 0.36, WOODC, true); m.windows.push([0.18, -0.16, 0.4]);
    for (const x of [-0.46, -0.2, 0.5]) pane(p, m, x, -0.2, 0.95); for (const x of [-0.5, 0.06, 0.44]) pane(p, m, x, -0.58, 0.85);
    sign(p, 0.68, -0.66, 1.1, (q, x, y) => { q.b('#d9a24a', x - 0.01, y + 0.01, 0.1, 0.12, 0.02); q.o('#fff6e0', x - 0.01, y - 0.05, 0.065, 0.034); q.r('#d9a24a', 0.024, x + 0.055, y + 0.01, 0.035); });
    barrel(p, -0.86, 0.07, 1.1); barrel(p, -0.7, 0.1, 1); p.b(css(WOODC, 0.95), 0.92, -0.06, 0.4, 0.05); for (const x of [0.78, 1.06]) p.l(WOOD_D, 0.04, [x, 0.08, x, -0.05]); p.b('#d9a24a', 0.86, -0.12, 0.05, 0.07); p.b('#d9a24a', 1.0, -0.12, 0.05, 0.07); tufts(p, 28, 1.0, GRASS, 8);
  },
  [TB.smithy]: (p, m, _t, lvl) => {
    chimney(p, m, -0.44, -1.26 - lvl * 0.06, -0.4, 0.26, STONE_DARK, 11, 0.9);
    wall(p, -0.8, -0.58, 0.02, 0.02, STONE_DARK, 291); pitched(p, -0.92, 0.12, -0.56, 0.38, 0.18, SLATE_GREY, 292, false);
    p.s(DARK, [-0.66, 0.0, -0.66, -0.3, -0.42, -0.44, -0.18, -0.3, -0.18, 0.0]); p.s('#e06a1e', [-0.58, 0.0, -0.56, -0.18, -0.42, -0.3, -0.28, -0.18, -0.26, 0.0]); p.s('#ffd060', [-0.5, 0.0, -0.48, -0.1, -0.42, -0.18, -0.36, -0.1, -0.34, 0.0]); m.fires.push([-0.42, -0.12, 1.2]);
    for (const x of [0.1, 0.86]) p.l(WOOD_D, 0.06, [x, 0.05, x, -0.6]); pitched(p, -0.02, 1.0, -0.56, 0.3, 0.12, SLATE_BROWN, 294, false);
    anvil(p, 0.34, 0.06, 1.3); barrel(p, 0.96, 0.1, 1.05);
    p.l(WOOD, 0.034, [0.12, -0.46, 0.84, -0.46]); for (let i = 0; i < 2 + lvl; i++) { const x = 0.24 + i * 0.14; p.l('#d5dde6', 0.03, [x, -0.44, x, -0.2]); p.l(GOLD, 0.026, [x - 0.04, -0.4, x + 0.04, -0.4]); }
    if (lvl > 1) { p.o('#8b949e', 0.68, -0.02, 0.1, 0.12); p.o('#c9d2dc', 0.66, -0.05, 0.05, 0.06); } if (lvl > 2) { p.l(GOLD, 0.03, [-0.92, -0.55, 0.12, -0.55]); }
    tufts(p, 29, 1.0, GRASS, 8);
  },
  [TB.tower]: (p, m, _t, lvl) => {
    const H = lvl > 1 ? 1.9 : 1.42;
    if (lvl > 1) { wall(p, 0.24, -1.0, 0.56, 0.02, STONE, 301, true); merlons(p, 0.21, 0.59, -1.0, STONE, 0.07); spire(p, 0.4, -1.06, 0.24, 0.46, '#6a4fb0', 302); slit(p, m, 0.4, -0.66, 0.8); }
    wall(p, -0.34, -H, 0.34, 0.03, STONE_COOL, 303, true, 0.1); wall(p, -0.42, -0.3, 0.42, 0.04, STONE, 304, true, 0.1); wall(p, -0.42, -H - 0.24, 0.42, -H, STONE, 305, true, 0.09); merlons(p, -0.46, 0.46, -H - 0.24, STONE, 0.07);
    spire(p, 0, -H - 0.3, 0.48, 0.78, '#5a43a4', 306);
    for (const [x, y] of [[0, -H - 0.1], [-0.16, -H + 0.42], [0.12, -H + 0.8], [-0.1, -0.52]] as const) { lancet(p, x, y, 1); p.b('#63c8f0', x, y + 0.02, 0.04, 0.08); m.glows.push([x, y, 0.3, '110,200,255']); }
    // A light that never goes out.
    p.o('#2f94bd', 0, -H - 1.16, 0.09); p.o('#c6f6ff', -0.02, -H - 1.18, 0.05); m.glows.push([0, -H - 1.16, 0.7, '110,200,255']);
    door(p, 0, 0.02, 0.24, 0.36); for (const s of [-1, 1]) menhir(p, m, s * 0.62, 0.1, 0.07, 0.3, 308 + s, '#8fe0ff'); tufts(p, 30, 0.8, GRASS, 8);
  },
  [TB.market]: (p, m, t) => {
    // A cross on steps, stalls about it.
    stall(p, -0.78, -0.12, 0.66, '#c0453a', '#f0e6cf', 311); stall(p, 0.8, -0.14, 0.66, '#3f8a5a', '#f0e6cf', 312);
    for (let i = 0; i < 3; i++) p.b(css(STONE, 0.96 + i * 0.08), 0, 0.04 - i * 0.07, 0.62 - i * 0.14, 0.075, 0.01); p.b(css(STONE, 1.04), 0, -0.5, 0.1, 0.8, 0.02); p.b(css(STONE, 1.2), 0, -0.92, 0.22, 0.08, 0.01); p.p(GOLD, [-0.05, -0.96, 0, -1.1, 0.05, -0.96]);
    stall(p, 0.22, 0.14, 0.72, t.main, '#f0e6cf', 313); crate(p, -0.56, 0.16, 1); crate(p, -0.74, 0.18, 0.8); barrel(p, -0.36, 0.19, 0.9); barrel(p, 0.82, 0.17, 1); m.windows.push([0.22, -0.16, 0.3]); m.flags.push([0, -1.08, 0.4]); tufts(p, 31, 1.1, GRASS, 6);
  },
  [TB.store]: (p, m) => {
    wall(p, -0.76, -0.16, 0.76, 0.02, STONE_COOL, 321); planks(p, -0.76, -0.62, 0.76, -0.14, 322); pitched(p, -0.88, 0.88, -0.6, 0.54, 0.22, SLATE_GREY, 323, false); gable(p, 0, -0.6, 0.36, 0.5, WOODC, SLATE_GREY, 324);
    p.b(DARK, 0, -0.76, 0.18, 0.2); p.l(WOOD_D, 0.05, [0, -1.12, 0.0, -0.98]); p.l('#c9a870', 0.02, [0.0, -0.98, 0.0, -0.66]); crate(p, 0, -0.5, 0.7);
    p.b(DARK, 0, -0.2, 0.46, 0.42); for (const s of [-1, 1]) { p.b(css(WOODC, 0.9), s * 0.34, -0.2, 0.2, 0.42, 0.01); p.l(css(WOODC, 0.6), 0.03, [s * 0.26, -0.02, s * 0.42, -0.38]); } crate(p, -0.08, 0.0, 0.9); crate(p, 0.12, 0.02, 0.8);
    logs(p, 1.0, 0.08, 3, 1.1); for (let j = 0; j < 2; j++) for (let i = 0; i < 3 - j; i++) p.p(i % 2 ? '#9aa4ae' : '#b8c2cc', [-1.12 + i * 0.13 + j * 0.06, 0.08 - j * 0.07, -1.1 + i * 0.13 + j * 0.06, 0.01 - j * 0.07, -1.02 + i * 0.13 + j * 0.06, 0.01 - j * 0.07, -1.0 + i * 0.13 + j * 0.06, 0.08 - j * 0.07]); m.windows.push([0, -0.2, 0.3]); tufts(p, 32, 1.1, GRASS, 8);
  },
  [TB.academy]: (p, m, t) => {
    // A long hall of books, and beside it a round tower with a dome that opens on the sky.
    wall(p, -0.92, -0.62, 0.36, 0.02, STONE_COOL, 821); p.b(css(STONE, 1.16), -0.28, -0.62, 1.34, 0.05); pitched(p, -1.02, 0.46, -0.64, 0.42, 0.24, SLATE_ACADEMY, 822, false);
    for (const x of [-0.74, -0.46, 0.02]) { lancet(p, x, -0.2, 1.35); m.windows.push([x, -0.26, 0.24]); }
    door(p, -0.22, 0.02, 0.22, 0.38, STONE, true); hanging(p, -0.6, -0.68, 0.13, 0.24, t);
    wall(p, 0.4, -1.02, 0.98, 0.03, STONE, 823, true, 0.1); wall(p, 0.34, -0.26, 1.04, 0.04, STONE_COOL, 824, true, 0.1); p.b(css(STONE, 1.2), 0.69, -1.04, 0.72, 0.07, 0.01);
    lancet(p, 0.69, -0.56, 1.3); m.windows.push([0.69, -0.6, 0.26]);
    p.s('#2c5a55', [0.36, -1.06, 0.4, -1.34, 0.56, -1.54, 0.69, -1.58, 0.84, -1.54, 0.98, -1.34, 1.02, -1.06]); p.s('#5fa394', [0.39, -1.08, 0.43, -1.34, 0.57, -1.51, 0.66, -1.55, 0.6, -1.3, 0.58, -1.08]); p.s('#8cc9b4', [0.42, -1.12, 0.46, -1.33, 0.55, -1.45, 0.52, -1.28, 0.5, -1.12]);
    p.p(DARK, [0.72, -1.08, 0.74, -1.5, 0.84, -1.46, 0.88, -1.08]); p.l('#a4762c', 0.1, [0.74, -1.22, 1.14, -1.62]); p.l('#f0c766', 0.045, [0.73, -1.25, 1.12, -1.64]); p.o('#6a4a1c', 1.15, -1.63, 0.065); p.o('#bfeaff', 1.16, -1.64, 0.04); m.glows.push([0.8, -1.26, 0.5, '255,226,150'], [1.16, -1.64, 0.3, '170,220,255']);
    p.b(css(WOODC_D), -0.92, 0.1, 0.3, 0.05); for (let i = 0; i < 4; i++) p.b(['#9a3b32', '#3b6a9a', '#c79a3a', '#4f8a4a'][i]!, -1.0 + i * 0.055, 0.04, 0.045, 0.1); tufts(p, 82, 1.1, GRASS, 8);
  },
  [TB.chapel]: (p, m) => {
    wall(p, -0.82, -0.62, 0.24, 0.02, MARBLE, 331); pitched(p, -0.92, 0.3, -0.6, 0.5, 0.1, SLATE_DEEP, 332, false); for (const x of [-0.64, -0.38]) { lancet(p, x, -0.3, 1.5); p.b('#7ad0a0', x, -0.3, 0.05, 0.1); m.windows.push([x, -0.3, 0.26]); }
    for (const x of [-0.8, -0.5, -0.22]) wall(p, x - 0.04, -0.5, x + 0.04, 0.03, STONE, 333, false, 0.1);
    wall(p, 0.02, -1.22, 0.56, 0.03, MARBLE, 334); p.b(css(MARBLE, 1.1), 0.29, -0.78, 0.6, 0.05); p.b(css(MARBLE, 1.1), 0.29, -1.22, 0.62, 0.06); spire(p, 0.29, -1.24, 0.36, 0.86, '#4a5f86', 335);
    p.s(DARK, [0.18, -0.86, 0.18, -1.04, 0.29, -1.14, 0.4, -1.04, 0.4, -0.86]); p.s(BRASS, [0.22, -0.88, 0.25, -1.0, 0.29, -1.03, 0.33, -1.0, 0.36, -0.88]);
    p.o(css(STONE, 1.2), 0.29, -0.58, 0.14); p.o('#3b5fae', 0.29, -0.58, 0.11); for (let i = 0; i < 6; i++) { const a = i * 1.047; p.o(i % 2 ? '#e8a33a' : '#d0564a', 0.29 + Math.cos(a) * 0.065, -0.58 + Math.sin(a) * 0.065, 0.026); } p.o('#fff0b0', 0.29, -0.58, 0.026); m.windows.push([0.29, -0.58, 0.4]);
    door(p, 0.29, 0.02, 0.24, 0.32, MARBLE, true); p.l(GOLD, 0.03, [0.29, -2.14, 0.29, -2.34]); p.l(GOLD, 0.03, [0.22, -2.27, 0.36, -2.27]); yard(p, 0.78, 0.06, 6); tufts(p, 33, 1.0, GRASS, 12);
  },
  [TB.drill]: (p, m, t) => {
    framed(p, -0.42, -0.5, 0.42, -0.02, 341); pitched(p, -0.54, 0.54, -0.48, 0.42, 0.2, hex(t.main), 342, false); door(p, 0, -0.04, 0.22, 0.32, WOODC); pane(p, m, -0.27, -0.28, 0.8); pane(p, m, 0.27, -0.28, 0.8);
    p.o('#b8955c', 0, 0.08, 1.16, 0.18); p.o('#cfae74', -0.05, 0.075, 1.0, 0.13);
    for (const [x, s] of [[-0.8, 1.05], [0.78, 1.05], [-0.36, 0.9]] as const) { p.l(WOOD_D, 0.05 * s, [x, 0.12, x, -0.32 * s]); p.l(WOOD_D, 0.045 * s, [x - 0.17 * s, -0.16 * s, x + 0.17 * s, -0.16 * s]); p.b(css(THATCH, 0.95), x, -0.12 * s, 0.18 * s, 0.24 * s, 0.05); p.o(css(THATCH, 1.1), x, -0.34 * s, 0.085 * s); shield(p, x + 0.12 * s, -0.14 * s, 0.8 * s, t); }
    fence(p, -1.22, -0.98, 0.04, 0.24); fence(p, 0.98, 1.22, 0.04, 0.24); pennon(p, -1.12, 0.06, 1.0, t); pennon(p, 1.12, 0.06, 1.0, t, -1); tufts(p, 34, 1.2, GRASS, 8);
  },
  [TB.muster]: (p, m, t) => {
    tent(p, -0.72, -0.04, 0.72, 0.68, t); tent(p, 0.7, -0.06, 0.74, 0.72, t); tent(p, 0, 0.02, 0.94, 0.98, t); m.flags.push([0, -0.98, 0.7], [-0.72, -0.74, 0.45], [0.7, -0.8, 0.45]); campfire(p, m, 0.52, 0.14, 0.8);
    for (const x of [-0.42, -0.36, -0.3]) p.l('#a5764a', 0.026, [x - 0.08, 0.14, x + 0.04, -0.42]); shield(p, -0.36, 0.08, 1, t); crate(p, -0.96, 0.14, 0.9); barrel(p, 1.04, 0.12, 1); tufts(p, 35, 1.2, GRASS, 12);
  },
  [TB.mint]: (p, m, t) => {
    wall(p, -0.7, -0.66, 0.7, 0.02, STONE, 361); p.b(css(STONE, 1.16), 0, 0.0, 1.54, 0.08, 0.01); for (const x of [-0.56, -0.28, 0.28, 0.56]) { p.b(css(MARBLE, 0.76), x + 0.012, -0.33, 0.12, 0.62); p.b(css(MARBLE, 1.05), x - 0.01, -0.33, 0.085, 0.62); p.b(css(MARBLE, 1.12), x, -0.63, 0.16, 0.05); }
    p.b(css(MARBLE, 1.0), 0, -0.7, 1.56, 0.09, 0.01); p.p(css(STONE, 0.66), [-0.8, -0.74, 0, -1.12, 0.8, -0.74]); p.p(css(MARBLE, 1.04), [-0.7, -0.76, 0, -1.07, 0.7, -0.76]); p.o('#a8761c', 0, -0.87, 0.13); p.o(GOLD, 0, -0.87, 0.11); p.o('#a8761c', 0, -0.87, 0.05);
    door(p, 0, 0, 0.26, 0.42, MARBLE); p.l(IRON_D, 0.03, [-0.1, -0.24, 0.1, -0.24]); coins(p, 0.92, 0.08, 0.34, 0.2, 7); p.b(css(WOODC_D), -0.94, 0.02, 0.3, 0.16, 0.02); coins(p, -0.94, -0.04, 0.26, 0.12, 8); pitched(p, -0.3, 0.3, -1.06, 0.16, 0.08, hex(t.main), 362, false); m.flags.push([0, -1.2, 0.5]); m.glows.push([0, -0.87, 0.3, '255,214,120']); tufts(p, 36, 1.0, GRASS, 8);
  },
  [TB.order]: (p, m, t) => {
    wall(p, -0.72, -0.86, 0.72, 0.02, STONE, 371); merlons(p, -0.76, 0.76, -0.86, STONE, 0.09); gable(p, 0, -0.84, 0.5, 0.62, MARBLE, hex(t.main), 372, false); for (const s of [-1, 1]) { wall(p, s * 0.78 - 0.15, -1.12, s * 0.78 + 0.15, 0.03, STONE_COOL, 374 + s, true); merlons(p, s * 0.78 - 0.18, s * 0.78 + 0.18, -1.12, STONE_COOL, 0.08); spire(p, s * 0.78, -1.18, 0.22, 0.44, t.main, 376 + s); slit(p, m, s * 0.78, -0.78, 0.8); m.flags.push([s * 0.78, -1.62, 0.55]); }
    // Lances crossed over the door, under a gilt helm.
    for (const s of [-1, 1]) { p.l(WOOD_D, 0.05, [s * -0.46, -0.44, s * 0.4, -1.06]); p.l('#f0e6cf', 0.03, [s * -0.46, -0.44, s * 0.4, -1.06]); p.p('#dfe6ee', [s * 0.38, -1.02, s * 0.5, -1.14, s * 0.42, -1.08]); } shield(p, 0, -0.78, 1.7, t); door(p, 0, 0, 0.3, 0.4); for (const x of [-0.46, 0.46]) hanging(p, x, -0.6, 0.17, 0.42, t); tufts(p, 37, 1.1, GRASS, 8);
  },
  [TB.guild]: (p, m, t) => {
    wall(p, -0.76, -0.3, 0.76, 0.02, STONE_COOL, 381); framed(p, -0.76, -0.72, 0.76, -0.28, 382); pitched(p, -0.9, 0.9, -0.7, 0.4, 0.26, [84, 110, 70], 383, false); gable(p, 0, -0.68, 0.44, 0.62, PLASTER, [84, 110, 70], 384, false);
    p.r('#5a3a20', 0.055, -0.1, -0.86, 0.26, -1.2, 1.2); p.l('#efe4c8', 0.016, [-0.01, -1.1, -0.01, -0.62]); p.l('#8a5a34', 0.03, [-0.14, -0.86, 0.26, -0.86]); p.p('#dfe6ee', [0.24, -0.9, 0.34, -0.86, 0.24, -0.82]); door(p, 0, 0, 0.26, 0.38, WOODC); for (const x of [-0.5, 0.5]) { pane(p, m, x, -0.5, 1); hanging(p, x * 0.62, -0.3, 0.12, 0.22, t); } butt(p, -1.02, 0.08, 1.05); butt(p, 1.04, 0.08, 1.05); m.flags.push([0, -1.4, 0.55]); tufts(p, 38, 1.2, GRASS, 10);
  },
};

// ---------------------------------------------------------------- the Saurians

const SAURIAN: Readonly<Record<number, Painter>> = {
  [TB.hall]: (p, m, t, lvl) => {
    // A stepped mound, one more step to it with every level, and the sun stone at its head.
    const steps = 2 + lvl, W = 0.62 + lvl * 0.18; let y = 0.02;
    frond(p, -W - 0.32, 0.0, 1.5, 1); frond(p, W + 0.32, -0.02, 1.4, 2);
    for (let i = 0; i < steps; i++) { const w = W * (1 - i / (steps + 1.4)) + 0.2, h = 0.34 - i * 0.022; wall(p, -w, y - h, w, y, BLOCK, 400 + i, false, 0.115); p.b(css(BLOCK, 1.22), 0, y - h, w * 2 + 0.08, 0.05); y -= h; }
    p.b(css(BLOCK, 0.6), 0, y / 2 + 0.02, 0.36, -y); const n = Math.round(-y / 0.085); for (let i = 0; i < n; i++) p.b(css(BLOCK, 1.14 - (i % 2) * 0.05), 0, y + 0.05 + i * 0.085, 0.32, 0.052);
    const r = seeded(41); for (let i = 0; i < 90; i++) { const s = r() < 0.5 ? -1 : 1, k = r(); p.o(['#355f2f', '#527f3a', '#86ab4a'][Math.floor(r() * 3)]!, s * (0.24 + k * (W - 0.1)), y * (1 - k) * 0.94 + r() * 0.1, 0.028, 0.02); }
    for (const s of [-1, 1]) { hanging(p, s * 0.32, y + 0.36, 0.17, 0.44, t); bowl(p, m, s * (0.3 + 0.04 * lvl), y + 0.02, 0.85); if (lvl > 2) skull(p, s * (W * 0.86), -0.42, 0.9); if (lvl > 3) { p.s(BONE, [s * (W + 0.06), 0.05, s * (W + 0.1), -0.7, s * (W - 0.1), -1.2, s * (W - 0.04), -0.7, s * (W - 0.06), 0.05]); } }
    p.p(css(BLOCK, 0.6), [-0.27, y, -0.28, y - 0.66, -0.12, y - 1.0, 0.14, y - 1.0, 0.3, y - 0.66, 0.28, y]); p.p(css(BLOCK, 1.08), [-0.25, y, -0.26, y - 0.64, -0.11, y - 0.96, 0.1, y - 0.96, 0.16, y - 0.64, 0.14, y]);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, L = i % 2 ? 0.27 : 0.34; p.p(i % 2 ? '#d99a2c' : GOLD, [-0.03 + Math.cos(a - 0.16) * 0.18, y - 0.54 + Math.sin(a - 0.16) * 0.18, -0.03 + Math.cos(a) * L, y - 0.54 + Math.sin(a) * L, -0.03 + Math.cos(a + 0.16) * 0.18, y - 0.54 + Math.sin(a + 0.16) * 0.18]); }
    p.o('#b87a1e', -0.03, y - 0.54, 0.19); p.o(GOLD, -0.03, y - 0.54, 0.155); p.o('#fff3c4', -0.05, y - 0.56, 0.08); m.glows.push([-0.03, y - 0.54, 1.2, '255,214,120']); tufts(p, 40, W + 0.3, GRASS, 16);
  },
  [TB.barracks]: (p, m, t) => { frond(p, -1.18, 0.0, 1.3, 3); hut(p, m, -0.5, -0.02, 0.86, 411, 0.34); hut(p, m, 0.52, 0.0, 0.7, 412, 0.3); fence(p, -1.24, -0.86, 0.1, 0.34); fence(p, 0.94, 1.36, 0.1, 0.34); for (const [x, y] of [[0.02, 0.1], [0.14, 0.13]] as const) p.l(BONE, 0.034, [x - 0.08, y, x + 0.08, y - 0.03]); pennon(p, 1.14, 0.06, 1.0, t); frond(p, 1.3, 0.12, 0.8, 5); tufts(p, 41, 1.2, GRASS, 14); },
  [TB.range]: (p, m) => { frond(p, 1.08, -0.1, 1.4, 6); frond(p, -1.1, -0.08, 1.2, 7); hut(p, m, 0.62, -0.1, 0.64, 421, 0.26); pool(p, -0.42, -0.02, 0.62, 0.17, ['#2f5a1e', '#6aa32c', '#d6f07a'], 422); pool(p, 0.5, 0.12, 0.42, 0.11, ['#2f5a1e', '#6aa32c', '#d6f07a'], 423); for (const [x, y] of [[-0.6, -0.04], [-0.3, 0.02], [0.56, 0.12]] as const) { p.o('#c6ec6a', x, y - 0.03, 0.045, 0.04); p.o('#efffbe', x - 0.012, y - 0.045, 0.016); } m.glows.push([-0.42, -0.06, 1.1, '170,230,80'], [0.5, 0.08, 0.7, '170,230,80']); m.smoke.push([-0.3, -0.14, 0.4]); tufts(p, 42, 1.2, GRASS, 18); },
  [TB.pikeyard]: (p, m, t) => { hut(p, m, -0.7, -0.06, 0.72, 431, 0.32); for (let i = 0; i < 9; i++) { const x = -0.2 + i * 0.17, h = 0.44 + (i % 3) * 0.05; p.p(css(WOODC, 0.7 + (i % 3) * 0.14), [x - 0.075, 0.08, x - 0.075, 0.12 - h, x, 0.02 - h, x + 0.075, 0.12 - h, x + 0.075, 0.08]); } p.l('#a87b48', 0.045, [-0.28, -0.14, 1.24, -0.14]); for (const x of [-0.2, 0.48, 1.16]) skull(p, x, -0.42, 0.85); hanging(p, 0.48, -0.16, 0.16, 0.2, t); frond(p, 1.36, 0.06, 1.0, 8); tufts(p, 43, 1.3, GRASS, 12); },
  [TB.stable]: (p, m) => {
    // Three needles of rock with nests on them.
    for (const [x, h, w] of [[-0.62, 1.24, 0.32], [0.62, 1.42, 0.34], [0.0, 1.9, 0.4]] as const) {
      p.p('#6d625a', [x - w, 0.04, x - w * 0.62, -h * 0.5, x - w * 0.5, -h, x + w * 0.5, -h, x + w * 0.7, -h * 0.45, x + w, 0.04]); p.p('#a8998a', [x - w * 0.9, 0.03, x - w * 0.54, -h * 0.5, x - w * 0.42, -h, x + w * 0.06, -h, x + w * 0.02, -h * 0.4, x + w * 0.16, 0.03]); for (let i = 1; i < 5; i++) p.l('#5a5048', 0.016, [x - w * 0.6, -h * i * 0.18, x + w * 0.5, -h * i * 0.18 + 0.05]);
      const r = seeded(440 + Math.round(h * 10)); for (let i = 0; i < 26; i++) p.l(['#6b4a28', '#a07840', '#c9a35c'][Math.floor(r() * 3)]!, 0.026, [x - w * 0.8 + r() * w * 1.4, -h - 0.02 - r() * 0.13, x - w * 0.8 + r() * w * 1.6, -h - 0.02 - r() * 0.13]); for (const q of [-0.08, 0.06]) p.o('#e6f0e8', x + q, -h - 0.15, 0.05, 0.065);
    } p.l('#c9a870', 0.022, [-0.5, -1.0, 0.0, -1.3]); frond(p, -1.04, 0.05, 1.0, 9); frond(p, 1.08, 0.06, 0.9, 10); m.glows.push([0, -2.0, 0.01, '255,255,255']); tufts(p, 44, 1.0, GRASS, 12);
  },
  [TB.workshop]: (p, m) => { frond(p, -1.2, -0.12, 1.6, 11); frond(p, 1.22, -0.1, 1.7, 12); frond(p, 0.74, -0.24, 1.2, 13); hut(p, m, -0.62, -0.22, 0.6, 451, 0.26); pool(p, 0.1, 0.02, 1.02, 0.24, ['#3a2a18', '#7a5a34', '#c9a870'], 452, [138, 118, 88]); for (const x of [-0.5, -0.24, 0.02]) p.s(BONE, [x - 0.03, 0.02, x, -0.2, x + 0.14, -0.34, x + 0.06, -0.16, x + 0.04, 0.02]); p.o('#8f6c42', 0.56, 0.0, 0.2, 0.08); tufts(p, 45, 1.3, GRASS, 18); },
  [TB.lair]: (p, m) => {
    crag(p, [[-0.66, -0.4, 0.76, 1.0], [0.66, -0.4, 0.8, 1.2], [0, -0.7, 0.9, 1.0], [-1.0, 0, 0.7, 0.8], [1.04, 0, 0.7, 0.9]], [146, 118, 92], 28);
    // A tyrant's skull for a door: brows like shelves, a broken nose, and the jaws you walk in by.
    p.s('#7d6a45', [-0.62, 0.06, -0.66, -0.36, -0.58, -0.76, -0.36, -1.12, 0, -1.2, 0.38, -1.12, 0.6, -0.76, 0.68, -0.36, 0.62, 0.06]);
    p.s('#e6d9b6', [-0.56, 0.05, -0.6, -0.36, -0.52, -0.74, -0.32, -1.06, -0.02, -1.13, 0.3, -1.06, 0.48, -0.74, 0.54, -0.36, 0.5, 0.05]);
    for (const s of [-1, 1]) {
      p.s('#9c8a62', [s * 0.06, -0.78, s * 0.5, -1.02, s * 0.6, -0.86, s * 0.12, -0.68]);
      p.p(DARK, [s * 0.13, -0.68, s * 0.46, -0.84, s * 0.5, -0.66, s * 0.36, -0.54, s * 0.2, -0.56]);
      p.o('#ff8a2a', s * 0.32, -0.67, 0.045, 0.03); m.glows.push([s * 0.32, -0.67, 0.36, '255,130,50']);
      p.s('#c9b88e', [s * 0.5, -0.98, s * 0.6, -1.0, s * 0.8, -1.26, s * 0.62, -1.1, s * 0.46, -1.08]);
      p.p(DARK, [s * 0.03, -0.5, s * 0.12, -0.44, s * 0.05, -0.38]);
      p.l('#b8a67c', 0.02, [s * 0.4, -0.5, s * 0.5, -0.3]);
    }
    p.l('#b8a67c', 0.022, [0, -1.06, 0.03, -0.9, -0.02, -0.74]);
    p.p(DARK, [-0.42, 0.05, -0.45, -0.3, 0.45, -0.3, 0.42, 0.05]); p.p('#3a1a10', [-0.26, 0.05, -0.24, -0.16, 0.24, -0.16, 0.26, 0.05]);
    for (let i = 0; i < 9; i++) { const x = -0.4 + i * 0.1, h = i % 2 ? 0.13 : 0.2; p.p('#f7efd6', [x - 0.05, -0.32, x + 0.05, -0.32, x + 0.005, -0.32 + h]); if (Math.abs(x) > 0.24) p.p('#e6d9b6', [x - 0.045, 0.06, x + 0.045, 0.06, x, -0.06]); }
    m.fires.push([0, -0.04, 1]); for (const [x, y] of [[-0.8, 0.1], [0.78, 0.12]] as const) p.l(BONE, 0.036, [x - 0.12, y, x + 0.1, y - 0.05]); frond(p, -1.24, 0.1, 0.9, 14); tufts(p, 46, 1.2, GRASS, 10);
  },
  [TB.tavern]: (p, m) => { frond(p, -1.08, -0.1, 1.4, 15); hut(p, m, -0.66, -0.1, 0.6, 481, 0.28); hut(p, m, 0.72, -0.1, 0.56, 482, 0.26); campfire(p, m, 0.02, 0.0, 1.7); for (const s of [-1, 1]) { p.l(css(WOODC_D, 0.8), 0.11, [s * 0.34, 0.13, s * 0.64, 0.05]); p.l(css(WOODC, 1.1), 0.05, [s * 0.34, 0.11, s * 0.64, 0.03]); } p.l(WOOD_D, 0.036, [-0.3, 0.02, -0.18, -0.6]); p.l(WOOD_D, 0.036, [0.34, 0.02, 0.22, -0.6]); p.l(WOOD_D, 0.036, [-0.2, -0.56, 0.24, -0.56]); p.o('#8a3a1e', 0.02, -0.5, 0.16, 0.075); p.o('#c9653a', 0.0, -0.52, 0.1, 0.035); tufts(p, 48, 1.1, GRASS, 10); },
  [TB.smithy]: (p, m, _t, lvl) => { for (const s of [-1, 1]) for (let i = 0; i < 3 + (lvl > 1 ? 1 : 0); i++) p.s(BONE, [s * (0.2 + i * 0.2), 0.05, s * (0.42 + i * 0.16), -0.5, s * (0.1 + i * 0.05), -1.02 - i * 0.02, s * (0.34 + i * 0.15), -0.52, s * (0.14 + i * 0.2), 0.05]); p.p('#7a5a38', [-0.62, 0.0, -0.1, -0.96, 0.12, -0.96, 0.64, 0.0]); p.p('#a07a4c', [-0.6, 0.0, -0.1, -0.93, 0.0, -0.93, -0.1, 0.0]); p.s(DARK, [-0.24, 0.04, -0.18, -0.36, 0.02, -0.52, 0.22, -0.36, 0.28, 0.04]); p.s('#e06a1e', [-0.12, 0.04, -0.1, -0.14, 0.02, -0.28, 0.12, -0.14, 0.14, 0.04]); m.fires.push([0.02, -0.08, 1]); m.smoke.push([0.0, -1.0, 0.6]); for (let i = 0; i < 1 + lvl; i++) p.s(BONE, [0.74 + i * 0.12, 0.08, 0.76 + i * 0.12, -0.2, 0.88 + i * 0.12, -0.36, 0.82 + i * 0.12, -0.16, 0.8 + i * 0.12, 0.08]); p.o(css(STONE_COOL, 0.7), -0.76, 0.03, 0.2, 0.12); p.o(css(STONE_COOL, 1.1), -0.78, -0.01, 0.17, 0.08); tufts(p, 49, 1.0, GRASS, 10); },
  [TB.tower]: (p, m, _t, lvl) => { const n = lvl > 1 ? 7 : 5; for (let i = 0; i < n; i++) { const a = Math.PI * (1.02 + (i / (n - 1)) * 0.96); menhir(p, m, Math.cos(a) * 0.72, Math.sin(a) * 0.24 - 0.02, 0.12, 0.78 + (i % 2) * 0.16 + (lvl > 1 ? 0.16 : 0), 500 + i, '#8fe0ff', BLOCK); } p.o(css(BLOCK, 0.6), 0, 0.04, 0.62, 0.15); p.o(css(BLOCK, 1.0), -0.02, 0.02, 0.54, 0.12); p.o('#2f94bd', 0, 0.02, 0.26, 0.065); p.s('#3bb8e0', [-0.11, 0.0, -0.16, -0.34, -0.03, -0.66, 0.13, -0.36, 0.11, 0.0]); p.s('#c6f6ff', [-0.05, -0.04, -0.07, -0.3, -0.01, -0.5, 0.06, -0.3, 0.05, -0.04]); m.glows.push([0, -0.3, 1.3, '110,200,255']); if (lvl > 1) for (const s of [-1, 1]) { p.l(WOOD_D, 0.04, [s * 0.96, 0.08, s * 0.96, -0.6]); skull(p, s * 0.96, -0.66, 0.7); } tufts(p, 50, 1.0, GRASS, 12); },
  [TB.market]: (p, m, t) => { stall(p, -0.7, -0.1, 0.62, '#a8743c', '#d9b77a', 511); stall(p, 0.72, -0.12, 0.64, '#8a5a34', '#cfa568', 512); p.l(WOOD_D, 0.06, [0, 0.0, 0, -0.96]); skull(p, 0, -0.98, 1); for (const s of [-1, 1]) { p.l('#c9a870', 0.016, [0, -0.74, s * 0.3, -0.62]); p.o(s > 0 ? '#c0392b' : '#4a8fae', s * 0.3, -0.56, 0.055, 0.07); } p.p('#c98a4a', [-0.42, 0.18, -0.34, 0.03, 0.38, 0.03, 0.46, 0.18]); p.l(t.main, 0.03, [-0.38, 0.14, 0.42, 0.14]); for (const [x, c] of [[-0.24, '#f2c744'], [-0.08, '#63c8f0'], [0.1, '#d8c49a'], [0.26, '#c0392b']] as const) p.o(c, x, 0.07, 0.06, 0.05); barrel(p, 1.12, 0.1, 0.9, MUD); m.windows.push([-0.7, -0.4, 0.2]); tufts(p, 51, 1.1, GRASS, 10); },
  [TB.store]: (p, m) => { frond(p, 1.04, -0.06, 1.2, 16); hut(p, m, -0.5, -0.06, 0.72, 521, 0.3); p.o('#4a3522', 0.46, 0.02, 0.56, 0.16); p.o('#2a1c12', 0.46, 0.0, 0.48, 0.12); logs(p, 0.26, 0.02, 3, 1); for (let i = 0; i < 4; i++) p.p(i % 2 ? '#9aa4ae' : '#c2ccd6', [0.5 + i * 0.09, 0.03, 0.52 + i * 0.09, -0.05, 0.58 + i * 0.09, -0.05, 0.6 + i * 0.09, 0.03]); for (let i = 0; i < 7; i++) { const x = 0.0 + i * 0.155; p.p(css(WOODC, 0.76 + (i % 3) * 0.14), [x - 0.045, 0.18, x - 0.045, -0.02, x, -0.09, x + 0.045, -0.02, x + 0.045, 0.18]); } tufts(p, 52, 1.1, GRASS, 12); },
  [TB.academy]: (p, m) => {
    // A great round stone with the sky cut into it, stood on its edge between two tusks, and lesser stones that mark the year.
    frond(p, -1.06, -0.1, 1.3, 24); frond(p, 1.04, -0.12, 1.2, 25);
    for (const [x, h, i] of [[-0.84, 0.5, 0], [0.84, 0.54, 1], [-0.6, 0.34, 2], [0.62, 0.32, 3]] as const) menhir(p, m, x, 0.02 + (i > 1 ? 0.08 : 0), 0.1, h, 830 + i, i < 2 ? '#ffd98a' : '', BLOCK);
    p.p(css(BLOCK, 0.66), [-0.5, 0.06, -0.42, -0.14, 0.42, -0.14, 0.5, 0.06]); p.p(css(BLOCK, 1.08), [-0.46, 0.02, -0.4, -0.12, 0.38, -0.12, 0.44, 0.02]);
    p.o(css(BLOCK, 0.5), 0.03, -0.7, 0.6, 0.62); p.o(css(BLOCK, 1.06), -0.01, -0.72, 0.57, 0.59); p.o('#2b3a5c', -0.01, -0.72, 0.47, 0.49); p.o('#3f5688', -0.04, -0.76, 0.4, 0.42);
    p.r('#e0b354', 0.03, -0.01, -0.72, 0.47); p.r('#c79a3a', 0.018, -0.01, -0.72, 0.29); p.o('#ffe08a', -0.01, -0.72, 0.09); p.o('#fff6d0', -0.03, -0.74, 0.045);
    for (let i = 0; i < 12; i++) { const a = i * 0.5236, q = i % 2 ? 0.38 : 0.2; p.o('#ffe9a8', -0.01 + Math.cos(a) * q, -0.72 + Math.sin(a) * q * 1.04, i % 3 ? 0.022 : 0.034); }
    for (const s of [-1, 1]) p.s(BONE, [s * 0.66, 0.04, s * 0.78, -0.5, s * 0.6, -1.22, s * 0.34, -1.44, s * 0.62, -0.9, s * 0.6, -0.4, s * 0.52, 0.04]);
    skull(p, 0, 0.04, 0.8); m.glows.push([0, -0.72, 1.1, '255,214,130']); tufts(p, 83, 1.0, GRASS, 12);
  },
  [TB.chapel]: (p, m) => { frond(p, -1.0, -0.12, 1.3, 17); frond(p, 0.98, -0.14, 1.5, 18); for (const s of [-1, 1]) menhir(p, m, s * 0.66, -0.1, 0.13, 0.8, 530 + s, '', BLOCK); p.p(css(BLOCK, 0.7), [-0.84, -0.84, -0.8, -1.04, 0.8, -1.06, 0.84, -0.84]); p.p(css(BLOCK, 1.14), [-0.82, -0.88, -0.78, -1.02, 0.78, -1.04, 0.8, -0.88]); pool(p, 0, 0.03, 0.7, 0.18, ['#0f4a5c', '#2fa3a0', '#d2fff0'], 531, BLOCK); for (const [x, y] of [[-0.3, 0.02], [0.2, 0.08], [0.36, -0.02]] as const) { p.o('#4f9a4a', x, y, 0.07, 0.026); p.o('#ffd6ea', x, y - 0.025, 0.03, 0.026); } m.glows.push([0, -0.06, 1.3, '120,255,220'], [0, -0.5, 0.6, '120,255,220']); tufts(p, 53, 1.0, GRASS, 14); },
  [TB.drill]: (p, m, t) => { p.o('#b8955c', 0, 0.0, 1.1, 0.24); p.o('#d6b67c', -0.04, -0.01, 0.94, 0.18); for (let i = 0; i < 9; i++) { const a = Math.PI * (1.04 + (i / 8) * 0.92); p.s(BONE, [Math.cos(a) * 1.04 - 0.04, Math.sin(a) * 0.24 + 0.03, Math.cos(a) * 1.06, Math.sin(a) * 0.24 - 0.26, Math.cos(a) * 0.96 + 0.02, Math.sin(a) * 0.24 - 0.44, Math.cos(a) * 1.0 + 0.04, Math.sin(a) * 0.24 - 0.2, Math.cos(a) * 1.0 + 0.05, Math.sin(a) * 0.24 + 0.03]); } p.l(WOOD_D, 0.08, [0, 0.04, 0, -0.7]); p.o('#8a5a34', 0, -0.4, 0.17, 0.24); for (const y of [-0.3, -0.42, -0.52]) p.l('#4a2f18', 0.026, [-0.16, y, 0.16, y]); skull(p, 0, -0.72, 0.9); pennon(p, -0.84, 0.1, 0.9, t); pennon(p, 0.84, 0.1, 0.9, t, -1); bowl(p, m, -0.46, 0.16, 0.8); bowl(p, m, 0.46, 0.16, 0.8); tufts(p, 54, 1.2, GRASS, 10); },
  [TB.muster]: (p, m) => { frond(p, 1.08, -0.1, 1.4, 19); hut(p, m, -0.7, -0.12, 0.62, 551, 0.28); for (const [x, y, s] of [[0.46, -0.08, 1.1], [-0.1, 0.1, 1.25], [0.78, 0.12, 1]] as const) { const r = seeded(Math.round(x * 90 + 700)); p.o('#4a3522', x, y, 0.3 * s, 0.11 * s); for (let i = 0; i < 34; i++) { const a = r() * 6.283; p.l(['#6b4a28', '#a07840', '#c9a35c'][Math.floor(r() * 3)]!, 0.026, [x + Math.cos(a) * 0.28 * s, y + Math.sin(a) * 0.09 * s, x + Math.cos(a + 0.7) * 0.26 * s, y + Math.sin(a + 0.7) * 0.1 * s]); } for (const [q, c] of [[-0.12, '#e8dcb8'], [0.0, '#b9d6c0'], [0.12, '#e2c4a0']] as const) { p.o(c, x + q * s, y - 0.09 * s, 0.075 * s, 0.1 * s); p.o('#7a5a3a', x + q * s + 0.02, y - 0.1 * s, 0.014); p.o('#7a5a3a', x + q * s - 0.02, y - 0.05 * s, 0.011); } } m.glows.push([-0.1, 0.0, 0.7, '255,200,120']); tufts(p, 55, 1.2, GRASS, 14); },
  [TB.mint]: (p, m) => { frond(p, -0.98, -0.1, 1.3, 20); menhir(p, m, 0, -0.04, 0.3, 1.36, 561, '#ffb84a', BLOCK); for (const s of [-1, 1]) menhir(p, m, s * 0.56, 0.0, 0.13, 0.62, 562 + s, '', BLOCK); coins(p, 0, 0.14, 1.1, 0.26, 9); p.b(css(WOODC_D), 0.6, 0.08, 0.26, 0.16, 0.02); coins(p, 0.6, 0.02, 0.22, 0.1, 10); p.o('#63c8f0', -0.36, 0.05, 0.05, 0.06); m.glows.push([0, 0.0, 0.8, '255,214,120']); tufts(p, 56, 1.0, GRASS, 10); },
  [TB.order]: (p, m, t) => { p.p('#6d625a', [-0.5, 0.05, -0.32, -0.6, -0.2, -1.16, 0.24, -1.16, 0.34, -0.5, 0.5, 0.05]); p.p('#a8998a', [-0.46, 0.04, -0.28, -0.6, -0.16, -1.14, 0.06, -1.14, 0.04, -0.4, 0.1, 0.04]); p.l(WOOD_D, 0.08, [0.02, -1.1, 0.02, -2.0]); for (const [y, w] of [[-1.42, 0.52], [-1.74, 0.36]] as const) { p.l(WOOD_D, 0.07, [-w, y, w + 0.04, y - 0.03]); p.l(css(WOODC, 1.1), 0.03, [-w, y - 0.01, w + 0.04, y - 0.04]); } p.s('#3bb8e0', [-0.05, -1.98, -0.08, -2.14, 0.02, -2.34, 0.12, -2.14, 0.09, -1.98]); m.glows.push([0.02, -2.14, 0.9, '150,190,255']); for (const s of [-1, 1]) { p.l('#c9a870', 0.016, [s * 0.4, -1.42, s * 0.46, -1.2]); p.s(BONE, [s * 0.46 - 0.03, -1.2, s * 0.46 + 0.03, -1.2, s * 0.48, -1.0]); } hanging(p, 0.0, -0.94, 0.2, 0.42, t); hut(p, m, -0.82, 0.02, 0.5, 571, 0.24); frond(p, 0.9, 0.05, 1.1, 21); tufts(p, 57, 1.1, GRASS, 10); },
  [TB.guild]: (p, m, t) => { frond(p, 1.06, -0.08, 1.4, 22); hut(p, m, -0.1, -0.04, 1.1, 581, 0.38); for (const [x, y, s] of [[-0.86, 0.1, 1.1], [0.72, 0.12, 1.2]] as const) { p.o(IRON_D, x, y - 0.12 * s, 0.2 * s, 0.17 * s); p.o('#4d5862', x - 0.03 * s, y - 0.14 * s, 0.14 * s, 0.11 * s); p.o('#2f5a1e', x, y - 0.25 * s, 0.18 * s, 0.05 * s); p.o('#b8e84a', x - 0.01, y - 0.255 * s, 0.13 * s, 0.032 * s); m.glows.push([x, y - 0.28 * s, 0.6, '170,230,80']); m.smoke.push([x, y - 0.4 * s, 0.4]); p.l('#e06a1e', 0.05, [x - 0.1 * s, y + 0.05, x + 0.1 * s, y + 0.05]); } pennon(p, -1.18, 0.06, 0.9, t); tufts(p, 58, 1.2, GRASS, 12); },
};

// ---------------------------------------------------------------- the Dwarves

const DWARF: Readonly<Record<number, Painter>> = {
  [TB.hall]: (p, m, t, lvl) => {
    const W = 0.86 + lvl * 0.1, H = 1.2 + lvl * 0.14;
    if (lvl > 1) for (const s of [-1, 1]) { wall(p, s * (W + 0.18) - 0.24, -0.9 - lvl * 0.08, s * (W + 0.18) + 0.24, 0.03, STONE_COOL, 600 + s, false, 0.13); merlons(p, s * (W + 0.18) - 0.27, s * (W + 0.18) + 0.27, -0.9 - lvl * 0.08, STONE_COOL, 0.1); p.b('#e8832a', s * (W + 0.18), -0.62, 0.1, 0.2); p.l(IRON_D, 0.018, [s * (W + 0.18), -0.74, s * (W + 0.18), -0.5]); m.windows.push([s * (W + 0.18), -0.62, 0.3]); if (lvl > 2) { chimney(p, m, s * (W + 0.26), -1.7 - (lvl - 2) * 0.16, -0.9 - lvl * 0.08, 0.18, STONE_COOL, 602 + s, 0.8); } }
    wall(p, -W, -H + 0.22, W, 0.04, STONE_COOL, 604, false, 0.14); p.p(css(STONE, 0.58), [-W - 0.12, -H + 0.26, -W * 0.5, -H - 0.3, W * 0.5, -H - 0.3, W + 0.12, -H + 0.26]); p.p(css(STONE, 1.08), [-W, -H + 0.2, -W * 0.46, -H - 0.24, W * 0.46, -H - 0.24, W, -H + 0.2]); p.l(BRASS, 0.05, [-W - 0.08, -H + 0.24, W + 0.08, -H + 0.24]);
    for (const [x, y] of [[-0.44, -H + 0.04], [-0.15, -H - 0.1], [0.15, -H - 0.1], [0.44, -H + 0.04]] as const) { p.l('#ffb84a', 0.03, [x - 0.04, y + 0.07, x, y - 0.07, x + 0.04, y + 0.07]); p.l('#ffb84a', 0.024, [x - 0.03, y + 0.02, x + 0.04, y - 0.04]); m.glows.push([x, y, 0.24, '255,170,70']); }
    for (const s of [-1, 1]) for (const q of [0.62, 0.86]) { const x = s * W * q; p.b(css(STONE, 0.72), x + 0.015, -H / 2 + 0.16, 0.15, H - 0.2, 0.01); p.b(css(STONE, 1.12), x - 0.01, -H / 2 + 0.16, 0.1, H - 0.2, 0.01); p.b(BRASS, x, -H + 0.36, 0.18, 0.05); p.b(BRASS, x, -0.08, 0.18, 0.05); }
    p.p(css(STONE, 1.18), [-0.46, 0.04, -0.46, -0.72, -0.24, -0.98, 0.24, -0.98, 0.46, -0.72, 0.46, 0.04]); p.p(DARK, [-0.36, 0.04, -0.36, -0.68, -0.19, -0.88, 0.19, -0.88, 0.36, -0.68, 0.36, 0.04]); for (const s of [-1, 1]) { p.p(s < 0 ? '#76808b' : '#646d78', [s * 0.014, 0.04, s * 0.014, -0.83, s * 0.17, -0.83, s * 0.32, -0.65, s * 0.32, 0.04]); for (const y of [-0.14, -0.38, -0.62]) p.b(BRASS, s * 0.165, y, 0.29, 0.045, 0.01); p.r(BRASS, 0.024, s * 0.08, -0.26, 0.045); bowl(p, m, s * 0.62, 0.1, 1); }
    hanging(p, 0, -1.0, 0.26, 0.3, t); if (lvl > 3) { p.l(GOLD, 0.05, [-W * 0.46, -H - 0.25, W * 0.46, -H - 0.25]); gear(p, 0, -H - 0.36, 0.2, GOLD); m.glows.push([0, -H - 0.36, 0.6, '255,214,120']); } m.flags.push([-W * 0.42, -H - 0.24, 0.7], [W * 0.42, -H - 0.24, 0.7]); tufts(p, 60, 1.2, GRASS, 6);
  },
  [TB.barracks]: (p, m, t) => { chimney(p, m, 0.6, -1.2, -0.7, 0.17, STONE_COOL, 5, 0.5); delve(p, m, 0, 0, 1.7, 0.72, 611, null, 2, 0.32); for (const s of [-1, 1]) { p.l(WOOD_D, 0.05, [s * -0.3, -0.72, s * 0.3, -1.12]); p.p('#c9d2dc', [s * 0.2, -1.16, s * 0.42, -1.22, s * 0.4, -0.96, s * 0.26, -1.04]); } shield(p, 0, -0.9, 1.3, t); p.l(WOOD_D, 0.045, [1.02, 0.08, 1.02, -0.3]); p.l(WOOD_D, 0.045, [1.34, 0.08, 1.34, -0.3]); p.l(WOOD, 0.04, [0.98, -0.24, 1.38, -0.24]); for (const x of [1.1, 1.24]) { p.l(WOOD_D, 0.03, [x, 0.06, x, -0.4]); p.p('#c9d2dc', [x, -0.4, x + 0.1, -0.36, x + 0.1, -0.24, x, -0.28]); } barrel(p, -1.06, 0.08, 1.1); tufts(p, 61, 1.2, GRASS, 8); },
  [TB.range]: (p, m, t) => { chimney(p, m, -0.66, -1.24, -0.5, 0.2, STONE_DARK, 6, 0.8); delve(p, m, -0.14, 0, 1.44, 0.66, 621, t, 1, 0.26); p.l(WOOD_D, 0.05, [0.4, -0.98, 0.98, -0.98]); p.l('#8b949e', 0.075, [0.5, -0.86, 1.02, -0.88]); p.p(css(WOODC, 1.0), [0.42, -0.9, 0.56, -0.9, 0.52, -0.8, 0.38, -0.72]); p.l(IRON_D, 0.018, [0.5, -0.98, 0.5, -0.88]); p.l(IRON_D, 0.018, [0.92, -0.98, 0.92, -0.9]); for (const [x, y] of [[0.84, 0.04], [1.02, 0.08], [1.2, 0.05]] as const) barrel(p, x, y, 1, [96, 72, 58]); p.b('#c0392b', 1.02, -0.02, 0.07, 0.07); butt(p, -1.12, 0.08, 1); tufts(p, 62, 1.2, GRASS, 8); },
  [TB.pikeyard]: (p, m, t) => { wall(p, -1.1, -0.66, 1.1, 0.02, STONE_COOL, 631, false, 0.13); merlons(p, -1.14, 1.14, -0.66, STONE, 0.1); p.l(BRASS, 0.035, [-1.12, -0.58, 1.12, -0.58]); for (const x of [-0.8, -0.4, 0.4, 0.8]) { p.p(css(STONE, 1.12), [x - 0.16, 0.03, x - 0.16, -0.36, x - 0.08, -0.48, x + 0.08, -0.48, x + 0.16, -0.36, x + 0.16, 0.03]); p.p(DARK, [x - 0.11, 0.03, x - 0.11, -0.34, x - 0.05, -0.42, x + 0.05, -0.42, x + 0.11, -0.34, x + 0.11, 0.03]); p.o('#efe4c8', x, -0.18, 0.09); p.o('#c0392b', x, -0.18, 0.055); p.o('#efe4c8', x, -0.18, 0.022); } delve(p, m, 0, 0.02, 0.5, 0.86, 633, t, 0, 0.2, 0.2); chimney(p, m, 0.9, -1.1, -0.66, 0.14, STONE_COOL, 8, 0.4); for (const s of [-1, 1]) { p.l('#8b949e', 0.04, [s * 0.6, 0.1, s * 0.62, -0.42]); p.l(WOOD, 0.05, [s * 0.6, 0.1, s * 0.605, -0.08]); } tufts(p, 63, 1.2, GRASS, 6); },
  [TB.stable]: (p, m) => { chimney(p, m, -0.86, -1.44, -0.6, 0.22, [150, 92, 70], 9, 1); wall(p, -1.06, -0.68, 1.06, 0.02, [158, 98, 74], 641, false, 0.085); for (const x of [-1.06, 1.06]) wall(p, x - 0.08, -0.74, x + 0.08, 0.04, STONE, 642, false, 0.14); pitched(p, -1.18, 1.18, -0.68, 0.34, 0.26, SLATE_DEEP, 643, false); p.b('#c9d8e0', 0.0, -0.86, 0.9, 0.1); for (let i = 0; i < 6; i++) p.l(IRON_D, 0.02, [-0.45 + i * 0.18, -0.91, -0.45 + i * 0.18, -0.81]); for (const x of [-0.5, 0.5]) { p.s(css(STONE, 1.1), [x - 0.4, 0.03, x - 0.4, -0.34, x - 0.22, -0.56, x, -0.62, x + 0.22, -0.56, x + 0.4, -0.34, x + 0.4, 0.03]); p.s(DARK, [x - 0.33, 0.03, x - 0.33, -0.32, x - 0.18, -0.5, x, -0.55, x + 0.18, -0.5, x + 0.33, -0.32, x + 0.33, 0.03]); p.s('#7a3a16', [x - 0.24, 0.03, x - 0.22, -0.2, x, -0.36, x + 0.22, -0.2, x + 0.24, 0.03]); m.fires.push([x, -0.1, 0.9]); } for (const x of [-0.6, -0.4, 0.4, 0.6]) p.l(IRON, 0.026, [x, 0.0, x * 1.1, 0.18]); gear(p, 0, -0.42, 0.13); barrel(p, 1.24, 0.1, 1, [96, 72, 58]); m.windows.push([0, -0.86, 0.6]); tufts(p, 64, 1.3, GRASS, 6); },
  [TB.workshop]: (p, m) => { chimney(p, m, -0.76, -1.7, -0.5, 0.26, STONE_DARK, 10, 1.2); chimney(p, m, -0.36, -1.44, -0.5, 0.22, STONE_DARK, 11, 0.9); wall(p, -1.08, -0.7, 0.3, 0.02, STONE_DARK, 651, false, 0.12); p.l(BRASS, 0.04, [-1.12, -0.7, 0.34, -0.7]); p.s(css(STONE, 1.05), [-0.9, 0.03, -0.92, -0.36, -0.56, -0.6, -0.2, -0.36, -0.22, 0.03]); p.s('#3a1408', [-0.82, 0.03, -0.82, -0.32, -0.56, -0.5, -0.3, -0.32, -0.3, 0.03]); p.s('#e8621a', [-0.74, 0.03, -0.72, -0.2, -0.56, -0.36, -0.4, -0.2, -0.38, 0.03]); p.s('#ffe07a', [-0.66, 0.03, -0.62, -0.1, -0.56, -0.2, -0.5, -0.1, -0.46, 0.03]); m.fires.push([-0.56, -0.12, 1.7]); p.l(IRON_D, 0.08, [0.4, 0.04, 0.4, -1.0]); p.l(IRON_D, 0.07, [0.36, -0.96, 1.1, -0.96]); p.l(IRON, 0.03, [0.4, -0.6, 0.74, -0.94]); p.l('#8b949e', 0.022, [0.92, -0.96, 0.92, -0.62]); p.p(IRON_D, [0.72, -0.62, 1.12, -0.62, 1.04, -0.34, 0.8, -0.34]); p.o('#ff9a2e', 0.92, -0.62, 0.19, 0.045); m.fires.push([0.92, -0.62, 0.7]); for (const [x, y] of [[0.62, 0.08], [0.8, 0.1], [0.98, 0.08], [0.71, -0.06], [0.89, -0.05]] as const) { p.o('#23262b', x, y, 0.095); p.o('#6b737d', x - 0.03, y - 0.03, 0.036); } tufts(p, 65, 1.2, GRASS, 4); },
  [TB.lair]: (p, m) => { crag(p, [[-0.86, -0.4, 0.8, 1.1], [0.86, -0.4, 0.8, 1.3], [0, -0.9, 1.0, 0.9], [-1.12, 0, 0.6, 0.8], [1.14, 0, 0.62, 0.9]], [128, 124, 128], 38); p.p(css(STONE, 0.58), [-0.74, 0.05, -0.74, -1.04, -0.4, -1.42, 0.4, -1.42, 0.74, -1.04, 0.74, 0.05]); p.p(css(STONE, 1.12), [-0.7, 0.04, -0.7, -1.02, -0.38, -1.37, 0.38, -1.37, 0.7, -1.02, 0.7, 0.04]); p.p('#120a08', [-0.54, 0.05, -0.54, -0.94, -0.28, -1.22, 0.28, -1.22, 0.54, -0.94, 0.54, 0.05]); p.p('#5a2410', [-0.44, 0.05, -0.44, -0.7, 0, -1.0, 0.44, -0.7, 0.44, 0.05]); for (const [x, y] of [[-0.62, -0.5], [0.62, -0.5], [-0.62, -0.84], [0.62, -0.84]] as const) { p.o(BRASS, x, y, 0.045); }
    // Somebody very large, half made, in the glow.
    p.b('#3c434c', 0, -0.4, 0.4, 0.44, 0.06); p.b('#59626d', -0.03, -0.42, 0.3, 0.36, 0.05); p.b('#3c434c', 0, -0.76, 0.24, 0.2, 0.05); p.b('#ffb84a', 0, -0.77, 0.15, 0.04); p.b('#3c434c', -0.29, -0.4, 0.14, 0.44, 0.05); p.b('#3c434c', -0.1, -0.07, 0.14, 0.26, 0.03); p.b('#3c434c', 0.1, -0.07, 0.14, 0.26, 0.03); p.o('#ff9a2e', 0, -0.42, 0.07); gear(p, 0.36, -0.16, 0.11); p.l(IRON_D, 0.06, [-0.52, -1.0, 0.5, -1.0]); p.l('#8b949e', 0.02, [0.24, -1.0, 0.24, -0.62]); m.fires.push([0, -0.42, 1.2], [0, -0.02, 1.4]); m.glows.push([0, -0.77, 0.3, '255,170,70']); chimney(p, m, -0.96, -1.9, -1.1, 0.2, STONE_COOL, 12, 1.1); tufts(p, 66, 1.2, GRASS, 4); },
  [TB.tavern]: (p, m, t) => { chimney(p, m, 0.5, -1.24, -0.7, 0.18, STONE_COOL, 13, 0.7); wall(p, -0.84, -0.46, 0.84, 0.02, STONE_COOL, 681, false, 0.13); for (let i = 0; i < 6; i++) p.b(css(WOODC_D, 0.9), -0.8 + i * 0.32, -0.52, 0.09, 0.2, 0.01); pitched(p, -1.0, 1.0, -0.54, 0.52, 0.3, [122, 84, 54], 682, false); gable(p, 0, -0.5, 0.4, 0.52, WOODC, [122, 84, 54], 683); p.s(css(STONE, 1.08), [-0.22, 0.03, -0.22, -0.28, 0, -0.44, 0.22, -0.28, 0.22, 0.03]); p.s('#c9772c', [-0.15, 0.03, -0.15, -0.24, 0, -0.35, 0.15, -0.24, 0.15, 0.03]); m.windows.push([0, -0.14, 0.44]); for (const s of [-1, 1]) { pane(p, m, s * 0.52, -0.24, 1); p.s(BONE, [s * 0.05, -0.8, s * 0.2, -0.86, s * 0.28, -1.02, s * 0.15, -0.94]); } for (const [x, y] of [[-0.94, 0.06], [-0.78, 0.1], [-0.86, -0.12]] as const) { p.o('#4a2f1a', x, y - 0.08, 0.1); p.o('#c08a4e', x, y - 0.08, 0.078); p.r(IRON_D, 0.016, x, y - 0.08, 0.05); p.o(DARK, x, y - 0.05, 0.016); } hanging(p, 0.86, -0.42, 0.15, 0.32, t); tufts(p, 68, 1.0, GRASS, 6); },
  [TB.smithy]: (p, m, t, lvl) => { chimney(p, m, -0.5, -1.3 - lvl * 0.07, -0.5, 0.26, STONE_DARK, 14, 0.9); delve(p, m, -0.2, 0, 1.2, 0.66, 691, null, 1, 0.26); p.s('#e06a1e', [-0.36, 0.02, -0.34, -0.18, -0.2, -0.3, -0.06, -0.18, -0.04, 0.02]); m.fires.push([-0.2, -0.12, 1]); anvil(p, 0.24, 0.14, 1.25); for (let i = 0; i < lvl; i++) { const x = 0.62 + i * 0.26; p.l(WOOD_D, 0.04, [x, 0.08, x, -0.1]); p.s('#6c7681', [x - 0.12, -0.08, x - 0.13, -0.34, x, -0.42, x + 0.13, -0.34, x + 0.12, -0.08]); p.s('#c9d2dc', [x - 0.09, -0.1, x - 0.1, -0.33, x - 0.02, -0.39, x + 0.02, -0.1]); p.l(t.main, 0.03, [x - 0.1, -0.16, x + 0.1, -0.16]); p.o('#aeb7c1', x, -0.48, 0.075, 0.08); p.b(BRASS, x, -0.45, 0.14, 0.022); } tufts(p, 69, 1.1, GRASS, 6); },
  [TB.tower]: (p, m, _t, lvl) => { const H = lvl > 1 ? 1.62 : 1.2; wall(p, -0.62, -0.2, 0.62, 0.04, STONE_COOL, 701, false, 0.12); p.p(css(STONE_DARK, 0.7), [-0.44, -0.18, -0.36, -H, -0.12, -H - 0.36, 0.14, -H - 0.36, 0.38, -H, 0.46, -0.18]); p.p(css(STONE_DARK, 1.16), [-0.42, -0.18, -0.34, -H, -0.11, -H - 0.33, 0.04, -H - 0.33, 0.06, -H, 0.08, -0.18]); const n = lvl > 1 ? 5 : 3; for (let i = 0; i < n; i++) { const y = -0.42 - i * 0.26; p.l('#1e4a66', 0.06, [-0.2, y, -0.2, y - 0.17, -0.04, y - 0.1, -0.2, y - 0.04]); p.l('#8fe0ff', 0.03, [-0.2, y, -0.2, y - 0.17, -0.04, y - 0.1, -0.2, y - 0.04]); m.glows.push([-0.14, y - 0.09, 0.4, '110,200,255']); } p.o('#c6f6ff', 0.0, -H - 0.16, 0.05); m.glows.push([0, -H - 0.16, 0.8, '110,200,255']); for (const s of [-1, 1]) { menhir(p, m, s * 0.76, 0.08, 0.11, 0.62 + (lvl > 1 ? 0.18 : 0), 705 + s, '#8fe0ff'); bowl(p, m, s * 0.5, 0.12, 0.7); } p.b(BRASS, 0, -0.2, 1.3, 0.035); tufts(p, 70, 1.0, GRASS, 6); },
  [TB.market]: (p, m, t) => { delve(p, m, 0, -0.06, 0.92, 0.66, 711, t, 1, 0.24, 0.2); stall(p, -0.82, 0.02, 0.6, '#7a5a34', '#c9a35c', 712); stall(p, 0.84, 0.02, 0.6, '#4d5a68', '#b8c2cc', 713); p.l(BRASS, 0.035, [0.2, 0.14, 0.2, -0.3]); p.l(BRASS, 0.026, [0.02, -0.26, 0.38, -0.26]); for (const x of [0.02, 0.38]) { p.l(BRASS, 0.01, [x, -0.26, x - 0.05, -0.1, x + 0.05, -0.1, x, -0.26]); p.o(BRASS, x, -0.09, 0.075, 0.022); } crate(p, -0.3, 0.16, 0.9); barrel(p, -0.48, 0.17, 0.9); tufts(p, 71, 1.1, GRASS, 6); },
  [TB.store]: (p, m, t) => { delve(p, m, 0, 0, 1.36, 0.68, 721, t, 1, 0.24, 0.34); logs(p, 0.98, 0.08, 3, 1.1); for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) p.p((i + j) % 2 ? '#9aa4ae' : '#c2ccd6', [-1.22 + i * 0.13 + j * 0.065, 0.1 - j * 0.075, -1.2 + i * 0.13 + j * 0.065, 0.03 - j * 0.075, -1.12 + i * 0.13 + j * 0.065, 0.03 - j * 0.075, -1.1 + i * 0.13 + j * 0.065, 0.1 - j * 0.075]); crate(p, 0.5, 0.12, 0.9); tufts(p, 72, 1.1, GRASS, 6); },
  [TB.academy]: (p, m, t) => {
    // Records cut in stone, kept under a hill, and over the door a brass engine that knows where every star is.
    delve(p, m, 0, 0, 1.44, 0.66, 841, t, 2, 0.16, 0.26);
    p.b(css(STONE, 0.8), 0, -0.86, 0.5, 0.12, 0.02); p.b(BRASS, 0, -0.93, 0.36, 0.05, 0.01); p.l('#6a4a1c', 0.05, [0, -0.94, 0, -1.3]);
    p.r('#7a5a22', 0.055, 0, -1.34, 0.42); p.r('#e8bd5e', 0.03, -0.01, -1.35, 0.42); p.x.save(); p.x.translate(0, -1.34); p.x.rotate(-0.5); p.x.scale(1, 0.36); p.r('#7a5a22', 0.06, 0, 0, 0.42); p.r('#f4d27c', 0.034, 0, -0.02, 0.42); p.x.restore();
    p.x.save(); p.x.translate(0, -1.34); p.x.rotate(0.8); p.x.scale(1, 0.3); p.r('#a4762c', 0.05, 0, 0, 0.32); p.x.restore();
    p.o('#c96a1e', 0, -1.34, 0.12); p.o('#ffd98a', -0.02, -1.36, 0.075); for (const [x, y, c] of [[0.34, -1.55, '#8fd0ff'], [-0.38, -1.2, '#e06a4a'], [0.2, -1.12, '#b8e08a']] as const) { p.o('#3a2a14', x, y, 0.06); p.o(c, x - 0.01, y - 0.01, 0.042); }
    for (const s of [-1, 1]) { menhir(p, m, s * 0.96, 0.08, 0.12, 0.52, 843 + s, '#ffb84a'); bowl(p, m, s * 0.46, 0.12, 0.7); } gear(p, 0.42, -0.42, 0.1); gear(p, -0.42, -0.42, 0.1);
    m.glows.push([0, -1.34, 0.9, '255,206,120']); tufts(p, 84, 1.0, GRASS, 6);
  },
  [TB.chapel]: (p, m) => { wall(p, -0.96, -0.16, 0.96, 0.04, STONE_COOL, 731, false, 0.1); p.p(css(STONE_COOL, 0.6), [-0.36, -0.14, -0.36, -1.1, 0, -1.4, 0.36, -1.1, 0.36, -0.14]); p.p(DARK, [-0.26, -0.14, -0.26, -1.02, 0, -1.24, 0.26, -1.02, 0.26, -0.14]); p.p('#5a3410', [-0.2, -0.14, -0.2, -0.9, 0, -1.1, 0.2, -0.9, 0.2, -0.14]); for (const [x, s] of [[-0.66, 1], [0.66, 1], [0, 1.24]] as const) { p.s(css(STONE, 0.7), [x - 0.18 * s, -0.12, x - 0.23 * s, -0.5 * s, x - 0.14 * s, -0.7 * s, x + 0.14 * s, -0.7 * s, x + 0.23 * s, -0.5 * s, x + 0.18 * s, -0.12]); p.s(css(STONE, 0.98), [x - 0.14 * s, -0.13, x - 0.17 * s, -0.5 * s, x - 0.1 * s, -0.66 * s, x + 0.08 * s, -0.66 * s, x + 0.12 * s, -0.5 * s, x + 0.1 * s, -0.13]); p.o(css(STONE, 1.0), x, -0.78 * s, 0.1 * s, 0.1 * s); p.p(css(STONE, 0.76), [x - 0.13 * s, -0.8 * s, x - 0.09 * s, -0.95 * s, x, -1.0 * s, x + 0.09 * s, -0.95 * s, x + 0.13 * s, -0.8 * s]); p.b(css(STONE, 1.2), x, -0.81 * s, 0.26 * s, 0.035 * s); for (const q of [-0.035, 0.035]) p.o(css(STONE, 0.4), x + q * s, -0.76 * s, 0.014 * s); p.s(css(STONE, 1.24), [x - 0.1 * s, -0.74 * s, x + 0.1 * s, -0.74 * s, x + 0.08 * s, -0.48 * s, x, -0.32 * s, x - 0.08 * s, -0.48 * s]); for (const q of [-0.04, 0, 0.04]) p.l(css(STONE, 0.8), 0.012 * s, [x + q * s, -0.68 * s, x + q * 0.7 * s, -0.44 * s]); p.l(css(STONE, 0.56), 0.035 * s, [x + 0.19 * s, -0.12, x + 0.19 * s, -0.86 * s]); p.p(css(STONE, 1.1), [x + 0.19 * s, -0.9 * s, x + 0.31 * s, -0.84 * s, x + 0.31 * s, -0.64 * s, x + 0.19 * s, -0.68 * s]); p.l(css(STONE, 0.6), 0.03, [x - 0.1 * s, -0.3, x + 0.1 * s, -0.3]); } for (const x of [-0.34, -0.2, 0.2, 0.34]) { p.b('#efe4c8', x, -0.2, 0.04, 0.1); p.o('#ffd060', x, -0.28, 0.02, 0.034); m.fires.push([x, -0.28, 0.24]); } m.glows.push([0, -0.7, 1.0, '255,190,100']); tufts(p, 73, 1.0, GRASS, 8); },
  [TB.drill]: (p, m, t) => { delve(p, m, 0, -0.06, 1.1, 0.68, 741, t, 1, 0.26, 0.26); p.o('#8f8374', 0, 0.12, 1.06, 0.12); for (const x of [-0.86, 0.86]) { p.l(WOOD_D, 0.06, [x, 0.14, x, -0.34]); p.l(WOOD_D, 0.05, [x - 0.18, -0.16, x + 0.18, -0.16]); p.s('#6c7681', [x - 0.12, 0.02, x - 0.12, -0.24, x, -0.3, x + 0.12, -0.24, x + 0.12, 0.02]); p.o('#aeb7c1', x, -0.38, 0.085, 0.09); p.b(DARK, x, -0.37, 0.1, 0.02); shield(p, x + 0.12, -0.12, 0.85, t); } pennon(p, -1.14, 0.1, 0.94, t); pennon(p, 1.14, 0.1, 0.94, t, -1); tufts(p, 74, 1.2, GRASS, 6); },
  [TB.muster]: (p, m, t) => { for (let i = 0; i < 7; i++) { const a = Math.PI * (1.03 + (i / 6) * 0.94), x = Math.cos(a) * 0.98, y = Math.sin(a) * 0.3 + 0.02; menhir(p, m, x, y, 0.1, 0.52, 750 + i, i % 2 ? '#ffb84a' : ''); if (i % 2 === 0) { p.l('#20140d', 0.045, [x, y - 0.4, x, y - 1.0]); hanging(p, x + 0.0, y - 0.96, 0.2, 0.44, t); } } p.o(css(STONE_COOL, 0.7), 0, 0.06, 0.7, 0.16); p.o(css(STONE_COOL, 1.0), -0.02, 0.045, 0.62, 0.13); bowl(p, m, 0, 0.08, 1.7); tufts(p, 75, 1.2, GRASS, 8); },
  [TB.mint]: (p, m, t) => { delve(p, m, 0, 0, 1.3, 0.76, 761, null, 1, 0.3, 0.01); p.o(css(STONE, 1.16), 0, -0.34, 0.33); p.o(IRON_D, 0, -0.34, 0.29); p.o('#8b949e', -0.01, -0.35, 0.25); for (let i = 0; i < 8; i++) { const a = i * 0.785; p.o(BRASS, Math.cos(a) * 0.21, -0.34 + Math.sin(a) * 0.21, 0.026); } gear(p, 0, -0.34, 0.1); hanging(p, 0, -0.92, 0.18, 0.2, t); coins(p, 0.88, 0.1, 0.44, 0.22, 11); p.b(css(WOODC_D), -0.84, 0.02, 0.32, 0.18, 0.02); coins(p, -0.84, -0.05, 0.28, 0.13, 12); m.glows.push([0, -0.34, 0.4, '255,214,120'], [0.88, 0.0, 0.4, '255,214,120']); tufts(p, 76, 1.0, GRASS, 6); },
  [TB.order]: (p, m, t) => { chimney(p, m, -0.62, -1.34, -0.7, 0.18, [150, 92, 70], 15, 0.8); delve(p, m, 0, 0, 1.36, 0.76, 771, null, 1, 0.34, 0.28); gear(p, 0, -0.94, 0.24); gear(p, 0.3, -1.16, 0.15, '#b8c2cc'); p.l(IRON_D, 0.06, [0.92, 0.08, 0.92, -0.5]); p.l(BRASS, 0.09, [0.78, -0.5, 1.12, -0.5]); p.o('#c9d8e0', 0.92, -0.62, 0.1); p.r(BRASS, 0.03, 0.92, -0.62, 0.1); p.l(DARK, 0.02, [0.92, -0.62, 0.97, -0.68]); m.smoke.push([1.12, -0.54, 0.3]); hanging(p, -0.86, -0.5, 0.17, 0.36, t); tufts(p, 77, 1.1, GRASS, 6); },
  [TB.guild]: (p, m, t) => { delve(p, m, 0, 0, 1.4, 0.72, 781, t, 1, 0.3, 0.26); for (const s of [-1, 1]) { p.b(css(WOODC_D), s * 0.96, 0.04, 0.32, 0.1, 0.02); p.l(IRON_D, 0.18, [s * 0.88, -0.06, s * 1.24, -0.2]); p.l('#8b949e', 0.06, [s * 0.88, -0.1, s * 1.22, -0.24]); p.o(DARK, s * 1.28, -0.215, 0.05, 0.07); p.r(WOOD_D, 0.05, s * 0.92, 0.04, 0.1); } for (const [x, y] of [[-0.4, 0.12], [-0.26, 0.14], [0.36, 0.13]] as const) barrel(p, x, y, 0.8, [96, 72, 58]); m.flags.push([0.0, -1.02, 0.55]); tufts(p, 78, 1.2, GRASS, 6); },
};

const LISTS = [CASTLE, SAURIAN, DWARF] as const;

/** How far from its middle each place's picture reaches, in tiles (`REACH` of the townscape): the hall and the towers are tall. */
export const reachOf = (b: number): number => (b === TB.tower ? 3.45 : b === TB.hall ? 3.05 : b === TB.chapel || b === TB.order || b === TB.stable || b === TB.lair || b === TB.academy ? 2.45 : 1.85);

/**
 * What a dwelling has besides, once it has its second level (M8, gate 2): a tower of its own behind it, on the side
 * where there is room, tall enough to be seen over the roof.
 */
function risen(p: Pen, m: Marks, look: number, b: number, t: Banner): void {
  const s = b === TB.range || b === TB.pikeyard ? -1 : 1, x = s * (b === TB.stable || b === TB.lair ? 0.98 : 0.66), top = b === TB.lair ? -1.5 : -1.18;
  if (look === 0) {
    wall(p, x - 0.21, top, x + 0.21, 0.0, STONE_COOL, 600 + b, true); merlons(p, x - 0.25, x + 0.25, top, STONE, 0.09);
    spire(p, x, top - 0.06, 0.29, 0.52, t.main, 610 + b); p.l(GOLD, 0.03, [x - 0.23, top + 0.05, x + 0.23, top + 0.05]);
    slit(p, m, x, top + 0.34, 0.9); hanging(p, x, top + 0.5, 0.17, 0.34, t); m.flags.push([x, top - 0.6, 0.6]);
  } else if (look === 1) {
    // Tusks bound together into a mast, with a nest of reeds at the top and a skull to watch from it.
    for (const q of [-0.2, 0.2]) { p.s('#a8946a', [x + q * 1.25, 0.02, x + q * 1.5, -0.6, x + q * 0.7, top - 0.02, x + q * 0.2, top - 0.1, x + q * 0.9, -0.6, x + q * 0.75, 0.02]); p.s(BONE, [x + q * 1.15, 0.0, x + q * 1.35, -0.58, x + q * 0.6, top + 0.02, x + q * 0.95, -0.58, x + q * 0.85, 0.0]); }
    for (const y of [-0.28, -0.62, -0.92]) { p.l('#5b3d22', 0.07, [x - 0.24, y, x + 0.24, y]); p.l('#a87b48', 0.034, [x - 0.23, y - 0.012, x + 0.23, y - 0.012]); }
    pitched(p, x - 0.34, x + 0.34, top + 0.02, 0.3, 0.27, REED, 620 + b, true); skull(p, x, top + 0.12, 0.85); hanging(p, x, -0.56, 0.17, 0.36, t); m.flags.push([x, top - 0.3, 0.6]);
  } else {
    wall(p, x - 0.24, top + 0.12, x + 0.24, 0.0, STONE_COOL, 630 + b, true, 0.13); p.b(css(STONE_DARK, 1), x, top + 0.1, 0.58, 0.1, 0.01); p.l(BRASS, 0.035, [x - 0.28, top + 0.1, x + 0.28, top + 0.1]);
    p.s('#85601c', [x - 0.25, top + 0.05, x - 0.2, top - 0.16, x, top - 0.28, x + 0.2, top - 0.16, x + 0.25, top + 0.05]); p.s(BRASS, [x - 0.19, top + 0.03, x - 0.15, top - 0.12, x - 0.02, top - 0.21, x + 0.1, top - 0.1, x + 0.12, top + 0.03]);
    slit(p, m, x, top + 0.4, 0.9); hanging(p, x, top + 0.56, 0.18, 0.32, t); bowl(p, m, x, top - 0.28, 0.6);
  }
}

/** A place in a town of `look` (0 the Castle's, 1 the Saurians', 2 the Dwarves'), at a level from 1 up. */
export function paintPlace(p: Pen, m: Marks, look: number, b: number, lvl: number, t: Banner): void {
  const second = b >= TB.barracks && b <= TB.lair && lvl > 1;
  if (second) risen(p, m, look, b, t);
  LISTS[look]?.[b]?.(p, m, t, lvl);
  // And gilt poles with its colours before the door.
  if (second) for (const q of [-1, 1]) { const x = q * 1.28; p.l('#6b4a14', 0.05, [x, 0.1, x, -0.78]); p.l(GOLD, 0.028, [x, 0.1, x, -0.78]); p.o(GOLD, x, -0.81, 0.045); hanging(p, x, -0.72, 0.2, 0.4, t); }
}

/**
 * A town's walls across the back of it, from the middle out to `W` tiles on either side (the hall stands in front
 * of the gap): a palisade, then a wall with towers, then a citadel, as its people raise them.
 */
export function paintRampart(p: Pen, m: Marks, look: number, lvl: number, W: number, t: Banner): void {
  for (const s of [-1, 1]) {
    const a = 0.5, n = Math.round((W - a) / 0.98);
    if (look === 1) {
      const r = seeded(51 + s);
      for (let i = 0; i < (W - a) / 0.105; i++) { const x = s * (a + i * 0.105), h = 0.5 + lvl * 0.1 + r() * 0.16, k = 0.62 + r() * 0.4; p.p(css(WOODC, k), [x - 0.055, 0.04, x - 0.055, -h + 0.13, x + 0.004, -h, x + 0.055, -h + 0.13, x + 0.055, 0.04]); if (lvl > 0 && i % 2 === 0) p.l(i % 4 ? '#5b4a2c' : '#7a663c', 0.028, [x - 0.1, -h + 0.18, x, -h - 0.08, x + 0.1, -h + 0.14]); }
      for (const y of [-0.4, -0.16]) { p.l('#4a2f18', 0.05, [s * a, y + 0.012, s * W, y + 0.012]); p.l('#a87b48', 0.03, [s * a, y, s * W, y]); }
      for (let i = 1; i <= n; i++) { const x = s * (a + i * 0.98 - 0.3); if (lvl > 1) { const up = lvl > 2 ? 0.2 : 0; for (const q of [-0.18, 0.18]) p.l(WOOD_D, 0.055, [x + q, 0.0, x + q * 0.84, -1.0 - up]); for (let j = 0; j < 5; j++) p.b(css(WOODC, 0.75 + (j % 3) * 0.14), x - 0.19 + j * 0.095, -1.08 - up, 0.084, 0.22, 0.01); pitched(p, x - 0.32, x + 0.32, -1.32 - up, 0.24, 0.27, REED, 70 + i, true); for (const q of [-0.19, 0.19]) p.l(WOOD_D, 0.035, [x + q, -1.1 - up, x + q, -1.36 - up]); } else skull(p, x, -0.74, 0.9); if (lvl > 2) p.s(BONE, [x - 0.34, 0.06, x - 0.3, -0.5, x - 0.12, -0.9, x - 0.22, -0.46, x - 0.24, 0.06]); }
      continue;
    }
    const top = lvl > 1 ? -0.6 - (lvl - 2) * 0.12 : -0.42, x0 = s > 0 ? a : -W, x1 = s > 0 ? W : -a;
    if (look === 0 && lvl === 1) { for (let i = 0; i < (W - a) / 0.1; i++) { const x = s * (a + i * 0.1), h = 0.5 + ((i * 7) % 3) * 0.035; p.p(css(WOODC, i % 2 ? 0.86 : 0.68), [x - 0.05, 0.03, x - 0.05, -h + 0.09, x, -h, x + 0.05, -h + 0.09, x + 0.05, 0.03]); } p.l(WOOD_D, 0.04, [s * a, -0.28, s * W, -0.28]); for (let i = 1; i <= n; i++) { const x = s * (a + i * 0.98 - 0.3); planks(p, x - 0.17, -0.84, x + 0.17, 0.03, 80 + i); pitched(p, x - 0.26, x + 0.26, -0.84, 0.24, 0.22, THATCH, 84 + i, true); m.flags.push([x, -1.06, 0.5]); } continue; }
    const C: RGB = look === 2 ? STONE_COOL : STONE; wall(p, x0, top, x1, 0.04, C, 90 + s, false, look === 2 ? 0.13 : 0.105); merlons(p, x0, x1, top, C, 0.09); if (look === 2) p.l(BRASS, 0.03, [x0, top + 0.12, x1, top + 0.12]);
    for (let i = 1; i <= n; i++) {
      const x = s * (a + i * 0.98 - 0.3), T = top - 0.34 - (lvl > 2 ? 0.2 : 0), w = lvl > 2 ? 0.25 : 0.21;
      if (look === 2 && lvl === 1) { hanging(p, x, top + 0.06, 0.16, 0.28, t); continue; }
      wall(p, x - w, T, x + w, 0.05, look === 2 ? STONE : STONE_COOL, 94 + i, true, look === 2 ? 0.13 : 0.1); merlons(p, x - w - 0.03, x + w + 0.03, T, look === 2 ? STONE : STONE_COOL, 0.09);
      if (look === 0) { spire(p, x, T - 0.06, w + 0.08, lvl > 2 ? 0.62 : 0.46, t.main, 96 + i); m.flags.push([x, T - (lvl > 2 ? 0.7 : 0.54), 0.6]); slit(p, m, x, T + 0.32, 0.8); if (lvl > 2) p.l(GOLD, 0.026, [x - w - 0.02, T + 0.05, x + w + 0.02, T + 0.05]); }
      else { p.b(DARK, x, T + 0.26, 0.17, 0.11, 0.02); p.l(IRON_D, 0.09, [x, T + 0.27, x + s * 0.3, T + 0.24]); p.l(BRASS, 0.1, [x + s * 0.27, T + 0.242, x + s * 0.31, T + 0.238]); m.flags.push([x, T - 0.08, 0.6]); if (lvl > 2) bowl(p, m, x, T - 0.02, 0.7); }
    }
  }
}
