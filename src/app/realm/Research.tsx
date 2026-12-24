// What the realm studies (M8, gate 3): the four shelves everybody has and the one that is its people's own, a shelf to
// a row, laid out as a hero's tree is. A tap looks; the bar beneath says what a study is worth, what it costs in lore
// and how long that is at what the Academies make, and has the button that sets the scholars to it.
import { useState } from 'preact/hooks';
import { TB, people } from '../../realm/data';
import { loreIncome, townsOf } from '../../realm/state';
import { shelvesOf, studyBlock, studyCost, studyId, studyOf } from '../../realm/lore';
import type { RealmGame } from './game';
import { icon } from './icons';

/** Whether a side has anywhere to study, or anything it has learnt: until then nothing is said of lore. */
export const studies = (m: RealmGame): boolean => loreIncome(m.g, m.me) > 0 || m.g.sides[m.me]!.known.length > 0;
const days = (n: number): string => (n <= 1 ? 'tomorrow' : `in ${n} mornings`);

/** The count along the top: how far the scholars are with what they are at, or that they are idle. */
export function LorePill({ m }: { m: RealmGame; rev: number }) {
  if (!studies(m)) return null;
  const side = m.g.sides[m.me]!, on = side.study >= 0 ? studyOf(side.study) : undefined, need = on ? studyCost(side.study) : 0;
  const idle = !on && loreIncome(m.g, m.me) > 0 && shelvesOf(side.people).some((s, k) => s.studies.some((_, i) => studyBlock(side.people, side.known, studyId(side.people, k, i)) === ''));
  return (
    <button class={`r-pill rs-pill ${idle ? 'idle' : ''}`} aria-label={on ? `Studying ${on.name}: ${Math.min(side.lore, need)} of ${need} lore` : `${side.lore} lore${idle ? ', and nothing being studied' : ''}`} onClick={() => { m.library.value = true; }}>
      <img src={icon('lore')} alt="" />{on ? <><b>{Math.min(side.lore, need)}</b><small>/{need}</small></> : <b>{side.lore}</b>}{idle && <em>!</em>}
      {on && <u style={{ width: `${Math.min(100, Math.round((side.lore * 100) / need))}%` }} />}
    </button>
  );
}

export function Library({ m }: { m: RealmGame; rev: number }) {
  const g = m.g, side = g.sides[m.me]!, shelves = shelvesOf(side.people), makes = loreIncome(g, m.me), known = side.known;
  // What is looked at: to begin with what is being studied, or the first thing that could be.
  const [at, setAt] = useState(() => {
    if (side.study >= 0) return side.study;
    for (let i = 0; i < 6; i++) for (const k of [0, 1, 2, 3, 4]) if (i < shelves[k]!.studies.length && studyBlock(side.people, known, studyId(side.people, k, i)) === '') return studyId(side.people, k, i);
    return 0;
  });
  const s = studyOf(at)!, why = studyBlock(side.people, known, at), cost = studyCost(at), left = Math.max(0, cost - side.lore), close = () => { m.library.value = false; };
  const wait = makes > 0 ? Math.max(1, Math.ceil(left / makes)) : 0, has = known.includes(at), on = side.study === at, morning = m.phase.value === 'morning';
  const academy = people(side.people).buildings[TB.academy]!.name, many = townsOf(g, m.me).filter((t) => (t.built[TB.academy] ?? 0) > 0).length;
  return (
    <div class="r-veil" onClick={close}>
      <div class="r-card ht-card rs-card" role="dialog" aria-label="What the realm studies" onClick={(e) => e.stopPropagation()}>
        <div class="ht-head">
          <span class="rs-lore"><img src={icon('lore')} alt="" /><b>{side.lore}</b></span>
          <span><b class="r-title">What the realm studies</b><small class="r-sub">{makes > 0 ? `${makes} lore every morning from ${many === 1 ? `your ${academy}` : `${many} towns`}. More lies in old graves and lairs` : `No town of yours has its ${academy}: nothing is studied until one does`}</small></span>
          <button class="r-btn r-x" aria-label="Close the books" onClick={close}>✕</button>
        </div>
        <div class="ht-rows">
          {shelves.map((shelf, k) => (
            <div class={`ht-row ${k === 4 ? 'own' : ''}`} key={k} role="group" aria-label={shelf.name}>
              <span class="ht-branch"><img src={icon(shelf.icon)} alt="" /><b>{shelf.name}</b></span>
              {shelf.studies.map((q, i) => {
                const id = studyId(side.people, k, i), had = known.includes(id), can = studyBlock(side.people, known, id) === '';
                return (
                  <button key={id} class={`ht-node ${had ? 'on' : side.study === id ? 'at' : can ? (makes > 0 ? 'can' : 'next') : ''}`} aria-pressed={at === id}
                    aria-label={`${q.name}: ${had ? 'learnt' : side.study === id ? 'being studied' : can ? `${studyCost(id)} lore` : 'not yet'}`} onClick={() => setAt(id)}>
                    <img src={icon(q.icon)} alt="" /><small>{q.name}</small>
                    {side.study === id && <u style={{ width: `${Math.min(100, Math.round((side.lore * 100) / studyCost(id)))}%` }} />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div class="r-treebar" role="group" aria-label={s.name}>
          <img src={icon(s.icon)} alt="" />
          <span class="r-rname">
            <b>{s.name}</b>
            <small>{s.says}.</small>
            {!has && <small class={why ? 'r-why' : 'rs-cost'}>{why || (on && makes > 0 ? `Learnt ${days(wait)}: ${side.lore} of ${cost} lore` : `${cost} lore${makes > 0 ? `: ${days(wait)}` : ''}`)}</small>}
          </span>
          {has ? <span class="r-built">Learnt</span>
            : on ? <span class="r-built ht-wait">Being studied</span>
              : <button class="r-btn r-build" disabled={why !== '' || makes === 0 || !morning} aria-label={`Study ${s.name}: ${cost} lore`} onClick={() => m.give({ t: 'study', p: m.me, id: at })}><span>{side.study >= 0 ? 'Study this instead' : 'Study this'}</span></button>}
        </div>
      </div>
    </div>
  );
}
