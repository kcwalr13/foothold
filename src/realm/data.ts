// The Realm's numbers: every balance figure of the slow game lives here, as src/sim/data.ts holds the battlefield's.
import { K, betterOf, worth, type Faction, type Kind } from '../kinds';
import { SK } from './skills';
import { HEX_SPELLS } from '../hex/data';
import { GR, RES, ST, type Purse, type Res, type Stack } from './types';

export const REALM = {
  /** A day is played out in this many ticks: heroes with more movement take more steps in the same day. */
  dayTicks: 120,
  /** Movement a hero has each day: ten tiles of open ground, twenty of road. */
  mp: 1500,
  /** What a week is. Creatures grow on the first morning of each. */
  week: 7,
  /**
   * How far a hero, a town, a flagged mine and a flagged lookout see, in tiles. Nearly twice what they were
   * (5, 7, 3 and 11) until Dec 21: Kyle, "Map vision should be much larger."
   */
  heroSight: 9,
  townSight: 12,
  mineSight: 5,
  lookoutSight: 18,
  startGold: 1500,
  startCrystal: 0,
  /** Timber and iron (M8, gate 2): enough for a town's first four buildings, and its first arms. */
  startTimber: 20,
  startIron: 10,
  /** What a flagged mine pays each morning. */
  goldMine: 150,
  crystalMine: 1,
  sawmill: 2,
  ironMine: 1,
  /**
   * A country made before there were sawmills has none (a kept realm carries its country with it): there a
   * side's first town brings in this much timber and iron every morning, so that the game can be played on.
   */
  oldTimber: 2,
  oldIron: 1,
  /** A chest by tier: gold, or experience. */
  chestGold: [400, 800, 1500] as readonly number[],
  chestXp: [300, 600, 1200] as readonly number[],
  /** A den cleared, by tier: gold and crystal. */
  denGold: [300, 600, 1200] as readonly number[],
  denCrystal: [0, 2, 4] as readonly number[],
  /** A town that is nobody's (M8) begins with this many weeks' growth of its first three creatures in it, and they grow as wild things do. */
  holdWeeks: 2,
  /** Bands (M8): the first morning a lair may send one out, and how long after one is broken or settles before the next. */
  bandFirst: 15,
  bandEvery: 10,
  /** How many days after a band has marked a mine it takes it: the days a ruler has to see it coming and answer. */
  bandWaits: 3,
  /** A mine is watched while a hero of its side stands this near it at dusk. */
  bandWatch: 2,
  /** What breaking a band at the crossroads pays, and clearing a lair out, by tier. */
  campGold: [100, 200, 400] as readonly number[],
  lairGold: [300, 700, 1400] as readonly number[],
  lairCrystal: [0, 1, 3] as readonly number[],
  /**
   * Wild things grow by this many percent every week (and by one at least, a stack), for the first six weeks;
   * after that by `guardSlow` over the number of the week that is beginning, and never by less than three: less
   * every week. (At twelve in the hundred for ever they double every six weeks, and by the twentieth week of a
   * long game, at nearly nine times what they were, nothing a town can raise would get past them; this way they
   * are four times what they were by then.)
   */
  guardGrowth: 12,
  guardSlow: 84,
  /** What a wild thing is worth apiece from which it is one of the great ones, whose numbers grow no faster than their share. */
  guardGreat: 400,
  /**
   * Experience to go from level n to n + 1 is this times n as far as the eighth level, and grows faster after
   * (`xpFor`); a hero's top level, which is out of a game's reach (it was 12 until Dec 21: Kyle, "they should be able to
   * keep leveling up").
   */
  levelXp: 500,
  levelMax: 40,
  /** A beaten hero is back at its town this many days later. */
  heroBack: 2,
  heroMax: 5,
  /** What the second and third hero cost. */
  heroPrice: [0, 1200, 2400, 4000, 6000] as readonly number[],
  /** How many artifacts a hero can carry. */
  carry: 4,
  /** Mana: what a hero of level 1 can hold, how much more a level, and what comes back every night. */
  mana: 15,
  manaLvl: 3,
  manaNight: 4,
  /** What a pick of Sorcery is worth: mana, and levels its battle spells are cast above its own. */
  sorceryMana: 4,
  sorceryLvl: 2,
  /** How many spells a hero can know. */
  spells: 8,
  /** Logistics: percent more movement a pick. */
  logistics: 10,
  /**
   * The town tree (M8, gate 2, build 2). A Storehouse's timber and iron each morning; how near a Chapel a
   * fight must be won for some of the fallen to get up, and how many in a hundred; the level a hero hired at
   * a Training Ground begins at; percent more of its first three creatures a Muster Field's town grows;
   * percent more gold a Mint's hall pays; percent less an order's or a guild's creature costs in its town
   * (how much harder it hits is in src/realm/fight.ts); and a citadel's watch: so many in a
   * hundred of a week's growth of the town's first three creatures join its garrison as a week begins,
   * free, while it holds fewer of them than so many weeks' growth.
   */
  storeTimber: 1,
  storeIron: 1,
  chapelReach: 8,
  chapelMend: 10,
  drillLevel: 3,
  musterGrowth: 50,
  mintGold: 20,
  guildOff: 15,
  watchShare: 50,
  watchWeeks: 3,
  /** What a hero's capstones are worth (`trees.ts`): gold every morning, and one in so many of the wild things it beat. */
  tithe: 250,
  /**
   * Research (M8, gate 3; `lore.ts`): what an Academy makes every morning, what lies with an artifact in an old grave by
   * its tier, what the places that hold a way and the lairs give, and the bank's share (one in so many) and its most.
   */
  academyLore: 10,
  graveLore: [10, 20, 40] as readonly number[],
  denLore: [5, 10, 20] as readonly number[],
  lairLore: [15, 30, 45] as readonly number[],
  bankShare: 40,
  bankMost: 600,
  betweenMana: 4,
  charmed: 8,
} as const;

/**
 * Experience to go from a level to the next. (Until Dec 24 it was 500 times the level throughout, and in a long game a
 * hero was at level 18 by day 60 and 40 by day 120, with every rank of its tree: a tree is a choice only while there is not
 * enough for all of it. Now it is about level 14 on day 60, 18 on day 90 and 20 or so at the end of a long one.)
 */
export const xpFor = (lvl: number): number => (lvl <= 8 ? REALM.levelXp * lvl : Math.trunc((lvl * lvl * lvl * 125) / 16));

/** How many percent wild things grow by as a week begins (the second week is the first they grow in). */
export const guardGrowthAt = (week: number): number => Math.min(REALM.guardGrowth, Math.max(3, Math.trunc(REALM.guardSlow / week)));

/**
 * A week's growth of the wild things at a place, as the week begins. A share of what is there, and one at the
 * least: except that the great ones (worth `REALM.guardGreat` or more apiece: Trolls, Wyverns, Golems, Giants,
 * a Lich, an Old Dragon) come only as fast as the share says. What is left of a share when the whole ones
 * have been counted is kept with the stack (`Stack.rest`, in hundredths of one) and counts toward the next
 * week's, so a single Old Dragon is two in the eleventh week and not in the second, and two of them are not
 * five by the seventh. (A first rule reckoned the odd one from the week's number and kept nothing: with few
 * of a kind, which is what the great ones are, it ran well ahead of the share.)
 */
export function growGuards(guards: Stack[], week: number): void {
  const rate = guardGrowthAt(week);
  for (const st of guards) {
    if (worth(st.kind) < REALM.guardGreat) {
      st.n += Math.max(1, Math.trunc((st.n * rate) / 100));
      continue;
    }
    const due = st.n * rate + (st.rest ?? 0);
    st.n += Math.trunc(due / 100);
    st.rest = due % 100;
  }
}

/**
 * What a step onto each kind of ground costs; 0 where nothing walks. A step corner to corner costs 41% more.
 * A road, and a bridge, is twice as fast as a meadow (it was half as fast again until Dec 21: Kyle, of a big
 * country, "it takes a very long time to cross"): ten tiles of meadow in a day, or twenty of road.
 */
export const STEP: readonly number[] = [150, 75, 225, 200, 0, 0, 75];
export const DIAG = (c: number): number => Math.trunc((c * 141) / 100);
export const passable = (g: number): boolean => g !== GR.Mountain && g !== GR.Water;

/**
 * What something costs, or what a side has: gold, timber, iron and crystal (`RES` is the order they are
 * always said in). Early buildings want timber, arms and engines want iron, the top of a town wants crystal.
 */
export { RES, type Purse, type Res };

/** The first thing a side has not enough of to pay this, or '' when it can. */
export function short(side: Purse, cost: Purse): Res | '' {
  for (const r of RES) if (side[r] < cost[r]) return r;
  return '';
}
export function pay(side: Purse, cost: Purse): void {
  for (const r of RES) side[r] -= cost[r];
}
/** A cost in words: "400 gold, 3 timber". */
export const costWords = (c: Purse): string => RES.filter((r) => c[r] > 0).map((r) => `${c[r]} ${r}`).join(', ') || 'nothing';

/** A building in a town's list. */
export interface TownBuilding {
  key: string;
  name: string;
  /** One line for the list. */
  says: string;
  /** Gold and crystal for each level, first level first. Its length is how many levels there are. */
  gold: readonly number[];
  crystal: readonly number[];
  /** Timber and iron for each level (M8, gate 2). */
  timber: readonly number[];
  iron: readonly number[];
  /** What must stand first, for any level of it: [building index, level]. */
  needs: readonly (readonly [number, number])[];
  /** What else must stand first for each level in turn (M8, gate 2: a town is a tree): the first level's first. */
  needsAt?: readonly (readonly (readonly [number, number])[])[];
  /** The place this one shuts out, and is shut out by: a town takes one of the two and can never have the other. */
  or?: number;
  /** A name for each level, where the levels have names of their own (a palisade, walls, a citadel). */
  levels?: readonly string[];
  /** A line for each level, where one will not do for all. */
  sayings?: readonly string[];
  /** The level that only one town of a ruler's may be built up to. */
  only?: number;
  /** The creature it is the dwelling of (an index into the people's creatures), or -1. */
  dwelling: number;
}

/**
 * The better form of a creature (M8, gate 2): what the second level of its dwelling raises in its place. A third
 * more gold, and a crystal more where it asked for three; as many a week, and as much iron.
 */
export function bettered(c: Creature): Creature {
  const kind = betterOf(c.kind);
  return kind === undefined ? c : { ...c, kind, gold: Math.trunc((c.gold * 4 + 2) / 3), crystal: c.crystal + (c.crystal >= 3 ? 1 : 0) };
}
/**
 * What the second level of each of the six dwellings asks, the least creature's first: the same for every people.
 * The first three want a town that has grown (the hall's second level), the next two arms (the Smithy's second), and
 * the greatest creature of all a circle of magic beyond the first.
 */
const SECOND: readonly { gold: number; timber: number; iron: number; crystal: number; needs: readonly (readonly [number, number])[] }[] = [
  { gold: 1200, timber: 10, iron: 0, crystal: 0, needs: [[0, 2]] },
  { gold: 1500, timber: 10, iron: 0, crystal: 0, needs: [[0, 2]] },
  { gold: 2000, timber: 5, iron: 5, crystal: 0, needs: [[0, 2]] },
  { gold: 3500, timber: 10, iron: 8, crystal: 0, needs: [[9, 2]] },
  { gold: 3500, timber: 10, iron: 10, crystal: 2, needs: [[9, 2]] },
  { gold: 8000, timber: 15, iron: 15, crystal: 15, needs: [[10, 2]] },
];
/** Gives a people's six dwellings their second level: its name, and a line on who comes out of it then. */
function second(P: People, up: readonly (readonly [string, string])[]): People {
  return {
    ...P,
    buildings: P.buildings.map((B) => {
      const q = SECOND[B.dwelling], n = up[B.dwelling];
      if (B.dwelling < 0 || !q || !n) return B;
      return { ...B, gold: [...B.gold, q.gold], timber: [...B.timber, q.timber], iron: [...B.iron, q.iron], crystal: [...B.crystal, q.crystal], levels: [B.name, n[0]], sayings: [B.says, n[1]], needsAt: [[], q.needs] };
    }),
  };
}

/** Everything that must stand before the next level of a building (it has `level` already) can be built. */
export const needsOf = (B: TownBuilding, level: number): readonly (readonly [number, number])[] => [...B.needs, ...(B.needsAt?.[level] ?? [])];
/** What a building is called at a level (1 is its first): the level's own name, or the building's. */
export const levelName = (B: TownBuilding, level: number): string => B.levels?.[Math.max(0, level - 1)] ?? B.name;
/** What is said of it at a level. */
export const levelSays = (B: TownBuilding, level: number): string => B.sayings?.[Math.max(0, level - 1)] ?? B.says;

/** A creature a people can recruit. */
export interface Creature {
  kind: Kind;
  gold: number;
  crystal: number;
  /** Iron apiece (M8, gate 2): engines are made of it. */
  iron?: number;
  /** How many grow each week once its dwelling stands. */
  growth: number;
}

export interface People {
  key: Faction;
  name: string;
  /** One line for whoever is choosing a people. */
  says: string;
  /** What its town is called, yours and the rival's, and its hero kind on a battlefield. */
  towns: readonly [string, string];
  hero: Kind;
  creatures: readonly Creature[];
  buildings: readonly TownBuilding[];
  /** Which buildings a new town has, and at what level. */
  start: readonly (readonly [number, number])[];
  /** A new hero's army. */
  retinue: readonly Stack[];
}

/** Indexes into the humans' building list, by name, for the rules that read particular ones. */
export const TB = {
  hall: 0, barracks: 1, range: 2, pikeyard: 3, stable: 4, workshop: 5, lair: 6, walls: 7, tavern: 8, smithy: 9, tower: 10, market: 11,
  // The town tree (M8, gate 2, build 2): a storehouse, and three places where a town takes one building of two.
  store: 12, chapel: 13, drill: 14, muster: 15, mint: 16, order: 17, guild: 18,
  // Where the realm studies (M8, gate 3).
  academy: 19,
} as const;
/** The three choices a town makes once: a pair of places, of which it can only ever have one. */
export const EITHER: readonly (readonly [number, number])[] = [[TB.chapel, TB.drill], [TB.muster, TB.mint], [TB.order, TB.guild]];
/** The creature an order's knights and a guild's bows are, by its place in a people's list: the fourth, and the second. */
export const HONES: Readonly<Record<number, number>> = { [TB.order]: 3, [TB.guild]: 1 };

/**
 * The Market (M8, gate 2): what one of each thing is worth there, in gold. Whatever is taken costs twice its
 * worth in what is given: that is the Market's loss, and why a sawmill of your own is better than gold.
 */
export const MARKET = { worth: { gold: 1, timber: 80, iron: 160, crystal: 240 } as Readonly<Record<Res, number>>, loss: 2 } as const;
/**
 * A lot at the Market: how many of `give` buy how many of `take`, in the smallest whole numbers. 160 gold for
 * one timber; one timber for 40 gold; four timber for one iron; one iron for one timber.
 */
export function marketLot(give: Res, take: Res, charters = false): readonly [number, number] {
  // (With its guilds chartered a realm is asked half as much again as a thing is worth, and not twice.)
  const g = MARKET.worth[give], t = MARKET.worth[take] * (charters ? 1.5 : MARKET.loss);
  return t >= g ? [Math.ceil(t / g), 1] : [1, Math.floor(g / t)];
}

/** Gold a town's hall pays each morning, by its level. */
export const HALL_PAY: readonly number[] = [0, 300, 600, 900, 1300];

const CASTLE_UP: readonly (readonly [string, string])[] = [
  ['Drill Yard', 'Men-at-arms: they strike back at everyone, however many come'],
  ['Bowyer', 'Longbowmen: full harm at any distance'],
  ['Halberd Hall', 'Halberdiers: braced as Pikemen are, and a blow takes two'],
  ['Tilt Yard', 'Paladins: Knights whose wounds close, and some of whose fallen get up'],
  ['Siege Works', 'Trebuchets: their stones hurt all about where they land as hard as whoever they were thrown at'],
  ['Dragon Spire', 'An Elder Dragon: nobody it burns dares strike back'],
];

const CASTLE: People = second({
  key: 'knight',
  name: 'the Castle',
  says: 'Steel in ranks: a line of Swordsmen, bows behind it, riders on the wing',
  towns: ['Aldermere', 'Thornwall'],
  hero: K.Champion,
  creatures: [
    { kind: K.Swordsman, gold: 70, crystal: 0, growth: 8 },
    { kind: K.Archer, gold: 80, crystal: 0, growth: 6 },
    { kind: K.Pikeman, gold: 110, crystal: 0, growth: 5 },
    { kind: K.Knight, gold: 320, crystal: 0, growth: 3 },
    { kind: K.Catapult, gold: 380, crystal: 0, iron: 1, growth: 2 },
    { kind: K.Dragon, gold: 1100, crystal: 3, growth: 1 },
  ],
  buildings: [
    { key: 'hall', name: 'Town Hall', says: 'More gold every morning', gold: [0, 2000, 4500, 8000], crystal: [0, 0, 4, 25], timber: [0, 10, 15, 20], iron: [0, 0, 5, 10], needs: [], needsAt: [[], [[TB.tavern, 1]], [[TB.market, 1]], [[TB.walls, 3]]], only: 4, dwelling: -1 },
    { key: 'barracks', name: 'Barracks', says: 'Swordsmen: sturdy, and they hold a line', gold: [400], crystal: [0], timber: [5], iron: [0], needs: [], dwelling: 0 },
    { key: 'range', name: 'Archery Range', says: 'Archers: long reach, and an answer for whoever shoots at them', gold: [700], crystal: [0], timber: [5], iron: [0], needs: [], dwelling: 1 },
    { key: 'pikeyard', name: 'Pike Yard', says: 'Pikemen: they strike first at whoever comes up to them, and riders twice as hard', gold: [1100], crystal: [0], timber: [5], iron: [2], needs: [[TB.barracks, 1]], dwelling: 2 },
    { key: 'stable', name: 'Stable', says: 'Knights: armoured, fast, and the further they ride the harder they hit', gold: [2200], crystal: [0], timber: [5], iron: [5], needs: [[TB.smithy, 1]], dwelling: 3 },
    { key: 'workshop', name: 'Workshop', says: 'Catapults: their stones burst among a crowd, and break walls', gold: [2000], crystal: [0], timber: [10], iron: [6], needs: [[TB.smithy, 1]], dwelling: 4 },
    { key: 'lair', name: "Dragon's Lair", says: 'Dragons: they fly, and burn whoever they strike and whoever stands behind', gold: [5000], crystal: [8], timber: [10], iron: [8], needs: [[TB.stable, 1], [TB.hall, 3]], dwelling: 5 },
    { key: 'walls', name: 'Walls', says: 'A wall and a gate before whoever defends the town, and a tower a level; then a ditch; a citadel keeps a watch of its own', gold: [1000, 2200, 4000], crystal: [0, 0, 12], timber: [10, 5, 15], iron: [0, 6, 12], levels: ['Palisade', 'Walls', 'Citadel'], needs: [], dwelling: -1 },
    { key: 'tavern', name: 'Tavern', says: 'A second and a third hero can be hired here', gold: [600], crystal: [0], timber: [5], iron: [0], needs: [], dwelling: -1 },
    { key: 'smithy', name: 'Smithy', says: 'Blades and mail: every soldier hits harder and takes less, a level', gold: [1000, 2000, 3500], crystal: [0, 0, 3], timber: [5, 0, 0], iron: [3, 5, 8], needs: [], dwelling: -1 },
    // (New buildings go at the end: a town kept by an older build has no level for them, which is none.)
    { key: 'tower', name: "Mages' Tower", says: 'Heroes in town learn its spells, a circle a level, and wake with their mana whole', gold: [800, 2500, 4500], crystal: [1, 4, 10], timber: [5, 5, 5], iron: [0, 0, 0], needs: [], needsAt: [[], [], [[TB.hall, 3]]], dwelling: -1 },
    { key: 'market', name: 'Market', says: 'Trade what you have for what you lack, at a loss', gold: [1000], crystal: [0], timber: [0], iron: [0], needs: [[TB.hall, 2]], dwelling: -1 },
    // The town tree (M8, gate 2, build 2). The last six are three pairs: a town takes one of each pair.
    { key: 'store', name: 'Storehouse', says: 'One timber and one iron every morning', gold: [1500], crystal: [0], timber: [15], iron: [0], needs: [[TB.market, 1]], dwelling: -1 },
    { key: 'chapel', name: 'Chapel', says: 'After a fight won within eight tiles of this town, a tenth of your fallen get up', gold: [2000], crystal: [6], timber: [10], iron: [0], needs: [[TB.tavern, 1]], or: TB.drill, dwelling: -1 },
    { key: 'drill', name: 'Training Ground', says: 'Heroes hired here begin at level 3', gold: [2000], crystal: [6], timber: [10], iron: [0], needs: [[TB.tavern, 1]], or: TB.chapel, dwelling: -1 },
    { key: 'muster', name: 'Muster Field', says: 'Swordsmen, Archers and Pikemen grow by half again here', gold: [3000], crystal: [8], timber: [15], iron: [0], needs: [[TB.hall, 2]], or: TB.mint, dwelling: -1 },
    { key: 'mint', name: 'Royal Mint', says: "This town's hall pays a fifth more gold", gold: [3000], crystal: [8], timber: [5], iron: [10], needs: [[TB.hall, 2]], or: TB.muster, dwelling: -1 },
    { key: 'order', name: 'Order of the Lance', says: 'Knights cost 15% less here, and every Knight of yours hits 15% harder', gold: [3500], crystal: [10], timber: [10], iron: [8], needs: [[TB.stable, 1]], or: TB.guild, dwelling: -1 },
    { key: 'guild', name: 'Guild of Archers', says: 'Archers cost 15% less here, and every Archer of yours hits 15% harder', gold: [3500], crystal: [10], timber: [10], iron: [8], needs: [[TB.stable, 1]], or: TB.order, dwelling: -1 },
    { key: 'academy', name: 'Academy', says: 'Ten lore every morning, and the realm studies one thing at a time', gold: [2400], crystal: [4], timber: [10], iron: [3], needs: [[TB.tower, 1]], dwelling: -1 },
  ],
  start: [[TB.hall, 1], [TB.barracks, 1]],
  retinue: [{ kind: K.Swordsman, n: 8 }, { kind: K.Archer, n: 5 }],
}, CASTLE_UP);

const SAURIAN_UP: readonly (readonly [string, string])[] = [
  ['Blood Run', 'Razorclaws: a hex faster, and gone before anyone strikes back'],
  ['Venom Pools', 'Venomspitters: what they hit goes on being hurt'],
  ['Iron Pen', 'Ironbacks: thicker plates, and they strike back at everyone'],
  ['Storm Eyrie', 'Stormwings: they strike and are away again'],
  ['Quake Wallow', 'Earthshakers: a blow falls on everyone about them'],
  ["King's Den", 'A Tyrant King: a blow falls on everyone about it, and nobody dares answer'],
];

/**
 * The Saurians, re-cast from the old game's Dino Pack: lizardfolk and the beasts they herd. Packs, speed and
 * teeth, and almost nothing that shoots. Their soldiers are the Dino Pack's units, whose numbers were tuned
 * against the Castle's on the battlefield; what is new is what they cost and how they grow. A town's list has
 * its buildings in the Castle's order, so that everything that reads a building by its place (`TB`) reads the
 * same thing: a hall, six dwellings from the least creature to the greatest, walls, where heroes are found,
 * where arms are made, where magic is taught.
 */
const SAURIAN: People = second({
  key: 'dino',
  name: 'the Saurians',
  says: 'Lizardfolk and the beasts they herd: packs, speed and teeth, and almost nothing that shoots',
  towns: ['Sunstone Hollow', 'Redfen Hollow'],
  hero: K.Alpha,
  creatures: [
    { kind: K.Raptor, gold: 28, crystal: 0, growth: 16 },
    { kind: K.Spitter, gold: 70, crystal: 0, growth: 7 },
    { kind: K.Horn, gold: 165, crystal: 0, growth: 4 },
    { kind: K.Ptero, gold: 215, crystal: 0, growth: 3 },
    { kind: K.Bronto, gold: 480, crystal: 1, growth: 2 },
    { kind: K.Rex, gold: 1050, crystal: 3, growth: 1 },
  ],
  buildings: [
    { key: 'hall', name: 'Sun Stone', says: 'More gold every morning', gold: [0, 2000, 4500, 8000], crystal: [0, 0, 4, 25], timber: [0, 10, 15, 20], iron: [0, 0, 5, 10], needs: [], needsAt: [[], [[TB.tavern, 1]], [[TB.market, 1]], [[TB.walls, 3]]], only: 4, dwelling: -1 },
    { key: 'run', name: 'Raptor Run', says: 'Raptors: cheap, quick, and gone again before the dust settles', gold: [400], crystal: [0], timber: [5], iron: [0], needs: [], dwelling: 0 },
    { key: 'pools', name: 'Spitting Pools', says: 'Spitters: the only ones that strike from afar, and their acid lasts', gold: [700], crystal: [0], timber: [5], iron: [0], needs: [], dwelling: 1 },
    { key: 'pen', name: 'Hornback Pen', says: 'Hornbacks: armoured, and they shove whatever they hit', gold: [1100], crystal: [0], timber: [5], iron: [2], needs: [[TB.barracks, 1]], dwelling: 2 },
    { key: 'eyrie', name: 'Eyrie', says: 'Skywings: they fly over a line and fall on whoever shoots behind it', gold: [2200], crystal: [0], timber: [5], iron: [5], needs: [[TB.smithy, 1]], dwelling: 3 },
    { key: 'wallow', name: 'Wallow', says: 'Thunderers: slow, and they walk over whatever is smaller', gold: [2000], crystal: [0], timber: [10], iron: [6], needs: [[TB.smithy, 1]], dwelling: 4 },
    { key: 'den', name: "Tyrant's Den", says: 'A Tyrant: nobody it strikes dares strike back', gold: [5000], crystal: [8], timber: [10], iron: [8], needs: [[TB.stable, 1], [TB.hall, 3]], dwelling: 5 },
    { key: 'walls', name: 'Thorn Wall', says: 'A wall and a gate before whoever defends the town, and a watch post a level; then a ditch; a bone ring keeps a watch of its own', gold: [1000, 2200, 4000], crystal: [0, 0, 12], timber: [10, 5, 15], iron: [0, 6, 12], levels: ['Thorn Hedge', 'Thorn Wall', 'Bone Ring'], needs: [], dwelling: -1 },
    { key: 'tavern', name: "Hunters' Fire", says: 'A second and a third hero can be called here', gold: [600], crystal: [0], timber: [5], iron: [0], needs: [], dwelling: -1 },
    { key: 'smithy', name: 'Bone-carver', says: 'Claws and hide: every beast hits harder and takes less, a level', gold: [1000, 2000, 3500], crystal: [0, 0, 3], timber: [5, 0, 0], iron: [3, 5, 8], needs: [], dwelling: -1 },
    { key: 'tower', name: "Shaman's Circle", says: 'Heroes in town learn its spells, a circle a level, and wake with their mana whole', gold: [800, 2500, 4500], crystal: [1, 4, 10], timber: [5, 5, 5], iron: [0, 0, 0], needs: [], needsAt: [[], [], [[TB.hall, 3]]], dwelling: -1 },
    { key: 'market', name: 'Barter Ground', says: 'Trade what you have for what you lack, at a loss', gold: [1000], crystal: [0], timber: [0], iron: [0], needs: [[TB.hall, 2]], dwelling: -1 },
    // The town tree (M8, gate 2, build 2). The last six are three pairs: a town takes one of each pair.
    { key: 'store', name: 'Hoard Pit', says: 'One timber and one iron every morning', gold: [1500], crystal: [0], timber: [15], iron: [0], needs: [[TB.market, 1]], dwelling: -1 },
    { key: 'chapel', name: 'Spirit Pool', says: 'After a fight won within eight tiles of this town, a tenth of your fallen get up', gold: [2000], crystal: [6], timber: [10], iron: [0], needs: [[TB.tavern, 1]], or: TB.drill, dwelling: -1 },
    { key: 'drill', name: 'Proving Ground', says: 'Heroes called here begin at level 3', gold: [2000], crystal: [6], timber: [10], iron: [0], needs: [[TB.tavern, 1]], or: TB.chapel, dwelling: -1 },
    { key: 'muster', name: 'Hatching Ground', says: 'Raptors, Spitters and Hornbacks grow by half again here', gold: [3000], crystal: [8], timber: [15], iron: [0], needs: [[TB.hall, 2]], or: TB.mint, dwelling: -1 },
    { key: 'mint', name: 'Tribute Stone', says: "This town's sun stone pays a fifth more gold", gold: [3000], crystal: [8], timber: [5], iron: [10], needs: [[TB.hall, 2]], or: TB.muster, dwelling: -1 },
    { key: 'order', name: 'Storm Perch', says: 'Skywings cost 15% less here, and every Skywing of yours hits 15% harder', gold: [3500], crystal: [10], timber: [10], iron: [8], needs: [[TB.stable, 1]], or: TB.guild, dwelling: -1 },
    { key: 'guild', name: 'Venom Lodge', says: 'Spitters cost 15% less here, and every Spitter of yours hits 15% harder', gold: [3500], crystal: [10], timber: [10], iron: [8], needs: [[TB.stable, 1]], or: TB.order, dwelling: -1 },
    { key: 'academy', name: 'Star Stones', says: 'Ten lore every morning, and the realm studies one thing at a time', gold: [2400], crystal: [4], timber: [10], iron: [3], needs: [[TB.tower, 1]], dwelling: -1 },
  ],
  start: [[TB.hall, 1], [TB.barracks, 1]],
  retinue: [{ kind: K.Raptor, n: 12 }, { kind: K.Spitter, n: 4 }, { kind: K.Horn, n: 2 }],
}, SAURIAN_UP);

const DWARF_UP: readonly (readonly [string, string])[] = [
  ['Breaker Hall', 'Ironbreakers: armour is no help against their axes'],
  ['Grenade Works', 'Grenadiers: every enemy beside the one they shoot at is hurt'],
  ['Long Gallery', 'Marksmen: woods and walls are no cover from them'],
  ['Ironclad Yard', 'Ironclads: they fire with an enemy at the wheels'],
  ['Great Foundry', 'Bombards: their shells hurt all about where they land as hard as in the middle'],
  ['Rune Forge', 'A Rune Colossus: full harm at any distance'],
];

/**
 * The Dwarven artificers, re-cast from the old game's Green Army: guns and engines. Slow, armoured, dear, and
 * deadly from far off; nothing of theirs flies. Six of the Green Army's nine soldiers have a dwelling: Boar
 * Riders, Bolt Throwers and Gyrocopters wait for dwellings out on the map.
 */
const DWARF: People = second({
  key: 'green',
  name: 'the Dwarves',
  says: 'Guns and engines: slow, armoured, dear, and deadly from far off',
  towns: ['Anvilgate', 'Coldforge'],
  hero: K.Captain,
  creatures: [
    { kind: K.Bayonet, gold: 55, crystal: 0, growth: 10 },
    { kind: K.Trooper, gold: 65, crystal: 0, growth: 8 },
    { kind: K.Lancer, gold: 100, crystal: 0, growth: 5 },
    { kind: K.Tank, gold: 300, crystal: 0, growth: 3 },
    { kind: K.Mortar, gold: 340, crystal: 0, iron: 1, growth: 2 },
    { kind: K.Jugger, gold: 1100, crystal: 1, iron: 3, growth: 1 },
  ],
  buildings: [
    { key: 'hall', name: 'Great Hall', says: 'More gold every morning', gold: [0, 2000, 4500, 8000], crystal: [0, 0, 4, 25], timber: [0, 10, 15, 20], iron: [0, 0, 5, 10], needs: [], needsAt: [[], [[TB.tavern, 1]], [[TB.market, 1]], [[TB.walls, 3]]], only: 4, dwelling: -1 },
    { key: 'axehall', name: 'Axe Hall', says: 'Axemen: a line that stands, shield to shield', gold: [400], crystal: [0], timber: [5], iron: [0], needs: [], dwelling: 0 },
    { key: 'gunsmith', name: 'Gunsmith', says: 'Handgunners: they shoot over a line, and straight through armour', gold: [700], crystal: [0], timber: [5], iron: [0], needs: [], dwelling: 1 },
    { key: 'gallery', name: 'Rifle Gallery', says: 'Longrifles: they do full harm at any distance', gold: [1100], crystal: [0], timber: [5], iron: [2], needs: [[TB.barracks, 1]], dwelling: 2 },
    { key: 'shed', name: 'Engine Shed', says: 'Steam Wagons: armoured, and their steam scalds a crowd', gold: [2200], crystal: [0], timber: [5], iron: [5], needs: [[TB.smithy, 1]], dwelling: 3 },
    { key: 'foundry', name: 'Foundry', says: 'Mortars: a shell comes down a round later, on whoever is still there; they break walls', gold: [2000], crystal: [0], timber: [10], iron: [6], needs: [[TB.smithy, 1]], dwelling: 4 },
    { key: 'forge', name: 'Colossus Forge', says: 'An Iron Colossus: a walking engine that no spell can touch', gold: [5000], crystal: [8], timber: [10], iron: [8], needs: [[TB.stable, 1], [TB.hall, 3]], dwelling: 5 },
    { key: 'walls', name: 'Rampart', says: 'A wall and a gate before whoever defends the town, and a gun tower a level; then a ditch; a bastion keeps a watch of its own', gold: [1000, 2200, 4000], crystal: [0, 0, 12], timber: [10, 5, 15], iron: [0, 6, 12], levels: ['Earthwork', 'Rampart', 'Bastion'], needs: [], dwelling: -1 },
    { key: 'tavern', name: 'Mead Hall', says: 'A second and a third hero can be hired here', gold: [600], crystal: [0], timber: [5], iron: [0], needs: [], dwelling: -1 },
    { key: 'smithy', name: 'Armoury', says: 'Every soldier and engine hits harder and takes less, a level', gold: [1000, 2000, 3500], crystal: [0, 0, 3], timber: [5, 0, 0], iron: [3, 5, 8], needs: [], dwelling: -1 },
    { key: 'tower', name: 'Rune Hall', says: 'Heroes in town learn its spells, a circle a level, and wake with their mana whole', gold: [800, 2500, 4500], crystal: [1, 4, 10], timber: [5, 5, 5], iron: [0, 0, 0], needs: [], needsAt: [[], [], [[TB.hall, 3]]], dwelling: -1 },
    { key: 'market', name: 'Exchange', says: 'Trade what you have for what you lack, at a loss', gold: [1000], crystal: [0], timber: [0], iron: [0], needs: [[TB.hall, 2]], dwelling: -1 },
    // The town tree (M8, gate 2, build 2). The last six are three pairs: a town takes one of each pair.
    { key: 'store', name: 'Stockhouse', says: 'One timber and one iron every morning', gold: [1500], crystal: [0], timber: [15], iron: [0], needs: [[TB.market, 1]], dwelling: -1 },
    { key: 'chapel', name: "Ancestors' Shrine", says: 'After a fight won within eight tiles of this town, a tenth of your fallen get up', gold: [2000], crystal: [6], timber: [10], iron: [0], needs: [[TB.tavern, 1]], or: TB.drill, dwelling: -1 },
    { key: 'drill', name: 'Drill Hall', says: 'Heroes hired here begin at level 3', gold: [2000], crystal: [6], timber: [10], iron: [0], needs: [[TB.tavern, 1]], or: TB.chapel, dwelling: -1 },
    { key: 'muster', name: 'Clan Moot', says: 'Axemen, Handgunners and Longrifles grow by half again here', gold: [3000], crystal: [8], timber: [15], iron: [0], needs: [[TB.hall, 2]], or: TB.mint, dwelling: -1 },
    { key: 'mint', name: 'Counting House', says: "This town's hall pays a fifth more gold", gold: [3000], crystal: [8], timber: [5], iron: [10], needs: [[TB.hall, 2]], or: TB.muster, dwelling: -1 },
    { key: 'order', name: "Engineers' Lodge", says: 'Steam Wagons cost 15% less here, and every Steam Wagon of yours hits 15% harder', gold: [3500], crystal: [10], timber: [10], iron: [8], needs: [[TB.stable, 1]], or: TB.guild, dwelling: -1 },
    { key: 'guild', name: "Gunners' Guild", says: 'Handgunners cost 15% less here, and every Handgunner of yours hits 15% harder', gold: [3500], crystal: [10], timber: [10], iron: [8], needs: [[TB.stable, 1]], or: TB.order, dwelling: -1 },
    { key: 'academy', name: 'Hall of Records', says: 'Ten lore every morning, and the realm studies one thing at a time', gold: [2400], crystal: [4], timber: [10], iron: [3], needs: [[TB.tower, 1]], dwelling: -1 },
  ],
  start: [[TB.hall, 1], [TB.barracks, 1]],
  retinue: [{ kind: K.Bayonet, n: 10 }, { kind: K.Trooper, n: 7 }],
}, DWARF_UP);

export const PEOPLES: Partial<Record<Faction, People>> = { knight: CASTLE, dino: SAURIAN, green: DWARF };
export const people = (f: Faction): People => PEOPLES[f] ?? CASTLE;

/** What a level of a building costs (`level` is how many levels stand already), and what so many of a creature cost. */
export const buildingCost = (B: TownBuilding, level: number): Purse => ({ gold: B.gold[level] ?? 0, timber: B.timber[level] ?? 0, iron: B.iron[level] ?? 0, crystal: B.crystal[level] ?? 0 });
export const creatureCost = (c: Creature, n = 1): Purse => ({ gold: c.gold * n, timber: 0, iron: (c.iron ?? 0) * n, crystal: c.crystal * n });
/** How many of a creature a side could pay for, of `n` that wait. */
export function affords(side: Purse, c: Creature, n: number): number {
  const one = creatureCost(c);
  for (const r of RES) if (one[r] > 0) n = Math.min(n, Math.floor(side[r] / one[r]));
  return Math.max(0, n);
}
/** A mine of any kind: a flag over it pays every morning, and a band takes it back if nobody watches. */
export const isMine = (kind: number): boolean => kind === ST.Gold || kind === ST.Crystal || kind === ST.Sawmill || kind === ST.IronMine;
/** The peoples a realm can be played as, in the order a menu offers them. */
export const PLAYABLE: readonly Faction[] = ['knight', 'dino', 'green'];
/** The rival's people in a new realm: another than yours, drawn by the seed. */
export function rivalOf(mine: Faction, seed: number): Faction {
  const others = PLAYABLE.filter((f) => f !== mine);
  return others[((seed % others.length) + others.length) % others.length] ?? mine;
}

/** A people's heroes, in the order they are hired. Their classes come into their own with the third gate. */
export interface HeroCard {
  name: string;
  title: string;
}

/**
 * A hero's class, and the one thing it is known for. `spec` is how the battlefield knows it (`SPECS` in the
 * rules engine); `sight` is how much further it sees on the road, in tiles; `mend` is the share of its own
 * fallen, in percent, that get up again after a fight it wins. A side's heroes are a Knight, a Ranger and a
 * Healer, in that order (`classOf`).
 */
export interface HeroClass {
  key: string;
  name: string;
  known: string;
  /** Which of the battlefield's `SPECS` it is, and so also which picture it rides in: no two classes share one. */
  spec: number;
  sight: number;
  mend: number;
  /** Percent more of a day's march, every day. */
  march: number;
  /** Mana beyond what a hero of its level has. */
  mana: number;
}
export const CLASSES: readonly HeroClass[] = [
  { key: 'knight', name: 'Knight', known: 'Swordsmen, Pikemen and Knights under this banner hit an eighth harder.', spec: 1, sight: 0, mend: 0, march: 0, mana: 0 },
  { key: 'ranger', name: 'Ranger', known: 'Archers under this banner do full harm two hexes further, and the Ranger sees two tiles further through the fog.', spec: 2, sight: 2, mend: 0, march: 0, mana: 0 },
  { key: 'healer', name: 'Healer', known: 'After a fight won, one in five of the fallen under this banner get up again.', spec: 3, sight: 0, mend: 20, march: 0, mana: 0 },
];
/** The Saurians' three: a Hunt-lord for the pack's teeth, a Stalker for the road, a Shaman for the morning after. */
const SAURIAN_CLASSES: readonly HeroClass[] = [
  { key: 'huntlord', name: 'Hunt-lord', known: 'Raptors, Hornbacks and Tyrants under this banner bite an eighth harder.', spec: 4, sight: 0, mend: 0, march: 0, mana: 0 },
  { key: 'stalker', name: 'Stalker', known: 'It marches a sixth further every day, and sees two tiles further through the fog.', spec: 5, sight: 2, mend: 0, march: 16, mana: 0 },
  { key: 'shaman', name: 'Shaman', known: 'After a fight won, one in five of the fallen under this banner get up again.', spec: 6, sight: 0, mend: 20, march: 0, mana: 0 },
];
/** The Dwarves' three: a Thane for the clansfolk, an Engineer for the engines, a Runesmith for the runes. */
const DWARF_CLASSES: readonly HeroClass[] = [
  { key: 'thane', name: 'Thane', known: 'Axemen, Handgunners and Longrifles under this banner hit an eighth harder.', spec: 7, sight: 0, mend: 0, march: 0, mana: 0 },
  { key: 'engineer', name: 'Engineer', known: 'Steam Wagons, Mortars and the Iron Colossus under this banner hit an eighth harder.', spec: 8, sight: 0, mend: 0, march: 0, mana: 0 },
  { key: 'runesmith', name: 'Runesmith', known: 'Its mana runs deeper than another hero\'s, by ten.', spec: 9, sight: 0, mend: 0, march: 0, mana: 10 },
];
/** A people's classes, by the kind its heroes are on a battlefield. */
const CLASSES_OF: Partial<Record<number, readonly HeroClass[]>> = { [K.Champion]: CLASSES, [K.Alpha]: SAURIAN_CLASSES, [K.Captain]: DWARF_CLASSES };
/** A hero's class: `kind` is what it is on a battlefield (which says whose people it is of), `who` which of the three. */
export const classOf = (kind: number, who: number): HeroClass => (CLASSES_OF[kind] ?? CLASSES)[((who % 3) + 3) % 3]!;
/** A people's heroes by name: yours, and the far side's, who have names of their own so that a report never has two Aldrics in it. */
export const HEROES: Partial<Record<Faction, readonly [readonly HeroCard[], readonly HeroCard[]]>> = {
  knight: [
    [{ name: 'Sir Aldric', title: 'Knight of the Vale' }, { name: 'Maren', title: 'Ranger of the Greywood' }, { name: 'Brother Osric', title: 'Healer of Aldermere' }],
    [{ name: 'Lady Isolde', title: 'Warden of Thornwall' }, { name: 'Corwin', title: 'Huntsman of the Marches' }, { name: 'Sister Edda', title: 'Healer of Thornwall' }],
  ],
  dino: [
    [{ name: 'Ssarak', title: 'Hunt-lord of the Sunstone' }, { name: 'Ithis', title: 'Stalker of the Reed Sea' }, { name: 'Mother Zha', title: 'Shaman of the Sunstone' }],
    [{ name: 'Krazzt', title: 'Hunt-lord of the Red Fen' }, { name: 'Veshka', title: 'Stalker of the Black Mere' }, { name: 'Old Ozul', title: 'Shaman of the Red Fen' }],
  ],
  green: [
    [{ name: 'Dorrin Hammerfell', title: 'Thane of Anvilgate' }, { name: 'Maud Gearwright', title: 'Engineer of the Deep Works' }, { name: 'Old Hreda', title: 'Runesmith of Anvilgate' }],
    [{ name: 'Garrun Blackbrow', title: 'Thane of Coldforge' }, { name: 'Sigga Coalhand', title: 'Engineer of the Cold Works' }, { name: 'Vorn the Grey', title: 'Runesmith of Coldforge' }],
  ],
};
/** The people a hero is of: what it is on a battlefield says so. */
export const peopleOf = (kind: Kind): Faction => PLAYABLE.find((f) => people(f).hero === kind) ?? 'knight';
export const heroCard = (people: Faction, owner: number, who: number): HeroCard =>
  (HEROES[people] ?? HEROES.knight!)[owner === 0 ? 0 : 1][((who % 3) + 3) % 3]!;

/**
 * An artifact: a thing a hero carries, that does one thing for it while it is carried. What it does is data, in
 * the terms the rules already have: `skills` is the skill picks it is worth ([skill, picks]: the hero is as good
 * as one who had learnt them, on the road and on the battlefield alike), `sight` is tiles further seen, and
 * `gold` and `crystal` are what it brings its side every morning. `tier` is how rare it is: 0 a trinket, 1 a
 * treasure, 2 a relic. `says` is the one line a panel shows.
 */
export interface Artifact {
  key: string;
  name: string;
  says: string;
  tier: number;
  skills?: readonly (readonly [number, number])[];
  sight?: number;
  gold?: number;
  crystal?: number;
}
export const ARTIFACTS: readonly Artifact[] = [
  { key: 'whetstone', name: "Grinder's Whetstone", says: 'Its army hits 4% harder in battle', tier: 0, skills: [[SK.offence, 1]] },
  { key: 'shield', name: 'Oakheart Shield', says: 'Its army takes 3% less in battle', tier: 0, skills: [[SK.defence, 1]] },
  { key: 'boots', name: "Wayfarer's Boots", says: 'It marches 10% further every day', tier: 0, skills: [[SK.logistics, 1]] },
  { key: 'spyglass', name: 'Brass Spyglass', says: 'It sees two tiles further through the fog', tier: 0, sight: 2 },
  { key: 'purse', name: 'Lucky Purse', says: '75 gold every morning', tier: 0, gold: 75 },
  { key: 'satchel', name: "Herbwife's Satchel", says: 'After a fight it wins, an eighth of its fallen get up again', tier: 0, skills: [[SK.firstAid, 1]] },
  { key: 'sword', name: 'Sword of the Dawn', says: 'Its army hits 8% harder in battle', tier: 1, skills: [[SK.offence, 2]] },
  { key: 'mail', name: 'Dwarf-wrought Mail', says: 'Its army takes 6% less in battle', tier: 1, skills: [[SK.defence, 2]] },
  { key: 'horn', name: 'Horn of the Marches', says: 'It marches 20% further every day', tier: 1, skills: [[SK.logistics, 2]] },
  { key: 'banner', name: 'Banner of the Old Kingdom', says: 'Four volunteers join it every week', tier: 1, skills: [[SK.leadership, 2]] },
  { key: 'lantern', name: "Scholar's Lantern", says: 'It learns half as much again from every fight and chest', tier: 1, skills: [[SK.learning, 2]] },
  { key: 'crown', name: 'Crown of the Old Kings', says: 'Its army hits 8% harder and takes 6% less, and its battle spells are two levels stronger', tier: 2, skills: [[SK.offence, 2], [SK.defence, 2], [SK.sorcery, 1]] },
  { key: 'heart', name: 'Heart of the Mountain', says: 'One crystal every morning, and its army takes 6% less in battle', tier: 2, crystal: 1, skills: [[SK.defence, 2]] },
];
export const TIER_NAMES: readonly string[] = ['A trinket', 'A treasure', 'A relic'];

/**
 * A spell. Those of the road are cast in the morning and last the day: `march` is percent more of a day's
 * march, `sight` tiles further seen, `home` takes the hero to its side's town at once. Those of battle are cast
 * on the field, one a round, by whoever commands there. `circle` is the level of Mages' Tower that teaches it.
 */
export interface Spell {
  key: string;
  name: string;
  says: string;
  kind: 'road' | 'battle';
  cost: number;
  circle: number;
  march?: number;
  sight?: number;
  home?: boolean;
}
/** A spell of battle as the battlefield has it (src/hex/data.ts): its name, words, cost and circle are written there. */
const battle = (key: string): Spell => { const q = HEX_SPELLS[key]!; return { key, name: q.name, says: q.says, kind: 'battle', cost: q.cost, circle: q.circle }; };
export const SPELLS: readonly Spell[] = [
  { key: 'tailwind', name: 'Tailwind', says: 'It marches a third further today', kind: 'road', cost: 5, circle: 1, march: 33 },
  { key: 'hawk', name: "Hawk's Eye", says: 'It sees four tiles further today', kind: 'road', cost: 3, circle: 1, sight: 4 },
  battle('fury'),
  battle('stoneskin'),
  battle('mending'),
  { key: 'home', name: 'The Way Home', says: 'It is in a town of yours at once, wherever it was, and so is any hero that travels with it', kind: 'road', cost: 10, circle: 2, home: true },
  // (New spells go at the end: a realm kept by an older build knows its spells by their place in this list.)
  battle('fireball'),
  battle('bolt'),
  battle('chain'),
  battle('haste'),
  battle('mire'),
  battle('daze'),
  battle('thorns'),
  battle('blink'),
  battle('wild'),
];

/** Wild things that stand guard, by table: what a place's `guard` picks. Each is a week-one strength; they grow. */
export const GUARDS: readonly (readonly Stack[])[] = [
  /* 0 */ [{ kind: K.Goblin, n: 8 }],
  /* 1 */ [{ kind: K.Wolf, n: 6 }],
  /* 2 */ [{ kind: K.Goblin, n: 10 }, { kind: K.Wolf, n: 5 }],
  /* 3 */ [{ kind: K.Brigand, n: 8 }, { kind: K.Goblin, n: 8 }],
  /* 4 */ [{ kind: K.Wolf, n: 10 }, { kind: K.Brigand, n: 8 }],
  /* 5 */ [{ kind: K.Ogre, n: 2 }, { kind: K.Goblin, n: 14 }],
  /* 6 */ [{ kind: K.Ogre, n: 4 }, { kind: K.Brigand, n: 12 }, { kind: K.Wolf, n: 8 }],
  // What holds the deeps and the heart of a country made from a seed (M8). Rows are only ever added at the end.
  /* 7 */ [{ kind: K.Ogre, n: 6 }, { kind: K.Brigand, n: 16 }, { kind: K.Wolf, n: 12 }],
  /* 8 */ [{ kind: K.Ogre, n: 10 }, { kind: K.Goblin, n: 24 }, { kind: K.Brigand, n: 16 }],
  /* 9 */ [{ kind: K.Ogre, n: 16 }, { kind: K.Brigand, n: 30 }, { kind: K.Wolf, n: 20 }],
  /* 10 */ [{ kind: K.Ogre, n: 26 }, { kind: K.Brigand, n: 40 }, { kind: K.Wolf, n: 30 }],
  // The dozen kinds of wild thing (M8, gate 1, build 2), ring by ring. Each row is about the worth of the row it
  // stands in for in a country made from a seed; Greywater keeps the rows it had.
  // About a home: Giant Spiders.
  /* 11 */ [{ kind: K.Spider, n: 5 }],
  /* 12 */ [{ kind: K.Spider, n: 6 }, { kind: K.Goblin, n: 6 }],
  // The marches: Trolls, Harpies, and Wraiths at old graves.
  /* 13 */ [{ kind: K.Troll, n: 2 }, { kind: K.Goblin, n: 8 }],
  /* 14 */ [{ kind: K.Harpy, n: 8 }, { kind: K.Brigand, n: 4 }],
  /* 15 */ [{ kind: K.Wraith, n: 12 }],
  // The deeps: Giants, Wyverns, Stone Golems in the ways, and the dead in greater numbers.
  /* 16 */ [{ kind: K.HillGiant, n: 2 }, { kind: K.Brigand, n: 10 }],
  /* 17 */ [{ kind: K.Wyvern, n: 5 }, { kind: K.Harpy, n: 6 }],
  /* 18 */ [{ kind: K.Golem, n: 2 }, { kind: K.Troll, n: 2 }, { kind: K.Goblin, n: 8 }],
  /* 19 */ [{ kind: K.Wraith, n: 14 }, { kind: K.Skeleton, n: 24 }],
  /* 20 */ [{ kind: K.Golem, n: 4 }, { kind: K.Wolf, n: 16 }],
  // The heart: its ways, an Old Dragon on each hoard, and a Lich with its host.
  /* 21 */ [{ kind: K.HillGiant, n: 4 }, { kind: K.Wyvern, n: 4 }],
  /* 22 */ [{ kind: K.Golem, n: 6 }, { kind: K.HillGiant, n: 4 }],
  /* 23 */ [{ kind: K.Wyrm, n: 1 }, { kind: K.Wyvern, n: 5 }],
  /* 24 */ [{ kind: K.Wyrm, n: 2 }, { kind: K.Wyvern, n: 4 }],
  /* 25 */ [{ kind: K.Lich, n: 3 }, { kind: K.Skeleton, n: 60 }, { kind: K.Wraith, n: 20 }],
  /* 26 */ [{ kind: K.Lich, n: 6 }, { kind: K.Skeleton, n: 40 }, { kind: K.Wraith, n: 24 }, { kind: K.HillGiant, n: 4 }],
  // Bands and their lairs (M8, gate 1, build 4). Three rows of bands and then the three lairs they come out
  // of, for the marches and again for the deeps: a lair's band is the row three before its own (`bandOf`).
  /* 27 */ [{ kind: K.Wolf, n: 10 }, { kind: K.Goblin, n: 6 }],
  /* 28 */ [{ kind: K.Brigand, n: 8 }, { kind: K.Goblin, n: 8 }],
  /* 29 */ [{ kind: K.Harpy, n: 5 }],
  /* 30 */ [{ kind: K.Wolf, n: 20 }, { kind: K.Goblin, n: 10 }],
  /* 31 */ [{ kind: K.Brigand, n: 16 }, { kind: K.Goblin, n: 12 }],
  /* 32 */ [{ kind: K.Harpy, n: 10 }],
  /* 33 */ [{ kind: K.Ogre, n: 3 }, { kind: K.Goblin, n: 12 }],
  /* 34 */ [{ kind: K.Troll, n: 2 }, { kind: K.Spider, n: 6 }],
  /* 35 */ [{ kind: K.Wraith, n: 16 }],
  /* 36 */ [{ kind: K.Ogre, n: 6 }, { kind: K.Goblin, n: 20 }],
  /* 37 */ [{ kind: K.Troll, n: 4 }, { kind: K.Spider, n: 10 }],
  /* 38 */ [{ kind: K.Wraith, n: 24 }, { kind: K.Skeleton, n: 20 }],
];

/**
 * How much a band of wild things has grown by a week, in the hundred: what the weeks' shares come to, one on
 * another (100 in the first week, 250 in the tenth, 410 by the twentieth). A band that comes out of a lair is its row at this.
 */
export function grownBy(week: number): number {
  let f = 100;
  for (let w = 2; w <= week; w++) f += Math.trunc((f * guardGrowthAt(w)) / 100);
  return f;
}

/**
 * Dwellings out in the marches (M8): who lives in each, what one costs to hire, and how many more come each
 * week. No more wait than two weeks' worth. The first three are the Dwarves' that have no dwelling in a town;
 * the rest are wild things that will serve for gold. A place's `tier` says which of these it is.
 */
export interface Dwelling {
  kind: Kind;
  gold: number;
  growth: number;
  /** One line on what they are for. */
  says: string;
}
export const DWELLINGS: readonly Dwelling[] = [
  { kind: K.Runner, gold: 75, growth: 5, says: 'Quick, and they shoot at the end of a ride: the bane of pikes' },
  { kind: K.Flak, gold: 190, growth: 3, says: 'They shoot at anything, and twice as hard at what flies' },
  { kind: K.Gunship, gold: 380, growth: 2, says: 'They fly, and shoot wherever they come down' },
  { kind: K.Wolf, gold: 55, growth: 6, says: 'Fast and cheap, and worse in a pack' },
  { kind: K.Ogre, gold: 450, growth: 2, says: 'A blow that lands on everyone close' },
  { kind: K.Harpy, gold: 140, growth: 4, says: 'They strike from the air and are gone' },
];
/** The most of its creatures a dwelling keeps waiting. */
export const dwellingHolds = (d: Dwelling): number => d.growth * 2;

/** What stands in a town that is nobody's when a realm begins: a hall, its first three dwellings, and walls. */
export const HOLD_BUILT: readonly (readonly [number, number])[] = [[TB.hall, 1], [TB.barracks, 1], [TB.range, 1], [TB.pikeyard, 1], [TB.walls, 1]];

/** The rows of `GUARDS` that are lairs, by ring (the marches, the deeps), and the band that comes out of each. */
export const LAIR_ROWS: readonly (readonly number[])[] = [[30, 31, 32], [36, 37, 38]];
export const bandOf = (lairRow: number): number => lairRow - 3;
/** What a lair is called after, by its row: who lives there. */
export const LAIR_FOLK: Readonly<Record<number, string>> = { 30: 'Wolves', 31: 'Brigands', 32: 'Harpies', 36: 'Ogres', 37: 'Trolls', 38: 'Wraiths' };

/** How many, in a word: what a scout would say from a distance. */
export function howMany(n: number): string {
  return n < 5 ? 'a few' : n < 10 ? 'several' : n < 20 ? 'a pack of' : n < 50 ? 'lots of' : 'a horde of';
}

/** What each of a hero's skills does in the Realm, in a line: the same eight as ever, some with a new use on the road. */
export const SKILL_SAYS: readonly string[] = [
  'Its army hits 4% harder in battle',
  'Its army takes 3% less in battle',
  'It marches 10% further every day',
  'Two volunteers join it every week',
  'After a fight it wins, an eighth of its fallen get up again',
  'It learns a quarter more from every fight and chest',
  'Chests and cleared dens give it 30% more gold',
  'Its battle spells are as strong as those of a hero two levels above it, and it holds four more mana',
];
