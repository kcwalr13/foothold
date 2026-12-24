// The Realm's pictures: every creature, building and tree, drawn here in code. Nothing is loaded.
//
// A picture is painted in flat colours, in tiles, standing on the point (0, 0) with up as minus y, and the toy
// box (../toys.ts) finishes it the way an illustrator would: a little light from the top left and an ink line
// all the way round. Creatures face right; the screen flips them to face left.
import { paintBetter } from './better';
import { K } from '../../kinds';
import type { Pen } from '../toys';
import { BRASS, boarRider, boltThrower, catapult, colossus, golem, gyrocopter, harpy, hornback, lich, mortar, raptor, skeleton, skywing, spider, spitter, steamWagon, thunderer, tyrant, wraith } from './bestiary';
import { LEATHER, STEEL, STEEL_D, WOOD, WOOD_D, beast, boar, drake, person, scaled } from './folk';
export { paintPortrait } from './portraits';
import { BANNERS, BONE, GOLD, INK, bannerOf, type Banner } from './palette';
export { BANNERS, INK, NOBODY, bannerOf, type Banner } from './palette';

const STONE = '#cfc7b4', STONE_D = '#a79f8c', STONE_L = '#e7e1d2';

const BELLY = '#ece0ac';

/** Paints a creature of a side, standing on its feet, facing right. `pose` 1 and 2 are the halves of a stride. */
export function paintCreature(p: Pen, kind: number, team: Banner, pose = 0): void {
  if (kind > 100) { paintBetter(p, kind, team, pose); return; }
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
      person(p, { tunic: STEEL, tunicD: STEEL_D, hat: 'helm', plume: team.main, weapon: 'lance', shield: team, seat: 0.4, s: 1.02, legs: STEEL_D });
      break;
    case K.Champion:
      beast(p, { kind: 'horse', coat: team === BANNERS[1] ? '#3a332e' : '#ece6da', coatD: team === BANNERS[1] ? '#201c19' : '#b9b1a2', high: 0.54, long: 0.33, deep: 0.16, pose, cloth: team, s: 1.12 });
      person(p, { tunic: STEEL, tunicD: STEEL_D, hat: 'crown', weapon: 'sword', cape: team.main, seat: 0.48, s: 1.1, legs: STEEL_D });
      break;
    case K.Catapult:
      catapult(p, team, pose);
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
        // A mane of moss down its neck and shoulder, and the long nose of its kind.
        p.p('#3f5a28', [0.06, -0.86, -0.06, -0.92, -0.08, -0.84, -0.2, -0.86, -0.16, -0.76, -0.28, -0.7, -0.19, -0.66, -0.3, -0.54, -0.19, -0.55, -0.22, -0.42, -0.1, -0.52, -0.04, -0.62, -0.05, -0.74, 0.05, -0.8]);
        p.p('#7da04a', [0.03, -0.85, -0.05, -0.88, -0.07, -0.81, -0.15, -0.81, -0.12, -0.73, -0.2, -0.68, -0.14, -0.64, -0.2, -0.57, -0.11, -0.59, -0.07, -0.66, -0.06, -0.77]);
        p.s('#5c7a6c', [0.09, -0.76, 0.19, -0.72, 0.27, -0.61, 0.21, -0.585, 0.1, -0.64]);
        p.s('#a4c0b2', [0.1, -0.75, 0.17, -0.71, 0.235, -0.625, 0.14, -0.665]);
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
      scaled(p, 1.08, () => lich(p, pose));
      break;
    case K.Skeleton:
      skeleton(p, pose);
      break;
    case K.Raptor:
      raptor(p, { hide: '#7fa64c', belly: BELLY, team, pose, s: 0.86 });
      break;
    case K.Spitter:
      spitter(p, { hide: '#9bb06a', belly: '#f0e2a2', team, pose });
      break;
    case K.Horn:
      hornback(p, { hide: '#86ab52', belly: BELLY, team, pose });
      break;
    case K.Ptero:
      skywing(p, { hide: '#86ab52', belly: BELLY, team, pose });
      break;
    case K.Bronto:
      thunderer(p, { hide: '#8ba39c', belly: '#dfe3c8', team, pose });
      break;
    case K.Rex:
      tyrant(p, { hide: '#86ab52', belly: BELLY, team, pose });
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
      raptor(p, { hide: rival ? '#8a6f48' : '#a98a55', belly: BELLY, team, pose, saddle: true, s: 1.5 });
      person(p, { skin, lizard: team.main, tunic: '#7a5a3a', tunicD: '#55402a', hat: 'skull', plume: team.main, weapon: 'blade', cape: team.main, seat: 0.5, s: 1.1, legs: skin });
      break;
    }
    case 4: {
      const skin = rival ? '#93a85a' : '#6fa66a';
      raptor(p, { hide: rival ? '#6d7f4a' : '#7d9a58', belly: BELLY, team, pose, saddle: true, s: 1.45 });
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
      raptor(p, { hide: rival ? '#9a9482' : '#c8c2ac', belly: '#f3ecd4', team, pose, saddle: true, s: 1.45 });
      person(p, { skin, lizard: team.light, tunic: '#efe6cf', tunicD: '#c9bd9c', hat: 'feathers', hatC: team.main, weapon: 'staff', cape: team.main, seat: 0.48, s: 1.06, legs: skin });
      break;
    }
    default:
      beast(p, { kind: 'horse', coat: rival ? '#3a332e' : '#ece6da', coatD: rival ? '#201c19' : '#b9b1a2', high: 0.54, long: 0.33, deep: 0.16, pose, cloth: team, s: 1.12 });
      person(p, { tunic: STEEL, tunicD: STEEL_D, hat: 'helm', plume: team.main, weapon: 'sword', cape: team.main, seat: 0.48, s: 1.1, legs: STEEL_D });
  }
}

/** How far each creature's picture reaches from its feet, in tiles: left, right, up and down, in any pose. Measured from the paint. */
const REACH: ReadonlyMap<number, readonly [number, number, number, number]> = new Map([
  [K.Swordsman, [-0.29, 0.38, -0.92, 0.01]], [K.Archer, [-0.25, 0.46, -0.89, 0.01]], [K.Pikeman, [-0.22, 0.35, -1.25, 0.02]],
  [K.Knight, [-0.54, 0.86, -1.52, 0.01]], [K.Champion, [-0.62, 0.73, -1.72, 0.01]], [K.Catapult, [-0.73, 0.54, -1.3, 0.02]],
  [K.Dragon, [-1.78, 1.49, -1.97, -0.18]], [K.Goblin, [-0.18, 0.26, -0.78, 0.02]], [K.Wolf, [-0.47, 0.55, -0.59, 0.01]],
  [K.Brigand, [-0.26, 0.48, -0.92, 0.01]], [K.Ogre, [-0.42, 0.8, -1.7, 0.02]], [K.Spider, [-0.82, 1.04, -0.84, 0]],
  [K.Troll, [-0.45, 0.42, -1.73, 0.01]], [K.Harpy, [-0.91, 0.44, -1.53, -0.28]], [K.Wraith, [-0.45, 0.57, -1.17, -0.04]],
  [K.HillGiant, [-0.47, 1.02, -2.15, 0.02]], [K.Wyvern, [-1.43, 1.19, -1.58, -0.15]], [K.Golem, [-0.64, 0.76, -1.61, 0.01]],
  [K.Wyrm, [-2.4, 2.01, -2.66, -0.24]], [K.Lich, [-0.54, 0.54, -1.56, 0.05]], [K.Skeleton, [-0.27, 0.4, -0.95, 0.01]],
  [K.Raptor, [-0.8, 0.71, -0.95, 0.01]], [K.Spitter, [-0.75, 0.54, -1.34, 0.01]], [K.Horn, [-1.11, 1.18, -1.13, 0.01]],
  [K.Ptero, [-1.02, 1.26, -1.6, -0.47]], [K.Bronto, [-2.04, 1.54, -2.18, 0.01]], [K.Rex, [-1.84, 1.6, -1.86, 0.01]],
  [K.Alpha, [-1.4, 1.26, -1.8, 0.01]], [K.Bayonet, [-0.26, 0.54, -0.95, 0.01]], [K.Trooper, [-0.19, 0.5, -0.77, 0.01]],
  [K.Lancer, [-0.19, 0.71, -0.78, 0.01]], [K.Tank, [-0.69, 0.98, -1.23, 0.01]], [K.Mortar, [-0.67, 0.44, -1.02, 0.01]],
  [K.Jugger, [-0.79, 1.42, -2.02, 0.01]], [K.Captain, [-0.74, 1.07, -1.63, 0.01]], [K.Runner, [-0.55, 0.81, -1.21, 0.01]],
  [K.Flak, [-0.67, 0.79, -1.08, 0.01]], [K.Gunship, [-0.98, 0.73, -1.42, -0.18]],
  [K.ManAtArms, [-0.37, 0.39, -1.15, 0.02]], [K.Longbowman, [-0.37, 0.5, -0.97, 0.02]], [K.Halberdier, [-0.23, 0.56, -1.31, 0.03]],
  [K.Paladin, [-0.56, 0.9, -1.66, 0.02]], [K.Trebuchet, [-1.02, 0.66, -1.84, 0.03]], [K.ElderDragon, [-2.08, 1.73, -2.18, -0.21]],
  [K.Razorclaw, [-0.81, 0.82, -1.1, 0.02]], [K.Venomspitter, [-0.79, 0.65, -1.5, 0.02]], [K.Ironback, [-1.19, 1.31, -1.21, 0.02]],
  [K.Stormwing, [-1.11, 1.35, -1.61, -0.5]], [K.Earthshaker, [-2.29, 1.63, -2.32, 0.02]], [K.TyrantKing, [-1.97, 1.74, -2.32, 0.02]],
  [K.Ironbreaker, [-0.32, 0.58, -1.03, 0.02]], [K.Grenadier, [-0.21, 0.53, -0.85, 0.02]], [K.Marksman, [-0.32, 0.77, -0.85, 0.02]],
  [K.Ironclad, [-0.77, 1.15, -1.35, 0.02]], [K.Bombard, [-0.81, 0.58, -1.29, 0.02]], [K.RuneColossus, [-0.87, 1.53, -2.19, 0.02]],
] as [number, [number, number, number, number]][]);
const reachOf = (kind: number) => REACH.get(kind) ?? [-0.5, 0.5, -0.95, 0.02];

/** A creature's picture for a panel: how far from the middle to frame it, and how far right and down to move its feet so that it sits in the middle of the frame. */
export function creatureFrame(kind: number): readonly [number, number, number] {
  const [l, r, t, b] = reachOf(kind);
  return [Math.max(r - l, b - t) / 2 + 0.05, -(l + r) / 2, -(t + b) / 2];
}

/** How far a creature's picture reaches from its feet, in tiles: the square the toy box paints it in. */
export function creatureHalf(kind: number): number {
  const [l, r, t, b] = reachOf(kind);
  return Math.max(-l, r, -t, b) + 0.09;
}
/**
 * How big a creature is drawn where each stands in a hex: the small ones larger than they are beside the great
 * ones, and the great ones smaller, so that a Goblin can be seen and a Dragon does not hide the row behind it.
 */
export function fieldScale(kind: number): number {
  const [l, r, t] = reachOf(kind), k = Math.max(0.5, Math.min(1.36, Math.min(-1.36 / t, 1.55 / (r - l))));
  return 0.55 * k + 0.5;
}
/** How far off the ground whatever flies is painted: the field brings it down to its hex. */
export const fieldGap = (kind: number): number => Math.max(0, -reachOf(kind)[3]) * fieldScale(kind);
/** How tall it stands there, in hexes. */
export const fieldTall = (kind: number): number => -reachOf(kind)[2] * fieldScale(kind) - fieldGap(kind) * 0.8;
/** The same for a hero, whatever it rides. */
export const HERO_HALF = 1.92;

// ---------------------------------------------------------------- places

/** How a people's town is painted: 0 the Castle's walls and keep, 1 the Saurians' stockade round a sun stone, 2 the Dwarves' hold in a hill. */
export const townLook = (people: string): number => (people === 'dino' ? 1 : people === 'green' ? 2 : 0);

export { DEN_FIRE, LOOKOUT_FLAG, MILL_FLAG, MINE_FLAG, SHRINE_LIGHT, TOWN_LOOKS, paintBarrow, paintChest, paintDen, paintDwelling, paintLair, paintLookout, paintMine, paintSawmill, paintSeat, paintShrine, paintTown, paintWell, townStage } from './places';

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
    case 'chain':
      // Lightning that forks from one to the next.
      p.l('#2f56a8', 0.15, [-0.42, -0.36, -0.12, -0.14, -0.24, 0.02, 0.06, 0.1, 0.0, 0.26, 0.4, 0.38]);
      p.l('#9cc8ff', 0.09, [-0.42, -0.36, -0.12, -0.14, -0.24, 0.02, 0.06, 0.1, 0.0, 0.26, 0.4, 0.38]);
      p.l('#ffffff', 0.035, [-0.42, -0.36, -0.12, -0.14, -0.24, 0.02, 0.06, 0.1, 0.0, 0.26, 0.4, 0.38]);
      p.l('#9cc8ff', 0.055, [-0.12, -0.14, 0.18, -0.22, 0.4, -0.36]);
      for (const [x, y] of [[-0.42, -0.36], [0.4, -0.36], [0.4, 0.38]] as const) { p.o('#4d7fe0', x, y, 0.1); p.o('#f2f8ff', x, y, 0.05); }
      break;
    case 'haste':
      p.s('#4a2c16', [-0.08, -0.4, 0.2, -0.4, 0.2, 0.06, 0.46, 0.18, 0.46, 0.36, -0.12, 0.36]);
      p.s('#a86a36', [-0.05, -0.36, 0.16, -0.36, 0.16, 0.08, 0.42, 0.21, 0.42, 0.31, -0.08, 0.31]);
      for (const [y, l] of [[-0.24, 0.34], [-0.04, 0.42], [0.16, 0.34]] as const) { p.l('#3f8f5a', 0.09, [-0.14 - l, y, -0.16, y]); p.l('#a6f0b4', 0.045, [-0.14 - l, y, -0.16, y]); }
      break;
    case 'mire':
      p.o('#3a2c18', 0, 0.22, 0.46, 0.22);
      p.o('#6d5a2c', 0, 0.19, 0.42, 0.18);
      p.o('#8f7a3e', -0.12, 0.15, 0.2, 0.07);
      p.s('#3a2414', [-0.1, -0.42, 0.12, -0.42, 0.12, 0.14, -0.1, 0.18]);
      p.s('#8a5a34', [-0.07, -0.38, 0.08, -0.38, 0.08, 0.12, -0.07, 0.15]);
      p.o('#b8a45a', 0.24, 0.14, 0.05); p.o('#b8a45a', -0.28, 0.24, 0.04);
      break;
    case 'daze':
      p.r('#5a3a8a', 0.13, 0, 0.02, 0.34, 0.5, 6.0);
      p.r('#c9a4ff', 0.07, 0, 0.02, 0.34, 0.5, 6.0);
      p.r('#c9a4ff', 0.06, 0.02, 0.02, 0.17, 2.6, 8.0);
      for (const [x, y] of [[0.36, -0.3], [-0.36, -0.28], [0.02, 0.44]] as const) { p.o('#ffe27a', x, y, 0.085); p.o('#fffbe2', x, y, 0.04); }
      break;
    case 'thorns':
      for (const [a, b] of [[[-0.44, 0.4, -0.3, 0, -0.06, -0.16, 0.0, -0.44], 0], [[-0.1, 0.42, 0.02, 0.1, 0.26, -0.04, 0.4, -0.36], 1], [[0.44, 0.4, 0.2, 0.2, -0.1, 0.16, -0.4, -0.2], 2]] as const) { p.l('#1d2e14', 0.13, a); p.l(b === 1 ? '#5f8a34' : '#4a7029', 0.075, a); }
      for (const [x, y, u, v] of [[-0.3, 0, -0.46, -0.1], [-0.06, -0.16, -0.16, -0.32], [0.02, 0.1, 0.16, 0.22], [0.26, -0.04, 0.42, 0.04], [0.2, 0.2, 0.26, 0.38], [-0.1, 0.16, -0.14, 0.34]] as const) p.l('#e6dcae', 0.05, [x, y, u, v]);
      break;
    case 'blink':
      p.o('#1f3f8f', -0.24, 0.1, 0.18, 0.32); p.o('#6fb0ff', -0.24, 0.1, 0.12, 0.25); p.o('#e6f6ff', -0.24, 0.1, 0.05, 0.14);
      p.o('#1f3f8f', 0.28, -0.1, 0.18, 0.32); p.o('#6fb0ff', 0.28, -0.1, 0.12, 0.25); p.o('#e6f6ff', 0.28, -0.1, 0.05, 0.14);
      p.l('#ffe27a', 0.05, [-0.12, -0.02, 0.02, -0.16, 0.12, -0.1]);
      break;
    case 'wild':
      p.s('#3c4148', [-0.42, 0.32, -0.36, -0.1, -0.28, -0.46, -0.1, -0.2, 0.12, -0.2, 0.26, -0.44, 0.34, -0.06, 0.4, 0.14, 0.06, 0.44, -0.12, 0.44]);
      p.s('#7f8891', [-0.34, 0.26, -0.3, -0.06, -0.1, -0.12, 0.12, -0.12, 0.3, -0.02, 0.32, 0.12, 0.04, 0.38, -0.1, 0.38]);
      p.o('#ffd65c', -0.13, 0.02, 0.055); p.o('#ffd65c', 0.15, 0.02, 0.055); p.o('#1d1410', -0.13, 0.02, 0.024); p.o('#1d1410', 0.15, 0.02, 0.024);
      p.o('#1d1410', 0.0, 0.32, 0.075, 0.055);
      break;
    default:
      p.o('#7fe3f0', 0, 0, 0.3);
  }
}

// ---------------------------------------------------------------- the country
export { paintBrush, paintFir, paintPeak, paintRock, paintTree } from './scenery';
