// A town of yours. You stand looking over it: every place it has built is there, and what can be built this
// morning has a stake in the ground where it would stand. A tap on a place says what it is and does what it is
// for; the buttons at the side open the whole tree, everyone who waits to be recruited, and the Market.
import { betterOf, def } from '../../kinds';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { EITHER, REALM, RES, SPELLS, TB, affords, buildingCost, classOf, costWords, creatureCost, heroCard, levelName, levelSays, marketLot, people, type Res } from '../../realm/data';
import { buildBlock, hireBlock } from '../../realm/day';
import { loreOf } from '../../realm/lore';
import { creatureIn, growthIn, housed, makeoverIn, towerSpells, unhired } from '../../realm/state';
import { ST, type Hero, type Realm, type Site, type Town } from '../../realm/types';
import { buzz, sfx } from '../sound';
import { townLook } from './art';
import { ARTIFACT_NAMES, Army, Cost, Count, RES_ICON, artifactIcon, creatureIcon, placeIcon, portrait, spellIcon } from './bits';
import type { RealmGame } from './game';
import { icon } from './icons';
import { TownView } from './townview';

const ROMAN = ['', 'I', 'II', 'III', 'IV'];

/**
 * Where each place stands on a town's tree: a column and a row, the same for every people (a place in a
 * town's list means the same for all of them). A pair of places of which a town takes one shares a cell, under
 * the first of the two. The hall's line is the trunk; what a place is drawn after is what it needs first.
 */
const TREE_AT: Readonly<Record<number, readonly [number, number]>> = {
  [TB.hall]: [0, 0], [TB.market]: [1, 0], [TB.store]: [2, 0],
  [TB.walls]: [0, 1], [TB.muster]: [1, 1],
  [TB.tavern]: [0, 2], [TB.chapel]: [1, 2],
  [TB.tower]: [0, 3], [TB.academy]: [1, 3],
  [TB.smithy]: [0, 4], [TB.stable]: [1, 4], [TB.order]: [2, 4],
  [TB.range]: [0, 5], [TB.workshop]: [1, 5], [TB.lair]: [2, 5],
  [TB.barracks]: [0, 6], [TB.pikeyard]: [1, 6],
};
/** The branches drawn between them: from what must stand first to what it opens. */
const BRANCHES: readonly (readonly [number, number])[] = [
  [TB.hall, TB.market], [TB.market, TB.store], [TB.hall, TB.muster], [TB.tavern, TB.chapel], [TB.tower, TB.academy], [TB.smithy, TB.stable],
  [TB.stable, TB.order], [TB.smithy, TB.workshop], [TB.stable, TB.lair], [TB.barracks, TB.pikeyard],
];
/** A node of the tree, and the gaps between nodes, in CSS pixels: the board is laid out by these. */
const NODE = { w: 126, h: 46, gx: 18, gy: 6 } as const;
const nodeXY = (b: number) => ({ left: TREE_AT[b]![0] * (NODE.w + NODE.gx), top: TREE_AT[b]![1] * (NODE.h + NODE.gy) });
/** As a style (with its units said: a bare number is not a length here). */
const nodeAt = (b: number) => ({ left: `${nodeXY(b).left}px`, top: `${nodeXY(b).top}px` });

/** The picture of each place that is not a dwelling (a dwelling shows who lives in it), the same for every people. */
const EMBLEM: Readonly<Record<number, string>> = {
  [TB.hall]: 'keep', [TB.walls]: 'wall', [TB.tavern]: 'tankard', [TB.smithy]: 'anvil', [TB.tower]: 'book', [TB.market]: 'scales', [TB.store]: 'crate', [TB.academy]: 'lore',
  ...Object.fromEntries(EITHER.flatMap(([a, b], i) => [[a, ['chalice', 'banner', 'lance'][i]!], [b, ['dummy', 'mint', 'bow'][i]!]])),
};

/** A place on the tree as this town has it this morning: what its next level is called, and whether it can be built. */
function placeOf(g: Realm, t: Town, b: number) {
  const B = people(t.people).buildings[b]!, level = t.built[b] ?? 0, max = B.gold.length, done = level >= max;
  const next = Math.min(max, level + (done ? 0 : 1));
  const name = `${levelName(B, next)}${max > 1 && !B.levels ? ` ${ROMAN[next]}` : ''}`;
  const why = done ? '' : buildBlock(g, t, b);
  const never = !done && B.or !== undefined && (t.built[B.or] ?? 0) > 0;
  const price = buildingCost(B, level);
  return { B, level, max, done, name, why, never, price, cls: done ? 'done' : never ? 'never' : why.startsWith('One building') ? 'wait' : why ? 'no' : 'can' };
}

/**
 * A town's tree (M8, gate 2): every place it can have, drawn after what it needs. A tap on a place says what
 * it is, what its next level costs and what stands in its way; the bar under the tree builds it. Nothing is
 * built by the first tap: one of a pair can never be undone.
 */
function TownTree({ m, site, t, first, onPick }: { m: RealmGame; site: Site; t: Town; rev: number; first: number; onPick: (b: number) => void }) {
  const g = m.g, P = people(t.people);
  const [picked, setPicked] = useState(first);
  useEffect(() => { setPicked(first); }, [first]);
  const board = useRef<HTMLDivElement>(null);
  // (A second tap on the same place leaves it picked: somebody back from the Market taps it again to build it.)
  const pick = (b: number) => { setPicked(b); onPick(b); };
  useEffect(() => {
    // The place picked is kept in view above the bar that speaks of it.
    board.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [picked]);
  const rows = Math.max(...Object.values(TREE_AT).map(([, r]) => r)) + 1;
  const state = (b: number) => {
    const q = placeOf(g, t, b);
    const extra = RES.filter((r) => r !== 'gold' && q.price[r] > 0);
    return {
      ...q,
      label: `${q.name}: ${q.done ? 'built' : q.why || `build for ${costWords(q.price)}`}`,
      picture: q.B.dwelling >= 0 ? creatureIcon(q.level > 0 ? betterOf(P.creatures[q.B.dwelling]!.kind) ?? P.creatures[q.B.dwelling]!.kind : P.creatures[q.B.dwelling]!.kind, m.me) : icon(EMBLEM[b] ?? 'keep'),
      line: q.done ? 'Built' : q.never ? 'Never' : q.why.startsWith('Needs the') ? q.why.slice(10) : q.why === 'Only one of your towns may have it' ? 'One town only'
        : <span class="r-res"><i class="coin" />{q.price.gold}{extra.map((r) => <i key={r} class={RES_ICON[r]} />)}</span>,
    };
  };
  const sel = picked >= 0 ? state(picked) : null;
  const other = sel && sel.B.or !== undefined ? P.buildings[sel.B.or]! : null;
  return (
    <>
      <div class="r-tree" ref={board}>
        <div class="r-board" style={{ width: `${3 * NODE.w + 2 * NODE.gx}px`, height: `${rows * NODE.h + (rows - 1) * NODE.gy}px` }}>
          <svg class="r-branches" width={3 * NODE.w + 2 * NODE.gx} height={rows * NODE.h + (rows - 1) * NODE.gy} aria-hidden="true">
            {BRANCHES.map(([a, b]) => {
              const from = nodeXY(a), to = nodeXY(b), x0 = from.left + NODE.w, y0 = from.top + NODE.h / 2, x1 = to.left, y1 = to.top + NODE.h / 2, mid = x0 + NODE.gx / 2;
              return <path key={`${a}-${b}`} class={(t.built[a] ?? 0) > 0 ? 'on' : ''} d={y0 === y1 ? `M${x0} ${y0}H${x1}` : `M${x0} ${y0}H${mid}V${y1}H${x1}`} />;
            })}
          </svg>
          {Object.keys(TREE_AT).map(Number).map((b) => {
            const pair = EITHER.find(([a]) => a === b);
            if (pair) {
              return (
                <div key={b} class="r-node r-pair" style={nodeAt(b)} role="group" aria-label={`${P.buildings[pair[0]]!.name} or ${P.buildings[pair[1]]!.name}`}>
                  {pair.map((h) => {
                    const q = state(h);
                    return <button key={h} class={`r-half ${q.cls}`} aria-pressed={picked === h} aria-label={q.label} onClick={() => pick(h)}><b>{q.B.name}</b></button>;
                  })}
                  <i class="r-or">or</i>
                </div>
              );
            }
            const q = state(b);
            return (
              <button key={b} class={`r-node ${q.cls}`} style={nodeAt(b)} aria-pressed={picked === b} aria-label={q.label} onClick={() => pick(b)}>
                <span class="r-emb" aria-hidden="true"><img class={q.max > 1 ? 'has' : ''} src={q.picture} alt="" />{q.max > 1 && <span class="r-pips">{Array.from({ length: q.max }, (_, i) => <i key={i} class={i < q.level ? 'on' : ''} />)}</span>}</span>
                <span class="r-nname"><b>{q.name}</b><small>{q.line}</small></span>
              </button>
            );
          })}
        </div>
      </div>
      {!sel && <div class="r-treebar r-hint" role="note">Tap a place to see what it is, what it costs and what it needs. Nothing is built until you say so here.</div>}
      {sel && (
        <div class="r-treebar" role="group" aria-label={sel.name}>
          <img src={placeIcon(townLook(t.people), picked, Math.min(sel.max, sel.level + (sel.done ? 0 : 1)), m.me)} alt="" />
          <span class="r-rname">
            <b>{sel.name}{sel.max > 1 ? ` · level ${sel.level} of ${sel.max}` : ''}</b>
            <small>{levelSays(sel.B, sel.level + (sel.done ? 0 : 1))}.{other && !sel.done ? (sel.never ? '' : ` A town has this or its ${other.name}, never both.`) : ''}</small>
            {!sel.done && sel.why && <small class="r-why">{sel.never ? `${sel.why}: it can never have this.` : sel.why === 'Only one of your towns may have it' ? 'Another town of yours has it: only one may.' : `${sel.why}.`}</small>}
          </span>
          {sel.done
            ? <span class="r-built">Built</span>
            : (
              <button class="r-btn r-build" disabled={!!sel.why} aria-label={`Build the ${sel.name}: ${costWords(sel.price)}`} onClick={() => { m.give({ t: 'build', p: m.me, town: site.id, b: picked }); }}>
                <span>Build</span><Cost c={sel.price} />
              </button>
            )}
        </div>
      )}
    </>
  );
}

/**
 * The Market's counter: say what you give, and each of the other three is offered for it by the lot, one lot
 * or five at a tap. Whatever is taken costs twice its worth (`marketLot`).
 */
function MarketCounter({ m, town, name }: { m: RealmGame; town: number; name: string }) {
  const side = m.g.sides[m.me]!;
  const [give, setGive] = useState<Res>('gold');
  return (
    <div class="r-market" role="group" aria-label={name}>
      <span class="r-lbl">{name}: you give</span>
      <div class="r-seg r-seg4" role="group" aria-label="You give">
        {RES.map((r) => (
          <button key={r} class={`r-btn ${give === r ? 'on' : ''}`} aria-pressed={give === r} aria-label={`Give ${r}`} onClick={() => setGive(r)}>
            <span class="r-res"><i class={RES_ICON[r]} />{r}</span>
          </button>
        ))}
      </div>
      <span class="r-lbl">And take</span>
      <div class="r-list">
        {RES.filter((r) => r !== give).map((take) => {
          const [gives, takes] = marketLot(give, take, loreOf(side.known).trade), can = Math.floor(side[give] / gives);
          return (
            <div class="r-rec" key={take}>
              <span class="r-rname">
                <b class="r-res"><i class={RES_ICON[take]} />{takes} {take}</b>
                <small>for {gives} {give} · you have {side[take]}</small>
              </span>
              {[1, 5].map((n) => (
                <button key={n} class="r-btn" disabled={can < n} aria-label={`Trade ${gives * n} ${give} for ${takes * n} ${take}`} onClick={() => m.give({ t: 'trade', p: m.me, town, give, take, n })}>
                  {n === 1 ? 'Trade' : '×5'}
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <small class="r-mnote">Whatever you take here costs twice what it is worth. A mine of your own is cheaper.</small>
    </div>
  );
}

/** Everyone who waits in this town, and what it would cost to take them all: the dearest first, as far as the purse goes. */
function musterOf(m: RealmGame, t: Town): { slot: number; n: number }[] {
  const left = { ...m.g.sides[m.me]! }, out: { slot: number; n: number }[] = [];
  for (let slot = people(t.people).creatures.length - 1; slot >= 0; slot--) {
    if (housed(t, slot) === 0) continue;
    const c = creatureIn(t, slot)!, n = affords(left, c, t.pool[slot] ?? 0);
    if (n < 1) continue;
    const price = creatureCost(c, n);
    for (const r of RES) left[r] -= price[r];
    out.push({ slot, n });
  }
  return out;
}

/** Who the recruits go to: a hero in town, or the garrison. */
interface Join { hero: Hero | undefined; to: 0 | 1; whom: (id: number) => void; stay: () => void }

/** A creature's line: how many wait and at what price, and buttons for one of them or all. */
function Recruit({ m, site, t, slot, join }: { m: RealmGame; site: Site; t: Town; slot: number; join: Join; rev: number }) {
  // As this town sells it and grows it: an order or a guild makes its own cheaper, a muster field grows more.
  const c = creatureIn(t, slot)!, have = t.pool[slot] ?? 0, side = m.g.sides[m.me]!, afford = affords(side, c, have);
  const [came, setCame] = useState({ n: 0, k: 0 });
  const price = `${c.gold}${c.iron ? ` + ${c.iron} iron` : ''}${c.crystal > 0 ? ` + ${c.crystal} crystal` : ''}`;
  const take = (n: number) => { if (m.give({ t: 'recruit', p: m.me, town: site.id, slot, n, to: join.to, hero: join.hero?.id }) === '') { sfx.play('ready', 0.5); buzz(10); setCame({ n, k: came.k + 1 }); } };
  return (
    <div class="r-rec" key={c.kind}>
      <button class="r-look" aria-label={`About ${def(c.kind).plural}`} onClick={() => { m.creature.value = c.kind; }}><img src={creatureIcon(c.kind, m.me)} alt="" /></button>
      <span class="r-rname"><b>{def(c.kind).plural}</b><small>{have} waiting · {price} each · {growthIn(t, slot)} more a week</small></span>
      {came.n > 0 && <em class="r-came" key={came.k} aria-hidden="true">+{came.n}</em>}
      <button class="r-btn" disabled={afford < 1} aria-label={`Recruit one ${def(c.kind).name}`} onClick={() => take(1)}>+1</button>
      <button class="r-btn" disabled={afford < 1} aria-label={`Recruit ${afford} ${def(c.kind).plural}`} onClick={() => take(afford)}>{afford > 0 ? `All ${afford}` : 'All'}</button>
    </div>
  );
}

/**
 * Those in town whose better form is raised here now, and what it takes to make them over: a line for each kind in
 * each army, with a button for as many as can be paid for. `only` keeps it to one dwelling's creature.
 */
function Makeovers({ m, site, t, inside, only }: { m: RealmGame; site: Site; t: Town; inside: readonly Hero[]; only?: number; rev: number }) {
  const side = m.g.sides[m.me]!, plain = only === undefined ? -1 : people(t.people).creatures[only]!.kind as number;
  const rows = [...inside.map((h) => ({ hero: h.id, army: h.army, where: `with ${m.name(h)}` })), { hero: -1, army: t.garrison, where: 'in the garrison' }]
    .flatMap((a) => a.army.flatMap((st) => { const how = makeoverIn(t, st.kind); return how && (plain < 0 || st.kind === plain) ? [{ ...a, st, how }] : []; }));
  if (rows.length === 0) return null;
  return (
    <div class="r-makes">
      <span class="r-lbl">Made over for the difference</span>
      {rows.map(({ hero, where, st, how }) => {
        const n = RES.reduce((k, r) => (how.cost[r] > 0 ? Math.min(k, Math.floor(side[r] / how.cost[r])) : k), st.n), to = def(how.to);
        return (
          <div class="r-rec" key={`${hero}:${st.kind}`}>
            <button class="r-look" aria-label={`About ${to.plural}`} onClick={() => { m.creature.value = how.to; }}><img src={creatureIcon(how.to, m.me)} alt="" /></button>
            <span class="r-rname"><b>{st.n} {st.n === 1 ? def(st.kind).name : def(st.kind).plural} into {st.n === 1 ? to.name : to.plural}</b><small>{where} · {costWords(how.cost)} each</small></span>
            <button class="r-btn" disabled={n < 1} aria-label={`Make ${n} ${def(st.kind).plural} ${where} over into ${to.plural}`} onClick={() => { if (m.give({ t: 'makeover', p: m.me, town: site.id, kind: st.kind, n, hero }) === '') { sfx.play('ready', 0.5); buzz(14); } }}>{n >= st.n || n < 1 ? 'All' : n}</button>
          </div>
        );
      })}
    </div>
  );
}

/** The heroes who could be hired here, each with its face and what it is known for. */
function Hires({ m, site, t }: { m: RealmGame; site: Site; t: Town; rev: number }) {
  const g = m.g, P = people(t.people), have = g.heroes.filter((h) => h.owner === m.me).length;
  if ((t.built[TB.tavern] ?? 0) === 0 || have >= REALM.heroMax) return null;
  const why = hireBlock(g, t), price = REALM.heroPrice[have];
  return (
    <>
      {unhired(g, m.me, t.people).map((who) => {
        const c = heroCard(t.people, m.me, who);
        return (
          <button key={who} class="r-btn r-hire" disabled={!!why} aria-label={`Hire ${c.name}, ${c.title}: ${price} gold`} onClick={() => { if (m.give({ t: 'hire', p: m.me, town: site.id, who }) === '') { sfx.play('horn', 0.4); buzz(16); } }}>
            <img class="r-face" src={portrait(P.hero, who, m.me)} alt="" />
            <span class="r-rname">
              <b>Hire {c.name}: {price} gold{why && !why.startsWith('Needs') ? ` (${why.toLowerCase()})` : ''}</b>
              <small>{c.title}. {classOf(P.hero, who).known}{(t.built[TB.drill] ?? 0) > 0 ? ` Begins at level ${REALM.drillLevel}: the ${P.buildings[TB.drill]!.name}.` : ''}</small>
            </span>
          </button>
        );
      })}
    </>
  );
}

/** Whom the recruits join: a hero in town, or nobody (they stay). */
function Joining({ m, inside, join }: { m: RealmGame; inside: readonly Hero[]; join: Join; rev: number }) {
  if (!join.hero) return null;
  return (
    <div class="r-seg" role="group" aria-label="Recruits join">
      {inside.map((h) => (
        <button key={h.id} class={`r-btn ${join.to === 1 && h === join.hero ? 'on' : ''}`} aria-pressed={join.to === 1 && h === join.hero} onClick={() => join.whom(h.id)}>
          {inside.length > 1 ? m.name(h) : `Join ${m.name(h)}`}
        </button>
      ))}
      <button class={`r-btn ${join.to === 0 ? 'on' : ''}`} aria-pressed={join.to === 0} onClick={join.stay}>Stay in town</button>
    </div>
  );
}

/** Everyone who waits, who stands in the garrison and with each hero in town, what is kept here, and heroes for hire. */
function Barracks({ m, site, t, inside, join, rev }: { m: RealmGame; site: Site; t: Town; inside: readonly Hero[]; join: Join; rev: number }) {
  const g = m.g, P = people(t.people), hero = join.hero, all = musterOf(m, t), n = all.reduce((s, q) => s + q.n, 0);
  const bill = { gold: 0, timber: 0, iron: 0, crystal: 0 };
  for (const q of all) { const p = creatureCost(creatureIn(t, q.slot)!, q.n); for (const r of RES) bill[r] += p[r]; }
  return (
    <>
      <Joining m={m} inside={inside} join={join} rev={rev} />
      <div class="r-list">
        {all.length > 1 && (
          <button class="r-btn r-build r-everyone" aria-label={`Recruit everyone you can pay for: ${n} for ${costWords(bill)}`} onClick={() => { for (const q of all) m.give({ t: 'recruit', p: m.me, town: site.id, slot: q.slot, n: q.n, to: join.to, hero: hero?.id }); sfx.play('horn', 0.35); buzz(16); }}>
            <span>Recruit all {n}</span><Cost c={bill} />
          </button>
        )}
        {P.creatures.map((c, slot) => housed(t, slot) > 0 && <Recruit key={c.kind} m={m} site={site} t={t} slot={slot} join={join} rev={rev} />)}
        <Makeovers m={m} site={site} t={t} inside={inside} rev={rev} />
        <div class="r-home">
          <span class="r-lbl">In the garrison</span>
          <Army army={t.garrison} owner={m.me} onLook={(k) => { m.creature.value = k; }} />
          {hero && t.garrison.length > 0 && (
            <button class="r-btn" onClick={() => { for (const st of [...t.garrison]) m.give({ t: 'shift', p: m.me, town: site.id, kind: st.kind, n: st.n, to: 1, hero: hero.id }); }}>
              {inside.length > 1 ? `${m.name(hero)} takes them all` : 'Take them all'}
            </button>
          )}
        </div>
        {towerSpells(g, t).length > 0 && (
          <div class="r-home">
            <span class="r-lbl">The {P.buildings[TB.tower]!.name} teaches</span>
            <span class="r-carried" aria-label={towerSpells(g, t).map((id) => SPELLS[id]!.name).join(', ')}>{towerSpells(g, t).map((id) => <img key={id} src={spellIcon(id)} alt="" />)}</span>
            <small class="r-sub">{towerSpells(g, t).map((id) => SPELLS[id]!.name).join(', ')}. A hero in town learns them from its own sheet: tap it where it stands.</small>
          </div>
        )}
        {site.items.length > 0 && (
          <div class="r-home">
            <span class="r-lbl">Kept here</span>
            <span class="r-carried" aria-label={`Kept here: ${site.items.map((id) => ARTIFACT_NAMES[id]).join(', ')}`}>{site.items.map((id, i) => <img key={i} src={artifactIcon(id)} alt="" />)}</span>
            <small class="r-sub">A hero in town takes them up from its own sheet: tap it where it stands.</small>
          </div>
        )}
        {inside.map((h) => (
          <div class="r-home" key={h.id}>
            <span class="r-lbl">With {m.name(h)}</span>
            <Army army={h.army} owner={m.me} onLook={(k) => { m.creature.value = k; }} />
            {h.army.length > 0 && <button class="r-btn" aria-label={inside.length > 1 ? `${m.name(h)} leaves them all` : undefined} onClick={() => { for (const st of [...h.army]) m.give({ t: 'shift', p: m.me, town: site.id, kind: st.kind, n: st.n, to: 0, hero: h.id }); }}>Leave them all</button>}
          </div>
        ))}
        <Hires m={m} site={site} t={t} rev={rev} />
      </div>
    </>
  );
}

/** One place, tapped where it stands: what it is, and whatever it is for. */
function PlaceCard({ m, site, t, b, join, inside, rev, onPick, onTrade, onClose }: { m: RealmGame; site: Site; t: Town; b: number; join: Join; inside: readonly Hero[]; rev: number; onPick: (b: number) => void; onTrade: () => void; onClose: () => void }) {
  const g = m.g, P = people(t.people), q = placeOf(g, t, b), pair = EITHER.find((e) => e.includes(b)), open = !!pair && pair.every((h) => (t.built[h] ?? 0) === 0);
  const picture = placeIcon(townLook(t.people), b, Math.max(1, q.level), m.me);
  const spells = b === TB.tower ? towerSpells(g, t) : [];
  return (
    <div class="r-card r-place" role="group" aria-label={q.B.name}>
      <div class="r-phead">
        <img src={picture} alt="" />
        <span class="r-rname">
          <b>{q.level > 0 ? `${levelName(q.B, q.level)}${q.max > 1 && !q.B.levels ? ` ${ROMAN[q.level]}` : ''}` : q.name}</b>
          <small>{levelSays(q.B, Math.max(1, q.level))}.{open ? ` A town has this or its ${P.buildings[q.B.or!]!.name}, never both.` : ''}</small>
        </span>
        <button class="r-btn r-x" aria-label="Put this away" onClick={onClose}>✕</button>
      </div>
      {open && (
        <div class="r-seg" role="group" aria-label="One of two">
          {pair!.map((h) => <button key={h} class={`r-btn ${h === b ? 'on' : ''}`} aria-pressed={h === b} onClick={() => onPick(h)}>{P.buildings[h]!.name}</button>)}
        </div>
      )}
      {q.level > 0 && q.B.dwelling >= 0 && <><Recruit m={m} site={site} t={t} slot={q.B.dwelling} join={join} rev={rev} /><Joining m={m} inside={inside} join={join} rev={rev} /><Makeovers m={m} site={site} t={t} inside={inside} only={q.B.dwelling} rev={rev} /></>}
      {q.level > 0 && b === TB.academy && <button class="r-btn" onClick={() => { m.library.value = true; }}>To the books</button>}
      {q.level > 0 && b === TB.market && <button class="r-btn" onClick={onTrade}>To the counter</button>}
      {q.level > 0 && b === TB.tavern && <Hires m={m} site={site} t={t} rev={rev} />}
      {spells.length > 0 && <span class="r-guard"><span class="r-carried r-taught">{spells.map((id) => <img key={id} src={spellIcon(id)} alt="" />)}</span> {spells.map((id) => SPELLS[id]!.name).join(', ')}{inside.length > 0 ? `: ${m.name(inside[0]!)} can learn them, tap it where it stands` : ''}</span>}
      {!q.done && (
        <div class="r-pnext">
          <span class="r-rname"><small class="r-lbl">{q.level > 0 ? `Next: ${q.name}` : 'Not built yet'}</small>{q.level > 0 && q.B.sayings && <small>{levelSays(q.B, q.level + 1)}.</small>}{q.why && <small class="r-why">{q.why}</small>}</span>
          <button class="r-btn r-build" disabled={!!q.why} aria-label={`Raise the ${q.name}: ${costWords(q.price)}`} onClick={() => { if (m.give({ t: 'build', p: m.me, town: site.id, b }) === '') onClose(); }}><span>Build</span><Cost c={q.price} /></button>
        </div>
      )}
    </div>
  );
}

type Panel = '' | 'build' | 'recruit' | 'market';

/** Whether anything in a town has ever been tapped on this phone: until then there is a line of advice. */
const KNOWN = 'foothold.town.known';
const knowsTowns = (): boolean => { try { return localStorage.getItem(KNOWN) === '1'; } catch { return true; } };

export function TownSheet({ m, site, rev }: { m: RealmGame; site: Site; rev: number }) {
  const g = m.g, t = g.towns.find((q) => q.site === site.id)!, P = people(t.people), side = g.sides[m.me]!;
  // Every hero of yours in town: recruits join the one you choose (the picked hero, to begin with) unless you
  // say they should stay.
  const inside = m.mineOn(site.x, site.y);
  const [stay, setStay] = useState(false);
  const [whom, setWhom] = useState(-1);
  const hero = inside.find((h) => h.id === whom) ?? inside.find((h) => h.id === m.sel.value) ?? inside[0];
  const join: Join = { hero, to: hero && !stay ? 1 : 0, whom: (id) => { setStay(false); setWhom(id); }, stay: () => setStay(true) };
  const [panel, setPanel] = useState<Panel>('');
  const [picked, setPicked] = useState(-1);
  const [known, setKnown] = useState(knowsTowns);
  useEffect(() => { if (picked >= 0 && !known) { setKnown(true); try { localStorage.setItem(KNOWN, '1'); } catch { /* told again next time */ } } }, [picked]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const canvas = useRef<HTMLCanvasElement>(null), spots = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null), view = useRef<TownView | null>(null);
  const builtToday = t.builtOn === g.day;
  // The other towns of yours, the next after this one first: a ruler may hold several in a country.
  const mine = g.sites.filter((q) => q.kind === ST.Town && q.owner === m.me), at = mine.indexOf(site);
  const others = [...mine.slice(at + 1), ...mine.slice(0, Math.max(0, at))];
  // The Market, once it stands.
  const market = (t.built[TB.market] ?? 0) > 0 ? P.buildings[TB.market]!.name : '';
  const waits = P.creatures.reduce((n, _, slot) => n + (housed(t, slot) > 0 ? t.pool[slot] ?? 0 : 0), 0), taken = musterOf(m, t).length > 0;
  const canBuild = !builtToday && P.buildings.some((_, b) => buildBlock(g, t, b) === '');
  const open = (p: Panel) => { setPicked(-1); setPanel(panel === p ? '' : p); };

  useLayoutEffect(() => {
    const v = new TownView(canvas.current!);
    view.current = v;
    (window as unknown as { __town?: TownView }).__town = v;
    v.onPan = (x) => { if (spots.current) spots.current.style.transform = `translate3d(${-x}px,0,0)`; };
    const fit = () => { v.resize(); setSize({ w: v.width, h: v.height }); };
    fit();
    v.start();
    window.addEventListener('resize', fit);
    return () => { window.removeEventListener('resize', fit); v.stop(); };
  }, []);
  // The scene is told of the town every time anything in the realm changes: whatever is new goes up.
  useEffect(() => {
    view.current?.set({
      id: site.id, look: townLook(t.people), owner: m.me, biome: g.map.biome[site.y * g.map.w + site.x] ?? 0, built: t.built.map((v) => v ?? 0),
      waits: Object.fromEntries(P.buildings.flatMap((B, b) => (B.dwelling >= 0 && (t.built[b] ?? 0) > 0 ? [[b, [creatureIn(t, B.dwelling)!.kind, t.pool[B.dwelling] ?? 0]]] : []))),
      heroes: inside.map((h) => ({ id: h.id, cls: classOf(h.kind, h.who).spec - 1 })),
    });
  }, [rev, site.id]);
  useEffect(() => { setPanel(''); setPicked(-1); }, [site.id]);
  // What is open at the side takes its room from the scene, which moves over: a place tapped stands beside its own card.
  useLayoutEffect(() => {
    const el = root.current?.querySelector('.tv-panel, .r-place'), v = view.current;
    v?.inset(el ? (el as HTMLElement).offsetLeft + (el as HTMLElement).offsetWidth : 0, 82);
    if (picked >= 0 && panel === '') v?.show(picked);
  }, [panel, picked, size.w]);

  // A finger drags the valley along; a tap that did not drag is a tap on whatever is under it.
  const drag = useRef<{ x: number; id: number; moved: boolean } | null>(null);
  const spot = (b: number) => { const s = view.current!.spot(b); return { left: `${s.x}px`, top: `${s.y}px`, width: `${s.w}px`, height: `${s.h}px` }; };
  const plots = size.h > 0 ? Object.keys(TREE_AT).map(Number).flatMap((b) => {
    const pair = EITHER.find(([a]) => a === b), here = pair ? pair.find((h) => (t.built[h] ?? 0) > 0) ?? b : b, q = placeOf(g, t, here);
    const can = q.why === '' && !q.done || (!!pair && q.level === 0 && placeOf(g, t, pair[1]).why === '');
    return q.level > 0 || can ? [{ b: here, q, can, two: !!pair && q.level === 0 }] : [];
  }) : [];
  return (
    <div ref={root} class="r-townview" role="dialog" aria-label={site.name} onScroll={(e) => { e.currentTarget.scrollLeft = 0; }}>
      <div
        class="tv-scene"
        onPointerDown={(e) => { drag.current = { x: e.clientX, id: e.pointerId, moved: false }; }}
        onPointerMove={(e) => { const q = drag.current; if (!q || q.id !== e.pointerId) return; const dx = e.clientX - q.x; if (!q.moved && Math.abs(dx) < 7) return; q.moved = true; q.x = e.clientX; view.current?.drag(dx); }}
        onPointerUp={() => { view.current?.release(); const q = drag.current; if (q?.moved) setTimeout(() => { drag.current = null; }, 0); else drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        onClickCapture={(e) => { if (drag.current?.moved) { e.stopPropagation(); e.preventDefault(); } }}
        onClick={() => { setPicked(-1); setPanel(''); }}
      >
        <canvas ref={canvas} class="field" />
        <div ref={spots} class="tv-spots">
          {plots.map(({ b, q, can, two }) => (
            <button key={b} class={`tv-spot ${q.level > 0 ? 'up' : 'plot'} ${b === TB.walls ? 'low' : ''}`} style={spot(b)} aria-label={q.level > 0 ? `See the ${q.B.name}` : `Where the ${q.B.name}${two ? ` or the ${P.buildings[q.B.or!]!.name}` : ''} would stand`} aria-pressed={picked === b}
              onClick={(e) => { e.stopPropagation(); setPanel(''); setPicked(picked === b ? -1 : b); sfx.play('tap', 0.4); }}>
              {q.level === 0 && <i class="tv-stake" />}
              <span class="tv-name">{can && q.level > 0 && <i class="tv-up" />}{q.level > 0 ? levelName(q.B, q.level) : two ? 'A choice' : q.B.name}</span>
            </button>
          ))}
          {size.h > 0 && inside.map((h, i) => {
            const s = view.current!.rider(i);
            return <button key={`h${h.id}`} class="tv-spot tv-rider" style={{ left: `${s.x}px`, top: `${s.y}px`, width: `${s.w}px`, height: `${s.h}px` }} aria-label={`${m.name(h)} is in town: about ${m.name(h)}`} onClick={(e) => { e.stopPropagation(); m.sheet.value = h.id; }} />;
          })}
        </div>
      </div>
      <div class="r-thead">
        <b class="r-title">{site.name}</b>
        {others.length > 0 && <button class="r-btn r-nexttown" aria-label={`Open ${others[0]!.name}`} onClick={() => { m.town.value = others[0]!.id; }}>{others[0]!.name} ›</button>}
        <span class="r-pill gold" aria-label={`${side.gold} gold`}><i class="coin" /><Count n={side.gold} /></span>
        <span class="r-pill" aria-label={`${side.timber} timber`}><i class="log" /><Count n={side.timber} /></span>
        <span class="r-pill" aria-label={`${side.iron} iron`}><i class="ingot" /><Count n={side.iron} /></span>
        <span class="r-pill crystal" aria-label={`${side.crystal} crystal`}><i class="gem" /><Count n={side.crystal} /></span>
        <span class="r-grow" />
        <button class="r-btn r-x" aria-label="Back to the map" onClick={() => { m.town.value = -1; }}>✕</button>
      </div>
      {panel !== '' && (
        <div class="r-card tv-panel">
          {panel === 'build' && <><span class="r-lbl">{builtToday ? 'Built today: one building a day' : 'Build: one a day'}</span><TownTree m={m} site={site} t={t} rev={rev} first={-1} onPick={(b) => view.current?.show(b)} /></>}
          {panel === 'recruit' && <><span class="r-lbl">Recruit{hero ? '' : ': into the garrison'}</span><Barracks m={m} site={site} t={t} inside={inside} join={join} rev={rev} /></>}
          {panel === 'market' && market && <MarketCounter m={m} town={site.id} name={market} />}
        </div>
      )}
      {picked >= 0 && panel === '' && <PlaceCard key={picked} m={m} site={site} t={t} b={picked} join={join} inside={inside} rev={rev} onPick={setPicked} onTrade={() => { setPicked(-1); setPanel('market'); }} onClose={() => setPicked(-1)} />}
      {!known && panel === '' && picked < 0 && <span class="r-toast tv-hint" role="note">Tap a place to see what it is for. A hammer marks ground you can build on this morning.</span>}
      <div class="tv-dock">
        {market && <button class={`r-btn ${panel === 'market' ? 'on' : ''}`} aria-pressed={panel === 'market'} aria-label={panel === 'market' ? 'Back to the town' : `Open the ${market}`} onClick={() => open('market')}><img src={icon('scales')} alt="" />{market}</button>}
        <button class={`r-btn ${panel === 'recruit' ? 'on' : ''}`} aria-pressed={panel === 'recruit'} aria-label="Recruit" onClick={() => open('recruit')}><img src={icon('swords')} alt="" />Recruit{waits > 0 && <em class={taken ? '' : 'dim'}>{waits}</em>}</button>
        <button class={`r-btn ${panel === 'build' ? 'on' : ''}`} aria-pressed={panel === 'build'} aria-label="Build" onClick={() => open('build')}><img src={icon('hammer')} alt="" />Build{canBuild && <em class="now">!</em>}</button>
      </div>
    </div>
  );
}
