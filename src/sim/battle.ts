// A battle (M7): two armies on a small open field, each going for the other until one is gone. The Realm stages
// one whenever a hero meets wild things, another hero or a defended town, and reads off who is left. It is the
// same rules engine as every other fight in the game: reach, armour, splash, charge, and a hero's aura.
import { DEFS, def } from './data';
import { updateFog } from './fog';
import { Nav } from './nav';
import { maxHp, newPlayer, spawn, standing, turned, type Game } from './state';
import { K, TILE, type Entity, type Faction, type GameMap, type Kind } from './types';

/** One company on a side of a battle: a hero and the army under its banner, or soldiers with nobody leading them. */
export interface BattlePart {
  army: readonly { kind: Kind; n: number }[];
  /** Who leads it, if anyone: its level, the skills it has picked, and what it is known for (one of `SPECS`; 0 or nothing for none). */
  hero?: { kind: Kind; lvl: number; skills: readonly number[]; spec?: number; strike?: number };
}

export interface BattleSide {
  faction: Faction;
  /** Up to three companies with a hero each, and any number without (they fight as one). */
  parts: readonly BattlePart[];
  /** Blades and mail: every soldier hits harder and takes less, a level. */
  weapons: number;
  armour: number;
  /** Arrow towers that stand with this side: a town's walls. Two for each level of them. */
  towers: number;
  /** Kinds of its soldiers that hit harder (`RULES.honed`): an order or a guild in a town of this side. */
  honed?: readonly number[];
}

/**
 * The army group each of a side's companies fights as: a led company is an army of its own (0 to 2), so its
 * hero's aura is for its own soldiers; everyone without a hero is the fourth group, which no aura reaches.
 */
export function groupsOf(parts: readonly BattlePart[]): number[] {
  let led = 0;
  return parts.map((pt) => (pt.hero && led < 3 ? led++ : 3));
}

export const ARENA = { w: 45, h: 27 } as const;

/**
 * As many figures as a side may stand on the field: eight ranks of nine. A bigger army than that (M8: a long
 * game raises hundreds) is stood as figures that each stand for several soldiers, both sides by the same
 * measure (`battleScale`): 300 Goblins at five to a figure are 60 figures, each with five Goblins' health and
 * hitting as hard as those of the five still standing. What a side has in health and in harm is what it had;
 * only how finely it is drawn changes. Asked for by Kyle (Dec 21): "Battle becomes weird when you have
 * hundreds of units": ranks went on past the edge of the field, and a fight ran out of time.
 */
export const FIGURES = 72;

/** How many soldiers a figure stands for in this battle: 1, until the bigger army is more than `FIGURES`. */
export function battleScale(sides: readonly BattleSide[]): number {
  let most = 0;
  for (const s of sides) {
    let n = 0;
    for (const pt of s.parts) for (const st of pt.army) if (DEFS[st.kind] && !DEFS[st.kind]!.building) n += Math.max(0, Math.trunc(st.n));
    most = Math.max(most, n);
  }
  return Math.max(1, Math.ceil(most / FIGURES));
}

function arena(): GameMap {
  const { w, h } = ARENA;
  return {
    name: 'A field', seats: 2, w, h, rock: new Uint8Array(w * h), high: new Uint8Array(w * h),
    bases: [], towers: [], camps: [], posts: [], roads: [], labels: [],
  };
}

/** Where towers stand, as tile corners in side 0's half; side 1's are these turned half a circle. */
// (The last two are a citadel's: forward of the line and wide of it, where no rank is drawn up.)
const TOWERS: readonly (readonly [number, number])[] = [[13, 8], [13, 19], [11, 12], [11, 15], [16, 6], [16, 21]];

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
  const scale = battleScale(sides);
  const lists = sides.map((s, p) => {
    const pl = g.players[p]!;
    pl.blocks = 0;
    pl.weapons = Math.max(0, Math.min(3, Math.trunc(s.weapons)));
    pl.honed = [...(s.honed ?? [])].sort((a, b) => a - b);
    pl.armour = Math.max(0, Math.min(3, Math.trunc(s.armour)));
    const groups = groupsOf(s.parts);
    // Every soldier in turn, front rank first; within a rank the armoured, then the sturdier. Companies stand
    // in one line of battle, each soldier knowing whose banner it is under.
    const men: { kind: Kind; group: number; many: number }[] = [];
    s.parts.forEach((pt, i) => {
      for (const st of pt.army) {
        if (!DEFS[st.kind] || DEFS[st.kind]!.building) continue;
        // A stack is so many figures, as nearly of a size as whole soldiers allow, the bigger ones first.
        const n = Math.max(0, Math.trunc(st.n)), figures = Math.ceil(n / scale);
        for (let k = 0; k < figures; k++) men.push({ kind: st.kind, group: groups[i]!, many: Math.floor(n / figures) + (k < n % figures ? 1 : 0) });
      }
    });
    men.sort((a, b) => rank(a.kind) - rank(b.kind) || def(b.kind).cls - def(a.kind).cls || def(b.kind).hp - def(a.kind).hp || a.kind - b.kind || a.group - b.group || b.many - a.many);
    const places: { kind: Kind; group: number; ox: number; oy: number; hero: number; many: number }[] = [];
    const FILES = 9;
    let row = 0;
    for (let r = 0; r <= 2; r++) {
      const of = men.filter((m) => rank(m.kind) === r);
      // The heroes stand in a rank of their own between the front and the bows.
      if (r === 1) {
        const led = s.parts.map((pt, i) => ({ pt, i })).filter(({ pt, i }) => pt.hero && groups[i]! < 3);
        led.forEach(({ pt, i }, j) => places.push({ kind: pt.hero!.kind, group: groups[i]!, ox: -(6 * TILE + 51 + row * 230), oy: (j - (led.length - 1) / 2) * 612, hero: i + 1, many: 1 }));
        if (led.length > 0) row++;
      }
      for (let i = 0; i < of.length; i += FILES) {
        const line = of.slice(i, i + FILES);
        // The middle of a line is filled first and it grows outward both ways, so a short line stands in the middle.
        line.forEach((m, j) => places.push({ kind: m.kind, group: m.group, ox: -(6 * TILE + 51 + row * 230), oy: (j - (line.length - 1) / 2) * 204, hero: 0, many: m.many }));
        row++;
      }
    }
    return places;
  });
  // One at a time for each side in turn, so the same place in each army has ids in the same order.
  for (let i = 0; i < 2; i++) for (let p = 0; p < 2; p++) {
    for (let k = 0; k < Math.min(TOWERS.length, Math.max(0, sides[p]!.towers)); k++) {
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
    e.group = at.group;
    if (at.many > 1) {
      e.many = at.many;
      e.hp = maxHp(e);
    }
    if (at.hero > 0) {
      const h = sides[p]!.parts[at.hero - 1]!.hero!;
      e.lvl = Math.max(1, Math.trunc(h.lvl));
      e.lead = at.group + 1;
      e.skills = [...h.skills];
      e.spec = h.spec ?? 0;
      e.spell = h.strike ?? 0;
      e.hp = maxHp(e);
    }
    e.ax = e.x;
    e.ay = e.y;
  }
  updateFog(g);
  return g;
}

/** Who is left of a side, by kind: its heroes and its towers aside. With `group`, only that company's. */
export function survivors(g: Game, p: number, group = -1): { kind: Kind; n: number }[] {
  const out: { kind: Kind; n: number }[] = [];
  for (const e of g.ents) {
    if (e.owner !== p || e.hp <= 0 || e.lead > 0 || DEFS[e.kind]!.building || (group >= 0 && e.group !== group)) continue;
    const had = out.find((s) => s.kind === e.kind), n = standing(e);
    if (had) had.n += n;
    else out.push({ kind: e.kind, n });
  }
  return out;
}

/** Whether any of a side's heroes is still on its feet. */
export const heroStands = (g: Game, p: number): boolean => g.ents.some((e) => e.owner === p && e.lead > 0 && e.hp > 0);
