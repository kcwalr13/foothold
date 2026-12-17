// Countries made from a seed (M8, gate 1): a square of regions walled off from one another by mountains and
// rivers, with a few guarded ways between them, richer and worse guarded the further in. Like a map drawn by hand
// it is made with whole numbers only and every stroke is made twice, turned half a circle about the middle tile,
// so two rulers have the same country to cross.
import { LAIR_ROWS } from './data';
import { Draft, greywater, realmMap, speck } from './map';
import { BIO, GR, ST, type RealmMap, type RegionDef, type SiteKind } from './types';

/** A size of country. */
export interface Country {
  key: string;
  name: string;
  /** One line for the menu. */
  says: string;
  /** Tiles a side: odd, so there is a middle tile. */
  side: number;
  /** How many regions: odd, the heart and pairs. */
  regions: number;
  /** How many pairs of towns that are nobody's stand in its deeps, each pair of another people (`PLAYABLE`, from where the seed says). */
  holds: number;
}

export const COUNTRIES: readonly Country[] = [
  { key: 'L', name: 'A large country', says: 'Thirteen regions, walled off from one another. A long game: an evening or two.', side: 97, regions: 13, holds: 2 },
  { key: 'H', name: 'A huge country', says: 'Twenty-one regions. A game for several sittings.', side: 129, regions: 21, holds: 3 },
];

/** The rings a region can be in. */
export const RING = { Home: 0, Marches: 1, Deeps: 2, Heart: 3 } as const;
export const RING_NAMES: readonly string[] = ['Home', 'The marches', 'The deeps', 'The heart'];

const GEN = 'gen1';
/** The id of a country: its size and its seed. `mapOf` makes it again from that. */
export const countryId = (key: string, seed: number): string => `${GEN}-${key}-${seed}`;

/** The map an id names: one drawn by hand, or a country made from a seed. */
export function mapOf(id: string): RealmMap {
  const m = /^gen\d+-([A-Z])-(\d+)$/.exec(id);
  if (!m) return realmMap(id);
  return country(m[1]!, Number(m[2]));
}

/** Whole-number dice: the same on every device. */
function dice(seed: number): (n: number) => number {
  let a = seed | 0;
  return (n) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}

/** Noise that changes slowly: -500 to 499, the same value over about `g` tiles. */
function smooth(x: number, y: number, g: number, seed: number): number {
  const gx = Math.floor(x / g), gy = Math.floor(y / g), fx = x - gx * g, fy = y - gy * g;
  const v = (i: number, j: number) => speck(gx + i, gy + j, seed) - 500;
  const top = v(0, 0) * (g - fx) + v(1, 0) * fx, bot = v(0, 1) * (g - fx) + v(1, 1) * fx;
  return Math.trunc((top * (g - fy) + bot * fy) / (g * g));
}

// Names. A place and its twin across the country have names of their own.
/** What a town that is nobody's is called, by the people who built it (in `PLAYABLE`'s order): two to a pair. */
const HOLDS: readonly (readonly string[])[] = [
  ['Kingsbridge', 'Highmoor', 'Ravenhold', 'Eastmarch Keep'],
  ['Mossfang Hollow', 'Amberclaw Hollow', 'Stillwater Hollow', 'Sunken Hollow'],
  ['Hammerdeep', 'Ironhearth', 'Stonegate', 'Deepanvil'],
];

/** What a dwelling is called, by who lives there (`DWELLINGS` in data.ts, in its order): the place and its twin. */
const DWELLING_NAMES: readonly (readonly [string, string])[] = [
  ['the Boar Pens', 'Tuskhall'],
  ['the Bolt Works', "Stringers' Yard"],
  ['the Gyro Sheds', 'Rotor Row'],
  ['the Wolf Kennels', "Packmaster's Yard"],
  ['the Ogre Moot', 'Bigfist Hall'],
  ['the Harpy Cotes', 'Featherfall Loft'],
];

/** What a lair is called, by who lives there (its row of `GUARDS`). */
const LAIRS: Readonly<Record<number, readonly string[]>> = {
  30: ['the Wolfwood', 'Greyfang Hollow', 'the Howling Dell', "Fenrick's Wood", 'the Pale Thicket', 'Moonbay Hollow'],
  31: ["the Brigands' Hold", 'Cutpurse Keep', 'the Hanged Oak', "Red Jack's Camp", 'the Broken Toll', 'Gallows Rest'],
  32: ['the Harpy Roost', 'Shriek Crag', 'the Feathered Stair', 'Carrion Heights', 'the Wailing Spire', 'Talon Rock'],
  36: ['the Ogre Dens', 'Gristle Hole', 'the Bone Kitchens', 'Maulhome', 'the Stew Pits', 'Grumble Deep'],
  37: ['the Troll Caves', 'Boulder Hollow', 'the Cracked Stair', 'Mosstooth Cave', 'the Rolling Stones', 'Under-the-Hill'],
  38: ['the Wraith Barrows', 'the Hollow Downs', 'Gravemist', 'the Sighing Stones', 'Candle Hollow', 'the Long Dark'],
};

const NAMES = {
  snow: ['Frostmarch', 'the Winterfells', 'Hoarwold', 'Rimeholt', 'the White Reach', 'Icemere', 'Stormfell', 'the Pale Downs', 'Wintermoor', 'Snowmantle', 'Coldharrow', 'the Glass Hills'],
  meadow: ['Greenholm', 'the Long Meadows', 'Alderwold', "Miller's Dale", 'Larkfield', 'the Summer Lea', 'Willowmere', 'Hartsdown', 'Applegarth', 'the Bright Weald', 'Fallowmead', 'Oxbow Vale', 'Honeycombe', 'the Shepherd Hills'],
  heath: ['the Southern Heath', 'Emberdown', 'the Tawny Moors', 'Dustwold', 'Thornreach', 'the Red Barrens', 'Gorsefell', 'Sunscar', 'Ashlow', 'the Brackenlands', 'Kilnmoor', 'the Copper Hills'],
  heart: ['the Old Kingdom', 'the Crownlands', 'the Kingsmoot', 'the High Seat'],
  land: [['Elden', 'Harrow', 'Carro', 'Oster', 'Vanta', 'Mourn', 'Brae', 'Wester', 'Alder', 'Rhud', 'Tarn', 'Lorn', 'Ever', 'Dunn', 'Hale', 'Merro', 'Skara', 'Yarrow'], ['mark', 'dale', 'moor', 'wold', 'reach', 'land', 'mere', 'shire', 'fell', 'holt']],
  gold: [
    'Hollow Hill Mine', 'Redgate Mine', 'Deepdelve', 'Stonecut', 'Brightseam', 'Fairlode', 'Longshaft', 'Kettle Hill Mine', "Old Hob's Mine", 'Goldwater', 'Greystone Mine', 'Foxhole Mine',
    'the Black Pit', 'Sevenstar Mine', 'Ramshead Mine', 'Coppergate', 'Farthing Mine', 'Yellowrock', 'Hammerfall', 'Dunmore Mine', 'Pennywell', "Tinker's Lode", 'Molesend', 'the Lucky Vein',
    'Crookshaft', 'Saltmarsh Mine', 'Windlass Hill', 'Gallowdelve',
  ],
  crystal: [
    'Frostvein', 'Emberglass', 'Starfall', 'Glimmerdeep', 'Moonshard', 'Dawnspar', 'Hushlight', 'the Singing Cave', 'Rimeglass', 'Sunshard', 'Deepgleam', 'the Mirror Vault',
    'Palefire', 'Skyglass', 'Wraithspar', 'the Glass Garden', 'Coldlight', 'Brightwater Cave', 'Nightspar', 'the Prism',
  ],
  lookout: [
    'Watch Knoll', 'Beacon Rise', "Crow's Seat", 'High Cairn', 'Windy Tor', 'Gallows Hill', "Hawk's Perch", 'Lantern Rock', 'the Old Watch', 'Sentinel Hill', 'Eagle Crag', 'the Long View',
    "Warden's Tor", 'Kestrel Height', 'Signal Mound', 'the Grey Finger', "Herald's Knoll", 'Farsight Stone', 'Raven Top', 'the Bare Crown',
  ],
  way: [
    'Raven', 'Wolf', 'Iron', 'Stone', 'Old', 'Broken', "King's", 'Toll', "Giant's", 'Eagle', 'Thorn', 'Black', 'Red', 'High', 'Low', 'Windy', 'Silent', 'Hollow', 'Crooked', 'Long',
    'Frost', 'Ember', "Hag's", "Beggar's", "Maiden's", "Hunter's", "Shepherd's", "Miller's", "Widow's", "Thief's", 'Mossy', 'Hanging',
  ],
  timber: [
    'Alderwood Mill', 'Oakshade Mill', 'the Long Saw', 'Birchwater Mill', "Carver's Mill", 'Greenbough Mill', 'the Old Sawpit', 'Ashfall Mill', 'Elmgate Mill', 'Rookwood Mill',
    'Twin Wheels', 'Hazelford Mill', 'the Splitting Yard', 'Pinecleft Mill', 'Wainwood Mill', "Joiner's Rest", 'Larchfell Mill', 'Mossbank Mill', 'the Plank Yard', 'Beechlow Mill',
    'Thicket Mill', 'Driftwood Mill', 'Sawtooth Mill', 'Heartwood Mill',
  ],
  iron: [
    'Ironfoot Delve', 'Rustwater Pit', 'the Red Seam', 'Blackhammer Pit', 'Coldforge Delve', 'Orefall', 'the Anvil Pit', 'Slagheap Delve', 'Greyvein Pit', 'Clinker Hollow',
    'the Iron Stair', 'Hardrock Pit', 'Pickfall Delve', 'Emberpit', 'the Bloomery', 'Rivetrock Pit', 'Darkseam Delve', 'Starmetal Pit', 'Cragbottom Pit', 'the Long Adit',
    'Sootfall Pit', 'Hookhammer Delve', 'Tallow Pit', 'Ringing Deep',
  ],
  grave: [
    'Alder', 'Thorn', 'Frost', 'Heath', 'Hollow', 'Sealed', 'Lost', 'Silent', 'Fallen', 'Nameless', 'Mossy', 'Sunken', 'Crow', 'Ash', 'Elder', 'Grey', 'Weeping', 'Forgotten', 'Broken',
    'Lonely', 'Whispering', "Warden's", "Herald's", 'Raven', 'Bramble', 'Hoar', 'Stag', 'Twilight',
  ],
  shrine: [
    'the Reeds', 'the Ashes', 'the Moon', 'the Thorn', 'the Deep', 'the Dawn', 'the Stag', 'the Owl', 'the Storm', 'the Stars', 'the Hearth', 'the Harvest', 'the Mist', 'the Ember',
    'the First Snow', 'the Wren', 'the Old Oak', 'the Long Road', 'the Lantern', 'the Seven', 'the Quiet', 'the Rain', 'the Hare', 'the Tides',
  ],
  well: ['Green', 'Stone', 'Sweet', 'Cold', 'Silver', 'Moss', 'Deep', 'Lark', 'Bright', 'Clear', 'Old', 'Rowan', 'Swan', 'Star', 'Hush', 'Fern', 'Linden', 'Maiden', 'Summer', 'Winter'],
} as const;

// What a region holds, by its ring: a kind of place, how rich (`tier`), who stands over it (`guard`, a row of
// `GUARDS`, or -1 for nobody), for a home how near the town it lies (in tiles, at least and at most), and whether
// the region `must` have it (a country where it cannot be put down is drawn again).
interface Want { kind: SiteKind; tier: number; guard: number | readonly number[]; near?: readonly [number, number]; odds?: number; must?: boolean }
// (Where a place has two rows to its name, the dice pick one: Goblins or Giant Spiders, Ogres or Trolls.)
const HOME: readonly Want[] = [
  { kind: ST.Gold, tier: 0, guard: -1, near: [4, 7], must: true },
  // Timber within sight of the town and nobody over it: its first buildings are made of it. Iron a little
  // further off, behind Goblins or Wolves, since arms and engines come later.
  { kind: ST.Sawmill, tier: 0, guard: -1, near: [3, 6], must: true },
  { kind: ST.Chest, tier: 0, guard: -1, near: [4, 8] },
  { kind: ST.Chest, tier: 0, guard: 0 },
  { kind: ST.Well, tier: 0, guard: -1, near: [5, 10] },
  { kind: ST.IronMine, tier: 0, guard: [0, 1], near: [6, 13], must: true },
  { kind: ST.Crystal, tier: 1, guard: 3, must: true },
  // A home's second mine is the Giant Spiders': every ruler meets them, and early.
  { kind: ST.Gold, tier: 1, guard: 12, must: true },
  { kind: ST.Lookout, tier: 0, guard: -1 },
  { kind: ST.Barrow, tier: 0, guard: [0, 11] },
  { kind: ST.Shrine, tier: 0, guard: [1, 11] },
  { kind: ST.Chest, tier: 0, guard: 1 },
  { kind: ST.Barrow, tier: 0, guard: [2, 12] },
  { kind: ST.Chest, tier: 1, guard: 4 },
  { kind: ST.Shrine, tier: 0, guard: -1 },
];
const MARCH: readonly Want[] = [
  { kind: ST.Gold, tier: 1, guard: 3, must: true },
  { kind: ST.Chest, tier: 0, guard: [2, 12] },
  { kind: ST.Chest, tier: 1, guard: [4, 14] },
  // Wraiths at old graves.
  { kind: ST.Barrow, tier: 0, guard: 15 },
  { kind: ST.Crystal, tier: 1, guard: [5, 13], odds: 50 },
  { kind: ST.Chest, tier: 1, guard: [5, 13] },
  { kind: ST.Well, tier: 0, guard: -1, odds: 50 },
  { kind: ST.Shrine, tier: 0, guard: 3, odds: 50 },
  // Harpies on the high places.
  { kind: ST.Lookout, tier: 0, guard: [2, 14], odds: 50 },
  // A dwelling, where creatures serve for gold: which, the dice say (`tier` is set when it is put down).
  { kind: ST.Dwelling, tier: 0, guard: [4, 5, 14] },
  // A lair, whose bands come out to the crossroads (which is put down when the regions have their names).
  { kind: ST.Lair, tier: 1, guard: LAIR_ROWS[0]! },
  // A second town's worth of timber and iron is out here, where there is room for it: one or the other in
  // most of the marches. (After the lair, so that a full region keeps its lair and its dwelling.)
  { kind: ST.Sawmill, tier: 1, guard: [2, 12], odds: 60 },
  { kind: ST.IronMine, tier: 1, guard: [4, 14], odds: 60 },
];
const DEEP: readonly Want[] = [
  { kind: ST.Gold, tier: 2, guard: [5, 13], must: true },
  { kind: ST.Crystal, tier: 2, guard: [6, 16], must: true },
  { kind: ST.Chest, tier: 1, guard: [5, 13] },
  { kind: ST.Barrow, tier: 1, guard: 19 },
  { kind: ST.Chest, tier: 2, guard: [6, 16] },
  { kind: ST.Chest, tier: 2, guard: [7, 17] },
  { kind: ST.Barrow, tier: 1, guard: 19 },
  { kind: ST.Well, tier: 0, guard: -1, odds: 60 },
  { kind: ST.Shrine, tier: 0, guard: [5, 15], odds: 60 },
  { kind: ST.Lookout, tier: 0, guard: [4, 14], odds: 60 },
  { kind: ST.Lair, tier: 2, guard: LAIR_ROWS[1]! },
  { kind: ST.IronMine, tier: 2, guard: [5, 13], odds: 70 },
  { kind: ST.Sawmill, tier: 2, guard: [5, 13], odds: 50 },
];
const HEART: readonly Want[] = [
  { kind: ST.Gold, tier: 2, guard: [7, 17], must: true },
  { kind: ST.Crystal, tier: 2, guard: [8, 21], must: true },
  // A Lich and its host over the King's and the Queen's Barrow; an Old Dragon on each hoard.
  { kind: ST.Barrow, tier: 2, guard: 25 },
  { kind: ST.Chest, tier: 2, guard: 23, must: true },
  { kind: ST.Chest, tier: 2, guard: 24 },
  { kind: ST.Well, tier: 0, guard: -1 },
];
/**
 * Who holds a way between two regions, by the deeper of the two (1 to 3): the rows of `GUARDS` to pick from.
 * Out of a home, Brigands and their like; into the deeps, Ogres or Stone Golems; into the heart, Giants with
 * Ogres, Wyverns or Golems.
 */
const GATE_GUARDS: readonly (readonly number[])[] = [[3, 4], [3, 4], [6, 7, 18, 20], [8, 9, 21, 22]];
/** The row of `GUARDS` over the Tomb of Kings, on the middle tile: a Lich, its host, and Giants. */
const TOMB = 26;
/** How many old graves of each tier a country may have: no more than there are things to bury in them. */
const GRAVES: readonly number[] = [6, 5, 2];

const D4: readonly (readonly [number, number])[] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const D8: readonly (readonly [number, number])[] = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

/** A country of a size, from a seed: always the same one. (`tell`, for the lab, is told how many drafts it took.) */
export function country(key: string, seed: number, tell?: { drafts: number }): RealmMap {
  const C = COUNTRIES.find((c) => c.key === key) ?? COUNTRIES[0]!;
  // A draft that comes out wrong (a region too small for its town, a way that will not close) is drawn again
  // with the dice thrown once more. The lab has drawn thousands: `docs/BALANCE.md` says how many drafts they took.
  for (let again = 0; again < 60; again++) {
    const m = draft(C, seed, again);
    if (tell) tell.drafts = again + 1;
    if (m) return m;
  }
  return greywater();
}

function draft(C: Country, seed: number, again: number): RealmMap | null {
  const S = C.side, n = S * S, mid = (S - 1) / 2, N = C.regions;
  const d = new Draft(S, S);
  const rnd = dice(seed * 7919 + again * 104729 + S);
  const ns = seed * 31 + again * 977 + 5;
  const twinOf = (r: number): number => (r === 0 ? 0 : ((r - 1) ^ 1) + 1);
  const flip = (i: number): number => n - 1 - i;
  const sq = (ax: number, ay: number, bx: number, by: number): number => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);

  // Where the regions are: the heart on the middle tile, a home toward an edge, and the rest wherever is
  // furthest from everything already there, each with its twin across the middle.
  const cx: number[] = [mid], cy: number[] = [mid];
  const edge = 11, far = Math.trunc((S * 38) / 100);
  let hx = -1, hy = -1;
  for (let k = 0; k < 400 && hx < 0; k++) {
    const x = edge + rnd(S - 2 * edge), y = edge + rnd(S - 2 * edge);
    if (sq(x, y, mid, mid) >= far * far) [hx, hy] = [x, y];
  }
  if (hx < 0) return null;
  cx.push(hx, S - 1 - hx);
  cy.push(hy, S - 1 - hy);
  while (cx.length < N) {
    let bx = -1, by = -1, best = -1;
    for (let k = 0; k < 60; k++) {
      const x = edge - 2 + rnd(S - 2 * edge + 4), y = edge - 2 + rnd(S - 2 * edge + 4);
      // Its own twin is one of the things to keep away from; and the heart is given more room than the rest.
      let near = Math.min(4 * sq(x, y, mid, mid), Math.trunc((sq(x, y, mid, mid) * 7) / 10));
      for (let j = 1; j < cx.length; j++) near = Math.min(near, sq(x, y, cx[j]!, cy[j]!));
      if (near > best) [bx, by, best] = [x, y, near];
    }
    cx.push(bx, S - 1 - bx);
    cy.push(by, S - 1 - by);
  }

  // Every tile to the region whose middle is nearest, by a ruler that bends: the bend is the same turned half a
  // circle (it is a noise less itself turned), so a border is its twin turned.
  const reg = new Uint8Array(n);
  for (let i = 0; i <= flip(i); i++) {
    const x = i % S, y = (i - x) / S, tx = S - 1 - x, ty = S - 1 - y;
    const wx = x * 16 + Math.trunc(((smooth(x, y, 13, ns) - smooth(tx, ty, 13, ns)) * 44) / 500) + Math.trunc(((smooth(x, y, 5, ns + 1) - smooth(tx, ty, 5, ns + 1)) * 12) / 500);
    const wy = y * 16 + Math.trunc(((smooth(x, y, 13, ns + 2) - smooth(tx, ty, 13, ns + 2)) * 44) / 500) + Math.trunc(((smooth(x, y, 5, ns + 3) - smooth(tx, ty, 5, ns + 3)) * 12) / 500);
    let r = 0, least = 1 << 30;
    for (let j = 0; j < N; j++) {
      const q = sq(wx, wy, cx[j]! * 16, cy[j]! * 16);
      if (q < least) [r, least] = [j, q];
    }
    reg[i] = r;
    reg[flip(i)] = twinOf(r);
  }

  // Walls: the frame, and every tile that touches another region. A border is a range of mountains or a river,
  // the same for a border and its twin.
  const pair = (a: number, b: number): number => {
    const k = Math.min(a, b) * 64 + Math.max(a, b), ta = twinOf(a), tb = twinOf(b), tk = Math.min(ta, tb) * 64 + Math.max(ta, tb);
    return Math.min(k, tk);
  };
  const river = (a: number, b: number): boolean => speck(pair(a, b), 7, ns) < 300;
  const wall = new Uint8Array(n);
  const framed = (x: number, y: number): boolean => x < 2 || y < 2 || x >= S - 2 || y >= S - 2;
  for (let i = 0; i <= flip(i); i++) {
    const x = i % S, y = (i - x) / S;
    let w = 0;
    if (framed(x, y) || ((x === 2 || y === 2 || x === S - 3 || y === S - 3) && speck(x, y, ns + 4) < 450)) w = 1;
    else for (const [dx, dy] of D8) {
      const o = reg[(y + dy) * S + x + dx]!;
      if (o !== reg[i]) {
        w = river(reg[i]!, o) ? 2 : 1;
        break;
      }
    }
    wall[i] = wall[flip(i)] = w;
  }
  // A range is thicker in places than the two tiles that close it.
  const thick: number[] = [];
  for (let i = 0; i <= flip(i); i++) {
    if (wall[i] !== 0) continue;
    const x = i % S, y = (i - x) / S;
    if (D4.some(([dx, dy]) => wall[(y + dy) * S + x + dx] === 1) && speck(x, y, ns + 5) < 380) thick.push(i);
  }
  for (const i of thick) wall[i] = wall[flip(i)] = 1;

  // How far every tile is from a wall (a king's move at a time): places keep away from walls.
  const deep = new Int16Array(n).fill(-1);
  const measure = (): void => {
    deep.fill(-1);
    let q: number[] = [];
    for (let i = 0; i < n; i++) if (wall[i] !== 0) {
      deep[i] = 0;
      q.push(i);
    }
    while (q.length > 0) {
      const next: number[] = [];
      for (const i of q) {
        const x = i % S, y = (i - x) / S;
        for (const [dx, dy] of D8) {
          const X = x + dx, Y = y + dy;
          if (X < 0 || Y < 0 || X >= S || Y >= S || deep[Y * S + X]! >= 0) continue;
          deep[Y * S + X] = deep[i]! + 1;
          next.push(Y * S + X);
        }
      }
      q = next;
    }
  };
  measure();

  // A region's middle is where its roads meet: the open tile deepest in it that is near where it was meant to be.
  const hub: number[] = new Array<number>(N).fill(-1);
  for (let r = 0; r < N; r++) {
    if (r > 0 && r % 2 === 0) {
      hub[r] = flip(hub[r - 1]!);
      continue;
    }
    if (r === 0) {
      hub[0] = mid * S + mid;
      if (deep[hub[0]]! < 4) return null;
      continue;
    }
    let best = -1, score = -(1 << 30);
    for (let i = 0; i < n; i++) {
      if (reg[i] !== r || wall[i] !== 0) continue;
      const x = i % S, y = (i - x) / S, v = Math.min(deep[i]!, 6) * 40 - sq(x, y, cx[r]!, cy[r]!);
      if (v > score) [best, score] = [i, v];
    }
    if (best < 0 || deep[best]! < 3) return null;
    hub[r] = best;
  }
  // What of a region can be walked to from its middle without leaving it.
  const inner = new Uint8Array(n), size = new Array<number>(N).fill(0);
  for (let r = 0; r < N; r++) {
    const q = [hub[r]!];
    inner[hub[r]!] = 1;
    while (q.length > 0) {
      const i = q.pop()!, x = i % S, y = (i - x) / S;
      size[r]!++;
      for (const [dx, dy] of D4) {
        const j = (y + dy) * S + x + dx;
        if (wall[j] !== 0 || inner[j] === 1 || reg[j] !== r) continue;
        inner[j] = 1;
        q.push(j);
      }
    }
  }
  if (size[1]! < 420 || size[0]! < 300 || size.some((v) => v < 160)) return null;

  // Ways between regions. A way is cut straight through a border where it is two regions' and nobody else's:
  // a pass through mountains, a bridge over a river, a tile wide, with a den on it.
  interface Way { a: number; b: number; at: number; cut: number[]; ina: number; inb: number }
  const ways = new Map<number, Way>();
  const key = (a: number, b: number): number => Math.min(a, b) * 64 + Math.max(a, b);
  const options = new Map<number, { t: number; dx: number; dy: number; a: number; b: number; v: number }[]>();
  for (let i = 0; i < n; i++) {
    const x = i % S, y = (i - x) / S, a = reg[i]!;
    if (x < 8 || y < 8 || x >= S - 8 || y >= S - 8) continue;
    for (const [dx, dy] of D4) {
      const b = reg[(y + dy) * S + x + dx]!;
      if (b === a || b === twinOf(a) || a > b) continue;
      // Not from a home straight into the heart.
      if (Math.min(a, b) === 0 && Math.max(a, b) <= 2) continue;
      const ha = hub[a]!, hb = hub[b]!;
      const v = sq(x, y, ha % S, Math.floor(ha / S)) + sq(x, y, hb % S, Math.floor(hb / S));
      const k = key(a, b);
      if (!options.has(k)) options.set(k, []);
      options.get(k)!.push({ t: i, dx, dy, a, b, v });
    }
  }
  const cutAt = (o: { t: number; dx: number; dy: number; a: number; b: number }): Way | null => {
    const x = o.t % S, y = (o.t - x) / S;
    // Nobody else's border within three tiles.
    for (let Y = y - 3; Y <= y + 3; Y++) for (let X = x - 3; X <= x + 3; X++) {
      const r = reg[Y * S + X]!;
      if (r !== o.a && r !== o.b) return null;
    }
    const cut: number[] = [];
    const walk = (sx: number, sy: number, dx: number, dy: number, r: number): number => {
      for (let k = 0; k < 7; k++) {
        const j = (sy + dy * k) * S + sx + dx * k;
        if (reg[j] !== r) return -1;
        if (wall[j] === 0) return inner[j] === 1 ? j : -1;
        cut.push(j);
      }
      return -1;
    };
    const ina = walk(x, y, -o.dx, -o.dy, o.a);
    if (ina < 0) return null;
    const inb = walk(x + o.dx, y + o.dy, o.dx, o.dy, o.b);
    if (inb < 0) return null;
    return { a: o.a, b: o.b, at: o.t, cut, ina, inb };
  };
  for (const [k, list] of options) {
    // A border and its twin get the same way: only one of the two is worked out.
    const a = Math.floor(k / 64), b = k % 64;
    if (key(twinOf(a), twinOf(b)) < k || list.length < 6) continue;
    list.sort((p, q) => p.v - q.v || p.t - q.t);
    for (const o of list) {
      const w = cutAt(o);
      if (w) {
        ways.set(k, w);
        break;
      }
    }
  }
  // Which ways are kept: enough to join everything and four in ten more, so there is more than one road to
  // most places; a home keeps two ways out if it has them, and the heart two ways in.
  const kept = [...ways.keys()].sort((p, q) => speck(p, 3, ns) - speck(q, 3, ns) || p - q);
  const twinKey = (k: number): number => key(twinOf(Math.floor(k / 64)), twinOf(k % 64));
  const joined = (keys: readonly number[]): { ok: boolean; deg: number[]; dist: number[] } => {
    const adj: number[][] = Array.from({ length: N }, () => []);
    for (const k of keys) for (const kk of new Set([k, twinKey(k)])) {
      const a = Math.floor(kk / 64), b = kk % 64;
      adj[a]!.push(b);
      adj[b]!.push(a);
    }
    const dist = new Array<number>(N).fill(-1);
    dist[1] = 0;
    const q = [1];
    for (let h = 0; h < q.length; h++) for (const o of adj[q[h]!]!) if (dist[o]! < 0) {
      dist[o] = dist[q[h]!]! + 1;
      q.push(o);
    }
    return { ok: dist.every((v) => v >= 0), deg: adj.map((l) => l.length), dist };
  };
  if (!joined(kept).ok) return null;
  const count = (keys: readonly number[]): number => keys.reduce((s, k) => s + (twinKey(k) === k ? 1 : 2), 0);
  const want = N - 1 + Math.trunc(((N - 1) * 4) / 10);
  for (let i = 0; i < kept.length && count(kept) > want;) {
    const rest = kept.filter((_, j) => j !== i), was = joined(kept), now = joined(rest);
    if (now.ok && now.deg[1]! >= Math.min(2, was.deg[1]!) && now.deg[0]! >= Math.min(2, was.deg[0]!)) kept.splice(i, 1);
    else i++;
  }
  const graph = joined(kept);
  if (graph.deg[0]! < 2) return null;
  const ring = (r: number): number => (r === 0 ? RING.Heart : r <= 2 ? RING.Home : Math.min(graph.dist[r]!, graph.dist[twinOf(r)]!) <= 1 ? RING.Marches : RING.Deeps);
  const sideOf = (r: number): number => (graph.dist[r]! < graph.dist[twinOf(r)]! ? 0 : graph.dist[r]! > graph.dist[twinOf(r)]! ? 1 : -1);

  // The ground so far.
  for (let i = 0; i < n; i++) d.ground[i] = wall[i] === 1 ? GR.Mountain : wall[i] === 2 ? GR.Water : GR.Open;

  // Names, each used once.
  const bag = (list: readonly string[]): (() => string) => {
    const left = [...list];
    return () => {
      if (left.length === 0) left.push(...list);
      return left.splice(rnd(left.length), 1)[0]!;
    };
  };
  const name = { gold: bag(NAMES.gold), crystal: bag(NAMES.crystal), timber: bag(NAMES.timber), iron: bag(NAMES.iron), lookout: bag(NAMES.lookout), way: bag(NAMES.way), grave: bag(NAMES.grave), shrine: bag(NAMES.shrine), well: bag(NAMES.well) };
  const holds = HOLDS.map((list) => bag(list));
  const lairs: Record<number, () => string> = {};
  for (const row of LAIR_ROWS.flat()) lairs[row] = bag(LAIRS[row]!);

  // The town, first in the list of places; then the ways, each with its den and its two roads.
  const th = hub[1]!;
  d.site(ST.Town, th % S, Math.floor(th / S), 'Aldermere', 'Thornwall');
  const xy = (i: number): [number, number] => [i % S, Math.floor(i / S)];
  /** A road from one tile of a region to another that keeps to open ground: straight if that can be, and round whatever is in the way if not. */
  const roadIn = (from: number, to: number): void => {
    const r = reg[from]!, free = (j: number): boolean => wall[j] === 0 && reg[j] === r;
    const [fx, fy] = xy(from), [tx, ty] = xy(to);
    // A bend on the way, when there is room for one.
    const bx = Math.trunc((fx + tx) / 2) + rnd(7) - 3, by = Math.trunc((fy + ty) / 2) + rnd(7) - 3;
    for (const pts of [[[fx, fy], [bx, by], [tx, ty]], [[fx, fy], [tx, ty]]] as [number, number][][]) {
      const seq = d.steps(pts);
      if (seq.every(([x, y]) => free(y * S + x))) return d.lay(seq);
    }
    // Round: by how far every open tile is from the end, a step at a time, each step the one nearest the straight line.
    const left = new Int32Array(n).fill(-1);
    left[to] = 0;
    const q = [to];
    for (let h = 0; h < q.length && left[from]! < 0; h++) {
      const [x, y] = xy(q[h]!);
      for (const [dx, dy] of D4) {
        const j = (y + dy) * S + x + dx;
        if (!free(j) || left[j]! >= 0) continue;
        left[j] = left[q[h]!]! + 1;
        q.push(j);
      }
    }
    if (left[from]! < 0) return;
    const seq: [number, number][] = [[fx, fy]];
    for (let i = from; i !== to;) {
      const [x, y] = xy(i);
      let next = -1, off = 1 << 30;
      for (const [dx, dy] of D4) {
        const j = (y + dy) * S + x + dx;
        if (left[j] !== left[i]! - 1) continue;
        // How far off the line from where it began to where it is going.
        const o = Math.abs((x + dx - fx) * (ty - fy) - (y + dy - fy) * (tx - fx));
        if (o < off) [next, off] = [j, o];
      }
      i = next;
      seq.push(xy(i));
    }
    d.lay(seq);
  };
  const passes: RealmMap['ways'] = [];
  for (const k of [...kept].sort((p, q) => p - q)) {
    const w = ways.get(k)!, deeper = Math.max(ring(w.a), ring(w.b));
    // A way from one ruler's end of the country to the other's is held as the deeps are, whatever it joins.
    const depth = sideOf(w.a) >= 0 && sideOf(w.b) >= 0 && sideOf(w.a) !== sideOf(w.b) ? Math.max(deeper, RING.Deeps) : deeper;
    const water = w.cut.some((i) => wall[i] === 2);
    for (const i of w.cut) {
      const [x, y] = xy(i);
      d.set(x, y, wall[i] === 2 ? GR.Bridge : GR.Road);
      wall[i] = wall[flip(i)] = 0;
    }
    const [x, y] = xy(w.at), a = name.way(), b = name.way();
    const called = (s: string): string => (water ? `the ${s} Bridge` : rnd(2) === 0 ? `the ${s} Pass` : `${s} Gap`);
    passes.push({ a: w.a, b: w.b, site: d.sites.length }, { a: twinOf(w.a), b: twinOf(w.b), site: d.sites.length + 1 });
    d.site(ST.Den, x, y, called(a), called(b), depth <= 1 ? 1 : 2, GATE_GUARDS[depth]![rnd(GATE_GUARDS[depth]!.length)]!);
    // The road through it, and on to the middle of the region at either end.
    const line = [w.ina, ...orderCut(w, S), w.inb].map(xy);
    d.lay(line);
    roadIn(hub[w.a]!, w.ina);
    roadIn(hub[w.b]!, w.inb);
  }
  measure();

  // Places, a region at a time: one of every pair of regions is furnished and the other is its twin.
  const taken: number[] = [];
  for (const s of d.sites) taken.push(s.y * S + s.x);
  for (let r = 0; r < N; r++) taken.push(hub[r]!);
  const graves = [...GRAVES];
  /** Puts a place of a region's list down, and its twin; false if there was nowhere for it. */
  const put = (r: number, w: Want): boolean => {
    if (w.odds !== undefined && rnd(100) >= w.odds) return true;
    // No more graves than there are things to bury: one over is a chest of the same worth.
    const tier = w.tier, kind = w.kind === ST.Barrow && graves[tier]! <= 0 ? ST.Chest : w.kind;
    const [ox, oy] = xy(hub[r]!);
    /** How good a tile is for a place: 0 for one that will not do, and otherwise more the further it is from everything else, up to a point. */
    const worth = (x: number, y: number, lo: number, hi: number): number => {
      if (x < 3 || y < 3 || x >= S - 3 || y >= S - 3) return 0;
      const i = y * S + x;
      if (reg[i] !== r || inner[i] !== 1 || deep[i]! < 3 || d.ground[i] !== GR.Open) return 0;
      // The heart is furnished on its near half, and the far half is that turned.
      if (r === 0 && i >= flip(i)) return 0;
      if (hi > 0) {
        const q = sq(x, y, ox, oy);
        if (q < lo * lo || q > hi * hi) return 0;
      }
      // Not beside a road, so that nothing stands in the way of anything.
      if (D8.some(([dx, dy]) => d.ground[(y + dy) * S + x + dx] !== GR.Open)) return 0;
      let near = 1 << 30;
      for (const t of taken) near = Math.min(near, sq(x, y, t % S, Math.floor(t / S)));
      return near < 20 ? 0 : Math.min(near, 110);
    };
    let best = -1, score = 0;
    // Anywhere in the region: a few throws of the dice find a good spot, nearly always.
    if (!w.near) for (let k = 0; k < 90 && score < 110; k++) {
      const x = cx[r]! - 22 + rnd(45), y = cy[r]! - 22 + rnd(45), v = worth(x, y, 0, 0);
      if (v > score) [best, score] = [y * S + x, v];
    }
    // Near the town, or when the dice found nothing: every tile of the region is looked at, and the band about
    // the town is widened a little at a time until there is a spot in it. (Left to the dice alone, one home in
    // twenty-five had no mine nobody holds: the browser tests begin a new country every run, and found one.)
    for (let wide = 0; best < 0 && wide <= (w.near ? 6 : 0); wide += 2) {
      for (let i = 0; i < n; i++) {
        if (reg[i] !== r) continue;
        const x = i % S, y = (i - x) / S, v = worth(x, y, w.near ? w.near[0] : 0, w.near ? w.near[1] + wide : 0);
        // Of equals, the one the dice like.
        if (v > 0 && v * 1000 + speck(x, y, ns + 8) > score) [best, score] = [i, v * 1000 + speck(x, y, ns + 8)];
      }
    }
    if (best < 0) return false;
    if (kind === ST.Barrow) graves[tier]!--;
    const [x, y] = xy(best);
    if (kind === ST.Town) {
      // A town that is nobody's: `tier` says whose it was (a home's town is put down before any of this).
      const called = holds[tier]!;
      d.site(kind, x, y, called(), called(), tier, -1);
      d.sites[d.sites.length - 1]!.side = -1;
      d.sites[d.sites.length - 2]!.side = -1;
      taken.push(best, flip(best));
      return true;
    }
    if (kind === ST.Dwelling) {
      // Whose it is: each in its turn, from where the seed says, so that a country has as many kinds as it has dwellings.
      const which = (dwelt++ + seed) % DWELLING_NAMES.length, called = DWELLING_NAMES[which]!;
      d.site(kind, x, y, called[0]!, called[1]!, which, typeof w.guard === 'number' ? w.guard : w.guard[rnd(w.guard.length)]!);
      taken.push(best, flip(best));
      return true;
    }
    if (kind === ST.Lair) {
      // Who lives there first, since it is called after them.
      const row = typeof w.guard === 'number' ? w.guard : w.guard[rnd(w.guard.length)]!, called = lairs[row]!;
      d.site(kind, x, y, called(), called(), tier, row);
      taken.push(best, flip(best));
      return true;
    }
    const [a, b] = kind === ST.Gold ? [name.gold(), name.gold()]
      : kind === ST.Crystal ? [name.crystal(), name.crystal()]
      : kind === ST.Sawmill ? [name.timber(), name.timber()]
      : kind === ST.IronMine ? [name.iron(), name.iron()]
      : kind === ST.Lookout ? [name.lookout(), name.lookout()]
      : kind === ST.Chest ? [['a chest', 'a strongbox', 'a hoard'][tier]!, ['a chest', 'a strongbox', 'a hoard'][tier]!]
      : kind === ST.Barrow ? (tier === 2 ? ["the King's Barrow", "the Queen's Barrow"] : [0, 1].map(() => (tier === 0 ? `${name.grave()} Barrow` : rnd(2) === 0 ? `the ${name.grave()} Cairn` : `the ${name.grave()} Tomb`)))
      : kind === ST.Shrine ? [`the Shrine of ${name.shrine()}`, `the Shrine of ${name.shrine()}`]
      : [`the ${name.well()}well`, `the ${name.well()}well`];
    d.site(kind, x, y, a!, b!, tier, typeof w.guard === 'number' ? w.guard : w.guard[rnd(w.guard.length)]!);
    taken.push(best, flip(best));
    return true;
  };
  // The homes first and then the heart, so that whatever runs short runs short in between.
  let held = 0, dwelt = 0;
  const order = [1, 0];
  for (let r = 3; r < N; r += 2) if (ring(r) === RING.Deeps) order.push(r);
  for (let r = 3; r < N; r += 2) if (ring(r) === RING.Marches) order.push(r);
  for (const r of order) {
    if (r === 0) {
      // The middle of everything: a tomb with the best of what was buried, and the worst of what guards.
      graves[2]!--;
      d.site(ST.Barrow, mid, mid, 'the Tomb of Kings', 'the Tomb of Kings', 2, TOMB);
    }
    // Towns that are nobody's, in the first of the deeps to be furnished: each pair of another people, and
    // before anything else of the region, so that there is room. (Without room, the region has none.)
    if (ring(r) === RING.Deeps && held < C.holds) {
      put(r, { kind: ST.Town, tier: (held + seed) % HOLDS.length, guard: -1 });
      held++;
    }
    // A region without what its ring must have is no region: the country is drawn again.
    for (const w of [HOME, MARCH, DEEP, HEART][ring(r)]!) if (!put(r, w) && w.must) return null;
    if (r === 1 && d.sites.filter((q) => q.kind !== ST.Den && reg[q.y * S + q.x] === 1).length < 12) return null;
  }
  if (d.sites.filter((s) => s.kind === ST.Gold).length < 6) return null;

  // What grows and what lies about: woods, rough ground, a lake or a crag here and there. Nothing of it closes
  // a way: woods and rough ground can be walked through, and water and rock keep clear of roads, places and walls.
  const bio = (r: number): number => {
    const y = cy[r]!;
    return y * 100 < S * 30 ? BIO.Snow : y * 100 > S * 70 ? BIO.Heath : BIO.Meadow;
  };
  const rocks: [number, number, number][] = [];
  for (let r = 0; r < N; r++) {
    if (r > 0 && r % 2 === 0) continue;
    const b = bio(r), area = size[r]!;
    const spot = (): [number, number] => [cx[r]! - 20 + rnd(41), cy[r]! - 20 + rnd(41)];
    const mine = (x: number, y: number): boolean => x >= 3 && y >= 3 && x < S - 3 && y < S - 3 && reg[y * S + x] === r && inner[y * S + x] === 1;
    for (let k = Math.trunc(area / (b === BIO.Meadow ? 42 : 70)); k > 0; k--) {
      const [x, y] = spot();
      if (mine(x, y)) d.blob(x, y, 1 + rnd(4), 1 + rnd(4), GR.Forest, ns + 20 + k);
    }
    for (let k = Math.trunc(area / (b === BIO.Meadow ? 200 : 110)); k > 0; k--) {
      const [x, y] = spot();
      if (mine(x, y)) d.blob(x, y, 1 + rnd(3), 1 + rnd(2), GR.Rough, ns + 60 + k);
    }
    for (let k = 1 + rnd(3) + Math.trunc(area / 500); k > 0; k--) {
      const [x, y] = spot(), rx = 1 + rnd(3), ry = 1 + rnd(2), big = Math.max(rx, ry);
      if (!mine(x, y) || deep[y * S + x]! < big + 4) continue;
      if (rocks.some(([ox, oy, o]) => sq(x, y, ox, oy) < (big + o + 4) * (big + o + 4))) continue;
      if (taken.some((t) => sq(x, y, t % S, Math.floor(t / S)) < (big + 4) * (big + 4))) continue;
      let clear = true;
      for (let Y = y - ry - 3; Y <= y + ry + 3 && clear; Y++) for (let X = x - rx - 3; X <= x + rx + 3; X++) {
        const g = d.ground[Y * S + X];
        if (g === GR.Road || g === GR.Bridge) clear = false;
      }
      if (!clear) continue;
      // Clear the ground first, so the whole of it is water (or rock) and not a pond in a wood.
      for (let Y = y - ry - 1; Y <= y + ry + 1; Y++) for (let X = x - rx - 1; X <= x + rx + 1; X++) if (d.ground[Y * S + X] !== GR.Open) d.set(X, Y, GR.Open);
      d.blob(x, y, rx, ry, rnd(3) === 0 ? GR.Mountain : GR.Water, ns + 90 + k);
      rocks.push([x, y, big], [S - 1 - x, S - 1 - y, big]);
    }
  }
  // Foothills: rough ground at the foot of a range, here and there.
  for (let i = 0; i <= flip(i); i++) {
    const x = i % S, y = (i - x) / S;
    if (d.ground[i] === GR.Open && deep[i] === 1 && speck(x, y, ns + 6) < 260 && D4.some(([dx, dy]) => d.ground[(y + dy) * S + x + dx] === GR.Mountain)) d.set(x, y, GR.Rough);
  }
  // Nothing grows over a place or right up against it.
  for (const s of d.sites) {
    if (s.kind === ST.Den) continue;
    const r = s.kind === ST.Town ? 2 : 1;
    for (let y = s.y - r; y <= s.y + r; y++) for (let x = s.x - r; x <= s.x + r; x++) {
      const g = d.at(x, y);
      if (g === GR.Forest || g === GR.Rough) d.set(x, y, GR.Open);
    }
  }

  // Snow in the north and heath in the south, a region at a time: looks only, and not turned.
  const regions: RegionDef[] = [];
  const called: Record<number, () => string> = { [BIO.Snow]: bag(NAMES.snow), [BIO.Meadow]: bag(NAMES.meadow), [BIO.Heath]: bag(NAMES.heath) };
  const heart = NAMES.heart[rnd(NAMES.heart.length)]!;
  for (let r = 0; r < N; r++) {
    const [x, y] = xy(hub[r]!);
    regions.push({ name: r === 0 ? heart : called[bio(r)]!(), x, y, ring: ring(r), biome: bio(r), side: sideOf(r), twin: twinOf(r) });
  }
  for (let i = 0; i < n; i++) d.biome[i] = regions[reg[i]!]!.biome;
  // A region with a lair has a crossroads for its bands to sit at: the middle of it, where its roads meet.
  // (At the end of the list of places, and nothing at all until a band comes: `ST.Camp`.)
  const cross = (r: number): string => `the ${regions[r]!.name.replace(/^the /, '')} crossroads`;
  for (let r = 3; r < N; r += 2) {
    const lair = d.sites.find((q) => q.kind === ST.Lair && reg[q.y * S + q.x] === r);
    if (lair) d.site(ST.Camp, regions[r]!.x, regions[r]!.y, cross(r), cross(twinOf(r)), lair.tier, -1);
  }

  // And the proof of it: every place can be reached from the first town, and with the dens standing nobody
  // gets out of a region.
  const g = d.ground, walk = (x: number, y: number): boolean => g[y * S + x] !== GR.Mountain && g[y * S + x] !== GR.Water;
  const spread = (from: number, shut: ReadonlySet<number>): Uint8Array => {
    const seen = new Uint8Array(n);
    seen[from] = 1;
    const q = [from];
    while (q.length > 0) {
      const i = q.pop()!, [x, y] = xy(i);
      for (const [dx, dy] of D8) {
        const X = x + dx, Y = y + dy, j = Y * S + X;
        if (seen[j] === 1 || !walk(X, Y) || shut.has(j)) continue;
        // No step cuts a corner past water or mountain.
        if (dx !== 0 && dy !== 0 && (!walk(x + dx, y) || !walk(x, y + dy))) continue;
        seen[j] = 1;
        q.push(j);
      }
    }
    return seen;
  };
  const all = spread(th, new Set());
  if (d.sites.some((s) => all[s.y * S + s.x] !== 1)) return null;
  const shut = new Set(d.sites.filter((s) => s.kind === ST.Den).map((s) => s.y * S + s.x));
  for (let r = 0; r < N; r++) {
    if (r > 0 && r % 2 === 0) continue;
    const seen = spread(hub[r]!, shut);
    for (let i = 0; i < n; i++) if (seen[i] === 1 && reg[i] !== r) return null;
  }

  // A region's name is written above its middle, clear of what stands there.
  const labels = regions.map((r, i) => ({ text: r.name.charAt(0).toUpperCase() + r.name.slice(1), x: r.x + 0.5, y: r.y - (r.ring === RING.Home ? 4.2 : r.ring === RING.Heart ? 3 : 2), size: r.ring === RING.Heart ? 1 : 0.85, rot: ((speck(i, 9, ns) % 13) - 6) / 100 }));
  return {
    id: countryId(C.key, seed), name: NAMES.land[0][speck(seed, 1, 77) % NAMES.land[0].length]! + NAMES.land[1][speck(seed, 2, 77) % NAMES.land[1].length]!, w: S, h: S, ground: d.ground, biome: d.biome, sites: d.sites, roads: d.roads, labels, regions, region: reg, ways: passes,
  };
}

/** The tiles of a way in the order they are walked, from the first region's end to the second's. */
function orderCut(w: { at: number; cut: readonly number[]; ina: number }, S: number): number[] {
  const far = (i: number): number => Math.abs((i % S) - (w.ina % S)) + Math.abs(Math.floor(i / S) - Math.floor(w.ina / S));
  return [...w.cut].sort((p, q) => far(p) - far(q));
}

