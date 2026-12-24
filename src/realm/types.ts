import { type Faction, type Kind } from '../kinds';
// The Realm (M7): the slow game. You rule a town at the edge of a realm; each morning you decide, and the day
// plays out by itself. Everything in src/realm is pure and deterministic, like src/sim: whole numbers only,
// no DOM, no Date, no Math.random. A game is its seed plus the orders given each morning.

/** What the ground is, as far as the rules go: what it costs to cross, or that it can't be crossed. */
export const GR = { Open: 0, Road: 1, Forest: 2, Rough: 3, Mountain: 4, Water: 5, Bridge: 6 } as const;
export type Ground = (typeof GR)[keyof typeof GR];

/** What the country looks like. The rules never read it: snow in the north and heath in the south cost the same to cross. */
export const BIO = { Meadow: 0, Snow: 1, Heath: 2 } as const;

/** The places on a map. */
export const ST = {
  /** A town: where a side builds, recruits and takes its income. Lose your last one and the game is lost. */
  Town: 1,
  /** Mines pay their flag's side every morning. */
  Gold: 2,
  Crystal: 3,
  /** A chest: gold or experience, once. */
  Chest: 4,
  /** A lookout lifts the fog a long way round for the side whose flag it flies. */
  Lookout: 5,
  /** Wild things on their own, barring a road or a bridge. Beaten, they are gone and leave what they had. */
  Den: 6,
  /** An old grave: an artifact lies in it (`Site.items`) for the hero who gets to it. */
  Barrow: 7,
  /** A shrine teaches its spell (`Site.spell`) to any hero who comes to it, and stays where it is. */
  Shrine: 8,
  /** A well: a hero who comes to it has its mana whole again. */
  Well: 9,
  /**
   * A lair: wild things live here, and while it stands a band comes out of it every week or so to sit at the
   * crossroads of its region (`bands` in day.ts). Beaten, it is gone, pays, and sends no more.
   */
  Lair: 10,
  /**
   * The crossroads of a region with a lair, where its band sits: nothing at all while no band is out (`gone`).
   * A band that has sat there long enough takes back the nearest mine of the region that nobody watches.
   */
  Camp: 11,
  /**
   * A dwelling out in the country: creatures that serve whoever pays (`DWELLINGS` in data.ts, by `tier`). A
   * few wait there (`Site.pool`), more come every week, and a hero standing on it in the morning hires them.
   * It is nobody's and stays so. Wild things hold it at first.
   */
  Dwelling: 12,
  /** A sawmill and an iron mine (M8, gate 2): mines like the others, paying timber and iron to their flag's side. */
  Sawmill: 13,
  IronMine: 14,
} as const;
export type SiteKind = (typeof ST)[keyof typeof ST];

/** What something costs, or what a side has: gold, timber, iron and crystal, always said in this order. */
export interface Purse { gold: number; timber: number; iron: number; crystal: number }
export const RES = ['gold', 'timber', 'iron', 'crystal'] as const;
export type Res = (typeof RES)[number];

/** So many of one kind of creature. An army, a garrison and a guard are each a few of these. */
export interface Stack {
  kind: Kind;
  n: number;
  /** Of the great ones among wild things only: hundredths of one that have fallen due and not yet come (`growGuards`). */
  rest?: number;
}

export interface SiteDef {
  kind: SiteKind;
  x: number;
  y: number;
  /** How well guarded and how rich: 0 to 2. For a town, unused. */
  tier: number;
  /** Which of `GUARDS` stands over it, or -1 for none. */
  guard: number;
  /** A town's first owner, or -1. */
  side: number;
  name: string;
  /** 0, or 2 for the twin of a place on the far side of the map (the same place turned half a circle). */
  turn: number;
}

export interface RealmMap {
  id: string;
  name: string;
  w: number;
  h: number;
  ground: Uint8Array;
  biome: Uint8Array;
  sites: SiteDef[];
  /** Roads as the painter draws them, in tiles (the rules go by `ground`). */
  roads: { x: number; y: number }[][];
  labels: { text: string; x: number; y: number; size: number; rot: number }[];
  /** The regions of a country made from a seed (none on a map drawn by hand), and the region of every tile. */
  regions: RegionDef[];
  region: Uint8Array;
  /** The ways between regions: the two regions a way joins and the den that stands on it (a place in `sites`). */
  ways: { a: number; b: number; site: number }[];
}

/** A region of a generated country: a walled piece of it with a name, a few ways in, and things of its ring's worth. */
export interface RegionDef {
  name: string;
  /** Its middle, where its roads meet. */
  x: number;
  y: number;
  /** 0 a home, 1 the marches about a home, 2 the deeps, 3 the heart. */
  ring: number;
  biome: number;
  /** Whose end of the country it is at (the nearer home), or -1 for neither. */
  side: number;
  /** The same region turned half a circle. */
  twin: number;
}

export interface Site {
  id: number;
  kind: SiteKind;
  x: number;
  y: number;
  tier: number;
  /** The side whose flag it flies, or -1. */
  owner: number;
  guards: Stack[];
  /** A chest that has been taken, a den that has been cleared, a barrow that has been emptied: nothing stands here any more. */
  gone: boolean;
  name: string;
  turn: number;
  /**
   * Artifacts lying here (indexes into `ARTIFACTS`): what a barrow holds until it is carried off, and what
   * heroes have left in a town's keeping. They go with the place, whoever holds it.
   */
  items: number[];
  /** The spell a shrine teaches (an index into `SPELLS`), or -1. */
  spell: number;
  /** A dwelling: how many of its creatures wait there for hire. */
  pool?: number;
  /**
   * A lair: the first morning its next band may come out. A crossroads with a band on it: the morning the band
   * marked a mine to take (`bandsMark`), or -1 while there is none it could.
   */
  at?: number;
}

export interface Town {
  /** The site it stands on. */
  site: number;
  people: Faction;
  /** The level of each building in the people's list (`TOWN` in data.ts): 0 for not built. */
  built: number[];
  /** Creatures waiting to be recruited, by the people's creature list. */
  pool: number[];
  /** Who stays home. */
  garrison: Stack[];
  /** The day it last built on: one building a day. */
  builtOn: number;
  /** What its side has learnt: a copy (`relearn`). */
  lore?: readonly number[];
}

export interface Hero {
  id: number;
  owner: number;
  /** Which of its people's heroes it is: its name, class and face (`HEROES` in data.ts). */
  who: number;
  /** What it is on a battlefield (a kind the rules engine knows). */
  kind: Kind;
  x: number;
  y: number;
  /** Movement left today, and what it started the day with. */
  mp: number;
  mpMax: number;
  army: Stack[];
  lvl: number;
  xp: number;
  /**
   * How many ranks it has of each branch of its class's tree (`src/realm/trees.ts`): three of its own, and the road.
   * The first rank of the first is what its class is known for, and nobody has to learn that.
   */
  ranks: number[];
  /** What its side has learnt: a copy (`relearn`), so that what asks about a hero need not know the realm. */
  lore?: readonly number[];
  /** Skills picked before there were trees (Dec 24): kept, and counted against the ranks it has to choose. */
  skills: number[];
  /** Where it has been told to go, or -1: it keeps walking there, day after day, until it arrives. */
  gx: number;
  gy: number;
  /**
   * Whether that place had never been seen when it was named. A hero sent into the fog does not start a fight
   * it was not sent to: if a fight turns out to wait there, it draws up beside the place instead.
   */
  fog: boolean;
  /**
   * The rival hero it is after, or -1 (M8, Dec 21: Kyle, "I can't select them as movement target, just the space
   * they were on at the beginning of the turn"). While that hero is in its side's sight, its road ends wherever
   * that hero stands, tick by tick and morning after morning; out of sight, it makes for where it was last seen.
   */
  hunt: number;
  /** Where it goes after that, in order: a road may have several stops, and a hero with movement left goes on to the next the same day. */
  then: { x: number; y: number; fog: boolean }[];
  /** The hero it travels with, or -1: it makes for that hero, moves when it moves, and fights beside it. */
  with: number;
  /** 0 fights to the end; 1 falls back when a fight is going badly. */
  stance: number;
  /** 0 while it is on the map; otherwise the day it comes back to its town. */
  down: number;
  /** Chests it has opened and not yet chosen between gold and experience for: their tiers, in order. */
  chests: number[];
  /** The artifacts it carries (indexes into `ARTIFACTS`), `REALM.carry` at most. A beaten hero keeps them. */
  items: number[];
  /** What it has to cast with: spent by spells, and a little comes back every night. */
  mana: number;
  /** The spells it knows (indexes into `SPELLS`), `REALM.spells` at most. */
  spells: number[];
  /** Cast this morning and gone by dusk: percent more of a day's march, and tiles further seen. */
  wind: number;
  eye: number;
}

/** What a side last saw of a hero of another side: where it stood, on what day, and what it led. */
export interface Sighting {
  hero: number;
  x: number;
  y: number;
  day: number;
  worth: number;
}

export interface Side {
  id: number;
  people: Faction;
  gold: number;
  crystal: number;
  /** Timber and iron (M8, gate 2): what buildings are made of, beside gold and crystal. */
  timber: number;
  iron: number;
  /** Lore (M8, gate 3), what it is studying (`src/realm/lore.ts`; -1 for nothing), and everything it has learnt, in the order it did. */
  lore: number;
  study: number;
  known: number[];
  /** 1 where this side has ever seen, and where it sees now, per tile. */
  seen: Uint8Array;
  vis: Uint8Array;
  /**
   * The heroes of other sides it has had in sight, each as last seen (`reveal`). Nothing in the rules goes by
   * it (it is not in the checksum): it is what a ruler remembers, and the rival reads it as a person would.
   */
  met: Sighting[];
  out: boolean;
  stats: { gold: number; crystal: number; fights: number; won: number; lost: number; taken: number };
}

export interface Realm {
  seed: number;
  /** The dice: one whole number, stirred each time it is used. */
  rng: number;
  /** 1 on the first morning. */
  day: number;
  map: RealmMap;
  sites: Site[];
  towns: Town[];
  heroes: Hero[];
  sides: Side[];
  /** -1 while the game runs, else the winner's id (-2 if nobody is left). */
  winner: number;
}

/** What a side tells its realm in a morning. Every field is checked: an order may one day come from another phone. */
export type Order =
  /** Go there. The place need not have been seen: the hero makes for it and finds its way as the fog lifts. */
  | { t: 'go'; p: number; hero: number; x: number; y: number }
  /** And after that, go there: another stop on the hero's road. */
  | { t: 'then'; p: number; hero: number; x: number; y: number }
  /** Take the last stop off the hero's road. */
  | { t: 'undo'; p: number; hero: number }
  | { t: 'halt'; p: number; hero: number }
  /** The realm sets out to learn this (its Academies' one study at a time). */
  | { t: 'study'; p: number; id: number }
  /** A hero in a town of its side steps to another of them (`to`, a town's site): The way between. */
  | { t: 'between'; p: number; hero: number; to: number }
  /** Travel with another of your heroes (`other`), or alone again (-1). */
  | { t: 'with'; p: number; hero: number; other: number }
  | { t: 'stance'; p: number; hero: number; s: number }
  | { t: 'build'; p: number; town: number; b: number }
  /** Recruit `n` of the town's creature `slot`, into the hero standing in the town (`to` 1) or its garrison (0). */
  | { t: 'recruit'; p: number; town: number; slot: number; n: number; to: number; hero?: number }
  /**
   * Move `n` of a kind between the town's garrison and a hero standing in it: `to` 1 for into the hero's army.
   * `hero` says which, when more than one of yours is in town (the first of them otherwise).
   */
  | { t: 'shift'; p: number; town: number; kind: number; n: number; to: number; hero?: number }
  /**
   * Make `n` of a kind over into its better form, in a town whose dwelling raises that form, for the difference in
   * price: those a hero standing there leads (`hero`), or the garrison's.
   */
  | { t: 'makeover'; p: number; town: number; kind: number; n: number; hero?: number }
  /** Hire a hero at a town with a Tavern: `who` says which of those not yet hired (the next in line otherwise). */
  | { t: 'hire'; p: number; town: number; who?: number }
  /** The hero takes the next rank of a branch of its tree: 0 to 2 its class's own, 3 the road. */
  | { t: 'skill'; p: number; hero: number; pick: number }
  /** What the hero takes from the first chest it has waiting: gold (0) or experience (1). */
  | { t: 'chest'; p: number; hero: number; pick: number }
  /** The hero hands the artifact in `slot` to another of your heroes (`to`) standing where it stands. */
  | { t: 'hand'; p: number; hero: number; slot: number; to: number }
  /** The hero leaves the artifact in `slot` where it stands: in a town of yours, or in a barrow that is open. */
  | { t: 'drop'; p: number; hero: number; slot: number }
  /** The hero takes up the `i`th artifact lying where it stands. */
  | { t: 'pick'; p: number; hero: number; i: number }
  /** The hero learns a spell taught where it stands: by the Mages' Tower of a town of yours, or by a shrine. */
  | { t: 'learn'; p: number; hero: number; spell: number }
  /** Hire `n` of the creatures waiting at the dwelling the hero stands on. */
  | { t: 'enlist'; p: number; hero: number; n: number }
  /** At a Market in a town of yours: so many lots of one thing for another (`marketLot` in data.ts says what a lot is). */
  | { t: 'trade'; p: number; town: number; give: Res; take: Res; n: number }
  /** The hero puts a spell out of its mind, to make room for another. */
  | { t: 'forget'; p: number; hero: number; spell: number }
  /** The hero casts a spell of the road, now. */
  /** `to` is the town The Way Home leads to, by its place: the first of your towns when it is left out. */
  | { t: 'cast'; p: number; hero: number; spell: number; to?: number }
  /** The hero goes after a rival hero that is in sight, and keeps after it (`Hero.hunt`). */
  | { t: 'hunt'; p: number; hero: number; foe: number };

/** What happened in a day, in the order it happened: the screen plays it back, and the dusk report reads from it. */
export type DayEvent =
  | { t: 'step'; tick: number; hero: number; fx: number; fy: number; x: number; y: number }
  | { t: 'flag'; tick: number; hero: number; site: number; owner: number; was: number }
  | { t: 'chest'; tick: number; hero: number; site: number }
  | { t: 'barred'; tick: number; hero: number; site: number }
  | { t: 'arrive'; tick: number; hero: number }
  | { t: 'fight'; tick: number; fight: FightReport }
  | { t: 'fall'; tick: number; hero: number; back: number }
  | { t: 'town'; tick: number; site: number; owner: number; was: number }
  | { t: 'clear'; tick: number; hero: number; site: number; gold: number; crystal: number; lore?: number }
  /** A side has learnt what it was studying. */
  | { t: 'study'; tick: number; p: number; id: number }
  /** A band has come out of a lair in the night and sits at the crossroads (`site`). */
  | { t: 'band'; tick: number; site: number; lair: number; guards: Stack[] }
  /** The band at a crossroads (`camp`) has marked a mine: in `REALM.bandWaits` days it takes it, unless it is watched or the band broken. */
  | { t: 'marked'; tick: number; site: number; camp: number }
  /** A band has taken back a mine nobody watched: `was` flew its flag, and the band holds it now. */
  | { t: 'retaken'; tick: number; site: number; camp: number; was: number; guards: Stack[] }
  /** A hero took an artifact from a place; `last` if nothing is left there. */
  | { t: 'found'; tick: number; hero: number; site: number; item: number; last: boolean; lore?: number }
  /** A hero came to artifacts it had no room to carry: they lie there still. */
  | { t: 'full'; tick: number; hero: number; site: number }
  /** A hero came to a shrine: it learnt the spell, or (`learnt` false) had no room in its head for it. */
  | { t: 'shrine'; tick: number; hero: number; site: number; spell: number; learnt: boolean }
  /** A hero drank at a well. */
  | { t: 'well'; tick: number; hero: number; site: number }
  | { t: 'level'; tick: number; hero: number; lvl: number }
  | { t: 'income'; tick: number; p: number; gold: number; crystal: number; timber: number; iron: number }
  | { t: 'week'; tick: number; week: number }
  | { t: 'back'; tick: number; hero: number }
  | { t: 'out'; tick: number; p: number };

/** A hero as a battlefield knows it: `who` says which hero of its side it is, and so its class. */
export interface Lead {
  kind: Kind;
  lvl: number;
  skills: number[];
  /** Its ranks, for what a class's own ranks and capstones do on the field. */
  ranks?: number[];
  who?: number;
  /** What it has to cast with, and the battle spells it knows (indexes into `SPELLS`). */
  mana?: number;
  spells?: number[];
}

/** One company in a fight: a hero and the army under its banner, or soldiers nobody leads (a garrison, wild things). */
export interface FightPart {
  /** The hero's id, or -1. */
  hero: number;
  lead?: Lead;
  army: Stack[];
}

/** One side of a fight as it goes in: a seat on the battlefield (seat 0 stands on the left). */
export interface FightSeat {
  /** What its side has learnt (`src/realm/lore.ts`), if anything. */
  lore?: readonly number[];
  /** The side it belongs to, or -1 for wild things. */
  owner: number;
  /** The first of its heroes, or -1 if nobody leads it. */
  hero: number;
  people: Faction;
  /** Everyone on this side, whoever leads them: what the reports count. */
  army: Stack[];
  /** The same people by company: heroes that stand together fight as one host, and share out who is left. */
  parts: FightPart[];
  /** Its first hero as the battlefield knows it. */
  lead?: Lead;
  /** Blades and mail, and the level of the walls it stands behind (0 in the open). */
  arms: number;
  walls: number;
  /** The kinds of its soldiers that an order or a guild has honed, and hit harder for it. */
  honed?: number[];
  /** Percent of its fallen that get up if it wins: a Chapel of its side is near. */
  mend?: number;
  /** 1 if it falls back when the fight goes badly; -1 if there is nowhere for it to fall back to. */
  stance: number;
}

/** Everything a battle is made from: begin it twice and it is the same battle. */
export interface FightSetup {
  seats: [FightSeat, FightSeat];
  /** The seat that came to the other: it goes first of two as fast, in odd rounds. */
  first: number;
  /** The ground: a number for the place on the map, what the map has there, and the country's look. */
  place: number;
  ground: number;
  biome: number;
}

/** How a battle came out, whoever fought it. */
export interface Outcome {
  /** The seat that won, or -1 if nobody did. */
  winner: number;
  rounds: number;
  /** Whether the loser fell back with what it had left. */
  fled: boolean;
  after: [Stack[], Stack[]];
  /** Who is left of each company, in the order of each seat's `parts`, and the mana each of their heroes spent. */
  parts: [Stack[][], Stack[][]];
  spent: [number[], number[]];
}

export interface FightReport extends Outcome {
  /** Wild things that took the winner's banner afterwards: a hero with the way of beasts. */
  joined?: Stack[];
  /** Where on the map. */
  x: number;
  y: number;
  /** What it was over: a site's id, or -1 for two heroes meeting. */
  site: number;
  setup: FightSetup;
  /** Who of the winner's fallen got up again after (First aid). */
  mended: Stack[];
  /** What each of a seat's heroes learnt from it. */
  xp: [number, number];
}

/** A battle that has to be fought before the day can go on (`dayPlay`): what it is, where, and when in the day. */
export interface FightAsk { setup: FightSetup; x: number; y: number; site: number; tick: number }

export interface DayLog {
  day: number;
  events: DayEvent[];
}
