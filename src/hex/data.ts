import { K } from '../kinds';
// Every number of a battle by turns lives here. Prices and weekly growth are the realm's (src/realm/data.ts); what
// a creature is on the field is this.

/** What a creature does that others do not. Each is an answer to somebody else's. */
export type Trick =
  | 'sweep' | 'answer' | 'brace' | 'gallop' | 'burst' | 'breath' | 'dart' | 'acid' | 'push' | 'swoop' | 'trample' | 'terror'
  | 'shields' | 'pierce' | 'far' | 'scald' | 'shell' | 'iron' | 'skirmish' | 'flak'
  | 'jackal' | 'pack' | 'close' | 'cleave' | 'web' | 'mend' | 'venom' | 'raise' | 'bones'
  // What the better creatures bring that nobody had (M8, gate 2).
  | 'steady' | 'swift' | 'grace' | 'wide' | 'grenade' | 'sure';

export interface HexDef {
  /** Health and harm of one of them. */
  hp: number;
  dmg: number;
  /** Hexes it goes in a turn; the fastest have their turn first. */
  pace: number;
  /** Percent less harm it takes, by what it wears. */
  armour: number;
  shoots?: boolean;
  fly?: boolean;
  /** A rider or a great beast, which pikes are for; an engine or a giant, which breaks walls. */
  great?: boolean;
  breaks?: boolean;
  tricks: readonly Trick[];
}

const d = (hp: number, dmg: number, pace: number, armour: number, tricks: readonly Trick[], more: Partial<HexDef> = {}): HexDef => ({ hp, dmg, pace, armour, tricks, ...more });

export const HEX: Readonly<Record<number, HexDef>> = {
  // The Castle.
  [K.Swordsman]: d(79, 19, 5, 10, ['sweep']),
  [K.Archer]: d(73, 36, 4, 0, ['answer'], { shoots: true }),
  [K.Pikeman]: d(143, 37, 4, 10, ['brace']),
  [K.Knight]: d(275, 67, 7, 25, ['gallop'], { great: true }),
  [K.Catapult]: d(299, 126, 2, 0, ['burst'], { shoots: true, breaks: true }),
  [K.Dragon]: d(934, 257, 10, 20, ['breath'], { fly: true, great: true }),
  // The Saurians.
  [K.Raptor]: d(33, 9, 7, 0, ['dart']),
  [K.Spitter]: d(72, 28, 5, 0, ['acid'], { shoots: true }),
  [K.Horn]: d(140, 32, 5, 25, ['push']),
  [K.Ptero]: d(220, 70, 9, 0, ['swoop'], { fly: true }),
  [K.Bronto]: d(940, 175, 4, 20, ['trample'], { great: true, breaks: true }),
  [K.Rex]: d(940, 275, 6, 15, ['terror'], { great: true, breaks: true }),
  // The Dwarves.
  [K.Bayonet]: d(47, 10, 5, 15, ['shields']),
  [K.Trooper]: d(58, 24, 4, 0, ['pierce'], { shoots: true }),
  [K.Lancer]: d(90, 38, 3, 0, ['far'], { shoots: true }),
  [K.Tank]: d(335, 75, 4, 35, ['scald'], { shoots: true }),
  [K.Mortar]: d(370, 245, 2, 0, ['shell'], { shoots: true, breaks: true }),
  [K.Jugger]: d(1080, 245, 3, 40, ['iron'], { shoots: true, breaks: true }),
  // The better form of each, from the second level of its dwelling (M8, gate 2): the same creature a step better, with one thing it could not do before.
  [K.ManAtArms]: d(105, 25, 5, 10, ['sweep', 'steady']),
  [K.Longbowman]: d(79, 39, 4, 0, ['answer', 'far'], { shoots: true }),
  [K.Halberdier]: d(180, 48, 4, 10, ['brace', 'sweep']),
  [K.Paladin]: d(340, 83, 7, 25, ['gallop', 'grace'], { great: true }),
  [K.Trebuchet]: d(350, 145, 2, 0, ['burst', 'wide'], { shoots: true, breaks: true }),
  [K.ElderDragon]: d(1240, 340, 10, 20, ['breath', 'terror'], { fly: true, great: true }),
  [K.Razorclaw]: d(43, 11, 8, 0, ['dart', 'swift']),
  [K.Venomspitter]: d(99, 39, 5, 0, ['acid', 'venom'], { shoots: true }),
  [K.Ironback]: d(165, 37, 5, 40, ['push', 'steady']),
  [K.Stormwing]: d(240, 76, 10, 0, ['swoop', 'dart'], { fly: true }),
  [K.Earthshaker]: d(1020, 190, 4, 20, ['trample', 'cleave'], { great: true, breaks: true }),
  [K.TyrantKing]: d(1140, 330, 6, 15, ['terror', 'cleave'], { great: true, breaks: true }),
  [K.Ironbreaker]: d(63, 13, 5, 15, ['shields', 'pierce']),
  [K.Grenadier]: d(74, 31, 4, 0, ['pierce', 'grenade'], { shoots: true }),
  [K.Marksman]: d(120, 50, 3, 0, ['far', 'sure'], { shoots: true }),
  [K.Ironclad]: d(360, 81, 4, 35, ['scald', 'close'], { shoots: true }),
  [K.Bombard]: d(420, 280, 2, 0, ['shell', 'wide'], { shoots: true, breaks: true }),
  [K.RuneColossus]: d(1230, 280, 3, 40, ['iron', 'far'], { shoots: true, breaks: true }),
  // Those that serve at dwellings in the marches.
  [K.Runner]: d(55, 17, 7, 0, ['skirmish'], { shoots: true, great: true }),
  [K.Flak]: d(160, 41, 4, 25, ['flak'], { shoots: true }),
  [K.Gunship]: d(235, 65, 8, 10, ['skirmish'], { shoots: true, fly: true }),
  // Wild things.
  [K.Goblin]: d(42, 11, 5, 0, ['jackal']),
  [K.Wolf]: d(64, 18, 8, 0, ['pack']),
  [K.Brigand]: d(46, 16, 5, 0, ['close'], { shoots: true }),
  [K.Ogre]: d(480, 109, 4, 15, ['cleave'], { great: true }),
  [K.Spider]: d(77, 19, 6, 0, ['web']),
  [K.Troll]: d(432, 88, 5, 15, ['mend'], { great: true }),
  [K.Harpy]: d(162, 52, 9, 0, ['dart'], { fly: true }),
  [K.Wraith]: d(84, 23, 6, 0, ['pierce', 'bones'], { fly: true }),
  [K.HillGiant]: d(780, 162, 5, 15, ['push', 'cleave'], { great: true, breaks: true }),
  [K.Wyvern]: d(360, 86, 9, 15, ['venom'], { fly: true, great: true }),
  [K.Golem]: d(552, 103, 3, 50, ['iron'], { great: true, breaks: true }),
  [K.Wyrm]: d(1488, 318, 9, 30, ['breath', 'terror'], { fly: true, great: true }),
  [K.Lich]: d(732, 180, 4, 10, ['raise'], { shoots: true }),
  [K.Skeleton]: d(54, 11, 4, 0, ['bones']),
};
export const hexDef = (kind: number): HexDef => HEX[kind] ?? HEX[K.Goblin]!;

/** What a trick is called, and what it does, in a line for the player. `they` is said of the creature. */
export const TRICKS: Readonly<Record<Trick, { name: string; says: string }>> = {
  sweep: { name: 'Sweep', says: 'Half its blow falls on a second enemy standing beside the first' },
  answer: { name: 'Answering volley', says: 'Shot at, it shoots back, once a round' },
  brace: { name: 'Braced pikes', says: 'Struck by whoever has come up to it, it strikes first; riders and great beasts are hurt twice as hard' },
  gallop: { name: 'Charge', says: 'It hits 6% harder for every hex it has ridden to get there' },
  burst: { name: 'Bursting stone', says: 'Its stone hurts everyone about where it lands for half, friend and foe; it breaks walls' },
  breath: { name: 'Breath of fire', says: 'The hex behind whoever it burns burns as well' },
  dart: { name: 'Strike and away', says: 'After its blow it springs back to where it began' },
  acid: { name: 'Acid', says: 'Whoever it hits is hurt 8% more by everything, for the rest of the battle; it adds up to 40%' },
  push: { name: 'Shove', says: 'It drives what it hits back a hex, if there is room; great beasts stand their ground' },
  swoop: { name: 'Swoop', says: 'It does half as much again to anyone who shoots' },
  trample: { name: 'Trample', says: 'It walks through stacks with less health than its own, and hurts each of them for a third of a blow; it breaks walls' },
  terror: { name: 'Terror', says: 'Nobody it strikes dares strike back' },
  shields: { name: 'Shield to shield', says: 'It takes a quarter less while another stack of its side stands beside it' },
  pierce: { name: 'Through armour', says: 'Armour is no help against it' },
  far: { name: 'Long barrel', says: 'It does full harm at any distance' },
  scald: { name: 'Scalding steam', says: 'Every enemy beside whoever it hits is hurt for a third' },
  shell: { name: 'Shell', says: 'Its shell comes down as the next round begins, on whoever is there then, and half as hard about it; it breaks walls' },
  iron: { name: 'Cold iron', says: 'No spell touches it, a friend\u2019s or an enemy\u2019s' },
  skirmish: { name: 'Shoot on the move', says: 'It moves first and then shoots' },
  flak: { name: 'Sky bolts', says: 'It does twice the harm to what flies' },
  jackal: { name: 'Jackals', says: 'It hits half as hard again at anyone who has struck back already this round' },
  pack: { name: 'Pack', says: 'It hits a fifth harder for each stack of its side beside whoever it bites' },
  close: { name: 'Cutthroats', says: 'It can shoot with an enemy beside it' },
  cleave: { name: 'Great swing', says: 'Half its blow falls on every other enemy beside it' },
  web: { name: 'Web', says: 'Whoever it bites is held where it stands on its next turn' },
  mend: { name: 'Knits together', says: 'It mends as each of its turns begins, and some of its fallen get up' },
  venom: { name: 'Venom', says: 'Whoever it stings is hurt again as each of its next two turns begins' },
  raise: { name: 'Raises the dead', says: 'A third of those it kills get up as Skeletons on its side' },
  steady: { name: 'Steady', says: 'It strikes back at everyone who strikes it, however many in a round' },
  swift: { name: 'Too quick', says: 'It is gone before whoever it bites can strike back' },
  grace: { name: 'Grace', says: 'It mends as each of its turns begins, and some of its fallen get up' },
  wide: { name: 'Great stone', says: 'Everyone about where it lands is hurt as hard as whoever it was thrown at' },
  grenade: { name: 'Grenades', says: 'Every enemy beside whoever it shoots at is hurt for a third' },
  sure: { name: 'Sure eye', says: 'Woods and walls are no cover from it' },
  bones: { name: 'Nothing to hit', says: 'Shots do it half harm' },
};

export const HEXR = {
  /** A shot is spent after this many hexes, and does half beyond; from a rise it goes this much further. */
  range: 6,
  rise: 3,
  /** Percent of its harm a shooter does with an enemy beside it: it has only its knife. */
  knife: 50,
  /** Percent less harm on guard, in woods or behind a wall (from a shot), under Stoneskin; percent more under Fury and in a ditch. */
  guard: 33,
  cover: 33,
  stone: 30,
  fury: 35,
  ditch: 25,
  /** Tricks. */
  gallop: 6,
  acid: 8,
  acidMost: 40,
  shields: 25,
  pack: 20,
  jackal: 50,
  mend: 6,
  venom: 25,
  /** Hexes a turn that Haste adds and Mire takes away; rounds a spell lasts. */
  haste: 3,
  mire: 3,
  lasts: 3,
  /** Rounds thorns stand. */
  thorns: 3,
  /** A gate and a wall take a blow more than the wall's level; a tower does so much, and so many thousandths of the storming host's health. */
  wall: 1,
  tower: 30,
  towerShare: 12,
  /** A battle nobody is hurt in for this many rounds is over with nobody the winner, and so is one that lasts this long. */
  quiet: 6,
  most: 40,
  /** A level of its first hero is worth this much to its soldiers, in the hundred: harder hits, and less harm. */
  lvlHit: 2,
  lvlWard: 1,
  /** A level of the Smithy. */
  armsHit: 7,
  armsWard: 5,
  /** The most harm can be cut by what a side brings with it. */
  wardMost: 50,
  /** A hero's capstones on the field (src/realm/trees.ts), percent harder: every blow of the first round, its shots, whoever has lost somebody. */
  charge: 50,
  volley: 25,
  rage: 20,
  /** And the share of a stack that is mended as each round begins, in the hundred. */
  heal: 10,
} as const;

/**
 * A spell of battle. A hero casts one a round, on any of its side's turns. Harm and mending are
 * `a + b * level + c * level * level`: an army grows faster than a hero does. The realm's list of spells
 * (`SPELLS` in src/realm/data.ts) takes these words and costs as they are.
 */
export interface HexSpell {
  key: string;
  name: string;
  /** What it does, for whoever is choosing one. */
  says: string;
  cost: number;
  circle: number;
  /** Who it can be cast on: an enemy, a friend, a hex whoever stands there, or a hex that is free. */
  on: 'enemy' | 'friend' | 'hex' | 'free';
  a: number;
  b: number;
  c: number;
}
const s = (key: string, name: string, circle: number, cost: number, on: HexSpell['on'], says: string, a = 0, b = 0, c = 0): HexSpell => ({ key, name, says, cost, circle, on, a, b, c });
export const HEX_SPELLS: Readonly<Record<string, HexSpell>> = {
  fury: s('fury', 'Fury', 1, 5, 'friend', 'One of your stacks hits 35% harder for three rounds'),
  stoneskin: s('stoneskin', 'Stoneskin', 1, 5, 'friend', 'One of your stacks is hurt 30% less for three rounds'),
  mending: s('mending', 'Mending', 2, 6, 'friend', 'One of your stacks is mended, and some of its fallen get up', 100, 36, 5),
  fireball: s('fireball', 'Fireball', 1, 6, 'hex', 'Fire on a hex and all about it: everyone there is hurt, friend and foe', 40, 12, 2),
  bolt: s('bolt', 'Thunderbolt', 2, 6, 'enemy', 'Lightning on one enemy stack: more harm than any other spell', 80, 28, 4),
  chain: s('chain', 'Chain Lightning', 3, 9, 'enemy', 'Lightning that leaps through four enemy stacks, a third weaker each time', 80, 28, 4),
  haste: s('haste', 'Haste', 1, 4, 'friend', 'One of your stacks goes three hexes further and has its turn sooner, for three rounds'),
  mire: s('mire', 'Mire', 1, 4, 'enemy', 'One enemy stack goes three hexes less and has its turn later, for three rounds'),
  daze: s('daze', 'Daze', 3, 8, 'enemy', 'One enemy stack misses its turns for three rounds, or until it is struck'),
  thorns: s('thorns', 'Wall of Thorns', 2, 5, 'free', 'Three hexes that nobody on foot can cross, for three rounds'),
  blink: s('blink', 'Blink', 2, 5, 'friend', 'One of your stacks is somewhere else at once: any free hex within eight'),
  wild: s('wild', 'Call the Wild', 3, 8, 'free', 'Wolves come to your side of the field and fight for you until the battle is over'),
};
/** What a spell's harm or mending comes to at a hero's level. */
export const spellPower = (key: string, lvl: number): number => { const q = HEX_SPELLS[key]; return q ? q.a + q.b * lvl + q.c * lvl * lvl : 0; };
/** How many Wolves answer the call. */
export const calledBy = (lvl: number): number => 4 + lvl + Math.trunc((lvl * lvl) / 4);
export const BLINK = 8;
