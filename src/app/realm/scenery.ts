// The country's own things: trees, firs, mountains, rocks. A tree is painted as an illustrator would, a bough of
// leaves at a time; a mountain is not painted at all but raised, as land is (ridges on ridges), and then looked
// at from where the screen stands with the light over its left shoulder.
import type { Pen } from '../toys';
import { seeded } from './noise';

const BARK = '#6d4a2e', BARK_D = '#452c1a', BARK_L = '#8d6540';

/** Dark, middle, light and sunlit, for each kind of leaf. */
type Leaves = readonly [string, string, string, string];
const LEAF: readonly Leaves[] = [
  ['#24502c', '#37753a', '#5a9a44', '#93c457'],
  ['#1f4d3a', '#2f6e4c', '#4c9058', '#80b96a'],
  ['#345420', '#527f2c', '#7ba63a', '#b3cd5a'],
  ['#2a4a24', '#446b2f', '#6a9140', '#a2bd5c'],
];
const AUTUMN: readonly Leaves[] = [
  ['#73341a', '#a9521f', '#d5802c', '#f3b34e'],
  ['#662b1c', '#963d20', '#c4632a', '#e79a45'],
  ['#6d5a1f', '#988029', '#c4a63a', '#ead269'],
  ['#5d2418', '#84301d', '#b34a26', '#db7d3c'],
];

/** Blades of grass at the foot of something, so that it grows out of the ground and does not stand on it. */
export function tufts(p: Pen, seed: number, w: number, colours: readonly string[], n = 7): void {
  const r = seeded(seed);
  for (let i = 0; i < n; i++) {
    const x = (r() * 2 - 1) * w, y = 0.015 + r() * 0.035, h = 0.06 + r() * 0.08, lean = (r() - 0.5) * 0.09;
    p.p(colours[i % colours.length]!, [x - 0.018, y, x + lean, y - h, x + 0.018, y]);
  }
}
const TUFT: Record<number, readonly string[]> = { 0: ['#4d7a33', '#6b9a3f', '#3d6630'], 1: ['#c4d3dc', '#e6eef3', '#aebfca'], 2: ['#a08a42', '#bfa655', '#85713a'] };

/** A broad-leaved tree: `v` picks its shape, `autumn` its colours. */
export function paintTree(p: Pen, v: number, autumn: boolean): void {
  const L = (autumn ? AUTUMN : LEAF)[v % 4]!, r = seeded(31 + v * 17), h = [1, 1.16, 0.94, 1.08][v % 4]!;
  // The trunk, its roots, and two boughs going up into the leaves.
  p.s(BARK_D, [-0.15, 0.03, -0.06, -0.08, -0.055, -0.42 * h, 0.06, -0.42 * h, 0.075, -0.08, 0.17, 0.03, 0.05, 0.0, -0.04, 0.02]);
  p.s(BARK, [-0.1, 0.02, -0.045, -0.1, -0.045, -0.44 * h, 0.025, -0.44 * h, 0.02, -0.1, 0.03, 0.01]);
  p.l(BARK_L, 0.018, [-0.03, -0.08, -0.03, -0.4 * h]);
  p.l(BARK_D, 0.05, [0.02, -0.34 * h, 0.2, -0.56 * h]);
  p.l(BARK_D, 0.045, [-0.02, -0.36 * h, -0.17, -0.54 * h]);
  // Where the boughs are, and how big: [x, y, r].
  const B: readonly (readonly [number, number, number])[] = [
    [[0, -0.78, 0.34], [-0.26, -0.62, 0.23], [0.27, -0.63, 0.23], [-0.13, -0.98, 0.23], [0.15, -0.95, 0.22], [0.02, -0.56, 0.22]],
    [[0, -0.7, 0.29], [-0.18, -0.56, 0.2], [0.2, -0.58, 0.2], [-0.08, -0.95, 0.25], [0.11, -1.0, 0.2], [0.0, -1.16, 0.16]],
    [[-0.12, -0.66, 0.29], [0.2, -0.62, 0.27], [-0.36, -0.58, 0.18], [0.41, -0.58, 0.17], [0.02, -0.86, 0.26], [-0.18, -0.84, 0.18]],
    [[0.05, -0.74, 0.32], [-0.22, -0.66, 0.24], [0.3, -0.7, 0.2], [0.0, -1.0, 0.22], [0.22, -0.92, 0.18], [-0.1, -0.54, 0.18]],
  ][v % 4]! as never;
  // The dark of the crown: ragged at its edge.
  for (const [bx, by, br] of B) {
    p.o(L[0], bx, by * h, br, br * 0.92);
    for (let i = 0; i < 11; i++) {
      const a = r() * 6.283, d = br * (0.86 + r() * 0.2);
      p.o(L[0], bx + Math.cos(a) * d, by * h + Math.sin(a) * d * 0.92, 0.035 + r() * 0.035);
    }
  }
  // Leaves in sprays, from the lowest bough up: each bough a ball, lit from the top left.
  for (const [bx, by, br] of [...B].sort((a, b) => b[1] - a[1])) for (let i = 0; i < 46; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * br * 0.95, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.92;
    const lit = (-x * 0.6 - y * 0.9) / br + (r() - 0.5) * 0.65;
    const c = lit > 0.72 ? L[3] : lit > 0.16 ? L[2] : lit > -0.42 ? L[1] : L[0];
    const s = 0.028 + r() * 0.03;
    p.o(c, bx + x, by * h + y, s * 1.35, s, a);
  }
  tufts(p, 5 + v, 0.18, TUFT[autumn ? 2 : 0]!);
}

/** A fir: boughs hanging in tiers, each a fringe of needles, with snow lying on them in the north. */
export function paintFir(p: Pen, v: number, snow: boolean): void {
  const h = [1, 1.18, 1.06][v % 3]!, r = seeded(90 + v * 13);
  const D = ['#173a2b', '#1b3f2a', '#143529'][v % 3]!, M = ['#27573d', '#2d5f3b', '#235039'][v % 3]!, L = ['#417c54', '#4c8850', '#3b724f'][v % 3]!;
  p.s(BARK_D, [-0.08, 0.03, -0.045, -0.1, -0.04, -0.3, 0.04, -0.3, 0.05, -0.1, 0.1, 0.03]);
  p.l(BARK, 0.03, [-0.015, 0.0, -0.015, -0.28]);
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const y = (-0.17 - i * 0.215) * h, w = 0.4 * (1 - i * 0.165), top = y - 0.36 * h;
    // A bough: its lower edge a fringe.
    const teeth = 9 - i, pts: number[] = [0, top];
    for (let k = 0; k <= teeth; k++) {
      const t = k / teeth, x = w - 2 * w * t, sag = Math.abs(t - 0.5) * 0.05;
      pts.push(x, y + sag + (k % 2 ? 0.055 : -0.02) + (r() - 0.5) * 0.02);
    }
    p.p(D, pts);
    for (let k = 0; k < 26 - i * 3; k++) {
      const t = r(), q = Math.sqrt(r()), x = (t * 2 - 1) * w * q, yy = top + (y - top) * q + (r() - 0.5) * 0.03;
      const lit = -x / w + (r() - 0.5) * 0.9;
      p.l(lit > 0.35 ? L : M, 0.022, [x * 0.86, yy - 0.05, x, yy]);
    }
    if (snow) {
      p.s('#f3f8fc', [-w * 0.82, y - 0.03, -w * 0.4, y - 0.17 * h, 0, top + 0.02, w * 0.32, y - 0.17 * h, w * 0.55, y - 0.06, w * 0.2, y - 0.12, 0, y - 0.07, -w * 0.34, y - 0.11]);
      p.s('#c9d9e8', [w * 0.1, y - 0.15 * h, w * 0.32, y - 0.17 * h, w * 0.55, y - 0.06, w * 0.24, y - 0.1]);
    }
  }
  tufts(p, 40 + v, 0.15, TUFT[snow ? 1 : 0]!, 6);
}

/** Rough ground: boulders in the north and the middle, dry scrub and stones in the south. */
export function paintRock(p: Pen, v: number, look: number): void {
  const rock = look === 1 ? '#a9b2bb' : look === 2 ? '#b08d68' : '#9a948a', dark = look === 1 ? '#747e88' : look === 2 ? '#7c5f43' : '#686259', light = look === 1 ? '#d6dde3' : look === 2 ? '#d2b18a' : '#c0baae';
  const r = seeded(300 + v * 7 + look);
  if (v % 3 === 2 && look !== 1) {
    // A bush, with a stone or two at its foot.
    const L: Leaves = look === 2 ? ['#54521f', '#77742c', '#9e9a3f', '#c9c25f'] : ['#2c4f28', '#467338', '#6a9845', '#9fc35d'];
    for (const [bx, by, br] of [[-0.12, -0.15, 0.17], [0.13, -0.13, 0.15], [0.01, -0.23, 0.14]] as const) {
      p.o(L[0], bx, by, br, br * 0.85);
      for (let i = 0; i < 26; i++) {
        const a = r() * 6.283, d = Math.sqrt(r()) * br, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.85, lit = (-x * 0.6 - y * 0.9) / br + (r() - 0.5) * 0.6;
        p.o(lit > 0.6 ? L[3] : lit > 0.1 ? L[2] : L[1], bx + x, by + y, 0.03, 0.021, a);
      }
    }
    p.s(dark, [0.16, 0.03, 0.17, -0.07, 0.26, -0.1, 0.33, 0.0, 0.3, 0.04]);
    p.s(light, [0.18, -0.01, 0.2, -0.06, 0.25, -0.08, 0.26, -0.01]);
    tufts(p, 60 + v, 0.24, TUFT[look]!, 5);
    return;
  }
  // A boulder in facets: shaded, plain, lit, and a crack or two.
  const stone = (cx: number, cy: number, s: number) => {
    p.p(dark, [cx - 0.3 * s, cy, cx - 0.26 * s, cy - 0.17 * s, cx - 0.09 * s, cy - 0.34 * s, cx + 0.12 * s, cy - 0.35 * s, cx + 0.29 * s, cy - 0.19 * s, cx + 0.34 * s, cy, cx + 0.12 * s, cy + 0.05 * s, cx - 0.16 * s, cy + 0.05 * s]);
    p.p(rock, [cx - 0.29 * s, cy - 0.01 * s, cx - 0.25 * s, cy - 0.16 * s, cx - 0.06 * s, cy - 0.22 * s, cx + 0.08 * s, cy - 0.17 * s, cx + 0.05 * s, cy + 0.04 * s, cx - 0.15 * s, cy + 0.04 * s]);
    p.p(light, [cx - 0.25 * s, cy - 0.17 * s, cx - 0.09 * s, cy - 0.33 * s, cx + 0.11 * s, cy - 0.34 * s, cx + 0.08 * s, cy - 0.18 * s, cx - 0.06 * s, cy - 0.23 * s]);
    p.l(dark, 0.013 * s, [cx - 0.13 * s, cy - 0.2 * s, cx - 0.1 * s, cy - 0.09 * s, cx - 0.16 * s, cy - 0.01 * s]);
    p.l(rock, 0.013 * s, [cx + 0.17 * s, cy - 0.22 * s, cx + 0.15 * s, cy - 0.08 * s, cx + 0.22 * s, cy - 0.02 * s]);
  };
  if (v % 3 === 1) stone(0.29, 0.02, 0.5);
  stone(0, 0, 1);
  if (v % 3 === 0) stone(-0.27, 0.05, 0.36);
  if (look === 1) p.s('#f4f9fc', [-0.24, -0.16, -0.08, -0.35, 0.12, -0.36, 0.27, -0.2, 0.12, -0.25, 0.02, -0.19, -0.1, -0.24]);
  else {
    // Moss on the side the rain comes from, lichen here and there.
    for (let i = 0; i < 7; i++) p.o(look === 2 ? '#a89a4e' : '#7d9a4a', -0.2 + r() * 0.3, -0.33 + r() * 0.12, 0.025 + r() * 0.03, 0.016);
  }
  tufts(p, 70 + v, 0.32, TUFT[look]!, 8);
}

// ---------------------------------------------------------------- mountains

/** How a mountain of each country is coloured: rock in shade and light, a band of other rock in it, what grows at its foot, snow line (0 to 1). */
const STONE = [
  { dark: [66, 64, 82], mid: [128, 120, 116], light: [214, 200, 176], band: [112, 94, 84], foot: [104, 130, 62], snow: 0.6 },
  { dark: [66, 82, 116], mid: [122, 138, 164], light: [206, 216, 226], band: [104, 118, 146], foot: [206, 219, 228], snow: 0.24 },
  { dark: [88, 48, 52], mid: [166, 102, 68], light: [240, 184, 124], band: [138, 74, 54], foot: [170, 146, 82], snow: 1.4 },
] as const;

const PEAKS = new Map<number, HTMLCanvasElement>();
/** Tiles across and up that a mountain's picture covers, and its pixels to a tile. */
const PW = 3.1, PH = 2.95, PU = 124;

/** What a town stands on: a low rise of rock and turf, and the Dwarves' mountain. As `PEAKS`, wider. */
const HILLS: readonly { w: number; h: number; deep: number; flat: number; at: readonly (readonly number[])[] }[] = [
  { w: 5.2, h: 1.7, deep: 2.0, flat: 0.55, at: [[0, -0.1, 0.4, 2.2], [-1.1, 0.0, 0.3, 1.2], [1.2, 0.0, 0.32, 1.2]] },
  { w: 5.2, h: 3.4, deep: 1.9, flat: 1.0, at: [[0.0, -0.25, 2.95, 2.0], [-0.95, -0.1, 1.95, 1.35], [1.0, -0.15, 2.1, 1.35]] },
];

/**
 * What grows and lies about on open ground, none of it higher than a boot: `v` picks a bush in berry, a fern, a
 * stump with its axe-marks, a ring of mushrooms, a fallen log, or a heap of field stones. `look` is the country's.
 */
export function paintBrush(p: Pen, v: number, look: number): void {
  const r = seeded(300 + v * 7 + look * 31), G = look === 1 ? ['#6f8794', '#a9bcc8', '#e8f0f5'] : look === 2 ? ['#7a4a26', '#b0752f', '#dfae52'] : ['#2f5a2c', '#4f8a3a', '#8fc052'];
  if (v === 0) {
    p.o(G[0]!, 0, -0.14, 0.27, 0.17); p.o(G[0]!, -0.14, -0.1, 0.17, 0.12); p.o(G[0]!, 0.16, -0.1, 0.17, 0.12);
    for (let i = 0; i < 64; i++) { const a = r() * 6.283, d = Math.sqrt(r()), x = Math.cos(a) * d * 0.29, y = -0.15 + Math.sin(a) * d * 0.17, up = (-0.15 - y) * 3 - x + (r() - 0.5) * 0.5; p.o(G[up > 0.3 ? 2 : up > -0.12 ? 1 : 0]!, x, y, 0.042, 0.03, r() * 3); }
    if (look !== 1) for (let i = 0; i < 8; i++) p.o(look === 2 ? '#8a5aa8' : i % 2 ? '#d8443a' : '#f0605a', (r() - 0.5) * 0.44, -0.06 - r() * 0.2, 0.02);
  } else if (v === 1) {
    for (let i = 0; i < 11; i++) { const a = -Math.PI * (0.06 + (i / 10) * 0.88), L = 0.3 + r() * 0.1, x = Math.cos(a) * L, y = Math.sin(a) * L * 0.86; p.l(G[0]!, 0.05, [0, 0, x * 0.55, y * 0.75, x, y * 0.82]); p.l(G[i % 2 ? 1 : 2]!, 0.026, [0, -0.01, x * 0.55, y * 0.77, x, y * 0.84]); for (let j = 2; j < 6; j++) { const k = j / 6; p.l(G[1]!, 0.018, [x * k - 0.03, y * k * 0.98, x * k, y * k * 0.96 - 0.03]); } }
  } else if (v === 2) {
    p.s(BARK_D, [-0.24, 0.03, -0.13, -0.05, -0.13, -0.2, 0.14, -0.2, 0.14, -0.05, 0.26, 0.03, 0.08, 0.0, -0.06, 0.02]); p.s(BARK, [-0.12, 0.0, -0.1, -0.19, 0.03, -0.19, 0.02, 0.0]);
    p.o('#a87a48', 0, -0.2, 0.135, 0.06); p.o(look === 1 ? '#f2f6f9' : '#e0b878', -0.005, -0.205, 0.115, 0.047); if (look !== 1) { p.r('#b98a50', 0.012, 0, -0.205, 0.06); p.o('#a87a48', 0, -0.205, 0.018, 0.01); }
    tufts(p, 21, 0.26, TUFT[look] ?? TUFT[0]!, 5);
  } else if (v === 3) {
    for (const [x, y, s] of [[-0.16, -0.01, 1], [0.02, 0.03, 1.25], [0.17, -0.02, 0.85], [0.1, -0.1, 0.7]] as const) { p.b('#e9dfc8', x, y - 0.06 * s, 0.05 * s, 0.12 * s, 0.02); const c = look === 2 ? '#c98a3a' : '#c8402f'; p.s(c, [x - 0.1 * s, y - 0.1 * s, x - 0.07 * s, y - 0.19 * s, x + 0.07 * s, y - 0.19 * s, x + 0.1 * s, y - 0.1 * s]); if (look !== 2) for (const q of [-0.04, 0.03]) p.o('#fff3e0', x + q * s, y - 0.145 * s, 0.013 * s); }
    tufts(p, 23, 0.24, TUFT[look] ?? TUFT[0]!, 6);
  } else if (v === 4) {
    p.l(BARK_D, 0.17, [-0.3, -0.05, 0.28, -0.1]); p.l(BARK, 0.11, [-0.3, -0.08, 0.27, -0.13]); p.l(look === 1 ? '#f2f6f9' : BARK_L, 0.03, [-0.28, -0.115, 0.24, -0.165]); p.o('#a87a48', 0.3, -0.1, 0.05, 0.082); p.o('#e0b878', 0.305, -0.1, 0.034, 0.06); p.l(BARK_D, 0.045, [-0.06, -0.12, -0.14, -0.28]); if (look === 0) for (let i = 0; i < 9; i++) p.o('#6f9a3f', -0.24 + r() * 0.34, -0.12 - r() * 0.03, 0.032, 0.018);
    tufts(p, 24, 0.32, TUFT[look] ?? TUFT[0]!, 7);
  } else {
    const c = look === 2 ? ['#8a6244', '#b98a62', '#e0b88c'] : ['#6f6a64', '#9a958c', '#cfcabf'];
    for (const [x, y, q] of [[-0.13, 0.0, 0.1], [0.1, 0.01, 0.12], [0.0, -0.08, 0.1], [0.22, 0.02, 0.06], [-0.24, 0.02, 0.055]] as const) { p.o(c[0]!, x, y - q * 0.5, q, q * 0.74); p.o(c[1]!, x - q * 0.1, y - q * 0.58, q * 0.82, q * 0.56); p.o(look === 1 ? '#f4f8fb' : c[2]!, x - q * 0.24, y - q * 0.82, q * 0.44, q * 0.24); }
    tufts(p, 25, 0.28, TUFT[look] ?? TUFT[0]!, 5);
  }
}

/** Raises a mountain and looks at it: `v` its shape, `look` its country. Made once and kept. */
function raise(v: number, look: number): HTMLCanvasElement {
  const key = v * 3 + look, had = PEAKS.get(key);
  if (had) return had;
  const hill = v >= 10 ? HILLS[v - 10]! : null, PWt = hill?.w ?? PW, PHt = hill?.h ?? PH, DT = hill?.deep ?? 1.5, flat = hill?.flat ?? 1.18;
  const W = Math.round(PWt * PU), H = Math.round(PHt * PU), D = Math.round(118 * DT), S = STONE[look]!;
  // Noise on a lattice, smoothed: ridged, warped, and added up over five sizes.
  const seed = 1000 + v * 97, hash = (x: number, y: number) => {
    let t = (Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 982451653)) >>> 0;
    t = Math.imul(t ^ (t >>> 13), 1274126177) >>> 0;
    return ((t ^ (t >>> 16)) >>> 0) / 4294967295;
  };
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return (hash(xi, yi) * (1 - ux) + hash(xi + 1, yi) * ux) * (1 - uy) + (hash(xi, yi + 1) * (1 - ux) + hash(xi + 1, yi + 1) * ux) * uy;
  };
  const ridged = (x: number, y: number) => {
    let sum = 0, amp = 0.5, f = 1, carry = 1;
    for (let o = 0; o < 6; o++) {
      // (Each size thrown from a corner of its own, or they all crease along one line.)
      const n = 1 - Math.abs(noise(x * f + o * 17.3 + 3.7, y * f + o * 9.1 + 5.3) * 2 - 1), q = n * n * carry;
      sum += q * amp;
      carry = Math.min(1, q * 1.7);
      f *= 2.03;
      amp *= 0.52;
    }
    return sum;
  };
  // The peaks of this one: where, how high, how broad.
  const P: readonly (readonly number[])[] = hill ? hill.at : [
    [[0.05, -0.1, 2.0, 1.1], [-0.6, 0.05, 1.05, 0.74], [0.72, 0.0, 0.9, 0.68]],
    [[-0.34, -0.1, 1.75, 0.98], [0.42, -0.06, 1.45, 0.92], [0.98, 0.06, 0.62, 0.46]],
    [[0.0, -0.1, 2.15, 1.02], [0.52, 0.04, 1.15, 0.72], [-0.6, 0.06, 0.85, 0.62]],
    [[-0.14, -0.1, 1.8, 1.12], [0.64, -0.02, 1.25, 0.78], [-0.86, 0.04, 0.72, 0.55]],
  ][v % 4]!;
  const hm = new Float32Array(W * D);
  const zs = (j: number) => (j / (D - 1) - 0.5) * DT;
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const x = (i / W - 0.5) * PWt, z = zs(j);
    const wx = x + (noise(x * 2.1 + 9, z * 2.1) - 0.5) * 0.34, wz = z + (noise(x * 2.1, z * 2.1 + 5) - 0.5) * 0.34;
    let h = 0;
    for (const q of P) {
      const d = Math.hypot((wx - q[0]!) / q[3]!, (wz - q[1]!) / (q[3]! * 0.6));
      if (d < 1) h = Math.max(h, q[2]! * (1 - d) ** flat);
    }
    // Ridges bite deepest half way up: a summit stays a summit, and the foot stays on the ground.
    const r = ridged(x * 1.15 + v * 3.17, z * 1.9 + 7), up = Math.min(1, h / 1.7);
    hm[j * W + i] = h <= 0 ? 0 : h * (0.62 + 0.56 * r * (1 - 0.45 * up) + 0.18 * up) + (r - 0.35) * 0.12 * Math.min(1, h * 4);
  }
  const at = (i: number, j: number) => hm[Math.max(0, Math.min(D - 1, j)) * W + Math.max(0, Math.min(W - 1, i))]!;
  // What stands in another's shade: walked toward the light, over the heights.
  const sun = new Float32Array(W * D), cell = PWt / W, deep = DT / (D - 1);
  const lx = -0.62, lz = 0.32, ly = 0.72;
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const h = hm[j * W + i]!;
    let lit = 1;
    if (h > 0) for (let s = 2; s < 46; s += 2) {
      const over = at(Math.round(i + (lx * s * 1.4)), Math.round(j + (lz * s * 1.4 * cell) / deep)) - (h + s * 1.4 * cell * ly * 1.05);
      if (over > 0) lit = Math.min(lit, Math.max(0.12, 1 - over * 9));
    }
    sun[j * W + i] = lit;
  }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x2 = c.getContext('2d')!, id = x2.createImageData(W, H), px = id.data, foot = H - (0.42 * DT / 2 + 0.03) * PU;
  for (let i = 0; i < W; i++) {
    // From the front to the back: each row of land shows only above what is in front of it.
    let top = H;
    for (let j = D - 1; j >= 0 && top > 0; j--) {
      const h = hm[j * W + i]!, base = foot + zs(j) * 0.42 * PU, y1 = Math.max(0, Math.floor(base - h * PU));
      if (h <= 0.004) continue;
      top = Math.min(top, Math.ceil(base) + 1);
      if (y1 >= top) continue;
      const gx = (at(i + 1, j) - at(i - 1, j)) / (2 * cell), gz = (at(i, j + 1) - at(i, j - 1)) / (2 * deep), inv = 1 / Math.sqrt(gx * gx + gz * gz + 1);
      const key = Math.max(0, (-gx * lx + ly - gz * lz) * inv) * sun[j * W + i]!, sky = 0.5 + 0.5 * inv, slope = 1 - inv;
      const X = (i / W - 0.5) * PWt, grain = noise(X * 26, h * 30 + zs(j) * 14) - 0.5, bandAt = Math.sin(h * 17 + noise(X * 2, h * 2) * 5);
      const alt = h / (v === 11 ? 2.75 : 1.7);
      const t = Math.max(0, Math.min(1, key * 1.42 - 0.12)), m = t < 0.5 ? t * 2 : t * 2 - 1, A = t < 0.5 ? S.dark : S.mid, B = t < 0.5 ? S.mid : S.light;
      let R = A[0] + (B[0] - A[0]) * m, G = A[1] + (B[1] - A[1]) * m, Bl = A[2] + (B[2] - A[2]) * m;
      const bk = bandAt > 0.55 ? 0.35 : 0;
      R += (S.band[0] * (0.55 + 0.7 * t) - R) * bk;
      G += (S.band[1] * (0.55 + 0.7 * t) - G) * bk;
      Bl += (S.band[2] * (0.55 + 0.7 * t) - Bl) * bk;
      // Grass and scree climb a little way up; snow lies where it is high and not too steep.
      const green = Math.max(0, Math.min(1, ((v === 10 ? 0.7 : 0.2) - h) * 7 + grain * 1.2)) * (slope < (v === 10 ? 0.42 : 0.62) ? 1 : v === 10 ? 0.12 : 0.4);
      R += (S.foot[0] * (0.5 + 0.62 * t) - R) * green;
      G += (S.foot[1] * (0.5 + 0.62 * t) - G) * green;
      Bl += (S.foot[2] * (0.5 + 0.62 * t) - Bl) * green;
      const snow = Math.max(0, Math.min(1, (alt - S.snow + grain * 0.22 + (0.5 - slope) * 0.34) * 9));
      if (snow > 0) {
        const l = 0.42 + 0.62 * t;
        R += (Math.min(255, 262 * l - (1 - t) * 26) - R) * snow;
        G += (Math.min(255, 264 * l - (1 - t) * 12) - G) * snow;
        Bl += (Math.min(255, 262 * l + (1 - t) * 24) - Bl) * snow;
      }
      const k = (0.82 + 0.2 * sky) * (1 + grain * 0.2);
      // The foot fades into the ground it stands on.
      const a = Math.min(1, h * 13);
      for (let y = y1; y < top; y++) {
        const q = (y * W + i) * 4;
        px[q] = R * k;
        px[q + 1] = G * k;
        px[q + 2] = Bl * k + (1 - t) * 8;
        px[q + 3] = 255 * Math.min(1, a);
      }
      top = y1;
    }
  }
  x2.putImageData(id, 0, 0);
  PEAKS.set(key, c);
  return c;
}

/** A mountain. `v` picks its shape; `look` 0 grey rock with a snow cap, 1 snowbound, 2 red rock of the south. */
export function paintPeak(p: Pen, v: number, look: number): void {
  const c = raise(v, look);
  p.x.imageSmoothingEnabled = true;
  p.x.imageSmoothingQuality = 'high';
  p.x.drawImage(c, -PW / 2, -PH + 0.34, PW, PH);
}

/** What a town stands on: 0 a low rise, 1 the Dwarves' mountain. Its foot is a little below the point it stands on. */
export function paintHill(p: Pen, v: number, look: number): void {
  const H = HILLS[v]!;
  p.x.imageSmoothingEnabled = true;
  p.x.imageSmoothingQuality = 'high';
  p.x.drawImage(raise(10 + v, look), -H.w / 2, -H.h + 0.42 * H.deep / 2 + 0.03 + (v === 0 ? 0.12 : -0.12), H.w, H.h);
}
