// First-match hints: one short line at a time, the first time the moment for it comes. Each is shown once and
// remembered; "No more hints" stops them, and How to play turns them back on.
import { FACTIONS, RULES, def, isHall, isWorker, tierOpens } from '../sim/data';
import { hasBuilt } from '../sim/state';
import { K } from '../sim/types';
import type { Match } from './match';

interface Hint {
  id: string;
  mode: 'classic' | 'frenzy';
  /** When it is worth saying. */
  when: (m: Match) => boolean;
  text: (m: Match) => string;
}

const KEY = 'foothold.hints';

const mine = (m: Match) => m.g.players[m.me]!;
const faction = (m: Match) => FACTIONS[mine(m).faction];
const dino = (m: Match) => mine(m).faction === 'dino';
const halls = (m: Match) => m.g.ents.filter((e) => e.owner === m.me && isHall(e.kind)).length;
const soldiers = (m: Match) => m.g.ents.some((e) => e.owner === m.me && e.hp > 0 && !def(e.kind).building && !isWorker(e.kind) && e.kind !== K.Egg && !def(e.kind).hero);

const HINTS: Hint[] = [
  {
    id: 'workers', mode: 'classic', when: (m) => m.g.tick >= 30,
    text: (m) => dino(m)
      ? 'Your Gatherers bring in Blocks by themselves. Everything hatches from eggs at the Nest: hatch a few more Gatherers from the Hatch tab.'
      : `Your ${def(faction(m).worker).plural} bring in Blocks by themselves. Train a few more from the Train tab: a base has work for about a dozen.`,
  },
  {
    id: 'army', mode: 'classic', when: (m) => mine(m).blocks >= 160 && !hasBuilt(m.g, m.me, faction(m).first),
    text: (m) => dino(m)
      ? 'Time for an army. Build tab: pick the Den, drag its outline onto the nesting ground by your Nest, then Build. A Gatherer walks over and becomes it.'
      : `Time for an army. Build tab: pick the ${def(faction(m).first).name}, drag its outline onto the map, then Build.`,
  },
  {
    id: 'groups', mode: 'classic', when: soldiers,
    text: (m) => `New soldiers join Army 1, on the right, and walk to your ${m.heroName()}. Groups lets you send them to another army, or keep them in the Reserve to guard home. All picks up everyone at once.`,
  },
  {
    id: 'march', mode: 'classic', when: (m) => (m.hud.value.groups[0]?.count ?? 0) >= 4,
    text: () => 'Tap Army 1, then the map or the minimap, to send it. It fights what it meets on the way, and Fall back brings it home.',
  },
  {
    id: 'attacked', mode: 'classic', when: (m) => m.alerted('base') || m.alerted('workers'),
    text: () => "You're under attack. Tap an army, then Fall back, to bring it home; All, then Fall back, brings everyone. Whoever is in the Reserve goes to help by itself. Double-tap an army to jump to it.",
  },
  {
    id: 'camp', mode: 'classic', when: (m) => m.g.tick >= 1800 && (m.hud.value.groups[0]?.count ?? 0) >= 6 && m.g.camps.some((c) => c.taken === -1),
    text: () => 'Tin guards stand over toy chests around the map: the grey dots on the minimap. They keep to themselves until you send an army at them. Tap an army, then a camp: the chest pays Blocks, and your hero learns from the fight. Start with a small one.',
  },
  {
    id: 'flag', mode: 'classic', when: (m) => m.g.camps.some((c) => c.taken === m.me),
    text: () => `A Watchtower flies the flag of the last army to stand by it alone. Yours pays ${RULES.flagPay} Blocks every ${RULES.flagEvery / 10} seconds and shows you the country around it. Some have guards at their foot to clear first.`,
  },
  {
    id: 'expand', mode: 'classic', when: (m) => m.g.tick >= 3000 && halls(m) === 1,
    text: (m) => `A second base brings in more Blocks and raises your supply. Build a ${def(faction(m).hall).name} on another base site.`,
  },
  {
    id: 'hero2', mode: 'classic', when: (m) => m.hud.value.hire?.army === 1 && m.hud.value.hire.ok && halls(m) >= 2,
    text: (m) => `A second ${m.heroName()} can lead a second army. Tap Army 2's card to hire one. Heroes level up in battle, and their own army fights better near them.`,
  },
  {
    id: 'spare', mode: 'classic', when: (m) => m.g.tick >= 2400 && m.hud.value.workers > m.hud.value.work + 3,
    text: (m) => `More ${def(faction(m).worker).plural} than work for them. Tap their count at the top to recycle the spare ones: that frees their supply and gives back half their price.`,
  },
  {
    id: 'tier', mode: 'classic', when: (m) => m.hud.value.tier === 1 && hasBuilt(m.g, m.me, faction(m).first) && m.g.tick >= 900,
    text: (m) => `Your side starts at tier 1. Tier 2, the first button on the Tech tab, is studied at your ${def(faction(m).hall).name} and opens ${tierOpens(m.g.players[m.me]!.faction, 2)}. Tier 3 opens the rest.`,
  },
  {
    id: 'skill', mode: 'classic', when: (m) => m.hud.value.groups.some((gi) => (gi.leader?.picks ?? 0) > 0),
    text: () => 'A hero that gains a level picks one of two skills, for good: the choice is offered at the bottom of the screen, and waits for you. A star on an army\'s card means its hero has one to pick.',
  },
  {
    id: 'tech', mode: 'classic', when: (m) => hasBuilt(m.g, m.me, faction(m).lab),
    text: () => 'The Tech tab holds research in three pages, one a tier: its last button turns the page. Each item is studied at a building of its own. The unit guide, in the pause sheet, says what each one does.',
  },
  {
    id: 'pace', mode: 'classic', when: (m) => m.g.tick >= 1200,
    text: () => 'Too quick, or too slow? Pause, top right, also sets the speed.',
  },
  {
    id: 'fz-base', mode: 'frenzy', when: (m) => m.g.tick >= 30,
    text: () => 'Your base makes soldiers by itself, slowly at first. The Spawn tab unlocks more kinds and sets the mix.',
  },
  {
    id: 'fz-hero', mode: 'frenzy', when: (m) => m.g.tick >= 200,
    text: (m) => `Tap your ${m.heroName()}, then the map, to send it. Its abilities open at levels 1, 3 and 6: tap one, then the map if a ring shows.`,
  },
  {
    id: 'fz-tech', mode: 'frenzy', when: (m) => m.g.tick >= 600 && mine(m).blocks >= 250,
    text: () => 'Your two Collectors bring in the Blocks and sell the upgrades. Tap one, or the Tech tab, to buy.',
  },
  {
    id: 'fz-middle', mode: 'frenzy', when: (m) => m.g.tick >= 1800,
    text: () => 'Hold the Watchtower in the middle alone for more Blocks. From 10:00 it also keeps your base from crumbling.',
  },
];

interface Kept { seen: string[]; off: boolean }

function kept(): Kept {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Kept>;
    return { seen: Array.isArray(v.seen) ? v.seen : [], off: v.off === true };
  } catch {
    return { seen: [], off: false };
  }
}

function keep(k: Kept): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(k));
  } catch { /* remembered for this visit only */ }
}

export function hintsOn(): boolean {
  return !kept().off;
}

/** Turns hints on (from the start again) or off. */
export function setHints(on: boolean): void {
  keep(on ? { seen: [], off: false } : { ...kept(), off: true });
}

/** The hint to show now, if any: the first whose moment has come and that hasn't been seen. */
export function nextHint(m: Match): { id: string; text: string } | null {
  const k = kept();
  if (k.off) return null;
  for (const h of HINTS) {
    if (h.mode !== (m.frenzy ? 'frenzy' : 'classic') || k.seen.includes(h.id)) continue;
    if (h.when(m)) return { id: h.id, text: h.text(m) };
  }
  return null;
}

export function seenHint(id: string): void {
  const k = kept();
  if (!k.seen.includes(id)) keep({ ...k, seen: [...k.seen, id] });
}
