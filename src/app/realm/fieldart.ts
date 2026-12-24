// What stands on a field of hexes and is not a creature: walls and gates, thorns, the marks of a shell. Painted
// standing on (0, 0) in hexes' widths, like everything the ToyBox finishes.
import type { Pen } from '../toys';
import type { Banner } from './palette';
import { DARK, IRON, IRON_D, STONE, STONE_COOL, WOOD, WOOD_D, WOODC, WOODC_D, css, hanging, merlons, wall } from './places';
import { seeded } from './noise';

/** One hex's length of a town's wall: stakes at its first level, dressed stone after; `worn` is how battered it is, 0 to 2. */
export function paintWallPiece(p: Pen, level: number, worn: number, v: number): void {
  const r = seeded(71 + v * 13 + level);
  if (level <= 1) {
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
      const x = -0.42 + i * 0.168 + row * 0.06, h = 0.86 + r() * 0.16 - row * 0.1 - (worn > 0 && r() < worn * 0.32 ? 0.42 : 0), y = row * 0.1 - 0.02, c = (0.82 + r() * 0.4) * (row === 0 ? 0.72 : 1);
      p.p(css(WOODC_D, c), [x - 0.075, y, x - 0.075, y - h + 0.12, x, y - h, x + 0.075, y - h + 0.12, x + 0.075, y]);
      p.p(css(WOODC, c), [x - 0.055, y - 0.02, x - 0.055, y - h + 0.13, x - 0.01, y - h + 0.03, x + 0.03, y - h + 0.13, x + 0.03, y - 0.02]);
    }
    p.l(WOOD_D, 0.07, [-0.5, -0.36, 0.52, -0.34]);
    p.l('#c9a468', 0.03, [-0.5, -0.375, 0.52, -0.355]);
    return;
  }
  const c = level === 2 ? STONE_COOL : STONE, top = level === 2 ? -0.86 : -1.02;
  wall(p, -0.48, top, 0.48, 0.1, c, 23 + v * 5 + level, false, 0.13);
  merlons(p, -0.5, 0.5, top, c, 0.15);
  if (worn > 0) {
    // Cracks, and a bite out of the top.
    p.l('#2a221c', 0.035, [-0.1, top, 0.02, top + 0.3, -0.12, top + 0.52, 0.0, 0.0]);
    if (worn > 1) { p.p('#2a221c', [0.08, top - 0.18, 0.5, top - 0.18, 0.5, top + 0.26, 0.24, top + 0.16]); for (let i = 0; i < 5; i++) p.b(css(c, 0.7 + r() * 0.4), -0.3 + r() * 0.8, 0.12 + r() * 0.06, 0.12, 0.09, 0.02, r()); }
  }
}

/** The gate: a leaf of oak between two posts, banded with iron, with its people's colours over it. */
export function paintGate(p: Pen, level: number, worn: number, team: Banner): void {
  if (level <= 1) {
    for (const x of [-0.42, 0.42]) { p.b(css(WOODC_D, 0.7), x, -0.55, 0.2, 1.24, 0.03); p.b(css(WOODC), x - 0.02, -0.57, 0.13, 1.2, 0.03); }
    p.b(css(WOODC_D, 0.7), 0, -1.12, 1.1, 0.16, 0.02); p.b(css(WOODC, 1.1), 0, -1.14, 1.06, 0.09, 0.02);
  } else {
    const c = level === 2 ? STONE_COOL : STONE;
    for (const x of [-0.43, 0.43]) { wall(p, x - 0.15, -1.2, x + 0.15, 0.1, c, 61 + Math.round(x * 10), true, 0.13); merlons(p, x - 0.18, x + 0.18, -1.2, c, 0.1); }
    wall(p, -0.3, -1.12, 0.3, -0.86, c, 67, false, 0.13); merlons(p, -0.3, 0.3, -1.12, c, 0.1);
  }
  p.b(DARK, 0, -0.42, 0.62, 0.96, 0.04);
  for (let i = 0; i < 5; i++) p.b(i % 2 ? WOOD : '#9a683e', -0.24 + i * 0.12, -0.41, 0.108, 0.88, 0.01);
  for (const y of [-0.7, -0.4, -0.12]) { p.b(IRON_D, 0, y, 0.6, 0.075, 0.01); p.b(IRON, 0, y - 0.012, 0.6, 0.035, 0.01); for (const x of [-0.22, 0, 0.22]) p.o('#b9c2cb', x, y - 0.01, 0.02); }
  if (worn > 0) { p.l(DARK, 0.05, [-0.2, -0.84, -0.06, -0.5, -0.16, -0.2]); if (worn > 1) { p.p(DARK, [0.05, -0.62, 0.26, -0.5, 0.2, -0.2, 0.06, -0.28]); p.l(DARK, 0.045, [0.2, -0.86, 0.1, -0.6]); } }
  hanging(p, 0, -1.02, 0.26, 0.3, team);
}

/** What is left where a wall or a gate has been broken down: stones and splinters, easily stepped over. */
export function paintRubble(p: Pen, level: number, v: number): void {
  const r = seeded(91 + v);
  for (let i = 0; i < 12; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 0.42, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.5;
    if (level <= 1) p.b(css(WOODC, 0.7 + r() * 0.5), x, y, 0.3, 0.06, 0.01, r() * 3);
    else p.b(css(level === 2 ? STONE_COOL : STONE, 0.65 + r() * 0.5), x, y, 0.1 + r() * 0.09, 0.08 + r() * 0.05, 0.02, r() * 3);
  }
}

/** A hex of the Wall of Thorns: canes as thick as an arm, and hooks on them. */
export function paintThorns(p: Pen, v: number): void {
  const r = seeded(131 + v * 7);
  for (let i = 0; i < 9; i++) {
    const x = -0.42 + r() * 0.84, up = 0.45 + r() * 0.55, lean = (r() - 0.5) * 0.7, y = -r() * 0.12 + 0.1;
    const cane = [x, y, x + lean * 0.3, y - up * 0.55, x + lean, y - up, x + lean * 1.5, y - up * 0.75];
    p.l('#18260f', 0.085, cane);
    p.l(i % 3 === 0 ? '#6f9a3c' : i % 3 === 1 ? '#55802f' : '#456b28', 0.05, cane);
    for (let k = 0; k < 4; k++) { const t = 0.2 + k * 0.2, hx = x + lean * t * 0.8, hy = y - up * t, s = k % 2 ? 1 : -1; p.l('#eadfb2', 0.026, [hx, hy, hx + s * 0.09, hy - 0.05]); }
  }
  for (let i = 0; i < 4; i++) p.o('#b4304a', -0.3 + r() * 0.6, -0.2 - r() * 0.45, 0.04);
}

/** A rise in the ground: a low knoll of turf with stone showing through. */
export function paintRise(p: Pen, look: number, v: number): void {
  const c = look === 1 ? ['#8f9cab', '#dbe6ef', '#f7fbff'] : look === 2 ? ['#6d5a26', '#a58a3c', '#d0b45a'] : ['#3d5a22', '#6c8f38', '#93b552'], r = seeded(17 + v);
  p.s(c[0]!, [-0.56, 0.24, -0.46, -0.04, -0.2, -0.24, 0.2, -0.24, 0.46, -0.04, 0.56, 0.24, 0.2, 0.36, -0.2, 0.36]);
  p.s(c[1]!, [-0.5, 0.2, -0.4, -0.06, -0.18, -0.22, 0.18, -0.22, 0.4, -0.06, 0.48, 0.18, 0.18, 0.28, -0.18, 0.28]);
  p.s(c[2]!, [-0.34, 0.02, -0.16, -0.17, 0.16, -0.17, 0.32, 0.0, 0.1, 0.07, -0.12, 0.08]);
  for (let i = 0; i < 6; i++) p.o(css([150, 142, 130], 0.8 + r() * 0.4), -0.4 + r() * 0.8, 0.14 + r() * 0.12, 0.05 + r() * 0.03, 0.035);
}
