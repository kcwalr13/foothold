// A creature, looked at: a picture as large as the card allows, what it is made of, and who it is a match for.
// Whom it beats and whom it falls to is not anybody's opinion: it is read from battles the game fought with it
// (./lore.ts, made by lab/_lore.ts), gold for gold, and only of those that this realm has in it.
import { DWELLINGS, PEOPLES, PLAYABLE, people } from '../../realm/data';
import { ST } from '../../realm/types';
import { def } from '../../sim/data';
import { K, TILE } from '../../sim/types';
import { creatureIcon, creatureLarge } from './bits';
import type { RealmGame } from './game';
import { LORE } from './lore';

/** A line on each wild thing; a people's own say theirs where they are raised, and a dwelling's where they are hired. */
const WILD_SAYS: Readonly<Record<number, string>> = {
  [K.Goblin]: 'Small, spiteful, and never alone',
  [K.Brigand]: 'Bows and knives, on every road worth robbing',
  [K.Spider]: 'They come in numbers, at bows and pikes; a line of blades cuts them down',
  [K.Troll]: 'It throws rocks from further than a bow can answer, and a pike is its end',
  [K.Wraith]: 'It keeps old graves, and its touch goes through any armour',
  [K.HillGiant]: 'An Ogre and more: whoever stands close together, it flattens',
  [K.Wyvern]: 'On the wing, with a sting for one thing at a time',
  [K.Golem]: 'It holds a pass and shrugs off blades and arrows. It does not tire',
  [K.Wyrm]: 'It has slept on its hoard since before there were kings',
  [K.Lich]: 'It burns bows from further than they shoot, and its dead walk before it',
  [K.Skeleton]: 'The dead of old wars, in ranks still',
};

/** What is said of a creature: by the place that raises it, by the dwelling that hires it out, or by whoever met it in the wild. */
export function saysOf(kind: number): string {
  for (const f of PLAYABLE) {
    const P = PEOPLES[f]!, slot = P.creatures.findIndex((c) => c.kind === kind);
    if (slot >= 0) { const s = P.buildings.find((B) => B.dwelling === slot)!.says.replace(/^[^:]*: /, ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  }
  return DWELLINGS.find((d) => d.kind === kind)?.says ?? WILD_SAYS[kind] ?? '';
}

/** Whose it is, in a word or two. */
function folkOf(kind: number): string {
  for (const f of PLAYABLE) if (PEOPLES[f]!.creatures.some((c) => c.kind === kind)) return people(f).name.replace(/^the /, 'Of the ');
  return WILD_SAYS[kind] || kind === K.Wolf || kind === K.Ogre || kind === K.Harpy ? 'A wild thing' : 'For hire';
}

/** A bar for a number that runs from little to a great deal: by its logarithm, or the great ones would leave the rest nothing. */
const share = (v: number, lo: number, hi: number): string => `${Math.round(Math.max(6, Math.min(100, (100 * Math.log(v / lo)) / Math.log(hi / lo))))}%`;

export function CreatureCard({ m, kind }: { m: RealmGame; kind: number; rev: number }) {
  const u = def(kind as never), g = m.g, close = () => { m.creature.value = -1; };
  const perSecond = Math.round((u.dmg * 100) / Math.max(1, u.cooldown)) / 10, reach = u.melee ? 0 : Math.round((u.range * 10) / TILE) / 10;
  const armoured = u.cls === 1, flies = !!u.air, vs = u.vs;
  const marks: string[] = [];
  if (flies) marks.push('Flies: only what shoots can touch it');
  if (armoured) marks.push('Armoured');
  if (vs[1]! > vs[0]!) marks.push('Breaks armour');
  else if (vs[1]! <= 60) marks.push('Weak against armour');
  if (vs[2]! > 0 && !flies) marks.push('Reaches what flies');
  if (u.splash) marks.push('Strikes several at once');
  if (u.charge) marks.push('Charges');
  // Of whoever may be met in this realm: the two peoples, what is for hire here, and the wild.
  const met = new Set<number>([...g.sides.flatMap((s) => people(s.people).creatures.map((c) => c.kind as number)), ...g.towns.flatMap((t) => people(t.people).creatures.map((c) => c.kind as number)), ...g.sites.filter((s) => s.kind === ST.Dwelling).map((s) => DWELLINGS[s.tier % DWELLINGS.length]!.kind as number), K.Goblin, K.Wolf, K.Brigand, K.Ogre, ...(g.map.regions.length > 0 ? Object.keys(WILD_SAYS).map(Number) : [])]);
  const lore = LORE[kind], some = (a: readonly number[] = []) => a.filter((k) => met.has(k) && k !== K.Flak).slice(0, 6);
  const beats = some(lore?.beats), falls = some(lore?.falls), owner = [...g.sides].some((s) => people(s.people).creatures.some((c) => c.kind === kind)) ? m.me : -1;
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
          <div class="cc-stats">
            <span><i>Health</i><em><u style={{ width: share(u.hp, 18, 1800) }} /></em><b>{u.hp}</b></span>
            <span><i>Harm</i><em class="harm"><u style={{ width: share(Math.max(1, perSecond), 3, 60) }} /></em><b>{perSecond} a second</b></span>
            <span><i>Reach</i><em class="reach"><u style={{ width: reach > 0 ? share(reach, 0.8, 14) : '6%' }} /></em><b>{reach > 0 ? `${reach} tiles` : 'At arm’s length'}</b></span>
            <span><i>Pace</i><em class="pace"><u style={{ width: share(u.speed, 28, 130) }} /></em><b>{u.speed >= 90 ? 'Fast' : u.speed >= 66 ? 'Quick' : u.speed >= 50 ? 'Steady' : 'Slow'}</b></span>
          </div>
          {marks.length > 0 && <span class="cc-marks">{marks.map((s) => <i key={s}>{s}</i>)}</span>}
          {row('Beats, gold for gold', beats, 'good')}
          {row('Falls to', falls, 'bad')}
        </div>
      </div>
    </div>
  );
}
