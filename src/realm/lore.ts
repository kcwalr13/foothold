// What a whole realm can learn (M8, gate 3): four branches of six studies that every people has, and five that only
// yours can. An Academy lets the realm study one thing at a time, and lore pays for it: the Academies' own, a little
// every morning, and what heroes find in old graves, lairs and the places that held the ways. A game is long enough
// for a little more than half of it.
//
// What a study gives is data (`Study`), and `loreOf` adds up what a side has. Whoever needs it reads that: a hero and
// a town carry a copy of their side's list (`Hero.lore`, `Town.lore`: `relearn` in state.ts keeps them), so that what
// asks only about a hero or a town need not know the realm.
import { K, type Faction, type Kind } from '../kinds';

export interface Study {
  name: string;
  says: string;
  icon: string;
  /** On the field: percent less harm to its army, percent harder blows, levels of a Smithy. */
  ward?: number;
  hit?: number;
  arms?: number;
  /** Percent of the fallen that get up after a fight it wins. */
  mend?: number;
  /** Storming a town: percent less harm from towers, and blows fewer that a wall and a gate stand. */
  towers?: number;
  breach?: number;
  /** In a town of its own: blows more that a wall and a gate stand, and percent harder that towers hit. */
  stone?: number;
  archers?: number;
  /** At equal pace its stacks have their turn first. */
  eager?: boolean;
  /** Kinds of its people that hit harder, shoot further, go further. */
  kinds?: readonly Kind[];
  dmg?: number;
  reach?: number;
  pace?: number;
  /** Gold a morning from every town; percent more from a gold mine; iron a morning; the treasury's own growth. */
  tax?: number;
  mines?: number;
  iron?: number;
  bank?: boolean;
  /** A step on a road costs a fifth less; a Market asks half its price less; every first dwelling raises more. */
  roads?: boolean;
  trade?: boolean;
  /** Percent more creatures a week from the dwellings named (by slot), in a town of the people named or of any. */
  growth?: { slots: readonly number[]; more?: number; plus?: number; people?: Faction };
  /** Magic: mana held, mana back at night, mana less for every spell, spells more, levels a spell is cast above its caster's. */
  mana?: number;
  night?: number;
  thrift?: number;
  spells?: number;
  words?: number;
  /** A hero in a town of its side steps to another. */
  between?: boolean;
  /** The road: tiles further a hero sees and a lookout, percent more march, woods and rough ground half as slow. */
  sight?: number;
  lookout?: number;
  march?: number;
  tracks?: boolean;
  /** At dusk the map of the region every hero stands in is drawn. */
  maps?: boolean;
  /** Percent more from chests and dens, and a beaten hero home sooner. */
  spoils?: number;
  home?: boolean;
  /** Volunteers to every hero, every week. */
  volunteers?: number;
}

export interface Shelf { name: string; icon: string; says: string; studies: readonly Study[] }

/** What a study costs, in lore, by its place on its shelf. */
export const LORE_COST: readonly number[] = [30, 50, 80, 115, 155, 200];
const OWN_COST: readonly number[] = [40, 70, 110, 160, 210];

export const SHELVES: readonly Shelf[] = [
  { name: 'War', icon: 'swords', says: 'Armies', studies: [
    { name: 'Drill', icon: 'shield', ward: 4, says: 'Every army of yours is hurt 4% less' },
    { name: 'Bone-setters', icon: 'herbs', mend: 8, says: 'After every fight you win, one in twelve of the fallen gets up' },
    { name: 'Sappers', icon: 'wall', towers: 25, breach: 1, says: 'A wall or a gate you storm falls to a blow less, and towers do you a quarter less harm' },
    { name: 'Good steel', icon: 'swords', hit: 5, says: 'Every army of yours hits 5% harder' },
    { name: 'The first move', icon: 'hourglass', eager: true, says: 'Of two stacks as quick as each other, yours has its turn first' },
    { name: 'Masters of arms', icon: 'anvil', arms: 1, says: 'Your armies fight as if your best smithy were a level higher' },
  ] },
  { name: 'Realm', icon: 'keep', says: 'Towns and gold', studies: [
    { name: 'Tax rolls', icon: 'mint', tax: 100, says: 'Every town of yours pays 100 gold more every morning' },
    { name: 'Good roads', icon: 'boot', roads: true, says: 'A road takes your heroes a quarter further for the same march' },
    { name: 'Guild charters', icon: 'scales', trade: true, says: 'A market asks one and a half times what a thing is worth, where it asked twice' },
    { name: 'Deep shafts', icon: 'gold', mines: 50, says: 'Every gold mine of yours pays half as much again' },
    { name: 'Granaries', icon: 'crate', growth: { slots: [0, 1, 2], more: 25 }, says: 'The first three dwellings of every town raise a quarter more each week' },
    { name: 'The realm’s bank', icon: 'chest', bank: true, says: 'Every morning your treasury grows by a fortieth, 600 gold at the most' },
  ] },
  { name: 'Magic', icon: 'book', says: 'Mana and spells', studies: [
    { name: 'Deeper wells', icon: 'drop', mana: 6, says: 'Every hero of yours holds six more mana' },
    { name: 'Night vigils', icon: 'moon', night: 4, says: 'Four more mana come back to every hero each night' },
    { name: 'Long memory', icon: 'scroll', spells: 2, says: 'A hero can know two more spells' },
    { name: 'Quiet hands', icon: 'chalice', thrift: 1, says: 'Every spell costs one mana less' },
    { name: 'Words of power', icon: 'book', words: 2, says: 'Every spell of battle is as strong as if its caster were two levels higher' },
    { name: 'The way between', icon: 'portal', between: true, says: 'A hero in a town of yours can step to another town of yours, for four mana' },
  ] },
  { name: 'Wayfaring', icon: 'map', says: 'The country', studies: [
    { name: 'Scouts', icon: 'eye', sight: 2, lookout: 4, says: 'Your heroes see two tiles further, and your lookouts four' },
    { name: 'Waymarks', icon: 'back', tracks: true, says: 'Woods and rough ground slow your heroes half as much' },
    { name: 'Map-makers', icon: 'map', maps: true, says: 'At dusk the map of the country round every hero of yours is drawn' },
    { name: 'Forced march', icon: 'boot', march: 10, says: 'Every hero of yours marches 10% further' },
    { name: 'Grave-lore', icon: 'skull', spoils: 40, says: 'Chests, dens and lairs give you 40% more' },
    { name: 'Safe conduct', icon: 'heart', home: true, says: 'A beaten hero is home the next morning, with a fifth of its army' },
  ] },
];

/** What only one people can learn. */
export const OWN: Readonly<Partial<Record<Faction, Shelf>>> = {
  knight: { name: 'Chivalry', icon: 'crown', says: 'The Castle’s own', studies: [
    { name: 'Heraldry', icon: 'banner', volunteers: 3, says: 'Three Swordsmen join every hero of yours each week' },
    { name: 'Stonework', icon: 'wall', stone: 1, archers: 25, says: 'Your own walls and gates stand a blow more, and your towers hit a quarter harder' },
    { name: 'Tourneys', icon: 'lance', kinds: [K.Knight], dmg: 12, says: 'Knights and Paladins hit 12% harder' },
    { name: 'Rank and file', icon: 'chevron', kinds: [K.Swordsman, K.Pikeman], pace: 1, says: 'Swordsmen, Pikemen and their betters go a hex further' },
    { name: 'The dragon oath', icon: 'horn', growth: { slots: [5], plus: 1, people: 'knight' }, says: 'Every Dragon’s Lair raises one more each week' },
  ] },
  dino: { name: 'The brood', icon: 'sun', says: 'The Saurians’ own', studies: [
    { name: 'Hatcheries', icon: 'sun', growth: { slots: [0], more: 50, people: 'dino' }, says: 'Every Raptor Run raises half as many again' },
    { name: 'Pack hunting', icon: 'skull', kinds: [K.Raptor, K.Ptero], dmg: 12, says: 'Raptors, Skywings and their betters bite 12% harder' },
    { name: 'Thick hides', icon: 'shield', ward: 5, says: 'Every army of yours is hurt 5% less' },
    { name: 'Venom-lore', icon: 'drop', kinds: [K.Spitter], reach: 1, dmg: 10, says: 'Spitters and Venomspitters hit 10% harder, and do full harm a hex further' },
    { name: 'The old blood', icon: 'crown', growth: { slots: [5], plus: 1, people: 'dino' }, says: 'Every Tyrant’s Den raises one more each week' },
  ] },
  green: { name: 'Steam and stone', icon: 'cog', says: 'The Dwarves’ own', studies: [
    { name: 'Deep mining', icon: 'iron', iron: 2, says: 'Two more iron every morning' },
    { name: 'Rifling', icon: 'bow', kinds: [K.Trooper, K.Lancer], reach: 1, says: 'Handgunners, Longrifles and their betters do full harm a hex further' },
    { name: 'Runes of warding', icon: 'shield', ward: 5, says: 'Every army of yours is hurt 5% less' },
    { name: 'High pressure', icon: 'cog', kinds: [K.Tank, K.Mortar, K.Jugger], dmg: 12, says: 'Every engine of yours hits 12% harder' },
    { name: 'The great forge', icon: 'anvil', growth: { slots: [5], plus: 1, people: 'green' }, says: 'Every Colossus Forge raises one more each week' },
  ] },
};

/** Studies to a shelf that everybody has. A study's number is its shelf times this and its place; a people's own begin after. */
const SIX = 6;
const FIRST: Readonly<Partial<Record<Faction, number>>> = { knight: 24, dino: 29, green: 34 };
/** The shelves a people can read: the four, and its own. */
export const shelvesOf = (f: Faction): readonly Shelf[] => [...SHELVES, OWN[f] ?? OWN.knight!];
/** A study's number, by the people, the shelf (4 is its own) and the place on it. */
export const studyId = (f: Faction, shelf: number, i: number): number => (shelf < 4 ? shelf * SIX + i : (FIRST[f] ?? 24) + i);
/** Where a study stands: its shelf (4 for a people's own), its place, and whose own it is. */
export function studyAt(id: number): { shelf: number; i: number; people?: Faction } | undefined {
  if (!Number.isInteger(id) || id < 0 || id >= 39) return undefined;
  if (id < 24) return { shelf: Math.floor(id / SIX), i: id % SIX };
  const f = (['green', 'dino', 'knight'] as const).find((q) => id >= FIRST[q]!)!;
  return { shelf: 4, i: id - FIRST[f]!, people: f };
}
export function studyOf(id: number): Study | undefined {
  const at = studyAt(id);
  return at && (at.shelf < 4 ? SHELVES[at.shelf]! : OWN[at.people!]!).studies[at.i];
}
export const studyCost = (id: number): number => { const at = studyAt(id); return at ? (at.shelf < 4 ? LORE_COST : OWN_COST)[at.i]! : 0; };

/** Why a realm of this people that knows so much can't study something, or '' if it can: each study wants the one before it. */
export function studyBlock(f: Faction, known: readonly number[], id: number): string {
  const at = studyAt(id);
  if (!at || (at.people !== undefined && at.people !== f)) return 'Nobody here can teach that';
  if (known.includes(id)) return 'Known already';
  if (at.i > 0 && !known.includes(id - 1)) return `After ${studyOf(id - 1)!.name}`;
  return '';
}

export interface Lore {
  ward: number; hit: number; arms: number; mend: number; towers: number; breach: number; stone: number; archers: number; eager: boolean;
  dmg: Record<number, number>; reach: Record<number, number>; pace: Record<number, number>;
  tax: number; mines: number; iron: number; bank: boolean; roads: boolean; trade: boolean;
  growth: { slots: readonly number[]; more: number; plus: number; people?: Faction }[];
  mana: number; night: number; thrift: number; spells: number; words: number; between: boolean;
  sight: number; lookout: number; march: number; tracks: boolean; maps: boolean; spoils: number; home: boolean; volunteers: number;
}
const blank = (): Lore => ({
  ward: 0, hit: 0, arms: 0, mend: 0, towers: 0, breach: 0, stone: 0, archers: 0, eager: false, dmg: {}, reach: {}, pace: {},
  tax: 0, mines: 0, iron: 0, bank: false, roads: false, trade: false, growth: [],
  mana: 0, night: 0, thrift: 0, spells: 0, words: 0, between: false, sight: 0, lookout: 0, march: 0, tracks: false, maps: false, spoils: 0, home: false, volunteers: 0,
});
const NOTHING = blank();
const kept = new Map<string, Lore>();
/** Everything a list of studies comes to. (Worked out once for each list there is.) */
export function loreOf(known: readonly number[] | undefined): Lore {
  if (!known || known.length === 0) return NOTHING;
  const key = known.join(), was = kept.get(key);
  if (was) return was;
  const t = blank();
  for (const id of known) {
    const s = studyOf(id);
    if (!s) continue;
    for (const k of ['ward', 'hit', 'arms', 'mend', 'towers', 'breach', 'stone', 'archers', 'tax', 'mines', 'iron', 'mana', 'night', 'thrift', 'spells', 'words', 'sight', 'lookout', 'march', 'spoils', 'volunteers'] as const) t[k] += s[k] ?? 0;
    for (const k of ['eager', 'bank', 'roads', 'trade', 'between', 'tracks', 'maps', 'home'] as const) t[k] ||= s[k] === true;
    if (s.growth) t.growth.push({ slots: s.growth.slots, more: s.growth.more ?? 0, plus: s.growth.plus ?? 0, ...(s.growth.people ? { people: s.growth.people } : {}) });
    for (const kind of s.kinds ?? []) for (const k of ['dmg', 'reach', 'pace'] as const) if (s[k]) t[k][kind] = (t[k][kind] ?? 0) + s[k]!;
  }
  if (kept.size > 500) kept.clear();
  kept.set(key, t);
  return t;
}
