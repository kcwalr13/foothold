// The fairness checks. If the rules and the opponent treat the two ends of the map alike, then
//  1. a match in which both sides run the same opponent with the same dice stays an exact mirror image
//     of itself for ever, and
//  2. any match, replayed with the two opponents in each other's seats, is the same match turned half a
//     circle: same length, same winner, every unit in the mirror-image spot on every tick.
// Prints the first tick at which either stops being true, and what differs.
// Run: npx tsx lab/fair.ts            (a mirror for each of the six plans of each faction, then eighteen seat swaps)
//      npx tsx lab/fair.ts mirror [plan] [ticks]
//      npx tsx lab/fair.ts swap [matches] [ticks]
import { Bot, SCHEMES, type BotOptions, type Scheme } from '../src/ai/bot';
import { FACTION_LIST, def } from '../src/sim/data';
import { CLASSIC_MAPS, classicMap } from '../src/sim/map';
import { createGame, schedule } from '../src/sim/state';
import { step } from '../src/sim/step';
import { makeView } from '../src/sim/view';
import { TILE, type Faction } from '../src/sim/types';
import { mmss } from './match';

export function firstBreak(scheme: Scheme, maxTicks: number, dice = 99, faction: Faction = 'green', map = 'twin'): { tick: number; detail: string[] } {
  const g = createGame(1, classicMap(map), [faction, faction]);
  const W = g.map.w * TILE, H = g.map.h * TILE;
  const opts: BotOptions = { scheme, dice, faction, foe: faction };
  const bots = [new Bot(0, 1, opts), new Bot(1, 1, opts)];
  // The two bots think on the same ticks only if they share a phase, which the shared dice give them.
  while (g.winner === -1 && g.tick < maxTicks) {
    for (const bot of bots) for (const cmd of bot.think(makeView(g, bot.p))) schedule(g, cmd);
    step(g);
    const key = (kind: number, x: number, y: number, hp: number, extra: number) => `${kind}:${x}:${y}:${hp}:${extra}`;
    const mine = new Map<string, number>();
    for (const e of g.ents) if (e.owner === 0) mine.set(key(e.kind, e.x, e.y, e.hp, e.carry), (mine.get(key(e.kind, e.x, e.y, e.hp, e.carry)) ?? 0) + 1);
    const odd: string[] = [];
    for (const e of g.ents) {
      if (e.owner !== 1) continue;
      const k = key(e.kind, W - e.x, H - e.y, e.hp, e.carry);
      const n = mine.get(k) ?? 0;
      if (n > 0) mine.set(k, n - 1);
      else odd.push(`side 1 has a ${def(e.kind).name} at ${(e.x / TILE).toFixed(2)},${(e.y / TILE).toFixed(2)} hp ${e.hp} whose mirror image (${((W - e.x) / TILE).toFixed(2)},${((H - e.y) / TILE).toFixed(2)}) side 0 lacks`);
    }
    for (const [k, n] of mine) if (n > 0) odd.push(`side 0 has ${k} (kind:x:y:hp:load) with no mirror image`);
    const p0 = g.players[0]!, p1 = g.players[1]!;
    if (p0.blocks !== p1.blocks || p0.gas !== p1.gas) odd.push(`Blocks ${p0.blocks} and ${p1.blocks}, Batteries ${p0.gas} and ${p1.gas}`);
    if (odd.length > 0) return { tick: g.tick, detail: odd.slice(0, 6) };
  }
  return { tick: -1, detail: [`still a mirror after ${mmss(g.tick)}${g.winner >= 0 ? ` (winner ${g.winner})` : ''}`] };
}

/**
 * Plays `a` against `b`, and at the same time `b` against `a`, each opponent keeping its own dice.
 * Returns the first tick at which the second match is not the first turned half a circle, or -1.
 */
export function seatSwap(
  a: BotOptions, b: BotOptions, seed: number, maxTicks: number, fa: Faction = 'green', fb: Faction = 'green', map = 'twin',
): { tick: number; ticks: number; winner: number; detail: string[] } {
  const X = createGame(seed, classicMap(map), [fa, fb]), Y = createGame(seed, classicMap(map), [fb, fa]);
  const W = X.map.w * TILE, H = X.map.h * TILE;
  const A = { ...a, faction: fa, foe: fb }, B = { ...b, faction: fb, foe: fa };
  const bx = [new Bot(0, seed, A), new Bot(1, seed, B)], by = [new Bot(0, seed, B), new Bot(1, seed, A)];
  while (X.winner === -1 && X.tick < maxTicks) {
    for (const bot of bx) for (const cmd of bot.think(makeView(X, bot.p))) schedule(X, cmd);
    for (const bot of by) for (const cmd of bot.think(makeView(Y, bot.p))) schedule(Y, cmd);
    step(X);
    step(Y);
    const there = new Map<string, number>();
    for (const e of X.ents) {
      if (e.owner < 0) continue;
      const k = `${e.owner === 0 ? 'first' : 'second'} opponent's ${def(e.kind).name} at ${e.x},${e.y} hp ${e.hp} load ${e.carry}`;
      there.set(k, (there.get(k) ?? 0) + 1);
    }
    const odd: string[] = [];
    for (const e of Y.ents) {
      if (e.owner < 0) continue;
      const k = `${e.owner === 1 ? 'first' : 'second'} opponent's ${def(e.kind).name} at ${W - e.x},${H - e.y} hp ${e.hp} load ${e.carry}`;
      const n = there.get(k) ?? 0;
      if (n > 0) there.set(k, n - 1);
      else odd.push(`only with seats swapped: ${k}`);
    }
    for (const [k, n] of there) if (n > 0) odd.push(`only as first seated: ${k}`);
    if (X.winner !== (Y.winner < 0 ? Y.winner : 1 - Y.winner)) odd.push(`winner ${X.winner} and, swapped, ${Y.winner}`);
    if (odd.length > 0) return { tick: X.tick, ticks: X.tick, winner: X.winner, detail: odd.slice(0, 6) };
  }
  return { tick: -1, ticks: X.tick, winner: X.winner, detail: [] };
}

if (process.argv[1]?.endsWith('fair.ts')) {
  // --map=roads (or twin, cross) checks one map; every Classic map otherwise.
  const only = process.argv.find((a) => a.startsWith('--map='))?.slice(6);
  const maps = CLASSIC_MAPS.map((m) => m.id).filter((id) => !only || id === only);
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const mode = args[0] ?? 'all';
  if (mode !== 'swap') {
    const plans = (args[1] ? [args[1]] : SCHEMES) as Scheme[];
    const ticks = Number(args[2] ?? 9000);
    // --faction=knight checks one faction's mirrors; every faction's otherwise.
    const onlyF = process.argv.find((a) => a.startsWith('--faction='))?.slice(10);
    for (const map of maps) for (const faction of FACTION_LIST.filter((f) => !onlyF || f === onlyF)) for (const plan of plans) {
      const r = firstBreak(plan, ticks, 99, faction, map);
      console.log(`mirror ${map} ${faction} ${plan}: ${r.tick < 0 ? r.detail[0] : `breaks at ${mmss(r.tick)} (tick ${r.tick})`}`);
      if (r.tick >= 0) for (const d of r.detail) console.log('   ' + d);
    }
  }
  if (mode !== 'mirror') {
    const n = Number(mode === 'swap' ? args[1] ?? 27 : 27), ticks = Number(mode === 'swap' ? args[2] ?? 12000 : 12000);
    let same = 0;
    for (let i = 0; i < n; i++) {
      // The six plans meet each other in turn; every third match is against a one-trick or an Easy opponent.
      const a: BotOptions = { scheme: SCHEMES[i % 6]!, dice: 1000 + i };
      const b: BotOptions = { scheme: SCHEMES[(i * 5 + 1 + Math.floor(i / 6)) % 6]!, dice: 2000 + i };
      // The first six are Green against Green as before; then Dino against Green, and Dino against Dino; then the
      // Castle Knights against the Green Army, against the Dino Pack, and against themselves, three matches each.
      const fa: Faction = i < 6 ? 'green' : i < 18 ? 'dino' : 'knight', fb: Faction = i < 12 ? 'green' : i < 18 ? 'dino' : (['green', 'dino', 'knight'] as const)[Math.floor((i - 18) / 3) % 3]!;
      if (i % 3 === 2) Object.assign(b, i % 2 === 0 && fb === 'green' ? { trick: (['tanks', 'gunships', 'turtle'] as const)[Math.floor(i / 3) % 3] } : { level: 0 });
      // The maps take turns.
      const map = maps[i % maps.length]!;
      const r = seatSwap(a, b, 50 + i, ticks, fa, fb, map);
      const name0 = (o: BotOptions) => `${o.trick ?? o.scheme}${o.level === 0 ? ' (Easy)' : ''}`;
      const name = (o: BotOptions) => `${o === a ? fa : fb} ${name0(o)}`;
      if (r.tick < 0) same++;
      console.log(`swap ${map} ${name(a)} v ${name(b)}: ${r.tick < 0 ? `the same match to ${mmss(r.ticks)}${r.winner >= 0 ? `, won by the ${r.winner === 0 ? 'first' : 'second'}` : ', unfinished'}` : `differs from ${mmss(r.tick)} (tick ${r.tick})`}`);
      for (const d of r.detail) console.log('   ' + d);
    }
    console.log(`${same} of ${n} seat-swapped matches are the same match`);
  }
}
