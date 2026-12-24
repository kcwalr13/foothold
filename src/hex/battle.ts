// The rules of a battle by turns. A round gives every stack one turn, the fastest first. On its turn a stack goes
// somewhere, strikes, shoots, waits until later in the round, or stands on guard; and once a round a hero of its
// side casts a spell. What is struck strikes back, once a round. There are no dice: `act` on a copy says exactly
// what a command would do, which is what the screen shows before it is given.
import { K, type Kind } from '../kinds';
import { BLINK, HEXR, HEX_SPELLS, calledBy, hexDef, spellPower, type Trick } from './data';
import { BESIDE, HEXES, ROW, X2, asSeen, behind, beside, distance, hexAt, line } from './grid';
import { HG, type Backing, type Band, type Battle, type Blow, type Cmd, type Ev } from './types';

const has = (kind: number, t: Trick): boolean => hexDef(kind).tricks.includes(t);
export const alive = (s: Band): boolean => s.n > 0;
/** All the health a stack has left. */
export const pool = (s: Band): number => (s.n <= 0 ? 0 : (s.n - 1) * hexDef(s.kind).hp + s.hp);
export const bandAt = (b: Battle, h: number): Band | undefined => { for (const s of b.bands) if (s.n > 0 && s.at === h) return s; return undefined; };
export const bandOf = (b: Battle, id: number): Band | undefined => { for (const s of b.bands) if (s.id === id) return s; return undefined; };
/** How far a stack goes now, and so how soon its turn comes. */
export const paceOf = (s: Band): number => Math.max(1, hexDef(s.kind).pace + s.quick + (s.haste > 0 ? HEXR.haste : 0) - (s.mire > 0 ? HEXR.mire : 0));

/** Whether a hex is behind the walls of a town that is being stormed. */
export function inside(b: Battle, h: number): boolean {
  if (b.holds < 0 || b.walls === 0) return false;
  const x = b.holds === 1 ? X2[h]! : 24 - X2[h]!, odd = ROW[h]! & 1;
  // (Counted from the storming side's end: the wall stands at 16 in even rows and 17 in odd ones; turned, the same.)
  return x > 16 + odd;
}

export function copyBattle(b: Battle): Battle {
  return {
    ...b, ground: b.ground.slice(), wall: b.wall.slice(), thorns: b.thorns.slice(), bands: b.bands.map((s) => ({ ...s })), shells: b.shells.map((s) => ({ ...s })),
    cast: [b.cast[0], b.cast[1]], again: [b.again[0], b.again[1]], backs: [{ ...b.backs[0], casters: b.backs[0].casters.map((c) => ({ ...c })) }, { ...b.backs[1], casters: b.backs[1].casters.map((c) => ({ ...c })) }],
  };
}

export const newBand = (id: number, side: number, kind: Kind, n: number, at: number, called = false): Band => ({
  id, side, kind, n, n0: n, hp: hexDef(kind).hp, at, done: false, waited: false, guard: false, back: false, fury: 0, stone: 0, haste: 0, mire: 0, daze: 0, web: false, acid: 0, venom: 0, venomFor: 0, quick: 0, called,
});

// ---------------------------------------------------------------- where a stack can go

export interface Reach {
  /** Pace spent to get to each hex, or -1 where it cannot stop; and the hex before each on the way there. */
  cost: Int8Array;
  from: Int8Array;
  /** Hexes walked to get there (marsh costs twice, and is one). */
  steps: Int8Array;
}

/** Who can walk where: whether a side's walker may enter a hex, as far as the ground goes. */
const open = (b: Battle, side: number, h: number): boolean => {
  const g = b.ground[h]!;
  return g !== HG.Rock && g !== HG.Wall && (g !== HG.Gate || side === b.holds) && b.thorns[h] === 0;
};

/** Everywhere a stack could stop this turn. Its own hex is there at no cost. */
export function reach(b: Battle, s: Band, pace = paceOf(s)): Reach {
  const cost = new Int8Array(HEXES).fill(-1), from = new Int8Array(HEXES).fill(-1), steps = new Int8Array(HEXES);
  cost[s.at] = 0;
  if (s.web) return { cost, from, steps };
  const occ = new Uint8Array(HEXES), d = hexDef(s.kind);
  for (const q of b.bands) if (q.n > 0 && q !== s) occ[q.at] = 1;
  if (d.fly) {
    for (let h = 0; h < HEXES; h++) {
      if (h === s.at || occ[h] || b.ground[h] === HG.Rock || b.ground[h] === HG.Wall || b.thorns[h]! > 0 || (b.ground[h] === HG.Gate && s.side !== b.holds)) continue;
      const k = distance(s.at, h);
      if (k <= pace) { cost[h] = k; from[h] = s.at; steps[h] = k; }
    }
    return { cost, from, steps };
  }
  // Hexes beside an enemy on guard, and the ditch, stop whoever steps into them.
  const stop = new Uint8Array(HEXES);
  for (const q of b.bands) if (q.n > 0 && q.side !== s.side && q.guard && q.daze === 0) for (const h of BESIDE[q.at]!) stop[h] = 1;
  const trample = has(s.kind, 'trample') ? pool(s) : 0;
  const under = (h: number): boolean => { const q = trample > 0 ? bandAt(b, h) : undefined; return !!q && q.side !== s.side && pool(q) < trample; };
  // By cost, and of equal ways the one a side would count first: so the two ends of the field walk alike.
  const rings: number[][] = [[s.at]], through = new Int8Array(HEXES).fill(-1);
  through[s.at] = 0;
  for (let c = 0; c <= pace; c++) {
    const ring = rings[c];
    if (!ring) continue;
    ring.sort((p, q) => asSeen(s.side, p) - asSeen(s.side, q));
    for (const h of ring) {
      if (through[h] !== c || (h !== s.at && (stop[h] === 1 || b.ground[h] === HG.Ditch))) continue;
      for (const q of BESIDE[h]!) {
        if (!open(b, s.side, q)) continue;
        const foe = occ[q] === 1;
        if (foe && !under(q)) continue;
        const k = c + (b.ground[q] === HG.Marsh ? 2 : 1);
        // (A single step is always allowed: nobody is stuck for ever in a marsh.)
        if (k > pace && !(h === s.at && !foe)) continue;
        if (through[q] !== -1 && through[q]! <= k) continue;
        through[q] = k;
        from[q] = h;
        steps[q] = steps[h]! + 1;
        if (!foe) cost[q] = k;
        (rings[k] ??= []).push(q);
      }
    }
  }
  return { cost, from, steps };
}

/** The way from where a stack stands to a hex it can reach, both ends left in. */
export function pathTo(r: Reach, at: number, to: number): number[] {
  const p = [to];
  for (let h = to; h !== at && r.from[h]! >= 0; h = r.from[h]!) p.push(r.from[h]!);
  return p.reverse();
}

// ---------------------------------------------------------------- blows

/** Whether a side's heroes have a capstone between them. */
const has1 = (b: Battle, side: number, c: string): boolean => !!b.backs[side]!.caps?.includes(c);

/** Whether an enemy stands beside a hex, as a stack of `side` would see it. */
const pressed = (b: Battle, side: number, h: number): boolean => { for (const q of b.bands) if (q.n > 0 && q.side !== side && beside(q.at, h)) return true; return false; };

/** Whether nothing stands in the way of a shot. */
export function clearShot(b: Battle, a: number, to: number): boolean {
  const [p, q] = line(a, to);
  const hit = (l: readonly number[]) => { for (const h of l) if (b.ground[h] === HG.Rock) return true; return false; };
  return !hit(p) || !hit(q);
}

/** Whether a stack could shoot from a hex, whatever at. */
export const mayShoot = (b: Battle, s: Band, from = s.at): boolean => !!hexDef(s.kind).shoots && (has(s.kind, 'close') || !pressed(b, s.side, from));

/** Whether a shot from one hex at another is spent, and does half. */
export function spent(b: Battle, s: Band, from: number, to: number): boolean {
  if (b.round === 1 && has1(b, s.side, 'volley')) return false;
  if (has(s.kind, 'far') || has(s.kind, 'shell') || has(s.kind, 'burst') || (b.holds === s.side && inside(b, from))) return false;
  return distance(from, to) > HEXR.range + (b.ground[from] === HG.Rise ? HEXR.rise : 0) + (b.backs[s.side]!.reach[s.kind] ?? 0);
}

/** The harm one stack does another with a blow of a kind, from a hex, having gone so many hexes to get there. */
export function blow(b: Battle, s: Band, t: Band, how: Blow, from = s.at, moved = 0): number {
  const d = hexDef(s.kind), td = hexDef(t.kind), back = b.backs[s.side]!;
  const shot = how === 'shot' || how === 'burst' || how === 'shell' || how === 'scald';
  let hit = 100 + back.hit + (back.gifts[s.kind] ?? 0) + (s.fury > 0 ? HEXR.fury : 0);
  if (back.caps) {
    if (b.round === 1 && has1(b, s.side, 'charge')) hit += HEXR.charge;
    if (b.round === 1 && shot && has1(b, s.side, 'volley')) hit += HEXR.volley;
    if (s.n < s.n0 && has1(b, s.side, 'rage')) hit += HEXR.rage;
  }
  let k = s.n * d.dmg;
  for (const trick of d.tricks) {
    if (trick === 'gallop') hit += HEXR.gallop * moved;
    else if (trick === 'brace') { if (td.great) k *= 2; }
    else if (trick === 'swoop') { if (td.shoots) k = Math.trunc((k * 3) / 2); }
    else if (trick === 'flak') { if (td.fly) k *= 2; }
    else if (trick === 'jackal') { if (t.back) hit += HEXR.jackal; }
    else if (trick === 'pack') { for (const q of b.bands) if (q.n > 0 && q !== s && q.side === s.side && beside(q.at, t.at)) hit += HEXR.pack; }
  }
  k = Math.trunc((k * hit) / 100);
  if (d.shoots && !shot && !has(s.kind, 'close')) k = Math.trunc((k * HEXR.knife) / 100);
  if (shot) {
    if (how === 'shot' && spent(b, s, from, t.at)) k = Math.trunc(k / 2);
    if (!has(s.kind, 'sure') && (b.ground[t.at] === HG.Woods || (inside(b, t.at) && !inside(b, from) && t.side === b.holds))) k = Math.trunc((k * (100 - HEXR.cover)) / 100);
    if (has(t.kind, 'bones')) k = Math.trunc(k / 2);
  }
  if (how === 'sweep' || ((how === 'burst' || (how === 'shell' && from !== t.at)) && !has(s.kind, 'wide'))) k = Math.trunc(k / 2);
  if (how === 'scald' || how === 'trample') k = Math.trunc(k / 3);
  if (!has(s.kind, 'pierce')) k = Math.trunc((k * (100 - (has1(b, s.side, 'pierce') ? td.armour >> 1 : td.armour))) / 100);
  return Math.max(1, taken(b, t, k));
}

/** What is left of harm when what guards a stack has had its say, whoever does the harm (a spell and a tower too). */
function taken(b: Battle, t: Band, k: number): number {
  k = Math.trunc((k * (100 - Math.min(HEXR.wardMost, b.backs[t.side]!.ward))) / 100);
  if (t.stone > 0) k = Math.trunc((k * (100 - HEXR.stone)) / 100);
  if (t.guard) k = Math.trunc((k * (100 - HEXR.guard)) / 100);
  if (has(t.kind, 'shields')) for (const q of b.bands) if (q.n > 0 && q !== t && q.side === t.side && beside(q.at, t.at)) { k = Math.trunc((k * (100 - HEXR.shields)) / 100); break; }
  if (t.acid > 0) k = Math.trunc((k * (100 + t.acid)) / 100);
  if (b.ground[t.at] === HG.Ditch && t.side !== b.holds) k = Math.trunc((k * (100 + HEXR.ditch)) / 100);
  return k;
}

/** What a harming spell does to a stack. */
export const spellHarm = (b: Battle, t: Band, key: string, lvl: number): number => (has(t.kind, 'iron') ? 0 : Math.max(1, taken(b, t, spellPower(key, lvl))));

/** Does harm to a stack, and says who fell. */
function hurt(b: Battle, from: Band | null, t: Band, harm: number, how: Blow, evs?: Ev[]): void {
  if (t.n <= 0 || harm <= 0) return;
  const hp = hexDef(t.kind).hp, was = t.n, left = pool(t) - harm;
  t.n = left <= 0 ? 0 : Math.ceil(left / hp);
  t.hp = left <= 0 ? 0 : left - (t.n - 1) * hp;
  t.daze = 0;
  b.hurt = b.round;
  evs?.push({ t: 'harm', how, from: from ? from.id : -1, id: t.id, harm, fell: was - t.n, left: t.n });
  if (t.n <= 0) evs?.push({ t: 'gone', id: t.id, at: t.at });
  if (from && from.n > 0 && has(from.kind, 'raise') && was > t.n && !t.called) {
    const up = Math.trunc((was - t.n) / 3);
    let bones = b.bands.find((q) => q.n > 0 && q.side === from.side && q.kind === K.Skeleton);
    if (up > 0 && !bones) {
      const free = BESIDE[from.at]!.filter((h) => b.ground[h] !== HG.Rock && b.ground[h] !== HG.Wall && b.ground[h] !== HG.Gate && !bandAt(b, h)).sort((p, q) => asSeen(from.side, p) - asSeen(from.side, q))[0];
      if (free !== undefined) {
        b.bands.push((bones = newBand(b.next++, from.side, K.Skeleton, 0, free, true)));
        bones.done = true;
      }
    }
    if (up > 0 && bones) {
      bones.n += up;
      evs?.push({ t: 'raise', id: bones.id, n: up });
    }
  }
}

/** Puts a stack's fallen back on their feet with so much health, up to as many as it began with. */
function mend(b: Battle, t: Band, by: number, how: 'spell' | 'troll', evs?: Ev[]): void {
  const hp = hexDef(t.kind).hp, all = Math.max(t.n, t.n0) * hp, was = t.n, now = Math.min(all, pool(t) + by);
  if (t.n <= 0 || now <= pool(t)) return;
  t.n = Math.ceil(now / hp);
  t.hp = now - (t.n - 1) * hp;
  evs?.push({ t: 'mend', id: t.id, up: t.n - was, how });
  void b;
}

// ---------------------------------------------------------------- whose turn it is

/** Who comes first of two stacks that have not had their turn. */
function sooner(b: Battle, p: Band, q: Band): number {
  if (p.waited !== q.waited) return p.waited ? 1 : -1;
  const a = paceOf(p), c = paceOf(q);
  if (a !== c) return p.waited ? a - c : c - a;
  if (p.side !== q.side) return p.side === (b.round % 2 === 1 ? b.first : 1 - b.first) ? -1 : 1;
  return p.id - q.id;
}

/** Everyone still to have a turn this round, in order, the one whose turn it is first; and then the next round's, as things stand. */
export function turns(b: Battle): { id: number; round: number }[] {
  const left = b.bands.filter((s) => s.n > 0 && !s.done && s.id !== b.now).sort((p, q) => sooner(b, p, q));
  const next = { ...b, round: b.round + 1 };
  const all = b.bands.filter((s) => s.n > 0).map((s) => ({ ...s, waited: false })).sort((p, q) => sooner(next, p, q));
  return [...(b.now >= 0 ? [{ id: b.now, round: b.round }] : []), ...left.map((s) => ({ id: s.id, round: b.round })), ...all.map((s) => ({ id: s.id, round: b.round + 1 }))];
}

const standing = (b: Battle, side: number): boolean => { for (const s of b.bands) if (s.n > 0 && s.side === side && !s.called) return true; return false; };

function ends(b: Battle, evs?: Ev[]): boolean {
  if (b.over >= 0) return true;
  const a = standing(b, 0), c = standing(b, 1);
  if (a && c) return false;
  b.over = a ? 0 : c ? 1 : 2;
  b.now = -1;
  evs?.push({ t: 'over', won: b.over });
  return true;
}

/** The first morning of a battle and every round after it: shells come down, towers shoot, the ram strikes. */
function newRound(b: Battle, evs?: Ev[]): void {
  b.round++;
  if (b.round > HEXR.most || b.round - b.hurt > HEXR.quiet) {
    b.over = 2;
    b.now = -1;
    evs?.push({ t: 'over', won: 2 });
    return;
  }
  evs?.push({ t: 'round', n: b.round });
  b.cast = [false, false];
  b.again = [false, false];
  for (const s of b.bands) {
    s.done = s.waited = s.back = false;
    if (s.fury > 0) s.fury--;
    if (s.stone > 0) s.stone--;
    if (s.haste > 0) s.haste--;
    if (s.mire > 0) s.mire--;
    if (s.daze > 0) s.daze--;
  }
  for (let h = 0; h < HEXES; h++) if (b.thorns[h]! > 0) b.thorns[h]!--;
  // (Both sides' shells were in the air together: what each does was settled when it was fired.)
  const down = b.shells;
  b.shells = [];
  for (const sh of down) {
    evs?.push({ t: 'shell', at: sh.at });
    if (b.wall[sh.at]! > 0) breach(b, sh.at, evs);
    for (const h of [sh.at, ...BESIDE[sh.at]!]) {
      const t = bandAt(b, h);
      if (!t) continue;
      let k = h === sh.at || has(sh.kind, 'wide') ? sh.harm : Math.trunc(sh.harm / 2);
      if (b.ground[h] === HG.Woods) k = Math.trunc((k * (100 - HEXR.cover)) / 100);
      if (has(t.kind, 'bones')) k = Math.trunc(k / 2);
      hurt(b, null, t, Math.max(1, taken(b, t, Math.trunc((k * (100 - hexDef(t.kind).armour)) / 100))), 'shell', evs);
    }
  }
  if (b.holds >= 0 && b.walls > 0) {
    // The ram, from the second round, for as long as anyone who walks is there to swing it.
    if (b.round > 1 && b.bands.some((s) => s.n > 0 && s.side !== b.holds && !hexDef(s.kind).fly)) {
      const gate = b.ground.indexOf(HG.Gate);
      if (gate >= 0) {
        b.wall[gate]! -= has1(b, 1 - b.holds, 'siege') ? Math.min(2, b.wall[gate]!) : 1;
        if (b.wall[gate]! <= 0) b.ground[gate] = HG.Open;
        evs?.push({ t: 'ram', at: gate, left: b.wall[gate]! });
      }
    }
    for (const at of towersOf(b)) {
      // Each at whoever it would cost the most.
      let best: Band | undefined, most = -1;
      for (const s of b.bands) {
        if (s.n <= 0 || s.side === b.holds) continue;
        const k = Math.min(pool(s), towerHarm(b, s)) * 1000 + asSeen(b.holds, s.at);
        if (k > most) [best, most] = [s, k];
      }
      if (!best) break;
      evs?.push({ t: 'tower', from: at, at: best.at });
      hurt(b, null, best, towerHarm(b, best), 'tower', evs);
    }
  }
  // A healer on the field: whichever stack of its side has lost the most is mended a little.
  for (const side of [0, 1]) {
    if (!has1(b, side, 'heal')) continue;
    let worst: Band | undefined, most = 0;
    for (const s of b.bands) {
      if (s.n <= 0 || s.side !== side || s.called) continue;
      const k = (s.n0 * hexDef(s.kind).hp - pool(s)) * HEXES + asSeen(side, s.at);
      if (k > most && s.n0 * hexDef(s.kind).hp > pool(s)) [worst, most] = [s, k];
    }
    if (worst) mend(b, worst, Math.max(1, Math.trunc((worst.n0 * hexDef(worst.kind).hp * HEXR.heal) / 100)), 'spell', evs);
  }
}
const towerHarm = (b: Battle, s: Band): number => Math.max(1, taken(b, s, Math.trunc((b.tower * (100 - hexDef(s.kind).armour) * (has(s.kind, 'bones') ? 1 : 2) * (b.ground[s.at] === HG.Woods ? 67 : 100) * (has1(b, s.side, 'siege') ? 1 : 2)) / 40000)));

/** Where a town's towers stand: on the wall, one for each of its levels. */
export function towersOf(b: Battle): number[] {
  if (b.holds < 0 || b.walls === 0) return [];
  const rows = [[1], [1, 5], [1, 5, 6]][b.walls - 1] ?? [];
  return rows.map((r) => hexAt(b.holds === 1 ? 16 + (r & 1) : 8 - (r & 1), b.holds === 1 ? r : ROWS_LESS - r));
}
const ROWS_LESS = 6;

/** A blow at a wall or a gate: it takes one, and stands or falls. */
function breach(b: Battle, h: number, evs?: Ev[]): void {
  if (b.wall[h]! <= 0) return;
  b.wall[h]!--;
  if (b.wall[h]! === 0) b.ground[h] = HG.Open;
  b.hurt = b.round;
  evs?.push({ t: 'breach', at: h, left: b.wall[h]! });
}

/** Hands the turn on: to the next who has one, into the next round if nobody has, until somebody can act or it is over. */
export function advance(b: Battle, evs?: Ev[]): void {
  for (let guard = 0; guard < 400; guard++) {
    if (ends(b, evs)) return;
    let best: Band | undefined;
    for (const s of b.bands) if (s.n > 0 && !s.done && (!best || sooner(b, s, best) < 0)) best = s;
    if (!best) {
      newRound(b, evs);
      if (b.over >= 0) return;
      continue;
    }
    b.now = best.id;
    // What its turn begins with, once: venom, a Troll's knitting, a daze it sleeps through. (Not again when it has waited.)
    if (!best.waited) {
      best.guard = false;
      if (best.venomFor > 0) {
        best.venomFor--;
        evs?.push({ t: 'state', id: best.id, what: 'venom' });
        hurt(b, null, best, best.venom, 'venom', evs);
        if (best.n <= 0) continue;
      }
      if (has(best.kind, 'mend') || has(best.kind, 'grace')) mend(b, best, Math.max(1, Math.trunc((best.n0 * hexDef(best.kind).hp * HEXR.mend) / 100)), 'troll', evs);
    }
    if (best.daze > 0) {
      best.done = true;
      evs?.push({ t: 'state', id: best.id, what: 'dazed' });
      continue;
    }
    return;
  }
}

// ---------------------------------------------------------------- commands

const free = (b: Battle, h: number): boolean => h >= 0 && h < HEXES && !bandAt(b, h) && b.ground[h] !== HG.Rock && b.ground[h] !== HG.Wall && b.ground[h] !== HG.Gate && b.thorns[h] === 0;

/** What a spell costs a side to cast. */
export const costFor = (b: Battle, side: number, key: string): number => Math.max(1, HEX_SPELLS[key]!.cost - (b.backs[side]!.lore?.thrift ?? 0));

/** Whether a spell could be cast there by a side: '' if so, or why not. */
export function castBlock(b: Battle, side: number, c: { who: number; spell: string; at: number; on?: number }): string {
  const w = b.backs[side]!.casters[c.who], sp = HEX_SPELLS[c.spell];
  if (!w || !sp || !w.spells.includes(c.spell)) return 'Nobody here knows that spell';
  if (b.cast[side]) return 'One spell a round';
  if (w.mana < costFor(b, side, c.spell)) return `Needs ${costFor(b, side, c.spell)} mana`;
  if (!Number.isInteger(c.at) || c.at < 0 || c.at >= HEXES) return 'Not there';
  const t = bandAt(b, c.at);
  if (sp.on === 'enemy' && (!t || t.side === side)) return 'Cast it on an enemy';
  if (sp.on === 'friend' && (!t || t.side !== side)) return 'Cast it on one of yours';
  if ((sp.on === 'enemy' || sp.on === 'friend') && has(t!.kind, 'iron')) return 'No spell touches cold iron';
  if (sp.on === 'free' && !free(b, c.at)) return 'Nothing can stand there';
  if (c.spell === 'mending' && t!.n >= t!.n0 && t!.hp >= hexDef(t!.kind).hp) return 'It is whole';
  if (c.spell === 'blink') {
    if (c.on === undefined || !Number.isInteger(c.on)) return 'Where to?';
    if (!free(b, c.on) || distance(c.at, c.on) > BLINK) return 'Not there';
    if (b.holds >= 0 && inside(b, c.on) !== inside(b, c.at)) return 'Not through a wall';
  }
  if (c.spell === 'wild' && (side === 0 ? X2[c.at]! > 10 : X2[c.at]! < 14)) return 'On your own side of the field';
  return '';
}

/** The three hexes a wall of thorns would stand on. */
export function thornsAt(b: Battle, side: number, at: number): number[] {
  const out = (ROW[at]! & 1) === 1 ? -1 : 1, dx = side === 1 ? -out : out;
  return [at, hexAt(X2[at]! + dx, ROW[at]! - 1), hexAt(X2[at]! + dx, ROW[at]! + 1)].filter((h) => free(b, h));
}
/** The enemies a chain of lightning would leap through, in order. */
export function chainOf(b: Battle, side: number, first: Band): Band[] {
  const got = [first];
  while (got.length < 4) {
    const last = got[got.length - 1]!;
    let best: Band | undefined, least = 1e9;
    for (const q of b.bands) {
      if (q.n <= 0 || q.side === side || got.includes(q) || has(q.kind, 'iron')) continue;
      const k = distance(last.at, q.at) * HEXES + asSeen(side, q.at);
      if (k < least) [best, least] = [q, k];
    }
    if (!best) break;
    got.push(best);
  }
  return got;
}

function cast(b: Battle, side: number, c: Extract<Cmd, { t: 'cast' }>, evs?: Ev[]): void {
  const w = b.backs[side]!.casters[c.who]!, sp = HEX_SPELLS[c.spell]!, t = bandAt(b, c.at);
  w.mana -= costFor(b, side, c.spell);
  // (Some heroes cast two spells a round, where others cast one.)
  if (!b.again[side] && has1(b, side, 'twice')) b.again[side] = true;
  else b.cast[side] = true;
  const said: Extract<Ev, { t: 'cast' }> = { t: 'cast', side, who: c.who, spell: c.spell, at: c.at, on: c.on ?? -1, ids: t ? [t.id] : [] };
  evs?.push(said);
  switch (c.spell) {
    case 'fireball': {
      const there = [c.at, ...BESIDE[c.at]!].map((h) => bandAt(b, h)).filter((q): q is Band => !!q && !has(q.kind, 'iron'));
      said.ids = there.map((q) => q.id);
      for (const q of there) hurt(b, null, q, spellHarm(b, q, 'fireball', w.lvl), 'spell', evs);
      break;
    }
    case 'bolt': hurt(b, null, t!, spellHarm(b, t!, 'bolt', w.lvl), 'spell', evs); break;
    case 'chain': {
      const all = chainOf(b, side, t!), harm = all.map((q, i) => { let k = spellHarm(b, q, 'chain', w.lvl); for (let j = 0; j < i; j++) k = Math.trunc((k * 2) / 3); return Math.max(1, k); });
      said.ids = all.map((q) => q.id);
      all.forEach((q, i) => hurt(b, null, q, harm[i]!, 'spell', evs));
      break;
    }
    case 'mending': mend(b, t!, spellPower('mending', w.lvl), 'spell', evs); break;
    // (The round it is cast in is the first of three.)
    case 'fury': t!.fury = HEXR.lasts; break;
    case 'stoneskin': t!.stone = HEXR.lasts; break;
    case 'haste': t!.haste = HEXR.lasts; t!.mire = 0; break;
    case 'mire': t!.mire = HEXR.lasts; t!.haste = 0; break;
    case 'daze': t!.daze = HEXR.lasts; t!.guard = false; break;
    case 'thorns': for (const h of thornsAt(b, side, c.at)) b.thorns[h] = HEXR.thorns; break;
    case 'blink': t!.at = c.on!; t!.web = false; break;
    case 'wild': {
      const q = newBand(b.next++, side, K.Wolf, calledBy(w.lvl), c.at, true);
      b.bands.push(q);
      evs?.push({ t: 'called', id: q.id, at: q.at });
      break;
    }
  }
}

/** Why a command could not be carried out now, or '' if it could. */
export function block(b: Battle, c: Cmd): string {
  if (b.over >= 0 || b.now < 0) return 'The battle is over';
  const s = bandOf(b, b.now)!;
  switch (c.t) {
    case 'wait': return s.waited ? 'It has waited already' : '';
    case 'guard': return '';
    case 'flee': return b.backs[s.side]!.stance < 0 ? 'There is nowhere to fall back to' : '';
    case 'cast': return castBlock(b, s.side, c);
    case 'go': return c.to !== s.at && (reach(b, s).cost[c.to] ?? -1) >= 0 ? '' : 'It cannot get there';
    case 'hit': {
      if ((reach(b, s).cost[c.to] ?? -1) < 0) return 'It cannot get there';
      if (!Number.isInteger(c.at) || c.at < 0 || c.at >= HEXES || !beside(c.to, c.at)) return 'Out of its reach';
      const t = bandAt(b, c.at);
      if (t) return t.side === s.side ? 'That is one of yours' : '';
      return b.wall[c.at]! > 0 && hexDef(s.kind).breaks && s.side !== b.holds ? '' : 'Nobody is there';
    }
    case 'shoot': {
      const from = c.to ?? s.at;
      if (from !== s.at && (!has(s.kind, 'skirmish') || (reach(b, s).cost[from] ?? -1) < 0)) return 'It cannot get there';
      if (!hexDef(s.kind).shoots) return 'It does not shoot';
      if (!mayShoot(b, s, from)) return 'It cannot shoot with an enemy beside it';
      if (!Number.isInteger(c.at) || c.at < 0 || c.at >= HEXES || c.at === from) return 'Not there';
      const t = bandAt(b, c.at), wall = b.wall[c.at]! > 0 && !!hexDef(s.kind).breaks && s.side !== b.holds;
      if (has(s.kind, 'shell')) return distance(from, c.at) < 2 ? 'Too close' : clearShot(b, from, c.at) ? '' : 'Something is in the way';
      if (t ? t.side === s.side : !wall) return t ? 'That is one of yours' : 'Nobody is there';
      return clearShot(b, from, c.at) ? '' : 'Something is in the way';
    }
  }
}

/** Carries out a command of whoever's turn it is, and hands the turn on (a spell keeps it). Returns why not, or ''. */
export function act(b: Battle, c: Cmd, evs?: Ev[]): string {
  const why = block(b, c);
  if (why) return why;
  doing(b, c, evs);
  return '';
}

/** The same for a command known to be sound: what the captain gives, thousands of times a morning. */
export function doing(b: Battle, c: Cmd, evs?: Ev[]): void {
  const s = bandOf(b, b.now)!, d = hexDef(s.kind);
  if (c.t === 'cast') {
    cast(b, s.side, c, evs);
    // Its own turn goes on, unless the spell put an end to it, or to the battle; or somebody hastened goes first now (they do not: a turn begun is had).
    if (ends(b, evs)) return;
    if (s.n <= 0 || s.daze > 0) advance(b, evs);
    return;
  }
  if (c.t === 'wait') {
    s.waited = true;
    evs?.push({ t: 'state', id: s.id, what: 'wait' });
    advance(b, evs);
    return;
  }
  s.done = true;
  if (c.t === 'flee') {
    evs?.push({ t: 'flee', side: s.side });
    // Whoever has an enemy beside them takes one last blow from each.
    for (const q of b.bands.filter((e) => e.n > 0 && e.side !== s.side && e.daze === 0)) {
      const t = BESIDE[q.at]!.map((h) => bandAt(b, h)).filter((e): e is Band => !!e && e.side === s.side).sort((x, y) => pool(y) - pool(x) || x.id - y.id)[0];
      if (t) hurt(b, q, t, blow(b, q, t, 'strike'), 'strike', evs);
    }
    if (ends(b, evs)) return;
    b.over = 1 - s.side;
    b.fled = true;
    b.now = -1;
    evs?.push({ t: 'over', won: b.over });
    return;
  }
  if (c.t === 'guard') {
    s.guard = true;
    s.web = false;
    evs?.push({ t: 'state', id: s.id, what: 'guard' });
    advance(b, evs);
    return;
  }
  // Going there, if it is going anywhere.
  const to = c.t === 'go' ? c.to : c.t === 'hit' ? c.to : c.to ?? s.at, home = s.at;
  let moved = 0;
  if (to !== s.at) {
    const r = reach(b, s), path = pathTo(r, s.at, to);
    moved = r.steps[to]!;
    evs?.push({ t: 'move', id: s.id, path: d.fly ? [s.at, to] : path, fly: !!d.fly });
    if (has(s.kind, 'trample')) for (const h of path.slice(1, -1)) {
      const t = bandAt(b, h);
      if (t && t.side !== s.side) hurt(b, s, t, blow(b, s, t, 'trample', h), 'trample', evs);
    }
    s.at = to;
  }
  s.web = false;
  if (c.t === 'hit') {
    const t = bandAt(b, c.at);
    if (!t) breach(b, c.at, evs);
    else strike(b, s, t, moved, home, evs);
  } else if (c.t === 'shoot') shoot(b, s, c.at, evs);
  advance(b, evs);
}

/** Whether a stack can still answer a blow this round. */
const answers = (s: Band): boolean => s.n > 0 && !s.back && s.daze === 0;

function strike(b: Battle, s: Band, t: Band, moved: number, home: number, evs?: Ev[]): void {
  const feared = has(s.kind, 'terror') || has(s.kind, 'swift');
  let answered = feared || !answers(t);
  // Pikes that are come up to strike first.
  if (!answered && moved > 0 && has(t.kind, 'brace')) {
    answered = true;
    if (!has(t.kind, 'steady')) t.back = true;
    hurt(b, t, s, blow(b, t, s, 'back'), 'back', evs);
    if (s.n <= 0) return;
  }
  const side = s.side, at = t.at;
  const also: [Band, Blow][] = [];
  if (has(s.kind, 'sweep')) {
    // One other enemy, beside both the first and the sword: the one with the most to lose.
    const q = BESIDE[s.at]!.filter((h) => beside(h, at)).map((h) => bandAt(b, h)).filter((e): e is Band => !!e && e.side !== side).sort((x, y) => y.n * y.n0 - x.n * x.n0 || x.id - y.id)[0];
    if (q) also.push([q, 'sweep']);
  }
  if (has(s.kind, 'cleave')) for (const h of BESIDE[s.at]!) { const q = bandAt(b, h); if (q && q !== t && q.side !== side) also.push([q, 'sweep']); }
  if (has(s.kind, 'breath')) { const h = behind(s.at, at), q = h >= 0 ? bandAt(b, h) : undefined; if (q && q.side !== side) also.push([q, 'breath']); }
  const harm = blow(b, s, t, 'strike', s.at, moved), rest = also.map(([q, how]) => [q, how, blow(b, s, q, how, s.at, moved)] as const);
  hurt(b, s, t, harm, 'strike', evs);
  for (const [q, how, k] of rest) hurt(b, s, q, k, how, evs);
  if (t.n > 0) {
    if (has(s.kind, 'web')) { t.web = true; evs?.push({ t: 'state', id: t.id, what: 'web' }); }
    if (has(s.kind, 'venom')) { t.venom = Math.max(1, Math.trunc((harm * HEXR.venom) / 100)); t.venomFor = 2; }
    if (has(s.kind, 'push') && !hexDef(t.kind).great) {
      const h = behind(s.at, at);
      if (h >= 0 && !bandAt(b, h) && open(b, t.side, h)) { t.at = h; evs?.push({ t: 'push', id: t.id, to: h }); }
    }
    if (!answered && beside(t.at, s.at)) {
      if (!has(t.kind, 'steady')) t.back = true;
      hurt(b, t, s, blow(b, t, s, 'back'), 'back', evs);
    }
  }
  if (s.n > 0 && has(s.kind, 'dart') && home !== s.at && !bandAt(b, home)) {
    evs?.push({ t: 'move', id: s.id, path: [s.at, home], fly: true });
    s.at = home;
  }
}

function shoot(b: Battle, s: Band, at: number, evs?: Ev[]): void {
  const t = bandAt(b, at);
  if (has(s.kind, 'shell')) {
    // What it will do is settled as it is fired: whoever is there when it comes down is hurt by that.
    const back = b.backs[s.side]!, harm = Math.trunc((s.n * hexDef(s.kind).dmg * (100 + back.hit + (back.gifts[s.kind] ?? 0) + (s.fury > 0 ? HEXR.fury : 0))) / 100);
    b.shells.push({ at, side: s.side, kind: s.kind, harm });
    evs?.push({ t: 'mark', id: s.id, at });
    return;
  }
  evs?.push({ t: 'shot', id: s.id, at });
  if (b.wall[at]! > 0 && !t) breach(b, at, evs);
  const also: [Band, Blow][] = [];
  if (has(s.kind, 'burst')) for (const h of BESIDE[at]!) { const q = bandAt(b, h); if (q && q !== s) also.push([q, 'burst']); }
  if (has(s.kind, 'scald') || has(s.kind, 'grenade')) for (const h of BESIDE[at]!) { const q = bandAt(b, h); if (q && q.side !== s.side) also.push([q, 'scald']); }
  const rest = also.map(([q, how]) => [q, how, blow(b, s, q, how)] as const);
  const dealt = t ? blow(b, s, t, 'shot') : 0;
  if (t) hurt(b, s, t, dealt, 'shot', evs);
  for (const [q, how, k] of rest) hurt(b, s, q, k, how, evs);
  if (!t || t.n <= 0) return;
  if (has(s.kind, 'venom')) { t.venom = Math.max(1, Math.trunc((dealt * HEXR.venom) / 100)); t.venomFor = 2; }
  if (has(s.kind, 'acid')) { t.acid = Math.min(HEXR.acidMost, t.acid + HEXR.acid); evs?.push({ t: 'state', id: t.id, what: 'acid' }); }
  if (has(t.kind, 'answer') && answers(t) && mayShoot(b, t) && s.n > 0) {
    t.back = true;
    evs?.push({ t: 'shot', id: t.id, at: s.at });
    hurt(b, t, s, blow(b, t, s, 'shot'), 'back', evs);
  }
}

/** One number for how a battle stands: equal numbers, equal battles. */
export function hashBattle(b: Battle): number {
  let h = 17;
  const mix = (v: number) => { h = Math.imul(h ^ (v | 0), 0x01000193) >>> 0; h = (h ^ (h >>> 13)) >>> 0; };
  mix(b.round); mix(b.now); mix(b.over);
  for (const s of b.bands) for (const v of [s.id, s.side, s.kind, s.n, s.hp, s.at, s.done ? 1 : 0, s.back ? 1 : 0, s.acid, s.fury, s.stone]) mix(v);
  for (const c of [...b.backs[0].casters, ...b.backs[1].casters]) mix(c.mana);
  if (b.again[0] || b.again[1]) mix((b.again[0] ? 1 : 0) + (b.again[1] ? 2 : 0));
  for (const w of b.wall) mix(w);
  return h;
}

/** A side with nobody behind it: wild things, or a stack on its own. */
export const bare = (stance = -1): Backing => ({ casters: [], hit: 0, ward: 0, gifts: {}, reach: {}, stance });
