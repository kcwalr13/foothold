// The Realm's pictures: every creature, building and tree, drawn here in code. Nothing is loaded.
//
// A picture is painted in flat colours, in tiles, standing on the point (0, 0) with up as minus y, and the toy
// box (../toys.ts) finishes it the way an illustrator would: a little light from the top left and an ink line
// all the way round. Creatures face right; the screen flips them to face left.
import { K } from '../../sim/types';
import type { Pen } from '../toys';

export const INK = '#3a2a1c';
const STEEL = '#b9c0c8', STEEL_D = '#7f8891', WOOD = '#8a5a34', WOOD_D = '#5f3b20', SKIN = '#e8b98f', LEATHER = '#6b4a2d', GOLD = '#f2c744', BONE = '#efe6cf';
const STONE = '#cfc7b4', STONE_D = '#a79f8c', STONE_L = '#e7e1d2', THATCH = '#c9a24e', THATCH_D = '#9a7a34';

/** A side's colours: its banners, tabards and roofs. Yours are blue, the rival's red; grey is nobody's. */
export interface Banner {
  main: string;
  dark: string;
  light: string;
}
export const BANNERS: readonly Banner[] = [
  { main: '#3f72d8', dark: '#28499a', light: '#9cbcf6' },
  { main: '#cc4638', dark: '#8f2a23', light: '#f3a092' },
];
export const NOBODY: Banner = { main: '#8d8a84', dark: '#625f5a', light: '#c9c6bf' };
export const bannerOf = (owner: number): Banner => BANNERS[owner] ?? NOBODY;

/** Runs a painter at a scale, about the foot. */
function scaled(p: Pen, s: number, fn: () => void): void {
  p.x.save();
  p.x.scale(s, s);
  fn();
  p.x.restore();
}

// ---------------------------------------------------------------- people

interface Person {
  s?: number;
  skin?: string;
  tunic: string;
  tunicD: string;
  legs?: string;
  hat?: 'helm' | 'hood' | 'kettle' | 'hair' | 'bare' | 'crown' | 'skull' | 'feathers';
  hatC?: string;
  weapon?: 'sword' | 'bow' | 'pike' | 'club' | 'spear' | 'lance' | 'staff' | 'blade' | 'axe' | 'gun' | 'rifle' | 'rock' | 'none';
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
  /** Seated on a mount: no legs drawn below the knee, and it sits this high. */
  seat?: number;
  /** One of the lizardfolk: a muzzle and a tail, and spines down the back of its head in this colour. */
  lizard?: string;
  /** A beard down to the belt, in this colour. */
  beard?: string;
  /** Horns on a helm. */
  horns?: boolean;
  /** Goggles pushed up on a cap. */
  goggles?: boolean;
}

/** A figure seen from the side, facing right: a man about four fifths of a tile tall. */
function person(p: Pen, o: Person): void {
  const s = o.s ?? 1, bulk = o.bulk ?? 1, pose = o.pose ?? 0, skin = o.skin ?? SKIN, legs = o.legs ?? LEATHER;
  scaled(p, s, () => {
    const lift = o.seat ?? 0;
    p.x.translate(0, -lift);
    if (o.cape) p.s(o.cape, [-0.02, -0.58, -0.2, -0.5, -0.24 - (pose === 1 ? 0.05 : 0), -0.16, -0.1, -0.2, -0.02, -0.3]);
    // A lizard's tail, out behind.
    if (o.lizard) p.s(skin, [-0.04, -0.4, -0.26, -0.34, -0.46, -0.16 - (pose === 1 ? 0.04 : 0), -0.5, -0.1, -0.28, -0.2, -0.06, -0.26]);
    if (o.seat === undefined) {
      const back = pose === 1 ? -0.14 : pose === 2 ? 0.04 : -0.05, front = pose === 1 ? 0.14 : pose === 2 ? -0.03 : 0.06;
      p.l(legs, 0.09, [-0.04, -0.3, back, -0.04]);
      p.o(WOOD_D, back + 0.02, -0.025, 0.06, 0.035);
      p.l(legs, 0.09, [0.04, -0.3, front, -0.04]);
      p.o(WOOD_D, front + 0.02, -0.025, 0.06, 0.035);
    } else {
      // A rider's near leg, bent at the knee.
      p.l(legs, 0.085, [0, -0.3, 0.08, -0.16, 0.04, -0.02]);
      p.o(WOOD_D, 0.06, -0.01, 0.06, 0.035);
    }
    // The far arm, behind the body.
    if (o.weapon === 'bow') p.l(o.tunicD, 0.07, [0.0, -0.53, 0.16, -0.5]);
    p.b(o.tunic, 0, -0.44, 0.25 * bulk, 0.3, 0.09);
    p.b(o.tunicD, 0, -0.325, 0.25 * bulk, 0.045, 0.02);
    if (bulk > 1.2) p.o(o.tunic, 0.03, -0.38, 0.15 * bulk, 0.13);
    if (o.shield) {
      p.o(o.shield.dark, -0.08, -0.43, 0.135, 0.15);
      p.o(o.shield.main, -0.08, -0.43, 0.105, 0.12);
      p.o(GOLD, -0.08, -0.43, 0.03);
    }
    // Head.
    p.o(skin, 0.015, -0.69, 0.105, 0.11);
    if (o.ears) p.p(skin, [-0.06, -0.72, -0.2, -0.8, -0.07, -0.64]);
    if (o.lizard) {
      // Spines down the back of the head, and a muzzle with a mouth in it.
      p.p(o.lizard, [0.0, -0.8, -0.1, -0.92, -0.07, -0.76, -0.19, -0.82, -0.11, -0.68, -0.2, -0.68, -0.1, -0.6]);
      p.s(skin, [0.04, -0.75, 0.2, -0.73, 0.27, -0.66, 0.2, -0.6, 0.05, -0.61]);
      p.l(INK, 0.013, [0.12, -0.64, 0.25, -0.655]);
    }
    const hc = o.hatC ?? STEEL;
    switch (o.hat ?? 'hair') {
      case 'helm':
        if (o.plume) p.s(o.plume, [0.0, -0.84, -0.06, -1.0, -0.22, -0.98, -0.26, -0.8, -0.12, -0.86]);
        if (o.horns) {
          p.p(BONE, [-0.08, -0.8, -0.2, -0.98, -0.02, -0.84]);
          p.p(BONE, [0.06, -0.82, 0.2, -1.0, 0.12, -0.8]);
        }
        p.s(hc, [-0.1, -0.68, -0.1, -0.82, 0.015, -0.84, 0.13, -0.82, 0.125, -0.7, 0.02, -0.73]);
        p.l(STEEL_D, 0.03, [0.1, -0.74, 0.1, -0.64]);
        break;
      case 'kettle':
        p.o(hc, 0.015, -0.755, 0.17, 0.045);
        p.s(hc, [-0.085, -0.76, -0.07, -0.86, 0.015, -0.87, 0.1, -0.86, 0.115, -0.76]);
        break;
      case 'hood':
        p.s(hc, [-0.13, -0.6, -0.14, -0.8, 0.0, -0.86, 0.1, -0.8, 0.06, -0.76, -0.02, -0.72, -0.03, -0.58]);
        break;
      case 'crown':
        p.s('#6b4a2d', [-0.1, -0.68, -0.1, -0.8, 0.015, -0.82, 0.1, -0.78, 0.02, -0.74]);
        p.p(GOLD, [-0.085, -0.78, -0.085, -0.88, -0.04, -0.82, 0.015, -0.9, 0.07, -0.82, 0.115, -0.88, 0.115, -0.78]);
        break;
      case 'hair':
        p.s('#5a3d25', [-0.1, -0.66, -0.11, -0.8, 0.015, -0.83, 0.1, -0.79, 0.03, -0.75, -0.03, -0.72]);
        break;
      case 'skull':
        // A beast's skull worn as a helm, a horn at the brow.
        p.s(BONE, [-0.11, -0.7, -0.12, -0.83, 0.01, -0.87, 0.13, -0.83, 0.16, -0.74, 0.03, -0.76]);
        p.p(BONE, [0.06, -0.84, 0.2, -1.0, 0.13, -0.8]);
        p.o(INK, -0.01, -0.8, 0.025, 0.02);
        if (o.plume) p.p(o.plume, [-0.06, -0.86, -0.2, -1.0, -0.12, -0.82, -0.26, -0.86, -0.13, -0.74]);
        break;
      case 'feathers':
        // A band round the brow, and a fan of feathers standing in it.
        for (const [fx, fy, c] of [[-0.2, -1.02, 0], [-0.1, -1.1, 1], [0.01, -1.13, 0], [0.12, -1.08, 1]] as [number, number, number][]) {
          p.p(c ? hc : BONE, [fx * 0.4 - 0.03, -0.8, fx - 0.04, fy + 0.04, fx + 0.02, fy, fx * 0.4 + 0.04, -0.8]);
        }
        p.b(GOLD, 0.01, -0.79, 0.24, 0.05, 0.02);
        break;
      default:
    }
    if (o.lizard) {
      p.o('#f4d35e', 0.075, -0.71, 0.024);
      p.o(INK, 0.08, -0.71, 0.011);
    } else p.o(INK, 0.065, -0.695, 0.016);
    if (o.goggles) {
      p.l(LEATHER, 0.03, [-0.1, -0.78, 0.12, -0.78]);
      p.o(GOLD, 0.05, -0.79, 0.045);
      p.o('#bfe6f2', 0.05, -0.79, 0.026);
    }
    if (o.beard) {
      // A beard over the chest, and a nose above it.
      p.s(o.beard, [-0.02, -0.67, 0.13, -0.66, 0.16, -0.5, 0.1, -0.34, 0.02, -0.4, -0.04, -0.56]);
      p.o(skin, 0.11, -0.68, 0.035, 0.03);
    }
    if (o.tusks) {
      // An ogre: a heavy brow and a tusk.
      p.l(INK, 0.022, [0.02, -0.735, 0.11, -0.72]);
      p.p(BONE, [0.07, -0.62, 0.1, -0.7, 0.115, -0.62]);
    }
    // The near arm and what it holds.
    switch (o.weapon ?? 'none') {
      case 'sword':
        p.l(STEEL, 0.045, [0.17, -0.44, 0.34, -0.8]);
        p.l('#eef2f5', 0.015, [0.185, -0.46, 0.335, -0.78]);
        p.l(WOOD_D, 0.035, [0.12, -0.48, 0.23, -0.42]);
        p.l(o.tunicD, 0.075, [0.03, -0.53, 0.17, -0.43]);
        p.o(skin, 0.17, -0.43, 0.04);
        break;
      case 'blade':
        // A paddle of dark wood set with teeth of black glass.
        p.l(WOOD_D, 0.085, [0.19, -0.5, 0.36, -0.86]);
        for (const k of [0.2, 0.45, 0.7, 0.95]) {
          const bx = 0.19 + 0.17 * k, by = -0.5 - 0.36 * k;
          p.p('#2b2f3a', [bx + 0.02, by + 0.03, bx + 0.1, by - 0.01, bx + 0.05, by - 0.06]);
          p.p('#2b2f3a', [bx - 0.05, by + 0.0, bx - 0.11, by - 0.07, bx - 0.02, by - 0.07]);
        }
        p.l(o.tunicD, 0.075, [0.03, -0.53, 0.17, -0.43]);
        p.o(skin, 0.17, -0.43, 0.04);
        break;
      case 'axe':
        // A broad axe on a short haft, held up.
        p.l(WOOD, 0.04, [0.16, -0.38, 0.3, -0.88]);
        p.s(STEEL, [0.24, -0.92, 0.46, -0.98, 0.52, -0.76, 0.3, -0.7]);
        p.l('#eef2f5', 0.015, [0.45, -0.95, 0.5, -0.78]);
        p.l(o.tunicD, 0.08, [0.03, -0.53, 0.17, -0.43]);
        p.o(skin, 0.17, -0.43, 0.04);
        break;
      case 'gun': case 'rifle': {
        // A gun held level at the shoulder: a wooden stock, an iron barrel, a brass band.
        const end = o.weapon === 'rifle' ? 0.78 : 0.52;
        p.l(WOOD_D, 0.07, [0.02, -0.5, 0.26, -0.52]);
        p.l('#4a4d57', 0.04, [0.2, -0.535, end, -0.55]);
        p.l(GOLD, 0.045, [0.3, -0.535, 0.34, -0.537]);
        p.l(o.tunicD, 0.075, [0.03, -0.53, 0.2, -0.47]);
        p.o(skin, 0.22, -0.49, 0.04);
        break;
      }
      case 'pike': case 'spear': {
        const top = o.weapon === 'pike' ? -1.12 : -0.92;
        p.l(WOOD, 0.03, [-0.02, -0.02, 0.28, top + 0.1]);
        p.p(STEEL, [0.25, top + 0.12, 0.31, top + 0.1, 0.33, top - 0.06]);
        p.l(o.tunicD, 0.075, [0.03, -0.53, 0.13, -0.44]);
        p.o(skin, 0.13, -0.44, 0.04);
        break;
      }
      case 'staff':
        // A healer's staff: a long pole with a gilt head.
        p.l(WOOD, 0.035, [0.2, -0.08, 0.2, -0.98]);
        p.o(GOLD, 0.2, -1.02, 0.06);
        p.o('#fff3c4', 0.185, -1.035, 0.022);
        p.l(o.tunicD, 0.075, [0.03, -0.53, 0.19, -0.5]);
        p.o(skin, 0.2, -0.5, 0.04);
        break;
      case 'lance':
        p.l(WOOD, 0.035, [-0.2, -0.38, 0.62, -0.62]);
        p.p(STEEL, [0.6, -0.65, 0.6, -0.58, 0.74, -0.655]);
        p.l(o.tunicD, 0.075, [0.03, -0.53, 0.14, -0.47]);
        p.o(skin, 0.14, -0.47, 0.04);
        break;
      case 'bow':
        p.r(WOOD, 0.03, 0.06, -0.5, 0.22, -1.15, 1.15);
        p.l('#efe6cf', 0.012, [0.15, -0.7, 0.15, -0.3]);
        p.l(o.tunicD, 0.07, [0.02, -0.53, 0.14, -0.5]);
        p.o(skin, 0.27, -0.5, 0.035);
        break;
      case 'rock':
        // A boulder held up over the shoulder, to be thrown.
        p.l(o.tunicD, 0.085, [0.03, -0.53, 0.17, -0.7, 0.1, -0.9]);
        p.o(STONE_D, 0.1, -1.03, 0.16, 0.135);
        p.o(STONE, 0.06, -1.07, 0.08, 0.055);
        p.o(skin, 0.1, -0.9, 0.045);
        break;
      case 'club':
        p.l(WOOD_D, 0.07, [0.17, -0.42, 0.26, -0.66]);
        p.o(WOOD, 0.3, -0.76, 0.085, 0.12, 0.35);
        p.l(o.tunicD, 0.085, [0.03, -0.53, 0.17, -0.42]);
        p.o(skin, 0.17, -0.42, 0.045);
        break;
      default:
        p.l(o.tunicD, 0.075, [0.03, -0.53, 0.08, -0.36]);
        p.o(skin, 0.08, -0.36, 0.04);
    }
  });
}

interface Beast {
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

/** A four-legged beast from the side, facing right. */
function beast(p: Pen, o: Beast): void {
  const pose = o.pose ?? 0, s = o.s ?? 1, h = o.high, L = o.long, D = o.deep;
  scaled(p, s, () => {
    const swing = pose === 1 ? 0.09 : pose === 2 ? -0.07 : 0;
    const legW = o.kind === 'horse' ? 0.065 : 0.055;
    // Far legs first, darker.
    p.l(o.coatD, legW, [-L * 0.62, -h + D * 0.5, -L * 0.66 - swing, -0.03]);
    p.l(o.coatD, legW, [L * 0.52, -h + D * 0.5, L * 0.56 + swing, -0.03]);
    // Tail.
    if (o.kind === 'horse') p.s(o.coatD, [-L * 0.92, -h - D * 0.2, -L * 1.3, -h + 0.02, -L * 1.22, -h + 0.34, -L * 1.02, -h + 0.3, -L * 1.05, -h + 0.05]);
    else p.s(o.coat, [-L * 0.9, -h - D * 0.3, -L * 1.5, -h - D * 1.3, -L * 1.62, -h - D * 0.4, -L * 1.2, -h + D * 0.3]);
    // Body.
    p.o(o.coat, 0, -h, L, D);
    p.o(o.coat, L * 0.55, -h - D * 0.15, L * 0.5, D * 1.05);
    if (o.cloth) {
      p.s(o.cloth.main, [-L * 0.95, -h - D * 0.9, L * 0.75, -h - D * 0.95, L * 0.85, -h + D * 1.5, -L * 0.95, -h + D * 1.45]);
      p.l(o.cloth.light, 0.03, [-L * 0.9, -h + D * 1.25, L * 0.8, -h + D * 1.3]);
    }
    // Near legs.
    p.l(o.coat, legW, [-L * 0.75, -h + D * 0.5, -L * 0.72 + swing, -0.03]);
    p.l(o.coat, legW, [L * 0.68, -h + D * 0.5, L * 0.7 - swing, -0.03]);
    if (o.kind === 'horse') {
      for (const fx of [-L * 0.72 + swing, L * 0.7 - swing, -L * 0.66 - swing, L * 0.56 + swing]) p.o(INK, fx, -0.02, 0.045, 0.03);
      // Neck, head, mane, ear.
      p.s(o.coat, [L * 0.55, -h - D * 0.9, L * 0.95, -h - D * 2.6, L * 1.3, -h - D * 2.4, L * 1.05, -h + D * 0.3]);
      p.o(o.coat, L * 1.3, -h - D * 2.2, 0.15, 0.085, 0.55);
      p.s(o.coatD, [L * 0.5, -h - D * 1.0, L * 0.78, -h - D * 2.7, L * 1.0, -h - D * 2.75, L * 0.8, -h - D * 1.2]);
      p.p(o.coat, [L * 1.02, -h - D * 2.7, L * 1.08, -h - D * 3.3, L * 1.18, -h - D * 2.7]);
      p.o(INK, L * 1.32, -h - D * 2.4, 0.016);
    } else {
      // A wolf: head low and forward, ears up, a long snout.
      p.s(o.coat, [L * 0.6, -h - D * 0.8, L * 1.05, -h - D * 1.5, L * 1.35, -h - D * 0.6, L * 1.0, -h + D * 0.5]);
      p.o(o.coat, L * 1.3, -h - D * 0.85, 0.11, 0.085);
      p.p(o.coat, [L * 1.3, -h - D * 1.2, L * 1.82, -h - D * 0.55, L * 1.35, -h - D * 0.2]);
      p.p(o.coatD, [L * 1.12, -h - D * 1.3, L * 1.14, -h - D * 2.3, L * 1.32, -h - D * 1.45]);
      p.o(INK, L * 1.8, -h - D * 0.6, 0.02);
      p.o('#f4d35e', L * 1.42, -h - D * 0.98, 0.018);
      p.p(BONE, [L * 1.5, -h - D * 0.42, L * 1.56, -h - D * 0.2, L * 1.62, -h - D * 0.45]);
    }
  });
}

// ---------------------------------------------------------------- the Saurians' beasts

const HIDE = '#86ab52', HIDE_D = '#5b7d35', BELLY = '#e6dba0', EYE = '#f4d35e';

interface Lizard {
  s?: number;
  hide: string;
  hideD: string;
  belly: string;
  team: Banner;
  pose?: number;
  /** Saddled for a rider: a cloth in its side's colours where feathers would be. */
  saddle?: boolean;
}

/** A raptor from the side, facing right: level from nose to tail on two legs, a sickle claw, feathers down its neck. */
function raptor(p: Pen, o: Lizard): void {
  const pose = o.pose ?? 0, sw = pose === 1 ? 0.1 : pose === 2 ? -0.08 : 0;
  scaled(p, o.s ?? 1, () => {
    // Tail, held out level.
    p.s(o.hide, [-0.1, -0.47, -0.46, -0.54 + sw * 0.3, -0.82, -0.46 + sw * 0.5, -0.46, -0.39, -0.12, -0.3]);
    // The far leg.
    p.l(o.hideD, 0.06, [-0.02, -0.3, -0.13 - sw, -0.16, -0.06 - sw, -0.03]);
    p.l(o.hideD, 0.045, [-0.07 - sw, -0.02, 0.05 - sw, -0.02]);
    // Body and belly.
    p.o(o.hide, 0.05, -0.42, 0.27, 0.155, -0.2);
    p.o(o.belly, 0.1, -0.36, 0.17, 0.07, -0.2);
    // Neck and head: a long jaw, a bright eye.
    p.s(o.hide, [0.2, -0.5, 0.33, -0.76, 0.46, -0.74, 0.34, -0.4]);
    p.s(o.hide, [0.3, -0.81, 0.52, -0.84, 0.72, -0.73, 0.53, -0.64, 0.32, -0.66]);
    p.l(INK, 0.014, [0.46, -0.7, 0.69, -0.72]);
    p.p(BONE, [0.55, -0.705, 0.58, -0.66, 0.61, -0.71]);
    p.o(EYE, 0.45, -0.765, 0.026);
    p.o(INK, 0.456, -0.765, 0.012);
    if (o.saddle) {
      p.s(o.team.main, [-0.2, -0.6, 0.16, -0.64, 0.2, -0.36, -0.2, -0.3]);
      p.l(o.team.light, 0.03, [-0.19, -0.35, 0.19, -0.41]);
    } else {
      // Feathers down the neck and back, in its side's colours.
      p.p(o.team.main, [0.33, -0.83, 0.2, -1.0, 0.23, -0.8, 0.08, -0.92, 0.14, -0.7, -0.03, -0.78, 0.05, -0.58, -0.12, -0.64, -0.04, -0.5, 0.2, -0.56]);
    }
    // The near leg: a heavy thigh, a shank, a foot with its claw up.
    p.o(o.hide, -0.02, -0.33, 0.1, 0.135, 0.3);
    p.l(o.hide, 0.066, [-0.02, -0.25, 0.09 + sw, -0.15, 0.0 + sw, -0.03]);
    p.l(o.hide, 0.05, [0.0 + sw, -0.02, 0.13 + sw, -0.02]);
    p.p(BONE, [0.1 + sw, -0.05, 0.2 + sw, -0.11, 0.16 + sw, -0.02]);
    // A small arm, with its own claws.
    p.l(o.hideD, 0.036, [0.25, -0.44, 0.35, -0.36, 0.4, -0.4]);
  });
}

/** A spitter: upright on its tail, a frill spread behind its head and a sac at its throat. */
function spitter(p: Pen, o: Lizard): void {
  const pose = o.pose ?? 0, sw = pose === 1 ? 0.07 : pose === 2 ? -0.05 : 0;
  // Tail, along the ground.
  p.s(o.hide, [-0.06, -0.32, -0.32, -0.2, -0.6, -0.07, -0.63, -0.02, -0.3, -0.07, -0.04, -0.12]);
  p.l(o.hideD, 0.06, [0.0, -0.24, -0.07 - sw, -0.03]);
  p.l(o.hideD, 0.045, [-0.08 - sw, -0.02, 0.03 - sw, -0.02]);
  // Body, standing up.
  p.o(o.hide, 0.02, -0.42, 0.16, 0.25, 0.15);
  p.o(o.belly, 0.085, -0.4, 0.085, 0.19, 0.15);
  p.l(o.hide, 0.07, [0.03, -0.24, 0.09 + sw, -0.03]);
  p.l(o.hide, 0.05, [0.08 + sw, -0.02, 0.2 + sw, -0.02]);
  // The frill, in its side's colours, ribbed.
  p.p(o.team.main, [0.1, -0.84, -0.2, -0.9, -0.2, -1.1, -0.06, -1.24, 0.12, -1.28, 0.27, -1.18, 0.22, -0.9]);
  for (const [fx, fy] of [[-0.17, -1.0], [-0.11, -1.16], [0.04, -1.24], [0.2, -1.17]] as [number, number][]) p.l(o.team.dark, 0.016, [0.12, -0.9, fx, fy]);
  // Neck, head, and the sac it spits from.
  p.s(o.hide, [-0.02, -0.6, 0.05, -0.88, 0.2, -0.88, 0.16, -0.54]);
  p.o(o.belly, 0.2, -0.77, 0.075, 0.065);
  p.s(o.hide, [0.05, -0.97, 0.24, -1.0, 0.45, -0.91, 0.27, -0.81, 0.07, -0.83]);
  p.l(INK, 0.014, [0.24, -0.87, 0.43, -0.895]);
  p.o(EYE, 0.2, -0.93, 0.026);
  p.o(INK, 0.206, -0.93, 0.012);
  p.l(o.hideD, 0.036, [0.1, -0.52, 0.22, -0.45, 0.26, -0.5]);
}

/** A hornback: four square legs under a plated back, a bone frill, a horn at the brow and one on the nose. */
function hornback(p: Pen, o: Lizard): void {
  const pose = o.pose ?? 0, sw = pose === 1 ? 0.07 : pose === 2 ? -0.05 : 0;
  const hide = '#b59258', hideD = '#806236', plate = '#6f5a3c';
  p.s(hide, [-0.5, -0.56, -0.9, -0.46, -1.08, -0.26, -0.82, -0.3, -0.5, -0.32]);
  p.l(hideD, 0.13, [-0.34, -0.32, -0.36 - sw, -0.06]);
  p.l(hideD, 0.13, [0.32, -0.32, 0.34 + sw, -0.06]);
  p.o(hide, -0.05, -0.47, 0.56, 0.3);
  p.o(o.belly, -0.02, -0.33, 0.4, 0.13);
  // Plates down the back.
  p.s(plate, [-0.56, -0.56, -0.34, -0.8, 0.08, -0.84, 0.42, -0.68, 0.1, -0.62, -0.3, -0.6]);
  for (const hx of [-0.36, -0.16, 0.06, 0.26]) p.p(BONE, [hx - 0.07, -0.76, hx, -0.92, hx + 0.07, -0.76]);
  // A cloth across it, in its side's colours.
  p.s(o.team.main, [-0.2, -0.8, 0.08, -0.82, 0.13, -0.44, -0.24, -0.42]);
  p.l(o.team.light, 0.03, [-0.23, -0.48, 0.12, -0.5]);
  p.l(hide, 0.14, [-0.42, -0.32, -0.4 + sw, -0.06]);
  p.l(hide, 0.14, [0.22, -0.32, 0.24 - sw, -0.06]);
  for (const fx of [-0.4 + sw, 0.24 - sw]) p.o(INK, fx + 0.02, -0.02, 0.085, 0.03);
  // The frill, rimmed in its side's colours; the head, the beak, the horns.
  p.o(o.team.main, 0.5, -0.68, 0.2, 0.31, 0.3);
  p.o(BONE, 0.53, -0.66, 0.15, 0.25, 0.3);
  p.s(hide, [0.48, -0.64, 0.72, -0.68, 1.0, -0.45, 0.94, -0.32, 0.6, -0.3, 0.46, -0.42]);
  p.p(hideD, [0.92, -0.46, 1.06, -0.36, 0.92, -0.3]);
  p.p(BONE, [0.64, -0.64, 0.98, -0.92, 0.76, -0.58]);
  p.p(BONE, [0.86, -0.52, 1.0, -0.68, 0.95, -0.47]);
  p.o(INK, 0.73, -0.52, 0.022);
}

/** A skywing on the wing: a long beak, a crest, wings of skin in its side's colours. */
function skywing(p: Pen, o: Lizard): void {
  const pose = o.pose ?? 0, flap = pose === 1 ? -0.24 : pose === 2 ? 0.14 : 0;
  const hide = '#c9a070', hideD = '#94703f';
  // The far wing, behind.
  p.s(o.team.dark, [0.3, -0.86, 0.34, -1.4 + flap, -0.34, -1.3 + flap, -0.06, -0.86]);
  // Legs trailing, and a short tail.
  p.l(hideD, 0.04, [-0.26, -0.68, -0.5, -0.56]);
  p.l(hideD, 0.04, [-0.2, -0.66, -0.42, -0.5]);
  p.s(hide, [-0.24, -0.82, -0.62, -0.8, -0.24, -0.68]);
  p.s(hide, [-0.36, -0.76, -0.06, -0.92, 0.32, -0.86, 0.22, -0.68, -0.18, -0.64]);
  p.o(o.belly, 0.02, -0.72, 0.2, 0.06);
  // The near wing: an arm, a long finger, skin between.
  p.p(o.team.main, [0.16, -0.86, 0.0, -1.5 + flap, -1.0, -1.26 + flap, -0.62, -1.08 + flap * 0.7, -0.7, -0.9 + flap * 0.4, -0.4, -0.86 + flap * 0.2, -0.36, -0.72]);
  p.l(hideD, 0.04, [0.14, -0.86, 0.0, -1.5 + flap, -0.98, -1.26 + flap]);
  p.l(o.team.dark, 0.02, [0.0, -1.46 + flap, -0.6, -1.08 + flap * 0.7]);
  p.l(o.team.dark, 0.02, [0.02, -1.4 + flap, -0.4, -0.88 + flap * 0.2]);
  p.p(BONE, [0.0, -1.5 + flap, 0.1, -1.6 + flap, 0.07, -1.47 + flap]);
  // Neck, head, beak and crest.
  p.s(hide, [0.2, -0.86, 0.44, -1.06, 0.6, -1.02, 0.4, -0.72]);
  p.o(hide, 0.6, -1.04, 0.13, 0.085, -0.2);
  p.p('#e9c46a', [0.66, -1.1, 1.14, -0.96, 0.66, -0.97]);
  p.l(INK, 0.012, [0.72, -1.02, 1.08, -0.97]);
  p.p(o.team.main, [0.6, -1.12, 0.28, -1.3, 0.5, -1.04]);
  p.o(EYE, 0.63, -1.06, 0.024);
  p.o(INK, 0.636, -1.06, 0.011);
}

/** A thunderer: a hill of a beast on four pillars, a neck like a tree, a blanket with the sun on it. */
function thunderer(p: Pen, o: Lizard): void {
  const pose = o.pose ?? 0, sw = pose === 1 ? 0.07 : pose === 2 ? -0.05 : 0;
  const hide = '#8fa39a', hideD = '#5f7269';
  p.s(hide, [-0.6, -0.86, -1.3, -0.72, -1.82, -0.36, -1.86, -0.28, -1.2, -0.44, -0.6, -0.5]);
  p.l(hideD, 0.2, [-0.44, -0.5, -0.46 - sw, -0.08]);
  p.l(hideD, 0.2, [0.38, -0.5, 0.4 + sw, -0.08]);
  p.o(hide, -0.05, -0.76, 0.74, 0.43);
  p.o(o.belly, -0.02, -0.56, 0.55, 0.2);
  // The neck and the small head at the top of it.
  p.s(hide, [0.36, -1.02, 0.8, -1.5, 1.06, -1.9, 1.22, -1.84, 1.02, -1.36, 0.66, -0.66]);
  p.o(hide, 1.22, -1.9, 0.18, 0.1, 0.2);
  p.l(INK, 0.014, [1.24, -1.85, 1.38, -1.82]);
  p.o(INK, 1.2, -1.93, 0.02);
  // Its blanket.
  p.s(o.team.main, [-0.36, -1.17, 0.2, -1.19, 0.27, -0.66, -0.42, -0.64]);
  p.l(o.team.light, 0.04, [-0.4, -0.72, 0.25, -0.74]);
  p.o(GOLD, -0.07, -0.93, 0.085);
  p.l(hide, 0.22, [-0.56, -0.5, -0.54 + sw, -0.08]);
  p.l(hide, 0.22, [0.24, -0.5, 0.26 - sw, -0.08]);
  for (const fx of [-0.54 + sw, 0.26 - sw]) p.o(hideD, fx + 0.02, -0.04, 0.15, 0.05);
}

/** A tyrant: two great legs, a head that is mostly jaw, and its side's war paint down its back. */
function tyrant(p: Pen, o: Lizard): void {
  const pose = o.pose ?? 0, sw = pose === 1 ? 0.12 : pose === 2 ? -0.09 : 0;
  const hide = '#6f8f4a', hideD = '#4a6530';
  p.s(hide, [-0.3, -1.04, -1.0, -1.06 + sw * 0.3, -1.62, -0.82 + sw * 0.5, -1.0, -0.76, -0.3, -0.64]);
  p.l(hideD, 0.16, [-0.04, -0.6, -0.26 - sw, -0.32, -0.1 - sw, -0.07]);
  p.s(hideD, [-0.16 - sw, -0.12, 0.14 - sw, -0.08, 0.14 - sw, 0, -0.18 - sw, 0]);
  p.o(hide, 0.1, -0.92, 0.56, 0.35, -0.25);
  p.o(o.belly, 0.24, -0.78, 0.36, 0.16, -0.25);
  for (const sx of [-0.28, -0.06, 0.16]) p.l(o.team.main, 0.07, [sx, -1.22 - sx * 0.2, sx - 0.08, -0.98 - sx * 0.2]);
  // Neck and head.
  p.s(hide, [0.4, -1.12, 0.62, -1.52, 0.92, -1.48, 0.72, -0.86]);
  p.s(hide, [0.56, -1.64, 1.0, -1.7, 1.42, -1.52, 1.4, -1.36, 0.96, -1.32, 0.6, -1.36]);
  p.s(hideD, [0.68, -1.34, 1.3, -1.3, 1.24, -1.16, 0.72, -1.2]);
  for (let i = 0; i < 5; i++) p.p(BONE, [0.84 + i * 0.11, -1.335, 0.87 + i * 0.11, -1.25, 0.9 + i * 0.11, -1.335]);
  p.l(INK, 0.03, [0.74, -1.56, 0.94, -1.52]);
  p.o(EYE, 0.86, -1.5, 0.035);
  p.o(INK, 0.87, -1.5, 0.016);
  // The near leg and its foot.
  p.o(hide, -0.02, -0.68, 0.25, 0.31, 0.3);
  p.l(hide, 0.17, [-0.02, -0.5, 0.2 + sw, -0.3, 0.03 + sw, -0.08]);
  p.s(hide, [-0.06 + sw, -0.13, 0.3 + sw, -0.09, 0.32 + sw, 0, -0.08 + sw, 0]);
  for (const cx of [0.14, 0.24]) p.p(BONE, [cx + sw, -0.06, cx + 0.1 + sw, -0.03, cx + sw, 0]);
  p.l(hideD, 0.06, [0.5, -0.94, 0.68, -0.82, 0.76, -0.88]);
}

// ---------------------------------------------------------------- the Dwarves' engines

const IRON = '#7b838c', IRON_D = '#4c535b', BRASS = '#c9a24e', EMBER = '#f08a2e';

/** A wheel seen from the side: an iron rim, wooden spokes that turn with the stride. */
function wheel(p: Pen, x: number, y: number, r: number, pose: number): void {
  p.o(IRON_D, x, y, r);
  p.o(WOOD, x, y, r * 0.7);
  const a = pose === 1 ? 0.5 : pose === 2 ? 1.0 : 0;
  for (let i = 0; i < 3; i++) {
    const cx = Math.cos(a + (i * Math.PI) / 3) * r * 0.66, cy = Math.sin(a + (i * Math.PI) / 3) * r * 0.66;
    p.l(WOOD_D, r * 0.16, [x - cx, y - cy, x + cx, y + cy]);
  }
  p.o(IRON_D, x, y, r * 0.2);
}

/** A steam wagon: an iron box on four wheels with a boiler and a chimney behind and a gun out in front. */
function steamWagon(p: Pen, team: Banner, pose: number): void {
  p.b(IRON_D, -0.44, -0.9, 0.14, 0.4, 0.02);
  p.b(BRASS, -0.44, -1.1, 0.2, 0.06, 0.02);
  p.o(BRASS, -0.38, -0.52, 0.24, 0.22);
  p.l(WOOD_D, 0.03, [-0.38, -0.74, -0.38, -0.3]);
  // The hull, its front sloped, plated in its side's colours.
  p.s(IRON, [-0.3, -0.2, -0.3, -0.7, 0.3, -0.74, 0.66, -0.48, 0.66, -0.2]);
  p.s(team.main, [-0.2, -0.66, 0.28, -0.69, 0.52, -0.5, 0.52, -0.38, -0.2, -0.38]);
  p.l(team.light, 0.03, [-0.18, -0.42, 0.5, -0.42]);
  for (const rx of [-0.2, 0.02, 0.24, 0.46]) p.o(IRON_D, rx, -0.28, 0.022);
  p.b(INK, 0.34, -0.57, 0.14, 0.035);
  // The gun.
  p.l(IRON_D, 0.1, [0.44, -0.56, 0.98, -0.62]);
  p.o(INK, 1.0, -0.62, 0.035, 0.055);
  wheel(p, -0.3, -0.16, 0.18, pose);
  wheel(p, 0.36, -0.16, 0.18, pose);
}

/** A Boar Rider: a dwarf with an axe to throw, on a bristling boar with its tusks up. */
function boarRider(p: Pen, team: Banner, pose: number): void {
  beast(p, { kind: 'wolf', coat: '#6e4a33', coatD: '#49301f', high: 0.36, long: 0.3, deep: 0.19, pose, s: 1.02 });
  // Bristles along its back, and tusks.
  for (const x of [-0.2, -0.08, 0.04, 0.16]) p.l('#3a2618', 0.03, [x, -0.5, x - 0.03, -0.58]);
  p.l(BONE, 0.03, [0.5, -0.3, 0.56, -0.4]);
  p.l(BONE, 0.03, [0.44, -0.3, 0.49, -0.38]);
  person(p, { s: 0.74, bulk: 1.3, tunic: team.main, tunicD: team.dark, hat: 'helm', horns: true, weapon: 'axe', beard: '#b5552d', seat: 0.34, legs: '#4a4d57' });
}

/** A Bolt Thrower: a great crossbow on a wheeled bed, its bolt laid and pointed at the sky. */
function boltThrower(p: Pen, team: Banner, pose: number): void {
  p.l(WOOD_D, 0.025, [-0.4, -0.2, -0.4, -0.82]);
  p.p(team.main, [-0.4, -0.82, -0.16, -0.74, -0.4, -0.66]);
  p.b(WOOD, 0, -0.18, 0.8, 0.1, 0.03);
  // The stock, raised, and the bow across it.
  p.l(WOOD_D, 0.08, [-0.2, -0.24, 0.42, -0.74]);
  p.l(WOOD, 0.05, [0.06, -0.86, 0.26, -0.6, 0.5, -0.42]);
  p.l('#e9e2cf', 0.014, [0.06, -0.86, 0.02, -0.42, 0.5, -0.42]);
  // The bolt: an iron head on an ash shaft.
  p.l('#d8c9a0', 0.03, [-0.06, -0.36, 0.56, -0.86]);
  p.p(IRON, [0.5, -0.88, 0.68, -0.96, 0.6, -0.78]);
  wheel(p, -0.26, -0.1, 0.12, pose);
  wheel(p, 0.28, -0.1, 0.12, pose);
}

/** A Gyrocopter: a brass barrel with a dwarf in it, under a rotor, its tail in its side's colours. */
function gyrocopter(p: Pen, team: Banner, pose: number): void {
  const bob = pose === 1 ? -0.03 : pose === 2 ? 0.02 : 0;
  // The tail and its fin.
  p.l(IRON_D, 0.06, [-0.3, -0.62 + bob, -0.78, -0.74 + bob]);
  p.p(team.main, [-0.72, -0.72 + bob, -0.92, -0.98 + bob, -0.62, -0.8 + bob]);
  // The barrel, banded.
  p.o(BRASS, 0, -0.6 + bob, 0.4, 0.24);
  p.o('#e0bd6a', -0.04, -0.66 + bob, 0.26, 0.11);
  p.l(IRON_D, 0.03, [-0.14, -0.82 + bob, -0.14, -0.38 + bob]);
  p.l(IRON_D, 0.03, [0.16, -0.82 + bob, 0.16, -0.38 + bob]);
  // The dwarf: a helm, goggles and a beard over the rim.
  p.o(STEEL, 0.02, -0.9 + bob, 0.12, 0.11);
  p.o(SKIN, 0.06, -0.84 + bob, 0.09, 0.07);
  p.o(INK, 0.1, -0.86 + bob, 0.028);
  p.p('#b5552d', [-0.02, -0.82 + bob, 0.16, -0.8 + bob, 0.08, -0.68 + bob]);
  // The gun under its nose, and the skids.
  p.l(IRON_D, 0.06, [0.3, -0.5 + bob, 0.64, -0.46 + bob]);
  p.l(IRON_D, 0.03, [-0.2, -0.36 + bob, -0.24, -0.24 + bob]);
  p.l(IRON_D, 0.03, [0.18, -0.36 + bob, 0.22, -0.24 + bob]);
  p.l(IRON_D, 0.035, [-0.36, -0.24 + bob, 0.34, -0.24 + bob]);
  // The mast and the rotor, turning.
  p.l(IRON_D, 0.04, [0, -0.98 + bob, 0, -1.16 + bob]);
  const half = pose === 1 ? 0.3 : pose === 2 ? 0.78 : 0.62;
  p.l(WOOD_D, 0.045, [-half, -1.17 + bob, half, -1.17 + bob]);
  p.o(IRON_D, 0, -1.17 + bob, 0.05);
}

/** A mortar: a squat barrel pointed at the sky on a wooden bed with small wheels, shells beside it. */
function mortar(p: Pen, team: Banner, pose: number): void {
  p.l(WOOD_D, 0.025, [-0.34, -0.2, -0.34, -0.78]);
  p.p(team.main, [-0.34, -0.78, -0.1, -0.7, -0.34, -0.62]);
  p.b(WOOD, 0, -0.18, 0.74, 0.1, 0.03);
  p.l(WOOD_D, 0.05, [-0.1, -0.2, 0.3, -0.36]);
  p.l(IRON_D, 0.24, [-0.06, -0.26, 0.17, -0.62]);
  p.l(BRASS, 0.26, [0.02, -0.38, 0.04, -0.41]);
  p.o(INK, 0.2, -0.67, 0.1, 0.05, -0.55);
  for (const [sx, sy] of [[-0.24, -0.26], [-0.16, -0.26], [-0.2, -0.33]] as [number, number][]) p.o(IRON_D, sx, sy, 0.045);
  wheel(p, -0.24, -0.1, 0.11, pose);
  wheel(p, 0.26, -0.1, 0.11, pose);
}

/** An iron colossus: a furnace on two legs, a gun for one arm, an eye slit that glows, pipes smoking at its back. */
function colossus(p: Pen, team: Banner, pose: number): void {
  const sw = pose === 1 ? 0.1 : pose === 2 ? -0.08 : 0;
  p.b(IRON_D, -0.14 - sw, -0.32, 0.26, 0.64, 0.05);
  p.b(IRON_D, -0.12 - sw, -0.05, 0.4, 0.1, 0.03);
  p.b(IRON_D, -0.44, -1.52, 0.11, 0.44, 0.02);
  p.b(IRON_D, -0.28, -1.6, 0.11, 0.48, 0.02);
  p.b(BRASS, -0.44, -1.74, 0.15, 0.05, 0.02);
  p.b(BRASS, -0.28, -1.84, 0.15, 0.05, 0.02);
  // The body: a boiler with a grate, the fire showing through it.
  p.s(IRON, [-0.5, -0.6, -0.58, -1.2, -0.32, -1.48, 0.3, -1.48, 0.52, -1.2, 0.46, -0.6]);
  p.b(INK, 0.06, -0.92, 0.36, 0.32, 0.05);
  p.b(EMBER, 0.06, -0.92, 0.28, 0.24, 0.04);
  p.b('#ffd76a', 0.06, -0.86, 0.2, 0.1, 0.04);
  for (const gx of [-0.03, 0.06, 0.15]) p.l(INK, 0.025, [gx, -1.04, gx, -0.8]);
  for (const [rx, ry] of [[-0.36, -0.7], [-0.4, -1.1], [0.36, -0.7], [0.4, -1.1]] as [number, number][]) p.o(IRON_D, rx, ry, 0.025);
  // The head: a helm with a slit.
  p.s(IRON_D, [-0.04, -1.46, -0.04, -1.72, 0.12, -1.8, 0.32, -1.72, 0.32, -1.46]);
  p.b('#ffd76a', 0.19, -1.62, 0.18, 0.04);
  // Its side's colours on the shoulders, and a gun for an arm.
  p.o(team.main, -0.24, -1.38, 0.26, 0.16, -0.25);
  p.l(IRON_D, 0.2, [0.36, -1.22, 0.7, -1.08]);
  p.l(IRON, 0.17, [0.6, -1.1, 1.2, -1.02]);
  p.l(BRASS, 0.19, [0.78, -1.08, 0.82, -1.075]);
  p.o(INK, 1.21, -1.02, 0.045, 0.08);
  p.o(team.main, 0.38, -1.32, 0.2, 0.15, 0.25);
  p.b(IRON, 0.16 + sw, -0.32, 0.28, 0.64, 0.05);
  p.b(IRON_D, 0.2 + sw, -0.05, 0.44, 0.1, 0.03);
  p.b(IRON_D, 0.16 + sw, -0.36, 0.3, 0.08, 0.02);
}

/** A war boar from the side, facing right: a hill of bristle on short legs, tusks, a cloth of its side's colours. */
function boar(p: Pen, o: { coat: string; coatD: string; team: Banner; pose?: number; s?: number }): void {
  const pose = o.pose ?? 0, sw = pose === 1 ? 0.07 : pose === 2 ? -0.05 : 0;
  scaled(p, o.s ?? 1, () => {
    p.l(o.coatD, 0.09, [-0.3, -0.3, -0.34 - sw, -0.03]);
    p.l(o.coatD, 0.09, [0.26, -0.3, 0.3 + sw, -0.03]);
    p.l(o.coatD, 0.03, [-0.52, -0.56, -0.64, -0.7, -0.6, -0.5]);
    p.o(o.coat, -0.04, -0.46, 0.5, 0.28);
    // Bristles along its back.
    p.p(o.coatD, [-0.44, -0.66, -0.36, -0.84, -0.26, -0.7, -0.16, -0.88, -0.06, -0.72, 0.06, -0.9, 0.16, -0.72, 0.28, -0.86, 0.34, -0.66]);
    p.s(o.team.main, [-0.26, -0.72, 0.1, -0.74, 0.14, -0.36, -0.28, -0.34]);
    p.l(o.team.light, 0.03, [-0.27, -0.4, 0.13, -0.42]);
    p.l(o.coat, 0.1, [-0.38, -0.3, -0.36 + sw, -0.03]);
    p.l(o.coat, 0.1, [0.18, -0.3, 0.2 - sw, -0.03]);
    for (const fx of [-0.36 + sw, 0.2 - sw, -0.34 - sw, 0.3 + sw]) p.o(INK, fx + 0.01, -0.02, 0.055, 0.03);
    // Head, low and forward: a snout, a tusk, a small eye, an ear.
    p.s(o.coat, [0.3, -0.68, 0.56, -0.62, 0.86, -0.4, 0.8, -0.28, 0.5, -0.26, 0.3, -0.36]);
    p.o(o.coatD, 0.84, -0.35, 0.06, 0.075);
    p.p(BONE, [0.66, -0.3, 0.74, -0.48, 0.78, -0.3]);
    p.p(o.coatD, [0.38, -0.66, 0.4, -0.84, 0.52, -0.66]);
    p.o(INK, 0.6, -0.5, 0.02);
  });
}

/** A dragon seen from the side on the wing: a long body, a wing raised, a jaw full of fire. A wyvern has a barb to its tail; an old one has horns. */
function drake(p: Pen, o: { wing: string; wingD: string; body: string; belly: string; crest: string; pose?: number; s?: number; barb?: boolean; horns?: boolean }): void {
  const pose = o.pose ?? 0, flap = pose === 1 ? -0.25 : pose === 2 ? 0.12 : 0;
  scaled(p, o.s ?? 1, () => {
    p.s(o.wing, [-0.1, -0.75, -0.55, -1.5 + flap, 0.25, -1.62 + flap, 0.62, -1.2 + flap * 0.5, 0.25, -0.8]);
    p.l(o.wingD, 0.03, [-0.02, -0.8, -0.3, -1.42 + flap]);
    p.l(o.wingD, 0.03, [0.05, -0.8, 0.22, -1.5 + flap]);
    p.s(o.body, [-0.95, -0.52, -0.5, -0.86, 0.3, -0.84, 0.6, -0.62, 0.3, -0.42, -0.5, -0.46]);
    p.s(o.belly, [-0.5, -0.5, 0.25, -0.5, 0.45, -0.6, 0.2, -0.42, -0.45, -0.44]);
    p.s(o.body, [-0.6, -0.56, -1.2, -0.44, -1.45, -0.7, -1.2, -0.56]);
    if (o.barb) p.p(BONE, [-1.4, -0.82, -1.66, -0.66, -1.5, -0.58, -1.34, -0.62]);
    else p.p(o.crest, [-1.38, -0.78, -1.56, -0.6, -1.34, -0.6]);
    p.s(o.body, [0.35, -0.8, 0.7, -1.12, 0.98, -1.08, 0.78, -0.84, 0.5, -0.56]);
    p.o(o.body, 0.98, -1.04, 0.2, 0.11, -0.2);
    p.p(o.body, [0.95, -0.96, 1.32, -0.98, 0.98, -0.86]);
    p.p(BONE, [0.82, -1.14, 0.7, -1.34, 0.92, -1.14]);
    if (o.horns) {
      p.p(BONE, [0.9, -1.14, 0.74, -1.44, 0.99, -1.14]);
      p.p(o.crest, [0.5, -0.94, 0.4, -1.12, 0.6, -1.0, 0.56, -1.2, 0.72, -1.08]);
    }
    p.o('#f4d35e', 1.04, -1.08, 0.025);
    p.l(o.body, 0.07, [-0.2, -0.46, -0.14, -0.3]);
    p.l(o.body, 0.07, [0.2, -0.46, 0.28, -0.3]);
  });
}

// ---------------------------------------------------------------- more wild things (M8)

/** A giant spider from the side, facing right: a fat body with a red mark on it, a small head, eight bent legs. */
function spider(p: Pen, pose = 0): void {
  const BODY = '#43384d', BODY_D = '#2b2333', MARK = '#c2452f';
  const sw = pose === 1 ? 0.05 : pose === 2 ? -0.05 : 0;
  // Each leg goes up from the hip to a knee and down to a foot; alternate legs swing opposite ways.
  const legs: [number, number, number, number][] = [[-0.1, -0.5, -0.76, 1], [-0.02, -0.3, -0.46, -1], [0.1, 0.36, 0.5, 1], [0.18, 0.6, 0.86, -1]];
  for (const [hx, kx, fx, k] of legs) p.l(BODY_D, 0.04, [hx, -0.34, kx, -0.68, fx + k * sw, -0.02]);
  p.o(BODY, -0.3, -0.38, 0.31, 0.25);
  p.p(MARK, [-0.34, -0.58, -0.26, -0.46, -0.34, -0.36, -0.42, -0.46]);
  p.o(BODY, 0.13, -0.32, 0.17, 0.14);
  for (const [hx, kx, fx, k] of legs) p.l(BODY, 0.045, [hx + 0.03, -0.3, kx + 0.06, -0.56, fx + 0.07 - k * sw, -0.02]);
  p.o('#f0d94a', 0.23, -0.37, 0.026);
  p.o('#f0d94a', 0.165, -0.4, 0.02);
  p.l(BONE, 0.028, [0.26, -0.27, 0.31, -0.16]);
  p.l(BONE, 0.028, [0.2, -0.25, 0.25, -0.15]);
}

/** A harpy on the wing: a bird's body and talons, a woman's head and breast, hair streaming behind. */
function harpy(p: Pen, pose = 0): void {
  const flap = pose === 1 ? -0.22 : pose === 2 ? 0.12 : 0;
  const F = '#8d6f92', FD = '#5f4766', SK = '#dcbb9c', HAIR = '#2c2530';
  p.s(FD, [0.12, -0.8, 0.22, -1.32 + flap, -0.4, -1.2 + flap, -0.1, -0.8]);
  p.s(F, [-0.2, -0.74, -0.64, -0.62, -0.58, -0.5, -0.22, -0.6]);
  p.l(BRASS, 0.035, [-0.06, -0.6, -0.16, -0.42, -0.07, -0.35]);
  p.l(BRASS, 0.035, [0.05, -0.6, -0.01, -0.42, 0.08, -0.35]);
  p.o(F, -0.02, -0.72, 0.23, 0.14);
  p.o(SK, 0.15, -0.8, 0.1, 0.11);
  p.p(F, [0.06, -0.82, -0.04, -1.44 + flap, -0.88, -1.2 + flap, -0.56, -1.04 + flap * 0.7, -0.62, -0.86 + flap * 0.4, -0.3, -0.8]);
  p.l(FD, 0.02, [-0.04, -1.38 + flap, -0.52, -1.04 + flap * 0.7]);
  p.l(FD, 0.02, [0.0, -1.3 + flap, -0.3, -0.84]);
  p.o(SK, 0.27, -0.99, 0.09, 0.095);
  p.s(HAIR, [0.2, -1.09, 0.31, -1.11, 0.35, -1.03, 0.24, -1.0, 0.0, -0.9, -0.16, -0.95, 0.12, -1.05]);
  p.o(INK, 0.31, -0.99, 0.014);
  p.l('#a8523f', 0.014, [0.31, -0.94, 0.355, -0.94]);
}

/** A wraith: a hood with nothing in it but two lights, a shroud in rags that does not reach the ground, a hand of bone. */
function wraith(p: Pen, pose = 0): void {
  const SH = '#63727f', SHD = '#414d59', GLOW = '#c8fff2';
  const sway = pose === 1 ? 0.04 : pose === 2 ? -0.04 : 0;
  p.s(SHD, [-0.2, -0.62, -0.27 + sway, -0.2, -0.16, -0.27, -0.1 + sway, -0.08, -0.02, -0.25, 0.06 + sway, -0.1, 0.12, -0.27, 0.21 + sway, -0.16, 0.19, -0.62]);
  p.s(SH, [-0.18, -0.82, -0.21, -0.4, 0.17, -0.4, 0.18, -0.8, 0.0, -0.9]);
  p.s(SH, [-0.17, -0.74, -0.15, -0.99, 0.02, -1.07, 0.17, -0.99, 0.19, -0.76, 0.02, -0.7]);
  p.o('#1d222a', 0.055, -0.87, 0.09, 0.105);
  p.o(GLOW, 0.03, -0.88, 0.019);
  p.o(GLOW, 0.095, -0.88, 0.019);
  p.l(SH, 0.07, [0.08, -0.66, 0.3, -0.6]);
  for (const [fx, fy] of [[0.41, -0.65], [0.42, -0.585], [0.39, -0.53]] as [number, number][]) p.l(BONE, 0.016, [0.3, -0.6, fx, fy]);
}

/** A golem of stone: blocks set on blocks, a small head sunk between its shoulders, lights for eyes, moss where it has stood. */
function golem(p: Pen, pose = 0): void {
  const R = '#9d998e', RD = '#716d64', RL = '#c0bbae', MOSS = '#7c9a52';
  const sw = pose === 1 ? 0.06 : pose === 2 ? -0.05 : 0;
  p.b(RD, -0.2 - sw, -0.2, 0.27, 0.4, 0.04);
  p.b(R, 0.18 + sw, -0.2, 0.27, 0.4, 0.04);
  p.b(RD, -0.44, -0.72, 0.22, 0.6, 0.06);
  p.b(R, 0, -0.78, 0.76, 0.76, 0.08);
  p.b(RL, -0.08, -0.99, 0.42, 0.2, 0.05);
  p.l(RD, 0.025, [-0.2, -0.62, 0.0, -0.5, 0.12, -0.68]);
  p.b(R, 0.08, -1.27, 0.34, 0.28, 0.06);
  p.o('#ffd35e', 0.11, -1.28, 0.03);
  p.o('#ffd35e', 0.21, -1.28, 0.03);
  p.b(R, 0.47, -0.76, 0.24, 0.6, 0.06);
  p.b(RL, 0.49, -0.42, 0.3, 0.26, 0.07);
  p.o(MOSS, -0.27, -1.15, 0.15, 0.06);
}

/** Paints a creature of a side, standing on its feet, facing right. `pose` 1 and 2 are the halves of a stride. */
export function paintCreature(p: Pen, kind: number, team: Banner, pose = 0): void {
  switch (kind) {
    case K.Swordsman:
      person(p, { tunic: team.main, tunicD: team.dark, hat: 'helm', weapon: 'sword', shield: team, pose });
      break;
    case K.Archer:
      person(p, { tunic: '#6f8a4a', tunicD: '#4d6433', hat: 'hood', hatC: team.main, weapon: 'bow', pose, s: 0.96 });
      break;
    case K.Pikeman:
      person(p, { tunic: team.main, tunicD: team.dark, hat: 'kettle', weapon: 'pike', pose, legs: '#4a4d57' });
      break;
    case K.Knight:
      beast(p, { kind: 'horse', coat: '#9a6b43', coatD: '#6d4829', high: 0.5, long: 0.3, deep: 0.15, pose, cloth: team, s: 1.05 });
      person(p, { tunic: STEEL, tunicD: STEEL_D, hat: 'helm', weapon: 'lance', shield: team, seat: 0.4, s: 1.02, legs: STEEL_D });
      p.l(team.main, 0.05, [0.0, -1.3, -0.06, -1.42]);
      break;
    case K.Champion:
      beast(p, { kind: 'horse', coat: team === BANNERS[1] ? '#3a332e' : '#ece6da', coatD: team === BANNERS[1] ? '#201c19' : '#b9b1a2', high: 0.54, long: 0.33, deep: 0.16, pose, cloth: team, s: 1.12 });
      person(p, { tunic: STEEL, tunicD: STEEL_D, hat: 'crown', weapon: 'sword', cape: team.main, seat: 0.48, s: 1.1, legs: STEEL_D });
      break;
    case K.Catapult:
      // A timber frame on wheels, its arm drawn back.
      p.b(WOOD, 0, -0.2, 0.86, 0.12, 0.03);
      p.l(WOOD_D, 0.07, [-0.25, -0.2, -0.05, -0.62, 0.2, -0.2]);
      p.l(WOOD, 0.06, [-0.5, -0.3, 0.22, -0.74]);
      p.o(WOOD_D, -0.52, -0.3, 0.1, 0.07);
      p.o(STONE_D, -0.52, -0.34, 0.07);
      p.b(STONE_D, 0.27, -0.66, 0.16, 0.2, 0.03);
      p.l(team.main, 0.05, [-0.05, -0.62, -0.05, -0.8]);
      for (const wx of [-0.3, 0.3]) {
        p.o(WOOD_D, wx, -0.12, 0.13);
        p.o(WOOD, wx, -0.12, 0.085);
        p.o(WOOD_D, wx, -0.12, 0.03);
      }
      break;
    case K.Dragon:
      drake(p, { wing: team.main, wingD: team.dark, body: team.dark, belly: '#e9d9a6', crest: team.main, pose });
      break;
    case K.Goblin:
      person(p, { s: 0.74, skin: '#8fb04e', tunic: '#7a5a3a', tunicD: '#55402a', hat: 'bare', weapon: 'spear', ears: true, pose, legs: '#4c3a28' });
      break;
    case K.Brigand:
      person(p, { tunic: '#5b5148', tunicD: '#3d3630', hat: 'hood', hatC: '#7a2f2a', weapon: 'bow', pose, legs: '#3d3630' });
      break;
    case K.Ogre:
      person(p, { s: 1.62, skin: '#9aa37a', tunic: '#9aa37a', tunicD: '#6f5a3a', hat: 'bare', weapon: 'club', bulk: 1.55, pose, legs: '#9aa37a', tusks: true });
      break;
    case K.Wolf:
      beast(p, { kind: 'wolf', coat: '#8c8f93', coatD: '#5c5f63', high: 0.33, long: 0.24, deep: 0.1, pose });
      break;
    case K.Spider:
      spider(p, pose);
      break;
    case K.Troll:
      // Grey-green, long in the arm and the nose, a mane of moss, and a boulder to throw.
      person(p, { s: 1.36, skin: '#86a396', tunic: '#86a396', tunicD: '#5a7166', hat: 'bare', weapon: 'rock', bulk: 1.3, pose, legs: '#86a396', ears: true });
      scaled(p, 1.36, () => {
        p.s('#5d7a3c', [-0.11, -0.66, -0.16, -0.82, -0.02, -0.86, 0.06, -0.8, -0.03, -0.74, -0.2, -0.5, -0.12, -0.6]);
        p.p('#86a396', [0.1, -0.71, 0.23, -0.63, 0.1, -0.63]);
        p.s('#6b5236', [-0.16, -0.34, 0.16, -0.34, 0.13, -0.2, 0.0, -0.16, -0.13, -0.2]);
      });
      break;
    case K.Harpy:
      harpy(p, pose);
      break;
    case K.Wraith:
      wraith(p, pose);
      break;
    case K.HillGiant:
      person(p, { s: 2.05, skin: '#d9ab82', tunic: '#8a6a48', tunicD: '#5f472e', hat: 'hair', weapon: 'club', bulk: 1.38, pose, legs: '#d9ab82', beard: '#5a3d25' });
      break;
    case K.Wyvern:
      drake(p, { wing: '#a3ad5e', wingD: '#6c7740', body: '#6c7740', belly: '#dcd29a', crest: '#b3402e', pose, s: 0.8, barb: true });
      break;
    case K.Golem:
      golem(p, pose);
      break;
    case K.Wyrm:
      drake(p, { wing: '#8a2f28', wingD: '#521b17', body: '#521b17', belly: '#d9b56a', crest: '#2b2f3a', pose, s: 1.35, horns: true });
      break;
    case K.Lich:
      // Bones in a king's robe: a crown on the skull, a cold light where the eyes were, a staff.
      person(p, { s: 1.12, skin: '#e3dcc6', tunic: '#3d3150', tunicD: '#261d33', hat: 'bare', weapon: 'staff', cape: '#261d33', pose, legs: '#261d33' });
      scaled(p, 1.12, () => {
        p.s('#3d3150', [-0.15, -0.36, -0.2 - (pose === 1 ? 0.03 : 0), -0.02, 0.17, -0.02, 0.14, -0.36]);
        p.l('#c9a24e', 0.025, [-0.19, -0.06, 0.16, -0.06]);
        p.p(GOLD, [-0.085, -0.76, -0.085, -0.9, -0.04, -0.82, 0.015, -0.92, 0.07, -0.82, 0.115, -0.9, 0.115, -0.76]);
        p.o('#1d222a', 0.065, -0.7, 0.03, 0.035);
        p.o('#9dffcf', 0.068, -0.7, 0.014);
        p.l('#1d222a', 0.012, [0.03, -0.63, 0.1, -0.63]);
      });
      break;
    case K.Skeleton:
      person(p, { s: 0.94, skin: '#e3dcc6', tunic: '#d6cfb8', tunicD: '#8f8a78', hat: 'bare', weapon: 'sword', pose, legs: '#cfc8b0' });
      scaled(p, 0.94, () => {
        for (const y of [-0.54, -0.48, -0.42]) p.l('#6f6a5c', 0.014, [-0.085, y, 0.085, y + 0.01]);
        p.o('#1d222a', 0.062, -0.7, 0.028, 0.032);
      });
      break;
    case K.Raptor:
      raptor(p, { hide: HIDE, hideD: HIDE_D, belly: BELLY, team, pose, s: 0.86 });
      break;
    case K.Spitter:
      spitter(p, { hide: '#9bb06a', hideD: '#6c8043', belly: '#f0e2a2', team, pose });
      break;
    case K.Horn:
      hornback(p, { hide: HIDE, hideD: HIDE_D, belly: BELLY, team, pose });
      break;
    case K.Ptero:
      skywing(p, { hide: HIDE, hideD: HIDE_D, belly: BELLY, team, pose });
      break;
    case K.Bronto:
      thunderer(p, { hide: HIDE, hideD: HIDE_D, belly: '#dfe3c8', team, pose });
      break;
    case K.Rex:
      tyrant(p, { hide: HIDE, hideD: HIDE_D, belly: BELLY, team, pose });
      break;
    case K.Alpha:
      paintHero(p, 3, team, pose);
      break;
    case K.Bayonet:
      person(p, { s: 0.84, bulk: 1.3, tunic: STEEL, tunicD: STEEL_D, hat: 'helm', horns: true, weapon: 'axe', shield: team, beard: '#b5552d', pose, legs: '#4a4d57' });
      break;
    case K.Trooper:
      person(p, { s: 0.84, bulk: 1.25, tunic: team.main, tunicD: team.dark, hat: 'kettle', weapon: 'gun', beard: '#8a5a34', pose, legs: '#4a4d57' });
      break;
    case K.Lancer:
      person(p, { s: 0.84, bulk: 1.25, tunic: '#6b5a44', tunicD: '#4a3e2e', hat: 'hood', hatC: team.main, weapon: 'rifle', beard: '#d9d3c6', pose, legs: '#4a3e2e' });
      break;
    case K.Tank:
      steamWagon(p, team, pose);
      break;
    case K.Mortar:
      mortar(p, team, pose);
      break;
    case K.Jugger:
      colossus(p, team, pose);
      break;
    case K.Captain:
      paintHero(p, 6, team, pose);
      break;
    case K.Runner:
      boarRider(p, team, pose);
      break;
    case K.Flak:
      boltThrower(p, team, pose);
      break;
    case K.Gunship:
      gyrocopter(p, team, pose);
      break;
    default:
      person(p, { tunic: team.main, tunicD: team.dark, pose });
  }
}

/**
 * A creature's picture for a panel: how far from the middle to frame it, and how far down to move its feet
 * so that it sits in the middle of the frame.
 */
/**
 * A hero as it rides the map and the battlefield, by its class: a Knight in a plumed helm with a sword, a
 * Ranger hooded on a bay with a bow, a Healer cowled on a grey with a staff. `cls` is the class's `spec` less
 * one: 0 to 2 the Castle's, 3 to 5 the Saurians', 6 to 8 the Dwarves'.
 */
export function paintHero(p: Pen, cls: number, team: Banner, pose = 0): void {
  const rival = team === BANNERS[1];
  switch (cls) {
    case 1:
      beast(p, { kind: 'horse', coat: rival ? '#5a4030' : '#b07c4c', coatD: rival ? '#36261b' : '#7c5431', high: 0.54, long: 0.33, deep: 0.16, pose, cloth: team, s: 1.12 });
      person(p, { tunic: '#6f8a4a', tunicD: '#4d6433', hat: 'hood', hatC: '#4d6433', weapon: 'bow', cape: team.main, seat: 0.48, s: 1.1 });
      break;
    case 2:
      beast(p, { kind: 'horse', coat: rival ? '#7b736a' : '#d9d3c6', coatD: rival ? '#544e47' : '#a9a294', high: 0.52, long: 0.32, deep: 0.16, pose, cloth: team, s: 1.1 });
      person(p, { tunic: '#f0e8d2', tunicD: '#cdc2a4', hat: 'hood', hatC: '#f0e8d2', weapon: 'staff', cape: team.main, seat: 0.47, s: 1.08, legs: '#cdc2a4' });
      break;
    // The Saurians' three ride great raptors: a Hunt-lord under a beast's skull with a toothed blade, a Stalker
    // hooded with a spear, a Shaman in feathers with a staff.
    case 3: {
      const skin = rival ? '#a3a24e' : '#7fae5a';
      raptor(p, { hide: rival ? '#8a6f48' : '#a98a55', hideD: rival ? '#5d4a2e' : '#7a6138', belly: BELLY, team, pose, saddle: true, s: 1.5 });
      person(p, { skin, lizard: team.main, tunic: '#7a5a3a', tunicD: '#55402a', hat: 'skull', plume: team.main, weapon: 'blade', cape: team.main, seat: 0.5, s: 1.1, legs: skin });
      break;
    }
    case 4: {
      const skin = rival ? '#93a85a' : '#6fa66a';
      raptor(p, { hide: rival ? '#6d7f4a' : '#7d9a58', hideD: rival ? '#49592f' : '#567038', belly: BELLY, team, pose, saddle: true, s: 1.45 });
      person(p, { skin, lizard: team.dark, tunic: '#5f6d3c', tunicD: '#414c28', hat: 'hood', hatC: '#414c28', weapon: 'spear', cape: team.main, seat: 0.48, s: 1.06, legs: skin });
      break;
    }
    // The Dwarves' three ride war boars: a Thane in a horned helm with a hand cannon, an Engineer in cap and
    // goggles with a long gun, a Runesmith hooded with a staff.
    case 6:
      boar(p, { coat: rival ? '#4a3f38' : '#7a5a3a', coatD: rival ? '#2c2420' : '#55402a', team, pose, s: 1.12 });
      person(p, { tunic: STEEL, tunicD: STEEL_D, hat: 'helm', horns: true, plume: team.main, weapon: 'gun', cape: team.main, beard: rival ? '#2e2620' : '#b5552d', bulk: 1.3, seat: 0.5, s: 0.98, legs: STEEL_D });
      break;
    case 7:
      boar(p, { coat: rival ? '#6b5d4c' : '#9a7b55', coatD: rival ? '#463c30' : '#6d5639', team, pose, s: 1.1 });
      person(p, { tunic: '#7a5a3a', tunicD: '#55402a', hat: 'hair', goggles: true, weapon: 'rifle', cape: team.main, beard: rival ? '#c9b27a' : '#8a5a34', bulk: 1.25, seat: 0.5, s: 0.96 });
      break;
    case 8:
      boar(p, { coat: rival ? '#7b736a' : '#b9b1a2', coatD: rival ? '#544e47' : '#8a8273', team, pose, s: 1.1 });
      person(p, { tunic: '#5a6a8a', tunicD: '#3e4a66', hat: 'hood', hatC: '#3e4a66', weapon: 'staff', cape: team.main, beard: rival ? '#9a9a9a' : '#f0ece2', bulk: 1.25, seat: 0.5, s: 0.96, legs: '#3e4a66' });
      break;
    case 5: {
      const skin = rival ? '#b0a070' : '#8fb58a';
      raptor(p, { hide: rival ? '#9a9482' : '#c8c2ac', hideD: rival ? '#6b6657' : '#98927d', belly: '#f3ecd4', team, pose, saddle: true, s: 1.45 });
      person(p, { skin, lizard: team.light, tunic: '#efe6cf', tunicD: '#c9bd9c', hat: 'feathers', hatC: team.main, weapon: 'staff', cape: team.main, seat: 0.48, s: 1.06, legs: skin });
      break;
    }
    default:
      beast(p, { kind: 'horse', coat: rival ? '#3a332e' : '#ece6da', coatD: rival ? '#201c19' : '#b9b1a2', high: 0.54, long: 0.33, deep: 0.16, pose, cloth: team, s: 1.12 });
      person(p, { tunic: STEEL, tunicD: STEEL_D, hat: 'helm', plume: team.main, weapon: 'sword', cape: team.main, seat: 0.48, s: 1.1, legs: STEEL_D });
  }
}

/** What marks one hero's face from another's of its class: yours and the rival's are different people. */
const FACES: readonly { skin: string; hair: string; long: boolean; beard: boolean }[] = [
  /* Sir Aldric    */ { skin: '#e8b98f', hair: '#8a5a34', long: false, beard: true },
  /* Maren         */ { skin: '#e3ad84', hair: '#b5552d', long: true, beard: false },
  /* Brother Osric */ { skin: '#d9a57c', hair: '#6b5a4a', long: false, beard: false },
  /* Lady Isolde   */ { skin: '#efc7a4', hair: '#2e2620', long: true, beard: false },
  /* Corwin        */ { skin: '#c99670', hair: '#3a2a1c', long: false, beard: true },
  /* Sister Edda   */ { skin: '#edc3a0', hair: '#c9b27a', long: true, beard: false },
];

/**
 * A hero's portrait: head and shoulders, in a square two units across about (0, 0). The class gives the dress
 * (helm and gorget, hood and quiver, cowl and staff), the side its colours, and `FACES` the face under it.
 */
export function paintPortrait(p: Pen, cls: number, owner: number): void {
  if (cls >= 3 && cls <= 5) return saurianPortrait(p, cls - 3, owner);
  if (cls >= 6 && cls <= 8) return dwarfPortrait(p, cls - 6, owner);
  const team = bannerOf(owner), f = FACES[(owner === 0 ? 0 : 3) + (((cls % 3) + 3) % 3)]!;
  const shade = 'rgba(58, 42, 28, 0.22)';
  // Long hair falls behind the shoulders.
  if (f.long && cls !== 0) p.s(f.hair, [-0.46, -0.3, -0.5, 0.5, -0.2, 0.62, 0.3, 0.6, 0.5, 0.45, 0.44, -0.3]);
  if (cls === 1) {
    // A quiver over the far shoulder.
    p.b(LEATHER, 0.56, 0.3, 0.2, 0.62, 0.05, 0.3);
    for (const dx of [-0.05, 0.03, 0.11]) p.l(BONE, 0.03, [0.62 + dx, 0.02, 0.7 + dx, -0.22]);
    p.p(team.main, [0.6, -0.2, 0.68, -0.34, 0.73, -0.2]);
  }
  if (cls === 2) {
    // The staff, held upright beside the face.
    p.l(WOOD, 0.07, [0.72, 1.0, 0.72, -0.62]);
    p.o(GOLD, 0.72, -0.7, 0.13);
    p.o('#fff3c4', 0.69, -0.73, 0.05);
  }
  // Shoulders.
  const cloth = cls === 0 ? STEEL : cls === 1 ? '#6f8a4a' : '#f0e8d2', clothD = cls === 0 ? STEEL_D : cls === 1 ? '#4d6433' : '#cdc2a4';
  p.s(cloth, [-0.92, 1.1, -0.86, 0.5, -0.3, 0.3, 0.3, 0.3, 0.86, 0.5, 0.92, 1.1]);
  p.s(clothD, [0.3, 0.34, 0.86, 0.52, 0.92, 1.1, 0.5, 1.1]);
  // A tabard or a cloak in the side's colours.
  if (cls === 0) {
    p.s(team.main, [-0.3, 0.34, 0.3, 0.34, 0.36, 1.1, -0.36, 1.1]);
    p.o(GOLD, 0, 0.72, 0.1);
    p.b(STEEL_D, 0, 0.36, 0.66, 0.12, 0.05);
  } else {
    p.s(team.main, [-0.9, 1.1, -0.84, 0.52, -0.4, 0.34, -0.2, 0.6, -0.3, 1.1]);
    p.o(GOLD, -0.3, 0.46, 0.07);
  }
  // Neck and head.
  p.b(f.skin, 0, 0.26, 0.3, 0.26, 0.06);
  p.o(shade, 0.02, 0.3, 0.15, 0.06);
  p.o(f.skin, 0, -0.12, 0.36, 0.42);
  p.o(f.skin, -0.36, -0.08, 0.06, 0.1);
  // Hair, or what covers it.
  if (cls === 0) {
    // An open helm with a plume and cheek pieces; a lady's hair shows under it.
    if (f.long) p.s(f.hair, [-0.42, -0.2, -0.5, 0.42, -0.3, 0.5, -0.26, 0.0]);
    p.s(team.main, [0.0, -0.62, -0.1, -0.98, -0.5, -0.94, -0.62, -0.5, -0.3, -0.66]);
    p.s(STEEL, [-0.42, -0.12, -0.44, -0.5, -0.2, -0.64, 0.2, -0.64, 0.44, -0.5, 0.42, -0.12, 0.3, -0.34, -0.3, -0.34]);
    p.b(STEEL_D, 0, -0.33, 0.8, 0.07, 0.03);
    p.b(STEEL, 0.02, -0.16, 0.07, 0.3, 0.03);
    p.p(STEEL, [-0.42, -0.14, -0.4, 0.2, -0.28, 0.1, -0.3, -0.14]);
    p.p(STEEL_D, [0.42, -0.14, 0.4, 0.2, 0.28, 0.1, 0.3, -0.14]);
  } else if (cls === 1) {
    // A hood, back off the brow.
    p.s('#4d6433', [-0.46, 0.2, -0.52, -0.4, -0.2, -0.7, 0.24, -0.68, 0.5, -0.38, 0.46, 0.2, 0.36, -0.26, 0.0, -0.44, -0.36, -0.26]);
    p.s(f.hair, [-0.34, -0.2, -0.3, -0.42, 0.0, -0.5, 0.3, -0.42, 0.34, -0.2, 0.1, -0.34, -0.12, -0.34]);
  } else {
    // A cowl; a brother's tonsure or a sister's veil under it.
    p.s('#f0e8d2', [-0.5, 0.3, -0.56, -0.36, -0.22, -0.72, 0.24, -0.7, 0.54, -0.34, 0.5, 0.3, 0.38, -0.24, 0.0, -0.46, -0.38, -0.24]);
    if (f.long) p.s('#fbf6e8', [-0.36, -0.2, -0.3, -0.46, 0.0, -0.52, 0.3, -0.46, 0.36, -0.2, 0.16, -0.36, -0.16, -0.36]);
    else p.s(f.hair, [-0.33, -0.22, -0.28, -0.4, 0.0, -0.46, 0.28, -0.4, 0.33, -0.22, 0.1, -0.33, -0.1, -0.33]);
  }
  // The face: brows, eyes, nose, mouth, and a beard where there is one.
  p.l(f.hair, 0.04, [-0.22, -0.2, -0.08, -0.22]);
  p.l(f.hair, 0.04, [0.08, -0.22, 0.22, -0.2]);
  p.o(INK, -0.14, -0.1, 0.035, 0.045);
  p.o(INK, 0.14, -0.1, 0.035, 0.045);
  p.l(shade, 0.035, [0.02, -0.08, 0.05, 0.06, -0.02, 0.07]);
  if (f.beard) {
    p.s(f.hair, [-0.33, 0.0, -0.3, 0.26, 0.0, 0.4, 0.3, 0.26, 0.33, 0.0, 0.16, 0.12, 0.0, 0.08, -0.16, 0.12]);
    p.l(INK, 0.03, [-0.08, 0.17, 0.08, 0.17]);
  } else {
    p.l('#a8523f', 0.04, [-0.09, 0.17, 0.0, 0.19, 0.09, 0.17]);
    p.o('rgba(214, 110, 90, 0.35)', -0.22, 0.06, 0.07, 0.05);
    p.o('rgba(214, 110, 90, 0.35)', 0.22, 0.06, 0.07, 0.05);
  }
}

/** The lizardfolk's six faces: a hide, the darker scales over the brow, the colour of the eye, and whether it is scarred or old. */
const SCALES: readonly { hide: string; dark: string; eye: string; scar: boolean; old: boolean }[] = [
  /* Ssarak     */ { hide: '#7fae5a', dark: '#557a38', eye: '#f4d35e', scar: true, old: false },
  /* Ithis      */ { hide: '#6fa66a', dark: '#4a7a4c', eye: '#f2a53a', scar: false, old: false },
  /* Mother Zha */ { hide: '#8fb58a', dark: '#64876a', eye: '#e9e2a0', scar: false, old: true },
  /* Krazzt     */ { hide: '#a3a24e', dark: '#74722f', eye: '#f26b3a', scar: true, old: false },
  /* Veshka     */ { hide: '#93a85a', dark: '#66783a', eye: '#f4d35e', scar: false, old: false },
  /* Old Ozul   */ { hide: '#b0a070', dark: '#7d704a', eye: '#cfe6f2', scar: false, old: true },
];

/**
 * One of the lizardfolk, head and shoulders, turned a little to the right so that the muzzle shows: `cls` 0 a
 * Hunt-lord under a beast's skull, 1 a Stalker hooded, 2 a Shaman in feathers.
 */
function saurianPortrait(p: Pen, cls: number, owner: number): void {
  const team = bannerOf(owner), f = SCALES[(owner === 0 ? 0 : 3) + cls]!;
  const shade = 'rgba(40, 52, 24, 0.25)';
  if (cls === 2) {
    // The staff, with the sun stone at its head.
    p.l(WOOD, 0.07, [-0.76, 1.0, -0.76, -0.56]);
    p.o(GOLD, -0.76, -0.66, 0.14);
    p.o('#fff3c4', -0.79, -0.69, 0.05);
  }
  if (cls === 1) {
    // Spears over the far shoulder.
    for (const dx of [0, 0.1]) {
      p.l(WOOD, 0.04, [-0.62 - dx, 0.9, -0.8 - dx, -0.5]);
      p.p('#2b2f3a', [-0.86 - dx, -0.46, -0.83 - dx, -0.74, -0.74 - dx, -0.48]);
    }
  }
  // Shoulders: hide, with a harness or a robe over it.
  const cloth = cls === 0 ? '#7a5a3a' : cls === 1 ? '#5f6d3c' : '#efe6cf', clothD = cls === 0 ? '#55402a' : cls === 1 ? '#414c28' : '#c9bd9c';
  p.s(f.hide, [-0.92, 1.1, -0.84, 0.52, -0.3, 0.32, 0.3, 0.32, 0.84, 0.52, 0.92, 1.1]);
  p.s(cloth, [-0.92, 1.1, -0.86, 0.62, -0.34, 0.44, 0.0, 0.7, 0.34, 0.44, 0.86, 0.62, 0.92, 1.1]);
  p.s(clothD, [0.36, 0.46, 0.86, 0.62, 0.92, 1.1, 0.52, 1.1]);
  if (cls === 0) {
    // A bone plate on each shoulder, and teeth on a cord.
    p.o(BONE, -0.7, 0.56, 0.24, 0.13, -0.3);
    p.o(BONE, 0.7, 0.56, 0.24, 0.13, 0.3);
    for (const tx of [-0.2, -0.07, 0.07, 0.2]) p.p(BONE, [tx - 0.04, 0.62, tx, 0.8, tx + 0.04, 0.62]);
  }
  p.s(team.main, [-0.9, 1.1, -0.86, 0.66, -0.46, 0.5, -0.28, 0.76, -0.36, 1.1]);
  p.o(GOLD, -0.36, 0.6, 0.07);
  // Neck and head: a long skull, wider at the jaw.
  p.b(f.hide, -0.02, 0.26, 0.34, 0.3, 0.06);
  p.o(shade, 0.02, 0.33, 0.17, 0.06);
  p.s(f.hide, [-0.4, -0.2, -0.3, -0.52, 0.06, -0.58, 0.34, -0.4, 0.4, -0.1, 0.2, 0.26, -0.2, 0.26, -0.38, 0.06]);
  // The muzzle, out to the right, and the paler jaw under it.
  p.s(f.hide, [0.1, -0.3, 0.5, -0.24, 0.76, -0.06, 0.74, 0.1, 0.4, 0.2, 0.08, 0.16]);
  p.s('#e6dba0', [0.0, 0.12, 0.4, 0.14, 0.72, 0.08, 0.62, 0.22, 0.2, 0.3, -0.08, 0.26]);
  p.l(INK, 0.03, [0.14, 0.1, 0.44, 0.12, 0.74, 0.04]);
  for (const tx of [0.34, 0.48, 0.6]) p.p(BONE, [tx - 0.03, 0.1, tx, 0.19, tx + 0.03, 0.09]);
  p.o(INK, 0.66, -0.07, 0.025, 0.018);
  // Darker scales over the brow and down the back of the head.
  p.s(f.dark, [-0.4, -0.18, -0.3, -0.52, 0.06, -0.58, 0.3, -0.44, 0.0, -0.4, -0.2, -0.26]);
  // What it wears on its head.
  if (cls === 0) {
    // The skull of a horned beast, its horn forward, feathers of its side behind.
    p.p(team.main, [-0.2, -0.56, -0.5, -0.98, -0.3, -0.6, -0.66, -0.74, -0.38, -0.44, -0.7, -0.46, -0.4, -0.3]);
    p.s(BONE, [-0.4, -0.3, -0.36, -0.62, 0.02, -0.74, 0.4, -0.6, 0.6, -0.36, 0.3, -0.36, 0.0, -0.42, -0.2, -0.3]);
    p.p(BONE, [0.2, -0.66, 0.5, -1.02, 0.42, -0.58]);
    p.o(INK, -0.08, -0.54, 0.07, 0.05);
  } else if (cls === 1) {
    // A hood, pulled forward, with a clasp of its side.
    p.s('#414c28', [-0.5, 0.3, -0.58, -0.34, -0.26, -0.74, 0.2, -0.74, 0.46, -0.48, 0.16, -0.42, -0.16, -0.36, -0.3, -0.1, -0.34, 0.3]);
    p.s('#5f6d3c', [-0.46, 0.26, -0.52, -0.32, -0.26, -0.66, 0.1, -0.68, -0.14, -0.44, -0.32, -0.14]);
  } else {
    // A band of gold, and feathers standing in it: bone and its side's colour, turn about.
    for (const [fx, fy, c] of [[-0.56, -0.86, 1], [-0.34, -1.0, 0], [-0.1, -1.06, 1], [0.14, -1.02, 0], [0.36, -0.9, 1]] as [number, number, number][]) {
      p.p(c ? team.main : BONE, [fx * 0.5 - 0.06, -0.46, fx - 0.07, fy + 0.08, fx, fy, fx + 0.07, fy + 0.08, fx * 0.5 + 0.08, -0.46]);
      p.l(c ? team.dark : '#cdbf9c', 0.02, [fx * 0.5, -0.48, fx, fy + 0.06]);
    }
    p.s(GOLD, [-0.4, -0.36, -0.32, -0.54, 0.06, -0.6, 0.36, -0.46, 0.34, -0.36, 0.04, -0.48, -0.26, -0.42]);
  }
  // The eye: bright, with a slit in it; a ridge over it.
  p.o(f.eye, 0.12, -0.2, 0.085, 0.07);
  p.o(INK, 0.13, -0.2, 0.02, 0.06);
  p.l(f.dark, 0.05, [-0.02, -0.3, 0.14, -0.33, 0.28, -0.26]);
  if (f.scar) p.l('#f0d9c0', 0.03, [0.3, -0.36, 0.2, -0.12, 0.3, 0.02]);
  if (f.old) {
    // Old: folds under the eye and at the corner of the mouth.
    p.l(shade, 0.025, [0.0, -0.08, 0.14, -0.05, 0.26, -0.1]);
    p.l(shade, 0.025, [0.02, 0.0, 0.14, 0.03]);
    p.l(shade, 0.025, [-0.2, 0.0, -0.12, 0.2]);
  }
}

/** The Dwarves' six faces: skin, the colour of the beard, whether it is braided, and whether it is a woman's face (no beard, braids of hair). */
const BEARDS: readonly { skin: string; hair: string; braids: boolean; dame: boolean }[] = [
  /* Dorrin Hammerfell */ { skin: '#e3ad84', hair: '#b5552d', braids: true, dame: false },
  /* Maud Gearwright   */ { skin: '#e8b98f', hair: '#8a5a34', braids: true, dame: true },
  /* Old Hreda         */ { skin: '#dba882', hair: '#f0ece2', braids: true, dame: true },
  /* Garrun Blackbrow  */ { skin: '#d9a57c', hair: '#2e2620', braids: false, dame: false },
  /* Sigga Coalhand    */ { skin: '#e3ad84', hair: '#c9b27a', braids: true, dame: true },
  /* Vorn the Grey     */ { skin: '#cf9d78', hair: '#9a9a9a', braids: false, dame: false },
];

/**
 * One of the Dwarves, head and shoulders: a broad face, a great nose, and a beard or braids. `cls` 0 a Thane in
 * a horned helm, 1 an Engineer in a cap with goggles, 2 a Runesmith in a hood with a rune on it.
 */
function dwarfPortrait(p: Pen, cls: number, owner: number): void {
  const team = bannerOf(owner), f = BEARDS[(owner === 0 ? 0 : 3) + cls]!;
  const shade = 'rgba(58, 42, 28, 0.22)';
  if (cls === 2) {
    // The staff, a rune stone at its head.
    p.l(WOOD, 0.08, [0.76, 1.0, 0.76, -0.5]);
    p.p('#6fb7e6', [0.76, -0.86, 0.9, -0.66, 0.76, -0.46, 0.62, -0.66]);
    p.l('#e3fbff', 0.03, [0.72, -0.72, 0.8, -0.6]);
  }
  if (cls === 1) {
    // A long gun over the far shoulder.
    p.l('#4a4d57', 0.07, [0.5, 0.9, 0.82, -0.7]);
    p.l(BRASS, 0.08, [0.6, 0.38, 0.62, 0.3]);
  }
  // Braids of hair behind the shoulders.
  if (f.dame) for (const sx of [-1, 1]) {
    p.s(f.hair, [sx * 0.4, -0.1, sx * 0.56, 0.3, sx * 0.5, 0.86, sx * 0.34, 0.86, sx * 0.36, 0.3]);
    p.b(GOLD, sx * 0.43, 0.7, 0.2, 0.07, 0.02);
  }
  // Shoulders, broad: mail, leather, or a robe.
  const cloth = cls === 0 ? STEEL : cls === 1 ? '#7a5a3a' : '#5a6a8a', clothD = cls === 0 ? STEEL_D : cls === 1 ? '#55402a' : '#3e4a66';
  p.s(cloth, [-0.98, 1.1, -0.94, 0.52, -0.34, 0.3, 0.34, 0.3, 0.94, 0.52, 0.98, 1.1]);
  p.s(clothD, [0.34, 0.34, 0.94, 0.54, 0.98, 1.1, 0.56, 1.1]);
  p.s(team.main, [-0.96, 1.1, -0.92, 0.54, -0.46, 0.36, -0.26, 0.62, -0.36, 1.1]);
  p.o(GOLD, -0.36, 0.48, 0.07);
  // Head: broad, with ears and a great nose.
  p.b(f.skin, 0, 0.24, 0.36, 0.26, 0.06);
  p.o(f.skin, 0, -0.1, 0.42, 0.4);
  p.o(f.skin, -0.42, -0.06, 0.07, 0.11);
  p.o(f.skin, 0.42, -0.06, 0.07, 0.11);
  // What it wears on its head.
  if (cls === 0) {
    // An iron helm with a nose guard and a horn at either side, its side's colour on the brow.
    p.p(BONE, [-0.4, -0.36, -0.74, -0.74, -0.3, -0.52]);
    p.p(BONE, [0.4, -0.36, 0.74, -0.74, 0.3, -0.52]);
    p.s(STEEL, [-0.46, -0.14, -0.46, -0.46, -0.22, -0.66, 0.22, -0.66, 0.46, -0.46, 0.46, -0.14, 0.3, -0.3, -0.3, -0.3]);
    p.b(team.main, 0, -0.34, 0.86, 0.1, 0.03);
    p.b(STEEL_D, 0.0, -0.18, 0.08, 0.3, 0.03);
    p.o(GOLD, 0, -0.34, 0.05);
  } else if (cls === 1) {
    // A leather cap, and goggles pushed up on it.
    p.s(LEATHER, [-0.44, -0.18, -0.44, -0.44, -0.2, -0.6, 0.2, -0.6, 0.44, -0.44, 0.44, -0.18, 0.28, -0.3, -0.28, -0.3]);
    p.b('#3a2a1c', 0, -0.4, 0.9, 0.07, 0.03);
    for (const sx of [-1, 1]) {
      p.o(BRASS, sx * 0.17, -0.42, 0.14);
      p.o('#bfe6f2', sx * 0.17, -0.42, 0.09);
      p.o('#ffffff', sx * 0.14, -0.45, 0.03);
    }
  } else {
    // A hood, a rune on its brow.
    p.s('#3e4a66', [-0.56, 0.3, -0.6, -0.34, -0.26, -0.7, 0.26, -0.7, 0.6, -0.34, 0.56, 0.3, 0.4, -0.22, 0.0, -0.4, -0.4, -0.22]);
    p.l('#9fd8f5', 0.03, [0.0, -0.62, 0.0, -0.46]);
    p.l('#9fd8f5', 0.03, [0.0, -0.56, 0.08, -0.5]);
    p.l('#9fd8f5', 0.03, [0.0, -0.56, -0.08, -0.62]);
  }
  // Brows, eyes and the nose.
  p.l(f.hair, 0.06, [-0.28, -0.2, -0.08, -0.17]);
  p.l(f.hair, 0.06, [0.08, -0.17, 0.28, -0.2]);
  p.o(INK, -0.16, -0.08, 0.035, 0.04);
  p.o(INK, 0.16, -0.08, 0.035, 0.04);
  p.o(f.skin, 0.0, 0.04, 0.1, 0.12);
  p.o(shade, 0.03, 0.1, 0.07, 0.04);
  p.o('rgba(214, 110, 90, 0.35)', -0.26, 0.06, 0.07, 0.05);
  p.o('rgba(214, 110, 90, 0.35)', 0.26, 0.06, 0.07, 0.05);
  if (f.dame) {
    p.l('#a8523f', 0.04, [-0.1, 0.22, 0.0, 0.25, 0.1, 0.22]);
  } else {
    // The beard: down over the chest, with a moustache above it, plaited or plain.
    p.s(f.hair, [-0.4, 0.02, -0.42, 0.44, -0.2, 0.92, 0.2, 0.92, 0.42, 0.44, 0.4, 0.02, 0.2, 0.16, 0.0, 0.12, -0.2, 0.16]);
    p.s(f.hair, [-0.3, 0.14, -0.1, 0.1, 0.0, 0.16, 0.1, 0.1, 0.3, 0.14, 0.12, 0.24, 0.0, 0.2, -0.12, 0.24]);
    if (f.braids) for (const sx of [-1, 1]) {
      p.l(shade, 0.03, [sx * 0.14, 0.4, sx * 0.12, 0.84]);
      p.b(GOLD, sx * 0.13, 0.78, 0.12, 0.06, 0.02);
    }
    else p.l(shade, 0.03, [0.0, 0.34, 0.0, 0.84]);
  }
}

export function creatureFrame(kind: number): readonly [number, number] {
  switch (kind) {
    case K.Dragon: return [1.5, 0.95];
    case K.Knight: case K.Champion: case K.Alpha: return [0.86, 0.78];
    case K.Ogre: return [0.82, 0.74];
    case K.Spider: return [0.78, 0.36];
    case K.Troll: return [0.9, 0.82];
    case K.Harpy: return [0.92, 0.98];
    case K.Wraith: return [0.6, 0.6];
    case K.HillGiant: return [1.2, 1.02];
    case K.Wyvern: return [1.25, 0.78];
    case K.Golem: return [0.9, 0.74];
    case K.Wyrm: return [2.05, 1.3];
    case K.Lich: return [0.76, 0.68];
    case K.Pikeman: return [0.66, 0.58];
    case K.Wolf: return [0.52, 0.3];
    case K.Catapult: return [0.6, 0.42];
    case K.Goblin: return [0.42, 0.36];
    case K.Raptor: return [0.6, 0.36];
    case K.Spitter: return [0.7, 0.64];
    case K.Horn: return [1.02, 0.46];
    case K.Ptero: return [1.02, 1.02];
    case K.Bronto: return [1.75, 0.98];
    case K.Rex: return [1.5, 0.86];
    case K.Tank: return [0.86, 0.6];
    case K.Mortar: return [0.52, 0.42];
    case K.Jugger: return [1.1, 0.96];
    case K.Runner: return [0.74, 0.66];
    case K.Flak: return [0.6, 0.5];
    case K.Gunship: return [0.95, 0.66];
    case K.Captain: return [0.86, 0.78];
    default: return [0.52, 0.46];
  }
}

/** How far a creature's picture reaches from its feet, in tiles: the square the toy box paints it in. */
export function creatureHalf(kind: number): number {
  switch (kind) {
    case K.Dragon: case K.Ptero: return 1.75;
    case K.Knight: case K.Champion: case K.Alpha: case K.Captain: return 1.6;
    case K.Runner: return 1.4;
    case K.Flak: return 1.3;
    case K.Gunship: return 1.7;
    case K.Tank: return 1.45;
    case K.Jugger: return 2.05;
    case K.Ogre: return 1.5;
    case K.Troll: return 1.75;
    case K.Harpy: return 1.65;
    case K.Wraith: return 1.2;
    case K.HillGiant: return 2.3;
    case K.Wyvern: return 1.45;
    case K.Golem: return 1.6;
    case K.Wyrm: return 2.45;
    case K.Lich: return 1.45;
    case K.Pikeman: return 1.25;
    case K.Spitter: return 1.4;
    case K.Horn: return 1.3;
    case K.Bronto: return 2.1;
    case K.Rex: return 1.9;
    default: return 1.05;
  }
}

// ---------------------------------------------------------------- places

/** How a people's town is painted: 0 the Castle's walls and keep, 1 the Saurians' stockade round a sun stone, 2 the Dwarves' hold in a hill. */
export const townLook = (people: string): number => (people === 'dino' ? 1 : people === 'green' ? 2 : 0);

/**
 * A town of the Dwarves: a hold cut into a hill. A great door of iron in a frame of dressed stone, windows in
 * the rock, chimneys on the hill, and a low rampart at its foot.
 */
function paintHold(p: Pen, team: Banner, walls: number): void {
  const ROCK = '#a8957a', ROCK_D = '#7d6c55', ROCK_L = '#c5b497', DOOR = '#5a616b';
  // Chimneys, behind the brow of the hill.
  for (const [cx, cy, ch] of [[-0.86, -1.62, 0.5], [0.52, -1.84, 0.6], [1.08, -1.3, 0.44]] as [number, number, number][]) {
    p.b(STONE_D, cx, cy - ch / 2, 0.18, ch, 0.02);
    p.b(STONE, cx - 0.02, cy - ch / 2, 0.12, ch, 0.02);
    p.b(STONE_L, cx, cy - ch, 0.26, 0.08, 0.02);
  }
  // The hill.
  p.s(ROCK_D, [-1.95, 0.1, -1.62, -1.0, -0.92, -1.86, 0.0, -2.2, 0.92, -1.9, 1.62, -1.08, 1.95, 0.1]);
  p.s(ROCK, [-1.86, 0.1, -1.52, -0.96, -0.86, -1.76, -0.04, -2.08, 0.62, -1.74, 1.12, -1.0, 1.34, 0.1]);
  p.s(ROCK_L, [-1.3, -0.92, -0.8, -1.66, -0.1, -1.98, 0.2, -1.72, -0.4, -1.26]);
  p.s('#8fae5e', [-1.9, 0.1, -1.74, -0.4, -1.4, -0.2, -1.2, 0.1]);
  p.s('#8fae5e', [1.2, 0.1, 1.46, -0.3, 1.78, -0.36, 1.94, 0.1]);
  // Windows cut in the rock.
  for (const [wx, wy] of HOLD_WINDOWS) p.s(INK, [wx - 0.07, wy + 0.1, wx - 0.07, wy - 0.05, wx, wy - 0.12, wx + 0.07, wy - 0.05, wx + 0.07, wy + 0.1]);
  // The rampart at its foot, on either side of the way in.
  for (const sx of [-1, 1]) {
    p.b(STONE_D, sx * 1.22 + 0.03, -0.26, 0.92, 0.52, 0.02);
    p.b(STONE, sx * 1.22 - 0.02, -0.28, 0.86, 0.48, 0.02);
    for (let i = 0; i < 4; i++) p.b(STONE, sx * 1.22 - 0.34 + i * 0.22, -0.58, 0.12, 0.12);
    p.p(team.main, [sx * 1.22 - 0.12, -0.44, sx * 1.22 + 0.12, -0.44, sx * 1.22 + 0.12, -0.16, sx * 1.22, -0.06, sx * 1.22 - 0.12, -0.16]);
    p.o(GOLD, sx * 1.22, -0.3, 0.04);
    if (walls > 0) {
      // Gun towers at the ends, once it has been strengthened: round, capped in its side's colour, a barrel out of each.
      const x = sx * 1.7;
      p.b(STONE_D, x + 0.03, -0.5, 0.42, 1.0, 0.06);
      p.b(STONE_L, x - 0.02, -0.5, 0.34, 1.0, 0.06);
      p.p(team.main, [x - 0.28, -0.98, x, -1.36, x + 0.28, -0.98]);
      p.p(team.dark, [x, -1.36, x + 0.28, -0.98, x + 0.08, -0.98]);
      p.b(INK, x, -0.7, 0.16, 0.07, 0.02);
      p.l(IRON_D, 0.07, [x, -0.7, x + sx * 0.3, -0.72]);
    }
  }
  // The door: a tall arch framed in dressed stone, two leaves of banded iron, its side's shield on the keystone.
  p.s(STONE_L, [-0.56, 0, -0.56, -0.98, -0.34, -1.3, 0, -1.42, 0.34, -1.3, 0.56, -0.98, 0.56, 0]);
  p.s(STONE, [0.3, -1.3, 0.56, -0.98, 0.56, 0, 0.42, 0, 0.42, -0.9, 0.22, -1.2]);
  p.s(INK, [-0.38, 0, -0.38, -0.9, 0, -1.2, 0.38, -0.9, 0.38, 0]);
  p.s(DOOR, [-0.32, 0, -0.32, -0.86, 0, -1.12, 0.32, -0.86, 0.32, 0]);
  p.l(INK, 0.022, [0, 0, 0, -1.1]);
  for (const by of [-0.28, -0.62]) p.l(BRASS, 0.04, [-0.3, by, 0.3, by]);
  for (const sx of [-1, 1]) p.o(BRASS, sx * 0.07, -0.45, 0.035);
  p.p(team.main, [-0.15, -1.5, 0.15, -1.5, 0.15, -1.28, 0, -1.18, -0.15, -1.28]);
  p.o(GOLD, 0, -1.37, 0.05);
  // A pillar on either side with a fire on it.
  for (const sx of [-1, 1]) {
    p.b(STONE_D, sx * 0.72 + 0.02, -0.4, 0.2, 0.8, 0.02);
    p.b(STONE_L, sx * 0.72 - 0.02, -0.4, 0.15, 0.8, 0.02);
    p.b(IRON_D, sx * 0.72, -0.84, 0.26, 0.08, 0.02);
    p.s(EMBER, [sx * 0.72 - 0.09, -0.88, sx * 0.72 - 0.05, -1.04, sx * 0.72, -0.96, sx * 0.72 + 0.04, -1.1, sx * 0.72 + 0.09, -0.88]);
    p.o('#ffd76a', sx * 0.72, -0.92, 0.04, 0.05);
  }
}
/** Where the hold's windows are cut. */
const HOLD_WINDOWS: readonly (readonly [number, number])[] = [[-1.0, -0.92], [-0.62, -1.3], [-0.14, -1.62], [0.72, -1.22], [0.98, -0.8], [-1.32, -0.5]];

/**
 * A town of the Saurians: a stockade of sharpened stakes with a gate between two great tusks, domed huts of mud
 * and reed, and behind them a mound of stone steps with the sun stone standing on it.
 */
function paintHollow(p: Pen, team: Banner, walls: number): void {
  const REED = '#c9b36a', REED_D = '#9a8544', MUD = '#b89b72';
  const hut = (x: number, y: number, w: number) => {
    p.b(MUD, x, y - 0.12, w * 0.86, 0.24, 0.04);
    p.s(REED, [x - w / 2 - 0.05, y - 0.2, x - w * 0.34, y - 0.5, x, y - 0.64, x + w * 0.34, y - 0.5, x + w / 2 + 0.05, y - 0.2]);
    p.l(REED_D, 0.02, [x - w * 0.18, y - 0.56, x - w * 0.3, y - 0.22]);
    p.l(REED_D, 0.02, [x + w * 0.12, y - 0.58, x + w * 0.2, y - 0.22]);
    p.p(BONE, [x - 0.035, y - 0.6, x + 0.01, y - 0.78, x + 0.04, y - 0.6]);
    p.s(INK, [x - 0.07, y, x - 0.07, y - 0.15, x, y - 0.21, x + 0.07, y - 0.15, x + 0.07, y]);
  };
  hut(-1.02, -0.52, 0.42);
  hut(1.0, -0.5, 0.38);
  // The mound: two steps of stone and a stair up the middle.
  p.b(STONE_D, 0.04, -1.04, 1.56, 0.44, 0.03);
  p.b(STONE, -0.03, -1.06, 1.44, 0.4, 0.03);
  p.b(STONE_D, 0.03, -1.4, 1.04, 0.32, 0.03);
  p.b(STONE, -0.03, -1.42, 0.94, 0.28, 0.03);
  p.b(STONE_L, 0, -1.2, 0.3, 0.72, 0.02);
  for (let i = 0; i < 6; i++) p.l('rgba(90,80,60,0.35)', 0.014, [-0.15, -0.9 - i * 0.11, 0.15, -0.9 - i * 0.11]);
  // Its side's cloths, hung from the upper step.
  for (const sx of [-1, 1]) {
    p.p(team.main, [sx * 0.34 - 0.1, -1.54, sx * 0.34 + 0.1, -1.54, sx * 0.34 + 0.1, -1.16, sx * 0.34, -1.06, sx * 0.34 - 0.1, -1.16]);
    p.o(GOLD, sx * 0.34, -1.36, 0.045);
  }
  // The sun stone: a tall stone with a disc of gold let into it, and the rays cut round the disc.
  p.s(STONE_D, [-0.22, -1.54, -0.26, -2.3, -0.1, -2.66, 0.16, -2.64, 0.28, -2.28, 0.24, -1.54]);
  p.s(STONE_L, [-0.22, -1.54, -0.26, -2.3, -0.1, -2.66, 0.06, -2.64, 0.12, -2.3, 0.08, -1.54]);
  for (let i = 0; i < 8; i++) {
    const cx = Math.cos((i * Math.PI) / 4), cy = Math.sin((i * Math.PI) / 4);
    p.l(GOLD, 0.035, [0.01 + cx * 0.2, -2.2 + cy * 0.2, 0.01 + cx * 0.29, -2.2 + cy * 0.29]);
  }
  p.o(GOLD, 0.01, -2.2, 0.16);
  p.o('#fff3c4', -0.03, -2.24, 0.065);
  if (walls > 0) {
    // Watch posts behind the stockade, once it has been strengthened: a floor on legs under a roof of reeds.
    for (const sx of [-1, 1]) {
      const x = sx * 0.92;
      p.l(WOOD_D, 0.05, [x - 0.2, -0.6, x - 0.17, -1.22]);
      p.l(WOOD_D, 0.05, [x + 0.2, -0.6, x + 0.17, -1.22]);
      p.b(WOOD, x, -1.22, 0.56, 0.08, 0.02);
      p.b(WOOD_D, x, -1.36, 0.5, 0.2, 0.02);
      p.l(WOOD_D, 0.035, [x - 0.2, -1.26, x - 0.2, -1.62]);
      p.l(WOOD_D, 0.035, [x + 0.2, -1.26, x + 0.2, -1.62]);
      p.p(REED, [x - 0.36, -1.6, x, -1.9, x + 0.36, -1.6]);
      p.p(REED_D, [x, -1.9, x + 0.36, -1.6, x + 0.1, -1.6]);
    }
  }
  // Huts outside the stockade.
  hut(-1.56, 0.1, 0.5);
  hut(1.58, 0.12, 0.46);
  // The stockade: stakes, no two the same height, lashed along the middle.
  for (let i = 0; i < 21; i++) {
    const x = -1.3 + i * 0.13;
    if (x > -0.34 && x < 0.34) continue;
    const h = 0.74 + ((i * 7) % 3) * 0.06;
    p.p(i % 2 ? WOOD : WOOD_D, [x - 0.07, 0, x - 0.07, -h + 0.12, x, -h, x + 0.07, -h + 0.12, x + 0.07, 0]);
  }
  for (const sx of [-1, 1]) {
    p.l(LEATHER, 0.04, [sx * 1.36, -0.46, sx * 0.34, -0.46]);
    p.l(LEATHER, 0.03, [sx * 1.36, -0.22, sx * 0.34, -0.22]);
    // Thorns woven along the top, when it has been strengthened.
    if (walls > 0) for (let i = 0; i < 7; i++) {
      const x = sx * (0.42 + i * 0.14);
      p.l('#5b4a2c', 0.03, [x - 0.08, -0.66, x, -0.86, x + 0.08, -0.68]);
    }
  }
  // The gate: planks in the dark of the gap, a tusk on either side meeting over it, and a hide of its side between them.
  p.s(INK, [-0.26, 0, -0.26, -0.56, 0, -0.74, 0.26, -0.56, 0.26, 0]);
  p.s(WOOD_D, [-0.2, 0, -0.2, -0.52, 0, -0.68, 0.2, -0.52, 0.2, 0]);
  for (const gx of [-0.1, 0, 0.1]) p.l(WOOD, 0.02, [gx, -0.02, gx, -0.56]);
  for (const sx of [-1, 1]) p.s(BONE, [sx * 0.4, 0, sx * 0.46, -0.6, sx * 0.34, -1.02, sx * 0.04, -1.26, sx * 0.2, -0.94, sx * 0.27, -0.5, sx * 0.25, 0]);
  p.p(team.main, [-0.17, -0.96, 0.17, -0.96, 0.17, -0.74, 0, -0.64, -0.17, -0.74]);
  p.o(GOLD, 0, -0.83, 0.05);
  // A carved post at either end, a beast's skull on it and a band of its side's colour.
  for (const sx of [-1, 1]) {
    const x = sx * 1.36;
    p.b(WOOD_D, x + 0.03, -0.62, 0.2, 1.24, 0.04);
    p.b(WOOD, x - 0.02, -0.62, 0.15, 1.24, 0.04);
    p.b(team.main, x, -0.52, 0.22, 0.13, 0.02);
    p.b(team.dark, x, -0.24, 0.22, 0.07, 0.02);
    p.p(BONE, [x - 0.1, -1.04, x - 0.24, -1.26, x - 0.04, -1.1]);
    p.p(BONE, [x + 0.1, -1.04, x + 0.24, -1.26, x + 0.04, -1.1]);
    p.o(BONE, x, -0.98, 0.12, 0.1);
    p.o(INK, x - 0.045, -0.99, 0.028, 0.034);
    p.o(INK, x + 0.045, -0.99, 0.028, 0.034);
  }
}

/** What stands out on a town of each look (`townLook`): where its flags fly, where light shows at dusk, where its smoke rises. */
export const TOWN_LOOKS: readonly { flags: readonly (readonly [number, number])[]; windows: readonly (readonly [number, number])[]; smoke: readonly [number, number] }[] = [
  { flags: [[0.02, -2.72], [-1.25, -2.12], [1.25, -2.12]], windows: [[-0.02, -1.5], [-0.2, -1.1], [0.18, -1.1], [-1.27, -1.0], [1.23, -1.0], [-1.42, 0.03], [1.6, 0.05]], smoke: [-1.05, -1.05] },
  { flags: [[-1.36, -1.22], [1.36, -1.22]], windows: [[-1.56, 0.03], [1.58, 0.05], [-1.02, -0.6], [1.0, -0.58]], smoke: [-1.02, -1.16] },
  { flags: [[0.0, -2.14], [-1.56, -0.62], [1.56, -0.62]], windows: HOLD_WINDOWS, smoke: [0.52, -2.46] },
];

/** A town, as its people build: the Castle's is a curtain wall, a gatehouse, two towers and a keep, with cottages at its foot. */
export function paintTown(p: Pen, team: Banner, walls = 0, look = 0): void {
  if (look === 1) return paintHollow(p, team, walls);
  if (look === 2) return paintHold(p, team, walls);
  // The rise it stands on.
  // Cottages behind the wall on either side.
  const cottage = (x: number, y: number, w: number, roof: string) => {
    p.b('#eadfc6', x, y - 0.14, w, 0.28, 0.02);
    p.l(WOOD_D, 0.025, [x - w / 2, y - 0.14, x + w / 2, y - 0.14]);
    p.l(WOOD_D, 0.025, [x, y - 0.28, x, y]);
    p.p(roof, [x - w / 2 - 0.06, y - 0.27, x, y - 0.56, x + w / 2 + 0.06, y - 0.27]);
    p.b(WOOD_D, x + w * 0.2, y - 0.07, 0.07, 0.14, 0.01);
  };
  cottage(-1.5, 0.1, 0.42, THATCH);
  cottage(1.52, 0.12, 0.4, THATCH_D);
  cottage(-1.05, -0.5, 0.34, THATCH_D);
  // The keep, behind.
  p.b(STONE_D, 0.05, -1.3, 0.72, 1.3, 0.02);
  p.b(STONE, -0.02, -1.3, 0.58, 1.3, 0.02);
  for (let i = 0; i < 4; i++) p.b(STONE, -0.27 + i * 0.2, -2.0, 0.11, 0.14);
  p.p(team.main, [-0.42, -1.98, 0.02, -2.72, 0.46, -1.98]);
  p.p(team.dark, [0.02, -2.72, 0.46, -1.98, 0.16, -1.98]);
  p.b(INK, -0.02, -1.5, 0.09, 0.2, 0.04);
  p.b(INK, -0.2, -1.1, 0.07, 0.15, 0.03);
  p.b(INK, 0.18, -1.1, 0.07, 0.15, 0.03);
  // Curtain wall.
  p.b(STONE_D, 0, -0.42, 2.5, 0.84, 0.02);
  p.b(STONE, 0, -0.46, 2.5, 0.76, 0.02);
  for (let i = 0; i < 11; i++) p.b(STONE, -1.15 + i * 0.23, -0.9, 0.12, 0.13);
  // Courses of stone, lightly.
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) p.l('rgba(90,80,60,0.28)', 0.012, [-1.1 + i * 0.27 + (r % 2) * 0.13, -0.24 - r * 0.2, -0.95 + i * 0.27 + (r % 2) * 0.13, -0.24 - r * 0.2]);
  // Gatehouse.
  p.b(STONE_L, 0, -0.62, 0.78, 1.24, 0.02);
  for (let i = 0; i < 4; i++) p.b(STONE_L, -0.3 + i * 0.2, -1.29, 0.12, 0.13);
  p.s(INK, [-0.24, 0, -0.24, -0.62, 0, -0.82, 0.24, -0.62, 0.24, 0]);
  p.b(INK, 0, -0.2, 0.48, 0.4);
  p.s(WOOD_D, [-0.19, 0, -0.19, -0.58, 0, -0.74, 0.19, -0.58, 0.19, 0]);
  p.b(WOOD_D, 0, -0.2, 0.38, 0.4);
  for (const gx of [-0.1, 0, 0.1]) p.l(WOOD, 0.02, [gx, -0.02, gx, -0.62]);
  p.p(team.main, [-0.16, -1.0, 0.16, -1.0, 0.16, -0.78, 0, -0.68, -0.16, -0.78]);
  p.o(GOLD, 0, -0.86, 0.05);
  // Corner towers with pointed roofs.
  for (const sx of [-1, 1]) {
    p.b(STONE_D, sx * 1.25 + 0.04, -0.7, 0.56, 1.5, 0.03);
    p.b(STONE_L, sx * 1.25 - 0.03, -0.7, 0.44, 1.5, 0.03);
    p.p(team.main, [sx * 1.25 - 0.38, -1.42, sx * 1.25, -2.12, sx * 1.25 + 0.38, -1.42]);
    p.p(team.dark, [sx * 1.25, -2.12, sx * 1.25 + 0.38, -1.42, sx * 1.25 + 0.1, -1.42]);
    p.b(INK, sx * 1.25 - 0.02, -1.0, 0.07, 0.18, 0.03);
  }
  if (walls > 0) {
    // Hoardings on the wall, once it has been strengthened.
    p.b(WOOD, 0, -0.98, 2.1, 0.07);
    for (let i = 0; i < 8; i++) p.l(WOOD_D, 0.02, [-0.95 + i * 0.27, -1.02, -0.95 + i * 0.27, -0.84]);
  }
}


/** A mine: a timbered mouth in a rocky mound, a cart of what it gives on the rails. */
export function paintMine(p: Pen, crystal: boolean, snow: boolean, iron = false): void {
  // (An iron pit is darker rock, with rust in it.)
  const rock = snow ? '#aeb4ba' : iron ? '#8f8882' : '#a8957a', rockD = snow ? '#858c94' : iron ? '#69625d' : '#7d6c55', rockL = snow ? '#e8eef2' : iron ? '#b2aba4' : '#c5b497';
  p.s(rockD, [-0.95, 0, -0.75, -0.7, -0.2, -1.12, 0.45, -0.98, 0.9, -0.5, 0.98, 0]);
  p.s(rock, [-0.9, 0, -0.72, -0.62, -0.25, -1.02, 0.3, -0.9, 0.62, -0.45, 0.7, 0]);
  p.s(rockL, [-0.7, -0.5, -0.3, -0.98, 0.1, -0.9, -0.3, -0.7]);
  if (crystal) {
    for (const [cx, cy, s, c] of [[-0.62, -0.62, 0.3, '#7fe3f0'], [0.55, -0.78, 0.36, '#5cc8e6'], [0.72, -0.5, 0.22, '#a5f0f7'], [-0.3, -1.0, 0.2, '#5cc8e6']] as [number, number, number, string][]) {
      p.p(c, [cx - s * 0.3, cy + s * 0.5, cx - s * 0.15, cy - s * 0.5, cx + s * 0.1, cy - s * 0.75, cx + s * 0.32, cy + s * 0.5]);
      p.p('#e3fbff', [cx - s * 0.15, cy - s * 0.5, cx + s * 0.1, cy - s * 0.75, cx + s * 0.02, cy + s * 0.4]);
    }
  }
  if (iron) {
    // Seams of rust in the rock.
    p.l('#a5532a', 0.06, [-0.66, -0.3, -0.5, -0.66, -0.36, -0.82]);
    p.l('#c06a35', 0.05, [0.42, -0.84, 0.56, -0.56, 0.5, -0.3]);
    p.l('#a5532a', 0.045, [-0.08, -1.0, 0.1, -0.8]);
  }
  // The mouth.
  p.s(INK, [-0.3, 0, -0.3, -0.5, 0, -0.66, 0.3, -0.5, 0.3, 0]);
  p.l(WOOD, 0.08, [-0.33, 0, -0.33, -0.56]);
  p.l(WOOD, 0.08, [0.33, 0, 0.33, -0.56]);
  p.l(WOOD_D, 0.09, [-0.4, -0.58, 0.4, -0.58]);
  p.o('#f4c95a', 0.2, -0.36, 0.04);
  // Rails and a cart.
  p.l(WOOD_D, 0.025, [-0.1, 0.02, 0.75, 0.14]);
  p.l(WOOD_D, 0.025, [0.05, -0.04, 0.9, 0.08]);
  p.b(WOOD, 0.58, -0.06, 0.34, 0.2, 0.03);
  p.o(INK, 0.47, 0.06, 0.055);
  p.o(INK, 0.69, 0.07, 0.055);
  if (crystal) {
    p.p('#7fe3f0', [0.44, -0.16, 0.5, -0.34, 0.58, -0.16]);
    p.p('#a5f0f7', [0.56, -0.16, 0.64, -0.38, 0.72, -0.16]);
  } else if (iron) {
    p.o('#5d6873', 0.5, -0.19, 0.075, 0.06);
    p.o('#98a4b0', 0.6, -0.22, 0.07, 0.065);
    p.o('#4a525c', 0.69, -0.18, 0.065, 0.055);
  } else {
    p.o(GOLD, 0.5, -0.19, 0.07, 0.055);
    p.o('#ffe27a', 0.6, -0.21, 0.07, 0.06);
    p.o(GOLD, 0.68, -0.18, 0.06, 0.05);
  }
  if (snow) p.s('#f4f8fb', [-0.72, -0.66, -0.25, -1.06, 0.35, -0.94, 0.1, -0.86, -0.3, -0.92, -0.55, -0.6]);
}
/** Where a mine's flag stands. */
export const MINE_FLAG: readonly [number, number] = [-0.72, -0.62];

/** A sawmill: an open shed under a plank roof, a great wheel at its end, a log on the bench, logs waiting and planks stacked. */
export function paintSawmill(p: Pen, snow: boolean): void {
  const cut = '#e6c48a', plank = '#d9b376';
  // The wheel, at the shed's far end.
  p.o(WOOD_D, 0.66, -0.44, 0.4);
  p.o('#bfa27a', 0.66, -0.44, 0.31);
  p.l(WOOD_D, 0.04, [0.36, -0.44, 0.96, -0.44]);
  p.l(WOOD_D, 0.04, [0.66, -0.74, 0.66, -0.14]);
  p.l(WOOD_D, 0.035, [0.45, -0.65, 0.87, -0.23]);
  p.l(WOOD_D, 0.035, [0.45, -0.23, 0.87, -0.65]);
  p.o(WOOD_D, 0.66, -0.44, 0.07);
  // The shed: a back wall in shadow, posts, a pitched roof of planks.
  p.p('#6b5338', [-0.72, 0, -0.72, -0.44, 0.4, -0.44, 0.4, 0]);
  p.s(WOOD_D, [-0.9, -0.4, -0.54, -0.86, 0.26, -0.86, 0.58, -0.4]);
  p.s(WOOD, [-0.82, -0.42, -0.5, -0.8, 0.1, -0.8, 0.24, -0.42]);
  for (const x of [-0.62, -0.36, -0.1]) p.l(WOOD_D, 0.02, [x + 0.12, -0.78, x - 0.08, -0.44]);
  for (const x of [-0.72, 0.4]) p.l(WOOD_D, 0.06, [x, 0.02, x, -0.44]);
  // A log on the bench, and the blade that is halfway through it.
  p.b(WOOD_D, -0.16, -0.06, 0.8, 0.05);
  p.b(WOOD, -0.24, -0.16, 0.56, 0.14, 0.06);
  p.o(cut, -0.52, -0.16, 0.05, 0.07);
  p.o('#d7dde2', 0.1, -0.2, 0.14);
  p.o('#8d99a6', 0.1, -0.2, 0.04);
  // Logs waiting, and planks stacked.
  for (const [x, y] of [[-1.0, -0.07], [-0.8, -0.07], [-0.9, -0.24]] as [number, number][]) {
    p.o(WOOD_D, x, y, 0.105);
    p.o(cut, x, y, 0.06);
  }
  p.b(plank, 0.9, -0.03, 0.4, 0.06);
  p.b(cut, 0.92, -0.1, 0.38, 0.06);
  p.b(plank, 0.89, -0.17, 0.34, 0.06);
  if (snow) p.s('#f4f8fb', [-0.82, -0.44, -0.52, -0.82, 0.18, -0.82, 0.02, -0.72, -0.46, -0.72, -0.66, -0.46]);
}
/** Where a sawmill's flag stands: on the gable. */
export const MILL_FLAG: readonly [number, number] = [-0.56, -0.8];

/** A chest by how rich it is: a plain one, a strongbox, a hoard with gold spilling out. */
export function paintChest(p: Pen, tier: number): void {
  const s = 1 + tier * 0.18;
  scaled(p, s, () => {
    if (tier > 0) for (const [x, y] of [[-0.3, 0], [-0.22, 0.03], [0.28, 0.02], [0.2, -0.02], [0.33, -0.03]] as [number, number][]) p.o(GOLD, x, y, 0.045, 0.03);
    if (tier > 1) {
      p.o(GOLD, 0, -0.06, 0.42, 0.12);
      p.o('#ffe27a', -0.08, -0.1, 0.24, 0.07);
    }
    p.b(WOOD_D, 0, -0.13, 0.46, 0.26, 0.03);
    p.b(WOOD, 0, -0.14, 0.42, 0.2, 0.02);
    p.s(WOOD, [-0.23, -0.24, -0.23, -0.4, 0, -0.46, 0.23, -0.4, 0.23, -0.24]);
    p.s('#a8744a', [-0.19, -0.27, -0.19, -0.38, 0, -0.43, 0.1, -0.4, 0.05, -0.28]);
    for (const x of [-0.14, 0.14]) p.l(GOLD, 0.035, [x, -0.03, x, -0.42]);
    p.b(GOLD, 0, -0.24, 0.08, 0.09, 0.015);
    p.o(INK, 0, -0.235, 0.014);
  });
}

/** A lookout: a timber tower with a roofed platform. */
export function paintLookout(p: Pen): void {
  for (const x of [-0.26, 0.26]) p.l(WOOD_D, 0.06, [x * 1.25, 0, x * 0.8, -1.0]);
  p.l(WOOD, 0.035, [-0.3, -0.12, 0.24, -0.55]);
  p.l(WOOD, 0.035, [0.3, -0.12, -0.24, -0.55]);
  p.l(WOOD, 0.035, [-0.24, -0.55, 0.2, -0.95]);
  p.b(WOOD_D, 0, -1.02, 0.62, 0.07);
  p.b(WOOD, 0, -1.14, 0.56, 0.18, 0.01);
  for (const x of [-0.22, 0.22]) p.l(WOOD_D, 0.04, [x, -1.2, x, -1.45]);
  p.p(THATCH, [-0.42, -1.42, 0, -1.74, 0.42, -1.42]);
  p.p(THATCH_D, [0, -1.74, 0.42, -1.42, 0.12, -1.42]);
}
export const LOOKOUT_FLAG: readonly [number, number] = [0, -1.74];

/** Where wild things have made themselves at home: a fire, a ragged shelter, the bones of their dinners. */
export function paintDen(p: Pen): void {
  p.p('#7a6a52', [-0.62, 0, -0.2, -0.62, 0.22, 0]);
  p.p('#5d5040', [-0.2, -0.62, 0.22, 0, -0.02, 0]);
  p.l(WOOD_D, 0.03, [-0.2, -0.7, -0.2, -0.5]);
  p.p(INK, [-0.3, 0, -0.2, -0.3, -0.08, 0]);
  p.o(BONE, 0.42, -0.05, 0.07, 0.06);
  p.o(INK, 0.4, -0.06, 0.014);
  p.o(INK, 0.45, -0.06, 0.014);
  p.l(BONE, 0.03, [0.28, 0.03, 0.5, 0.06]);
  p.l(BONE, 0.03, [0.52, -0.02, 0.62, 0.05]);
  for (const a of [-0.4, 0.4]) p.l(WOOD_D, 0.035, [0.22 - a * 0.25, 0.08, 0.22 + a * 0.25, 0.02]);
}
/** Where its fire burns. */
export const DEN_FIRE: readonly [number, number] = [0.22, 0.03];

/**
 * A lair: a crag with a black mouth in it, bones before the door and a skull on a stake. Bands come out of it
 * while it stands. The deeper country's is the bigger, with a second fang of rock.
 */
export function paintLair(p: Pen, tier: number): void {
  scaled(p, 1 + Math.max(0, tier - 1) * 0.18, () => {
    if (tier >= 2) {
      p.s(STONE_D, [0.42, 0, 0.5, -0.74, 0.72, -1.02, 0.94, -0.5, 1.0, 0]);
      p.s(STONE, [0.5, -0.04, 0.56, -0.68, 0.72, -0.9, 0.78, -0.3, 0.74, -0.04]);
    }
    p.s(STONE_D, [-0.92, 0, -0.78, -0.52, -0.42, -0.94, 0.08, -1.06, 0.5, -0.7, 0.7, -0.22, 0.74, 0]);
    p.s(STONE, [-0.84, -0.02, -0.7, -0.48, -0.38, -0.84, 0.04, -0.95, 0.3, -0.7, 0.12, -0.3, 0.2, -0.02]);
    p.s(STONE_L, [-0.62, -0.5, -0.36, -0.78, -0.02, -0.88, -0.3, -0.6]);
    // The mouth, and the dark in it.
    p.s(INK, [-0.34, 0.01, -0.36, -0.3, -0.2, -0.52, 0.06, -0.56, 0.26, -0.36, 0.28, 0.01]);
    p.s('#241c18', [-0.24, 0.01, -0.26, -0.26, -0.14, -0.42, 0.04, -0.45, 0.17, -0.3, 0.18, 0.01]);
    // Two eyes, far back.
    p.o('#ffd76a', -0.1, -0.22, 0.022);
    p.o('#ffd76a', 0.02, -0.22, 0.022);
    // Bones before the door, and a skull on a stake.
    p.l(BONE, 0.03, [-0.62, 0.06, -0.42, 0.1]);
    p.l(BONE, 0.03, [-0.56, 0.13, -0.46, 0.03]);
    p.l(BONE, 0.03, [0.36, 0.09, 0.56, 0.05]);
    p.l(WOOD_D, 0.035, [0.52, 0.04, 0.52, -0.42]);
    p.o(BONE, 0.52, -0.47, 0.075, 0.07);
    p.o(INK, 0.495, -0.48, 0.015);
    p.o(INK, 0.545, -0.48, 0.015);
  });
}

/**
 * A barrow: a turfed mound with a stone doorway, and the gleam of what lies inside until someone carries it off.
 * The richer the grave the bigger the mound: a treasure's has a kerb of stones, a relic's has standing stones
 * either side. `look` is the country it stands in (0 meadow, 1 snow, 2 heath); `open` once it is empty.
 */
export function paintBarrow(p: Pen, tier: number, look: number, open: boolean): void {
  const turf = look === 1 ? '#dfe7ea' : look === 2 ? '#b9a25e' : '#7fae56', turfD = look === 1 ? '#b7c4cb' : look === 2 ? '#97813f' : '#5d8a3e';
  const turfL = look === 1 ? '#f6fafb' : look === 2 ? '#d6c486' : '#a5cc74';
  scaled(p, 1 + tier * 0.16, () => {
    if (tier === 2) for (const [x, h] of [[-0.98, 0.52], [0.95, 0.62]] as [number, number][]) {
      p.s(STONE_D, [x - 0.12, 0, x - 0.1, -h, x + 0.05, -h - 0.06, x + 0.12, 0]);
      p.s(STONE_L, [x - 0.09, -0.04, x - 0.08, -h + 0.04, x, -h, x - 0.01, -0.04]);
    }
    p.s(turfD, [-0.86, 0, -0.62, -0.5, 0, -0.76, 0.62, -0.5, 0.86, 0]);
    p.s(turf, [-0.8, 0, -0.58, -0.44, -0.05, -0.69, 0.46, -0.46, 0.6, 0]);
    p.s(turfL, [-0.56, -0.36, -0.22, -0.6, 0.12, -0.57, -0.2, -0.44]);
    if (tier > 0) for (const x of [-0.7, -0.52, 0.5, 0.68]) p.o(STONE, x, -0.02, 0.075, 0.055);
    // The doorway: two uprights, a lintel, and the dark between them.
    p.p(INK, [-0.18, 0.01, -0.18, -0.38, 0.18, -0.38, 0.18, 0.01]);
    p.b(STONE, -0.23, -0.19, 0.12, 0.42, 0.025);
    p.b(STONE_D, 0.23, -0.19, 0.12, 0.42, 0.025);
    p.b(STONE_L, 0, -0.43, 0.66, 0.11, 0.03);
    if (open) p.b(STONE_D, 0.5, 0.03, 0.34, 0.1, 0.025, 0.16);
    else {
      p.o(GOLD, 0, -0.11, 0.06);
      p.o('#fff3b0', 0.012, -0.125, 0.026);
    }
  });
}

/**
 * An artifact, by its key: a small picture about the point (0, 0), within half a tile each way, for a panel.
 * Each is one plain thing that can be told from the others at the size of a fingernail.
 */
export function paintArtifact(p: Pen, key: string): void {
  const turned = (a: number, fn: () => void) => {
    p.x.save();
    p.x.rotate(a);
    fn();
    p.x.restore();
  };
  switch (key) {
    case 'whetstone':
      p.b('#7f8891', 0, 0.1, 0.7, 0.3, 0.07, -0.22);
      p.b('#b9c0c8', -0.02, 0.05, 0.56, 0.13, 0.05, -0.22);
      p.p('#ffe27a', [0.24, -0.4, 0.29, -0.27, 0.42, -0.24, 0.3, -0.17, 0.33, -0.04, 0.23, -0.13, 0.11, -0.07, 0.17, -0.19, 0.07, -0.28, 0.2, -0.28]);
      break;
    case 'shield':
      p.p(WOOD, [-0.34, -0.38, 0.34, -0.38, 0.34, 0.02, 0, 0.44, -0.34, 0.02]);
      p.p('#a8744a', [-0.34, -0.38, 0, -0.38, 0, 0.44, -0.34, 0.02]);
      p.l(STEEL, 0.06, [-0.34, -0.38, 0.34, -0.38, 0.34, 0.02, 0, 0.44, -0.34, 0.02, -0.34, -0.38]);
      p.s('#5d8a3e', [0, -0.26, 0.16, -0.1, 0.1, 0.1, 0, 0.2, -0.1, 0.1, -0.16, -0.1]);
      p.l('#a5cc74', 0.03, [0, -0.2, 0, 0.16]);
      break;
    case 'boots':
      p.p('#f4f8fb', [-0.12, -0.02, -0.44, -0.24, -0.32, -0.02, -0.42, 0.06, -0.12, 0.12]);
      p.p(LEATHER, [-0.14, -0.4, 0.14, -0.4, 0.14, 0.06, 0.42, 0.18, 0.42, 0.34, -0.14, 0.34]);
      p.b('#a8744a', 0, -0.36, 0.34, 0.13, 0.03);
      p.b(WOOD_D, 0.14, 0.38, 0.6, 0.08, 0.02);
      p.l(GOLD, 0.035, [-0.1, -0.12, 0.1, -0.12]);
      break;
    case 'spyglass':
      turned(-0.6, () => {
        p.b(WOOD, -0.36, 0, 0.14, 0.15, 0.02);
        p.b('#b8862f', -0.08, 0, 0.46, 0.14, 0.02);
        p.b('#e3bd5c', 0.26, 0, 0.26, 0.2, 0.03);
        p.o('#bfe9f5', 0.39, 0, 0.035, 0.09);
      });
      break;
    case 'purse':
      p.p('#a8744a', [-0.16, -0.16, -0.26, -0.42, 0, -0.32, 0.26, -0.42, 0.16, -0.16]);
      p.s(LEATHER, [-0.3, 0.4, -0.4, 0.02, -0.16, -0.22, 0.16, -0.22, 0.4, 0.02, 0.3, 0.4]);
      p.l(GOLD, 0.05, [-0.17, -0.19, 0.17, -0.19]);
      p.o(GOLD, 0.02, 0.12, 0.12);
      p.o('#ffe27a', 0, 0.1, 0.065);
      break;
    case 'satchel':
      p.r(LEATHER, 0.06, 0, -0.14, 0.27, Math.PI, Math.PI * 2);
      p.b('#6f8f4a', 0, 0.1, 0.7, 0.52, 0.1);
      p.s('#57753a', [-0.36, -0.18, 0.36, -0.18, 0.32, 0.12, 0, 0.22, -0.32, 0.12]);
      p.b(GOLD, 0, 0.16, 0.09, 0.11, 0.02);
      p.s('#b7e08a', [0.12, -0.04, 0.28, -0.12, 0.24, 0.04]);
      break;
    case 'sword':
      turned(0.62, () => {
        p.p('#f4f1e4', [-0.06, 0.1, -0.06, -0.4, 0, -0.52, 0.06, -0.4, 0.06, 0.1]);
        p.l('#ffd65c', 0.03, [0, -0.42, 0, 0.08]);
        p.b(GOLD, 0, 0.13, 0.32, 0.075, 0.02);
        p.b(LEATHER, 0, 0.26, 0.075, 0.2, 0.02);
        p.o(GOLD, 0, 0.39, 0.06);
      });
      break;
    case 'mail':
      p.p(STEEL, [-0.2, -0.4, 0.2, -0.4, 0.44, -0.2, 0.34, 0.02, 0.23, -0.08, 0.25, 0.42, -0.25, 0.42, -0.23, -0.08, -0.34, 0.02, -0.44, -0.2]);
      p.o(INK, 0, -0.4, 0.11, 0.06);
      for (const y of [-0.18, -0.04, 0.1, 0.24]) p.l(STEEL_D, 0.022, [-0.22, y, 0.22, y]);
      p.l(GOLD, 0.045, [-0.25, 0.4, 0.25, 0.4]);
      break;
    case 'horn':
      p.r(BONE, 0.2, 0, -0.34, 0.46, 0.4, 2.62);
      p.o(GOLD, 0.44, -0.17, 0.08, 0.15, 0.4);
      p.o(GOLD, -0.4, -0.1, 0.055);
      p.l(GOLD, 0.05, [0.17, -0.02, 0.26, 0.17]);
      p.l(GOLD, 0.05, [-0.2, 0.0, -0.3, 0.16]);
      break;
    case 'banner':
      p.l(WOOD_D, 0.055, [-0.3, 0.46, -0.3, -0.42]);
      p.p('#7b3fa0', [-0.28, -0.4, 0.4, -0.34, 0.3, -0.1, 0.4, 0.14, -0.28, 0.12]);
      p.p('#9a5cc0', [-0.28, -0.4, 0.4, -0.34, 0.33, -0.18, -0.28, -0.2]);
      p.l(GOLD, 0.04, [-0.28, 0.12, 0.4, 0.14]);
      p.p(GOLD, [-0.08, -0.02, -0.08, -0.2, -0.01, -0.12, 0.06, -0.22, 0.13, -0.12, 0.2, -0.2, 0.2, -0.02]);
      p.o(GOLD, -0.3, -0.45, 0.055);
      break;
    case 'lantern':
      p.r(STEEL_D, 0.04, 0, -0.39, 0.075);
      p.p(WOOD_D, [-0.22, -0.2, 0, -0.34, 0.22, -0.2]);
      p.b('#ffe27a', 0, 0.05, 0.36, 0.48, 0.04);
      p.s('#ff9a3a', [0, 0.22, -0.09, 0.08, 0, -0.12, 0.09, 0.08]);
      for (const x of [-0.18, 0.18]) p.l(WOOD_D, 0.04, [x, -0.2, x, 0.3]);
      p.b(WOOD_D, 0, 0.33, 0.44, 0.09, 0.02);
      break;
    case 'crown':
      p.p(GOLD, [-0.36, 0.1, -0.36, -0.3, -0.18, -0.06, 0, -0.38, 0.18, -0.06, 0.36, -0.3, 0.36, 0.1]);
      p.b('#d9a92e', 0, 0.17, 0.72, 0.2, 0.03);
      p.o('#d8443a', 0, 0.17, 0.065);
      p.o('#3f72d8', -0.23, 0.17, 0.045);
      p.o('#3fae6a', 0.23, 0.17, 0.045);
      for (const [x, y] of [[-0.36, -0.3], [0, -0.38], [0.36, -0.3]] as [number, number][]) p.o('#fff3b0', x, y, 0.05);
      break;
    case 'heart':
      p.p('#5cc8e6', [0, -0.46, 0.32, -0.14, 0.2, 0.38, -0.2, 0.38, -0.32, -0.14]);
      p.p('#a5f0f7', [0, -0.46, 0.32, -0.14, 0, -0.02]);
      p.p('#e3fbff', [0, -0.46, -0.32, -0.14, 0, -0.02]);
      p.p('#3ea3c9', [-0.32, -0.14, 0, -0.02, -0.2, 0.38]);
      p.o('#ff6a5c', 0, 0.12, 0.085);
      p.o('#ffc2b8', -0.02, 0.1, 0.035);
      break;
    default:
      p.o(GOLD, 0, 0, 0.3);
  }
}

/** A shrine: a little stone house for a light that teaches a spell to whoever comes to it. */
export function paintShrine(p: Pen): void {
  p.b(STONE_D, 0, -0.04, 0.92, 0.12, 0.03);
  p.b(STONE, 0, -0.14, 0.72, 0.1, 0.03);
  p.b('#2c3350', 0, -0.48, 0.38, 0.6, 0.02);
  for (const x of [-0.25, 0.25]) p.b(x < 0 ? STONE_L : STONE, x, -0.48, 0.13, 0.62, 0.03);
  p.p(STONE_D, [-0.42, -0.78, 0, -1.08, 0.42, -0.78]);
  p.p(STONE_L, [-0.42, -0.78, 0, -1.08, 0, -0.78]);
  p.o('#7fe3f0', 0, -0.48, 0.1, 0.17);
  p.o('#e3fbff', 0, -0.52, 0.045, 0.08);
}
/** Where a shrine's light is, for the glow the screen gives it. */
export const SHRINE_LIGHT: readonly [number, number] = [0, -0.48];

/**
 * A dwelling out in the country: a long timber hall under thatch with a wide door, a paddock fence beside it
 * and a signboard on a post. Whoever lives there stands in front of it, as guards do.
 */
export function paintDwelling(p: Pen): void {
  // The paddock.
  for (const x of [0.5, 0.74, 0.98]) p.l(WOOD_D, 0.04, [x, 0.02, x, -0.3]);
  p.l(WOOD, 0.035, [0.46, -0.1, 1.02, -0.1]);
  p.l(WOOD, 0.035, [0.46, -0.24, 1.02, -0.24]);
  // The hall: timber walls, a thatched roof, a dark door.
  p.p('#c9b089', [-0.74, 0, -0.74, -0.42, 0.42, -0.42, 0.42, 0]);
  p.p('#a88f68', [0.1, 0, 0.1, -0.42, 0.42, -0.42, 0.42, 0]);
  for (const x of [-0.6, -0.34, 0.26]) p.l(WOOD_D, 0.03, [x, -0.02, x, -0.4]);
  p.s(THATCH_D, [-0.9, -0.38, -0.56, -0.86, 0.28, -0.86, 0.58, -0.38]);
  p.s(THATCH, [-0.82, -0.4, -0.52, -0.8, 0.1, -0.8, 0.22, -0.4]);
  p.p(INK, [-0.24, 0.01, -0.24, -0.3, 0.02, -0.3, 0.02, 0.01]);
  p.l(WOOD_D, 0.035, [-0.26, -0.31, 0.04, -0.31]);
  // The sign: a board on a post, with a coin painted on it.
  p.l(WOOD_D, 0.04, [-0.98, 0.02, -0.98, -0.62]);
  p.b(WOOD, -0.98, -0.62, 0.3, 0.2, 0.03);
  p.o(GOLD, -0.98, -0.62, 0.06);
}

/** A well: a stone ring with water in it, under a little thatched roof, with a bucket on its rope. */
export function paintWell(p: Pen): void {
  p.b(STONE, 0, -0.16, 0.82, 0.32, 0.1);
  p.o(STONE_L, 0, -0.31, 0.41, 0.13);
  p.o('#3ea3c9', 0, -0.31, 0.3, 0.085);
  p.o('#bfe9f5', -0.08, -0.32, 0.1, 0.028);
  for (const x of [-0.37, 0.37]) p.l(WOOD_D, 0.06, [x, -0.3, x, -0.95]);
  p.l(WOOD, 0.03, [0, -0.92, 0, -0.52]);
  p.b(WOOD, 0, -0.47, 0.13, 0.13, 0.02);
  p.p(THATCH, [-0.54, -0.9, 0, -1.2, 0.54, -0.9]);
  p.p(THATCH_D, [0, -1.2, 0.54, -0.9, 0.14, -0.9]);
}

/** A spell, by its key: a small picture about (0, 0), as an artifact's is. */
export function paintSpell(p: Pen, key: string): void {
  switch (key) {
    case 'tailwind':
      for (const [y, off] of [[-0.24, 0.06], [0, -0.06], [0.24, 0.04]] as [number, number][]) {
        p.l('#9cc9ea', 0.09, [-0.4 + off, y, 0.16 + off, y]);
        p.r('#9cc9ea', 0.09, 0.16 + off, y - 0.1, 0.1, -Math.PI / 2, Math.PI * 0.75);
      }
      break;
    case 'hawk':
      p.s('#fff8e2', [-0.48, 0, 0, -0.34, 0.48, 0, 0, 0.34]);
      p.o('#d9a92e', 0, 0, 0.18);
      p.o(INK, 0, 0, 0.085);
      p.o('#ffffff', -0.06, -0.06, 0.035);
      break;
    case 'fury':
      p.s('#d8443a', [0, 0.44, -0.34, 0.12, -0.14, -0.1, -0.22, -0.44, 0.14, -0.14, 0.22, -0.32, 0.36, 0.14]);
      p.s('#ffb04a', [0, 0.38, -0.16, 0.14, 0, -0.12, 0.18, 0.16]);
      break;
    case 'stoneskin':
      p.p(STONE_D, [-0.32, -0.4, 0.32, -0.4, 0.38, 0, 0, 0.44, -0.38, 0]);
      p.p(STONE, [-0.32, -0.4, 0, -0.4, 0, 0.44, -0.38, 0]);
      p.l('#7f7868', 0.03, [-0.1, -0.4, -0.02, -0.16, -0.14, 0.02]);
      p.l('#7f7868', 0.03, [0.14, -0.06, 0.06, 0.16]);
      break;
    case 'mending':
      p.o('#3fae6a', -0.16, -0.12, 0.21);
      p.o('#3fae6a', 0.16, -0.12, 0.21);
      p.p('#3fae6a', [-0.35, -0.02, 0.35, -0.02, 0, 0.42]);
      p.b('#f4f8fb', 0, 0, 0.1, 0.34, 0.02);
      p.b('#f4f8fb', 0, 0, 0.34, 0.1, 0.02);
      break;
    case 'fireball':
      p.s('#e8531c', [-0.44, 0.36, -0.2, 0.02, -0.34, -0.06, -0.02, -0.2, -0.12, -0.36, 0.3, -0.4, 0.44, -0.04, 0.2, 0.3]);
      p.o('#ff9a3a', 0.12, -0.08, 0.26);
      p.o('#ffd65c', 0.16, -0.12, 0.16);
      p.o('#fff8e2', 0.19, -0.15, 0.07);
      break;
    case 'bolt':
      p.s('#7f8891', [-0.42, -0.2, -0.26, -0.42, 0.06, -0.44, 0.34, -0.4, 0.44, -0.2, 0.2, -0.1, -0.2, -0.08]);
      p.p('#ffd65c', [0.06, -0.14, -0.2, 0.14, -0.02, 0.14, -0.16, 0.46, 0.22, 0.04, 0.04, 0.04, 0.2, -0.14]);
      break;
    case 'home':
      p.b(STONE_L, 0, 0.16, 0.52, 0.42, 0.02);
      p.p('#3f72d8', [-0.38, -0.04, 0, -0.42, 0.38, -0.04]);
      p.b(WOOD_D, 0, 0.24, 0.15, 0.26, 0.02);
      p.o('#ffe27a', 0.31, -0.34, 0.07);
      break;
    default:
      p.o('#7fe3f0', 0, 0, 0.3);
  }
}

// ---------------------------------------------------------------- the country

const LEAF: readonly (readonly [string, string, string])[] = [
  ['#3f7a3a', '#5c9a45', '#86bb5c'],
  ['#3a6f4a', '#4f8f55', '#79b36a'],
  ['#4d7f2f', '#6ea33c', '#9bc657'],
];
const AUTUMN: readonly (readonly [string, string, string])[] = [
  ['#a8572a', '#d07a2e', '#eda944'],
  ['#8f4a2a', '#b8672c', '#dd9440'],
  ['#8a7a2e', '#b59b35', '#dcc257'],
];

/** A broad-leaved tree: `v` picks one of three shapes, `autumn` its colours. */
export function paintTree(p: Pen, v: number, autumn: boolean): void {
  const [d, m, l] = (autumn ? AUTUMN : LEAF)[v % 3]!;
  const h = 1 + (v % 3) * 0.08;
  p.l(WOOD_D, 0.1, [0, 0, 0, -0.42 * h]);
  p.l(WOOD_D, 0.05, [0, -0.3 * h, 0.14, -0.5 * h]);
  p.o(d, 0, -0.72 * h, 0.4, 0.36);
  p.o(d, -0.22, -0.56 * h, 0.24, 0.2);
  p.o(d, 0.24, -0.58 * h, 0.22, 0.2);
  p.o(m, -0.06, -0.8 * h, 0.3, 0.26);
  p.o(m, 0.16, -0.66 * h, 0.18, 0.15);
  p.o(l, -0.12, -0.88 * h, 0.17, 0.13);
  p.o(l, 0.1, -0.78 * h, 0.09, 0.07);
}

/** A fir: tiers of dark green, with snow on them in the north. */
export function paintFir(p: Pen, v: number, snow: boolean): void {
  const h = 1 + (v % 3) * 0.12, d = v % 2 ? '#2f5d43' : '#2a5238', m = v % 2 ? '#3f7655' : '#386a4a';
  p.l(WOOD_D, 0.08, [0, 0, 0, -0.3]);
  for (let i = 0; i < 3; i++) {
    const y = (-0.18 - i * 0.3) * h, w = 0.36 - i * 0.08;
    p.p(d, [-w, y, 0, y - 0.5 * h, w, y]);
    p.p(m, [-w, y, 0, y - 0.5 * h, -w * 0.15, y]);
    if (snow) p.p('#f2f6f9', [-w * 0.55, y - 0.2 * h, 0, y - 0.5 * h, w * 0.5, y - 0.22 * h, w * 0.15, y - 0.3 * h, -w * 0.1, y - 0.24 * h]);
  }
}

/** A peak. `v` picks one of three shapes; `look` 0 grey rock with a snow cap, 1 snowbound, 2 red rock of the south. */
export function paintPeak(p: Pen, v: number, look: number): void {
  const rock = look === 2 ? '#b08a68' : look === 1 ? '#aab2ba' : '#9c9588', dark = look === 2 ? '#86654a' : look === 1 ? '#7f8892' : '#746e63', light = look === 2 ? '#cfae8c' : look === 1 ? '#d7dee4' : '#bdb6a6';
  const w = [0.95, 1.1, 0.85][v % 3]!, h = [1.55, 1.25, 1.85][v % 3]!, lean = [0.08, -0.12, 0.02][v % 3]!;
  // A shoulder behind, then the peak: lit face, shaded face.
  p.p(dark, [-w * 0.2, 0, w * 0.55, -h * 0.62, w * 1.05, 0]);
  p.p(rock, [-w, 0, lean, -h, w * 0.8, 0]);
  p.p(dark, [lean, -h, w * 0.8, 0, w * 0.12, 0, lean + 0.1, -h * 0.5]);
  p.p(light, [-w * 0.62, -h * 0.25, lean, -h, lean - 0.12, -h * 0.45, -w * 0.3, -h * 0.2]);
  // Ridges, in ink.
  p.l('rgba(58,42,28,0.55)', 0.018, [lean, -h, lean + 0.1, -h * 0.5, lean + 0.02, -h * 0.25, w * 0.12, 0]);
  p.l('rgba(58,42,28,0.4)', 0.014, [-w * 0.45, -h * 0.4, -w * 0.5, -h * 0.15]);
  p.l('rgba(58,42,28,0.4)', 0.014, [w * 0.4, -h * 0.4, w * 0.5, -h * 0.12]);
  // Snow on the top; all the way down, in the north.
  const s = look === 1 ? 0.62 : 0.34;
  p.p('#f6f9fb', [lean, -h, lean - w * s, -h * (1 - s), lean - w * s * 0.5, -h * (1 - s) + 0.1, lean - w * s * 0.15, -h * (1 - s * 0.8), lean + 0.06, -h * (1 - s) + 0.08, lean + w * s * 0.3, -h * (1 - s * 0.9), lean + w * s * 0.42, -h * (1 - s * 0.6)]);
  p.p('#d5e0ea', [lean, -h, lean + 0.06, -h * (1 - s) + 0.08, lean + w * s * 0.3, -h * (1 - s * 0.9), lean + w * s * 0.42, -h * (1 - s * 0.6)]);
}

/** Rough ground: boulders in the north and the middle, dry scrub and stones in the south. */
export function paintRock(p: Pen, v: number, look: number): void {
  const rock = look === 1 ? '#b9c0c7' : look === 2 ? '#b89a78' : '#a9a294', dark = look === 1 ? '#8b949d' : look === 2 ? '#8c6f52' : '#7d776b';
  if (v % 3 === 2 && look !== 1) {
    // A bush.
    const g = look === 2 ? '#8d8a3c' : '#5d8a44', gd = look === 2 ? '#6b682c' : '#44693a';
    p.o(gd, 0, -0.14, 0.26, 0.17);
    p.o(g, -0.06, -0.2, 0.17, 0.12);
    p.o(g, 0.12, -0.14, 0.1, 0.08);
    return;
  }
  p.s(dark, [-0.3, 0, -0.22, -0.26, 0.05, -0.36, 0.3, -0.2, 0.32, 0]);
  p.s(rock, [-0.28, 0, -0.2, -0.22, 0.02, -0.32, 0.14, -0.16, 0.1, 0]);
  if (v % 3 === 1) {
    p.s(dark, [0.18, 0.04, 0.2, -0.12, 0.34, -0.16, 0.44, -0.04, 0.42, 0.04]);
    p.s(rock, [0.2, 0.04, 0.22, -0.1, 0.32, -0.12, 0.34, 0.04]);
  }
  if (look === 1) p.s('#f4f8fb', [-0.2, -0.2, 0.02, -0.33, 0.2, -0.22, 0.02, -0.24]);
}
