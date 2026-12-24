// Folk and beasts: the bodies every soldier, hero and monster is made of. A figure stands on (0, 0), up as minus
// y, facing right, a man about four fifths of a tile tall. Flat colours only: the toy box gives them their light.
import type { Pen } from '../toys';
import { seeded } from './noise';
import { BONE, GOLD, INK, type Banner } from './palette';

export const STEEL = '#aeb7c1', STEEL_D = '#6c7681', WOOD = '#8a5a34', WOOD_D = '#54341c', SKIN = '#e6b38a', LEATHER = '#6b4528', LEATHER_D = '#432a18';

/** A colour made darker (under 1) or lighter (over 1), a little warmer as it lightens. */
export function tone(c: string, k: number): string {
  const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const to = v.map((q, i) => (k <= 1 ? q * k : q + (255 - q) * (k - 1) * (i === 2 ? 0.8 : 1)));
  return `#${to.map((q) => Math.max(0, Math.min(255, Math.round(q))).toString(16).padStart(2, '0')).join('')}`;
}

/** Runs a painter at a scale, about the foot. */
export function scaled(p: Pen, s: number, fn: () => void): void {
  p.x.save();
  p.x.scale(s, s);
  fn();
  p.x.restore();
}

/** Spots of a colour scattered over an oval: hide, scales, dapples. */
export function mottle(p: Pen, seed: number, cx: number, cy: number, rx: number, ry: number, c: string, n: number, size = 0.02, rot = 0): void {
  const r = seeded(seed), co = Math.cos(rot), si = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 0.86, x = Math.cos(a) * d * rx, y = Math.sin(a) * d * ry, s = size * (0.6 + r() * 0.8);
    p.o(c, cx + x * co - y * si, cy + x * si + y * co, s * 1.25, s);
  }
}

/** A blade from hilt to point, its edge catching the light. */
function blade(p: Pen, x0: number, y0: number, x1: number, y1: number, w: number, c = STEEL): void {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = (-dy / L) * w, ny = (dx / L) * w, tx = x0 + dx * 0.86, ty = y0 + dy * 0.86;
  p.p(tone(c, 0.72), [x0 + nx, y0 + ny, tx + nx * 0.9, ty + ny * 0.9, x1, y1, tx - nx * 0.9, ty - ny * 0.9, x0 - nx, y0 - ny]);
  p.p(tone(c, 1.5), [x0 - nx * 0.1, y0 - ny * 0.1, tx, ty, x1, y1, tx - nx * 0.9, ty - ny * 0.9, x0 - nx, y0 - ny]);
}

export interface Person {
  s?: number;
  skin?: string;
  tunic: string;
  tunicD: string;
  legs?: string;
  hat?: 'helm' | 'hood' | 'kettle' | 'hair' | 'bare' | 'crown' | 'skull' | 'feathers';
  hatC?: string;
  weapon?: 'sword' | 'bow' | 'pike' | 'club' | 'spear' | 'lance' | 'halberd' | 'staff' | 'blade' | 'axe' | 'gun' | 'rifle' | 'rock' | 'none';
  /** A plume on a helm, in this colour. */
  plume?: string;
  shield?: Banner;
  cape?: string;
  /** How stout: 1 is a man. */
  bulk?: number;
  /** 0 standing, 1 and 2 the two halves of a stride. */
  pose?: number;
  ears?: boolean;
  tusks?: boolean;
  /** Seated on a mount: no far leg, the near one astride, and it sits this high. */
  seat?: number;
  /** One of the lizardfolk: a muzzle and a tail, and spines down the back of its head in this colour. */
  lizard?: string;
  /** A beard down to the belt, in this colour. */
  beard?: string;
  /** Horns on a helm. */
  horns?: boolean;
  /** Goggles pushed up on a cap. */
  goggles?: boolean;
  /** Robes to the ground instead of a tunic and boots. */
  robe?: boolean;
}

/** A figure seen from the side and a little from the front, facing right. */
export function person(p: Pen, o: Person): void {
  const s = o.s ?? 1, k = o.bulk ?? 1, pose = o.pose ?? 0, skin = o.skin ?? SKIN, legs = o.legs ?? LEATHER;
  const T = o.tunic, Td = o.tunicD, plate = T === STEEL, bare = T === skin, mailed = plate || o.hat === 'helm' || o.hat === 'kettle';
  scaled(p, s, () => {
    p.x.translate(0, -(o.seat ?? 0));
    const flap = pose === 1 ? 0.07 : pose === 2 ? 0.02 : 0;
    if (o.cape) {
      p.s(tone(o.cape, 0.6), [0.02, -0.63, -0.17, -0.6, -0.27 - flap, -0.32, -0.36 - flap, -0.06, -0.24 - flap, -0.1, -0.13, -0.05, -0.02, -0.12, 0.02, -0.4]);
      p.s(o.cape, [0.0, -0.62, -0.14, -0.58, -0.2 - flap * 0.8, -0.32, -0.28 - flap, -0.1, -0.16, -0.12, -0.06, -0.16, 0.0, -0.4]);
      p.l(tone(o.cape, 0.7), 0.018, [-0.1, -0.54, -0.17 - flap * 0.6, -0.3, -0.21 - flap, -0.12]);
      p.l(tone(o.cape, 1.35), 0.014, [-0.05, -0.56, -0.1 - flap * 0.4, -0.32, -0.12 - flap * 0.6, -0.16]);
    }
    if (o.lizard) {
      p.s(tone(skin, 0.7), [-0.04, -0.42, -0.28, -0.36, -0.48, -0.17 - flap * 0.6, -0.54, -0.1, -0.28, -0.18, -0.06, -0.24]);
      p.s(skin, [-0.04, -0.42, -0.26, -0.36, -0.44, -0.2 - flap * 0.6, -0.26, -0.25, -0.06, -0.3]);
    }
    // A leg: thigh, shin, boot with its cuff and toe.
    const leg = (hx: number, fx: number, dim: number) => {
      const c = tone(legs, dim), boot = tone(plate ? STEEL_D : bare ? skin : LEATHER_D, plate || bare ? dim : dim * 1.1), kx = (hx + fx) / 2 + 0.025 + Math.abs(fx - hx) * 0.12;
      p.l(c, 0.115 * Math.min(1.25, k), [hx, -0.29, kx, -0.17]);
      p.l(c, 0.09 * Math.min(1.25, k), [kx, -0.17, fx, -0.07]);
      p.p(boot, [fx - 0.052, -0.15, fx + 0.05, -0.15, fx + 0.055, -0.065, fx + 0.12, -0.045, fx + 0.13, 0.008, fx - 0.058, 0.008]);
      p.b(tone(plate ? STEEL : bare ? skin : LEATHER, dim * (bare ? 0.9 : 1.25)), fx, -0.15, 0.118, 0.034, 0.012);
      if (plate) p.o(tone(STEEL, 1.15 * dim), kx + 0.012, -0.175, 0.045, 0.04);
    };
    if (o.robe) {
      p.p(tone(Td, 0.72), [-0.1, -0.36, 0.1, -0.36, 0.17 + flap * 0.4, 0.01, -0.2 - flap * 0.5, 0.01]);
      p.p(Td, [-0.02, -0.36, 0.1, -0.36, 0.16 + flap * 0.4, 0.0, 0.02, 0.0]);
      for (const x of [-0.1, -0.02, 0.07]) p.l(tone(Td, 0.6), 0.014, [x * 0.6, -0.3, x * 1.5, 0.0]);
      p.l(GOLD, 0.02, [-0.19 - flap * 0.5, -0.02, 0.165 + flap * 0.4, -0.02]);
    } else if (o.seat === undefined) {
      const back = pose === 1 ? -0.16 : pose === 2 ? 0.05 : -0.07, front = pose === 1 ? 0.15 : pose === 2 ? -0.05 : 0.07;
      leg(-0.05 * k, back, 0.72);
      leg(0.05 * k, front, 1);
    } else {
      // A rider's near leg: thigh along the saddle, boot in the stirrup.
      p.l(legs, 0.115, [0, -0.29, 0.13, -0.2]);
      p.l(legs, 0.085, [0.13, -0.2, 0.09, -0.06]);
      p.p(plate ? STEEL_D : LEATHER_D, [0.04, -0.1, 0.135, -0.1, 0.14, -0.02, 0.2, 0.0, 0.2, 0.045, 0.03, 0.045]);
      if (plate) p.o(tone(STEEL, 1.15), 0.135, -0.2, 0.05, 0.045);
      p.l(GOLD, 0.016, [0.02, 0.055, 0.21, 0.055]);
    }
    // The far arm, behind the body.
    if (o.weapon === 'bow') p.l(tone(Td, 0.8), 0.075, [0.0, -0.55, 0.2, -0.52]);
    // The body: chest, waist, skirt or loincloth, belt.
    if (bare) {
      p.s(tone(skin, 0.72), [-0.17 * k, -0.6, 0.12 * k, -0.64, 0.17 * k, -0.42, 0.13 * k, -0.26, -0.13 * k, -0.26, -0.16 * k, -0.42]);
      p.s(skin, [-0.12 * k, -0.6, 0.12 * k, -0.62, 0.16 * k, -0.42, 0.11 * k, -0.28, -0.07 * k, -0.28, -0.1 * k, -0.42]);
      p.o(tone(skin, 1.18), 0.06 * k, -0.53, 0.062 * k, 0.045);
      p.l(tone(skin, 0.62), 0.014, [0.0, -0.49, 0.06 * k, -0.475, 0.12 * k, -0.5]);
      p.l(tone(skin, 0.62), 0.012, [0.07 * k, -0.47, 0.065 * k, -0.34]);
      p.o(tone(skin, 0.6), 0.07 * k, -0.34, 0.012);
      p.p(LEATHER_D, [-0.15 * k, -0.31, 0.14 * k, -0.31, 0.12 * k, -0.17, 0.05 * k, -0.11, 0, -0.18, -0.08 * k, -0.12, -0.14 * k, -0.19]);
      p.p(LEATHER, [-0.07 * k, -0.31, 0.08 * k, -0.31, 0.06 * k, -0.15, 0.01, -0.2, -0.05 * k, -0.15]);
      p.b('#3a2a1a', 0, -0.31, 0.3 * k, 0.045, 0.01);
      p.o(BONE, 0.07 * k, -0.305, 0.035, 0.032);
      for (const q of [-0.012, 0.012]) p.o(INK, 0.07 * k + q, -0.31, 0.008);
      p.l(LEATHER_D, 0.032, [-0.13 * k, -0.6, 0.1 * k, -0.32]);
    } else {
      if (!o.robe) {
        p.p(tone(Td, 0.72), [-0.13 * k, -0.37, 0.125 * k, -0.37, 0.165 * k, -0.185, 0.07 * k, -0.215, 0.0, -0.18, -0.07 * k, -0.215, -0.165 * k, -0.18]);
        p.p(mailed && !plate ? Td : tone(Td, 1.05), [-0.02, -0.37, 0.125 * k, -0.37, 0.155 * k, -0.2, 0.07 * k, -0.225, 0.01, -0.19]);
      }
      p.p(Td, [-0.165 * k, -0.555, -0.08 * k, -0.625, 0.08 * k, -0.625, 0.16 * k, -0.555, 0.135 * k, -0.42, 0.125 * k, -0.345, -0.125 * k, -0.345, -0.14 * k, -0.42]);
      p.p(T, [-0.085 * k, -0.61, 0.08 * k, -0.615, 0.15 * k, -0.55, 0.125 * k, -0.42, 0.115 * k, -0.35, -0.045 * k, -0.35, -0.06 * k, -0.44]);
      if (k > 1.2) p.o(T, 0.045 * k, -0.42, 0.12 * k, 0.1);
      if (plate) {
        p.p(tone(STEEL, 1.35), [0.02 * k, -0.6, 0.075 * k, -0.6, 0.11 * k, -0.52, 0.08 * k, -0.44, 0.04 * k, -0.46]);
        p.l(STEEL_D, 0.014, [0.03 * k, -0.6, 0.045 * k, -0.37]);
        p.l(GOLD, 0.018, [-0.08 * k, -0.605, 0.0, -0.59, 0.08 * k, -0.61]);
      } else {
        p.l(tone(T, 1.4), 0.02, [-0.075 * k, -0.6, 0.0, -0.57, 0.075 * k, -0.6]);
        p.l(tone(Td, 0.8), 0.012, [0.03 * k, -0.56, 0.035 * k, -0.37]);
      }
      p.b(LEATHER_D, 0, -0.355, 0.265 * k, 0.05, 0.012);
      p.b(GOLD, 0.06 * k, -0.355, 0.05, 0.05, 0.01);
      p.b(LEATHER_D, 0.06 * k, -0.355, 0.022, 0.024);
      if (o.weapon !== 'none' && !o.seat) p.b(LEATHER, -0.07 * k, -0.32, 0.055, 0.07, 0.012);
    }
    if (o.shield) {
      // A kite shield: a steel rim, its side's field, a pale cross and a gilt boss.
      const X = -0.13 * Math.sqrt(k);
      p.s(tone(STEEL_D, 0.85), [X - 0.16, -0.62, X, -0.67, X + 0.15, -0.62, X + 0.15, -0.38, X + 0.02, -0.17, X - 0.15, -0.36]);
      p.s(o.shield.main, [X - 0.125, -0.6, X, -0.63, X + 0.115, -0.6, X + 0.115, -0.39, X + 0.01, -0.215, X - 0.115, -0.375]);
      p.l(o.shield.light, 0.03, [X, -0.605, X + 0.004, -0.26]);
      p.l(o.shield.light, 0.03, [X - 0.095, -0.5, X + 0.095, -0.5]);
      p.o('#9a6f14', X, -0.5, 0.045);
      p.o('#ffe28a', X - 0.006, -0.506, 0.03);
    }
    // Neck and head: a jaw, a nose, an ear, an eye with white in it.
    const hs = tone(skin, 0.74);
    p.b(hs, 0.0, -0.625, 0.1, 0.09, 0.02);
    p.o(skin, 0.012, -0.72, 0.11, 0.115);
    if (!o.lizard) {
      p.s(skin, [-0.04, -0.7, 0.115, -0.7, 0.13, -0.625, 0.06, -0.585, -0.02, -0.62]);
      p.p(tone(skin, 1.1), [0.098, -0.745, 0.158, -0.692, 0.1, -0.675]);
      p.o(hs, -0.032, -0.71, 0.026, 0.036);
    }
    if (o.ears) {
      p.p(hs, [-0.02, -0.76, -0.25, -0.86, -0.05, -0.66]);
      p.p(tone(skin, 1.15), [-0.04, -0.745, -0.2, -0.82, -0.055, -0.69]);
    }
    if (o.lizard) {
      p.p(o.lizard, [0.0, -0.83, -0.11, -0.97, -0.07, -0.79, -0.22, -0.86, -0.11, -0.71, -0.23, -0.7, -0.09, -0.6]);
      p.s(skin, [0.03, -0.79, 0.19, -0.775, 0.3, -0.7, 0.23, -0.63, 0.04, -0.635]);
      p.s(tone(skin, 1.25), [0.06, -0.77, 0.18, -0.76, 0.26, -0.71, 0.14, -0.715]);
      p.l(INK, 0.014, [0.11, -0.667, 0.27, -0.685]);
      for (const x of [0.17, 0.22]) p.p(BONE, [x - 0.01, -0.672, x + 0.014, -0.675, x + 0.004, -0.645]);
      p.o(INK, 0.262, -0.715, 0.008);
    }
    const hc = o.hatC ?? STEEL, hd = tone(hc, 0.62), hl = tone(hc, 1.38);
    switch (o.hat ?? 'hair') {
      case 'helm':
        if (o.plume) {
          p.s(tone(o.plume, 0.65), [0.02, -0.86, -0.02, -1.06, -0.2, -1.1, -0.34, -0.96, -0.34, -0.76, -0.24, -0.84, -0.12, -0.84]);
          p.s(o.plume, [0.02, -0.88, -0.02, -1.04, -0.18, -1.07, -0.29, -0.94, -0.2, -0.93, -0.1, -0.87]);
          p.l(tone(o.plume, 1.4), 0.016, [0.0, -0.92, -0.1, -1.0, -0.22, -0.98]);
        }
        if (o.horns) for (const q of [-1, 1]) {
          p.s('#b7a884', [q * 0.08, -0.85, q * 0.2 + 0.01, -0.88, q * 0.27 + 0.01, -1.06, q * 0.16 + 0.01, -0.95, q * 0.05, -0.9]);
          p.s('#f4ead0', [q * 0.09, -0.87, q * 0.18 + 0.01, -0.9, q * 0.25 + 0.01, -1.03, q * 0.14 + 0.01, -0.94]);
        }
        p.s(hd, [-0.125, -0.66, -0.13, -0.82, -0.04, -0.89, 0.08, -0.885, 0.15, -0.8, 0.14, -0.73, 0.0, -0.74, -0.02, -0.63]);
        p.s(hc, [-0.08, -0.72, -0.08, -0.82, 0.0, -0.875, 0.09, -0.86, 0.135, -0.79, 0.12, -0.75, 0.0, -0.755]);
        p.s(hl, [-0.03, -0.8, 0.01, -0.86, 0.07, -0.855, 0.09, -0.82, 0.03, -0.81]);
        p.l(GOLD, 0.024, [-0.115, -0.745, 0.145, -0.765]);
        p.p(hc, [-0.06, -0.74, 0.03, -0.74, 0.045, -0.64, -0.01, -0.6, -0.055, -0.63]);
        p.p(hd, [0.095, -0.765, 0.135, -0.768, 0.14, -0.67, 0.115, -0.66]);
        break;
      case 'kettle':
        p.s(hd, [-0.1, -0.76, -0.09, -0.88, 0.01, -0.92, 0.12, -0.88, 0.13, -0.76]);
        p.s(hc, [-0.06, -0.78, -0.05, -0.87, 0.01, -0.905, 0.1, -0.87, 0.11, -0.78]);
        p.l(hd, 0.016, [0.01, -0.91, 0.02, -0.79]);
        p.o(hd, 0.012, -0.77, 0.205, 0.052);
        p.o(hc, 0.005, -0.782, 0.19, 0.038);
        p.l(LEATHER_D, 0.014, [-0.03, -0.75, 0.02, -0.6]);
        break;
      case 'hood':
        p.s(hd, [-0.16, -0.56, -0.17, -0.8, -0.1, -0.9, 0.04, -0.93, 0.13, -0.84, 0.1, -0.79, 0.02, -0.78, -0.03, -0.7, 0.0, -0.58]);
        p.s(hc, [-0.12, -0.62, -0.13, -0.79, -0.06, -0.88, 0.04, -0.905, 0.11, -0.845, 0.03, -0.82, -0.05, -0.77, -0.06, -0.62]);
        p.l(hl, 0.018, [0.11, -0.835, 0.03, -0.8, -0.03, -0.72, -0.01, -0.6]);
        break;
      case 'crown':
        p.s('#5a3a22', [-0.12, -0.66, -0.12, -0.82, 0.01, -0.86, 0.11, -0.81, 0.03, -0.78, -0.02, -0.7]);
        p.p('#9a6f14', [-0.105, -0.79, -0.115, -0.93, -0.05, -0.855, 0.01, -0.97, 0.07, -0.855, 0.13, -0.93, 0.125, -0.79]);
        p.p('#ffe07a', [-0.09, -0.81, -0.095, -0.89, -0.045, -0.835, 0.01, -0.93, 0.065, -0.835, 0.11, -0.89, 0.108, -0.81]);
        p.o('#d8443a', 0.01, -0.825, 0.018);
        break;
      case 'hair': {
        const h = o.beard ?? '#5a3a22';
        p.s(tone(h, 0.75), [-0.125, -0.64, -0.135, -0.82, -0.04, -0.87, 0.07, -0.86, 0.125, -0.79, 0.05, -0.78, -0.02, -0.72, -0.05, -0.64]);
        p.s(tone(h, 1.15), [-0.08, -0.74, -0.08, -0.82, 0.0, -0.855, 0.08, -0.835, 0.0, -0.81]);
        break;
      }
      case 'skull':
        for (const q of [-1, 1]) p.s(BONE, [q * 0.09, -0.86, q * 0.22, -0.9, q * 0.27, -1.1, q * 0.15, -0.98]);
        p.s('#b7a884', [-0.13, -0.71, -0.14, -0.86, 0.01, -0.92, 0.15, -0.87, 0.2, -0.76, 0.12, -0.75, 0.03, -0.79]);
        p.s(BONE, [-0.09, -0.76, -0.09, -0.86, 0.01, -0.9, 0.13, -0.85, 0.17, -0.78, 0.05, -0.8]);
        p.o(INK, 0.06, -0.825, 0.026, 0.02);
        if (o.plume) p.p(o.plume, [-0.06, -0.89, -0.24, -1.06, -0.13, -0.86, -0.32, -0.88, -0.13, -0.74]);
        break;
      case 'feathers':
        for (const [fx, fy, c] of [[-0.27, -1.0, 1], [-0.19, -1.13, 0], [-0.08, -1.21, 1], [0.04, -1.23, 0], [0.15, -1.15, 1]] as const) {
          const f = c ? hc : BONE;
          p.s(tone(f, 0.8), [fx * 0.35 - 0.035, -0.82, fx - 0.06, fy + 0.1, fx, fy, fx + 0.045, fy + 0.1, fx * 0.35 + 0.035, -0.82]);
          p.l(tone(f, 1.3), 0.012, [fx * 0.35, -0.83, fx, fy + 0.05]);
          p.o(INK, fx, fy + 0.045, 0.016, 0.026);
        }
        p.b('#9a6f14', 0.01, -0.81, 0.27, 0.06, 0.02);
        p.b(GOLD, 0.01, -0.815, 0.25, 0.035, 0.012);
        p.o('#3bb8a0', 0.06, -0.812, 0.018);
        break;
      default:
    }
    if (o.lizard) {
      p.o('#ffd84a', 0.09, -0.742, 0.028);
      p.o(INK, 0.097, -0.742, 0.011, 0.022);
    } else if (o.hat !== 'bare' || o.ears || o.tusks) {
      p.o('#fffaf0', 0.072, -0.715, 0.021, 0.017);
      p.o(INK, 0.079, -0.714, 0.0125, 0.014);
      p.l(o.beard ? tone(o.beard, 0.7) : o.tusks ? INK : '#3d2818', 0.018, [0.035, -0.75, 0.115, -0.742]);
    } else p.o(INK, 0.07, -0.715, 0.016);
    if (o.goggles) {
      p.l(LEATHER_D, 0.034, [-0.12, -0.81, 0.13, -0.81]);
      p.o('#9a6f14', 0.05, -0.82, 0.055);
      p.o('#bfe6f2', 0.05, -0.82, 0.036);
      p.o('#ffffff', 0.035, -0.832, 0.012);
    }
    if (o.beard) {
      const b = o.beard;
      p.s(tone(b, 0.66), [-0.045, -0.7, 0.13, -0.69, 0.19, -0.56, 0.14, -0.36, 0.06, -0.31, -0.01, -0.42, -0.06, -0.58]);
      p.s(b, [0.01, -0.67, 0.13, -0.67, 0.165, -0.56, 0.11, -0.38, 0.05, -0.4, 0.02, -0.54]);
      for (const x of [0.04, 0.085, 0.125]) p.l(tone(b, 0.72), 0.012, [x, -0.62, x - 0.01, -0.41]);
      p.b(GOLD, 0.075, -0.4, 0.06, 0.03, 0.01);
      p.o(tone(skin, 1.05), 0.125, -0.695, 0.034, 0.028);
    }
    if (o.tusks) {
      p.p(BONE, [0.05, -0.62, 0.085, -0.62, 0.075, -0.705]);
      p.p(BONE, [0.1, -0.625, 0.13, -0.63, 0.13, -0.7]);
      p.l(INK, 0.03, [0.02, -0.755, 0.125, -0.742]);
    }
    // The near arm, and what it holds. Upper arm, forearm, glove; a plate over the shoulder of whoever wears one.
    const arm = (hx: number, hy: number, w = 0.082) => {
      const ex = 0.035 + (hx - 0.035) * 0.42, ey = -0.55 + (hy + 0.55) * 0.55 + 0.045, c = bare ? skin : Td;
      p.l(c, w * (bare ? 1.25 * Math.sqrt(k) : 1.05), [0.0, -0.555, ex, ey]);
      p.l(bare ? skin : plate ? STEEL : tone(T, 1.05), w * (bare ? 1.05 * Math.sqrt(k) : 0.92), [ex, ey, hx, hy]);
      if (!bare) p.l(tone(LEATHER, 1.1), w * 0.98, [ex + (hx - ex) * 0.45, ey + (hy - ey) * 0.45, ex + (hx - ex) * 0.8, ey + (hy - ey) * 0.8]);
      p.o(bare || o.lizard ? skin : mailed ? STEEL_D : LEATHER, hx, hy, 0.045 * (bare ? 1.15 : 1), 0.042);
      if (mailed && !bare) {
        p.o(tone(hc === STEEL ? STEEL_D : tone(hc, 0.7), 1), -0.012, -0.572, 0.098, 0.07);
        p.o(hc === STEEL ? STEEL : hc, -0.018, -0.582, 0.076, 0.05);
        p.l(GOLD, 0.014, [-0.09, -0.545, 0.075, -0.54]);
      }
    };
    switch (o.weapon ?? 'none') {
      case 'sword':
        blade(p, 0.185, -0.47, 0.37, -0.92, 0.033);
        p.l('#9a6f14', 0.042, [0.115, -0.505, 0.255, -0.445]);
        p.l(GOLD, 0.024, [0.115, -0.507, 0.255, -0.447]);
        p.l(LEATHER_D, 0.034, [0.18, -0.46, 0.155, -0.4]);
        p.o(GOLD, 0.15, -0.388, 0.022);
        arm(0.172, -0.435);
        break;
      case 'blade':
        p.p('#3d2716', [0.14, -0.46, 0.22, -0.43, 0.46, -0.88, 0.4, -0.98, 0.3, -0.95]);
        p.p('#6b4528', [0.165, -0.47, 0.205, -0.455, 0.41, -0.87, 0.38, -0.93, 0.32, -0.91]);
        for (const q of [0.12, 0.34, 0.56, 0.78]) {
          const bx = 0.19 + 0.21 * q, by = -0.48 - 0.44 * q;
          p.p('#20242e', [bx + 0.03, by + 0.06, bx + 0.13, by + 0.02, bx + 0.065, by - 0.05]);
          p.p('#8aa0b4', [bx + 0.05, by + 0.02, bx + 0.12, by + 0.018, bx + 0.07, by - 0.02]);
          p.p('#20242e', [bx - 0.03, by + 0.02, bx - 0.13, by - 0.04, bx - 0.0, by - 0.08]);
        }
        arm(0.172, -0.435);
        break;
      case 'axe':
        p.l(WOOD_D, 0.045, [0.14, -0.3, 0.31, -0.94]);
        p.l(WOOD, 0.022, [0.135, -0.31, 0.3, -0.93]);
        // A bearded blade: broad at the edge, narrow at the haft, a spike behind.
        p.p(STEEL_D, [0.27, -0.96, 0.4, -1.0, 0.58, -1.13, 0.64, -0.96, 0.62, -0.78, 0.52, -0.62, 0.42, -0.78, 0.31, -0.82]);
        p.p(STEEL, [0.3, -0.94, 0.41, -0.97, 0.54, -1.07, 0.57, -0.94, 0.55, -0.8, 0.5, -0.69, 0.43, -0.81, 0.33, -0.84]);
        p.p('#f6f9fc', [0.58, -1.12, 0.64, -0.96, 0.62, -0.78, 0.52, -0.62, 0.57, -0.8, 0.58, -0.96]);
        p.l(STEEL_D, 0.016, [0.4, -0.92, 0.42, -0.84]);
        p.p(STEEL_D, [0.24, -0.94, 0.1, -0.93, 0.27, -0.85]);
        p.b(GOLD, 0.285, -0.89, 0.07, 0.035, 0.01);
        arm(0.172, -0.435, 0.088);
        break;
      case 'gun': case 'rifle': {
        const end = o.weapon === 'rifle' ? 0.82 : 0.55, r = o.weapon === 'rifle' ? 0.036 : 0.052;
        p.p(WOOD_D, [-0.04, -0.53, 0.05, -0.56, 0.32, -0.565, 0.32, -0.5, 0.1, -0.49, -0.02, -0.44]);
        p.p(WOOD, [-0.02, -0.52, 0.06, -0.55, 0.3, -0.555, 0.3, -0.53, 0.08, -0.52]);
        p.l('#2f343c', r, [0.18, -0.56, end, -0.58]);
        p.l('#8b949e', r * 0.36, [0.2, -0.572, end - 0.01, -0.592]);
        p.l(GOLD, r * 1.3, [0.32, -0.566, 0.35, -0.567]);
        p.l(GOLD, r * 1.5, [end - 0.03, -0.579, end, -0.58]);
        p.p('#9a6f14', [0.13, -0.57, 0.19, -0.64, 0.2, -0.57]);
        arm(0.225, -0.49);
        break;
      }
      case 'pike': case 'spear': case 'halberd': {
        const top = o.weapon === 'spear' ? -0.96 : -1.16;
        p.l(WOOD_D, 0.036, [-0.03, -0.0, 0.29, top + 0.1]);
        p.l(tone(WOOD, 1.25), 0.013, [-0.035, -0.02, 0.28, top + 0.1]);
        p.p(STEEL_D, [0.225, top + 0.1, 0.33, top + 0.13, 0.35, top + 0.03, 0.33, top - 0.09, 0.26, top + 0.01]);
        p.p('#eef3f7', [0.27, top + 0.1, 0.315, top + 0.1, 0.33, top - 0.05, 0.285, top + 0.03]);
        p.l(o.weapon === 'spear' ? LEATHER : '#c8443a', 0.045, [0.245, top + 0.17, 0.27, top + 0.12]);
        if (o.weapon === 'halberd') {
          // An axe's blade below the point, and a hook behind it.
          p.p(STEEL_D, [0.27, top + 0.13, 0.4, top + 0.03, 0.52, top + 0.07, 0.55, top + 0.22, 0.48, top + 0.36, 0.36, top + 0.33, 0.26, top + 0.21]);
          p.p('#eef3f7', [0.42, top + 0.06, 0.5, top + 0.1, 0.52, top + 0.21, 0.47, top + 0.32, 0.42, top + 0.29, 0.45, top + 0.19]);
          p.p(STEEL, [0.24, top + 0.2, 0.12, top + 0.2, 0.07, top + 0.3, 0.17, top + 0.26, 0.23, top + 0.27]);
        }
        arm(0.13, -0.44);
        break;
      }
      case 'staff':
        p.l(WOOD_D, 0.042, [0.2, 0.02, 0.21, -1.0]);
        p.l(tone(WOOD, 1.3), 0.014, [0.193, 0.0, 0.203, -1.0]);
        p.s('#9a6f14', [0.13, -1.0, 0.1, -1.14, 0.17, -1.22, 0.15, -1.1, 0.21, -1.02, 0.27, -1.1, 0.25, -1.22, 0.32, -1.14, 0.29, -1.0]);
        p.o('#4fc6ea', 0.21, -1.12, 0.055, 0.062);
        p.o('#e6fbff', 0.196, -1.138, 0.022);
        arm(0.2, -0.5);
        break;
      case 'lance':
        p.l(WOOD_D, 0.05, [-0.26, -0.36, 0.66, -0.66]);
        p.l('#e9dcc0', 0.024, [-0.24, -0.372, 0.64, -0.66]);
        for (let i = 0; i < 5; i++) p.l(o.shield?.main ?? '#c8443a', 0.045, [0.22 + i * 0.09, -0.516 - i * 0.0293, 0.25 + i * 0.09, -0.526 - i * 0.0293]);
        p.p(STEEL_D, [0.62, -0.7, 0.65, -0.6, 0.84, -0.715]);
        p.p('#eef3f7', [0.64, -0.69, 0.655, -0.65, 0.82, -0.712]);
        p.s(STEEL_D, [0.12, -0.56, 0.24, -0.6, 0.27, -0.46, 0.15, -0.42]);
        arm(0.14, -0.47);
        break;
      case 'bow':
        p.r(WOOD_D, 0.042, 0.06, -0.52, 0.27, -1.15, 1.15);
        p.r(tone(WOOD, 1.3), 0.015, 0.055, -0.52, 0.265, -1.05, 1.05);
        p.l('#f4ead0', 0.011, [0.17, -0.765, 0.05, -0.52, 0.17, -0.275]);
        p.l('#c9a870', 0.016, [0.05, -0.52, 0.42, -0.535]);
        p.p(STEEL_D, [0.4, -0.565, 0.48, -0.537, 0.4, -0.51]);
        p.o(skin, 0.325, -0.52, 0.036);
        // A quiver on the back.
        p.l(LEATHER_D, 0.075, [-0.12, -0.42, -0.2, -0.66]);
        for (const q of [-0.03, 0.0, 0.03]) p.p('#e9dcc0', [-0.21 + q, -0.68, -0.23 + q, -0.78, -0.19 + q, -0.76]);
        arm(0.06, -0.515, 0.076);
        break;
      case 'rock':
        p.p(tone('#8f8a80', 0.62), [-0.12, -1.1, -0.06, -1.24, 0.12, -1.27, 0.27, -1.17, 0.29, -1.0, 0.16, -0.9, -0.05, -0.93]);
        p.p('#a8a296', [-0.1, -1.1, -0.05, -1.21, 0.1, -1.24, 0.17, -1.12, 0.05, -1.02]);
        p.p('#cfc9bb', [-0.04, -1.19, 0.09, -1.23, 0.13, -1.15, 0.02, -1.12]);
        p.l(skin, 0.1 * k, [0.03, -0.55, 0.19, -0.7]);
        p.l(skin, 0.085 * k, [0.19, -0.7, 0.13, -0.91]);
        p.o(tone(skin, 1.1), 0.13, -0.92, 0.055);
        break;
      case 'club':
        p.l('#3d2716', 0.075, [0.16, -0.38, 0.28, -0.7]);
        p.s('#54341c', [0.2, -0.62, 0.17, -0.86, 0.27, -1.02, 0.42, -0.98, 0.42, -0.78, 0.33, -0.62]);
        p.s('#8a5a34', [0.23, -0.68, 0.21, -0.85, 0.28, -0.96, 0.36, -0.93, 0.33, -0.78]);
        for (const [x, y] of [[0.42, -0.94], [0.44, -0.82], [0.2, -0.9], [0.3, -1.02], [0.38, -0.7]] as const) p.p('#d5dbe1', [x - 0.02, y + 0.03, x + 0.055, y - 0.03, x + 0.02, y + 0.045]);
        arm(0.175, -0.42, 0.1);
        break;
      default:
        arm(0.09, -0.36);
    }
  });
}

export interface Beast {
  s?: number;
  coat: string;
  coatD: string;
  /** How tall it stands at the back, how long it is, how deep its chest. */
  high: number;
  long: number;
  deep: number;
  kind: 'horse' | 'wolf';
  pose?: number;
  /** A cloth over a warhorse, in its side's colours. */
  cloth?: Banner;
}

/** A four-legged beast from the side, facing right: a warhorse in its trappings, or a wolf. */
export function beast(p: Pen, o: Beast): void {
  const pose = o.pose ?? 0, h = o.high, L = o.long, D = o.deep, c = o.coat, d = o.coatD, far = tone(d, 0.8);
  const sw = pose === 1 ? 0.12 : pose === 2 ? -0.09 : 0;
  scaled(p, o.s ?? 1, () => {
    const horse = o.kind === 'horse';
    // A leg: heavy above the knee, fine below it, a hoof or a paw.
    const leg = (x: number, dx: number, hind: boolean, col: string) => {
      const w = horse ? 0.085 : 0.062, ky = -h * 0.42, kx = x + dx * 0.5 + (hind ? -0.035 : 0.03), fx = x + dx;
      p.s(col, [x - w * 1.0, -h + D * 0.1, x + w * 1.0, -h + D * 0.1, kx + w * 0.55, ky, kx - w * 0.5, ky]);
      p.l(col, w * 0.68, [kx, ky, fx + (hind ? 0.012 : 0), -0.055]);
      if (horse) p.p('#231812', [fx - 0.045, -0.06, fx + 0.04, -0.06, fx + 0.065, 0.005, fx - 0.05, 0.005]);
      else {
        p.o(col, fx + 0.025, -0.022, 0.05, 0.028);
        for (const q of [0.05, 0.075]) p.o(BONE, fx + q, -0.01, 0.01);
      }
    };
    leg(-L * 0.62, -sw, true, far);
    leg(L * 0.6, sw, false, far);
    if (horse) {
      p.s(tone(d, 0.7), [-L * 0.95, -h - D * 0.55, -L * 1.35, -h - D * 0.35 - sw * 0.2, -L * 1.6 - Math.abs(sw) * 0.5, -h + D * 1.2, -L * 1.38, -h + D * 2.1, -L * 1.2, -h + D * 1.0, -L * 1.05, -h + D * 0.4]);
      p.l(tone(d, 1.25), 0.014, [-L * 1.08, -h - D * 0.35, -L * 1.36, -h + D * 0.5, -L * 1.36, -h + D * 1.6]);
    } else {
      p.s(d, [-L * 0.85, -h - D * 0.3, -L * 1.5, -h - D * 1.3, -L * 2.0, -h - D * 0.9, -L * 1.8, -h + D * 0.3, -L * 1.2, -h + D * 0.35]);
      p.s(tone(c, 1.3), [-L * 1.4, -h - D * 0.9, -L * 1.95, -h - D * 0.85, -L * 1.8, -h - D * 0.1]);
    }
    // Barrel, haunch and chest.
    p.s(d, [-L * 1.12, -h - D * 0.2, -L * 0.92, -h - D * 1.05, -L * 0.3, -h - D * 0.82, L * 0.4, -h - D * 0.9, L * 1.02, -h - D * 1.05, L * 1.2, -h - D * 0.1, L * 0.95, -h + D * 0.95, L * 0.1, -h + D * 0.8, -L * 0.6, -h + D * 0.8, -L * 1.05, -h + D * 0.6]);
    p.s(c, [-L * 1.02, -h - D * 0.3, -L * 0.85, -h - D * 0.92, -L * 0.3, -h - D * 0.74, L * 0.4, -h - D * 0.82, L * 0.95, -h - D * 0.9, L * 1.08, -h - D * 0.1, L * 0.85, -h + D * 0.55, 0, -h + D * 0.35, -L * 0.6, -h + D * 0.45]);
    leg(-L * 0.78, sw, true, c);
    leg(L * 0.74, -sw, false, c);
    if (!horse) {
      // A ruff and a ridge of hackles.
      p.p(tone(d, 0.8), [-L * 0.9, -h - D * 0.85, -L * 0.6, -h - D * 1.35, -L * 0.4, -h - D * 0.95, -L * 0.1, -h - D * 1.45, L * 0.15, -h - D * 1.0, L * 0.45, -h - D * 1.65, L * 0.7, -h - D * 1.05, L * 0.95, -h - D * 1.7, L * 1.15, -h - D * 0.9]);
      p.s(d, [L * 0.4, -h - D * 0.95, L * 0.95, -h - D * 1.75, L * 1.55, -h - D * 1.1, L * 1.35, -h + D * 0.5, L * 0.85, -h + D * 0.9]);
      p.s(c, [L * 0.62, -h - D * 0.8, L * 1.05, -h - D * 1.45, L * 1.5, -h - D * 1.0, L * 1.2, -h + D * 0.2]);
      // The head: a broad skull, a long jaw with teeth in it, ears up.
      for (const q of [0, 0.22]) p.p(q ? d : tone(d, 0.7), [L * (1.12 + q), -h - D * 1.5, L * (1.16 + q), -h - D * 2.6, L * (1.44 + q), -h - D * 1.6]);
      p.s(c, [L * 1.05, -h - D * 1.55, L * 1.5, -h - D * 1.75, L * 2.12, -h - D * 1.0, L * 2.2, -h - D * 0.62, L * 1.6, -h - D * 0.5, L * 1.1, -h - D * 0.5]);
      p.s(tone(c, 1.35), [L * 1.5, -h - D * 0.95, L * 2.0, -h - D * 0.85, L * 1.95, -h - D * 0.6, L * 1.4, -h - D * 0.55]);
      p.p('#4a1a18', [L * 1.45, -h - D * 0.55, L * 2.1, -h - D * 0.62, L * 1.85, -h - D * 0.2, L * 1.4, -h - D * 0.3]);
      p.s(d, [L * 1.3, -h - D * 0.45, L * 1.95, -h - D * 0.25, L * 1.85, -h - D * 0.02, L * 1.3, -h - D * 0.1]);
      for (const x of [1.62, 1.8, 1.98]) p.p('#fffaf0', [L * x - 0.012, -h - D * 0.6, L * x + 0.014, -h - D * 0.6, L * x, -h - D * 0.32]);
      p.o(INK, L * 2.17, -h - D * 0.86, 0.024, 0.02);
      p.o('#ffd84a', L * 1.6, -h - D * 1.2, 0.022, 0.016);
      p.o(INK, L * 1.63, -h - D * 1.2, 0.009);
      return;
    }
    // Neck, mane, head.
    p.s(d, [L * 0.45, -h - D * 0.6, L * 0.62, -h - D * 2.1, L * 0.98, -h - D * 3.05, L * 1.36, -h - D * 2.7, L * 1.36, -h - D * 1.6, L * 1.2, -h - D * 0.2, L * 0.9, -h + D * 0.5]);
    p.s(c, [L * 0.62, -h - D * 0.7, L * 0.78, -h - D * 2.0, L * 1.04, -h - D * 2.85, L * 1.32, -h - D * 2.6, L * 1.25, -h - D * 1.5, L * 1.08, -h - D * 0.2]);
    p.p(tone(d, 0.66), [L * 0.35, -h - D * 0.8, L * 0.28, -h - D * 1.5, L * 0.5, -h - D * 1.5, L * 0.44, -h - D * 2.15, L * 0.66, -h - D * 2.2, L * 0.62, -h - D * 2.85, L * 0.85, -h - D * 2.8, L * 0.9, -h - D * 3.4, L * 1.12, -h - D * 3.1, L * 0.98, -h - D * 2.2, L * 0.76, -h - D * 1.2]);
    p.p(d, [L * 0.98, -h - D * 3.0, L * 1.0, -h - D * 3.75, L * 1.18, -h - D * 3.1]);
    p.p(c, [L * 1.12, -h - D * 3.05, L * 1.2, -h - D * 3.8, L * 1.32, -h - D * 3.05]);
    p.s(d, [L * 0.98, -h - D * 3.1, L * 1.34, -h - D * 3.25, L * 1.72, -h - D * 2.4, L * 2.0, -h - D * 1.8, L * 1.86, -h - D * 1.4, L * 1.55, -h - D * 1.5, L * 1.2, -h - D * 2.0]);
    p.s(c, [L * 1.06, -h - D * 3.05, L * 1.32, -h - D * 3.12, L * 1.66, -h - D * 2.4, L * 1.88, -h - D * 1.88, L * 1.62, -h - D * 1.75, L * 1.26, -h - D * 2.2]);
    p.o(tone(d, 0.7), L * 1.84, -h - D * 1.66, 0.045, 0.036, 0.6);
    p.o(INK, L * 1.88, -h - D * 1.78, 0.011);
    p.o(INK, L * 1.4, -h - D * 2.62, 0.022, 0.018);
    p.o('#fff', L * 1.385, -h - D * 2.66, 0.007);
    if (o.cloth) {
      const m = o.cloth.main, k = o.cloth.dark, y0 = -h - D * 0.95, y1 = -h + D * 1.65;
      // The trapper: a skirt of cloth with a cut hem, folds in it, a gilt border, gilt devices.
      const hem: number[] = [];
      for (let i = 0; i <= 10; i++) hem.push(L * 1.02 - (L * 2.0 * i) / 10, y1 + (i % 2 ? 0.045 : 0) + Math.sin(i + pose) * 0.008);
      p.p(k, [-L * 0.98, y0 + 0.03, -L * 0.3, y0 + 0.045, L * 0.6, y0 + 0.02, L * 1.08, -h - D * 0.3, ...hem]);
      const hem2: number[] = [];
      for (let i = 0; i <= 10; i++) hem2.push(L * 0.9 - (L * 1.8 * i) / 10, y1 - 0.045 + (i % 2 ? 0.04 : 0));
      p.p(m, [-L * 0.88, y0 + 0.06, -L * 0.3, y0 + 0.07, L * 0.55, y0 + 0.05, L * 0.96, -h - D * 0.25, ...hem2]);
      for (const x of [-0.62, -0.2, 0.28, 0.66]) p.l(k, 0.018, [L * x, -h - D * 0.2, L * x - 0.01, y1 - 0.04]);
      p.l(GOLD, 0.024, [-L * 0.95, y1 - 0.075, L * 0.98, y1 - 0.075]);
      for (const x of [-0.42, 0.04, 0.47]) p.p('#ffe07a', [L * x - 0.035, -h + D * 0.45, L * x, -h + D * 0.15, L * x + 0.035, -h + D * 0.45, L * x, -h + D * 0.75]);
      // Neck cloth, saddle, bridle.
      p.s(k, [L * 0.7, -h - D * 0.85, L * 0.86, -h - D * 1.75, L * 1.3, -h - D * 1.55, L * 1.24, -h - D * 0.1, L * 0.95, -h + D * 0.4]);
      p.s(m, [L * 0.8, -h - D * 0.8, L * 0.92, -h - D * 1.55, L * 1.22, -h - D * 1.4, L * 1.14, -h - D * 0.2]);
      p.l(GOLD, 0.018, [L * 0.84, -h - D * 1.72, L * 1.3, -h - D * 1.52]);
      p.s(LEATHER_D, [-L * 0.5, -h - D * 1.4, -L * 0.1, -h - D * 1.05, L * 0.4, -h - D * 1.35, L * 0.34, -h - D * 0.6, -L * 0.4, -h - D * 0.6]);
      p.l(LEATHER_D, 0.02, [L * 1.22, -h - D * 3.05, L * 1.5, -h - D * 1.95]);
      p.l(LEATHER_D, 0.018, [L * 1.48, -h - D * 1.75, L * 1.82, -h - D * 2.05]);
      p.l(LEATHER_D, 0.014, [L * 1.6, -h - D * 1.8, L * 0.5, -h - D * 1.6]);
      p.o(GOLD, L * 1.52, -h - D * 1.85, 0.017);
    }
  });
}

/** A war boar from the side, facing right: a hill of bristle on short legs, tusks, a cloth of its side's colours. */
export function boar(p: Pen, o: { coat: string; coatD: string; team: Banner; pose?: number; s?: number }): void {
  const pose = o.pose ?? 0, sw = pose === 1 ? 0.08 : pose === 2 ? -0.06 : 0, c = o.coat, d = o.coatD;
  scaled(p, o.s ?? 1, () => {
    const leg = (x: number, dx: number, col: string) => {
      p.s(col, [x - 0.1, -0.42, x + 0.1, -0.42, x + dx * 0.6 + 0.055, -0.16, x + dx * 0.6 - 0.055, -0.16]);
      p.l(col, 0.075, [x + dx * 0.6, -0.17, x + dx, -0.05]);
      p.p('#231812', [x + dx - 0.05, -0.055, x + dx + 0.045, -0.055, x + dx + 0.065, 0.005, x + dx - 0.05, 0.005]);
    };
    leg(-0.3, -sw, tone(d, 0.75));
    leg(0.28, sw, tone(d, 0.75));
    p.l(d, 0.03, [-0.5, -0.56, -0.64, -0.68, -0.58, -0.76, -0.55, -0.68]);
    p.s(d, [-0.56, -0.4, -0.52, -0.68, -0.2, -0.8, 0.24, -0.84, 0.5, -0.66, 0.5, -0.3, 0.2, -0.18, -0.3, -0.2]);
    p.s(c, [-0.48, -0.42, -0.44, -0.64, -0.18, -0.74, 0.22, -0.77, 0.44, -0.62, 0.36, -0.4, 0.0, -0.34]);
    p.p(tone(d, 0.6), [-0.5, -0.64, -0.46, -0.82, -0.36, -0.73, -0.28, -0.94, -0.18, -0.79, -0.08, -1.0, 0.02, -0.82, 0.14, -1.03, 0.22, -0.84, 0.36, -0.98, 0.42, -0.74, 0.2, -0.76, -0.2, -0.74]);
    mottle(p, 4, -0.05, -0.5, 0.42, 0.2, tone(d, 1.1), 26, 0.014);
    p.p(o.team.dark, [-0.3, -0.76, 0.12, -0.8, 0.18, -0.3, 0.09, -0.24, -0.02, -0.3, -0.12, -0.23, -0.22, -0.29, -0.32, -0.23]);
    p.p(o.team.main, [-0.24, -0.72, 0.08, -0.76, 0.12, -0.34, -0.26, -0.31]);
    p.l(GOLD, 0.026, [-0.3, -0.35, 0.16, -0.37]);
    p.s(LEATHER_D, [-0.24, -0.86, -0.08, -0.8, 0.1, -0.87, 0.08, -0.68, -0.22, -0.66]);
    leg(-0.38, sw, c);
    leg(0.2, -sw, c);
    // Head, low and forward.
    p.p(tone(d, 0.8), [0.34, -0.72, 0.33, -0.96, 0.52, -0.74]);
    p.s(d, [0.26, -0.74, 0.54, -0.72, 0.86, -0.48, 0.94, -0.36, 0.86, -0.22, 0.5, -0.18, 0.28, -0.32]);
    p.s(c, [0.34, -0.68, 0.54, -0.66, 0.82, -0.45, 0.82, -0.36, 0.5, -0.36]);
    p.o(tone(c, 1.2), 0.9, -0.35, 0.055, 0.085, 0.15);
    for (const y of [-0.38, -0.32]) p.o(INK, 0.915, y, 0.012, 0.016);
    p.s('#f8eed2', [0.68, -0.27, 0.76, -0.3, 0.8, -0.44, 0.88, -0.54, 0.86, -0.38, 0.78, -0.24]);
    p.s('#c9b98e', [0.58, -0.26, 0.64, -0.28, 0.67, -0.38, 0.72, -0.44, 0.7, -0.32, 0.64, -0.23]);
    p.o('#ffb03a', 0.6, -0.53, 0.024, 0.018);
    p.o(INK, 0.606, -0.53, 0.011);
    p.l(INK, 0.022, [0.54, -0.58, 0.65, -0.55]);
  });
}

/** A dragon from the side on the wing: scaled and spined, wings of skin on long fingers, a jaw full of teeth. A wyvern has a barb to its tail; an old one has a crown of horns. */
export function drake(p: Pen, o: { wing: string; wingD: string; body: string; belly: string; crest: string; pose?: number; s?: number; barb?: boolean; horns?: boolean }): void {
  const pose = o.pose ?? 0, f = pose === 1 ? 0.34 : pose === 2 ? -0.1 : 0, B = o.body, Bd = tone(B, 0.62), Bl = tone(B, 1.28);
  scaled(p, o.s ?? 1, () => {
    // A wing: an arm to the wrist, fingers from it, skin cut in scallops between their tips.
    const wing = (x0: number, y0: number, far: boolean) => {
      const m = far ? tone(o.wing, 0.55) : o.wing, bone = far ? tone(o.wingD, 0.6) : tone(o.wingD, 0.85), dx = far ? 0.16 : 0;
      const wx = x0 + 0.1 + dx, wy = y0 - 0.86 + f, tips: [number, number][] = [[-0.62 + dx, -0.72 + f * 1.5], [-0.98 + dx, -0.3 + f * 1.3], [-0.88 + dx, 0.04 + f * 0.8], [-0.52 + dx, 0.14 + f * 0.3]];
      const pts: number[] = [x0 + 0.08, y0, x0 + 0.16 + dx * 0.5, y0 - 0.42 + f * 0.5, wx, wy];
      tips.forEach(([tx, ty], i) => {
        pts.push(x0 + tx, y0 + ty);
        const n = tips[i + 1];
        if (n) pts.push(x0 + (tx + n[0]) / 2 + 0.14, y0 + (ty + n[1]) / 2 - 0.03);
      });
      pts.push(x0 - 0.2, y0 + 0.03);
      p.p(m, pts);
      if (!far) {
        for (let i = 0; i < 3; i++) {
          const a = tips[i]!, b = tips[i + 1]!;
          p.p(tone(o.wing, i % 2 ? 0.86 : 1.16), [wx - 0.02, wy + 0.06, x0 + a[0] * 0.94, y0 + a[1] * 0.94 + 0.02, x0 + (a[0] + b[0]) / 2 + 0.17, y0 + (a[1] + b[1]) / 2 - 0.03]);
        }
      }
      for (const [tx, ty] of tips) p.l(bone, 0.028, [wx, wy, x0 + tx * 0.55 + (wx - x0) * 0.3, y0 + ty * 0.6 + (wy - y0) * 0.3 - 0.03, x0 + tx, y0 + ty]);
      p.l(bone, 0.075, [x0 + 0.04, y0, x0 + 0.17 + dx * 0.5, y0 - 0.42 + f * 0.5]);
      p.l(bone, 0.055, [x0 + 0.17 + dx * 0.5, y0 - 0.42 + f * 0.5, wx, wy]);
      p.p(BONE, [wx - 0.02, wy, wx + 0.1, wy - 0.13, wx + 0.05, wy + 0.03]);
    };
    wing(0.14, -0.84, true);
    // Tail.
    p.s(Bd, [-0.4, -0.78, -0.86, -0.62, -1.24, -0.42, -1.52, -0.62, -1.6, -0.86, -1.42, -0.78, -1.2, -0.62, -0.82, -0.8, -0.4, -0.96]);
    p.s(B, [-0.4, -0.86, -0.84, -0.72, -1.2, -0.54, -1.46, -0.7, -1.2, -0.64, -0.84, -0.8, -0.4, -0.96]);
    if (o.barb) p.p(BONE, [-1.54, -0.78, -1.78, -0.96, -1.62, -1.06, -1.5, -0.92]);
    else p.p(o.crest, [-1.52, -0.8, -1.78, -0.88, -1.62, -1.14, -1.46, -0.92]);
    // Far legs, body, belly plates.
    p.s(Bd, [0.14, -0.58, 0.3, -0.58, 0.38, -0.34, 0.28, -0.3]);
    p.s(Bd, [-0.62, -0.7, -0.44, -0.96, 0.04, -1.0, 0.44, -0.92, 0.6, -0.68, 0.36, -0.46, -0.16, -0.42, -0.5, -0.52]);
    p.s(B, [-0.56, -0.74, -0.4, -0.92, 0.04, -0.95, 0.4, -0.87, 0.52, -0.7, 0.3, -0.58, -0.2, -0.56]);
    p.s(tone(o.belly, 0.75), [-0.42, -0.54, -0.1, -0.52, 0.3, -0.56, 0.62, -0.74, 0.5, -0.52, 0.16, -0.42, -0.24, -0.42]);
    for (let i = 0; i < 8; i++) p.l(o.belly, 0.045, [-0.32 + i * 0.105, -0.49 - Math.max(0, i - 4) * 0.035, -0.28 + i * 0.105, -0.435 - Math.max(0, i - 4) * 0.03]);
    mottle(p, 7, -0.05, -0.78, 0.42, 0.13, Bl, 34, 0.018);
    // Neck and head.
    p.s(Bd, [0.3, -0.94, 0.62, -1.16, 0.74, -1.44, 0.98, -1.48, 1.02, -1.24, 0.84, -0.92, 0.5, -0.58]);
    p.s(B, [0.32, -0.9, 0.66, -1.14, 0.78, -1.4, 0.95, -1.42, 0.88, -1.14, 0.66, -0.86, 0.46, -0.72]);
    for (let i = 0; i < 6; i++) p.l(o.belly, 0.04, [0.6 + i * 0.066, -0.68 - i * 0.095, 0.66 + i * 0.066, -0.7 - i * 0.1]);
    mottle(p, 9, 0.7, -1.12, 0.12, 0.24, Bl, 14, 0.015, 0.5);
    for (const [x, y] of o.horns ? [[0.82, -1.5], [0.9, -1.53], [0.74, -1.42]] : [[0.84, -1.5], [0.92, -1.52]]) {
      p.s('#a8946a', [x!, y!, x! - 0.16, y! - 0.08, x! - 0.36, y! - 0.2, x! - 0.18, y! - 0.18, x! + 0.06, y! - 0.06]);
      p.s('#f4ead0', [x!, y! - 0.03, x! - 0.16, y! - 0.11, x! - 0.33, y! - 0.2, x! - 0.16, y! - 0.17]);
    }
    p.s(Bd, [0.86, -1.24, 1.2, -1.18, 1.36, -1.06, 1.2, -1.02, 0.92, -1.1]);
    p.p('#7a1a14', [0.96, -1.24, 1.36, -1.22, 1.3, -1.12, 0.98, -1.14]);
    p.s(B, [0.76, -1.36, 0.84, -1.54, 1.04, -1.56, 1.3, -1.42, 1.5, -1.32, 1.46, -1.2, 1.16, -1.22, 0.9, -1.2]);
    p.s(Bl, [0.88, -1.5, 1.04, -1.53, 1.26, -1.41, 1.42, -1.33, 1.16, -1.35]);
    for (const x of [1.08, 1.17, 1.26, 1.36, 1.43]) p.p('#fffaf0', [x - 0.02, -1.235, x + 0.022, -1.24, x + 0.004, -1.165]);
    for (const x of [1.12, 1.22, 1.3]) p.p('#fffaf0', [x - 0.016, -1.1, x + 0.018, -1.095, x, -1.155]);
    p.o(INK, 1.44, -1.34, 0.014);
    p.p('#ffd84a', [1.0, -1.42, 1.1, -1.41, 1.05, -1.365]);
    p.o(INK, 1.055, -1.395, 0.011, 0.02);
    p.l(Bd, 0.032, [0.96, -1.47, 1.13, -1.42]);
    // Spines, from the brow to the tail.
    const S = [[0.78, -1.44], [0.68, -1.3], [0.56, -1.14], [0.4, -1.0], [0.2, -0.99], [-0.02, -1.01], [-0.24, -1.0], [-0.44, -0.95], [-0.64, -0.87], [-0.84, -0.8], [-1.02, -0.73]] as const;
    S.forEach(([x, y], i) => { const q = 0.09 + (i < 4 ? 0.03 : 0) - (i > 7 ? 0.03 : 0); p.p(o.crest, [x - 0.055, y + 0.05, x - 0.05, y - q, x + 0.06, y + 0.03]); });
    // Near legs with their claws.
    for (const [x, y] of [[-0.22, -0.5], [0.24, -0.52]] as const) {
      p.s(B, [x - 0.12, y - 0.08, x + 0.1, y - 0.1, x + 0.1, y + 0.1, x - 0.02, y + 0.14]);
      p.l(B, 0.075, [x + 0.04, y + 0.08, x - 0.04, y + 0.23]);
      for (const q of [-0.05, 0.0, 0.05]) p.p(BONE, [x - 0.04 + q, y + 0.22, x - 0.02 + q, y + 0.32, x + 0.0 + q, y + 0.22]);
    }
    wing(-0.02, -0.88, false);
  });
}
