// Portraits: a hero's head and shoulders, painted as an oil sketch is. Unlike everything else in the game these are
// not lit by the toy box: each is a square of its own, dark behind, with its shading airbrushed on (a blurred shape
// is a shape's shadow, cast from off the canvas: `soft`), its hair laid in strand by strand.
// Units: the square is two across about (0, 0), y down. The light is up on the left.
import { tone } from './folk';
import { seeded } from './noise';
import { bannerOf, type Banner } from './palette';

type Ctx = CanvasRenderingContext2D;
type Pts = readonly number[];

const alpha = (c: string, a: number) => `rgba(${parseInt(c.slice(1, 3), 16)}, ${parseInt(c.slice(3, 5), 16)}, ${parseInt(c.slice(5, 7), 16)}, ${a})`;

/** A smooth curve through the points it is given. */
function curve(pts: Pts, closed: boolean): Path2D {
  const q = new Path2D(), n = pts.length / 2, at = (i: number): [number, number] => {
    const k = closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i));
    return [pts[k * 2]!, pts[k * 2 + 1]!];
  };
  q.moveTo(pts[0]!, pts[1]!);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [ax, ay] = at(i - 1), [bx, by] = at(i), [cx, cy] = at(i + 1), [dx, dy] = at(i + 2);
    q.bezierCurveTo(bx + (cx - ax) / 6, by + (cy - ay) / 6, cx - (dx - bx) / 6, cy - (dy - by) / 6, cx, cy);
  }
  if (closed) q.closePath();
  return q;
}
const shape = (...pts: number[]) => curve(pts, true);
const poly = (...pts: number[]) => { const q = new Path2D(); q.moveTo(pts[0]!, pts[1]!); for (let i = 2; i < pts.length; i += 2) q.lineTo(pts[i]!, pts[i + 1]!); q.closePath(); return q; };
const oval = (cx: number, cy: number, rx: number, ry = rx, rot = 0) => { const q = new Path2D(); q.ellipse(cx, cy, rx, ry, rot, 0, 6.2832); return q; };
/** The points turned over left for right, in the other order, to go on from the end of the first half. */
const mirrored = (pts: Pts): number[] => { const o: number[] = []; for (let i = pts.length - 2; i >= 0; i -= 2) o.push(-pts[i]!, pts[i + 1]!); return o; };

const OFF = 4000;

class Brush {
  /** `u` is pixels to a unit as things stand, the frame's own scale and all: a shadow's offset is in pixels whatever the scale. */
  constructor(readonly x: Ctx, readonly u: number) {}
  fill(q: Path2D, c: string | CanvasGradient): void { this.x.fillStyle = c; this.x.fill(q); }
  /** A shape with its edges blurred away: airbrush. */
  soft(q: Path2D, c: string, blur: number): void {
    const x = this.x;
    x.save(); x.shadowColor = c; x.shadowBlur = blur * this.u * 2; x.shadowOffsetX = OFF; x.translate(-OFF / this.u, 0); x.fillStyle = '#000'; x.fill(q); x.restore();
  }
  line(pts: Pts, w: number, c: string): void { const x = this.x; x.strokeStyle = c; x.lineWidth = w; x.stroke(curve(pts, false)); }
  softLine(pts: Pts, w: number, c: string, blur: number): void {
    const x = this.x;
    x.save(); x.shadowColor = c; x.shadowBlur = blur * this.u * 2; x.shadowOffsetX = OFF; x.translate(-OFF / this.u, 0); x.strokeStyle = '#000'; x.lineWidth = w; x.stroke(curve(pts, false)); x.restore();
  }
  within(q: Path2D, fn: () => void): void { this.x.save(); this.x.clip(q); fn(); this.x.restore(); }
  across(x0: number, y0: number, x1: number, y1: number, stops: readonly (readonly [number, string])[]): CanvasGradient {
    const g = this.x.createLinearGradient(x0, y0, x1, y1);
    for (const [t, c] of stops) g.addColorStop(t, c);
    return g;
  }
  /** Strands of hair between two guides: each runs somewhere between A and B, darker and lighter by turns. */
  strands(seed: number, A: Pts, B: Pts, n: number, c: string, w: number, stray = 0.02): void {
    const r = seeded(seed), k = A.length / 2;
    for (let i = 0; i < n; i++) {
      const t = (i + r()) / n, pts: number[] = [], jx = (r() - 0.5) * stray, jy = (r() - 0.5) * stray;
      for (let j = 0; j < k; j++) { const g = j / Math.max(1, k - 1); pts.push(A[j * 2]! + (B[j * 2]! - A[j * 2]!) * t + jx * (0.3 + g * 2) + (r() - 0.5) * stray * g, A[j * 2 + 1]! + (B[j * 2 + 1]! - A[j * 2 + 1]!) * t + jy * (0.3 + g * 2)); }
      // Lit from the left: strands on that side catch it.
      const lit = 1 - Math.min(1, Math.max(0, (pts[0]! + 0.5) / 1.0)), v = 0.5 + r() * 0.62 + lit * 0.42;
      this.line(pts, w * (0.55 + r() * 0.8), alpha(tone(c, v), 0.75));
    }
  }
}

const METAL = (b: Brush, x0: number, x1: number, y = 0): CanvasGradient => b.across(x0, y - 0.15, x1, y + 0.15, [[0, '#39424d'], [0.14, '#8995a2'], [0.3, '#eef3f7'], [0.42, '#b7c1cb'], [0.62, '#66717d'], [0.86, '#2e363f'], [0.97, '#7f93aa'], [1, '#46515e']]);
const GILT = (b: Brush, x0: number, y0: number, x1: number, y1: number): CanvasGradient => b.across(x0, y0, x1, y1, [[0, '#7a4f12'], [0.25, '#f0c558'], [0.4, '#fff2b8'], [0.55, '#d79a30'], [0.8, '#75480f'], [1, '#c78c33']]);

/** What is behind them all: dark, warm where the light comes in, a breath of the side's colour on the other edge. */
function backdrop(b: Brush, team: Banner, warm: string): void {
  const x = b.x, g = x.createRadialGradient(-0.35, -0.45, 0.05, 0, 0, 1.5);
  g.addColorStop(0, warm); g.addColorStop(0.45, tone(warm, 0.45)); g.addColorStop(1, '#0b0908');
  x.fillStyle = g; x.fillRect(-1.3, -1.3, 2.6, 2.6);
  b.soft(oval(0.95, 0.1, 0.35, 0.9), alpha(team.main, 0.42), 0.3);
  const r = seeded(17);
  for (let i = 0; i < 26; i++) b.soft(oval(r() * 2 - 1, r() * 2 - 1, 0.05 + r() * 0.2, 0.02 + r() * 0.06, r() * 3), alpha(r() < 0.5 ? '#000000' : warm, 0.14), 0.05);
}

/** The last of it: the corners darkened, a grain over everything. */
function varnish(b: Brush): void {
  const x = b.x, g = x.createRadialGradient(-0.1, -0.15, 0.7, 0, 0, 1.5);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,2,6,0.82)');
  x.fillStyle = g; x.fillRect(-1, -1, 2, 2);
  const r = seeded(5);
  for (let i = 0; i < 500; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,240,215,0.05)' : 'rgba(0,0,0,0.07)'; x.fillRect(r() * 2 - 1, r() * 2 - 1, 0.012 + r() * 0.02, 0.008); }
}

/** One eye: white, iris, light in it, lids and lashes. `k` is 1 for the one on the right of the picture. */
function eye(b: Brush, cx: number, cy: number, k: number, iris: string, skin: string, s: number, dame: boolean, stern: number): void {
  const x = b.x, w = 0.083 * s, h = (dame ? 0.046 : 0.037) * s, out = k * w, drop = k === 1 ? 0.004 : 0.004;
  const q = shape(cx - out, cy + 0.012 * s, cx - out * 0.45, cy - h * 0.86, cx + out * 0.3, cy - h * (1 - stern * 0.15), cx + out, cy + drop, cx + out * 0.4, cy + h * 0.62, cx - out * 0.4, cy + h * 0.72);
  b.soft(oval(cx, cy - 0.005, w * 1.25, h * 1.7), alpha(tone(skin, 0.32), 0.6), 0.03);
  b.fill(q, '#d9d2c6');
  b.within(q, () => {
    const ix = cx + 0.006, r = 0.037 * s, g = x.createRadialGradient(ix, cy + r * 0.35, r * 0.1, ix, cy, r);
    g.addColorStop(0, tone(iris, 1.5)); g.addColorStop(0.65, iris); g.addColorStop(1, tone(iris, 0.35));
    b.fill(oval(ix, cy - 0.002, r), g);
    b.fill(oval(ix, cy - 0.002, r * 0.45), '#0a0706');
    b.soft(oval(cx, cy - h * 1.1, w * 1.1, h * 0.6), 'rgba(20,8,6,0.75)', 0.014);
    b.fill(oval(ix - r * 0.36, cy - r * 0.42, r * 0.24), '#ffffff');
    b.fill(oval(ix + r * 0.4, cy + r * 0.4, r * 0.13), 'rgba(255,255,255,0.5)');
  });
  b.line([cx - out, cy + 0.012 * s, cx - out * 0.45, cy - h * 0.86, cx + out * 0.3, cy - h * (1 - stern * 0.15), cx + out * (dame ? 1.16 : 1.0), cy + (dame ? -0.01 : 0.004)], (dame ? 0.02 : 0.015) * s, '#1c0f0a');
  b.line([cx - out * 0.9, cy + 0.02 * s, cx - out * 0.3, cy + h * 0.8, cx + out * 0.4, cy + h * 0.7, cx + out, cy + 0.006], 0.006, alpha(tone(skin, 0.35), 0.8));
  b.softLine([cx - out * 0.95, cy - 0.018 * s, cx - out * 0.3, cy - h * 1.6, cx + out * 0.5, cy - h * 1.5, cx + out * 1.1, cy - 0.01], 0.008, alpha(tone(skin, 0.4), 0.8), 0.006);
}

interface Face {
  skin: string;
  hair: string;
  iris: string;
  dame?: boolean;
  /** 0 young, 1 old. */
  age: number;
  /** How broad the head is, and how big the nose: 1 is a man of the Castle. */
  wide?: number;
  nose?: number;
  beard?: 'none' | 'stubble' | 'short' | 'full' | 'great' | 'braided';
  scar?: boolean;
  stern?: number;
}

/** A face from the front, the light on its left: everything but what is worn on the head. */
function face(b: Brush, f: Face): void {
  const W = f.wide ?? 1, N = f.nose ?? 1, S = f.skin, dk = tone(S, 0.3), sh = tone(S, 0.45), lt = tone(S, 1.45), dame = !!f.dame, st = f.stern ?? 0.5;
  const half = dame ? [0.0, -0.66, 0.2, -0.62, 0.31, -0.44, 0.325, -0.22, 0.305, -0.02, 0.245, 0.15, 0.13, 0.285, 0.0, 0.33] : [0.0, -0.66, 0.21, -0.62, 0.325, -0.44, 0.34, -0.2, 0.33, 0.0, 0.285, 0.18, 0.17, 0.32, 0.0, 0.365];
  const H = half.map((v, i) => (i % 2 ? v : v * W)), head = curve([...H, ...mirrored(H.slice(2, -2))], true);
  // Neck, in the shadow of the jaw.
  const nw = (dame ? 0.15 : 0.2) * W;
  b.fill(shape(-nw, 0.1, nw, 0.1, nw * 1.05, 0.5, nw * 1.7, 0.72, -nw * 1.7, 0.72, -nw * 1.05, 0.5), b.across(-0.25, 0, 0.25, 0, [[0, S], [0.5, tone(S, 0.72)], [1, tone(S, 0.4)]]));
  b.soft(oval(0.03, 0.36, nw * 1.35, 0.14), alpha(dk, 0.85), 0.05);
  // Ears.
  for (const k of [-1, 1]) {
    b.fill(shape(k * 0.32 * W, -0.2, k * 0.375 * W, -0.22, k * 0.395 * W, -0.12, k * 0.36 * W, 0.02, k * 0.32 * W, 0.03), k < 0 ? tone(S, 0.92) : tone(S, 0.5));
    b.softLine([k * 0.345 * W, -0.17, k * 0.37 * W, -0.12, k * 0.345 * W, -0.03], 0.012, alpha(dk, 0.7), 0.008);
  }
  b.fill(head, b.across(-0.36 * W, -0.3, 0.38 * W, 0.15, [[0, tone(S, 0.92)], [0.25, tone(S, 1.12)], [0.55, S], [0.8, tone(S, 0.72)], [1, tone(S, 0.5)]]));
  b.within(head, () => {
    // The dark side, the hollows, and the planes that catch the light.
    b.soft(poly(0.2 * W, -0.8, 0.6, -0.8, 0.6, 0.6, 0.02, 0.6, 0.15 * W, 0.26, 0.24 * W, 0.04, 0.2 * W, -0.25), alpha(sh, 0.72), 0.075);
    b.soft(shape(-0.36 * W, 0.0, -0.24 * W, 0.08, -0.19 * W, 0.24, -0.12 * W, 0.36, -0.4 * W, 0.4), alpha(sh, 0.42), 0.05);
    for (const k of [-1, 1]) b.soft(oval(k * 0.145 * W, -0.155, 0.115 * W, 0.075), alpha(dk, k < 0 ? 0.42 : 0.55), 0.045);
    b.soft(oval(-0.13 * W, -0.41, 0.15 * W, 0.1), alpha(lt, 0.5), 0.07);
    b.soft(oval(-0.2 * W, 0.0, 0.085 * W, 0.05, 0.35), alpha(lt, 0.55), 0.045);
    b.soft(oval(0.17 * W, 0.0, 0.05, 0.035, -0.35), alpha(lt, 0.2), 0.04);
    b.soft(oval(-0.03, 0.29, 0.07, 0.035), alpha(lt, 0.4), 0.035);
    // Blood under the skin.
    for (const k of [-1, 1]) b.soft(oval(k * 0.2 * W, 0.045, 0.08, 0.05), `rgba(190, 62, 44, ${dame ? 0.3 : 0.22})`, 0.05);
    b.soft(oval(0.01, 0.04, 0.05 * N, 0.05), 'rgba(196, 70, 48, 0.26)', 0.035);
    // Age: the lines that a face keeps.
    if (f.age > 0.3) {
      const a = Math.min(0.75, f.age * 0.7);
      for (const k of [-1, 1]) {
        b.softLine([k * 0.075 * W, 0.06, k * 0.125 * W, 0.12, k * 0.135 * W, 0.2], 0.012, alpha(dk, a), 0.009);
        b.softLine([k * 0.08 * W, -0.06, k * 0.15 * W, -0.045, k * 0.21 * W, -0.075], 0.01, alpha(dk, a), 0.009);
        for (const q of [-0.02, 0.012]) b.softLine([k * 0.24 * W, -0.13 + q, k * 0.29 * W, -0.145 + q * 2.4], 0.007, alpha(dk, a), 0.005);
      }
      for (const y of [-0.36, -0.415, -0.47]) b.softLine([-0.17 * W, y + 0.012, -0.05, y - 0.006, 0.07, y - 0.004, 0.18 * W, y + 0.014], 0.008, alpha(dk, a * 0.75), 0.007);
    }
    b.softLine([-0.018, -0.24, -0.012, -0.19], 0.01, alpha(dk, 0.3 + st * 0.4), 0.008);
    b.softLine([0.026, -0.24, 0.02, -0.19], 0.01, alpha(dk, 0.3 + st * 0.4), 0.008);
  });
  // The nose: a lit bridge, a shaded side, a tip, two nostrils.
  b.soft(shape(0.02, -0.19, 0.045, -0.06, 0.085 * N, 0.05, 0.065 * N, 0.09, 0.02, 0.075, 0.012, -0.06), alpha(dk, 0.62), 0.022);
  b.soft(shape(-0.018, -0.18, 0.012, -0.18, 0.018, -0.02, 0.005, 0.03, -0.022, 0.0), alpha(lt, 0.62), 0.016);
  b.soft(oval(0.01, 0.098, 0.075 * N, 0.017), alpha(dk, 0.85), 0.014);
  b.fill(shape(-0.05 * N, 0.045, -0.025 * N, 0.0, 0.01, -0.012, 0.045 * N, 0.002, 0.07 * N, 0.05, 0.04 * N, 0.08, 0.008, 0.09, -0.028 * N, 0.08), b.across(-0.06 * N, 0, 0.08 * N, 0.07, [[0, tone(S, 0.9)], [0.35, tone(S, 1.16)], [0.6, tone(S, 0.92)], [1, tone(S, 0.52)]]));
  b.soft(oval(-0.004, 0.026, 0.017 * N, 0.013), alpha('#fff4e2', 0.75), 0.011);
  for (const k of [-1, 1]) b.fill(oval(0.012 + k * 0.03 * N, 0.079, 0.0155 * N, 0.0085, k * -0.3), alpha(tone(S, 0.14), 0.85));
  for (const k of [-1, 1]) b.softLine([0.01 + k * 0.05 * N, 0.03, 0.01 + k * 0.068 * N, 0.055, 0.01 + k * 0.055 * N, 0.082], 0.008, alpha(dk, 0.7), 0.006);
  // The mouth.
  const lip = dame ? '#a8443c' : tone(S, 0.62), my = dame ? 0.178 : 0.188, mw = dame ? 0.088 : 0.1;
  b.soft(oval(0.005, my + 0.055, mw * 0.8, 0.018), alpha(dk, 0.5), 0.016);
  b.fill(shape(-mw, my, -0.035, my - 0.026, 0.002, my - 0.018, 0.04, my - 0.026, mw + 0.004, my, 0.0, my + 0.008), tone(lip, 0.72));
  b.fill(shape(-mw * 0.92, my + 0.002, 0.0, my + 0.006, mw * 0.95, my + 0.002, 0.045, my + 0.035, -0.04, my + 0.036), b.across(-0.08, 0, 0.09, 0, [[0, tone(lip, 1.12)], [0.4, tone(lip, 1.32)], [1, tone(lip, 0.66)]]));
  b.line([-mw - 0.006, my + 0.002 + (st - 0.4) * 0.02, -0.03, my - 0.001, 0.0, my + 0.004, 0.035, my - 0.001, mw + 0.01, my + 0.002 + (st - 0.4) * 0.02], 0.009, alpha(tone(S, 0.14), 0.92));
  b.soft(oval(-0.02, my + 0.022, 0.03, 0.006), 'rgba(255,235,220,0.5)', 0.006);
  // Eyes and brows.
  for (const k of [-1, 1]) eye(b, k * 0.145 * W, -0.135, k, f.iris, S, 1, dame, st);
  for (const k of [-1, 1]) {
    const thick = dame ? 0.016 : 0.032, y = -0.215 - (1 - st) * 0.014;
    b.soft(curve([k * 0.055, y + 0.03 * st, k * 0.15 * W, y - 0.018, k * 0.25 * W, y + 0.02, k * 0.15 * W, y + 0.012], true), alpha(tone(f.hair, 0.5), 0.75), 0.012);
    b.strands(k + 9, [k * 0.045, y + 0.034 * st - thick / 2, k * 0.145 * W, y - 0.02 - thick / 2, k * 0.255 * W, y + 0.022], [k * 0.05, y + 0.034 * st + thick / 2, k * 0.145 * W, y - 0.012 + thick / 2, k * 0.25 * W, y + 0.026], dame ? 16 : 30, tone(f.hair, 0.85), 0.007, 0.014);
  }
  if (f.scar) { b.softLine([-0.235 * W, -0.3, -0.19 * W, -0.12, -0.215 * W, 0.08], 0.016, 'rgba(120,34,24,0.65)', 0.007); b.line([-0.238 * W, -0.3, -0.194 * W, -0.12, -0.219 * W, 0.08], 0.006, 'rgba(255,214,190,0.75)'); }
  beard(b, f, W);
  // A cool light from behind, along the edge of the dark side.
  b.within(head, () => b.softLine([0.3 * W, -0.46, 0.335 * W, -0.2, 0.325 * W, 0.0, 0.28 * W, 0.17], 0.018, 'rgba(150,190,240,0.55)', 0.012));
}

function beard(b: Brush, f: Face, W: number): void {
  const kind = f.beard ?? 'none', c = f.hair;
  if (kind === 'none') return;
  if (kind === 'stubble') { b.soft(shape(-0.3 * W, 0.02, -0.16 * W, 0.12, 0.0, 0.13, 0.16 * W, 0.12, 0.3 * W, 0.02, 0.24 * W, 0.24, 0.0, 0.36, -0.24 * W, 0.24), alpha(tone(c, 0.45), 0.5), 0.03); return; }
  const down = kind === 'short' ? 0.47 : kind === 'full' ? 0.64 : 0.98, w = kind === 'short' ? 0.31 : kind === 'full' ? 0.34 : 0.4;
  b.soft(shape(-w * W, 0.0, -0.2 * W, 0.15, 0, 0.2, 0.2 * W, 0.15, w * W, 0.0, w * 0.96 * W, 0.3, 0.16, down, -0.16, down, -w * 0.96 * W, 0.3), 'rgba(0,0,0,0.6)', 0.05);
  b.fill(shape(-0.335 * W, -0.06, -0.29 * W, 0.08, -0.15 * W, 0.145, 0.0, 0.125, 0.15 * W, 0.145, 0.29 * W, 0.08, 0.335 * W, -0.06, w * W, 0.22, w * 0.72 * W, down * 0.78, 0.0, down, -w * 0.72 * W, down * 0.78, -w * W, 0.22), tone(c, 0.42));
  // A mouth in it.
  b.fill(shape(-0.075, 0.2, 0.0, 0.192, 0.08, 0.2, 0.0, 0.232), tone(f.skin, 0.55));
  b.line([-0.08, 0.2, 0.0, 0.204, 0.085, 0.2], 0.009, '#160b07');
  const s = kind === 'short' ? 90 : 130;
  b.strands(3, [-0.33 * W, -0.05, -w * W, 0.2, -w * 0.62 * W, down * 0.84], [0.0, 0.24, 0.0, down * 0.62, 0.0, down], s, c, 0.013, 0.05);
  b.strands(4, [0.33 * W, -0.05, w * W, 0.2, w * 0.62 * W, down * 0.84], [0.0, 0.24, 0.0, down * 0.62, 0.0, down], s, tone(c, 0.78), 0.013, 0.05);
  // The moustache, over it.
  for (const k of [-1, 1]) {
    const far = kind === 'short' ? 0.15 : 0.23, fall = kind === 'short' ? 0.24 : 0.36;
    b.soft(shape(0, 0.12, k * 0.1, 0.13, k * far * W, fall, k * 0.08, 0.2), 'rgba(0,0,0,0.5)', 0.02);
    b.strands(5 + k, [k * 0.005, 0.105, k * 0.09 * W, 0.12, k * far * W, fall], [k * 0.005, 0.165, k * 0.08 * W, 0.18, k * far * 0.8 * W, fall + 0.02], 40, tone(c, k < 0 ? 1.12 : 0.9), 0.011, 0.025);
  }
  if (kind === 'braided') for (const k of [-1, 1]) {
    const bx = k * 0.17;
    for (let i = 0; i < 6; i++) { const y = 0.5 + i * 0.078; b.fill(shape(bx - 0.062, y, bx, y - 0.04, bx + 0.062, y, bx + 0.02, y + 0.062, bx - 0.02, y + 0.062), tone(c, i % 2 ? 0.8 : 1.02)); b.line([bx - 0.055, y + 0.004, bx, y + 0.05, bx + 0.055, y + 0.004], 0.012, alpha(tone(c, 0.35), 0.9)); b.line([bx - 0.045, y - 0.008, bx - 0.01, y + 0.024], 0.008, alpha(tone(c, 1.5), 0.6)); }
    for (const y of [0.47, 0.93]) { b.fill(shape(bx - 0.07, y - 0.03, bx + 0.07, y - 0.03, bx + 0.075, y + 0.03, bx - 0.075, y + 0.03), GILT(b, bx - 0.08, y, bx + 0.08, y)); b.line([bx - 0.065, y, bx + 0.065, y], 0.008, 'rgba(70,40,5,0.7)'); }
  }
}

/** A plate over a shoulder: laps of steel with gilt edges. */
function pauldron(b: Brush, k: number, cx: number, cy: number, w: number): void {
  for (let i = 2; i >= 0; i--) {
    const y = cy + i * 0.13, r = w * (1 + i * 0.05), q = shape(k * (cx - r * 0.95), y + 0.05, k * (cx - r * 0.55), y - 0.17, k * (cx + r * 0.2), y - 0.22, k * (cx + r * 0.95), y - 0.02, k * (cx + r * 1.08), y + 0.24, k * (cx + r * 0.2), y + 0.14, k * (cx - r * 0.7), y + 0.17);
    b.soft(q, 'rgba(0,0,0,0.6)', 0.025);
    b.fill(q, k < 0 ? METAL(b, -cx - r * 1.1, -cx + r * 1.1, y) : b.across(cx - r, y, cx + r * 1.1, y + 0.2, [[0, '#98a4b0'], [0.3, '#5c6772'], [0.75, '#272e36'], [0.95, '#6d86a4'], [1, '#33404e']]));
    b.line([k * (cx - r * 0.92), y + 0.07, k * (cx - r * 0.3), y + 0.165, k * (cx + r * 0.4), y + 0.17, k * (cx + r * 1.03), y + 0.25], 0.022, k < 0 ? '#d9a540' : '#7c5718');
    b.line([k * (cx - r * 0.92), y + 0.062, k * (cx - r * 0.3), y + 0.157, k * (cx + r * 0.4), y + 0.162], 0.006, k < 0 ? '#fff0b8' : '#c59a4a');
  }
}

/** Shoulders under cloth, folds running down from the neck. */
function shoulders(b: Brush, c: string, w = 0.95, y = 0.5): void {
  const q = shape(-w - 0.15, 1.2, -w, y + 0.18, -0.52, y, -0.2, y - 0.1, 0.2, y - 0.1, 0.52, y, w, y + 0.18, w + 0.15, 1.2, 0, 1.4);
  b.fill(q, b.across(-w, 0, w, 0.3, [[0, tone(c, 0.7)], [0.25, tone(c, 1.15)], [0.5, tone(c, 0.8)], [0.8, tone(c, 0.42)], [1, tone(c, 0.3)]]));
  b.within(q, () => {
    const r = seeded(c.length + 31);
    for (let i = 0; i < 9; i++) { const t = -0.85 + i * 0.21; b.softLine([t * 0.35, y - 0.06, t * 0.8 + (r() - 0.5) * 0.1, y + 0.24, t * 1.05, 1.1], 0.03, alpha(tone(c, 0.28), 0.6), 0.02); b.softLine([t * 0.35 - 0.05, y - 0.05, t * 0.8 - 0.05, y + 0.26, t * 1.05 - 0.05, 1.1], 0.018, alpha(tone(c, 1.5), t < 0.1 ? 0.35 : 0.1), 0.014); }
  });
}

/** A cloak of the side's colour over the near shoulder, clasped with a gilt brooch. */
function cloak(b: Brush, team: Banner, fur?: string): void {
  const c = team.main, q = shape(-1.2, 1.2, -1.05, 0.62, -0.66, 0.42, -0.24, 0.4, -0.12, 0.52, -0.3, 0.84, -0.36, 1.2);
  b.soft(q, 'rgba(0,0,0,0.6)', 0.04);
  b.fill(q, b.across(-1.05, 0.5, -0.15, 0.8, [[0, tone(c, 0.5)], [0.35, tone(c, 1.12)], [0.7, tone(c, 0.7)], [1, tone(c, 0.4)]]));
  b.within(q, () => { for (const t of [-0.95, -0.78, -0.62, -0.46, -0.33]) { b.softLine([-0.2 + t * 0.12, 0.44, t * 0.86, 0.68, t, 1.2], 0.035, alpha(tone(c, 0.25), 0.75), 0.018); b.softLine([-0.23 + t * 0.12, 0.44, t * 0.86 - 0.05, 0.68, t - 0.06, 1.2], 0.016, alpha(tone(c, 1.5), 0.45), 0.012); } });
  if (fur) { b.fill(shape(-0.98, 0.58, -0.62, 0.35, -0.2, 0.33, -0.08, 0.5, -0.3, 0.56, -0.66, 0.6, -0.95, 0.78), tone(fur, 0.55)); b.strands(12, [-0.96, 0.6, -1.0, 0.7, -1.02, 0.8], [-0.12, 0.36, -0.1, 0.48, -0.1, 0.6], 110, fur, 0.014, 0.05); }
  b.soft(oval(-0.21, 0.52, 0.085), 'rgba(0,0,0,0.7)', 0.03);
  b.fill(oval(-0.22, 0.5, 0.082), GILT(b, -0.3, 0.43, -0.14, 0.58));
  b.fill(oval(-0.22, 0.5, 0.048), tone(team.main, 0.5)); b.fill(oval(-0.232, 0.486, 0.03), tone(team.main, 1.3)); b.fill(oval(-0.24, 0.476, 0.011), '#fff');
}

/** A hood: the inside dark, the cloth lit on the left, folds round the face. */
function hood(b: Brush, c: string, W = 1, trim?: string): { back(): void; front(): void } {
  const outer = shape(0.02, -0.98, 0.3 * W, -0.9, 0.5 * W, -0.6, 0.53 * W, -0.15, 0.46 * W, 0.25, 0.5 * W, 0.62, 0.0, 0.8, -0.5 * W, 0.62, -0.46 * W, 0.25, -0.53 * W, -0.15, -0.5 * W, -0.6, -0.28 * W, -0.9);
  const front = () => {
    const x = b.x, ring = new Path2D(outer), hole = [0.0, -0.64, 0.22 * W, -0.57, 0.335 * W, -0.36, 0.355 * W, -0.05, 0.3 * W, 0.24, 0.17 * W, 0.5, 0.0, 0.62];
    ring.addPath(curve([...hole, ...mirrored(hole.slice(2, -2))], true));
    // The hood's shadow on the brow.
    b.within(curve([...hole, ...mirrored(hole.slice(2, -2))], true), () => { b.softLine([-0.36 * W, 0.1, -0.35 * W, -0.36, -0.2 * W, -0.6, 0, -0.67, 0.2 * W, -0.6, 0.35 * W, -0.36, 0.37 * W, 0.2], 0.13, 'rgba(8,4,6,0.8)', 0.055); });
    x.fillStyle = b.across(-0.55 * W, -0.5, 0.55 * W, 0.2, [[0, tone(c, 0.62)], [0.16, tone(c, 1.22)], [0.36, tone(c, 0.92)], [0.62, tone(c, 0.6)], [0.88, tone(c, 0.3)], [1, tone(c, 0.55)]]);
    x.fill(ring, 'evenodd');
    x.save(); x.clip(ring, 'evenodd');
    for (const [k, a] of [[-1, 0.5], [1, 0.14]] as const) for (const q of [0.0, 0.06, 0.12]) {
      b.softLine([k * (0.02 + q * 0.4), -0.92 + q * 0.7, k * (0.36 + q) * W, -0.6 + q * 0.4, k * (0.4 + q * 0.8) * W, -0.1, k * (0.35 + q) * W, 0.34, k * (0.3 + q * 1.4) * W, 0.7], 0.026, alpha(tone(c, 0.22), 0.75), 0.016);
      b.softLine([k * (0.02 + q * 0.4), -0.945 + q * 0.7, k * (0.385 + q) * W, -0.62 + q * 0.4, k * (0.43 + q * 0.8) * W, -0.1, k * (0.38 + q) * W, 0.34], 0.012, alpha(tone(c, 1.55), a), 0.01);
    }
    x.restore();
    if (trim) { const e = [-0.29 * W, 0.26, -0.35 * W, -0.05, -0.33 * W, -0.36, -0.21 * W, -0.565, 0, -0.635, 0.21 * W, -0.565, 0.33 * W, -0.36, 0.35 * W, -0.05, 0.29 * W, 0.26]; b.line(e, 0.036, tone(trim, 0.5)); b.line(e.map((v, i) => (i % 2 ? v - 0.004 : v - 0.004)), 0.018, trim); }
  };
  return { back: () => { b.soft(outer, 'rgba(0,0,0,0.7)', 0.07); b.fill(outer, tone(c, 0.2)); }, front };
}

/** Long hair behind the shoulders. */
function locks(b: Brush, c: string, W = 1): void {
  b.fill(shape(0.0, -0.72, 0.34 * W, -0.58, 0.45 * W, -0.1, 0.48 * W, 0.4, 0.36 * W, 0.74, -0.36 * W, 0.74, -0.48 * W, 0.4, -0.45 * W, -0.1, -0.34 * W, -0.58), tone(c, 0.36));
  b.strands(21, [-0.28 * W, -0.55, -0.45 * W, -0.05, -0.47 * W, 0.4, -0.38 * W, 0.78], [-0.14 * W, -0.5, -0.3 * W, 0.0, -0.3 * W, 0.4, -0.18 * W, 0.7], 90, c, 0.015, 0.05);
  b.strands(22, [0.28 * W, -0.55, 0.45 * W, -0.05, 0.47 * W, 0.4, 0.38 * W, 0.78], [0.14 * W, -0.5, 0.3 * W, 0.0, 0.3 * W, 0.4, 0.18 * W, 0.7], 90, tone(c, 0.72), 0.015, 0.05);
}

/** Hair over the brow, parted. */
function fringe(b: Brush, c: string, W = 1): void {
  b.strands(23, [-0.04, -0.66, -0.2 * W, -0.62, -0.33 * W, -0.42, -0.355 * W, -0.05], [-0.03, -0.61, -0.14 * W, -0.5, -0.27 * W, -0.35, -0.325 * W, 0.0], 70, c, 0.015, 0.02);
  b.strands(24, [-0.02, -0.66, 0.2 * W, -0.62, 0.33 * W, -0.42, 0.355 * W, -0.05], [-0.01, -0.61, 0.15 * W, -0.48, 0.27 * W, -0.35, 0.33 * W, 0.0], 70, tone(c, 0.8), 0.015, 0.02);
}

/** An open helm: a skull of steel with a gilt brow, a nose guard, cheeks. */
function helm(b: Brush, W: number, horns: boolean, plume?: string): void {
  if (plume) {
    const P = tone(plume, 1);
    b.fill(shape(0.02, -0.86, -0.12, -1.08, -0.5, -1.02, -0.78, -0.7, -0.84, -0.3, -0.7, -0.2, -0.58, -0.5, -0.36, -0.72), tone(P, 0.35));
    b.strands(31, [0.02, -0.92, -0.2, -1.12, -0.62, -0.98, -0.9, -0.44], [-0.04, -0.82, -0.26, -0.84, -0.5, -0.66, -0.66, -0.2], 120, P, 0.024, 0.05);
  }
  if (horns) for (const k of [-1, 1]) {
    const q = shape(k * 0.36 * W, -0.5, k * 0.6 * W, -0.52, k * 0.8 * W, -0.72, k * 0.84 * W, -1.0, k * 0.7 * W, -0.84, k * 0.52 * W, -0.72, k * 0.34 * W, -0.68);
    b.soft(q, 'rgba(0,0,0,0.5)', 0.03);
    b.fill(q, k < 0 ? b.across(-0.8, -1, -0.35, -0.5, [[0, '#4d3a22'], [0.35, '#fff4d6'], [0.7, '#d9c59a'], [1, '#6e5532']]) : b.across(0.35, -0.6, 0.84, -0.9, [[0, '#8f7a52'], [0.5, '#5c4728'], [1, '#2f2212']]));
    for (let i = 0; i < 5; i++) b.softLine([k * (0.42 + i * 0.07) * W, -0.51 - i * 0.03, k * (0.42 + i * 0.06) * W, -0.7 - i * 0.03], 0.01, 'rgba(50,30,10,0.6)', 0.006);
    b.fill(shape(k * 0.33 * W, -0.47, k * 0.42 * W, -0.49, k * 0.43 * W, -0.72, k * 0.33 * W, -0.7), GILT(b, k * 0.3, -0.5, k * 0.45, -0.7));
  }
  const brow = -0.33, dome = shape(-0.385 * W, brow + 0.03, -0.4 * W, -0.52, -0.26 * W, -0.8, 0, -0.9, 0.26 * W, -0.8, 0.4 * W, -0.52, 0.385 * W, brow + 0.03, 0.2 * W, brow - 0.03, 0, brow - 0.05, -0.2 * W, brow - 0.03);
  b.softLine([-0.34 * W, brow + 0.05, 0, brow, 0.34 * W, brow + 0.05], 0.09, 'rgba(8,4,6,0.8)', 0.04);
  b.fill(dome, METAL(b, -0.42 * W, 0.42 * W, -0.55));
  b.within(dome, () => {
    b.soft(oval(-0.14 * W, -0.7, 0.07, 0.12, 0.6), 'rgba(255,255,255,0.75)', 0.035);
    b.softLine([0, -0.9, 0.01, brow], 0.045, 'rgba(20,26,34,0.65)', 0.012); b.softLine([-0.02, -0.9, -0.014, brow], 0.018, 'rgba(255,255,255,0.65)', 0.008);
    const r = seeded(8); for (let i = 0; i < 12; i++) { const x0 = (r() - 0.5) * 0.7, y0 = -0.8 + r() * 0.4; b.line([x0, y0, x0 + 0.05 + r() * 0.05, y0 + (r() - 0.5) * 0.06], 0.004, r() < 0.5 ? 'rgba(20,26,34,0.35)' : 'rgba(255,255,255,0.35)'); }
  });
  // Cheeks.
  for (const k of [-1, 1]) {
    const q = shape(k * 0.4 * W, brow - 0.02, k * 0.3 * W, brow + 0.02, k * 0.285 * W, -0.08, k * 0.235 * W, 0.1, k * 0.3 * W, 0.24, k * 0.375 * W, 0.12, k * 0.41 * W, -0.12);
    b.soft(q, 'rgba(0,0,0,0.55)', 0.025);
    b.fill(q, k < 0 ? b.across(-0.42 * W, 0, -0.23 * W, 0, [[0, '#4a5561'], [0.4, '#eaf0f5'], [1, '#8794a1']]) : b.across(0.23 * W, 0, 0.42 * W, 0, [[0, '#6b7682'], [0.6, '#2c343d'], [0.92, '#86a0c0'], [1, '#3c4a5a']]));
    b.line([k * 0.292 * W, brow + 0.03, k * 0.278 * W, -0.08, k * 0.23 * W, 0.1, k * 0.295 * W, 0.235, k * 0.37 * W, 0.12], 0.016, k < 0 ? '#d9a540' : '#80601f');
  }
  // The brow, in gold, and the guard down the nose.
  b.fill(shape(-0.036, brow - 0.06, 0.036, brow - 0.06, 0.03, -0.1, 0.034, 0.0, 0.0, 0.03, -0.034, 0.0, -0.03, -0.1), b.across(-0.04, 0, 0.045, 0, [[0, '#9fabb7'], [0.35, '#ffffff'], [0.6, '#808c98'], [1, '#2f3842']]));
  const g = [-0.4 * W, brow + 0.035, -0.2 * W, brow - 0.025, 0, brow - 0.045, 0.2 * W, brow - 0.025, 0.4 * W, brow + 0.035];
  b.softLine(g, 0.1, 'rgba(0,0,0,0.5)', 0.02);
  b.line(g, 0.082, GILTc(b)); b.line(g.map((v, i) => (i % 2 ? v - 0.026 : v)), 0.01, 'rgba(255,248,206,0.8)'); b.line(g.map((v, i) => (i % 2 ? v + 0.03 : v)), 0.012, 'rgba(66,36,4,0.8)');
  for (const x0 of [-0.27, -0.14, 0.14, 0.27]) { b.fill(oval(x0 * W, brow - 0.02 + Math.abs(x0) * 0.05, 0.017), '#6d450c'); b.fill(oval(x0 * W - 0.004, brow - 0.025 + Math.abs(x0) * 0.05, 0.01), '#fff0b8'); }
}
const GILTc = (b: Brush) => GILT(b, -0.42, 0, 0.42, 0) as unknown as string;

function jewel(b: Brush, x0: number, y0: number, r: number, c: string): void {
  b.fill(oval(x0, y0, r * 1.45), GILT(b, x0 - r * 1.4, y0 - r, x0 + r * 1.4, y0 + r));
  b.fill(oval(x0, y0, r), tone(c, 0.4)); b.soft(oval(x0 + r * 0.2, y0 + r * 0.3, r * 0.5), tone(c, 1.4), r * 0.3); b.fill(oval(x0 - r * 0.35, y0 - r * 0.35, r * 0.25), '#ffffff');
}

/** A staff beside the face, something alight at its head. */
function staff(b: Brush, x0: number, glow: string, kind: 'orb' | 'rune' | 'sun'): void {
  b.line([x0 + 0.03, 1.1, x0, -0.4], 0.07, '#24140a'); b.line([x0 + 0.015, 1.1, x0 - 0.015, -0.4], 0.026, '#8a5f38');
  b.soft(oval(x0, -0.62, 0.3), alpha(glow, 0.55), 0.18);
  if (kind === 'rune') { b.fill(poly(x0, -0.92, x0 + 0.15, -0.66, x0, -0.4, x0 - 0.15, -0.66), b.across(x0 - 0.15, 0, x0 + 0.15, 0, [[0, tone(glow, 1.5)], [0.5, tone(glow, 0.7)], [0.52, tone(glow, 0.45)], [1, tone(glow, 0.25)]])); b.line([x0 - 0.02, -0.8, x0 - 0.02, -0.54], 0.022, '#f2fdff'); b.line([x0 - 0.02, -0.78, x0 + 0.055, -0.7, x0 - 0.02, -0.63], 0.02, '#f2fdff'); }
  else {
    if (kind === 'sun') for (let i = 0; i < 10; i++) { const a = i * 0.628; b.fill(poly(x0 + Math.cos(a - 0.2) * 0.12, -0.64 + Math.sin(a - 0.2) * 0.12, x0 + Math.cos(a) * 0.24, -0.64 + Math.sin(a) * 0.24, x0 + Math.cos(a + 0.2) * 0.12, -0.64 + Math.sin(a + 0.2) * 0.12), i > 3 && i < 9 ? '#ffe48a' : '#a06a18'); }
    else for (const k of [-1, 1]) { b.line([x0, -0.38, x0 + k * 0.15, -0.5, x0 + k * 0.17, -0.7, x0 + k * 0.06, -0.86], 0.045, k < 0 ? '#c79032' : '#5e3b0c'); }
    b.fill(oval(x0, -0.64, 0.125), tone(glow, 0.45)); b.soft(oval(x0 - 0.01, -0.63, 0.07), tone(glow, 1.3), 0.03); b.soft(oval(x0 - 0.035, -0.68, 0.025), '#ffffff', 0.012);
  }
}

const HUMANS: readonly Face[] = [
  /* Sir Aldric    */ { skin: '#d99d72', hair: '#7a4d28', iris: '#5b8fc0', age: 0.45, beard: 'short', stern: 0.6 },
  /* Maren         */ { skin: '#e0a47c', hair: '#b8481e', iris: '#5fa04a', age: 0.1, dame: true, stern: 0.35 },
  /* Brother Osric */ { skin: '#c98d63', hair: '#6a5848', iris: '#7a5a36', age: 0.8, beard: 'stubble', stern: 0.2 },
  /* Lady Isolde   */ { skin: '#e8b792', hair: '#2a1d1c', iris: '#6f8fae', age: 0.15, dame: true, stern: 0.85 },
  /* Corwin        */ { skin: '#b57c55', hair: '#2c1d13', iris: '#a8762e', age: 0.4, beard: 'short', stern: 0.85, scar: true },
  /* Sister Edda   */ { skin: '#e6b28c', hair: '#c4a765', iris: '#5c8f9a', age: 0.35, dame: true, stern: 0.45 },
];

function castle(b: Brush, cls: number, owner: number): void {
  const team = bannerOf(owner), f = HUMANS[(owner === 0 ? 0 : 3) + cls]!;
  backdrop(b, team, cls === 1 ? '#5c6b3c' : cls === 2 ? '#8a7448' : '#7a6248');
  if (cls === 0) {
    if (f.dame) locks(b, f.hair);
    shoulders(b, '#4c5560', 0.92, 0.52);
    // A breastplate under a tabard, a gorget round the neck.
    const t = shape(-0.4, 0.5, 0, 0.6, 0.4, 0.5, 0.46, 1.2, -0.46, 1.2);
    b.fill(t, b.across(-0.45, 0, 0.45, 0, [[0, tone(team.main, 0.8)], [0.3, tone(team.main, 1.15)], [0.7, tone(team.main, 0.6)], [1, tone(team.main, 0.36)]]));
    b.line([-0.4, 0.54, -0.46, 1.2], 0.03, '#d9a540'); b.line([0.4, 0.54, 0.46, 1.2], 0.03, '#80601f');
    b.fill(poly(0, 0.68, 0.11, 0.84, 0, 1.0, -0.11, 0.84), GILT(b, -0.11, 0.7, 0.11, 0.98)); b.fill(poly(0, 0.76, 0.05, 0.84, 0, 0.92, -0.05, 0.84), tone(team.main, 0.5));
    pauldron(b, 1, 0.68, 0.62, 0.32); pauldron(b, -1, 0.68, 0.62, 0.32);
    face(b, f);
    for (const [y, w] of [[0.56, 0.36], [0.47, 0.3]] as const) { const q = shape(-w, y - 0.05, -w * 0.5, y + 0.02, 0, y + 0.045, w * 0.5, y + 0.02, w, y - 0.05, w * 1.12, y + 0.07, 0, y + 0.17, -w * 1.12, y + 0.07); b.soft(q, 'rgba(0,0,0,0.6)', 0.02); b.fill(q, METAL(b, -w * 1.1, w * 1.1, y)); b.line([-w, y - 0.045, -w * 0.5, y + 0.024, 0, y + 0.05, w * 0.5, y + 0.024, w, y - 0.045], 0.018, '#c99632'); }
    if (f.dame) { b.strands(41, [-0.32, -0.3, -0.37, 0.0, -0.4, 0.4, -0.5, 0.72], [-0.27, -0.3, -0.29, 0.0, -0.28, 0.4, -0.3, 0.7], 60, f.hair, 0.015, 0.03); b.strands(42, [0.32, -0.3, 0.37, 0.0, 0.4, 0.4, 0.5, 0.72], [0.27, -0.3, 0.29, 0.0, 0.28, 0.4, 0.3, 0.7], 60, tone(f.hair, 0.8), 0.015, 0.03); }
    helm(b, 1, false, team.main);
  } else if (cls === 1) {
    // A quiver over the far shoulder.
    b.fill(poly(0.6, 0.1, 0.84, 0.18, 0.72, 0.8, 0.46, 0.72), b.across(0.5, 0, 0.84, 0.1, [[0, '#8a5a34'], [0.5, '#4d2f18'], [1, '#24140a']]));
    b.line([0.6, 0.12, 0.84, 0.2], 0.04, '#b98a34');
    for (const [dx, y] of [[0.64, -0.24], [0.7, -0.3], [0.77, -0.22], [0.82, -0.12]] as const) { b.line([dx, 0.14, dx + 0.05, y + 0.1], 0.016, '#c9a870'); b.fill(poly(dx + 0.03, y + 0.16, dx + 0.01, y, dx + 0.06, y - 0.05, dx + 0.075, y + 0.14), tone(team.main, 0.95)); b.line([dx + 0.04, y + 0.15, dx + 0.052, y - 0.02], 0.008, '#e9dcc0'); }
    const h = hood(b, '#4f6a34', 1, '#a8843a');
    if (f.dame) locks(b, f.hair);
    h.back(); shoulders(b, '#4f6a34'); cloak(b, team);
    face(b, f); fringe(b, f.hair);
    if (f.dame) { b.strands(43, [-0.32, -0.2, -0.35, 0.1, -0.3, 0.44, -0.36, 0.8], [-0.25, -0.2, -0.25, 0.1, -0.16, 0.46, -0.18, 0.78], 60, f.hair, 0.015, 0.03); b.strands(44, [0.32, -0.2, 0.35, 0.1, 0.3, 0.44, 0.36, 0.8], [0.25, -0.2, 0.26, 0.1, 0.18, 0.46, 0.2, 0.78], 60, tone(f.hair, 0.75), 0.015, 0.03); }
    h.front();
    b.line([-0.5, 0.62, 0.1, 0.8, 0.6, 1.1], 0.09, '#2b190c'); b.line([-0.5, 0.605, 0.1, 0.785, 0.6, 1.085], 0.03, '#7a4d2a');
  } else {
    staff(b, 0.78, '#ffd76a', 'orb');
    const h = hood(b, '#d8ccb0', 1, '#d9a540');
    h.back(); shoulders(b, '#d8ccb0'); cloak(b, team);
    face(b, f);
    if (f.dame) fringe(b, f.hair); else for (const k of [-1, 1]) b.strands(45 + k, [k * 0.1, -0.62, k * 0.24, -0.5, k * 0.33, -0.28, k * 0.345, -0.06], [k * 0.02, -0.6, k * 0.12, -0.52, k * 0.25, -0.42, k * 0.31, -0.2], 46, tone(f.hair, k < 0 ? 1.05 : 0.75), 0.013, 0.03);
    h.front();
    // A stole with a sun on it.
    b.line([0.16, 0.5, 0.2, 0.8, 0.2, 1.2], 0.13, tone('#d9a540', 0.55)); b.line([0.155, 0.5, 0.195, 0.8, 0.195, 1.2], 0.09, tone(team.main, 0.8)); jewel(b, 0.19, 0.78, 0.035, '#ffd76a');
  }
}

const DWARVES: readonly Face[] = [
  /* Dorrin Hammerfell */ { skin: '#d39468', hair: '#b04a1c', iris: '#4f86b0', age: 0.5, wide: 1.17, nose: 1.55, beard: 'braided', stern: 0.7 },
  /* Maud Gearwright   */ { skin: '#dba27a', hair: '#8a5228', iris: '#6a8f3e', age: 0.35, wide: 1.14, nose: 1.35, dame: true, stern: 0.4 },
  /* Old Hreda         */ { skin: '#c9926c', hair: '#dcd6ca', iris: '#7fb2d0', age: 1, wide: 1.13, nose: 1.4, dame: true, stern: 0.45 },
  /* Garrun Blackbrow  */ { skin: '#c08258', hair: '#231a16', iris: '#a5681e', age: 0.5, wide: 1.2, nose: 1.6, beard: 'great', stern: 1, scar: true },
  /* Sigga Coalhand    */ { skin: '#d59a72', hair: '#d0b060', iris: '#5a86a8', age: 0.2, wide: 1.13, nose: 1.3, dame: true, stern: 0.75 },
  /* Vorn the Grey     */ { skin: '#b78560', hair: '#8f8e90', iris: '#9ac6d8', age: 1, wide: 1.17, nose: 1.6, beard: 'great', stern: 0.8 },
];

function dwarf(b: Brush, cls: number, owner: number): void {
  const team = bannerOf(owner), f = DWARVES[(owner === 0 ? 0 : 3) + cls]!, W = f.wide!;
  backdrop(b, team, cls === 2 ? '#3f5f7c' : '#8a5a30');
  // Sparks from a forge somewhere behind.
  const r = seeded(cls + owner * 3 + 2);
  if (cls < 2) for (let i = 0; i < 22; i++) { const x0 = r() * 2 - 1, y0 = r() * 2 - 1; b.soft(oval(x0, y0, 0.016), 'rgba(255,150,50,0.8)', 0.02); b.fill(oval(x0, y0, 0.004 + r() * 0.005), '#ffe6a0'); }
  if (cls === 1) { b.line([0.56, 0.9, 0.84, -0.86], 0.1, '#1e2329'); b.line([0.54, 0.9, 0.82, -0.86], 0.03, '#8c98a6'); for (const y of [-0.8, -0.3, 0.2]) b.line([0.73 - (y + 0.3) * 0.16, y, 0.83 - (y + 0.3) * 0.16, y + 0.016], 0.06, '#c79032'); }
  if (cls === 2) staff(b, 0.8, '#6fd0ff', 'rune');
  const plait = () => { if (f.dame) for (const k of [-1, 1]) for (let i = 0; i < 8; i++) { const bx = k * (0.42 + Math.sin(i * 0.5) * 0.03), y = -0.05 + i * 0.105, c = tone(f.hair, k < 0 ? 1 : 0.62); b.fill(shape(bx - 0.085, y, bx, y - 0.055, bx + 0.085, y, bx + 0.026, y + 0.085, bx - 0.026, y + 0.085), tone(c, i % 2 ? 0.78 : 1)); b.line([bx - 0.075, y + 0.004, bx, y + 0.068, bx + 0.075, y + 0.004], 0.015, alpha(tone(c, 0.3), 0.9)); b.line([bx - 0.06, y - 0.012, bx - 0.012, y + 0.034], 0.01, alpha(tone(c, 1.55), 0.6)); if (i === 6) b.line([bx - 0.085, y + 0.03, bx + 0.085, y + 0.03], 0.055, '#c79032'); } };
  if (cls === 0) {
    shoulders(b, '#4c5560', 0.98, 0.5); pauldron(b, 1, 0.7, 0.58, 0.36); pauldron(b, -1, 0.7, 0.58, 0.36); cloak(b, team, '#8a7358'); face(b, f); helm(b, W, true);
  } else if (cls === 1) {
    shoulders(b, '#7a4f2c', 0.98, 0.5); cloak(b, team, '#a08660');
    b.line([0.3, 0.5, 0.36, 1.2], 0.1, '#24140a'); b.line([0.285, 0.5, 0.345, 1.2], 0.03, '#96683e'); for (const y of [0.66, 0.9]) { b.fill(oval(0.33, y, 0.06), '#5d3c0c'); b.fill(oval(0.322, y - 0.008, 0.044), '#e6b44a'); }
    plait(); face(b, f); fringe(b, f.hair, W);
    // A leather cap, and goggles pushed up on it.
    const cap = shape(-0.37 * W, -0.34, -0.385 * W, -0.56, -0.22 * W, -0.8, 0, -0.86, 0.22 * W, -0.8, 0.385 * W, -0.56, 0.37 * W, -0.34, 0.18 * W, -0.42, 0, -0.44, -0.18 * W, -0.42);
    b.softLine([-0.34 * W, -0.3, 0, -0.38, 0.34 * W, -0.3], 0.08, 'rgba(8,4,6,0.75)', 0.035);
    b.fill(cap, b.across(-0.42, -0.7, 0.42, -0.4, [[0, '#4a2c16'], [0.25, '#a56f42'], [0.55, '#6b4224'], [1, '#22120a']]));
    b.within(cap, () => { for (const k of [-0.2, 0, 0.2]) { b.softLine([k * 0.3, -0.88, k * W * 1.2, -0.4], 0.016, 'rgba(20,8,2,0.8)', 0.008); for (let i = 0; i < 7; i++) b.fill(oval(k * (0.3 + i * 0.13) + 0.02, -0.84 + i * 0.065, 0.006), 'rgba(240,210,150,0.7)'); } });
    b.line([-0.4 * W, -0.46, 0, -0.56, 0.4 * W, -0.46], 0.075, '#1e1009');
    for (const k of [-1, 1]) { const gx = k * 0.17, gy = -0.54; b.soft(oval(gx, gy + 0.02, 0.15), 'rgba(0,0,0,0.6)', 0.03); b.fill(oval(gx, gy, 0.148), GILT(b, gx - 0.15, gy - 0.1, gx + 0.15, gy + 0.1)); b.fill(oval(gx, gy, 0.108), '#2c1a06'); b.fill(oval(gx, gy, 0.096), b.across(gx - 0.09, gy - 0.09, gx + 0.09, gy + 0.09, [[0, '#dff6ff'], [0.4, '#4f93a8'], [1, '#0d2b38']])); b.fill(poly(gx - 0.06, gy - 0.05, gx - 0.02, gy - 0.08, gx + 0.03, gy + 0.06, gx - 0.0, gy + 0.075), 'rgba(255,255,255,0.4)'); }
  } else {
    const h = hood(b, '#2f4468', W, '#8fb8d8');
    h.back(); shoulders(b, '#2f4468', 0.98, 0.5); cloak(b, team, '#9aa4b0'); plait(); face(b, f); if (f.dame) fringe(b, f.hair, W); h.front();
    b.soft(oval(0, -0.74, 0.12), 'rgba(110,210,255,0.6)', 0.06); b.line([0, -0.86, 0, -0.66], 0.022, '#d8f6ff'); b.line([0, -0.84, 0.06, -0.78, 0, -0.73], 0.02, '#d8f6ff'); b.line([0, -0.78, -0.06, -0.72], 0.02, '#d8f6ff');
    if (f.beard === 'great') { b.strands(61, [-0.3, 0.3, -0.3, 0.5, -0.2, 0.9], [0.3, 0.3, 0.3, 0.5, 0.2, 0.9], 90, f.hair, 0.012, 0.04); }
  }
}

const SCALES: readonly { hide: string; back: string; belly: string; eye: string; scar?: boolean; old?: boolean }[] = [
  /* Ssarak     */ { hide: '#5f9440', back: '#2c4a1e', belly: '#d8cf92', eye: '#ffc83a', scar: true },
  /* Ithis      */ { hide: '#4f9468', back: '#1f4a38', belly: '#c9dcae', eye: '#ff9a34' },
  /* Mother Zha */ { hide: '#7aa38c', back: '#3e6152', belly: '#e4dfbf', eye: '#f4eaa0', old: true },
  /* Krazzt     */ { hide: '#948a34', back: '#4c4214', belly: '#e2cd86', eye: '#ff5a2a', scar: true },
  /* Veshka     */ { hide: '#7d9a42', back: '#3c4e1a', belly: '#e0d898', eye: '#ffe14a' },
  /* Old Ozul   */ { hide: '#a08c5c', back: '#584728', belly: '#eadfba', eye: '#a8e4ff', old: true },
];

/** One of the lizardfolk, turned to the right so that the muzzle shows. */
function saurian(b: Brush, cls: number, owner: number): void {
  const team = bannerOf(owner), f = SCALES[(owner === 0 ? 0 : 3) + cls]!, H = f.hide, D = tone(H, 0.3);
  backdrop(b, team, cls === 2 ? '#8a7a3c' : '#4c6a38');
  if (cls === 2) staff(b, -0.8, '#ffc848', 'sun');
  if (cls === 1) for (const dx of [0, 0.13]) { b.line([-0.6 - dx, 1, -0.82 - dx, -0.6], 0.045, '#2b180b'); b.line([-0.612 - dx, 1, -0.832 - dx, -0.6], 0.015, '#a3764a'); b.fill(poly(-0.9 - dx, -0.56, -0.86 - dx, -0.92, -0.75 - dx, -0.58), '#1c2229'); b.fill(poly(-0.88 - dx, -0.57, -0.86 - dx, -0.9, -0.83 - dx, -0.57), '#aab8c6'); b.line([-0.86 - dx, -0.52, -0.76 - dx, -0.54], 0.05, team.main); }
  // Spines down the back of the neck, webbed in its side's colour.
  if (cls !== 1) for (const [x0, y0, x1, y1] of [[-0.22, -0.5, -0.5, -0.9], [-0.34, -0.36, -0.74, -0.66], [-0.4, -0.18, -0.86, -0.34], [-0.42, 0.04, -0.86, 0.02], [-0.42, 0.24, -0.78, 0.34]] as const) { b.fill(shape(x0 + 0.05, y0 - 0.08, (x0 + x1) / 2 + 0.02, (y0 + y1) / 2 - 0.07, x1, y1, (x0 + x1) / 2, (y0 + y1) / 2 + 0.08, x0, y0 + 0.12), b.across(x0, y0, x1, y1, [[0, tone(team.main, 0.45)], [0.6, team.main], [1, tone(team.main, 1.4)]])); b.line([x0, y0, x1, y1], 0.016, tone(H, 1.5)); }
  shoulders(b, cls === 2 ? '#cfc09a' : cls === 1 ? '#4a5a2c' : '#6b4526', 0.95, 0.56);
  const scales = (q: Path2D, x0: number, y0: number, x1: number, y1: number, a: number) => b.within(q, () => {
    const s = 0.052; let row = 0;
    for (let y = y0; y < y1; y += s * 0.78, row++) for (let x = x0 + (row % 2) * s * 0.5; x < x1; x += s) { const p = new Path2D(); p.arc(x, y, s * 0.52, 0.2, 2.94); b.x.lineWidth = 0.009; b.x.strokeStyle = alpha(D, a); b.x.stroke(p); const l = new Path2D(); l.arc(x, y + 0.009, s * 0.5, 0.7, 2.44); b.x.lineWidth = 0.005; b.x.strokeStyle = alpha(tone(H, 1.6), a * (x < 0 ? 0.6 : 0.25)); b.x.stroke(l); }
  });
  // The neck.
  const neck = shape(-0.42, -0.1, -0.1, -0.2, 0.24, 0.1, 0.27, 0.5, 0.36, 0.78, -0.56, 0.78, -0.46, 0.4);
  b.fill(neck, b.across(-0.46, 0, 0.3, 0, [[0, tone(H, 0.9)], [0.3, tone(H, 1.05)], [0.7, tone(H, 0.55)], [1, tone(H, 0.3)]]));
  scales(neck, -0.6, -0.2, 0.4, 0.8, 0.55);
  b.within(neck, () => { b.soft(shape(0.02, 0.2, 0.3, 0.2, 0.36, 0.8, 0.06, 0.8), alpha(f.belly, 0.6), 0.04); for (let i = 0; i < 7; i++) b.softLine([0.06, 0.34 + i * 0.075, 0.3, 0.36 + i * 0.075], 0.01, alpha(tone(f.belly, 0.35), 0.8), 0.006); b.soft(oval(0.05, 0.28, 0.36, 0.12), 'rgba(6,8,4,0.8)', 0.06); });
  // The lower jaw, and the dark between the teeth.
  const jaw = shape(-0.12, 0.1, 0.2, 0.12, 0.5, 0.13, 0.74, 0.11, 0.73, 0.2, 0.5, 0.28, 0.2, 0.33, -0.1, 0.32);
  b.fill(jaw, b.across(0, 0.1, 0.1, 0.34, [[0, tone(f.belly, 0.75)], [0.4, f.belly], [1, tone(f.belly, 0.4)]]));
  scales(jaw, -0.2, 0.16, 0.8, 0.36, 0.3);
  b.fill(shape(0.1, 0.09, 0.4, 0.09, 0.76, 0.04, 0.72, 0.13, 0.4, 0.17, 0.12, 0.15), '#2a0a08');
  for (const [x, l] of [[0.24, 0.05], [0.36, 0.06], [0.48, 0.055], [0.6, 0.065], [0.68, 0.05]] as const) b.fill(poly(x - 0.022, 0.15, x + 0.024, 0.15, x + 0.004, 0.15 - l), '#d9cfae');
  // The skull and the muzzle.
  const head = shape(-0.42, 0.06, -0.44, -0.18, -0.34, -0.42, -0.1, -0.55, 0.14, -0.52, 0.3, -0.38, 0.48, -0.26, 0.68, -0.16, 0.8, -0.05, 0.78, 0.06, 0.6, 0.1, 0.36, 0.1, 0.14, 0.1, 0.0, 0.2, -0.16, 0.26, -0.34, 0.22);
  b.soft(head, 'rgba(0,0,0,0.5)', 0.03);
  b.fill(head, b.across(-0.3, -0.6, 0.3, 0.3, [[0, tone(H, 1.25)], [0.35, H], [0.7, tone(H, 0.7)], [1, tone(H, 0.4)]]));
  scales(head, -0.5, -0.6, 0.86, 0.3, 0.5);
  b.within(head, () => {
    b.soft(shape(-0.44, -0.2, -0.3, -0.48, 0.1, -0.6, 0.34, -0.4, 0.1, -0.42, -0.2, -0.3, -0.4, -0.06), alpha(f.back, 0.8), 0.045);
    for (const [x, y, s] of [[-0.24, -0.3, 0.07], [-0.12, -0.36, 0.06], [-0.32, -0.16, 0.06], [0.44, -0.18, 0.035], [0.56, -0.12, 0.03]] as const) b.soft(oval(x, y, s, s * 0.6, 0.5), alpha(f.back, 0.75), 0.018);
    b.soft(oval(-0.02, -0.06, 0.13, 0.05, 0.2), alpha(tone(H, 1.6), 0.55), 0.05); b.soft(shape(0.3, -0.3, 0.5, -0.2, 0.72, -0.1, 0.5, -0.13, 0.32, -0.2), alpha(tone(H, 1.7), 0.7), 0.025);
    b.soft(oval(-0.16, 0.08, 0.12, 0.12), alpha(D, 0.45), 0.06); b.softLine([-0.22, -0.05, -0.12, 0.1, -0.2, 0.22], 0.018, alpha(D, 0.7), 0.014);
    b.soft(shape(0.1, 0.03, 0.4, 0.04, 0.78, 0.0, 0.78, 0.1, 0.1, 0.12), alpha(D, 0.55), 0.02);
    b.softLine([0.79, -0.06, 0.6, -0.2, 0.36, -0.35], 0.012, 'rgba(230,245,255,0.45)', 0.01);
  });
  for (const [x, l] of [[0.2, 0.06], [0.29, 0.085], [0.38, 0.06], [0.47, 0.095], [0.56, 0.07], [0.65, 0.09], [0.73, 0.06]] as const) { b.fill(poly(x - 0.024, 0.082 - x * 0.02, x + 0.026, 0.082 - x * 0.02, x + 0.006, 0.082 + l), '#f6eed2'); b.line([x + 0.01, 0.085, x + 0.008, 0.07 + l], 0.007, 'rgba(120,96,50,0.7)'); }
  b.line([0.02, 0.17, 0.12, 0.095, 0.36, 0.09, 0.6, 0.085, 0.78, 0.045], 0.013, alpha(tone(H, 0.18), 0.95));
  b.fill(oval(0.7, -0.075, 0.026, 0.013, 0.5), '#0c0a06'); b.soft(oval(0.69, -0.1, 0.03, 0.008, 0.5), alpha(tone(H, 1.7), 0.7), 0.008);
  // The eye: a slit in a lamp, under a ridge.
  const ex = 0.14, ey = -0.21;
  b.soft(oval(ex, ey, 0.15, 0.1), alpha(D, 0.85), 0.04); b.soft(oval(ex, ey, 0.13, 0.1), alpha(f.eye, 0.35), 0.06);
  const eq = shape(ex - 0.1, ey + 0.01, ex - 0.04, ey - 0.055, ex + 0.05, ey - 0.05, ex + 0.1, ey + 0.015, ex + 0.03, ey + 0.05, ex - 0.05, ey + 0.05), g = b.x.createRadialGradient(ex, ey, 0.01, ex, ey, 0.1);
  g.addColorStop(0, tone(f.eye, 1.6)); g.addColorStop(0.5, f.eye); g.addColorStop(1, tone(f.eye, 0.35));
  b.fill(eq, g); b.fill(oval(ex + 0.008, ey, 0.014, 0.05), '#0a0602'); b.fill(oval(ex - 0.024, ey - 0.022, 0.014, 0.01), '#fff');
  b.line([ex - 0.105, ey + 0.012, ex - 0.04, ey - 0.057, ex + 0.05, ey - 0.052, ex + 0.105, ey + 0.017], 0.018, '#0e0c06'); b.line([ex - 0.1, ey + 0.015, ex - 0.05, ey + 0.053, ex + 0.03, ey + 0.053, ex + 0.1, ey + 0.02], 0.008, alpha(D, 0.9));
  const ridge = shape(ex - 0.16, ey - 0.02, ex - 0.06, ey - 0.12, ex + 0.08, ey - 0.12, ex + 0.2, ey - 0.0, ex + 0.08, ey - 0.055, ex - 0.05, ey - 0.06);
  b.fill(ridge, b.across(ex - 0.15, ey - 0.12, ex + 0.2, ey, [[0, tone(f.back, 1.5)], [0.5, tone(H, 0.9)], [1, tone(f.back, 0.8)]])); b.line([ex - 0.13, ey - 0.055, ex - 0.05, ey - 0.115, ex + 0.08, ey - 0.115], 0.01, alpha(tone(H, 1.7), 0.7));
  if (f.scar) { b.softLine([0.26, -0.36, 0.2, -0.1, 0.28, 0.06], 0.02, 'rgba(60,14,8,0.8)', 0.008); b.line([0.255, -0.36, 0.195, -0.1, 0.275, 0.06], 0.009, '#e9c9a4'); }
  if (f.old) { for (const q of [0, 0.035, 0.07]) b.softLine([ex - 0.1, ey + 0.08 + q, ex, ey + 0.1 + q, ex + 0.12, ey + 0.07 + q], 0.01, alpha(D, 0.7), 0.007); b.strands(71, [-0.06, 0.28, -0.05, 0.4, -0.02, 0.56], [0.28, 0.28, 0.28, 0.4, 0.2, 0.5], 26, '#d8d2c0', 0.012, 0.05); }
  if (cls === 0) {
    // The skull of a horned beast for a helm, a necklace of teeth.
    const s = shape(-0.42, -0.24, -0.44, -0.5, -0.2, -0.74, 0.12, -0.74, 0.36, -0.56, 0.62, -0.38, 0.66, -0.26, 0.4, -0.32, 0.18, -0.4, -0.02, -0.38, -0.2, -0.3);
    for (const [k, c0] of [[0.12, '#6b5433'], [0, '#fff']] as const) b.fill(shape(-0.02 + k, -0.66, 0.16 + k, -0.7, 0.38 + k, -0.86, 0.5 + k, -1.04, 0.24 + k, -0.96, 0.02 + k, -0.8), k ? c0 : b.across(0, -1, 0.3, -0.66, [[0, '#6b5433'], [0.5, '#fff4d8'], [1, '#a38a5c']]));
    b.soft(s, 'rgba(0,0,0,0.7)', 0.04);
    b.fill(s, b.across(-0.4, -0.7, 0.5, -0.2, [[0, '#b8a67e'], [0.3, '#fff7e0'], [0.6, '#cbb88e'], [1, '#75603c']]));
    b.within(s, () => { b.soft(oval(-0.02, -0.54, 0.1, 0.075, 0.2), '#120a06', 0.012); b.softLine([-0.3, -0.7, -0.22, -0.56, -0.28, -0.42], 0.01, 'rgba(60,40,16,0.8)', 0.004); b.softLine([0.16, -0.7, 0.24, -0.54, 0.2, -0.44], 0.01, 'rgba(60,40,16,0.8)', 0.004); b.soft(oval(0.44, -0.38, 0.05, 0.025, 0.5), '#1c1008', 0.01); });
    for (const [x, l] of [[0.32, 0.08], [0.42, 0.1], [0.52, 0.08], [0.6, 0.1]] as const) b.fill(poly(x - 0.024, -0.34 + (x - 0.32) * 0.18, x + 0.024, -0.33 + (x - 0.32) * 0.18, x + 0.004, -0.34 + l + (x - 0.32) * 0.18), '#efe2bc');
    b.line([-0.42, 0.64, -0.1, 0.8, 0.24, 0.78, 0.42, 0.62], 0.02, '#24140a'); for (const [x, y] of [[-0.3, 0.71], [-0.18, 0.77], [-0.05, 0.81], [0.08, 0.81], [0.2, 0.79], [0.32, 0.71]] as const) b.fill(shape(x - 0.03, y - 0.01, x + 0.03, y - 0.01, x + 0.008, y + 0.14, x - 0.008, y + 0.14), '#f0e4c0');
    cloak(b, team);
  } else if (cls === 1) {
    const h = shape(-0.5, 0.52, -0.56, 0.0, -0.52, -0.5, -0.24, -0.82, 0.12, -0.82, 0.36, -0.6, 0.3, -0.46, 0.04, -0.46, -0.16, -0.34, -0.24, -0.06, -0.2, 0.3, -0.3, 0.6);
    b.soft(h, 'rgba(0,0,0,0.75)', 0.05); b.fill(h, b.across(-0.56, -0.5, 0.3, 0, [[0, '#2a3516'], [0.25, '#74894a'], [0.6, '#46562a'], [1, '#1c240e']]));
    b.within(h, () => { for (const q of [0, 0.08, 0.16]) { b.softLine([0.26 - q, -0.62 - q * 0.6, -0.1 - q * 0.6, -0.6 - q * 0.7, -0.34 - q * 0.6, -0.24, -0.3 - q, 0.5], 0.03, 'rgba(12,18,4,0.75)', 0.014); b.softLine([0.26 - q, -0.65 - q * 0.6, -0.12 - q * 0.6, -0.63 - q * 0.7, -0.37 - q * 0.6, -0.24, -0.34 - q, 0.5], 0.012, 'rgba(200,220,140,0.4)', 0.009); } });
    b.line([0.34, -0.55, 0.06, -0.47, -0.15, -0.345, -0.235, -0.06, -0.2, 0.3], 0.03, '#a8843a'); cloak(b, team);
  } else {
    // Feathers in a band of gold.
    for (const [fx, fy, c] of [[-0.66, -0.86, 1], [-0.44, -1.0, 0], [-0.18, -1.08, 1], [0.08, -1.04, 0], [0.32, -0.92, 1]] as const) {
      const x0 = fx * 0.42 + 0.0, y0 = -0.5, col = c ? team.main : '#efe6cf', dx = fx - x0, dy = fy - y0, n = Math.hypot(dx, dy), ox = (-dy / n) * 0.085, oy = (dx / n) * 0.085;
      b.fill(shape(x0, y0, x0 + dx * 0.4 - ox, y0 + dy * 0.4 - oy, x0 + dx * 0.8 - ox * 0.9, y0 + dy * 0.8 - oy * 0.9, fx, fy, x0 + dx * 0.8 + ox * 0.9, y0 + dy * 0.8 + oy * 0.9, x0 + dx * 0.4 + ox, y0 + dy * 0.4 + oy), tone(col, 0.7));
      for (let i = 0; i < 13; i++) { const t = 0.2 + i * 0.058; for (const k of [-1, 1]) b.line([x0 + dx * t, y0 + dy * t, x0 + dx * (t + 0.13) + ox * k * 0.95, y0 + dy * (t + 0.13) + oy * k * 0.95], 0.012, alpha(tone(col, k < 0 ? 1.35 : 0.95), 0.75)); }
      b.line([x0, y0, fx, fy], 0.014, '#fff6dc'); b.fill(oval(x0 + dx * 0.82, y0 + dy * 0.82, 0.045, 0.045), '#1c2a3a'); b.fill(oval(x0 + dx * 0.82, y0 + dy * 0.82, 0.022), '#4fd0b0');
    }
    const g0 = [-0.42, -0.2, -0.3, -0.42, -0.06, -0.53, 0.16, -0.49, 0.3, -0.37]; b.softLine(g0, 0.13, 'rgba(0,0,0,0.6)', 0.02); b.line(g0, 0.105, GILT(b, -0.42, -0.4, 0.3, -0.4) as unknown as string); b.line(g0.map((v, i) => (i % 2 ? v - 0.036 : v)), 0.012, '#fff2b8'); b.line(g0.map((v, i) => (i % 2 ? v + 0.04 : v)), 0.012, '#5d3a0a');
    jewel(b, -0.07, -0.53, 0.035, '#36c9a4'); cloak(b, team);
  }
}

/** Paints a hero's portrait into the whole of a square canvas. `cls` is its class's `spec` less one: 0 to 2 the Castle's, 3 to 5 the Saurians', 6 to 8 the Dwarves'. */
export function paintPortrait(x: Ctx, size: number, cls: number, owner: number): void {
  const u = size / 2, b = new Brush(x, u);
  x.save();
  x.setTransform(u, 0, 0, u, u, u);
  x.lineCap = x.lineJoin = 'round';
  x.beginPath(); x.rect(-1, -1, 2, 2); x.clip();
  // Set back a little in the frame, so that horns and feathers have room.
  const fit = cls >= 3 && cls <= 5 ? 0.9 : 0.94;
  x.save(); x.translate(0, 0.08); x.scale(fit, fit);
  const g = new Brush(x, u * fit);
  if (cls >= 6) dwarf(g, cls - 6, owner); else if (cls >= 3) saurian(g, cls - 3, owner); else castle(g, cls, owner);
  x.restore();
  varnish(b);
  x.restore();
}
