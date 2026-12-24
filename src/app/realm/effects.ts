// What flies, bursts, sparks and glows on a battlefield: drawn over it from the frame's own time, and nothing the
// rules ever see. Places are in hexes' widths, as the field is drawn; `z` is how many pixels one is.
import { K } from '../../kinds';
import { puff, type Ctx } from '../toys';
import { halo } from './marks';
import { hashAt } from './noise';
import { STILL } from './sky';

/** A speck of something thrown up: a spark, an ember, a clod. `z` is its height off the ground. */
interface Speck { x: number; y: number; z: number; vx: number; vy: number; vz: number; born: number; life: number; size: number; rgb: string; lit: boolean; fall: number }

export interface Fx {
  t: 'arrow' | 'spit' | 'orb' | 'shell' | 'stone' | 'fire' | 'slash' | 'dust' | 'fireball' | 'burst' | 'bolt' | 'arc' | 'word' | 'flash' | 'scorch' | 'ring';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  born: number;
  life: number;
  kind: number;
  face: number;
  /** For words: what is said, and its colour. */
  text?: string;
  rgb?: string;
}

export class Effects {
  fx: Fx[] = [];
  private specks: Speck[] = [];
  private lights: [number, number, number, string, number][] = [];
  /** How hard the ground is shaking, in hexes, and when it last began to. */
  quake = 0;
  private quaked = -1e9;
  /** The frame's own time: what is born now is born at this. */
  clock = 0;

  add(f: Omit<Fx, 'born' | 'face' | 'kind'> & Partial<Pick<Fx, 'born' | 'face' | 'kind'>>): void {
    this.fx.push({ kind: 0, face: 1, ...f, born: f.born ?? this.clock });
  }

  /** Whether anything is still in the air: the field is drawn at every frame while there is. */
  get live(): boolean { return this.specks.length > 0 || this.quake > 0.002 || this.fx.some((f) => f.t !== 'scorch'); }

  glow(px: number, py: number, r: number, rgb: string, k: number): void {
    this.lights.push([px, py, r, rgb, k]);
  }

  /** Throws specks up from a place: `n` of them, `v` hexes a second, `up` of it upward. */
  spray(xs: number, ys: number, zs: number, n: number, v: number, up: number, rgb: string, lit: boolean, size: number, life: number, fall = 9): void {
    if (STILL || this.specks.length > 260) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, q = v * (0.3 + Math.random() * 0.7);
      this.specks.push({ x: xs, y: ys, z: zs, vx: Math.cos(a) * q, vy: Math.sin(a) * q * 0.6, vz: up * (0.4 + Math.random() * 0.6), born: this.clock, life: life * (0.6 + Math.random() * 0.6), size: size * (0.6 + Math.random() * 0.8), rgb, lit, fall });
    }
  }
  shake(k: number): void {
    if (STILL || (this.clock - this.quaked < 420 && k <= 0.2)) return;
    this.quaked = this.clock;
    this.quake = Math.min(0.24, Math.max(this.quake, k));
  }

  /** What lies on the ground, under everybody: where fire has been. */
  under(x: Ctx, now: number, sx: (t: number) => number, sy: (t: number) => number, z: number): void {
    this.fx = this.fx.filter((f) => now - f.born < f.life);
    for (const f of this.fx) {
      if (f.t !== 'scorch' || now < f.born) continue;
      const k = (now - f.born) / f.life, r = (f.x2 - f.x1) * z * 1.15;
      x.globalAlpha = 0.7 * Math.min(1, (1 - k) * 2.5);
      x.drawImage(puff('22,14,10'), sx(f.x1) - r, sy(f.y1) - r * 0.6, r * 2, r * 1.2);
      x.globalAlpha = 1;
      if (k < 0.3) this.glow(sx(f.x1), sy(f.y1), (r / z) * 0.9, '255,90,30', 0.5 * (1 - k / 0.3));
    }
  }

  /** Everything in the air, and then everything that burns, added to what is under it. */
  over(x: Ctx, now: number, sx: (t: number) => number, sy: (t: number) => number, z: number, W: number, H: number): void {
    this.drawSpecks(x, now, sx, sy, z, false);
    this.drawAir(x, now, sx, sy, z);
    x.globalCompositeOperation = 'screen';
    x.globalAlpha = 0.16;
    x.drawImage(halo('255,220,150'), -W * 0.45, -H * 0.9, W * 1.2, H * 1.7);
    x.globalCompositeOperation = 'lighter';
    for (const [px, py, r, rgb, k] of this.lights) {
      const R = r * z;
      x.globalAlpha = Math.max(0, Math.min(1, k));
      x.drawImage(halo(rgb), px - R, py - R, R * 2, R * 2);
    }
    this.lights.length = 0;
    x.globalAlpha = 1;
    this.drawSpecks(x, now, sx, sy, z, true);
    x.globalCompositeOperation = 'source-over';
  }

  private drawSpecks(x: Ctx, now: number, sx: (t: number) => number, sy: (t: number) => number, z: number, lit: boolean): void {
    if (!lit) this.specks = this.specks.filter((s) => now - s.born < s.life);
    for (const s of this.specks) {
      if (s.lit !== lit) continue;
      const t = (now - s.born) / 1000, k = (now - s.born) / s.life, hgt = Math.max(0, s.z + s.vz * t - (s.fall * t * t) / 2);
      const px = sx(s.x + s.vx * t), py = sy(s.y + s.vy * t) - hgt * z, r = s.size * z * (lit ? 2.6 * (1 - k * 0.6) : 1 + k);
      x.globalAlpha = (1 - k) * (lit ? 1 : 0.8);
      x.drawImage(lit ? halo(s.rgb) : puff(s.rgb), px - r, py - r, r * 2, r * 2);
    }
    x.globalAlpha = 1;
  }

  /** What is in the air. */
  private drawAir(x: Ctx, now: number, sx: (t: number) => number, sy: (t: number) => number, z: number): void {
    x.lineCap = 'round';
    x.lineJoin = 'round';
        for (const f of this.fx) {
      if (now < f.born) continue;
      const k = Math.min(1, (now - f.born) / f.life);
      const ax = sx(f.x1), ay = sy(f.y1) - 0.36 * z, bx = sx(f.x2), by = sy(f.y2) - 0.26 * z;
      /** Where a thing thrown on an arc `up` tiles high is, `q` of the way. */
      const arc = (q: number, up: number): [number, number] => [ax + (bx - ax) * q, ay + (by - ay) * q - Math.sin(q * Math.PI) * up * z];
      if (f.t === 'arrow') {
        const [px, py] = arc(k, 0.6), [qx, qy] = arc(Math.max(0, k - 0.05), 0.6), a = Math.atan2(py - qy, px - qx || 0.01), L = 0.42 * z, big = f.kind === K.Flak ? 1.7 : 1;
        const [t0x, t0y] = arc(Math.max(0, k - 0.3), 0.6);
        const g = x.createLinearGradient(t0x, t0y, px, py);
        g.addColorStop(0, 'rgba(255,250,230,0)'); g.addColorStop(1, 'rgba(255,250,230,0.5)');
        x.strokeStyle = g; x.lineWidth = z * 0.035; x.beginPath(); x.moveTo(t0x, t0y); x.lineTo(px, py); x.stroke();
        x.save();
        x.translate(px, py); x.rotate(a); x.scale(big, big);
        x.strokeStyle = '#2a1a10'; x.lineWidth = Math.max(1.6, z * 0.06); x.beginPath(); x.moveTo(-L, 0); x.lineTo(0, 0); x.stroke();
        x.strokeStyle = '#d3ab74'; x.lineWidth = Math.max(0.8, z * 0.028); x.stroke();
        x.fillStyle = '#e8eef4'; x.beginPath(); x.moveTo(z * 0.1, 0); x.lineTo(-z * 0.03, -z * 0.045); x.lineTo(-z * 0.03, z * 0.045); x.fill();
        x.fillStyle = '#f4ead0'; x.beginPath(); x.moveTo(-L, 0); x.lineTo(-L - z * 0.06, -z * 0.055); x.lineTo(-L + z * 0.08, 0); x.lineTo(-L - z * 0.06, z * 0.055); x.fill();
        x.restore();
      } else if (f.t === 'flash') {
        const a = Math.atan2(by - ay, bx - ax), gun = f.kind === K.Tank || f.kind === K.Jugger, S = (gun ? 1.5 : 0.7) * z, mx = ax + Math.cos(a) * S * 0.7, my = ay + Math.sin(a) * S * 0.5 - (gun ? 0.35 : 0.1) * z;
        if (k < 0.28) this.glow(mx, my, (S / z) * 0.9, '255,190,90', 1 - k * 3);
        for (let i = 0; i < 3; i++) { const r = (0.14 + k * 0.4) * S; x.globalAlpha = 0.6 * (1 - k); x.drawImage(puff('214,208,198'), mx + Math.cos(a) * k * S * (0.4 + i * 0.3) - r, my - k * S * 0.4 * i * 0.5 - r, r * 2, r * 2); }
        x.globalAlpha = 1;
      } else if (f.t === 'shell') {
        const [px, py] = arc(k, 0.25), [qx, qy] = arc(Math.max(0, k - 0.35), 0.25), g = x.createLinearGradient(qx, qy, px, py);
        g.addColorStop(0, 'rgba(255,180,80,0)'); g.addColorStop(1, 'rgba(255,220,150,0.9)');
        x.strokeStyle = g; x.lineWidth = z * 0.09; x.beginPath(); x.moveTo(qx, qy); x.lineTo(px, py); x.stroke();
        x.fillStyle = '#23262c'; x.beginPath(); x.arc(px, py, 0.1 * z, 0, 6.3); x.fill();
        this.glow(px, py, 0.5, '255,170,70', 0.8);
      } else if (f.t === 'orb') {
        // A Lich's cold light, its wake behind it.
        for (let i = 4; i >= 0; i--) { const [px, py] = arc(Math.max(0, k - i * 0.07), 0.25); this.glow(px, py - 0.3 * z * (1 - k), 0.55 - i * 0.07, i === 0 ? '220,255,238' : '80,255,180', 0.95 - i * 0.17); }
      } else if (f.t === 'spit') {
        const [px, py] = arc(k, 0.75);
        for (const [q, r] of [[0, 0.1], [0.07, 0.075], [0.13, 0.05]] as const) { const [cx, cy] = arc(Math.max(0, k - q), 0.75); x.fillStyle = '#4d8a1c'; x.beginPath(); x.arc(cx, cy, r * z, 0, 6.3); x.fill(); x.fillStyle = '#c9f56a'; x.beginPath(); x.arc(cx - r * z * 0.25, cy - r * z * 0.3, r * z * 0.5, 0, 6.3); x.fill(); }
        this.glow(px, py, 0.4, '150,255,70', 0.6);
      } else if (f.t === 'stone') {
        const [px, py] = arc(k, f.kind === K.Troll ? 1.1 : 2.6), r = 0.17 * z, shot = f.kind === K.Mortar;
        // Its shadow runs along the ground beneath it.
        x.globalAlpha = 0.4; x.fillStyle = '#0c0c14'; x.beginPath(); x.ellipse(px, sy(f.y1 + (f.y2 - f.y1) * k), r * 1.1, r * 0.45, 0, 0, 6.3); x.fill(); x.globalAlpha = 1;
        x.save(); x.translate(px, py); x.rotate(k * 9);
        x.fillStyle = shot ? '#1d2026' : '#4c473f'; x.beginPath(); x.moveTo(-r, -r * 0.3); x.lineTo(-r * 0.3, -r); x.lineTo(r * 0.7, -r * 0.8); x.lineTo(r, r * 0.2); x.lineTo(r * 0.4, r); x.lineTo(-r * 0.7, r * 0.7); x.fill();
        x.fillStyle = shot ? '#6b737e' : '#a39c8e'; x.beginPath(); x.moveTo(-r * 0.7, -r * 0.2); x.lineTo(-r * 0.2, -r * 0.75); x.lineTo(r * 0.45, -r * 0.6); x.lineTo(r * 0.2, r * 0.1); x.fill(); x.restore();
        if (shot) this.glow(px, py, 0.4, '255,150,60', 0.5);
      } else if (f.t === 'fire') {
        // A breath of fire: a cone of it, white at the throat and dark at the end.
        for (let i = 0; i < 11; i++) {
          const q = Math.min(1, k * 1.5 * (0.4 + i * 0.075)), px = ax + (bx - ax) * q + Math.sin(now / 38 + i * 2) * q * 0.2 * z, py = ay - 0.7 * z * (1 - q) + (by - ay) * q + Math.cos(now / 44 + i) * q * 0.1 * z, r = (0.16 + q * 0.5) * z;
          x.globalAlpha = (1 - k) * 0.35 * q; x.drawImage(puff('70,52,44'), px - r, py - r * 1.4, r * 2, r * 2); x.globalAlpha = 1;
          this.glow(px, py, 0.28 + q * 0.62, i % 3 === 0 ? '255,236,170' : i % 3 === 1 ? '255,160,50' : '255,84,24', Math.min(1, k * 5) * Math.min(1, (1 - k) * 2.2) * 0.55);
        }
      } else if (f.t === 'slash') {
        // The arc of a blade: a crescent of light.
        const r = 0.44 * z, dir = bx >= ax ? 1 : -1, from = -1.5 + k * 1.5;
        x.save(); x.translate(bx - dir * 0.12 * z, by - 0.18 * z); x.scale(dir, 0.8);
        x.globalCompositeOperation = 'lighter';
        for (const [w, c] of [[0.2, 'rgba(255,200,110,0.35)'], [0.09, 'rgba(255,246,220,0.9)']] as const) { x.globalAlpha = (1 - k) ** 1.3 * Math.min(1, k * 6); x.strokeStyle = c; x.lineWidth = w * z * (1 - k * 0.5); x.beginPath(); x.arc(0, 0, r, from, from + 1.7); x.stroke(); }
        x.restore(); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      } else if (f.t === 'fireball') {
        for (let i = 8; i >= 0; i--) {
          const [px, py] = arc(Math.max(0, k - i * 0.035), 1.2);
          if (i > 2) { const r = (0.18 + i * 0.03) * z; x.globalAlpha = 0.3; x.drawImage(puff('60,46,40'), px - r, py - r, r * 2, r * 2); x.globalAlpha = 1; }
          this.glow(px, py, i === 0 ? 1.15 : 0.7 - i * 0.05, i === 0 ? '255,240,190' : i < 4 ? '255,150,40' : '255,70,20', i === 0 ? 1 : 0.8 - i * 0.08);
        }
      } else if (f.t === 'burst') {
        const r = Math.abs(bx - ax), grow = 1 - (1 - Math.min(1, k * 1.5)) ** 2, cy = ay + 0.36 * z;
        x.globalCompositeOperation = 'lighter';
        x.globalAlpha = (1 - k) * 0.9; x.strokeStyle = '#ffce7a'; x.lineWidth = z * 0.22 * (1 - k);
        x.beginPath(); x.ellipse(ax, cy, r * grow * 1.25, r * grow * 0.75, 0, 0, 6.3); x.stroke();
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
        this.glow(ax, cy - 0.2 * z, (r / z) * 2.6, '255,170,70', (1 - k) ** 1.5);
        for (let i = 0; i < 16; i++) {
          const a = i * 2.4, rr = r * grow * (0.15 + (i % 4) * 0.24), px = ax + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.6 - k * (1.0 + (i % 3) * 0.4) * z, q = (0.34 + k * 0.34) * z;
          x.globalAlpha = Math.min(1, k * 2.4) * (1 - k) * 0.85; x.drawImage(puff('52,42,38'), px - q, py - q * 1.2, q * 2, q * 2); x.globalAlpha = 1;
          this.glow(px, py, 0.75 * (1 - k * 0.5), i % 2 ? '255,214,110' : '255,96,24', (1 - k) ** 1.2);
        }
      } else if (f.t === 'bolt') {
        // Lightning down from the top of the field: a bright core in a blue glow, forking, twice.
        const on = k < 0.18 || (k > 0.3 && k < 0.62) ? 1 : (1 - k) * 0.6, jag = Math.floor(k * 5);
        x.globalCompositeOperation = 'lighter';
        const path = (x0: number, y0: number, x1: number, y1: number, n: number, s: number, amp: number) => { x.beginPath(); x.moveTo(x0, y0); for (let i = 1; i <= n; i++) x.lineTo(x0 + ((x1 - x0) * i) / n + (i < n ? (hashAt(i, s, jag) - 0.5) * amp * z : 0), y0 + ((y1 - y0) * i) / n); x.stroke(); };
        for (const [w, c] of [[0.5, 'rgba(70,120,255,0.3)'], [0.2, 'rgba(130,180,255,0.6)'], [0.075, '#ffffff']] as const) {
          x.globalAlpha = on; x.strokeStyle = c; x.lineWidth = w * z;
          path(ax + 1.4 * z, ay - 10 * z, ax, ay + 0.3 * z, 11, 1, 1.2);
          x.lineWidth = w * z * 0.5;
          path(ax + 0.7 * z, ay - 5 * z, ax - 1.8 * z, ay - 2.2 * z, 5, 2, 0.8);
          path(ax + 0.4 * z, ay - 3 * z, ax + 1.7 * z, ay - 0.9 * z, 4, 3, 0.7);
        }
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
        this.glow(ax, ay + 0.2 * z, 2.6, '150,195,255', on);
        this.glow(ax, ay + 0.2 * z, 1.1, '255,255,255', on);
      } else if (f.t === 'arc') {
        // Lightning from one to the next: the same white core in a blue glow.
        const jag = Math.floor(k * 6), on = 1 - k * 0.7;
        x.globalCompositeOperation = 'lighter';
        for (const [w, c] of [[0.34, 'rgba(70,120,255,0.35)'], [0.13, 'rgba(150,190,255,0.7)'], [0.05, '#ffffff']] as const) {
          x.globalAlpha = on; x.strokeStyle = c; x.lineWidth = w * z;
          x.beginPath(); x.moveTo(ax, ay);
          for (let i = 1; i <= 8; i++) x.lineTo(ax + ((bx - ax) * i) / 8 + (i < 8 ? (hashAt(i, 5, jag) - 0.5) * 0.5 * z : 0), ay + ((by - ay) * i) / 8 + (i < 8 ? (hashAt(i, 6, jag) - 0.5) * 0.5 * z : 0));
          x.stroke();
        }
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
        this.glow(bx, by, 1.3, '150,195,255', on);
      } else if (f.t === 'ring') {
        // A ring of light that rises about whoever is helped, or hindered.
        const cy = ay + 0.36 * z;
        x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          const q = (k * 1.4 + i / 3) % 1;
          x.globalAlpha = Math.sin(q * Math.PI) * Math.min(1, (1 - k) * 3);
          x.strokeStyle = `rgb(${f.rgb ?? '255,220,130'})`; x.lineWidth = z * 0.055;
          x.beginPath(); x.ellipse(ax, cy - q * 1.15 * z, 0.5 * z, 0.2 * z, 0, 0, 6.3); x.stroke();
        }
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
        this.glow(ax, cy - 0.5 * z, 1.1, f.rgb ?? '255,220,130', Math.sin(k * Math.PI) * 0.7);
      } else if (f.t === 'dust') {
        const cold = f.kind === K.Lich;
        if (cold) this.glow(ax, ay, 0.4 + k * 0.8, '90,255,190', 1 - k);
        else {
          const blown = f.kind === K.Mortar || f.kind === K.Tank || f.kind === K.Jugger;
          if (blown && k < 0.4) this.glow(ax, ay, 1.1, '255,160,60', 1 - k * 2.5);
          for (let i = 0; i < 8; i++) { const r = (0.2 + k * 0.42) * z; x.globalAlpha = (1 - k) * 0.7; x.drawImage(puff(blown ? '104,92,82' : '186,166,128'), ax + Math.cos(i * 0.8) * k * 1.0 * z - r, ay + 0.34 * z + Math.sin(i * 0.8) * k * 0.42 * z - k * 0.4 * z - r, r * 2, r * 2); }
          x.globalAlpha = 1;
          if (k < 0.08 && f.face === 1) { f.face = 2; this.shake(0.1); this.spray(f.x1, f.y1, 0.1, 9, 2.6, 4.4, blown ? '255,170,80' : '128,108,80', blown, blown ? 0.06 : 0.09, 600); }
        }
      }
    }
  }

  /** Words that rise from where something happened: a spell's name, how many fell. */
  words(x: Ctx, now: number, sx: (t: number) => number, sy: (t: number) => number, z: number, d: number): void {
    for (const f of this.fx) {
      if (f.t !== 'word' || now < f.born || !f.text) continue;
      const k = (now - f.born) / f.life, px = sx(f.x1), py = sy(f.y1) - k * 0.75 * z, size = Math.max(13, z * (f.kind === 1 ? 0.46 : 0.34)) * (k < 0.1 ? 1.4 - k * 4 : 1);
      x.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
      x.font = f.kind === 1 ? `700 ${Math.round(size)}px Cinzel, serif` : `800 ${Math.round(size)}px 'Alegreya Sans', sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.save();
      if (f.kind === 1) { x.shadowColor = `rgba(${f.rgb ?? '255,200,90'},0.95)`; x.shadowBlur = size * d * 0.6; }
      x.strokeStyle = 'rgba(16,8,6,0.92)';
      x.lineWidth = Math.max(3, size * 0.2);
      x.lineJoin = 'round';
      x.strokeText(f.text, px, py);
      x.restore();
      x.fillStyle = f.kind === 1 ? '#fff4d2' : `rgb(${f.rgb ?? '255,240,210'})`;
      x.fillText(f.text, px, py);
      x.globalAlpha = 1;
    }
  }
}
