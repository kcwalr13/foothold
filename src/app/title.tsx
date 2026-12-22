// The picture behind the menu: the realm at the end of a day. A castle on its hill above a river, ranges going
// off into the haze, a dragon in front of the sun, and a knight on the near ridge looking at all of it. It is
// made of the game's own pictures, painted once at the size of the screen; what moves over it is drawn fresh.
import { useEffect, useRef, useState } from 'preact/hooks';
import { K } from '../sim/types';
import { BANNERS, INK, creatureHalf, paintCreature, paintHero, HERO_HALF, paintTown, TOWN_LOOKS } from './realm/art';
import { flag, halo, pole } from './realm/marks';
import { hashAt, seeded } from './realm/noise';
import { paintFir, paintPeak, paintTree } from './realm/scenery';
import { STILL } from './realm/sky';
import { Pen, ToyBox, puff, type Light, type Stage } from './toys';

type Ctx = CanvasRenderingContext2D;

/** Where the things that move are fixed to the picture, worked out as it is painted. */
interface Marks { u: number; town: [number, number]; hero: [number, number]; sun: [number, number]; river: [number, number][] }

function paintScene(c: HTMLCanvasElement, w: number, h: number, d: number): Marks {
  c.width = Math.round(w * d);
  c.height = Math.round(h * d);
  const x = c.getContext('2d')!, box = new ToyBox(), r = seeded(20);
  x.setTransform(d, 0, 0, d, 0, 0);
  const wide = Math.max(w, h * 2), sun: [number, number] = [w * 0.635, h * 0.47], sky = h * 0.6;
  const light = (px: number, py: number, R: number, rgb: string, k: number, squash = 1) => { x.globalCompositeOperation = 'lighter'; x.globalAlpha = k; x.drawImage(halo(rgb), px - R, py - R * squash, R * 2, R * 2 * squash); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; };
  /** A picture from the box, standing on a point, `u` pixels to a tile. */
  const stand = (to: Ctx, half: number, u: number, paint: (p: Pen) => void, how: Light, px: number, py: number, flip = 1) => {
    const img = box.picture(Math.round(half * 2 * u * d), half, paint, INK, how, Math.max(1, u * d * 0.014)), W = img.width / d;
    to.save(); to.translate(px, py); to.scale(flip, 1); to.drawImage(img, -W / 2, -W / 2, W, W); to.restore();
  };

  // The sky: night coming down on what is left of the day.
  const g = x.createLinearGradient(0, 0, 0, sky);
  for (const [t, v] of [[0, '#141a3e'], [0.3, '#3a3468'], [0.55, '#8a4f78'], [0.75, '#d9764f'], [0.9, '#f8b25c'], [1, '#ffdc90']] as const) g.addColorStop(t, v);
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { x.globalAlpha = r() * 0.7 * (1 - i / 90); x.fillStyle = '#fff'; const s = 0.5 + r() * 0.9; x.fillRect(r() * w, r() ** 1.6 * h * 0.3, s, s); }
  x.globalAlpha = 1;
  light(sun[0], sun[1], h * 1.05, '255,150,70', 0.75, 0.8);
  light(sun[0], sun[1], h * 0.42, '255,214,130', 0.9);
  x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(sun[0], sun[1], h * 0.052, 0, 6.3); x.fill();
  // Clouds in long bars, lit from beneath.
  for (let i = 0; i < 26; i++) {
    const cy = h * (0.08 + r() * 0.36), cx = r() * w * 1.1 - w * 0.05, R = h * (0.09 + r() * 0.2), low = cy / (h * 0.44);
    x.globalAlpha = 0.5; x.drawImage(puff(low > 0.55 ? '122,66,92' : '62,52,98'), cx - R * 2.4, cy - R * 0.26, R * 4.8, R * 0.6);
    x.globalAlpha = 0.42 * low; x.drawImage(puff('255,178,110'), cx - R * 2.1, cy + R * 0.02, R * 4.2, R * 0.3);
  }
  x.globalAlpha = 1;

  // Ranges, the furthest almost the colour of the sky. Each is laid on a sheet of its own and washed with air.
  const layer = document.createElement('canvas');
  layer.width = c.width; layer.height = c.height;
  const l = layer.getContext('2d')!;
  const wash = (rgb: string, k: number, fade: number) => {
    l.setTransform(1, 0, 0, 1, 0, 0);
    l.globalCompositeOperation = 'source-atop'; l.globalAlpha = k; l.fillStyle = rgb; l.fillRect(0, 0, layer.width, layer.height);
    l.globalAlpha = 1; l.globalCompositeOperation = 'source-over';
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = fade; x.drawImage(layer, 0, 0); x.restore();
    l.clearRect(0, 0, layer.width, layer.height); l.setTransform(d, 0, 0, d, 0, 0);
  };
  l.setTransform(d, 0, 0, d, 0, 0);
  const range = (n: number, base: number, size: number, seed: number) => { const q = seeded(seed); for (let i = 0; i < n; i++) { const u = size * (0.75 + q() * 0.6); stand(l, 2.95, u, (p) => paintPeak(p, Math.floor(q() * 4), q() < 0.4 ? 1 : 0), 'bare', (w * (i + 0.2 + q() * 0.6)) / n, base + q() * h * 0.02); } };
  range(9, h * 0.6, h * 0.11, 3); wash('#c67a6a', 0.72, 1);
  light(sun[0], h * 0.58, h * 0.8, '255,190,110', 0.4, 0.22);
  range(7, h * 0.665, h * 0.145, 8); wash('#83526a', 0.6, 1);
  x.globalAlpha = 0.55; for (let i = 0; i < 9; i++) { const R = h * (0.2 + r() * 0.2); x.drawImage(puff('240,170,130'), r() * w - R * 2, h * 0.64 - R * 0.2, R * 4, R * 0.5); } x.globalAlpha = 1;

  // The valley: hills one behind another, darker as they come, woods along them.
  const hill = (base: number, amp: number, seed: number, top: string, bot: string) => {
    x.beginPath(); x.moveTo(0, h);
    const at = (px: number) => base + Math.sin(px / (wide * 0.13) + seed) * amp + Math.sin(px / (wide * 0.047) + seed * 2.3) * amp * 0.35;
    for (let px = 0; px <= w + 4; px += 4) x.lineTo(px, at(px));
    x.lineTo(w, h); x.closePath();
    const q = x.createLinearGradient(0, base - amp, 0, base + h * 0.24); q.addColorStop(0, top); q.addColorStop(1, bot); x.fillStyle = q; x.fill();
    return at;
  };
  const wood = (at: (px: number) => number, n: number, u: number, seed: number, from: number, to: number, rgb: string, k: number) => {
    const q = seeded(seed), kinds = [0, 1, 2].map((v) => box.picture(Math.round(3.4 * u * d), 1.7, (p) => (v < 2 ? paintFir(p, v, false) : paintTree(p, 1, false)), INK, 'top', 1));
    for (let i = 0; i < n; i++) { const px = w * (from + q() * (to - from)), img = kinds[Math.floor(q() * 3)]!, s = (img.width / d) * (0.8 + q() * 0.45), py = at(px) + q() * u * 1.1; l.drawImage(img, px - s / 2, py - s / 2, s, s); }
    wash(rgb, k, 1);
  };
  const far = hill(h * 0.665, h * 0.018, 1, '#8c6152', '#5a4a44');
  wood(far, 60, h * 0.028, 5, 0, 1, '#7d5552', 0.62);
  const mid = hill(h * 0.725, h * 0.024, 3.4, '#6f6a3c', '#38452c');
  // The river, coming down out of the light.
  const river: [number, number][] = [];
  const bend = (t: number): [number, number] => [w * (0.6 - 0.05 * Math.sin(t * 5.2) - t * 0.13), h * (0.685 + t * 0.32)];
  x.beginPath();
  for (let i = 0; i <= 24; i++) { const t = i / 24, [px, py] = bend(t), W = h * (0.006 + t * t * 0.16); if (i) x.lineTo(px - W, py); else x.moveTo(px - W, py); if (i % 2 === 0) river.push([px, py]); }
  for (let i = 24; i >= 0; i--) { const t = i / 24, [px, py] = bend(t), W = h * (0.006 + t * t * 0.16); x.lineTo(px + W, py); }
  x.closePath();
  const rg = x.createLinearGradient(0, h * 0.68, 0, h); rg.addColorStop(0, '#ffe2a0'); rg.addColorStop(0.3, '#e88f5a'); rg.addColorStop(0.7, '#6d4a72'); rg.addColorStop(1, '#2c2c50');
  x.fillStyle = rg; x.fill(); x.strokeStyle = 'rgba(30,20,20,0.5)'; x.lineWidth = 1.5; x.stroke();
  wood(mid, 46, h * 0.05, 9, 0, 0.42, '#3f3830', 0.42);
  wood(mid, 30, h * 0.05, 10, 0.86, 1.02, '#4a3f33', 0.4);

  // Light through the air.
  x.globalCompositeOperation = 'screen';
  for (let i = 0; i < 7; i++) { const a = 0.5 + i * 0.36, R = h * 1.5; x.globalAlpha = 0.05 + (i % 3) * 0.02; x.fillStyle = '#ffc27a'; x.beginPath(); x.moveTo(sun[0], sun[1]); x.lineTo(sun[0] + Math.cos(a) * R, sun[1] + Math.sin(a) * R); x.lineTo(sun[0] + Math.cos(a + 0.1) * R, sun[1] + Math.sin(a + 0.1) * R); x.fill(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';

  // The castle, on its crag, at the size of its importance.
  const u = Math.min(h * 0.165, w * 0.085), town: [number, number] = [w * 0.81, h * 0.8];
  x.save();
  x.fillStyle = '#2c3322'; x.beginPath(); x.ellipse(town[0], town[1] + u * 0.6, u * 3.5, u * 0.9, 0, 0, 6.3); x.fill();
  x.restore();
  stand(l, 3.2, u, (p) => paintTown(p, BANNERS[0]!, 3, 0, 3), 'cut', town[0], town[1]);
  l.setTransform(d, 0, 0, d, 0, 0);
  // It stands against the light: warm along the side the sun is on, dusk on the rest.
  l.globalCompositeOperation = 'source-atop';
  const cg = l.createLinearGradient(town[0] - u * 2.6, 0, town[0] + u * 2.6, 0); cg.addColorStop(0, 'rgba(255,170,90,0.34)'); cg.addColorStop(0.35, 'rgba(120,70,80,0.3)'); cg.addColorStop(1, 'rgba(34,26,60,0.62)');
  l.fillStyle = cg; l.fillRect(0, 0, w, h); l.globalCompositeOperation = 'source-over';
  wash('#000000', 0, 1);
  for (const [fx, fy] of TOWN_LOOKS[0]!.windows) { light(town[0] + fx * u, town[1] + fy * u, u * 0.34, '255,180,80', 0.95); light(town[0] + fx * u, town[1] + fy * u, u * 0.1, '255,240,190', 1); }
  for (const [fx, fy] of TOWN_LOOKS[0]!.fires) light(town[0] + fx * u, town[1] + fy * u, u * 0.6, '255,140,50', 0.7);

  // The dragon, small and black against the sky.
  const du = h * 0.075;
  stand(l, creatureHalf(K.Wyrm), du, (p) => paintCreature(p, K.Wyrm, BANNERS[1]!, 0), 'top', w * 0.6, h * 0.25);
  wash('#2a1428', 0.62, 1);

  // The near ridge, almost black, grass along its lip; the knight on it.
  const ridge = (px: number) => h * 0.95 - Math.max(0, 1 - Math.abs(px / w - 0.605) / 0.2) ** 1.5 * h * 0.085 + Math.sin(px / 60) * h * 0.008;
  x.beginPath(); x.moveTo(0, h); for (let px = 0; px <= w + 4; px += 4) x.lineTo(px, ridge(px)); x.lineTo(w, h); x.closePath();
  const ng = x.createLinearGradient(0, h * 0.86, 0, h); ng.addColorStop(0, '#2b2a20'); ng.addColorStop(1, '#0d0c10'); x.fillStyle = ng; x.fill();
  const hero: [number, number] = [w * 0.605, ridge(w * 0.605) + h * 0.008], hu = h * 0.145;
  stand(l, HERO_HALF, hu, (p) => paintHero(p, 0, BANNERS[0]!, 0), 'top', hero[0], hero[1]);
  l.globalCompositeOperation = 'source-atop';
  const hg = l.createLinearGradient(hero[0] - hu * 0.6, hero[1] - hu * 1.6, hero[0] + hu * 0.7, hero[1]); hg.addColorStop(0, 'rgba(255,190,110,0.2)'); hg.addColorStop(0.5, 'rgba(60,34,50,0.4)'); hg.addColorStop(1, 'rgba(14,10,26,0.72)');
  l.fillStyle = hg; l.fillRect(0, 0, w, h); l.globalCompositeOperation = 'source-over';
  wash('#000000', 0, 1);
  for (let px = 0; px < w; px += 2.2) { const q = hashAt(Math.round(px * 10), 1, 3), L = h * (0.012 + q * 0.026); x.strokeStyle = q > 0.72 ? 'rgba(214,140,80,0.55)' : '#17150f'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(px, ridge(px) + 2); x.quadraticCurveTo(px + (q - 0.5) * 4, ridge(px) - L * 0.6, px + (q - 0.4) * 9, ridge(px) - L); x.stroke(); }

  // The dark that the words are read against, and the corners.
  const sh = x.createLinearGradient(0, 0, w * 0.62, 0); sh.addColorStop(0, 'rgba(8,6,16,0.88)'); sh.addColorStop(0.55, 'rgba(8,6,16,0.6)'); sh.addColorStop(1, 'rgba(8,6,16,0)'); x.fillStyle = sh; x.fillRect(0, 0, w, h);
  const vg = x.createRadialGradient(w * 0.6, h * 0.5, h * 0.4, w * 0.55, h * 0.5, w * 0.72); vg.addColorStop(0, 'rgba(8,4,14,0)'); vg.addColorStop(1, 'rgba(8,4,14,0.62)'); x.fillStyle = vg; x.fillRect(0, 0, w, h);
  return { u, town, hero, sun, river };
}

/** What moves over the picture: flags, light on the river, embers and seeds on the wind. */
function drawLife(x: Ctx, m: Marks, st: Stage, w: number, h: number, now: number): void {
  const t = now / 1000;
  x.setTransform(st.toys.dpr, 0, 0, st.toys.dpr, 0, 0);
  x.globalCompositeOperation = 'lighter';
  m.river.forEach(([px, py], i) => { const k = Math.max(0, Math.sin(t * 1.3 + i * 1.9)), W = h * (0.01 + (i / m.river.length) ** 2 * 0.1); x.globalAlpha = k * 0.5; x.drawImage(halo('255,214,150'), px - W + Math.sin(i * 3) * W * 0.6, py - 1.5, W * 2, 3); });
  for (let i = 0; i < 34; i++) {
    const s = hashAt(i, 5, 1), q = hashAt(i, 6, 1), k = (t * (0.022 + s * 0.03) + q) % 1, px = ((hashAt(i, 7, 1) + k * 0.24) % 1) * w * 1.1, py = h * (1.02 - k * 0.85) + Math.sin(t * 0.8 + i) * 8;
    x.globalAlpha = Math.sin(k * Math.PI) * (0.35 + 0.5 * Math.abs(Math.sin(t * (1 + s) + i))); const R = 1.6 + s * 3.4;
    x.drawImage(halo(i % 3 ? '255,190,100' : '255,130,60'), px - R, py - R, R * 2, R * 2);
  }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  const stage = (z: number): Stage => ({ ...st, z });
  const s = stage(m.u);
  TOWN_LOOKS[0]!.flags.forEach(([fx, fy], i) => { pole(s, m.town[0] + fx * m.u, m.town[1] + fy * m.u, 0.42); flag(s, m.town[0] + fx * m.u, m.town[1] + (fy - 0.42) * m.u, BANNERS[0]!, i === 0 ? 1 : 0.8, i * 1.7); });
  const hu = h * 0.145, hs = stage(hu), bx = m.hero[0] - 0.5 * hu, by = m.hero[1] - 0.5 * hu;
  pole(hs, bx, by, 1.75); flag(hs, bx, by - 1.75 * hu, BANNERS[0]!, 1.2, 2);
}

export function TitleArt() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [up, setUp] = useState(false);
  useEffect(() => {
    const c = ref.current!, still = document.createElement('canvas'), x = c.getContext('2d')!, toys = new ToyBox(), pen = new Pen(x);
    let raf = 0, marks: Marks | null = null, w = 0, h = 0, last = 0;
    const paint = () => {
      const b = c.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      w = b.width; h = b.height;
      if (w < 2 || h < 2 || h > w) return;
      toys.dpr = d;
      marks = paintScene(still, w, h, d);
      c.width = still.width; c.height = still.height;
      frame(performance.now(), true);
      setUp(true);
    };
    const frame = (now: number, once = false) => {
      if (marks && (once || now - last > 32)) {
        last = now;
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.drawImage(still, 0, 0);
        drawLife(x, marks, { x, toys, z: marks.u, now, fired: new Map(), pen }, w, h, now);
      }
      if (!STILL && !once) raf = requestAnimationFrame(frame);
    };
    // The menu is up and answering before its picture is painted.
    let wait = window.setTimeout(() => { paint(); if (!STILL) raf = requestAnimationFrame(frame); }, 60);
    const resize = () => { clearTimeout(wait); wait = window.setTimeout(paint, 200); };
    window.addEventListener('resize', resize);
    return () => { clearTimeout(wait); cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} class={`title-art ${up ? 'up' : ''}`} aria-hidden="true" />;
}
