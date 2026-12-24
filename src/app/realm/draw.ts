// Draws the Realm: the painted ground, everything that stands on it sorted so that nearer things overlap
// further ones, the light of the hour, and parchment over country nobody has seen.
import { K } from '../../kinds';
import { classOf } from '../../realm/data';
import { speck } from '../../realm/map';
import { BIO, GR, ST, type Hero, type RealmMap, type Site } from '../../realm/types';
import { Pen, ToyBox, fire, home, puff, smoke, type Light, type Sprite, type Stage } from '../toys';
import {
  DEN_FIRE, INK, LOOKOUT_FLAG, MINE_FLAG, SHRINE_LIGHT, TOWN_LOOKS, bannerOf, HERO_HALF, creatureHalf, paintBarrow, paintChest, paintShrine, paintWell, paintCreature, paintDen, paintDwelling, paintLair, paintFir, paintHero, paintLookout, paintMine, paintSawmill, MILL_FLAG,
  paintBrush, paintPeak, paintRock, paintSeat, paintTown, paintTree, townLook, townStage,
} from './art';
import type { RealmGame } from './game';
import { FogSheet } from './fog';
import { GroundSheet, fieldsOf } from './paint';
import { flag, halo, pole } from './marks';
import { STILL, Sky } from './sky';

/** The most of the screen's own pixels to a CSS pixel that the map and a battle are drawn at. Paint has no finer grain than this, and at three to one a phone would do more than twice the work, for its battery to pay for. */
export const SHARP = 2;

/** Something that stands on the map and never moves: a tree, a peak, a rock. */
export interface Prop {
  x: number;
  y: number;
  key: string;
  half: number;
  light: Light;
  paint: (p: Pen) => void;
  flip: number;
  scale: number;
}

export function propsOf(map: RealmMap): Prop[] {
  const out: Prop[] = [];
  const { w, h, ground, biome } = map;
  // Nothing grows where something stands, or is tilled.
  const kept = new Set<number>(fieldsOf(map).map(([x, y]) => y * w + x));
  for (const s of map.sites) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) kept.add((s.y + dy) * w + s.x + dx);
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const g = ground[ty * w + tx]!, b = biome[ty * w + tx]!;
    const r = (k: number) => speck(tx, ty, 100 + k) / 1000;
    if (g === GR.Forest) {
      const n = 2 + (r(0) < 0.45 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const v = Math.floor(r(10 + i) * 4), fir = b === BIO.Snow ? r(20 + i) < 0.9 : b === BIO.Heath ? r(20 + i) < 0.2 : r(20 + i) < 0.3;
        const x = tx + 0.2 + r(30 + i) * 0.6, y = ty + 0.25 + ((i + r(40 + i)) / n) * 0.7;
        const scale = 0.85 + r(50 + i) * 0.35;
        if (fir) out.push({ x, y, key: `fir${v}${b === BIO.Snow ? 's' : ''}`, half: 1.7, light: 'top', paint: (p) => paintFir(p, v, b === BIO.Snow), flip: 1, scale });
        else out.push({ x, y, key: `tree${v}${b === BIO.Heath ? 'a' : ''}`, half: 1.5, light: 'top', paint: (p) => paintTree(p, v, b === BIO.Heath), flip: r(60 + i) < 0.5 ? 1 : -1, scale });
      }
    } else if (g === GR.Mountain) {
      const v = Math.floor(r(1) * 4), look = b === BIO.Snow ? 1 : b === BIO.Heath ? 2 : 0;
      // A peak stands two tiles tall: one just south of a pass is a low one, or it hides the road and whoever holds it.
      const way = (dy: number): boolean => [-1, 0, 1].some((dx) => {
        const q = ty + dy < 0 || tx + dx < 0 || tx + dx >= w ? GR.Mountain : ground[(ty + dy) * w + tx + dx]!;
        return q === GR.Road || q === GR.Bridge;
      });
      const low = way(-1) ? 0.5 : way(-2) ? 0.72 : 1;
      out.push({ x: tx + 0.5 + (r(2) - 0.5) * 0.4, y: ty + 0.72 + (r(3) - 0.5) * 0.3, key: `peak${v}${look}`, half: 2.95, light: 'bare', paint: (p) => paintPeak(p, v, look), flip: 1, scale: (0.72 + r(5) * 0.24) * low });
    } else if (g === GR.Rough && r(6) < 0.8) {
      const v = Math.floor(r(7) * 3), look = b === BIO.Snow ? 1 : b === BIO.Heath ? 2 : 0;
      out.push({ x: tx + 0.3 + r(8) * 0.4, y: ty + 0.4 + r(9) * 0.4, key: `rock${v}${look}`, half: 0.7, light: 'cut', paint: (p) => paintRock(p, v, look), flip: r(4) < 0.5 ? 1 : -1, scale: 0.9 + r(5) * 0.4 });
    } else if (g === GR.Open && !kept.has(ty * w + tx)) {
      // Open ground is never bare: a bush, a stump, a ring of mushrooms, more of them by the woods than out in the middle.
      let trees = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (ground[(ty + dy) * w + tx + dx] === GR.Forest) trees++;
      const look = b === BIO.Snow ? 1 : b === BIO.Heath ? 2 : 0;
      if (r(11) < (trees > 0 ? 0.3 : 0.075)) {
        const pick = r(12), v = trees > 0 ? (pick < 0.34 ? 1 : pick < 0.54 ? 2 : pick < 0.72 && look !== 1 ? 3 : pick < 0.86 ? 4 : 0) : pick < 0.6 ? 0 : pick < 0.86 ? 5 : 1;
        out.push({ x: tx + 0.2 + r(13) * 0.6, y: ty + 0.3 + r(14) * 0.6, key: `brush${v}${look}`, half: 0.62, light: 'top', paint: (p) => paintBrush(p, v, look), flip: r(4) < 0.5 ? 1 : -1, scale: 0.72 + r(5) * 0.4 });
      }
    }
  }
  return out.sort((a, b) => a.y - b.y);
}

/** How big a wild thing is drawn where it stands guard on the map: the great ones smaller than life, or they hide what they guard. */
const GUARD_SIZE: Partial<Record<number, number>> = { [K.Ogre]: 0.82, [K.Troll]: 0.8, [K.HillGiant]: 0.66, [K.Golem]: 0.76, [K.Wyvern]: 0.8, [K.Wyrm]: 0.62 };

/** A hero is drawn larger than life on the map: it is the piece you play. */
const HERO_SCALE = 1.28;
/** And a town is the grandest thing on it. */
const TOWN_SCALE = 1.18;

/** The light at an hour of the day, as a colour to multiply the picture by, and how dark the shadows are. */
const HOURS: readonly (readonly [number, number, number, number])[] = [
  [0, 255, 244, 230], [0.16, 255, 250, 240], [0.45, 255, 255, 255], [0.7, 255, 238, 205], [0.86, 252, 198, 150], [0.94, 214, 170, 172], [1, 150, 160, 208],
];
function lightAt(t: number): string {
  let i = 0;
  while (i + 2 < HOURS.length && HOURS[i + 1]![0] < t) i++;
  const a = HOURS[i]!, b = HOURS[i + 1]!, k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
  const m = (j: 1 | 2 | 3) => Math.round(a[j] + (b[j] - a[j]) * k);
  return `rgb(${m(1)},${m(2)},${m(3)})`;
}

/** An arrowhead of the road, pointing right: gilt for today, silver for the days after. */
const HEADS: HTMLCanvasElement[] = [];
function arrowhead(today: boolean): HTMLCanvasElement {
  const k = today ? 0 : 1;
  if (HEADS[k]) return HEADS[k];
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!, path = (g: number) => { x.beginPath(); x.moveTo(12 - g, 12 - g * 1.2); x.lineTo(32, 12 - g); x.lineTo(54 + g * 1.5, 32); x.lineTo(32, 52 + g); x.lineTo(12 - g, 52 + g * 1.2); x.lineTo(28 - g, 32); x.closePath(); };
  x.lineJoin = 'round';
  path(5); x.fillStyle = 'rgba(16,8,4,0.32)'; x.fill();
  path(2.6); x.fillStyle = today ? '#3a1f08' : '#2b2f3a'; x.fill();
  const g = x.createLinearGradient(0, 12, 0, 52);
  for (const [t, v] of today ? [[0, '#fff3b8'], [0.45, '#ffcb47'], [1, '#c9791a']] as const : [[0, '#ffffff'], [0.5, '#d5d3cc'], [1, '#8f929c']] as const) g.addColorStop(t, v);
  path(0); x.fillStyle = g; x.fill();
  return (HEADS[k] = c);
}

export class RealmRenderer {
  private readonly x: CanvasRenderingContext2D;
  private readonly toys = new ToyBox();
  private readonly pen: Pen;
  /** The ground, in pieces (the tests ask it whether everything in view has been painted). */
  readonly sheet: GroundSheet;
  private readonly props: Prop[];
  private readonly fog: FogSheet;
  private readonly sky: Sky;
  /** What shines, to be added over the light of the hour: x, y, reach, colour, strength. */
  private lights: [number, number, number, string, number][] = [];
  private fogRev = -1;
  private dpr = 1;
  private z = 44;
  private now = 0;
  private st!: Stage;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly m: RealmGame) {
    this.x = canvas.getContext('2d')!;
    this.pen = new Pen(this.x);
    this.sheet = new GroundSheet({ ...m.g.map, fields: fieldsOf(m.g.map) });
    this.toys.patient = true;
    this.props = propsOf(m.g.map);
    this.fog = new FogSheet(m.g.map);
    this.sky = new Sky(m.g.map);
    this.resize();
  }

  resize(): void {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(SHARP, window.devicePixelRatio || 1);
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

  private sprite(key: string, half: number, paint: (p: Pen) => void, light: Light = 'cut'): Sprite {
    return this.toys.get(key, this.z, half, paint, INK, light);
  }

  /** Stamps a picture standing on a point, with the shadow the hour gives it. */
  private stand(s: Sprite, px: number, py: number, flip = 1, scale = 1, lift = 0): void {
    const x = this.x, d = this.dpr, t = this.m.sun;
    // The sun comes up in the east and goes down in the west: shadows swing from one side to the other and are shortest at noon.
    const lean = (t - 0.5) * 2.6, len = 0.22 + Math.abs(t - 0.5) * 0.5;
    x.setTransform(d * flip * scale, 0, -lean * len * d * scale, len * d * scale, (px + lift * lean * len * this.z) * d, (py - 0) * d);
    x.globalAlpha = t > 0.93 ? 0.18 : 0.34;
    this.toys.cast(x, s, this.z);
    x.globalAlpha = 1;
    x.setTransform(d * flip * scale, 0, 0, d * scale, px * d, (py - lift * this.z) * d);
    this.toys.put(x, s, this.z);
  }

  /** Stamps a picture that lies on the ground or is the ground: no shadow of its own. */
  private lay(s: Sprite, px: number, py: number, scale = 1): void {
    const x = this.x, d = this.dpr;
    x.setTransform(d * scale, 0, 0, d * scale, px * d, py * d);
    this.toys.put(x, s, this.z);
  }

  /** Light that shines: a soft round of colour, `r` tiles of reach, `k` how bright. It is added after the hour's light has gone over everything, so a window burns at dusk. */
  private glow(px: number, py: number, r: number, rgb: string, k: number): void {
    this.lights.push([px, py, r, rgb, k]);
  }
  private shine(): void {
    const x = this.x, d = this.dpr;
    x.setTransform(d, 0, 0, d, 0, 0);
    x.globalCompositeOperation = 'lighter';
    for (const [px, py, r, rgb, k] of this.lights) {
      const R = r * this.z;
      x.globalAlpha = Math.max(0, Math.min(1, k));
      x.drawImage(halo(rgb), px - R, py - R, R * 2, R * 2);
    }
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    this.lights.length = 0;
  }

  private drawSite(s: Site): void {
    const z = this.z, px = this.sx(s.x + 0.5), py = this.sy(s.y + (s.kind === ST.Town ? 0.5 : 0.72));
    const owner = this.m.owners[s.id] ?? s.owner;
    const team = bannerOf(owner), snow = this.m.g.map.biome[s.y * this.m.g.map.w + s.x] === BIO.Snow;
    const night = this.m.sun > 0.82;
    switch (s.kind) {
      case ST.Town: {
        const t = this.m.g.towns.find((q) => q.site === s.id);
        const walls = Math.min(3, t?.built[7] ?? 0), stage = townStage(t?.built ?? []);
        const T = TOWN_SCALE;
        // A town looks as the people who built it build, whoever holds it now, and as big as it has been built.
        const look = townLook(t?.people ?? ''), L = TOWN_LOOKS[look]!, bio = this.m.g.map.biome[s.y * this.m.g.map.w + s.x]!;
        this.lay(this.sprite(`seat${look === 2 ? 1 : 0}${bio}`, 3.2, (p) => paintSeat(p, look, bio), 'bare'), px, py, T);
        this.stand(this.sprite(`town${look}o${owner}w${walls}s${stage}`, 2.9, (p) => paintTown(p, team, walls, look, stage)), px, py, 1, T);
        L.flags.forEach(([fx, fy], i) => {
          pole(this.st, px + fx * T * z, py + fy * T * z, 0.42);
          flag(this.st, px + fx * T * z, py + (fy * T - 0.42) * z, team, i === 0 ? 1 : 0.8, s.id + i * 1.7);
        });
        L.smoke.forEach(([mx, my], i) => smoke(this.st, px + mx * T * z, py + my * T * z, 0.62, s.id + i * 0.7));
        home(this.st);
        for (const [wx, wy] of L.windows) this.glow(px + wx * T * z, py + wy * T * z, 0.3 * T, '255,190,90', night ? 0.9 : 0.16);
        for (const [i, [wx, wy]] of L.fires.entries()) this.glow(px + wx * T * z, py + wy * T * z, 0.5 * T, '255,140,50', (night ? 0.85 : 0.5) * (0.85 + 0.15 * Math.sin(this.now / 90 + i * 2)));
        break;
      }
      case ST.Gold: case ST.Crystal: {
        const cr = s.kind === ST.Crystal;
        this.stand(this.sprite(`mine${cr ? 'c' : 'g'}${snow ? 's' : ''}`, 1.4, (p) => paintMine(p, cr, snow)), px, py);
        // Gold winks; crystal burns with a light of its own.
        if (cr) this.glow(px + 0.25 * z, py - 0.45 * z, 0.9, '70,190,255', 0.26 + 0.1 * Math.sin(this.now / 900 + s.id));
        const wink = (this.now / 1700 + s.id * 0.31) % 1;
        if (wink < 0.24) this.glow(px + (0.52 + (s.id % 3) * 0.06) * z, py - 0.36 * z, 0.26 * Math.sin((wink / 0.24) * Math.PI), cr ? '200,245,255' : '255,235,150', 1);
        if (owner >= 0) {
          pole(this.st, px + MINE_FLAG[0] * z, py + MINE_FLAG[1] * z, 0.6);
          flag(this.st, px + MINE_FLAG[0] * z, py + (MINE_FLAG[1] - 0.6) * z, team, 0.8, s.id);
        }
        break;
      }
      case ST.Sawmill: case ST.IronMine: {
        const iron = s.kind === ST.IronMine;
        this.stand(iron ? this.sprite(`minei${snow ? 's' : ''}`, 1.4, (p) => paintMine(p, false, snow, true)) : this.sprite(`sawmill${snow ? 's' : ''}`, 1.4, (p) => paintSawmill(p, snow)), px, py);
        if (owner >= 0) {
          const [fx, fy] = iron ? MINE_FLAG : MILL_FLAG;
          pole(this.st, px + fx * z, py + fy * z, 0.6);
          flag(this.st, px + fx * z, py + (fy - 0.6) * z, team, 0.8, s.id);
        }
        break;
      }
      case ST.Chest:
        this.stand(this.sprite(`chest${s.tier}`, 0.9, (p) => paintChest(p, s.tier)), px, py - 0.1 * z);
        this.glow(px, py - 0.25 * z, 0.75, '255,205,90', 0.16 + 0.08 * Math.sin(this.now / 600 + s.id));
        break;
      case ST.Lookout:
        this.stand(this.sprite('lookout', 2, (p) => paintLookout(p)), px, py);
        if (owner >= 0) {
          pole(this.st, px + LOOKOUT_FLAG[0] * z, py + LOOKOUT_FLAG[1] * z, 0.4);
          flag(this.st, px + LOOKOUT_FLAG[0] * z, py + (LOOKOUT_FLAG[1] - 0.4) * z, team, 0.75, s.id);
        }
        break;
      case ST.Den:
        this.stand(this.sprite('den', 1, (p) => paintDen(p)), px + 0.1 * z, py - 0.25 * z, 1, 0.8);
        smoke(this.st, px + (0.1 + DEN_FIRE[0] * 0.8) * z, py + (-0.4 + DEN_FIRE[1]) * z, 0.4, s.id, '120,112,108');
        fire(this.st, px + (0.1 + DEN_FIRE[0] * 0.8) * z, py + (-0.25 + DEN_FIRE[1]) * z, 0.7, s.id);
        home(this.st);
        this.glow(px + (0.1 + DEN_FIRE[0] * 0.8) * z, py + (-0.34 + DEN_FIRE[1]) * z, 0.8, '255,130,40', (night ? 0.8 : 0.34) * (0.86 + 0.14 * Math.sin(this.now / 80 + s.id)));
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
        smoke(this.st, px + (0.1 + DEN_FIRE[0] * 0.8) * z, py + (-0.4 + DEN_FIRE[1]) * z, 0.4, s.id, '120,112,108');
        fire(this.st, px + (0.1 + DEN_FIRE[0] * 0.8) * z, py + (-0.25 + DEN_FIRE[1]) * z, 0.7, s.id);
        home(this.st);
        this.glow(px + (0.1 + DEN_FIRE[0] * 0.8) * z, py + (-0.34 + DEN_FIRE[1]) * z, 0.8, '255,130,40', (night ? 0.8 : 0.34) * (0.86 + 0.14 * Math.sin(this.now / 80 + s.id)));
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
        const k = 0.5 + 0.5 * Math.sin(this.now / 700 + s.id);
        this.glow(px + SHRINE_LIGHT[0] * z, py + SHRINE_LIGHT[1] * z, 0.7 + 0.12 * k, '90,190,255', 0.5 + 0.3 * k);
        this.glow(px, py, 1.1, '70,150,255', 0.16 + 0.1 * k);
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
      const sp = this.sprite(`c${st.kind}n0`, creatureHalf(st.kind), (p) => paintCreature(p, st.kind, bannerOf(-1), 0), 'top');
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
      // The picked hero stands in a ring of gold light that turns under it.
      const x = this.x, k = 0.5 + 0.5 * Math.sin(this.now / 340), rx = (0.66 + 0.02 * k) * z, ry = rx * 0.42;
      x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = 0.4 + 0.2 * k;
      x.drawImage(halo('255,196,80'), px - rx * 1.7, py - ry * 1.7, rx * 3.4, ry * 3.4);
      x.globalCompositeOperation = 'source-over';
      x.globalAlpha = 1;
      for (const [c, w] of [['rgba(26,14,6,0.6)', 0.12], [team.main, 0.075], ['#ffe9a6', 0.03]] as const) {
        x.beginPath();
        x.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        x.strokeStyle = c;
        x.lineWidth = w * z;
        x.stroke();
      }
      x.fillStyle = '#ffe9a6';
      for (let q = 0; q < 4; q++) {
        const a = this.now / 1600 + (q * Math.PI) / 2, cx = px + Math.cos(a) * rx * 1.02, cy = py + Math.sin(a) * ry * 1.02, r = 0.07 * z;
        x.beginPath();
        x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy);
        x.fill();
      }
    }
    // Its banner, on a pole behind the saddle.
    const bx = px - s.face * 0.5 * HERO_SCALE * z, by = py - (0.5 * HERO_SCALE + bob) * z;
    pole(this.st, bx, by, 1.75);
    flag(this.st, bx, by - 1.75 * z, team, 1.05, h.id * 2.3);
    const cls = classOf(h.kind, h.who).spec - 1;
    const sp = this.sprite(`h${cls}t${h.owner}p${pose}`, HERO_HALF, (p) => paintHero(p, cls, team, pose), 'top');
    this.stand(sp, px, py - bob * z, s.face, HERO_SCALE);
    // Dust from the hooves.
    if (s.moving) {
      this.x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      for (let q = 0; q < 4; q++) {
        const k = (s.walked * 1.6 + q / 4) % 1, r = (0.1 + k * 0.26) * z;
        this.x.globalAlpha = 0.5 * (1 - k);
        this.x.drawImage(puff('196,168,126'), px - s.face * (0.3 + k * 0.7) * z - r, py - (0.02 + k * 0.16) * z - r, r * 2, r * 2);
      }
      this.x.globalAlpha = 1;
    }
  }

  /** The old map over country nobody has seen, and a little shade over what is out of sight just now (`fog.ts`). */
  private drawFog(ox: number, oy: number): void {
    const m = this.m, x = this.x, d = this.dpr;
    if (this.fogRev !== m.fogRev) {
      this.fogRev = m.fogRev;
      this.fog.update(m.seen, m.vis);
    }
    x.setTransform(d, 0, 0, d, 0, 0);
    this.fog.draw(x, ox, oy, this.z, m.view.w, m.view.h);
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
    // The road as a trail of arrowheads: gold for today's march, a light running along it, and paler for the days after.
    let px = this.sx(pv.x + 0.5), py = this.sy(pv.y + 0.6), count = 0;
    pv.steps.forEach((s, i) => {
      const nx = this.sx(s.x + 0.5), ny = this.sy(s.y + 0.6), today = pv.nights[i] === 0, a = Math.atan2((ny - py) / 0.8, nx - px);
      for (let k = 1; k <= 2; k++, count++) {
        // (A stop has a mark of its own.)
        if (k === 2 && pv.stops.some((st) => st.at === i)) continue;
        const run = today ? Math.max(0, 1 - Math.abs(((this.now / 70 - count) % 26 + 26) % 26 - 3) / 3) : 0, S = z * (0.3 + run * 0.07);
        x.save();
        x.translate(px + ((nx - px) * k) / 2, py + ((ny - py) * k) / 2);
        x.scale(1, 0.8);
        x.rotate(a);
        x.globalAlpha = today ? 1 : 0.82;
        x.drawImage(arrowhead(today), -S / 2, -S / 2, S, S);
        if (run > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = run * 0.55; x.drawImage(arrowhead(today), -S / 2, -S / 2, S, S); }
        x.restore();
      }
      px = nx;
      py = ny;
    });
    x.globalAlpha = 1;
    // Where each night is spent: a numbered seal, dark blue and gilt.
    pv.steps.forEach((s, i) => {
      const next = pv.nights[i + 1];
      if (next === undefined || next === pv.nights[i]) return;
      this.seal(this.sx(s.x + 0.5), this.sy(s.y + 0.6), z * 0.23, '#1d2748', '#ffe9b0', String(next));
    });
    // Each stop: a ring of light, or crossed swords where there will be a fight; the journey's end beats like a heart,
    // and a road with more than one stop has them numbered.
    pv.stops.forEach((st, n) => {
      const last = n === pv.stops.length - 1;
      const cx = this.sx(st.x + 0.5), cy = this.sy(st.y + 0.6), k = last ? 0.5 + 0.5 * Math.sin(this.now / 260) : 0.3;
      if (st.fight) {
        const r = z * (0.33 + 0.03 * k), c = st.fight.verdict >= 3 ? '#ff5a4a' : st.fight.verdict === 2 ? '#ffab3d' : '#ffe27a';
        x.globalCompositeOperation = 'lighter';
        x.globalAlpha = 0.5 + 0.3 * k;
        x.drawImage(halo(st.fight.verdict >= 3 ? '255,70,50' : st.fight.verdict === 2 ? '255,160,50' : '255,215,110'), cx - r * 2, cy - r * 2, r * 4, r * 4);
        x.globalCompositeOperation = 'source-over';
        x.globalAlpha = 1;
        for (const side of [-1, 1]) {
          x.save();
          x.translate(cx, cy);
          x.rotate(side * 0.78);
          // A sword, point up: blade, guard, grip and pommel.
          for (const pass of [0, 1]) {
            const g = pass === 0 ? r * 0.1 : 0;
            x.fillStyle = pass === 0 ? '#1c100a' : '#e9eef3';
            x.beginPath(); x.moveTo(0, -r * 1.25 - g * 1.6); x.lineTo(r * 0.13 + g, -r * 1.02); x.lineTo(r * 0.13 + g, r * 0.45 + g); x.lineTo(-r * 0.13 - g, r * 0.45 + g); x.lineTo(-r * 0.13 - g, -r * 1.02); x.fill();
            if (pass) { x.fillStyle = '#8d99a6'; x.beginPath(); x.moveTo(0, -r * 1.25); x.lineTo(r * 0.13, -r * 1.02); x.lineTo(r * 0.13, r * 0.45); x.lineTo(0, r * 0.45); x.fill(); }
            x.fillStyle = pass === 0 ? '#1c100a' : c;
            x.fillRect(-r * 0.42 - g, r * 0.42 - g, r * 0.84 + g * 2, r * 0.16 + g * 2);
            x.fillStyle = pass === 0 ? '#1c100a' : '#6b4226';
            x.fillRect(-r * 0.08 - g, r * 0.58, r * 0.16 + g * 2, r * 0.42);
            x.fillStyle = pass === 0 ? '#1c100a' : c;
            x.beginPath(); x.arc(0, r * 1.06, r * 0.13 + g, 0, Math.PI * 2); x.fill();
          }
          x.restore();
        }
      } else {
        x.globalCompositeOperation = 'lighter';
        x.globalAlpha = 0.45 + 0.25 * k;
        x.drawImage(halo('255,200,90'), cx - z * 0.7, cy - z * 0.34, z * 1.4, z * 0.68);
        x.globalCompositeOperation = 'source-over';
        x.globalAlpha = 1;
        for (const [c, w] of [['rgba(28,16,8,0.75)', 0.12], ['#ffcf5a', 0.07], ['#fff6d4', 0.022]] as const) {
          x.beginPath();
          x.ellipse(cx, cy, z * (0.32 + 0.05 * k), z * (0.15 + 0.025 * k), 0, 0, Math.PI * 2);
          x.strokeStyle = c;
          x.lineWidth = z * w;
          x.stroke();
        }
      }
      if (pv.stops.length > 1) this.seal(cx + z * 0.4, cy - z * 0.34, z * 0.18, '#ffcf5a', '#2a180a', String(n + 1));
    });
  }

  /** A small round seal with a number on it. */
  private seal(cx: number, cy: number, r: number, face: string, ink: string, text: string): void {
    const x = this.x;
    x.fillStyle = 'rgba(12,8,6,0.45)';
    x.beginPath(); x.arc(cx, cy + r * 0.18, r * 1.2, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#8a5f1c';
    x.beginPath(); x.arc(cx, cy, r * 1.14, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#ffe9a6';
    x.lineWidth = r * 0.12;
    x.beginPath(); x.arc(cx, cy, r * 1.04, 2.6, 5.4); x.stroke();
    x.fillStyle = face;
    x.beginPath(); x.arc(cx, cy, r * 0.9, 0, Math.PI * 2); x.fill();
    x.fillStyle = ink;
    x.font = `800 ${Math.round(r * 1.35)}px 'Alegreya Sans', sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, cx, cy + r * 0.06);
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
      x.font = `700 ${Math.round(l.size * z * 0.84)}px Cinzel, serif`;
      x.globalAlpha = Math.max(0.24, Math.min(0.72, 1.25 - z / 60));
      const text = l.text.split('').join('\u2009');
      x.strokeStyle = 'rgba(24,16,8,0.62)';
      x.lineWidth = Math.max(2, z * 0.07);
      x.lineJoin = 'round';
      x.strokeText(text, 0, 0);
      x.fillStyle = '#fbf0cf';
      x.fillText(text, 0, 0);
      x.restore();
    }
    for (const s of m.g.sites) {
      if (s.kind !== ST.Town || m.seen[s.y * m.g.map.w + s.x] === 0) continue;
      const cx = this.sx(s.x + 0.5), cy = this.sy(s.y + 1.55), team = bannerOf(m.owners[s.id] ?? s.owner);
      if (cx < -120 || cy < -40 || cx > m.view.w + 120 || cy > m.view.h + 40) continue;
      const size = Math.max(10.5, Math.min(16, z * 0.31));
      x.font = `700 ${size}px Cinzel, serif`;
      const w = x.measureText(s.name).width / 2 + size * 0.7, h = size * 0.82;
      // A dark ribbon with its ends cut, edged in gold, its side's colour at each end.
      const ribbon = (g: number) => { x.beginPath(); x.moveTo(cx - w - g, cy - h - g); x.lineTo(cx + w + g, cy - h - g); x.lineTo(cx + w + g, cy + h + g); x.lineTo(cx - w - g, cy + h + g); x.closePath(); };
      for (const q of [-1, 1]) {
        x.fillStyle = team.dark;
        x.beginPath(); x.moveTo(cx + q * (w - 2), cy - h * 0.72); x.lineTo(cx + q * (w + size * 0.95), cy - h * 0.72); x.lineTo(cx + q * (w + size * 0.55), cy + h * 0.16); x.lineTo(cx + q * (w + size * 0.95), cy + h * 1.04); x.lineTo(cx + q * (w - 2), cy + h * 1.04); x.fill();
        x.strokeStyle = 'rgba(16,8,4,0.7)'; x.lineWidth = 1; x.stroke();
      }
      ribbon(1.6); x.fillStyle = 'rgba(12,8,6,0.85)'; x.fill();
      ribbon(0); const g = x.createLinearGradient(0, cy - h, 0, cy + h); g.addColorStop(0, '#40291a'); g.addColorStop(1, '#22140c'); x.fillStyle = g; x.fill();
      x.strokeStyle = '#c9973c'; x.lineWidth = 1.1; x.stroke();
      x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillText(s.name, cx, cy + 1.6);
      x.fillStyle = '#ffe7ae'; x.fillText(s.name, cx, cy + 0.6);
    }
  }

  private skipped = 0;
  private was = '';
  /**
   * A frame, if it is worth drawing. While the map slides, zooms or plays a day every one is. In a morning
   * when nothing is moving but flags and water half of them are enough, and behind an open sheet one in ten: the
   * difference is the phone's battery, and its warmth in the hand.
   */
  tick(): void {
    const m = this.m, at = `${m.cam.x},${m.cam.y},${m.cam.zoom},${m.rev.value},${m.sel.value}`, moving = at !== this.was || m.phase.value === 'day';
    const behind = m.town.value >= 0 || m.sheet.value >= 0 || m.tree.value >= 0 || m.library.value || !!m.battle.value;
    this.was = at;
    if (!moving && !this.sheet.wanting && ++this.skipped < (m.battle.value && m.watch.value ? 60 : behind ? 10 : 2)) return;
    this.skipped = 0;
    this.draw();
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
    x.fillStyle = '#1a110b';
    x.fillRect(0, 0, m.view.w, m.view.h);
    const ox = this.sx(0), oy = this.sy(0);
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    this.sheet.draw(x, ox, oy, z, m.view.w, m.view.h, d);
    this.sky.water(x, ox, oy, z, m.view.w, m.view.h, this.now, m.seen);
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
      this.stand(this.sprite(p.key, p.half, p.paint, p.light), this.sx(p.x), this.sy(p.y), p.flip, p.scale);
    }
    while (ti < things.length) things[ti++]!.draw();

    this.sky.shade(x, ox, oy, z, m.view.w, m.view.h, d, this.now, m.sun);
    x.setTransform(d, 0, 0, d, 0, 0);
    this.sky.drift(x, m.cam, z, m.view.w, m.view.h, this.now, m.sun);
    if (!m.look) this.drawFog(ox, oy);
    // The light of the hour over all of it, the old map too; then the sun itself, low on the left in the
    // morning and on the right toward dusk; then whatever burns of its own accord.
    x.setTransform(d, 0, 0, d, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = lightAt(m.sun);
    if (x.fillStyle !== '#ffffff') x.fillRect(0, 0, m.view.w, m.view.h);
    const low = Math.abs(m.sun - 0.5) * 2, W = m.view.w, H = m.view.h;
    if (m.sun < 0.95) {
      x.globalCompositeOperation = 'screen';
      x.globalAlpha = 0.16 + 0.3 * low * low;
      const cx = W * (0.04 + m.sun * 0.92), R = W * 0.72;
      x.drawImage(halo(m.sun > 0.66 ? '255,150,70' : '255,214,140'), cx - R, -H * 0.25 - R * 0.62, R * 2, R * 1.24);
      x.globalAlpha = 1;
    }
    x.globalCompositeOperation = 'source-over';
    this.shine();

    this.drawNames();
    this.drawPath();
    this.drawSparks();
    x.setTransform(d, 0, 0, d, 0, 0);
  }

  /** What has just happened, where it happened: light that opens like a flower, a few sparks out of it, and words that rise and go. */
  private drawSparks(): void {
    const m = this.m, x = this.x, d = this.dpr, z = Math.max(34, Math.min(64, this.z));
    x.setTransform(d, 0, 0, d, 0, 0);
    for (let i = m.sparks.length - 1; i >= 0; i--) {
      const q = m.sparks[i]!, age = this.now - q.at;
      if (age > 2300) { m.sparks.splice(i, 1); continue; }
      if (age < 0) continue;
      const px = this.sx(q.x + 0.5), py = this.sy(q.y + 0.35), k = age / 2300, burst = Math.min(1, age / 620);
      if (burst < 1 && !STILL) {
        x.globalCompositeOperation = 'lighter';
        const R = z * (0.5 + 1.5 * (1 - (1 - burst) ** 3));
        x.globalAlpha = (1 - burst) ** 1.3 * 0.95; x.drawImage(halo(q.rgb), px - R, py - R, R * 2, R * 2);
        x.globalAlpha = (1 - burst) * 0.8; x.strokeStyle = `rgb(${q.rgb})`; x.lineWidth = 3 * (1 - burst) + 0.6; x.beginPath(); x.ellipse(px, py + z * 0.3, R * 0.86, R * 0.36, 0, 0, 6.2832); x.stroke();
        for (let j = 0; j < 14; j++) { const a = (j / 14) * 6.2832 + i, L = z * (0.3 + 1.3 * burst * (0.7 + ((j * 7) % 5) * 0.14)), r = (2.4 + (j % 3)) * (1 - burst); x.globalAlpha = 1 - burst; x.drawImage(halo('255,248,220'), px + Math.cos(a) * L - r * 2, py + Math.sin(a) * L * 0.72 - burst * z * 0.3 - r * 2, r * 4, r * 4); }
        x.globalCompositeOperation = 'source-over';
      }
      const up = z * (0.95 + 0.75 * (1 - (1 - k) ** 2)), pop = Math.min(1, age / 180);
      x.globalAlpha = Math.min(1, age / 140) * (k > 0.72 ? Math.max(0, (1 - k) / 0.28) : 1);
      x.font = `700 ${Math.round(17 * (0.8 + 0.2 * pop))}px Cinzel, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      x.lineWidth = 5; x.strokeStyle = 'rgba(20,10,5,0.85)'; x.strokeText(q.text, px, py - up);
      const [r, g, b] = q.rgb.split(',').map(Number) as [number, number, number], grad = x.createLinearGradient(0, py - up - 9, 0, py - up + 9);
      grad.addColorStop(0, '#fffbe6'); grad.addColorStop(1, `rgb(${r},${g},${b})`); x.fillStyle = grad; x.fillText(q.text, px, py - up);
    }
    x.globalAlpha = 1;
  }
}
