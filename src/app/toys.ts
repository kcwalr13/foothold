// The toy box: how every piece in the game is painted.
//
// A piece is painted once, in flat colours, onto a small canvas of its own. The toy box then lights it (see
// "light" below), edges it, and keeps it, so a frame of the game is a few hundred stamps and not thousands of
// shapes. Nothing here is loaded: it is all drawn.

export type Ctx = CanvasRenderingContext2D;

/** One side's plastic: the colour it is moulded in, its shadow and highlight, and the ink that outlines it. */
export interface Team {
  fill: string;
  dark: string;
  light: string;
  /** The outline, and the darkest parts: gun barrels, treads, cave mouths. */
  ink: string;
  /** Flags and pennants: brighter than the plastic, so a base reads from across the map. */
  flag: string;
  /** A wash of the colour for ground that belongs to the side. */
  pale: string;
}

/**
 * You are green and the opponent is tan, whichever faction each plays. Frenzy seats two more: blue and red,
 * which with green and tan are the four colours of a board game.
 */
export const TEAM: readonly Team[] = [
  { fill: '#3fa23a', dark: '#2a7a2c', light: '#8fdc76', ink: '#143d18', flag: '#35c23b', pale: 'rgba(63,162,58,0.3)' },
  { fill: '#dc9638', dark: '#ab6a1f', light: '#f9d48d', ink: '#4f2c0a', flag: '#f08a1d', pale: 'rgba(220,150,56,0.34)' },
  { fill: '#4a8fe0', dark: '#2b65b0', light: '#a9d2fa', ink: '#102c57', flag: '#2f8df0', pale: 'rgba(74,143,224,0.3)' },
  { fill: '#dd5a50', dark: '#aa352e', light: '#f8b0a6', ink: '#551611', flag: '#ee3b30', pale: 'rgba(221,90,80,0.3)' },
];

/** Gold marks a hero, whichever side it is on: the rim of its base, the crest down its back. */
export const GOLD = '#f7c531';

export const PENCIL = '#3a2d20';
export const STEEL = '#2b2b2b';
export const IVORY = '#f8f1dc';
export const BLOCK_COLOURS = ['#d9463d', '#3b78c9', '#e9b730', '#3f9b57'] as const;

const TAU = Math.PI * 2;

/** Draws shapes in tiles, about the middle of the piece. Every call names its colour first. */
export class Pen {
  constructor(readonly x: Ctx) {}

  /** An oval. */
  o(c: string, cx: number, cy: number, rx: number, ry = rx, rot = 0): this {
    const x = this.x;
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(cx, cy, Math.max(0.001, rx), Math.max(0.001, ry), rot, 0, TAU);
    x.fill();
    return this;
  }

  /** A box about its centre, its corners rounded by `r`, turned by `rot`. */
  b(c: string, cx: number, cy: number, w: number, h: number, r = 0, rot = 0): this {
    const x = this.x;
    x.fillStyle = c;
    if (rot !== 0) {
      x.save();
      x.translate(cx, cy);
      x.rotate(rot);
      cx = 0;
      cy = 0;
    }
    const l = cx - w / 2, t = cy - h / 2, k = Math.min(r, w / 2, h / 2);
    x.beginPath();
    x.moveTo(l + k, t);
    x.arcTo(l + w, t, l + w, t + h, k);
    x.arcTo(l + w, t + h, l, t + h, k);
    x.arcTo(l, t + h, l, t, k);
    x.arcTo(l, t, l + w, t, k);
    x.closePath();
    x.fill();
    if (rot !== 0) x.restore();
    return this;
  }

  /** A closed shape with straight sides: x0, y0, x1, y1, ... */
  p(c: string, pts: readonly number[]): this {
    const x = this.x;
    x.fillStyle = c;
    x.beginPath();
    x.moveTo(pts[0]!, pts[1]!);
    for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i]!, pts[i + 1]!);
    x.closePath();
    x.fill();
    return this;
  }

  /** A closed shape with soft corners, pulled toward each point in turn: bodies, tails, hills. */
  s(c: string, pts: readonly number[]): this {
    const x = this.x, n = pts.length / 2;
    const mx = (i: number) => (pts[(i % n) * 2]! + pts[((i + 1) % n) * 2]!) / 2;
    const my = (i: number) => (pts[(i % n) * 2 + 1]! + pts[((i + 1) % n) * 2 + 1]!) / 2;
    x.fillStyle = c;
    x.beginPath();
    x.moveTo(mx(n - 1), my(n - 1));
    for (let i = 0; i < n; i++) x.quadraticCurveTo(pts[i * 2]!, pts[i * 2 + 1]!, mx(i), my(i));
    x.closePath();
    x.fill();
    return this;
  }

  /** A line through the points, `w` wide, with round ends. */
  l(c: string, w: number, pts: readonly number[]): this {
    const x = this.x;
    x.strokeStyle = c;
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(pts[0]!, pts[1]!);
    for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i]!, pts[i + 1]!);
    x.stroke();
    return this;
  }

  /** Inks round the shape just drawn: `.b(colour, ...).k(ink, 0.05)`. */
  k(c: string, w: number): this {
    const x = this.x;
    x.strokeStyle = c;
    x.lineWidth = w;
    x.stroke();
    return this;
  }

  /** A ring. */
  r(c: string, w: number, cx: number, cy: number, rad: number, from = 0, to = TAU): this {
    const x = this.x;
    x.strokeStyle = c;
    x.lineWidth = w;
    x.beginPath();
    x.arc(cx, cy, rad, from, to);
    x.stroke();
    return this;
  }
}

/** A finished piece: the picture, and its shape in black, small and soft, for the shadow it casts. */
export interface Sprite {
  /** The piece, cut down to the part that has paint on it. */
  img: HTMLCanvasElement;
  shade: HTMLCanvasElement;
  /** Sprite pixels to a tile. */
  u: number;
  /** The size the zoom asked for when it was painted; a different one now means it is due a repaint. */
  at: number;
  /** Where the piece's own middle sits in the picture, in sprite pixels: it turns about this point. */
  cx: number;
  cy: number;
}

/**
 * What a piece is made of, as the light sees it: `dome` and `top` are things with a body (creatures, trees,
 * portraits), `cut` is masonry and timber (a crisp bevel and a flat face), `flat` is not lit at all, and `bare`
 * is neither lit nor edged: a picture that is finished when it is painted (a mountain).
 */
export type Light = 'dome' | 'top' | 'cut' | 'flat' | 'bare';

function canvasOf(w: number, h = w): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** The shape of a picture in black, small and so soft at its edges once it is stretched back: the shadow it casts. */
function shadeOf(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = canvasOf(Math.max(2, Math.ceil(src.width / 5)), Math.max(2, Math.ceil(src.height / 5))), x = c.getContext('2d')!;
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(src, 0, 0, c.width, c.height);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#0a0c1e';
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

// ---------------------------------------------------------------- light
//
// A piece is painted in flat colours, and then lit. Its shape is guessed from the paint: every patch of one
// colour is taken for a part that swells a little from its edges, and the whole for a body that swells from its
// outline. From that comes a slope at every point, and from the slope the light: a warm key from the top left, a
// cool sky for what is turned away from it, a glint on metal, and shade gathered where parts meet and at the
// foot. It is worked out once, small (light has no fine detail), and laid over the paint at full size.

/** Pixels to a tile that the light is worked out at, at the most. */
const LIT_U = 60;

/** How each material takes the light: bevel of a part and of the whole (tiles), how strongly each counts, grain, shade at the foot. */
const MATTER = {
  dome: { part: 0.085, body: 0.3, kp: 0.95, kb: 0.9, grain: 0.07, foot: 0.2 },
  top: { part: 0.085, body: 0.3, kp: 0.95, kb: 0.9, grain: 0.07, foot: 0.2 },
  cut: { part: 0.05, body: 0.34, kp: 0.85, kb: 0.55, grain: 0.13, foot: 0.3 },
} as const;

/** Smooth noise, -1 to 1, that comes round again every 64 cells: the tooth of the paint. */
let TOOTH: Float32Array | null = null;
function tooth(): Float32Array {
  if (TOOTH) return TOOTH;
  const n = 64, t = new Float32Array(n * n);
  let seed = 77;
  const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
  for (const [cell, amp] of [[8, 0.45], [4, 0.35], [2, 0.3]] as const) {
    const m = n / cell, g = Float32Array.from({ length: m * m }, rnd);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const at = (i: number, j: number) => g[(j % m) * m + (i % m)]!;
      t[y * n + x]! += amp * ((at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy);
    }
  }
  return (TOOTH = t);
}

interface Lit {
  /** Shade to multiply by, light to add: both small. */
  shade: HTMLCanvasElement;
  light: HTMLCanvasElement;
  /** The part of the picture that has anything in it, in the full picture's pixels: [left, top, width, height]. */
  box: [number, number, number, number];
}

/** Works out the light on a piece painted flat on `raw`, `side` pixels square at `u` to a tile. */
function lit(raw: HTMLCanvasElement, side: number, u: number, light: 'dome' | 'top' | 'cut', line: number): Lit | null {
  const M = MATTER[light], k = Math.min(1, LIT_U / u), n = Math.max(8, Math.ceil(side * k)), lu = u * k;
  const small = canvasOf(n), sx = small.getContext('2d', { willReadFrequently: true })!;
  sx.imageSmoothingEnabled = true;
  sx.imageSmoothingQuality = 'medium';
  sx.drawImage(raw, 0, 0, side * k, side * k);
  const px = sx.getImageData(0, 0, n, n).data, N = n * n;
  let x0 = n, y0 = n, x1 = -1, y1 = -1;
  // Distances: to the nearest edge of a part, and to the outline.
  const FAR = 1e6, part = new Float32Array(N), body = new Float32Array(N);
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const a = px[i * 4 + 3]!;
    if (a > 0) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (a < 120) continue;
    body[i] = part[i] = FAR;
    const j = i * 4;
    for (const q of [x + 1 < n ? j + 4 : j, y + 1 < n ? j + n * 4 : j]) {
      if (Math.abs(px[j]! - px[q]!) + Math.abs(px[j + 1]! - px[q + 1]!) + Math.abs(px[j + 2]! - px[q + 2]!) > 38) {
        part[i] = 0.5;
        break;
      }
    }
  }
  if (x1 < 0) return null;
  const sweep = (d: Float32Array) => {
    for (let y = 1; y < n; y++) for (let x = 1; x < n - 1; x++) {
      const i = y * n + x;
      if (d[i]! > 0) d[i] = Math.min(d[i]!, d[i - 1]! + 1, d[i - n]! + 1, d[i - n - 1]! + 1.41, d[i - n + 1]! + 1.41);
    }
    for (let y = n - 2; y >= 0; y--) for (let x = n - 2; x > 0; x--) {
      const i = y * n + x;
      if (d[i]! > 0) d[i] = Math.min(d[i]!, d[i + 1]! + 1, d[i + n]! + 1, d[i + n + 1]! + 1.41, d[i + n - 1]! + 1.41);
    }
  };
  sweep(part);
  sweep(body);
  const bp = Math.max(1.2, M.part * lu), bb = Math.max(2, M.body * lu), h = new Float32Array(N), t2 = new Float32Array(N);
  const swell = (t: number) => { const q = 1 - Math.min(1, t); return Math.sqrt(1 - q * q); };
  for (let i = 0; i < N; i++) if (body[i]! > 0) h[i] = M.kp * bp * swell(part[i]! / bp) + M.kb * bb * swell(body[i]! / bb);
  // Softened, or the slopes come out in facets.
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
      const i = y * n + x;
      t2[i] = body[i]! > 0 ? (h[i]! * 4 + h[i - 1]! + h[i + 1]! + h[i - n]! + h[i + n]!) / 8 : 0;
    }
    h.set(t2);
  }
  const dark = sx.createImageData(n, n), glow = sx.createImageData(n, n), D = dark.data, G = glow.data, T = tooth(), low = y1, tall = Math.max(1, y1 - y0);
  // A light from over the left shoulder: a unit vector, and what a flat face gets of it.
  const LX = -0.46, LY = -0.62, LZ = 0.635, flat = 0.36 + 0.64 * LZ;
  const grainAt = 26 / lu;
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    const i = y * n + x, j = i * 4;
    // A little beyond the outline too, so nothing pale shows at the edge when it is stretched.
    if (body[i]! <= 0 && px[j + 3] === 0) continue;
    const gx = (h[i + 1]! - h[i - 1]!) / 2, gy = (h[i + n]! - h[i - n]!) / 2, inv = 1 / Math.sqrt(gx * gx + gy * gy + 1);
    const nx = -gx * inv, ny = -gy * inv;
    const key = Math.max(0, nx * LX + ny * LY + inv * LZ);
    const r = px[j]!, g = px[j + 1]!, b = px[j + 2]!, hi = Math.max(r, g, b), lo = Math.min(r, g, b);
    const gr = T[((Math.floor(y * grainAt) & 63) << 6) | (Math.floor(x * grainAt) & 63)]!;
    let v = (0.36 + 0.1 * -ny + 0.64 * key) / flat - 1 + gr * M.grain;
    // Shade where parts meet, and at the foot.
    if (body[i]! > 0) v -= 0.3 * Math.exp((-part[i]! / lu) * 26);
    const foot = (low - y) / tall;
    if (foot < 0.24) v -= M.foot * (1 - foot / 0.24);
    else if (foot > 0.55) v += 0.1 * (foot - 0.55);
    // Metal: grey that is not dull, and gold.
    const steel = hi > 118 && hi - lo < 34 && b >= r - 4, gilt = r > 180 && g > 140 && b < 130 && r - b > 90;
    if (steel || gilt) {
      const spec = Math.max(0, nx * -0.4 + ny * -0.53 + inv * 0.75);
      v = v * 1.35 + (gilt ? 0.75 : 0.95) * spec ** 14 - 0.08;
    }
    if (v < 0) {
      // Shade is cool and a little violet: it multiplies.
      const q = Math.min(0.72, -v * 1.05);
      D[j] = 255 - 215 * q;
      D[j + 1] = 255 - 222 * q;
      D[j + 2] = 255 - 176 * q;
    } else {
      D[j] = D[j + 1] = D[j + 2] = 255;
      G[j] = 255;
      G[j + 1] = 238;
      G[j + 2] = 200;
      G[j + 3] = Math.min(200, v * 215);
    }
    D[j + 3] = 255;
  }
  sx.putImageData(dark, 0, 0);
  const over = canvasOf(n);
  over.getContext('2d')!.putImageData(glow, 0, 0);
  const out = 1 / k, m = Math.ceil(line) + 2;
  const L = Math.max(0, Math.floor(x0 * out) - m), Tt = Math.max(0, Math.floor(y0 * out) - m);
  return { shade: small, light: over, box: [L, Tt, Math.min(side, Math.ceil((x1 + 1) * out) + m) - L, Math.min(side, Math.ceil((y1 + 1) * out) + m) - Tt] };
}

/**
 * Paints a piece in flat colours at `u` pixels to a tile, then finishes it the way every piece is finished:
 * lit from the top left (see above), and a thin line all the way round in a dark of its own colours.
 */
function finish(u: number, half: number, paint: (p: Pen) => void, ink: string, light: Light, line: number): { img: HTMLCanvasElement; box: [number, number, number, number] } {
  const pad = Math.ceil(line) + 2;
  const side = Math.ceil(half * 2 * u) + pad * 2;

  const raw = canvasOf(side), rx = raw.getContext('2d')!;
  rx.translate(side / 2, side / 2);
  rx.scale(u, u);
  rx.lineCap = 'round';
  rx.lineJoin = 'round';
  paint(new Pen(rx));
  rx.setTransform(1, 0, 0, 1, 0, 0);

  if (light === 'bare') return { img: raw, box: [0, 0, side, side] };

  // The outline: the piece itself, spread a little every way and darkened. A blue coat is edged in dark blue
  // and a green one in dark green, where one ink for everything made stickers of them.
  const img = canvasOf(side), ix = img.getContext('2d')!, w = line * 0.8;
  for (let i = 0; i < 10; i++) ix.drawImage(raw, Math.cos((i / 10) * TAU) * w, Math.sin((i / 10) * TAU) * w);
  ix.globalCompositeOperation = 'source-atop';
  ix.globalAlpha = 0.8;
  ix.fillStyle = ink;
  ix.fillRect(0, 0, side, side);
  ix.globalAlpha = 1;
  ix.globalCompositeOperation = 'source-over';

  const l = light === 'flat' ? null : lit(raw, side, u, light, line);
  if (l) {
    const k = Math.min(1, LIT_U / u);
    const body = canvasOf(side), bx = body.getContext('2d')!;
    bx.drawImage(raw, 0, 0);
    bx.imageSmoothingEnabled = true;
    bx.imageSmoothingQuality = 'high';
    const across = l.shade.width / k;
    bx.globalCompositeOperation = 'multiply';
    bx.drawImage(l.shade, 0, 0, across, across);
    bx.globalCompositeOperation = 'soft-light';
    bx.drawImage(l.light, 0, 0, across, across);
    bx.globalCompositeOperation = 'screen';
    bx.globalAlpha = 0.34;
    bx.drawImage(l.light, 0, 0, across, across);
    bx.globalAlpha = 1;
    // Only where there is paint.
    bx.globalCompositeOperation = 'destination-in';
    bx.drawImage(raw, 0, 0);
    ix.drawImage(body, 0, 0);
    body.width = l.shade.width = l.light.width = 0;
  } else ix.drawImage(raw, 0, 0);
  raw.width = 0;
  return { img, box: l?.box ?? [0, 0, side, side] };
}

/** Zoom is continuous; pieces are painted at steps of about two fifths and stretched the little way between. */
const bucketOf = (z: number): number => Math.pow(2, Math.round(Math.log2(Math.max(4, z)) * 2 + 0.2) / 2);

/** How long, in milliseconds, one frame may spend repainting pieces for a new zoom, and painting ones it has never had. */
const REPAINT_MS = 4, FRESH_MS = 14;
/** How long the zoom must have been still before a patient box repaints anything for it. */
const STILL_MS = 170;
/** A piece whose turn to be painted has not come yet: nothing, for a frame or two. */
let NOTHING: Sprite | null = null;
const nothing = (): Sprite => (NOTHING ??= { img: canvasOf(1), shade: canvasOf(1), u: 1, at: -1, cx: 0, cy: 0 });

export class ToyBox {
  dpr = 1;
  private cache = new Map<string, Sprite>();
  /** The size pieces are painted at just now: sprite pixels to a tile, before the phone's own scale. */
  private current = 0;
  /** This frame's own zoom. A piece asked for at a bigger zoom than this is painted that much bigger. */
  private frameZ = 0;
  private spent = 0;
  private movedAt = -1e9;
  private frames = 0;
  /** A patient box paints nothing again while the zoom is moving: a pinch is all stretching, and the sharp pictures come when the fingers rest. (A battle's camera never rests, so its box is not.) */
  patient = false;
  /** While this is set everything asked for is painted at once, however long it takes: for a scene about to open. */
  eager = false;

  /** The size pieces are painted at just now, which moves only in steps (see `begin`). */
  get size(): number {
    return this.current;
  }

  /** Call once at the top of every frame: it settles the size to paint at and opens the frame's allowance. */
  begin(z: number): void {
    this.spent = 0;
    this.frames++;
    if (z !== this.frameZ && this.frameZ > 0) this.movedAt = performance.now();
    this.frameZ = z;
    // Fingers wander while they pinch. A new size is taken only once the zoom is well clear of the old one,
    // so resting on the line between two sizes does not repaint everything back and forth.
    if (this.current === 0 || Math.abs(Math.log2(Math.max(4, z) / this.current)) > 0.34) this.current = bucketOf(z);
  }

  /**
   * The piece called `key`. `paint` draws it in tiles about its middle, inside a square reaching `half` tiles
   * each way; it runs only when the piece is not in the box at the size the zoom wants.
   *
   * Painting is the slow part, and a pinch asks for every piece on screen again at once. So a frame repaints
   * only what it has time for, and until its turn comes a piece is shown from the picture it already has,
   * stretched: a touch soft for a few frames, which nobody sees, in place of a stutter, which everybody does.
   */
  get(key: string, z: number, half: number, paint: (p: Pen) => void, ink: string = PENCIL, light: Light = 'dome'): Sprite {
    if (this.current === 0) this.begin(z);
    // Asked for at more than the frame's zoom (a unit drawn larger than life: see `presence`), it is painted
    // larger too, so it stays sharp. The ratio is rounded so a piece is not repainted for a hair's difference.
    const ratio = this.frameZ > 0 ? Math.round((z / this.frameZ) * 64) / 64 : 1;
    const b = this.current, at = b * this.dpr * ratio;
    const had = this.cache.get(key);
    if (had && (had.at === at || this.spent >= REPAINT_MS || (this.patient && performance.now() - this.movedAt < STILL_MS))) return had;
    // (The first frame of all paints everything it shows: there is nothing on the screen yet to keep waiting.)
    if (!had && this.spent >= FRESH_MS && this.frames > 1 && !this.eager) return nothing();

    const t0 = performance.now();
    let u = at;
    if (half * 2 * u > 760) u = 760 / (half * 2);
    // The outline is about a pixel on the phone at the usual zoom and thickens as you zoom in.
    const { img: whole, box } = finish(u, half, paint, ink, light, Math.max(0.75, Math.min(1.7, b * 0.034)) * (u / b));
    const [left, top, w, h] = box;
    const img = canvasOf(w, h);
    img.getContext('2d')!.drawImage(whole, -left, -top);
    const made: Sprite = { img, shade: shadeOf(img), u, at, cx: whole.width / 2 - left, cy: whole.height / 2 - top };
    whole.width = 0;
    if (had) {
      had.img.width = 0;
      had.shade.width = 0;
    }
    this.cache.set(key, made);
    this.spent += performance.now() - t0;
    return made;
  }

  /** A piece on its own square of paper at a size of your choosing, for a button to show. */
  picture(across: number, half: number, paint: (p: Pen) => void, ink: string, light: Light, outline: number): HTMLCanvasElement {
    return finish(across / (half * 2), half, paint, ink, light, outline).img;
  }

  /** Stamps a piece about the origin of `x`, which the caller has moved and turned. */
  put(x: Ctx, s: Sprite, z: number, scale = 1): void {
    const k = (z / s.u) * scale;
    x.drawImage(s.img, -s.cx * k, -s.cy * k, s.img.width * k, s.img.height * k);
  }

  /** The shadow a piece casts: its own shape, in black. The caller sets how dark with `globalAlpha`. */
  cast(x: Ctx, s: Sprite, z: number, scale = 1): void {
    const k = (z / s.u) * scale;
    x.drawImage(s.shade, -s.cx * k, -s.cy * k, s.img.width * k, s.img.height * k);
  }
}

/**
 * How much larger than life a unit is drawn at a given painting size (`ToyBox.size`). At the zoom most of a
 * match is played at, a foot soldier is barely a dozen pixels across on a phone, and its shape is lost; so
 * units grow as the view pulls back, an eighth larger at the usual zoom and a fifth at the furthest before
 * they turn into markers, and are drawn true to size once you are zoomed right in. Not more: in a crowd a
 * piece much larger than the room it takes up only hides its neighbours. It goes by the
 * painting size, which moves only in steps, so a pinch does not set pieces swelling and shrinking.
 */
export function presence(size: number): number {
  return 1 + 0.2 * Math.max(0, Math.min(1, (32 - size) / 16));
}

/** What the renderer remembers about one piece from frame to frame, so that it can move like a thing with weight. */
export interface Anim {
  /** The frame it was last drawn in. */
  stamp: number;
  /** When it first appeared, in milliseconds; pieces made in sight pop into place. */
  born: number;
  /** Where it was last frame, in tiles. */
  x: number;
  y: number;
  /** How far it has travelled, in tiles: legs and treads turn with this. */
  step: number;
  /** 0 standing, 1 moving, eased. */
  go: number;
  /** The way it is travelling, and the way its weapon points, in radians, both eased. */
  head: number;
  aim: number;
  hp: number;
  /** When it was last hurt, and when a building was finished. */
  hurt: number;
  done: number;
  built: boolean;
}

/** Turns angle `a` toward `b` by the short way round, `k` of the way. */
export function turn(a: number, b: number, k: number): number {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + d * Math.min(1, k);
}

/** 0 → 1 → 0 over a shot's recoil: sharp out, slow back. */
export function kick(since: number, ms: number): number {
  if (since < 0 || since >= ms) return 0;
  const k = since / ms;
  return k < 0.18 ? k / 0.18 : 1 - (k - 0.18) / 0.82;
}

/** A rise from 0 to 1 that overshoots a little and settles: pieces popping onto the table. */
export function pop(k: number): number {
  if (k >= 1) return 1;
  if (k <= 0) return 0;
  const c = 1.70158, q = k - 1;
  return 1 + (c + 1) * q * q * q + c * q * q;
}

/** What a building painter needs to know about the building in front of it. */
export interface BuildingLook {
  kind: number;
  owner: number;
  /** Which way a Turret's gun points, and when it last fired. */
  aim: number;
  since: number;
  /** True while it is training or researching. */
  busy: boolean;
  /** A stable number for this building, so no two wave their flags in step. */
  seed: number;
  /** Eggs waiting in a Nest. */
  eggs: number;
  /** Just the piece itself, nothing moving: for plans, memories and work in progress. */
  plain: boolean;
}

/** What every painter is handed for a frame. */
export interface Stage {
  x: Ctx;
  toys: ToyBox;
  /** Pixels to a tile. */
  z: number;
  /** Milliseconds, from `performance.now()`. */
  now: number;
  /** When each piece last fired, by id. */
  fired: ReadonlyMap<number, number>;
  /** A pen on `x`, for shapes drawn fresh each frame (see `brush`). */
  pen: Pen;
}

/** Stamps a piece at a place on the screen, turned by `rot`. Call `home` when the piece is finished. */
export function stamp(st: Stage, s: Sprite, px: number, py: number, rot = 0, scale = 1): void {
  const d = st.toys.dpr, c = Math.cos(rot) * d, n = Math.sin(rot) * d;
  st.x.setTransform(c, n, -n, c, px * d, py * d);
  st.toys.put(st.x, s, st.z, scale);
}

/** The shadow of a piece on the paper: the same shape, a little down and to the right. */
export function shadow(st: Stage, s: Sprite, px: number, py: number, rot = 0, scale = 1, lift = 0.05, dark = 0.24): void {
  const d = st.toys.dpr, c = Math.cos(rot) * d, n = Math.sin(rot) * d;
  st.x.setTransform(c, n, -n, c, (px + st.z * lift * 0.8) * d, (py + st.z * lift) * d);
  const a = st.x.globalAlpha;
  st.x.globalAlpha = a * dark;
  st.toys.cast(st.x, s, st.z, scale);
  st.x.globalAlpha = a;
}

/** Moves the brush to a place and turns it, so plain shapes can be drawn in tiles about that place. */
export function brush(st: Stage, px: number, py: number, rot = 0): Pen {
  const d = st.toys.dpr, k = st.z * d, c = Math.cos(rot) * k, n = Math.sin(rot) * k;
  st.x.setTransform(c, n, -n, c, px * d, py * d);
  return st.pen;
}

/** Puts the brush back where the rest of the frame expects it. */
export function home(st: Stage): void {
  const d = st.toys.dpr;
  st.x.setTransform(d, 0, 0, d, 0, 0);
}

/** A burst of light at the end of a barrel. `k` runs 0 to 1 over the life of the flash. */
export function flash(st: Stage, px: number, py: number, rot: number, size: number, k: number): void {
  if (k >= 1) return;
  const p = brush(st, px, py, rot), s = size * (0.7 + 0.5 * k);
  st.x.globalAlpha = 1 - k * k;
  p.p('#ff9a2e', [s * 1.5, 0, s * 0.35, s * 0.42, -s * 0.1, s * 0.75, -s * 0.05, 0, -s * 0.1, -s * 0.75, s * 0.35, -s * 0.42]);
  p.o('#fff6c4', s * 0.3, 0, s * 0.42, s * 0.3);
  st.x.globalAlpha = 1;
}

/** A puff of something, soft all round: painted once in each colour. */
const PUFFS = new Map<string, HTMLCanvasElement>();
export function puff(rgb: string): HTMLCanvasElement {
  let c = PUFFS.get(rgb);
  if (!c) {
    c = canvasOf(48);
    const x = c.getContext('2d')!;
    for (const [px, py, r, a] of [[24, 24, 23, 0.5], [17, 27, 14, 0.4], [30, 20, 14, 0.42], [27, 31, 12, 0.32]] as const) {
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(0.55, `rgba(${rgb},${a * 0.5})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = g;
      x.fillRect(0, 0, 48, 48);
    }
    PUFFS.set(rgb, c);
  }
  return c;
}

/** Smoke drifting up and away, a puff at a time, spreading and thinning as it goes. */
export function smoke(st: Stage, px: number, py: number, size: number, seed: number, rgb = '232,230,226'): void {
  home(st);
  const img = puff(rgb), z = st.z;
  for (let i = 0; i < 6; i++) {
    const k = (st.now / 4200 + seed * 0.37 + i / 6) % 1, r = (0.14 + k * 0.62) * size * z;
    st.x.globalAlpha = 0.72 * (1 - k) ** 1.4 * Math.min(1, k * 9);
    st.x.drawImage(img, px + (k * k * 0.95 * size + Math.sin(k * 6 + seed + i) * 0.05) * z - r, py - k * 1.75 * size * z - r, r * 2, r * 2);
  }
  st.x.globalAlpha = 1;
}

/** A small fire, flickering. */
export function fire(st: Stage, px: number, py: number, size: number, seed: number): void {
  const p = brush(st, px, py), f = st.now / 85 + seed * 2.1;
  const h = (0.26 + 0.07 * Math.sin(f) + 0.04 * Math.sin(f * 2.3)) * size, w = (0.15 + 0.02 * Math.sin(f * 1.7)) * size;
  p.s('#e8531c', [-w, 0, -w * 0.7, -h * 0.5, Math.sin(f * 0.7) * w * 0.4, -h * 1.25, w * 0.7, -h * 0.5, w, 0, 0, w * 0.5]);
  p.s('#ffb52e', [-w * 0.6, 0, -w * 0.4, -h * 0.4, Math.sin(f * 0.9) * w * 0.3, -h * 0.85, w * 0.4, -h * 0.4, w * 0.6, 0, 0, w * 0.3]);
  p.o('#fff3b0', 0, -h * 0.12, w * 0.3, h * 0.2);
}
