// Towns and places, built as they would be: stone by stone, shingle by shingle, plank by plank. Everything stands
// on the point (0, 0) with up as minus y, in tiles, in flat colours; the light is the toy box's (../toys.ts).
import type { Pen } from '../toys';
import { seeded } from './noise';
import { BONE, GOLD, type Banner } from './palette';
import { paintHill, tufts } from './scenery';

export type RGB = readonly [number, number, number];
// (The townscape builds with the same stones: ./townscape.ts.)
export const STONE: RGB = [196, 184, 162], STONE_COOL: RGB = [160, 158, 160], STONE_DARK: RGB = [122, 114, 108], WOODC: RGB = [140, 92, 54], WOODC_D: RGB = [94, 60, 34], PLASTER: RGB = [226, 208, 172], THATCH: RGB = [204, 164, 84];
export const WOOD = '#8a5a34', WOOD_D = '#55351d', DARK = '#1d1410', IRON = '#5c646e', IRON_D = '#363c44', BRASS = '#cfa14a', GLASS = '#ffcf6a';
export const css = (c: RGB, k = 1): string => `rgb(${Math.max(0, Math.min(255, Math.round(c[0] * k)))},${Math.max(0, Math.min(255, Math.round(c[1] * k)))},${Math.max(0, Math.min(255, Math.round(c[2] * k)))})`;
export const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/**
 * A wall of dressed stone: courses of blocks, no two quite alike, in a dark bed. `round` shades it as a drum is
 * shaded (a tower), and `size` is how tall a course stands.
 */
export function wall(p: Pen, x0: number, y0: number, x1: number, y1: number, c: RGB, seed: number, round = false, size = 0.105): void {
  const r = seeded(seed), w = x1 - x0, rows = Math.max(1, Math.round((y1 - y0) / size)), hgt = (y1 - y0) / rows;
  p.b(css(c, 0.52), (x0 + x1) / 2, (y0 + y1) / 2, w, y1 - y0);
  for (let j = 0; j < rows; j++) {
    let x = x0 - (j % 2) * size * 0.9;
    while (x < x1 - 0.004) {
      const bw = size * (1.35 + r() * 0.8), l = Math.max(x0, x), e = Math.min(x1, x + bw), mid = ((l + e) / 2 - x0) / w;
      const drum = round ? 1.12 - 0.62 * Math.max(0, mid - 0.3) - 0.3 * Math.max(0, 0.16 - mid) : 1;
      if (e - l > 0.02) p.b(css(c, (0.9 + r() * 0.2) * drum), (l + e) / 2, y0 + (j + 0.5) * hgt, e - l - 0.014, hgt - 0.014, 0.012);
      x += bw;
    }
  }
}

/** A row of merlons along the top of something, on a lip that throws a line of shade. */
export function merlons(p: Pen, x0: number, x1: number, y: number, c: RGB, size = 0.1, lip = true): void {
  const n = Math.max(2, Math.round((x1 - x0) / (size * 1.75))), step = (x1 - x0) / n;
  if (lip) {
    p.b(css(c, 0.45), (x0 + x1) / 2, y + 0.045, x1 - x0 + 0.03, 0.05);
    p.b(css(c, 1.06), (x0 + x1) / 2, y, x1 - x0 + 0.07, 0.06, 0.01);
  }
  for (let i = 0; i < n; i++) p.b(css(c, 0.96 + (i % 3) * 0.06), x0 + (i + 0.5) * step, y - size * 0.7, step * 0.58, size * 1.1, 0.01);
}

/** A pointed roof of slates in a side's colours, eaves in shadow, a gilt ball on top. */
export function spire(p: Pen, cx: number, y: number, half: number, tall: number, c: string, seed: number): void {
  const base = hex(c), r = seeded(seed), rows = Math.max(4, Math.round(tall / 0.085));
  p.p(css(base, 0.3), [cx - half - 0.03, y + 0.035, cx, y - 0.04, cx + half + 0.03, y + 0.035]);
  p.p(css(base, 0.5), [cx - half, y, cx, y - tall, cx + half, y, cx, y + 0.05]);
  for (let j = 0; j < rows; j++) {
    const t = j / rows, yy = y - tall * t, hw = half * (1 - t), n = Math.max(1, Math.round((hw * 2) / 0.085));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, x = cx - hw + 2 * hw * u, sag = 0.045 * (1 - (u * 2 - 1) ** 2) * (1 - t);
      const k = (1.22 - 0.78 * u) * (0.9 + r() * 0.2);
      p.o(css(base, k), x, yy + sag - 0.03, hw / n + 0.006, 0.062);
    }
  }
  p.l(css(base, 0.35), 0.012, [cx - half * 0.1, y - tall * 0.9, cx - half * 0.12, y + 0.03]);
  p.o(GOLD, cx, y - tall - 0.02, 0.035);
}

/** A pitched roof seen from the side, thatched or slated: `lean` how far the ridge is in from the eaves. */
export function pitched(p: Pen, x0: number, x1: number, y: number, up: number, lean: number, c: RGB, seed: number, thatch: boolean): void {
  const r = seeded(seed);
  p.p(css(c, 0.42), [x0 - 0.02, y + 0.04, x0 + lean, y - up, x1 - lean, y - up, x1 + 0.02, y + 0.04]);
  p.p(css(c, 0.86), [x0, y, x0 + lean, y - up, x1 - lean, y - up, x1, y]);
  const rows = Math.max(3, Math.round(up / (thatch ? 0.05 : 0.07)));
  for (let j = 0; j < rows; j++) {
    const t = j / rows, a = x0 + lean * t, b = x1 - lean * t, yy = y - up * t, n = Math.max(3, Math.round((b - a) / (thatch ? 0.05 : 0.085)));
    for (let i = 0; i < n; i++) {
      const x = a + ((i + 0.5) / n) * (b - a), k = (1.1 - 0.3 * ((x - x0) / (x1 - x0))) * (0.8 + r() * 0.36);
      if (thatch) p.l(css(c, k), 0.026, [x, yy - up / rows, x + (r() - 0.5) * 0.03, yy + 0.02 * r()]);
      else p.o(css(c, k), x, yy - 0.012, (b - a) / n / 2 + 0.004, 0.045);
    }
  }
  p.l(css(c, 1.18), 0.045, [x0 + lean - 0.02, y - up, x1 - lean + 0.02, y - up]);
}

/** A narrow window with a light behind it, in a frame of dressed stone. */
export function lancet(p: Pen, x: number, y: number, s = 1, lit = true): void {
  const w = 0.045 * s, h = 0.11 * s;
  p.s(css(STONE, 1.1), [x - w * 1.7, y + h * 1.05, x - w * 1.7, y - h * 0.6, x, y - h * 1.5, x + w * 1.7, y - h * 0.6, x + w * 1.7, y + h * 1.05]);
  p.s(DARK, [x - w, y + h * 0.9, x - w, y - h * 0.5, x, y - h * 1.1, x + w, y - h * 0.5, x + w, y + h * 0.9]);
  if (lit) p.b('#c9772c', x, y + h * 0.3, w * 1.1, h * 0.8);
}

/** A long banner hung on a wall: a side's cloth, a paler border, a gilt device. */
export function hanging(p: Pen, x: number, y: number, w: number, h: number, team: Banner): void {
  p.l(WOOD_D, 0.028, [x - w * 0.66, y, x + w * 0.66, y]);
  p.p(team.dark, [x - w / 2, y, x + w / 2, y, x + w / 2, y + h * 0.8, x, y + h, x - w / 2, y + h * 0.8]);
  p.p(team.main, [x - w * 0.36, y + 0.01, x + w * 0.36, y + 0.01, x + w * 0.36, y + h * 0.76, x, y + h * 0.9, x - w * 0.36, y + h * 0.76]);
  p.o(GOLD, x, y + h * 0.42, w * 0.2);
  p.o(team.dark, x, y + h * 0.42, w * 0.09);
}

/** A house in a timber frame under thatch or slates, a light in its window and smoke-black at its chimney. */
export function house(p: Pen, x: number, y: number, w: number, seed: number, roof: RGB = THATCH, tall = 0.27): void {
  const r = seeded(seed), l = x - w / 2, e = x + w / 2, thatch = roof === THATCH;
  if (r() < 0.6) {
    wall(p, e - w * 0.3, y - tall - w * 0.62, e - w * 0.3 + 0.085, y - tall, STONE_DARK, seed + 1, false, 0.05);
    p.b(css(STONE_COOL, 1.1), e - w * 0.3 + 0.042, y - tall - w * 0.62, 0.12, 0.03);
  }
  p.b(css(STONE_DARK), x, y - 0.03, w + 0.02, 0.07, 0.01);
  p.b(css(PLASTER, 0.95 + r() * 0.1), x, y - tall / 2 - 0.02, w, tall - 0.02);
  for (const q of [l + 0.015, x - w * 0.12, e - 0.015]) p.l(WOOD_D, 0.028, [q, y - 0.03, q, y - tall]);
  p.l(WOOD_D, 0.024, [l, y - tall * 0.52, e, y - tall * 0.52]);
  p.l(WOOD_D, 0.02, [l + 0.02, y - tall * 0.52, x - w * 0.12, y - 0.04]);
  p.b(css(WOODC_D, 0.7), x + w * 0.22, y - tall * 0.3, w * 0.22, tall * 0.56, 0.02);
  p.b(DARK, x - w * 0.32, y - tall * 0.72, w * 0.19, tall * 0.3);
  p.b('#e8983a', x - w * 0.32, y - tall * 0.72, w * 0.14, tall * 0.22);
  pitched(p, l - 0.06, e + 0.06, y - tall + 0.02, w * 0.46, w * 0.2, roof, seed + 3, thatch);
}

/** Bushes, a barrel, a stack of hay: what gathers at the foot of a wall. */
export function yard(p: Pen, x: number, y: number, seed: number): void {
  const r = seeded(seed), k = Math.floor(r() * 3);
  if (k === 0) for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 0.13, dy = Math.sin(a) * d * 0.7;
    p.o(['#2c5030', '#47743a', '#76a34a'][dy < -0.03 ? 2 : dy < 0.03 ? 1 : 0]!, x + Math.cos(a) * d, y - 0.08 + dy, 0.032, 0.024);
  } else if (k === 1) for (const [dx, dy] of [[0, 0], [0.1, 0.02], [0.05, -0.12]] as const) {
    p.b(css(WOODC, 0.95), x + dx, y + dy - 0.06, 0.09, 0.12, 0.03);
    p.l(IRON_D, 0.014, [x + dx - 0.045, y + dy - 0.03, x + dx + 0.045, y + dy - 0.03]);
    p.l(IRON_D, 0.014, [x + dx - 0.045, y + dy - 0.09, x + dx + 0.045, y + dy - 0.09]);
  } else {
    p.s(css(THATCH, 0.7), [x - 0.14, y + 0.01, x - 0.1, y - 0.14, x, y - 0.2, x + 0.11, y - 0.13, x + 0.14, y + 0.01]);
    for (let i = 0; i < 14; i++) p.l(css(THATCH, 0.85 + r() * 0.4), 0.016, [x + (r() - 0.5) * 0.12, y - 0.17 + r() * 0.05, x + (r() - 0.5) * 0.24, y]);
  }
}

// ---------------------------------------------------------------- towns

/** How far a town has come, for its picture: 0 newly founded to 3 a city. */
export const townStage = (built: readonly (number | undefined | null)[]): number => {
  const n = built.reduce<number>((a, b) => a + (b ?? 0), 0);
  return n >= 18 ? 3 : n >= 11 ? 2 : n >= 5 ? 1 : 0;
};

/** What a town stands on, painted under it and finished already: a rise of rock and turf, or the Dwarves' mountain. */
export function paintSeat(p: Pen, look: number, biome: number): void {
  paintHill(p, look === 2 ? 1 : 0, biome);
}

/** The Castle's town: a curtain wall and gatehouse, towers under slates, a keep behind, and houses about its foot that come as it grows. */
function castle(p: Pen, team: Banner, walls: number, stage: number): void {
  const blue = team.main;
  // Further off: the town's own roofs, more of them as it grows, and two slim towers at the back.
  if (stage > 1) for (const [x, y, w, k] of [[-0.86, -0.92, 0.36, 1], [0.84, -0.94, 0.4, 2]] as const) house(p, x, y, w, 40 + k, hex(k === 1 ? '#7c4632' : '#6b5346'), 0.34);
  if (stage > 2) for (const sx of [-1, 1]) {
    wall(p, sx * 0.66 - 0.13, -2.0, sx * 0.66 + 0.13, -0.8, STONE_COOL, 60 + sx, true, 0.09);
    merlons(p, sx * 0.66 - 0.15, sx * 0.66 + 0.15, -2.0, STONE_COOL, 0.07);
    spire(p, sx * 0.66, -2.1, 0.2, 0.46, blue, 61 + sx);
    lancet(p, sx * 0.66, -1.64, 0.8);
  }
  // The keep: broad, buttressed, a gallery under its roof.
  wall(p, -0.36, -2.0, 0.38, -0.6, STONE, 11, true);
  for (const x of [-0.36, 0.33]) wall(p, x, -1.72, x + 0.075, -0.6, STONE_COOL, 12, false, 0.1);
  merlons(p, -0.4, 0.42, -1.98, STONE, 0.1);
  spire(p, 0.02, -2.04, 0.42, 0.68, blue, 13);
  lancet(p, -0.17, -1.68, 1.05);
  lancet(p, 0.17, -1.68, 1.05);
  hanging(p, 0.0, -1.52, 0.2, 0.46, team);
  lancet(p, -0.24, -1.2, 0.8);
  lancet(p, 0.24, -1.2, 0.8);
  // The curtain wall, higher once it has been raised.
  const top = walls > 1 ? -0.98 : -0.84;
  wall(p, -1.2, top, 1.2, 0.02, STONE, 21);
  merlons(p, -1.2, 1.2, top, STONE);
  for (const x of [-0.92, -0.62, 0.62, 0.92]) {
    p.b(DARK, x, -0.46, 0.03, 0.17, 0.01);
    p.b(DARK, x, -0.46, 0.09, 0.03, 0.01);
  }
  // Ivy, on the side the sun comes to.
  const r = seeded(77);
  for (let i = 0; i < 60; i++) {
    const x = -1.02 + r() * 0.32 * (0.4 + r()), y = -r() * 0.62 - 0.02;
    p.o(['#2f5a30', '#48793a', '#79a34a'][Math.floor(r() * 3)]!, x, y, 0.024, 0.019);
  }
  if (walls > 1) {
    // Hoardings: a timber gallery hung from the parapet.
    for (const sx of [-1, 1]) {
      const a = sx < 0 ? -1.02 : 0.44, b = sx < 0 ? -0.44 : 1.02;
      p.b(css(WOODC_D, 0.6), (a + b) / 2, top + 0.13, b - a, 0.05);
      for (let i = 0; i < 9; i++) p.b(css(WOODC, 0.8 + ((i * 5) % 4) * 0.1), a + ((i + 0.5) / 9) * (b - a), top + 0.02, (b - a) / 9 - 0.01, 0.19, 0.01);
      pitched(p, a - 0.03, b + 0.03, top - 0.07, 0.12, 0.05, hex('#6b4a34'), 80 + sx, false);
    }
  }
  // The gatehouse: two drums and an arch between them, a grille of iron, torches.
  for (const sx of [-1, 1]) {
    wall(p, sx * 0.34 - 0.13, -1.22, sx * 0.34 + 0.13, 0.05, STONE, 30 + sx, true, 0.095);
    merlons(p, sx * 0.34 - 0.15, sx * 0.34 + 0.15, -1.22, STONE, 0.08);
    lancet(p, sx * 0.34, -0.9, 0.7);
  }
  wall(p, -0.22, -1.06, 0.22, 0.03, STONE, 33);
  merlons(p, -0.22, 0.22, -1.06, STONE, 0.08);
  p.s(css(STONE, 1.16), [-0.235, 0.03, -0.235, -0.5, -0.13, -0.68, 0, -0.74, 0.13, -0.68, 0.235, -0.5, 0.235, 0.03]);
  p.s(DARK, [-0.185, 0.03, -0.185, -0.46, -0.1, -0.61, 0, -0.655, 0.1, -0.61, 0.185, -0.46, 0.185, 0.03]);
  p.s('#7a4a22', [-0.16, 0.03, -0.16, -0.18, -0.08, -0.3, 0, -0.33, 0.08, -0.3, 0.16, -0.18, 0.16, 0.03]);
  for (const x of [-0.13, -0.065, 0, 0.065, 0.13]) p.l(IRON, 0.018, [x, -0.62 + Math.abs(x) * 0.9, x, -0.27]);
  for (const y of [-0.52, -0.42, -0.32]) p.l(IRON, 0.016, [-0.175, y, 0.175, y]);
  hanging(p, 0, -1.0, 0.18, 0.27, team);
  for (const sx of [-1, 1]) {
    p.l(IRON_D, 0.024, [sx * 0.265, -0.34, sx * 0.265, -0.46]);
    p.o('#ff9a2e', sx * 0.265, -0.5, 0.028, 0.045);
    p.o('#fff0b0', sx * 0.265, -0.49, 0.013, 0.022);
  }
  // Corner towers.
  for (const sx of [-1, 1]) {
    const x = sx * 1.25;
    wall(p, x - 0.25, -1.42, x + 0.25, 0.06, STONE, 50 + sx, true);
    merlons(p, x - 0.28, x + 0.28, -1.4, STONE, 0.09);
    spire(p, x, -1.46, 0.35, 0.66, blue, 52 + sx);
    lancet(p, x, -1.04, 1);
    p.b(DARK, x, -0.56, 0.03, 0.16, 0.01);
    if (walls > 2) hanging(p, x, -0.86, 0.17, 0.36, team);
  }
  if (walls > 2) {
    // A citadel: two bastions thrown out in front, gilt along the parapets.
    for (const sx of [-1, 1]) {
      const x = sx * 1.66;
      wall(p, x - 0.2, -0.92, x + 0.2, 0.14, STONE_COOL, 90 + sx, true, 0.1);
      merlons(p, x - 0.22, x + 0.22, -0.92, STONE_COOL, 0.09);
      p.l(GOLD, 0.022, [x - 0.22, -0.88, x + 0.22, -0.88]);
      lancet(p, x, -0.58, 0.8);
    }
  } else if (walls === 1) {
    // A palisade before the wall.
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
      const x = sx * (0.52 + i * 0.09), h = 0.3 + ((i * 7) % 3) * 0.03;
      p.p(css(WOODC, i % 2 ? 0.92 : 0.74), [x - 0.042, 0.13, x - 0.042, 0.16 - h, x, 0.1 - h, x + 0.042, 0.16 - h, x + 0.042, 0.13]);
    }
  }
  // Houses at its foot: a pair at the founding, a village and then a town as it grows.
  if (stage > 0) house(p, 1.76, -0.18, 0.4, 3, hex('#8a4d38'));
  house(p, -1.62, 0.12, 0.46, 1);
  if (walls < 3) house(p, 1.6, 0.16, 0.42, 2);
  if (stage > 0) house(p, -1.98, -0.1, 0.38, 4, hex('#6b5346'));
  if (stage > 1) house(p, -1.9, 0.34, 0.36, 5);
  if (stage > 1) house(p, 1.98, 0.32, 0.4, 6, hex('#7c4632'));
  yard(p, -1.28, 0.2, 5);
  yard(p, 1.26, 0.2, 8);
  tufts(p, 3, 1.5, ['#4d7a33', '#6b9a3f', '#3d6630'], 22);
}

/** A town of the Saurians: a stockade between tusks, huts under fronds, and a stepped mound with the sun stone on it. */
function hollow(p: Pen, team: Banner, walls: number, stage: number): void {
  const MUD: RGB = [184, 146, 100], REED: RGB = [186, 164, 84], BLOCK: RGB = [178, 166, 132];
  const frond = (x: number, y: number, s: number, seed: number) => {
    const r = seeded(seed);
    p.l('#5e4526', 0.05 * s, [x, y, x + 0.03 * s, y - 0.5 * s]);
    for (let i = 0; i < 9; i++) {
      const a = -2.9 + (i / 8) * 2.7, L = (0.32 + r() * 0.1) * s, tx = x + 0.03 * s + Math.cos(a) * L, ty = y - 0.52 * s + Math.sin(a) * L * 0.62 + 0.1 * s;
      p.s(i % 2 ? '#3f7a3a' : '#2c5a30', [x + 0.02 * s, y - 0.54 * s, (x + tx) / 2, (y - 0.52 * s + ty) / 2 - 0.1 * s, tx, ty, (x + tx) / 2 + 0.02, (y - 0.5 * s + ty) / 2 - 0.01 * s]);
      p.l('#86b04c', 0.012 * s, [x + 0.02 * s, y - 0.53 * s, (x + tx) / 2, (y - 0.52 * s + ty) / 2 - 0.06 * s, tx, ty]);
    }
  };
  const hut = (x: number, y: number, w: number, seed: number) => {
    const r = seeded(seed);
    p.b(css(MUD, 0.8), x, y - 0.13, w * 0.88, 0.28, 0.05);
    p.b(css(MUD, 1.02), x - w * 0.06, y - 0.13, w * 0.7, 0.26, 0.05);
    p.s(css(REED, 0.55), [x - w / 2 - 0.08, y - 0.18, x - w * 0.34, y - 0.52, x, y - 0.68, x + w * 0.34, y - 0.52, x + w / 2 + 0.08, y - 0.18]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 13; i++) {
      const t = (i + 0.5) / 13 - 0.5, y0 = y - 0.62 + j * 0.13, sp = w * (0.35 + j * 0.34);
      p.l(css(REED, (0.86 - t * 0.5) * (0.85 + r() * 0.35)), 0.03, [x + t * sp * 0.6, y0, x + t * sp * 1.15, y0 + 0.17 - Math.abs(t) * 0.05]);
    }
    p.p(BONE, [x - 0.035, y - 0.62, x + 0.02, y - 0.84, x + 0.045, y - 0.62]);
    p.s(DARK, [x - 0.075, y, x - 0.075, y - 0.16, x, y - 0.23, x + 0.075, y - 0.16, x + 0.075, y]);
    p.o('#d8772a', x, y - 0.06, 0.045, 0.05);
  };
  if (stage > 1) { frond(-1.5, -0.5, 1.5, 5); frond(1.52, -0.46, 1.4, 6); }
  frond(-0.95, -0.9, 1.3, 1);
  frond(0.98, -0.9, 1.45, 2);
  hut(-1.02, -0.52, 0.42, 21);
  hut(1.0, -0.5, 0.38, 22);
  // The mound: three steps of cut blocks, a stair, vines down it.
  wall(p, -0.8, -1.12, 0.8, -0.66, BLOCK, 31, false, 0.115);
  p.b(css(BLOCK, 1.2), 0, -1.12, 1.66, 0.05);
  wall(p, -0.58, -1.42, 0.58, -1.12, BLOCK, 32, false, 0.1);
  p.b(css(BLOCK, 1.2), 0, -1.42, 1.22, 0.05);
  wall(p, -0.38, -1.62, 0.38, -1.42, BLOCK, 33, false, 0.1);
  p.b(css(BLOCK, 1.24), 0, -1.62, 0.82, 0.05);
  p.b(css(BLOCK, 0.62), 0, -1.14, 0.34, 0.96);
  for (let i = 0; i < 11; i++) p.b(css(BLOCK, 1.12 - i * 0.012), 0, -1.58 + i * 0.086, 0.3, 0.052);
  const r = seeded(41);
  for (let i = 0; i < 90; i++) {
    const s = r() < 0.5 ? -1 : 1, x = s * (0.3 + r() * 0.5), y = -1.55 + Math.abs(x) * 0.6 + r() * 0.5;
    if (y > -0.66) continue;
    p.o(['#355f2f', '#527f3a', '#86ab4a'][Math.floor(r() * 3)]!, x, y, 0.026, 0.02);
  }
  for (const sx of [-1, 1]) hanging(p, sx * 0.32, -1.36, 0.17, 0.44, team);
  for (const sx of [-1, 1]) {
    p.b(css(BLOCK, 0.8), sx * 0.66, -1.2, 0.13, 0.14, 0.02);
    p.s('#f08a2e', [sx * 0.66 - 0.06, -1.27, sx * 0.66 - 0.03, -1.42, sx * 0.66 + 0.02, -1.36, sx * 0.66 + 0.03, -1.47, sx * 0.66 + 0.06, -1.27]);
    p.o('#ffe07a', sx * 0.66, -1.3, 0.026, 0.04);
  }
  // The sun stone.
  p.p(css(BLOCK, 0.6), [-0.26, -1.64, -0.27, -2.4, -0.12, -2.72, 0.14, -2.72, 0.29, -2.4, 0.27, -1.64]);
  p.p(css(BLOCK, 1.08), [-0.24, -1.64, -0.25, -2.38, -0.11, -2.69, 0.1, -2.69, 0.15, -2.38, 0.13, -1.64]);
  for (let i = 0; i < 5; i++) p.l(css(BLOCK, 0.7), 0.014, [-0.2, -1.74 - i * 0.055, 0.09, -1.74 - i * 0.055]);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6, L = i % 2 ? 0.25 : 0.31;
    p.p(i % 2 ? '#d99a2c' : GOLD, [-0.03 + Math.cos(a - 0.16) * 0.17, -2.27 + Math.sin(a - 0.16) * 0.17, -0.03 + Math.cos(a) * L, -2.27 + Math.sin(a) * L, -0.03 + Math.cos(a + 0.16) * 0.17, -2.27 + Math.sin(a + 0.16) * 0.17]);
  }
  p.o('#b87a1e', -0.03, -2.27, 0.175);
  p.o(GOLD, -0.03, -2.27, 0.145);
  p.o('#fff3c4', -0.05, -2.29, 0.075);
  if (walls > 0) for (const sx of [-1, 1]) {
    // Watch posts behind the stockade.
    const x = sx * 0.92, up = walls > 1 ? 0.16 : 0;
    for (const q of [-0.2, 0.2]) p.l(WOOD_D, 0.055, [x + q, -0.55, x + q * 0.84, -1.24 - up]);
    p.l(WOOD, 0.03, [x - 0.18, -0.7, x + 0.17, -1.14 - up]);
    p.l(WOOD, 0.03, [x + 0.18, -0.7, x - 0.17, -1.14 - up]);
    for (let i = 0; i < 6; i++) p.b(css(WOODC, 0.75 + (i % 3) * 0.14), x - 0.235 + i * 0.094, -1.34 - up, 0.084, 0.24, 0.01);
    for (const q of [-0.21, 0.21]) p.l(WOOD_D, 0.035, [x + q, -1.3 - up, x + q, -1.66 - up]);
    pitched(p, x - 0.36, x + 0.36, -1.6 - up, 0.26, 0.3, REED, 70 + sx, true);
  }
  if (stage > 0) { hut(-2.0, -0.12, 0.42, 25); hut(2.0, -0.1, 0.44, 26); }
  hut(-1.6, 0.12, 0.5, 23);
  hut(1.62, 0.14, 0.46, 24);
  if (stage > 2) hut(-2.1, 0.34, 0.4, 27);
  // The stockade: stakes hewn round, lashed, no two alike; thorns woven through it when it is strengthened.
  const r2 = seeded(51);
  for (let i = 0; i < 27; i++) {
    const x = -1.3 + i * 0.1;
    if (x > -0.34 && x < 0.34) continue;
    const h = 0.74 + r2() * 0.16, k = 0.72 + r2() * 0.4;
    p.p(css(WOODC, k), [x - 0.052, 0.05, x - 0.052, -h + 0.13, x + 0.004, -h, x + 0.052, -h + 0.13, x + 0.052, 0.05]);
    p.p(css(WOODC, k * 1.35), [x - 0.042, -h + 0.13, x + 0.004, -h, x + 0.01, -h + 0.13]);
  }
  for (const sx of [-1, 1]) {
    for (const y of [-0.5, -0.2]) {
      p.l('#4a2f18', 0.05, [sx * 1.36, y + 0.012, sx * 0.34, y + 0.012]);
      p.l('#a87b48', 0.03, [sx * 1.36, y, sx * 0.34, y]);
    }
    if (walls > 0) for (let i = 0; i < 15; i++) {
      const x = sx * (0.38 + i * 0.065);
      p.l(i % 2 ? '#5b4a2c' : '#7a663c', 0.026, [x - 0.07, -0.66 - (i % 3) * 0.05, x, -0.9 - (i % 2) * 0.07, x + 0.06, -0.68]);
    }
    if (walls > 2) for (let i = 0; i < 6; i++) {
      // A ring of bones leaning out before it.
      const x = sx * (0.5 + i * 0.16);
      p.s(BONE, [x - 0.03, 0.1, x + sx * 0.02, -0.14, x + sx * 0.13, -0.34, x + sx * 0.05, -0.12, x + 0.03, 0.1]);
    }
  }
  // The gate between its tusks.
  p.s(DARK, [-0.27, 0.05, -0.27, -0.58, 0, -0.77, 0.27, -0.58, 0.27, 0.05]);
  for (let i = 0; i < 5; i++) p.b(css(WOODC_D, 0.85 + (i % 2) * 0.35), -0.168 + i * 0.084, -0.28, 0.076, 0.62, 0.01);
  for (const y of [-0.12, -0.44]) p.l(IRON_D, 0.03, [-0.21, y, 0.21, y]);
  for (const sx of [-1, 1]) {
    p.s('#a8946a', [sx * 0.41, 0.05, sx * 0.49, -0.6, sx * 0.36, -1.05, sx * 0.03, -1.3, sx * 0.2, -0.95, sx * 0.28, -0.5, sx * 0.26, 0.05]);
    p.s('#f2e8cd', [sx * 0.37, 0.04, sx * 0.43, -0.58, sx * 0.31, -0.98, sx * 0.05, -1.24, sx * 0.2, -0.96, sx * 0.29, -0.5, sx * 0.28, 0.04]);
    for (const y of [-0.2, -0.42]) p.l('#7a4a28', 0.045, [sx * 0.42, y, sx * 0.27, y + 0.01]);
  }
  hanging(p, 0, -1.0, 0.24, 0.32, team);
  // A carved post at either end, a horned skull on it.
  for (const sx of [-1, 1]) {
    const x = sx * 1.36;
    p.b(css(WOODC_D, 0.8), x + 0.02, -0.6, 0.2, 1.34, 0.04);
    p.b(css(WOODC, 1.02), x - 0.02, -0.6, 0.14, 1.32, 0.04);
    p.b(team.main, x, -0.52, 0.22, 0.12, 0.02);
    p.b(team.dark, x, -0.24, 0.22, 0.07, 0.02);
    for (const q of [-1, 1]) p.s(BONE, [x + q * 0.08, -1.08, x + q * 0.2, -1.16, x + q * 0.25, -1.36, x + q * 0.13, -1.22]);
    p.s(BONE, [x - 0.12, -1.12, x + 0.12, -1.12, x + 0.09, -0.96, x + 0.04, -0.84, x - 0.04, -0.84, x - 0.09, -0.96]);
    for (const q of [-1, 1]) p.o(DARK, x + q * 0.05, -1.03, 0.03, 0.036);
  }
  frond(-1.9, 0.3, 0.8, 11);
  frond(1.95, 0.34, 0.75, 12);
  tufts(p, 9, 1.7, ['#4d7a33', '#6b9a3f', '#3d6630'], 26);
}

/** The front of the Dwarves' hold: a great door in dressed stone, forges glowing in the rock, chimneys, a rampart with guns. */
function hold(p: Pen, team: Banner, walls: number, stage: number): void {
  // Chimneys on the hill, and a hall's roof up there once it has grown.
  for (const [x, y, h] of [[-0.86, -1.42, 0.52], [0.52, -1.78, 0.6], [1.06, -1.16, 0.46]] as const) {
    wall(p, x - 0.09, y - h, x + 0.09, y, STONE_COOL, 5 + Math.round(x * 10), true, 0.075);
    p.b(css(STONE_COOL, 1.2), x, y - h, 0.25, 0.07, 0.02);
    p.b(DARK, x, y - h - 0.045, 0.16, 0.03);
  }
  if (stage > 1) for (const sx of [-1, 1]) {
    wall(p, sx * 0.86 - 0.2, -1.36, sx * 0.86 + 0.2, -0.98, STONE_DARK, 15 + sx);
    pitched(p, sx * 0.86 - 0.27, sx * 0.86 + 0.27, -1.34, 0.22, 0.1, hex('#5f6a74'), 17 + sx, false);
    p.b(GLASS, sx * 0.86, -1.16, 0.12, 0.14, 0.02);
    p.l(IRON_D, 0.018, [sx * 0.86, -1.23, sx * 0.86, -1.09]);
  }
  // Windows cut in the rock, forge-light behind them.
  for (const [wx, wy] of HOLD_WINDOWS) {
    p.s(css(STONE, 0.98), [wx - 0.12, wy + 0.14, wx - 0.12, wy - 0.06, wx, wy - 0.18, wx + 0.12, wy - 0.06, wx + 0.12, wy + 0.14]);
    p.s(DARK, [wx - 0.075, wy + 0.1, wx - 0.075, wy - 0.05, wx, wy - 0.13, wx + 0.075, wy - 0.05, wx + 0.075, wy + 0.1]);
    p.b('#e8832a', wx, wy + 0.02, 0.08, 0.13, 0.02);
    p.l(IRON_D, 0.014, [wx, wy - 0.1, wx, wy + 0.09]);
  }
  // The great door: an arch of dressed stone as deep as a room, two leaves of banded iron, a rune-cut lintel.
  p.p(css(STONE, 0.6), [-0.7, 0.04, -0.7, -1.18, -0.36, -1.56, 0.36, -1.56, 0.7, -1.18, 0.7, 0.04]);
  for (const sx of [-1, 1]) wall(p, sx > 0 ? 0.46 : -0.68, -1.12, sx > 0 ? 0.68 : -0.46, 0.05, STONE, 24 + sx, false, 0.13);
  p.p(css(STONE, 1.14), [-0.68, -1.12, -0.36, -1.52, 0.36, -1.52, 0.68, -1.12, 0.46, -1.02, 0.24, -1.26, -0.24, -1.26, -0.46, -1.02]);
  for (const [x, y] of [[-0.52, -1.2], [-0.32, -1.38], [0.32, -1.38], [0.52, -1.2]] as const) {
    p.l('#ffb84a', 0.022, [x - 0.03, y + 0.05, x, y - 0.05, x + 0.03, y + 0.05]);
    p.l('#ffb84a', 0.018, [x - 0.02, y + 0.01, x + 0.03, y - 0.03]);
  }
  p.p(DARK, [-0.44, 0.04, -0.44, -0.98, -0.22, -1.22, 0.22, -1.22, 0.44, -0.98, 0.44, 0.04]);
  for (const sx of [-1, 1]) {
    p.p(sx < 0 ? '#76808b' : '#646d78', [sx * 0.015, 0.04, sx * 0.015, -1.15, sx * 0.2, -1.15, sx * 0.39, -0.94, sx * 0.39, 0.04]);
    for (const y of [-0.2, -0.52, -0.84]) {
      p.b(BRASS, sx * 0.2, y, 0.36, 0.05, 0.01);
      for (const q of [0.07, 0.2, 0.33]) p.o('#fff0c0', sx * q, y, 0.014);
    }
    p.r(BRASS, 0.026, sx * 0.09, -0.36, 0.05);
  }
  hanging(p, 0, -1.5, 0.26, 0.3, team);
  // Warriors in stone, a fire bowl at each one's feet.
  for (const sx of [-1, 1]) {
    const x = sx * 0.88;
    wall(p, x - 0.13, -0.2, x + 0.13, 0.06, STONE_COOL, 44 + sx, false, 0.09);
    p.s(css(STONE_COOL, 0.86), [x - 0.12, -0.2, x - 0.15, -0.62, x - 0.07, -0.78, x + 0.07, -0.78, x + 0.15, -0.62, x + 0.12, -0.2]);
    p.o(css(STONE_COOL, 1.02), x, -0.86, 0.085, 0.09);
    p.p(css(STONE_COOL, 1.1), [x - 0.1, -0.88, x - 0.08, -1.0, x + 0.08, -1.0, x + 0.1, -0.88]);
    p.s(css(STONE_COOL, 1.12), [x - 0.07, -0.82, x + 0.07, -0.82, x + 0.05, -0.55, x, -0.48, x - 0.05, -0.55]);
    p.l(css(STONE_COOL, 0.7), 0.03, [x + sx * 0.13, -0.18, x + sx * 0.13, -0.84]);
    p.p(css(STONE_COOL, 1.1), [x + sx * 0.13, -0.96, x + sx * 0.24, -0.9, x + sx * 0.24, -0.72, x + sx * 0.13, -0.72]);
  }
  // The rampart at its foot.
  const top = walls > 1 ? -0.56 : -0.44;
  for (const sx of [-1, 1]) {
    const a = sx > 0 ? 1.04 : -1.86, b = sx > 0 ? 1.86 : -1.04;
    wall(p, a, top, b, 0.1, STONE_COOL, 54 + sx, false, 0.1);
    merlons(p, a, b, top, STONE_COOL, 0.09);
    hanging(p, sx * 1.36, top + 0.1, 0.18, 0.32, team);
    if (walls > 0) {
      const x = sx * 1.72;
      wall(p, x - 0.2, -1.0, x + 0.2, 0.14, STONE, 64 + sx, true);
      merlons(p, x - 0.22, x + 0.22, -1.0, STONE, 0.08);
      spire(p, x, -1.04, 0.28, 0.34, team.main, 66 + sx);
      p.b(DARK, x, -0.7, 0.17, 0.1, 0.02);
      p.l(IRON_D, 0.085, [x, -0.69, x + sx * 0.3, -0.72]);
      p.l('#8b949e', 0.03, [x + sx * 0.02, -0.71, x + sx * 0.28, -0.74]);
      p.l(BRASS, 0.09, [x + sx * 0.26, -0.715, x + sx * 0.3, -0.72]);
      if (walls > 2) for (const y of [-0.34]) {
        p.b(DARK, x, y, 0.15, 0.09, 0.02);
        p.l(IRON_D, 0.075, [x, y, x + sx * 0.26, y - 0.02]);
      }
    }
  }
  if (stage > 0) house(p, -2.12, 0.2, 0.36, 7, hex('#5f6a74'), 0.24);
  if (stage > 0) house(p, 2.14, 0.22, 0.38, 8, hex('#5f6a74'), 0.24);
  for (const sx of [-1, 1]) {
    p.b(IRON_D, sx * 0.6, 0.02, 0.1, 0.14, 0.02);
    p.b(IRON, sx * 0.6, -0.06, 0.2, 0.06, 0.02);
    p.s('#f08a2e', [sx * 0.6 - 0.08, -0.09, sx * 0.6 - 0.05, -0.24, sx * 0.6, -0.17, sx * 0.6 + 0.04, -0.3, sx * 0.6 + 0.08, -0.09]);
    p.o('#ffe07a', sx * 0.6, -0.12, 0.034, 0.05);
  }
}
/** Where the hold's windows are cut. */
const HOLD_WINDOWS: readonly (readonly [number, number])[] = [[-1.02, -0.86], [-0.46, -1.86], [0.12, -2.0], [1.06, -0.84]];

/** A town, as its people build (`look`), as strong as its walls (0 to 3) and as big as it has grown (`stage`). */
export function paintTown(p: Pen, team: Banner, walls = 0, look = 0, stage = 0): void {
  if (look === 1) hollow(p, team, walls, stage);
  else if (look === 2) hold(p, team, walls, stage);
  else castle(p, team, walls, stage);
}

/** What stands out on a town of each look: where its flags fly, where light shows at dusk, where its smoke rises. */
export const TOWN_LOOKS: readonly { flags: readonly (readonly [number, number])[]; windows: readonly (readonly [number, number])[]; fires: readonly (readonly [number, number])[]; smoke: readonly (readonly [number, number])[] }[] = [
  { flags: [[0.02, -2.74], [-1.25, -2.14], [1.25, -2.14]], windows: [[-0.17, -1.68], [0.17, -1.68], [-0.24, -1.2], [0.24, -1.2], [-1.25, -1.04], [1.25, -1.04], [-0.34, -0.9], [0.34, -0.9], [-1.76, -0.05], [1.46, 0.0]], fires: [[-0.265, -0.5], [0.265, -0.5]], smoke: [[-1.52, -0.42], [1.68, -0.36]] },
  { flags: [[-1.36, -1.3], [1.36, -1.3]], windows: [[-1.6, 0.06], [1.62, 0.08], [-1.02, -0.58], [1.0, -0.56]], fires: [[-0.66, -1.34], [0.66, -1.34]], smoke: [[-1.02, -1.3], [1.62, -0.6]] },
  { flags: [[-1.72, -1.4], [1.72, -1.4]], windows: HOLD_WINDOWS, fires: [[-0.6, -0.16], [0.6, -0.16]], smoke: [[-0.86, -1.98], [0.52, -2.42], [1.06, -1.66]] },
];

// ---------------------------------------------------------------- places

/** Rock as it breaks: slabs and facets heaped in a mound, `c` its colour, with a dark at the back of every joint. */
export function crag(p: Pen, pts: readonly (readonly [number, number, number, number])[], c: RGB, seed: number): void {
  const r = seeded(seed);
  for (const [x, y, w, h] of pts) {
    const l = x - w / 2, e = x + w / 2, t = y - h, k = 0.94 + r() * 0.12;
    p.p(css(c, 0.58 * k), [l, y, l + w * 0.06, t + h * 0.42, l + w * 0.3, t + h * 0.05, x + w * 0.12, t, e - w * 0.08, t + h * 0.36, e, y]);
    p.p(css(c, 0.98 * k), [l + 0.012, y, l + w * 0.09, t + h * 0.45, l + w * 0.32, t + h * 0.3, x + w * 0.05, t + h * 0.42, x, y]);
    p.p(css(c, 1.24 * k), [l + w * 0.09, t + h * 0.44, l + w * 0.31, t + h * 0.07, x + w * 0.11, t + 0.012, x + w * 0.05, t + h * 0.4, l + w * 0.32, t + h * 0.28]);
    p.p(css(c, 0.78 * k), [x + w * 0.05, t + h * 0.42, x + w * 0.11, t + 0.012, e - w * 0.09, t + h * 0.37, e - w * 0.16, y, x, y]);
    p.l(css(c, 0.46 * k), 0.012, [x - w * 0.12, t + h * 0.36, x - w * 0.16, t + h * 0.66, x - w * 0.06, y - h * 0.12]);
  }
}

/** A mine: a timbered mouth in broken rock, a lamp in it, a cart of what it gives on the rails. */
export function paintMine(p: Pen, crystal: boolean, snow: boolean, iron = false): void {
  const c: RGB = snow ? [150, 160, 174] : iron ? [128, 112, 106] : [158, 140, 112];
  crag(p, [[-0.44, -0.3, 0.72, 0.74], [0.42, -0.3, 0.72, 0.72], [0.0, -0.42, 0.8, 0.72], [-0.7, 0, 0.62, 0.66], [0.72, 0, 0.6, 0.62], [-0.2, -0.62, 0.42, 0.52], [0.22, -0.56, 0.44, 0.46]], c, crystal ? 4 : iron ? 5 : 6);
  if (crystal) for (const [x, y, s, k] of [[-0.62, -0.5, 0.42, 0], [-0.46, -0.72, 0.3, 1], [0.56, -0.62, 0.5, 1], [0.74, -0.42, 0.34, 0], [0.38, -0.86, 0.28, 0], [-0.12, -1.06, 0.3, 1], [-0.88, -0.28, 0.24, 1]] as const) {
    const lean = (k ? 0.12 : -0.12) * s;
    p.p('#1f7fa6', [x - s * 0.17, y + s * 0.2, x - s * 0.17 + lean, y - s * 0.5, x + lean, y - s * 0.85, x + s * 0.17 + lean, y - s * 0.46, x + s * 0.17, y + s * 0.2]);
    p.p('#59d0ea', [x - s * 0.15, y + s * 0.18, x - s * 0.15 + lean, y - s * 0.49, x + lean, y - s * 0.82, x + lean * 0.6, y + s * 0.18]);
    p.p('#d9fbff', [x - s * 0.13, y + s * 0.04, x - s * 0.13 + lean, y - s * 0.47, x - s * 0.05 + lean, y - s * 0.6, x - s * 0.06 + lean * 0.5, y + s * 0.04]);
  }
  if (iron) for (const pts of [[-0.72, -0.2, -0.6, -0.42, -0.46, -0.62], [0.42, -0.78, 0.6, -0.5, 0.56, -0.2], [-0.1, -0.96, 0.08, -0.72, 0.2, -0.7], [0.8, -0.3, 0.9, -0.08]]) {
    p.l('#7c3516', 0.075, pts);
    p.l('#cf7434', 0.032, pts);
  }
  if (!crystal && !iron) for (const pts of [[-0.7, -0.24, -0.56, -0.44], [0.5, -0.66, 0.66, -0.42, 0.6, -0.2], [-0.16, -0.94, 0.0, -0.76]]) {
    p.l('#8a5f14', 0.06, pts);
    p.l('#f6cc4a', 0.026, pts);
  }
  // The mouth: squared timbers, a brace at each corner, darkness, a lamp.
  p.b(DARK, 0, -0.27, 0.62, 0.58, 0.04);
  p.b('#2e2018', 0, -0.2, 0.36, 0.42, 0.03);
  for (let i = 0; i < 3; i++) p.l('#3d2a1c', 0.02, [-0.18 + i * 0.03, -0.42 + i * 0.05, 0.18 - i * 0.03, -0.42 + i * 0.05]);
  for (const sx of [-1, 1]) {
    p.b(css(WOODC_D, 0.7), sx * 0.34 + 0.012, -0.26, 0.11, 0.6, 0.01);
    p.b(css(WOODC, 1), sx * 0.34 - 0.008, -0.26, 0.08, 0.59, 0.01);
    p.l(css(WOODC, 0.72), 0.045, [sx * 0.32, -0.36, sx * 0.17, -0.54]);
  }
  p.b(css(WOODC_D, 0.7), 0, -0.575, 0.98, 0.12, 0.01);
  p.b(css(WOODC, 1.08), 0, -0.6, 0.96, 0.08, 0.01);
  for (const x of [-0.34, 0.34]) p.o(IRON_D, x, -0.59, 0.018);
  p.l(IRON_D, 0.014, [0.2, -0.54, 0.2, -0.45]);
  p.b('#5c4a2a', 0.2, -0.42, 0.075, 0.1, 0.015);
  p.o('#ffe08a', 0.2, -0.415, 0.026, 0.034);
  // Rails on their sleepers, and the cart.
  for (let i = 0; i < 6; i++) p.l('#4a321e', 0.035, [0.0 + i * 0.16, -0.05 + i * 0.024, -0.06 + i * 0.16, 0.05 + i * 0.024]);
  p.l('#8b949e', 0.018, [-0.1, 0.03, 0.88, 0.17]);
  p.l('#8b949e', 0.018, [0.02, -0.045, 0.96, 0.09]);
  p.p(css(WOODC_D, 0.8), [0.38, -0.2, 0.82, -0.17, 0.77, 0.06, 0.43, 0.03]);
  for (let i = 0; i < 4; i++) p.p(css(WOODC, 0.86 + (i % 2) * 0.22), [0.395 + i * 0.104, -0.19 + i * 0.007, 0.487 + i * 0.104, -0.184 + i * 0.007, 0.5 + i * 0.084, 0.03 + i * 0.006, 0.44 + i * 0.084, 0.025 + i * 0.006]);
  p.l(IRON, 0.026, [0.37, -0.2, 0.83, -0.17]);
  for (const [x, y] of [[0.49, 0.07], [0.72, 0.095]] as const) { p.o(IRON_D, x, y, 0.062); p.o('#8b949e', x, y, 0.024); }
  const load = seeded(9);
  for (let i = 0; i < 9; i++) {
    const x = 0.44 + (i % 5) * 0.078 + load() * 0.02, y = -0.2 - (i > 4 ? 0.07 : 0) - load() * 0.03, s = 0.05 + load() * 0.018;
    if (crystal) p.p(i % 2 ? '#59d0ea' : '#c9f7ff', [x - s * 0.6, y + s, x - s * 0.4, y - s, x + s * 0.2, y - s * 1.7, x + s * 0.7, y + s]);
    else if (iron) p.p(i % 2 ? '#6b7682' : '#a4644a', [x - s, y + s * 0.5, x - s * 0.5, y - s, x + s * 0.7, y - s * 0.8, x + s, y + s * 0.6]);
    else p.p(i % 2 ? GOLD : '#ffe48a', [x - s, y + s * 0.5, x - s * 0.5, y - s * 0.9, x + s * 0.7, y - s * 0.7, x + s, y + s * 0.6]);
  }
  if (snow) {
    p.s('#f4f9fd', [-0.92, -0.44, -0.66, -0.66, -0.36, -1.0, 0.0, -1.16, 0.3, -1.0, 0.7, -0.98, 0.94, -0.56, 0.6, -0.78, 0.28, -0.86, 0.0, -0.98, -0.36, -0.82, -0.64, -0.54]);
    for (const x of [-0.4, -0.22, 0.05, 0.3]) p.p('#dff0fb', [x - 0.018, -0.54, x + 0.018, -0.54, x, -0.44]);
  }
  tufts(p, 14, 1.0, snow ? ['#c4d3dc', '#e6eef3'] : ['#4d7a33', '#6b9a3f', '#3d6630'], 12);
}
/** Where a mine's flag stands. */
export const MINE_FLAG: readonly [number, number] = [-0.66, -0.62];

/** A sawmill: an open shed under shingles, a water wheel at its end, a log on the bench under the blade, logs and planks stacked. */
export function paintSawmill(p: Pen, snow: boolean): void {
  const cut = '#e6c48a';
  // The wheel: two rims, spokes, paddles.
  p.o(WOOD_D, 0.7, -0.46, 0.44);
  p.o('#2a1d14', 0.7, -0.46, 0.35);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    p.b(css(WOODC, 0.7 + (i % 3) * 0.16), 0.7 + Math.cos(a) * 0.4, -0.46 + Math.sin(a) * 0.4, 0.05, 0.15, 0.01, a + 1.57);
    if (i % 2 === 0) p.l(css(WOODC, 0.95), 0.034, [0.7, -0.46, 0.7 + Math.cos(a) * 0.37, -0.46 + Math.sin(a) * 0.37]);
  }
  p.r(css(WOODC, 1.05), 0.03, 0.7, -0.46, 0.33);
  p.o(IRON_D, 0.7, -0.46, 0.075);
  p.o('#9aa4ae', 0.7, -0.46, 0.035);
  // The shed.
  p.b('#33231a', -0.17, -0.24, 1.16, 0.5);
  for (let i = 0; i < 9; i++) p.b(css(WOODC_D, 0.85 + (i % 3) * 0.16), -0.68 + i * 0.128, -0.36, 0.116, 0.26, 0.004);
  for (const x of [-0.74, -0.17, 0.4]) {
    p.b(css(WOODC_D, 0.8), x + 0.01, -0.22, 0.085, 0.5, 0.01);
    p.b(css(WOODC, 1.05), x - 0.01, -0.22, 0.055, 0.5, 0.01);
  }
  pitched(p, -0.94, 0.6, -0.42, 0.46, 0.3, snow ? [206, 220, 232] : [138, 88, 56], 71, false);
  // The bench, the log, the blade.
  p.b(css(WOODC_D), -0.14, -0.06, 0.9, 0.06, 0.01);
  for (const x of [-0.5, 0.22]) p.l(css(WOODC_D), 0.05, [x, -0.05, x, 0.05]);
  p.b(css(WOODC, 0.72), -0.26, -0.165, 0.62, 0.16, 0.07);
  p.b(css(WOODC, 1.0), -0.26, -0.19, 0.58, 0.05, 0.02);
  p.o(cut, -0.57, -0.165, 0.055, 0.078);
  p.r('#a8783e', 0.012, -0.57, -0.165, 0.03);
  p.o('#8b949e', 0.12, -0.2, 0.16);
  p.o('#dfe5ea', 0.12, -0.2, 0.125);
  p.o(IRON_D, 0.12, -0.2, 0.035);
  // Logs waiting, planks stacked, sawdust.
  for (const [x, y] of [[-1.14, -0.02], [-0.92, -0.02], [-1.03, -0.2], [-0.78, 0.06]] as const) {
    p.o(css(WOODC, 0.66), x, y, 0.115);
    p.o(cut, x, y, 0.078);
    p.r('#b98a50', 0.014, x, y, 0.045);
    p.o('#a8783e', x, y, 0.014);
  }
  for (let j = 0; j < 5; j++) p.b(j % 2 ? '#d9b376' : '#efd09a', 1.02 + (j % 2) * 0.02, 0.06 - j * 0.052, 0.44 - (j % 3) * 0.03, 0.045, 0.004);
  const r = seeded(3);
  for (let i = 0; i < 18; i++) p.o('#ead09a', -0.1 + r() * 0.5, 0.05 + r() * 0.06, 0.018, 0.011);
  tufts(p, 21, 1.0, snow ? ['#c4d3dc', '#e6eef3'] : ['#4d7a33', '#6b9a3f', '#3d6630'], 11);
}
/** Where a sawmill's flag stands: on the gable. */
export const MILL_FLAG: readonly [number, number] = [-0.62, -0.84];

/** A chest by how rich it is: a plain one, a strongbox, a hoard with gold spilling out. */
export function paintChest(p: Pen, tier: number): void {
  const s = 1 + tier * 0.18, x0 = p.x;
  x0.save();
  x0.scale(s, s);
  const r = seeded(12 + tier);
  if (tier > 1) {
    p.s('#a8761c', [-0.52, 0.06, -0.38, -0.08, -0.1, -0.16, 0.2, -0.13, 0.46, -0.05, 0.54, 0.06, 0.2, 0.1, -0.2, 0.1]);
    for (let i = 0; i < 70; i++) {
      const a = r() * 2 - 1, y = 0.06 - r() * 0.16 * (1 - Math.abs(a) * 0.7);
      p.o(['#ffe99a', GOLD, '#d99a2c'][i % 3]!, a * 0.5, y, 0.034, 0.022);
    }
    p.p('#e23f5a', [0.3, -0.05, 0.35, -0.1, 0.4, -0.05, 0.35, 0.0]);
    p.p('#59d0ea', [-0.36, 0.0, -0.32, -0.05, -0.28, 0.0, -0.32, 0.05]);
  }
  p.b(css(WOODC_D, 0.7), 0.01, -0.12, 0.5, 0.28, 0.03);
  for (let i = 0; i < 3; i++) p.b(css(WOODC, 0.86 + i * 0.1), -0.01, -0.03 - i * 0.082, 0.46, 0.074, 0.01);
  p.s(css(WOODC_D, 0.7), [-0.25, -0.24, -0.25, -0.41, -0.15, -0.5, 0.17, -0.5, 0.26, -0.41, 0.26, -0.24]);
  for (let i = 0; i < 3; i++) p.b(css(WOODC, 0.95 + i * 0.12), 0, -0.29 - i * 0.072, 0.46 - i * 0.05, 0.064, 0.015);
  if (tier > 0) p.b('#fff0b0', 0, -0.245, 0.42, 0.022);
  for (const x of [-0.15, 0.15]) {
    p.b('#8a5f14', x + 0.008, -0.23, 0.065, 0.5, 0.01);
    p.b(tier > 0 ? GOLD : '#9aa4ae', x, -0.235, 0.045, 0.49, 0.01);
    for (const y of [-0.05, -0.18, -0.33, -0.44]) p.o('#fff3c4', x, y, 0.012);
  }
  p.b('#8a5f14', 0, -0.235, 0.12, 0.13, 0.02);
  p.b(tier > 0 ? '#ffe07a' : '#c9d0d6', -0.005, -0.24, 0.095, 0.105, 0.02);
  p.o(DARK, 0, -0.25, 0.018);
  p.b(DARK, 0, -0.225, 0.014, 0.045);
  if (tier > 0) for (const [x, y] of [[-0.36, 0.05], [-0.28, 0.08], [0.34, 0.06], [0.27, 0.09], [0.41, 0.03], [-0.42, 0.08]] as const) { p.o('#a8761c', x, y + 0.008, 0.042, 0.026); p.o('#ffe07a', x, y, 0.034, 0.02); }
  x0.restore();
}

/** A lookout: a timber tower on a stone footing, cross-braced, a ladder up it, a roofed platform with a brazier. */
export function paintLookout(p: Pen): void {
  wall(p, -0.4, -0.14, 0.4, 0.05, STONE_COOL, 7, false, 0.09);
  for (const s of [-1, 1]) {
    p.l(css(WOODC_D, 0.7), 0.085, [s * 0.33 + 0.012, -0.1, s * 0.22 + 0.012, -1.06]);
    p.l(css(WOODC, 1), 0.055, [s * 0.33 - 0.006, -0.1, s * 0.22 - 0.006, -1.06]);
  }
  for (const [a, b] of [[-0.14, -0.46], [-0.46, -0.76], [-0.76, -1.02]] as const) {
    p.l(css(WOODC_D, 0.95), 0.036, [-0.31, a, 0.27, b]);
    p.l(css(WOODC, 0.82), 0.036, [0.31, a, -0.27, b]);
    p.l(css(WOODC, 1.05), 0.03, [-0.3, a, 0.3, a]);
  }
  for (const x of [-0.05, 0.07]) p.l('#c99a62', 0.02, [x, 0.04, x, -1.04]);
  for (let i = 0; i < 10; i++) p.l('#c99a62', 0.017, [-0.05, 0.0 - i * 0.105, 0.07, 0.0 - i * 0.105]);
  p.b(css(WOODC_D, 0.6), 0, -1.055, 0.76, 0.09, 0.01);
  for (let i = 0; i < 7; i++) p.b(css(WOODC, 0.82 + (i % 3) * 0.14), -0.3 + i * 0.1, -1.18, 0.09, 0.22, 0.008);
  p.b(css(WOODC, 1.16), 0, -1.29, 0.72, 0.04, 0.01);
  p.b(DARK, 0, -1.38, 0.46, 0.14);
  p.o('#e8832a', 0.1, -1.33, 0.05, 0.05);
  for (const x of [-0.27, 0.27]) p.l(css(WOODC_D), 0.05, [x, -1.24, x, -1.5]);
  pitched(p, -0.46, 0.46, -1.45, 0.3, 0.4, THATCH, 19, true);
  tufts(p, 31, 0.5, ['#4d7a33', '#6b9a3f', '#3d6630'], 8);
}
export const LOOKOUT_FLAG: readonly [number, number] = [0, -1.76];

/** Where wild things have made themselves at home: a hide shelter on poles, a skull on a stake, the bones of their dinners round a fire. */
export function paintDen(p: Pen): void {
  p.p('#3a2c20', [-0.72, 0.02, -0.24, -0.72, 0.28, 0.02]);
  p.p('#8f7350', [-0.7, 0.0, -0.24, -0.68, -0.2, 0.02]);
  p.p('#6a5238', [-0.24, -0.68, 0.24, 0.0, 0.0, 0.02, -0.14, -0.2]);
  for (const pts of [[-0.5, -0.12, -0.32, -0.36], [-0.44, 0.0, -0.3, -0.18], [0.0, -0.22, 0.08, -0.08]]) p.l('#4a3826', 0.016, pts);
  p.p('#a88a60', [-0.42, -0.2, -0.3, -0.24, -0.28, -0.12, -0.4, -0.08]);
  p.p(DARK, [-0.32, 0.02, -0.21, -0.36, -0.05, 0.02]);
  for (const x of [-0.31, -0.24, -0.17]) p.l(WOOD_D, 0.028, [x, -0.84 + Math.abs(x + 0.24) * 0.6, -0.24, -0.6]);
  p.l(WOOD_D, 0.034, [0.46, 0.0, 0.5, -0.5]);
  p.s(BONE, [0.4, -0.58, 0.6, -0.58, 0.58, -0.46, 0.53, -0.39, 0.47, -0.39, 0.42, -0.46]);
  for (const x of [0.46, 0.54]) p.o(DARK, x, -0.51, 0.022, 0.026);
  for (const q of [-1, 1]) p.s(BONE, [0.5 + q * 0.07, -0.57, 0.5 + q * 0.17, -0.62, 0.5 + q * 0.2, -0.78, 0.5 + q * 0.1, -0.66]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283;
    p.o('#6f6a64', 0.22 + Math.cos(a) * 0.15, 0.06 + Math.sin(a) * 0.06, 0.034, 0.026);
  }
  for (const a of [-0.4, 0.4]) p.l('#3d2716', 0.036, [0.22 - a * 0.25, 0.09, 0.22 + a * 0.25, 0.02]);
  for (const pts of [[0.44, 0.08, 0.62, 0.04], [0.5, 0.02, 0.6, 0.11], [-0.06, 0.12, 0.06, 0.09]]) p.l(BONE, 0.028, pts);
}
/** Where its fire burns. */
export const DEN_FIRE: readonly [number, number] = [0.22, 0.03];

/** A lair: broken crags about a black mouth with eyes far back in it, bones before the door, skulls on stakes. The deeper country's is the bigger. */
export function paintLair(p: Pen, tier: number): void {
  const c: RGB = tier >= 2 ? [112, 104, 112] : [140, 130, 122], x0 = p.x;
  x0.save();
  const s = 1 + Math.max(0, tier - 1) * 0.18;
  x0.scale(s, s);
  crag(p, [[-0.46, -0.42, 0.5, 0.86], [0.4, -0.4, 0.54, 0.74], [0.02, -0.5, 0.66, 0.78], [-0.72, 0, 0.6, 0.86], [0.7, 0, 0.6, 0.78], ...(tier >= 2 ? [[0.94, 0, 0.36, 1.16] as const, [-0.98, 0, 0.32, 0.98] as const] : [])], c, 8 + tier);
  // The mouth, toothed with stone above and below.
  p.s('#0f0a09', [-0.4, 0.03, -0.44, -0.34, -0.24, -0.62, 0.06, -0.68, 0.32, -0.46, 0.36, 0.03]);
  p.s('#2a1a16', [-0.24, 0.03, -0.26, -0.24, -0.12, -0.42, 0.06, -0.44, 0.2, -0.28, 0.2, 0.03]);
  for (const [x, y, h] of [[-0.3, -0.5, 0.18], [-0.18, -0.6, 0.24], [-0.04, -0.65, 0.17], [0.1, -0.63, 0.25], [0.23, -0.52, 0.16]] as const) p.p(css(c, 1.12), [x - 0.05, y, x + 0.05, y, x, y + h]);
  for (const [x, h] of [[-0.3, 0.13], [-0.18, 0.09], [0.14, 0.1], [0.26, 0.15]] as const) p.p(css(c, 1.0), [x - 0.05, 0.04, x + 0.05, 0.04, x, 0.04 - h]);
  for (const x of [-0.08, 0.05]) { p.o('#ff8a2a', x, -0.24, 0.034, 0.024); p.o('#fff0a0', x, -0.24, 0.014, 0.017); }
  for (const pts of [[-0.66, 0.1, -0.44, 0.14], [-0.6, 0.17, -0.5, 0.05], [0.36, 0.13, 0.58, 0.08], [-0.12, 0.14, 0.04, 0.12], [0.02, 0.18, 0.16, 0.13]]) p.l(BONE, 0.03, pts);
  for (const [x, h] of [[0.56, 0.5], [-0.62, 0.4]] as const) {
    p.l(WOOD_D, 0.036, [x, 0.08, x, 0.06 - h]);
    p.o(BONE, x, 0.0 - h, 0.08, 0.078);
    p.b(BONE, x, 0.07 - h, 0.08, 0.05, 0.01);
    for (const q of [-0.028, 0.028]) p.o(DARK, x + q, -h, 0.02, 0.024);
  }
  tufts(p, 44, 0.95, ['#5a6a3a', '#7a8a48', '#46562e'], 12);
  x0.restore();
}

/**
 * A barrow: a turfed mound with a stone doorway, and the gleam of what lies inside until someone carries it off.
 * The richer the grave the bigger the mound: a treasure's has a kerb of stones, a relic's has standing stones
 * either side. `look` is the country it stands in (0 meadow, 1 snow, 2 heath); `open` once it is empty.
 */
export function paintBarrow(p: Pen, tier: number, look: number, open: boolean): void {
  const T = look === 1 ? ['#8fa4b8', '#c3d2df', '#eef4f9'] : look === 2 ? ['#7c6430', '#ab8f4a', '#d4bd74'] : ['#3d6630', '#5f8f3f', '#94bd58'], x0 = p.x, s = 1 + tier * 0.16, r = seeded(17 + tier + look * 5);
  x0.save();
  x0.scale(s, s);
  const stone = (x: number, h: number, w: number, cut: boolean) => {
    p.p(css(STONE_COOL, 0.66), [x - w, 0.04, x - w * 0.9, -h * 0.7, x - w * 0.3, -h, x + w * 0.6, -h * 0.93, x + w, 0.04]);
    p.p(css(STONE_COOL, 1.06), [x - w * 0.88, 0.03, x - w * 0.78, -h * 0.68, x - w * 0.26, -h * 0.96, x + w * 0.18, -h * 0.9, x + w * 0.24, 0.03]);
    if (cut) {
      p.r('#5a5650', 0.016, x - w * 0.3, -h * 0.62, w * 0.34, 0, 5);
      p.l('#5a5650', 0.014, [x - w * 0.3, -h * 0.4, x - w * 0.3, -h * 0.18]);
    }
    for (let i = 0; i < 4; i++) p.o('#7d9a4a', x - w * 0.6 + r() * w, -h * (0.5 + r() * 0.4), 0.024, 0.015);
  };
  if (tier === 2) { stone(-1.0, 0.72, 0.13, true); stone(0.99, 0.84, 0.14, true); }
  p.s(T[0]!, [-0.92, 0.04, -0.66, -0.52, -0.3, -0.76, 0.06, -0.82, 0.44, -0.7, 0.7, -0.46, 0.92, 0.04]);
  for (let i = 0; i < 210; i++) {
    const a = r() * 2 - 1, up = Math.sqrt(Math.max(0, 1 - a * a)) * 0.74, y = -r() * up, lit = -a * 0.7 + (-y / 0.74) * 0.8 + (r() - 0.5) * 0.5;
    p.l(T[lit > 0.62 ? 2 : lit > 0.05 ? 1 : 0]!, 0.03, [a * 0.86, y + 0.02, a * 0.86 + (r() - 0.5) * 0.05, y - 0.06]);
  }
  if (tier > 0) for (const x of [-0.82, -0.62, -0.42, 0.42, 0.62, 0.82]) { p.o(css(STONE_COOL, 0.7), x, 0.02, 0.1, 0.07); p.o(css(STONE_COOL, 1.08), x - 0.012, 0.005, 0.078, 0.05); }
  // The doorway.
  p.p('#120c0a', [-0.2, 0.05, -0.2, -0.42, 0.2, -0.42, 0.2, 0.05]);
  if (!open) {
    p.s('#6b4a14', [-0.14, 0.05, -0.12, -0.12, 0, -0.24, 0.12, -0.12, 0.14, 0.05]);
    p.o(GOLD, 0, -0.06, 0.075, 0.085);
    p.o('#fff6cc', -0.01, -0.08, 0.034, 0.04);
  }
  wall(p, -0.33, -0.4, -0.18, 0.05, STONE_COOL, 5, false, 0.14);
  wall(p, 0.18, -0.4, 0.33, 0.05, STONE_COOL, 6, false, 0.14);
  p.p(css(STONE_COOL, 0.6), [-0.42, -0.36, -0.38, -0.54, 0.4, -0.55, 0.43, -0.36]);
  p.p(css(STONE_COOL, 1.12), [-0.4, -0.4, -0.36, -0.52, 0.38, -0.53, 0.4, -0.4]);
  for (const x of [-0.22, 0, 0.22]) p.l('#5a5650', 0.014, [x - 0.04, -0.43, x, -0.49, x + 0.04, -0.43]);
  if (open) { p.p(css(STONE_COOL, 0.62), [0.3, 0.12, 0.36, -0.02, 0.74, 0.02, 0.76, 0.14]); p.p(css(STONE_COOL, 1.05), [0.33, 0.09, 0.38, -0.01, 0.72, 0.03, 0.73, 0.1]); }
  tufts(p, 52 + tier, 0.95, T, 14);
  x0.restore();
}

/** A shrine: a little temple on steps, fluted pillars, and a light in it that teaches a spell to whoever comes to it. */
export function paintShrine(p: Pen): void {
  wall(p, -0.52, -0.1, 0.52, 0.05, STONE_COOL, 3, false, 0.08);
  p.b(css(STONE, 1.12), 0, -0.1, 1.08, 0.045, 0.01);
  p.b(css(STONE, 0.95), 0, -0.165, 0.86, 0.09, 0.01);
  p.b(css(STONE, 1.16), 0, -0.205, 0.9, 0.035, 0.01);
  p.b('#1a2140', 0, -0.52, 0.5, 0.64, 0.02);
  p.s('#2c4a86', [-0.2, -0.22, -0.2, -0.62, 0, -0.8, 0.2, -0.62, 0.2, -0.22]);
  for (const x of [-0.31, 0.31]) {
    p.b(css(STONE, 0.72), x + 0.012, -0.52, 0.15, 0.62, 0.02);
    p.b(css(STONE, 1.08), x - 0.012, -0.52, 0.11, 0.6, 0.02);
    for (const q of [-0.045, -0.01, 0.025]) p.l(css(STONE, 0.76), 0.01, [x + q, -0.28, x + q, -0.76]);
    p.b(css(STONE, 1.2), x, -0.235, 0.19, 0.05, 0.01);
    p.b(css(STONE, 1.2), x, -0.815, 0.2, 0.055, 0.01);
  }
  p.b(css(STONE, 0.9), 0, -0.865, 0.96, 0.07, 0.01);
  p.p(css(STONE, 0.6), [-0.52, -0.89, 0, -1.2, 0.52, -0.89]);
  p.p(css(STONE, 1.14), [-0.48, -0.895, 0, -1.175, 0.02, -0.895]);
  p.p(css(STONE, 0.88), [0.02, -0.895, 0, -1.175, 0.48, -0.895]);
  p.o('#3f78d6', 0, -0.99, 0.055);
  p.o('#bfe6ff', -0.012, -1.0, 0.026);
  p.s('#3bb8e0', [-0.09, -0.24, -0.13, -0.46, -0.03, -0.72, 0.1, -0.48, 0.09, -0.24]);
  p.s('#c6f6ff', [-0.045, -0.28, -0.06, -0.44, -0.01, -0.6, 0.05, -0.44, 0.045, -0.28]);
  for (const x of [-0.46, 0.46]) { p.b('#7a5a3a', x, -0.16, 0.05, 0.09, 0.01); p.o('#ffe07a', x, -0.23, 0.02, 0.034); }
  tufts(p, 61, 0.6, ['#4d7a33', '#6b9a3f', '#3d6630'], 9);
}
/** Where a shrine's light is, for the glow the screen gives it. */
export const SHRINE_LIGHT: readonly [number, number] = [0, -0.46];

/**
 * A dwelling out in the country: a long timber hall under thatch with a wide door, a paddock fence beside it
 * and a signboard on a post. Whoever lives there stands in front of it, as guards do.
 */
export function paintDwelling(p: Pen): void {
  for (const x of [0.52, 0.76, 1.0]) { p.l(css(WOODC_D, 0.7), 0.055, [x + 0.008, 0.04, x + 0.008, -0.32]); p.l(css(WOODC, 1.05), 0.032, [x - 0.004, 0.04, x - 0.004, -0.32]); }
  for (const y of [-0.08, -0.22]) { p.l(css(WOODC_D, 0.7), 0.046, [0.46, y + 0.01, 1.06, y + 0.01]); p.l(css(WOODC, 1.1), 0.026, [0.46, y, 1.06, y]); }
  wall(p, -0.78, -0.1, 0.44, 0.03, STONE_DARK, 3, false, 0.08);
  for (let i = 0; i < 11; i++) p.b(css(WOODC, 0.78 + (i % 4) * 0.1), -0.725 + i * 0.111, -0.26, 0.1, 0.34, 0.006);
  for (const x of [-0.76, -0.42, 0.42]) p.b(css(WOODC_D, 0.85), x, -0.24, 0.06, 0.42, 0.01);
  p.b(DARK, 0.24, -0.25, 0.15, 0.13, 0.01);
  p.b('#e8983a', 0.24, -0.25, 0.115, 0.095);
  p.l(WOOD_D, 0.014, [0.24, -0.31, 0.24, -0.19]);
  pitched(p, -0.94, 0.6, -0.38, 0.54, 0.34, THATCH, 23, true);
  p.p(DARK, [-0.3, 0.04, -0.3, -0.34, 0.06, -0.34, 0.06, 0.04]);
  p.b('#5a3a20', -0.12, -0.1, 0.24, 0.28);
  p.l(css(WOODC, 1.05), 0.05, [-0.32, 0.04, -0.32, -0.37]);
  p.l(css(WOODC, 0.9), 0.05, [0.08, 0.04, 0.08, -0.37]);
  p.l(css(WOODC, 1.15), 0.055, [-0.36, -0.37, 0.12, -0.37]);
  for (const q of [-1, 1]) p.s(BONE, [-0.12 + q * 0.03, -0.44, -0.12 + q * 0.13, -0.48, -0.12 + q * 0.17, -0.62, -0.12 + q * 0.07, -0.52]);
  p.l(css(WOODC_D), 0.05, [-1.04, 0.04, -1.04, -0.78]);
  p.l(css(WOODC_D), 0.036, [-1.06, -0.74, -0.76, -0.74]);
  p.b(css(WOODC_D, 0.7), -0.88, -0.56, 0.3, 0.24, 0.02);
  p.b(css(WOODC, 1.1), -0.885, -0.565, 0.26, 0.2, 0.02);
  p.o(GOLD, -0.885, -0.565, 0.065);
  p.o('#a8761c', -0.885, -0.565, 0.03);
  yard(p, -0.62, 0.12, 5);
  tufts(p, 71, 1.0, ['#4d7a33', '#6b9a3f', '#3d6630'], 14);
}

/** A well: a ring of stones with bright water in it, under a little shingled roof, a bucket on its rope. */
export function paintWell(p: Pen): void {
  p.o(css(STONE_COOL, 0.45), 0, -0.02, 0.47, 0.13);
  wall(p, -0.42, -0.32, 0.42, 0.04, STONE_COOL, 9, true, 0.1);
  p.o(css(STONE_COOL, 0.6), 0, -0.32, 0.46, 0.155);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.283;
    p.b(css(STONE_COOL, 1.0 + (i % 3) * 0.1), Math.cos(a) * 0.385, -0.33 + Math.sin(a) * 0.125, 0.14, 0.075, 0.02, Math.cos(a) * 0.2);
  }
  p.o('#123f5c', 0, -0.325, 0.29, 0.088);
  p.o('#2f94bd', -0.01, -0.315, 0.25, 0.068);
  p.o('#bff0ff', -0.08, -0.33, 0.09, 0.02);
  for (const x of [-0.39, 0.39]) {
    p.b(css(WOODC_D, 0.75), x + 0.01, -0.64, 0.08, 0.74, 0.01);
    p.b(css(WOODC, 1.05), x - 0.01, -0.64, 0.05, 0.74, 0.01);
  }
  p.b(css(WOODC, 0.8), 0, -0.86, 0.72, 0.06, 0.03);
  p.b('#c9a870', 0, -0.86, 0.16, 0.085, 0.03);
  p.l('#c9a870', 0.018, [0, -0.84, 0, -0.54]);
  p.b(css(WOODC, 0.95), 0, -0.48, 0.14, 0.14, 0.02);
  p.l(IRON, 0.018, [-0.07, -0.51, 0.07, -0.51]);
  pitched(p, -0.58, 0.58, -0.96, 0.32, 0.4, [138, 88, 56], 27, false);
  tufts(p, 81, 0.5, ['#4d7a33', '#6b9a3f', '#3d6630'], 9);
}

/** A town's arrow tower, as a battle at its walls has them: courses of stone, a roof in its side's colour, a lit slit to shoot from. */
export function paintTower(p: Pen, team: Banner): void {
  wall(p, -0.34, -1.5, 0.34, 0, STONE, 41, true);
  merlons(p, -0.4, 0.4, -1.5, STONE);
  spire(p, 0, -1.62, 0.4, 0.78, team.main, 42);
  lancet(p, 0, -1.02);
  hanging(p, 0, -0.74, 0.24, 0.42, team);
}
