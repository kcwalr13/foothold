// The air over the map: the shadows of clouds going by, light on moving water, what drifts on the wind (seeds
// over the meadows, snow, falling leaves, fireflies once the light goes), and birds. Looks only, and none of it
// for whoever has asked their phone for less motion.
import { BIO, GR, type RealmMap } from '../../realm/types';
import { hashAt, seeded } from './noise';

type Ctx = CanvasRenderingContext2D;

export const STILL = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function clouds(): HTMLCanvasElement {
  const n = 128, c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d')!, img = x.createImageData(n, n), r = seeded(404), t = new Float32Array(n * n);
  for (const [cell, amp] of [[32, 0.55], [16, 0.3], [8, 0.15]] as const) {
    const m = n / cell, g = Float32Array.from({ length: m * m }, () => r());
    for (let y = 0; y < n; y++) for (let q = 0; q < n; q++) {
      const gx = q / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), a = gx - x0, b = gy - y0, fx = a * a * (3 - 2 * a), fy = b * b * (3 - 2 * b);
      const at = (i: number, j: number) => g[(j % m) * m + (i % m)]!;
      t[y * n + q]! += amp * ((at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy);
    }
  }
  for (let i = 0; i < n * n; i++) {
    const k = Math.max(0, Math.min(1, (t[i]! - 0.5) / 0.2));
    img.data[i * 4] = 14; img.data[i * 4 + 1] = 22; img.data[i * 4 + 2] = 52;
    img.data[i * 4 + 3] = k * k * (3 - 2 * k) * 82;
  }
  x.putImageData(img, 0, 0);
  return c;
}

function spark(rgb: string, stretch: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 48; c.height = 24;
  const x = c.getContext('2d')!;
  x.translate(24, 12); x.scale(1, stretch);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 23);
  g.addColorStop(0, `rgba(${rgb},0.95)`); g.addColorStop(0.35, `rgba(${rgb},0.4)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, 23, 0, 6.3); x.fill();
  return c;
}

export class Sky {
  private pattern: CanvasPattern | null = null;
  private readonly glint = spark('235,250,255', 0.16);

  constructor(private readonly map: RealmMap) {}

  /** Light on the water: two slow glints to a tile, coming and going, drifting with the stream. */
  water(x: Ctx, ox: number, oy: number, z: number, vw: number, vh: number, now: number, seen: Uint8Array): void {
    if (STILL) return;
    const { w, h, ground } = this.map;
    const tx0 = Math.max(0, Math.floor(-ox / z)), tx1 = Math.min(w - 1, Math.ceil((vw - ox) / z)), ty0 = Math.max(0, Math.floor(-oy / z)), ty1 = Math.min(h - 1, Math.ceil((vh - oy) / z));
    x.globalCompositeOperation = 'lighter';
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const i = ty * w + tx;
      if (ground[i] !== GR.Water || seen[i] === 0) continue;
      // Nothing glints on the bank: how much room there is to each side.
      const l = tx > 0 && ground[i - 1] === GR.Water ? 0.05 : 0.3, r = tx < w - 1 && ground[i + 1] === GR.Water ? 0.95 : 0.72;
      const u = ty > 0 && ground[i - w] === GR.Water ? 0.05 : 0.42, d = ty < h - 1 && ground[i + w] === GR.Water ? 0.95 : 0.68;
      for (let q = 0; q < 2; q++) {
        const t = now / (2600 + hashAt(tx, ty, q) * 1800) + hashAt(tx, ty, q + 4) * 7, turn = Math.floor(t), k = t - turn;
        const gx = l + hashAt(tx, ty, turn * 2 + q + 20) * (r - l), gy = u + hashAt(tx, ty, turn * 2 + q + 60) * (d - u) + k * 0.1;
        const s = (0.26 + hashAt(tx, ty, q + 9) * 0.26) * z;
        x.globalAlpha = Math.sin(k * Math.PI) ** 2 * 0.62;
        x.drawImage(this.glint, ox + (tx + gx) * z - s / 2, oy + (ty + gy) * z - s / 4, s, s / 2);
      }
    }
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
  }

  /** How much of a cloud's shadow falls just now: half as much on snow, which is never dark. Eased as the screen goes from one country to the next. */
  private depth = 0.86;

  /** The shadows of clouds, sliding over everything that stands. */
  shade(x: Ctx, ox: number, oy: number, z: number, vw: number, vh: number, d: number, now: number, sun: number): void {
    this.pattern ??= x.createPattern(clouds(), 'repeat');
    const p = this.pattern;
    if (!p || typeof DOMMatrix === 'undefined') return;
    const k = (22 * z) / 128, t = STILL ? 0 : now / 1000;
    p.setTransform(new DOMMatrix([k, 0, 0, k * 0.8, ox + t * 0.34 * z, oy + t * 0.12 * z]));
    x.setTransform(d, 0, 0, d, 0, 0);
    const { w, h, biome } = this.map, mid = biome[Math.max(0, Math.min(h - 1, Math.floor((vh / 2 - oy) / z))) * w + Math.max(0, Math.min(w - 1, Math.floor((vw / 2 - ox) / z)))];
    this.depth += ((mid === BIO.Snow ? 0.4 : 0.86) - this.depth) * 0.06;
    x.globalAlpha = this.depth * (sun > 0.86 ? Math.max(0, 1 - (sun - 0.86) * 9) : 1);
    x.fillStyle = p;
    x.fillRect(0, 0, vw, vh);
    x.globalAlpha = 1;
  }

  /** What is on the wind, over everything: it goes by the country in the middle of the screen. */
  drift(x: Ctx, cam: { x: number; y: number }, z: number, vw: number, vh: number, now: number, sun: number): void {
    if (STILL) return;
    const { w, h, biome } = this.map, b = biome[Math.max(0, Math.min(h - 1, Math.floor(cam.y))) * w + Math.max(0, Math.min(w - 1, Math.floor(cam.x)))]!;
    const dusk = sun > 0.84, snow = b === BIO.Snow, heath = b === BIO.Heath, n = snow ? 46 : heath ? 15 : 16, t = now / 1000;
    const wrap = (v: number, m: number) => ((v % m) + m) % m;
    for (let i = 0; i < n; i++) {
      const s = hashAt(i, 1, 1), q = hashAt(i, 2, 1), r = hashAt(i, 3, 1), par = 1 + s * 0.35;
      const vx = snow ? 14 + s * 20 : heath ? 20 + s * 24 : 8 + s * 14, vy = snow ? 26 + q * 26 : heath ? 12 + q * 16 : -3 - q * 5;
      const px = wrap(q * vw * 3 + t * vx + Math.sin(t * (0.5 + r) + i) * 14 - cam.x * z * par, vw + 40) - 20;
      const py = wrap(r * vh * 3 + t * vy + Math.sin(t * (0.7 + s) + i * 2) * 8 - cam.y * z * par, vh + 40) - 20;
      if (snow) {
        x.globalAlpha = 0.35 + s * 0.5;
        x.fillStyle = '#ffffff';
        x.beginPath(); x.arc(px, py, 0.8 + s * 1.7, 0, 6.3); x.fill();
      } else if (dusk) {
        // Fireflies.
        const k = Math.max(0, Math.sin(t * (1.1 + r) + i * 1.9));
        x.globalCompositeOperation = 'lighter';
        x.globalAlpha = k * 0.9;
        x.fillStyle = 'rgba(214, 255, 120, 0.25)';
        x.beginPath(); x.arc(px, py, 5, 0, 6.3); x.fill();
        x.fillStyle = '#f4ffb8';
        x.beginPath(); x.arc(px, py, 1.3, 0, 6.3); x.fill();
        x.globalCompositeOperation = 'source-over';
      } else if (heath) {
        const a = t * (1.2 + r * 2) + i;
        x.globalAlpha = 0.85;
        x.fillStyle = ['#c8642a', '#d99a34', '#8f3f22'][i % 3]!;
        x.beginPath(); x.ellipse(px, py, 3.4, 1.7 * Math.abs(Math.cos(a)) + 0.3, a * 0.6, 0, 6.3); x.fill();
      } else {
        x.globalAlpha = 0.3 + 0.3 * Math.sin(t * (0.8 + r) + i);
        x.fillStyle = '#fff8dc';
        x.beginPath(); x.arc(px, py, 0.9 + s, 0, 6.3); x.fill();
      }
    }
    x.globalAlpha = 1;
    if (!dusk) this.birds(x, vw, vh, t);
  }

  /** A skein of birds, now and then, with its shadow on the ground below. */
  private birds(x: Ctx, vw: number, vh: number, t: number): void {
    const every = 34, turn = Math.floor(t / every), k = (t - turn * every) / 11;
    if (k > 1) return;
    const dir = hashAt(turn, 1, 2) < 0.5 ? 1 : -1, y0 = vh * (0.15 + hashAt(turn, 2, 2) * 0.5), n = 4 + Math.floor(hashAt(turn, 3, 2) * 4);
    const lead = dir > 0 ? -60 + k * (vw + 260) : vw + 60 - k * (vw + 260);
    for (const under of [true, false]) for (let i = 0; i < n; i++) {
      const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, wob = Math.sin(t * 1.3 + i) * 2;
      const px = lead - dir * row * 19 + (under ? 22 : 0), py = y0 + side * row * 10 + wob - k * 50 + (under ? 64 : 0);
      // A white bird seen from above: a body, and two long wings swept back that shorten as they beat.
      const beat = 0.62 + 0.38 * Math.sin(t * 7 + i * 1.3), span = 9 * beat, back = 4 + (1 - beat) * 3;
      x.save();
      x.translate(px, py);
      x.scale(dir, 1);
      x.rotate(-0.12);
      x.fillStyle = under ? 'rgba(8, 14, 30, 0.2)' : '#e9ecef';
      for (const q of [-1, 1]) {
        x.beginPath();
        x.moveTo(3, q * 0.8);
        x.quadraticCurveTo(2.6, q * span * 0.55, -back, q * span);
        x.quadraticCurveTo(-back * 0.2, q * span * 0.42, -2.2, q * 0.8);
        x.fill();
        if (!under) { x.fillStyle = '#5b636e'; x.beginPath(); x.moveTo(-back, q * span); x.lineTo(-back * 0.2 + 0.6, q * span * 0.72); x.lineTo(-back * 0.5, q * span * 0.62); x.fill(); x.fillStyle = '#e9ecef'; }
      }
      x.beginPath(); x.ellipse(0, 0, 4.6, 1.3, 0, 0, 6.3); x.fill();
      if (!under) { x.fillStyle = '#e0a13a'; x.beginPath(); x.arc(4.8, 0, 0.8, 0, 6.3); x.fill(); }
      x.restore();
    }
  }
}
