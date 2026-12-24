// A tree for each class of hero (M8, gate 3): three branches of its own, five ranks to a branch, the fifth a
// capstone, and a fourth branch that every class shares, for the road. A level buys a rank. The first rank of a
// class's first branch is what the class is known for, and every hero has it from the start.
import { K, type Kind } from '../kinds';
import { SK } from './skills';

/**
 * The capstones. Those in the first line act on the field and are the field's rules (`src/hex/battle.ts`); the
 * rest are the realm's, each read by one helper in `state.ts` or at one place in `day.ts`.
 */
export type Cap =
  | 'charge' | 'volley' | 'pace' | 'pierce' | 'rage' | 'heal' | 'twice' | 'siege'
  | 'keep' | 'household' | 'tithe' | 'charm' | 'whole' | 'home' | 'pathfinder';

/** Those that act on the field: the rest never reach it. */
export const FIELD_CAPS: readonly Cap[] = ['charge', 'volley', 'pace', 'pierce', 'rage', 'heal', 'twice', 'siege'];

/** What a rank gives, all of it to the hero that has it and to whoever fights under its banner. */
export interface Gains {
  /** Picks of the eight skills: [skill, how many]. */
  skills?: readonly (readonly [number, number])[];
  /** Percent harder the class's own kinds hit, and hexes further its shooters do full harm. */
  dmg?: number;
  reach?: number;
  /** Percent of its fallen that get up after a fight it wins. */
  mend?: number;
  sight?: number;
  /** Percent more of a day's march. */
  march?: number;
  mana?: number;
  cap?: Cap;
}
export interface Rank extends Gains { name: string; says: string }
export interface Branch {
  name: string;
  icon: string;
  ranks: readonly Rank[];
  /** The skill that goes on growing when all five ranks are had: a hero never stops learning. */
  master: number;
}
export interface Tree {
  /** The kinds its banner is over (their better forms with them), and what they are called together. */
  kinds: readonly Kind[];
  branches: readonly [Branch, Branch, Branch];
}

const SAYS: readonly string[] = ['Its army hits 4% harder', 'Its army is hurt 3% less', 'It marches 10% further every day', 'Two volunteers join it every week', 'An eighth of its fallen get up after a fight it wins', 'It learns a quarter more from every fight and chest', 'Chests and dens give it 30% more gold', 'Its spells are as strong as two levels more would make them, and it holds four more mana'];
/** A rank that is a skill: what it says is what the skill does. */
const skill = (name: string, sk: number, more: Gains & { says?: string } = {}): Rank => ({ name, says: more.says ?? SAYS[sk]!, ...more, skills: [[sk, 1]] });
const cap = (name: string, c: Cap, says: string): Rank => ({ name, says, cap: c });

const CHARGE = 'In the first round of a battle every blow and shot of its army is half again as hard';
const VOLLEY = 'In the first round nothing is out of range of its shooters, and they hit a quarter harder';
const PACE = 'Every stack of its army goes one hex further';
const PIERCE = 'Armour is only half the help it was against its army';
const RAGE = 'A stack of its army that has lost anybody hits a fifth harder';
const HEAL = 'As each round begins, whichever of its stacks is worst hurt is mended by a tenth, and some of its fallen get up';
const TWICE = 'It casts two spells a round where others cast one';
const SIEGE = 'Its ram strikes twice a round, and towers do its army half harm';
const KEEP = 'A town it stands in is fought for as if its walls were a level higher';
const TITHE = 'It sends home 250 gold every morning';
const CHARM = 'After it beats wild things, one in eight of them takes its banner, but for the great ones';
const WHOLE = 'Its mana is whole again every morning';

/** The branch every class has. */
export const ROAD: Branch = {
  name: 'The road', icon: 'boot', master: SK.logistics,
  ranks: [
    skill('Long strides', SK.logistics),
    { name: 'Keen eyes', says: 'It sees two tiles further through the fog', sight: 2 },
    skill('A nose for gold', SK.treasure),
    skill('Well travelled', SK.learning, { march: 5, says: 'It learns a quarter more from every fight and chest, and marches 5% further' }),
    cap('Pathfinder', 'pathfinder', 'Woods and rough ground slow it no more than a meadow'),
  ],
};

const known = (name: string, says: string): Rank => ({ name, says });

/** By a class's `spec` (`CLASSES` in data.ts): 1 to 3 the Castle's, 4 to 6 the Saurians', 7 to 9 the Dwarves'. */
export const TREES: Readonly<Record<number, Tree>> = {
  // ------------------------------------------------ the Castle
  1: {
    kinds: [K.Swordsman, K.Pikeman, K.Knight],
    branches: [
      { name: 'Arms', icon: 'swords', master: SK.offence, ranks: [
        known('A knight’s banner', 'Swordsmen, Pikemen and Knights hit an eighth harder'),
        { name: 'Drilled blades', says: 'Swordsmen, Pikemen and Knights hit 6% harder again', dmg: 6 },
        skill('Press them', SK.offence),
        { name: 'Master-at-arms', says: 'Swordsmen, Pikemen and Knights hit 8% harder again', dmg: 8 },
        cap('The charge', 'charge', CHARGE)] },
      { name: 'Command', icon: 'banner', master: SK.leadership, ranks: [
        skill('A name men follow', SK.leadership), skill('Close ranks', SK.defence), skill('The king’s shilling', SK.leadership), skill('Stand fast', SK.defence),
        cap('Household guard', 'household', 'Three Pikemen join it as each week begins, wherever it is')] },
      { name: 'Guard', icon: 'shield', master: SK.defence, ranks: [
        skill('Field surgeons', SK.firstAid), skill('Shield wall', SK.defence), skill('No man left', SK.firstAid), skill('Iron discipline', SK.defence),
        cap('The keep', 'keep', KEEP)] },
    ],
  },
  2: {
    kinds: [K.Archer],
    branches: [
      { name: 'The bow', icon: 'bow', master: SK.offence, ranks: [
        known('The long shot', 'Archers do full harm two hexes further'),
        { name: 'Fletcher’s craft', says: 'Archers hit 10% harder', dmg: 10 },
        { name: 'The eye of a hawk', says: 'Archers do full harm another hex further', reach: 1 },
        { name: 'Split the wand', says: 'Archers hit 12% harder again', dmg: 12 },
        cap('First volley', 'volley', VOLLEY)] },
      { name: 'Skirmish', icon: 'flag', master: SK.defence, ranks: [
        skill('Loose order', SK.defence), skill('Pick them off', SK.offence), skill('Gone to ground', SK.defence), skill('From the flank', SK.offence),
        cap('Light feet', 'pace', PACE)] },
      { name: 'The greenwood', icon: 'herbs', master: SK.learning, ranks: [
        { name: 'Woodcraft', says: 'It sees another tile further, and marches 5% further', sight: 1, march: 5 }, skill('Poacher’s pockets', SK.treasure), skill('Herbs and moss', SK.firstAid), skill('Tales by the fire', SK.learning),
        cap('Friend of beasts', 'charm', CHARM)] },
    ],
  },
  3: {
    kinds: [],
    branches: [
      { name: 'Mercy', icon: 'herbs', master: SK.firstAid, ranks: [
        known('The morning after', 'After a fight won, one in five of the fallen get up again'),
        skill('Clean linen', SK.firstAid),
        { name: 'Steady hands', says: 'Another tenth of its fallen get up after a fight it wins', mend: 10 },
        skill('Nobody given up', SK.firstAid),
        cap('Healing on the field', 'heal', HEAL)] },
      { name: 'Prayer', icon: 'book', master: SK.sorcery, ranks: [
        skill('Matins', SK.sorcery), { name: 'A deep well', says: 'It holds ten more mana', mana: 10 }, skill('Vespers', SK.sorcery), skill('Vigil', SK.sorcery),
        cap('A second voice', 'twice', TWICE)] },
      { name: 'Sanctuary', icon: 'shield', master: SK.defence, ranks: [
        skill('Under this roof', SK.defence), skill('Pilgrims', SK.leadership), skill('Blessed mail', SK.defence), skill('Unshaken', SK.defence),
        cap('Morning light', 'whole', WHOLE)] },
    ],
  },
  // ------------------------------------------------ the Saurians
  4: {
    kinds: [K.Raptor, K.Horn, K.Rex],
    branches: [
      { name: 'The hunt', icon: 'skull', master: SK.offence, ranks: [
        known('First at the kill', 'Raptors, Hornbacks and Tyrants bite an eighth harder'),
        { name: 'Whetted claws', says: 'Raptors, Hornbacks and Tyrants bite 6% harder again', dmg: 6 },
        skill('Run them down', SK.offence),
        { name: 'Blooded', says: 'Raptors, Hornbacks and Tyrants bite 8% harder again', dmg: 8 },
        cap('Blood frenzy', 'rage', RAGE)] },
      { name: 'The herd', icon: 'horn', master: SK.leadership, ranks: [
        skill('Herd-call', SK.leadership), skill('Shoulder to shoulder', SK.defence), skill('The young follow', SK.leadership), skill('Thick of the herd', SK.defence),
        cap('The herd comes', 'household', 'Two Hornbacks join it as each week begins, wherever it is')] },
      { name: 'Bone and tusk', icon: 'chalice', master: SK.defence, ranks: [
        skill('Scarred hide', SK.defence), skill('Lick your wounds', SK.firstAid), skill('Plates of horn', SK.defence), skill('Too stubborn to die', SK.firstAid),
        cap('Wall-breaker', 'siege', SIEGE)] },
    ],
  },
  5: {
    kinds: [K.Raptor, K.Ptero],
    branches: [
      { name: 'Shadows', icon: 'moon', master: SK.logistics, ranks: [
        known('Never still', 'It marches a sixth further, and sees two tiles further'),
        skill('Dry riverbeds', SK.logistics),
        { name: 'Eyes in the dark', says: 'It sees another two tiles further through the fog', sight: 2 },
        skill('No tracks', SK.logistics),
        cap('Gone by morning', 'home', 'It casts The Way Home for nothing, once it knows it')] },
      { name: 'The pack', icon: 'skull', master: SK.offence, ranks: [
        { name: 'Pack-mother', says: 'Raptors and Skywings hit 10% harder', dmg: 10 }, skill('From both sides', SK.offence), { name: 'The scent of blood', says: 'Raptors and Skywings hit 10% harder again', dmg: 10 }, skill('Go for the throat', SK.offence),
        cap('Swift as a shadow', 'pace', PACE)] },
      { name: 'Spoils', icon: 'chest', master: SK.treasure, ranks: [
        skill('Magpie', SK.treasure), skill('Listener', SK.learning), skill('Old hoards', SK.treasure), skill('It pays to know', SK.learning),
        cap('A trail of gold', 'tithe', TITHE)] },
    ],
  },
  6: {
    kinds: [],
    branches: [
      { name: 'Spirits', icon: 'chalice', master: SK.sorcery, ranks: [
        known('Call them back', 'After a fight won, one in five of the fallen get up again'),
        skill('Smoke and song', SK.sorcery),
        { name: 'Not yet', says: 'Another tenth of its fallen get up after a fight it wins', mend: 10 },
        skill('The old names', SK.sorcery),
        cap('Two tongues', 'twice', TWICE)] },
      { name: 'Totems', icon: 'horn', master: SK.defence, ranks: [
        skill('Bone charm', SK.defence), skill('Drums', SK.leadership), skill('Painted hides', SK.defence), skill('Standing stones', SK.firstAid),
        cap('The spirit pool', 'heal', HEAL)] },
      { name: 'The wild', icon: 'herbs', master: SK.learning, ranks: [
        skill('Watcher', SK.learning), { name: 'Bird-speech', says: 'It sees two tiles further through the fog', sight: 2 }, skill('Roots and berries', SK.firstAid), skill('Older than towns', SK.learning),
        cap('Kin of the wild', 'charm', CHARM)] },
    ],
  },
  // ------------------------------------------------ the Dwarves
  7: {
    kinds: [K.Bayonet, K.Trooper, K.Lancer],
    branches: [
      { name: 'Axe and gun', icon: 'swords', master: SK.offence, ranks: [
        known('Clansfolk', 'Axemen, Handgunners and Longrifles hit an eighth harder'),
        { name: 'Good powder', says: 'Axemen, Handgunners and Longrifles hit 6% harder again', dmg: 6 },
        skill('Old grudges', SK.offence),
        { name: 'Best steel', says: 'Axemen, Handgunners and Longrifles hit 8% harder again', dmg: 8 },
        cap('Armour-cleaver', 'pierce', PIERCE)] },
      { name: 'Oaths', icon: 'banner', master: SK.leadership, ranks: [
        skill('Kin and clan', SK.leadership), skill('Sworn brothers', SK.defence), skill('Beer and beds', SK.leadership), skill('Never a step back', SK.defence),
        cap('The clan musters', 'household', 'Three Longrifles join it as each week begins, wherever it is')] },
      { name: 'The hold', icon: 'keep', master: SK.defence, ranks: [
        skill('Stone at your back', SK.defence), skill('Surgeon and saw', SK.firstAid), skill('Good mail', SK.defence), skill('Stubborn', SK.firstAid),
        cap('Lord of the gate', 'keep', KEEP)] },
    ],
  },
  8: {
    kinds: [K.Tank, K.Mortar, K.Jugger],
    branches: [
      { name: 'Engines', icon: 'anvil', master: SK.offence, ranks: [
        known('Hot metal', 'Steam Wagons, Mortars and the Colossus hit an eighth harder'),
        { name: 'Bored true', says: 'Steam Wagons and the Colossus do full harm a hex further', reach: 1 },
        { name: 'More pressure', says: 'Steam Wagons, Mortars and the Colossus hit 8% harder again', dmg: 8 },
        { name: 'Double charge', says: 'Steam Wagons, Mortars and the Colossus hit 8% harder again', dmg: 8 },
        cap('Ranging shots', 'volley', VOLLEY)] },
      { name: 'Siegecraft', icon: 'wall', master: SK.defence, ranks: [
        skill('Gabions', SK.defence), skill('Find the crack', SK.offence), skill('Dug in', SK.defence), skill('Bring it down', SK.offence),
        cap('Sapper-master', 'siege', SIEGE)] },
      { name: 'Works', icon: 'crate', master: SK.treasure, ranks: [
        skill('Nothing wasted', SK.treasure), skill('Good axles', SK.logistics), skill('Salvage', SK.treasure), skill('Steam on the road', SK.logistics),
        cap('Patents', 'tithe', TITHE)] },
    ],
  },
  9: {
    kinds: [],
    branches: [
      { name: 'Runes', icon: 'book', master: SK.sorcery, ranks: [
        known('Deep runes', 'Its mana runs deeper than another hero’s, by ten'),
        skill('Cut twice', SK.sorcery),
        { name: 'The deep vein', says: 'It holds ten more mana', mana: 10 },
        skill('Star-iron', SK.sorcery),
        cap('Rune upon rune', 'twice', TWICE)] },
      { name: 'Wrath', icon: 'anvil', master: SK.offence, ranks: [
        skill('Runes on the blade', SK.offence), skill('Runes on the mail', SK.defence), skill('Runes on the barrel', SK.offence), skill('Runes on the shield', SK.defence),
        cap('Rune of wrath', 'charge', CHARGE)] },
      { name: 'Deep lore', icon: 'scroll', master: SK.learning, ranks: [
        skill('Read the stones', SK.learning), { name: 'A lamp in the deep', says: 'It sees two tiles further through the fog', sight: 2 }, skill('Old maps', SK.learning), skill('What the stones hide', SK.treasure),
        cap('Never dry', 'whole', WHOLE)] },
    ],
  },
};

/** How many ranks a branch has before it goes on by its master skill alone. */
export const RANKS = 5;
export const treeOf = (spec: number): Tree => TREES[spec] ?? TREES[1]!;
export const branchOf = (spec: number, b: number): Branch => (b === 3 ? ROAD : treeOf(spec).branches[b]!);
/** The next rank of a branch, for a hero that has `had` of it: one of the five, or past them its master skill once more. */
export function rankAt(spec: number, b: number, had: number): Rank {
  const B = branchOf(spec, b);
  return B.ranks[had] ?? { name: `${B.name}, mastered`, says: SAYS[B.master]!, skills: [[B.master, 1]] };
}

export interface Totals { skills: number[]; dmg: number; reach: number; mend: number; sight: number; march: number; mana: number; caps: Cap[] }
const kept = new Map<string, Totals>();
/** Everything so many ranks of each branch come to. (Worked out once for each shape of hero there is.) */
export function gains(spec: number, ranks: readonly number[]): Totals {
  const key = `${spec}:${ranks.join()}`, was = kept.get(key);
  if (was) return was;
  const t: Totals = { skills: [0, 0, 0, 0, 0, 0, 0, 0], dmg: 0, reach: 0, mend: 0, sight: 0, march: 0, mana: 0, caps: [] };
  for (let b = 0; b < 4; b++) for (let i = 0; i < (ranks[b] ?? 0); i++) {
    const r = rankAt(spec, b, i);
    for (const [sk, n] of r.skills ?? []) t.skills[sk]! += n;
    t.dmg += r.dmg ?? 0; t.reach += r.reach ?? 0; t.mend += r.mend ?? 0; t.sight += r.sight ?? 0; t.march += r.march ?? 0; t.mana += r.mana ?? 0;
    if (r.cap) t.caps.push(r.cap);
  }
  kept.set(key, t);
  return t;
}
