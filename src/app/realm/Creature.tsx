// A creature, looked at: a picture as large as the card allows, what it is made of, and who it is a match for.
// Whom it beats and whom it falls to is not anybody's opinion: it is read from battles the game fought with it
// (./lore.ts, made by lab/_lore.ts), gold for gold, and only of those that this realm has in it.
import { K, betterOf, def, plainOf } from '../../kinds';
import { DWELLINGS, PEOPLES, PLAYABLE, levelSays, people } from '../../realm/data';
import { TRICKS, hexDef } from '../../hex/data';
import { ST } from '../../realm/types';
import { creatureIcon, creatureLarge } from './bits';
import type { RealmGame } from './game';
import { LORE } from './lore';

/** A line on each wild thing; a people's own say theirs where they are raised, and a dwelling's where they are hired. */
const WILD_SAYS: Readonly<Record<number, string>> = {
  [K.Goblin]: 'Small, spiteful, and never alone',
  [K.Brigand]: 'Bows and knives, on every road worth robbing',
  [K.Spider]: 'They come in numbers, and hold what they bite',
  [K.Troll]: 'Cut it down in one go, or cut it down again',
  [K.Wraith]: 'It keeps old graves, and its touch goes through any armour',
  [K.HillGiant]: 'An Ogre and more: nobody stands beside one for long',
  [K.Wyvern]: 'On the wing, with a sting that goes on hurting',
  [K.Golem]: 'It holds a pass and shrugs off blades and arrows. It does not tire',
  [K.Wyrm]: 'It has slept on its hoard since before there were kings',
  [K.Lich]: 'Those it kills get up again, on its side',
  [K.Skeleton]: 'The dead of old wars, in ranks still',
};

/** What is said of a creature: by the place that raises it, by the dwelling that hires it out, or by whoever met it in the wild. */
export function saysOf(kind: number): string {
  for (const f of PLAYABLE) {
    const P = PEOPLES[f]!, slot = P.creatures.findIndex((c) => c.kind === plainOf(kind));
    if (slot >= 0) { const s = levelSays(P.buildings.find((B) => B.dwelling === slot)!, plainOf(kind) === kind ? 1 : 2).replace(/^[^:]*: /, ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  }
  return DWELLINGS.find((d) => d.kind === kind)?.says ?? WILD_SAYS[kind] ?? '';
}

/** Whose it is, in a word or two. */
function folkOf(kind: number): string {
  for (const f of PLAYABLE) if (PEOPLES[f]!.creatures.some((c) => c.kind === plainOf(kind))) return people(f).name.replace(/^the /, 'Of the ');
  return WILD_SAYS[kind] || kind === K.Wolf || kind === K.Ogre || kind === K.Harpy ? 'A wild thing' : 'For hire';
}

/** A bar for a number that runs from little to a great deal: by its logarithm, or the great ones would leave the rest nothing. */
const share = (v: number, lo: number, hi: number): string => `${Math.round(Math.max(6, Math.min(100, (100 * Math.log(v / lo)) / Math.log(hi / lo))))}%`;

export function CreatureCard({ m, kind }: { m: RealmGame; kind: number; rev: number }) {
  const u = def(kind), d = hexDef(kind), g = m.g, close = () => { m.creature.value = -1; };
  const marks: string[] = [];
  if (d.shoots) marks.push('Shoots');
  if (d.fly) marks.push('Flies');
  if (d.great) marks.push(kind === K.Knight || kind === K.Paladin || kind === K.Runner ? 'Mounted: pikes are its bane' : 'A great beast: pikes are its bane');
  if (d.breaks) marks.push('Breaks walls');
  // Of whoever may be met in this realm: the two peoples, what is for hire here, and the wild.
  const met = new Set<number>([...g.sides.flatMap((s) => people(s.people).creatures.map((c) => c.kind as number)), ...g.towns.flatMap((t) => people(t.people).creatures.map((c) => c.kind as number)), ...g.sites.filter((s) => s.kind === ST.Dwelling).map((s) => DWELLINGS[s.tier % DWELLINGS.length]!.kind as number), K.Goblin, K.Wolf, K.Brigand, K.Ogre, ...(g.map.regions.length > 0 ? Object.keys(WILD_SAYS).map(Number) : [])]);
  const lore = LORE[kind], some = (a: readonly number[] = []) => a.filter((k) => met.has(k)).slice(0, 6);
  const beats = some(lore?.best), falls = some(lore?.worst), owner = [...g.sides].some((s) => people(s.people).creatures.some((c) => c.kind === plainOf(kind))) ? m.me : -1;
  const other = betterOf(kind) ?? (plainOf(kind) !== kind ? plainOf(kind) : undefined);
  const row = (label: string, a: readonly number[], cls: string) => a.length > 0 && (
    <div class={`cc-vs ${cls}`}>
      <span class="r-lbl">{label}</span>
      <span class="cc-row">{a.map((k) => <button key={k} class="cc-foe" aria-label={`About ${def(k as never).plural}`} onClick={() => { m.creature.value = k; }}><img src={creatureIcon(k, -1)} alt="" /><small>{def(k as never).plural}</small></button>)}</span>
    </div>
  );
  return (
    <div class="r-veil cc-veil" onClick={close}>
      <div class="r-card cc" role="dialog" aria-label={u.plural} onClick={(e) => e.stopPropagation()}>
        <div class="cc-stage"><img key={kind} src={creatureLarge(kind, owner)} alt="" /></div>
        <div class="cc-body">
          <div class="cc-head"><span><b class="r-title">{u.name}</b><small class="r-sub">{folkOf(kind)}</small></span><button class="r-btn r-x" aria-label="Put this away" onClick={close}>✕</button></div>
          <p>{saysOf(kind)}.</p>
          {d.tricks.map((k) => <p key={k} class="cc-trick"><b>{TRICKS[k].name}.</b> {TRICKS[k].says}.</p>)}
          <div class="cc-stats">
            <span><i>Health</i><em><u style={{ width: share(d.hp, 18, 1800) }} /></em><b>{d.hp}</b></span>
            <span><i>Harm</i><em class="harm"><u style={{ width: share(d.dmg, 8, 700) }} /></em><b>{d.dmg} a blow</b></span>
            <span><i>Armour</i><em class="reach"><u style={{ width: `${Math.max(4, d.armour * 2)}%` }} /></em><b>{d.armour > 0 ? `${d.armour}% less harm` : 'None'}</b></span>
            <span><i>Pace</i><em class="pace"><u style={{ width: `${d.pace * 10}%` }} /></em><b>{d.pace} hexes</b></span>
          </div>
          {marks.length > 0 && <span class="cc-marks">{marks.map((s) => <i key={s}>{s}</i>)}</span>}
          {other !== undefined && (
            <button class="cc-form" aria-label={`About ${def(other).plural}`} onClick={() => { m.creature.value = other; }}>
              <img src={creatureIcon(other, owner)} alt="" /><span><small>{other > kind ? 'Its better form' : 'Made over from'}</small><b>{def(other).plural}</b></span>
            </button>
          )}
          {row('Best against', beats, 'good')}
          {row('Worst against', falls, 'bad')}
        </div>
      </div>
    </div>
  );
}
