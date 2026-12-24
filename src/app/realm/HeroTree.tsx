// A hero's tree (M8, gate 3): three branches of its class's own and the road, five ranks to a branch. The whole of
// it on one sheet, a branch to a row, and what the rank picked is worth on a bar beneath, with the button that
// learns it. The card a new level opens (`Picks` in Occasions.tsx) is the same choice made small.
import { useState } from 'preact/hooks';
import { classOf } from '../../realm/data';
import { picksWaiting } from '../../realm/state';
import type { Hero } from '../../realm/types';
import { branchOf, rankAt, RANKS, type Cap, type Rank } from '../../realm/trees';
import type { RealmGame } from './game';
import { icon } from './icons';
import { portrait } from './bits';

export const SKILL_ICON: readonly string[] = ['swords', 'shield', 'boot', 'banner', 'herbs', 'scroll', 'chest', 'drop'];
const CAP_ICON: Readonly<Record<Cap, string>> = {
  charge: 'lance', volley: 'bow', pace: 'boot', pierce: 'hammer', rage: 'skull', heal: 'heart', twice: 'book', siege: 'wall',
  keep: 'keep', household: 'banner', tithe: 'gold', charm: 'horn', whole: 'drop', home: 'portal', pathfinder: 'map',
};
/** The picture for a rank: what it gives, as every other panel draws it. */
export function rankIcon(r: Rank, branch: string): string {
  if (r.cap) return icon(CAP_ICON[r.cap]);
  if (r.skills) return icon(SKILL_ICON[r.skills[0]![0]] ?? 'star');
  return icon(r.reach ? 'bow' : r.dmg ? 'swords' : r.mend ? 'heart' : r.sight ? 'eye' : r.mana ? 'drop' : r.march ? 'boot' : branch);
}

/** The four a hero could learn next, each a button that learns it. */
export function NextRanks({ m, h, onPick }: { m: RealmGame; h: Hero; rev: number; onPick: (b: number) => void }) {
  const spec = classOf(h.kind, h.who).spec;
  void m;
  return (
    <div class="r-two ht-four">
      {[0, 1, 2, 3].map((b) => {
        const B = branchOf(spec, b), had = h.ranks[b] ?? 0, r = rankAt(spec, b, had);
        return (
          <button class={`r-btn ${r.cap ? 'cap' : ''}`} key={b} aria-label={`Learn ${r.name}: ${r.says}`} onClick={() => onPick(b)}>
            <img src={rankIcon(r, B.icon)} alt="" />
            <span><i class="ht-of">{B.name}{had < RANKS ? ` · ${had + 1} of ${RANKS}` : ''}</i><b>{r.name}</b><small>{r.says}</small></span>
          </button>
        );
      })}
    </div>
  );
}

export function HeroTree({ m, h }: { m: RealmGame; h: Hero; rev: number }) {
  const cls = classOf(h.kind, h.who), waits = picksWaiting(h), open = m.phase.value === 'morning' && h.down === 0 && waits > 0;
  // The rank looked at, as branch * 10 + place; to begin with, the next of its own first branch.
  const [at, setAt] = useState(() => Math.min(h.ranks[0] ?? 1, RANKS - 1));
  const b = Math.floor(at / 10), i = at % 10, had = h.ranks[b] ?? 0, r = rankAt(cls.spec, b, i), B = branchOf(cls.spec, b);
  const close = () => { m.tree.value = -1; };
  const learn = () => {
    m.give({ t: 'skill', p: m.me, hero: h.id, pick: b });
    // The next of the same branch is what is looked at now, or its last once all are had.
    setAt(b * 10 + Math.min(had + 1, RANKS));
  };
  const has = i < had, next = i === had || (i === RANKS && had >= RANKS);
  return (
    <div class="r-veil" onClick={close}>
      <div class="r-card ht-card" role="dialog" aria-label={`${m.name(h)}'s tree`} onClick={(e) => e.stopPropagation()}>
        <div class="ht-head">
          <img src={portrait(h.kind, h.who, h.owner)} alt="" />
          <span><b class="r-title">{m.name(h)}</b><small class="r-sub">{cls.name}, level {h.lvl}. {waits > 0 ? `${waits} ${waits === 1 ? 'rank' : 'ranks'} to choose` : 'Each new level buys a rank'}</small></span>
          <button class="r-btn r-x" aria-label="Close the tree" onClick={close}>✕</button>
        </div>
        <div class="ht-rows">
          {[0, 1, 2, 3].map((k) => {
            const Bk = branchOf(cls.spec, k), n = h.ranks[k] ?? 0;
            return (
              <div class="ht-row" key={k} role="group" aria-label={Bk.name}>
                <span class="ht-branch"><img src={icon(Bk.icon)} alt="" /><b>{Bk.name}</b></span>
                {Array.from({ length: RANKS + 1 }, (_, j) => {
                  const q = rankAt(cls.spec, k, j), on = j < n, can = j === n || (j === RANKS && n >= RANKS), more = Math.max(0, n - RANKS);
                  const what = j === RANKS ? `${Bk.name}, mastered${more > 0 ? ` ${more} times` : ''}` : q.name;
                  return (
                    <button key={j} class={`ht-node ${on ? 'on' : can ? (open ? 'can' : 'next') : ''} ${q.cap ? 'cap' : ''} ${j === RANKS ? 'more' : ''}`} aria-pressed={at === k * 10 + j}
                      aria-label={`${what}: ${j === RANKS ? (more > 0 ? 'learnt' : 'not yet') : on ? 'learnt' : can ? 'next' : 'not yet'}`} onClick={() => setAt(k * 10 + j)}>
                      {j === RANKS ? <b class="ht-plus">+{more > 0 ? more : ''}</b> : <><img src={rankIcon(q, Bk.icon)} alt="" /><small>{q.name}</small></>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
        <div class="r-treebar" role="group" aria-label={r.name}>
          <img src={rankIcon(r, B.icon)} alt="" />
          <span class="r-rname">
            <b>{r.name}</b>
            <small>{r.says}.{i === RANKS ? ' When all five ranks of a branch are had, each level more goes on like this, for ever.' : ''}</small>
          </span>
          {has ? <span class="r-built">Learnt</span>
            : next && open ? <button class="r-btn r-build" aria-label={`Learn ${r.name}`} onClick={learn}><span>Learn it</span></button>
              : <span class="r-built ht-wait">{next ? 'Next' : `After ${rankAt(cls.spec, b, Math.max(had, i - 1)).name}`}</span>}
        </div>
      </div>
    </div>
  );
}
