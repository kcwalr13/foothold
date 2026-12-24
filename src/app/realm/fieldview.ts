// A battle by turns, drawn: a field of hexes laid out in the country the armies met in, a figure for each stack with
// its number at its feet, and whatever the rules say happened played out one thing after another. The rules have
// already done it (src/hex); nothing here feeds back into them, so `Math.random` is allowed for sparks.
import { K, def, plainOf } from '../../kinds';
import { hexDef } from '../../hex/data';
import { BESIDE, ROW, X2 } from '../../hex/grid';
import { towersOf } from '../../hex/battle';
import { HG, type Battle, type Ev } from '../../hex/types';
import { GR, type RealmMap } from '../../realm/types';
import { buzz, sfx, type Voice } from '../sound';
import { Pen, ToyBox, kick, puff, type Light, type Sprite, type Stage } from '../toys';
import { HERO_HALF, INK, bannerOf, creatureHalf, fieldGap, fieldScale, fieldTall, paintBrush, paintCreature, paintHero, paintRock, paintTown, paintTree } from './art';
import { SHARP, propsOf, type Prop } from './draw';
import { Effects, type Fx } from './effects';
import { paintGate, paintRise, paintRubble, paintThorns, paintWallPiece } from './fieldart';
import { flag, halo, pole } from './marks';
import { hashAt } from './noise';
import { GroundSheet } from './paint';
import { paintTower } from './places';
import { paintFir } from './scenery';
import { STILL, Sky } from './sky';

/** How far down a row is from the last, in hexes' widths: a little less than it is, as a field seen from a hill. */
const ROWH = 0.8;
/** How far in the field begins in the country it lies in, in hexes. */
const MX = 7, MY = 6;
/** Where a hex's middle is. */
export const hexX = (h: number): number => MX + 0.5 + X2[h]! / 2;
export const hexY = (h: number): number => MY + 0.5 + ROW[h]! * ROWH;

const SOUND: Partial<Record<number, [Voice, number]>> = {
  [K.Swordsman]: ['clang', 1], [K.Pikeman]: ['clang', 0.85], [K.Knight]: ['clang', 0.7], [K.Archer]: ['twang', 1],
  [K.Catapult]: ['mortar', 0.8], [K.Dragon]: ['roar', 1], [K.Goblin]: ['clang', 1.3], [K.Wolf]: ['bite', 1.2],
  [K.Brigand]: ['twang', 0.9], [K.Ogre]: ['stomp', 1.2],
  [K.Spider]: ['bite', 1.6], [K.Troll]: ['stomp', 1], [K.Harpy]: ['screech', 1.35], [K.Wraith]: ['whoosh', 1.7], [K.HillGiant]: ['stomp', 0.75],
  [K.Wyvern]: ['screech', 0.8], [K.Golem]: ['stomp', 0.6], [K.Wyrm]: ['roar', 0.7], [K.Lich]: ['whoosh', 0.7], [K.Skeleton]: ['clang', 1.5],
  [K.Raptor]: ['bite', 1.4], [K.Spitter]: ['spit', 1], [K.Horn]: ['stomp', 1.3], [K.Ptero]: ['screech', 1], [K.Bronto]: ['stomp', 0.8], [K.Rex]: ['roar', 0.75],
  [K.Bayonet]: ['clang', 0.9], [K.Trooper]: ['rifle', 1], [K.Lancer]: ['rifle', 0.7], [K.Tank]: ['cannon', 1], [K.Mortar]: ['mortar', 0.9], [K.Jugger]: ['cannon', 0.7],
  [K.Runner]: ['twang', 1.2], [K.Flak]: ['twang', 0.5], [K.Gunship]: ['rifle', 1.25],
};
/** What each kind throws, and how long it is in the air. */
const shotOf = (of: number, kind = plainOf(of) as number): [Fx['t'], number] =>
  kind === K.Catapult || kind === K.Mortar ? ['stone', 640] : kind === K.Spitter ? ['spit', 300] : kind === K.Lich ? ['orb', 340] : kind === K.Tank || kind === K.Jugger ? ['shell', 230] : ['arrow', 290];
const GUNS = new Set<number>([K.Trooper, K.Lancer, K.Gunship, K.Tank, K.Jugger, K.Mortar]);
const burns = (kind: number): boolean => plainOf(kind) === K.Dragon || kind === K.Wyrm;
const HEAVY = new Set<number>([K.Ogre, K.Dragon, K.Bronto, K.Rex, K.Tank, K.Jugger, K.Troll, K.HillGiant, K.Golem, K.Wyvern, K.Wyrm]);

/** What colour a spell's work is, for its name and the light about whoever it is cast on. */
export const SPELL_RGB: Readonly<Record<string, string>> = {
  fireball: '255,140,50', bolt: '130,180,255', chain: '130,180,255', fury: '255,110,80', stoneskin: '210,200,180', haste: '140,240,160', mending: '130,240,150', mire: '190,160,80', daze: '200,150,255', thorns: '150,210,90', blink: '120,200,255', wild: '200,210,220',
};
const SPELL_NAMES: Readonly<Record<string, string>> = { fireball: 'Fireball', bolt: 'Thunderbolt', chain: 'Chain Lightning', fury: 'Fury', stoneskin: 'Stoneskin', haste: 'Haste', mending: 'Mending', mire: 'Mire', daze: 'Daze', thorns: 'Wall of Thorns', blink: 'Blink', wild: 'Call the Wild' };

/** A stack as the screen has it, which may be some way behind the rules while they are being shown. */
interface Fig {
  id: number;
  side: number;
  kind: number;
  n: number;
  x: number;
  y: number;
  lift: number;
  face: number;
  walk: number;
  walking: boolean;
  struck: number;
  to: [number, number];
  hurt: number;
  /** When it fell, or 0. */
  fell: number;
  born: number;
}

/** What the screen lays over the field for whoever is choosing: every list is of hexes. */
export interface Overlay {
  reach: readonly number[];
  foes: readonly number[];
  marks: readonly number[];
  path: readonly number[];
  area: readonly number[];
  threat: readonly number[];
  /** From where a blow or a shot would be struck, and at what. */
  aim: { from: number; at: number; shot: boolean } | null;
  /** What is about to happen to a stack, over its head. */
  says: readonly { id: number; text: string; bad: boolean }[];
  picked: number;
}
export const NOTHING: Overlay = { reach: [], foes: [], marks: [], path: [], area: [], threat: [], aim: null, says: [], picked: -1 };

interface Beat { at: number; end: number; begun: boolean; start?: () => void; run?: (k: number) => void }

export interface Who { owner: number; hero?: { cls: number }; people: string }

/** The country a battle is fought in: open where the field is, woods about it and mountains behind. */
function clearing(biome: number, seed: number): RealmMap {
  const w = MX * 2 + 13, h = 18, ground = new Uint8Array(w * h).fill(GR.Open);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const r = hashAt(x, y, seed), i = y * w + x, open = x >= MX - 1 && x <= MX + 13 && y >= MY - 1;
    if (y <= MY - 3 && r < 0.85) ground[i] = GR.Mountain;
    else if (y === MY - 2 && r < 0.62) ground[i] = GR.Forest;
    else if (!open && (y < MY + 5 ? r < 0.5 : r < 0.62)) ground[i] = GR.Forest;
    else if (!open && r > 0.93) ground[i] = GR.Rough;
  }
  return { id: `field${biome}`, name: '', w, h, ground, biome: new Uint8Array(w * h).fill(biome), sites: [], roads: [], labels: [], regions: [], region: new Uint8Array(w * h), ways: [] };
}

/** Something that stands where it stands all battle long. */
interface Still { x: number; y: number; flip: number; scale: number; flat: boolean; sprite: () => Sprite }
/** How far the floor reaches past the screen on every side, in points: an earthquake shakes no more than that. */
const BLEED = 14;

export class FieldView {
  speed = 1;
  over: Overlay = NOTHING;
  /** Whose turn it is as the screen has it, or -1 while things are being shown. */
  now = -1;
  figs = new Map<number, Fig>();

  private x: CanvasRenderingContext2D;
  private readonly toys = new ToyBox();
  private readonly pen: Pen;
  private readonly sheet: GroundSheet;
  private readonly sky: Sky;
  private readonly props: Prop[];
  private readonly fx = new Effects();
  private beats: Beat[] = [];
  private clock = 1000;
  private then: (() => void) | null = null;
  private raf = 0;
  private last = 0;
  private drawnAt = 0;
  private touched = 0;
  private dpr = 1;
  private view = { w: 800, h: 360 };
  /** Pixels to a hex, and where the field's corner is on the screen. */
  private z = 50;
  private ox = 0;
  private oy = 0;
  /** What the field looks like as shown: the rules' own ground, thorns and shells, changed when the screen gets there. */
  private ground: number[];
  private wall: number[];
  private thorns: number[];
  private shells: number[];

  constructor(private readonly canvas: HTMLCanvasElement, b: Battle, private readonly who: [Who, Who], private readonly biome: number, seed: number, private readonly ford = false, private readonly inset = { top: 50, bottom: 8 }) {
    this.x = canvas.getContext('2d')!;
    this.pen = new Pen(this.x);
    const land = clearing(biome, seed & 1023);
    this.sheet = new GroundSheet(land);
    this.sky = new Sky(land);
    // (Nothing in front of the field: a tree there would stand before the last row.)
    this.props = propsOf(land).filter((p) => !(p.x > MX - 0.7 && p.x < MX + 13.7 && p.y > MY - 0.5));
    this.ground = b.ground.slice();
    this.wall = b.wall.slice();
    this.thorns = b.thorns.slice();
    this.shells = b.shells.map((s) => s.at);
    this.settle(b);
    this.resize();
    this.warm();
  }

  /** The screen as the rules have it, nothing on its way. */
  settle(b: Battle): void {
    const had = this.figs;
    this.figs = new Map();
    for (const s of b.bands) {
      if (s.n <= 0) continue;
      const f = had.get(s.id);
      this.figs.set(s.id, { id: s.id, side: s.side, kind: s.kind, n: s.n, x: hexX(s.at), y: hexY(s.at), lift: 0, face: f?.face ?? (s.side === 0 ? 1 : -1), walk: f?.walk ?? 0, walking: false, struck: -1e9, to: [0, 0], hurt: -1e9, fell: 0, born: f?.born ?? -1e9 });
    }
    this.ground = b.ground.slice();
    this.wall = b.wall.slice();
    this.thorns = b.thorns.slice();
    this.shells = b.shells.map((s) => s.at);
  }

  resize(): void {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(SHARP, window.devicePixelRatio || 1);
    this.canvas.width = Math.max(1, Math.round(r.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * this.dpr));
    this.toys.dpr = this.dpr;
    this.view = { w: r.width, h: r.height };
    // Seven rows, room over the first for whoever stands tall, and a hero's width at each end.
    const tall = 6 * ROWH + 1.0 + 0.72;
    this.z = Math.max(24, Math.min((r.height - this.inset.top - this.inset.bottom) / tall, r.width / 15.1));
    this.ox = r.width / 2 - (MX + 6.5) * this.z;
    this.oy = this.inset.top + 0.72 * this.z - MY * this.z + Math.max(0, (r.height - this.inset.top - this.inset.bottom - tall * this.z) / 2);
    this.touched = performance.now();
  }

  /** Where a hex's middle is on the screen; and the hex under a point, or -1. */
  at(h: number): [number, number] { return [this.sx(hexX(h)), this.sy(hexY(h))]; }
  hexUnder(px: number, py: number): number {
    let best = -1, least = 0.46;
    for (let h = 0; h < ROW.length; h++) {
      const [x, y] = this.at(h), dx = (px - x) / this.z, dy = (py - y) / this.z / 0.924, d = dx * dx + dy * dy;
      if (d < least) { least = d; best = h; }
    }
    return best;
  }
  get size(): number { return this.z; }
  touch(): void { this.touched = performance.now(); }

  private readonly sx = (tx: number): number => this.ox + tx * this.z;
  private readonly sy = (ty: number): number => this.oy + ty * this.z;

  /** Paints everybody in every pose before the first frame, or a pose painted when first wanted is nothing at all for a moment. */
  private warm(): void {
    this.toys.begin(this.z);
    this.toys.eager = true;
    for (const f of this.figs.values()) for (const pose of [0, 1, 2]) this.figure(f.kind, f.side, pose);
    for (const p of this.props) this.toys.get(p.key, this.z, p.half, p.paint, INK, p.light);
    this.toys.eager = false;
  }

  private figure(kind: number, side: number, pose: number): Sprite {
    const own = this.who[side]!.owner, team = bannerOf(own);
    return this.toys.get(`c${kind}o${own}p${pose}`, this.z, creatureHalf(kind), (p) => paintCreature(p, kind, team, pose), INK, 'top');
  }
  private thing(key: string, half: number, light: Light, paint: (p: Pen) => void): Sprite { return this.toys.get(key, this.z, half, paint, INK, light); }

  // ---------------------------------------------------------------- what happened, one thing after another

  /** Shows what a command did; `then` is called when it has all been seen. */
  play(evs: readonly Ev[], after: Battle, then: () => void): void {
    this.now = -1;
    this.over = NOTHING;
    const beats: Beat[] = [], c = this.clock, add = (at: number, dur: number, start?: () => void, run?: (k: number) => void) => beats.push({ at: c + at, end: c + at + dur, begun: false, start, run });
    const fig = (id: number) => this.figs.get(id);
    let t = 60, land = -1, blow = 0;
    const face = (f: Fig | undefined, x: number) => { if (f && Math.abs(x - f.x) > 0.2) f.face = x > f.x ? 1 : -1; };
    const hear = (v: Voice, x: number, pitch = 1, vol = 0.5) => sfx.play(v, vol, Math.max(-0.8, Math.min(0.8, (x - MX - 6.5) / 8)), pitch);
    const lunge = (from: number, id: number) => add(t, 380, () => {
      const a = fig(from), b = fig(id);
      if (!a || !b) return;
      a.struck = this.clock;
      a.to = [b.x, b.y];
      face(a, b.x);
      const s = SOUND[plainOf(a.kind)];
      if (s) hear(s[0], a.x, s[1]);
      if (burns(a.kind)) this.fx.add({ t: 'fire', x1: a.x + a.face * 0.3, y1: a.y - 0.4, x2: b.x + a.face * 0.6, y2: b.y, life: 520, kind: a.kind });
    });
    const wound = (at: number, e: Extract<Ev, { t: 'harm' }>) => add(at, 200, () => {
      const f = fig(e.id), a = e.from >= 0 ? fig(e.from) : undefined;
      if (!f) return;
      f.n = e.left;
      f.hurt = this.clock;
      if (e.how === 'strike' || e.how === 'back' || e.how === 'sweep' || e.how === 'trample') {
        if (a && !burns(a.kind)) this.fx.add({ t: 'slash', x1: a.x, y1: a.y, x2: f.x, y2: f.y - 0.1, life: 240, kind: a.kind });
        this.fx.spray(f.x, f.y, 0.45, 5, 2.2, 2.6, '255,226,150', true, 0.045, 320);
        if (a && HEAVY.has(plainOf(a.kind))) { this.fx.shake(0.12); this.fx.spray(f.x, f.y, 0.05, 8, 1.8, 2.6, '150,126,92', false, 0.09, 520); }
      } else this.fx.spray(f.x, f.y, 0.4, 5, 1.8, 2.2, '255,210,140', true, 0.045, 300);
      this.fx.add({ t: 'word', x1: f.x + (hashAt(e.id, e.harm, 3) - 0.5) * 0.3, y1: f.y - Math.min(1.5, fieldTall(f.kind) * 0.8), x2: 0, y2: 0, life: 1250, text: e.fell > 0 ? `\u2212${e.fell}` : `${e.harm}`, rgb: e.fell > 0 ? '255,120,96' : '236,222,196' });
      if (this.who[f.side]!.owner === 0 && e.fell > 0) buzz(12);
    });
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i]!;
      switch (e.t) {
        case 'round':
          t += 120;
          add(t, 700, () => { this.fx.add({ t: 'word', x1: MX + 6.5, y1: MY + 2.2, x2: 0, y2: 0, life: 1100, kind: 1, text: `Round ${e.n}`, rgb: '255,200,90' }); for (let h = 0; h < this.thorns.length; h++) if (this.thorns[h]! > 0) this.thorns[h]!--; });
          t += 420;
          land = -1;
          break;
        case 'move': {
          land = -1;
          const n = e.path.length - 1, dur = e.fly ? 260 + 55 * Math.abs(X2[e.path[0]!]! - X2[e.path[n]!]!) / 2 + 30 * Math.abs(ROW[e.path[0]!]! - ROW[e.path[n]!]!) : 125 * n;
          add(t, dur, () => { const f = fig(e.id); if (f) f.walking = true; if (e.fly) hear('whoosh', hexX(e.path[0]!), 1.2, 0.25); }, (k) => {
            const f = fig(e.id);
            if (!f) return;
            const q = Math.min(n - 1e-6, k * n), j = Math.floor(q), u = q - j, a = e.path[j]!, b = e.path[j + 1]!;
            const x = hexX(a) + (hexX(b) - hexX(a)) * u, y = hexY(a) + (hexY(b) - hexY(a)) * u;
            face(f, hexX(b) - f.x > 0 ? f.x + (Math.abs(hexX(b) - hexX(a)) > 0.2 ? 1 : 0) : f.x - (Math.abs(hexX(b) - hexX(a)) > 0.2 ? 1 : 0));
            f.walk += Math.hypot(x - f.x, y - f.y);
            f.x = x;
            f.y = y;
            f.lift = e.fly ? Math.sin(k * Math.PI) * 0.9 : 0;
            if (k >= 1) { f.walking = false; f.lift = 0; f.x = hexX(e.path[n]!); f.y = hexY(e.path[n]!); }
          });
          t += dur + 40;
          break;
        }
        case 'shot': case 'mark': {
          const at = e.at, id = e.id, kind = after.bands.find((s) => s.id === id)?.kind ?? 0, [shape, life] = shotOf(kind);
          add(t, 300, () => {
            const f = fig(id);
            if (!f) return;
            f.struck = this.clock;
            f.to = [hexX(at), hexY(at)];
            face(f, hexX(at));
            this.fx.add({ t: shape, x1: f.x, y1: f.y - 0.2, x2: hexX(at), y2: hexY(at) - (shape === 'stone' ? 0 : 0.2), life: e.t === 'mark' ? 420 : life, kind });
            if (GUNS.has(plainOf(kind))) this.fx.add({ t: 'flash', x1: f.x, y1: f.y - 0.2, x2: hexX(at), y2: hexY(at), life: 440, kind });
            const s = SOUND[plainOf(kind)];
            if (s) hear(s[0], f.x, s[1]);
          });
          if (e.t === 'mark') { add(t + 420, 10, () => { this.shells.push(at); }); t += 640; land = -1; } else {
            land = t + life;
            if (shape === 'stone' || shape === 'shell' || shape === 'orb') add(land, 10, () => this.fx.add({ t: 'dust', x1: hexX(at), y1: hexY(at), x2: hexX(at), y2: hexY(at), life: 420, kind }));
            t = land + 60;
          }
          break;
        }
        case 'harm':
          if (land >= 0 && e.how !== 'strike' && e.how !== 'trample') { wound(land, e); t = Math.max(t, land + 300); break; }
          if (e.how === 'strike' || e.how === 'back' || e.how === 'trample') {
            lunge(e.from, e.id);
            blow = t + 150;
            wound(blow, e);
            t += 440;
          } else if (e.how === 'sweep' || e.how === 'breath') wound(blow + 50, e);
          else { wound(t, e); t += 260; }
          break;
        case 'gone': {
          add(t - 140, 500, () => { const f = fig(e.id); if (f) { f.fell = this.clock; f.n = 0; if (HEAVY.has(plainOf(f.kind))) { hear('crash', f.x); this.fx.shake(0.16); } this.fx.spray(f.x, f.y, 0.05, 9, 1.4, 1.6, '176,156,120', false, 0.1, 520); } });
          t += 120;
          break;
        }
        case 'shell':
          add(t, 10, () => {
            const i = this.shells.indexOf(e.at);
            if (i >= 0) this.shells.splice(i, 1);
            this.fx.add({ t: 'stone', x1: hexX(e.at) - 0.6, y1: hexY(e.at) - 3.4, x2: hexX(e.at), y2: hexY(e.at), life: 260, kind: K.Mortar });
          });
          land = t + 260;
          add(land, 10, () => { this.fx.add({ t: 'dust', x1: hexX(e.at), y1: hexY(e.at), x2: 0, y2: 0, life: 460, kind: K.Mortar }); this.fx.add({ t: 'burst', x1: hexX(e.at), y1: hexY(e.at), x2: hexX(e.at) + 0.9, y2: hexY(e.at), life: 460 }); this.fx.add({ t: 'scorch', x1: hexX(e.at), y1: hexY(e.at), x2: hexX(e.at) + 0.8, y2: 0, life: 9000 }); this.fx.shake(0.2); hear('boom', hexX(e.at)); });
          t = land + 340;
          break;
        case 'tower':
          add(t, 10, () => { this.fx.add({ t: 'arrow', x1: hexX(e.from), y1: hexY(e.from) - 1.7, x2: hexX(e.at), y2: hexY(e.at) - 0.2, life: 300, kind: K.Flak }); hear('twang', hexX(e.from), 0.7); });
          land = t + 300;
          t = land + 60;
          break;
        case 'push':
          add(t - 160, 180, undefined, (k) => { const f = fig(e.id); if (!f) return; const x = hexX(e.to), y = hexY(e.to); f.x += (x - f.x) * Math.min(1, k); f.y += (y - f.y) * Math.min(1, k); if (k >= 1) { f.x = x; f.y = y; } });
          t += 60;
          break;
        case 'mend':
          add(t, 10, () => { const f = fig(e.id); if (!f) return; f.n += e.up; this.fx.add({ t: 'ring', x1: f.x, y1: f.y, x2: 0, y2: 0, life: 800, rgb: '130,240,150' }); this.fx.add({ t: 'word', x1: f.x, y1: f.y - 1, x2: 0, y2: 0, life: 1200, text: e.up > 0 ? `+${e.up}` : 'mended', rgb: '150,245,165' }); });
          t += 360;
          break;
        case 'raise':
          add(t, 10, () => { const f = fig(e.id) ?? this.newcomer(after, e.id); if (!f) return; if (this.figs.has(e.id) && f.n > 0) f.n += e.n; this.fx.add({ t: 'ring', x1: f.x, y1: f.y, x2: 0, y2: 0, life: 800, rgb: '120,255,190' }); this.fx.add({ t: 'word', x1: f.x, y1: f.y - 0.9, x2: 0, y2: 0, life: 1200, text: `+${e.n}`, rgb: '150,255,205' }); });
          t += 320;
          break;
        case 'called':
          add(t, 10, () => { const f = this.newcomer(after, e.id); if (f) { this.fx.add({ t: 'ring', x1: f.x, y1: f.y, x2: 0, y2: 0, life: 900, rgb: '200,210,220' }); hear('bite', f.x, 0.8); } });
          t += 420;
          break;
        case 'state': {
          const says = { wait: 'waits', guard: 'on guard', web: 'webbed', acid: '', venom: 'venom', dazed: 'dazed', held: 'held' }[e.what];
          if (says) add(t, 10, () => { const f = fig(e.id); if (f) this.fx.add({ t: 'word', x1: f.x, y1: f.y - 0.9, x2: 0, y2: 0, life: 900, text: says, rgb: e.what === 'wait' || e.what === 'guard' ? '236,222,196' : '205,170,255' }); });
          t += e.what === 'wait' || e.what === 'guard' ? 260 : e.what === 'acid' ? 0 : 200;
          break;
        }
        case 'cast': {
          const rgb = SPELL_RGB[e.spell] ?? '255,220,130', hx = e.side === 0 ? MX - 0.95 : MX + 13.95, hy = MY + 1.0, x = hexX(e.at), y = hexY(e.at), ids = [...e.ids];
          add(t, 10, () => { this.fx.add({ t: 'word', x1: MX + 6.5, y1: MY + 0.6, x2: 0, y2: 0, life: 1500, kind: 1, text: SPELL_NAMES[e.spell] ?? e.spell, rgb }); this.casting = { side: e.side, at: this.clock }; hear('whoosh', hx, e.spell === 'fireball' ? 0.8 : 1.4); });
          t += 260;
          if (e.spell === 'fireball') {
            add(t, 10, () => this.fx.add({ t: 'fireball', x1: hx, y1: hy, x2: x, y2: y, life: 460 }));
            land = t + 460;
            add(land, 10, () => { this.fx.add({ t: 'burst', x1: x, y1: y, x2: x + 1.35, y2: y, life: 640 }); this.fx.add({ t: 'scorch', x1: x, y1: y, x2: x + 1.2, y2: 0, life: 12000 }); this.fx.shake(0.24); this.fx.spray(x, y, 0.3, 40, 4, 6, '255,170,60', true, 0.07, 900, 8); hear('boom', x); });
            t = land + 420;
          } else if (e.spell === 'bolt' || e.spell === 'chain') {
            land = t + 120;
            add(land - 40, 10, () => { this.fx.add({ t: 'bolt', x1: x, y1: y, x2: x, y2: y, life: 460 }); this.fx.add({ t: 'scorch', x1: x, y1: y, x2: x + 0.6, y2: 0, life: 9000 }); this.fx.shake(0.2); this.fx.spray(x, y, 0.3, 26, 5, 5, '170,215,255', true, 0.06, 520); hear('crash', x, 1.5); });
            for (let q = 1; q < ids.length; q++) add(land + q * 90, 10, () => { const a = fig(ids[q - 1]!), b = fig(ids[q]!); if (a && b) this.fx.add({ t: 'arc', x1: a.x, y1: a.y - 0.2, x2: b.x, y2: b.y - 0.2, life: 420 }); });
            t = land + 380 + ids.length * 70;
          } else {
            if (e.spell === 'thorns') add(t, 10, () => { this.thorns = after.thorns.slice(); hear('stomp', x, 1.4); for (const h of [e.at, ...BESIDE[e.at]!]) if (after.thorns[h]! > 0) this.fx.spray(hexX(h), hexY(h), 0.05, 8, 1.4, 2.4, '120,150,70', false, 0.08, 520); });
            else if (e.spell === 'blink') {
              add(t, 300, () => { const f = fig(e.ids[0] ?? -1); if (f) this.fx.add({ t: 'ring', x1: f.x, y1: f.y, x2: 0, y2: 0, life: 500, rgb }); });
              add(t + 300, 10, () => { const f = fig(e.ids[0] ?? -1); if (f) { f.x = hexX(e.on); f.y = hexY(e.on); this.fx.add({ t: 'ring', x1: f.x, y1: f.y, x2: 0, y2: 0, life: 600, rgb }); } });
              t += 260;
            } else if (e.spell !== 'wild' && e.spell !== 'mending') add(t, 10, () => { const f = fig(e.ids[0] ?? -1); if (f) this.fx.add({ t: 'ring', x1: f.x, y1: f.y, x2: 0, y2: 0, life: 900, rgb }); });
            t += 460;
            land = -1;
          }
          break;
        }
        case 'ram': case 'breach': {
          const at = e.at, left = e.left;
          add(Math.max(0, land >= 0 && e.t === 'breach' ? land : t), 10, () => { this.wall[at] = left; if (left <= 0) this.ground[at] = HG.Open; this.fx.add({ t: 'dust', x1: hexX(at), y1: hexY(at), x2: 0, y2: 0, life: 520, kind: K.Catapult }); this.fx.shake(left <= 0 ? 0.24 : 0.14); hear(left <= 0 ? 'crash' : 'stomp', hexX(at), 0.7); if (left <= 0) this.fx.add({ t: 'word', x1: hexX(at), y1: hexY(at) - 1.2, x2: 0, y2: 0, life: 1400, kind: 1, text: 'Broken down', rgb: '255,200,90' }); });
          t += 480;
          break;
        }
        case 'flee':
          add(t, 10, () => hear('horn', MX + 6.5, 0.8));
          t += 300;
          break;
        case 'over':
          t += 500;
          break;
        default:
      }
    }
    add(t, 40);
    this.beats = beats.sort((a, b) => a.at - b.at);
    this.then = () => { this.settle(after); then(); };
    this.touch();
  }
  private casting: { side: number; at: number } | null = null;

  private newcomer(b: Battle, id: number): Fig | undefined {
    const s = b.bands.find((q) => q.id === id);
    if (!s) return undefined;
    const f: Fig = { id, side: s.side, kind: s.kind, n: s.n, x: hexX(s.at), y: hexY(s.at), lift: 0, face: s.side === 0 ? 1 : -1, walk: 0, walking: false, struck: -1e9, to: [0, 0], hurt: -1e9, fell: 0, born: this.clock };
    this.figs.set(id, f);
    return f;
  }

  /** Whether something is still being shown. */
  get busy(): boolean { return this.then !== null; }

  /** Straight to the end of whatever is being shown. */
  hurry(): void {
    const t = this.then;
    this.beats = [];
    this.then = null;
    t?.();
  }

  private step(dt: number): void {
    this.clock += dt * this.speed;
    this.fx.clock = this.clock;
    for (const b of this.beats) {
      if (this.clock < b.at) continue;
      if (!b.begun) { b.begun = true; b.start?.(); }
      b.run?.(Math.min(1, (this.clock - b.at) / Math.max(1, b.end - b.at)));
    }
    this.beats = this.beats.filter((b) => this.clock < b.end);
    if (this.beats.length === 0 && this.then) {
      const t = this.then;
      this.then = null;
      t();
    }
  }

  // ---------------------------------------------------------------- the picture

  private hexPath(px: number, py: number, k = 1): void {
    const x = this.x, z = this.z * k;
    x.beginPath();
    x.moveTo(px, py - 0.533 * z); x.lineTo(px + 0.5 * z, py - 0.267 * z); x.lineTo(px + 0.5 * z, py + 0.267 * z);
    x.lineTo(px, py + 0.533 * z); x.lineTo(px - 0.5 * z, py + 0.267 * z); x.lineTo(px - 0.5 * z, py - 0.267 * z);
    x.closePath();
  }

  private put(s: Sprite, px: number, py: number, flip: number, scale = 1, rot = 0): void {
    const x = this.x, d = this.dpr, c = Math.cos(rot), n = Math.sin(rot);
    x.setTransform(d * flip * scale * c, d * scale * n * flip, -d * scale * n, d * scale * c, px * d, py * d);
    this.toys.put(x, s, this.z);
    x.setTransform(d, 0, 0, d, 0, 0);
  }
  private cast(s: Sprite, px: number, py: number, flip: number, scale: number, dark = 0.34): void {
    const x = this.x, d = this.dpr;
    x.setTransform(d * flip * scale, 0, 0.3 * d * scale, 0.34 * d * scale, px * d, py * d);
    x.globalAlpha = dark;
    this.toys.cast(x, s, this.z);
    x.globalAlpha = 1;
    x.setTransform(d, 0, 0, d, 0, 0);
  }

  /** The colours of whatever a stack wades in: a bog, deep snow, or where the field is a river's ford, the river. */
  private water(): readonly string[] {
    const snow = this.biome === 1, look = this.biome === 1 ? 1 : this.biome === 2 ? 2 : 0;
    return this.ford ? (snow ? ['#5f86a8', '#8fb4cf', '#cfe6f4'] : ['#24506e', '#3a7899', '#7fb8cf']) : snow ? ['#9db4cc', '#cddcea', '#ffffff'] : look === 2 ? ['#4a3c1e', '#655428', '#8a7a3e'] : ['#2c3a20', '#42522a', '#66804a'];
  }

  /**
   * Everything that never moves, painted once and laid under every frame: the country, bogs and ditches, the hexes'
   * edges, whatever stands behind the field, and the shadows of whatever stands on it. It is painted again when the
   * ground changes (a gate falls), the screen does, or the last of the country has come from its painter. (A frame of a
   * battle was fifty milliseconds of drawing on a machine with no graphics chip, and more than half of it was this.)
   */
  private floor(ox: number, oy: number): void {
    const d = this.dpr, z = this.z, w = this.view.w + 2 * BLEED, h0 = this.view.h + 2 * BLEED, now = performance.now();
    const key = `${w}x${h0}:${d}:${z}:${this.ground.join('')}:${this.wallsOf}:${this.thorns.map((v) => (v > 0 ? 1 : 0)).join('')}`;
    if (this.sheet.wanting) this.fresh = now;
    if (key === this.floorKey && now - this.fresh > 320) { if (this.settled) return; this.settled = true; } else this.settled = false;
    if (key !== this.floorKey) { this.land = this.lie(); this.floorKey = key; }
    const g0 = this.ground0, keep = this.x, was = [this.ox, this.oy] as const;
    if (g0.width !== Math.round(w * d) || g0.height !== Math.round(h0 * d)) { g0.width = Math.round(w * d); g0.height = Math.round(h0 * d); }
    const x = (this.x = g0.getContext('2d')!), look = this.biome === 1 ? 1 : this.biome === 2 ? 2 : 0, snow = look === 1, sx = this.sx, sy = this.sy;
    void look;
    this.ox = ox + BLEED; this.oy = oy + BLEED;
    x.setTransform(d, 0, 0, d, 0, 0);
    x.globalAlpha = 1;
    x.fillStyle = '#171a12';
    x.fillRect(0, 0, w, h0);
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    this.sheet.draw(x, sx(0), sy(0), z, w, h0, d);
    x.setTransform(d, 0, 0, d, 0, 0);

    // The ground that matters: bog and ditch, laid flat; then the hexes themselves, faint until they are wanted.
    for (let h = 0; h < ROW.length; h++) {
      const g = this.ground[h]!, px = sx(hexX(h)), py = sy(hexY(h));
      if (g === HG.Marsh) {
        const c4 = this.water();
        x.fillStyle = c4[0]!; this.hexPath(px, py, 1.02); x.fill();
        x.fillStyle = c4[1]!; this.hexPath(px, py + 0.03 * z, 0.84); x.fill();
        if (!this.ford && !snow) { x.lineWidth = 1.7; for (let i = 0; i < 5; i++) { const a = px + (hashAt(h, i, 5) - 0.5) * 0.78 * z, y = py + (hashAt(h, i, 6) * 0.5 - 0.1) * z; x.strokeStyle = '#7f8c38'; x.beginPath(); x.moveTo(a, y); x.lineTo(a + 0.03 * z, y - 0.24 * z); x.stroke(); x.fillStyle = '#6b4526'; x.fillRect(a + 0.015 * z, y - 0.32 * z, 0.035 * z, 0.1 * z); } }
      } else if (g === HG.Ditch) {
        x.globalAlpha = 0.9;
        x.fillStyle = '#2a1e14'; this.hexPath(px, py, 0.98); x.fill();
        x.fillStyle = 'rgba(10,7,5,0.75)'; this.hexPath(px + 0.02 * z, py + 0.05 * z, 0.8); x.fill();
        x.strokeStyle = 'rgba(190,150,96,0.5)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px - 0.48 * z, py - 0.24 * z); x.lineTo(px, py - 0.5 * z); x.lineTo(px + 0.48 * z, py - 0.24 * z); x.stroke();
        x.globalAlpha = 1;
      }
    }
    x.lineJoin = 'round';
    x.strokeStyle = snow ? 'rgba(40,52,84,0.2)' : 'rgba(18,12,6,0.24)';
    x.lineWidth = 1;
    for (let h = 0; h < ROW.length; h++) { if (this.ground[h] === HG.Rock || this.ground[h] === HG.Wall) continue; this.hexPath(sx(hexX(h)), sy(hexY(h)), 0.96); x.stroke(); }
    for (const t of this.land) {
      const q = t.sprite(), px = sx(t.x), py = sy(t.y);
      this.cast(q, px, py, t.flip, t.scale);
      if (t.flat) this.put(q, px, py, t.flip, t.scale);
    }
    this.x = keep;
    [this.ox, this.oy] = was;
  }
  private ground0 = document.createElement('canvas');
  private floorKey = '';
  private fresh = 0;
  private settled = false;
  /** What stands on the field and does not move, from the back of it to the front: `flat` is part of the floor. */
  private land: Still[] = [];

  private draw(now: number): void {
    const x = this.x, d = this.dpr, z = this.z, W = this.view.w, H = this.view.h, c = this.clock, snow = this.biome === 1, look = this.biome === 1 ? 1 : this.biome === 2 ? 2 : 0;
    this.toys.begin(z);
    const ox = this.ox, oy = this.oy;
    this.ox += this.fx.quake * Math.sin(now / 17) * z;
    this.oy += this.fx.quake * Math.cos(now / 13) * z * 0.7;
    this.fx.quake *= 0.9;
    const sx = this.sx, sy = this.sy;
    x.setTransform(d, 0, 0, d, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#171a12';
    x.fillRect(0, 0, W, H);
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    // What lies still under everything is one picture, painted again only when it changes (`floor`).
    this.floor(ox, oy);
    x.drawImage(this.ground0, Math.round((this.ox - ox) * d) / d - BLEED, Math.round((this.oy - oy) * d) / d - BLEED, W + 2 * BLEED, H + 2 * BLEED);
    // (And the light on the water of a bog, which never does.)
    for (let h = 0; h < ROW.length; h++) {
      if (this.ground[h] !== HG.Marsh) continue;
      const px = sx(hexX(h)), py = sy(hexY(h));
      x.strokeStyle = this.water()[2]!; x.lineWidth = 1.6; x.globalAlpha = 0.75;
      for (let i = 0; i < 3; i++) { const u = STILL ? 0.5 : (Math.sin(now / 900 + h * 1.7 + i * 2.1) + 1) / 2, ax = px + (hashAt(h, i, 3) - 0.5) * 0.5 * z, ay = py + (i - 1) * 0.2 * z, l = (0.1 + u * 0.1) * z; x.beginPath(); x.moveTo(ax - l, ay); x.quadraticCurveTo(ax, ay - 0.045 * z, ax + l, ay); x.stroke(); }
      x.globalAlpha = 1;
    }
    this.fx.under(x, c, sx, sy, z);
    const o = this.over, choosing = this.now >= 0;
    x.lineJoin = 'round';
    const lay = (list: readonly number[], fill: string, edge: string, w = 1.5, k = 0.93) => { x.lineWidth = w; for (const h of list) { this.hexPath(sx(hexX(h)), sy(hexY(h)), k); x.fillStyle = fill; x.fill(); x.strokeStyle = edge; x.stroke(); } };
    const beat = 0.5 + 0.5 * Math.sin(now / 260);
    if (choosing) {
      lay(o.reach, snow ? 'rgba(60,90,160,0.2)' : 'rgba(255,240,190,0.17)', snow ? 'rgba(50,80,150,0.55)' : 'rgba(255,240,190,0.5)');
      lay(o.threat, 'rgba(230,60,40,0.16)', 'rgba(255,120,90,0.45)');
      lay(o.path, 'rgba(255,214,110,0.42)', 'rgba(255,240,190,0.95)', 2);
      lay(o.marks, `rgba(120,190,255,${0.16 + beat * 0.14})`, 'rgba(190,225,255,0.9)', 2);
      lay(o.area, `rgba(255,120,50,${0.3 + beat * 0.14})`, 'rgba(255,190,110,0.95)', 2);
      lay(o.foes, `rgba(226,52,36,${0.26 + beat * 0.16})`, 'rgba(255,140,110,0.95)', 2);
    }
    // Where a shell will come down.
    for (const h of this.shells) {
      const px = sx(hexX(h)), py = sy(hexY(h));
      lay([h], 'rgba(200,30,20,0.28)', 'rgba(255,90,60,0.9)', 2);
      x.strokeStyle = `rgba(255,220,180,${0.55 + beat * 0.45})`; x.lineWidth = 2.5;
      x.beginPath(); x.ellipse(px, py, 0.26 * z, 0.21 * z, 0, 0, 6.3); x.moveTo(px - 0.4 * z, py); x.lineTo(px + 0.4 * z, py); x.moveTo(px, py - 0.33 * z); x.lineTo(px, py + 0.33 * z); x.stroke();
    }
    const act = this.figs.get(this.now);
    if (act) {
      const px = sx(act.x), py = sy(act.y);
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = 0.45 + beat * 0.3;
      x.drawImage(halo('255,205,90'), px - 0.75 * z, py - 0.45 * z, 1.5 * z, 1.1 * z);
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over';
      x.strokeStyle = '#ffe08a'; x.lineWidth = 2.6; this.hexPath(px, py, 0.95); x.stroke();
    }
    const pk = this.figs.get(o.picked);
    if (pk && pk !== act) { x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 2; this.hexPath(sx(pk.x), sy(pk.y), 0.95); x.stroke(); }

    this.standing(now);

    this.sky.shade(x, sx(0), sy(0), z, W, H, d, now, 0.4);
    x.setTransform(d, 0, 0, d, 0, 0);
    this.fx.over(x, c, sx, sy, z, W, H);
    for (const f of this.figs.values()) if (!f.fell) this.badge(f);
    if (act) {
      // Whose turn it is: a gilt point over its head, and its hex again over whatever stands before it.
      const px = sx(act.x), py = sy(act.y) - (Math.min(1.75, fieldTall(act.kind)) + 0.02 + beat * 0.07) * z, s = 0.17 * z;
      x.globalAlpha = 0.75; x.strokeStyle = '#ffe08a'; x.lineWidth = 2; this.hexPath(sx(act.x), sy(act.y), 0.95); x.stroke(); x.globalAlpha = 1;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px - s, py - s * 1.05); x.lineTo(px, py - s * 0.62); x.lineTo(px + s, py - s * 1.05); x.closePath();
      x.strokeStyle = 'rgba(30,12,4,0.9)'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#ffd45e'; x.fill();
    }
    if (choosing && o.aim) this.arrow(o.aim.from, o.aim.at, o.aim.shot);
    if (choosing) for (const s of o.says) {
      const f = this.figs.get(s.id);
      if (!f) continue;
      const px = sx(f.x), py = sy(f.y) - Math.min(1.5, fieldTall(f.kind) * 0.9) * z, size = Math.max(12, z * 0.3);
      x.font = `800 ${Math.round(size)}px 'Alegreya Sans', sans-serif`;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      const w = x.measureText(s.text).width + size * 0.9;
      x.fillStyle = 'rgba(16,8,6,0.88)'; x.beginPath(); x.roundRect(px - w / 2, py - size * 0.72, w, size * 1.44, size * 0.4); x.fill();
      x.strokeStyle = s.bad ? '#ff8a6a' : '#ffd977'; x.lineWidth = 1.4; x.stroke();
      x.fillStyle = s.bad ? '#ffb7a2' : '#fff2cf'; x.fillText(s.text, px, py + 0.5);
    }
    this.fx.words(x, c, sx, sy, z, d);
    this.ox = ox;
    this.oy = oy;
  }

  /** What stands on the field and never moves, from the back of it to the front. */
  private lie(): Still[] {
    const z = this.z, look = this.biome === 1 ? 1 : this.biome === 2 ? 2 : 0, snow = look === 1;
    const things: Still[] = [];
    const stand = (y: number, sprite: () => Sprite, x: number, flip = 1, scale = 1, flat = false) => things.push({ y, x, sprite, flip, scale, flat });
    for (const p of this.props) {
      const px = this.sx(p.x), py = this.sy(p.y);
      if (px < -3 * z || px > this.view.w + 3 * z || py < -z || py > this.view.h + 4 * z) continue;
      // (Whatever stands beside a hero may stand before it; the rest is behind everybody.)
      stand(p.y, () => this.toys.get(p.key, z, p.half, p.paint, INK, p.light), p.x, p.flip, p.scale, p.y < MY - 0.4 || p.x < MX - 2.4 || p.x > MX + 15.4);
    }
    const holds = this.wallsOf, town = holds >= 0 ? this.who[holds]! : null, level = this.level;
    if (town) stand(MY - 0.35, () => this.thing(`cap${town.owner}${town.people}`, 2.3, 'cut', (p) => paintTown(p, bannerOf(town.owner), 0, town.people === 'dino' ? 1 : town.people === 'green' ? 2 : 0, 2)), holds === 1 ? MX + 12.2 : MX + 0.8, 1, 1.25, true);
    for (let h = 0; h < ROW.length; h++) {
      const g = this.ground[h]!, hx = hexX(h), hy = hexY(h), v = h % 4;
      if (g === HG.Rock) { stand(hy + 0.12, () => this.thing(`rock${v}${look}`, 1.2, 'top', (p) => paintRock(p, (v * 3) % 4 === 2 ? 0 : (v * 3) % 4, look)), hx, h % 2 ? 1 : -1, 1.95); } else if (g === HG.Woods) {
        // Two trees at the back of the hex and scrub at the front of it, so that whoever stands in the wood is seen.
        stand(hy + 0.34, () => this.thing(`scrub${look}`, 0.7, 'top', (p) => paintBrush(p, 0, look)), hx + (h % 2 ? 0.24 : -0.22), 1, 0.7);
        for (const [dx, dy, i, k] of [[-0.24, -0.3, 0, 0.66], [0.24, -0.25, 1, 0.58]] as const) {
          const w = (h + i) % 4;
          if (snow) stand(hy + dy, () => this.toys.get(`fir${w}s`, z, 1.7, (p) => paintFir(p, w, true), INK, 'top'), hx + dx, 1, k);
          else stand(hy + dy, () => this.toys.get(`tree${w}${look === 2 ? 'a' : ''}`, z, 1.5, (p) => paintTree(p, w, look === 2), INK, 'top'), hx + dx, i % 2 ? 1 : -1, k * 0.92);
        }
      } else if (g === HG.Rise) stand(hy - 0.3, () => this.thing(`rise${v}${look}`, 0.8, 'top', (p) => { p.x.translate(0, 0.3); paintRise(p, look, v); }), hx, 1, 1, true);
      else if (g === HG.Wall || g === HG.Gate) {
        // (How worn it is is read as it is drawn: a blow does not lay the whole field again.)
        const worn = () => Math.min(2, Math.max(0, level + 1 - this.wall[h]!));
        if (g === HG.Wall) stand(hy + 0.16, () => { const w = worn(); return this.thing(`wall${level}${w}${v}`, 1.5, 'cut', (p) => paintWallPiece(p, level, w, v)); }, hx);
        else stand(hy + 0.16, () => { const w = worn(); return this.thing(`gate${level}${w}${town?.owner}`, 1.6, 'cut', (p) => paintGate(p, level, w, bannerOf(town?.owner ?? -1))); }, hx);
      } else if (this.was[h]! > 0) stand(hy - 0.32, () => this.thing(`rubble${level}${v}`, 0.8, 'cut', (p) => { p.x.translate(0, 0.32); paintRubble(p, level, v); }), hx, 1, 1, true);
      if (this.thorns[h]! > 0) stand(hy + 0.2, () => this.thing(`thorn${v}`, 1.1, 'top', (p) => paintThorns(p, v)), hx);
    }
    for (const h of this.towers) stand(hexY(h) + 0.1, () => this.thing(`tower${town?.owner}`, 2.5, 'cut', (p) => paintTower(p, bannerOf(town?.owner ?? -1))), hexX(h) + (holds === 1 ? 0.42 : -0.42), 1, 0.92);
    return things.sort((a, b) => a.y - b.y);
  }

  /** Everything that stands on the field, from the back of it to the front. (Its shadow is on the floor already, if it never moves.) */
  private standing(now: number): void {
    const x = this.x, z = this.z, c = this.clock, sx = this.sx, sy = this.sy;
    const things: { y: number; draw: () => void }[] = [];
    for (const t of this.land) if (!t.flat) things.push({ y: t.y, draw: () => this.put(t.sprite(), sx(t.x), sy(t.y), t.flip, t.scale) });
    // Each side's hero, at the edge of the field.
    const st: Stage = { x, toys: this.toys, z, now, fired: new Map(), pen: this.pen };
    for (const side of [0, 1]) {
      const w = this.who[side]!;
      if (!w.hero) continue;
      const hx = side === 0 ? MX - 0.98 : MX + 13.98, hy = MY + 1.35, team = bannerOf(w.owner), up = this.casting?.side === side ? kick(c - this.casting.at, 620) : 0, dir = side === 0 ? 1 : -1;
      things.push({ y: hy, draw: () => {
        const px = sx(hx), py = sy(hy), s = this.thing(`hero${w.hero!.cls}o${w.owner}`, HERO_HALF, 'top', (p) => paintHero(p, w.hero!.cls, team, 0));
        pole(st, px - dir * 0.52 * z, py - 0.1 * z, 1.8);
        flag(st, px - dir * 0.52 * z, py - 1.9 * z, team, 1.05, side);
        x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.cast(s, px, py, dir, 1.16);
        this.put(s, px, py - up * 0.12 * z, dir, 1.16, -dir * up * 0.12);
        if (up > 0) this.fx.glow(px, py - 1.2 * z, 1.1, '255,230,170', up);
      } });
    }
    for (const f of this.figs.values()) things.push({ y: f.y + 0.02, draw: () => this.stack(f, now) });
    things.sort((a, b) => a.y - b.y);
    for (const t of things) t.draw();
    // Figures that have lain a while are gone.
    for (const f of [...this.figs.values()]) if (f.fell && c - f.fell > 1500) this.figs.delete(f.id);
  }

  /** One stack: its figure, its shadow, the colour of its side underfoot. */
  private stack(f: Fig, now: number): void {
    const x = this.x, z = this.z, c = this.clock, own = this.who[f.side]!.owner, fly = !!hexDef(f.kind).fly, d = hexDef(f.kind);
    const pose = fly ? 1 + (Math.floor(now / 170 + f.id) % 2) : f.walking ? 1 + (Math.floor(f.walk * 3.2) % 2) : 0;
    const s = this.figure(f.kind, f.side, pose), px = this.sx(f.x), py = this.sy(f.y) + 0.2 * z;
    if (f.fell) {
      const k = Math.min(1, (c - f.fell) / 260), fade = Math.max(0, 1 - (c - f.fell - 500) / 900);
      x.globalAlpha = Math.min(1, fade) * 0.85;
      this.put(s, px, py, f.face, fieldScale(f.kind), (-Math.PI / 2) * (1 - (1 - k) ** 2) * f.face);
      x.globalAlpha = 1;
      return;
    }
    const hit = kick(c - f.struck, d.shoots ? 260 : 320), hurt = Math.sin(Math.PI * Math.max(0, Math.min(1, (c - f.hurt) / 280)));
    const near = Math.hypot(f.to[0] - f.x, f.to[1] - f.y) || 1, reach = d.shoots && near > 1.3 ? -0.08 : 0.42;
    const lx = ((f.to[0] - f.x) / near) * hit * reach - f.face * hurt * 0.07, ly = ((f.to[1] - f.y) / near) * hit * reach * 0.8;
    const lift = (fly ? 0.14 + Math.sin(now / 320 + f.id) * 0.05 - fieldGap(f.kind) * 0.8 : 0) + f.lift, bob = f.walking && !fly ? Math.abs(Math.sin(f.walk * Math.PI * 3.2)) * 0.05 : 0;
    const big = fieldScale(f.kind) * (f.walking || STILL ? 1 : 1 + Math.sin(now / 520 + f.id * 1.7) * 0.008) * Math.min(1, 0.3 + (c - f.born) / 260), r = 0.52 * z;
    x.globalAlpha = 0.6;
    x.drawImage(puff('12,12,18'), px - r, py - r * 0.42, r * 2, r * 0.9);
    if (own >= 0) { x.globalAlpha = 0.5; x.drawImage(halo(own === 0 ? '60,130,255' : '255,70,50'), px - r, py - r * 0.4, r * 2, r * 0.84); }
    x.globalAlpha = 1;
    this.cast(s, px + lx * z, py, f.face, big, fly ? 0.24 : 0.34);
    this.put(s, px + lx * z, py + ly * z - (lift + bob) * z, f.face, big, f.face * hit * (d.shoots ? -0.07 : 0.2));
    if (hurt > 0) {
      const dd = this.dpr;
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = hurt * 0.32;
      x.setTransform(dd * f.face * big, 0, 0, dd * big, (px + lx * z) * dd, (py + ly * z - (lift + bob) * z) * dd);
      this.toys.put(x, s, z);
      x.setTransform(dd, 0, 0, dd, 0, 0);
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over';
    }
  }

  /** The number at a stack's feet. */
  private badge(f: Fig): void {
    if (f.n <= 0) return;
    const x = this.x, z = this.z, own = this.who[f.side]!.owner, team = bannerOf(own), n = String(f.n), size = Math.max(11, z * 0.27);
    x.font = `800 ${Math.round(size)}px 'Alegreya Sans', sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const w = Math.max(size * 1.5, x.measureText(n).width + size * 0.7), h = size * 1.18, px = this.sx(f.x), py = this.sy(f.y) + 0.38 * z;
    x.fillStyle = 'rgba(10,7,6,0.6)';
    x.beginPath(); x.roundRect(px - w / 2 - 1.5, py - h / 2 - 0.5, w + 3, h + 3, h * 0.36); x.fill();
    x.fillStyle = own < 0 ? '#4b4a4e' : team.dark;
    x.beginPath(); x.roundRect(px - w / 2, py - h / 2, w, h, h * 0.32); x.fill();
    x.strokeStyle = f.id === this.now ? '#ffe9a8' : '#d9b058';
    x.lineWidth = 1.2;
    x.stroke();
    x.fillStyle = '#fff6dc';
    x.fillText(n, px, py + size * 0.06);
  }

  /** The arrow of a blow about to be struck, or the line of a shot. */
  private arrow(from: number, at: number, shot: boolean): void {
    const x = this.x, z = this.z, [ax, ay] = this.at(from), [bx, by] = this.at(at), a = Math.atan2(by - ay, bx - ax), L = Math.hypot(bx - ax, by - ay);
    x.save();
    x.translate(ax, ay);
    x.rotate(a);
    if (shot) {
      x.setLineDash([z * 0.14, z * 0.12]);
      for (const [w, c] of [[5, 'rgba(20,8,4,0.7)'], [2.4, '#ffd977']] as const) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(z * 0.35, 0); x.lineTo(L - z * 0.4, 0); x.stroke(); }
      x.setLineDash([]);
    }
    const tip = shot ? L - z * 0.28 : L * 0.72, s = z * (shot ? 0.2 : 0.3);
    x.beginPath(); x.moveTo(tip, 0); x.lineTo(tip - s, -s * 0.72); x.lineTo(tip - s * 0.7, 0); x.lineTo(tip - s, s * 0.72); x.closePath();
    x.fillStyle = '#ffd45e'; x.strokeStyle = 'rgba(30,10,4,0.9)'; x.lineWidth = 3; x.stroke(); x.fill();
    x.restore();
  }

  // --- the town being stormed, if one is
  private wallsOf = -1;
  private level = 0;
  private towers: number[] = [];
  /** What each hex took to break down when the battle began: where there was a wall, there is rubble after. */
  private was: number[] = [];
  siege(b: Battle): void {
    this.wallsOf = b.walls > 0 ? b.holds : -1;
    this.level = b.walls;
    this.towers = towersOf(b);
    this.was = b.ground.map((_, h) => (this.wallsOf >= 0 && ((this.wallsOf === 1 ? X2[h]! : 24 - X2[h]!) === 16 + (ROW[h]! & 1)) ? 1 : 0));
  }

  start(): void {
    const frame = (t: number) => {
      const dt = Math.min(60, t - (this.last || t));
      this.last = t;
      this.step(dt);
      // Nothing happening and nobody touching: twenty frames a second are plenty for a field that waits.
      if (this.busy || this.fx.live || t - this.touched < 900 || t - this.drawnAt >= 46 || this.sheet.wanting) { this.drawnAt = t; this.draw(t); }
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }
  stop(): void {
    this.sheet.stop();
    cancelAnimationFrame(this.raf);
  }
}
void def;
