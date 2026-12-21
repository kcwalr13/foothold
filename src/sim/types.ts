// Core types for the Foothold rules engine. Everything in src/sim is pure and deterministic:
// whole-number maths only, no DOM, no Date, no Math.random.

/** Sub-units per map tile. Positions are whole numbers of sub-units. */
export const TILE = 256;
export const TICKS_PER_SEC = 10;

export const K = {
  // The Green Army.
  Worker: 1, Trooper: 2, Lancer: 3, Runner: 4, Tank: 5, Mortar: 6, Flak: 7, Gunship: 8, Jugger: 9,
  HQ: 20, Barracks: 21, Turret: 22, Refinery: 23, Factory: 24, Airfield: 25, Armory: 26, Heavy: 27,
  // The Dino Pack. An Egg is a dinosaur on its way: it sits by its Nest until it hatches.
  Gatherer: 10, Raptor: 11, Spitter: 12, Horn: 13, Ptero: 14, Bronto: 15, Rex: 16, Egg: 19,
  Nest: 30, Dig: 31, Den: 32, Wallow: 33, Roost: 34, BonePit: 35, Cave: 36, Volcano: 37,
  // The Castle Knights (M6 build 4): a medieval play set. Peasants build as Workers do; a Castle shoots for itself.
  Peasant: 60, Swordsman: 61, Archer: 62, Pikeman: 63, Knight: 64, Catapult: 65, Dragon: 66,
  Castle: 70, Mill: 71, Garrison: 72, Stable: 73, Workshop: 74, Smithy: 75, Lair: 76, Bastion: 77,
  /** The Realm's wild things (M7): nobody's people. They stand guard over what is worth having and fight whoever comes for it. */
  Goblin: 80, Wolf: 81, Brigand: 82, Ogre: 83,
  /**
   * More wild things (M8, gate 1), stronger ring by ring, each fighting by rules the battlefield already had:
   * Giant Spiders about a home; Trolls, Harpies and Wraiths in the marches; Giants (`HillGiant`: the tin Giant of
   * the old camps has the short name), Wyverns and Stone Golems in the deeps; and in the heart an Old Dragon
   * (`Wyrm`) on its hoard and a Lich with its host of Skeletons.
   */
  Spider: 84, Troll: 85, Harpy: 86, Wraith: 87, HillGiant: 88, Wyvern: 89, Golem: 90, Wyrm: 91, Lich: 92, Skeleton: 93,
  /** Neutral things on the map: Blocks, a battery pack, a watchtower. */
  Pile: 40, Cell: 41, Tower: 42,
  /** Classic's camps: tin guards that stand over a toy chest and shoot what comes near. They belong to nobody. */
  Sentry: 43, Giant: 44,
  /** Frenzy's heroes: one a side, steered by hand. */
  Captain: 50, Alpha: 51,
  /** The Castle Knights' hero. Classic only: the faction has no Frenzy round while Frenzy is on hold. */
  Champion: 53,
  /** Frenzy only. The Green Army's foot soldier with a fixed bayonet: its free unit, and it fights hand to hand. */
  Bayonet: 52,
  /** Frenzy only. Stands behind a base, brings in Blocks by itself, and is where upgrades are bought. */
  Collector: 28,
  /** Research, queued at the Armory or the Bone Pit like a unit. */
  Weapons: 100, Armour: 101, Claws: 102, Hide: 103,
  /** Frenzy only, bought on the spot at a Collector. Muster: the base turns out units faster. Haul: Collectors bring in more. */
  Muster: 104, Haul: 105,
  /** Frenzy only: the hero's own. Might: it and its abilities hit harder. Grit: more health. Tempo: abilities ready sooner. */
  Might: 106, Grit: 107, Tempo: 108,
  /**
   * Classic's research beyond Weapons and Armour, one level each, studied at the building that knows how
   * (`TECH` in data.ts says what each does). The Green Army's, then the Dino Pack's.
   */
  LongRifles: 110, Helmets: 111, BigLoads: 112, HeavyShells: 113, Afterburners: 114, Concrete: 115, FieldRepair: 116,
  AcidSpit: 117, SwiftFeet: 118, BigMouths: 119, ThickSkulls: 120, WideWings: 121, HotRock: 122, Mending: 123,
  /**
   * M6: a side's tier, raised twice at a Headquarters (or Nest). Two levels: tier 2, then tier 3. A building or
   * research item with `Def.tier` waits for it, and so do the second and third levels of Weapons and Armour.
   */
  TierG: 124, TierD: 125,
  /** M6's research for the second and third tiers: the Green Army's four, then the Dino Pack's. */
  Engines: 126, Sidearms: 127, Plate: 128, Rockets: 129,
  Legs: 130, Teeth: 131, Jaws: 132, Talons: 133,
  /** The Castle Knights' research: Blades and Mail are their Weapons and Armour; then their tier and the rest. */
  Blades: 134, Mail: 135, TierK: 136,
  Stonework: 137, Longbows: 138, Shields: 139, Handcarts: 140, Lances: 141, Oxen: 142, Fletching: 143, Whetstones: 144,
  Healers: 145, Barding: 146, Dragonfire: 147,
} as const;
export type Kind = (typeof K)[keyof typeof K];

export type Faction = 'green' | 'dino' | 'knight';

/**
 * The two ways to play. Classic: two sides, Workers, buildings, the long game. Frenzy: four corners, bases
 * that make their own units, a hero each, every side for itself. Battle (M7): no bases at all; two armies on a
 * field, each going for the other until one is gone. The Realm stages one whenever armies meet (`battle.ts`).
 */
export type Mode = 'classic' | 'frenzy' | 'battle';

/** Armour class. Counters work by class, so they hold across factions. */
export const C = { Light: 0, Armoured: 1, Air: 2, Structure: 3 } as const;
export type Cls = (typeof C)[keyof typeof C];

/** What a unit is doing. */
export const O = { Idle: 0, Attack: 1, Move: 2, Hold: 3 } as const;
export type OrderMode = (typeof O)[keyof typeof O];

/** Worker states. Recycled: on its way home to be taken back, its supply already free. */
export const W = { Idle: 0, ToPile: 1, Harvest: 2, ToHQ: 3, ToSite: 4, Build: 5, Recycled: 6 } as const;

export interface Def {
  kind: Kind;
  name: string;
  plural: string;
  /** A name short enough for a panel button. */
  short: string;
  cls: Cls;
  hp: number;
  /** Cost in Blocks. */
  cost: number;
  /** Cost in Batteries. */
  gas: number;
  /** Ticks to train or build. */
  time: number;
  supply: number;
  /** Sub-units per tick. 0 for buildings. */
  speed: number;
  /** Body radius in sub-units. */
  radius: number;
  /** Sight in tiles. */
  sight: number;
  /** Weapon range in sub-units; 0 means unarmed. */
  range: number;
  dmg: number;
  /** Ticks between shots. */
  cooldown: number;
  /** Damage percent against Light, Armoured, Air, Structure. */
  vs: readonly [number, number, number, number];
  /** Splash radius in sub-units; 0 for a single target. Others in the blast take a share of the damage. */
  splash: number;
  /** Can't fire at anything closer than this, in sub-units. */
  minRange: number;
  /** Ticks it must stand still before firing. */
  setup: number;
  /** Flies: ignores terrain and walls, and only weapons that hit Air can touch it. */
  air: boolean;
  /** Fights with teeth, horns or feet: it must reach what it attacks, and high ground lends it no range. */
  melee: boolean;
  /** Extra speed, in sub-units per tick, while it closes on something it means to hit. */
  charge: number;
  /** Goes for Workers first. */
  raider: boolean;
  /** A camp's guard: it belongs to nobody, never moves, and shoots whatever comes within reach. */
  guard: boolean;
  /** How many come out of one egg. */
  brood: number;
  /** Footprint in tiles (buildings and piles). */
  size: number;
  /** Building that trains this unit. */
  madeAt?: Kind;
  /** Buildings that must all exist before this can be built or trained. */
  needs: readonly Kind[];
  /** Classic: the tier a side must have reached to build or study this (1 for most things). */
  tier: number;
  /** Supply cap this building provides. */
  provides: number;
  /** Research: how many levels it has. */
  levels: number;
  building: boolean;
  /** A Frenzy hero: one a side, in a group of its own, with levels and abilities. */
  hero: boolean;
}

export interface Entity {
  id: number;
  kind: Kind;
  /** The side it belongs to (0 or 1; 0 to 3 in Frenzy), or -1 for neutral things. */
  owner: number;
  x: number;
  y: number;
  /** Where it stood when this tick's moves began. Every unit judges the others by this, so the order units are moved in favours no one. */
  px: number;
  py: number;
  /** How far its neighbours have pushed it this tick, added up before anyone is moved. */
  qx: number;
  qy: number;
  hp: number;
  /** Facing as a rough direction vector (render only, still whole numbers). */
  fx: number;
  fy: number;

  // Units
  /** Army group 0..3, or -1 (workers, buildings). */
  group: number;
  mode: OrderMode;
  /** Order destination (sub-units). */
  dx: number;
  dy: number;
  /** Where an idle unit returns to after chasing. */
  ax: number;
  ay: number;
  /** Attack target id, 0 for none. */
  tgt: number;
  /** Ticks until the weapon can fire again. */
  cd: number;
  /** Cached "straight line is clear" flag and the tick it was checked. */
  los: boolean;
  losTick: number;
  /** True once a unit has reached its order destination. */
  arrived: boolean;
  /** Ticks since it last moved under its own power. */
  still: number;
  /** Hundredths of a point of damage carried over to this unit's next shot. */
  frac: number;

  // Workers
  ws: number;
  carry: number;
  /** What the load is: 0 Blocks, 1 Batteries. */
  cargo: number;
  pile: number;
  site: number;
  timer: number;

  // Buildings
  built: boolean;
  progress: number;
  queue: Kind[];
  qprog: number;
  /**
   * Classic's research, queued at this building apart from what it trains: a Barracks studies Long Rifles and
   * trains Troopers at the same time. The first is under way, `sprog` ticks into it.
   */
  studies: Kind[];
  sprog: number;
  /** Worker id building this site; -1 for a Dino building, which a Gatherer has become and which grows by itself. */
  builder: number;

  // Piles
  amount: number;
  busy: number;

  // Nests
  /** Eggs laid and waiting to be hatched. */
  eggs: number;

  // Frenzy
  /** A hero's level, 1 to 10; 0 for everything else. */
  lvl: number;
  /** Stunned until this tick: it neither moves nor fights. */
  daze: number;
  /** Rallied until this tick: it moves and shoots faster. */
  haste: number;
  /** The tick on which a called-up unit goes home; 0 for a unit that stays. */
  ttl: number;
  /** The side that brought it down, or -1: set on the tick it falls. */
  by: number;
  /** A hero's Grit, 0 to 3, as its side has bought it: more health. 0 for everything else. */
  grit: number;
  /** The tick it was last hurt: mending waits until it has been left alone a while. */
  hurt: number;
  /** Classic: a hero that leads an army has that army's number here (1 to 3); 0 for everything else. Its level is `lvl`. */
  lead: number;
  /** A Classic hero's experience toward its next level. */
  xp: number;
  /** 1 while it is on its way to join its army's hero, and takes no other order until it gets there. */
  join: number;
  /** 1 while a Reserve unit is out answering an attack on its side's bases; it goes back to (`gx`, `gy`) after. */
  guard: number;
  gx: number;
  gy: number;
  /** A camp's guard: the camp it stands over, plus one. 0 for everything else. */
  camp: number;
  /** The tick a camp's guard last hurt this unit: for a little while after, it may turn on the guards. */
  riled: number;
  /** A Classic hero's skills: how many times it has picked each (`SKILLS` in data.ts). Empty for everything else. */
  skills: number[];
  /**
   * How many soldiers this figure stands for (a battle of the Realm, M8): 1, but in a battle too big for its
   * field, where each figure is several. Its health is theirs together, it hits as hard as those of them still
   * standing (`standing`), and `survivors` counts them.
   */
  many: number;
  /** What a leader is known for: which of `SPECS` its own company fights by while it stands. 0 for none, and for everything else. */
  spec: number;
  /**
   * The spell a leader strikes with in a battle: which of `STRIKES`, or 0 for none (and for everything else).
   * `spellAt` is 0 until it is cast, then the tick it lands on, then -1; `sx`, `sy` is where it was aimed, and
   * `stgt` the one it was aimed at, for a spell that follows its mark.
   */
  spell: number;
  spellAt: number;
  sx: number;
  sy: number;
  stgt: number;
}

/** A Classic hero that has fallen, waiting to come back at a Headquarters. */
export interface Benched {
  kind: Kind;
  lvl: number;
  /** The army it leads, 0 to 2. */
  group: number;
  /** The tick it comes back on, and where it fell. */
  back: number;
  x: number;
  y: number;
  /** The skills it had picked. */
  skills: number[];
}

export interface GroupState {
  mode: OrderMode;
  x: number;
  y: number;
}

export interface Ghost {
  id: number;
  kind: Kind;
  owner: number;
  x: number;
  y: number;
}

export interface Stats {
  gathered: number;
  gathered2: number;
  spent: number;
  trained: number;
  lostUnits: number;
  lostBuildings: number;
  killedUnits: number;
  killedBuildings: number;
  firstAttackTick: number;
  /** Classic: Blocks and Batteries out of camps' chests, and Blocks paid by Watchtowers. */
  loot: number;
  flagPay: number;
}

export interface Player {
  id: number;
  faction: Faction;
  /** Out of the match: its last Headquarters or Nest has fallen. */
  out: boolean;
  blocks: number;
  /** Batteries. */
  gas: number;
  /**
   * Percent more Blocks and Batteries on every load its Workers bring in: 0, except for a Brutal opponent
   * (`RULES.brutalBonus`). What a load earns past whole numbers is kept, in hundredths, in `bonusLeft`
   * (Blocks, then Batteries), so nothing is lost to rounding and nothing is a fraction.
   */
  bonus: number;
  bonusLeft: [number, number];
  /**
   * In a battle: the kinds of this side's soldiers that hit `RULES.honed` percent harder (a town's order or
   * guild has seen to their arms). Empty for everyone else, and then it changes nothing.
   */
  honed: number[];
  /** Research levels: weapons and armour, 0 to 3. */
  weapons: number;
  armour: number;
  /** Classic's other research, by kind less 100: 1 once studied (`techLevel` reads it). */
  tech: number[];
  /** Classic: heroes that have fallen and are on their way back. */
  bench: Benched[];
  /** Classic: where this side's buildings and Workers were lately hurt. The Reserve answers these by itself. */
  alarms: { x: number; y: number; tick: number }[];
  supply: number;
  cap: number;
  /** New units join this group. */
  rally: number;
  /** Unit kinds set to keep training. */
  repeat: Kind[];
  groups: GroupState[];
  /** 1 where this player can see the ground right now, per tile. High ground hides from low ground. */
  vis: Uint8Array;
  /** 1 where this player can see flyers right now: sight with height ignored. */
  visAir: Uint8Array;
  /** 1 where this player has ever seen, per tile. */
  explored: Uint8Array;
  /** Enemy buildings this player remembers. */
  seen: Map<number, Ghost>;
  stats: Stats;
  /** Classic: how much faster each army marches for its hero's Logistics, in percent. Worked out afresh every tick. */
  march: number[];

  // Frenzy. In Frenzy `repeat` is the mix the base makes, in turn.
  /** Unit kinds this side may put in its mix. */
  unlocked: Kind[];
  /** Muster level, 0 to 3: how fast the base works. */
  muster: number;
  /** Haul level, 0 to 4: how much each Collector brings in. */
  haul: number;
  /** The hero's upgrades, 0 to 3 each. */
  might: number;
  grit: number;
  tempo: number;
  /** Work the base has done toward its next unit, in tenths of a Block of worth. */
  bank: number;
  /** How many units the base has turned out: which of the mix comes next. */
  turn: number;
  /** The hero: its entity id while it stands (0 while it is down), its level and experience. */
  hero: number;
  heroLvl: number;
  heroXp: number;
  /** The tick on which a fallen hero comes back; 0 while it stands. */
  heroBack: number;
  /** For each ability, the tick from which it can be used again. */
  cds: number[];
}

export type Command =
  | { t: 'build'; p: number; kind: Kind; tx: number; ty: number }
  | { t: 'cancel'; p: number; id: number }
  | { t: 'train'; p: number; kind: Kind }
  | { t: 'research'; p: number; kind: Kind }
  | { t: 'repeat'; p: number; kind: Kind; on: boolean }
  | { t: 'order'; p: number; group: number; mode: OrderMode; x: number; y: number }
  | { t: 'assign'; p: number; from: number; to: number; kind: number; count: number }
  | { t: 'rally'; p: number; group: number }
  /** Frenzy: pay once for the right to put a unit in the mix. */
  | { t: 'unlock'; p: number; kind: Kind }
  /** Frenzy: the hero uses ability `slot` (0 to 2), at a point if the ability takes one. */
  | { t: 'cast'; p: number; slot: number; x: number; y: number }
  /** Classic only: the side gives the match up, and the other wins it. */
  | { t: 'concede'; p: number }
  /** Classic only: send `n` Workers home to be taken back; the rules pick the ones with least to do. */
  | { t: 'recycle'; p: number; n: number }
  /** Classic: the hero of army `army` (0 to 2) takes the first (0) or second (1) of the two skills its next pick offers. */
  | { t: 'skill'; p: number; army: number; pick: number };

export type GameEvent =
  | { t: 'shot'; from: number; to: number; kind: Kind; x1: number; y1: number; x2: number; y2: number; owner: number }
  /** A leader has cast a spell that strikes (`STRIKES[strike]`): from where it stands to where it will land, `delay` ticks from now. */
  | { t: 'spell'; from: number; owner: number; strike: number; x1: number; y1: number; x2: number; y2: number; r: number; delay: number }
  /** That spell has landed. */
  | { t: 'struck'; owner: number; strike: number; x: number; y: number; r: number }
  | { t: 'death'; kind: Kind; owner: number; x: number; y: number; fx: number; fy: number }
  | { t: 'hurt'; owner: number; x: number; y: number; kind: Kind }
  | { t: 'done'; owner: number; kind: Kind; x: number; y: number }
  | { t: 'refused'; p: number; why: string }
  /** A hero used an ability: from where it stood to where it pointed (the same place for one that takes no target). */
  | { t: 'cast'; owner: number; hero: Kind; slot: number; x1: number; y1: number; x2: number; y2: number; r: number; delay: number }
  /** An ability went off here. */
  | { t: 'blast'; owner: number; hero: Kind; slot: number; x: number; y: number; r: number }
  | { t: 'level'; owner: number; level: number; x: number; y: number; group?: number }
  /** A hero fell (`up` false) or came back. In Classic `group` says which army's. */
  | { t: 'hero'; owner: number; up: boolean; x: number; y: number; back: number; group?: number }
  /** A recycled Worker was taken back at a Headquarters, and gave back this many Blocks. */
  | { t: 'recycled'; owner: number; kind: Kind; x: number; y: number; amount: number }
  /** Blocks paid to a side for something it brought down. */
  | { t: 'bounty'; owner: number; amount: number; x: number; y: number }
  /** A side is out of the match, and who put it out (-1 for nobody). */
  | { t: 'out'; owner: number; by: number }
  /** Frenzy's overtime has begun: every base but the middle-holder's starts to crumble. */
  | { t: 'overtime' }
  /** A camp's last guard fell and its chest went to `owner` (-2: shared between the two sides). */
  | { t: 'loot'; owner: number; camp: number; x: number; y: number; blocks: number; gas: number }
  /** A Watchtower flies `owner`'s flag now; `was` flew there before (-1 for none). */
  | { t: 'flag'; owner: number; was: number; x: number; y: number }
  /** A hero picked a skill (an index into `SKILLS`). */
  | { t: 'skill'; owner: number; group: number; skill: number; x: number; y: number }
  /** A Watchtower paid its holder. */
  | { t: 'pay'; owner: number; amount: number; x: number; y: number };

/** A camp in a match: tin guards over a toy chest. */
export interface Camp {
  id: number;
  /** Where the chest stands, in sub-units. */
  x: number;
  y: number;
  tier: number;
  turn: number;
  /** Guards still standing. */
  left: number;
  /** Harm each side has done its guards: the chest goes to the side that did the most. */
  harm: number[];
  /** Who took the chest: -1 while it is guarded, a side, or -2 when two sides shared it. */
  taken: number;
  /** Guards keep to themselves until one is hurt: they shoot until this tick, and each new hurt puts it off again. */
  wake: number;
}

export interface BaseSite {
  id: number;
  name: string;
  /** Top-left tile of the Headquarters footprint that fits this site. */
  hx: number;
  hy: number;
  piles: { tx: number; ty: number; amount: number }[];
  /** Battery packs: top-left tile of each two-by-two pack. */
  cells: { tx: number; ty: number; amount: number }[];
  /** The side that starts here if it is a main: 0 or 1, or 0 to 3 on a four-cornered map. */
  side: number;
  /** 0 main, 1 natural, 2 third, 3 rich. */
  tier: number;
}

export interface GameMap {
  name: string;
  /** How many sides the map seats: 2, each the other turned half a circle, or 4, each the last turned a quarter. */
  seats: number;
  w: number;
  h: number;
  /** 1 where terrain is impassable. */
  rock: Uint8Array;
  /** 1 where the ground is high: it outranges low ground and can't be seen from below. */
  high: Uint8Array;
  bases: BaseSite[];
  /** Watchtowers: whoever alone stands beside one sees the country around it. */
  towers: { tx: number; ty: number }[];
  /**
   * Classic's camps, by the tile the toy chest stands on. `tier` 0 to 2 is how well it is guarded and how much
   * it holds; `turn` is 0 or 2, a camp and its twin on the far side of the map being each other turned half a circle.
   */
  camps: { tx: number; ty: number; tier: number; turn: number }[];
  /** Frenzy: what each side starts with beside its base. Top-left tiles for the Turrets and the Collectors; sub-units for the hero. */
  posts: { side: number; turrets: { tx: number; ty: number }[]; collectors: { tx: number; ty: number }[]; hero: { x: number; y: number } }[];
  /** Decoration for the renderer, in tile coordinates. */
  roads: { x: number; y: number }[][];
  labels: { text: string; x: number; y: number; rot: number; small?: boolean }[];
}
