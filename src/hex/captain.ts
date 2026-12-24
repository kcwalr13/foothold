// The captain: who fights a battle when nobody else does. It fights for wild things, for the rival, for any army
// told to "fight it for me", and in every forecast. `think` weighs what could be done now, one turn at a time.
// `plan` is a better head, for a rival's hero on the field against a person: it tries the likeliest commands out,
// each for a few rounds with captains on both sides, and gives the one that ends best.
import { worth } from '../kinds';
import { act, alive, bandAt, bandOf, blow, castBlock, chainOf, clearShot, copyBattle, costFor, doing, inside, mayShoot, paceOf, pathTo, pool, reach, spellHarm, type Reach } from './battle';
import { HEXR, HEX_SPELLS, calledBy, hexDef, spellPower } from './data';
import { BESIDE, HEXES, X2, asSeen, beside, distance } from './grid';
import { HG, type Band, type Battle, type Cmd } from './types';

/** What so much harm to a stack is worth, in gold: what falls, and a little for whoever is only wounded; and a fifth more for the last of them. */
function gain(t: Band, harm: number): number {
  const left = pool(t), w = worth(t.kind);
  if (left <= 0) return 0;
  const k = Math.min(harm, left);
  // Whoever shoots is worth more than its price while it stands: it hurts without being hurt.
  const dear = hexDef(t.kind).shoots ? 5 : 4;
  return Math.trunc((k * w * dear * (harm >= left ? 6 : 5)) / (hexDef(t.kind).hp * 20)) + (t.called ? 0 : 0);
}

/** How hard a stack could hurt another if it came to it, whichever way it fights. */
const threat = (b: Battle, s: Band, t: Band): number => blow(b, s, t, hexDef(s.kind).shoots ? 'shot' : 'strike', s.at, 2);

/** What a side can do from afar in a round, in gold. */
function volley(b: Battle, side: number): number {
  let sum = 0;
  for (const s of b.bands) {
    if (s.n <= 0 || s.side !== side || !hexDef(s.kind).shoots) continue;
    let best = 0;
    for (const t of b.bands) if (t.n > 0 && t.side !== side) best = Math.max(best, gain(t, blow(b, s, t, 'shot')));
    sum += best;
  }
  return sum;
}

/** Whether a side should go to the enemy, or let the enemy come. */
function presses(b: Battle, side: number): boolean {
  if (b.holds === side) return false;
  if (b.holds === 1 - side) return true;
  if (b.round - b.hurt >= 2 || b.round >= 5) return true;
  const mine = volley(b, side), theirs = volley(b, 1 - side);
  return mine * 10 < theirs * 12 || (mine === theirs && b.first === side);
}

const total = (b: Battle, side: number): number => { let w = 0; for (const s of b.bands) if (s.n > 0 && s.side === side) w += Math.trunc((pool(s) * worth(s.kind)) / hexDef(s.kind).hp); return w; };

/** The spell worth casting now, if one is. */
export function spellToCast(b: Battle, side: number): { c: Extract<Cmd, { t: 'cast' }>; v: number } | null {
  const back = b.backs[side]!;
  if (b.cast[side] || !back.casters.some((w) => w.mana >= 3 && w.spells.length > 0)) return null;
  const foe = total(b, 1 - side), mine = total(b, side);
  // Nothing is spent on a battle that is as good as won, or on so little that it does not matter.
  if (foe * 4 < mine) return null;
  const least = Math.trunc(Math.min(foe, mine) / 40);
  let best: Extract<Cmd, { t: 'cast' }> | null = null, most = 0;
  const now = bandOf(b, b.now)!;
  back.casters.forEach((w, who) => {
    for (const key of w.spells) {
      const sp = HEX_SPELLS[key];
      if (!sp) continue;
      const cost = costFor(b, side, key);
      if (w.mana < cost) continue;
      const offer = (at: number, v: number, on?: number) => {
        const score = Math.trunc((v * 6) / cost);
        if (v < least || score < most) return;
        const c: Extract<Cmd, { t: 'cast' }> = on === undefined ? { t: 'cast', who, spell: key, at } : { t: 'cast', who, spell: key, at, on };
        if (score === most && best && asSeen(side, best.at) <= asSeen(side, at)) return;
        if (castBlock(b, side, c) !== '') return;
        [best, most] = [c, score];
      };
      if (key === 'fireball') {
        for (let h = 0; h < HEXES; h++) {
          let v = 0, hit = 0;
          for (const s of b.bands) if (s.n > 0 && distance(s.at, h) <= 1) { const k = gain(s, spellHarm(b, s, key, w.lvl)); if (s.side === side) v -= k + (k >> 2); else { v += k; hit++; } }
          if (hit > 0 && v > 0) offer(h, v);
        }
        continue;
      }
      if (key === 'wild') {
        const v = Math.trunc((calledBy(w.lvl) * 45 * 3) / 4);
        for (let h = 0; h < HEXES; h++) if (b.bands.some((s) => s.n > 0 && s.side === side && beside(s.at, h))) offer(h, v);
        continue;
      }
      for (const s of b.bands) {
        if (s.n <= 0) continue;
        if (s.side !== side) {
          if (key === 'bolt') offer(s.at, gain(s, spellHarm(b, s, key, w.lvl)));
          else if (key === 'chain') { let v = 0, k = 1000; for (const q of chainOf(b, side, s)) { v += gain(q, Math.trunc((spellHarm(b, q, key, w.lvl) * k) / 1000)); k = Math.trunc((k * 2) / 3); } offer(s.at, v); }
          else if (key === 'mire' || key === 'daze') {
            // What it would have done to us in the rounds it is held back.
            if (s.daze > 0 || (key === 'mire' && (s.mire > 0 || hexDef(s.kind).shoots))) continue;
            let v = 0;
            for (const t of b.bands) if (t.n > 0 && t.side === side) v = Math.max(v, gain(t, threat(b, s, t)));
            const near = b.bands.some((t) => t.n > 0 && t.side === side && beside(t.at, s.at));
            offer(s.at, key === 'daze' ? Math.trunc((v * (near ? 2 : 5)) / 4) : near ? 0 : Math.trunc(v / 3));
          }
        } else if (key === 'mending') {
          const lost = Math.min(spellPower(key, w.lvl), s.n0 * hexDef(s.kind).hp - pool(s));
          offer(s.at, lost > 0 ? Math.trunc((lost * worth(s.kind)) / hexDef(s.kind).hp) : 0);
        } else if (key === 'fury' || key === 'stoneskin' || key === 'haste') {
          if ((key === 'fury' ? s.fury : key === 'stoneskin' ? s.stone : s.haste) > 0 || s.called) continue;
          let v = 0;
          for (const t of b.bands) if (t.n > 0 && t.side !== side) v = Math.max(v, key === 'stoneskin' ? gain(s, threat(b, t, s)) : gain(t, threat(b, s, t)));
          const close = b.bands.some((t) => t.n > 0 && t.side !== side && distance(t.at, s.at) <= paceOf(s) + 1) || !!hexDef(s.kind).shoots;
          // Fury is for the stack whose turn it is, or that has yet to have one.
          if (key === 'fury') offer(s.at, close && (s === now || !s.done) ? Math.trunc(v * 0.8) : 0);
          else if (key === 'stoneskin') offer(s.at, close ? Math.trunc(v * 0.6) : 0);
          else offer(s.at, s === now && !close && !hexDef(s.kind).shoots ? Math.trunc(v / 3) : 0);
        }
      }
    }
  });
  return best ? { c: best, v: most } : null;
}

interface Pick { c: Cmd; v: number }

/** Everything a stack could sensibly do with its turn, each with what it looks to be worth. */
export function choices(b: Battle, s: Band): Pick[] {
  const side = s.side, d = hexDef(s.kind), r = reach(b, s), out: Pick[] = [], foes = b.bands.filter((t) => t.n > 0 && t.side !== side);
  const shelled = new Uint8Array(HEXES);
  for (const sh of b.shells) { shelled[sh.at] = 2; for (const h of BESIDE[sh.at]!) shelled[h] = Math.max(shelled[h]!, 1); }
  // What standing on a hex costs, as far as anybody can say: shells coming down there, a ditch, no cover.
  const mine = Math.trunc((pool(s) * worth(s.kind)) / d.hp);
  const risk = (h: number): number => (shelled[h]! > 0 ? Math.trunc((mine * shelled[h]!) / 12) : 0) + (b.ground[h] === HG.Ditch && side !== b.holds ? Math.trunc(mine / 14) : 0) - (b.ground[h] === HG.Woods ? Math.trunc(mine / 40) : 0);
  // --- shooting
  const from = d.shoots ? (d.tricks.includes('skirmish') ? stops(r) : [s.at]) : [];
  for (const f of from) {
    if (!mayShoot(b, s, f)) continue;
    for (const t of foes) {
      if (f === t.at || !clearShot(b, f, t.at)) continue;
      const shell = d.tricks.includes('shell');
      if (shell && distance(f, t.at) < 2) continue;
      let v = shell ? 0 : gain(t, blow(b, s, t, 'shot', f));
      if (shell) {
        // It comes down as the round turns: good against whoever has had its turn or cannot go far.
        const sure = t.done || t.web || t.daze > 0 ? 10 : hexDef(t.kind).shoots ? 7 : 3;
        v = Math.trunc((gain(t, blow(b, s, t, 'shell', t.at)) * sure) / 10);
        for (const q of b.bands) if (q.n > 0 && q !== t && beside(q.at, t.at)) { const k = gain(q, blow(b, s, q, 'shell', t.at)); v += q.side === side ? -k : k >> 1; }
      }
      if (d.tricks.includes('burst')) for (const h of BESIDE[t.at]!) { const q = bandAt(b, h); if (q && q !== s) { const k = gain(q, blow(b, s, q, 'burst', f)); v += q.side === side ? -k : k; } }
      if (d.tricks.includes('scald') || d.tricks.includes('grenade')) for (const h of BESIDE[t.at]!) { const q = bandAt(b, h); if (q && q.side !== side) v += gain(q, blow(b, s, q, 'scald', f)); }
      if (d.tricks.includes('venom')) v += gain(t, blow(b, s, t, 'shot', f) >> 2);
      if (hexDef(t.kind).tricks.includes('answer') && !t.back && mayShoot(b, t)) v -= gain(s, blow(b, t, s, 'shot'));
      if (f !== s.at || from.length > 1) { let near = 0; for (const q of foes) if (distance(q.at, f) <= paceOf(q) + 1) near += gain(s, threat(b, q, s)); v -= risk(f) + (near >> 2); }
      out.push({ c: f === s.at ? { t: 'shoot', at: t.at } : { t: 'shoot', at: t.at, to: f }, v: v + 1 });
    }
  }
  const shot = out.length > 0;
  // --- striking
  for (const t of foes) for (const h of BESIDE[t.at]!) {
    if (r.cost[h]! < 0) continue;
    const moved = r.steps[h]!, dealt = blow(b, s, t, 'strike', h, moved);
    let v = gain(t, dealt);
    const kills = dealt >= pool(t), braced = hexDef(t.kind).tricks.includes('brace') && moved > 0;
    if (d.tricks.includes('sweep')) for (const q of foes) if (q !== t && beside(q.at, h) && beside(q.at, t.at)) { v += gain(q, dealt >> 1); break; }
    if (d.tricks.includes('cleave')) for (const q of foes) if (q !== t && beside(q.at, h)) v += gain(q, dealt >> 1);
    if (d.tricks.includes('breath')) for (const q of foes) if (q !== t && distance(q.at, h) === 2 && beside(q.at, t.at) && X2[q.at]! - X2[t.at]! === X2[t.at]! - X2[h]!) v += gain(q, dealt);
    if (d.tricks.includes('trample') && moved > 1) for (const p of pathTo(r, s.at, h).slice(1, -1)) { const q = bandAt(b, p); if (q && q.side !== side) v += gain(q, blow(b, s, q, 'trample', p)); }
    if (d.tricks.includes('web')) v += t.done ? 0 : gain(s, threat(b, t, s)) >> 1;
    if (d.tricks.includes('venom')) v += gain(t, dealt >> 2);
    if ((!kills || braced) && !t.back && t.daze === 0 && !d.tricks.includes('terror') && !d.tricks.includes('swift')) {
      // (What strikes back is whoever is left of it; pikes strike first, all of them.)
      const left = braced ? 100 : Math.trunc(((pool(t) - Math.min(pool(t), dealt)) * 100) / pool(t));
      v -= Math.trunc((gain(s, blow(b, t, s, 'back')) * left) / 100);
    }
    // Whoever shoots cannot, with somebody beside it.
    if (hexDef(t.kind).shoots && !hexDef(t.kind).tricks.includes('close') && !kills) v += gain(s, threat(b, t, s)) >> 1;
    if (!d.tricks.includes('dart')) {
      let near = 0;
      for (const q of foes) if (q !== t && !q.done && distance(q.at, h) <= paceOf(q) + 1) near += gain(s, threat(b, q, s));
      v -= risk(h) + (near >> 3);
    } else v -= moved === 0 ? 0 : risk(s.at);
    // One who defends a wall does not go out of the gate for a small thing.
    if (b.holds === side && !inside(b, h) && b.ground[h] !== HG.Gate && b.ground.includes(HG.Gate)) v -= mine >> 3;
    out.push({ c: { t: 'hit', to: h, at: t.at }, v: v - (shot ? 0 : 0) });
  }
  // --- walls
  if (b.holds === 1 - side && d.breaks && b.ground.includes(HG.Gate)) {
    for (let w = 0; w < HEXES; w++) {
      if (b.wall[w]! <= 0) continue;
      const v = Math.trunc(total(b, side) / (b.ground[w] === HG.Gate ? 30 : 60));
      if (d.shoots) { if (!shot && mayShoot(b, s) && clearShot(b, s.at, w) && b.ground[w] === HG.Gate) out.push({ c: { t: 'shoot', at: w }, v }); }
      else for (const h of BESIDE[w]!) if (r.cost[h]! >= 0) out.push({ c: { t: 'hit', to: h, at: w }, v: v - risk(h) });
    }
  }
  return out;
}

/** Every hex a stack could stop on this turn, its own among them. */
function stops(r: Reach): number[] { const out: number[] = []; for (let h = 0; h < HEXES; h++) if (r.cost[h]! >= 0) out.push(h); return out; }

/** How many turns off a hex is, the ground between counted and whoever stands on it not. */
function far(b: Battle, s: Band, goals: readonly number[]): Int16Array {
  const d = new Int16Array(HEXES).fill(999), q: number[] = [], fly = hexDef(s.kind).fly;
  for (const g of goals) { d[g] = 0; q.push(g); }
  for (let i = 0; i < q.length; i++) for (const h of BESIDE[q[i]!]!) {
    const g = b.ground[h]!;
    if (g === HG.Rock || (!fly && (g === HG.Wall || (g === HG.Gate && s.side !== b.holds))) || (b.thorns[h]! > 0 && !fly)) continue;
    const k = d[q[i]!]! + (g === HG.Marsh && !fly ? 2 : 1);
    if (k < d[h]!) { d[h] = k; q.push(h); }
  }
  return d;
}

/** Where to go when nobody is in reach: toward the enemy, but not to stand where every one of them strikes first. */
function approach(b: Battle, s: Band): Cmd {
  const side = s.side, foes = b.bands.filter((t) => t.n > 0 && t.side !== side), r = reach(b, s);
  let goals = foes.map((t) => t.at), d = far(b, s, goals);
  // Shut out of a town: to the gate, and wait there for the ram, out of the ditch.
  if (d[s.at] === 999 && b.holds === 1 - side) { goals = b.ground.map((g, h) => (g === HG.Gate ? h : -1)).filter((h) => h >= 0); d = far(b, s, goals); }
  const pace = paceOf(s), hidden = b.holds === 1 - side && b.ground.includes(HG.Gate) && !hexDef(s.kind).fly;
  let best = s.at, most = -1e9;
  const mine = Math.trunc((pool(s) * worth(s.kind)) / hexDef(s.kind).hp);
  for (const h of stops(r)) {
    let near = 0;
    for (const t of foes) if (!hexDef(t.kind).shoots && distance(t.at, h) <= paceOf(t) + 1) near += gain(s, threat(b, t, s));
    let v = -Math.trunc((d[h]! * mine) / 14) - (near >> 2);
    if (b.ground[h] === HG.Woods) v += Math.trunc(mine / 30);
    if (b.ground[h] === HG.Ditch && side !== b.holds) v -= Math.trunc(mine / 8);
    if (hidden && d[h]! < 3) v -= Math.trunc(mine / 5);
    for (const sh of b.shells) if (distance(sh.at, h) <= 1) v -= Math.trunc(mine / 5);
    v = v * 100 - asSeen(side, h);
    if (v > most) [best, most] = [h, v];
  }
  void pace;
  return best === s.at ? { t: 'guard' } : { t: 'go', to: best };
}

/** What the captain does now. */
export function think(b: Battle): Cmd {
  const s = bandOf(b, b.now)!, side = s.side;
  if (b.backs[side]!.stance === 1 && losing(b, side)) return { t: 'flee' };
  const spell = spellToCast(b, side);
  if (spell) return spell.c;
  return turnFor(b, s);
}

function turnFor(b: Battle, s: Band): Cmd {
  const side = s.side, all = choices(b, s);
  let best: Pick | null = null;
  for (const p of all) if (!best || p.v > best.v || (p.v === best.v && order(side, p.c) < order(side, best.c))) best = p;
  const press = presses(b, side);
  if (best && (best.v > 0 || (press && best.v > -Math.trunc((pool(s) * worth(s.kind)) / (hexDef(s.kind).hp * 12))))) {
    // A shell is kept until everybody has had their turn: then nobody can step out from under it.
    if (hexDef(s.kind).tricks.includes('shell') && best.c.t === 'shoot' && !s.waited && b.bands.some((t) => t.n > 0 && t.side !== side && !t.done && !t.waited)) return { t: 'wait' };
    return best.c;
  }
  const foe = (t: Band) => t.n > 0 && t.side !== side;
  if (!s.waited && b.bands.some((t) => foe(t) && !t.done && !t.waited && !hexDef(t.kind).shoots)) return { t: 'wait' };
  if (!press || hexDef(s.kind).shoots) {
    // Those who shoot and have nobody to shoot at look for somewhere they can; everyone else stands on guard.
    if (hexDef(s.kind).shoots && !best && b.holds !== side) return approach(b, s);
    return { t: 'guard' };
  }
  return approach(b, s);
}

/** Of two things worth the same, the one a side would name first: the two ends of the field choose alike. */
const order = (side: number, c: Cmd): number => ('at' in c ? asSeen(side, c.at) : 0) * 100 + ('to' in c && c.to !== undefined ? asSeen(side, c.to) : 0);

/** A captain told to fall back does when half its host is gone, and more of its own than of the enemy's. */
function losing(b: Battle, side: number): boolean {
  const lost = (k: number): number => { let had = 0, left = 0; for (const s of b.bands) if (s.side === k && !s.called) { had += s.n0 * worth(s.kind); left += s.n * worth(s.kind); } return had === 0 ? 0 : Math.trunc(((had - left) * 100) / had); };
  const mine = lost(side);
  return mine >= 50 && lost(1 - side) < mine;
}

/** Fights a battle on to its end, or for so many rounds, with a captain on each side. */
export function play(b: Battle, rounds = 99): Battle {
  const until = b.round + rounds;
  for (let i = 0; b.over < 0 && b.round < until && i < 4000; i++) doing(b, think(b));
  return b;
}

/** How a battle stands for a side, in gold: what is left of it, less what is left of the other. */
function standing(b: Battle, side: number): number {
  let v = 0;
  for (const s of b.bands) if (alive(s) && !s.called) v += (s.side === side ? 1 : -1) * Math.trunc((pool(s) * worth(s.kind)) / hexDef(s.kind).hp);
  for (const k of [0, 1]) for (const w of b.backs[k]!.casters) v += (k === side ? 1 : -1) * w.mana * 6;
  if (b.over >= 0 && b.over < 2) v += (b.over === side ? 1 : -1) * 400;
  return v;
}

/**
 * The better head. The six likeliest things to do now, a wait and a stand among them, and the best spell or two:
 * each is tried on a copy of the battle, which is fought on for `rounds` rounds by captains; the one that leaves
 * its side best off is given.
 */
export function plan(b: Battle, rounds = 3): Cmd {
  const s = bandOf(b, b.now)!, side = s.side;
  if (b.backs[side]!.stance === 1 && losing(b, side)) return { t: 'flee' };
  const plain = think(b), tries: Cmd[] = [plain];
  const add = (c: Cmd) => { if (!tries.some((q) => JSON.stringify(q) === JSON.stringify(c))) tries.push(c); };
  if (plain.t === 'cast') add(turnFor(b, s));
  const all = choices(b, s).sort((p, q) => q.v - p.v || order(side, p.c) - order(side, q.c));
  for (const p of all.slice(0, 5)) add(p.c);
  if (!s.waited) add({ t: 'wait' });
  add({ t: 'guard' });
  add(approach(b, s));
  if (tries.length === 1) return plain;
  let best = plain, most = -1e15;
  for (const c of tries) {
    const q = copyBattle(b);
    if (act(q, c) !== '') continue;
    const v = standing(play(q, rounds), side);
    if (v > most) [best, most] = [c, v];
  }
  return best;
}
