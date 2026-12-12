// The unit guide: every unit of both factions, its toy in your colour and the opponent's, what it does, what it
// beats and what beats it, with its numbers read from the game's own data, so the guide can never go stale.
import { useState } from 'preact/hooks';
import { ABILITIES, FACTIONS, FACTION_LIST, FRENZY, FRENZY_FACTIONS, GUARDS, RULES, SKILLS, SKILL_PICKS, UNLOCK, WORK, def, heroDmg, heroHp, heroPrice, isTier, leaderDmg, leaderHp, researchCost, techBlurb } from '../sim/data';
import { C, K, type Faction, type Kind } from '../sim/types';
import { toyIcon } from './icons';
import { UnitIcon } from './Hud';

const an = (name: string) => `${'AEIOU'.includes(name[0]!) ? 'an' : 'a'} ${name}`;

/** What a unit is for, in words: the design doc's unit tables, said the way a player would. */
interface Words {
  job: string;
  beats: string;
  beatenBy: string;
  /** In Frenzy, where there are no Workers to raid, when that changes what it beats. */
  frenzyBeats?: string;
}

const WORDS: Partial<Record<Kind, Words>> = {
  [K.Worker]: { job: 'Hauls Blocks and Batteries, and puts up buildings.', beats: 'Nothing: keep it out of fights.', beatenBy: 'Raiders: Runners, Gunships, Raptors and Pteros.' },
  [K.Trooper]: { job: 'Cheap rifle infantry that shoots ground and air.', beats: 'Runners, Lancers and Gunships.', beatenBy: 'Tanks, Mortars and Juggernauts: armour and splash.' },
  [K.Lancer]: { job: 'Anti-armour infantry with slow, heavy shots.', beats: 'Tanks, Juggernauts, Turrets and buildings.', beatenBy: 'Troopers and other light units.' },
  [K.Runner]: { job: 'Fast raider and scout.', beats: 'Workers, Lancers and Mortars.', beatenBy: 'Troopers, Tanks and Turrets.', frenzyBeats: 'Lancers and Mortars.' },
  [K.Tank]: { job: 'Line-breaker with a splash cannon.', beats: 'Crowds of infantry.', beatenBy: 'Lancers and Gunships.' },
  [K.Mortar]: { job: 'Long-range splash. Fires only after standing still a moment, and can’t hit what is close.', beats: 'Massed infantry, Turrets and buildings.', beatenBy: 'Runners, Tanks and flyers.' },
  [K.Flak]: { job: 'Anti-air escort for the army.', beats: 'Gunships and Pteros.', beatenBy: 'Every ground unit: it can only shoot up.' },
  [K.Gunship]: { job: 'Flying raider that crosses walls and cliffs.', beats: 'Tanks, Juggernauts and Workers.', beatenBy: 'Flak Tracks, massed Troopers and Turrets.', frenzyBeats: 'Tanks and Juggernauts.' },
  [K.Jugger]: { job: 'Late-game heavy.', beats: 'Light and armoured units alike.', beatenBy: 'Massed Lancers and flyers.' },
  [K.Bayonet]: { job: 'Tough, cheap foot soldier that fights hand to hand.', beats: 'Light units it can reach.', beatenBy: 'Splash, Turrets, and flyers: it can’t touch them.' },
  [K.Captain]: { job: 'Your hero: a rifle, steady at range, and three abilities.', beats: 'Whatever its abilities catch bunched up.', beatenBy: 'Being caught alone.' },
  [K.Gatherer]: { job: 'Hauls Blocks and Batteries, and becomes buildings.', beats: 'Nothing: keep it out of fights.', beatenBy: 'Raiders: Runners, Gunships, Raptors and Pteros.' },
  [K.Raptor]: { job: 'Cheap, fast biter.', beats: 'Lancers, Mortars and Workers.', beatenBy: 'Splash, Turrets and flyers.', frenzyBeats: 'Lancers and Mortars.' },
  [K.Spitter]: { job: 'Spits at ground and air from range.', beats: 'Flyers and light units.', beatenBy: 'Splash, armour, and Raptors up close.' },
  [K.Horn]: { job: 'Charging front line.', beats: 'Light units and buildings.', beatenBy: 'Lancers and flyers.' },
  [K.Ptero]: { job: 'Fast flying raider that fights air and ground.', beats: 'Workers, other flyers, slow shooters, and anything that can’t shoot up.', beatenBy: 'Troopers, Spitters, Flak Tracks and Turrets.', frenzyBeats: 'Other flyers, slow shooters, and anything that can’t shoot up.' },
  [K.Bronto]: { job: 'Slow, huge wall-breaker with a splash stomp.', beats: 'Buildings and massed light units.', beatenBy: 'Lancers and flyers.' },
  [K.Rex]: { job: 'Late-game heavy that eats vehicles.', beats: 'Anything armoured: Tanks, Juggernauts, Horns.', beatenBy: 'Massed Lancers and flyers.' },
  [K.Alpha]: { job: 'Your hero: teeth, speed, and three abilities.', beats: 'Whatever its abilities catch bunched up.', beatenBy: 'Being caught alone.' },
  [K.Peasant]: { job: 'Hauls Blocks and Batteries, and puts up buildings.', beats: 'Nothing: keep it out of fights.', beatenBy: 'Raiders: Runners, Gunships, Raptors and Pteros.' },
  [K.Swordsman]: { job: 'Sturdy foot soldier who runs in and fights hand to hand: the front line. Its blade catches whoever is pressed close.', beats: 'Raptors, and other light units it can reach.', beatenBy: 'Splash, armour, and flyers: it can’t touch them.' },
  [K.Archer]: { job: 'Long bow that shoots ground and air from behind the line.', beats: 'Flyers and light units.', beatenBy: 'Anything that gets close, and splash.' },
  [K.Pikeman]: { job: 'Anti-armour foot soldier with a long reach.', beats: 'Tanks, Horns, Knights, Turrets and buildings.', beatenBy: 'Troopers, Raptors and other light units.' },
  [K.Knight]: { job: 'Armoured rider who charges and tramples whoever stands close together: fast, and hard to stop.', beats: 'Infantry, Mortars, and Workers.', beatenBy: 'Lancers, Pikemen, Tanks, Horns, Rexes and Gunships.' },
  [K.Catapult]: { job: 'Long-range splash. Fires only after standing still a moment, and can’t hit what is close.', beats: 'Massed infantry, Turrets and buildings.', beatenBy: 'Anything fast, and flyers.' },
  [K.Dragon]: { job: 'Late-game flyer that breathes fire over a crowd.', beats: 'Ground armies with little that shoots up.', beatenBy: 'Flak Tracks, Pteros, massed Troopers, Spitters and Archers.' },
};

/** The faction a unit, building or research item belongs to. */
const factionOf = (kind: Kind): Faction => FACTION_LIST.find((f) => FACTIONS[f].tech.includes(kind) || FACTIONS[f].hero === kind || FACTIONS[f].units.includes(kind) || FACTIONS[f].buildings.includes(kind)) ?? 'green';

const CLASS: Record<number, string> = { [C.Light]: 'Light', [C.Armoured]: 'Armoured', [C.Air]: 'Air', [C.Structure]: 'Building' };
const one = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const tiles = (sub: number): string => `${one(Math.round((sub / 256) * 10) / 10)} tiles`;
const seconds = (ticks: number): string => `${one(Math.round(ticks) / 10)} s`;

/** Where a unit comes from, in Classic. */
function source(kind: Kind): string {
  const d = def(kind);
  const at = d.madeAt !== undefined ? def(d.madeAt).name : '';
  const others = d.needs.filter((k) => k !== d.madeAt).map((k) => def(k).name);
  if (d.madeAt === K.Nest) return `Hatches at a Nest${others.length ? `, once you have a ${others.join(' and a ')}` : ''}`;
  return `Trained at the ${at}${others.length ? `, with ${others.join(' and ')}` : ''}`;
}

function Card({ kind, frenzy }: { kind: Kind; frenzy: boolean }) {
  const d = def(kind), w = WORDS[kind];
  const armed = d.range > 0 || d.hero;
  const hp = d.hero ? `${heroHp(kind, 1)} at level 1` : String(d.hp);
  const dmg = d.hero ? heroDmg(kind, 1) : d.dmg;
  const hit = !armed ? 'Unarmed' : `${dmg} every ${seconds(d.cooldown)}${d.splash > 0 ? ', splash' : ''}${d.vs[C.Air] === 0 ? ', ground only' : d.vs[C.Light] === 0 ? ', flyers only' : ''}`;
  // A melee unit's tag says it fights hand to hand; only a shooter has a reach worth giving.
  const reach = !armed || d.melee ? '' : tiles(d.range);
  const tags = [CLASS[d.cls], d.air ? 'flies' : '', d.melee && armed ? 'melee' : '', !frenzy && d.brood > 1 ? `${d.brood} to an egg` : ''].filter(Boolean);
  let cost: string;
  if (d.hero) cost = 'One a side';
  else if (frenzy) cost = `${UNLOCK[kind] ? `Unlock ${UNLOCK[kind]}` : 'Free'} · one every ${seconds(WORK[kind]! / FRENZY.musterRate[0]!)}${d.brood > 1 ? `, ${d.brood} at a time` : ''}`;
  else cost = `${d.cost} Blocks${d.gas > 0 ? ` · ${d.gas} Batteries` : ''}${d.madeAt === K.Nest ? ' · an egg' : ''} · ${d.supply} supply`;
  const from = d.hero ? 'Comes back at your base when it falls' : frenzy ? '' : source(kind);
  const abilities = d.hero ? ABILITIES[kind] ?? [] : [];
  return (
    <div class="ucard" data-kind={kind}>
      <div class="upics">
        <img src={toyIcon(kind, 0)} alt="" />
        <img src={toyIcon(kind, 1)} alt="" />
      </div>
      <div class="utext">
        <div class="uname">{d.name}{tags.map((t) => <span key={t} class="utag">{t}</span>)}</div>
        <div class="ucost">{cost}</div>
        {w && <div class="uline">{w.job}</div>}
        {w && <div class="uline"><b>Beats</b> {frenzy && w.frenzyBeats ? w.frenzyBeats : w.beats}</div>}
        {w && <div class="uline"><b>Beaten by</b> {w.beatenBy}</div>}
        {abilities.map((a) => <div key={a.name} class="uline"><b>{a.name}</b> (level {a.level}) {a.blurb}.</div>)}
        <div class="ustats">Health {hp} · {hit}{reach ? ` · reach ${reach}` : ''}{d.speed > 0 ? ` · speed ${one(Math.round(((d.speed * 10) / 256) * 10) / 10)} tiles a second` : ''}{from ? ` · ${from}` : ''}</div>
      </div>
    </div>
  );
}

/** One of Classic's research items: where it is studied, what it costs and what it does, all from the data. */
function TechCard({ kind }: { kind: Kind }) {
  const d = def(kind);
  const tier = isTier(kind);
  const others = d.needs.map((k) => def(k).name);
  const lab = def(FACTIONS[factionOf(kind)].lab).name;
  const where = `At the ${def(d.madeAt!).name}${others.length ? `, once you have ${others.map(an).join(' and ')}` : ''}${tier ? `; tier 3 needs ${an(lab)} too` : ''}`;
  const second = researchCost(kind, 1);
  const price = tier ? `Tier 2 for ${d.cost} Blocks · ${d.gas} Batteries · ${seconds(d.time)}; tier 3 for ${second.cost} Blocks · ${second.gas} Batteries · ${seconds(second.time)}`
    : d.levels > 1 ? `${d.levels} levels, from ${d.cost} Blocks · ${d.gas} Batteries; a level a tier`
      : `${d.cost} Blocks · ${d.gas} Batteries · ${seconds(d.time)}`;
  return (
    <div class="ucard tcard" data-kind={kind}>
      <div class="upics"><UnitIcon kind={kind} size={30} /></div>
      <div class="utext">
        <div class="uname">{tier ? 'Tiers' : d.name}{!tier && d.tier > 1 && <span class="utag">tier {d.tier}</span>}</div>
        <div class="ucost">{price}</div>
        <div class="uline">{techBlurb(kind)}.</div>
        <div class="ustats">{where}</div>
      </div>
    </div>
  );
}

/** A Classic hero: what it is for, and its numbers, all from the rules' own data. */
function LeaderCard({ kind }: { kind: Kind }) {
  const d = def(kind);
  const top = RULES.heroLevels;
  const price = (n: number) => `${heroPrice(n).cost} Blocks · ${heroPrice(n).gas} Batteries`;
  return (
    <div class="ucard lcard" data-kind={kind}>
      <div class="upics">
        <img src={toyIcon(kind, 0)} alt="" />
        <img src={toyIcon(kind, 1)} alt="" />
      </div>
      <div class="utext">
        <div class="uname">{d.name}<span class="utag">hero</span>{d.melee && <span class="utag">melee</span>}</div>
        <div class="ucost">You start with one · a second for {price(1)}, a third for {price(2)}</div>
        <div class="uline">Leads an army. Its own army, within {tiles(RULES.auraReach)} of it, hits {RULES.auraDmg}% harder and takes {RULES.auraTaken}% less for each of its levels, up to level {top}.</div>
        <div class="uline"><b>Levels</b> It learns from enemy soldiers and heroes that fall within {tiles(RULES.heroReach)} of it, and grows tougher with each level. Soldiers aim at it only when there is no soldier nearer to aim at, and every weapon does it its plain harm.</div>
        <div class="uline" data-skills><b>Skills</b> At each level after the first it picks one of two, and keeps them through a fall: {SKILL_PICKS.map(([a, b], n) => `level ${n + 2}, ${SKILLS[a]!.name} or ${SKILLS[b]!.name}`).join('; ')}.</div>
        {SKILLS.map((sk) => <div key={sk.key} class="uline skl"><b>{sk.name}</b> {sk.says}.</div>)}
        <div class="uline"><b>If it falls</b> It is back at your nearest {def(FACTIONS[factionOf(kind)].hall).name} with no enemy at its door after {seconds(RULES.heroBack + RULES.heroBackPer)}, and {seconds(RULES.heroBackPer)} more for each level past the first, at the level it had.</div>
        <div class="ustats">Health {leaderHp(kind, 1)} at level 1, {leaderHp(kind, top)} at level {top} · {leaderDmg(kind, 1)} every {seconds(d.cooldown)}, {leaderDmg(kind, top)} at level {top}{d.melee ? '' : ` · reach ${tiles(d.range)}`} · speed {one(Math.round(((d.speed * 10) / 256) * 10) / 10)} tiles a second</div>
      </div>
    </div>
  );
}

/** Classic's map: the camps and the Watchtowers, every number from the rules. */
function MapCards() {
  const s = def(K.Sentry), gi = def(K.Giant);
  const chest = (tier: number) => { const [b, g] = RULES.campLoot[tier]!; return g > 0 ? `${b} Blocks and ${g} Batteries` : `${b} Blocks`; };
  const count = (tier: number, kind: Kind) => GUARDS[tier]!.filter((x) => x.kind === kind).length;
  const guards = (tier: number) => [count(tier, K.Giant) > 0 ? `${count(tier, K.Giant)} ${count(tier, K.Giant) === 1 ? gi.name : gi.plural}` : '', `${count(tier, K.Sentry)} ${s.plural}`].filter(Boolean).join(' and ');
  return (
    <>
      <div class="ucard mcard" data-map="camps">
        <div class="utext">
          <div class="uname">Camps<span class="utag">belong to nobody</span></div>
          <div class="uline">Tin guards stand over a toy chest. They keep to themselves until an army is sent at them: tap an army, then the camp. Woken, they shoot soldiers and heroes within {tiles(s.range)}, never {def(K.Worker).plural} or buildings; left alone for {seconds(RULES.campMendWait)} they wind themselves up again.</div>
          <div class="uline"><b>The chest</b> goes to the side that did the guards the most harm: {chest(0)} from a small camp ({guards(0)}), {chest(1)} from a camp with a Giant ({guards(1)}), {chest(2)} from a big one ({guards(2)}). A hero that is near learns from every guard that falls.</div>
          <div class="ustats">{s.name}: health {s.hp} · {s.dmg} every {seconds(s.cooldown)} · {gi.name}: health {gi.hp} · {gi.dmg} every {seconds(gi.cooldown)}, with a small blast · every weapon does them its plain harm</div>
        </div>
      </div>
      <div class="ucard mcard" data-map="towers">
        <div class="utext">
          <div class="uname">Watchtowers<span class="utag">fly a flag</span></div>
          <div class="uline">Stand soldiers by one, alone, for {seconds(RULES.flagTicks)} and it flies your flag, until the enemy does the same. It need not be held: the flag stays up when your army walks on.</div>
          <div class="uline"><b>Yours</b> pays {RULES.flagPay} Blocks every {seconds(RULES.flagEvery)} and shows you the country {RULES.towerSight} tiles around it. A Watchtower with guards at its foot cannot be flagged until they are cleared.</div>
        </div>
      </div>
    </>
  );
}

/** The guide itself. It opens on your own faction; the other is a tap away. */
export function UnitGuide({ frenzy, me, onBack }: { frenzy: boolean; me: Faction; onBack: () => void }) {
  const [side, setSide] = useState<Faction>(me);
  const roster = FACTIONS[side];
  const kinds: Kind[] = frenzy ? [...roster.frenzy, roster.hero] : roster.units;
  return (
    <div class="sheet guide" role="dialog" aria-label="Units">
      <div class="uhead">
        <h2>Units</h2>
        <div class="utabs" role="group" aria-label="Faction">
          {(frenzy ? FRENZY_FACTIONS : FACTION_LIST).map((f) => (
            <button key={f} class={`chip ${side === f ? 'on' : ''}`} aria-pressed={side === f} onClick={() => setSide(f)}>{FACTIONS[f].name}</button>
          ))}
        </div>
        <button class="chip" onClick={onBack}>Back</button>
      </div>
      <p class="unote">Shown in your green and the opponent&rsquo;s tan. Counters go by class (Light, Armoured, Air), so they hold across factions.</p>
      <div class="ulist" data-side={side}>
        {kinds.map((k) => <Card key={k} kind={k} frenzy={frenzy} />)}
        {!frenzy && <h3 class="usub">Hero</h3>}
        {!frenzy && <LeaderCard kind={roster.hero} />}
        {!frenzy && <h3 class="usub">Research</h3>}
        {!frenzy && roster.tech.map((k) => <TechCard key={k} kind={k} />)}
        {!frenzy && <h3 class="usub">The map</h3>}
        {!frenzy && <MapCards />}
      </div>
    </div>
  );
}
