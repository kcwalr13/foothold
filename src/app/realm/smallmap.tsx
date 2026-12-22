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
// What each kind of ground looks like from a long way up, in meadow, snow and heath.
const OPEN = ['#6f8f3f', '#dfe6ec', '#b39a4e'].map(rgb), WOOD = ['#2f5a2c', '#5f7f78', '#8a5a2c'].map(rgb), SCREE = ['#8d8157', '#b9c2ca', '#9a7f46'].map(rgb);
const ROCK = ['#6d675c', '#8792a0', '#7a5a42'].map(rgb), WATER = rgb('#2f6d92'), ROAD = rgb('#c9a263'), BRIDGE = rgb('#8a5c34'), UNSEEN = rgb('#cbb486');

/** Paints the small map onto a canvas `cw` by `ch` (in the screen's own pixels; the canvas is `dpr` times that). */
export function paintSmallMap(c: HTMLCanvasElement, m: RealmGame, cw: number, ch: number, dpr: number): void {
  const map = m.g.map, { w, h } = map;
  c.width = Math.round(cw * dpr);
  c.height = Math.round(ch * dpr);
  const x = c.getContext('2d')!;
  // The ground, a dot to a tile, stretched soft.
  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  const sx = small.getContext('2d')!, id = sx.createImageData(w, h), px = id.data;
  for (let i = 0; i < w * h; i++) {
    const g = map.ground[i]!, b = map.biome[i] === BIO.Snow ? 1 : map.biome[i] === BIO.Heath ? 2 : 0;
    // A light from the north-west on the ranges and the woods, as on the big map: each dot against the one up and to
    // the left of it. Where nobody has been, the old map's faint word for the lie of the land, as `fog.ts` has it.
    const up = i > w ? map.ground[i - w - 1]! : g, k = m.seen[i] === 0 ? (g === GR.Mountain ? 0.8 : g === GR.Water ? 0.86 : g === GR.Forest ? 0.91 : 0.985 + hashAt(i % w, Math.floor(i / w), 3) * 0.03) : g === up ? 1 : g === GR.Mountain || g === GR.Forest ? 1.16 : up === GR.Mountain || up === GR.Forest ? 0.8 : 1;
    const col = m.seen[i] === 0 ? UNSEEN : g === GR.Water ? WATER : g === GR.Mountain ? ROCK[b]! : g === GR.Forest ? WOOD[b]! : g === GR.Rough ? SCREE[b]! : g === GR.Road ? ROAD : g === GR.Bridge ? BRIDGE : OPEN[b]!;
    px[i * 4] = Math.min(255, col[0] * k);
    px[i * 4 + 1] = Math.min(255, col[1] * k);
    px[i * 4 + 2] = Math.min(255, col[2] * k);
    px[i * 4 + 3] = 255;
  }
  sx.putImageData(id, 0, 0);
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(small, 0, 0, cw, ch);
  const k = cw / w, at = (tx: number, ty: number): [number, number] => [(tx + 0.5) * k, (ty + 0.5) * k];
  const INK = '#1a0f08';

  // The names of the regions you have found the middle of.
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (const l of map.labels) {
    if (m.seen[Math.floor(l.y) * w + Math.floor(l.x)] === 0) continue;
    const [lx, ly] = at(l.x - 0.5, l.y - 0.5);
    x.font = `700 ${Math.max(8.5, Math.min(11, 2.5 * k * l.size))}px Cinzel, serif`;
    x.lineJoin = 'round';
    x.lineWidth = 2.6;
    x.strokeStyle = 'rgba(20, 12, 6, 0.75)';
    x.strokeText(l.text, lx, ly);
    x.fillStyle = '#fff0c8';
    x.fillText(l.text, lx, ly);
  }
  // Places: dens that still stand, mines and lookouts under a flag, and towns.
  for (const s of m.g.sites) {
    if (m.seen[s.y * w + s.x] === 0) continue;
    const [px0, py0] = at(s.x, s.y), owner = m.owners[s.id] ?? -1;
    if ((s.kind === ST.Den || s.kind === ST.Lair || s.kind === ST.Camp) && !m.gone[s.id]) {
      x.fillStyle = INK;
      x.beginPath();
      x.moveTo(px0, py0 - 3.2);
      x.lineTo(px0 + 3.2, py0);
      x.lineTo(px0, py0 + 3.2);
      x.lineTo(px0 - 3.2, py0);
      x.fill();
    } else if ((isMine(s.kind) || s.kind === ST.Lookout) && owner >= 0) {
      x.fillStyle = bannerOf(owner).main;
      x.strokeStyle = INK;
      x.lineWidth = 0.8;
      x.beginPath();
      x.arc(px0, py0, 2.1, 0, Math.PI * 2);
      x.fill();
      x.stroke();
    }
  }
  for (const s of m.g.sites) {
    if (s.kind !== ST.Town || m.seen[s.y * w + s.x] === 0) continue;
    const [px0, py0] = at(s.x, s.y);
    x.fillStyle = bannerOf(m.owners[s.id] ?? -1).main;
    x.strokeStyle = INK;
    x.lineWidth = 1.3;
    x.beginPath();
    x.rect(px0 - 4.5, py0 - 4.5, 9, 9);
    x.fill();
    x.stroke();
    x.fillStyle = '#fff8e2';
    x.fillRect(px0 - 1.3, py0 - 0.5, 2.6, 5);
  }
  // Heroes: yours, and any of the rival's you can see just now.
  m.g.heroes.forEach((hero, i) => {
    const s = m.shown[i];
    if (!s || s.gone || hero.down) return;
    if (hero.owner !== m.me && m.vis[Math.round(s.y) * w + Math.round(s.x)] === 0) return;
    const [px0, py0] = at(s.x, s.y);
    x.fillStyle = bannerOf(hero.owner).main;
    x.strokeStyle = '#fff8e2';
    x.lineWidth = 1.6;
    x.beginPath();
    x.arc(px0, py0, 4, 0, Math.PI * 2);
    x.fill();
    x.stroke();
    x.strokeStyle = INK;
    x.lineWidth = 0.8;
    x.beginPath();
    x.arc(px0, py0, 4.9, 0, Math.PI * 2);
    x.stroke();
  });
  // What the screen is showing.
  const vw = m.view.w / m.cam.zoom, vh = m.view.h / m.cam.zoom;
  x.strokeStyle = INK;
  x.lineWidth = 3;
  x.strokeRect((m.cam.x - vw / 2) * k, (m.cam.y - vh / 2) * k, vw * k, vh * k);
  x.strokeStyle = '#ffdf8c';
  x.lineWidth = 1.4;
  x.strokeRect((m.cam.x - vw / 2) * k, (m.cam.y - vh / 2) * k, vw * k, vh * k);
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
          <p class="r-dim">Tap the map to go there. A black diamond is a way that wild things hold.</p>
          <span class="r-grow" />
          <button class="r-btn" onClick={onClose}>Back</button>
        </div>
      </div>
    </div>
  );
}
