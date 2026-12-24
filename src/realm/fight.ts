// Where the slow game meets the battlefield: a fight between armies is begun on the hex field (src/hex), fought
// there by whoever commands, and read back as who is left.
import { betterOf, worth } from '../kinds';
import { SK, SPECS } from './skills';
import { bare, copyBattle } from '../hex/battle';
import { play } from '../hex/captain';
import { HEXR, HEX_SPELLS } from '../hex/data';
import { begin, leftOf, type HexSetup } from '../hex/field';
import type { Backing, Battle, Caster, Ev } from '../hex/types';
import { REALM, SPELLS, classOf } from './data';
import { copyArmy } from './state';
import { loreOf } from './lore';
import { FIELD_CAPS, gains, treeOf } from './trees';
import type { FightPart, FightSeat, FightSetup, Outcome, Stack } from './types';

/** Percent harder a kind hits that an order or a guild has honed. */
const HONED = 15;
/** What is said of a kind is true of its better form as well: a Knight's banner is over Men-at-arms as over Swordsmen. */
const forms = (k: number): number[] => { const up = betterOf(k); return up === undefined ? [k] : [k, up]; };

/**
 * What a seat brings to a battle beside its soldiers. Heroes that stand together fight as one host: the best
 * Offence and the best Defence among them count for everyone, and so does the best level; each class's gift
 * counts for its kinds whoever leads them; and any of them casts the round's spell.
 */
export function backingOf(s: FightSeat): Backing {
  const leads = s.parts.flatMap((pt) => (pt.lead ? [{ hero: pt.hero, ...pt.lead }] : []));
  const best = (f: (l: (typeof leads)[number]) => number): number => leads.reduce((m, l) => Math.max(m, f(l)), 0);
  const learnt: { dmg: Record<number, number>; reach: Record<number, number> } = { dmg: {}, reach: {} };
  const back = bare(s.stance), lvl = best((l) => l.lvl), L = loreOf(s.lore), arms = s.arms + L.arms;
  back.hit = best((l) => 4 * (l.skills[SK.offence] ?? 0)) + HEXR.armsHit * arms + HEXR.lvlHit * lvl + L.hit;
  back.ward = best((l) => 3 * (l.skills[SK.defence] ?? 0)) + HEXR.armsWard * arms + HEXR.lvlWard * lvl + L.ward;
  const caps = new Set<string>();
  for (const l of leads) {
    // What its own tree has taught it: its kinds harder still, its shooters further, and its capstones.
    const cls = classOf(l.kind, l.who ?? 0).spec, got = l.ranks ? gains(cls, l.ranks) : undefined;
    if (got) {
      for (const c of got.caps) if (FIELD_CAPS.includes(c)) caps.add(c);
      for (const k of treeOf(cls).kinds.flatMap(forms)) {
        if (got.dmg > 0) learnt.dmg[k] = Math.max(learnt.dmg[k] ?? 0, got.dmg);
        if (got.reach > 0) learnt.reach[k] = Math.max(learnt.reach[k] ?? 0, got.reach);
      }
    }
    const spec = SPECS[l.who === undefined ? 0 : classOf(l.kind, l.who).spec];
    if (!spec) continue;
    for (const k of spec.kinds.flatMap(forms)) {
      if (spec.dmg > 0) back.gifts[k] = Math.max(back.gifts[k] ?? 0, spec.dmg);
      if (spec.reach > 0) back.reach[k] = Math.max(back.reach[k] ?? 0, spec.reach);
    }
  }
  for (const [k, n] of Object.entries(learnt.dmg)) back.gifts[Number(k)] = (back.gifts[Number(k)] ?? 0) + n;
  for (const [k, n] of Object.entries(learnt.reach)) back.reach[Number(k)] = (back.reach[Number(k)] ?? 0) + n;
  // What its whole realm has learnt: its kinds harder, further, quicker; walls and towers; the first move; cheaper spells.
  for (const [k, n] of Object.entries(L.dmg)) for (const q of forms(Number(k))) back.gifts[q] = (back.gifts[q] ?? 0) + n;
  for (const [k, n] of Object.entries(L.reach)) for (const q of forms(Number(k))) back.reach[q] = (back.reach[q] ?? 0) + n;
  if (s.lore) {
    const quick: Record<number, number> = {};
    for (const [k, n] of Object.entries(L.pace)) for (const q of forms(Number(k))) quick[q] = n;
    back.lore = { towers: L.towers, breach: L.breach, stone: L.stone, archers: L.archers, eager: L.eager, thrift: L.thrift, quick };
  }
  if (caps.size > 0) back.caps = [...caps].sort();
  for (const k of (s.honed ?? []).flatMap(forms)) back.gifts[k] = (back.gifts[k] ?? 0) + HONED;
  back.casters = leads.map((l): Caster => ({ hero: l.hero, lvl: l.lvl + REALM.sorceryLvl * (l.skills[SK.sorcery] ?? 0) + L.words, mana: l.mana ?? 0, spells: (l.spells ?? []).map((i) => SPELLS[i]?.key ?? '').filter((k) => HEX_SPELLS[k] !== undefined) }));
  return back;
}

export function fieldOf(setup: FightSetup): HexSetup {
  const [a, b] = setup.seats, holds = a.walls > 0 ? 0 : b.walls > 0 ? 1 : -1;
  return {
    place: setup.place, ground: setup.ground, biome: setup.biome, first: setup.first, holds, walls: Math.max(a.walls, b.walls),
    sides: [{ army: a.army, back: backingOf(a), wild: a.owner < 0 }, { army: b.army, back: backingOf(b), wild: b.owner < 0 }],
  };
}

/** Stands a fight on the battlefield: it is somebody's turn when this returns. */
export const stage = (setup: FightSetup, evs?: Ev[]): Battle => begin(fieldOf(setup), evs);

/** Shares who is left of a host out among the companies it was made of, each by what it brought of every kind. */
function shared(parts: readonly FightPart[], left: readonly Stack[]): Stack[][] {
  const out: Stack[][] = parts.map(() => []);
  for (const st of left) {
    const had = parts.map((pt) => pt.army.reduce((n, s) => n + (s.kind === st.kind ? s.n : 0), 0)), all = had.reduce((a, b) => a + b, 0);
    if (all === 0) {
      out[0]?.push({ kind: st.kind, n: st.n });
      continue;
    }
    // Whole ones first, and the odd ones to whoever is owed the biggest part of one (the first of two owed the same).
    const get = had.map((n) => Math.trunc((n * st.n) / all));
    let odd = st.n - get.reduce((a, b) => a + b, 0);
    for (const i of had.map((_, k) => k).sort((p, q) => ((had[q]! * st.n) % all) - ((had[p]! * st.n) % all) || p - q)) {
      if (odd <= 0) break;
      if (had[i]! === 0) continue;
      get[i]!++;
      odd--;
    }
    get.forEach((n, i) => { if (n > 0) out[i]!.push({ kind: st.kind, n }); });
  }
  return out;
}

/** How a battle that is over came out, in the realm's terms. */
export function outcomeOf(setup: FightSetup, b: Battle): Outcome {
  const field = fieldOf(setup), after: [Stack[], Stack[]] = [leftOf(b, 0, field), leftOf(b, 1, field)];
  const spent = (k: number): number[] => {
    const casters = b.backs[k]!.casters;
    let i = 0;
    return setup.seats[k]!.parts.map((pt) => (pt.lead ? (pt.lead.mana ?? 0) - (casters[i++]?.mana ?? 0) : 0));
  };
  return {
    winner: b.over === 0 || b.over === 1 ? b.over : -1, rounds: b.round, fled: b.fled, after,
    parts: [shared(setup.seats[0].parts, after[0]), shared(setup.seats[1].parts, after[1])], spent: [spent(0), spent(1)],
  };
}

/**
 * Fights already fought, by what they were made from: a battle has no dice, so the same setup is the same fight,
 * and a ruler weighing its mornings asks about the same fights day after day. The newest few hundred are kept.
 */
const FOUGHT = new Map<string, Outcome>();
const again = (o: Outcome): Outcome => ({
  winner: o.winner, rounds: o.rounds, fled: o.fled, after: [copyArmy(o.after[0]), copyArmy(o.after[1])],
  parts: [o.parts[0].map(copyArmy), o.parts[1].map(copyArmy)], spent: [[...o.spent[0]], [...o.spent[1]]],
});

/** Fights a battle to its end with a captain on each side: what a forecast says, and what "fight it for me" does. */
export function fought(setup: FightSetup): Outcome {
  const key = JSON.stringify(setup), known = FOUGHT.get(key);
  if (known) return again(known);
  const out = outcomeOf(setup, play(stage(setup)));
  if (FOUGHT.size >= 400) FOUGHT.delete(FOUGHT.keys().next().value!);
  FOUGHT.set(key, out);
  return again(out);
}

/** A battle in progress, handed over to the captains: how it would end from here. */
export const finish = (setup: FightSetup, b: Battle): Outcome => outcomeOf(setup, play(copyBattle(b)));

/** What the fallen of an army were worth: what its foe's hero learns from. */
export function fallenWorth(before: readonly Stack[], after: readonly Stack[]): number {
  let w = 0;
  for (const s of before) w += worth(s.kind) * Math.max(0, s.n - (after.find((a) => a.kind === s.kind)?.n ?? 0));
  return w;
}
