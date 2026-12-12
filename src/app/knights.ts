// The Castle Knights, painted: a medieval play set. Foot soldiers on bases of their own shapes, a Knight on a
// horse, a Catapult on four wheels and a Dragon overhead, with a stone castle and its outbuildings to fight
// from. Like every other piece, each is moulded in its side's colour and told apart by its outline.
import { def } from '../sim/data';
import { K, W, type Entity } from '../sim/types';
import { pennant } from './army';
import { BLOCK_COLOURS, GOLD, IVORY, PENCIL, STEEL, brush, home, kick, shadow, smoke, stamp, type Anim, type BuildingLook, type Pen, type Stage, type Team } from './toys';

const TAU = Math.PI * 2;
const STRAW = '#e2c46a', STONE = '#b9b3a6', STONE_DARK = '#8d877a', WOOD = '#b98a4e', WOOD_DARK = '#8a6234', RED = '#d9463d', THATCH = '#d8b25a', FIRE = '#ff9a2e';

export const isKnightUnit = (kind: number): boolean => (kind >= K.Peasant && kind <= K.Dragon) || kind === K.Champion;
export const isKnightBuilding = (kind: number): boolean => kind >= K.Castle && kind <= K.Bastion;

/** A regular shape with `n` corners, the first pointing forward. */
function ngon(n: number, r: number, turn = 0): number[] {
  const pts: number[] = [];
  for (let i = 0; i < n; i++) pts.push(Math.cos(turn + (i * TAU) / n) * r, Math.sin(turn + (i * TAU) / n) * r);
  return pts;
}

// ------------------------------------------------------------------ foot soldiers

/** The base a figure stands on: eight sides for a Swordsman, six for an Archer, a long kite for a Pikeman. */
function paintBase(p: Pen, t: Team, kind: number): void {
  if (kind === K.Champion) {
    // The Champion's base is the biggest on the table, and rimmed in gold, like every hero's.
    p.o(GOLD, 0, 0, 0.43).o(t.fill, 0, 0, 0.375).o(t.dark, 0, 0, 0.325).o(t.fill, 0, 0, 0.29);
  } else if (kind === K.Swordsman) {
    p.p(t.fill, ngon(8, 0.33, TAU / 16)).p(t.dark, ngon(8, 0.27, TAU / 16)).p(t.fill, ngon(8, 0.235, TAU / 16));
  } else if (kind === K.Archer) {
    p.p(t.fill, ngon(6, 0.33)).p(t.dark, ngon(6, 0.265)).p(t.fill, ngon(6, 0.225));
  } else if (kind === K.Pikeman) {
    p.p(t.fill, [0.44, 0, 0, 0.27, -0.3, 0, 0, -0.27]);
    p.p(t.dark, [0.34, 0, 0, 0.205, -0.225, 0, 0, -0.205]).p(t.fill, [0.28, 0, 0, 0.165, -0.18, 0, 0, -0.165]);
  } else {
    p.o(t.fill, 0, 0, 0.25).o(t.dark, 0, 0, 0.205).o(t.fill, 0, 0, 0.175);
  }
}

/** The figure itself, seen from above and facing right. */
function paintFigure(p: Pen, t: Team, kind: number): void {
  switch (kind) {
    case K.Champion:
      // A great sword held out ahead, a kite shield on the other arm, and a helm with a golden plume down its back.
      p.o(t.dark, 0, 0, 0.15, 0.27);
      p.l(t.dark, 0.1, [0.02, -0.22, 0.26, -0.14]).l(t.dark, 0.1, [0.02, 0.22, 0.2, 0.2]);
      p.l(t.ink, 0.1, [0.2, -0.14, 0.74, -0.1]).l(IVORY, 0.05, [0.26, -0.137, 0.7, -0.103]);
      p.l(t.ink, 0.06, [0.25, -0.26, 0.23, -0.02]);
      p.p(t.light, [0.36, 0.2, 0.22, 0.4, -0.02, 0.3, 0.02, 0.1, 0.24, 0.06]).k(t.ink, 0.04);
      p.o(t.light, 0.03, 0, 0.165);
      p.l(GOLD, 0.09, [0.08, 0, -0.22, 0]).l(t.ink, 0.03, [0.13, -0.1, 0.13, 0.1]);
      break;
    case K.Swordsman:
      // A round shield, pale-rimmed, on the left arm, and a short pale blade out ahead on the right.
      p.o(t.dark, 0, 0, 0.115, 0.215);
      p.l(t.dark, 0.08, [0.02, -0.17, 0.2, -0.12]);
      p.l(t.ink, 0.085, [0.16, -0.12, 0.54, -0.1]).l(IVORY, 0.04, [0.22, -0.117, 0.5, -0.102]);
      p.l(t.ink, 0.05, [0.2, -0.2, 0.19, -0.04]);
      p.o(IVORY, 0.14, 0.19, 0.16).k(t.ink, 0.035).o(t.fill, 0.14, 0.19, 0.105).o(t.light, 0.14, 0.19, 0.04);
      p.o(t.light, 0.02, 0, 0.125).l(t.ink, 0.03, [0.07, -0.09, 0.07, 0.09]);
      break;
    case K.Archer:
      // A bow drawn across the front of him, as wide as his base, and a hood.
      p.o(t.dark, -0.02, 0, 0.105, 0.2);
      p.l(t.dark, 0.075, [0, 0.16, 0.3, 0.02]).l(t.dark, 0.075, [0, -0.16, 0.1, -0.05]);
      p.r(WOOD_DARK, 0.065, 0.02, 0, 0.36, -1.05, 1.05).r(WOOD, 0.03, 0.02, 0, 0.36, -1.05, 1.05);
      p.l(IVORY, 0.018, [0.2, -0.312, 0.2, 0.312]);
      p.l(t.ink, 0.03, [0.06, 0, 0.5, 0]).p(IVORY, [0.5, -0.04, 0.6, 0, 0.5, 0.04]).k(t.ink, 0.02);
      p.p(t.light, [0.1, 0, -0.02, 0.125, -0.2, 0, -0.02, -0.125]);
      break;
    case K.Pikeman:
      // A pike three times his own length, held low in both hands: the long thin one.
      p.o(t.dark, -0.04, 0, 0.11, 0.21);
      p.l(t.dark, 0.08, [-0.02, 0.17, 0.2, 0.06]).l(t.dark, 0.08, [-0.02, -0.17, 0.02, 0.04]);
      p.l(t.ink, 0.06, [-0.34, 0.07, 0.86, 0.04]).l(WOOD, 0.025, [-0.3, 0.069, 0.7, 0.044]);
      p.p(IVORY, [0.7, 0, 0.96, 0.04, 0.7, 0.085]).k(t.ink, 0.025);
      p.o(t.light, -0.02, -0.02, 0.125).o(t.fill, -0.02, -0.02, 0.06);
      break;
    default:
      // A Peasant: bare arms out in front, a pitchfork and a wide straw hat.
      p.o(t.dark, -0.01, 0, 0.1, 0.18);
      p.l(t.dark, 0.07, [0, 0.15, 0.16, 0.1]).l(t.dark, 0.07, [0, -0.15, 0.16, -0.1]);
      p.o(STRAW, 0.01, 0, 0.17).k(WOOD_DARK, 0.025).o('#f3dc8c', 0.01, 0, 0.085);
      break;
  }
}

const baseHalf = (kind: number): number => (kind === K.Champion ? 0.52 : 0.5);
const bodyHalf = (kind: number): number => (kind === K.Pikeman ? 1.0 : kind === K.Champion ? 0.8 : 0.66);

function drawFoot(st: Stage, e: Entity, px: number, py: number, an: Anim, t: Team, size: number): void {
  const { z, toys, now } = st;
  const base = toys.get(`k${e.kind}b${e.owner}`, z, baseHalf(e.kind), (p) => paintBase(p, t, e.kind), t.ink);
  const body = toys.get(`k${e.kind}f${e.owner}`, z, bodyHalf(e.kind), (p) => paintFigure(p, t, e.kind), t.ink);
  const face = an.aim, cos = Math.cos(face), sin = Math.sin(face);
  shadow(st, base, px, py, face, size, 0.06);
  stamp(st, base, px, py, face, size);
  const since = now - (st.fired.get(e.id) ?? -1e9);
  // A blade or a pike goes forward with the blow; a bow kicks back a little as it looses.
  const back = e.kind === K.Archer ? kick(since, 180) * 0.04 : e.kind === K.Peasant ? 0 : kick(since, 240) * (e.kind === K.Pikeman ? -0.26 : -0.18);
  const stride = Math.sin(an.step * 13) * an.go;
  if (an.go > 0.05 && z >= 15) {
    const p = brush(st, px, py, face);
    p.o(t.ink, 0.02 + stride * 0.11, 0.085, 0.075 * size, 0.05 * size).o(t.ink, 0.02 - stride * 0.11, -0.085, 0.075 * size, 0.05 * size);
  }
  const fwd = (stride * 0.025 - back) * z, breathe = 1 + Math.sin(now / 620 + e.id * 1.3) * 0.02 * (1 - an.go);
  stamp(st, body, px + cos * fwd, py + sin * fwd, face + stride * 0.1, size * breathe);
  if (e.kind === K.Peasant) {
    const p = brush(st, px + cos * fwd, py + sin * fwd, face);
    if (e.carry > 0 && e.cargo === 1) {
      p.o(STEEL, 0.27, 0, 0.13).o('#e98f1f', 0.27, 0, 0.09).o('#ffd27a', 0.29, -0.02, 0.035);
    } else if (e.carry > 0) {
      p.b(PENCIL, 0.28, 0, 0.26, 0.26, 0.03).b(BLOCK_COLOURS[e.id % 4]!, 0.28, 0, 0.2, 0.2, 0.02);
    } else if (e.ws === W.Build) {
      // A mallet coming down, twice a second.
      const swing = Math.abs(Math.sin(now / 160 + e.id)) * 0.7;
      p.l(WOOD_DARK, 0.05, [0.12, 0.08, 0.12 + Math.cos(swing) * 0.24, 0.08 - Math.sin(swing) * 0.24]);
      p.b(WOOD, 0.12 + Math.cos(swing) * 0.26, 0.08 - Math.sin(swing) * 0.26, 0.13, 0.09, 0.02).k(PENCIL, 0.02);
    } else {
      // The pitchfork, when its hands are free.
      p.l(WOOD_DARK, 0.035, [0.1, 0, 0.36, 0]).l(PENCIL, 0.03, [0.36, -0.07, 0.36, 0.07]).l(PENCIL, 0.03, [0.36, -0.07, 0.46, -0.07]).l(PENCIL, 0.03, [0.36, 0.07, 0.46, 0.07]).l(PENCIL, 0.03, [0.36, 0, 0.46, 0]);
    }
  }
  home(st);
}

// ------------------------------------------------------------------ the Knight, on his horse

/** Horse and rider from above, facing right: a long barrel of a body under a trapper in the side's colour. */
function paintRider(p: Pen, t: Team): void {
  // Tail, then the horse: rump, barrel, neck and head.
  p.l(t.ink, 0.1, [-0.4, 0, -0.62, 0.05]).l(t.dark, 0.05, [-0.4, 0, -0.6, 0.05]);
  p.s(t.fill, [0.3, 0.2, -0.36, 0.24, -0.5, 0, -0.36, -0.24, 0.3, -0.2, 0.4, 0]).k(t.ink, 0.045);
  // The trapper: a pale cloth over its back with a dark band.
  p.b(t.light, -0.14, 0, 0.44, 0.4, 0.1).k(t.ink, 0.035).b(t.dark, -0.3, 0, 0.09, 0.4, 0.03);
  p.s(t.fill, [0.36, 0.1, 0.62, 0.09, 0.72, 0, 0.62, -0.09, 0.36, -0.1]).k(t.ink, 0.04);
  p.p(t.ink, [0.4, 0.085, 0.47, 0.15, 0.5, 0.08]).p(t.ink, [0.4, -0.085, 0.47, -0.15, 0.5, -0.08]);
  p.l(t.dark, 0.05, [0.3, 0, 0.56, 0]);
  // The rider: shoulders, a shield on the left, a helm with a crest.
  p.o(t.dark, -0.06, 0, 0.13, 0.2).k(t.ink, 0.03);
  p.p(IVORY, [0.12, 0.14, -0.04, 0.32, -0.2, 0.2, -0.06, 0.1]).k(t.ink, 0.035);
  p.o(t.light, -0.04, 0, 0.115).l(RED, 0.05, [0.04, 0, -0.16, 0]);
}

/** The lance, about the hand that holds it: couched under the right arm, a pennon near the tip. */
function paintLance(p: Pen, t: Team): void {
  p.l(t.ink, 0.07, [-0.2, 0, 0.92, 0]).l(WOOD, 0.03, [-0.16, 0, 0.74, 0]);
  p.p(IVORY, [0.74, -0.045, 1.0, 0, 0.74, 0.045]).k(t.ink, 0.025);
  p.p(t.flag, [0.66, -0.035, 0.44, -0.15, 0.5, -0.035]).k(t.ink, 0.025);
}

function drawRider(st: Stage, e: Entity, px: number, py: number, an: Anim, t: Team, size: number): void {
  const { z, toys, now } = st;
  const body = toys.get(`k64${e.owner}`, z, 0.8, (p) => paintRider(p, t), t.ink);
  const lance = toys.get(`k64l${e.owner}`, z, 1.04, (p) => paintLance(p, t), t.ink);
  const head = an.head, hc = Math.cos(head), hs = Math.sin(head);
  const since = now - (st.fired.get(e.id) ?? -1e9);
  const gallop = Math.sin(an.step * 15) * an.go;
  if (an.go > 0.05 && z >= 13) {
    // Hooves, a pair ahead and a pair behind, swapping with the stride.
    const p = brush(st, px, py, head);
    for (const [fx, side, ph] of [[0.26, 1, 1], [0.26, -1, -1], [-0.3, 1, -1], [-0.3, -1, 1]] as const) {
      p.o(t.ink, (fx + gallop * ph * 0.1) * size, side * 0.22 * size, 0.07 * size, 0.05 * size);
    }
  }
  const bob = gallop * 0.02 * z;
  shadow(st, body, px, py, head, size, 0.07, 0.26);
  stamp(st, body, px + hc * bob, py + hs * bob, head, size);
  // The lance drives forward with the blow, and points where he is aiming.
  const thrust = kick(since, 260) * 0.3 * z, a = an.aim;
  stamp(st, lance, px + hc * bob + Math.cos(a) * thrust + Math.sin(head) * 0.17 * z * size, py + hs * bob + Math.sin(a) * thrust - Math.cos(head) * 0.17 * z * size, a, size);
  home(st);
}

// ------------------------------------------------------------------ the Catapult

/** The frame and its four wheels, facing right. */
function paintCart(p: Pen, t: Team): void {
  for (const [wx, wy] of [[0.26, 0.31], [0.26, -0.31], [-0.28, 0.31], [-0.28, -0.31]] as const) p.b(t.ink, wx, wy, 0.26, 0.1, 0.04).b(WOOD_DARK, wx, wy, 0.16, 0.05, 0.02);
  p.b(WOOD, 0, 0, 0.86, 0.5, 0.05).k(t.ink, 0.045);
  p.b(t.fill, -0.33, 0, 0.14, 0.5, 0.03).k(t.ink, 0.035).b(t.fill, 0.33, 0, 0.14, 0.5, 0.03).k(t.ink, 0.035);
  p.l(WOOD_DARK, 0.03, [-0.24, -0.12, 0.24, -0.12]).l(WOOD_DARK, 0.03, [-0.24, 0.12, 0.24, 0.12]);
  // The crossbar the arm strikes.
  p.b(t.dark, 0.14, 0, 0.1, 0.62, 0.03).k(t.ink, 0.035);
}

/** The throwing arm, about its axle: a beam with a cup at the end, and a stone in it when it is ready. */
function paintArm(p: Pen, t: Team, loaded: boolean): void {
  p.l(t.ink, 0.11, [0, 0, -0.56, 0]).l(WOOD, 0.06, [0, 0, -0.54, 0]);
  p.o(t.ink, -0.6, 0, 0.14).o(WOOD_DARK, -0.6, 0, 0.1);
  if (loaded) p.o(STONE, -0.6, 0, 0.085).k(t.ink, 0.02);
  p.o(t.ink, 0, 0, 0.07).o(t.light, 0, 0, 0.04);
}

function drawCatapult(st: Stage, e: Entity, px: number, py: number, an: Anim, t: Team, size: number): void {
  const { z, toys, now } = st;
  const cart = toys.get(`k65${e.owner}`, z, 0.62, (p) => paintCart(p, t), t.ink);
  const since = now - (st.fired.get(e.id) ?? -1e9);
  const ready = e.still >= def(K.Catapult).setup && since > 900;
  const arm = toys.get(`k65a${e.owner}${ready ? 'r' : ''}`, z, 0.78, (p) => paintArm(p, t, ready), t.ink);
  const head = an.head, hc = Math.cos(head), hs = Math.sin(head);
  shadow(st, cart, px, py, head, size, 0.07, 0.26);
  stamp(st, cart, px, py, head, size);
  // Thrown, the arm flies forward over the top and creeps back as it is wound down again.
  const swing = since < 160 ? (since / 160) * Math.PI : since < 900 ? Math.PI * (1 - (since - 160) / 740) : 0;
  const len = Math.cos(swing);
  const ax = px + hc * 0.12 * z * size, ay = py + hs * 0.12 * z * size;
  // Seen from above, an arm swinging over the top shortens to nothing and comes out the other side.
  const d = toys.dpr, c = Math.cos(head) * d, n = Math.sin(head) * d;
  st.x.setTransform(c * len, n * len, -n, c, ax * d, ay * d);
  toys.put(st.x, arm, z, size);
  home(st);
}

// ------------------------------------------------------------------ the Dragon

/** The Dragon's body from above, facing right: a long neck, a horned head and a tail with a spade on the end. */
function paintDragon(p: Pen, t: Team): void {
  p.l(t.ink, 0.17, [-0.2, 0, -0.56, 0.06, -0.86, -0.02]).l(t.fill, 0.1, [-0.2, 0, -0.56, 0.06, -0.86, -0.02]);
  p.p(t.dark, [-0.82, -0.11, -1.0, -0.02, -0.82, 0.08]).k(t.ink, 0.035);
  p.s(t.fill, [0.2, 0.17, -0.2, 0.2, -0.36, 0, -0.2, -0.2, 0.2, -0.17, 0.34, 0]).k(t.ink, 0.045);
  // A ridge of plates down the back.
  for (const sx of [-0.2, -0.06, 0.08]) p.p(t.dark, [sx - 0.06, 0, sx, -0.05, sx + 0.06, 0, sx, 0.05]);
  p.l(t.ink, 0.15, [0.26, 0, 0.56, 0]).l(t.fill, 0.09, [0.26, 0, 0.56, 0]);
  p.s(t.fill, [0.54, 0.12, 0.72, 0.1, 0.86, 0, 0.72, -0.1, 0.54, -0.12]).k(t.ink, 0.04);
  p.p(IVORY, [0.56, 0.1, 0.44, 0.2, 0.62, 0.11]).k(t.ink, 0.02).p(IVORY, [0.56, -0.1, 0.44, -0.2, 0.62, -0.11]).k(t.ink, 0.02);
  p.o('#ffe14a', 0.7, 0.05, 0.022).o('#ffe14a', 0.7, -0.05, 0.022);
}

/** A Dragon on the wing: its shadow far below it, great webbed wings beating slowly. */
function drawDragon(st: Stage, e: Entity, px: number, py: number, an: Anim, t: Team, size: number): void {
  const { x, z, toys, now } = st;
  const body = toys.get(`k66${e.owner}`, z, 1.04, (p) => paintDragon(p, t), t.ink);
  const since = now - (st.fired.get(e.id) ?? -1e9);
  const beat = Math.sin(now / 190 + e.id * 2.1), flap = 0.78 + 0.22 * beat;
  const a = an.aim, up = z * (0.34 + beat * 0.04);
  const wings = (cx: number, cy: number, fill: string, ink: string | null) => {
    brush(st, cx, cy, a);
    for (const s of [-1, 1]) {
      // Three fingers of bone with skin scalloped between them.
      const tip = (fx: number, fy: number): [number, number] => [fx * size, s * fy * flap * size];
      const pts = [tip(0.2, 0.12), tip(0.34, 0.62), tip(0.06, 0.98), tip(-0.02, 0.66), tip(-0.26, 0.86), tip(-0.22, 0.5), tip(-0.46, 0.56), tip(-0.3, 0.12)];
      x.beginPath();
      x.moveTo(pts[0]![0], pts[0]![1]);
      for (const q of pts.slice(1)) x.lineTo(q[0], q[1]);
      x.closePath();
      if (ink) {
        x.strokeStyle = ink;
        x.lineWidth = 0.08;
        x.lineJoin = 'round';
        x.stroke();
      }
      x.fillStyle = fill;
      x.fill();
      if (ink) {
        x.strokeStyle = t.dark;
        x.lineWidth = 0.04;
        x.beginPath();
        for (const k of [2, 4, 6]) {
          x.moveTo(pts[0]![0] - 0.06 * size, pts[0]![1]);
          x.lineTo(pts[k]![0], pts[k]![1]);
        }
        x.stroke();
      }
    }
  };
  x.globalAlpha = 0.2;
  wings(px + z * 0.3, py + z * 0.5, '#000', null);
  x.globalAlpha = 1;
  shadow(st, body, px + z * 0.3, py + z * 0.5, a, size * 0.95, 0, 0.2);
  wings(px, py - up, t.light, t.ink);
  stamp(st, body, px, py - up, a, size);
  if (since < 420) {
    // Fire from its mouth: a tongue of flame that swells and gutters out.
    const k = since / 420, p = brush(st, px + Math.cos(a) * 0.84 * z * size, py - up + Math.sin(a) * 0.84 * z * size, a);
    x.globalAlpha = 0.85 * (1 - k);
    p.s('#ff6a1a', [0, 0.05, 0.5 + k * 0.5, 0.2 + k * 0.1, 0.9 + k * 0.5, 0, 0.5 + k * 0.5, -0.2 - k * 0.1, 0, -0.05]);
    p.s('#ffd75a', [0, 0.03, 0.34 + k * 0.4, 0.1, 0.6 + k * 0.4, 0, 0.34 + k * 0.4, -0.1, 0, -0.03]);
    x.globalAlpha = 1;
  }
  home(st);
}

/** Any Castle Knights unit. */
export function drawKnightUnit(st: Stage, e: Entity, px: number, py: number, an: Anim, t: Team, size: number): void {
  if (e.kind === K.Dragon) drawDragon(st, e, px, py, an, t, size);
  else if (e.kind === K.Knight) drawRider(st, e, px, py, an, t, size);
  else if (e.kind === K.Catapult) drawCatapult(st, e, px, py, an, t, size);
  else drawFoot(st, e, px, py, an, t, size);
}

/** A unit lying where it fell: `k` runs 0 to 1 as it tips over and fades into the paper. */
export function drawKnightFallen(st: Stage, kind: number, owner: number, px: number, py: number, face: number, t: Team, k: number): void {
  const { x, z, toys } = st;
  x.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
  const tip = Math.min(1, k * 5), d = toys.dpr;
  if (kind === K.Knight || kind === K.Catapult || kind === K.Dragon) {
    // The big pieces roll onto their side and lie there.
    const s = kind === K.Knight ? toys.get(`k64${owner}`, z, 0.8, (p) => paintRider(p, t), t.ink)
      : kind === K.Catapult ? toys.get(`k65${owner}`, z, 0.62, (p) => paintCart(p, t), t.ink)
        : toys.get(`k66${owner}`, z, 1.04, (p) => paintDragon(p, t), t.ink);
    const a = face + 0.5 * tip, c = Math.cos(a) * d, n = Math.sin(a) * d, squash = 1 - 0.45 * tip;
    x.setTransform(c, n, -n * squash, c * squash, px * d, py * d);
    toys.put(x, s, z);
  } else {
    const base = toys.get(`k${kind}b${owner}`, z, baseHalf(kind), (p) => paintBase(p, t, kind), t.ink);
    const body = toys.get(`k${kind}f${owner}`, z, bodyHalf(kind), (p) => paintFigure(p, t, kind), t.ink);
    const a = face + 0.9 * tip, c = Math.cos(a) * d, n = Math.sin(a) * d, squash = 1 - 0.62 * tip;
    x.setTransform(c * squash, n * squash, -n, c, (px - Math.cos(face) * 0.14 * tip * z) * d, (py - Math.sin(face) * 0.14 * tip * z) * d);
    toys.put(x, base, z);
    x.setTransform(c, n, -n * (1 - 0.3 * tip), c * (1 - 0.3 * tip), (px + Math.cos(face) * 0.1 * tip * z) * d, (py + Math.sin(face) * 0.1 * tip * z) * d);
    toys.put(x, body, z);
  }
  x.globalAlpha = 1;
  home(st);
}

// ------------------------------------------------------------------ buildings

/** Battlements along a straight wall: pale teeth with gaps between. */
function crenels(p: Pen, t: Team, x0: number, y0: number, x1: number, y1: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    p.b(t.light, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, x0 === x1 ? 0.16 : 0.2, x0 === x1 ? 0.2 : 0.16, 0.03);
  }
}

/** A round tower from above: a ring of battlements about a dark roof. */
function tower(p: Pen, t: Team, cx: number, cy: number, r: number): void {
  p.o(t.light, cx, cy, r).k(t.ink, 0.06);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + TAU / 16;
    p.b(t.fill, cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86, r * 0.3, r * 0.3, 0.03, a);
  }
  p.o(t.dark, cx, cy, r * 0.56).k(t.ink, 0.04);
}

/** A playset piece from above, standing on a plate of its side's plastic. */
function paintBuilding(p: Pen, t: Team, kind: number): void {
  switch (kind) {
    case K.Castle: {
      // A curtain wall with a round tower at each corner, a gatehouse in front and a square keep inside.
      p.b(t.dark, 0, 0, 3.84, 3.84, 0.34);
      p.b(t.fill, 0, 0, 3.2, 3.2, 0.1).k(t.ink, 0.06);
      p.b(STONE, 0, 0, 2.5, 2.5, 0.06).k(t.ink, 0.05);
      crenels(p, t, -1.1, -1.43, 1.1, -1.43, 6);
      crenels(p, t, -1.43, -1.1, -1.43, 1.1, 6);
      crenels(p, t, 1.43, -1.1, 1.43, 1.1, 6);
      crenels(p, t, -1.1, 1.43, -0.5, 1.43, 2);
      crenels(p, t, 0.5, 1.43, 1.1, 1.43, 2);
      // The gatehouse and its drawbridge.
      p.b(t.fill, 0, 1.46, 0.92, 0.66, 0.06).k(t.ink, 0.05).b(t.ink, 0, 1.56, 0.5, 0.46, 0.2).b(WOOD, 0, 1.72, 0.44, 0.3, 0.03).k(t.ink, 0.03);
      p.l(WOOD_DARK, 0.025, [-0.1, 1.6, -0.1, 1.86]).l(WOOD_DARK, 0.025, [0.1, 1.6, 0.1, 1.86]);
      for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) tower(p, t, cx * 1.46, cy * 1.46, 0.5);
      // The keep: a square tower with a pitched roof and battlements of its own.
      p.b(t.fill, 0, -0.2, 1.5, 1.5, 0.08).k(t.ink, 0.06);
      crenels(p, t, -0.56, -0.86, 0.56, -0.86, 4);
      crenels(p, t, -0.56, 0.46, 0.56, 0.46, 4);
      p.b(t.dark, 0, -0.2, 1.0, 1.0, 0.05).k(t.ink, 0.045);
      p.p(t.light, [-0.5, -0.7, 0.5, -0.7, 0, -0.2]).p(t.fill, [-0.5, 0.3, 0.5, 0.3, 0, -0.2]);
      p.l(t.ink, 0.035, [-0.5, -0.7, 0.5, 0.3]).l(t.ink, 0.035, [0.5, -0.7, -0.5, 0.3]);
      break;
    }
    case K.Mill: {
      // A round windmill on a stone footing: its sails are drawn turning, over the top.
      p.b(t.dark, 0, 0, 1.86, 1.86, 0.26);
      p.o(STONE, 0, 0, 0.74).k(t.ink, 0.05);
      p.o(t.fill, 0, 0, 0.56).k(t.ink, 0.05);
      p.o(t.light, -0.06, -0.08, 0.36);
      p.b(WOOD, 0, 0.66, 0.3, 0.22, 0.04).k(t.ink, 0.035);
      break;
    }
    case K.Garrison: {
      // A walled yard with a striped tent, a rack of spears and a straw target.
      p.b(t.dark, 0, 0, 2.86, 2.86, 0.28);
      p.b(STONE, 0, 0, 2.5, 2.5, 0.08).k(t.ink, 0.06);
      p.b('#d6c7a0', 0, 0, 2.1, 2.1, 0.05).k(t.ink, 0.04);
      crenels(p, t, -1.0, -1.14, 1.0, -1.14, 6);
      crenels(p, t, -1.14, -0.9, -1.14, 0.9, 5);
      crenels(p, t, 1.14, -0.9, 1.14, 0.9, 5);
      // The tent: eight gores, alternately the side's colour and pale.
      for (let i = 0; i < 8; i++) {
        const a0 = (i / 8) * TAU, a1 = ((i + 1) / 8) * TAU;
        p.p(i % 2 ? t.light : t.fill, [-0.3, -0.26, -0.3 + Math.cos(a0) * 0.62, -0.26 + Math.sin(a0) * 0.62, -0.3 + Math.cos(a1) * 0.62, -0.26 + Math.sin(a1) * 0.62]);
      }
      p.r(t.ink, 0.045, -0.3, -0.26, 0.62).o(t.dark, -0.3, -0.26, 0.09).k(t.ink, 0.03);
      // Spears in a rack, and a round target.
      p.b(WOOD, 0.62, -0.5, 0.5, 0.12, 0.03).k(t.ink, 0.03);
      for (const sx of [0.46, 0.62, 0.78]) p.l(PENCIL, 0.03, [sx, -0.82, sx, -0.2]).p(IVORY, [sx - 0.04, -0.82, sx, -0.94, sx + 0.04, -0.82]);
      p.o(STRAW, 0.6, 0.5, 0.26).k(t.ink, 0.035).o(RED, 0.6, 0.5, 0.15).o(IVORY, 0.6, 0.5, 0.06);
      p.b(t.ink, 0, 1.14, 0.56, 0.3, 0.05).b(WOOD, 0, 1.16, 0.42, 0.2, 0.03);
      break;
    }
    case K.Stable: {
      // A long thatched roof, a fenced paddock beside it and a horseshoe over the door.
      p.b(t.dark, 0, 0, 2.86, 2.86, 0.28);
      p.b('#cdbb8c', 0, 0, 2.5, 2.5, 0.1).k(t.ink, 0.05);
      p.b(THATCH, 0, -0.5, 2.36, 1.3, 0.1).k(t.ink, 0.06);
      p.l(WOOD_DARK, 0.05, [-1.16, -0.5, 1.16, -0.5]);
      for (let i = -5; i <= 5; i++) p.l('#b8923f', 0.025, [i * 0.21, -1.08, i * 0.21 - 0.05, -0.56]).l('#b8923f', 0.025, [i * 0.21, 0.08, i * 0.21 - 0.05, -0.44]);
      p.b(t.fill, -1.02, -0.5, 0.26, 1.3, 0.06).k(t.ink, 0.04).b(t.fill, 1.02, -0.5, 0.26, 1.3, 0.06).k(t.ink, 0.04);
      // The paddock rails.
      p.l(WOOD_DARK, 0.06, [-1.1, 0.36, -1.1, 1.1, 1.1, 1.1, 1.1, 0.36]).l(WOOD, 0.025, [-1.1, 0.36, -1.1, 1.1, 1.1, 1.1, 1.1, 0.36]);
      for (const fx of [-1.1, -0.55, 0, 0.55, 1.1]) p.o(WOOD_DARK, fx, 1.1, 0.06);
      // A horseshoe, big enough to read from across the table.
      p.l(t.ink, 0.17, [-0.28, 0.4, -0.28, 0.58]).l(t.ink, 0.17, [0.28, 0.4, 0.28, 0.58]).r(t.ink, 0.17, 0, 0.58, 0.28, 0, Math.PI);
      p.l(IVORY, 0.09, [-0.28, 0.4, -0.28, 0.58]).l(IVORY, 0.09, [0.28, 0.4, 0.28, 0.58]).r(IVORY, 0.09, 0, 0.58, 0.28, 0, Math.PI);
      for (const a of [0.5, 1.2, 1.94, 2.64]) p.o(t.ink, Math.cos(a) * 0.28, 0.58 + Math.sin(a) * 0.28, 0.022);
      break;
    }
    case K.Workshop: {
      // A timber yard: planks stacked, a great wooden wheel and a half-built throwing arm on trestles.
      p.b(t.dark, 0, 0, 2.86, 2.86, 0.28);
      p.b('#c9b68a', 0, 0, 2.5, 2.5, 0.1).k(t.ink, 0.05);
      p.b(t.fill, 0, -0.74, 2.3, 0.86, 0.08).k(t.ink, 0.06).b(t.light, 0, -0.9, 2.2, 0.42, 0.05);
      p.l(t.ink, 0.04, [-1.12, -0.7, 1.12, -0.7]);
      for (const py of [0.02, 0.2, 0.38]) p.b(WOOD, -0.6, py, 0.94, 0.15, 0.02).k(t.ink, 0.03);
      p.r(t.ink, 0.15, 0.62, 0.3, 0.36).r(WOOD, 0.08, 0.62, 0.3, 0.36);
      for (let i = 0; i < 4; i++) p.l(WOOD_DARK, 0.045, [0.62 - Math.cos((i / 4) * Math.PI) * 0.34, 0.3 - Math.sin((i / 4) * Math.PI) * 0.34, 0.62 + Math.cos((i / 4) * Math.PI) * 0.34, 0.3 + Math.sin((i / 4) * Math.PI) * 0.34]);
      p.o(t.ink, 0.62, 0.3, 0.07);
      p.l(t.ink, 0.1, [-1.0, 0.92, 0.5, 0.92]).l(WOOD, 0.05, [-1.0, 0.92, 0.5, 0.92]).o(t.ink, -1.0, 0.92, 0.13).o(WOOD_DARK, -1.0, 0.92, 0.09);
      break;
    }
    case K.Smithy: {
      // A slate roof with a wide chimney, and an anvil standing out in front.
      p.b(t.dark, 0, 0, 2.86, 2.86, 0.28);
      p.b('#c9b68a', 0, 0, 2.5, 2.5, 0.1).k(t.ink, 0.05);
      p.b(t.fill, 0, -0.36, 2.2, 1.56, 0.1).k(t.ink, 0.06);
      p.p(t.light, [-1.1, -1.14, 1.1, -1.14, 0.6, -0.36, -0.6, -0.36]).p(t.dark, [-1.1, 0.42, 1.1, 0.42, 0.6, -0.36, -0.6, -0.36]);
      p.l(t.ink, 0.04, [-0.6, -0.36, 0.6, -0.36]).l(t.ink, 0.035, [-1.08, -1.12, -0.6, -0.36, -1.08, 0.4]).l(t.ink, 0.035, [1.08, -1.12, 0.6, -0.36, 1.08, 0.4]);
      p.b(STONE, 0.7, -0.8, 0.5, 0.5, 0.05).k(t.ink, 0.045).b(t.ink, 0.7, -0.8, 0.26, 0.26, 0.03);
      // The anvil, side on, as a sign.
      p.p(t.ink, [-0.56, 0.62, 0.4, 0.62, 0.62, 0.74, 0.14, 0.82, 0.14, 0.98, 0.36, 1.12, -0.5, 1.12, -0.28, 0.98, -0.28, 0.82, -0.56, 0.8]);
      p.p(STONE, [-0.48, 0.67, 0.36, 0.67, 0.46, 0.73, 0.08, 0.78, -0.48, 0.76]);
      break;
    }
    case K.Lair: {
      // A crag of dark rock with a cave mouth, bones about the door and a heap of gold inside.
      p.b(t.dark, 0, 0, 2.86, 2.86, 0.28);
      p.s('#6b6258', [1.2, 0.1, 0.9, 1.06, -0.2, 1.24, -1.14, 0.84, -1.24, -0.3, -0.7, -1.16, 0.4, -1.2, 1.1, -0.7]).k(t.ink, 0.06);
      p.s('#8a8073', [0.8, -0.1, 0.5, 0.56, -0.3, 0.7, -0.84, 0.3, -0.8, -0.44, -0.3, -0.84, 0.44, -0.8]);
      p.s(t.fill, [0.5, -0.5, 0.86, -0.2, 0.6, 0.1, 0.3, -0.16]).k(t.ink, 0.035);
      p.s(t.fill, [-0.84, -0.36, -0.5, -0.66, -0.36, -0.3, -0.66, -0.1]).k(t.ink, 0.035);
      // The mouth, facing the front, with a glow in it.
      p.s(t.ink, [0.56, 1.1, 0.5, 0.36, 0, 0.1, -0.5, 0.36, -0.56, 1.1]);
      p.s('#3a1c10', [0.4, 1.08, 0.36, 0.5, 0, 0.3, -0.36, 0.5, -0.4, 1.08]);
      for (const [gx, gy] of [[-0.14, 0.84], [0.04, 0.9], [0.16, 0.8], [-0.02, 0.74]] as const) p.o(GOLD, gx, gy, 0.09).k('#a8811a', 0.02);
      p.l(IVORY, 0.05, [-0.96, 1.0, -0.7, 1.12]).o(IVORY, -0.96, 1.0, 0.045).o(IVORY, -0.7, 1.12, 0.045);
      p.l(IVORY, 0.05, [0.74, 1.14, 1.0, 1.02]).o(IVORY, 0.74, 1.14, 0.045).o(IVORY, 1.0, 1.02, 0.045);
      break;
    }
    case K.Bastion: {
      // A squat round tower: the bow on top of it turns, and is drawn over this.
      p.o(t.dark, 0, 0, 0.96);
      p.o(STONE, 0, 0, 0.8).k(t.ink, 0.06);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        p.b(t.light, Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.24, 0.2, 0.03, a);
      }
      p.o(t.fill, 0, 0, 0.5).k(t.ink, 0.05).o(t.dark, 0, 0, 0.3).k(t.ink, 0.04);
      break;
    }
  }
}

/** The great crossbow on a Bastion, about the pin it turns on. */
function paintBow(p: Pen, t: Team): void {
  p.l(t.ink, 0.13, [-0.3, 0, 0.6, 0]).l(WOOD, 0.07, [-0.28, 0, 0.56, 0]);
  p.r(t.ink, 0.12, -0.12, 0, 0.62, -0.72, 0.72).r(t.light, 0.06, -0.12, 0, 0.62, -0.72, 0.72);
  p.l(IVORY, 0.025, [0.35, -0.41, 0.0, 0, 0.35, 0.41]);
  p.p(IVORY, [0.56, -0.06, 0.8, 0, 0.56, 0.06]).k(t.ink, 0.03);
  p.o(t.ink, 0, 0, 0.1).o(t.fill, 0, 0, 0.06);
}

/** Four sails on a windmill, about the hub. */
function sails(st: Stage, px: number, py: number, t: Team, turn: number): void {
  const p = brush(st, px, py, turn);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU, c = Math.cos(a), s = Math.sin(a);
    const at = (f: number, l: number): [number, number] => [c * f - s * l, s * f + c * l];
    const [ax, ay] = at(0.1, 0), [bx, by] = at(0.92, 0);
    p.l(PENCIL, 0.05, [ax, ay, bx, by]);
    p.p(IVORY, [...at(0.3, 0.03), ...at(0.9, 0.03), ...at(0.9, 0.26), ...at(0.3, 0.2)]).k(t.ink, 0.035);
    p.l(t.dark, 0.02, [...at(0.5, 0.03), ...at(0.5, 0.22)]).l(t.dark, 0.02, [...at(0.7, 0.03), ...at(0.7, 0.24)]);
  }
  p.o(t.ink, 0, 0, 0.11).o(t.flag, 0, 0, 0.065);
}

/** A Castle Knights building, finished. The renderer draws scaffolding, damage and health over it. */
export function drawKnightBuilding(st: Stage, b: BuildingLook, px: number, py: number, t: Team): void {
  const { x, z, toys, now } = st;
  const size = def(b.kind).size;
  const s = toys.get(`k${b.kind}s${b.owner}`, z, size / 2 + 0.06, (p) => paintBuilding(p, t, b.kind), t.ink, 'top');
  shadow(st, s, px, py, 0, 1, 0.1, 0.26);
  stamp(st, s, px, py);
  const bow = () => toys.get(`k77g${b.owner}`, z, 0.9, (p) => paintBow(p, t), t.ink);
  if (b.plain) {
    if (b.kind === K.Bastion) stamp(st, bow(), px, py, b.aim);
    if (b.kind === K.Mill) sails(st, px, py, t, 0.4);
    home(st);
    return;
  }
  switch (b.kind) {
    case K.Castle: {
      // A banner over the keep and one on a corner tower; an arrow leaves the wall when it shoots.
      pennant(st, px, py - 0.2 * z, t, 1.6, b.seed);
      pennant(st, px + 1.46 * z, py - 1.46 * z, t, 0.8, b.seed + 2);
      if (b.busy) {
        const p = brush(st, px, py);
        x.globalAlpha = 0.45 + 0.35 * Math.sin(now / 180);
        p.b('#ffd45e', 0, 1.6, 0.36, 0.32, 0.12);
        x.globalAlpha = 1;
      }
      break;
    }
    case K.Mill:
      // The sails turn, faster while Peasants are bringing Batteries in.
      sails(st, px, py, t, now / 1400 + b.seed);
      break;
    case K.Garrison:
      pennant(st, px - 0.3 * z, py - 0.26 * z, t, 1.0, b.seed);
      if (b.busy) {
        const p = brush(st, px, py);
        x.globalAlpha = 0.45 + 0.35 * Math.sin(now / 180);
        p.b('#ffd45e', 0, 1.16, 0.36, 0.18, 0.03);
        x.globalAlpha = 1;
      }
      break;
    case K.Stable:
      if (b.busy) {
        // A horse being walked round the paddock.
        const k = now / 1300 + b.seed, p = brush(st, px + Math.cos(k) * 0.62 * z, py + (0.74 + Math.sin(k) * 0.2) * z, k + Math.PI / 2);
        p.o(t.ink, 0, 0, 0.2, 0.1).o(t.fill, 0, 0, 0.16, 0.07).o(t.fill, 0.2, 0, 0.07, 0.05);
      }
      break;
    case K.Workshop:
      if (b.busy) {
        // Sawdust, and a mallet at work.
        const p = brush(st, px, py), swing = Math.abs(Math.sin(now / 170 + b.seed)) * 0.8;
        p.l(WOOD_DARK, 0.06, [-0.2, 0.66, -0.2 + Math.cos(swing) * 0.3, 0.66 - Math.sin(swing) * 0.3]);
        p.b(WOOD, -0.2 + Math.cos(swing) * 0.34, 0.66 - Math.sin(swing) * 0.34, 0.2, 0.13, 0.03).k(PENCIL, 0.025);
      }
      break;
    case K.Smithy: {
      smoke(st, px + 0.7 * z, py - 0.8 * z, b.busy ? 1.2 : 0.7, b.seed, b.busy ? '#4a463f' : '#8d877a');
      if (b.busy) {
        // The forge is lit: the chimney glows, and sparks jump off the anvil.
        const p = brush(st, px, py);
        x.globalAlpha = 0.5 + 0.4 * Math.sin(now / 150);
        p.b(FIRE, 0.7, -0.8, 0.26, 0.26, 0.03);
        const f = (now / 300 + b.seed) % 1;
        x.globalAlpha = 1 - f;
        p.o('#ffe07a', -0.1 + f * 0.3, 0.6 - f * 0.34, 0.045).o('#ffe07a', -0.2 - f * 0.26, 0.62 - f * 0.26, 0.035);
        x.globalAlpha = 1;
      }
      break;
    }
    case K.Lair: {
      // Something breathing in the dark: the glow in the mouth swells and fades, and smoke drifts out.
      const p = brush(st, px, py);
      x.globalAlpha = (b.busy ? 0.55 : 0.3) + 0.25 * Math.sin(now / (b.busy ? 160 : 420) + b.seed);
      p.s(FIRE, [0.3, 1.04, 0.26, 0.6, 0, 0.44, -0.26, 0.6, -0.3, 1.04]);
      x.globalAlpha = 1;
      smoke(st, px, py + 0.3 * z, b.busy ? 1.0 : 0.5, b.seed, '#5a524a');
      break;
    }
    case K.Bastion: {
      const back = kick(b.since, 220) * 0.08 * z;
      stamp(st, bow(), px - Math.cos(b.aim) * back, py - Math.sin(b.aim) * back, b.aim);
      break;
    }
  }
  home(st);
}

// ------------------------------------------------------------------ zoomed out

/**
 * Markers for the whole-map view: an octagon is a Swordsman, a bow's arc with a dot an Archer, a long bar a
 * Pikeman, a tall lozenge a Knight, a block with an arm a Catapult, a pair of swept wings a Dragon. A dot is a
 * Peasant.
 */
export function drawKnightMarker(st: Stage, e: Entity, px: number, py: number, t: Team, face: number): void {
  const { x, z } = st;
  const r = e.kind === K.Peasant ? Math.max(1.8, z * 0.22) : Math.max(3.2, z * 0.4);
  const c = Math.cos(face), s = Math.sin(face);
  const at = (f: number, l: number): [number, number] => [px + c * f * r - s * l * r, py + s * f * r + c * l * r];
  const shape = (pts: readonly (readonly [number, number])[]) => {
    x.beginPath();
    x.moveTo(pts[0]![0], pts[0]![1]);
    for (const q of pts.slice(1)) x.lineTo(q[0], q[1]);
    x.closePath();
  };
  x.fillStyle = t.fill;
  x.strokeStyle = t.ink;
  x.lineWidth = 1.25;
  x.lineCap = 'round';
  switch (e.kind) {
    case K.Swordsman: {
      const pts: [number, number][] = [];
      for (let i = 0; i < 8; i++) pts.push([px + Math.cos((i + 0.5) * (TAU / 8)) * r, py + Math.sin((i + 0.5) * (TAU / 8)) * r]);
      shape(pts);
      break;
    }
    case K.Archer: {
      // The bow's arc ahead of a small disc.
      x.lineWidth = Math.max(2, r * 0.45);
      x.beginPath();
      x.arc(px, py, r * 1.25, face - 0.95, face + 0.95);
      x.stroke();
      x.lineWidth = 1.25;
      x.beginPath();
      x.arc(px, py, r * 0.7, 0, TAU);
      break;
    }
    case K.Pikeman: {
      x.lineWidth = Math.max(2.2, r * 0.5);
      x.beginPath();
      x.moveTo(...at(-1.1, 0));
      x.lineTo(...at(2.1, 0));
      x.stroke();
      x.lineWidth = 1.25;
      shape([at(1.0, 0), at(0, 0.8), at(-0.8, 0), at(0, -0.8)]);
      break;
    }
    case K.Knight:
      shape([at(1.9, 0), at(0.5, 0.9), at(-1.4, 0.7), at(-1.4, -0.7), at(0.5, -0.9)]);
      x.lineWidth = 1.8;
      break;
    case K.Catapult:
      x.rect(px - r * 1.05, py - r * 1.05, r * 2.1, r * 2.1);
      x.fill();
      x.stroke();
      x.lineWidth = Math.max(2, r * 0.5);
      x.beginPath();
      x.moveTo(...at(0.5, 0));
      x.lineTo(...at(-1.6, 0));
      x.stroke();
      return;
    case K.Dragon: {
      x.fillStyle = 'rgba(0,0,0,0.2)';
      x.beginPath();
      x.arc(px + 4, py + 6, r * 1.2, 0, TAU);
      x.fill();
      x.fillStyle = t.fill;
      shape([at(1.9, 0), at(0.2, 0.5), at(-0.6, 2.3), at(-0.9, 0.5), at(-2.0, 0), at(-0.9, -0.5), at(-0.6, -2.3), at(0.2, -0.5)]);
      x.lineWidth = 2;
      break;
    }
    case K.Champion:
      x.arc(px, py, r * 1.2, 0, TAU);
      break;
    default:
      x.beginPath();
      x.arc(px, py, r, 0, TAU);
  }
  x.fill();
  x.stroke();
}

// ------------------------------------------------------------------ whole pieces, for the panels

/** How far a Castle Knights piece reaches from its middle when it is standing still, in tiles. */
export function knightReach(kind: number): number {
  if (def(kind).building) return def(kind).size / 2 + 0.06;
  return kind === K.Dragon ? 1.02 : kind === K.Knight ? 0.86 : kind === K.Catapult ? 0.72 : kind === K.Pikeman ? 0.74 : kind === K.Champion ? 0.68 : kind === K.Archer ? 0.56 : 0.52;
}

/** A whole Castle Knights piece, standing still and facing right: what the buttons in the panels show. */
export function paintKnightPiece(p: Pen, t: Team, kind: number): void {
  const x = p.x;
  if (def(kind).building) {
    paintBuilding(p, t, kind);
    if (kind === K.Bastion) {
      x.save();
      x.rotate(-0.5);
      paintBow(p, t);
      x.restore();
    } else if (kind === K.Mill) {
      for (let i = 0; i < 4; i++) {
        x.save();
        x.rotate(0.4 + (i / 4) * TAU);
        p.l(PENCIL, 0.05, [0.1, 0, 0.92, 0]).p(IVORY, [0.3, 0.03, 0.9, 0.03, 0.9, 0.26, 0.3, 0.2]).k(t.ink, 0.035);
        x.restore();
      }
      p.o(t.ink, 0, 0, 0.11).o(t.flag, 0, 0, 0.065);
    }
  } else if (kind === K.Dragon) {
    // Wings spread, as it flies.
    for (const s of [-1, 1]) {
      p.p(t.light, [0.2, s * 0.12, 0.34, s * 0.56, 0.06, s * 0.9, -0.02, s * 0.6, -0.26, s * 0.78, -0.22, s * 0.46, -0.46, s * 0.5, -0.3, s * 0.12]).k(t.ink, 0.07);
    }
    paintDragon(p, t);
  } else if (kind === K.Knight) {
    x.save();
    x.translate(-0.1, 0.06);
    paintRider(p, t);
    x.translate(0, -0.17);
    paintLance(p, t);
    x.restore();
  } else if (kind === K.Catapult) {
    paintCart(p, t);
    x.save();
    x.translate(0.12, 0);
    paintArm(p, t, true);
    x.restore();
  } else {
    x.save();
    x.translate(kind === K.Pikeman ? -0.3 : -0.08, 0);
    paintBase(p, t, kind);
    paintFigure(p, t, kind);
    if (kind === K.Peasant) p.b(PENCIL, 0.28, 0, 0.26, 0.26, 0.03).b(BLOCK_COLOURS[0], 0.28, 0, 0.2, 0.2, 0.02);
    x.restore();
  }
}
