// One tick of the rules. Players and the computer opponent act only through commands; everything
// here runs the same on every device given the same commands.
import { DEFS, FACTIONS, FRENZY, RULES, SK, SKILLS, SKILL_PICKS, SPECS, STRIKES, strikeDmg, def, heroDmg, heroPrice, isArms, isHall, isRefinery, isResearch, isWorker, leaderDmg, picksWaiting, researchCost, researchOf, skill, skillsPicked, techLevel, worth } from './data';
import { updateFog } from './fog';
import { castNow, castOk, frenzyDeaths, frenzyMix, frenzyResearch, frenzyTick, frenzyUnlock } from './frenzy';
import { dist, isqrt } from './nav';
import {
  buildBlock, canPlace, cellAt, centroid, countSupply, footprint, footprintTiles, groupUnits, hasBuilt, maxHp, missing, onLayer, onNestingGround, researchBlock, spawn,
  supplyCap, tileOf, turned, visibleTo, wasVisibleTo, type Game,
  standing,
} from './state';
import { boost, forgetBoosts, speedOf } from './tech';
import { K, O, TILE, W, type Command, type Def, type Entity, type Kind } from './types';
import type { Spec } from './data';

// ---------------------------------------------------------------- formation slots

/** Offsets that spread a group around its destination, nearest first. */
const SLOTS: { x: number; y: number }[] = (() => {
  const pts: { i: number; j: number }[] = [];
  for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) pts.push({ i, j });
  pts.sort((a, b) => (a.i * a.i + a.j * a.j) - (b.i * b.i + b.j * b.j) || a.j - b.j || a.i - b.i);
  return pts.map((p) => ({ x: p.i * 218, y: p.j * 218 }));
})();

// ---------------------------------------------------------------- spatial buckets

const CELL = TILE * 2;

export class Buckets {
  readonly cols: number;
  readonly rows: number;
  readonly cells: Entity[][];
  constructor(w: number, h: number) {
    this.cols = Math.ceil(w / 2);
    this.rows = Math.ceil(h / 2);
    this.cells = Array.from({ length: this.cols * this.rows }, () => []);
  }
  fill(ents: readonly Entity[], keep: (e: Entity) => boolean): void {
    for (const c of this.cells) c.length = 0;
    for (const e of ents) {
      if (!keep(e)) continue;
      const cx = Math.max(0, Math.min(this.cols - 1, Math.floor(e.x / CELL)));
      const cy = Math.max(0, Math.min(this.rows - 1, Math.floor(e.y / CELL)));
      this.cells[cy * this.cols + cx]!.push(e);
    }
  }
  near(x: number, y: number, r: number, fn: (e: Entity) => void): void {
    const x0 = Math.max(0, Math.floor((x - r) / CELL)), x1 = Math.min(this.cols - 1, Math.floor((x + r) / CELL));
    const y0 = Math.max(0, Math.floor((y - r) / CELL)), y1 = Math.min(this.rows - 1, Math.floor((y + r) / CELL));
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const c = this.cells[cy * this.cols + cx]!;
      for (let i = 0; i < c.length; i++) fn(c[i]!);
    }
  }
}

interface Scratch {
  all: Buckets;
  mobile: Buckets;
  /** Classic: the hero that leads each side's each army this tick, by `owner * RULES.groups + army`. */
  leaders: (Entity | undefined)[];
}
const SCRATCH = new WeakMap<Game, Scratch>();

function scratch(g: Game): Scratch {
  let s = SCRATCH.get(g);
  if (!s) {
    s = { all: new Buckets(g.map.w, g.map.h), mobile: new Buckets(g.map.w, g.map.h), leaders: new Array(g.players.length * RULES.groups).fill(undefined) };
    SCRATCH.set(g, s);
  }
  return s;
}

// ---------------------------------------------------------------- helpers

const isFighter = (e: Entity) => e.owner >= 0 && !isWorker(e.kind) && e.kind !== K.Egg && !DEFS[e.kind]!.building;

function nearFootprint(e: Entity, b: Entity, slack: number): boolean {
  const half = (def(b.kind).size * TILE) / 2 + slack;
  return Math.abs(e.x - b.x) <= half && Math.abs(e.y - b.y) <= half;
}

/** How far a weapon reaches against one target: high ground outranges low ground, for anything that shoots. */
/**
 * What a soldier's leader is known for, if it is one of those the leader names and the leader still stands:
 * the Ranger's Archers, the Knight's blades. Nothing for anyone else.
 */
function known(g: Game, e: Entity): Spec | undefined {
  if (e.group < 0 || e.group >= RULES.reserve || e.lead > 0 || e.owner < 0) return undefined;
  const h = scratch(g).leaders[e.owner * RULES.groups + e.group];
  if (!h || h.hp <= 0 || h.spec === 0) return undefined;
  const s = SPECS[h.spec];
  return s && s.kinds.includes(e.kind) ? s : undefined;
}

function reach(g: Game, e: Entity, t: Entity, d: Def): number {
  // A Frenzy base's Turrets (marked by `lvl`) reach further than ordinary ones.
  if (d.building && e.lvl > 0) return d.range + FRENZY.turretReach;
  // Research can lend reach (Long Rifles, say), and so can a leader; high ground lends more.
  const r = d.range + boost(g, e.owner, e.kind).range + (known(g, e)?.range ?? 0);
  if (d.melee || d.air || def(t.kind).air) return r;
  const high = g.map.high;
  return onLayer(g, high, e.x, e.y) && !onLayer(g, high, t.x, t.y) ? r + RULES.highRange : r;
}

/**
 * The gap between an attacker and the edge of its target, with the target standing at (tx, ty). A building
 * is a circle to anything that shoots; to teeth and horns it is its walls, so that a dinosaur at a corner
 * can bite it as well as one at the middle of a side.
 */
function gap(e: Entity, d: Def, t: Entity, tx: number, ty: number): number {
  const td = def(t.kind);
  if (d.melee && td.building) {
    const half = (td.size * TILE) / 2;
    const ox = Math.max(0, Math.abs(e.x - tx) - half), oy = Math.max(0, Math.abs(e.y - ty) - half);
    return isqrt(ox * ox + oy * oy);
  }
  return dist(e.x, e.y, tx, ty) - td.radius;
}

function inRange(g: Game, e: Entity, t: Entity, d: Def): boolean {
  return gap(e, d, t, t.x, t.y) <= reach(g, e, t, d);
}

// While units are being moved, each one judges the others by where they stood when the moves began.
// Otherwise whoever happens to be moved later in the tick sees a little further into the future.
function reachThen(g: Game, e: Entity, t: Entity, d: Def): number {
  if (d.building && e.lvl > 0) return d.range + FRENZY.turretReach;
  const r = d.range + boost(g, e.owner, e.kind).range + (known(g, e)?.range ?? 0);
  if (d.melee || d.air || def(t.kind).air) return r;
  const high = g.map.high;
  return onLayer(g, high, e.x, e.y) && !onLayer(g, high, t.px, t.py) ? r + RULES.highRange : r;
}

function inRangeThen(g: Game, e: Entity, t: Entity, d: Def): boolean {
  return gap(e, d, t, t.px, t.py) <= reachThen(g, e, t, d);
}

function refuse(g: Game, p: number, why: string): void {
  g.events.push({ t: 'refused', p, why });
}

/**
 * How a side is turned, for the last ties the pathfinder settles; undefined on a two-sided map, where those
 * ties are settled as they always were.
 */
const turnOf = (g: Game, owner: number): number | undefined => (g.mode === 'frenzy' && owner >= 0 ? g.turns[owner] : undefined);

/**
 * The point itself if a unit can stand there, else the middle of the nearest open tile, ties going to the side
 * nearest `from`. `owner` is whose unit is asking.
 */
export function snapOpen(g: Game, x: number, y: number, fromX = x, fromY = y, owner = -1): { x: number; y: number } | null {
  const mx = g.map.w * TILE - 1, my = g.map.h * TILE - 1;
  const cx = Math.max(0, Math.min(mx, Math.trunc(x))), cy = Math.max(0, Math.min(my, Math.trunc(y)));
  if (!g.nav.blockedAt(cx, cy)) return { x: cx, y: cy };
  const o = g.nav.nearestOpenTo(cx, cy, fromX, fromY, turnOf(g, owner));
  if (o < 0) return null;
  return { x: (o % g.map.w) * TILE + TILE / 2, y: Math.floor(o / g.map.w) * TILE + TILE / 2 };
}

/**
 * The tile a coordinate is in. One exactly on the line between two tiles is in the tile on the side of `toward`
 * (or, with nothing to choose by, on the side of the middle of the map): decided by plain rounding, the line
 * would always belong to the tile on one fixed side, and the two ends of the map would disagree.
 */
function tileToward(a: number, toward: number, mid: number): number {
  if (a % TILE !== 0) return tileOf(a);
  const side = toward !== a ? toward : mid;
  return side < a ? a / TILE - 1 : a / TILE;
}

/**
 * Moves an entity one step toward a point. Walks straight when the way is clear, otherwise follows
 * the flow field to the goal. Returns true once it is there.
 */
function moveTo(g: Game, e: Entity, gx: number, gy: number, speed: number, target?: Entity): boolean {
  const nav = g.nav;
  const solid = target !== undefined && (def(target.kind).building || target.kind === K.Pile);
  const slack = solid ? Math.trunc(def(target!.kind).size * TILE * 0.75) : 0;
  const ddx = gx - e.x, ddy = gy - e.y;
  if (ddx * ddx + ddy * ddy <= 24 * 24) return true;
  if (def(e.kind).air) {
    // Flyers go straight there, over rock and rooftops alike.
    const l = isqrt(ddx * ddx + ddy * ddy);
    if (l <= speed) {
      e.x = gx;
      e.y = gy;
    } else {
      e.x += Math.trunc((ddx * speed) / l);
      e.y += Math.trunc((ddy * speed) / l);
    }
    e.fx = ddx;
    e.fy = ddy;
    return false;
  }
  // A unit standing exactly on the line between two tiles is in the one on the side it is heading for, and
  // a goal on a line is in the tile on the walker's side, so that a unit and its mirror image on the far side
  // of the map are always in mirror-image tiles, walking to mirror-image tiles.
  const midX = (nav.w * TILE) / 2, midY = (nav.h * TILE) / 2;
  const tx = tileToward(e.x, gx, midX), ty = tileToward(e.y, gy, midY);
  const goal = Math.max(0, Math.min(nav.h - 1, tileToward(gy, e.y, midY))) * nav.w + Math.max(0, Math.min(nav.w - 1, tileToward(gx, e.x, midX)));
  let sx = gx, sy = gy;
  let escaping = false;
  if (nav.isBlocked(tx, ty)) {
    // Caught inside a new building's outline: step out to the nearest open tile, toward where it was going.
    const o = nav.nearestOpenTo(e.x, e.y, gx, gy, turnOf(g, e.owner));
    if (o < 0) return false;
    sx = (o % nav.w) * TILE + TILE / 2;
    sy = Math.floor(o / nav.w) * TILE + TILE / 2;
    escaping = true;
  } else {
    if (g.tick - e.losTick >= 4) {
      e.los = nav.los(e.x, e.y, gx, gy, slack);
      e.losTick = g.tick;
    }
    if (!e.los) {
      const d = solid
        ? nav.field(nav.w * nav.h + target!.id, () => footprintTiles(g, target!)) // tile goals are keyed by tile, below w * h
        : nav.field(goal, () => [goal]);
      const n = nav.next(d, tx, ty, e.x, e.y, turnOf(g, e.owner) ?? 0);
      if (n >= 0) {
        sx = (n % nav.w) * TILE + TILE / 2;
        sy = Math.floor(n / nav.w) * TILE + TILE / 2;
      } else if (d[ty * nav.w + tx] !== 0) {
        return false; // no way through
      }
    }
  }
  const vx = sx - e.x, vy = sy - e.y;
  const l = isqrt(vx * vx + vy * vy);
  if (l === 0) return false;
  let nx: number, ny: number;
  if (l <= speed) {
    nx = sx;
    ny = sy;
  } else {
    nx = e.x + Math.trunc((vx * speed) / l);
    ny = e.y + Math.trunc((vy * speed) / l);
  }
  if (!escaping && nav.blockedAt(nx, ny)) {
    // Slide along the wall: across first, then up and down. (A side turned a quarter circle tries them the
    // other way about, which is the same thing seen from its corner.)
    const across = !nav.blockedAt(nx, e.y), along = !nav.blockedAt(e.x, ny);
    const acrossFirst = (turnOf(g, e.owner) ?? 0) % 2 === 0;
    if (across && (acrossFirst || !along)) ny = e.y;
    else if (along) nx = e.x;
    else {
      nx = e.x;
      ny = e.y;
    }
  }
  e.fx = vx;
  e.fy = vy;
  e.x = nx;
  e.y = ny;
  return false;
}

// ---------------------------------------------------------------- commands

function nearestWorker(g: Game, owner: number, x: number, y: number): Entity | undefined {
  let best: Entity | undefined;
  let bestD = 1 << 30;
  for (const e of g.ents) {
    if (e.owner !== owner || !isWorker(e.kind) || e.hp <= 0 || e.ws === W.ToSite || e.ws === W.Build || e.ws === W.Recycled) continue;
    const d = dist(e.x, e.y, x, y) + (e.carry > 0 ? TILE * 2 : 0);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

function releasePile(g: Game, w: Entity): void {
  const pile = w.pile ? g.byId.get(w.pile) : undefined;
  if (pile && pile.busy === w.id) pile.busy = 0;
}

function assignBuilder(g: Game, w: Entity, site: Entity): void {
  releasePile(g, w);
  w.ws = W.ToSite;
  w.site = site.id;
  w.losTick = -99;
  site.builder = w.id;
}

function cmdBuild(g: Game, c: Extract<Command, { t: 'build' }>): void {
  const pl = g.players[c.p];
  const d = DEFS[c.kind];
  if (!pl || !d || !d.building || !FACTIONS[pl.faction].buildings.includes(c.kind)) return;
  if (!Number.isInteger(c.tx) || !Number.isInteger(c.ty)) return;
  const wants = buildBlock(g, c.p, c.kind);
  if (wants) return refuse(g, c.p, `${wants} first`);
  const cx = c.tx * TILE + (d.size * TILE) / 2, cy = c.ty * TILE + (d.size * TILE) / 2;
  if (!canPlace(g, c.p, c.kind, c.tx, c.ty)) {
    if (isRefinery(c.kind)) return refuse(g, c.p, `${article(d.name, true)} goes on a battery pack`);
    if (pl.faction === 'dino' && !isHall(c.kind) && !onNestingGround(g, c.p, cx, cy)) return refuse(g, c.p, 'That goes on nesting ground, near a Nest');
    return refuse(g, c.p, "Can't build there");
  }
  if (pl.blocks < d.cost) return refuse(g, c.p, 'Not enough Blocks');
  if (pl.gas < d.gas) return refuse(g, c.p, 'Not enough Batteries');
  const w = nearestWorker(g, c.p, cx, cy);
  if (!w) return refuse(g, c.p, `No ${def(FACTIONS[pl.faction].worker).name} free to ${pl.faction === 'dino' ? 'become it' : 'build'}`);
  const cell = isRefinery(c.kind) ? cellAt(g, c.tx, c.ty) : undefined;
  pl.blocks -= d.cost;
  pl.gas -= d.gas;
  pl.stats.spent += d.cost + d.gas;
  const s = spawn(g, c.kind, c.p, cx, cy);
  s.built = false;
  s.hp = Math.max(1, Math.trunc(d.hp / 10));
  if (cell) {
    // The pack stays where it is; the Refinery and the pack remember each other.
    cell.site = s.id;
    s.pile = cell.id;
  } else {
    g.nav.setRect(c.tx, c.ty, d.size, 1);
  }
  assignBuilder(g, w, s);
}

function cmdCancel(g: Game, c: Extract<Command, { t: 'cancel' }>): void {
  const pl = g.players[c.p];
  const s = g.byId.get(c.id);
  if (!pl || !s || s.owner !== c.p || !def(s.kind).building || s.built || s.hp <= 0) return;
  const d = def(s.kind);
  const share = s.progress === 0 ? 100 : RULES.cancelRefund;
  const back = Math.trunc((d.cost * share) / 100), back2 = Math.trunc((d.gas * share) / 100);
  pl.blocks += back;
  pl.gas += back2;
  pl.stats.spent -= back + back2;
  if (s.builder === -1) {
    // The Gatherer that had become it steps back out.
    const w = spawn(g, FACTIONS[pl.faction].worker, c.p, s.x, s.y);
    w.losTick = -99;
  }
  s.hp = 0;
  s.progress = -1; // marks a cancel, so it isn't counted as a loss
}

function producerFor(g: Game, owner: number, kind: Kind, idleOnly: boolean): Entity | undefined {
  const at = def(kind).madeAt;
  let best: Entity | undefined;
  for (const e of g.ents) {
    if (e.owner !== owner || e.kind !== at || !e.built || e.hp <= 0) continue;
    if (e.kind === K.Nest) {
      // A Nest hatches as many at once as it has eggs: the fullest Nest gives one up.
      if (e.eggs > 0 && (!best || e.eggs > best.eggs)) best = e;
      continue;
    }
    if (e.queue.length >= (idleOnly ? 1 : RULES.queueMax)) continue;
    if (!best || e.queue.length < best.queue.length) best = e;
  }
  return best;
}

/** Where eggs sit around a Nest while they hatch, in the order the places are filled. */
const EGG_SPOTS: readonly { x: number; y: number }[] = (() => {
  const r = TILE * 2 + Math.trunc(TILE * 0.55), d = Math.trunc(TILE * 0.72);
  const out: { x: number; y: number }[] = [];
  // Along each side of the Nest, from the middle outward, the four sides taking turns.
  for (const k of [0, 1, -1, 2, -2]) for (const [sx, sy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
    out.push(sx !== 0 ? { x: sx * r, y: sx * k * d } : { x: -sy * k * d, y: sy * r });
  }
  return out;
})();

/** Rolls an egg out of a Nest to hatch into `kind`. Eggs hatch side by side, however many there are. */
function layEgg(g: Game, nest: Entity, kind: Kind): void {
  const taken = g.ents.filter((e) => e.kind === K.Egg && e.owner === nest.owner && e.hp > 0);
  let at: { x: number; y: number } | null = null;
  for (const sp of EGG_SPOTS) {
    const o = turned(g, nest.owner, sp.x, sp.y);
    const x = nest.x + o.x, y = nest.y + o.y;
    if (g.nav.blockedAt(x, y) || taken.some((e) => Math.abs(e.x - x) < TILE / 2 && Math.abs(e.y - y) < TILE / 2)) continue;
    at = { x, y };
    break;
  }
  const first = turned(g, nest.owner, EGG_SPOTS[0]!.x, EGG_SPOTS[0]!.y);
  at ??= snapOpen(g, nest.x + first.x, nest.y + first.y, nest.x, nest.y) ?? { x: nest.x, y: nest.y };
  const egg = spawn(g, K.Egg, nest.owner, at.x, at.y);
  egg.queue.push(kind);
  egg.fx = at.x - nest.x;
  egg.fy = at.y - nest.y;
}

function tryTrain(g: Game, p: number, kind: Kind, auto: boolean): boolean {
  const pl = g.players[p];
  const d = DEFS[kind];
  // In Frenzy nothing is trained: the base makes its own.
  if (g.mode === 'frenzy') return false;
  if (pl && kind === FACTIONS[pl.faction].hero) return hireHero(g, p, auto);
  if (!pl || !d || d.building || !FACTIONS[pl.faction].units.includes(kind)) return false;
  const lacks = missing(g, p, d.madeAt ? [d.madeAt, ...d.needs] : d.needs);
  if (lacks) {
    if (!auto) refuse(g, p, `Needs ${article(def(lacks).name)}`);
    return false;
  }
  const b = producerFor(g, p, kind, auto);
  if (!b) {
    if (!auto) refuse(g, p, pl.faction === 'dino' ? 'No egg ready yet' : 'Queue is full');
    return false;
  }
  if (pl.blocks < d.cost) {
    if (!auto) refuse(g, p, 'Not enough Blocks');
    return false;
  }
  if (pl.gas < d.gas) {
    if (!auto) refuse(g, p, 'Not enough Batteries');
    return false;
  }
  if (countSupply(g, p) + d.supply * d.brood > supplyCap(g, p)) {
    if (!auto) refuse(g, p, 'Supply cap reached: take another base');
    return false;
  }
  pl.blocks -= d.cost;
  pl.gas -= d.gas;
  pl.stats.spent += d.cost + d.gas;
  if (b.kind === K.Nest) {
    b.eggs--;
    layEgg(g, b, kind);
  } else {
    b.queue.push(kind);
  }
  return true;
}

// ---------------------------------------------------------------- Classic's heroes and armies

/** The hero leading one of a side's armies, if it stands. (During the tick's commands; later the scratch list is quicker.) */
function leaderNow(g: Game, owner: number, group: number): Entity | undefined {
  for (const e of g.ents) if (e.owner === owner && e.lead === group + 1 && e.hp > 0) return e;
  return undefined;
}

/** A side's finished Headquarters nearest a point; of two as near, the one nearer the middle of the map. */
function nearestHallTo(g: Game, owner: number, x: number, y: number, quiet = false): Entity | undefined {
  const mx = (g.map.w * TILE) / 2, my = (g.map.h * TILE) / 2;
  let best: Entity | undefined, bestD = 1 << 30, bestM = 1 << 30;
  for (const e of g.ents) {
    if (e.owner !== owner || !isHall(e.kind) || !e.built || e.hp <= 0) continue;
    // Quiet: no enemy soldier or hero within `heroQuiet` of it.
    if (quiet && g.ents.some((o) => o.owner >= 0 && o.owner !== owner && o.hp > 0 && fights(o) && dist(o.x, o.y, e.x, e.y) <= RULES.heroQuiet)) continue;
    const d = dist(e.x, e.y, x, y), m = dist(e.x, e.y, mx, my);
    if (d < bestD || (d === bestD && m < bestM)) {
      best = e;
      bestD = d;
      bestM = m;
    }
  }
  return best;
}

/**
 * Hires a side's next hero: paid for now, it arrives at a Headquarters after `RULES.heroTime`, at level 1, to
 * lead the first army that has no hero. A side has three at most, counting the fallen and those on the way.
 */
function hireHero(g: Game, p: number, auto: boolean): boolean {
  const pl = g.players[p]!;
  const no = (why: string): boolean => {
    if (!auto) refuse(g, p, why);
    return false;
  };
  const taken = new Set<number>(pl.bench.map((b) => b.group));
  let hall: Entity | undefined;
  for (const e of g.ents) {
    if (e.owner !== p || e.hp <= 0) continue;
    if (e.lead > 0) taken.add(e.lead - 1);
    // Two of one side's own may be told apart by id: the older Headquarters is where the hero arrives.
    if (isHall(e.kind) && e.built && (!hall || e.id < hall.id)) hall = e;
  }
  if (taken.size >= RULES.heroMax) return no('Three heroes is the most a side can have');
  if (!hall) return no(`Needs ${article(def(FACTIONS[pl.faction].hall).name)}`);
  const price = heroPrice(taken.size);
  if (pl.blocks < price.cost) return no('Not enough Blocks');
  if (pl.gas < price.gas) return no('Not enough Batteries');
  pl.blocks -= price.cost;
  pl.gas -= price.gas;
  pl.stats.spent += price.cost + price.gas;
  let group = 0;
  while (taken.has(group)) group++;
  pl.bench.push({ kind: FACTIONS[pl.faction].hero, lvl: 1, group, back: g.tick + RULES.heroTime, x: hall.x, y: hall.y, skills: [] });
  return true;
}

/** Stands a hero at a Headquarters' door, on the side that faces the middle of the map. False if there is no room. */
function placeHero(g: Game, hall: Entity, b: { kind: Kind; lvl: number; group: number; skills: readonly number[] }): boolean {
  const mx = (g.map.w * TILE) / 2, my = (g.map.h * TILE) / 2;
  const vx = mx - hall.x, vy = my - hall.y;
  const l = Math.max(1, isqrt(vx * vx + vy * vy));
  const out = def(hall.kind).radius + Math.trunc(TILE * 0.9);
  const door = snapOpen(g, hall.x + Math.trunc((vx * out) / l), hall.y + Math.trunc((vy * out) / l), mx, my, hall.owner);
  if (!door) return false;
  const u = spawn(g, b.kind, hall.owner, door.x, door.y);
  u.lvl = b.lvl;
  u.lead = b.group + 1;
  u.group = b.group;
  u.skills = [...b.skills];
  u.hp = maxHp(u);
  u.fx = vx;
  u.fy = vy;
  g.events.push({ t: 'hero', owner: hall.owner, up: true, x: u.x, y: u.y, back: 0, group: b.group });
  return true;
}

/** A soldier or a hero: what a hero learns from, and what makes a Headquarters no place for a hero to come back to. */
const fights = (e: Entity): boolean => e.lead > 0 || e.camp > 0 || (!def(e.kind).building && !isWorker(e.kind) && e.kind !== K.Egg && def(e.kind).range > 0);

/**
 * Heroes that were hired or had fallen come back when their time is up: at the Headquarters nearest where they
 * fell that has no enemy at its door, or at the nearest of all if every one has.
 */
function heroesReturn(g: Game): void {
  for (const pl of g.players) {
    if (pl.bench.length === 0) continue;
    pl.bench = pl.bench.filter((b) => {
      if (b.back > g.tick) return true;
      const hall = nearestHallTo(g, pl.id, b.x, b.y, true) ?? nearestHallTo(g, pl.id, b.x, b.y);
      return !hall || !placeHero(g, hall, b);
    });
  }
}

/** Notes which hero leads which army this tick, and lets old alarms lapse. */
function muster(g: Game): void {
  const L = scratch(g).leaders;
  L.fill(undefined);
  if (g.mode === 'frenzy') return;
  // (A battle has heroes that lead, as Classic has, but nobody comes back in the middle of one.)
  if (g.mode === 'classic') heroesReturn(g);
  for (const pl of g.players) pl.march.fill(0);
  for (const e of g.ents) if (e.lead > 0 && e.hp > 0 && e.owner >= 0) {
    L[e.owner * RULES.groups + e.lead - 1] = e;
    g.players[e.owner]!.march[e.lead - 1] = SKILLS[SK.logistics].per * skill(e, SK.logistics);
  }
  for (const pl of g.players) {
    if (pl.alarms.length > 0) pl.alarms = pl.alarms.filter((a) => g.tick - a.tick < RULES.alarmTicks);
  }
}

/** What a unit's hero adds, in percent for each of the hero's levels: nothing unless it is one of that hero's army and near it. */
function aura(g: Game, e: Entity, per: number, sk: number): number {
  if (e.group < 0 || e.group >= RULES.reserve || e.lead > 0 || e.owner < 0) return 0;
  const h = scratch(g).leaders[e.owner * RULES.groups + e.group];
  // So much for each of the hero's levels, and more for its Offence or Defence; Leadership carries it further.
  return h && h.hp > 0 && dist(e.x, e.y, h.x, h.y) <= auraReach(h) ? per * h.lvl + SKILLS[sk]!.per * skill(h, sk) : 0;
}

/** How far a hero's army feels it. */
const auraReach = (h: Entity): number => RULES.auraReach + SKILLS[SK.leadership].per * skill(h, SK.leadership);

/** A hero takes one of the two skills its next pick offers. */
function cmdSkill(g: Game, c: Extract<Command, { t: 'skill' }>): void {
  if (g.mode !== 'classic' || !Number.isInteger(c.army) || c.army < 0 || c.army >= RULES.reserve || (c.pick !== 0 && c.pick !== 1)) return;
  const h = leaderNow(g, c.p, c.army);
  if (!h || picksWaiting(h) === 0) return;
  const sk = SKILL_PICKS[skillsPicked(h)]![c.pick]!;
  const before = maxHp(h);
  while (h.skills.length <= sk) h.skills.push(0);
  h.skills[sk]!++;
  h.hp += maxHp(h) - before;
  g.events.push({ t: 'skill', owner: h.owner, group: c.army, skill: sk, x: h.x, y: h.y });
}

/** A hero learns from what fell near it. Each level makes it tougher, and its army with it. */
function learnLeader(g: Game, h: Entity, xp: number): void {
  if (h.lvl >= RULES.heroLevels) return;
  h.xp += Math.trunc((xp * (100 + SKILLS[SK.learning].per * skill(h, SK.learning))) / 100);
  while (h.lvl < RULES.heroLevels && h.xp >= RULES.heroXp * h.lvl) {
    h.xp -= RULES.heroXp * h.lvl;
    const before = maxHp(h);
    h.lvl++;
    h.hp += maxHp(h) - before;
    g.events.push({ t: 'level', owner: h.owner, level: h.lvl, x: h.x, y: h.y, group: h.lead - 1 });
  }
  if (h.lvl >= RULES.heroLevels) h.xp = 0;
}

/**
 * Classic, after a tick's losses: a fallen hero goes off to come back later, and every enemy hero within reach
 * of something that fell shares what it was worth as experience. All of it is added up before anyone levels,
 * so the order things fell in decides nothing.
 */
function afterLosses(g: Game, dead: readonly Entity[]): void {
  const L = scratch(g).leaders;
  const gain = new Map<Entity, number>();
  for (const e of dead) {
    if ((e.owner < 0 && e.camp === 0) || e.progress === -1) continue;
    if (e.lead > 0) {
      const back = g.tick + RULES.heroBack + RULES.heroBackPer * e.lvl;
      g.players[e.owner]!.bench.push({ kind: e.kind, lvl: e.lvl, group: e.lead - 1, back, x: e.x, y: e.y, skills: [...e.skills] });
      g.events.push({ t: 'hero', owner: e.owner, up: false, x: e.x, y: e.y, back, group: e.lead - 1 });
    }
    // A hero learns from battle: from soldiers and heroes that fall, not from Workers, eggs or buildings.
    if (!fights(e)) continue;
    const w = e.lead > 0 ? RULES.heroBounty * e.lvl : worth(e.kind);
    if (w <= 0) continue;
    // From an enemy, the other side's heroes that were near; from a camp's guard, every hero that was.
    const near: Entity[] = [];
    for (const pl of g.players) {
      if (pl.id === e.owner) continue;
      for (let k = 0; k < RULES.reserve; k++) {
        const h = L[pl.id * RULES.groups + k];
        if (h && h.hp > 0 && dist(h.x, h.y, e.x, e.y) <= RULES.heroReach) near.push(h);
      }
    }
    for (const h of near) gain.set(h, (gain.get(h) ?? 0) + Math.trunc(w / near.length));
  }
  for (const [h, xp] of gain) learnLeader(g, h, xp);
}

/** A unit sent to join an army walks to its hero, wherever the hero goes, and falls in when it gets there. */
function fallIn(g: Game, e: Entity): void {
  const h = scratch(g).leaders[e.owner * RULES.groups + e.group];
  if (!h || h.hp <= 0) {
    e.join = 0;
    return;
  }
  if (dist(e.x, e.y, h.px, h.py) <= RULES.joinReach) {
    e.join = 0;
    e.timer = 0;
    if (!h.arrived && (h.mode === O.Attack || h.mode === O.Move)) {
      // The army is on the march: it takes the hero's own order.
      e.mode = h.mode;
      e.dx = h.dx;
      e.dy = h.dy;
      e.arrived = false;
      e.losTick = -99;
    } else {
      e.mode = h.mode === O.Hold ? O.Hold : O.Idle;
      e.ax = e.x;
      e.ay = e.y;
      e.dx = e.x;
      e.dy = e.y;
      e.arrived = true;
    }
  } else if (g.tick % 10 === 0 || e.arrived) {
    e.mode = O.Attack;
    e.dx = h.px;
    e.dy = h.py;
    e.arrived = false;
    e.losTick = -99;
  }
}

/** The alarm nearest a unit, of those within its reach: of two as near, the one nearer the middle of the map. */
function nearestAlarm(g: Game, e: Entity): { x: number; y: number } | undefined {
  const mx = (g.map.w * TILE) / 2, my = (g.map.h * TILE) / 2;
  let best: { x: number; y: number } | undefined, bestD = RULES.guardReach + 1, bestM = 1 << 30;
  for (const a of g.players[e.owner]!.alarms) {
    const d = dist(e.x, e.y, a.x, a.y), m = dist(a.x, a.y, mx, my);
    if (d < bestD || (d === bestD && m < bestM)) {
      best = a;
      bestD = d;
      bestM = m;
    }
  }
  return best;
}

/**
 * The Reserve is the home guard. A Reserve unit with nothing to do goes to wherever its side's buildings or
 * Workers are being hurt, fights there, and walks back to its post when the attack is over. One told to hold stays.
 */
function guardDuty(g: Game, e: Entity): void {
  if (e.guard) {
    const a = nearestAlarm(g, e);
    if (!a) {
      if (e.tgt) return;
      e.guard = 0;
      e.mode = O.Attack;
      e.dx = e.gx;
      e.dy = e.gy;
      e.arrived = false;
      e.timer = 0;
      e.losTick = -99;
    } else if (g.tick % 10 === 0 && (e.dx !== a.x || e.dy !== a.y)) {
      e.mode = O.Attack;
      e.dx = a.x;
      e.dy = a.y;
      e.arrived = false;
      e.losTick = -99;
    }
  } else if (e.mode === O.Idle) {
    const a = nearestAlarm(g, e);
    if (!a) return;
    e.guard = 1;
    e.gx = e.ax;
    e.gy = e.ay;
    e.mode = O.Attack;
    e.dx = a.x;
    e.dy = a.y;
    e.arrived = false;
    e.timer = 0;
    e.losTick = -99;
  }
}

/** Something of a side's was hurt: its Reserve hears of it. Blows close together are one alarm. */
function raiseAlarm(g: Game, t: Entity): void {
  const pl = g.players[t.owner]!;
  for (const a of pl.alarms) {
    if (dist(a.x, a.y, t.x, t.y) <= TILE * 6) {
      a.tick = g.tick;
      return;
    }
  }
  if (pl.alarms.length >= 8) return;
  const at = snapOpen(g, t.x, t.y, t.x, t.y, t.owner);
  if (at) pl.alarms.push({ x: at.x, y: at.y, tick: g.tick });
}

/** Research is queued at its building, like a unit; an item with levels is studied one level at a time. */
function cmdResearch(g: Game, c: Extract<Command, { t: 'research' }>): void {
  const pl = g.players[c.p];
  if (!pl || !isResearch(c.kind) || !FACTIONS[pl.faction].tech.includes(c.kind)) return;
  const why = researchBlock(g, c.p, c.kind);
  if (why) return refuse(g, c.p, why);
  const level = techLevel(pl, c.kind);
  const at = def(c.kind).madeAt!;
  let lab: Entity | undefined;
  for (const e of g.ents) {
    if (e.owner !== c.p || e.kind !== at || e.hp <= 0 || !e.built) continue;
    if (e.studies.length < RULES.queueMax && (!lab || e.studies.length < lab.studies.length)) lab = e;
  }
  if (!lab) return refuse(g, c.p, 'Queue is full');
  const price = researchCost(c.kind, level);
  if (pl.blocks < price.cost) return refuse(g, c.p, 'Not enough Blocks');
  if (pl.gas < price.gas) return refuse(g, c.p, 'Not enough Batteries');
  pl.blocks -= price.cost;
  pl.gas -= price.gas;
  pl.stats.spent += price.cost + price.gas;
  lab.studies.push(c.kind);
}

/**
 * Sends `n` of a side's Workers home to be recycled. The rules pick the ones with least to do: idle ones first,
 * then those at a pile with more Workers than it serves well, then those hauling Blocks, then those on
 * Batteries; never one that is building. Among equals, the one nearest a Headquarters goes, then the one
 * nearer the middle of the map. Its supply is free at once; at the Headquarters it hands in what it carries
 * and gives back `RULES.recycleRefund` percent of its price.
 */
function cmdRecycle(g: Game, c: Extract<Command, { t: 'recycle' }>): void {
  const pl = g.players[c.p];
  if (!pl || pl.out || !Number.isInteger(c.n) || c.n < 1) return;
  const crowd = new Map<number, number>();
  for (const e of g.ents) {
    if (e.owner === c.p && isWorker(e.kind) && e.pile && (e.ws === W.ToPile || e.ws === W.Harvest || e.ws === W.ToHQ)) {
      crowd.set(e.pile, (crowd.get(e.pile) ?? 0) + 1);
    }
  }
  const cx = (g.map.w * TILE) / 2, cy = (g.map.h * TILE) / 2;
  const picks: { e: Entity; rank: number; home: number; mid: number }[] = [];
  for (const e of g.ents) {
    if (e.owner !== c.p || !isWorker(e.kind) || e.hp <= 0) continue;
    if (e.ws === W.ToSite || e.ws === W.Build || e.ws === W.Recycled) continue;
    const pile = e.pile ? g.byId.get(e.pile) : undefined;
    const rank = e.ws === W.Idle || !pile ? 0 : isRefinery(pile.kind) ? 3 : (crowd.get(pile.id) ?? 0) > RULES.perPile ? 1 : 2;
    const hq = nearestHQ(g, e);
    picks.push({ e, rank, home: hq ? dist(e.x, e.y, hq.x, hq.y) : 1 << 30, mid: dist(e.x, e.y, cx, cy) });
  }
  // Two Workers of one side may be compared by id, as a last resort: they are never mirror images of each other.
  picks.sort((a, b) => a.rank - b.rank || a.home - b.home || a.mid - b.mid || a.e.id - b.e.id);
  for (const { e } of picks.slice(0, c.n)) {
    releasePile(g, e);
    e.pile = 0;
    e.ws = W.Recycled;
    e.losTick = -99;
  }
}

function article(name: string, capital = false): string {
  const an = 'AEIOU'.includes(name[0]!);
  return `${capital ? (an ? 'An' : 'A') : an ? 'an' : 'a'} ${name}`;
}

function cmdOrder(g: Game, c: Extract<Command, { t: 'order' }>): void {
  const pl = g.players[c.p];
  if (!pl || !Number.isInteger(c.group) || c.group < 0 || c.group >= RULES.groups) return;
  if (c.mode !== O.Attack && c.mode !== O.Move && c.mode !== O.Hold) return;
  const units = groupUnits(g, c.p, c.group);
  if (c.mode === O.Hold) {
    const cen = centroid(units, g.map);
    pl.groups[c.group] = { mode: O.Hold, x: cen.x, y: cen.y };
    for (const u of units) {
      u.mode = O.Hold;
      u.dx = u.x;
      u.dy = u.y;
      u.arrived = true;
      u.guard = 0;
    }
    return;
  }
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const from = centroid(units, g.map);
  const at = units.length > 0 ? snapOpen(g, c.x, c.y, from.x, from.y, c.p) : snapOpen(g, c.x, c.y, c.x, c.y, c.p);
  if (!at) return;
  pl.groups[c.group] = { mode: c.mode, x: at.x, y: at.y };
  const mx = g.map.w * TILE, my = g.map.h * TILE;
  // Another side's formation is side 0's turned the way that side is turned, like everything else on the map.
  units.forEach((u, i) => {
    const s = SLOTS[i % SLOTS.length]!, o = turned(g, c.p, s.x, s.y);
    let sx = at.x + o.x, sy = at.y + o.y;
    if (sx < 0 || sy < 0 || sx >= mx || sy >= my || (!def(u.kind).air && g.nav.blockedAt(sx, sy))) {
      sx = at.x;
      sy = at.y;
    }
    u.mode = c.mode;
    u.dx = sx;
    u.dy = sy;
    u.arrived = false;
    u.losTick = -99;
    u.timer = 0;
    u.guard = 0;
    if (c.mode === O.Move) u.tgt = 0;
  });
}

function cmdAssign(g: Game, c: Extract<Command, { t: 'assign' }>): void {
  const pl = g.players[c.p];
  // In Frenzy the last group is the hero's own: nothing joins it and it joins nothing.
  const ok = (n: number) => Number.isInteger(n) && n >= 0 && n < RULES.groups && !(g.mode === 'frenzy' && n === FRENZY.heroGroup);
  if (!pl || !ok(c.from) || !ok(c.to) || c.from === c.to) return;
  const dest = groupUnits(g, c.p, c.to);
  const moved: Entity[] = [];
  for (const u of groupUnits(g, c.p, c.from)) {
    // A hero stays with the army it leads.
    if (u.lead > 0) continue;
    if (c.kind && u.kind !== c.kind) continue;
    if (c.count > 0 && moved.length >= c.count) break;
    u.group = c.to;
    u.guard = 0;
    u.join = 0;
    moved.push(u);
  }
  if (moved.length === 0) return;
  // Sent to an army with a hero at its head: they walk to the hero, wherever it goes, before anything else.
  if (g.mode === 'classic' && leaderNow(g, c.p, c.to)) for (const u of moved) u.join = 1;
  if (dest.length > 0) {
    const mid = centroid(dest, g.map);
    const cen = snapOpen(g, mid.x, mid.y, mid.x, mid.y, c.p);
    if (!cen) return;
    for (const u of moved) {
      u.mode = O.Attack;
      u.dx = cen.x;
      u.dy = cen.y;
      u.arrived = false;
      u.losTick = -99;
      u.timer = 0;
    }
  } else {
    const cen = centroid(moved, g.map);
    pl.groups[c.to] = { mode: O.Idle, x: cen.x, y: cen.y };
    for (const u of moved) {
      u.mode = O.Idle;
      u.ax = u.x;
      u.ay = u.y;
      u.arrived = true;
    }
  }
}

const PHASE: Record<string, number> = { order: 0, assign: 0, rally: 0, cast: 0, skill: 0, cancel: 1, build: 2, train: 3, research: 3, repeat: 3, unlock: 3, recycle: 3 };

function runCommands(g: Game): void {
  if (g.pending.length === 0) return;
  const due = g.pending.filter((p) => p.tick <= g.tick);
  if (due.length === 0) return;
  g.pending = g.pending.filter((p) => p.tick > g.tick);
  // Within a tick, whose command arrived first must decide nothing. Orders run first and see the map as the
  // tick found it; then cancelled sites are cleared; then buildings go down; then everything that touches
  // only its own side. Two sides claiming the same ground on the same tick are both turned away.
  due.sort((a, b) => (PHASE[a.cmd.t] ?? 3) - (PHASE[b.cmd.t] ?? 3));
  const clash = new Set<Command>();
  const sites = due.map(({ cmd }) => {
    if (cmd.t !== 'build' || !g.players[cmd.p] || !Number.isInteger(cmd.tx) || !Number.isInteger(cmd.ty)) return null;
    if (!DEFS[cmd.kind]?.building || !canPlace(g, cmd.p, cmd.kind, cmd.tx, cmd.ty)) return null;
    return { cmd, tx: cmd.tx, ty: cmd.ty, size: DEFS[cmd.kind]!.size };
  });
  for (const a of sites) for (const b of sites) {
    if (!a || !b || a.cmd.p === b.cmd.p) continue;
    if (a.tx < b.tx + b.size && b.tx < a.tx + a.size && a.ty < b.ty + b.size && b.ty < a.ty + a.size) clash.add(a.cmd);
  }
  // Abilities are judged against the map as the tick found it, all of them, before any takes effect: a hero
  // stunned by a Roar on this tick still gets off the Grenade it threw on this tick, whoever's order came first.
  const frenzy = g.mode === 'frenzy';
  const casting = new Set<Command>();
  if (frenzy) {
    for (const { cmd } of due) {
      if (cmd.t !== 'cast') continue;
      const why = castOk(g, cmd);
      if (why === '') casting.add(cmd);
      else if (why !== 'no' && g.players[cmd.p]) refuse(g, cmd.p, why);
    }
  }
  for (const { cmd } of due) {
    g.log.push({ tick: g.tick, cmd });
    if (clash.has(cmd)) {
      refuse(g, cmd.p, "Can't build there");
      continue;
    }
    if (frenzy) {
      // A side that is out gives no orders, and nobody builds, trains or cancels: bases make their own. There are no Workers to recycle.
      if (g.players[cmd.p]?.out || cmd.t === 'build' || cmd.t === 'cancel' || cmd.t === 'train' || cmd.t === 'recycle') continue;
      if (cmd.t === 'cast') {
        if (casting.has(cmd)) castNow(g, cmd);
        continue;
      }
      if (cmd.t === 'research') {
        frenzyResearch(g, cmd);
        continue;
      }
      if (cmd.t === 'repeat') {
        frenzyMix(g, cmd);
        continue;
      }
      if (cmd.t === 'unlock') {
        frenzyUnlock(g, cmd);
        continue;
      }
    }
    switch (cmd.t) {
      case 'build': cmdBuild(g, cmd); break;
      case 'cancel': cmdCancel(g, cmd); break;
      case 'train': tryTrain(g, cmd.p, cmd.kind, false); break;
      case 'research': cmdResearch(g, cmd); break;
      case 'repeat': {
        const pl = g.players[cmd.p];
        if (!pl || !FACTIONS[pl.faction].units.includes(cmd.kind)) break;
        pl.repeat = pl.repeat.filter((k) => k !== cmd.kind);
        if (cmd.on) pl.repeat.push(cmd.kind);
        break;
      }
      case 'order': cmdOrder(g, cmd); break;
      case 'assign': cmdAssign(g, cmd); break;
      case 'recycle': cmdRecycle(g, cmd); break;
      case 'skill': cmdSkill(g, cmd); break;
      case 'concede': {
        // A Frenzy round is lost only by losing the base.
        const pl = g.players[cmd.p];
        if (pl && !frenzy) pl.out = true;
        break;
      }
      case 'rally': {
        const pl = g.players[cmd.p];
        if (frenzy && cmd.group === FRENZY.heroGroup) break;
        if (pl && Number.isInteger(cmd.group) && cmd.group >= 0 && cmd.group < RULES.groups) pl.rally = cmd.group;
        break;
      }
    }
  }
}

// ---------------------------------------------------------------- production

/** Puts a new unit beside whatever made it (a building, or the egg it hatched from) and sends it on its way. */
export function spawnUnit(g: Game, b: Entity, kind: Kind): void {
  const pl = g.players[b.owner]!;
  const bd = def(b.kind);
  let tx = (g.map.w * TILE) / 2, ty = (g.map.h * TILE) / 2;
  let members: Entity[] = [], sent = false;
  if (isWorker(kind)) {
    let bestD = 1 << 30;
    for (const p of g.ents) {
      if (p.kind !== K.Pile) continue;
      const d = dist(b.x, b.y, p.x, p.y);
      if (d < bestD) {
        bestD = d;
        tx = p.x;
        ty = p.y;
      }
    }
  } else {
    // A hero is not a gathering place: an army's first unit gathers by its building, hero or no hero.
    members = groupUnits(g, b.owner, pl.rally).filter((m) => m.lead === 0);
    const gs = pl.groups[pl.rally]!;
    if (members.length > 0) {
      // (A group that has never been sent anywhere has no destination to follow: Classic checks, Frenzy never needs to.)
      if (members.some((m) => !m.arrived) && gs.mode !== O.Hold && (gs.mode !== O.Idle || g.mode === 'frenzy')) {
        tx = gs.x;
        ty = gs.y;
      } else {
        const c = centroid(members, g.map);
        tx = c.x;
        ty = c.y;
      }
    } else if (g.mode === 'frenzy' && (gs.mode === O.Attack || gs.mode === O.Move)) {
      // Frenzy: a group that has been sent somewhere is still headed there when its last unit has fallen,
      // and whatever the base turns out next goes the same way.
      tx = gs.x;
      ty = gs.y;
      sent = true;
    }
  }
  const vx = tx - b.x, vy = ty - b.y;
  const l = Math.max(1, isqrt(vx * vx + vy * vy));
  // A unit walks out of a building's door; a hatchling stands where its egg lay.
  const out = b.kind === K.Egg ? 0 : bd.radius + Math.trunc(TILE * 0.9);
  const door = snapOpen(g, b.x + Math.trunc((vx * out) / l), b.y + Math.trunc((vy * out) / l), tx, ty, b.owner);
  if (!door) return;
  const u = spawn(g, kind, b.owner, door.x, door.y);
  u.fx = vx;
  u.fy = vy;
  pl.stats.trained++;
  if (isWorker(kind)) return;
  u.group = pl.rally;
  let goal: { x: number; y: number } | null;
  if (members.length > 0 || sent) {
    goal = snapOpen(g, tx, ty, tx, ty, b.owner);
  } else {
    // An empty group gathers a few steps out from the building, toward the middle of the map.
    const s = SLOTS[g.tick % 9]!, o = turned(g, b.owner, s.x, s.y);
    const gx = b.x + Math.trunc((vx * (out + TILE * 3)) / l) + o.x, gy = b.y + Math.trunc((vy * (out + TILE * 3)) / l) + o.y;
    goal = snapOpen(g, gx, gy, gx, gy, b.owner);
    // That spot is where the group is now headed: whoever comes out next, before this one has arrived, follows it there.
    if (goal) pl.groups[pl.rally] = { mode: O.Attack, x: goal.x, y: goal.y };
  }
  if (goal) {
    u.mode = O.Attack;
    u.dx = goal.x;
    u.dy = goal.y;
    u.arrived = false;
  }
  // Classic (Kyle, Dec 12: new units join an army, not a waiting room): a unit that comes out into an army whose
  // hero stands walks to the hero, wherever it goes, and falls in there, as one sent to reinforce it would. The
  // rule is the same for every side, the opponent's included.
  if (g.mode === 'classic' && leaderNow(g, b.owner, pl.rally)) u.join = 1;
}

/** One tick of work on an unfinished building. True when that finishes it. */
function raise(g: Game, s: Entity): boolean {
  const d = def(s.kind);
  const grow = Math.trunc((d.hp * 9) / 10);
  s.hp += Math.trunc((grow * (s.progress + 1)) / d.time) - Math.trunc((grow * s.progress) / d.time);
  s.progress++;
  if (s.progress < d.time) return false;
  s.built = true;
  s.builder = 0;
  g.events.push({ t: 'done', owner: s.owner, kind: s.kind, x: s.x, y: s.y });
  if (isHall(s.kind)) g.rebalance |= 1 << s.owner;
  return true;
}

function production(g: Game): void {
  const n = g.ents.length;
  for (let i = 0; i < n; i++) {
    const b = g.ents[i]!;
    if (b.hp <= 0) continue;
    if (!b.built) {
      // A Dino building grows by itself once its Gatherer has become it.
      if (b.builder === -1) raise(g, b);
      continue;
    }
    if (b.kind === K.Nest && g.mode === 'classic' && b.eggs < RULES.eggMax && ++b.timer >= RULES.eggTicks) {
      b.eggs++;
      b.timer = 0;
    }
    if (b.studies.length > 0) {
      // Research goes on beside whatever the building trains.
      const kind = b.studies[0]!;
      const pl = g.players[b.owner]!;
      const level = techLevel(pl, kind);
      if (++b.sprog >= researchCost(kind, level).time) {
        b.studies.shift();
        b.sprog = 0;
        const next = Math.min(def(kind).levels, level + 1);
        if (isArms(kind)) pl[researchOf(kind)] = next;
        else {
          pl.tech[kind - 100] = next;
          forgetBoosts(pl);
        }
        g.events.push({ t: 'done', owner: b.owner, kind, x: b.x, y: b.y });
      }
    }
    if (b.queue.length === 0) continue;
    b.qprog++;
    const kind = b.queue[0]!;
    if (b.qprog >= def(kind).time) {
      b.queue.shift();
      b.qprog = 0;
      if (b.kind === K.Egg) {
        // The egg is gone and what was in it stands in its place. Not a loss: it never shows as one.
        for (let k = 0; k < def(kind).brood; k++) spawnUnit(g, b, kind);
        b.hp = 0;
        b.progress = -1;
      } else {
        spawnUnit(g, b, kind);
      }
    }
  }
  if (g.tick % 5 === 0 && g.mode === 'classic') {
    for (const pl of g.players) {
      // Each kind set to keep coming gets its turn; with eggs to share, the turns start one further on each time.
      const n2 = pl.repeat.length, from = pl.faction === 'dino' && n2 > 0 ? pl.stats.trained % n2 : 0;
      for (let k = 0; k < n2; k++) tryTrain(g, pl.id, pl.repeat[(from + k) % n2]!, true);
    }
  }
}

// ---------------------------------------------------------------- workers

/** What is left where a Worker works: a pile of Blocks, or the battery pack under a Refinery. */
function nodeLeft(g: Game, node: Entity): number {
  if (node.kind === K.Pile) return node.amount;
  if (!isRefinery(node.kind) || !node.built || node.hp <= 0) return 0;
  const cell = g.byId.get(node.pile);
  return cell ? cell.amount : 0;
}

function pickPile(g: Game, w: Entity, counts: Map<number, number>): Entity | undefined {
  const hqs = g.ents.filter((e) => e.owner === w.owner && isHall(e.kind) && e.built && e.hp > 0);
  if (hqs.length === 0) return undefined;
  let best: Entity | undefined;
  let bestScore = Number.MAX_SAFE_INTEGER;
  const reach = RULES.baseReach * TILE;
  for (const p of g.ents) {
    const refinery = isRefinery(p.kind) && p.owner === w.owner;
    if (!refinery && p.kind !== K.Pile) continue;
    if (nodeLeft(g, p) <= 0) continue;
    let near = false;
    for (const hq of hqs) {
      if (dist(hq.x, hq.y, p.x, p.y) <= reach) {
        near = true;
        break;
      }
    }
    if (!near) continue;
    const n = counts.get(p.id) ?? 0;
    let score = dist(w.x, w.y, p.x, p.y);
    if (refinery) {
      // A Refinery takes three Workers and no more; a free place there beats a pile a little further off.
      if (n >= RULES.perRefinery) continue;
      score -= TILE * 6;
    } else {
      score += n >= RULES.perPile ? 1_000_000 + n * 200_000 : n * 3 * TILE;
    }
    if (score < bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

/** A Refinery by this Headquarters that still has a place free. */
function openRefinery(g: Game, hq: Entity, counts: Map<number, number>): Entity | undefined {
  const reach = RULES.baseReach * TILE;
  for (const r of g.ents) {
    if (!isRefinery(r.kind) || r.owner !== hq.owner || nodeLeft(g, r) <= 0) continue;
    if ((counts.get(r.id) ?? 0) >= RULES.perRefinery) continue;
    if (dist(hq.x, hq.y, r.x, r.y) <= reach) return r;
  }
  return undefined;
}

function nearestHQ(g: Game, w: Entity): Entity | undefined {
  let best: Entity | undefined;
  let bestD = 1 << 30;
  for (const e of g.ents) {
    if (e.owner !== w.owner || !isHall(e.kind) || !e.built || e.hp <= 0) continue;
    const d = dist(e.x, e.y, w.x, w.y);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

/** A Worker at a Headquarters hands in its load. A Brutal opponent earns more on every load: whole Blocks now, the hundredths kept for the next. */
function deliver(g: Game, e: Entity): void {
  const pl = g.players[e.owner]!;
  let more = 0;
  if (pl.bonus > 0) {
    const owed = e.carry * pl.bonus + pl.bonusLeft[e.cargo === 1 ? 1 : 0];
    more = Math.trunc(owed / 100);
    pl.bonusLeft[e.cargo === 1 ? 1 : 0] = owed % 100;
  }
  if (e.cargo === 1) {
    pl.gas += e.carry + more;
    pl.stats.gathered2 += e.carry;
  } else {
    pl.blocks += e.carry + more;
    pl.stats.gathered += e.carry;
  }
  e.carry = 0;
  e.cargo = 0;
  e.losTick = -99;
}

function workers(g: Game): void {
  // How many Workers each pile and Refinery has, counted before anyone acts and kept up to date as they do.
  // (Counted part-way through, the tally would show one side's Workers after their turn and the other's before.)
  const counts = new Map<number, number>();
  for (const e of g.ents) {
    if (isWorker(e.kind) && e.pile && (e.ws === W.ToPile || e.ws === W.Harvest || e.ws === W.ToHQ)) {
      counts.set(e.pile, (counts.get(e.pile) ?? 0) + 1);
    }
  }
  const assigned = () => counts;
  const leave = (e: Entity) => {
    if (e.pile) counts.set(e.pile, (counts.get(e.pile) ?? 1) - 1);
    e.pile = 0;
  };
  /** A Worker done with a building site goes back to hauling: to the Headquarters with a load, else to look for work. */
  const offSite = (e: Entity) => {
    e.site = 0;
    if (e.carry > 0) {
      e.ws = W.ToHQ;
      if (e.pile) counts.set(e.pile, (counts.get(e.pile) ?? 0) + 1);
    } else {
      e.pile = 0;
      e.ws = W.Idle;
    }
  };
  if (g.rebalance !== 0) {
    // A new Headquarters just opened: move the Workers a base can't use over to it.
    const who = g.rebalance;
    g.rebalance = 0;
    const c = assigned();
    for (const e of g.ents) {
      if (e.owner < 0 || (who & (1 << e.owner)) === 0 || !isWorker(e.kind) || !e.pile) continue;
      if (e.ws !== W.ToPile && e.ws !== W.ToHQ) continue;
      if (g.byId.get(e.pile)?.kind !== K.Pile) continue;
      const n = c.get(e.pile) ?? 0;
      if (n > RULES.perPile) {
        // One on its way back with a load finishes the trip, and looks for new work once it has delivered.
        leave(e);
        if (e.ws === W.ToPile) e.ws = W.Idle;
      }
    }
  }
  const pileReach = Math.trunc(TILE * 0.6);
  for (const e of g.ents) {
    if (!isWorker(e.kind) || e.hp <= 0) continue;
    const speed = speedOf(g, e);
    switch (e.ws) {
      case W.Idle: {
        const pile = pickPile(g, e, assigned());
        if (pile) {
          e.pile = pile.id;
          e.ws = W.ToPile;
          e.losTick = -99;
          counts.set(pile.id, (counts.get(pile.id) ?? 0) + 1);
        }
        break;
      }
      case W.ToPile: {
        const pile = g.byId.get(e.pile);
        if (!pile || nodeLeft(g, pile) <= 0) {
          leave(e);
          e.ws = W.Idle;
          break;
        }
        if (nearFootprint(e, pile, pileReach)) {
          if (isRefinery(pile.kind)) {
            // A Refinery has room for all three of its Workers at once.
            e.ws = W.Harvest;
            e.timer = RULES.harvestTicks;
          } else if (pile.busy === 0 || !g.byId.has(pile.busy)) {
            pile.busy = e.id;
            e.ws = W.Harvest;
            e.timer = RULES.harvestTicks;
          }
        } else {
          moveTo(g, e, pile.x, pile.y, speed, pile);
        }
        break;
      }
      case W.Harvest: {
        const pile = g.byId.get(e.pile);
        if (!pile || (isRefinery(pile.kind) && nodeLeft(g, pile) <= 0)) {
          leave(e);
          e.ws = W.Idle;
          break;
        }
        if (--e.timer <= 0) {
          if (isRefinery(pile.kind)) {
            const cell = g.byId.get(pile.pile)!;
            const take = Math.min(RULES.gasCarry, cell.amount);
            cell.amount -= take;
            e.carry = take;
            e.cargo = 1;
          } else {
            const take = Math.min(RULES.carry + boost(g, e.owner, e.kind).carry, pile.amount);
            pile.amount -= take;
            pile.busy = 0;
            e.carry = take;
            e.cargo = 0;
            if (pile.amount <= 0) pile.hp = 0;
          }
          e.ws = W.ToHQ;
          e.losTick = -99;
        }
        break;
      }
      case W.ToHQ: {
        const hq = nearestHQ(g, e);
        if (!hq) break;
        if (nearFootprint(e, hq, Math.trunc(TILE * 0.7))) {
          deliver(g, e);
          const pile = e.pile ? g.byId.get(e.pile) : undefined;
          if (!pile || pile.kind === K.Pile) {
            // A Refinery by this Headquarters with a place free takes the next Worker to walk past.
            const c = assigned();
            const r = openRefinery(g, hq, c);
            if (r) {
              if (pile) c.set(pile.id, (c.get(pile.id) ?? 1) - 1);
              c.set(r.id, (c.get(r.id) ?? 0) + 1);
              e.pile = r.id;
              e.ws = W.ToPile;
              break;
            }
          }
          if (pile && nodeLeft(g, pile) > 0) e.ws = W.ToPile;
          else {
            leave(e);
            e.ws = W.Idle;
          }
        } else {
          moveTo(g, e, hq.x, hq.y, speed, hq);
        }
        break;
      }
      case W.Recycled: {
        // Home it goes, with whatever it was carrying, and is taken back for part of its price.
        const hq = nearestHQ(g, e);
        if (!hq) break;
        if (nearFootprint(e, hq, Math.trunc(TILE * 0.7))) {
          deliver(g, e);
          const pl = g.players[e.owner]!;
          const back = Math.trunc((def(e.kind).cost * RULES.recycleRefund) / 100);
          pl.blocks += back;
          g.events.push({ t: 'recycled', owner: e.owner, kind: e.kind, x: e.x, y: e.y, amount: back });
          e.hp = 0;
          e.progress = -1;
        } else {
          moveTo(g, e, hq.x, hq.y, speed, hq);
        }
        break;
      }
      case W.ToSite: {
        const s = g.byId.get(e.site);
        if (!s || s.built || s.hp <= 0 || s.builder !== e.id) {
          offSite(e);
          break;
        }
        if (!nearFootprint(e, s, Math.trunc(TILE * 0.75))) {
          moveTo(g, e, s.x, s.y, speed, s);
        } else if (e.kind === K.Gatherer) {
          // A Gatherer doesn't build: it becomes the building, which grows by itself from here on.
          s.builder = -1;
          e.site = 0;
          e.hp = 0;
          e.progress = -1;
        } else {
          e.ws = W.Build;
        }
        break;
      }
      case W.Build: {
        const s = g.byId.get(e.site);
        if (!s || s.built || s.hp <= 0) {
          offSite(e);
          break;
        }
        e.fx = s.x - e.x;
        e.fy = s.y - e.y;
        if (raise(g, s)) offSite(e);
        break;
      }
    }
  }
  if (g.tick % 10 === 0) {
    // A site whose Worker was lost gets another.
    for (const s of g.ents) {
      if (s.built || s.hp <= 0 || s.owner < 0 || s.builder === -1 || !def(s.kind).building) continue;
      const w = s.builder ? g.byId.get(s.builder) : undefined;
      if (w && w.hp > 0 && w.site === s.id) continue;
      const nw = nearestWorker(g, s.owner, s.x, s.y);
      if (nw) assignBuilder(g, nw, s);
    }
  }
}

// ---------------------------------------------------------------- fighting units

function acquire(g: Game, b: Buckets, e: Entity, d: Def, extra: number): number {
  let best = 0;
  let bestScore = 1 << 30, bestRound = 0;
  const n = g.players.length;
  const far = d.range + boost(g, e.owner, e.kind).range + RULES.highRange + extra + (d.building && e.lvl > 0 ? FRENZY.turretReach : 0);
  b.near(e.x, e.y, far + TILE * 3, (o) => {
    // A camp's guards are fair game to both sides; the rest of what belongs to nobody is not a target.
    if (o.owner === e.owner || (o.owner < 0 && o.camp === 0) || o.hp <= 0) return;
    const od = def(o.kind);
    if (d.vs[od.cls] === 0) return;
    // Guards shoot soldiers and heroes: not Workers, eggs or buildings. And no building shoots at a guard.
    if (e.owner < 0 ? od.building || isWorker(o.kind) || o.kind === K.Egg : o.camp > 0 && d.building) return;
    // Nobody goes looking for a camp's guards unasked: a unit takes one on only when it has been sent to that
    // camp to fight, or when a guard has just hurt it.
    if (o.camp > 0 && e.owner >= 0 && g.tick - e.riled > RULES.campRile) {
      const c = g.camps[o.camp - 1]!;
      if (e.mode !== O.Attack || Math.abs(e.dx - c.x) > RULES.campNear || Math.abs(e.dy - c.y) > RULES.campNear) return;
    }
    // Every weapon takes a Classic hero, and a camp's guard, at face value: none is drawn to it or put off by what it is made of.
    const pct = o.lead > 0 || o.camp > 0 ? 100 : d.vs[od.cls]!;
    if (!wasVisibleTo(g, e.owner, o)) return;
    const dd = gap(e, d, o, o.px, o.py);
    if (dd > reachThen(g, e, o, d) + extra || dd < d.minRange) return;
    let score = dd;
    if (od.building) score += od.range > 0 && o.built ? 0 : TILE * 6;
    else if (o.kind === K.Egg) score += TILE * 5;
    else if (isWorker(o.kind)) score += d.raider ? -TILE * 2 : TILE * 2;
    // A Classic hero leads from among its army: it is aimed at only when there is no soldier nearer to aim at.
    else if (o.lead > 0) score += TILE * 5;
    if (pct >= 150) score -= TILE * 2;
    else if (pct <= 50) score += TILE;
    // Two targets equally good: with more than two sides, the one whose side comes first going round from the
    // shooter's own; then the older. (Ids are only ever compared between two units of one side.)
    const round = n > 2 ? (o.owner - e.owner + n) % n : 0;
    // A guard belongs to no side, so between two targets equally good it can't go by whose they are or by their
    // ids (they may be on different sides): it takes the one that lies first from where it stands, as its own
    // camp is turned. Its twin across the map then makes the twin choice.
    let wins = score < bestScore;
    if (!wins && score === bestScore) {
      if (e.owner >= 0) wins = round < bestRound || (round === bestRound && o.id < best);
      else {
        const was = g.byId.get(best)!;
        const sign = g.camps[e.camp - 1]!.turn === 2 ? -1 : 1;
        const ax = (o.px - e.x) * sign, ay = (o.py - e.y) * sign, bx = (was.px - e.x) * sign, by = (was.py - e.y) * sign;
        wins = ax < bx || (ax === bx && (ay < by || (ay === by && o.id < best)));
      }
    }
    if (wins) {
      bestScore = score;
      bestRound = round;
      best = o.id;
    }
  });
  return best;
}

function unitStep(g: Game, b: Buckets, e: Entity, pace: readonly number[]): void {
  const d = def(e.kind);
  // Stunned: it stands where it is and does nothing.
  if (e.daze > g.tick) return;
  if (e.join) fallIn(g, e);
  else if (e.group === RULES.reserve && g.mode === 'classic') guardDuty(g, e);
  const own = speedOf(g, e);
  const pace0 = e.haste > g.tick ? Math.trunc((own * FRENZY.hasteMove) / 100) : own;
  let t = e.tgt ? g.byId.get(e.tgt) : undefined;
  if (t && (t.hp <= 0 || !wasVisibleTo(g, e.owner, t))) {
    t = undefined;
    e.tgt = 0;
  }
  const marching = e.mode === O.Move && !e.arrived;
  if (!marching && d.range > 0) {
    // Everyone looks again for a better target on the same ticks.
    if (!t || g.tick % 4 === 0) {
      const id = acquire(g, b, e, d, e.mode === O.Hold ? 0 : d.melee ? RULES.meleeNotice : RULES.notice);
      if (id) {
        if (id !== e.tgt) e.losTick = -99;
        e.tgt = id;
        t = g.byId.get(id);
      } else if (!t) {
        e.tgt = 0;
      }
    }
    if (t && e.mode === O.Idle && dist(e.x, e.y, e.ax, e.ay) > RULES.leash && !inRangeThen(g, e, t, d)) {
      t = undefined;
      e.tgt = 0;
    }
  }
  if (t && !marching) {
    if (inRangeThen(g, e, t, d)) {
      e.fx = t.px - e.x;
      e.fy = t.py - e.y;
    } else if (e.mode !== O.Hold) {
      moveTo(g, e, t.px, t.py, pace0 + d.charge, def(t.kind).building ? t : undefined);
    }
    return;
  }
  if (e.mode === O.Attack || e.mode === O.Move) {
    if (!e.arrived) {
      const speed = Math.min(pace0, pace[e.owner * RULES.groups + e.group] ?? pace0);
      const reached = moveTo(g, e, e.dx, e.dy, speed);
      const left = dist(e.x, e.y, e.dx, e.dy);
      let done = reached || left <= TILE * 0.4;
      if (!done && left <= TILE * 3 && ++e.timer > 12) done = true;
      if (done) {
        e.arrived = true;
        e.mode = O.Idle;
        e.ax = e.x;
        e.ay = e.y;
        e.timer = 0;
      }
    } else {
      e.mode = O.Idle;
    }
  } else if (e.mode === O.Idle) {
    if (dist(e.x, e.y, e.ax, e.ay) > TILE * 1.5) moveTo(g, e, e.ax, e.ay, pace0);
  }
}

function units(g: Game, b: Buckets): void {
  // A group on the march keeps the pace of its slowest member.
  const pace: number[] = new Array(g.players.length * RULES.groups).fill(1 << 20);
  for (const e of g.ents) {
    if (e.group >= 0 && !e.arrived && e.hp > 0) {
      const i = e.owner * RULES.groups + e.group;
      pace[i] = Math.min(pace[i]!, speedOf(g, e));
    }
  }
  for (const e of g.ents) {
    e.px = e.x;
    e.py = e.y;
  }
  for (const e of g.ents) {
    if (!isFighter(e) || e.hp <= 0) continue;
    unitStep(g, b, e, pace);
    e.still = e.x === e.px && e.y === e.py ? Math.min(e.still + 1, 999) : 0;
  }
}

const APART: readonly { x: number; y: number }[] = [
  { x: 4, y: 0 }, { x: 3, y: 3 }, { x: 0, y: 4 }, { x: -3, y: 3 }, { x: -4, y: 0 }, { x: -3, y: -3 }, { x: 0, y: -4 }, { x: 3, y: -3 },
];

/**
 * Units that overlap push each other apart. Every push is worked out from where the units stand now and
 * added up, and only then is anyone moved, so the result doesn't depend on the order units are looked at.
 */
function separate(g: Game, b: Buckets): void {
  b.fill(g.ents, (e) => isFighter(e) && e.hp > 0);
  const nav = g.nav;
  for (const a of g.ents) {
    if (!isFighter(a) || a.hp <= 0) continue;
    const ad = def(a.kind);
    const ra = ad.radius;
    b.near(a.x, a.y, ra * 2 + 128, (o) => {
      if (o.id <= a.id) return;
      const od = def(o.kind);
      // Flyers jostle only with flyers.
      if (od.air !== ad.air) return;
      let dx = o.x - a.x, dy = o.y - a.y;
      const rr = ra + od.radius;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr) return;
      let d = isqrt(d2);
      if (d === 0) {
        // Standing on the very same spot (a new unit at a busy door): they part along a line that turns with
        // the clock. Of two on one side the newer goes its side's way along it; of two enemies, each goes
        // its own side's way. Chosen by anything else, such as their ids, the two ends of the map would differ.
        const way = APART[g.tick % APART.length]!;
        if (a.owner !== o.owner && g.players.length > 2) {
          // With more than two sides, each of two enemies steps off against its own side's way: which of the
          // two is the older can decide nothing, since ids are not in the same order seen from every corner.
          const wa = turned(g, a.owner, way.x, way.y), wo = turned(g, o.owner, way.x, way.y);
          const l = isqrt(way.x * way.x + way.y * way.y), step = Math.min(64, Math.trunc(rr / 2) + 2);
          a.qx -= Math.trunc((wa.x * step) / l);
          a.qy -= Math.trunc((wa.y * step) / l);
          o.qx -= Math.trunc((wo.x * step) / l);
          o.qy -= Math.trunc((wo.y * step) / l);
          return;
        }
        const w = turned(g, a.owner === o.owner ? o.owner : 1 - o.owner, way.x, way.y);
        dx = w.x;
        dy = w.y;
        d = isqrt(dx * dx + dy * dy);
      }
      const push = Math.min(64, Math.trunc((rr - d) / 2) + 2);
      const px = Math.trunc((dx * push) / d), py = Math.trunc((dy * push) / d);
      a.qx -= px;
      a.qy -= py;
      o.qx += px;
      o.qy += py;
    });
  }
  for (const e of g.ents) {
    if (e.qx === 0 && e.qy === 0) continue;
    let qx = e.qx, qy = e.qy;
    e.qx = 0;
    e.qy = 0;
    if (e.mode === O.Hold) continue;
    // A unit in a crowd is shoved from many sides: no more than a third of a tile in one tick.
    const l = isqrt(qx * qx + qy * qy);
    if (l > 88) {
      qx = Math.trunc((qx * 88) / l);
      qy = Math.trunc((qy * 88) / l);
    }
    if (def(e.kind).air ? inMap(g, e.x + qx, e.y + qy) : !nav.blockedAt(e.x + qx, e.y + qy)) {
      e.x += qx;
      e.y += qy;
    }
  }
}

function inMap(g: Game, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < g.map.w * TILE && y < g.map.h * TILE;
}

/**
 * Damage of one hit. Research works in hundredths of a point, and what doesn't make a whole point is
 * carried to the shooter's next shot, so small weapons gain from research too.
 */
function damage(g: Game, by: Entity, d: Def, t: Entity, share: number): number {
  const td = def(t.kind);
  // A hero hits as its level and its Might make it; a Frenzy base's Turret (marked by `lvl`) harder than a Classic one.
  // A figure that stands for several hits as hard as those of them still standing.
  const basis = by.lead > 0 ? leaderDmg(by.kind, by.lvl) : d.hero ? heroDmg(by.kind, by.lvl, g.players[by.owner]!.might) : d.building && by.lvl > 0 ? Math.trunc((d.dmg * FRENZY.turretPower) / 100) : by.many > 1 ? d.dmg * standing(by) : d.dmg;
  // A Classic hero takes every weapon at face value: no kind of army is the one that kills heroes.
  const hit = Math.max(1, Math.trunc((basis * (t.lead > 0 || t.camp > 0 ? 100 : d.vs[td.cls]!)) / 100));
  // Weapons and Armour help units, not buildings; other research (Heavy Shells, Concrete...) helps what it names.
  // And a hero helps its own army, while it is near.
  const up = (d.building ? 100 : 100 + g.players[by.owner]!.weapons * RULES.weaponStep) + boost(g, by.owner, by.kind).dmg + aura(g, by, RULES.auraDmg, SK.offence) + (known(g, by)?.dmg ?? 0);
  const down = (td.building ? 100 : 100 - g.players[t.owner]!.armour * RULES.armourStep) - boost(g, t.owner, t.kind).taken - aura(g, t, RULES.auraTaken, SK.defence);
  if (up === 100 && down === 100 && share === 100) return hit;
  // Splash is rounded down for each unit caught in it, so who stands where in the blast decides nothing else.
  if (share !== 100) return Math.max(1, Math.trunc((hit * up * down * share) / 1_000_000));
  const v = Math.trunc((hit * up * down) / 100) + by.frac;
  by.frac = v % 100;
  return Math.trunc(v / 100);
}

/** One blow: what it lands on, how hard, and whose it is. */
export interface Hit {
  t: Entity;
  dmg: number;
  by: number;
}

/**
 * Lands a tick's blows all at once. Whatever falls is put down to the side that did it the most harm on this
 * tick: with the blows taken one at a time, the credit would go to whichever shooter the loop reached last.
 */
export function land(g: Game, hits: readonly Hit[]): void {
  const n = g.players.length;
  for (const { t, dmg, by } of hits) {
    // Harm done to a camp's guards is kept by side: its chest goes to the side that did the most.
    if (t.camp > 0 && by >= 0) {
      const c = g.camps[t.camp - 1]!;
      c.harm[by]! += Math.max(0, Math.min(dmg, t.hp));
      c.wake = g.tick + RULES.campAwake;
    }
    if (by < 0) t.riled = g.tick;
    t.hp -= dmg;
    t.hurt = g.tick;
    const td = def(t.kind);
    if (t.owner < 0) continue;
    if (td.building || isWorker(t.kind)) {
      g.events.push({ t: 'hurt', owner: t.owner, x: t.x, y: t.y, kind: t.kind });
      if (g.mode === 'classic') raiseAlarm(g, t);
      const st = g.players[t.owner]!.stats;
      if (st.firstAttackTick < 0) st.firstAttackTick = g.tick;
    }
  }
  if (n <= 2) return;
  let tally: Map<Entity, number[]> | undefined;
  for (const { t, dmg, by } of hits) {
    if (t.hp > 0 || t.by !== -1) continue;
    tally ??= new Map();
    let row = tally.get(t);
    if (!row) tally.set(t, (row = new Array<number>(n).fill(0)));
    row[by]! += dmg;
  }
  if (!tally) return;
  for (const [t, row] of tally) {
    // Level on harm done, the side that comes first going round from the fallen one's own.
    let best = -1, most = 0, round = n;
    for (let p = 0; p < n; p++) {
      const r = (p - t.owner + n) % n;
      if (row[p]! > most || (row[p]! === most && most > 0 && r < round)) {
        most = row[p]!;
        round = r;
        best = p;
      }
    }
    t.by = best;
  }
}

function shooting(g: Game, b: Buckets): void {
  const hits: Hit[] = [];
  for (const e of g.ents) {
    const d = def(e.kind);
    if (d.range === 0 || e.hp <= 0 || !e.built) continue;
    if (e.cd > 0) e.cd--;
    if (e.daze > g.tick) continue;
    if (d.building) {
      let t = e.tgt ? g.byId.get(e.tgt) : undefined;
      if (t && (t.hp <= 0 || !inRange(g, e, t, d) || !visibleTo(g, e.owner, t))) {
        t = undefined;
        e.tgt = 0;
      }
      // A guard keeps to itself until its camp is hurt. Woken, it looks again every second: it aims at a hero
      // only while there is no soldier to aim at.
      if (e.camp > 0) {
        if (g.tick > g.camps[e.camp - 1]!.wake) e.tgt = 0;
        else if (g.tick % 10 === 0 || !t) e.tgt = acquire(g, b, e, d, 0);
      } else if (!t && g.tick % 2 === 0) e.tgt = acquire(g, b, e, d, 0);
    } else if (e.mode === O.Move && !e.arrived) {
      continue;
    }
    const t = e.tgt ? g.byId.get(e.tgt) : undefined;
    if (!t || t.hp <= 0 || !inRange(g, e, t, d)) continue;
    const td = def(t.kind);
    if (d.minRange > 0 && dist(e.x, e.y, t.x, t.y) - td.radius < d.minRange) continue;
    e.fx = t.x - e.x;
    e.fy = t.y - e.y;
    // A weapon that needs setting up fires only once its crew has stood still long enough.
    if (e.cd > 0 || e.still < d.setup) continue;
    const dmg = damage(g, e, d, t, 100);
    if (dmg > 0) hits.push({ t, dmg, by: e.owner });
    if (d.splash > 0) {
      b.near(t.x, t.y, d.splash + TILE * 2, (o) => {
        if (o === t || o.owner === e.owner || (o.owner < 0 && o.camp === 0) || o.hp <= 0) return;
        const od = def(o.kind);
        if (od.air !== td.air || d.vs[od.cls] === 0) return;
        if (dist(t.x, t.y, o.x, o.y) - od.radius > d.splash) return;
        const part = damage(g, e, d, o, RULES.splashShare);
        if (part > 0) hits.push({ t: o, dmg: part, by: e.owner });
      });
    }
    e.cd = e.haste > g.tick ? Math.max(1, Math.trunc((d.cooldown * 100) / FRENZY.hasteFire)) : d.cooldown;
    g.events.push({ t: 'shot', from: e.id, to: t.id, kind: e.kind, x1: e.x, y1: e.y, x2: t.x, y2: t.y, owner: e.owner });
  }
  land(g, hits);
}

/**
 * Spells that strike. A leader with one casts it once, as soon as an enemy soldier is within its range (and
 * not in the first second, while the lines are still being looked over); it lands a few ticks later, on
 * whoever is there by then. Every choice is made as the rest of the battlefield makes its own, so that the
 * same two armies with their seats swapped fight the same fight: a fireball is aimed at the soldier about
 * whom it would do the most harm (what each one caught has left to lose, no more), a bolt at the dearest
 * soldier and of those the healthiest; of two as good, the nearer to the caster, and then the older (ids are
 * compared only within one side). All the spells that land on a tick land at once.
 */
function spells(g: Game): void {
  let hits: Hit[] | undefined;
  for (const h of g.ents) {
    if (h.spell === 0 || h.spellAt < 0 || h.lead === 0) continue;
    const s = STRIKES[h.spell];
    if (!s || s.dmg === 0) continue;
    const struck = (e: Entity): boolean => e.owner >= 0 && e.owner !== h.owner && e.hp > 0 && e.lead === 0 && !def(e.kind).building;
    if (h.spellAt === 0) {
      // A fallen leader casts nothing; one that has cast already is waiting for it to land.
      if (h.hp <= 0 || g.tick < 10) continue;
      const dmg = strikeDmg(s, h.lvl);
      const foes = g.ents.filter(struck);
      if (!foes.some((e) => dist(h.x, h.y, e.x, e.y) <= s.range)) continue;
      let best: Entity | undefined, bestScore = -1, bestNear = 0;
      for (const e of foes) {
        const near = dist(h.x, h.y, e.x, e.y);
        if (near > s.range) continue;
        let score = 0;
        if (s.radius > 0) {
          for (const o of foes) if (dist(e.x, e.y, o.x, o.y) - def(o.kind).radius <= s.radius) score += Math.min(o.hp, dmg);
        } else score = worth(e.kind) * 4096 + Math.min(4095, e.hp);
        if (score > bestScore || (score === bestScore && (near < bestNear || (near === bestNear && e.id < best!.id)))) {
          best = e;
          bestScore = score;
          bestNear = near;
        }
      }
      if (!best) continue;
      h.spellAt = g.tick + s.delay;
      h.sx = best.x;
      h.sy = best.y;
      // (A bolt follows the one it was called down on; a fireball goes where it was thrown.)
      h.stgt = best.id;
      g.events.push({ t: 'spell', from: h.id, owner: h.owner, strike: h.spell, x1: h.x, y1: h.y, x2: best.x, y2: best.y, r: s.radius, delay: s.delay });
      continue;
    }
    if (h.spellAt !== g.tick) continue;
    const dmg = strikeDmg(s, h.lvl);
    hits ??= [];
    if (s.radius > 0) {
      for (const e of g.ents) if (struck(e) && dist(h.sx, h.sy, e.x, e.y) - def(e.kind).radius <= s.radius) hits.push({ t: e, dmg, by: h.owner });
    } else {
      const t = g.byId.get(h.stgt);
      if (t && struck(t)) {
        // (Called down on one soldier: of a figure that stands for several, it fells no more than one.)
        hits.push({ t, dmg: t.many > 1 ? Math.min(dmg, def(t.kind).hp) : dmg, by: h.owner });
        h.sx = t.x;
        h.sy = t.y;
      }
    }
    h.stgt = 0;
    h.spellAt = -1;
    g.events.push({ t: 'struck', owner: h.owner, strike: h.spell, x: h.sx, y: h.sy, r: s.radius });
  }
  if (hits) land(g, hits);
}

// ---------------------------------------------------------------- bookkeeping

function cleanup(g: Game): void {
  // Twice over in Frenzy: once for what fell, and once more for the army of a side that fell with its base.
  for (let pass = 0; pass < 2; pass++) {
    const dead: Entity[] = [];
    for (const e of g.ents) {
      if (e.hp > 0 || !g.byId.has(e.id)) continue;
      dead.push(e);
      const d = def(e.kind);
      if (isRefinery(e.kind)) {
        // The battery pack outlives the Refinery, and still stands in the way.
        const cell = g.byId.get(e.pile);
        if (cell) cell.site = 0;
      } else if (e.kind === K.Pile || d.building) {
        const f = footprint(e);
        g.nav.setRect(f.tx, f.ty, f.size, 0);
      }
      if (isWorker(e.kind)) releasePile(g, e);
      if (e.owner >= 0 && e.progress !== -1) {
        // Counted as a loss and a kill, unless it was only ever on loan (called up for a while) or went with its base.
        if (e.ttl === 0 && pass === 0) {
          const mine = g.players[e.owner]!.stats;
          const killer = g.players.length === 2 ? 1 - e.owner : e.by;
          const theirs = killer >= 0 ? g.players[killer]!.stats : undefined;
          if (d.building) {
            mine.lostBuildings++;
            if (theirs) theirs.killedBuildings++;
          } else {
            mine.lostUnits++;
            if (theirs) theirs.killedUnits++;
          }
        }
        g.events.push({ t: 'death', kind: e.kind, owner: e.owner, x: e.x, y: e.y, fx: e.fx, fy: e.fy });
      } else if (e.camp > 0) {
        g.events.push({ t: 'death', kind: e.kind, owner: -1, x: e.x, y: e.y, fx: e.fx, fy: e.fy });
      }
      g.byId.delete(e.id);
    }
    if (dead.length === 0) break;
    if (g.mode === 'classic') {
      afterLosses(g, dead);
      campsFall(g, dead);
    }
    g.ents = g.ents.filter((e) => e.hp > 0);
    if (g.mode !== 'frenzy' || pass === 1 || !frenzyDeaths(g, dead)) break;
  }
}

/**
 * A camp whose last guard has fallen gives up its chest: to the side that did its guards the most harm, or
 * half each to two sides that did the same.
 */
function campsFall(g: Game, dead: readonly Entity[]): void {
  for (const e of dead) {
    if (e.camp === 0) continue;
    const c = g.camps[e.camp - 1]!;
    if (--c.left > 0 || c.taken !== -1) continue;
    const [blocks, gas] = RULES.campLoot[c.tier]!;
    const most = Math.max(...c.harm);
    const winners = g.players.filter((pl) => c.harm[pl.id] === most);
    c.taken = winners.length === 1 ? winners[0]!.id : -2;
    const L = scratch(g).leaders;
    let paid = 0, paidGas = 0;
    for (const pl of winners) {
      // A hero with an eye for treasure, standing near, finds more in the chest.
      let hunt = 0;
      for (let k = 0; k < RULES.reserve; k++) {
        const h = L[pl.id * RULES.groups + k];
        if (h && h.hp > 0 && dist(h.x, h.y, c.x, c.y) <= RULES.heroReach) hunt = Math.max(hunt, skill(h, SK.treasure));
      }
      const up = 100 + SKILLS[SK.treasure].per * hunt;
      const b = Math.trunc((Math.trunc(blocks / winners.length) * up) / 100), gs = Math.trunc((Math.trunc(gas / winners.length) * up) / 100);
      pl.blocks += b;
      pl.gas += gs;
      pl.stats.loot += b + gs;
      paid = Math.max(paid, b);
      paidGas = Math.max(paidGas, gs);
    }
    g.events.push({ t: 'loot', owner: c.taken, camp: c.id, x: c.x, y: c.y, blocks: winners.length === 1 ? paid : blocks, gas: winners.length === 1 ? paidGas : gas });
  }
}

/**
 * Classic's Watchtowers fly a flag. A side that alone has soldiers standing by one for `flagTicks` raises its
 * own, and the flag stays up when they walk on, until the other side does the same. A tower with a camp at
 * its foot can't be flagged while a guard stands. Every `flagEvery` ticks each flag pays its side.
 */
function flags(g: Game): void {
  const pay = g.tick % RULES.flagEvery === 0;
  for (const t of g.ents) {
    if (t.kind !== K.Tower) continue;
    const by = t.busy;
    const guarded = t.site > 0 && g.camps[t.site - 1]!.left > 0;
    if (by > 0 && by !== t.lvl && !guarded) {
      if (++t.xp >= RULES.flagTicks) {
        g.events.push({ t: 'flag', owner: by - 1, was: t.lvl - 1, x: t.x, y: t.y });
        t.lvl = by;
        t.xp = 0;
      }
    } else t.xp = 0;
    if (pay && t.lvl > 0) {
      const pl = g.players[t.lvl - 1]!;
      pl.blocks += RULES.flagPay;
      pl.stats.flagPay += RULES.flagPay;
      g.events.push({ t: 'pay', owner: pl.id, amount: RULES.flagPay, x: t.x, y: t.y });
    }
  }
}

/** Research that mends (Field Repair, Mending): once a second, a unit left alone a while gets some health back. */
function mend(g: Game): void {
  if (g.mode !== 'classic' || g.tick % 10 !== 0) return;
  for (const e of g.ents) {
    if (e.camp > 0 && e.hp > 0 && g.tick - e.hurt >= RULES.campMendWait) {
      // A camp's guards, left alone, wind themselves up again: a camp is taken in one go or not at all.
      const full = def(e.kind).hp;
      if (e.hp < full) e.hp = Math.min(full, e.hp + Math.max(1, Math.trunc((full * RULES.campMend) / 100)));
      continue;
    }
    if (e.owner < 0 || e.hp <= 0 || g.tick - e.hurt < RULES.mendWait) continue;
    // Research that mends, and a hero's First aid for its own army near it.
    let m = boost(g, e.owner, e.kind).mend;
    if (e.group >= 0 && e.group < RULES.reserve && !def(e.kind).building) {
      const h = scratch(g).leaders[e.owner * RULES.groups + e.group];
      if (h && h.hp > 0 && skill(h, SK.firstAid) > 0 && dist(e.x, e.y, h.x, h.y) <= auraReach(h)) m += SKILLS[SK.firstAid].per * skill(h, SK.firstAid);
    }
    if (m === 0) continue;
    const full = maxHp(e);
    if (e.hp < full) e.hp = Math.min(full, e.hp + Math.max(1, Math.trunc((full * m) / 100)));
  }
}

/**
 * A battle fights itself: every so often, whoever has nothing to do is sent at the middle of what is left of the
 * other army. A side with towers standing waits by them until the enemy comes near or starts to hurt it: the
 * walls are worth nothing to an army that runs out from behind them.
 */
function seek(g: Game): void {
  if (g.tick % 10 !== 1) return;
  for (const pl of g.players) {
    const foes = g.ents.filter((e) => e.owner >= 0 && e.owner !== pl.id && e.hp > 0 && isFighter(e));
    if (foes.length === 0) continue;
    const towers = g.ents.filter((e) => e.owner === pl.id && e.hp > 0 && DEFS[e.kind]!.building);
    if (towers.length > 0) {
      const near = RULES.wallWatch;
      const pressed = foes.some((f) => towers.some((t) => Math.abs(f.x - t.x) <= near && Math.abs(f.y - t.y) <= near))
        || g.ents.some((e) => e.owner === pl.id && e.hp > 0 && g.tick - e.hurt < RULES.wallStir && e.hurt > 0);
      if (!pressed) continue;
    }
    const at = centroid(foes, g.map);
    for (const e of g.ents) {
      if (e.owner !== pl.id || e.hp <= 0 || !isFighter(e) || e.tgt !== 0 || !e.arrived) continue;
      e.mode = O.Attack;
      e.dx = at.x;
      e.dy = at.y;
      e.arrived = false;
      e.timer = 0;
    }
  }
}

function accounts(g: Game): void {
  for (const pl of g.players) {
    pl.supply = countSupply(g, pl.id);
    pl.cap = supplyCap(g, pl.id);
  }
  if (g.mode === 'frenzy') {
    // Last side standing. Should the last of them fall on the same tick, nobody wins.
    const left = g.players.filter((pl) => !pl.out);
    if (left.length === 1) g.winner = left[0]!.id;
    else if (left.length === 0) g.winner = -2;
    return;
  }
  if (g.mode === 'battle') {
    // A battle is over when one army has nobody left to fight with. Towers hold nothing by themselves.
    const left = [0, 0];
    for (const e of g.ents) if (isFighter(e) && e.hp > 0) left[e.owner]!++;
    if (left[0] === 0 && left[1] === 0) g.winner = -2;
    else if (left[0] === 0) g.winner = 1;
    else if (left[1] === 0) g.winner = 0;
    return;
  }
  const hq = [0, 0];
  for (const e of g.ents) if (isHall(e.kind) && e.owner >= 0) hq[e.owner]!++;
  if (hq[0] === 0) g.winner = 1;
  else if (hq[1] === 0) g.winner = 0;
  // A side that has conceded has lost; two that concede on the same tick have both lost.
  else if (g.players[0]!.out && g.players[1]!.out) g.winner = -2;
  else if (g.players[0]!.out) g.winner = 1;
  else if (g.players[1]!.out) g.winner = 0;
}

export function step(g: Game): void {
  if (g.winner !== -1) return;
  g.tick++;
  g.events.length = 0;
  runCommands(g);
  production(g);
  const s = scratch(g);
  if (g.mode === 'frenzy') frenzyTick(g);
  muster(g);
  s.all.fill(g.ents, (e) => (e.owner >= 0 || e.camp > 0) && e.hp > 0);
  workers(g);
  if (g.mode === 'battle') seek(g);
  units(g, s.all);
  separate(g, s.mobile);
  shooting(g, s.all);
  if (g.mode === 'battle') spells(g);
  cleanup(g);
  mend(g);
  if (g.tick % 2 === 0) updateFog(g);
  if (g.mode === 'classic') flags(g);
  accounts(g);
}
