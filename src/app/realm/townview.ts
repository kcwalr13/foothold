// A town to look at: a valley as wide as two screens, a rise in the middle of it, and every place the town has
// built standing where it stands in every town of its people. What is new goes up as you watch. The land and what
// is built on it are painted once each time they change; flags, smoke, lights, the creatures waiting in their
// yards and people about their business are drawn fresh over them. Looks only: nothing here asks the rules anything.
import { K, plainOf } from '../../kinds';
import { TB } from '../../realm/data';
import { sfx } from '../sound';
import { Pen, ToyBox, brush, fire, home, puff, smoke, type Sprite, type Stage } from '../toys';
import { HERO_HALF, INK, bannerOf, creatureFrame, paintCreature, paintHero } from './art';
import { person, tone, type Person } from './folk';
import { flag, halo } from './marks';
import { hashAt, seeded } from './noise';
import { paintFir, paintPeak, paintTree } from './scenery';
import { STILL } from './sky';
import { noMarks, paintPlace, paintRampart, reachOf, type Marks } from './townscape';

type Ctx = CanvasRenderingContext2D;

/** What the scene is told of a town: all it needs to draw it. */
export interface TownLook {
  id: number;
  look: number;
  owner: number;
  biome: number;
  built: readonly number[];
  /** Who waits to be recruited, by the place that houses them: the kind, and how many. */
  waits: Readonly<Record<number, readonly [number, number]>>;
  /** Heroes in town: their ids, and what they ride as. */
  heroes: readonly { id: number; cls: number }[];
}

/** How wide the valley is, in heights of the screen. */
const WIDE = 3.24;
/** Where each place stands (heights of the screen from the left and the top, to the middle of its foot), and how big a tile is there. A pair shares a plot. */
const PLOT: Readonly<Record<number, readonly [number, number, number]>> = {
  [TB.store]: [0.52, 0.535, 0.115], [TB.chapel]: [1.04, 0.525, 0.12], [TB.hall]: [1.6, 0.555, 0.142], [TB.tower]: [2.15, 0.53, 0.118], [TB.academy]: [2.47, 0.52, 0.108], [TB.lair]: [2.82, 0.52, 0.17],
  [TB.walls]: [1.6, 0.59, 0.13],
  [TB.muster]: [0.3, 0.71, 0.14], [TB.smithy]: [0.84, 0.7, 0.142], [TB.tavern]: [1.24, 0.705, 0.142], [TB.market]: [1.99, 0.7, 0.142], [TB.stable]: [2.46, 0.705, 0.14], [TB.order]: [2.96, 0.72, 0.138],
  [TB.barracks]: [0.6, 0.885, 0.168], [TB.range]: [1.14, 0.88, 0.165], [TB.pikeyard]: [2.12, 0.88, 0.165], [TB.workshop]: [2.7, 0.89, 0.168],
};
const PLOT_OF = (b: number): readonly [number, number, number] => PLOT[b] ?? PLOT[b === TB.drill ? TB.chapel : b === TB.mint ? TB.muster : TB.order]!;
/** What is drawn first: the back of the town, and what stands in front of the people walking its high street. */
const isFront = (b: number): boolean => PLOT_OF(b)[1] > 0.8;
/** How long a place takes to go up, in milliseconds. */
const RISE = 1250;

/** The colours of a country's ground: far hills, the town's rise at its top and foot, blades of grass, trodden earth. */
const LAND = [
  { sky: ['#4f86c6', '#8fbce0', '#d8e6e4', '#ffe9bd'], far: '#8fa9b8', hill: ['#8fb05a', '#5f8a3c'], rise: ['#8db552', '#4a7430'], grass: ['#6f9c3f', '#a6cc62', '#4c7a34'], earth: ['#b7935e', '#8f6c42'], dark: '#1f3318' },
  { sky: ['#4a6c98', '#8ba6c4', '#cfd9e6', '#f6e6d2'], far: '#98a8bf', hill: ['#c9d6e2', '#9db0c4'], rise: ['#f1f5fa', '#a9bccf'], grass: ['#c2d0de', '#ffffff', '#93a8bd'], earth: ['#a99c8e', '#7f7468'], dark: '#2a3850' },
  { sky: ['#6f87ae', '#c2b59a', '#efcf94', '#ffe3a6'], far: '#b89c86', hill: ['#c9a55a', '#a07c40'], rise: ['#d9b765', '#94703a'], grass: ['#b8954c', '#ecd08a', '#8a6a34'], earth: ['#a3764a', '#7d5733'], dark: '#3f2a14' },
] as const;

/** The light each people lives in: the sky from the top down, the sun's colour, and what the air does to the ground. */
const AIR = [
  { sky: null, sun: '255,226,160', tint: null },
  { sky: ['#3f7f8e', '#8fc0a4', '#e6dc9c', '#ffd98a'], sun: '255,214,110', tint: ['rgba(24,74,40,0.34)', 'rgba(16,54,34,0.4)'] },
  { sky: ['#3f4a78', '#8a7fa6', '#e3a996', '#ffd3a0'], sun: '255,176,120', tint: ['rgba(96,100,120,0.42)', 'rgba(52,54,74,0.46)'] },
] as const;

/** Pictures of places, kept from one visit to the next: painting them is the slow part. */
const box = new ToyBox();
box.eager = true;
const MARKS = new Map<string, Marks>();

interface Riser { b: number; lvl: number; from: number; t0: number }
interface Walker { x: number; y: number; to: number; look: number; v: number; at: number }

const FOLK: readonly (readonly Partial<Person>[])[] = [
  [{ tunic: '#a8743c', tunicD: '#7a5028', hat: 'hair', hatC: '#5a3a20', weapon: 'none' }, { tunic: '#7a8f4a', tunicD: '#566634', hat: 'hood', hatC: '#6a4a2c', weapon: 'none' }, { tunic: '#b05a4a', tunicD: '#7c3c30', hat: 'hair', hatC: '#c9a35c', weapon: 'none', robe: true }],
  [{ tunic: '#6f9a52', tunicD: '#4d6e38', skin: '#7fae5a', lizard: '#c9653a', weapon: 'none' }, { tunic: '#a8743c', tunicD: '#7a5028', skin: '#5f9a8a', lizard: '#e0a02e', weapon: 'spear' }, { tunic: '#8a5aa8', tunicD: '#5f3c78', skin: '#8a9a4a', lizard: '#4a8fae', weapon: 'staff', robe: true }],
  [{ tunic: '#8a5a34', tunicD: '#5f3c22', bulk: 1.34, s: 0.86, beard: '#c96a2c', hat: 'kettle', weapon: 'none' }, { tunic: '#4d5a68', tunicD: '#343e48', bulk: 1.34, s: 0.86, beard: '#8a8478', goggles: true, hat: 'hair', hatC: '#6b4a2c', weapon: 'none' }, { tunic: '#a03a2c', tunicD: '#6e2418', bulk: 1.34, s: 0.86, beard: '#4a3020', hat: 'hair', hatC: '#4a3020', weapon: 'axe' }],
];

/** A fair-weather cloud: a flat foot, heaped heads, lit from the left, its underside in shade. */
function cloud(x: Ctx, cx: number, cy: number, R: number, seed: number, a: number): void {
  const r = seeded(seed), heads: [number, number, number][] = [];
  for (let i = 0; i < 9; i++) { const u = (i / 8) * 2 - 1, q = R * (0.5 + 0.75 * (1 - u * u)) * (0.8 + r() * 0.5); heads.push([cx + u * R * 2.5, cy - q * 0.42 - r() * R * 0.18, q]); }
  x.globalAlpha = a * 0.75; for (const [px, py, q] of heads) x.drawImage(puff('150,168,200'), px - q * 0.92, py - q * 0.46, q * 2, q * 1.5);
  x.globalAlpha = a; for (const [px, py, q] of heads) x.drawImage(puff('255,252,246'), px - q * 1.06, py - q, q * 2, q * 1.72);
  x.globalAlpha = a * 0.8; for (const [px, py, q] of heads) x.drawImage(puff('255,255,255'), px - q * 0.8, py - q * 0.92, q * 1.1, q * 0.9);
  x.globalAlpha = 1;
}

const ease = (k: number): number => 1 - (1 - k) ** 3;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

export class TownView {
  private readonly x: Ctx;
  private w = 0;
  private h = 0;
  private d = 1;
  /** The left edge of what shows, in CSS pixels along the valley, where it is going, and what a flick left it. */
  private pan = -1;
  private aim: number | null = null;
  private flick = 0;
  /** How much of either side of the screen a panel has taken. */
  private left = 0;
  private right = 82;
  private raf = 0;
  private last = 0;
  private land: HTMLCanvasElement | null = null;
  private sky: HTMLCanvasElement | null = null;
  private landOf = '';
  private readonly back = document.createElement('canvas');
  private readonly front = document.createElement('canvas');
  private readonly near = document.createElement('canvas');
  private stale = true;
  private t: TownLook | null = null;
  private rises: Riser[] = [];
  private queue: string[] = [];
  private readonly walkers: Walker[] = [];
  private readonly stage: Stage;
  private born = 0;
  /** Told whenever the valley has moved under the screen, to carry the buttons that lie over it along. */
  onPan: (x: number) => void = () => {};

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.x = canvas.getContext('2d')!;
    this.stage = { x: this.x, toys: box, z: 1, now: 0, fired: new Map(), pen: new Pen(this.x) };
  }

  get height(): number { return this.h; }
  get width(): number { return Math.max(WIDE * this.h, this.w); }

  /** Where a place's plot lies along the valley and how much room it takes, in CSS pixels: the button over it. */
  spot(b: number): { x: number; y: number; w: number; h: number } {
    const [px, py, u] = PLOT_OF(b), h = this.h, off = (this.width - WIDE * h) / 2;
    const tall = b === TB.hall ? 2.1 : b === TB.tower ? 2.1 : b === TB.academy ? 1.7 : b === TB.lair ? 1.3 : 1.05, across = b === TB.hall ? 1.9 : b === TB.tower ? 1.1 : b === TB.lair ? 2.2 : 2.3;
    if (b === TB.walls) { const tall0 = Math.max(48, 0.13 * h); return { x: off + 1.76 * h, y: py * h - tall0, w: 0.24 * h, h: tall0 }; }
    return { x: off + px * h - (across * u * h) / 2, y: (py - tall * u) * h, w: across * u * h, h: tall * u * h + 0.02 * h };
  }

  resize(): void {
    const r = this.canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    if (r.width < 2 || r.height < 2) return;
    this.w = r.width; this.h = r.height; this.d = d;
    this.canvas.width = Math.round(r.width * d); this.canvas.height = Math.round(r.height * d);
    box.dpr = d;
    this.landOf = '';
    this.stale = true;
    if (this.pan < 0) this.pan = this.middle(1.6);
    this.onPan(this.pan);
  }

  /** The pan that puts a point of the valley in the middle of what no panel covers. */
  private middle(px: number): number {
    const off = (this.width - WIDE * this.h) / 2, free = this.w - this.left - this.right;
    return this.clamped(off + px * this.h - this.left - free / 2);
  }
  private clamped(v: number): number { return clamp(v, -this.left, Math.max(-this.left, this.width - this.w + this.right)); }

  /** Which town, and what of it stands. Whatever is new since the last look goes up as you watch. */
  set(t: TownLook): void {
    const was = this.t;
    this.t = t;
    if (!was || was.id !== t.id) {
      this.rises = [];
      this.pan = this.h ? this.middle(1.6) : -1;
      this.aim = null;
      this.walkers.length = 0;
      this.born = performance.now();
      this.landOf = '';
    } else {
      t.built.forEach((lvl, b) => { const from = was.built[b] ?? 0; if (lvl > from) this.raise(b, from, lvl); });
    }
    this.stale = true;
  }

  private raise(b: number, from: number, lvl: number): void {
    this.rises.push({ b, lvl, from, t0: performance.now() });
    sfx.play('crash', 0.35, 0, 0.7);
    this.show(b);
  }

  /** Turns to a place. */
  show(b: number): void { this.aim = this.middle(PLOT_OF(b)[0]); if (STILL) { this.pan = this.aim; this.aim = null; } this.flick = 0; }

  /** Panels have come or gone at the sides: what was in the middle of the free part stays in it. */
  inset(left: number, right: number): void {
    if (left === this.left && right === this.right) return;
    const free = this.w - this.left - this.right, mid = (this.aim ?? this.pan) + this.left + free / 2;
    this.left = left; this.right = right;
    this.aim = this.clamped(mid - left - (this.w - left - right) / 2);
    this.flick = 0;
  }

  drag(dx: number): void { this.aim = null; this.pan = this.clamped(this.pan - dx); this.flick = -dx; this.onPan(this.pan); }
  release(): void { if (Math.abs(this.flick) < 2) this.flick = 0; }

  start(): void {
    const frame = (now: number) => {
      this.raf = requestAnimationFrame(frame);
      const moving = this.aim !== null || Math.abs(this.flick) > 0.3 || this.rises.length > 0 || this.queue.length > 0 || this.stale;
      if (!moving && now - this.last < (STILL ? 400 : 32)) return;
      const dt = Math.min(60, now - this.last);
      this.last = now;
      this.draw(now, dt);
    };
    this.raf = requestAnimationFrame(frame);
  }
  stop(): void { cancelAnimationFrame(this.raf); this.back.width = this.front.width = this.near.width = 0; if (this.land) this.land.width = 0; if (this.sky) this.sky.width = 0; }

  // -------------------------------------------------------------- pictures

  private key(b: number, lvl: number): string { const t = this.t!; return `t:${t.look}:${b}:${lvl}:${t.owner}`; }

  private place(b: number, lvl: number): { s: Sprite; m: Marks; z: number } {
    const t = this.t!, key = this.key(b, lvl), z = PLOT_OF(b)[2] * this.h, team = bannerOf(t.owner);
    box.begin(0.142 * this.h);
    let m = MARKS.get(key);
    const paint = (p: Pen, into: Marks) => (b === TB.walls ? paintRampart(p, into, t.look, lvl, 4.3, team) : paintPlace(p, into, t.look, b, lvl, team));
    const s = box.get(key, z, b === TB.walls ? 4.5 : reachOf(b), (p) => paint(p, noMarks()), INK, 'cut');
    if (!m) { m = noMarks(); const c = document.createElement('canvas'); c.width = c.height = 1; paint(new Pen(c.getContext('2d')!), m); MARKS.set(key, m); }
    return { s, m, z };
  }

  /** The valley the town stands in: sky, ranges, fields, the rise, and the ways between the plots. */
  private paintLand(): HTMLCanvasElement {
    const t = this.t!, h = this.h, d = this.d, W = this.width, off = (W - WIDE * h) / 2, L = LAND[t.biome] ?? LAND[0]!, A = AIR[t.look] ?? AIR[0]!, S = A.sky ?? L.sky, c = document.createElement('canvas'), r = seeded(100 + t.id * 7 + t.look);
    c.width = Math.round(W * d); c.height = Math.round(h * d);
    const x = c.getContext('2d')!;
    x.setTransform(d, 0, 0, d, 0, 0);
    const grad = (y0: number, y1: number, stops: readonly (readonly [number, string])[]) => { const g = x.createLinearGradient(0, y0, 0, y1); for (const [k, v] of stops) g.addColorStop(k, v); return g; };
    const pic = (half: number, u: number, paint: (p: Pen) => void, how: 'top' | 'bare' | 'cut') => box.picture(Math.round(half * 2 * u * d), half, paint, INK, how, 1);
    const put = (to: Ctx, img: HTMLCanvasElement, px: number, py: number, flip = 1) => { const w = img.width / d; to.save(); to.translate(px, py); to.scale(flip, 1); to.drawImage(img, -w / 2, -w / 2, w, w); to.restore(); };
    // Sky: a morning, the light coming from the left.
    x.fillStyle = grad(0, h * 0.52, [[0, S[0]!], [0.42, S[1]!], [0.8, S[2]!], [1, S[3]!]]); x.fillRect(0, 0, W, h);
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.6; x.drawImage(halo(A.sun), off + h * 0.1, -h * 0.12, h * 1.3, h * 1.1); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 9; i++) cloud(x, (W * (i + r() * 0.9)) / 9, h * (0.12 + r() * 0.2), h * (0.05 + r() * 0.06), Math.floor(r() * 1e4), 0.9);
    // (The sky is a sheet of its own: clouds go by between it and the land.)
    if (this.sky) this.sky.width = 0;
    this.sky = document.createElement('canvas'); this.sky.width = c.width; this.sky.height = Math.round(h * 0.6 * d); this.sky.getContext('2d')!.drawImage(c, 0, 0);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.restore();
    // Ranges: a pale one far off, a nearer one before it. The Dwarves live under the nearest mountain of all.
    const sheet = document.createElement('canvas'); sheet.width = c.width; sheet.height = Math.round(h * 0.75 * d);
    const l = sheet.getContext('2d')!; l.setTransform(d, 0, 0, d, 0, 0);
    const wash = (rgb: string, k: number) => { l.save(); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-atop'; l.globalAlpha = k; l.fillStyle = rgb; l.fillRect(0, 0, sheet.width, sheet.height); l.restore(); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(sheet, 0, 0); x.restore(); l.clearRect(0, 0, W, h); };
    const rock = t.biome === 2 ? 2 : t.biome === 1 || t.look === 2 ? 1 : 0;
    const range = (n: number, base: number, size: number) => { for (let i = 0; i < n; i++) { const u = h * size * (0.7 + r() * 0.7); put(l, pic(2.95, u, (p) => paintPeak(p, i % 4, rock), 'bare'), (W * (i + 0.1 + r() * 0.8)) / n, base * h + r() * h * 0.02, r() < 0.5 ? -1 : 1); } };
    range(11, 0.47, 0.1); wash(L.far, 0.72);
    if (t.look === 1) {
      // The Saurians' country is a wood as far as the eye goes, with mist lying in it.
      for (let i = 0; i < 80; i++) { const u = h * (0.05 + r() * 0.035); put(l, pic(1.5, u, (p) => paintTree(p, i % 4, false), 'top'), r() * W, h * (0.44 + r() * 0.05)); if (i === 45) wash('#7fa38c', 0.62); }
      wash('#4f7a5c', 0.42);
      x.globalAlpha = 0.5; for (let i = 0; i < 16; i++) { const R = h * (0.16 + r() * 0.2); x.drawImage(puff('228,240,220'), r() * W - R * 2, h * (0.4 + r() * 0.08) - R * 0.2, R * 4, R * 0.5); } x.globalAlpha = 1;
    } else {
      range(t.look === 2 ? 7 : 6, 0.5, t.look === 2 ? 0.16 : 0.115); wash(L.far, t.look === 2 ? 0.3 : 0.46);
      if (t.look === 2) { for (const [px, py, s, f] of [[0.62, 0.55, 0.2, 1], [2.7, 0.55, 0.21, -1], [1.62, 0.52, 0.255, 1]] as const) put(l, pic(2.95, h * s, (p) => paintPeak(p, f > 0 ? 1 : 2, rock), 'bare'), off + px * h, py * h, f); wash('#5a6478', 0.12); }
    }
    // Fields and woods on the far slopes.
    const slope = (base: number, amp: number, seed: number, top: string, bot: string, deep: number) => {
      const at = (px: number) => h * (base + Math.sin(px / (h * 0.42) + seed) * amp + Math.sin(px / (h * 0.17) + seed * 2.1) * amp * 0.4);
      x.beginPath(); x.moveTo(0, h); for (let px = 0; px <= W + 4; px += 4) x.lineTo(px, at(px)); x.lineTo(W, h); x.closePath(); x.fillStyle = grad(h * (base - amp), h * (base + deep), [[0, top], [1, bot]]); x.fill();
      return at;
    };
    const far = slope(0.45, 0.014, 1.2, L.hill[0]!, L.hill[1]!, 0.1);
    if (t.look !== 1) for (let i = 0; i < 26; i++) { const px = r() * W, py = far(px) + h * (0.012 + r() * 0.03), fw = h * (0.05 + r() * 0.08); x.globalAlpha = 0.34; x.fillStyle = ['#d9c062', '#a8bf52', '#7f9a3c', '#c9a24a'][i % 4]!; x.beginPath(); x.moveTo(px, py); x.lineTo(px + fw, py - h * 0.004); x.lineTo(px + fw * 1.16, py + h * 0.013); x.lineTo(px + fw * 0.05, py + h * 0.018); x.fill(); } x.globalAlpha = 1;
    const trees = [0, 1, 2, 3].map((v) => pic(1.7, h * 0.034, (p) => (v < 2 || t.biome === 1 ? paintFir(p, v % 3, t.biome === 1) : paintTree(p, v, t.biome === 2)), 'top'));
    for (let i = 0; i < 120; i++) { const cl = hashAt(Math.floor(i / 8), 3, t.id), px = ((cl + (r() - 0.5) * 0.07) * W + W) % W; const img = trees[Math.floor(r() * 4)]!; put(l, img, px, far(px) + h * (0.006 + r() * 0.03)); }
    wash(L.far, 0.3);
    // The rise: highest where the hall stands.
    const lip = (px: number) => { const q = (px - off) / h - 1.6; return h * (0.545 - 0.045 * Math.exp(-q * q * 1.7) + 0.012 * Math.sin(q * 5.3) - 0.03 * Math.exp(-((q - 1.2) ** 2) * 6)); };
    x.beginPath(); x.moveTo(0, h); for (let px = 0; px <= W + 4; px += 4) x.lineTo(px, lip(px)); x.lineTo(W, h); x.closePath();
    x.save(); x.fillStyle = grad(h * 0.48, h, [[0, L.rise[0]!], [0.55, tone(L.rise[1]!, 1.16)], [1, L.rise[1]!]]); x.fill(); x.clip();
    for (let i = 0; i < 90; i++) { const R = h * (0.05 + r() * 0.13); x.globalAlpha = 0.2; x.drawImage(puff(r() < 0.5 ? '30,46,18' : t.biome === 1 ? '255,255,255' : '236,240,150'), r() * W - R * 1.6, h * (0.5 + r() * 0.5) - R * 0.4, R * 3.2, R * 0.9); }
    x.globalAlpha = 1;
    if (A.tint && t.biome !== 1) { x.fillStyle = grad(h * 0.5, h, [[0, A.tint[0]!], [1, A.tint[1]!]]); x.fillRect(0, h * 0.46, W, h); }
    // The Dwarves' ground is half rock: slabs of it come through the turf.
    if (t.look === 2) for (let i = 0; i < 46; i++) { const px = r() * W, py = h * (0.6 + r() * 0.38), q = h * (0.014 + r() * 0.03) * (0.5 + py / h); x.globalAlpha = 0.5; x.fillStyle = '#4a4a56'; x.beginPath(); x.ellipse(px, py + q * 0.12, q * 1.7, q * 0.5, 0, 0, 6.3); x.fill(); x.fillStyle = '#8d8c94'; x.beginPath(); x.moveTo(px - q * 1.5, py); x.lineTo(px - q * 0.8, py - q * 0.42); x.lineTo(px + q * 0.6, py - q * 0.46); x.lineTo(px + q * 1.5, py - q * 0.04); x.lineTo(px + q * 0.5, py + q * 0.32); x.lineTo(px - q * 0.9, py + q * 0.3); x.fill(); x.globalAlpha = 0.3; x.fillStyle = '#d2d0d2'; x.beginPath(); x.moveTo(px - q * 1.4, py - q * 0.04); x.lineTo(px - q * 0.78, py - q * 0.4); x.lineTo(px + q * 0.55, py - q * 0.43); x.lineTo(px + q * 0.2, py - q * 0.2); x.fill(); } x.globalAlpha = 1;
    // Ways: up to the hall from the foot of the picture, and a street along each row of plots.
    const strip = (pts: readonly (readonly [number, number, number])[], col: string, a: number, grow: number) => {
      x.globalAlpha = a; x.fillStyle = col; x.beginPath();
      const at = (k: number): [number, number, number] => { const q = Math.min(pts.length - 1.001, k * (pts.length - 1)), i = Math.floor(q), f = q - i, s = f * f * (3 - 2 * f), A = pts[i]!, B = pts[i + 1]!; return [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]; };
      const flat = Math.abs(pts[0]![1] - pts[pts.length - 1]![1]) < 0.1, n = 60;
      for (let i = 0; i <= n; i++) { const [a1, b1, w1] = at(i / n), j = (hashAt(i, 1, 5) - 0.5) * 0.006, X = off + a1 * h, Y = b1 * h, H = (w1 * grow + j) * h; if (flat) { if (i) x.lineTo(X, Y - H); else x.moveTo(X, Y - H); } else if (i) x.lineTo(X - H, Y); else x.moveTo(X - H, Y); }
      for (let i = n; i >= 0; i--) { const [a1, b1, w1] = at(i / n), j = (hashAt(i, 2, 5) - 0.5) * 0.006, X = off + a1 * h, Y = b1 * h, H = (w1 * grow + j) * h; if (flat) x.lineTo(X, Y + H); else x.lineTo(X + H, Y); }
      x.closePath(); x.fill(); x.globalAlpha = 1;
    };
    const ways = [
      [[-0.4, 0.735, 0.012], [0.4, 0.728, 0.014], [1.0, 0.732, 0.016], [1.66, 0.742, 0.02], [2.3, 0.73, 0.016], [2.9, 0.742, 0.013], [3.7, 0.735, 0.012]],
      [[-0.4, 0.925, 0.016], [0.5, 0.915, 0.02], [1.2, 0.912, 0.022], [1.7, 0.92, 0.026], [2.2, 0.912, 0.022], [2.8, 0.918, 0.02], [3.7, 0.925, 0.016]],
      [[1.6, 0.56, 0.05], [1.62, 0.62, 0.044], [1.66, 0.74, 0.058], [1.6, 0.86, 0.082], [1.7, 1.02, 0.12]],
    ] as const;
    for (const w of ways) strip(w, tone(L.earth[1]!, 0.7), 0.5, 1.22);
    for (const w of ways) strip(w, L.earth[1]!, 0.9, 1.04);
    for (const w of ways) strip(w, L.earth[0]!, 0.9, 0.82);
    x.fillStyle = '#f0dcb0'; for (let i = 0; i < 420; i++) { const w = ways[i % 3]!, k = r() * (w.length - 1), q = Math.floor(k), A = w[q]!, B = w[Math.min(w.length - 1, q + 1)]!, f = k - q, s = f * f * (3 - 2 * f), up = i % 3 === 2, wid = (A[2] + (B[2] - A[2]) * f) * 0.8, px = off + (A[0] + (B[0] - A[0]) * s + (up ? (r() * 2 - 1) * wid : 0)) * h, py = (A[1] + (B[1] - A[1]) * f + (up ? 0 : (r() * 2 - 1) * wid)) * h, R = h * (0.001 + r() * 0.0024); x.globalAlpha = 0.3 + r() * 0.4; x.fillStyle = r() < 0.5 ? '#f3e0b6' : '#5d4326'; x.beginPath(); x.ellipse(px, py, R * 1.5, R, 0, 0, 6.3); x.fill(); }
    x.globalAlpha = 1;
    // Every plot is a trodden yard.
    for (const b of Object.keys(PLOT).map(Number)) { if (b === TB.walls) continue; const [px, py, u] = PLOT[b]!, R = u * h * 1.35; x.globalAlpha = 0.5; const rgb = t.biome === 1 ? '150,140,130' : '150,116,72'; x.drawImage(puff(rgb), off + px * h - R, py * h - R * 0.26, R * 2, R * 0.6); x.drawImage(puff(rgb), off + px * h - R * 0.8, py * h - R * 0.2, R * 1.6, R * 0.46); } x.globalAlpha = 1;
    // Grass, a blade at a time, longer as it comes nearer. None of it on the ways.
    const trod = (px: number, py: number) => { const X = (px - off) / h, Y = py / h; if (Math.abs(Y - 0.732) < 0.02 || Math.abs(Y - 0.916) < 0.026) return true; const c0 = Y < 0.74 ? 1.62 : Y < 0.86 ? 1.63 : 1.65; return Math.abs(X - c0) < 0.05 + Math.max(0, Y - 0.6) * 0.16; };
    x.lineCap = 'round';
    for (let i = 0; i < 5200; i++) {
      const k = r(), py = h * (0.5 + 0.5 * Math.sqrt(k)), px = r() * W; if (py < lip(px) + 2 || trod(px, py)) continue;
      const s = 0.4 + (py / h - 0.5) * 1.6, H = h * 0.014 * s * (0.6 + r() * 0.8), q = r();
      x.strokeStyle = L.grass[q < 0.4 ? 0 : q < 0.66 ? 1 : 2]!; x.globalAlpha = 0.5 + r() * 0.4; x.lineWidth = 0.7 + s * 0.5;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + (r() - 0.5) * H * 0.4, py - H * 0.6, px + (r() - 0.35) * H, py - H); x.stroke();
    }
    if (t.biome !== 1) for (let i = 0; i < 260; i++) { const cl = i % 26, px = (hashAt(cl, 8, t.id) * 1.02 + (r() - 0.5) * 0.05) * W, py = h * (0.6 + hashAt(cl, 9, t.id) * 0.38 + (r() - 0.5) * 0.03); if (trod(px, py) || py > h) continue; x.globalAlpha = 0.9; x.fillStyle = ['#fff6e0', '#f2c744', '#e08a9a', '#8fb0f0'][cl % 4]!; x.beginPath(); x.arc(px, py, h * 0.0022 * (0.6 + py / h), 0, 6.3); x.fill(); }
    x.globalAlpha = 1; x.restore();
    // Woods at the two ends of the town.
    const big = [0, 1, 2, 3].map((v) => pic(1.7, h * 0.1, (p) => (t.look === 1 || v > 1 && t.biome !== 1 ? paintTree(p, v, t.biome === 2) : paintFir(p, v % 3, t.biome === 1)), 'top'));
    const spots: [number, number, number][] = []; for (let i = 0; i < 15; i++) { const s = i % 2 ? 1 : -1, q = r(); spots.push([s < 0 ? -0.02 + q * 0.2 - 0.06 : WIDE + 0.06 - q * 0.2, 0.56 + r() * 0.3, 0.8 + r() * 0.5]); } for (const px of [0.78, 1.3, 1.86, 2.44]) spots.push([px + (r() - 0.5) * 0.08, 0.535 + r() * 0.01, 0.62]);
    for (const [px, py, s] of spots.sort((a, b) => a[1] - b[1])) { const img = big[Math.floor(r() * 4)]!, w = (img.width / d) * s, X = off + px * h; x.globalAlpha = 0.34; x.drawImage(puff('10,16,30'), X - w * 0.24, py * h - w * 0.05, w * 0.6, w * 0.12); x.globalAlpha = 1; x.drawImage(img, X - w / 2, py * h - w / 2, w, w); }
    return c;
  }

  /** The shade a thing throws on the ground: its own shape, laid down to the right of it. */
  private shade(x: Ctx, s: Sprite, z: number, px: number, py: number, dark = 0.3): void {
    const d = this.d;
    x.save(); x.setTransform(d, 0, 0, d, px * d, py * d);
    x.globalAlpha = 0.42; x.drawImage(puff('8,10,24'), -z * 1.25, -z * 0.16, z * 2.6, z * 0.36);
    x.transform(1, 0, -0.62, -0.2, 0, 0); x.globalAlpha = dark; const k = z / s.u; x.drawImage(s.shade, -s.cx * k, -s.cy * k, s.img.width * k, s.img.height * k);
    x.restore();
  }

  private standing(): { b: number; lvl: number }[] {
    const t = this.t!, out: { b: number; lvl: number }[] = [];
    t.built.forEach((lvl, b) => { const up = this.rises.find((q) => q.b === b), n = up ? up.from : lvl; if (n > 0) out.push({ b, lvl: n }); });
    return out.sort((p, q) => PLOT_OF(p.b)[1] - PLOT_OF(q.b)[1]);
  }

  /** Paints what stands onto the two sheets that every frame begins from. */
  private compose(): void {
    const { d, h } = this, W = this.width, land = `${this.t!.id}:${this.t!.look}:${this.t!.biome}:${W}:${h}:${d}`;
    if (this.landOf !== land) { if (this.land) this.land.width = 0; this.land = this.paintLand(); this.landOf = land; }
    for (const c of [this.back, this.front]) { c.width = Math.round(W * d); c.height = Math.round(h * d); }
    const bx = this.back.getContext('2d')!, fx = this.front.getContext('2d')!, off = (W - WIDE * h) / 2;
    bx.drawImage(this.land!, 0, 0);
    for (const { b, lvl } of this.standing()) {
      if (this.queue.includes(this.key(b, lvl))) continue;
      const { s, z } = this.place(b, lvl), [px, py] = PLOT_OF(b), x = isFront(b) ? fx : bx;
      if (b !== TB.walls) this.shade(x, s, z, off + px * h, py * h);
      x.setTransform(d, 0, 0, d, (off + px * h) * d, py * h * d); box.put(x, s, z); x.setTransform(1, 0, 0, 1, 0, 0);
    }
    // The near edge: grass and leaves close to the eye, too near to be in the light.
    { const L = LAND[this.t!.biome] ?? LAND[0]!, r = seeded(9), H0 = h * 0.16, fx = this.near.getContext('2d')!; this.near.width = Math.round(W * d); this.near.height = Math.round(H0 * d);
      const g = fx.createLinearGradient(0, 0, 0, H0 * d); g.addColorStop(0, 'rgba(10,8,14,0)'); g.addColorStop(1, 'rgba(10,8,14,0.5)'); fx.fillStyle = g; fx.fillRect(0, 0, W * d, H0 * d);
      fx.setTransform(d, 0, 0, d, 0, (H0 - h) * d); fx.lineCap = 'round';
      for (let i = 0; i < W / 2.1; i++) { const px = r() * W, H = h * (0.02 + r() * 0.045) * (0.7 + 0.6 * Math.abs(Math.sin(px / (h * 0.31)))); fx.strokeStyle = r() < 0.16 ? tone(L.grass[0]!, 0.62) : L.dark; fx.globalAlpha = 0.92; fx.lineWidth = 1.2 + r() * 1.8; fx.beginPath(); fx.moveTo(px, h + 2); fx.quadraticCurveTo(px + (r() - 0.5) * H * 0.3, h - H * 0.6, px + (r() - 0.4) * H * 0.9, h - H); fx.stroke(); }
    }
    this.stale = false;
  }

  // -------------------------------------------------------------- a frame

  private draw(now: number, dt: number): void {
    const t = this.t, { x, d, w, h } = this;
    if (!t || w < 2) return;
    if (this.stale) {
      // Whatever has never been painted at this size is painted a piece to a frame, so that opening a town is at once.
      if (this.landOf === '') this.queue = this.standing().map((q) => this.key(q.b, q.lvl)).filter((k) => !MARKS.has(k));
      this.compose();
    } else if (this.queue.length) {
      const next = this.queue.shift()!, [, , b, lvl] = next.split(':').map(Number) as [number, number, number, number];
      this.place(b, lvl);
      if (this.queue.length % 3 === 0) this.stale = true;
    }
    if (this.aim !== null) { const k = 1 - Math.exp(-dt / 130); this.pan += (this.aim - this.pan) * k; if (Math.abs(this.aim - this.pan) < 0.4) { this.pan = this.aim; this.aim = null; } this.onPan(this.pan); } else if (Math.abs(this.flick) > 0.3) { this.pan = this.clamped(this.pan + this.flick); this.flick *= Math.exp(-dt / 260); this.onPan(this.pan); }
    const done = this.rises.filter((q) => now - q.t0 >= RISE);
    if (done.length) { this.rises = this.rises.filter((q) => now - q.t0 < RISE); this.stale = true; sfx.play('ding', 0.4); }
    const pan = Math.round(this.pan * d), off = (this.width - WIDE * h) / 2 - this.pan, st = this.stage;
    st.now = now;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#1a110b'; x.fillRect(0, 0, this.canvas.width, this.canvas.height);
    // Beyond either end of the valley is the same land turned round, woods against woods: it never simply stops. (Two
    // pixels of it lie over the join, whose last column is only half painted.)
    const wide = this.back.width, over = (c: HTMLCanvasElement, y = 0) => { x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(c, -pan, y); if (pan < 0) { x.setTransform(-1, 0, 0, 1, -pan + 2, 0); x.drawImage(c, 0, y); } if (pan + this.canvas.width > wide) { x.setTransform(-1, 0, 0, 1, 2 * wide - pan - 2, 0); x.drawImage(c, 0, y); } x.setTransform(1, 0, 0, 1, 0, 0); };
    over(this.sky!); this.clouds(now, off); x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(this.back, -pan, 0);
    if (pan < 0 || pan + this.canvas.width > wide) { x.save(); x.beginPath(); x.rect(0, 0, Math.max(0, -pan + 2), this.canvas.height); x.rect(wide - pan - 2, 0, this.canvas.width, this.canvas.height); x.clip(); over(this.land!); x.restore(); }
        this.life(now, off, false);
    this.walk(now, dt, off);
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(this.front, -pan, 0); over(this.near, this.canvas.height - this.near.height);
    this.life(now, off, true);
    this.riders(now, off);
    x.setTransform(d, 0, 0, d, 0, 0);
    // Seeds, snow or fireflies on the wind.
    if (!STILL) for (let i = 0; i < 26; i++) { const a = hashAt(i, 5, 1), b = hashAt(i, 6, 1), k = (now / 1000 * (0.018 + a * 0.02) + b) % 1, px = ((hashAt(i, 7, 1) + k * 0.3) % 1) * w, py = t.biome === 1 ? k * h : h * (0.95 - k * 0.6) + Math.sin(now / 900 + i) * 6, R = 1.2 + a * 2.2; x.globalAlpha = Math.sin(k * Math.PI) * 0.7; x.globalCompositeOperation = 'lighter'; x.drawImage(halo(t.biome === 1 ? '255,255,255' : '255,244,190'), px - R, py - R, R * 2, R * 2); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    // It comes up out of the dark when it is opened.
    const k = clamp((now - this.born) / 420, 0, 1); if (k < 1) { x.fillStyle = `rgba(12,7,5,${1 - ease(k)})`; x.fillRect(0, 0, w, h); }
  }

  /** A few clouds go by high up, over the ones that are painted. (What stands in the town is drawn again where they pass: they keep above the roofs.) */
  private clouds(now: number, off: number): void {
    if (STILL) return;
    const { x, d, h } = this, W = this.width; x.setTransform(d, 0, 0, d, 0, 0);
    for (let i = 0; i < 4; i++) { const R = h * (0.05 + hashAt(i, 1, 9) * 0.04), px = ((hashAt(i, 2, 9) + (now / 300000) * (1 + hashAt(i, 3, 9))) % 1) * (W + R * 8) - R * 4 + off - (W - WIDE * h) / 2; if (px > -R * 4 && px < this.w + R * 4) cloud(x, px, h * (0.09 + hashAt(i, 4, 9) * 0.12), R, i + 40, 0.75); }
  }

  /** What moves on the places of one half of the town, and on whatever is going up there. */
  private life(now: number, off: number, front: boolean): void {
    const t = this.t!, { x, d, h } = this, st = this.stage, team = bannerOf(t.owner);
    for (const { b, lvl } of this.standing()) {
      if (isFront(b) !== front || this.queue.includes(this.key(b, lvl))) continue;
      const [px, py] = PLOT_OF(b), X = off + px * h, Y = py * h, z = PLOT_OF(b)[2] * h;
      if (X < -z * 3 || X > this.w + z * 3) continue;
      const m = MARKS.get(this.key(b, lvl)); if (!m) continue;
      st.z = z;
      m.flags.forEach(([fx, fy, s], i) => { const q = brush(st, X + fx * z, Y + fy * z); q.l('#20140d', 0.045, [0, 0, 0, -0.34 * s]); home(st); flag(st, X + fx * z, Y + (fy - 0.34 * s) * z, team, s * 0.95, i * 1.7 + b); });
      for (const [fx, fy, s] of m.smoke) if (s > 0.05 && !STILL) smoke(st, X + fx * z, Y + fy * z, s * 0.62, b + fx, t.look === 2 ? '120,116,120' : '214,210,206');
      for (const [fx, fy, s] of m.fires) if (s > 0.3) fire(st, X + fx * z, Y + fy * z, s * 0.62, b);
      x.setTransform(d, 0, 0, d, 0, 0); x.globalCompositeOperation = 'lighter';
      for (const [fx, fy, s] of m.fires) { const R = z * s * (0.62 + 0.06 * Math.sin(now / 110 + b)); x.globalAlpha = 0.6; x.drawImage(halo('255,140,50'), X + fx * z - R, Y + fy * z - R, R * 2, R * 2); }
      for (const [fx, fy, s] of m.windows) { const R = z * s; x.globalAlpha = 0.36; x.drawImage(halo('255,186,90'), X + fx * z - R, Y + fy * z - R, R * 2, R * 2); }
      for (const [fx, fy, s, c] of m.glows) { const R = z * s * 0.62; x.globalAlpha = 0.5 + 0.2 * Math.sin(now / 700 + fx * 3 + b); x.drawImage(halo(c), X + fx * z - R, Y + fy * z - R, R * 2, R * 2); }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      this.waiting(b, X, Y, now);
    }
    for (const q of this.rises) if (isFront(q.b) === front) this.rising(q, now, off);
  }

  /** Whoever waits to be recruited stands about in the yard of the place that houses it. */
  private waiting(b: number, X: number, Y: number, now: number): void {
    const who = this.t!.waits[b]; if (!who || who[1] <= 0) return;
    const [kind, n] = who, { h } = this, of = plainOf(kind) as number, big = of === K.Dragon || of === K.Rex || of === K.Jugger || of === K.Bronto || of === K.Catapult, wide = creatureFrame(kind)[0], u = h * (big ? 0.1 : 0.115) * (b === TB.stable || b === TB.lair ? 0.8 : 1), show = Math.min(big ? 1 : wide > 0.95 ? 2 : 3, n);
    for (let i = show - 1; i >= 0; i--) {
      const px = X + (big ? 0 : (i - (show - 1) / 2) * u * Math.max(0.92, wide * 1.15)) + u * 0.1, py = Y + h * (0.03 + (i % 2) * 0.008), flip = i === 0 && show > 1 ? -1 : 1;
      this.figure(`c:${kind}:${this.t!.owner}`, u, creatureFrame(kind)[0], (p) => { const [, a, dn] = creatureFrame(kind); p.x.translate(a, dn); paintCreature(p, kind, bannerOf(this.t!.owner), 0); }, px, py, flip, 1 + 0.018 * Math.sin(now / 520 + i * 2.1 + b));
    }
  }

  /** A figure standing at a place on the screen, over its shade: breathing, if `tall` is let vary. */
  private figure(key: string, u: number, half: number, paint: (p: Pen) => void, px: number, py: number, flip = 1, tall = 1): void {
    const { x, d } = this;
    box.begin(0.142 * this.h);
    const s = box.get(key, u, half, paint, INK, 'top'), foot = key.startsWith('c:') ? creatureFrame(Number(key.split(':')[1]))[2] * u : 0;
    x.setTransform(d, 0, 0, d, 0, 0); x.globalAlpha = 0.4; x.drawImage(puff('8,10,24'), px - u * 0.44, py - u * 0.09, u * 0.96, u * 0.2); x.globalAlpha = 1;
    x.setTransform(d * flip, 0, 0, d * tall, px * d, py * d); x.translate(0, -foot); box.put(x, s, u); x.setTransform(d, 0, 0, d, 0, 0);
  }

  /** Heroes in town wait on the way up from the gate. */
  private riders(now: number, off: number): void {
    const t = this.t!, { h } = this, u = h * 0.115;
    t.heroes.forEach((q, i) => this.figure(`h:${q.cls}:${t.owner}`, u, HERO_HALF, (p) => paintHero(p, q.cls, bannerOf(t.owner), 0), off + this.riderAt(i) * h, h * 0.845, i % 2 ? -1 : 1, 1 + 0.012 * Math.sin(now / 600 + i)));
  }
  private riderAt(i: number): number { const n = this.t!.heroes.length; return 1.64 + (i - (n - 1) / 2) * 0.17; }
  /** Where a hero in town stands, for the button over it. */
  rider(i: number): { x: number; y: number; w: number; h: number } { const h = this.h, off = (this.width - WIDE * h) / 2; return { x: off + this.riderAt(i) * h - h * 0.075, y: h * 0.67, w: h * 0.15, h: h * 0.19 }; }

  /** People on the high street: they come out of one end of the town and go in at the other. */
  private walk(now: number, dt: number, off: number): void {
    const t = this.t!, { h } = this, n = STILL ? 0 : 3 + Math.min(5, Math.floor(t.built.filter((v) => v > 0).length / 3));
    while (this.walkers.length < n) { const i = this.walkers.length, a = hashAt(i, 1, t.id); this.walkers.push({ x: 0.2 + a * 2.8, y: 0.738 + hashAt(i, 2, t.id) * 0.016, to: a > 0.5 ? 0.1 : 3.1, look: Math.floor(hashAt(i, 3, t.id) * 3), v: 0.7 + hashAt(i, 4, t.id) * 0.6, at: 0 }); }
    for (const [i, q] of [...this.walkers.entries()].sort((a, b) => a[1].y - b[1].y)) {
      const s = Math.sign(q.to - q.x);
      if (q.at > now) { if (q.at - now > 6000) q.at = now; } else { q.x += (s * q.v * dt) / 34000; if (Math.abs(q.to - q.x) < 0.02) { q.to = 0.1 + hashAt(i, Math.floor(now / 1000), 7) * 3; q.at = now + 1200 + hashAt(i, Math.floor(now), 8) * 3200; } }
      const X = off + q.x * h; if (X < -20 || X > this.w + 20) continue;
      const step = q.at > now ? 0 : 1 + (Math.floor((now * q.v) / 210) % 2), look = FOLK[t.look]![q.look]!;
      this.figure(`w:${t.look}:${q.look}:${step}`, h * 0.072, 1.1, (p) => person(p, { tunic: '#888', tunicD: '#555', ...look, pose: step }), X, q.y * h, s || 1);
    }
  }

  /** A place going up: out of the ground behind its own dust, and a glint over it when it stands. */
  private rising(q: Riser, now: number, off: number): void {
    const { x, d, h } = this, k = clamp((now - q.t0) / RISE, 0, 1), up = ease(clamp(k / 0.72, 0, 1)), { s, z } = this.place(q.b, q.lvl), [px, py] = PLOT_OF(q.b), X = off + px * h, Y = py * h, tall = reachOf(q.b) * 0.72 * z, jolt = STILL ? 0 : Math.sin(now / 24) * (1 - up) * 1.6;
    x.save(); x.setTransform(d, 0, 0, d, 0, 0); x.beginPath(); x.rect(X - z * 3, Y - z * 4, z * 6, z * 4 + z * 0.24); x.clip();
    x.setTransform(d, 0, 0, d, (X + jolt) * d, (Y + (1 - up) * tall) * d); box.put(x, s, z); x.restore();
    x.setTransform(d, 0, 0, d, 0, 0);
    const across = q.b === TB.walls ? 4 : 1.1;
    for (let i = 0; i < 26; i++) { const a = hashAt(i, 1, q.b), c = hashAt(i, 2, q.b), age = clamp(k * 1.5 - a * 0.6, 0, 1); if (age <= 0 || age >= 1) continue; const R = z * (0.16 + age * 0.42) * (0.7 + c * 0.6); x.globalAlpha = 0.8 * (1 - age); x.drawImage(puff('206,184,150'), X + (c * 2 - 1) * z * across * (0.7 + age * 0.4) - R, Y - age * z * (0.2 + a * 0.5) - R * 0.7, R * 2, R * 1.4); }
    if (k > 0.66) { const g = Math.sin(((k - 0.66) / 0.34) * Math.PI); x.globalCompositeOperation = 'lighter'; x.globalAlpha = g * 0.7; const R = z * 1.7; x.drawImage(halo('255,214,130'), X - R, Y - z * 0.6 - R, R * 2, R * 2); for (let i = 0; i < 9; i++) { const a = hashAt(i, 3, q.b), c = hashAt(i, 4, q.b), r = 2 + a * 4; x.globalAlpha = g; x.drawImage(halo('255,246,210'), X + (a * 2 - 1) * z * across - r, Y - c * z * 1.4 - r, r * 2, r * 2); } }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  }
}
