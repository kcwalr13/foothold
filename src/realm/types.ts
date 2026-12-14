// The Realm (M7): the slow game. You rule a town at the edge of a realm; each morning you decide, and the day
// plays out by itself. Everything in src/realm is pure and deterministic, like src/sim: whole numbers only,
// no DOM, no Date, no Math.random. A game is its seed plus the orders given each morning.
import type { Faction, Kind } from '../sim/types';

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
} as const;
export type SiteKind = (typeof ST)[keyof typeof ST];

/** So many of one kind of creature. An army, a garrison and a guard are each a few of these. */
export interface Stack {
  kind: Kind;
  n: number;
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
  /** How many times it has picked each skill. */
  skills: number[];
  /** Where it has been told to go, or -1: it keeps walking there, day after day, until it arrives. */
  gx: number;
  gy: number;
  /**
   * Whether that place had never been seen when it was named. A hero sent into the fog does not start a fight
   * it was not sent to: if a fight turns out to wait there, it draws up beside the place instead.
   */
  fog: boolean;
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
}

export interface Side {
  id: number;
  people: Faction;
  gold: number;
  crystal: number;
  /** 1 where this side has ever seen, and where it sees now, per tile. */
  seen: Uint8Array;
  vis: Uint8Array;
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
  /** Hire a hero at a town with a Tavern: `who` says which of those not yet hired (the next in line otherwise). */
  | { t: 'hire'; p: number; town: number; who?: number }
  /** The hero takes the first (0) or second (1) of the two skills its next pick offers. */
  | { t: 'skill'; p: number; hero: number; pick: number }
  /** What the hero takes from the first chest it has waiting: gold (0) or experience (1). */
  | { t: 'chest'; p: number; hero: number; pick: number }
  /** The hero hands the artifact in `slot` to another of your heroes (`to`) standing where it stands. */
  | { t: 'hand'; p: number; hero: number; slot: number; to: number }
  /** The hero leaves the artifact in `slot` where it stands: in a town of yours, or in a barrow that is open. */
  | { t: 'drop'; p: number; hero: number; slot: number }
  /** The hero takes up the `i`th artifact lying where it stands. */
  | { t: 'pick'; p: number; hero: number; i: number };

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
  | { t: 'clear'; tick: number; hero: number; site: number; gold: number; crystal: number }
  /** A hero took an artifact from a place; `last` if nothing is left there. */
  | { t: 'found'; tick: number; hero: number; site: number; item: number; last: boolean }
  /** A hero came to artifacts it had no room to carry: they lie there still. */
  | { t: 'full'; tick: number; hero: number; site: number }
  | { t: 'level'; tick: number; hero: number; lvl: number }
  | { t: 'income'; tick: number; p: number; gold: number; crystal: number }
  | { t: 'week'; tick: number; week: number }
  | { t: 'back'; tick: number; hero: number }
  | { t: 'out'; tick: number; p: number };

/** One company in a fight: a hero and the army under its banner, or soldiers nobody leads (a garrison, wild things). */
export interface FightPart {
  /** The hero's id, or -1. */
  hero: number;
  /** The hero as the battlefield knows it: `who` says which hero of its side it is, and so its class. */
  lead?: { kind: Kind; lvl: number; skills: number[]; who?: number };
  army: Stack[];
}

/** One side of a fight as it goes in: a seat on the battlefield (seat 0 stands on the left). */
export interface FightSeat {
  /** The side it belongs to, or -1 for wild things. */
  owner: number;
  /** The first of its heroes, or -1 if nobody leads it. */
  hero: number;
  people: Faction;
  /** Everyone on this side, whoever leads them: what the reports count. */
  army: Stack[];
  /** The same people by company: heroes that stand together fight together, each leading its own. */
  parts: FightPart[];
  /** Its first hero as the battlefield knows it. */
  lead?: { kind: Kind; lvl: number; skills: number[]; who?: number };
  /** Blades and mail, and a town's towers standing with it. */
  arms: number;
  towers: number;
  /** 1 if it falls back when the fight goes badly. */
  stance: number;
}

/** Everything a battle is made from: stage it twice and it is fought the same way twice. */
export interface FightSetup {
  seed: number;
  seats: [FightSeat, FightSeat];
}

export interface FightReport {
  /** Where on the map. */
  x: number;
  y: number;
  /** What it was over: a site's id, or -1 for two heroes meeting. */
  site: number;
  setup: FightSetup;
  /** The seat that won, or -1 if neither was left standing or time ran out. */
  winner: number;
  ticks: number;
  /** Whether the loser fell back with what it had left. */
  fled: boolean;
  /** Who was left of each seat when it ended, and who of the winner's fallen got up again after (First aid). */
  after: [Stack[], Stack[]];
  /** The same by company, in the order of each seat's `parts`. */
  parts: [Stack[][], Stack[][]];
  mended: Stack[];
  /** What each of a seat's heroes learnt from it. */
  xp: [number, number];
}

export interface DayLog {
  day: number;
  events: DayEvent[];
}
