// A battle (M7): two armies on a small open field, each going for the other until one is gone. The Realm stages
// one whenever a hero meets wild things, another hero or a defended town, and reads off who is left. It is the
// same rules engine as every other fight in the game: reach, armour, splash, charge, and a hero's aura.
import { DEFS, def } from './data';
import { updateFog } from './fog';
import { Nav } from './nav';
import { maxHp, newPlayer, spawn, turned, type Game } from './state';
import { K, TILE, type Entity, type Faction, type GameMap, type Kind } from './types';

export interface BattleSide {
  faction: Faction;
  army: readonly { kind: Kind; n: number }[];
  /** Who leads it, if anyone: its level and the skills it has picked (as a Classic hero's). */
  hero?: { kind: Kind; lvl: number; skills: readonly number[] };
  /** Blades and mail: every soldier hits harder and takes less, a level. */
  weapons: number;
  armour: number;
  /** Arrow towers that stand with this side: a town's walls. 0, 2 or 4. */
  towers: number;
}

export const ARENA = { w: 45, h: 27 } as const;

function arena(): GameMap {
  const { w, h } = ARENA;
  return {
    name: 'A field', seats: 2, w, h, rock: new Uint8Array(w * h), high: new Uint8Array(w * h),
    bases: [], towers: [], camps: [], posts: [], roads: [], labels: [],
  };
}

/** Where towers stand, as tile corners in side 0's half; side 1's are these turned half a circle. */
const TOWERS: readonly (readonly [number, number])[] = [[13, 8], [13, 19], [11, 12], [11, 15]];

/** How far forward a kind stands: 0 the front rank (it must reach what it hits), 1 behind them, 2 at the back. */
function rank(kind: Kind): number {
  const d = def(kind);
  if (d.range >= 8 * TILE) return 2;
  return d.melee || d.air ? 0 : 1;
}

/**
 * Stands two armies on a field. Each is drawn up the same way seen from its own end: those who fight hand to
 * hand in front (the armoured among them first), the hero behind them, bows behind the hero, engines at the back.
 */
export function createBattle(seed: number, sides: readonly [BattleSide, BattleSide]): Game {
  const map = arena();
  const g: Game = {
    mode: 'battle', tick: 0, seed, map, nav: new Nav(map.w, map.h, map.rock), turns: [0, 2],
    ents: [], byId: new Map(), nextId: 1,
    players: sides.map((s, i) => newPlayer(i, map.w * map.h, s.faction)),
    pending: [], casts: [], camps: [], log: [], events: [], winner: -1, rebalance: 0,
  };
  const cx = (map.w * TILE) / 2, cy = (map.h * TILE) / 2;
  const lists = sides.map((s, p) => {
    const pl = g.players[p]!;
    pl.blocks = 0;
    pl.weapons = Math.max(0, Math.min(3, Math.trunc(s.weapons)));
    pl.armour = Math.max(0, Math.min(3, Math.trunc(s.armour)));
    // Every soldier in turn, front rank first; within a rank the armoured, then the sturdier.
    const kinds: Kind[] = [];
    for (const st of s.army) if (DEFS[st.kind] && !DEFS[st.kind]!.building) for (let i = 0; i < Math.max(0, Math.min(400, Math.trunc(st.n))); i++) kinds.push(st.kind);
    kinds.sort((a, b) => rank(a) - rank(b) || def(b).cls - def(a).cls || def(b).hp - def(a).hp || a - b);
    const places: { kind: Kind; ox: number; oy: number; hero: boolean }[] = [];
    const FILES = 9;
    let row = 0;
    for (let r = 0; r <= 2; r++) {
      const of = kinds.filter((k) => rank(k) === r);
      // The hero stands in a rank of its own between the front and the bows.
      if (r === 1 && s.hero) {
        places.push({ kind: s.hero.kind, ox: -(6 * TILE + 51 + row * 230), oy: 0, hero: true });
        row++;
      }
      for (let i = 0; i < of.length; i += FILES) {
        const line = of.slice(i, i + FILES);
        // The middle of a line is filled first and it grows outward both ways, so a short line stands in the middle.
        line.forEach((k, j) => places.push({ kind: k, ox: -(6 * TILE + 51 + row * 230), oy: (j - (line.length - 1) / 2) * 204, hero: false }));
        row++;
      }
    }
    return places;
  });
  // One at a time for each side in turn, so the same place in each army has ids in the same order.
  for (let i = 0; i < 2; i++) for (let p = 0; p < 2; p++) {
    for (let k = 0; k < Math.min(4, Math.max(0, sides[p]!.towers)); k++) {
      if ((k < 2) !== (i === 0)) continue;
      const [tx, ty] = TOWERS[k]!;
      const x = p === 0 ? tx : map.w - tx, y = p === 0 ? ty : map.h - ty;
      const t = spawn(g, K.Bastion, p, x * TILE, y * TILE);
      t.hp = maxHp(t);
      g.nav.setRect(x - 1, y - 1, 2, 1);
    }
  }
  const most = Math.max(lists[0]!.length, lists[1]!.length);
  for (let i = 0; i < most; i++) for (let p = 0; p < 2; p++) {
    const at = lists[p]![i];
    if (!at) continue;
    const o = turned(g, p, at.ox, at.oy);
    const e: Entity = spawn(g, at.kind, p, cx + o.x, cy + Math.round(o.y));
    e.group = 0;
    if (at.hero) {
      const h = sides[p]!.hero!;
      e.lvl = Math.max(1, Math.trunc(h.lvl));
      e.lead = 1;
      e.skills = [...h.skills];
      e.hp = maxHp(e);
    }
    e.ax = e.x;
    e.ay = e.y;
  }
  updateFog(g);
  return g;
}

/** Who is left of a side, by kind: its hero and its towers aside. */
export function survivors(g: Game, p: number): { kind: Kind; n: number }[] {
  const out: { kind: Kind; n: number }[] = [];
  for (const e of g.ents) {
    if (e.owner !== p || e.hp <= 0 || e.lead > 0 || DEFS[e.kind]!.building) continue;
    const had = out.find((s) => s.kind === e.kind);
    if (had) had.n++;
    else out.push({ kind: e.kind, n: 1 });
  }
  return out;
}

/** Whether a side's hero is still on its feet. */
export const heroStands = (g: Game, p: number): boolean => g.ents.some((e) => e.owner === p && e.lead > 0 && e.hp > 0);
