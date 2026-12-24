// A practice battle, from the menu: two hosts of a month's making, a hero on each side that knows some spells, and
// nothing to lose. For whoever wants to learn the field before a realm hangs on it.
import { useState } from 'preact/hooks';
import type { Faction } from '../../kinds';
import { GR, type FightPart, type FightSeat, type FightSetup, type Outcome, type Stack } from '../../realm/types';
import { GUARDS, PLAYABLE, SPELLS, classOf, grownBy, heroCard, people } from '../../realm/data';
import { gains } from '../../realm/trees';
import { Army, portrait } from './bits';
import { BattleScreen, type Seated } from './Battle';
import { icon } from './icons';

type Sort = 'open' | 'storm' | 'hold' | 'wild';
const SORTS: readonly { key: Sort; name: string; says: string; icon: string }[] = [
  { key: 'open', name: 'In the open', says: 'A rival’s host on level ground', icon: 'swords' },
  { key: 'storm', name: 'Storm a town', says: 'A gate, a ditch and two towers', icon: 'lostflag' },
  { key: 'hold', name: 'Hold a town', says: 'The same walls, from inside', icon: 'keep' },
  { key: 'wild', name: 'Wild things', says: 'Whatever holds a pass in the deeps', icon: 'skull' },
];
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** A people's host after so many weeks: what its dwellings have grown since each could have stood. */
const host = (f: Faction, share = 1): Stack[] => people(f).creatures.map((c, i) => ({ kind: c.kind, n: Math.round(c.growth * Math.max(0, 6 - [0, 0, 1, 2, 3, 4][i]!) * share) })).filter((s) => s.n > 0);

function seat(f: Faction, owner: number, share: number, walls: number, storms: boolean, who: number): FightSeat {
  const army = host(f, share), know = ['fireball', 'fury', 'stoneskin', 'bolt', 'haste', 'mire', 'mending', 'blink'], spells = know.map((k) => SPELLS.findIndex((s) => s.key === k));
  // (A hero of the sixth level with its first branch whole, so that a practice battle shows what a capstone is.)
  const ranks = [5, 1, 0, 0], learnt = gains(classOf(people(f).hero, who).spec, ranks);
  const lead = { kind: people(f).hero, lvl: 6, skills: learnt.skills, ranks, who, mana: 34 + learnt.mana, spells }, part: FightPart = { hero: owner, lead, army };
  return { owner, hero: owner, people: f, army, parts: [part], lead, arms: 1, walls, stance: storms ? 0 : -1 };
}

function setupOf(sort: Sort, mine: Faction, seed: number): FightSetup {
  const others = PLAYABLE.filter((f) => f !== mine), foe = others[seed % others.length]!, ground = [GR.Open, GR.Forest, GR.Rough, GR.Open, GR.Bridge][seed % 5]!, biome = Math.floor(seed / 5) % 3;
  const me = seat(mine, 0, sort === 'storm' ? 1.25 : 1, sort === 'hold' ? 2 : 0, sort !== 'hold', seed % 3);
  if (sort === 'wild') {
    const row = GUARDS[[9, 21, 22, 18][seed % 4]!]!, army = row.map((s) => ({ kind: s.kind, n: Math.max(1, Math.trunc((s.n * grownBy(6)) / (seed % 4 === 0 ? 170 : 150))) }));
    return { seats: [me, { owner: -1, hero: -1, people: 'knight', army, parts: [{ hero: -1, army }], arms: 0, walls: 0, stance: -1 }], first: 0, place: seed, ground, biome };
  }
  return { seats: [me, seat(foe, 1, sort === 'hold' ? 1.25 : 1, sort === 'storm' ? 2 : 0, sort !== 'storm', (seed >> 2) % 3)], first: sort === 'hold' ? 1 : 0, place: seed, ground: sort === 'open' ? ground : GR.Open, biome };
}

const seated = (s: FightSeat): Seated => {
  if (!s.lead) return { name: 'Wild things', owner: -1, emblem: 'skull' };
  const c = heroCard(s.people, s.owner, s.lead.who ?? 0);
  return { name: c.name, owner: s.owner, face: portrait(s.lead.kind, s.lead.who ?? 0, s.owner) };
};

export function Practice({ mine: first, seed: from, sort: named, onQuit }: { mine: Faction; seed: number; sort?: Sort; onQuit: () => void }) {
  const [mine, setMine] = useState<Faction>(first), [seed, setSeed] = useState(from);
  const [on, setOn] = useState<FightSetup | null>(() => (named ? setupOf(named, first, from) : null)), [out, setOut] = useState<Outcome | null>(null), [speed, setSpeed] = useState(1);
  if (!on) {
    return (
      <div class="realm b-practice">
        <div class="r-card" role="dialog" aria-label="A practice battle">
          <b class="r-title">A practice battle</b>
          <span class="r-sub">A month’s host, a hero of level 6 who knows eight spells, and nothing to lose.</span>
          <div class="levels peoples" role="group" aria-label="Your people">
            {PLAYABLE.map((f) => <button key={f} class={`chip folk ${mine === f ? 'on' : ''}`} aria-pressed={mine === f} aria-label={`Fight for ${people(f).name}`} onClick={() => setMine(f)}><img src={portrait(people(f).hero, 0, 0)} alt="" />{cap(people(f).name)}</button>)}
          </div>
          <div class="b-sorts">
            {SORTS.map((s) => <button key={s.key} class="r-btn" aria-label={s.name} onClick={() => { setOut(null); setOn(setupOf(s.key, mine, seed)); }}><img src={icon(s.icon)} alt="" /><span><b>{s.name}</b><small>{s.says}</small></span></button>)}
          </div>
          <button class="r-btn" onClick={onQuit}>Back to the menu</button>
        </div>
      </div>
    );
  }
  const biome = on.biome;
  void classOf;
  return (
    <div class="realm">
      <BattleScreen key={seed} setup={on} mine={0} wise={on.seats[1].owner < 0 ? 0 : 2} seats={[seated(on.seats[0]), seated(on.seats[1])]} seed={seed} biome={biome} speed={speed} onSpeed={setSpeed} onCmd={() => undefined} onDone={setOut} onLeave={onQuit} />
      {out && (
        <div class="r-veil">
          <div class={`r-card r-fight ${out.winner === 0 ? 'won' : out.winner === 1 ? 'lost' : ''}`} role="dialog" aria-label="A battle">
            <b class="r-title">{out.winner === 0 ? 'The field is yours' : out.winner === 1 ? (out.fled ? 'Your army fell back' : 'The field is theirs') : 'Nobody won'}</b>
            <div class="r-sides">
              <div><span class="r-lbl">Yours still standing</span>{out.after[0].length ? <Army army={out.after[0]} owner={0} /> : <span class="r-army empty">nobody</span>}</div>
              <div><span class="r-lbl">Theirs</span>{out.after[1].length ? <Army army={out.after[1]} owner={on.seats[1].owner} /> : <span class="r-army empty">nobody</span>}</div>
            </div>
            <span class="r-sub">{out.rounds} rounds, and {out.spent[0].reduce((a, b) => a + b, 0)} mana spent.</span>
            <div class="r-pair">
              <button class="r-btn" onClick={onQuit}>Back to the menu</button>
              <button class="r-btn r-next" onClick={() => { setOut(null); setOn(null); setSeed(seed + 7); }}>Another</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
