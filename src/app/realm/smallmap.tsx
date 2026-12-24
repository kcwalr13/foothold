// The small map: the whole country on one card, as far as you have seen it, to find your way by and to jump
// about on. A big country is far more than a screen: this is how you see where you are in it.
import { useEffect, useRef } from 'preact/hooks';
import { isMine } from '../../realm/data';
import { RING_NAMES } from '../../realm/gen';
import { BIO, GR, ST } from '../../realm/types';
import { bannerOf } from './art';
import type { RealmGame } from './game';
import { hashAt } from './noise';

const rgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
// What each kind of ground is washed with, in meadow, snow and heath: an atlas's colours, not the land's own.
const OPEN = ['#a9b86a', '#e6ebee', '#d8bb74'].map(rgb), WOOD = ['#8aa456', '#cfdadd', '#c49a5a'].map(rgb), SCREE = ['#b3ac74', '#d3dade', '#c9a868'].map(rgb), ROCK = ['#b0a688', '#c4ced8', '#c59a78'].map(rgb);
const INK = '#2a180c';

/** A canvas of a size, and its pencil. */
function sheet(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d')!];
}

/**
 * Paints the small map onto a canvas `cw` by `ch` (in the screen's own pixels; the canvas is `dpr` times that), as
 * a page of an atlas: parchment, the country washed in its colours as far as it has been seen, ranges, woods and
 * water drawn in ink (faintly where nobody has been: the lie of the land is known), roads dotted, places marked.
 */
export function paintSmallMap(c: HTMLCanvasElement, m: RealmGame, cw: number, ch: number, dpr: number): void {
  const map = m.g.map, { w, h } = map, k = cw / w;
  c.width = Math.round(cw * dpr);
  c.height = Math.round(ch * dpr);
  const x = c.getContext('2d')!, seen = (tx: number, ty: number): boolean => m.seen[Math.max(0, Math.min(h - 1, ty)) * w + Math.max(0, Math.min(w - 1, tx))] === 1;
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';

  // The parchment: stained, darker at its edges.
  const [paper, pp] = sheet(160, Math.round((160 * ch) / cw)), pid = pp.createImageData(paper.width, paper.height);
  for (let i = 0; i < paper.width * paper.height; i++) {
    const px = i % paper.width, py = Math.floor(i / paper.width), n = (hashAt(px >> 4, py >> 4, 1) + hashAt(px >> 3, py >> 3, 2) + hashAt(px >> 1, py >> 1, 3) + hashAt(px, py, 4)) / 4, edge = Math.min(px, py, paper.width - 1 - px, paper.height - 1 - py) / 16, v = 0.9 + n * 0.16 - Math.max(0, 1 - edge) * 0.14;
    pid.data.set([224 * v, 200 * v, 152 * v, 255], i * 4);
  }
  pp.putImageData(pid, 0, 0);
  x.drawImage(paper, 0, 0, c.width, c.height);

  // The colours of what has been seen, a dot to a tile, stretched soft; and the sea of what has not left bare.
  const [wash, wx] = sheet(w, h), id = wx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const g = map.ground[i]!, b = map.biome[i] === BIO.Snow ? 1 : map.biome[i] === BIO.Heath ? 2 : 0, wet = g === GR.Water || g === GR.Bridge;
    const col = wet ? OPEN[b]! : g === GR.Mountain ? ROCK[b]! : g === GR.Forest ? WOOD[b]! : g === GR.Rough ? SCREE[b]! : OPEN[b]!, v = 0.95 + hashAt(i % w, Math.floor(i / w), 5) * 0.09;
    id.data.set([col[0] * v, col[1] * v, col[2] * v, m.seen[i] === 1 ? 236 : 0], i * 4);
  }
  wx.putImageData(id, 0, 0);
  x.drawImage(wash, 0, 0, c.width, c.height);
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.lineCap = x.lineJoin = 'round';
  const at = (tx: number, ty: number): [number, number] => [(tx + 0.5) * k, (ty + 0.5) * k];

  // Water: a tile at a time it would be stairs. It is stretched soft, and drawn where that crosses a half: a shore
  // that bends, with an ink line along it.
  const F = 7, [mask, mx] = sheet(w, h), mid = mx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const g = map.ground[i]; if (g === GR.Water || g === GR.Bridge) mid.data[i * 4 + 3] = 255; }
  mx.putImageData(mid, 0, 0);
  const [half, hx] = sheet(w * 2, h * 2), [river, rx2] = sheet(w * F, h * F);
  hx.imageSmoothingQuality = rx2.imageSmoothingQuality = 'high';
  hx.drawImage(mask, 0, 0, half.width, half.height);
  rx2.drawImage(half, 0, 0, river.width, river.height);
  const rid = rx2.getImageData(0, 0, river.width, river.height), rd = rid.data;
  for (let i = 0; i < rd.length; i += 4) {
    const p = i / 4, X = (p % river.width) / F, Y = Math.floor(p / river.width) / F, v = rd[i + 3]! / 255 + (hashAt(Math.floor(X * 1.6), Math.floor(Y * 1.6), 12) - 0.5) * 0.12;
    if (v < 0.34) { rd[i + 3] = 0; continue; }
    const got = seen(Math.floor(X), Math.floor(Y)), ink = v < 0.5, wave = !ink && Math.sin(Y * 5 + Math.sin(X * 1.7) * 1.2) > 0.93;
    const [r, g, b] = got ? (ink ? [40, 66, 84] : wave ? [150, 200, 216] : v < 0.7 ? [124, 178, 196] : [92, 154, 182]) : ink ? [132, 100, 60] : [176, 172, 148];
    rd[i] = r!; rd[i + 1] = g!; rd[i + 2] = b!; rd[i + 3] = got ? 255 : ink ? 130 : 110;
  }
  rx2.putImageData(rid, 0, 0);
  x.drawImage(river, 0, 0, cw, ch);
  // Roads, as far as they have been found: a pale track with an edge, its corners walked off.
  const soft = map.roads.map((road) => road.map((_, i) => { let sx = 0, sy = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(road.length - 1, i + 3); j++) { sx += road[j]!.x; sy += road[j]!.y; n++; } const end = i === 0 || i === road.length - 1; return end ? road[i]! : { x: sx / n, y: sy / n }; }));
  for (const [lw, col] of [[Math.max(2, k * 0.66), 'rgba(70,42,18,0.8)'], [Math.max(1, k * 0.34), '#f6e4b6']] as const) {
    x.strokeStyle = col; x.lineWidth = lw;
    for (const road of soft) {
      x.beginPath();
      let on = false;
      for (const p of road) { if (!seen(Math.floor(p.x), Math.floor(p.y))) { on = false; continue; } if (on) x.lineTo(p.x * k, p.y * k); else x.moveTo(p.x * k, p.y * k); on = true; }
      x.stroke();
    }
  }
  // Ranges and woods, from the north down, so that each stands before the one behind it.
  const S = Math.max(2.6, k * 1.5);
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const i = ty * w + tx, g = map.ground[i], got = m.seen[i] === 1, q = hashAt(tx, ty, 8);
    if (g === GR.Mountain && (tx + ty * 2) % 3 === 0) {
      const px = (tx + 0.5 + (q - 0.5) * 0.6) * k, py = (ty + 0.9) * k, H = S * (1 + q * 0.5), W = S * 0.72, b = map.biome[i];
      x.globalAlpha = got ? 1 : 0.4;
      x.beginPath(); x.moveTo(px - W, py); x.lineTo(px - W * 0.1, py - H); x.lineTo(px + W, py); x.closePath();
      x.fillStyle = !got ? '#dcc391' : b === BIO.Snow ? '#f7fafc' : b === BIO.Heath ? '#e2a878' : '#e4dcc4'; x.fill();
      x.beginPath(); x.moveTo(px - W * 0.1, py - H); x.lineTo(px + W, py); x.lineTo(px + W * 0.1, py); x.lineTo(px + W * 0.16, py - H * 0.45); x.closePath();
      x.fillStyle = !got ? '#b99a64' : b === BIO.Snow ? '#8fa3ba' : b === BIO.Heath ? '#8f5638' : '#857a68'; x.fill();
      x.strokeStyle = INK; x.lineWidth = Math.max(0.6, k * 0.15);
      x.beginPath(); x.moveTo(px - W, py); x.lineTo(px - W * 0.1, py - H); x.lineTo(px + W, py); x.stroke();
    } else if (g === GR.Forest && (tx + ty) % 2 === 0) {
      const px = (tx + 0.5 + (q - 0.5) * 0.7) * k, py = (ty + 0.7) * k, R = S * (0.36 + q * 0.12), b = map.biome[i];
      x.globalAlpha = got ? 1 : 0.32;
      x.fillStyle = INK; x.beginPath(); x.arc(px, py - R * 0.5, R * 1.16, 0, 6.3); x.fill();
      x.fillStyle = !got ? '#cbb07a' : b === BIO.Snow ? '#7fa09a' : b === BIO.Heath ? '#b8662a' : '#4f7f36'; x.beginPath(); x.arc(px, py - R * 0.5, R * 0.92, 0, 6.3); x.fill();
      if (got) { x.fillStyle = b === BIO.Snow ? '#d9e8e6' : b === BIO.Heath ? '#e59a48' : '#8dbb55'; x.beginPath(); x.arc(px - R * 0.28, py - R * 0.78, R * 0.46, 0, 6.3); x.fill(); }
    }
  }
  x.globalAlpha = 1;

  // The names of the regions you have found the middle of.
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (const l of map.labels) {
    if (!seen(Math.floor(l.x), Math.floor(l.y))) continue;
    const [lx, ly] = at(l.x - 0.5, l.y - 3.1);
    x.font = `700 ${Math.max(9, Math.min(12, 2.7 * k * l.size))}px Cinzel, serif`;
    x.lineWidth = 3.2;
    x.strokeStyle = 'rgba(250, 236, 200, 0.85)';
    x.strokeText(l.text, lx, ly);
    x.fillStyle = '#3a1e0a';
    x.fillText(l.text, lx, ly);
  }
  /** A pennant on its pole, standing on a point. */
  const pennant = (px: number, py: number, col: string, s: number) => {
    x.strokeStyle = INK; x.lineWidth = 1.5 * s; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - 9 * s); x.stroke();
    x.fillStyle = col; x.lineWidth = 0.8; x.beginPath(); x.moveTo(px, py - 9 * s); x.lineTo(px + 7 * s, py - 6.8 * s); x.lineTo(px, py - 4.4 * s); x.closePath(); x.fill(); x.stroke();
  };
  // Places: ways that wild things hold, mines and lookouts under a flag, and towns.
  for (const s of m.g.sites) {
    if (!seen(s.x, s.y)) continue;
    const [px, py] = at(s.x, s.y), owner = m.owners[s.id] ?? -1;
    if ((s.kind === ST.Den || s.kind === ST.Lair || s.kind === ST.Camp) && !m.gone[s.id]) {
      x.fillStyle = INK; x.strokeStyle = '#f6d98c'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(px, py - 4.6); x.lineTo(px + 4.6, py); x.lineTo(px, py + 4.6); x.lineTo(px - 4.6, py); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#ff7a4a'; for (const q of [-1.3, 1.3]) { x.beginPath(); x.arc(px + q, py - 0.2, 0.8, 0, 6.3); x.fill(); }
    } else if ((isMine(s.kind) || s.kind === ST.Lookout) && owner >= 0) pennant(px - 1, py + 3, bannerOf(owner).main, 0.8);
  }
  for (const s of m.g.sites) {
    if (s.kind !== ST.Town || !seen(s.x, s.y)) continue;
    // A keep between two towers, its roofs in the colours of whoever holds it.
    const [px, py] = at(s.x, s.y), col = bannerOf(m.owners[s.id] ?? -1).main, u = 1.15;
    x.strokeStyle = INK; x.lineWidth = 1.1;
    const block = (l: number, t: number, bw: number, bh: number) => { x.fillStyle = '#efe6cf'; x.beginPath(); x.rect(px + l * u, py + t * u, bw * u, bh * u); x.fill(); x.stroke(); };
    const roof = (cx: number, t: number, half: number, up: number) => { x.fillStyle = col; x.beginPath(); x.moveTo(px + (cx - half) * u, py + t * u); x.lineTo(px + cx * u, py + (t - up) * u); x.lineTo(px + (cx + half) * u, py + t * u); x.closePath(); x.fill(); x.stroke(); };
    block(-6.4, -2.6, 3.6, 7); block(2.8, -2.6, 3.6, 7); block(-3, -5, 6, 9.4); roof(-4.6, -2.6, 2.6, 4); roof(4.6, -2.6, 2.6, 4); roof(0, -5, 4, 5.4);
    x.fillStyle = INK; x.fillRect(px - 1.1 * u, py + 0.6 * u, 2.2 * u, 3.8 * u);
  }
  // Heroes: yours, and any of the rival's you can see just now.
  m.g.heroes.forEach((hero, i) => {
    const s = m.shown[i];
    if (!s || s.gone || hero.down) return;
    if (hero.owner !== m.me && m.vis[Math.round(s.y) * w + Math.round(s.x)] === 0) return;
    const [px, py] = at(s.x, s.y);
    x.fillStyle = INK; x.beginPath(); x.arc(px, py, 6, 0, 6.3); x.fill();
    x.fillStyle = '#ffe6a4'; x.beginPath(); x.arc(px, py, 5, 0, 6.3); x.fill();
    x.fillStyle = bannerOf(hero.owner).main; x.beginPath(); x.arc(px, py, 3.7, 0, 6.3); x.fill();
  });
  // What the screen is showing.
  const vw = m.view.w / m.cam.zoom, vh = m.view.h / m.cam.zoom;
  for (const [lw, col] of [[3.4, INK], [1.6, '#ffe08a']] as const) { x.strokeStyle = col; x.lineWidth = lw; x.strokeRect((m.cam.x - vw / 2) * k, (m.cam.y - vh / 2) * k, vw * k, vh * k); }
  // A rose of the winds, in whichever corner has been seen least.
  const R = Math.min(17, cw * 0.055), corners = [[R + 9, ch - R - 9], [cw - R - 9, ch - R - 9], [R + 9, R + 11], [cw - R - 9, R + 11]] as const, dark = corners.map(([px, py]) => { let n = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (seen(Math.floor(px / k) + dx, Math.floor(py / k) + dy)) n++; return n; });
  const [rx, ry] = corners[dark.indexOf(Math.min(...dark))]!;
  x.save(); x.translate(rx, ry); x.globalAlpha = 0.85; x.strokeStyle = INK; x.lineWidth = 0.9; x.beginPath(); x.arc(0, 0, R * 0.62, 0, 6.3); x.stroke();
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, L = i % 2 ? R * 0.62 : R; x.save(); x.rotate(a); for (const q of [-1, 1]) { x.fillStyle = q < 0 ? '#f0dba6' : INK; x.beginPath(); x.moveTo(0, -L); x.lineTo(q * R * 0.17, -R * 0.17); x.lineTo(0, 0); x.closePath(); x.fill(); x.stroke(); } x.restore(); }
  x.fillStyle = INK; x.font = `700 ${Math.round(R * 0.52)}px Cinzel, serif`; x.fillText('N', 0, -R - R * 0.26); x.restore();
}

/** The card: the map, where you are, and a way back. A tap on the map takes the screen there. */
export function SmallMap({ m, rev, onClose }: { m: RealmGame; rev: number; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const map = m.g.map;
  // As big as the screen allows beside its own words: a square country is as tall as the card, a long one as wide.
  const room = { w: m.view.w - 220, h: m.view.h - 46 };
  const k = Math.min(room.w / map.w, room.h / map.h), cw = Math.floor(map.w * k), ch = Math.floor(map.h * k);
  useEffect(() => {
    if (canvas.current) paintSmallMap(canvas.current, m, cw, ch, Math.min(3, window.devicePixelRatio || 1));
  }, [rev, cw, ch]);
  const go = (e: MouseEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    m.centreOn(((e.clientX - r.left) / r.width) * map.w - 0.5, ((e.clientY - r.top) / r.height) * map.h - 0.5);
    onClose();
  };
  // Where the screen is looking, in words.
  const here = map.regions[map.region[Math.max(0, Math.min(map.h - 1, Math.round(m.cam.y))) * map.w + Math.max(0, Math.min(map.w - 1, Math.round(m.cam.x)))] ?? -1];
  const found = map.regions.filter((r) => m.seen[r.y * map.w + r.x] === 1).length;
  return (
    <div class="r-veil" onClick={onClose}>
      <div class="r-card r-small" onClick={(e) => e.stopPropagation()}>
        <canvas ref={canvas} class="r-smallmap" style={{ width: `${cw}px`, height: `${ch}px` }} role="img" aria-label={`The map of ${map.name}: tap a place to go there`} onClick={go} />
        <div class="r-smallside">
          <b class="r-title">{map.name}</b>
          {map.regions.length > 0 && <p>{found} of {map.regions.length} regions found.</p>}
          {here && m.seen[here.y * map.w + here.x] === 1 && <p>You are looking at <b>{here.name}</b>, {here.ring === 0 ? (here.side === m.me ? 'your home country' : "the rival's home country") : here.ring === 3 ? 'the heart of the realm' : `in ${RING_NAMES[here.ring]!.toLowerCase()}`}.</p>}
          <p class="r-dim">Tap the map to go there. A dark diamond with eyes in it is a way that wild things hold; a pennant, a mine under a flag.</p>
          <span class="r-grow" />
          <button class="r-btn" onClick={onClose}>Back</button>
        </div>
      </div>
    </div>
  );
}
