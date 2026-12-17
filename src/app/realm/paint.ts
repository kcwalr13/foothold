// The Realm's ground: meadow, snow and heath, water, roads and bridges, painted once onto a sheet the screen
// then slides about under everything that stands up. Soft on purpose: the land is a wash, the things on it are inked.
import { BIO, GR, type RealmMap } from '../../realm/types';

/** Sheet pixels to a tile. */
export const PX = 40;

export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GRASS = [['#94ba63', '#88b059', '#9fc46c', '#80a952'], ['#edf2f5', '#e2eaef', '#f6f9fa', '#dde6ec'], ['#cfbb76', '#c4ad66', '#d9c682', '#baa45b']] as const;
const UNDER = ['#5f9049', '#c9d6d4', '#a99556'] as const;
const SCREE = ['#b4a77c', '#cfd6db', '#b99d64'] as const;
const CRAG = ['#958e7f', '#bcc5cc', '#a4876a'] as const;
const SHORE = ['#d8ca98', '#e3eaee', '#d5bf88'] as const;
export const PARCHMENT = '#e9dcba';

/** Tiles to a side of a piece of ground. Even, so the pooled pigment (a blot to every two tiles) lines up. */
export const CHUNK = 16;
/** How far outside a piece a tile can still reach into it with a blot, a bead or a tuft. */
const REACH = 2;

/**
 * Paints a piece of the map's ground: `tw` by `th` tiles from tile (`tx0`, `ty0`). A country can be far too big
 * for one sheet (a huge one would be 26 million pixels), so the screen paints it a piece at a time as it comes
 * into view. Every tile throws dice of its own, by where it is and which coat of paint this is, so a piece is
 * the same picture whichever pieces are painted round it and in whatever order, and the joins do not show.
 */
export function paintGround(map: RealmMap, tx0 = 0, ty0 = 0, tw = map.w, th = map.h): HTMLCanvasElement {
  const { w, h, ground, biome } = map;
  const c = document.createElement('canvas');
  c.width = tw * PX;
  c.height = th * PX;
  const x = c.getContext('2d')!;
  x.translate(-tx0 * PX, -ty0 * PX);
  // The dice: thrown again from the start for every tile of every coat.
  let s = 1;
  const rnd = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const dice = (tx: number, ty: number, coat: number): void => {
    s = (Math.imul(tx + 7, 374761393) ^ Math.imul(ty + 13, 668265263) ^ Math.imul(coat + 1, 982451653)) >>> 0;
    rnd();
  };
  const at = (tx: number, ty: number): number => (tx < 0 || ty < 0 || tx >= w || ty >= h ? GR.Mountain : ground[ty * w + tx]!);
  const bio = (tx: number, ty: number): number => biome[Math.max(0, Math.min(h - 1, ty)) * w + Math.max(0, Math.min(w - 1, tx))]!;
  const dot = (cx: number, cy: number, r: number) => {
    x.beginPath();
    x.arc(cx * PX, cy * PX, r * PX, 0, Math.PI * 2);
    x.fill();
  };
  const x0 = Math.max(0, tx0 - REACH), y0 = Math.max(0, ty0 - REACH), x1 = Math.min(w, tx0 + tw + REACH), y1 = Math.min(h, ty0 + th + REACH);
  let coats = 0;
  const each = (fn: (tx: number, ty: number, g: number, b: number) => void) => {
    const coat = coats++;
    for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) {
      dice(tx, ty, coat);
      fn(tx, ty, at(tx, ty), bio(tx, ty));
    }
  };
  const jit = (k: number) => (rnd() - 0.5) * k;

  // The land itself: washes of colour laid down a blot at a time, so one kind of country runs softly into the next.
  // (Each tile's own colour goes down first, or meadow green shows through the snow of a whole region of it.)
  x.fillStyle = GRASS[0][0];
  x.fillRect(tx0 * PX, ty0 * PX, c.width, c.height);
  each((tx, ty, _g, b) => {
    x.fillStyle = GRASS[b]![0];
    x.fillRect(tx * PX, ty * PX, PX, PX);
  });
  for (let pass = 0; pass < 2; pass++) each((tx, ty, _g, b) => {
    x.globalAlpha = 0.8;
    x.fillStyle = GRASS[b]![Math.floor(rnd() * 4)]!;
    dot(tx + 0.5 + jit(0.7), ty + 0.5 + jit(0.7), 0.6 + rnd() * 0.35);
  });
  // Pigment pooling: broad lights and darks, as a wash dries. A blot to every two tiles, and two blots beyond
  // the piece on every side, so that however the browser smooths them the piece's own are smoothed alike.
  const bx0 = Math.floor(tx0 / 2) - 2, by0 = Math.floor(ty0 / 2) - 2;
  const blot = document.createElement('canvas');
  blot.width = Math.ceil(tw / 2) + 4;
  blot.height = Math.ceil(th / 2) + 4;
  const bx = blot.getContext('2d')!;
  const coat = coats++;
  for (let yy = 0; yy < blot.height; yy++) for (let xx = 0; xx < blot.width; xx++) {
    dice(bx0 + xx, by0 + yy, coat);
    const v = rnd();
    bx.fillStyle = v < 0.5 ? `rgba(40,60,20,${(0.5 - v) * 0.5})` : `rgba(255,250,220,${(v - 0.5) * 0.5})`;
    bx.fillRect(xx, yy, 1, 1);
  }
  x.globalAlpha = 1;
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(blot, bx0 * 2 * PX, by0 * 2 * PX, blot.width * 2 * PX, blot.height * 2 * PX);

  // Under the trees, on the scree, at the feet of the mountains.
  each((tx, ty, g, b) => {
    if (g !== GR.Forest && g !== GR.Rough && g !== GR.Mountain) return;
    x.fillStyle = (g === GR.Forest ? UNDER : g === GR.Rough ? SCREE : CRAG)[b]!;
    x.globalAlpha = g === GR.Forest ? 0.5 : g === GR.Rough ? 0.55 : 0.75;
    dot(tx + 0.5 + jit(0.3), ty + 0.5 + jit(0.3), 0.72);
    dot(tx + 0.5 + jit(0.6), ty + 0.5 + jit(0.6), 0.5);
  });
  x.globalAlpha = 1;

  // Water: a pale shore, an ink line, the water, and the deeps. Each is a string of beads along the tiles, with a
  // bead between neighbours so a river that steps corner to corner still runs unbroken.
  const wet = (tx: number, ty: number) => at(tx, ty) === GR.Water || at(tx, ty) === GR.Bridge;
  const beads = (r: number, style: (b: number) => string, alpha = 1) => {
    x.globalAlpha = alpha;
    each((tx, ty, _g, b) => {
      if (!wet(tx, ty)) return;
      x.fillStyle = style(b);
      dot(tx + 0.5, ty + 0.5, r);
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]] as const) if (wet(tx + dx, ty + dy)) dot(tx + 0.5 + dx / 2, ty + 0.5 + dy / 2, r * (dx !== 0 && dy !== 0 ? 0.86 : 1));
    });
    x.globalAlpha = 1;
  };
  beads(0.84, (b) => SHORE[b]!, 0.9);
  beads(0.69, () => '#2f4f66');
  beads(0.64, () => '#62a3cb');
  // The deeps: darker pools here and there, well inside the banks, never in rows.
  each((tx, ty) => {
    if (at(tx, ty) !== GR.Water) return;
    let inside = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (wet(tx + dx, ty + dy)) inside++;
    x.globalAlpha = 0.32;
    x.fillStyle = '#3f7aa8';
    if (inside >= 2) dot(tx + 0.5 + jit(0.5), ty + 0.5 + jit(0.5), 0.28 + rnd() * 0.2);
    if (inside === 4) dot(tx + 0.5 + jit(0.8), ty + 0.5 + jit(0.8), 0.4 + rnd() * 0.25);
  });
  x.globalAlpha = 1;
  // Light on the water.
  x.strokeStyle = 'rgba(255,255,255,0.5)';
  x.lineWidth = 1.4;
  x.lineCap = 'round';
  each((tx, ty) => {
    if (at(tx, ty) !== GR.Water) return;
    for (let i = 0; i < 2; i++) {
      const cx = (tx + 0.5 + jit(0.7)) * PX, cy = (ty + 0.5 + jit(0.7)) * PX, len = 4 + rnd() * 7;
      x.beginPath();
      x.moveTo(cx - len, cy);
      x.quadraticCurveTo(cx, cy - 2.5, cx + len, cy);
      x.stroke();
    }
  });

  // Roads: trodden earth, a darker edge, a paler crown, and they wander a little. Only those that come near.
  x.lineJoin = 'round';
  const trace = (road: readonly { x: number; y: number }[]) => {
    x.beginPath();
    x.moveTo(road[0]!.x * PX, road[0]!.y * PX);
    for (let i = 1; i + 1 < road.length; i++) {
      const p = road[i]!, q = road[i + 1]!;
      x.quadraticCurveTo(p.x * PX, p.y * PX, ((p.x + q.x) / 2) * PX, ((p.y + q.y) / 2) * PX);
    }
    const last = road[road.length - 1]!;
    x.lineTo(last.x * PX, last.y * PX);
  };
  const near = map.roads.filter((_, i) => {
    const b = boundsOf(map)[i]!;
    return b[0] < tx0 + tw + 1 && b[2] > tx0 - 1 && b[1] < ty0 + th + 1 && b[3] > ty0 - 1;
  });
  for (const [width, colour] of [[0.5, 'rgba(96,74,44,0.32)'], [0.36, '#d9c491'], [0.15, 'rgba(255,246,222,0.45)']] as const) {
    x.lineWidth = width * PX;
    x.strokeStyle = colour;
    for (const road of near) {
      trace(road);
      x.stroke();
    }
  }
  x.fillStyle = 'rgba(110,88,56,0.5)';
  const grit = coats++;
  for (const road of near) for (const p of road) {
    dice(Math.floor(p.x), Math.floor(p.y), grit);
    for (let i = 0; i < 3; i++) dot(p.x + jit(0.5), p.y + jit(0.3), 0.022);
  }

  // Bridges: planks across the water, a rail either side, lying the way the road runs. One on the middle tile
  // of the map is stone.
  each((tx, ty, g) => {
    if (g !== GR.Bridge) return;
    const stone = tx === (w - 1) / 2 && ty === (h - 1) / 2;
    // The road runs north and south where the water is to east and west of it.
    const upright = at(tx - 1, ty) === GR.Water && at(tx + 1, ty) === GR.Water && at(tx, ty - 1) !== GR.Water && at(tx, ty + 1) !== GR.Water;
    x.save();
    x.translate((tx + 0.5) * PX, (ty + 0.5) * PX);
    if (upright) x.rotate(Math.PI / 2);
    const l = -0.72 * PX, t = -0.3 * PX, bw = 1.44 * PX, bh = 0.6 * PX;
    x.fillStyle = 'rgba(30,40,50,0.3)';
    x.fillRect(l + 2, t + 5, bw, bh);
    x.fillStyle = stone ? '#bfb8a6' : '#a9794a';
    x.fillRect(l, t, bw, bh);
    x.strokeStyle = stone ? 'rgba(80,72,60,0.55)' : 'rgba(70,44,22,0.6)';
    x.lineWidth = 1;
    for (let i = 1; i < 9; i++) {
      x.beginPath();
      x.moveTo(l + (bw * i) / 9, t);
      x.lineTo(l + (bw * i) / 9, t + bh);
      x.stroke();
    }
    x.fillStyle = stone ? '#8f8878' : '#6d4526';
    x.fillRect(l, t - 2, bw, 4);
    x.fillRect(l, t + bh - 2, bw, 4);
    x.restore();
  });

  // Small things: tufts and flowers in the meadow, drifts in the snow, dry grass and stones on the heath.
  x.lineWidth = 1.1;
  each((tx, ty, g, b) => {
    if (g !== GR.Open && g !== GR.Forest) return;
    const n = g === GR.Forest ? 1 : 3;
    for (let i = 0; i < n; i++) {
      if (rnd() > 0.3) continue;
      const cx = (tx + rnd()) * PX, cy = (ty + rnd()) * PX;
      if (b === BIO.Snow) {
        x.strokeStyle = 'rgba(140,165,190,0.55)';
        x.beginPath();
        x.moveTo(cx - 6, cy);
        x.quadraticCurveTo(cx, cy - 3.5, cx + 7, cy + 0.5);
        x.stroke();
        continue;
      }
      x.strokeStyle = b === BIO.Heath ? 'rgba(128,100,44,0.6)' : 'rgba(62,104,40,0.55)';
      x.beginPath();
      const big = 0.6 + rnd() * 0.7;
      for (const dx of rnd() < 0.5 ? [-2.5, 0, 2.5] : [-1.5, 1.5]) {
        x.moveTo(cx + dx * big, cy);
        x.lineTo(cx + dx * 1.7 * big, cy - (4.5 + rnd() * 2) * big);
      }
      x.stroke();
      if (b === BIO.Meadow && rnd() < 0.22) {
        x.fillStyle = ['#fff7df', '#f6d55c', '#f2a3b3', '#ffffff'][Math.floor(rnd() * 4)]!;
        for (let k = 0; k < 4; k++) dot(cx / PX + jit(0.35), cy / PX + jit(0.3), 0.028);
      }
    }
  });

  // The grain of the paper over it all: a sheet of fine specks, laid as a pattern from the map's own corner, so
  // it runs on from one piece to the next. (It was thrown a pixel at a time, the whole picture read out and put
  // back: a fifth of the cost of a piece here, and more where the picture lives on a graphics chip.)
  x.fillStyle = x.createPattern(grain(), 'repeat')!;
  x.fillRect(tx0 * PX, ty0 * PX, c.width, c.height);
  // And the piece is finished now, as a picture: one pixel read back makes the browser do all of the above once.
  // (A browser without a graphics chip may otherwise keep a piece as the list of its several thousand strokes
  // and make every one of them again each time the piece is put on the screen: the touch tests ran at half
  // speed on the machine that ships the build.)
  x.getImageData(0, 0, 1, 1);
  return c;
}

/** Paper grain: a square of specks, a little darker or a little lighter than what they lie on. Made once. */
let GRAIN: HTMLCanvasElement | null = null;
function grain(): HTMLCanvasElement {
  if (GRAIN) return GRAIN;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!, id = x.createImageData(256, 256), px = id.data, rnd = seeded(4242);
  for (let i = 0; i < px.length; i += 4) {
    const v = rnd() * 2 - 1, light = v > 0;
    px[i] = px[i + 1] = light ? 255 : 0;
    px[i + 2] = light ? 245 : 0;
    px[i + 3] = Math.round(Math.abs(v) * (light ? 17 : 13));
  }
  x.putImageData(id, 0, 0);
  return (GRAIN = c);
}

/** The corners of the box each road of a map lies in, worked out once: [left, top, right, bottom], in tiles. */
const BOUNDS = new WeakMap<RealmMap, [number, number, number, number][]>();
function boundsOf(map: RealmMap): [number, number, number, number][] {
  let b = BOUNDS.get(map);
  if (!b) {
    b = map.roads.map((road) => {
      let l = 1e9, t = 1e9, r = -1e9, d = -1e9;
      for (const p of road) [l, t, r, d] = [Math.min(l, p.x), Math.min(t, p.y), Math.max(r, p.x), Math.max(d, p.y)];
      return [l, t, r, d];
    });
    BOUNDS.set(map, b);
  }
  return b;
}

/** The colour a piece of ground is, more or less, for the moment before it has been painted. */
export function groundTint(map: RealmMap, tx: number, ty: number): string {
  return GRASS[map.biome[Math.max(0, Math.min(map.h - 1, ty)) * map.w + Math.max(0, Math.min(map.w - 1, tx))]!]![0];
}

/**
 * The ground of a map as the screen keeps it: pieces painted as they come into view, one to a frame, and
 * the ones longest out of sight let go when there are more than a phone has room for.
 */
export class GroundSheet {
  private readonly pieces = new Map<number, { c: HTMLCanvasElement; used: number }>();
  private readonly cols: number;
  private readonly rows: number;
  private frame = 0;
  /** Whether the last frame had a piece in view that is not painted yet: the screen should be drawn again. */
  wanting = false;
  /** How many pieces are kept just now. */
  get kept(): number {
    return this.pieces.size;
  }

  constructor(private readonly map: RealmMap) {
    this.cols = Math.ceil(map.w / CHUNK);
    this.rows = Math.ceil(map.h / CHUNK);
  }

  private piece(cx: number, cy: number): HTMLCanvasElement {
    const c = paintGround(this.map, cx * CHUNK, cy * CHUNK, Math.min(CHUNK, this.map.w - cx * CHUNK), Math.min(CHUNK, this.map.h - cy * CHUNK));
    this.pieces.set(cy * this.cols + cx, { c, used: this.frame });
    return c;
  }

  /**
   * Draws what of the ground is in view: the map's corner is at (`ox`, `oy`) on a screen `vw` by `vh`, a tile is
   * `z` across, and `dpr` is the device's pixels to one of the screen's (pieces are laid edge to edge on whole
   * device pixels, or a hair of parchment shows between them). `most` is how many pieces may be painted this
   * frame; the first frame paints all it needs.
   */
  draw(x: CanvasRenderingContext2D, ox: number, oy: number, z: number, vw: number, vh: number, dpr: number, most = 1): void {
    const first = this.frame++ === 0;
    const c0 = Math.max(0, Math.floor(-ox / z / CHUNK)), c1 = Math.min(this.cols - 1, Math.floor((vw - ox) / z / CHUNK));
    const r0 = Math.max(0, Math.floor(-oy / z / CHUNK)), r1 = Math.min(this.rows - 1, Math.floor((vh - oy) / z / CHUNK));
    const px = (v: number): number => Math.round(v * dpr) / dpr;
    let painted = 0;
    this.wanting = false;
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const tw = Math.min(CHUNK, this.map.w - cx * CHUNK), th = Math.min(CHUNK, this.map.h - cy * CHUNK);
      const l = px(ox + cx * CHUNK * z), t = px(oy + cy * CHUNK * z), r = px(ox + (cx * CHUNK + tw) * z), b = px(oy + (cy * CHUNK + th) * z);
      const had = this.pieces.get(cy * this.cols + cx);
      if (had) had.used = this.frame;
      else if (!first && painted >= most) {
        // Not yet: its colour, more or less, and the picture next frame.
        this.wanting = true;
        x.fillStyle = groundTint(this.map, cx * CHUNK + (tw >> 1), cy * CHUNK + (th >> 1));
        x.fillRect(l, t, r - l, b - t);
        continue;
      }
      const c = had?.c ?? (painted++, this.piece(cx, cy));
      x.drawImage(c, l, t, r - l, b - t);
    }
    // With a frame to spare, one of the pieces just out of view, so that sliding the map finds them ready.
    if (painted === 0 && !this.wanting) {
      ring: for (let cy = Math.max(0, r0 - 1); cy <= Math.min(this.rows - 1, r1 + 1); cy++) for (let cx = Math.max(0, c0 - 1); cx <= Math.min(this.cols - 1, c1 + 1); cx++) {
        const had = this.pieces.get(cy * this.cols + cx);
        if (had) had.used = this.frame;
        else if (this.frame % 4 === 0) {
          this.piece(cx, cy);
          break ring;
        }
      }
    }
    // Room for what is in view, the ring round it, and a few more.
    const room = Math.max(24, (c1 - c0 + 3) * (r1 - r0 + 3) + 6);
    while (this.pieces.size > room) {
      let old = -1, age = this.frame;
      for (const [k, p] of this.pieces) if (p.used < age) [old, age] = [k, p.used];
      if (old < 0) break;
      this.pieces.delete(old);
    }
  }
}

/** A small square of parchment to tile over country nobody has seen. */
export function parchment(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const rnd = seeded(99);
  x.fillStyle = PARCHMENT;
  x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    x.fillStyle = rnd() < 0.5 ? `rgba(120,96,60,${0.03 + rnd() * 0.05})` : `rgba(255,250,235,${0.04 + rnd() * 0.06})`;
    x.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
  }
  return c;
}
