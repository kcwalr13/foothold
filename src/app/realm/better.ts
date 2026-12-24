// The eighteen better creatures (M8, gate 2): the forms the second level of a dwelling raises. Each is the creature
// it is made from, seen to have come up in the world: better plate, gold on it, another hide, one new thing to
// carry. Painted as `folk.ts` and `bestiary.ts` paint.
import { K } from '../../kinds';
import type { Pen } from '../toys';
import { BRASS, BRASS_D, IRON, IRON_D, bed, colossus, hornback, mortar, pennon, raptor, rivets, skywing, spitter, steamWagon, thunderer, tyrant, wheel } from './bestiary';
import { LEATHER, LEATHER_D, STEEL, STEEL_D, WOOD, WOOD_D, beast, drake, person, scaled, tone } from './folk';
import { BONE, GOLD, INK, type Banner } from './palette';

const GOLD_D = '#9a6f14', GOLD_L = '#ffe07a', BELLY = '#efe3b4', RUNE = '#57d8f5', RUNE_L = '#e2fbff';

/** A rune cut into stone or iron, alight: a stave with a stroke or two off it. */
function rune(p: Pen, x: number, y: number, s: number, k: number): void {
  const w = 0.032 * s * 3, l = [[0, -1, 0, 1]] as number[][];
  if (k % 3 === 0) l.push([0, -1, 0.7, -0.35], [0.7, -0.35, 0, 0.2]);
  else if (k % 3 === 1) l.push([0, -0.8, 0.65, -0.2], [0, -0.1, -0.6, 0.5]);
  else l.push([0, -1, -0.6, -0.4], [0, -1, 0.6, -0.4], [0, 0.3, 0.55, 0.8]);
  for (const c of [RUNE, RUNE_L]) for (const q of l) p.l(c, c === RUNE ? w : w * 0.42, [x + q[0]! * s, y + q[1]! * s, x + q[2]! * s, y + q[3]! * s]);
}
/** A band of gold along a line, with its dark under it. */
const band = (p: Pen, w: number, l: number[]): void => { p.l(GOLD_D, w * 1.5, l); p.l(GOLD, w, l); };

/** A trebuchet: a tall frame, a long arm drawn down behind it, and a great box of stone hung at its short end. */
function trebuchet(p: Pen, team: Banner, pose: number): void {
  pennon(p, team, 0.04, -1.2, -1.78);
  bed(p, 1.3, -0.22);
  // The far leg of the frame.
  p.l(WOOD_D, 0.08, [0.36, -0.24, 0.08, -1.24]);
  // The arm, its sling hanging with the stone in it.
  p.l(WOOD_D, 0.11, [-0.86, -0.5, 0.42, -1.42]);
  p.l(tone(WOOD, 1.15), 0.055, [-0.86, -0.52, 0.41, -1.44]);
  for (const q of [0.12, 0.3, 0.5, 0.82]) p.l('#d8c9a0', 0.13, [-0.86 + 1.28 * q, -0.5 - 0.92 * q, -0.83 + 1.28 * q, -0.52 - 0.92 * q]);
  p.l('#cdbb8c', 0.022, [-0.86, -0.51, -0.98, -0.26]);
  p.l('#cdbb8c', 0.022, [-0.86, -0.51, -0.72, -0.24]);
  p.p('#6f6a60', [-1.0, -0.3, -0.97, -0.42, -0.84, -0.46, -0.72, -0.38, -0.7, -0.26, -0.82, -0.18, -0.95, -0.2]);
  p.p('#b5afa2', [-0.95, -0.32, -0.92, -0.4, -0.84, -0.43, -0.76, -0.36, -0.82, -0.28]);
  // The counterweight.
  p.l(IRON_D, 0.03, [0.42, -1.42, 0.4, -1.1]);
  p.p(WOOD_D, [0.2, -1.12, 0.62, -1.12, 0.58, -0.7, 0.24, -0.7]);
  p.p(tone(WOOD, 1.05), [0.24, -1.08, 0.58, -1.08, 0.55, -0.74, 0.27, -0.74]);
  for (const y of [-0.98, -0.84]) p.l(IRON_D, 0.03, [0.22, y, 0.6, y]);
  for (const [x, y] of [[0.3, -1.14], [0.41, -1.18], [0.51, -1.14]] as const) p.o('#8a8478', x, y, 0.07, 0.055);
  // The near leg, its braces, the axle.
  p.l(WOOD_D, 0.12, [-0.34, -0.24, 0.0, -1.24]);
  p.l(WOOD, 0.06, [-0.35, -0.26, -0.01, -1.24]);
  p.l(WOOD_D, 0.06, [-0.2, -0.62, 0.24, -0.56]);
  p.l(WOOD_D, 0.05, [-0.12, -0.86, 0.17, -0.82]);
  p.o(IRON_D, 0.02, -1.16, 0.095);
  p.o(BRASS, 0.015, -1.165, 0.058);
  p.b(team.main, -0.05, -0.22, 0.26, 0.16, 0.01);
  p.p(GOLD_L, [-0.05, -0.29, 0.0, -0.22, -0.05, -0.15, -0.1, -0.22]);
  wheel(p, -0.46, -0.17, 0.19, pose);
  wheel(p, 0.46, -0.17, 0.19, pose);
}

export function paintBetter(p: Pen, kind: number, team: Banner, pose = 0): void {
  const blue = team.main;
  switch (kind) {
    // ------------------------------------------------ the Castle
    case K.ManAtArms:
      person(p, { s: 1.04, bulk: 1.08, tunic: STEEL, tunicD: STEEL_D, hat: 'helm', plume: blue, weapon: 'sword', shield: team, cape: blue, pose, legs: STEEL_D });
      scaled(p, 1.04, () => band(p, 0.018, [-0.1, -0.375, 0.13, -0.375]));
      break;
    case K.Longbowman:
      person(p, { s: 1.03, tunic: blue, tunicD: team.dark, hat: 'hood', hatC: '#44603a', cape: '#44603a', weapon: 'bow', pose, legs: '#4a3e2e' });
      scaled(p, 1.03, () => { band(p, 0.02, [-0.12, -0.36, 0.13, -0.36]); p.o(GOLD, 0.02, -0.6, 0.03); });
      break;
    case K.Halberdier:
      person(p, { s: 1.03, bulk: 1.08, tunic: STEEL, tunicD: STEEL_D, hat: 'kettle', weapon: 'halberd', pose, legs: blue });
      scaled(p, 1.03, () => { p.p(team.dark, [-0.1, -0.56, 0.05, -0.6, 0.12, -0.36, 0.0, -0.34]); p.p(blue, [-0.08, -0.55, 0.03, -0.58, 0.09, -0.38, 0.0, -0.36]); p.o(GOLD, 0.0, -0.47, 0.03); });
      break;
    case K.Paladin:
      beast(p, { kind: 'horse', coat: '#f3efe6', coatD: '#c2bbad', high: 0.52, long: 0.31, deep: 0.155, pose, cloth: team, s: 1.12 });
      person(p, { s: 1.08, tunic: STEEL, tunicD: STEEL_D, hat: 'helm', plume: GOLD, cape: '#f4f0e4', weapon: 'lance', shield: team, seat: 0.43, legs: STEEL_D });
      // A gilt breastplate, a pauldron, and gold along the horse's cloth.
      scaled(p, 1.08, () => { p.x.save(); p.x.translate(0, -0.43); p.o(GOLD_D, -0.02, -0.55, 0.085, 0.065); p.o(GOLD, -0.025, -0.56, 0.065, 0.048); p.o(GOLD_L, -0.035, -0.572, 0.028, 0.02); p.x.restore(); });
      break;
    case K.Trebuchet:
      trebuchet(p, team, pose);
      break;
    case K.ElderDragon:
      drake(p, { wing: blue, wingD: team.dark, body: '#8d6a1e', belly: '#ffe9a8', crest: '#fff3c4', pose, s: 1.16, horns: true });
      break;
    // ------------------------------------------------ the Saurians
    case K.Razorclaw:
      raptor(p, { hide: '#4d6f7a', belly: '#e9e2c4', team, pose, s: 0.98 });
      // Blades of bone bound to its shins and along its brow.
      scaled(p, 0.98, () => {
        const sw = pose === 1 ? 0.13 : pose === 2 ? -0.1 : 0;
        p.p('#8d8468', [0.02 + sw * 0.6, -0.26, 0.3 + sw, -0.36, 0.13 + sw * 0.8, -0.14]);
        p.p(BONE, [0.04 + sw * 0.6, -0.245, 0.28 + sw, -0.345, 0.12 + sw * 0.8, -0.16]);
        p.p('#8d8468', [0.5, -0.88, 0.8, -1.02, 0.66, -0.84]);
        p.p(BONE, [0.52, -0.885, 0.77, -1.0, 0.64, -0.855]);
        band(p, 0.022, [0.27, -0.62, 0.42, -0.5]);
      });
      break;
    case K.Venomspitter:
      scaled(p, 1.1, () => {
        spitter(p, { hide: '#7d5fa0', belly: '#d8f08a', team, pose });
        // It drips.
        for (const [x, y, r] of [[0.52, -0.8, 0.028], [0.56, -0.7, 0.022], [0.5, -0.62, 0.016]] as const) { p.o('#7fae1e', x, y, r, r * 1.4); p.o('#e4ff8a', x - 0.006, y - 0.008, r * 0.5); }
        for (const [x, y] of [[-0.02, -0.36], [0.0, -0.48], [0.03, -0.6]] as const) p.o('#b6e34a', x, y, 0.02);
      });
      break;
    case K.Ironback:
      scaled(p, 1.06, () => {
        hornback(p, { hide: '', belly: BELLY, team, pose, coat: ['#6f8478', '#46574e', '#2c3833'] });
        // Plates of iron riveted along its flank, and an iron cap on each horn.
        for (let i = 0; i < 5; i++) { const x = -0.46 + i * 0.19, y = -0.7 - Math.sin(((i + 0.6) / 5.4) * Math.PI) * 0.12; p.s(STEEL_D, [x - 0.11, y + 0.16, x - 0.08, y - 0.04, x + 0.07, y - 0.07, x + 0.12, y + 0.14]); p.s(STEEL, [x - 0.08, y + 0.1, x - 0.06, y - 0.02, x + 0.05, y - 0.045, x + 0.085, y + 0.09]); p.o(GOLD, x + 0.0, y + 0.03, 0.022); }
        for (const [x, y, u, v] of [[0.93, -0.965, 1.05, -1.075], [1.05, -0.88, 1.2, -0.955]] as const) { p.l(STEEL_D, 0.05, [x, y, u, v]); p.l('#eef3f7', 0.024, [x, y, u, v]); }
      });
      break;
    case K.Stormwing:
      scaled(p, 1.08, () => {
        skywing(p, { hide: '', belly: '#e8eef2', team, pose, coat: ['#6a86a8', '#41587a', '#283852'] });
        // Lightning, painted down the near wing.
        const f = pose === 1 ? 0.3 : pose === 2 ? -0.12 : 0;
        p.l('#fff1a0', 0.026, [-0.08, -1.24 + f, -0.3, -1.14 + f * 0.95, -0.26, -1.06 + f * 0.9, -0.52, -0.98 + f * 0.85]);
      });
      break;
    case K.Earthshaker:
      scaled(p, 1.06, () => {
        thunderer(p, { hide: '', belly: '#e3d3b2', team, pose, coat: ['#a07a62', '#684a3a', '#422d24'] });
        // Stone boots, and a club of stone at the end of its tail.
        const sw = pose === 1 ? 0.09 : pose === 2 ? -0.07 : 0;
        for (const x of [-0.58 + sw, 0.26 - sw]) { p.p('#57534b', [x - 0.19, -0.24, x + 0.19, -0.24, x + 0.22, 0.01, x - 0.21, 0.01]); p.p('#aaa496', [x - 0.15, -0.21, x + 0.11, -0.21, x + 0.13, -0.05, x - 0.16, -0.05]); band(p, 0.03, [x - 0.19, -0.24, x + 0.19, -0.24]); }
        p.p('#57534b', [-2.14, -0.44, -2.06, -0.62, -1.88, -0.66, -1.76, -0.52, -1.8, -0.34, -1.98, -0.28]);
        p.p('#aaa496', [-2.07, -0.46, -2.02, -0.58, -1.9, -0.61, -1.83, -0.5, -1.92, -0.4]);
      });
      break;
    case K.TyrantKing:
      scaled(p, 1.1, () => {
        tyrant(p, { hide: '', belly: BELLY, team, pose, coat: ['#a3492f', '#64261a', '#37120c'] });
        // A crown on that brow, and a chain of gold about its neck.
        p.p(GOLD_D, [0.62, -1.78, 0.56, -2.02, 0.68, -1.92, 0.74, -2.1, 0.83, -1.94, 0.95, -2.08, 0.97, -1.92, 1.09, -1.98, 1.06, -1.77]);
        p.p(GOLD, [0.65, -1.81, 0.62, -1.96, 0.7, -1.88, 0.75, -2.03, 0.83, -1.9, 0.93, -2.02, 0.95, -1.88, 1.05, -1.94, 1.03, -1.8]);
        for (const x of [0.74, 0.85, 0.96]) p.o('#d8443a', x, -1.835, 0.026);
        band(p, 0.045, [0.44, -1.36, 0.6, -1.14, 0.88, -1.06]);
        p.o(GOLD_D, 0.62, -1.08, 0.085); p.o(GOLD, 0.615, -1.09, 0.062);
      });
      break;
    // ------------------------------------------------ the Dwarves
    case K.Ironbreaker:
      person(p, { s: 0.9, bulk: 1.38, tunic: STEEL, tunicD: STEEL_D, hat: 'helm', horns: true, weapon: 'axe', shield: team, cape: blue, beard: '#e2d9c4', pose, legs: STEEL_D });
      scaled(p, 0.9, () => { band(p, 0.024, [-0.15, -0.38, 0.17, -0.38]); p.o(GOLD_D, -0.15, -0.57, 0.075, 0.06); p.o(GOLD, -0.155, -0.58, 0.055, 0.042); });
      break;
    case K.Grenadier:
      person(p, { s: 0.9, bulk: 1.28, tunic: blue, tunicD: team.dark, hat: 'kettle', weapon: 'gun', beard: '#2f2620', pose, legs: '#3a3f49' });
      // A bandolier of bombs, their fuses lit.
      scaled(p, 0.9, () => {
        p.l(LEATHER_D, 0.045, [-0.14, -0.56, 0.12, -0.34]);
        for (const [x, y] of [[-0.12, -0.5], [-0.045, -0.42], [0.04, -0.35]] as const) { p.o('#20252c', x, y, 0.056); p.o('#7b8590', x - 0.016, y - 0.018, 0.018); p.l('#d8c9a0', 0.012, [x + 0.02, y - 0.05, x + 0.05, y - 0.09]); p.o('#ffb52a', x + 0.052, y - 0.095, 0.018); }
      });
      break;
    case K.Marksman:
      person(p, { s: 0.9, bulk: 1.22, tunic: '#3f4b41', tunicD: '#29332c', hat: 'hood', hatC: blue, cape: blue, weapon: 'rifle', beard: '#a34a2a', pose, legs: '#33302a' });
      // A glass on the barrel, and a brass band.
      scaled(p, 0.9, () => { p.l(BRASS_D, 0.05, [0.26, -0.585, 0.44, -0.6]); p.l(BRASS, 0.03, [0.26, -0.59, 0.44, -0.605]); p.o('#bfefff', 0.45, -0.603, 0.024); });
      break;
    case K.Ironclad:
      scaled(p, 1.1, () => {
        steamWagon(p, team, pose);
        // Skirts of plate over the wheels, a ram at the prow.
        p.p(IRON_D, [-0.44, -0.34, 0.62, -0.34, 0.68, -0.14, -0.46, -0.14]);
        p.p(IRON, [-0.4, -0.31, 0.58, -0.31, 0.62, -0.18, -0.42, -0.18]);
        for (const x of [-0.2, 0.06, 0.32]) p.l(IRON_D, 0.02, [x, -0.31, x, -0.17]);
        band(p, 0.024, [-0.43, -0.335, 0.61, -0.335]);
        rivets(p, [[-0.33, -0.24], [-0.07, -0.24], [0.19, -0.24], [0.46, -0.24]], 0.02);
        p.p(BRASS_D, [0.64, -0.4, 1.04, -0.27, 0.66, -0.14]);
        p.p(BRASS, [0.66, -0.36, 0.95, -0.275, 0.67, -0.2]);
      });
      break;
    case K.Bombard:
      scaled(p, 1.18, () => {
        mortar(p, team, pose);
        // A dragon's mouth in brass about the muzzle, and more shot.
        p.r(GOLD, 0.045, 0.24, -0.85, 0.155, 0, 6.28);
        for (let i = 0; i < 5; i++) { const a = -2.5 + i * 0.55; p.p(BONE, [0.24 + Math.cos(a - 0.12) * 0.16, -0.85 + Math.sin(a - 0.12) * 0.13, 0.24 + Math.cos(a) * 0.27, -0.85 + Math.sin(a) * 0.23, 0.24 + Math.cos(a + 0.12) * 0.16, -0.85 + Math.sin(a + 0.12) * 0.13]); }
        band(p, 0.05, [-0.1, -0.72, 0.17, -0.54]);
        for (const [x, y] of [[-0.43, -0.3], [-0.37, -0.41]] as const) { p.o('#262b32', x, y, 0.065); p.o('#6e7782', x - 0.018, y - 0.02, 0.022); }
      });
      break;
    case K.RuneColossus:
      scaled(p, 1.08, () => {
        colossus(p, team, pose);
        // The fire in it burns blue.
        p.o('#0a2738', 0.07, -0.94, 0.18, 0.17);
        p.o('#2a9fd0', 0.07, -0.91, 0.16, 0.135);
        p.s(RUNE_L, [-0.05, -0.83, -0.02, -0.97, 0.03, -0.9, 0.08, -1.03, 0.13, -0.9, 0.18, -0.96, 0.18, -0.83, 0.07, -0.79]);
        for (const x of [-0.02, 0.07, 0.16]) p.l('#14100c', 0.028, [x, -1.1, x, -0.78]);
        rune(p, -0.38, -1.02, 0.12, 0);
        rune(p, 0.42, -0.92, 0.1, 1);
        rune(p, -0.24, -1.36, 0.07, 2);
        rune(p, 0.12, -1.4, 0.07, 1);
        const sw = pose === 1 ? 0.12 : pose === 2 ? -0.1 : 0;
        rune(p, 0.19 + sw, -0.27, 0.08, 2);
        for (const x of [0.88, 1.02, 1.12]) rune(p, x, -0.98, 0.06, Math.round(x * 10));
        // Its eyes burn blue.
        p.b(RUNE, 0.21, -1.66, 0.26, 0.055, 0.015);
        p.b(RUNE_L, 0.23, -1.66, 0.14, 0.028, 0.01);
      });
      break;
    default:
      person(p, { tunic: blue, tunicD: team.dark, pose });
  }
  void LEATHER; void INK;
}
