// A battle, watched. The rules have already fought it (src/realm/fight.ts); this stages the same fight again
// and shows it a tick at a time: creatures as creatures, arrows in the air, the fallen left on the grass.
import { standing } from '../../sim/state';
import { def } from '../../sim/data';
import { step } from '../../sim/step';
import type { Game } from '../../sim/state';
import { K, TILE, type Entity } from '../../sim/types';
import { stage } from '../../realm/fight';
import { BIO, GR, type FightReport, type RealmMap } from '../../realm/types';
import { sfx, type Voice } from '../sound';
import { Pen, ToyBox, kick, puff, type Sprite, type Stage } from '../toys';
import { HERO_HALF, INK, bannerOf, creatureHalf, paintCreature, paintHero, type Banner } from './art';
import { SHARP, propsOf, type Prop } from './draw';
import { flag, halo, pole } from './marks';
import { hashAt } from './noise';
import { GroundSheet } from './paint';
import { paintTower } from './places';
import { STILL, Sky } from './sky';

interface Anim {
  /** How far it has walked, in tiles, and which way it faces. */
  walked: number;
  face: number;
  /** When it last struck, and at what. */
  struck: number;
  tx: number;
  ty: number;
  moving: boolean;
  /** How surely it is walking (0 to 1), and how far it has gone the way it is not facing. */
  go: number;
  lean: number;
  turned: number;
  /** Its health when last looked at, when it was last hurt, and when a wound last lit it. */
  hp: number;
  hurt: number;
  lit: number;
}

/** A speck of something thrown up: a spark, an ember, a clod. Places and speeds in tiles, `z` its height off the ground. */
interface Speck { x: number; y: number; z: number; vx: number; vy: number; vz: number; born: number; life: number; size: number; rgb: string; lit: boolean; fall: number }

interface Fx {
  t: 'arrow' | 'spit' | 'orb' | 'shell' | 'stone' | 'fire' | 'slash' | 'dust' | 'fallen' | 'fireball' | 'burst' | 'bolt' | 'word' | 'flash' | 'scorch';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  born: number;
  life: number;
  kind: number;
  owner: number;
  face: number;
}

const SOUND: Partial<Record<number, [Voice, number]>> = {
  [K.Swordsman]: ['clang', 1], [K.Pikeman]: ['clang', 0.85], [K.Knight]: ['clang', 0.7], [K.Champion]: ['clang', 0.6], [K.Archer]: ['twang', 1],
  [K.Bastion]: ['twang', 0.6], [K.Catapult]: ['mortar', 0.8], [K.Dragon]: ['roar', 1], [K.Goblin]: ['clang', 1.3], [K.Wolf]: ['bite', 1.2],
  [K.Brigand]: ['twang', 0.9], [K.Ogre]: ['stomp', 1.2],
  [K.Spider]: ['bite', 1.6], [K.Troll]: ['mortar', 1.2], [K.Harpy]: ['screech', 1.35], [K.Wraith]: ['whoosh', 1.7], [K.HillGiant]: ['stomp', 0.75],
  [K.Wyvern]: ['screech', 0.8], [K.Golem]: ['stomp', 0.6], [K.Wyrm]: ['roar', 0.7], [K.Lich]: ['whoosh', 0.7], [K.Skeleton]: ['clang', 1.5],
  [K.Raptor]: ['bite', 1.4], [K.Spitter]: ['spit', 1], [K.Horn]: ['stomp', 1.3], [K.Ptero]: ['screech', 1], [K.Bronto]: ['stomp', 0.8], [K.Rex]: ['roar', 0.75],
  [K.Alpha]: ['clang', 0.6],
  [K.Bayonet]: ['clang', 0.9], [K.Trooper]: ['rifle', 1], [K.Lancer]: ['rifle', 0.7], [K.Tank]: ['cannon', 1], [K.Mortar]: ['mortar', 0.9], [K.Jugger]: ['cannon', 0.7],
  [K.Captain]: ['rifle', 0.85],
  [K.Runner]: ['twang', 1.2], [K.Flak]: ['twang', 0.5], [K.Gunship]: ['rifle', 1.25],
};

/** The ground a battle is fought on: a clearing in the country it was met in, mountains behind it and woods about it. (Looks only: the rules' own field is bare.) */
function clearing(w: number, h: number, biome: number, seed: number): RealmMap {
  const ground = new Uint8Array(w * h).fill(GR.Open);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const r = hashAt(x, y, seed), side = Math.min(x, w - 1 - x), i = y * w + x;
    if (y <= 2 && r < 0.8) ground[i] = GR.Mountain;
    else if ((y <= 5 && r < 0.62 - (y - 3) * 0.14) || (y >= h - 5 && r < 0.2 + (y - h + 5) * 0.16) || (side < 4 && r < 0.6 - side * 0.12)) ground[i] = GR.Forest;
    else if (hashAt(x >> 1, y >> 1, seed + 1) < 0.05) ground[i] = GR.Rough;
  }
  return { id: `field${biome}`, name: '', w, h, ground, biome: new Uint8Array(w * h).fill(biome), sites: [], roads: [], labels: [], regions: [], region: new Uint8Array(w * h), ways: [] };
}

export class BattleShow {
  readonly g: Game;
  speed = 1;
  /** Called every few ticks, and once more at the end, so the banners above can count who is left. */
  onCount: (() => void) | null = null;
  onEnd: (() => void) | null = null;
  ended = false;

  private readonly x: CanvasRenderingContext2D;
  private readonly toys = new ToyBox();
  private readonly pen: Pen;
  private readonly sheet: GroundSheet;
  private readonly sky: Sky;
  private readonly props: Prop[];
  private specks: Speck[] = [];
  private lights: [number, number, number, string, number][] = [];
  /** How hard the ground is shaking, in tiles, and when it last began to. */
  private quake = 0;
  private quaked = -1e9;
  /** How many blades and breaths are in the air: the more, the fainter each is, or a big battle is a strobe. */
  private busy = 0;
  private drawnAt = 0;
  /** The frame's own time. (What `performance.now()` says is later by as long as the frame has taken, and a spark born after the moment it is drawn in is drawn too big.) */
  private clock = 0;
  /** Everybody, in the order they were last drawn. */
  rows: Entity[] = [];
  private readonly anims = new Map<number, Anim>();
  private fx: Fx[] = [];
  private raf = 0;
  private last = 0;
  private acc = 0;
  private dpr = 1;
  private view = { w: 800, h: 360 };
  private cam = { x: 22.5, y: 13.5, z: 26 };
  private heard = new Map<string, number>();
  private endAt = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly report: FightReport, biome: number) {
    this.x = canvas.getContext('2d')!;
    this.g = stage(report.setup);
    this.pen = new Pen(this.x);
    const field = clearing(this.g.map.w, this.g.map.h, biome, report.setup.seed & 1023);
    this.sheet = new GroundSheet(field);
    this.sky = new Sky(field);
    this.props = propsOf(field);
    this.resize();
    this.frameCam(1);
    // It opens wide and closes in on the two hosts.
    if (!STILL) this.cam.z *= 0.74;
    this.warm();
  }

  /**
   * Paints everybody in every pose before the first frame. A pose painted when it was first wanted was nothing at
   * all for a frame or two, and a rank that set off together blinked out together (Kyle, Dec 22: "Combat visuals
   * sometimes blink or flash, especially when there are a lot of units").
   */
  private warm(): void {
    this.toys.begin(this.cam.z);
    this.toys.eager = true;
    const seen = new Set<string>();
    for (const e of this.g.ents) {
      if (e.owner < 0 || def(e.kind).building) continue;
      const k = `${e.kind}:${e.owner}:${e.lead > 0 ? e.spec : 0}`;
      if (seen.has(k)) continue;
      seen.add(k);
      for (const pose of [0, 1, 2]) this.figure(e, pose);
    }
    for (const p of this.props) this.toys.get(p.key, this.cam.z, p.half, p.paint, INK, p.light);
    this.toys.eager = false;
  }

  /** The picture of a soldier or a hero in a pose. A hero rides as its class does: the field knows it by what it is known for. */
  private figure(e: Entity, pose: number): Sprite {
    const team = this.team(e.owner), own = this.report.setup.seats[e.owner]!.owner;
    return e.lead > 0 && e.spec > 0
      ? this.sprite(`h${e.spec - 1}o${own}p${pose}`, HERO_HALF, (p) => paintHero(p, e.spec - 1, team, pose))
      : this.sprite(`c${e.kind}o${own}p${pose}`, creatureHalf(e.kind), (p) => paintCreature(p, e.kind, team, pose));
  }

  resize(): void {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(SHARP, window.devicePixelRatio || 1);
    this.canvas.width = Math.max(1, Math.round(r.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * this.dpr));
    this.toys.dpr = this.dpr;
    this.view = { w: r.width, h: r.height };
  }

  /** The owner whose colours a seat fights in. */
  private team(seat: number): Banner {
    return bannerOf(this.report.setup.seats[seat]!.owner);
  }

  /** Moves the camera toward a frame that holds everyone still standing. */
  private frameCam(k: number): void {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const e of this.g.ents) {
      if (e.hp <= 0) continue;
      x0 = Math.min(x0, e.x / TILE);
      x1 = Math.max(x1, e.x / TILE);
      y0 = Math.min(y0, e.y / TILE);
      y1 = Math.max(y1, e.y / TILE);
    }
    if (x0 > x1) return;
    const z = Math.max(20, Math.min(70, Math.min(this.view.w / (x1 - x0 + 5.5), (this.view.h - 60) / (y1 - y0 + 4.6))));
    this.cam.x += ((x0 + x1) / 2 - this.cam.x) * k;
    this.cam.y += ((y0 + y1) / 2 - 0.9 - this.cam.y) * k;
    this.cam.z += (z - this.cam.z) * k;
  }

  private hear(v: Voice, x: number, pitch: number): void {
    const now = performance.now();
    if (now - (this.heard.get(v) ?? 0) < 90 / this.speed + 30) return;
    this.heard.set(v, now);
    sfx.play(v, 0.5, Math.max(-0.8, Math.min(0.8, (x / TILE - this.cam.x) / 12)), pitch);
  }

  /** Throws specks up from a place: `n` of them, `v` tiles a second, `up` of it upward. */
  private spray(xs: number, ys: number, zs: number, n: number, v: number, up: number, rgb: string, lit: boolean, size: number, life: number, fall = 9): void {
    if (STILL || this.specks.length > 260) return;
    const now = this.clock;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, q = v * (0.3 + Math.random() * 0.7);
      this.specks.push({ x: xs / TILE, y: ys / TILE, z: zs, vx: Math.cos(a) * q, vy: Math.sin(a) * q * 0.6, vz: up * (0.4 + Math.random() * 0.6), born: now, life: life * (0.6 + Math.random() * 0.6), size: size * (0.6 + Math.random() * 0.8), rgb, lit, fall });
    }
  }
  /** (Not again within half a second: a hundred heavy blows are one long tremble, and the whole field moved with it.) */
  private shake(k: number): void {
    const now = this.clock;
    if (STILL || (now - this.quaked < 520 && k <= 0.25)) return;
    this.quaked = now;
    this.quake = Math.min(0.3, Math.max(this.quake, k));
  }

  /** Turns a soldier toward what it strikes: not for something straight above or below it, and not twice in a blink. */
  private aim(a: Anim, x1: number, x2: number, now: number): void {
    const to = x2 > x1 ? 1 : -1;
    if (Math.abs(x2 - x1) < TILE * 0.35 || to === a.face || now - a.turned < 420) return;
    a.face = to;
    a.turned = now;
    a.lean = 0;
  }

  private tick(now: number): void {
    const g = this.g;
    step(g);
    for (const ev of g.events) {
      if (ev.t === 'shot') {
        const d = def(ev.kind), a = this.anims.get(ev.from);
        if (a) {
          a.struck = now;
          a.tx = ev.x2;
          a.ty = ev.y2;
          this.aim(a, ev.x1, ev.x2, now);
        }
        const far = !d.melee && d.range > TILE * 2;
        // (A Troll's rock is a stone thrown low and not far; a Lich throws a cold light.)
        const t: Fx['t'] = ev.kind === K.Catapult || ev.kind === K.Mortar || ev.kind === K.Troll ? 'stone' : ev.kind === K.Dragon || ev.kind === K.Wyrm ? 'fire' : ev.kind === K.Spitter ? 'spit' : ev.kind === K.Lich ? 'orb'
          : ev.kind === K.Tank || ev.kind === K.Jugger ? 'shell' : far ? 'arrow' : 'slash';
        this.fx.push({ t, x1: ev.x1, y1: ev.y1, x2: ev.x2, y2: ev.y2, born: now, life: t === 'stone' ? (ev.kind === K.Troll ? 380 : 620) : t === 'arrow' ? 230 : t === 'spit' ? 260 : t === 'orb' ? 300 : t === 'shell' ? 200 : t === 'fire' ? 460 : 210, kind: ev.kind, owner: ev.owner, face: 1 });
        // Where a stone comes down, the dust goes up.
        if (t === 'stone') this.fx.push({ t: 'dust', x1: ev.x2, y1: ev.y2, x2: ev.x2, y2: ev.y2, born: now + (ev.kind === K.Troll ? 380 : 620), life: 420, kind: ev.kind, owner: ev.owner, face: 1 });
        if (t === 'orb') this.fx.push({ t: 'dust', x1: ev.x2, y1: ev.y2, x2: ev.x2, y2: ev.y2, born: now + 300, life: 300, kind: ev.kind, owner: ev.owner, face: 1 });
        // A shell bursts where it lands, too.
        if (t === 'shell') this.fx.push({ t: 'dust', x1: ev.x2, y1: ev.y2, x2: ev.x2, y2: ev.y2, born: now + 200, life: 320, kind: ev.kind, owner: ev.owner, face: 1 });
        // A gun speaks: a flash and its smoke. A blow lands: sparks off steel.
        if (t === 'shell' || [K.Trooper, K.Lancer, K.Captain, K.Gunship].includes(ev.kind as never)) this.fx.push({ t: 'flash', x1: ev.x1, y1: ev.y1, x2: ev.x2, y2: ev.y2, born: now, life: 420, kind: ev.kind, owner: ev.owner, face: 1 });
        if (t === 'slash' && this.busy < 14) this.spray(ev.x2, ev.y2, 0.45, 3, 2.2, 2.6, '255,226,150', true, 0.045, 300);
        if (d.radius > TILE * 0.55 && d.melee) { this.spray(ev.x2, ev.y2, 0.05, 5, 1.6, 2.4, '150,126,92', false, 0.09, 480); }
        const s = SOUND[ev.kind];
        if (s) this.hear(s[0], ev.x1, s[1]);
      } else if (ev.t === 'spell') {
        // A spell is thrown: the caster turns to it, its name goes up over its head, and fire is in the air for
        // as long as the rules say it takes to land.
        const a = this.anims.get(ev.from);
        if (a) {
          a.struck = now;
          a.tx = ev.x2;
          a.ty = ev.y2;
          this.aim(a, ev.x1, ev.x2, now);
        }
        const life = (ev.delay * 100) / (1.15 * this.speed);
        if (ev.strike === 1) this.fx.push({ t: 'fireball', x1: ev.x1, y1: ev.y1, x2: ev.x2, y2: ev.y2, born: now, life, kind: 0, owner: ev.owner, face: 1 });
        this.fx.push({ t: 'word', x1: ev.x1, y1: ev.y1, x2: ev.x1, y2: ev.y1, born: now, life: 1500, kind: ev.strike, owner: ev.owner, face: 1 });
        this.hear('whoosh', ev.x1, ev.strike === 1 ? 0.8 : 1.4);
      } else if (ev.t === 'struck') {
        this.shake(ev.strike === 1 ? 0.3 : 0.24);
        this.fx.push({ t: 'scorch', x1: ev.x, y1: ev.y, x2: ev.x + Math.max(ev.r, TILE * 0.7), y2: ev.y, born: now, life: 9000, kind: 0, owner: ev.owner, face: 1 });
        if (ev.strike === 1) { this.spray(ev.x, ev.y, 0.3, 46, 5, 6.5, '255,170,60', true, 0.07, 900, 8); this.spray(ev.x, ev.y, 0.1, 16, 3, 5, '92,72,52', false, 0.12, 800); }
        else { this.spray(ev.x, ev.y, 0.3, 30, 6, 5, '170,215,255', true, 0.06, 520); }
        if (ev.strike === 1) this.fx.push({ t: 'burst', x1: ev.x, y1: ev.y, x2: ev.x + ev.r, y2: ev.y, born: now, life: 560, kind: 0, owner: ev.owner, face: 1 });
        else this.fx.push({ t: 'bolt', x1: ev.x, y1: ev.y, x2: ev.x, y2: ev.y, born: now, life: 420, kind: 0, owner: ev.owner, face: 1 });
        this.hear(ev.strike === 1 ? 'boom' : 'crash', ev.x, ev.strike === 1 ? 1 : 1.5);
      } else if (ev.t === 'death') {
        this.fx.push({ t: 'fallen', x1: ev.x, y1: ev.y, x2: ev.x, y2: ev.y, born: now, life: 7000, kind: ev.kind, owner: ev.owner, face: ev.fx >= 0 ? 1 : -1 });
        this.spray(ev.x, ev.y, 0.05, 5, 1.3, 1.4, '176,156,120', false, 0.09, 460);
        if (def(ev.kind).radius > TILE * 0.55) this.shake(0.14);
        if (def(ev.kind).building || ev.kind === K.Ogre || ev.kind === K.Dragon || ev.kind === K.Bronto || ev.kind === K.Rex || ev.kind === K.Tank || ev.kind === K.Jugger || ev.kind === K.Troll || ev.kind === K.HillGiant || ev.kind === K.Golem || ev.kind === K.Wyvern || ev.kind === K.Wyrm) this.hear('crash', ev.x, 1);
      }
    }
    if (g.tick % 5 === 0) this.onCount?.();
  }

  private sprite(key: string, half: number, paint: (p: Pen) => void): Sprite {
    return this.toys.get(key, this.cam.z, half, paint, INK, 'top');
  }

  private put(s: Sprite, px: number, py: number, flip: number, scale = 1, rot = 0): void {
    const x = this.x, d = this.dpr, c = Math.cos(rot), n = Math.sin(rot);
    x.setTransform(d * flip * scale * c, d * scale * n * flip, -d * scale * n, d * scale * c, px * d, py * d);
    this.toys.put(x, s, this.cam.z);
  }

  /** The shadow a standing thing casts, away from the light. */
  private cast(s: Sprite, px: number, py: number, flip: number, scale: number): void {
    const x = this.x, d = this.dpr;
    x.setTransform(d * flip * scale, 0, 0.3 * d * scale, 0.34 * d * scale, px * d, py * d);
    x.globalAlpha = 0.34;
    this.toys.cast(x, s, this.cam.z);
    x.globalAlpha = 1;
  }
  private glow(px: number, py: number, r: number, rgb: string, k: number): void {
    this.lights.push([px, py, r, rgb, k]);
  }

  private draw(now: number, frac: number): void {
    const g = this.g, x = this.x, d = this.dpr, z = this.cam.z, W = this.view.w, H = this.view.h;
    this.toys.begin(z);
    const dt = Math.min(100, now - (this.drawnAt || now));
    this.drawnAt = now;
    const st: Stage = { x, toys: this.toys, z, now, fired: new Map(), pen: this.pen };
    const qx = this.quake * Math.sin(now / 17) * z, qy = this.quake * Math.cos(now / 13) * z * 0.7;
    this.quake *= 0.9;
    const sx = (tx: number) => W / 2 + (tx - this.cam.x) * z + qx, sy = (ty: number) => H / 2 + (ty - this.cam.y) * z + qy;
    x.setTransform(d, 0, 0, d, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#171a12';
    x.fillRect(0, 0, W, H);
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    this.sheet.draw(x, sx(0), sy(0), z, W, H, d);
    x.setTransform(d, 0, 0, d, 0, 0);

    // The fallen and the scorched, under everyone's feet, fading.
    this.fx = this.fx.filter((f) => now - f.born < f.life);
    this.busy = this.fx.reduce((n, f) => n + (f.t === 'slash' || f.t === 'fire' ? 1 : 0), 0);
    for (const f of this.fx) {
      if (f.t !== 'scorch') continue;
      const k = (now - f.born) / f.life, r = ((f.x2 - f.x1) / TILE) * z * 1.15;
      x.setTransform(d, 0, 0, d, 0, 0);
      x.globalAlpha = 0.8 * Math.min(1, (1 - k) * 2.5);
      x.drawImage(puff('22,14,10'), sx(f.x1 / TILE) - r, sy(f.y1 / TILE) - r * 0.6, r * 2, r * 1.2);
      x.globalAlpha = 1;
      if (k < 0.3) this.glow(sx(f.x1 / TILE), sy(f.y1 / TILE), (r / z) * 0.9, '255,90,30', 0.5 * (1 - k / 0.3));
    }
    for (const f of this.fx) {
      if (f.t !== 'fallen' || def(f.kind).building) continue;
      const k = (now - f.born) / f.life, team = this.team(f.owner);
      const sp = this.sprite(`c${f.kind}o${this.report.setup.seats[f.owner]!.owner}p0`, creatureHalf(f.kind), (p) => paintCreature(p, f.kind, team, 0));
      const fall = Math.min(1, (now - f.born) / 260);
      x.globalAlpha = Math.max(0, Math.min(1, (1 - k) * 1.6)) * (fall < 1 ? 1 : 0.72);
      this.put(sp, sx(f.x1 / TILE), sy(f.y1 / TILE) + 0.18 * z, f.face, 0.96, (-Math.PI / 2) * (1 - (1 - fall) ** 2) * f.face);
      x.globalAlpha = 1;
    }

    // Everyone, and the trees and rocks about them, from the back of the field to the front.
    // In a press everybody is pushed about a little on every tick. Drawn just as they stand, two that lean on one
    // another change places back and forth and turn left and right many times a second, which is the flicker of a
    // big battle. So one is drawn before another until it stands a quarter of a tile behind it, keeps its face until
    // it has walked nearly half a tile the other way, and is walking or standing only once it has been for a moment.
    const calm = 1 - Math.exp(-dt / 130);
    const list = g.ents.filter((e) => e.hp > 0 && e.owner >= 0);
    for (const e of list) {
      let a = this.anims.get(e.id);
      if (!a) this.anims.set(e.id, (a = { walked: 0, face: e.owner === 0 ? 1 : -1, struck: -1e9, tx: 0, ty: 0, moving: false, go: 0, lean: 0, turned: -1e9, hp: e.hp, hurt: -1e9, lit: -1e9 }));
      const dx = (e.x - e.px) / TILE, moved = Math.hypot(dx, (e.y - e.py) / TILE);
      a.go += ((moved > 0.06 ? 1 : 0) - a.go) * calm;
      a.moving = a.moving ? a.go > 0.12 : a.go > 0.8;
      a.lean = Math.sign(dx) === a.face ? 0 : a.lean + (Math.abs(dx) * dt) / (100 / (1.15 * this.speed));
      if (a.lean > 0.4 && now - a.turned > 420) { a.face = -a.face; a.turned = now; a.lean = 0; }
    }
    const was = new Map(this.rows.map((e, i) => [e.id, i]));
    list.sort((a, b) => (was.has(a.id) && was.has(b.id) ? was.get(a.id)! - was.get(b.id)! : a.y - b.y || a.id - b.id));
    for (let moved = true, pass = 0; moved && pass < 12; pass++) {
      moved = false;
      for (let i = 1; i < list.length; i++) if (list[i - 1]!.y > list[i]!.y + TILE * 0.24) {
        [list[i - 1], list[i]] = [list[i]!, list[i - 1]!];
        moved = true;
      }
    }
    this.rows = list;
    let pi = 0;
    const scenery = (to: number) => {
      while (pi < this.props.length && this.props[pi]!.y <= to) {
        const p = this.props[pi++]!, px = sx(p.x), py = sy(p.y);
        if (px < -3 * z || px > W + 3 * z || py < -z || py > H + 4 * z) continue;
        const s = this.toys.get(p.key, z, p.half, p.paint, INK, p.light);
        this.cast(s, px, py, p.flip, p.scale);
        this.put(s, px, py, p.flip, p.scale);
      }
    };
    const over: (() => void)[] = [];
    for (const e of list) {
      const dd = def(e.kind);
      const ex = (e.px + (e.x - e.px) * frac) / TILE, ey = (e.py + (e.y - e.py) * frac) / TILE;
      scenery(ey);
      const team = this.team(e.owner), own = this.report.setup.seats[e.owner]!.owner;
      if (dd.building) {
        const s = this.toys.get(`tower${own}`, z, 2.5, (p) => paintTower(p, team), INK, 'cut');
        this.cast(s, sx(ex), sy(ey + 0.6), 1, 1);
        this.put(s, sx(ex), sy(ey + 0.6), 1);
        over.push(() => this.bar(e, sx(ex), sy(ey - 2.0), 0.9, 1));
        continue;
      }
      const a = this.anims.get(e.id)!;
      if (e.hp < a.hp) {
        a.hurt = now;
        // A wound lights a soldier up once and not again for a while; one of several behind a figure not at all.
        if (now - a.lit > 900 && (a.hp - e.hp) * 12 > this.fullOf(e)) a.lit = now;
      }
      a.hp = e.hp;
      const moved = Math.hypot(e.x - e.px, e.y - e.py) / TILE;
      const pose = a.moving ? 1 + (Math.floor((a.walked + moved * frac) * 3.4) % 2) : 0;
      // A blow carries the striker toward what it strikes, leaning into it; a shot rocks it back; a wound knocks it.
      const hit = kick(now - a.struck, dd.melee ? 230 : 260), hurt = Math.sin(Math.PI * Math.max(0, Math.min(1, (now - a.lit) / 260)));
      const lx = Math.sign(a.tx - e.x) * hit * (dd.melee ? 0.3 : -0.06) - a.face * hurt * 0.05, tilt = a.face * hit * (dd.melee ? 0.2 : -0.07);
      const lift = dd.air ? 0.95 + Math.sin(now / 300 + e.id) * 0.1 : 0;
      const big = (e.lead > 0 ? 1.2 : 1.1) * (a.moving || STILL ? 1 : 1 + Math.sin(now / 480 + e.id * 1.7) * 0.008);
      const px = sx(ex + lx), py = sy(ey + 0.35);
      const wing = dd.air ? 1 + (Math.floor(now / 160 + e.id) % 2) : pose;
      const sp = this.figure(e, wing);
      // A pool of shade underfoot, in a breath of its side's colour, so that a press of figures can be told apart.
      x.setTransform(d, 0, 0, d, 0, 0);
      const r = (dd.radius / TILE + 0.16) * z * (e.lead > 0 ? 1.7 : 1.35);
      x.globalAlpha = 0.62;
      x.drawImage(puff('12,12,18'), px - r, py - r * 0.48, r * 2, r * 0.96);
      x.globalAlpha = own < 0 ? 0 : 0.5;
      if (own >= 0) x.drawImage(halo(own === 0 ? '60,130,255' : '255,70,50'), px - r, py - r * 0.44, r * 2, r * 0.88);
      x.globalAlpha = 1;
      if (e.lead > 0) {
        for (const [c, w] of [['rgba(26,14,6,0.6)', 0.1], ['#ffd977', 0.045]] as const) {
          x.beginPath(); x.ellipse(px, py, r * 0.72, r * 0.3, 0, 0, Math.PI * 2); x.strokeStyle = c; x.lineWidth = w * z; x.stroke();
        }
        const bx = px - a.face * 0.56 * z, by = py - 0.6 * z;
        pole(st, bx, by, 1.8);
        flag(st, bx, by - 1.8 * z, team, 1.1, e.id);
      }
      if (!dd.air) this.cast(sp, px, py, a.face, big);
      const bob = a.moving ? Math.abs(Math.sin((a.walked + moved * frac) * Math.PI * 3.4)) * 0.05 : 0, up = py - (lift + bob) * z;
      this.put(sp, px, up, a.face, big, tilt);
      if (hurt > 0) {
        x.globalCompositeOperation = 'lighter';
        x.globalAlpha = hurt * 0.2;
        this.toys.put(x, sp, z);
        x.globalAlpha = 1;
        x.globalCompositeOperation = 'source-over';
      }
      // Bars and numbers go over everybody. A soldier's bar shows while it is being hurt and fades: a hundred of
      // them at once hide the battle. A hero's, and a figure's that stands for several, stay.
      const stay = e.lead > 0 || e.many > 1, k = stay ? 1 : 0.85 * Math.max(0, Math.min(1, 1.8 - (now - a.hurt) / 420));
      const top = up - (e.lead > 0 ? 2.15 : Math.min(2.2, creatureHalf(e.kind) - 0.02) * 1.08) * z;
      if (k > 0) over.push(() => this.bar(e, px, top, e.lead > 0 ? 1.1 : e.many > 1 ? 0.56 : 0.44, k));
      if (e.many > 1) over.push(() => {
        // A figure that stands for several says how many of them are still on their feet.
        const n = String(standing(e)), q = Math.max(6.5, 0.2 * z), w = q * (n.length > 1 ? 1.35 : 1.05);
        x.setTransform(d, 0, 0, d, 0, 0);
        x.fillStyle = 'rgba(10,8,8,0.55)';
        x.beginPath(); x.ellipse(px + 0.34 * z, py + 0.12 * z, w * 1.12, q * 1.12, 0, 0, Math.PI * 2); x.fill();
        x.fillStyle = own < 0 ? '#4b4a4e' : team.dark;
        x.beginPath(); x.ellipse(px + 0.34 * z, py + 0.1 * z, w, q, 0, 0, Math.PI * 2); x.fill();
        x.strokeStyle = '#e4bd62'; x.lineWidth = 1; x.stroke();
        x.font = `800 ${Math.max(9, Math.round(q * 1.5))}px 'Alegreya Sans', sans-serif`;
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = '#fff4d8';
        x.fillText(n, px + 0.34 * z, py + 0.12 * z);
      });
    }
    scenery(1e9);

    x.setTransform(d, 0, 0, d, 0, 0);
    this.sky.shade(x, sx(0), sy(0), z, W, H, d, now, 0.5);
    this.drawSpecks(now, sx, sy, z, false);
    this.drawFx(now, sx, sy, z);
    // The day's light, then everything that burns.
    x.setTransform(d, 0, 0, d, 0, 0);
    x.globalCompositeOperation = 'screen';
    x.globalAlpha = 0.2;
    x.drawImage(halo('255,220,150'), -W * 0.45, -H * 0.9, W * 1.2, H * 1.7);
    x.globalCompositeOperation = 'lighter';
    for (const [px, py, r, rgb, k] of this.lights) {
      const R = r * z;
      x.globalAlpha = Math.max(0, Math.min(1, k));
      x.drawImage(halo(rgb), px - R, py - R, R * 2, R * 2);
    }
    this.lights.length = 0;
    x.globalAlpha = 1;
    this.drawSpecks(now, sx, sy, z, true);
    x.globalCompositeOperation = 'source-over';
    for (const f of over) f();
    this.drawWords(now, sx, sy, z);
  }

  private drawSpecks(now: number, sx: (t: number) => number, sy: (t: number) => number, z: number, lit: boolean): void {
    const x = this.x;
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
  private drawFx(now: number, sx: (t: number) => number, sy: (t: number) => number, z: number): void {
    const x = this.x, d = this.dpr;
    x.setTransform(d, 0, 0, d, 0, 0);
    x.lineCap = 'round';
    x.lineJoin = 'round';
    const dim = Math.min(1, 9 / Math.max(1, this.busy));
    for (const f of this.fx) {
      if (now < f.born) continue;
      const k = Math.min(1, (now - f.born) / f.life);
      const ax = sx(f.x1 / TILE), ay = sy(f.y1 / TILE) - 0.36 * z, bx = sx(f.x2 / TILE), by = sy(f.y2 / TILE) - 0.26 * z;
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
        x.globalAlpha = 0.4; x.fillStyle = '#0c0c14'; x.beginPath(); x.ellipse(px, sy((f.y1 + (f.y2 - f.y1) * k) / TILE), r * 1.1, r * 0.45, 0, 0, 6.3); x.fill(); x.globalAlpha = 1;
        x.save(); x.translate(px, py); x.rotate(k * 9);
        x.fillStyle = shot ? '#1d2026' : '#4c473f'; x.beginPath(); x.moveTo(-r, -r * 0.3); x.lineTo(-r * 0.3, -r); x.lineTo(r * 0.7, -r * 0.8); x.lineTo(r, r * 0.2); x.lineTo(r * 0.4, r); x.lineTo(-r * 0.7, r * 0.7); x.fill();
        x.fillStyle = shot ? '#6b737e' : '#a39c8e'; x.beginPath(); x.moveTo(-r * 0.7, -r * 0.2); x.lineTo(-r * 0.2, -r * 0.75); x.lineTo(r * 0.45, -r * 0.6); x.lineTo(r * 0.2, r * 0.1); x.fill(); x.restore();
        if (shot) this.glow(px, py, 0.4, '255,150,60', 0.5);
      } else if (f.t === 'fire') {
        // A breath of fire: a cone of it, white at the throat and dark at the end.
        for (let i = 0; i < 11; i++) {
          const q = Math.min(1, k * 1.5 * (0.4 + i * 0.075)), px = ax + (bx - ax) * q + Math.sin(now / 38 + i * 2) * q * 0.2 * z, py = ay - 0.7 * z * (1 - q) + (by - ay) * q + Math.cos(now / 44 + i) * q * 0.1 * z, r = (0.16 + q * 0.5) * z;
          x.globalAlpha = (1 - k) * 0.35 * q; x.drawImage(puff('70,52,44'), px - r, py - r * 1.4, r * 2, r * 2); x.globalAlpha = 1;
          this.glow(px, py, 0.28 + q * 0.62, i % 3 === 0 ? '255,236,170' : i % 3 === 1 ? '255,160,50' : '255,84,24', Math.min(1, k * 5) * Math.min(1, (1 - k) * 2.2) * 0.55 * dim);
        }
      } else if (f.t === 'slash') {
        // The arc of a blade: a crescent of light.
        const r = 0.44 * z, dir = bx >= ax ? 1 : -1, from = -1.5 + k * 1.5;
        x.save(); x.translate(bx - dir * 0.12 * z, by - 0.18 * z); x.scale(dir, 0.8);
        x.globalCompositeOperation = 'lighter';
        for (const [w, c] of [[0.2, 'rgba(255,200,110,0.35)'], [0.09, 'rgba(255,246,220,0.9)']] as const) { x.globalAlpha = (1 - k) ** 1.3 * Math.min(1, k * 6) * (0.35 + 0.65 * dim); x.strokeStyle = c; x.lineWidth = w * z * (1 - k * 0.5); x.beginPath(); x.arc(0, 0, r, from, from + 1.7); x.stroke(); }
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

  /** A spell's name, rising over whoever cast it. */
  private drawWords(now: number, sx: (t: number) => number, sy: (t: number) => number, z: number): void {
    const x = this.x;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    for (const f of this.fx) {
      if (f.t !== 'word' || now < f.born) continue;
      const k = (now - f.born) / f.life, fire = f.kind === 1, px = sx(f.x1 / TILE), py = sy(f.y1 / TILE) - (2.7 + k * 0.7) * z, size = Math.max(15, z * 0.5) * (k < 0.1 ? 1.5 - k * 5 : 1);
      x.globalAlpha = k < 0.75 ? 1 : (1 - k) * 4;
      x.font = `700 ${Math.round(size)}px Cinzel, serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.save();
      x.shadowColor = fire ? 'rgba(255,110,20,0.95)' : 'rgba(80,140,255,0.95)';
      x.shadowBlur = size * this.dpr * 0.6;
      x.strokeStyle = 'rgba(16,8,6,0.9)';
      x.lineWidth = Math.max(3, size * 0.16);
      x.strokeText(fire ? 'Fireball' : 'Thunderbolt', px, py);
      x.restore();
      const g = x.createLinearGradient(0, py - size / 2, 0, py + size / 2);
      for (const [t, c] of fire ? [[0, '#fff6c8'], [0.5, '#ffcc4a'], [1, '#ff7a1e']] as const : [[0, '#ffffff'], [0.5, '#cfe4ff'], [1, '#6fa4ff']] as const) g.addColorStop(t, c);
      x.fillStyle = g;
      x.fillText(fire ? 'Fireball' : 'Thunderbolt', px, py);
      x.globalAlpha = 1;
    }
  }

  /** How hurt something is, once it is: a small bar over its head, dark-framed, gilt for a hero. */
  private bar(e: Entity, px: number, py: number, w: number, alpha: number): void {
    const d = def(e.kind), full = e.lead > 0 || d.building ? Math.max(e.hp, this.fullOf(e)) : d.hp * Math.max(1, e.many);
    if (e.hp >= full || alpha <= 0) return;
    const x = this.x, bw = w * this.cam.z, k = Math.max(0, e.hp / full), h = e.lead > 0 ? 5 : 2.4, m = e.lead > 0 ? 1.8 : 1, l = px - bw / 2;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    x.globalAlpha = alpha;
    x.fillStyle = e.lead > 0 ? '#c99a3e' : 'rgba(8,6,6,0.85)';
    x.beginPath(); x.roundRect(l - m, py - m, bw + m * 2, h + m * 2, m * 1.2); x.fill();
    if (e.lead > 0) { x.fillStyle = '#17100c'; x.fillRect(l - 0.8, py - 0.8, bw + 1.6, h + 1.6); }
    x.fillStyle = k > 0.5 ? '#5fae3c' : k > 0.25 ? '#dc9d2a' : '#cc3a2c';
    x.fillRect(l, py, bw * k, h);
    x.fillStyle = 'rgba(255,255,255,0.4)';
    x.fillRect(l, py, bw * k, h * 0.38);
    x.globalAlpha = 1;
  }

  private fulls = new Map<number, number>();
  private fullOf(e: Entity): number {
    let f = this.fulls.get(e.id);
    if (f === undefined) this.fulls.set(e.id, (f = e.hp));
    return f;
  }

  /** Straight to the end: the fight is played out unseen. */
  skip(): void {
    while (this.g.tick < this.report.ticks) step(this.g);
    this.finish();
  }

  private finish(): void {
    if (this.ended) return;
    this.ended = true;
    this.onCount?.();
    this.onEnd?.();
  }

  start(): void {
    // Everyone's full health is noted before the first blow.
    for (const e of this.g.ents) this.fullOf(e);
    const frame = (now: number) => {
      const dt = Math.min(100, now - (this.last || now));
      this.last = this.clock = now;
      const tickMs = 100 / (1.15 * this.speed);
      if (this.g.tick < this.report.ticks) {
        this.acc += dt;
        while (this.acc >= tickMs && this.g.tick < this.report.ticks) {
          for (const e of this.g.ents) {
            const a = this.anims.get(e.id);
            if (a) a.walked += Math.hypot(e.x - e.px, e.y - e.py) / TILE;
          }
          this.tick(now);
          this.acc -= tickMs;
        }
        if (this.g.tick >= this.report.ticks) this.endAt = now + 650;
      } else if (!this.ended && now >= this.endAt) this.finish();
      this.frameCam(Math.min(1, dt / 500));
      this.draw(now, this.g.tick < this.report.ticks ? Math.min(1, this.acc / tickMs) : 1);
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  stop(): void {
    this.sheet.stop();
    cancelAnimationFrame(this.raf);
  }
}
