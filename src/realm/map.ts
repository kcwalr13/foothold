// The Realm's maps. A map is drawn with whole numbers only, and every stroke is made twice: once where it is asked
// for and once turned half a circle about the middle tile, so the two sides have the same country to cross.
import { BIO, GR, ST, type Ground, type RealmMap, type SiteDef, type SiteKind } from './types';

/** A number from 0 to 999 for a tile: the same on every device, and good enough to roughen an edge. */
export function speck(x: number, y: number, seed: number): number {
  let h = Math.imul((x * 374761393 + y * 668265263 + seed * 982451653) | 0, 1274126177);
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) % 1000;
}

export class Draft {
  readonly ground: Uint8Array;
  readonly biome: Uint8Array;
  readonly sites: SiteDef[] = [];
  readonly roads: { x: number; y: number }[][] = [];
  constructor(readonly w: number, readonly h: number) {
    this.ground = new Uint8Array(w * h);
    this.biome = new Uint8Array(w * h);
  }

  in(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  at(x: number, y: number): number {
    return this.in(x, y) ? this.ground[y * this.w + x]! : GR.Mountain;
  }

  /** Sets a tile and its twin across the map. */
  set(x: number, y: number, g: Ground): void {
    if (!this.in(x, y)) return;
    this.ground[y * this.w + x] = g;
    this.ground[(this.h - 1 - y) * this.w + (this.w - 1 - x)] = g;
  }

  /** A rough-edged oval of one kind of ground. `only` keeps it to ground of that kind (trees don't grow in a lake). */
  blob(cx: number, cy: number, rx: number, ry: number, g: Ground, seed: number, only: Ground = GR.Open): void {
    for (let y = cy - ry - 1; y <= cy + ry + 1; y++) for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
      const dx = x - cx, dy = y - cy;
      // Inside the oval, give or take a fifth: (dx/rx)^2 + (dy/ry)^2 against 0.8 to 1.2.
      const d = (dx * dx * ry * ry + dy * dy * rx * rx) * 1000, edge = rx * rx * ry * ry * (800 + (speck(x, y, seed) * 2) / 5);
      if (d <= edge && this.at(x, y) === only) this.set(x, y, g);
    }
  }

  /** A line of ground through whole-number points, a tile wide (or `wide` tiles, widening to the west). */
  line(pts: readonly (readonly [number, number])[], g: Ground, wide = 1, over: readonly Ground[] = [GR.Open, GR.Forest, GR.Rough, GR.Road]): void {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i]!, [x1, y1] = pts[i + 1]!;
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let k = 0; k <= n; k++) {
        // Whole-number interpolation, rounded to the nearer tile.
        const x = x0 + Math.floor(((x1 - x0) * k * 2 + n) / (2 * n)), y = y0 + Math.floor(((y1 - y0) * k * 2 + n) / (2 * n));
        for (let j = 0; j < wide; j++) if (over.includes(this.at(x - j, y) as Ground)) this.set(x - j, y, g);
      }
    }
  }

  /**
   * The tiles of a way through whole-number points, a tile at a time and never corner to corner, in even steps so
   * it runs as straight as tiles allow.
   */
  steps(pts: readonly (readonly [number, number])[]): [number, number][] {
    const seq: [number, number][] = [];
    let px = pts[0]![0], py = pts[0]![1];
    seq.push([px, py]);
    for (let i = 1; i < pts.length; i++) {
      const [tx, ty] = pts[i]!;
      const ax = Math.abs(tx - px), ay = Math.abs(ty - py), sx = Math.sign(tx - px), sy = Math.sign(ty - py);
      // Step along whichever way is further behind its share of the journey.
      let ix = 0, iy = 0;
      while (ix < ax || iy < ay) {
        if (iy >= ay || (ix < ax && (2 * ix + 1) * ay <= (2 * iy + 1) * ax)) {
          px += sx;
          ix++;
        } else {
          py += sy;
          iy++;
        }
        seq.push([px, py]);
      }
    }
    return seq;
  }

  /** Lays a road along tiles that follow one another: on the ground, and kept tile by tile for the painter (with its twin). */
  lay(seq: readonly (readonly [number, number])[]): void {
    for (const [x, y] of seq) if ([GR.Open, GR.Forest, GR.Rough].includes(this.at(x, y) as 0)) this.set(x, y, GR.Road);
    this.roads.push(seq.map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 })));
    this.roads.push(seq.map(([x, y]) => ({ x: this.w - 1 - x + 0.5, y: this.h - 1 - y + 0.5 })));
  }

  /** A road through whole-number points (`steps`, laid). */
  road(pts: readonly (readonly [number, number])[]): void {
    this.lay(this.steps(pts));
  }

  /** A place and its twin. A place on the middle tile is its own twin and is put down once. */
  site(kind: SiteKind, x: number, y: number, name: string, twinName: string, tier = 0, guard = -1): void {
    const tx = this.w - 1 - x, ty = this.h - 1 - y;
    this.sites.push({ kind, x, y, tier, guard, side: kind === ST.Town ? 0 : -1, name, turn: 0 });
    if (tx !== x || ty !== y) this.sites.push({ kind, x: tx, y: ty, tier, guard, side: kind === ST.Town ? 1 : -1, name: twinName, turn: 2 });
  }

  /** Clears the ground about every place, so nothing grows over it and a hero can walk up to it. */
  clearings(): void {
    for (const s of this.sites) {
      const r = s.kind === ST.Town ? 2 : 1;
      for (let y = s.y - r; y <= s.y + r; y++) for (let x = s.x - r; x <= s.x + r; x++) {
        const g = this.at(x, y);
        if (!this.in(x, y) || g === GR.Water || g === GR.Bridge || g === GR.Road) continue;
        // A den stands on its road or bridge; everything else on open ground.
        if (g === GR.Forest || g === GR.Rough || (g === GR.Mountain && x > 0 && y > 0 && x < this.w - 1 && y < this.h - 1 && Math.abs(x - s.x) + Math.abs(y - s.y) <= 1)) this.set(x, y, GR.Open);
      }
    }
  }
}

/**
 * Greywater Vale: two towns either side of a river that runs the length of the map, three ways across it, each
 * with wild things on it. The north is under snow and the south is dry heath; the rules can't tell.
 */
export function greywater(): RealmMap {
  const w = 61, h = 39;
  const d = new Draft(w, h);
  // The frame: mountains all round, a tile or two thick.
  for (let x = 0; x < w; x++) {
    d.set(x, 0, GR.Mountain);
    if (speck(x, 1, 3) < 550) d.set(x, 1, GR.Mountain);
  }
  for (let y = 0; y < h; y++) {
    d.set(0, y, GR.Mountain);
    if (speck(1, y, 5) < 500) d.set(1, y, GR.Mountain);
  }
  // Ridges and spurs in the western half (their twins rise in the east).
  d.line([[1, 12], [3, 12], [6, 13]], GR.Mountain, 1);
  d.line([[2, 13], [5, 14]], GR.Mountain, 1);
  d.line([[9, 10], [12, 11], [13, 10]], GR.Mountain, 1);
  d.line([[14, 34], [18, 33], [22, 35]], GR.Mountain, 1);
  d.line([[15, 35], [21, 36]], GR.Mountain, 1);
  d.line([[23, 23], [25, 24], [26, 26]], GR.Mountain, 1);
  d.line([[24, 22], [26, 23]], GR.Mountain, 1);
  d.line([[17, 2], [19, 3], [20, 5]], GR.Mountain, 1);
  d.line([[2, 33], [4, 34], [6, 36]], GR.Mountain, 1);
  // A lake in the north-west.
  d.blob(15, 7, 3, 2, GR.Water, 11);
  // The Greywater: down from the northern mountains, through the middle tile, and (as its twin) out to the south.
  d.line([[27, 0], [26, 4], [28, 8], [29, 12], [27, 15]], GR.Water, 2, [GR.Open, GR.Mountain]);
  d.line([[27, 15], [30, 17], [30, 19]], GR.Water, 1, [GR.Open, GR.Mountain]);
  d.set(28, 16, GR.Water);
  d.set(29, 16, GR.Water);
  // Woods.
  d.blob(12, 28, 5, 3, GR.Forest, 21);
  d.blob(10, 4, 5, 2, GR.Forest, 22);
  d.blob(23, 13, 3, 3, GR.Forest, 23);
  d.blob(4, 24, 2, 3, GR.Forest, 24);
  d.blob(17, 24, 3, 2, GR.Forest, 25);
  d.blob(22, 28, 2, 2, GR.Forest, 26);
  d.blob(5, 17, 2, 1, GR.Forest, 27);
  d.blob(21, 7, 2, 2, GR.Forest, 28);
  d.blob(27, 32, 2, 3, GR.Forest, 29);
  d.blob(11, 34, 2, 2, GR.Forest, 30);
  // Rough ground: hills, scree and marsh.
  d.blob(4, 9, 2, 1, GR.Rough, 31);
  d.blob(22, 32, 2, 1, GR.Rough, 32);
  d.blob(26, 20, 1, 2, GR.Rough, 33);
  d.blob(8, 31, 2, 1, GR.Rough, 34);
  d.blob(18, 17, 1, 1, GR.Rough, 35);
  // The crossings. (A bridge is set over water tile by tile.)
  d.set(27, 9, GR.Bridge);
  d.set(28, 9, GR.Bridge);
  d.set(30, 19, GR.Bridge);
  // Roads: from the town to the middle bridge, north to the upper bridge, and south-east to the lower one.
  d.road([[8, 19], [14, 19], [20, 20], [25, 19], [29, 19]]);
  d.road([[14, 19], [16, 14], [20, 10], [26, 9]]);
  d.road([[20, 20], [22, 25], [27, 28], [31, 29]]);
  // Places. Each has a twin on the far side with a name of its own.
  d.site(ST.Town, 8, 19, 'Aldermere', 'Thornwall');
  d.site(ST.Gold, 12, 15, 'Hollow Hill Mine', 'Redgate Mine');
  d.site(ST.Chest, 11, 23, 'a chest', 'a chest', 0);
  d.site(ST.Gold, 20, 30, 'Deepdelve', 'Stonecut', 1, 2);
  d.site(ST.Crystal, 5, 7, 'Frostvein', 'Emberglass', 1, 3);
  d.site(ST.Chest, 19, 13, 'a chest', 'a chest', 0, 0);
  d.site(ST.Chest, 5, 29, 'a chest', 'a chest', 0, 1);
  d.site(ST.Chest, 22, 4, 'a strongbox', 'a strongbox', 1, 4);
  d.site(ST.Chest, 26, 35, 'a hoard', 'a hoard', 2, 5);
  d.site(ST.Lookout, 22, 17, 'Watch Knoll', 'Beacon Rise');
  d.site(ST.Den, 27, 9, 'the Upper Bridge', 'the Lower Bridge', 1, 4);
  d.site(ST.Den, 30, 19, 'the Great Bridge', 'the Great Bridge', 2, 6);
  // Old graves, each with something in it worth a fight (new places go at the end of the list, so that a realm
  // kept by an older build finds every place it knew where it was). One near home; one in the far corner of
  // the snow; one in a hidden dell behind the south-western ridge, with one pass in; and a king's, on the bank
  // of the Greywater within reach of the Great Bridge, for whoever is strong enough.
  d.set(3, 34, GR.Open);
  d.site(ST.Barrow, 2, 15, 'Alder Barrow', 'Thorn Barrow', 0, 0);
  d.site(ST.Barrow, 3, 3, 'the Frost Cairn', 'the Heath Cairn', 0, 2);
  d.site(ST.Barrow, 4, 36, 'the Hollow Tomb', 'the Sealed Tomb', 1, 5);
  d.site(ST.Barrow, 28, 24, "the King's Barrow", "the Queen's Barrow", 2, 6);
  // Magic: a shrine by the lake that wolves have made their own, a shrine by the southern road that nobody
  // watches, and a well in the meadow between the town and the Great Bridge.
  d.site(ST.Shrine, 12, 9, 'the Shrine of the Reeds', 'the Shrine of the Ashes', 0, 1);
  d.site(ST.Shrine, 14, 31, 'the Wayside Shrine', 'the Hillside Shrine');
  d.site(ST.Well, 18, 22, 'the Greenwell', 'the Stonewell');
  // Timber and iron (M8, gate 2): a sawmill at the edge of the wood south of the town, with nobody over it,
  // and an iron pit under the northern hills that wolves keep.
  d.site(ST.Sawmill, 6, 23, 'Alderwood Mill', 'Thornwood Mill');
  d.site(ST.IronMine, 7, 11, 'Ironfoot Delve', 'Rustwater Pit', 0, 1);
  d.clearings();
  // Snow in the north, heath in the south, meadow between: looks only.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = (speck(x >> 1, y >> 1, 41) % 3) - 1;
    d.biome[y * w + x] = y + n <= 8 ? BIO.Snow : y + n >= 30 ? BIO.Heath : BIO.Meadow;
  }
  return {
    id: 'greywater', name: 'Greywater Vale', w, h, ground: d.ground, biome: d.biome, sites: d.sites, roads: d.roads, regions: [], region: new Uint8Array(0), ways: [],
    labels: [
      { text: 'The Greywater', x: 31.2, y: 13.4, size: 0.5, rot: 1.36 },
      { text: 'Frostmarch', x: 11, y: 6.2, size: 0.8, rot: -0.05 },
      { text: 'The Southern Heath', x: 49, y: 33.4, size: 0.8, rot: 0.04 },
    ],
  };
}

export const REALM_MAPS: readonly { id: string; name: string; make: () => RealmMap }[] = [{ id: 'greywater', name: 'Greywater Vale', make: greywater }];
export const realmMap = (id: string): RealmMap => (REALM_MAPS.find((m) => m.id === id) ?? REALM_MAPS[0]!).make();

/** The map as letters, for the lab and the tests. */
export function mapText(m: RealmMap): string {
  const rows: string[] = [];
  for (let y = 0; y < m.h; y++) {
    let r = '';
    for (let x = 0; x < m.w; x++) {
      const s = m.sites.find((q) => q.x === x && q.y === y);
      r += s ? 'T$*c!DBSWLxHti'[s.kind - 1]! : '.=f:^~#'[m.ground[y * m.w + x]!]!;
    }
    rows.push(r);
  }
  return rows.join('\n');
}
