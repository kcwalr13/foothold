// Draws the Realm: the painted ground, everything that stands on it sorted so that nearer things overlap
// further ones, the light of the hour, and parchment over country nobody has seen.
import { classOf } from '../../realm/data';
import { speck } from '../../realm/map';
import { BIO, GR, ST, type Hero, type RealmMap, type Site } from '../../realm/types';
import { K } from '../../sim/types';
import { Pen, ToyBox, brush, fire, home, smoke, type Sprite, type Stage } from '../toys';
import {
  DEN_FIRE, INK, LOOKOUT_FLAG, MINE_FLAG, SHRINE_LIGHT, TOWN_LOOKS, bannerOf, creatureHalf, paintBarrow, paintChest, paintShrine, paintWell, paintCreature, paintDen, paintDwelling, paintLair, paintFir, paintHero, paintLookout, paintMine, paintSawmill, MILL_FLAG,
  paintPeak, paintRock, paintTown, paintTree, townLook, type Banner,
} from './art';
import type { RealmGame } from './game';
import { GroundSheet, PARCHMENT, parchment } from './paint';

/** Something that stands on the map and never moves: a tree, a peak, a rock. */
interface Prop {
  x: number;
  y: number;
  key: string;
  half: number;
  paint: (p: Pen) => void;
  flip: number;
  scale: number;
}

function propsOf(map: RealmMap): Prop[] {
  const out: Prop[] = [];
  const { w, h, ground, biome } = map;
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const g = ground[ty * w + tx]!, b = biome[ty * w + tx]!;
    const r = (k: number) => speck(tx, ty, 100 + k) / 1000;
    if (g === GR.Forest) {
      const n = 2 + (r(0) < 0.45 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const v = Math.floor(r(10 + i) * 3), fir = b === BIO.Snow ? r(20 + i) < 0.9 : b === BIO.Heath ? r(20 + i) < 0.2 : r(20 + i) < 0.3;
        const x = tx + 0.2 + r(30 + i) * 0.6, y = ty + 0.25 + ((i + r(40 + i)) / n) * 0.7;
        const scale = 0.85 + r(50 + i) * 0.35;
        if (fir) out.push({ x, y, key: `fir${v}${b === BIO.Snow ? 's' : ''}`, half: 1.5, paint: (p) => paintFir(p, v, b === BIO.Snow), flip: 1, scale });
        else out.push({ x, y, key: `tree${v}${b === BIO.Heath ? 'a' : ''}`, half: 1.3, paint: (p) => paintTree(p, v, b === BIO.Heath), flip: r(60 + i) < 0.5 ? 1 : -1, scale });
      }
    } else if (g === GR.Mountain) {
      const v = Math.floor(r(1) * 3), look = b === BIO.Snow ? 1 : b === BIO.Heath ? 2 : 0;
      // A peak stands two tiles tall: one just south of a pass is a low one, or it hides the road and whoever holds it.
      const way = (dy: number): boolean => [-1, 0, 1].some((dx) => {
        const q = ty + dy < 0 || tx + dx < 0 || tx + dx >= w ? GR.Mountain : ground[(ty + dy) * w + tx + dx]!;
        return q === GR.Road || q === GR.Bridge;
      });
      const low = way(-1) ? 0.5 : way(-2) ? 0.72 : 1;
      out.push({ x: tx + 0.5 + (r(2) - 0.5) * 0.4, y: ty + 0.72 + (r(3) - 0.5) * 0.3, key: `peak${v}${look}`, half: 2.1, paint: (p) => paintPeak(p, v, look), flip: r(4) < 0.5 ? 1 : -1, scale: (0.86 + r(5) * 0.3) * low });
    } else if (g === GR.Rough && r(6) < 0.8) {
      const v = Math.floor(r(7) * 3), look = b === BIO.Snow ? 1 : b === BIO.Heath ? 2 : 0;
      out.push({ x: tx + 0.3 + r(8) * 0.4, y: ty + 0.4 + r(9) * 0.4, key: `rock${v}${look}`, half: 0.7, paint: (p) => paintRock(p, v, look), flip: r(4) < 0.5 ? 1 : -1, scale: 0.9 + r(5) * 0.4 });
    }
  }
  return out.sort((a, b) => a.y - b.y);
}

/** How big a wild thing is drawn where it stands guard on the map: the great ones smaller than life, or they hide what they guard. */
const GUARD_SIZE: Partial<Record<number, number>> = { [K.Ogre]: 0.82, [K.Troll]: 0.8, [K.HillGiant]: 0.66, [K.Golem]: 0.76, [K.Wyvern]: 0.8, [K.Wyrm]: 0.62 };

/** Fog pixels to a tile: small, since fog is all soft edges. */
const FOG_PX = 8;

/** A hero is drawn larger than life on the map: it is the piece you play. */
const HERO_SCALE = 1.28;
/** And a town is the grandest thing on it. */
const TOWN_SCALE = 1.18;

/** The light at an hour of the day, as a colour to multiply the picture by, and how dark the shadows are. */
const HOURS: readonly (readonly [number, number, number, number])[] = [
  [0, 255, 226, 196], [0.16, 255, 244, 226], [0.45, 255, 255, 255], [0.7, 255, 238, 205], [0.86, 252, 198, 150], [0.94, 214, 170, 172], [1, 150, 160, 208],
];
function lightAt(t: number): string {
  let i = 0;
  while (i + 2 < HOURS.length && HOURS[i + 1]![0] < t) i++;
  const a = HOURS[i]!, b = HOURS[i + 1]!, k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
  const m = (j: 1 | 2 | 3) => Math.round(a[j] + (b[j] - a[j]) * k);
  return `rgb(${m(1)},${m(2)},${m(3)})`;
}

export class RealmRenderer {
  private readonly x: CanvasRenderingContext2D;
  private readonly toys = new ToyBox();
  private readonly pen: Pen;
  /** The ground, in pieces (the tests ask it whether everything in view has been painted). */
  readonly sheet: GroundSheet;
  private readonly props: Prop[];
  private readonly fog = document.createElement('canvas');
  private readonly dim = document.createElement('canvas');
  private readonly veil = document.createElement('canvas');
  private readonly haze = document.createElement('canvas');
  private readonly paper: HTMLCanvasElement;
  private fogRev = -1;
  private dpr = 1;
  private z = 44;
  private now = 0;
  private st!: Stage;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly m: RealmGame) {
    this.x = canvas.getContext('2d')!;
    this.pen = new Pen(this.x);
    this.sheet = new GroundSheet(m.g.map);
    this.props = propsOf(m.g.map);
    this.paper = parchment();
    this.fog.width = this.dim.width = m.g.map.w;
    this.fog.height = this.dim.height = m.g.map.h;
    this.resize();
  }

  resize(): void {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    this.canvas.width = Math.max(1, Math.round(r.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * this.dpr));
    this.toys.dpr = this.dpr;
    this.m.resize(r.width, r.height);
  }

  /** Screen position of a point given in tiles. */
  private sx(tx: number): number {
    return this.m.view.w / 2 + (tx - this.m.cam.x) * this.z;
  }
  private sy(ty: number): number {
    return this.m.view.h / 2 + (ty - this.m.cam.y) * this.z;
  }

  private sprite(key: string, half: number, paint: (p: Pen) => void): Sprite {
    return this.toys.get(key, this.z, half, paint, INK, 'top');
  }

  /** Stamps a picture standing on a point, with the shadow the hour gives it. */
  private stand(s: Sprite, px: number, py: number, flip = 1, scale = 1, lift = 0): void {
    const x = this.x, d = this.dpr, t = this.m.sun;
    // The sun comes up in the east and goes down in the west: shadows swing from one side to the other and are shortest at noon.
    const lean = (t - 0.5) * 2.6, len = 0.22 + Math.abs(t - 0.5) * 0.5;
    x.setTransform(d * flip * scale, 0, -lean * len * d * scale, len * d * scale, (px + lift * lean * len * this.z) * d, (py - 0) * d);
    x.globalAlpha = t > 0.93 ? 0.1 : 0.2;
    x.imageSmoothingEnabled = false;
    this.toys.cast(x, s, this.z);
    x.imageSmoothingEnabled = true;
    x.globalAlpha = 1;
    x.setTransform(d * flip * scale, 0, 0, d * scale, px * d, (py - lift * this.z) * d);
    this.toys.put(x, s, this.z);
  }

  /** A flag flying from a pole top, in a side's colours. */
  private flag(px: number, py: number, team: Banner, size: number, phase: number): void {
    const p = brush(this.st, px, py), t = this.now / 240 + phase;
    const L = 0.46 * size, H = 0.26 * size;
    const top: number[] = [], bot: number[] = [];
    for (let i = 0; i <= 4; i++) {
      const k = i / 4, wave = Math.sin(t - i * 0.95) * 0.05 * size * k;
      top.push(k * L, wave);
      bot.unshift(k * L, H * (1 - k * 0.25) + wave);
    }
    p.p(team.main, [...top, ...bot]).k(INK, 0.022 * size);
    p.l(team.light, 0.035 * size, [0.05 * size, H * 0.5, L * 0.8, H * 0.42 + Math.sin(t - 2.5) * 0.04 * size]);
    home(this.st);
  }

  private pole(px: number, py: number, hgt: number): void {
    const p = brush(this.st, px, py);
    p.l(INK, 0.05, [0, 0, 0, -hgt]);
    p.l('#8a5a34', 0.025, [0, 0, 0, -hgt]);
    home(this.st);
  }

  private drawSite(s: Site): void {
    const z = this.z, px = this.sx(s.x + 0.5), py = this.sy(s.y + (s.kind === ST.Town ? 0.5 : 0.72));
    const owner = this.m.owners[s.id] ?? s.owner;
    const team = bannerOf(owner), snow = this.m.g.map.biome[s.y * this.m.g.map.w + s.x] === BIO.Snow;
    const night = this.m.sun > 0.82;
    switch (s.kind) {
      case ST.Town: {
        const t = this.m.g.towns.find((q) => q.site === s.id);
        const walls = t?.built[7] ?? 0;
        const T = TOWN_SCALE;
        // A town looks as the people who built it build, whoever holds it now.
        const look = townLook(t?.people ?? ''), L = TOWN_LOOKS[look]!;
        this.stand(this.sprite(`town${look}o${owner}${walls > 0 ? 'w' : ''}`, 2.9, (p) => paintTown(p, team, walls, look)), px, py, 1, T);
        L.flags.forEach(([fx, fy], i) => {
          this.pole(px + fx * T * z, py + fy * T * z, 0.42);
          this.flag(px + fx * T * z, py + (fy * T - 0.42) * z, team, i === 0 ? 1 : 0.8, s.id + i * 1.7);
        });
        smoke(this.st, px + L.smoke[0] * T * z, py + L.smoke[1] * T * z, 0.5, s.id, 'rgba(250,250,245,0.9)');
        home(this.st);
        if (night) {
          const p = brush(this.st, px, py);
          for (const [wx, wy] of L.windows) p.b('#ffd76a', wx * T, wy * T, 0.075 * T, 0.13 * T, 0.02);
          home(this.st);
        }
        break;
      }
      case ST.Gold: case ST.Crystal: {
        const cr = s.kind === ST.Crystal;
        this.stand(this.sprite(`mine${cr ? 'c' : 'g'}${snow ? 's' : ''}`, 1.4, (p) => paintMine(p, cr, snow)), px, py);
        if (owner >= 0) {
          this.pole(px + MINE_FLAG[0] * z, py + MINE_FLAG[1] * z, 0.6);
          this.flag(px + MINE_FLAG[0] * z, py + (MINE_FLAG[1] - 0.6) * z, team, 0.8, s.id);
        }
        break;
      }
      case ST.Sawmill: case ST.IronMine: {
        const iron = s.kind === ST.IronMine;
        this.stand(iron ? this.sprite(`minei${snow ? 's' : ''}`, 1.4, (p) => paintMine(p, false, snow, true)) : this.sprite(`sawmill${snow ? 's' : ''}`, 1.4, (p) => paintSawmill(p, snow)), px, py);
        if (owner >= 0) {
          const [fx, fy] = iron ? MINE_FLAG : MILL_FLAG;
          this.pole(px + fx * z, py + fy * z, 0.6);
          this.flag(px + fx * z, py + (fy - 0.6) * z, team, 0.8, s.id);
        }
        break;
      }
      case ST.Chest:
        this.stand(this.sprite(`chest${s.tier}`, 0.9, (p) => paintChest(p, s.tier)), px, py - 0.1 * z);
        break;
      case ST.Lookout:
        this.stand(this.sprite('lookout', 2, (p) => paintLookout(p)), px, py);
        if (owner >= 0) {
          this.pole(px + LOOKOUT_FLAG[0] * z, py + LOOKOUT_FLAG[1] * z, 0.4);
          this.flag(px + LOOKOUT_FLAG[0] * z, py + (LOOKOUT_FLAG[1] - 0.4) * z, team, 0.75, s.id);
        }
        break;
      case ST.Den:
        this.stand(this.sprite('den', 1, (p) => paintDen(p)), px + 0.1 * z, py - 0.25 * z, 1, 0.8);
        fire(this.st, px + (0.1 + DEN_FIRE[0] * 0.8) * z, py + (-0.25 + DEN_FIRE[1]) * z, 0.7, s.id);
        home(this.st);
        break;
      case ST.Lair:
        this.stand(this.sprite(`lair${s.tier}`, 1.5, (p) => paintLair(p, s.tier)), px, py - 0.1 * z);
        break;
      case ST.Dwelling:
        this.stand(this.sprite('dwelling', 1.5, (p) => paintDwelling(p)), px, py - 0.1 * z);
        break;
      case ST.Camp:
        // A band at a crossroads: its camp, and its fire. (Nothing at all while no band is out.)
        this.stand(this.sprite('den', 1, (p) => paintDen(p)), px + 0.1 * z, py - 0.25 * z, 1, 0.8);
        fire(this.st, px + (0.1 + DEN_FIRE[0] * 0.8) * z, py + (-0.25 + DEN_FIRE[1]) * z, 0.7, s.id);
        home(this.st);
        break;
      case ST.Barrow: {
        // An emptied barrow stays on the map as it was left: open, and dark inside.
        const b = this.m.g.map.biome[s.y * this.m.g.map.w + s.x], look = b === BIO.Snow ? 1 : b === BIO.Heath ? 2 : 0, open = !!this.m.gone[s.id];
        this.stand(this.sprite(`barrow${s.tier}${look}${open ? 'o' : ''}`, 1.7, (p) => paintBarrow(p, s.tier, look, open)), px, py);
        break;
      }
      case ST.Shrine: {
        this.stand(this.sprite('shrine', 1.3, (p) => paintShrine(p)), px, py);
        // Its light breathes.
        const x = this.x, k = 0.5 + 0.5 * Math.sin(this.now / 700 + s.id);
        x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        x.globalAlpha = 0.16 + 0.14 * k;
        x.fillStyle = '#bff4ff';
        x.beginPath();
        x.arc(px + SHRINE_LIGHT[0] * z, py + SHRINE_LIGHT[1] * z, (0.3 + 0.08 * k) * z, 0, Math.PI * 2);
        x.fill();
        x.globalAlpha = 1;
        break;
      }
      case ST.Well:
        this.stand(this.sprite('well', 1.3, (p) => paintWell(p)), px, py);
        break;
      default:
    }
  }

  /** The wild things that guard a place, standing in front of it: one figure for each kind, the strongest in the middle. */
  private drawGuards(s: Site): void {
    const guards = this.m.guards[s.id] ?? s.guards;
    const z = this.z, n = Math.min(3, guards.length);
    for (let i = 0; i < n; i++) {
      const st = guards[i]!, off = n === 1 ? 0 : (i - (n - 1) / 2) * 0.62;
      const side = s.kind === ST.Den ? 0 : -0.15;
      const bob = Math.sin(this.now / 420 + s.id * 2 + i) * 0.015;
      const flip = s.turn === 2 ? -1 : 1;
      const sp = this.sprite(`c${st.kind}n0`, creatureHalf(st.kind), (p) => paintCreature(p, st.kind, bannerOf(-1), 0));
      this.stand(sp, this.sx(s.x + 0.5 + off + side), this.sy(s.y + 1.02 + (i === 1 ? 0.08 : 0)) + bob * z, flip, GUARD_SIZE[st.kind] ?? 0.92);
    }
  }

  private drawHero(h: Hero, i: number): void {
    const s = this.m.shown[i];
    if (!s || s.gone) return;
    // A hero in a town stands beside its gate, not in it.
    const inTown = !s.moving && this.m.g.sites.some((q) => q.kind === ST.Town && q.x === h.x && q.y === h.y);
    // Heroes that stand together stand side by side.
    const z = this.z, px = this.sx(s.x + 0.5 + this.m.beside(i)), py = this.sy(s.y + 0.86 + (inTown ? 0.12 : 0));
    const team = bannerOf(h.owner);
    const pose = s.moving ? 1 + (Math.floor(s.walked * 3.2) % 2) : 0;
    const bob = s.moving ? Math.abs(Math.sin(s.walked * Math.PI * 3.2)) * 0.05 : 0;
    if (h.owner === this.m.me && this.m.sel.value === h.id && this.m.phase.value === 'morning') {
      // The picked hero stands in a ring of its own colour.
      const x = this.x, k = 0.5 + 0.5 * Math.sin(this.now / 300);
      x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      x.beginPath();
      x.ellipse(px, py + 0.02 * z, (0.62 + 0.03 * k) * z, (0.26 + 0.012 * k) * z, 0, 0, Math.PI * 2);
      x.strokeStyle = '#fff6c8';
      x.lineWidth = 0.13 * z;
      x.stroke();
      x.strokeStyle = team.main;
      x.lineWidth = 0.07 * z;
      x.stroke();
    }
    const cls = classOf(h.kind, h.who).spec - 1;
    const sp = this.sprite(`h${cls}t${h.owner}p${pose}`, creatureHalf(K.Champion), (p) => paintHero(p, cls, team, pose));
    this.stand(sp, px, py - bob * z, s.face, HERO_SCALE);
    // Its banner, on a pole at its back.
    const bx = px - s.face * 0.34 * HERO_SCALE * z, by = py - (0.72 * HERO_SCALE + bob) * z;
    this.pole(bx, by, 0.95);
    this.flag(bx, by - 0.95 * z, team, 0.95, h.id * 2.3);
  }

  /**
   * Parchment over country nobody has seen, and a little shade over what is out of sight just now. The fog is
   * painted small, only when it changes, and each frame stretches it over the map in one stroke: its edge comes
   * out soft for nothing, and a frame costs no more for it.
   */
  private drawFog(ox: number, oy: number): void {
    const m = this.m, map = m.g.map, x = this.x, d = this.dpr;
    if (this.fogRev !== m.fogRev) {
      this.fogRev = m.fogRev;
      const fx = this.fog.getContext('2d')!, dx = this.dim.getContext('2d')!;
      const a = fx.createImageData(map.w, map.h), b = dx.createImageData(map.w, map.h);
      for (let i = 0; i < map.w * map.h; i++) {
        a.data[i * 4 + 3] = m.seen[i] === 1 ? 0 : 255;
        b.data[i * 4] = 30;
        b.data[i * 4 + 1] = 38;
        b.data[i * 4 + 2] = 60;
        b.data[i * 4 + 3] = m.seen[i] === 1 && m.vis[i] === 0 ? 70 : 0;
      }
      fx.putImageData(a, 0, 0);
      dx.putImageData(b, 0, 0);
      const W = (map.w - 1) * FOG_PX, H = (map.h - 1) * FOG_PX;
      if (this.veil.width !== W) {
        this.veil.width = this.haze.width = W;
        this.veil.height = this.haze.height = H;
      }
      // The unseen, as parchment: the tile map stretched (which softens its edge), then coloured in.
      const hz = this.haze.getContext('2d')!;
      hz.globalCompositeOperation = 'source-over';
      hz.clearRect(0, 0, W, H);
      hz.imageSmoothingEnabled = true;
      hz.imageSmoothingQuality = 'high';
      hz.drawImage(this.fog, 0.5, 0.5, map.w - 1, map.h - 1, 0, 0, W, H);
      hz.globalCompositeOperation = 'source-in';
      hz.fillStyle = hz.createPattern(this.paper, 'repeat')!;
      hz.fillRect(0, 0, W, H);
      // Under it, the shade over what is known but out of sight.
      const v = this.veil.getContext('2d')!;
      v.clearRect(0, 0, W, H);
      v.imageSmoothingEnabled = true;
      v.imageSmoothingQuality = 'high';
      v.drawImage(this.dim, 0.5, 0.5, map.w - 1, map.h - 1, 0, 0, W, H);
      v.drawImage(this.haze, 0, 0);
    }
    x.setTransform(d, 0, 0, d, 0, 0);
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'low';
    // From the middle of each tile to the middle of the next, so the edge of the fog falls on the edges of tiles.
    x.drawImage(this.veil, ox + 0.5 * this.z, oy + 0.5 * this.z, (map.w - 1) * this.z, (map.h - 1) * this.z);
    // Beyond the map there is only parchment.
    x.fillStyle = PARCHMENT;
    const l = ox + 0.5 * this.z, t = oy + 0.5 * this.z, r = l + (map.w - 1) * this.z, bt = t + (map.h - 1) * this.z;
    if (l > 0) x.fillRect(0, 0, l + 1, m.view.h);
    if (t > 0) x.fillRect(0, 0, m.view.w, t + 1);
    if (r < m.view.w) x.fillRect(r - 1, 0, m.view.w - r + 1, m.view.h);
    if (bt < m.view.h) x.fillRect(0, bt - 1, m.view.w, m.view.h - bt + 1);
  }

  private readonly danger = document.createElement('canvas');
  private dangerOf: Uint8Array | null = null;
  /** Where a rival hero you can see could be by dusk: a red wash over the ground. */
  private drawReach(ox: number, oy: number): void {
    const r = this.m.reach(), map = this.m.g.map;
    if (!r) return;
    if (r !== this.dangerOf) {
      this.dangerOf = r;
      this.danger.width = map.w;
      this.danger.height = map.h;
      const dx = this.danger.getContext('2d')!, a = dx.createImageData(map.w, map.h);
      for (let i = 0; i < map.w * map.h; i++) {
        a.data[i * 4] = 214;
        a.data[i * 4 + 1] = 48;
        a.data[i * 4 + 2] = 36;
        a.data[i * 4 + 3] = r[i] === 1 ? 74 : 0;
      }
      dx.putImageData(a, 0, 0);
    }
    const x = this.x;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    x.imageSmoothingEnabled = true;
    x.globalAlpha = 0.75 + 0.25 * Math.sin(this.now / 500);
    x.drawImage(this.danger, 0.5, 0.5, map.w - 1, map.h - 1, ox + 0.5 * this.z, oy + 0.5 * this.z, (map.w - 1) * this.z, (map.h - 1) * this.z);
    x.globalAlpha = 1;
  }

  private drawPath(): void {
    const pv = this.m.path();
    if (!pv) return;
    const h = this.m.hero();
    if (!h) return;
    const z = this.z, x = this.x;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    x.lineCap = 'round';
    x.lineJoin = 'round';
    // The road as a dotted line: gold for today's march, paler for the days after.
    let px = this.sx(pv.x + 0.5), py = this.sy(pv.y + 0.6);
    pv.steps.forEach((s, i) => {
      const nx = this.sx(s.x + 0.5), ny = this.sy(s.y + 0.6), today = pv.nights[i] === 0;
      for (let k = 1; k <= 2; k++) {
        const cx = px + ((nx - px) * k) / 2, cy = py + ((ny - py) * k) / 2;
        // (A stop has a mark of its own.)
        if (k === 2 && pv.stops.some((st) => st.at === i)) continue;
        x.beginPath();
        x.arc(cx, cy, z * (k === 2 ? 0.1 : 0.065), 0, Math.PI * 2);
        x.fillStyle = today ? '#ffd65c' : '#fff8e2';
        x.strokeStyle = INK;
        x.lineWidth = Math.max(1, z * 0.03);
        x.globalAlpha = today ? 1 : 0.8;
        x.fill();
        x.stroke();
      }
      px = nx;
      py = ny;
    });
    x.globalAlpha = 1;
    // Where each night is spent: a numbered camp.
    pv.steps.forEach((s, i) => {
      const next = pv.nights[i + 1];
      if (next === undefined || next === pv.nights[i]) return;
      const cx = this.sx(s.x + 0.5), cy = this.sy(s.y + 0.6);
      x.beginPath();
      x.arc(cx, cy, z * 0.21, 0, Math.PI * 2);
      x.fillStyle = '#2c3350';
      x.fill();
      x.strokeStyle = '#fff3c4';
      x.lineWidth = Math.max(1.2, z * 0.04);
      x.stroke();
      x.fillStyle = '#fff3c4';
      x.font = `bold ${Math.round(z * 0.27)}px Georgia, serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(String(next), cx, cy + z * 0.01);
    });
    // Each stop: a ring, or crossed swords where there will be a fight; the journey's end beats like a heart,
    // and a road with more than one stop has them numbered.
    pv.stops.forEach((st, n) => {
      const last = n === pv.stops.length - 1;
      const cx = this.sx(st.x + 0.5), cy = this.sy(st.y + 0.6), k = last ? 0.5 + 0.5 * Math.sin(this.now / 260) : 0.3;
      if (st.fight) {
        const r = z * (0.26 + 0.03 * k);
        for (const pass of [0, 1]) {
          x.strokeStyle = pass === 0 ? INK : st.fight.verdict >= 3 ? '#ff6a5c' : st.fight.verdict === 2 ? '#ffb04a' : '#ffe27a';
          x.lineWidth = z * (pass === 0 ? 0.13 : 0.07);
          x.beginPath();
          x.moveTo(cx - r, cy - r);
          x.lineTo(cx + r, cy + r);
          x.moveTo(cx + r, cy - r);
          x.lineTo(cx - r, cy + r);
          x.stroke();
        }
      } else {
        x.beginPath();
        x.ellipse(cx, cy, z * (0.3 + 0.04 * k), z * (0.14 + 0.02 * k), 0, 0, Math.PI * 2);
        x.strokeStyle = INK;
        x.lineWidth = z * 0.11;
        x.stroke();
        x.strokeStyle = '#ffd65c';
        x.lineWidth = z * 0.06;
        x.stroke();
      }
      if (pv.stops.length > 1) {
        const bx = cx + z * 0.36, by = cy - z * 0.3;
        x.beginPath();
        x.arc(bx, by, z * 0.17, 0, Math.PI * 2);
        x.fillStyle = '#ffd65c';
        x.fill();
        x.strokeStyle = INK;
        x.lineWidth = Math.max(1, z * 0.035);
        x.stroke();
        x.fillStyle = INK;
        x.font = `bold ${Math.round(z * 0.24)}px Georgia, serif`;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText(String(n + 1), bx, by + z * 0.01);
      }
    });
  }

  private drawNames(): void {
    const m = this.m, x = this.x, z = this.z;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    // The names of the country, lettered across it as on an old map: fainter as you come closer.
    for (const l of m.g.map.labels) {
      if (m.seen[Math.floor(l.y) * m.g.map.w + Math.floor(l.x)] === 0) continue;
      x.save();
      x.translate(this.sx(l.x), this.sy(l.y));
      x.rotate(l.rot);
      x.font = `italic ${Math.round(l.size * z)}px Georgia, 'Times New Roman', serif`;
      x.globalAlpha = Math.max(0.25, Math.min(0.75, 1.3 - z / 60));
      const text = l.text.split('').join('\u2009');
      x.strokeStyle = 'rgba(250,244,224,0.8)';
      x.lineWidth = Math.max(2, z * 0.09);
      x.lineJoin = 'round';
      x.strokeText(text, 0, 0);
      x.fillStyle = 'rgba(58,42,28,0.9)';
      x.fillText(text, 0, 0);
      x.restore();
    }
    for (const s of m.g.sites) {
      if (s.kind !== ST.Town || m.seen[s.y * m.g.map.w + s.x] === 0) continue;
      const cx = this.sx(s.x + 0.5), cy = this.sy(s.y + 1.5);
      const size = Math.max(11, Math.min(17, z * 0.34));
      x.font = `italic bold ${size}px Georgia, 'Times New Roman', serif`;
      const tw = x.measureText(s.name).width + size * 1.2;
      x.fillStyle = 'rgba(244,234,206,0.92)';
      x.strokeStyle = INK;
      x.lineWidth = 1.2;
      x.beginPath();
      x.roundRect(cx - tw / 2, cy - size * 0.75, tw, size * 1.5, size * 0.4);
      x.fill();
      x.stroke();
      x.fillStyle = bannerOf(m.owners[s.id] ?? s.owner).dark;
      x.fillText(s.name, cx, cy + 1);
    }
  }

  draw(): void {
    const m = this.m, x = this.x, d = this.dpr, map = m.g.map;
    this.now = performance.now();
    this.z = m.cam.zoom;
    const z = this.z;
    this.toys.begin(z);
    this.st = { x, toys: this.toys, z, now: this.now, fired: new Map(), pen: this.pen };
    x.setTransform(d, 0, 0, d, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = PARCHMENT;
    x.fillRect(0, 0, m.view.w, m.view.h);
    const ox = this.sx(0), oy = this.sy(0);
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    this.sheet.draw(x, ox, oy, z, m.view.w, m.view.h, d);
    this.drawReach(ox, oy);

    // Everything that stands up, from the back of the picture to the front.
    const top = m.cam.y - m.view.h / 2 / z - 0.5, bottom = m.cam.y + m.view.h / 2 / z + 3.2;
    const left = m.cam.x - m.view.w / 2 / z - 2.2, right = m.cam.x + m.view.w / 2 / z + 2.2;
    const things: { y: number; draw: () => void }[] = [];
    for (const s of m.g.sites) {
      if ((m.gone[s.id] && s.kind !== ST.Barrow) || s.y < top - 1 || s.y > bottom || s.x < left - 1 || s.x > right + 1) continue;
      if (m.seen[s.y * map.w + s.x] === 0) continue;
      things.push({ y: s.y + (s.kind === ST.Town ? 0.5 : 0.72), draw: () => this.drawSite(s) });
      if (!m.gone[s.id] && (m.guards[s.id] ?? s.guards).length > 0) things.push({ y: s.y + 1.1, draw: () => this.drawGuards(s) });
    }
    m.g.heroes.forEach((h, i) => {
      const s = m.shown[i];
      if (!s || s.gone) return;
      // The other side's heroes are drawn only where you can see just now.
      if (h.owner !== m.me && m.vis[Math.round(s.y) * map.w + Math.round(s.x)] === 0) return;
      things.push({ y: s.y + 0.86, draw: () => this.drawHero(h, i) });
    });
    things.sort((a, b) => a.y - b.y);
    let ti = 0;
    // Props are kept in order from north to south: find the first that could be on the screen.
    let lo = 0, hi = this.props.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.props[mid]!.y < top) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo; i < this.props.length; i++) {
      const p = this.props[i]!;
      if (p.y > bottom) break;
      while (ti < things.length && things[ti]!.y <= p.y) things[ti++]!.draw();
      if (p.x < left || p.x > right) continue;
      const tx = Math.floor(p.x), ty = Math.floor(p.y);
      if (m.seen[Math.min(map.h - 1, ty) * map.w + tx] === 0) continue;
      this.stand(this.sprite(p.key, p.half, p.paint), this.sx(p.x), this.sy(p.y), p.flip, p.scale);
    }
    while (ti < things.length) things[ti++]!.draw();

    if (!m.look) this.drawFog(ox, oy);
    // The light of the hour over all of it, the bare parchment too.
    x.setTransform(d, 0, 0, d, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = lightAt(m.sun);
    x.fillRect(0, 0, m.view.w, m.view.h);
    x.globalCompositeOperation = 'source-over';

    this.drawNames();
    this.drawPath();
    x.setTransform(d, 0, 0, d, 0, 0);
  }
}
