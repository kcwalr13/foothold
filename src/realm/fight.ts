// Where the slow game meets the battlefield: a fight between armies is staged on the rules engine
// (src/sim/battle.ts), played to its end, and read back as who is left.
import { SK, worth } from '../sim/data';
import { createBattle, groupsOf, survivors, type BattleSide } from '../sim/battle';
import type { Game } from '../sim/state';
import { step } from '../sim/step';
import { REALM, SPELLS, classOf } from './data';
import { copyArmy, worthOf } from './state';
import type { FightSeat, FightSetup, Stack } from './types';

function sideOf(s: FightSeat): BattleSide {
  return {
    faction: s.people, weapons: s.arms, armour: s.arms, towers: s.towers, ...(s.honed && s.honed.length > 0 ? { honed: s.honed } : {}),
    // On a battlefield a hero's Offence, Defence and Vitality count. The rest of what it knows is for the road.
    parts: s.parts.map((pt) => ({
      army: pt.army,
      hero: pt.lead ? {
        kind: pt.lead.kind, lvl: pt.lead.lvl, spec: pt.lead.who === undefined ? 0 : classOf(pt.lead.kind, pt.lead.who).spec,
        // The spell it has ready, if that is one that strikes: the battlefield casts it.
        strike: pt.cast === undefined ? 0 : SPELLS[pt.cast]?.strike ?? 0,
        skills: [pt.lead.skills[SK.offence] ?? 0, pt.lead.skills[SK.defence] ?? 0, 0, 0, 0, 0, 0, pt.lead.skills[SK.vitality] ?? 0],
      } : undefined,
    })),
  };
}

/** Stands a fight on the battlefield, ready to be stepped. */
export function stage(setup: FightSetup): Game {
  return createBattle(setup.seed, [sideOf(setup.seats[0]), sideOf(setup.seats[1])]);
}

export interface Outcome {
  winner: number;
  ticks: number;
  fled: boolean;
  after: [Stack[], Stack[]];
  /** Who is left of each company, in the order of each seat's `parts`. */
  parts: [Stack[][], Stack[][]];
}

/**
 * Whether a seat that has been told to fall back does so now: it has lost half of what it brought, and more of
 * its own than it has cost the other side. Looked at once a second.
 */
function fallsBack(g: Game, setup: FightSetup, seat: number): boolean {
  const s = setup.seats[seat]!;
  if (s.stance !== 1 || s.hero < 0 || g.tick < 30 || g.tick % 10 !== 0) return false;
  const lost = (k: number) => {
    const had = worthOf(setup.seats[k]!.army);
    return had === 0 ? 0 : Math.trunc(((had - worthOf(survivors(g, k))) * 100) / had);
  };
  return lost(seat) >= 50 && lost(1 - seat) < lost(seat);
}

/** Has the fight ended as of this tick, and how? The screen asks this as it replays one; `fought` as it runs one. */
export function ended(g: Game, setup: FightSetup): { winner: number; fled: boolean } | null {
  if (g.winner !== -1) return { winner: g.winner === -2 ? -1 : g.winner, fled: false };
  // Looked at seat 0 first only in name: if both would go, both go, and nobody has won.
  const a = fallsBack(g, setup, 0), b = fallsBack(g, setup, 1);
  if (a || b) return { winner: a && b ? -1 : a ? 1 : 0, fled: true };
  if (g.tick >= REALM.fightTicks) return { winner: -1, fled: false };
  return null;
}

/**
 * Fights already fought, by who was seated: a battle has no dice (its seed changes nothing, which a test holds
 * it to), so the same two seats are the same fight, and a ruler weighing its mornings asks about the same
 * fights day after day. The newest few hundred are kept.
 */
const FOUGHT = new Map<string, Outcome>();
const again = (o: Outcome): Outcome => ({
  winner: o.winner, ticks: o.ticks, fled: o.fled, after: [copyArmy(o.after[0]), copyArmy(o.after[1])],
  parts: [o.parts[0].map(copyArmy), o.parts[1].map(copyArmy)],
});

/** Fights a staged battle to its end. */
export function fought(setup: FightSetup): Outcome {
  const key = JSON.stringify(setup.seats), known = FOUGHT.get(key);
  if (known) return again(known);
  const out = fight(setup);
  if (FOUGHT.size >= 400) FOUGHT.delete(FOUGHT.keys().next().value!);
  FOUGHT.set(key, out);
  return again(out);
}

function fight(setup: FightSetup): Outcome {
  const g = stage(setup);
  let end = ended(g, setup);
  while (!end) {
    step(g);
    end = ended(g, setup);
  }
  const byPart = (k: number): Stack[][] => {
    const parts = setup.seats[k]!.parts, groups = groupsOf(parts.map((pt) => ({ army: pt.army, hero: pt.lead })));
    // Companies without a hero fought as one: what is left of them goes back to the first, in what it brought.
    let loose: Stack[] | null = null;
    return parts.map((pt, i) => {
      if (groups[i]! < 3) return copyArmy(survivors(g, k, groups[i]!));
      loose ??= copyArmy(survivors(g, k, 3));
      const mine: Stack[] = [];
      for (const st of pt.army) {
        const had = loose.find((s) => s.kind === st.kind);
        const n = Math.min(st.n, had?.n ?? 0);
        if (had) had.n -= n;
        if (n > 0) mine.push({ kind: st.kind, n });
      }
      return mine;
    });
  };
  return { winner: end.winner, ticks: g.tick, fled: end.fled, after: [copyArmy(survivors(g, 0)), copyArmy(survivors(g, 1))], parts: [byPart(0), byPart(1)] };
}

/** What the fallen of an army were worth: what its foe's hero learns from. */
export function fallenWorth(before: readonly Stack[], after: readonly Stack[]): number {
  let w = 0;
  for (const s of before) w += worth(s.kind) * Math.max(0, s.n - (after.find((a) => a.kind === s.kind)?.n ?? 0));
  return w;
}
