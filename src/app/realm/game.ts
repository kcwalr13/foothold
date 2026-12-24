// The Realm on a phone: what is selected, where the camera is, and how a day that the rules have already
// played out is shown, a moment at a time. Nothing here decides a rule; it asks src/realm.
import { def, type Faction } from '../../kinds';
import { signal } from '@preact/signals';
import { buzz, sfx } from '../sound';
import { STILL } from './sky';
import { ARTIFACTS, REALM, SPELLS, heroCard, peopleOf } from '../../realm/data';
import type { Cmd } from '../../hex/types';
import { dayCap, dayPlay, forecast, from, leaderOf, order, type Forecast } from '../../realm/day';
import { fought } from '../../realm/fight';
import { findPath, flood, type PathStep } from '../../realm/path';
import { country } from '../../realm/gen';
import { createRealm, heroAt, heroesAt, goingOf, inOwnTown, minePay, sightOf, siteAt, worthOf } from '../../realm/state';
import { ST, type DayEvent, type DayLog, type FightAsk, type FightReport, type FightSetup, type Hero, type Order, type Outcome, type Realm, type Site, type Stack } from '../../realm/types';

export interface Cam {
  /** The tile at the middle of the screen, and screen pixels to a tile. */
  x: number;
  y: number;
  zoom: number;
}

export type Phase = 'morning' | 'day' | 'dusk' | 'over';

/** Where a hero is drawn just now, which may be between two tiles. */
export interface Shown {
  x: number;
  y: number;
  /** 1 facing right, -1 left. */
  face: number;
  moving: boolean;
  /** How far it has walked, in tiles: its legs go by this. */
  walked: number;
  gone: boolean;
}

/** A step of the day's playback, worked out from the log before it starts. */
interface Leg {
  hero: number;
  from: number;
  to: number;
  fx: number;
  fy: number;
  x: number;
  y: number;
}

/** A stop on a hero's road: where, the step of the road that lands on it, and what a scout says of a fight there. */
export interface Stop {
  x: number;
  y: number;
  at: number;
  fight: Forecast | null;
}

export interface PathView {
  /** Where the road starts: the hero, or the hero it travels with. */
  x: number;
  y: number;
  steps: PathStep[];
  /** For each step, how many nights are spent before it is taken: 0 for today's march. */
  nights: number[];
  /** Its stops in order; the last is the journey's end. */
  stops: Stop[];
  /** The first fight on the road, if there is one. */
  fight: Forecast | null;
  /** What is left of today's march when the road has been walked: 0 if the road is longer than the day. */
  spare: number;
}

const ZOOM_MIN = 18, ZOOM_MAX = 84;
/** What a place under your flag brings, said over it as the flag goes up. */
const PAYS: Readonly<Record<number, string>> = {
  [ST.Gold]: `+${REALM.goldMine} gold a morning`, [ST.Crystal]: `+${REALM.crystalMine} crystal a morning`, [ST.Sawmill]: `+${REALM.sawmill} timber a morning`, [ST.IronMine]: `+${REALM.ironMine} iron a morning`, [ST.Lookout]: 'A watch over the country',
};

function remembered(key: string, otherwise: string): string {
  try {
    return localStorage.getItem(key) ?? otherwise;
  } catch {
    return otherwise;
  }
}

/**
 * A fight that was never in doubt: won against wild things or a few defenders for a twentieth of the army at the
 * most. The day goes past it with a line. A rival's hero or its town is always shown, however it goes.
 */
export function walkover(setup: FightSetup, f: Outcome, k: 0 | 1): boolean {
  const mine = setup.seats[k], foe = setup.seats[1 - k]!;
  if (f.winner !== k || foe.owner >= 0) return false;
  const had = worthOf(mine.army);
  return (had - worthOf(f.after[k])) * 20 <= had;
}

export class RealmGame {
  g: Realm;
  readonly me = 0;
  cam: Cam = { x: 10, y: 19, zoom: 44 };
  view = { w: 800, h: 360 };
  readonly phase = signal<Phase>('morning');
  /** The hero that is picked, or -1. */
  readonly sel = signal(-1);
  /** Goes up whenever the realm changes, so the panels draw themselves again. */
  readonly rev = signal(0);
  readonly toast = signal<{ text: string; at: number } | null>(null);
  /** The place whose card is open, or -1; the town whose sheet is open, or -1. */
  readonly info = signal(-1);
  readonly town = signal(-1);
  /** The hero whose sheet is open (who it is, what it is known for, what it has learnt), or -1. */
  readonly sheet = signal(-1);
  /** Whether what the realm studies is open. */
  readonly library = signal(false);
  /** The hero whose tree is open, or -1. */
  readonly tree = signal(-1);
  /** The kind of creature whose card is open, or none. */
  readonly creature = signal(-1);
  readonly report = signal<DayLog | null>(null);
  /** Whether the picked hero's army and orders are open over the faces. Shut to begin with: the map comes first. */
  readonly tray = signal(false);
  /** Heroes with something to choose that you have put off: a star on the face is the way back to it. */
  readonly later = signal<number[]>([]);
  /** The fight whose result is on the screen, if one is. */
  readonly battle = signal<FightReport | null>(null);
  /** The battle being fought by hand, if one is: the day waits for it. */
  readonly field = signal<{ ask: FightAsk; mine: 0 | 1; cmds: readonly Cmd[] } | null>(null);
  readonly speed = signal(1);
  /** Which battles you fight yourself, remembered: 1 those that are in any doubt, 2 every one, 0 none (your captain fights them, and each goes straight to its result). */
  readonly watch = signal(Number(remembered('foothold.realm.watch', '1')) || 0);
  /** Looking only: no fog, no opponent, nothing to lose. */
  look = false;
  /** Works out the other side's orders for a morning without giving them: set by whoever starts the game. */
  rival: ((g: Realm) => Order[]) | null = null;
  /**
   * The rival's orders for this morning: decided at dawn, before you have given any of yours, and given when
   * you end your morning. Both rulers decide without sight of what the other does with the morning.
   */
  plot: Order[] | null = null;

  /**
   * The realm as the screen shows it. In the morning that is the realm itself. During a day the rules have
   * already played the whole of it, so the screen keeps the morning's picture and changes it an event at a time.
   */
  readonly was = { day: 1, gold: 0, crystal: 0, timber: 0, iron: 0 };
  owners: number[] = [];
  gone: boolean[] = [];
  guards: Stack[][] = [];
  /** The camera goes with the picked hero through the day, until a finger moves the map. */
  follow = true;
  /** How far each hero saw on the morning of the day being played: a Hawk's Eye is gone from the realm by dusk, but not from the day. */
  private sights: number[] = [];

  shown: Shown[] = [];
  /** What the screen shows of the fog: the realm's own in the morning, lifting as heroes walk during the day. */
  seen: Uint8Array;
  vis: Uint8Array;
  fogRev = 0;
  /** The time of day, 0 dawn to 1 night: the light goes by it. */
  sun = 0.16;
  onFrame: (() => void) | null = null;

  private raf = 0;
  private last = 0;
  /** When a finger last moved the map or gave an order, and when the map was last drawn. */
  private touched = 0;
  private drawn = 0;
  log: DayLog | null = null;
  private legs: Leg[] = [];
  private at = 0;
  private next = 0;
  private pathKey = '';
  private pathView: PathView | null = null;
  /** Fights of the day still to be shown, and whether playback is waiting on one. */
  private held = false;
  /** The heroes whose road was named this morning: while such a road leaves some of the day unused, a tap goes on from its end. */
  private fresh = new Set<number>();

  /** How sharp the rival is, and its own taste. */
  level = 1;
  whim = 0;

  /** `land` is the size of country to make from the seed ('L' or 'H'); without it, Greywater Vale. */
  constructor(seed: number, look = false, from?: Realm, peoples?: readonly Faction[], land?: string) {
    this.g = from ?? createRealm(seed, land ? country(land, seed) : undefined, peoples);
    this.look = look;
    this.whim = seed;
    const side = this.g.sides[this.me]!;
    if (look) {
      side.seen.fill(1);
      side.vis.fill(1);
    }
    this.seen = side.seen.slice();
    this.vis = side.vis.slice();
    this.syncShown();
    this.syncPlaces();
    const h = this.g.heroes.find((q) => q.owner === this.me);
    if (h) {
      this.cam.x = h.x + 3;
      this.cam.y = h.y;
      this.sel.value = h.id;
    }
  }

  // ---------------------------------------------------------------- camera

  resize(w: number, h: number): void {
    this.view = { w, h };
    this.clamp();
  }

  clamp(): void {
    this.touched = performance.now();
    const { w, h } = this.g.map;
    // Never let the map shrink to less than the screen is wide.
    const least = Math.max(ZOOM_MIN, this.view.w / (w + 4), this.view.h / (h + 4));
    this.cam.zoom = Math.max(least, Math.min(ZOOM_MAX, this.cam.zoom));
    const hw = this.view.w / 2 / this.cam.zoom, hh = this.view.h / 2 / this.cam.zoom;
    this.cam.x = Math.max(Math.min(hw - 2, w / 2), Math.min(Math.max(w - hw + 2, w / 2), this.cam.x));
    this.cam.y = Math.max(Math.min(hh - 2, h / 2), Math.min(Math.max(h - hh + 2, h / 2), this.cam.y));
  }

  toWorld(sx: number, sy: number): { x: number; y: number } {
    return { x: this.cam.x + (sx - this.view.w / 2) / this.cam.zoom, y: this.cam.y + (sy - this.view.h / 2) / this.cam.zoom };
  }

  panBy(dx: number, dy: number): void {
    this.follow = false;
    this.glide = null;
    this.cam.x -= dx / this.cam.zoom;
    this.cam.y -= dy / this.cam.zoom;
    this.clamp();
  }

  zoomAt(sx: number, sy: number, factor: number): void {
    this.glide = null;
    const before = this.toWorld(sx, sy);
    this.cam.zoom *= factor;
    this.clamp();
    const after = this.toWorld(sx, sy);
    this.cam.x += before.x - after.x;
    this.cam.y += before.y - after.y;
    this.clamp();
  }

  centreOn(x: number, y: number): void {
    this.glide = null;
    this.cam.x = x + 0.5;
    this.cam.y = y + 0.5;
    this.clamp();
  }

  /** Where the camera is on its way to, when it goes somewhere of itself. */
  private glide: { x: number; y: number } | null = null;
  /** Takes the camera to a place, quickly and softly: a jump leaves you wondering where you are. A finger on the map stops it. */
  glideTo(x: number, y: number): void {
    if (STILL) { this.centreOn(x, y); return; }
    this.glide = { x: x + 0.5, y: y + 0.5 };
    this.touched = performance.now();
  }
  /** Puts the camera where it was going, at once (for the tests, whose fingers do not wait for it). */
  land(): void {
    if (this.glide) this.centreOn(this.glide.x - 0.5, this.glide.y - 0.5);
  }
  private gliding(dt: number): void {
    const to = this.glide;
    if (!to) return;
    const k = 1 - Math.exp(-dt / 105), bx = this.cam.x, by = this.cam.y;
    this.cam.x += (to.x - bx) * k;
    this.cam.y += (to.y - by) * k;
    this.clamp();
    // It is there, or as near as the edge of the map lets it come.
    if (Math.hypot(this.cam.x - bx, this.cam.y - by) < 0.004) this.glide = null;
  }

  /**
   * What has just happened out on the map, said where it happened: a burst of light and a few words that rise from
   * it and are gone. The renderer draws them; nothing waits for them.
   */
  readonly sparks: { x: number; y: number; text: string; rgb: string; at: number }[] = [];
  spark(x: number, y: number, text: string, rgb = '255,214,120'): void {
    // Two at one place at one time stand one over the other, not one on the other.
    const now = performance.now(), after = this.sparks.filter((q) => Math.hypot(q.x - x, q.y - y) < 1.2 && now - q.at < 900).length;
    this.sparks.push({ x, y, text, rgb, at: now + after * 520 });
    if (this.sparks.length > 12) this.sparks.shift();
  }

  // ---------------------------------------------------------------- the morning

  say(text: string): void {
    this.toast.value = { text, at: performance.now() };
  }

  /** How fast a battle is shown, remembered: 1, or 2 for whoever has seen enough of them. */
  readonly pace = signal(Number(remembered('foothold.battle.pace', '1')) || 1);
  setPace(n: number): void {
    this.pace.value = n;
    try { localStorage.setItem('foothold.battle.pace', String(n)); } catch { /* for this visit only */ }
  }

  setWatch(which: number): void {
    this.watch.value = which;
    try {
      localStorage.setItem('foothold.realm.watch', String(which));
    } catch { /* private browsing: the choice lasts until the page closes */ }
  }

  hero(id = this.sel.value): Hero | undefined {
    const h = this.g.heroes[id];
    return h && h.owner === this.me ? h : undefined;
  }

  name(h: Hero): string {
    return heroCard(peopleOf(h.kind), h.owner, h.who).name;
  }

  give(o: Order): string {
    const why = order(this.g, o);
    if (why) this.say(why);
    this.bump();
    return why;
  }

  bump(): void {
    this.touched = performance.now();
    this.pathKey = '';
    if (this.phase.value !== 'day') {
      this.syncPlaces();
      // (A hero hired this morning is on the map this morning.)
      if (this.shown.length !== this.g.heroes.length) this.syncShown();
    }
    this.rev.value++;
  }

  /** The place a tap means, if it lands on or beside one. */
  private siteNear(wx: number, wy: number): Site | undefined {
    let best: Site | undefined, bd = 0.9;
    for (const s of this.g.sites) {
      if (this.gone[s.id] || this.seen[s.y * this.g.map.w + s.x] === 0) continue;
      // A town is a big picture: a tap anywhere on it counts.
      const reach = s.kind === ST.Town ? 1.5 : 0.9;
      const d = Math.hypot(wx - (s.x + 0.5), (wy - (s.y + 0.5)) * (s.kind === ST.Town && wy < s.y ? 0.6 : 1));
      if (d < reach && d < bd + (reach - 0.9)) {
        best = s;
        bd = d;
      }
    }
    return best;
  }

  /** How far to the side of its tile a hero is drawn, in tiles: heroes that stand together stand side by side. */
  beside(id: number): number {
    const s = this.shown[id];
    if (!s || s.gone) return 0;
    const w = this.g.map.w;
    let n = 0, i = 0;
    this.shown.forEach((o, k) => {
      if (o.gone || Math.abs(o.x - s.x) > 0.02 || Math.abs(o.y - s.y) > 0.02) return;
      // (The other side's count only where they are drawn at all.)
      if (k !== id && this.g.heroes[k]!.owner !== this.me && this.vis[Math.round(o.y) * w + Math.round(o.x)] === 0) return;
      if (k === id) i = n;
      n++;
    });
    // A hero in a town stands beside its gate, not in it.
    const h = this.g.heroes[id]!;
    const gate = !s.moving && this.g.sites.some((q) => q.kind === ST.Town && q.x === h.x && q.y === h.y) ? 0.8 : 0;
    return gate + (i - (n - 1) / 2) * 0.74;
  }

  tap(wx: number, wy: number): void {
    // The map comes first: the tray is put away by the next tap on it.
    this.tray.value = false;
    if (this.phase.value !== 'morning') return;
    const tx = Math.floor(wx), ty = Math.floor(wy);
    const { w, h } = this.g.map;
    if (tx < 0 || ty < 0 || tx >= w || ty >= h) return;
    // One of your own heroes: pick it. Of several that stand together, the one under the finger.
    let mine: Hero | undefined, md = 0.85;
    for (const q of this.g.heroes) {
      if (q.owner !== this.me || q.down !== 0) continue;
      const d = Math.hypot(wx - (q.x + 0.5 + this.beside(q.id)), wy - (q.y + 0.1));
      const d0 = Math.hypot(wx - (q.x + 0.5), wy - (q.y + 0.1));
      if (Math.min(d, d0 + 0.3) < md) {
        mine = q;
        md = Math.min(d, d0 + 0.3);
      }
    }
    const site = this.siteNear(wx, wy);
    const sel = this.hero();
    if (mine && (!sel || mine.id !== sel.id)) {
      this.sel.value = mine.id;
      this.info.value = -1;
      this.bump();
      return;
    }
    if (site && site.kind === ST.Town && site.owner === this.me && (!sel || (sel.x === site.x && sel.y === site.y))) {
      this.town.value = site.id;
      return;
    }
    if (!sel || sel.down) {
      this.info.value = site ? site.id : -1;
      return;
    }
    // A rival hero in sight, out in the open: the picked hero goes after it, and keeps after it while it sees
    // it (a tap on the ground it stands on was only ever a road to where it stood that morning).
    const vis = this.g.sides[this.me]!.vis;
    let foe: Hero | undefined, fd = 0.9;
    for (const q of this.g.heroes) {
      if (q.owner === this.me || q.down !== 0 || vis[q.y * w + q.x] !== 1 || inOwnTown(this.g, q)) continue;
      const d = Math.hypot(wx - (q.x + 0.5), wy - (q.y + 0.3));
      if (d < fd) {
        foe = q;
        fd = d;
      }
    }
    if (foe) {
      this.info.value = -1;
      if (this.give({ t: 'hunt', p: this.me, hero: sel.id, foe: foe.id }) === '') this.fresh.delete(sel.id);
      return;
    }
    const gx = site ? site.x : tx, gy = site ? site.y : ty;
    const here = gx === sel.x && gy === sel.y;
    // A road named this morning goes on to the next place tapped, while it leaves some of the day unused or
    // already has more stops than one. Any other road (yesterday's, or one far place named and thought better
    // of) is an order that a tap puts a new one in place of.
    const pv = sel.gx >= 0 && sel.hunt < 0 && this.fresh.has(sel.id) ? this.path() : null;
    if (pv && (pv.spare > 0 || sel.then.length > 0) && !here) {
      this.info.value = site ? site.id : -1;
      this.give({ t: 'then', p: this.me, hero: sel.id, x: gx, y: gy });
      return;
    }
    if (here) {
      this.give({ t: 'halt', p: this.me, hero: sel.id });
      return;
    }
    this.info.value = site ? site.id : -1;
    if (this.give({ t: 'go', p: this.me, hero: sel.id, x: gx, y: gy }) === '') this.fresh.add(sel.id);
  }

  /** Takes the last stop off the picked hero's road, or the road itself if it has only the one. */
  undo(): void {
    const h = this.hero();
    if (!h) return;
    this.info.value = -1;
    this.give({ t: 'undo', p: this.me, hero: h.id });
  }

  /** Adds the way back to where it stands now to the picked hero's road. */
  andBack(): void {
    const h = this.hero();
    if (h && h.gx >= 0) this.give({ t: 'then', p: this.me, hero: h.id, x: h.x, y: h.y });
  }

  /** Whether the picked hero's road could have the way back added: it has a road, and the road doesn't end where it stands. */
  canGoBack(): boolean {
    const h = this.hero();
    if (!h || h.down || h.gx < 0) return false;
    const last = h.then[h.then.length - 1] ?? { x: h.gx, y: h.gy };
    return last.x !== h.x || last.y !== h.y;
  }

  /** The picked hero travels with the next of your other heroes in turn, and after the last of them alone again. */
  nextCompany(): void {
    const h = this.hero();
    if (!h || h.down) return;
    const others = this.g.heroes.filter((q) => q.owner === this.me && q.down === 0 && q.id !== h.id);
    const i = others.findIndex((q) => q.id === h.with);
    const next = others[i + 1];
    if (this.give({ t: 'with', p: this.me, hero: h.id, other: next ? next.id : -1 }) === '' && next) this.say(`${this.name(h)} will travel with ${this.name(next)}: they march and fight together`);
  }

  private reachKey = '';
  private reachMap: Uint8Array | null = null;
  /** Where the rival's heroes that you can see could get to today: 1 for each tile in reach, or null if you see none. */
  reach(): Uint8Array | null {
    if (this.phase.value !== 'morning' || this.look) return null;
    const key = `${this.g.day}:${this.rev.value}`;
    if (key === this.reachKey) return this.reachMap;
    this.reachKey = key;
    const { w, h } = this.g.map, side = this.g.sides[this.me]!;
    let out: Uint8Array | null = null;
    for (const o of this.g.heroes) {
      if (o.owner === this.me || o.down || side.vis[o.y * w + o.x] === 0) continue;
      out ??= new Uint8Array(w * h);
      const f = flood(this.g, -1, o.x, o.y, o.mp, -1, false, goingOf(o));
      for (let i = 0; i < w * h; i++) if (f.cost[i]! >= 0) out[i] = 1;
    }
    return (this.reachMap = out);
  }

  /**
   * The picked hero's road, a step at a time, with where each night falls and what waits at each stop. A hero
   * that travels with another is shown the way to it, and once they stand together, the road they share.
   */
  path(): PathView | null {
    const h = this.hero();
    if (!h || h.down || this.phase.value !== 'morning') return null;
    const g = this.g, lead = leaderOf(g, h);
    const who = lead && lead.x === h.x && lead.y === h.y ? lead : h;
    if (who.gx < 0 && !(lead && who === h)) return null;
    const key = `${h.id}:${who.id}:${h.x},${h.y}:${who.gx},${who.gy}:${who.then.length}:${lead ? lead.x * 64 + lead.y : -1}:${g.day}:${this.rev.value}`;
    if (key === this.pathKey) return this.pathView;
    this.pathKey = key;
    const steps: PathStep[] = [], stops: Stop[] = [];
    let x = who.x, y = who.y;
    const leg = (tx: number, ty: number, real: boolean): boolean => {
      // From a stop that is a place, the road goes on as it will once the hero stands there.
      const p = findPath(stops.length > 0 || !real ? from(g, real ? x : tx, real ? y : ty) : g, this.me, x, y, tx, ty, goingOf(who));
      if (!p) return false;
      steps.push(...p);
      stops.push({ x: tx, y: ty, at: steps.length - 1, fight: real ? forecast(g, who, tx, ty) : null });
      x = tx;
      y = ty;
      return true;
    };
    if (lead && who === h) leg(lead.x, lead.y, false);
    else for (const stop of [{ x: who.gx, y: who.gy }, ...who.then]) if (!leg(stop.x, stop.y, true)) break;
    if (stops.length === 0) return (this.pathView = null);
    const nights: number[] = [];
    let left = dayCap(g, who), n = 0;
    for (const s of steps) {
      if (s.cost > left) {
        n++;
        left = who.mpMax;
      }
      left -= s.cost;
      nights.push(n);
    }
    const fight = stops.find((st) => st.fight)?.fight ?? null;
    return (this.pathView = { x: who.x, y: who.y, steps, nights, stops, fight, spare: n === 0 ? left : 0 });
  }

  // ---------------------------------------------------------------- the day

  /** Takes the screen's picture of the realm from the realm itself. */
  private syncPlaces(): void {
    const side = this.g.sides[this.me]!;
    this.was.day = this.g.day;
    this.was.gold = side.gold;
    this.was.crystal = side.crystal;
    this.was.timber = side.timber;
    this.was.iron = side.iron;
    this.owners = this.g.sites.map((s) => s.owner);
    this.gone = this.g.sites.map((s) => s.gone);
    this.guards = this.g.sites.map((s) => s.guards.map((st) => ({ ...st })));
  }

  private syncShown(): void {
    this.shown = this.g.heroes.map((h, i) => ({ x: h.x, y: h.y, face: this.shown[i]?.face ?? (h.owner === 0 ? 1 : -1), moving: false, walked: this.shown[i]?.walked ?? 0, gone: h.down > 0 }));
  }

  /** Ends the morning: the other side gives its orders, and the day begins. */
  endMorning(): void {
    if (this.phase.value !== 'morning' || this.g.winner !== -1) return;
    for (const o of this.plot ?? this.rival?.(this.g) ?? []) order(this.g, o);
    this.plot = null;
    this.beginDay();
    sfx.play('horn', 0.45);
    this.bump();
  }

  /**
   * The day as the rules play it: they stop at every battle and wait to be told how it came out. Those that are
   * yours to fight are fought on the field when the screen has got to them; the rest by captains, at once.
   */
  private day: Generator<FightAsk, DayLog, Outcome> | null = null;
  private ask: { ask: FightAsk; mine: 0 | 1 } | null = null;
  /** How the battles you fought today came out, in order, and the commands given in the one being fought: with the morning's realm they are the whole day so far. */
  outs: Outcome[] = [];
  cmds: readonly Cmd[] = [];
  /** The fight just fought by hand: its result is always shown, however easy it was. */
  private byHand: FightSetup | null = null;
  private lastAt = new Map<number, number>();
  private legged = 0;
  /** Catching up with a day that was put down: nothing is said or shown on the way. */
  private quiet = false;
  /** Told when the day begins (the realm is still the morning's), and when a battle in it goes on. */
  onDay: ((what: 'begins' | 'goes on') => void) | null = null;

  private beginDay(): void {
    this.onDay?.('begins');
    this.town.value = -1;
    this.info.value = -1;
    this.sheet.value = -1;
    this.tree.value = -1;
    this.library.value = false;
    this.syncShown();
    this.syncPlaces();
    this.follow = true;
    const side = this.g.sides[this.me]!;
    this.seen = side.seen.slice();
    this.vis = side.vis.slice();
    this.sights = this.g.heroes.map(sightOf);
    this.lastAt.clear();
    this.legs = [];
    this.legged = 0;
    this.outs = [];
    this.cmds = [];
    const events: DayEvent[] = [];
    this.log = { day: this.g.day, events };
    this.day = dayPlay(this.g, events);
    this.at = 0;
    this.next = 0;
    this.held = false;
    this.phase.value = 'day';
    this.pump();
  }

  /** Lets the rules go on until they come to a battle of yours, or the day is over. */
  private pump(out?: Outcome): void {
    const day = this.day!;
    let r = out ? day.next(out) : day.next();
    this.ask = null;
    while (!r.done) {
      const ask = r.value, [a, b] = ask.setup.seats, mine = a.owner === this.me ? 0 : b.owner === this.me ? 1 : null, fore = fought(ask.setup);
      if (mine !== null && this.watch.value !== 0 && !(this.watch.value === 1 && walkover(ask.setup, fore, mine))) {
        this.ask = { ask, mine };
        break;
      }
      r = day.next(fore);
    }
    if (r.done) this.day = null;
    // Each step is walked over the ticks before it lands.
    const events = this.log!.events;
    for (; this.legged < events.length; this.legged++) {
      const e = events[this.legged]!;
      if (e.t !== 'step') continue;
      const prev = this.lastAt.get(e.hero) ?? 0;
      this.legs.push({ hero: e.hero, from: Math.max(prev, e.tick - 12), to: e.tick, fx: e.fx, fy: e.fy, x: e.x, y: e.y });
      this.lastAt.set(e.hero, e.tick);
    }
  }

  /** A command has been given in the battle on the screen. */
  commanded(cmds: readonly Cmd[]): void {
    this.cmds = cmds;
    this.onDay?.('goes on');
  }

  /** The battle on the field is over: the day goes on from it. */
  fieldDone(out: Outcome): void {
    const f = this.field.value;
    if (!f) return;
    this.byHand = f.ask.setup;
    this.outs.push(out);
    this.cmds = [];
    this.field.value = null;
    this.held = false;
    this.pump(out);
    this.onDay?.('goes on');
  }

  /** Takes up a day that was put down in the middle: the battles already fought are not fought again, and the one that was going on goes on. */
  takeUp(outs: readonly Outcome[], cmds: readonly Cmd[]): void {
    this.beginDay();
    this.quiet = true;
    for (const out of outs) {
      if (!this.ask) break;
      this.outs.push(out);
      this.pump(out);
    }
    this.cmds = cmds;
    this.at = this.ask ? this.ask.ask.tick : REALM.dayTicks + 6;
    this.advance(0);
    this.quiet = false;
    this.bump();
  }

  /** The result on the screen has been read: go on with the day. */
  resume(): void {
    this.battle.value = null;
    this.held = false;
  }

  private happen(e: DayEvent): void {
    const mine = (id: number) => this.g.heroes[id]?.owner === this.me;
    switch (e.t) {
      case 'flag':
        this.owners[e.site] = e.owner;
        if (mine(e.hero)) { sfx.play('coin', 0.6); buzz(14); }
        { const s = this.g.sites[e.site]!; if (mine(e.hero)) this.spark(s.x, s.y, s.kind === ST.Gold ? `+${minePay(this.g, this.me)} gold a morning` : PAYS[s.kind] ?? 'Your flag flies'); else if (e.was === this.me) this.spark(s.x, s.y, 'Lost', '255,90,70'); }
        if (mine(e.hero)) this.say(`${this.name(this.g.heroes[e.hero]!)} raised your flag over ${this.g.sites[e.site]!.name}`);
        break;
      case 'chest':
        this.gone[e.site] = true;
        if (mine(e.hero)) { sfx.play('coin', 0.8, 0, 0.8); buzz(14); this.spark(this.g.sites[e.site]!.x, this.g.sites[e.site]!.y, ['A chest', 'A strongbox', 'A hoard'][this.g.sites[e.site]!.tier] ?? 'A chest'); }
        if (mine(e.hero)) this.say(`${this.name(this.g.heroes[e.hero]!)} found ${this.g.sites[e.site]!.name}`);
        break;
      case 'clear': {
        this.gone[e.site] = true;
        const s = this.g.sites[e.site]!, pay = `${e.gold} gold${e.crystal ? ` and ${e.crystal} crystal` : ''}`;
        if (mine(e.hero)) { this.spark(s.x, s.y, `+${pay}`); sfx.play('coin', 0.7); }
        if (mine(e.hero)) this.say(s.kind === ST.Camp ? `The band is broken: ${pay}` : s.kind === ST.Lair ? `${s.name} is cleared out, and sends no more bands: ${pay}` : `${s.name} is open: ${pay}`);
        break;
      }
      case 'band': {
        // In the night a band came out of its lair to the crossroads: said to whoever has seen the crossroads.
        this.gone[e.site] = false;
        this.guards[e.site] = e.guards.map((st) => ({ ...st }));
        const s = this.g.sites[e.site]!;
        if (this.g.sides[this.me]!.seen[s.y * this.g.map.w + s.x] === 1) this.say(`A band has come out of ${this.g.sites[e.lair]!.name} and sits at ${s.name}`);
        break;
      }
      case 'marked': {
        const s = this.g.sites[e.site]!;
        if (s.owner === this.me) {
          sfx.play('horn', 0.5);
          this.say(`The band at ${this.g.sites[e.camp]!.name} has marked ${s.name}: ${REALM.bandWaits} days`);
        }
        break;
      }
      case 'retaken': {
        this.gone[e.camp] = true;
        this.guards[e.camp] = [];
        this.owners[e.site] = -1;
        this.guards[e.site] = e.guards.map((st) => ({ ...st }));
        if (e.was === this.me) this.say(`A band has taken ${this.g.sites[e.site]!.name} back: your flag is down`);
        break;
      }
      case 'found':
        if (e.last) this.gone[e.site] = true;
        if (mine(e.hero)) { sfx.play('level', 0.6); buzz([12, 40, 12]); this.spark(this.g.sites[e.site]!.x, this.g.sites[e.site]!.y, ARTIFACTS[e.item]!.name); }
        if (mine(e.hero)) this.say(`${this.name(this.g.heroes[e.hero]!)} found the ${ARTIFACTS[e.item]!.name}`);
        break;
      case 'full':
        if (mine(e.hero)) this.say(`${this.name(this.g.heroes[e.hero]!)} carries all it can: tap its face to choose what to leave`);
        break;
      case 'shrine':
        if (mine(e.hero) && e.learnt) { sfx.play('level', 0.6); this.spark(this.g.sites[e.site]!.x, this.g.sites[e.site]!.y, SPELLS[e.spell]!.name, '130,210,255'); }
        if (mine(e.hero)) this.say(e.learnt ? `${this.name(this.g.heroes[e.hero]!)} learnt ${SPELLS[e.spell]!.name}` : `${this.name(this.g.heroes[e.hero]!)} has no room for another spell`);
        break;
      case 'well':
        if (mine(e.hero)) this.spark(this.g.sites[e.site]!.x, this.g.sites[e.site]!.y, 'Mana whole', '130,210,255');
        if (mine(e.hero)) this.say(`${this.name(this.g.heroes[e.hero]!)} drank at the well: its mana is whole`);
        break;
      case 'fight': {
        const f = e.fight, seats = f.setup.seats;
        // Wild things that fought are cut down to who is left of them.
        if (f.site >= 0) for (let k = 0; k < 2; k++) if (seats[k]!.owner === -1) this.guards[f.site] = f.winner === 1 - k ? [] : f.after[k]!.map((st) => ({ ...st }));
        const k = seats[0].owner === this.me ? 0 : seats[1].owner === this.me ? 1 : null, mineToFight = this.byHand === f.setup;
        if (this.quiet) break;
        if (k !== null && !mineToFight && walkover(f.setup, f, k)) {
          // Kyle, Dec 22: "If you would enter battle against a trivial enemy, the battle scene is skipped."
          const left = (a: readonly Stack[]) => a.reduce((n, st) => n + st.n, 0);
          const lost = left(seats[k]!.army) - left(f.after[k]!), foe = [...seats[1 - k]!.army].sort((a, b) => worthOf([b]) - worthOf([a]))[0];
          const h = this.g.heroes[seats[k]!.hero];
          this.say(`${h ? this.name(h) : 'Your garrison'} swept the ${foe ? def(foe.kind).plural : 'enemy'} aside${lost > 0 ? `: ${lost} lost` : ' without loss'}`);
          sfx.play('clang', 0.5);
        } else if (k !== null) {
          this.battle.value = f;
          this.held = true;
        }
        break;
      }
      case 'fall':
        if (this.shown[e.hero]) this.shown[e.hero]!.gone = true;
        break;
      case 'level':
        if (mine(e.hero)) { sfx.play('level', 0.7); buzz([12, 40, 24]); const s = this.shown[e.hero]; if (s) this.spark(s.x, s.y, `Level ${e.lvl}`); }
        break;
      case 'town':
        { const s = this.g.sites[e.site]!; if (e.owner === this.me || e.was === this.me) this.spark(s.x, s.y - 0.4, e.owner === this.me ? 'The town is yours' : 'The town has fallen', e.owner === this.me ? '255,214,120' : '255,90,70'); if (e.owner === this.me) { sfx.play('horn', 0.5); buzz([20, 50, 40]); } }
        this.owners[e.site] = e.owner;
        this.say(e.owner === this.me ? `${this.g.sites[e.site]!.name} is yours` : `${this.g.sites[e.site]!.name} has fallen`);
        break;
      default:
    }
  }

  /** Lifts the fog round your heroes where they are drawn, as they walk. */
  private liftFog(): void {
    const { w, h } = this.g.map;
    let changed = false;
    this.g.heroes.forEach((hero, i) => {
      const s = this.shown[i];
      if (hero.owner !== this.me || !s || s.gone) return;
      const cx = Math.round(s.x), cy = Math.round(s.y), r = this.sights[i] ?? sightOf(hero);
      for (let y = Math.max(0, cy - r); y <= Math.min(h - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(w - 1, cx + r); x++) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy > r * r + r) continue;
        const k = y * w + x;
        if (this.seen[k] === 0 || this.vis[k] === 0) changed = true;
        this.seen[k] = 1;
        this.vis[k] = 1;
      }
    });
    if (changed) this.fogRev++;
  }

  private advance(dt: number): void {
    const log = this.log;
    if (!log) return;
    if (!this.held) this.at += (dt / 1000) * 11 * this.speed.value;
    // The day does not go past a battle that has yet to be fought.
    if (this.ask) this.at = Math.min(this.at, this.ask.ask.tick);
    const t = this.at;
    for (const s of this.shown) s.moving = false;
    for (const leg of this.legs) {
      if (t < leg.from) continue;
      const s = this.shown[leg.hero];
      if (!s) continue;
      const k = Math.min(1, (t - leg.from) / Math.max(1, leg.to - leg.from));
      if (t < leg.to) {
        s.moving = true;
        s.walked += Math.hypot(leg.x - leg.fx, leg.y - leg.fy) * Math.min(1, ((dt / 1000) * 11 * this.speed.value) / Math.max(1, leg.to - leg.from));
      }
      s.x = leg.fx + (leg.x - leg.fx) * k;
      s.y = leg.fy + (leg.y - leg.fy) * k;
      if (leg.x !== leg.fx) s.face = leg.x > leg.fx ? 1 : -1;
    }
    this.legs = this.legs.filter((l) => t < l.to);
    while (!this.held && this.next < log.events.length && log.events[this.next]!.tick <= t) this.happen(log.events[this.next++]!);
    if (!this.look) this.liftFog();
    // The camera goes along with the picked hero, gently.
    const lead = this.shown[this.sel.value];
    if (this.follow && lead && !lead.gone && lead.moving) {
      const k = Math.min(1, dt / 350);
      this.cam.x += (lead.x + 0.5 - this.cam.x) * k;
      this.cam.y += (lead.y + 0.3 - this.cam.y) * k;
      this.clamp();
    }
    this.sun = 0.16 + 0.78 * Math.min(1, t / REALM.dayTicks);
    if (this.ask && !this.held && t >= this.ask.ask.tick && this.next >= log.events.length && !this.field.value) {
      this.field.value = { ...this.ask, cmds: this.cmds };
      this.held = true;
      sfx.play('horn', 0.5);
      buzz([20, 60, 30]);
      return;
    }
    if (this.day) return;
    const done = this.next >= log.events.length && this.legs.length === 0;
    if (!this.held && (t >= REALM.dayTicks + 6 || (done && t >= 30))) this.dusk();
  }

  private dusk(): void {
    const side = this.g.sides[this.me]!;
    if (this.look) {
      side.seen.fill(1);
      side.vis.fill(1);
    }
    this.seen = side.seen.slice();
    this.vis = side.vis.slice();
    this.fogRev++;
    this.syncShown();
    this.syncPlaces();
    this.report.value = this.log;
    this.log = null;
    sfx.play(this.g.winner === -1 ? 'ding' : this.g.winner === this.me ? 'win' : 'lose', 0.5);
    this.phase.value = this.g.winner !== -1 ? 'over' : 'dusk';
    this.bump();
  }

  /** Dawn: the rival makes up its mind for the day, on the realm as it stands before you have touched it. */
  dawn(): void {
    this.plot = this.rival && this.g.winner === -1 ? this.rival(this.g) : null;
  }

  /** From the dusk report to the next morning. */
  morning(): void {
    if (this.phase.value !== 'dusk') return;
    this.report.value = null;
    // (Before the morning is announced: a realm is kept as each morning begins, and the rival's mind with it.)
    this.dawn();
    this.phase.value = 'morning';
    this.fresh.clear();
    const h = this.hero();
    if (!h || h.down) {
      const up = this.g.heroes.find((q) => q.owner === this.me && q.down === 0);
      this.sel.value = up ? up.id : -1;
    }
    this.bump();
  }

  /** Whether a hero of yours has the day before it and nothing to do with it: no road, nobody to follow, and march left. */
  idle(h: Hero): boolean {
    return this.phase.value === 'morning' && !this.look && h.owner === this.me && !h.down && h.gx < 0 && h.with < 0 && h.hunt < 0 && h.mp > 0;
  }

  /** Whether a tile is on the screen, clear of its edges. */
  inView(x: number, y: number): boolean {
    const { w, h } = this.view, z = this.cam.zoom;
    return Math.abs(x + 0.5 - this.cam.x) * z < w / 2 - 40 && Math.abs(y + 0.5 - this.cam.y) * z < h / 2 - 40;
  }

  siteInfo(id = this.info.value): Site | undefined {
    const s = this.g.sites[id];
    return s && !s.gone ? s : undefined;
  }

  heroOn(x: number, y: number): Hero | undefined {
    return heroAt(this.g, x, y);
  }

  /** Your heroes standing on a tile, in the order they were hired. */
  mineOn(x: number, y: number): Hero[] {
    return heroesAt(this.g, this.me, x, y);
  }

  siteOn(x: number, y: number): Site | undefined {
    return siteAt(this.g, x, y);
  }

  // ---------------------------------------------------------------- frames

  start(): void {
    const frame = (now: number) => {
      const dt = Math.min(100, now - (this.last || now));
      this.last = now;
      if (this.phase.value === 'day') this.advance(dt);
      else {
        this.gliding(dt);
        // The light settles: night at dusk, morning light in the morning.
        const want = this.phase.value === 'morning' ? 0.16 : 1;
        this.sun += (want - this.sun) * Math.min(1, dt / 500);
      }
      // A morning is mostly a still picture: unless a finger has just been on it, it is drawn twenty times a
      // second, which is plenty for flags and smoke and easy on a battery. A day is drawn every frame.
      const busy = this.phase.value === 'day' || now - this.touched < 1500 || (this.sparks.length > 0 && now - this.sparks[this.sparks.length - 1]!.at < 2400);
      if (busy || now - this.drawn >= 48) {
        this.drawn = now;
        this.onFrame?.();
      }
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
  }
}
