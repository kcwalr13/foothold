import { type Kind } from '../kinds';
// Battles by turns (Kyle, Dec 22, 2026: "I'd like to make combat turn based so that battlefield strategy, spells,
// etc become important"). Everything in src/hex is pure and deterministic: a battle is its setup and the commands
// given in it, and the same two are the same battle on every phone. There are no dice (Kyle, Dec 23).

/** What a hex of the field is. */
export const HG = {
  Open: 0,
  /** Nobody walks through it and nothing is shot across it. */
  Rock: 1,
  /** Whoever stands in it is in cover: what is shot at them does a third less. */
  Woods: 2,
  /** Twice the pace to cross. */
  Marsh: 3,
  /** Whoever shoots from it shoots three hexes further before the shot is spent. */
  Rise: 4,
  /** A town's wall, and its gate: closed to whoever storms it until broken down. */
  Wall: 5,
  Gate: 6,
  /** The ditch before a wall: it stops whoever steps into it, and they are struck harder there. */
  Ditch: 7,
} as const;

/** One kind of creature on the field, however many of them there are: one figure with a number on it. */
export interface Band {
  id: number;
  side: number;
  kind: Kind;
  /** How many still stand, how many there were, and the health of the one in front. */
  n: number;
  n0: number;
  hp: number;
  at: number;
  /** Whether it has had its turn this round, whether it has put it off, and whether it stands on guard until its next. */
  done: boolean;
  waited: boolean;
  guard: boolean;
  /** Whether it has struck back this round. */
  back: boolean;
  /** Rounds left of what has been cast on it, this one counted. */
  fury: number;
  stone: number;
  haste: number;
  mire: number;
  daze: number;
  /** Held in a web: it cannot leave its hex on its next turn. */
  web: boolean;
  /** How much more it is hurt by everything, in the hundred: acid, for the rest of the battle. */
  acid: number;
  /** Harm it takes at the start of each of its turns, and for how many more of them. */
  venom: number;
  venomFor: number;
  /** Hexes further it goes than its kind does, all battle long: under a hero with light feet. */
  quick: number;
  /** Called onto the field by a spell: gone when the battle is. */
  called: boolean;
}

/** A shell in the air: where it comes down as the next round begins, whose it is, and what it does. */
export interface Shell { at: number; side: number; kind: Kind; harm: number }

/** A hero at the edge of the field: it is not struck, and casts one spell a round for its side. */
export interface Caster {
  /** The hero's id in the realm (or -1 in a practice battle), its level, what it can cast with, and what it knows (`HEX_SPELLS`, by key). */
  hero: number;
  lvl: number;
  mana: number;
  spells: string[];
}

/** What a side brings to a battle that is not a creature: worked out once, from its heroes and its towns. */
export interface Backing {
  /**
   * What its realm has learnt that the field goes by (`src/realm/lore.ts`): percent less harm from towers and blows
   * fewer that walls stand when it storms; blows more they stand and percent harder its towers hit when it holds; its
   * turn first at equal pace; mana less for every spell; and hexes further for a kind.
   */
  lore?: { towers: number; breach: number; stone: number; archers: number; eager: boolean; thrift: number; quick: Readonly<Record<number, number>> };
  /** The capstones its heroes have between them that act on the field (`Cap` in src/realm/trees.ts). */
  caps?: readonly string[];
  casters: Caster[];
  /** Percent its soldiers hit harder by, and are hurt less by. */
  hit: number;
  ward: number;
  /** Kinds that hit harder still, and by how much; and hexes further some kinds shoot at full harm. */
  gifts: Record<number, number>;
  reach: Record<number, number>;
  /** 1 if its captain falls back when the battle goes badly; -1 if it cannot fall back at all (wild things, a town's defenders). */
  stance: number;
}

export interface Battle {
  /** What each hex is. A broken wall is open ground. */
  ground: number[];
  /** Blows a wall or a gate still takes, by hex; rounds of thorns left on a hex. */
  wall: number[];
  thorns: number[];
  bands: Band[];
  backs: [Backing, Backing];
  shells: Shell[];
  /** The side that came to the other: it goes first on a tie in odd rounds, and the other in even ones. */
  first: number;
  /** The side behind walls, or -1; how good they are (1 to 3); and what each of its towers does. */
  holds: number;
  walls: number;
  tower: number;
  round: number;
  /** The band whose turn it is, or -1. */
  now: number;
  /** Whether each side has cast this round, and whether it has given its battle over to be lost (falling back). */
  cast: [boolean, boolean];
  /** Whether a side that may cast twice a round has cast the first of the two. */
  again: [boolean, boolean];
  /** The round in which somebody was last hurt: nobody hurt for long enough, and both go home. */
  hurt: number;
  next: number;
  /** -1 while it goes on; otherwise 0 or 1 for the side that won, or 2 for nobody. */
  over: number;
  fled: boolean;
}

/** What is told to a battle, by the side whose turn it is. */
export type Cmd =
  /** Go to a hex, and that is the turn. */
  | { t: 'go'; to: number }
  /** Go to a hex (or stay) and strike the enemy, or the wall, beside it. */
  | { t: 'hit'; to: number; at: number }
  /** Shoot at the hex: from where it stands, or (those who can) from where it goes first. */
  | { t: 'shoot'; at: number; to?: number }
  | { t: 'wait' }
  | { t: 'guard' }
  /** One of its heroes casts a spell. The turn goes on. `on` is a second hex, for a spell that moves something. */
  | { t: 'cast'; who: number; spell: string; at: number; on?: number }
  | { t: 'flee' };

export type Blow = 'strike' | 'back' | 'shot' | 'sweep' | 'breath' | 'burst' | 'trample' | 'spell' | 'tower' | 'shell' | 'venom' | 'scald';

/** What happened, in order: the screen shows it, and nothing in the rules reads it. */
export type Ev =
  | { t: 'round'; n: number }
  | { t: 'move'; id: number; path: number[]; fly: boolean }
  /** `from` is the band that did it, or -1; `x` the hex it came from, for what no band did. */
  | { t: 'harm'; how: Blow; from: number; id: number; harm: number; fell: number; left: number }
  | { t: 'gone'; id: number; at: number }
  | { t: 'shot'; id: number; at: number }
  | { t: 'mark'; id: number; at: number }
  | { t: 'shell'; at: number }
  | { t: 'tower'; from: number; at: number }
  | { t: 'push'; id: number; to: number }
  | { t: 'mend'; id: number; up: number; how: 'spell' | 'troll' }
  | { t: 'raise'; id: number; n: number }
  | { t: 'state'; id: number; what: 'wait' | 'guard' | 'web' | 'acid' | 'venom' | 'dazed' | 'held' }
  | { t: 'cast'; side: number; who: number; spell: string; at: number; on: number; ids: number[] }
  | { t: 'called'; id: number; at: number }
  | { t: 'ram'; at: number; left: number }
  | { t: 'breach'; at: number; left: number }
  | { t: 'flee'; side: number }
  | { t: 'over'; won: number };
