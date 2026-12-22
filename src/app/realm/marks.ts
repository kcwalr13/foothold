// What both the map and a battle draw fresh every frame: flags on their poles, and light.
import { brush, home, type Stage } from '../toys';
import { GOLD, type Banner } from './palette';

/** A soft round light in a colour, painted once and stretched to any size. */
const HALOS = new Map<string, HTMLCanvasElement>();
export function halo(rgb: string): HTMLCanvasElement {
  let c = HALOS.get(rgb);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [at, a] of [[0, 0.9], [0.12, 0.62], [0.32, 0.26], [0.62, 0.07], [1, 0]] as const) g.addColorStop(at, `rgba(${rgb},${a})`);
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    HALOS.set(rgb, c);
  }
  return c;
}

/** A swallow-tailed flag flying from a pole top, in a side's colours: cloth with folds that run along it. */
export function flag(st: Stage, px: number, py: number, team: Banner, size: number, phase: number): void {
  const p = brush(st, px, py), t = st.now / 210 + phase, L = 0.56 * size, H = 0.28 * size, n = 7;
  const at = (i: number): [number, number, number] => { const k = i / n; return [k * L, Math.sin(t - i * 0.8) * 0.06 * size * k + k * 0.03 * size, H * (1 - k * 0.12)]; };
  const top: number[] = [], bot: number[] = [];
  for (let i = 0; i <= n; i++) { const [a, w, h] = at(i); top.push(a, w); bot.unshift(a, h + w); }
  const [ex, ew, eh] = at(n);
  p.p(team.main, [...top, ex - L * 0.2, eh * 0.5 + ew, ...bot]).k('rgba(20,12,10,0.75)', 0.02 * size);
  for (let i = 0; i < n - 1; i++) {
    const [a, w, h] = at(i), [b, v, g] = at(i + 1), slope = Math.cos(t - (i + 0.5) * 0.8);
    p.p(slope > 0 ? `rgba(10,6,20,${0.42 * slope})` : `rgba(255,246,220,${-0.34 * slope})`, [a, w, b, v, b, g + v, a, h + w]);
  }
  p.l(GOLD, 0.02 * size, top.slice(0, 2 * n));
  home(st);
}

/** A pole with a gilt knob, from the ground up. */
export function pole(st: Stage, px: number, py: number, hgt: number): void {
  const p = brush(st, px, py);
  p.l('#20140d', 0.055, [0, 0, 0, -hgt]);
  p.l('#a5764a', 0.022, [-0.006, 0, -0.006, -hgt]);
  p.o('#6d450c', 0, -hgt - 0.02, 0.05);
  p.o('#ffe08a', -0.01, -hgt - 0.032, 0.03);
  home(st);
}
