// The country nobody has seen, as an old map of it lying over the world: aged parchment with a burnt edge that
// casts a shadow on the ground beside it, and the lie of the land sketched on it in brown ink. The sketch says
// what every scout knows already (mountains, woods, water: what roads are planned by), and nothing of what
// stands there. What has been seen and is out of sight just now lies in a little blue shade.
import { hashAt, seeded } from './noise';
import { GR, type RealmMap } from '../../realm/types';

/** Fog pixels to a tile: few, since fog is all soft edges. */
const PX = 8;
const N = 256;

/** Noise that comes round again every 256 fog pixels: [0] for the torn edge, [1] for the stains in the paper. */
let NOISE: [Float32Array, Float32Array] | null = null;
function noise(): [Float32Array, Float32Array] {
  if (NOISE) return NOISE;
  const make = (seed: number, cells: readonly (readonly [number, number])[]) => {
    const t = new Float32Array(N * N), r = seeded(seed);
    for (const [cell, amp] of cells) {
      const m = N / cell, g = Float32Array.from({ length: m * m }, () => r() * 2 - 1);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), a = gx - x0, b = gy - y0;
        const fx = a * a * (3 - 2 * a), fy = b * b * (3 - 2 * b), at = (i: number, j: number) => g[(j % m) * m + (i % m)]!;
        t[y * N + x]! += amp * ((at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy);
      }
    }
    return t;
  };
  return (NOISE = [make(91, [[8, 0.5], [4, 0.34], [2, 0.2]]), make(17, [[64, 0.6], [32, 0.4], [8, 0.18], [2, 0.12]])]);
}

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const SEPIA = 'rgba(88, 56, 26, 0.8)', SEPIA_L = 'rgba(88, 56, 26, 0.42)', PAPER = 'rgba(203, 180, 134, 0.92)';

/** The map-maker's signs, each a small picture 1.5 tiles across: four mountains, three woods, two of water. */
let SIGNS: HTMLCanvasElement[] | null = null;
function signs(): HTMLCanvasElement[] {
  if (SIGNS) return SIGNS;
  const U = 84, out: HTMLCanvasElement[] = [];
  const make = (fn: (x: CanvasRenderingContext2D, r: () => number) => void, seed: number) => {
    const c = document.createElement('canvas');
    c.width = c.height = Math.round(U * 1.5);
    const x = c.getContext('2d')!;
    x.translate(c.width / 2, c.height * 0.8);
    x.scale(U, U);
    x.lineCap = x.lineJoin = 'round';
    fn(x, seeded(seed));
    out.push(c);
  };
  for (let v = 0; v < 4; v++) make((x, r) => {
    // A peak in outline, hatched down the side away from the light.
    const h = 0.82 + r() * 0.2, top = (r() - 0.5) * 0.16, l = -0.52 - r() * 0.1, rt = 0.52 + r() * 0.1;
    const left: [number, number][] = [[l, 0]], right: [number, number][] = [];
    for (let i = 1; i < 6; i++) left.push([l + (top - l) * (i / 6) + (r() - 0.5) * 0.05, -h * (i / 6) ** 1.15 + (r() - 0.5) * 0.04]);
    for (let i = 1; i < 6; i++) right.push([top + (rt - top) * (i / 6) + (r() - 0.5) * 0.05, -h * (1 - i / 6) ** 1.1 + (r() - 0.5) * 0.04]);
    right.push([rt, 0]);
    x.beginPath(); x.moveTo(l, 0); for (const [a, b] of left) x.lineTo(a, b); x.lineTo(top, -h); for (const [a, b] of right) x.lineTo(a, b);
    x.fillStyle = PAPER; x.fill();
    x.strokeStyle = SEPIA; x.lineWidth = 0.034; x.stroke();
    x.lineWidth = 0.02;
    for (let i = 0; i < 6; i++) { const [a, b] = right[i]!, k = 0.12 + r() * 0.16; x.beginPath(); x.moveTo(a - 0.01, b + 0.02); x.lineTo(a - k * 0.75, b + k * 1.5 > -0.02 ? -0.02 : b + k * 1.5); x.stroke(); }
    x.strokeStyle = SEPIA_L;
    x.beginPath(); x.moveTo(top, -h); x.lineTo(top - 0.04, -h * 0.72); x.lineTo(top + 0.05, -h * 0.5); x.lineTo(top - 0.02, -h * 0.28); x.stroke();
  }, 300 + v);
  for (let v = 0; v < 3; v++) make((x, r) => {
    // A few trees, round-headed or pointed, each with its shade.
    for (const [cx, cy] of [[-0.3, -0.26], [0.24, -0.3], [-0.02, -0.04], [0.4, 0.0], [-0.42, 0.04]].slice(0, 3 + v)) {
      const s = 0.2 + r() * 0.05, a = cx! + (r() - 0.5) * 0.08, b = cy!;
      x.strokeStyle = SEPIA; x.fillStyle = PAPER; x.lineWidth = 0.028;
      x.beginPath(); x.moveTo(a, b); x.lineTo(a, b - s * 0.8); x.stroke();
      x.beginPath();
      if ((v + Math.floor(r() * 2)) % 2) { x.moveTo(a - s * 0.72, b - s * 0.45); x.lineTo(a, b - s * 2.3); x.lineTo(a + s * 0.72, b - s * 0.45); x.closePath(); } else for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI * 2; x.arc(a + Math.cos(t) * s * 0.55, b - s * 1.25 + Math.sin(t) * s * 0.48, s * 0.42, t - 1.1, t + 1.1); }
      x.fill(); x.stroke();
      x.lineWidth = 0.016;
      for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(a + s * (0.2 + i * 0.14), b - s * (1.6 - i * 0.24)); x.lineTo(a + s * (0.02 + i * 0.16), b - s * (0.8 - i * 0.08)); x.stroke(); }
    }
  }, 330 + v);
  for (let v = 0; v < 2; v++) make((x, r) => {
    x.strokeStyle = 'rgba(58, 84, 98, 0.62)'; x.lineWidth = 0.032;
    for (let j = 0; j < 3; j++) { const y = -0.52 + j * 0.27, o = (r() - 0.5) * 0.3; x.beginPath(); for (let i = 0; i <= 12; i++) { const a = -0.34 + o + i * 0.056, b = y + Math.sin(i * 1.05 + v) * 0.03; if (i) x.lineTo(a, b); else x.moveTo(a, b); } x.stroke(); }
  }, 350 + v);
  return (SIGNS = out);
}

export class FogSheet {
  private readonly c = document.createElement('canvas');
  private readonly x: CanvasRenderingContext2D;
  /** What is painted just now. */
  private seen: Uint8Array | null = null;
  private vis: Uint8Array | null = null;

  constructor(private readonly map: RealmMap) {
    this.c.width = (map.w - 1) * PX;
    this.c.height = (map.h - 1) * PX;
    this.x = this.c.getContext('2d')!;
  }

  /** Paints again whatever has changed since the last time, and nothing else: a hero's step lifts a few tiles of it. */
  update(seen: Uint8Array, vis: Uint8Array): void {
    const { w, h } = this.map;
    let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1;
    if (this.seen && this.vis) {
      x0 = w; y0 = h; x1 = -1; y1 = -1;
      for (let i = 0; i < w * h; i++) if (this.seen[i] !== seen[i] || this.vis[i] !== vis[i]) {
        const x = i % w, y = (i / w) | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
      if (x1 < 0) return;
    }
    this.seen = Uint8Array.from(seen);
    this.vis = Uint8Array.from(vis);
    const L = Math.max(0, (x0 - 1) * PX), T = Math.max(0, (y0 - 1) * PX), R = Math.min(this.c.width, (x1 + 1) * PX), B = Math.min(this.c.height, (y1 + 1) * PX);
    if (R > L && B > T) this.paint(L, T, R - L, B - T);
  }

  private paint(L: number, T: number, W: number, H: number): void {
    const { w } = this.map, img = this.x.createImageData(W, H), d = img.data, [edge, stain] = noise(), seen = this.seen!, vis = this.vis!;
    for (let py = 0; py < H; py++) {
      const ty = (T + py + 0.5) / PX, iy = Math.floor(ty), fy = ty - iy, ny = ((T + py) & (N - 1)) * N;
      for (let px = 0; px < W; px++) {
        const tx = (L + px + 0.5) / PX, ix = Math.floor(tx), fx = tx - ix, i = iy * w + ix;
        const a = seen[i] === 1 ? 0 : 1, b = seen[i + 1] === 1 ? 0 : 1, c = seen[i + w] === 1 ? 0 : 1, e = seen[i + w + 1] === 1 ? 0 : 1;
        const da = a === 0 && vis[i] === 0 ? 1 : 0, db = b === 0 && vis[i + 1] === 0 ? 1 : 0, dc = c === 0 && vis[i + w] === 0 ? 1 : 0, de = e === 0 && vis[i + w + 1] === 0 ? 1 : 0;
        const o = (py * W + px) * 4, un = a + b + c + e, dm = da + db + dc + de;
        if (un === 0 && dm === 0) continue;
        const g00 = (1 - fx) * (1 - fy), g10 = fx * (1 - fy), g01 = (1 - fx) * fy, g11 = fx * fy;
        const n = ny + ((L + px) & (N - 1));
        // How deep in the unknown this point is, its edge torn by the noise; then the sheet, and the shadow it casts.
        const v = a * g00 + b * g10 + c * g01 + e * g11 + edge[n]! * 0.34;
        const k = un === 0 ? 0 : un === 4 ? 1 : smooth(0.44, 0.54, v), cast = un === 0 ? 0 : 0.55 * smooth(0.02, 0.46, v);
        const dim = 0.34 * (da * g00 + db * g10 + dc * g01 + de * g11);
        const under = 1 - (1 - dim) * (1 - cast), A = 1 - (1 - under) * (1 - k);
        if (A <= 0.004) continue;
        const s = stain[n]!, burn = un === 4 ? 0 : 1 - smooth(0.54, 0.94, v), lip = un === 4 ? 0 : Math.max(0, 1 - Math.abs(v - 0.62) * 9) * 0.22;
        const m = 1 + s * 0.13 + lip - burn * 0.66;
        // Colours laid over one another, then taken back out of their own strength.
        const pr = Math.min(255, 207 * m), pg = Math.min(255, (183 - burn * 22) * m), pb = Math.min(255, (137 - burn * 38) * m);
        const q = ((1 - k) * dim * (1 - cast)) / A, kk = k / A;
        d[o] = pr * kk + 16 * q;
        d[o + 1] = pg * kk + 22 * q;
        d[o + 2] = pb * kk + 48 * q;
        d[o + 3] = A * 255;
      }
    }
    this.x.putImageData(img, L, T);
  }

  /** Lays the sheet over the map: `ox`, `oy` is the map's corner on the screen, `z` pixels to a tile. */
  draw(x: CanvasRenderingContext2D, ox: number, oy: number, z: number, vw: number, vh: number): void {
    const { w, h, ground } = this.map, seen = this.seen!;
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'low';
    // From the middle of the first tile to the middle of the last: the map's outermost ring is its frame.
    const l = ox + 0.5 * z, t = oy + 0.5 * z, W = (w - 1) * z, H = (h - 1) * z;
    // Only the part in view is stretched.
    const sx0 = Math.max(0, Math.floor(((0 - l) / z) * PX) - 1), sy0 = Math.max(0, Math.floor(((0 - t) / z) * PX) - 1);
    const sx1 = Math.min(this.c.width, Math.ceil(((vw - l) / z) * PX) + 1), sy1 = Math.min(this.c.height, Math.ceil(((vh - t) / z) * PX) + 1);
    if (sx1 > sx0 && sy1 > sy0) x.drawImage(this.c, sx0, sy0, sx1 - sx0, sy1 - sy0, l + (sx0 / PX) * z, t + (sy0 / PX) * z, ((sx1 - sx0) / PX) * z, ((sy1 - sy0) / PX) * z);

    const S = signs(), size = 1.5 * z;
    const tx0 = Math.max(1, Math.floor(-ox / z) - 1), tx1 = Math.min(w - 2, Math.ceil((vw - ox) / z) + 1), ty0 = Math.max(1, Math.floor(-oy / z) - 1), ty1 = Math.min(h - 2, Math.ceil((vh - oy) / z) + 1);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const i = ty * w + tx, g = ground[i]!;
      if (seen[i] === 1 || (g !== GR.Mountain && g !== GR.Forest && g !== GR.Water)) continue;
      // Not on the torn edge, and not on every tile of a range: a map-maker leaves room.
      if (seen[i - 1] === 1 || seen[i + 1] === 1 || seen[i - w] === 1 || seen[i + w] === 1) continue;
      const r = hashAt(tx, ty, 5);
      if (r > (g === GR.Mountain ? 0.62 : g === GR.Forest ? 0.6 : 0.5)) continue;
      const q = hashAt(tx, ty, 9), img = S[g === GR.Mountain ? Math.floor(q * 4) : g === GR.Forest ? 4 + Math.floor(q * 3) : 7 + Math.floor(q * 2)]!;
      const k = size * (g === GR.Mountain ? 0.86 + hashAt(tx, ty, 11) * 0.3 : 0.9);
      x.drawImage(img, ox + (tx + 0.5 + (hashAt(tx, ty, 13) - 0.5) * 0.3) * z - k / 2, oy + (ty + 0.86 + (hashAt(tx, ty, 15) - 0.5) * 0.2) * z - k * 0.8, k, k);
    }

    // The frame: past the edge of the map there is the table it lies on.
    if (l > 0 || t > 0 || l + W < vw || t + H < vh) {
      x.fillStyle = '#1a110b';
      if (l > 0) x.fillRect(0, 0, l, vh);
      if (t > 0) x.fillRect(0, 0, vw, t);
      if (l + W < vw) x.fillRect(l + W, 0, vw - l - W, vh);
      if (t + H < vh) x.fillRect(0, t + H, vw, vh - t - H);
      x.strokeStyle = '#6b4a26';
      x.lineWidth = Math.max(3, z * 0.14);
      x.strokeRect(l, t, W, H);
      x.strokeStyle = 'rgba(233, 201, 128, 0.7)';
      x.lineWidth = Math.max(1, z * 0.03);
      x.strokeRect(l + z * 0.14, t + z * 0.14, W - z * 0.28, H - z * 0.28);
    }
  }
}
