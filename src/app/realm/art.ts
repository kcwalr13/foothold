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
  hat?: 'helm' | 'hood' | 'kettle' | 'hair' | 'bare' | 'crown';
  hatC?: string;
  weapon?: 'sword' | 'bow' | 'pike' | 'club' | 'spear' | 'lance' | 'staff' | 'none';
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
}

/** A figure seen from the side, facing right: a man about four fifths of a tile tall. */
function person(p: Pen, o: Person): void {
  const s = o.s ?? 1, bulk = o.bulk ?? 1, pose = o.pose ?? 0, skin = o.skin ?? SKIN, legs = o.legs ?? LEATHER;
  scaled(p, s, () => {
    const lift = o.seat ?? 0;
    p.x.translate(0, -lift);
    if (o.cape) p.s(o.cape, [-0.02, -0.58, -0.2, -0.5, -0.24 - (pose === 1 ? 0.05 : 0), -0.16, -0.1, -0.2, -0.02, -0.3]);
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
    const hc = o.hatC ?? STEEL;
    switch (o.hat ?? 'hair') {
      case 'helm':
        if (o.plume) p.s(o.plume, [0.0, -0.84, -0.06, -1.0, -0.22, -0.98, -0.26, -0.8, -0.12, -0.86]);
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
      default:
    }
    p.o(INK, 0.065, -0.695, 0.016);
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
    case K.Dragon: {
      // Seen from the side on the wing: a long body, a wing raised, a jaw full of fire.
      const body = team.dark, belly = '#e9d9a6';
      const flap = pose === 1 ? -0.25 : pose === 2 ? 0.12 : 0;
      p.s(team.main, [-0.1, -0.75, -0.55, -1.5 + flap, 0.25, -1.62 + flap, 0.62, -1.2 + flap * 0.5, 0.25, -0.8]);
      p.l(team.dark, 0.03, [-0.02, -0.8, -0.3, -1.42 + flap]);
      p.l(team.dark, 0.03, [0.05, -0.8, 0.22, -1.5 + flap]);
      p.s(body, [-0.95, -0.52, -0.5, -0.86, 0.3, -0.84, 0.6, -0.62, 0.3, -0.42, -0.5, -0.46]);
      p.s(belly, [-0.5, -0.5, 0.25, -0.5, 0.45, -0.6, 0.2, -0.42, -0.45, -0.44]);
      p.s(body, [-0.6, -0.56, -1.2, -0.44, -1.45, -0.7, -1.2, -0.56]);
      p.p(team.main, [-1.38, -0.78, -1.56, -0.6, -1.34, -0.6]);
      p.s(body, [0.35, -0.8, 0.7, -1.12, 0.98, -1.08, 0.78, -0.84, 0.5, -0.56]);
      p.o(body, 0.98, -1.04, 0.2, 0.11, -0.2);
      p.p(body, [0.95, -0.96, 1.32, -0.98, 0.98, -0.86]);
      p.p(BONE, [0.82, -1.14, 0.7, -1.34, 0.92, -1.14]);
      p.o('#f4d35e', 1.04, -1.08, 0.025);
      p.l(body, 0.07, [-0.2, -0.46, -0.14, -0.3]);
      p.l(body, 0.07, [0.2, -0.46, 0.28, -0.3]);
      break;
    }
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
 * Ranger hooded on a bay with a bow, a Healer cowled on a grey with a staff. `cls` is 0, 1 or 2.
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

export function creatureFrame(kind: number): readonly [number, number] {
  switch (kind) {
    case K.Dragon: return [1.5, 0.95];
    case K.Knight: case K.Champion: return [0.86, 0.78];
    case K.Ogre: return [0.82, 0.74];
    case K.Pikeman: return [0.66, 0.58];
    case K.Wolf: return [0.52, 0.3];
    case K.Catapult: return [0.6, 0.42];
    case K.Goblin: return [0.42, 0.36];
    default: return [0.52, 0.46];
  }
}

/** How far a creature's picture reaches from its feet, in tiles: the square the toy box paints it in. */
export function creatureHalf(kind: number): number {
  return kind === K.Dragon ? 1.75 : kind === K.Ogre ? 1.5 : kind === K.Knight || kind === K.Champion ? 1.6 : kind === K.Pikeman ? 1.25 : 1.05;
}

// ---------------------------------------------------------------- places

/** A town of the Castle's people: a curtain wall, a gatehouse, two towers and a keep, with cottages at its foot. */
export function paintTown(p: Pen, team: Banner, walls = 0): void {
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

/** Where a town's windows are, in tiles from its foot: lit at dusk. */
export const TOWN_WINDOWS: readonly (readonly [number, number])[] = [[-0.02, -1.5], [-0.2, -1.1], [0.18, -1.1], [-1.27, -1.0], [1.23, -1.0], [-1.42, 0.03], [1.6, 0.05]];
/** Where its flags fly from: the keep and the two towers. */
export const TOWN_FLAGS: readonly (readonly [number, number])[] = [[0.02, -2.72], [-1.25, -2.12], [1.25, -2.12]];

/** A mine: a timbered mouth in a rocky mound, a cart of what it gives on the rails. */
export function paintMine(p: Pen, crystal: boolean, snow: boolean): void {
  const rock = snow ? '#aeb4ba' : '#a8957a', rockD = snow ? '#858c94' : '#7d6c55', rockL = snow ? '#e8eef2' : '#c5b497';
  p.s(rockD, [-0.95, 0, -0.75, -0.7, -0.2, -1.12, 0.45, -0.98, 0.9, -0.5, 0.98, 0]);
  p.s(rock, [-0.9, 0, -0.72, -0.62, -0.25, -1.02, 0.3, -0.9, 0.62, -0.45, 0.7, 0]);
  p.s(rockL, [-0.7, -0.5, -0.3, -0.98, 0.1, -0.9, -0.3, -0.7]);
  if (crystal) {
    for (const [cx, cy, s, c] of [[-0.62, -0.62, 0.3, '#7fe3f0'], [0.55, -0.78, 0.36, '#5cc8e6'], [0.72, -0.5, 0.22, '#a5f0f7'], [-0.3, -1.0, 0.2, '#5cc8e6']] as [number, number, number, string][]) {
      p.p(c, [cx - s * 0.3, cy + s * 0.5, cx - s * 0.15, cy - s * 0.5, cx + s * 0.1, cy - s * 0.75, cx + s * 0.32, cy + s * 0.5]);
      p.p('#e3fbff', [cx - s * 0.15, cy - s * 0.5, cx + s * 0.1, cy - s * 0.75, cx + s * 0.02, cy + s * 0.4]);
    }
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
  } else {
    p.o(GOLD, 0.5, -0.19, 0.07, 0.055);
    p.o('#ffe27a', 0.6, -0.21, 0.07, 0.06);
    p.o(GOLD, 0.68, -0.18, 0.06, 0.05);
  }
  if (snow) p.s('#f4f8fb', [-0.72, -0.66, -0.25, -1.06, 0.35, -0.94, 0.1, -0.86, -0.3, -0.92, -0.55, -0.6]);
}
/** Where a mine's flag stands. */
export const MINE_FLAG: readonly [number, number] = [-0.72, -0.62];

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
