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

/** Paints the whole map's ground. */
export function paintGround(map: RealmMap): HTMLCanvasElement {
  const { w, h, ground, biome } = map;
  const c = document.createElement('canvas');
  c.width = w * PX;
  c.height = h * PX;
  const x = c.getContext('2d')!;
  const rnd = seeded(w * 131 + h * 17);
  const at = (tx: number, ty: number): number => (tx < 0 || ty < 0 || tx >= w || ty >= h ? GR.Mountain : ground[ty * w + tx]!);
  const bio = (tx: number, ty: number): number => biome[Math.max(0, Math.min(h - 1, ty)) * w + Math.max(0, Math.min(w - 1, tx))]!;
  const dot = (cx: number, cy: number, r: number) => {
    x.beginPath();
    x.arc(cx * PX, cy * PX, r * PX, 0, Math.PI * 2);
    x.fill();
  };
  const each = (fn: (tx: number, ty: number, g: number, b: number) => void) => {
    for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) fn(tx, ty, at(tx, ty), bio(tx, ty));
  };
  const jit = (k: number) => (rnd() - 0.5) * k;

  // The land itself: washes of colour laid down a blot at a time, so one kind of country runs softly into the next.
  x.fillStyle = GRASS[0][0];
  x.fillRect(0, 0, c.width, c.height);
  for (let pass = 0; pass < 2; pass++) each((tx, ty, _g, b) => {
    x.globalAlpha = 0.8;
    x.fillStyle = GRASS[b]![Math.floor(rnd() * 4)]!;
    dot(tx + 0.5 + jit(0.7), ty + 0.5 + jit(0.7), 0.6 + rnd() * 0.35);
  });
  // Pigment pooling: broad lights and darks, as a wash dries.
  const blot = document.createElement('canvas');
  blot.width = Math.ceil(w / 2);
  blot.height = Math.ceil(h / 2);
  const bx = blot.getContext('2d')!;
  for (let yy = 0; yy < blot.height; yy++) for (let xx = 0; xx < blot.width; xx++) {
    const v = rnd();
    bx.fillStyle = v < 0.5 ? `rgba(40,60,20,${(0.5 - v) * 0.5})` : `rgba(255,250,220,${(v - 0.5) * 0.5})`;
    bx.fillRect(xx, yy, 1, 1);
  }
  x.globalAlpha = 1;
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(blot, 0, 0, c.width, c.height);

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

  // Roads: trodden earth, a darker edge, a paler crown, and they wander a little.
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
  for (const [width, colour] of [[0.5, 'rgba(96,74,44,0.32)'], [0.36, '#d9c491'], [0.15, 'rgba(255,246,222,0.45)']] as const) {
    x.lineWidth = width * PX;
    x.strokeStyle = colour;
    for (const road of map.roads) {
      trace(road);
      x.stroke();
    }
  }
  x.fillStyle = 'rgba(110,88,56,0.5)';
  for (const road of map.roads) for (const p of road) for (let i = 0; i < 3; i++) dot(p.x + jit(0.5), p.y + jit(0.3), 0.022);

  // Bridges: planks across the water, a rail either side. The great one in the middle is stone.
  each((tx, ty, g) => {
    if (g !== GR.Bridge) return;
    const stone = tx === (w - 1) / 2 && ty === (h - 1) / 2;
    const l = (tx - 0.22) * PX, t = (ty + 0.2) * PX, bw = 1.44 * PX, bh = 0.6 * PX;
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

  // The grain of the paper under it all.
  const id = x.getImageData(0, 0, c.width, c.height), px = id.data;
  for (let i = 0; i < px.length; i += 4) {
    const n = (rnd() - 0.5) * 14;
    px[i] = Math.max(0, Math.min(255, px[i]! + n));
    px[i + 1] = Math.max(0, Math.min(255, px[i + 1]! + n));
    px[i + 2] = Math.max(0, Math.min(255, px[i + 2]! + n * 0.8));
  }
  x.putImageData(id, 0, 0);
  return c;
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
