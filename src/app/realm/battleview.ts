// A battle, watched. The rules have already fought it (src/realm/fight.ts); this stages the same fight again
// and shows it a tick at a time: creatures as creatures, arrows in the air, the fallen left on the grass.
import { standing } from '../../sim/state';
import { def } from '../../sim/data';
import { step } from '../../sim/step';
import type { Game } from '../../sim/state';
import { K, TILE, type Entity } from '../../sim/types';
import { stage } from '../../realm/fight';
import { BIO, type FightReport } from '../../realm/types';
import { sfx, type Voice } from '../sound';
import { Pen, ToyBox, kick, type Sprite } from '../toys';
import { INK, bannerOf, creatureHalf, paintCreature, paintHero, type Banner } from './art';
import { seeded } from './paint';

interface Anim {
  /** How far it has walked, in tiles, and which way it faces. */
  walked: number;
  face: number;
  /** When it last struck, and at what. */
  struck: number;
  tx: number;
  ty: number;
  moving: boolean;
}

interface Fx {
  t: 'arrow' | 'spit' | 'orb' | 'shell' | 'stone' | 'fire' | 'slash' | 'dust' | 'fallen' | 'fireball' | 'burst' | 'bolt' | 'word';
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

const FIELD_PX = 22;

/** The ground a battle is fought on: the same country it was met in. */
function paintField(w: number, h: number, biome: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w * FIELD_PX;
  c.height = h * FIELD_PX;
  const x = c.getContext('2d')!, rnd = seeded(7 + biome);
  const wash = biome === BIO.Snow ? ['#edf2f5', '#e2eaef', '#f6f9fa', '#dde6ec'] : biome === BIO.Heath ? ['#cfbb76', '#c4ad66', '#d9c682', '#baa45b'] : ['#94ba63', '#88b059', '#9fc46c', '#80a952'];
  x.fillStyle = wash[0]!;
  x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < w * h * 2; i++) {
    x.globalAlpha = 0.75;
    x.fillStyle = wash[Math.floor(rnd() * 4)]!;
    x.beginPath();
    x.arc(rnd() * c.width, rnd() * c.height, (0.6 + rnd() * 0.5) * FIELD_PX, 0, Math.PI * 2);
    x.fill();
  }
  x.globalAlpha = 1;
  x.lineWidth = 1;
  for (let i = 0; i < w * h * 0.5; i++) {
    const cx = rnd() * c.width, cy = rnd() * c.height;
    if (biome === BIO.Snow) {
      x.strokeStyle = 'rgba(140,165,190,0.5)';
      x.beginPath();
      x.moveTo(cx - 5, cy);
      x.quadraticCurveTo(cx, cy - 3, cx + 6, cy);
      x.stroke();
      continue;
    }
    x.strokeStyle = biome === BIO.Heath ? 'rgba(128,100,44,0.55)' : 'rgba(62,104,40,0.5)';
    x.beginPath();
    for (const dx of [-2, 0, 2]) {
      x.moveTo(cx + dx, cy);
      x.lineTo(cx + dx * 1.7, cy - 4 - rnd() * 2);
    }
    x.stroke();
    if (biome === BIO.Meadow && rnd() < 0.2) {
      x.fillStyle = ['#fff7df', '#f6d55c', '#f2a3b3'][Math.floor(rnd() * 3)]!;
      for (let k = 0; k < 3; k++) x.fillRect(cx + (rnd() - 0.5) * 9, cy + (rnd() - 0.5) * 7, 1.6, 1.6);
    }
  }
  // The field falls away into shade at its edges.
  const g = x.createRadialGradient(c.width / 2, c.height / 2, c.height * 0.3, c.width / 2, c.height / 2, c.width * 0.62);
  g.addColorStop(0, 'rgba(40,40,20,0)');
  g.addColorStop(1, 'rgba(40,40,20,0.4)');
  x.fillStyle = g;
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

/** A town's arrow tower. */
function paintTower(p: Pen, team: Banner): void {
  p.b('#a79f8c', 0.04, -0.75, 0.74, 1.5, 0.04);
  p.b('#cfc7b4', -0.03, -0.75, 0.6, 1.5, 0.04);
  for (let i = 0; i < 4; i++) p.b('#e7e1d2', -0.3 + i * 0.2, -1.55, 0.13, 0.16);
  p.b(INK, -0.03, -0.95, 0.08, 0.26, 0.03);
  p.p(team.main, [-0.17, -0.5, 0.11, -0.5, 0.11, -0.28, -0.03, -0.18, -0.17, -0.28]);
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
  private readonly field: HTMLCanvasElement;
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
    this.field = paintField(this.g.map.w, this.g.map.h, biome);
    this.resize();
    this.frameCam(1);
  }

  resize(): void {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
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
    const z = Math.max(20, Math.min(62, Math.min(this.view.w / (x1 - x0 + 7), (this.view.h - 70) / (y1 - y0 + 6))));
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
          if (ev.x2 !== ev.x1) a.face = ev.x2 > ev.x1 ? 1 : -1;
        }
        const far = !d.melee && d.range > TILE * 2;
        // (A Troll's rock is a stone thrown low and not far; a Lich throws a cold light.)
        const t: Fx['t'] = ev.kind === K.Catapult || ev.kind === K.Mortar || ev.kind === K.Troll ? 'stone' : ev.kind === K.Dragon || ev.kind === K.Wyrm ? 'fire' : ev.kind === K.Spitter ? 'spit' : ev.kind === K.Lich ? 'orb'
          : ev.kind === K.Tank || ev.kind === K.Jugger ? 'shell' : far ? 'arrow' : 'slash';
        this.fx.push({ t, x1: ev.x1, y1: ev.y1, x2: ev.x2, y2: ev.y2, born: now, life: t === 'stone' ? (ev.kind === K.Troll ? 380 : 620) : t === 'arrow' ? 230 : t === 'spit' ? 260 : t === 'orb' ? 300 : t === 'shell' ? 200 : t === 'fire' ? 320 : 170, kind: ev.kind, owner: ev.owner, face: 1 });
        // Where a stone comes down, the dust goes up.
        if (t === 'stone') this.fx.push({ t: 'dust', x1: ev.x2, y1: ev.y2, x2: ev.x2, y2: ev.y2, born: now + (ev.kind === K.Troll ? 380 : 620), life: 420, kind: ev.kind, owner: ev.owner, face: 1 });
        if (t === 'orb') this.fx.push({ t: 'dust', x1: ev.x2, y1: ev.y2, x2: ev.x2, y2: ev.y2, born: now + 300, life: 300, kind: ev.kind, owner: ev.owner, face: 1 });
        // A shell bursts where it lands, too.
        if (t === 'shell') this.fx.push({ t: 'dust', x1: ev.x2, y1: ev.y2, x2: ev.x2, y2: ev.y2, born: now + 200, life: 320, kind: ev.kind, owner: ev.owner, face: 1 });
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
          if (ev.x2 !== ev.x1) a.face = ev.x2 > ev.x1 ? 1 : -1;
        }
        const life = (ev.delay * 100) / (1.15 * this.speed);
        if (ev.strike === 1) this.fx.push({ t: 'fireball', x1: ev.x1, y1: ev.y1, x2: ev.x2, y2: ev.y2, born: now, life, kind: 0, owner: ev.owner, face: 1 });
        this.fx.push({ t: 'word', x1: ev.x1, y1: ev.y1, x2: ev.x1, y2: ev.y1, born: now, life: 1500, kind: ev.strike, owner: ev.owner, face: 1 });
        this.hear('whoosh', ev.x1, ev.strike === 1 ? 0.8 : 1.4);
      } else if (ev.t === 'struck') {
        if (ev.strike === 1) this.fx.push({ t: 'burst', x1: ev.x, y1: ev.y, x2: ev.x + ev.r, y2: ev.y, born: now, life: 560, kind: 0, owner: ev.owner, face: 1 });
        else this.fx.push({ t: 'bolt', x1: ev.x, y1: ev.y, x2: ev.x, y2: ev.y, born: now, life: 420, kind: 0, owner: ev.owner, face: 1 });
        this.hear(ev.strike === 1 ? 'boom' : 'crash', ev.x, ev.strike === 1 ? 1 : 1.5);
      } else if (ev.t === 'death') {
        this.fx.push({ t: 'fallen', x1: ev.x, y1: ev.y, x2: ev.x, y2: ev.y, born: now, life: 4000, kind: ev.kind, owner: ev.owner, face: ev.fx >= 0 ? 1 : -1 });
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

  private draw(now: number, frac: number): void {
    const g = this.g, x = this.x, d = this.dpr, z = this.cam.z;
    this.toys.begin(z);
    const sx = (tx: number) => this.view.w / 2 + (tx - this.cam.x) * z, sy = (ty: number) => this.view.h / 2 + (ty - this.cam.y) * z;
    x.setTransform(d, 0, 0, d, 0, 0);
    x.globalAlpha = 1;
    x.fillStyle = '#3b3a2a';
    x.fillRect(0, 0, this.view.w, this.view.h);
    x.imageSmoothingEnabled = true;
    x.drawImage(this.field, sx(0), sy(0), g.map.w * z, g.map.h * z);

    // The fallen, under everyone's feet, fading.
    this.fx = this.fx.filter((f) => now - f.born < f.life);
    for (const f of this.fx) {
      if (f.t !== 'fallen' || def(f.kind).building) continue;
      const k = (now - f.born) / f.life, team = this.team(f.owner);
      const sp = this.sprite(`c${f.kind}o${this.report.setup.seats[f.owner]!.owner}p0`, creatureHalf(f.kind), (p) => paintCreature(p, f.kind, team, 0));
      x.globalAlpha = Math.max(0, 0.75 - k * 0.75);
      const fall = Math.min(1, (now - f.born) / 220);
      this.put(sp, sx(f.x1 / TILE), sy(f.y1 / TILE) + 0.1 * z, f.face, 0.92, (-Math.PI / 2) * fall * f.face);
      x.globalAlpha = 1;
    }

    const list = g.ents.filter((e) => e.hp > 0 && e.owner >= 0).sort((a, b) => a.y - b.y);
    for (const e of list) {
      const dd = def(e.kind);
      const ex = (e.px + (e.x - e.px) * frac) / TILE, ey = (e.py + (e.y - e.py) * frac) / TILE;
      const team = this.team(e.owner), own = this.report.setup.seats[e.owner]!.owner;
      if (dd.building) {
        this.shadow(sx(ex), sy(ey + 0.6), 0.5);
        this.put(this.sprite(`tower${own}`, 1.8, (p) => paintTower(p, team)), sx(ex), sy(ey + 0.6), 1);
        this.bar(e, sx(ex), sy(ey - 1.1), 0.8);
        continue;
      }
      let a = this.anims.get(e.id);
      if (!a) this.anims.set(e.id, (a = { walked: 0, face: e.owner === 0 ? 1 : -1, struck: -1e9, tx: 0, ty: 0, moving: false }));
      const moved = Math.hypot(e.x - e.px, e.y - e.py) / TILE;
      a.moving = moved > 0.01;
      if (a.moving && Math.abs(e.x - e.px) > 6) a.face = e.x > e.px ? 1 : -1;
      const pose = a.moving ? 1 + (Math.floor((a.walked + moved * frac) * 3.4) % 2) : 0;
      // A blow carries the striker a little way toward what it strikes.
      const lunge = dd.melee ? kick(now - a.struck, 190) * 0.22 : 0;
      const lx = lunge ? Math.sign(a.tx - e.x) * lunge : 0;
      const lift = dd.air ? 0.9 + Math.sin(now / 300 + e.id) * 0.08 : 0;
      const big = e.lead > 0 ? 1.12 : 1;
      const px = sx(ex + lx), py = sy(ey + 0.35);
      this.shadow(px, py, dd.radius / TILE + 0.1);
      const wing = dd.air ? 1 + (Math.floor(now / 160 + e.id) % 2) : pose;
      // A hero rides as its class does: the field knows it by what it is known for.
      const sp = e.lead > 0 && e.spec > 0
        ? this.sprite(`h${e.spec - 1}o${own}p${wing}`, creatureHalf(e.kind), (p) => paintHero(p, e.spec - 1, team, wing))
        : this.sprite(`c${e.kind}o${own}p${wing}`, creatureHalf(e.kind), (p) => paintCreature(p, e.kind, team, wing));
      const bob = a.moving ? Math.abs(Math.sin((a.walked + moved * frac) * Math.PI * 3.4)) * 0.04 : 0;
      this.put(sp, px, py - (lift + bob) * z, a.face, big);
      if (e.lead > 0) {
        // The hero's banner.
        x.setTransform(d, 0, 0, d, 0, 0);
        const bx = px - a.face * 0.42 * z, by = py - 1.7 * z;
        x.strokeStyle = INK;
        x.lineWidth = Math.max(1.5, z * 0.05);
        x.beginPath();
        x.moveTo(bx, by + 0.9 * z);
        x.lineTo(bx, by);
        x.stroke();
        const wv = Math.sin(now / 220) * 0.04 * z;
        x.fillStyle = team.main;
        x.beginPath();
        x.moveTo(bx, by);
        x.lineTo(bx + 0.42 * z, by + 0.06 * z + wv);
        x.lineTo(bx + 0.34 * z, by + 0.16 * z + wv);
        x.lineTo(bx + 0.42 * z, by + 0.27 * z + wv);
        x.lineTo(bx, by + 0.25 * z);
        x.closePath();
        x.fill();
        x.stroke();
      }
      this.bar(e, px, py - (lift + (e.lead > 0 ? 1.75 : dd.radius / TILE + 0.95)) * z, e.lead > 0 ? 0.8 : 0.5);
      // A figure that stands for several says how many of them are still on their feet.
      if (e.many > 1) {
        const n = String(standing(e));
        x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        x.font = `800 ${Math.max(9, Math.round(0.34 * z))}px system-ui, sans-serif`;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.lineWidth = 3;
        x.strokeStyle = 'rgba(30,22,14,0.85)';
        x.fillStyle = e.owner === 0 ? '#dbe9ff' : e.owner === 1 ? '#ffe0da' : '#f1ead8';
        x.strokeText(n, px + 0.3 * z, py + 0.12 * z);
        x.fillText(n, px + 0.3 * z, py + 0.12 * z);
      }
    }

    // What is in the air.
    x.setTransform(d, 0, 0, d, 0, 0);
    x.lineCap = 'round';
    for (const f of this.fx) {
      if (now < f.born) continue;
      const k = Math.min(1, (now - f.born) / f.life);
      const ax = sx(f.x1 / TILE), ay = sy(f.y1 / TILE) - 0.3 * z, bx = sx(f.x2 / TILE), by = sy(f.y2 / TILE) - 0.2 * z;
      if (f.t === 'arrow') {
        const px = ax + (bx - ax) * k, py = ay + (by - ay) * k - Math.sin(k * Math.PI) * 0.5 * z;
        const ang = Math.atan2(by - ay - Math.cos(k * Math.PI) * 0.5 * z * 1.2, bx - ax);
        x.strokeStyle = INK;
        x.lineWidth = Math.max(1.2, z * 0.05);
        x.beginPath();
        x.moveTo(px - Math.cos(ang) * 0.3 * z, py - Math.sin(ang) * 0.3 * z);
        x.lineTo(px, py);
        x.stroke();
      } else if (f.t === 'shell') {
        // A shell from a gun: fast, flat, a wisp behind it.
        const px = ax + (bx - ax) * k, py = ay + (by - ay) * k - Math.sin(k * Math.PI) * 0.25 * z;
        x.strokeStyle = 'rgba(240, 236, 226, 0.7)';
        x.lineWidth = Math.max(1.5, z * 0.06);
        x.beginPath();
        x.moveTo(ax + (bx - ax) * Math.max(0, k - 0.25), ay + (by - ay) * Math.max(0, k - 0.25));
        x.lineTo(px, py);
        x.stroke();
        x.fillStyle = '#3a3d44';
        x.beginPath();
        x.arc(px, py, 0.085 * z, 0, Math.PI * 2);
        x.fill();
      } else if (f.t === 'orb') {
        // A Lich's cold light: it goes straight, pale green in a dark ring.
        const px = ax + (bx - ax) * k, py = ay - 0.3 * z + (by - ay + 0.3 * z) * k;
        x.fillStyle = 'rgba(30, 24, 44, 0.55)';
        x.beginPath();
        x.arc(px, py, 0.15 * z, 0, Math.PI * 2);
        x.fill();
        x.fillStyle = '#9dffcf';
        x.beginPath();
        x.arc(px, py, 0.085 * z, 0, Math.PI * 2);
        x.fill();
      } else if (f.t === 'spit') {
        // A gob of venom, lobbed low.
        const px = ax + (bx - ax) * k, py = ay + (by - ay) * k - Math.sin(k * Math.PI) * 0.7 * z;
        x.fillStyle = '#9bd24a';
        x.strokeStyle = INK;
        x.lineWidth = 1;
        x.beginPath();
        x.arc(px, py, 0.075 * z, 0, Math.PI * 2);
        x.fill();
        x.stroke();
      } else if (f.t === 'stone') {
        const px = ax + (bx - ax) * k, py = ay + (by - ay) * k - Math.sin(k * Math.PI) * (f.kind === K.Troll ? 1.1 : 2.6) * z;
        x.fillStyle = '#6b665c';
        x.strokeStyle = INK;
        x.lineWidth = 1.2;
        x.beginPath();
        x.arc(px, py, 0.13 * z, 0, Math.PI * 2);
        x.fill();
        x.stroke();
      } else if (f.t === 'fire') {
        for (let i = 0; i < 5; i++) {
          const q = Math.min(1, k * 1.4 + i * 0.1), px = ax + (bx - ax) * q, py = ay - 0.5 * z + (by - ay + 0.5 * z) * q;
          x.globalAlpha = (1 - k) * 0.85;
          x.fillStyle = i % 2 ? '#ffb52e' : '#e8531c';
          x.beginPath();
          x.arc(px + Math.sin(now / 40 + i) * 3, py, (0.12 + q * 0.2) * z, 0, Math.PI * 2);
          x.fill();
        }
        x.globalAlpha = 1;
      } else if (f.t === 'slash') {
        x.globalAlpha = 1 - k;
        x.strokeStyle = '#fffbe6';
        x.lineWidth = Math.max(1.5, z * 0.07);
        x.beginPath();
        x.arc(bx, by - 0.1 * z, 0.26 * z, -1.2 + k * 1.6, 0.4 + k * 1.6);
        x.stroke();
        x.globalAlpha = 1;
      } else if (f.t === 'fireball') {
        // A ball of fire on a low arc, with its tail behind it.
        for (let i = 4; i >= 0; i--) {
          const q = Math.max(0, k - i * 0.05), px = ax + (bx - ax) * q, py = ay + (by - ay) * q - Math.sin(q * Math.PI) * 1.1 * z;
          x.globalAlpha = i === 0 ? 1 : 0.5 - i * 0.09;
          x.fillStyle = i === 0 ? '#ffd65c' : i < 3 ? '#ff9a3a' : '#e8531c';
          x.beginPath();
          x.arc(px, py, (i === 0 ? 0.2 : 0.26 - i * 0.03) * z, 0, Math.PI * 2);
          x.fill();
          if (i === 0) {
            x.strokeStyle = '#e8531c';
            x.lineWidth = Math.max(1.5, z * 0.06);
            x.stroke();
          }
        }
        x.globalAlpha = 1;
      } else if (f.t === 'burst') {
        // Where it lands: a ring of fire as wide as the spell reaches, and flames inside it.
        const r = Math.abs(bx - ax), grow = Math.min(1, k * 2.2);
        x.globalAlpha = (1 - k) * 0.55;
        x.fillStyle = '#ffb52e';
        x.beginPath();
        x.ellipse(ax, ay + 0.3 * z, r * grow, r * grow * 0.6, 0, 0, Math.PI * 2);
        x.fill();
        x.globalAlpha = 1 - k;
        x.strokeStyle = '#e8531c';
        x.lineWidth = Math.max(2, z * 0.12 * (1 - k));
        x.stroke();
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4, rr = r * grow * (0.25 + (i % 3) * 0.25);
          x.fillStyle = i % 2 ? '#ffd65c' : '#ff7a2a';
          x.beginPath();
          x.arc(ax + Math.cos(a) * rr, ay + 0.3 * z + Math.sin(a) * rr * 0.6 - k * 0.7 * z, (0.22 - k * 0.14) * z, 0, Math.PI * 2);
          x.fill();
        }
        x.globalAlpha = 1;
      } else if (f.t === 'bolt') {
        // Lightning: a jagged line down from the top of the field, twice, and a flash where it strikes.
        x.globalAlpha = k < 0.5 ? 1 : (1 - k) * 2;
        for (const pass of [0, 1]) {
          x.strokeStyle = pass === 0 ? '#5b8fe8' : '#f4fbff';
          x.lineWidth = Math.max(pass === 0 ? 5 : 2, z * (pass === 0 ? 0.22 : 0.09));
          x.lineJoin = 'miter';
          x.beginPath();
          x.moveTo(ax + 1.2 * z, ay - 9 * z);
          for (let i = 1; i <= 6; i++) x.lineTo(ax + (1.2 * (6 - i)) / 6 * z + (i < 6 ? (i % 2 ? -0.45 : 0.4) * z : 0), ay - 9 * z + ((9.3 * i) / 6) * z);
          x.stroke();
        }
        x.fillStyle = '#f4fbff';
        x.beginPath();
        x.ellipse(ax, ay + 0.3 * z, (0.5 + k) * z, (0.3 + k * 0.6) * z, 0, 0, Math.PI * 2);
        x.fill();
        x.globalAlpha = 1;
      } else if (f.t === 'word') {
        // The spell's name, rising over whoever cast it.
        const text = f.kind === 1 ? 'Fireball' : 'Thunderbolt';
        x.globalAlpha = k < 0.75 ? 1 : (1 - k) * 4;
        x.font = `italic bold ${Math.round(Math.max(13, z * 0.5))}px Georgia, 'Times New Roman', serif`;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.lineJoin = 'round';
        x.strokeStyle = INK;
        x.lineWidth = Math.max(3, z * 0.12);
        const ty = ay - (1.9 + k * 0.6) * z;
        x.strokeText(text, ax, ty);
        x.fillStyle = f.kind === 1 ? '#ffd65c' : '#cfe6ff';
        x.fillText(text, ax, ty);
        x.globalAlpha = 1;
      } else if (f.t === 'dust') {
        x.globalAlpha = (1 - k) * 0.6;
        x.fillStyle = '#d8ccae';
        for (let i = 0; i < 5; i++) {
          x.beginPath();
          x.arc(ax + Math.cos(i * 1.3) * k * 0.9 * z, ay + 0.3 * z + Math.sin(i * 1.3) * k * 0.4 * z, (0.15 + k * 0.25) * z, 0, Math.PI * 2);
          x.fill();
        }
        x.globalAlpha = 1;
      }
    }
  }

  private shadow(px: number, py: number, r: number): void {
    const x = this.x, z = this.cam.z;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    x.fillStyle = 'rgba(30,30,15,0.22)';
    x.beginPath();
    x.ellipse(px, py, r * 1.25 * z, r * 0.5 * z, 0, 0, Math.PI * 2);
    x.fill();
  }

  /** How hurt something is, once it is: a small bar over its head. */
  private bar(e: Entity, px: number, py: number, w: number): void {
    const d = def(e.kind), full = e.lead > 0 || d.building ? Math.max(e.hp, this.fullOf(e)) : d.hp * Math.max(1, e.many);
    if (e.hp >= full) return;
    const x = this.x, z = this.cam.z, bw = w * z, k = Math.max(0, e.hp / full);
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    x.fillStyle = 'rgba(30,22,14,0.75)';
    x.fillRect(px - bw / 2 - 1, py - 1, bw + 2, 5);
    x.fillStyle = k > 0.5 ? '#7bc65a' : k > 0.25 ? '#e8b93a' : '#d9493a';
    x.fillRect(px - bw / 2, py, bw * k, 3);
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
      this.last = now;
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
    cancelAnimationFrame(this.raf);
  }
}
