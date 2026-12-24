// The Realm's screen: the painted map, and the few panels a morning needs laid over it.
import { useEffect, useRef, useState } from 'preact/hooks';
import { SK, SKILLS, def } from '../../sim/data';
import { ARTIFACTS, DWELLINGS, EITHER, REALM, RES, SKILL_SAYS, SPELLS, TB, TIER_NAMES, affords, buildingCost, classOf, costWords, heroCard, howMany, isMine, levelName, marketLot, people, type Purse, type Res } from '../../realm/data';
import { bandsMark, buildBlock, castOf, crossroadsOf, hireBlock, hiresAt, lyingAt, teachesAt, type Forecast } from '../../realm/day';
import { creatureIn, growthIn, income, learntOf, manaOf, mpOf, offer, picksWaiting, skillOf, towerSpells, townsOf, unhired } from '../../realm/state';
import { ST, type DayEvent, type FightReport, type Hero, type Realm, type Site, type Stack, type Town } from '../../realm/types';
import { sfx } from '../sound';
import { ToyBox } from '../toys';
import { K, type Faction } from '../../sim/types';
import { INK, bannerOf, creatureFrame, paintArtifact, paintCreature, paintPortrait, paintSpell } from './art';
import { survivors, FIGURES } from '../../sim/battle';
import { BattleShow } from './battleview';
import { RealmRenderer } from './draw';
import { dress, icon } from './icons';
import { dawnOrders, realmBot } from '../../ai/realm';
import { Army, Item, SpellLine, artifactIcon, listed, portrait } from './bits';
import { RealmGame, type PathView, type Stop } from './game';
import { CreatureCard } from './Creature';
import { TownSheet } from './Town';
import { SmallMap } from './smallmap';
import { clearRealm, saveRealm, wake, type SavedRealm } from './save';
import './realm.css';

/** The Way Home, by its place among the spells. */
const HOME_SPELL = SPELLS.findIndex((sp) => sp.home);

interface Pt { x: number; y: number }

/** Touch on the map: one finger drags it, two pinch to zoom, a tap picks or sends. */
function attachRealmInput(canvas: HTMLCanvasElement, m: RealmGame): () => void {
  const pts = new Map<number, Pt>();
  let start: (Pt & { t: number; moved: boolean }) | null = null;
  let pinch = 0, mid: Pt | null = null;
  const at = (e: PointerEvent): Pt => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: PointerEvent) => {
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    const p = at(e);
    pts.set(e.pointerId, p);
    if (pts.size === 1) start = { ...p, t: performance.now(), moved: false };
    else {
      if (start) start.moved = true;
      const [a, b] = [...pts.values()] as [Pt, Pt];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
      mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
  };
  const move = (e: PointerEvent) => {
    const prev = pts.get(e.pointerId);
    if (!prev) return;
    const p = at(e);
    pts.set(e.pointerId, p);
    if (pts.size === 1 && start) {
      if (!start.moved && Math.hypot(p.x - start.x, p.y - start.y) > 9) start.moved = true;
      if (start.moved) m.panBy(p.x - prev.x, p.y - prev.y);
    } else if (pts.size >= 2) {
      const [a, b] = [...pts.values()] as [Pt, Pt];
      const d = Math.hypot(a.x - b.x, a.y - b.y), c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (pinch > 0 && d > 0) m.zoomAt(c.x, c.y, d / pinch);
      if (mid) m.panBy(c.x - mid.x, c.y - mid.y);
      pinch = d;
      mid = c;
    }
  };
  const up = (e: PointerEvent) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (pts.size === 1 && start && !start.moved && performance.now() - start.t < 650) {
      const w = m.toWorld(p.x, p.y);
      m.tap(w.x, w.y);
    }
    pts.delete(e.pointerId);
    pinch = 0;
    mid = null;
    if (pts.size === 1) {
      const [q] = [...pts.values()] as [Pt];
      start = { ...q, t: 0, moved: true };
    } else if (pts.size === 0) start = null;
  };
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    m.zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', wheel, { passive: false });
  return () => {
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', up);
    canvas.removeEventListener('pointercancel', up);
    canvas.removeEventListener('wheel', wheel);
  };
}

const SITE_WORDS: Record<number, string> = {
  [ST.Town]: 'A town',
  [ST.Gold]: `A gold mine: ${REALM.goldMine} gold every morning to whoever's flag flies here`,
  [ST.Crystal]: `A crystal mine: ${REALM.crystalMine} crystal every morning to whoever's flag flies here`,
  [ST.Sawmill]: `A sawmill: ${REALM.sawmill} timber every morning to whoever's flag flies here`,
  [ST.IronMine]: `An iron mine: ${REALM.ironMine} iron every morning to whoever's flag flies here`,
  [ST.Chest]: 'Gold, or experience for the hero who opens it',
  [ST.Lookout]: 'A lookout: its flag shows you the country for a long way round',
  [ST.Den]: 'Wild things hold the crossing. Nobody passes while they stand',
  [ST.Barrow]: 'An old grave. What lies in it is for the hero who gets to it',
  [ST.Shrine]: 'A shrine. Any hero who comes here learns its spell, if it has room for one more',
  [ST.Well]: 'A well. A hero who drinks here has its mana whole again',
  [ST.Lair]: 'A lair. While it stands, a band comes out of it every week or two to the crossroads of this country',
  [ST.Camp]: 'A band out of its lair, at the crossroads',
  [ST.Dwelling]: 'A dwelling',
};

/** What a dwelling offers: who is for hire, how many wait, at what price, and how many more come each week. */
function dwellingLine(s: Site): string {
  const d = DWELLINGS[s.tier % DWELLINGS.length]!, n = s.pool ?? 0;
  return `${def(d.kind).plural} serve here for gold: ${n === 0 ? 'none wait today' : `${n} wait`}, ${d.gold} gold each, ${d.growth} more a week. ${d.says}. ${s.guards.length > 0 ? 'Wild things hold it now' : 'A hero standing here in the morning hires them: tap its face'}`;
}

/** What a band at a crossroads is about, and what a mine has coming: a line for the card, or nothing. */
function bandLine(g: Realm, s: Site, me: number): string {
  const days = (camp: Site): number => Math.max(1, REALM.bandWaits - (g.day - (camp.at ?? g.day)));
  const say = (n: number): string => (n === 1 ? 'tonight' : `in ${n} days`);
  if (s.kind === ST.Camp) {
    const mark = bandsMark(g, s);
    if (!mark || (s.at ?? -1) < 0) return 'It waits for a mine in this country that flies a flag and that nobody watches';
    return `It has marked ${mark.name}${mark.owner === me ? ', which is yours' : ''}, and takes it ${say(days(s))} unless a hero stands by the mine or the band is broken`;
  }
  if (isMine(s.kind) && s.owner >= 0) {
    const camp = crossroadsOf(g, s);
    if (camp && !camp.gone && (camp.at ?? -1) >= 0 && bandsMark(g, camp) === s) return `The band at ${camp.name} has marked it, and takes it ${say(days(camp))}. A hero standing by keeps it; so does breaking the band`;
  }
  return '';
}

const VERDICT = ['Looks easy', 'A fair fight', 'A costly fight', 'Deadly: you would lose', 'Too close to call'];

/** What a scout says of a fight at the end of the picked hero's road: who is there, and how it would go today. */
function FightLines({ m, f, foe }: { m: RealmGame; f: Forecast; foe: number }) {
  const h = m.hero(), cast = h ? castOf(h) : -1;
  return (
    <>
      {cast >= 0 && h && <span class="r-guard">{m.name(h)} will cast {SPELLS[cast]!.name}.</span>}
      {f.what !== 'guards' && (f.known
        ? <span class="r-guard">{f.what === 'town' ? 'Defended by' : 'With'} <Army army={f.foe} owner={foe} />{f.lead > 0 && f.what === 'town' ? ' and a hero' : ''}{f.towers > 0 ? ` behind ${f.towers} arrow towers` : ''}</span>
        : <span class="r-guard">You can't see who is there from here.</span>)}
      <span class={`r-verdict v${f.verdict}`}>
        {f.known ? VERDICT[f.verdict] : 'No telling how a fight would go'}
        {f.known && f.losses.length > 0 && f.verdict < 3 && <> · you would lose <Army army={f.losses} owner={m.me} /></>}
      </span>
    </>
  );
}

/** When a road reaches one of its stops, and whether the day has room for more after its last. */
function eta(pv: PathView, stop: Stop): string {
  const nights = pv.nights[stop.at] ?? 0, last = stop === pv.stops[pv.stops.length - 1];
  if (nights > 0) return `There in ${nights + 1} days`;
  return last && pv.spare >= 100 ? 'There today, with some of the day to spare: tap another place to go on from there' : 'There today';
}

function SiteCard({ m, s }: { m: RealmGame; s: Site; rev: number }) {
  const pv = m.path();
  const stop = pv?.stops.find((st) => st.x === s.x && st.y === s.y);
  const owner = s.owner === m.me ? 'Yours' : s.owner >= 0 ? "The rival's" : '';
  // A town is of the people who built it, whoever holds it: theirs are the creatures it recruits.
  const builders = s.kind === ST.Town ? people(m.g.towns.find((q) => q.site === s.id)?.people ?? 'knight').name : '';
  const band = m.phase.value === 'morning' && m.g.map.regions.length > 0 ? bandLine(m.g, s, m.me) : '';
  // A town that is nobody's: whose creatures it raises, and (in sight) who holds it.
  const hold = s.kind === ST.Town && s.owner < 0 ? m.g.towns.find((q) => q.site === s.id) : undefined;
  const raises = hold ? people(hold.people).creatures.filter((_, slot) => people(hold.people).buildings.some((b, i) => b.dwelling === slot && (hold.built[i] ?? 0) > 0)).map((c) => def(c.kind).plural) : [];
  const inSight = m.g.sides[m.me]!.vis[s.y * m.g.map.w + s.x] === 1;
  return (
    <div class="r-card r-site" role="status">
      <b class="r-title">{s.name.replace(/^a /, 'A ')}</b>
      <span>{owner ? `${owner}. ` : ''}{s.kind === ST.Dwelling ? dwellingLine(s) : SITE_WORDS[s.kind]}{builders ? ` of ${builders}` : ''}{hold ? `, and nobody's. Take it and it is yours to build: it raises ${raises.slice(0, -1).join(', ')} and ${raises[raises.length - 1]}` : ''}</span>
      {hold && !stop?.fight && (inSight ? <span class="r-guard">Held by <Army army={hold.garrison} owner={-1} words onLook={(k) => { m.creature.value = k; }} /></span> : <span class="r-guard">Its garrison is out of sight</span>)}
      {s.kind === ST.Barrow && s.items.map((id, i) => <Item key={i} id={id} />)}
      {s.kind === ST.Shrine && s.spell >= 0 && <SpellLine id={s.spell} />}
      {s.guards.length > 0 && <span class="r-guard">Guarded by <Army army={s.guards} owner={-1} words onLook={(k) => { m.creature.value = k; }} /></span>}
      {band && <span class="r-band">{band}.</span>}
      {stop?.fight && <FightLines m={m} f={stop.fight} foe={s.owner} />}
      {pv && stop && <span class="r-eta">{eta(pv, stop)}</span>}
    </div>
  );
}

/** The card for a road that ends at a rival hero in the open. */
function FoeCard({ m, pv }: { m: RealmGame; pv: PathView; rev: number }) {
  const stop = pv.stops.find((st) => st.fight?.what === 'hero')!, o = m.heroOn(stop.x, stop.y);
  const picked = m.hero(), hunter = picked && picked.hunt >= 0 ? picked : undefined;
  return (
    <div class="r-card r-site" role="status">
      <b class="r-title">{o ? `${m.name(o)}, level ${o.lvl}` : "The rival's hero"}</b>
      <span>{hunter ? `${m.name(hunter)} is after it, and follows where it goes for as long as it is in sight: heroes that meet on the road fight.` : "The rival's hero. It will have moved by the time you get there: heroes that meet on the road fight."}</span>
      {o && o.items.length > 0 && <span class="r-guard">It carries <span class="r-carried" aria-label={o.items.map((id) => ARTIFACTS[id]?.name).join(', ')}>{o.items.map((id, i) => <img key={i} src={artifactIcon(id)} alt="" />)}</span> {o.items.map((id) => ARTIFACTS[id]?.name).join(', ')}</span>}
      <FightLines m={m} f={stop.fight!} foe={o ? o.owner : 1} />
      <span class="r-eta">{eta(pv, stop)}</span>
    </div>
  );
}

/** How much of a hero's march today is left, and how much of that its road will use: the rest is a day not yet spent. */
function March({ m, h }: { m: RealmGame; h: Hero; rev: number }) {
  const pv = m.sel.value === h.id && m.phase.value === 'morning' ? m.path() : null, full = Math.max(1, mpOf(h));
  const planned = pv ? (pv.nights[pv.nights.length - 1]! > 0 ? h.mp : Math.max(0, h.mp - pv.spare)) : 0;
  return (
    <span class="r-mp" aria-label={pv ? `Today's march: ${Math.round((planned * 100) / full)}% of it is spoken for` : 'Movement left today'}>
      <i style={{ width: `${Math.round((h.mp * 100) / full)}%` }} />
      {planned > 0 && <em style={{ width: `${Math.round((planned * 100) / full)}%` }} />}
    </span>
  );
}

/** Whether a hero has something waiting for its ruler to choose: a skill, or what to take from a chest. */
const choosing = (h: Hero): boolean => h.chests.length > 0 || (picksWaiting(h) > 0 && h.down === 0);

/**
 * A hero in the row along the bottom: a face and no more, so that three of them leave the map its screen (Kyle,
 * Dec 22: "Navigating the overworld is still very clunky when you have 3 heroes recruited, since they take up so
 * much of the screen"). A tap picks it and goes to it, and another opens its sheet. Its army and orders are in the tray.
 */
function HeroFace({ m, h, rev }: { m: RealmGame; h: Hero; rev: number }) {
  const on = m.sel.value === h.id, morning = m.phase.value === 'morning';
  // Something is taught where it stands that it does not know and has room for: its face says so, since the
  // sheet is where a spell is learnt (Kyle built every building and never found The Way Home).
  const lesson = morning && !h.down && h.spells.length < REALM.spells && teachesAt(m.g, h).some((i) => !h.spells.includes(i));
  return (
    <div class="r-hwrap">
      <button
        class={`r-hero ${on ? 'on' : ''} ${h.down ? 'down' : ''}`} aria-pressed={on} aria-label={`${m.name(h)}, level ${h.lvl}`}
        onClick={() => {
          // The first tap picks it and goes to it. A tap on the hero already picked, and in sight, opens its own sheet.
          const put = m.later.value.includes(h.id);
          if (on && !put && (h.down > 0 || m.inView(h.x, h.y))) { m.sheet.value = h.id; return; }
          m.sel.value = h.id;
          m.info.value = -1;
          m.later.value = m.later.value.filter((id) => id !== h.id);
          if (!h.down) m.centreOn(h.x, h.y);
          m.bump();
        }}
      >
        <img class="r-face" src={portrait(h.kind, h.who, h.owner)} alt="" />
        {h.down ? <span class="r-back">day {h.down}</span> : <March m={m} h={h} rev={rev} />}
      </button>
      <i class="r-lvl" aria-hidden="true">{h.lvl}</i>
      {lesson && <em class="r-lesson" role="img" aria-label={`${m.name(h)} can learn a spell here: tap its face`} />}
      {morning && choosing(h) && <em class="r-star" role="img" aria-label={`${m.name(h)} has something to choose: tap its face`} />}
    </div>
  );
}

/** The picked hero in the tray: its name, its army, its march and its mana. It opens the hero's own sheet. */
function HeroPlate({ m, h, rev }: { m: RealmGame; h: Hero; rev: number }) {
  const lead = h.with >= 0 ? m.g.heroes[h.with] : undefined;
  return (
    <button class="r-plate" aria-label={`About ${m.name(h)}`} onClick={() => { m.sheet.value = h.id; }}>
      <span class="r-who">
        <b>{m.name(h)} <i>lvl {h.lvl}{lead && !h.down ? ` · with ${m.name(lead).replace(/^(Sir|Lady|Brother|Sister) /, '')}` : ''}</i></b>
        {h.down ? <span class="r-sub">Back on day {h.down}</span> : <Army army={h.army} owner={h.owner} max={4} />}
        {h.items.length > 0 && <span class="r-carried" aria-label={`Carries ${h.items.map((id) => ARTIFACTS[id]?.name).join(', ')}`}>{h.items.map((id, i) => <img key={i} src={artifactIcon(id)} alt="" />)}</span>}
        {!h.down && <March m={m} h={h} rev={rev} />}
        {!h.down && h.spells.length > 0 && <span class="r-mp r-mana" aria-label={`Mana: ${h.mana} of ${manaOf(h)}`}><i style={{ width: `${Math.round((h.mana * 100) / manaOf(h))}%` }} /></span>}
      </span>
      <i class="r-more-mark" aria-hidden="true">›</i>
    </button>
  );
}

/** A hero, looked at closely: its face and title, what it is known for, how far it is to the next level, what it has learnt. */
function HeroSheet({ m, h }: { m: RealmGame; h: Hero; rev: number }) {
  const card = heroCard(m.g.sides[h.owner]!.people, h.owner, h.who), cls = classOf(h.kind, h.who);
  const need = REALM.levelXp * h.lvl, top = h.lvl >= REALM.levelMax;
  const learnt = h.skills.map((n, sk) => ({ sk, n })).filter((s) => s.n > 0);
  const close = () => { m.sheet.value = -1; };
  // What can be done with what it carries, this morning: handed to a hero of yours standing with it, left in a
  // town of yours or an open barrow, and what lies there taken up.
  const morning = m.phase.value === 'morning' && !h.down;
  const g = m.g, towns = townsOf(g, h.owner);
  const here = morning ? lyingAt(m.g, h) : undefined;
  const beside = morning ? m.mineOn(h.x, h.y).filter((q) => q.id !== h.id) : [];
  const full = h.items.length >= REALM.carry;
  // Magic: what it knows, what it has ready, and what is taught where it stands.
  const teach = morning ? teachesAt(m.g, h).filter((i) => !h.spells.includes(i)) : [];
  const hires = morning && h.owner === m.me ? hiresAt(m.g, h) : undefined;
  const noRoom = h.spells.length >= REALM.spells;
  return (
    <div class="r-veil" onClick={close}>
      <div class="r-card r-herosheet" role="dialog" aria-label={card.name} onClick={(e) => e.stopPropagation()}>
        <div class="r-hhead">
          <img class="r-bigface" src={portrait(h.kind, h.who, h.owner)} alt="" />
          <div class="r-hname">
            <b class="r-title">{card.name}</b>
            <span class="r-sub">{card.title} · {cls.name}, level {h.lvl}</span>
            {top
              ? <span class="r-sub">There is nothing more for {card.name} to learn.</span>
              : <span class="r-xp" aria-label={`${h.xp} of ${need} experience to level ${h.lvl + 1}`}><i style={{ width: `${Math.min(100, Math.round((h.xp * 100) / need))}%` }} /><small>{h.xp} of {need} to level {h.lvl + 1}</small></span>}
            <span class="r-xp r-manabar" aria-label={`${h.mana} of ${manaOf(h)} mana`}><i style={{ width: `${Math.min(100, Math.round((h.mana * 100) / manaOf(h)))}%` }} /><small>{h.mana} of {manaOf(h)} mana</small></span>
          </div>
          <button class="r-btn r-x" aria-label="Back to the map" onClick={close}>✕</button>
        </div>
        {hires && (() => {
          // A dwelling it stands on: who is for hire, and buttons to hire one or all it can pay for.
          const d = DWELLINGS[hires.tier % DWELLINGS.length]!, waits = hires.pool ?? 0, can = Math.min(waits, Math.trunc(m.g.sides[m.me]!.gold / d.gold));
          return (
            <div class="r-learnt r-items r-hire">
              <span class="r-lbl">For hire here, at {hires.name}</span>
              <span class="r-skill"><b>{def(d.kind).plural}.</b> {waits === 0 ? 'None wait today' : `${waits} wait`}, {d.gold} gold each, {d.growth} more a week. {d.says}.</span>
              <span class="r-hirebtns">
                <button class="r-btn" disabled={can < 1} aria-label={`Hire one of the ${def(d.kind).plural}`} onClick={() => m.give({ t: 'enlist', p: m.me, hero: h.id, n: 1 })}>+1</button>
                <button class="r-btn" disabled={can < 1} aria-label={`Hire all the ${def(d.kind).plural} you can pay for`} onClick={() => m.give({ t: 'enlist', p: m.me, hero: h.id, n: can })}>All {can > 0 ? `(${can}, ${can * d.gold} gold)` : ''}</button>
              </span>
            </div>
          );
        })()}
        <div class="r-known"><span class="r-lbl">Known for</span><span>{cls.known}</span></div>
        <div class="r-learnt r-items">
          <span class="r-lbl">Carries {h.items.length} of {REALM.carry}</span>
          {h.items.length === 0 && <span class="r-sub">Nothing yet. Artifacts lie in old graves, behind whatever guards them.</span>}
          {h.items.map((id, slot) => (
            <Item key={`${slot}:${id}`} id={id}>
              {beside.map((q) => (
                <button key={q.id} class="r-btn" disabled={q.items.length >= REALM.carry} aria-label={`Hand the ${ARTIFACTS[id]!.name} to ${m.name(q)}`} onClick={() => m.give({ t: 'hand', p: m.me, hero: h.id, slot, to: q.id })}>To {m.name(q).replace(/^(Sir|Lady|Brother|Sister) /, '')}</button>
              ))}
              {here && <button class="r-btn" aria-label={`Leave the ${ARTIFACTS[id]!.name} ${here.kind === ST.Town ? `in ${here.name}` : 'here'}`} onClick={() => m.give({ t: 'drop', p: m.me, hero: h.id, slot })}>Leave {here.kind === ST.Town ? 'in town' : 'here'}</button>}
            </Item>
          ))}
        </div>
        {here && here.items.length > 0 && (
          <div class="r-learnt r-items">
            <span class="r-lbl">{here.kind === ST.Town ? `Kept in ${here.name}` : `Lying in ${here.name}`}</span>
            {here.items.map((id, i) => (
              <Item key={`${i}:${id}`} id={id}>
                <button class="r-btn" disabled={full} aria-label={`Take the ${ARTIFACTS[id]!.name}${full ? ': it carries all it can' : ''}`} onClick={() => m.give({ t: 'pick', p: m.me, hero: h.id, i })}>Take</button>
              </Item>
            ))}
          </div>
        )}
        <div class="r-learnt r-items">
          <span class="r-lbl">Knows {h.spells.length} of {REALM.spells} spells</span>
          {h.spells.length === 0 && <span class="r-sub">None yet. A {people(m.g.sides[h.owner]!.people).buildings[TB.tower]!.name} in your town teaches spells, and so do shrines.</span>}
          {h.spells.map((id) => {
            const sp = SPELLS[id]!, on = h.ready === id;
            const spent = (sp.march && h.wind > 0) || (sp.sight && h.eye > 0);
            return (
              <SpellLine key={id} id={id}>
                {morning && sp.home && towns.length > 1 && towns.map((t) => (
                  <button key={t.site} class="r-btn" disabled={h.mana < sp.cost || (g.sites[t.site]!.x === h.x && g.sites[t.site]!.y === h.y)} aria-label={`Cast ${sp.name} to ${g.sites[t.site]!.name}${h.mana < sp.cost ? `: needs ${sp.cost} mana` : ''}`} onClick={() => m.give({ t: 'cast', p: m.me, hero: h.id, spell: id, to: t.site })}>To {g.sites[t.site]!.name}</button>
                ))}
                {morning && sp.kind === 'road' && !(sp.home && towns.length > 1) && (
                  <button class="r-btn" disabled={!!spent || h.mana < sp.cost} aria-label={`Cast ${sp.name}${spent ? ': cast already today' : h.mana < sp.cost ? `: needs ${sp.cost} mana` : ''}`} onClick={() => m.give({ t: 'cast', p: m.me, hero: h.id, spell: id })}>{spent ? 'Cast today' : 'Cast'}</button>
                )}
                {sp.kind === 'battle' && (
                  <button class={`r-btn ${on ? 'on' : ''}`} aria-pressed={on} disabled={!morning} aria-label={on ? `${sp.name} is ready: tap to have no spell ready` : `Make ${sp.name} ready`} onClick={() => m.give({ t: 'ready', p: m.me, hero: h.id, spell: on ? -1 : id })}>{on ? 'Ready' : 'Make ready'}</button>
                )}
                {morning && <button class="r-btn" aria-label={`Forget ${sp.name}`} onClick={() => m.give({ t: 'forget', p: m.me, hero: h.id, spell: id })}>Forget</button>}
              </SpellLine>
            );
          })}
        </div>
        {teach.length > 0 && (
          <div class="r-learnt r-items">
            <span class="r-lbl">Taught here</span>
            {teach.map((id) => (
              <SpellLine key={id} id={id}>
                <button class="r-btn" disabled={noRoom} aria-label={`Learn ${SPELLS[id]!.name}${noRoom ? ': it has no room for another spell' : ''}`} onClick={() => m.give({ t: 'learn', p: m.me, hero: h.id, spell: id })}>Learn</button>
              </SpellLine>
            ))}
          </div>
        )}
        <div class="r-learnt">
          <span class="r-lbl">Has learnt</span>
          {learnt.length === 0 && <span class="r-sub">Nothing yet. At each new level it picks one of two skills.</span>}
          {learnt.map(({ sk, n }) => <span class="r-skill" key={sk}><b>{SKILLS[sk]!.name}{n > 1 ? ` ${n}` : ''}.</b> {SKILL_SAYS[sk]}{n > 1 ? `, ${n} times over` : ''}.</span>)}
        </div>
        <div class="r-home">
          <span class="r-lbl">{h.down ? `Back on day ${h.down}` : 'Leads'}</span>
          {!h.down && <Army army={h.army} owner={h.owner} onLook={(k) => { m.creature.value = k; }} />}
        </div>
      </div>
    </div>
  );
}

/** The hero that has something to choose this morning, and what: a skill at a new level, or what to take from a chest. */
function Picks({ m }: { m: RealmGame; rev: number }) {
  const h = m.g.heroes.find((q) => q.owner === m.me && choosing(q) && !m.later.value.includes(q.id));
  if (!h) return null;
  // It can wait: a star on the hero's face is the way back to it.
  const later = <button class="r-btn r-x" aria-label={`Later: a star on ${m.name(h)}'s face keeps it`} onClick={() => { m.later.value = [...m.later.value, h.id]; m.bump(); }}>✕</button>;
  if (h.chests.length > 0) {
    const tier = h.chests[0]!;
    return (
      <div class="r-card r-pick" role="dialog" aria-label="A chest">
        <div class="r-pickhead"><b class="r-title">{m.name(h)} has opened a chest</b>{later}</div>
        <div class="r-two">
          <button class="r-btn" onClick={() => m.give({ t: 'chest', p: m.me, hero: h.id, pick: 0 })}><b>{Math.trunc((REALM.chestGold[tier]! * (100 + 30 * skillOf(h, SK.treasure))) / 100)} gold</b><small>for your treasury</small></button>
          <button class="r-btn" onClick={() => m.give({ t: 'chest', p: m.me, hero: h.id, pick: 1 })}><b>{Math.trunc((REALM.chestXp[tier]! * (100 + 25 * skillOf(h, SK.learning))) / 100)} experience</b><small>for {m.name(h)}</small></button>
        </div>
      </div>
    );
  }
  const [a, b] = offer(h);
  return (
    <div class="r-card r-pick" role="dialog" aria-label="A new skill">
      <div class="r-pickhead"><b class="r-title">{m.name(h)} has a skill to learn</b>{later}</div>
      <div class="r-two">
        {[a, b].map((sk, i) => (
          <button class="r-btn" key={sk} onClick={() => m.give({ t: 'skill', p: m.me, hero: h.id, pick: i })}><b>{SKILLS[sk]!.name}{learntOf(h, sk) > 0 ? ` ${learntOf(h, sk) + 1}` : ''}</b><small>{SKILL_SAYS[sk]}</small></button>
        ))}
      </div>
    </div>
  );
}

/** How a fight came out: who stood on each side, and who is left. */
function FightCard({ m, f }: { m: RealmGame; f: FightReport }) {
  const k: 0 | 1 = f.setup.seats[0].owner === m.me ? 0 : 1;
  const me = f.setup.seats[k], foe = f.setup.seats[1 - k]!;
  const won = f.winner === k, drawn = f.winner === -1;
  const where = f.site >= 0 ? m.g.sites[f.site]!.name : 'the road';
  const lost = (before: readonly Stack[], after: readonly Stack[]): Stack[] =>
    before.map((s) => ({ kind: s.kind, n: s.n - (after.find((a) => a.kind === s.kind)?.n ?? 0) })).filter((s) => s.n > 0);
  const mine = lost(me.army, f.after[k]!), theirs = lost(foe.army, f.after[1 - k]!);
  useEffect(() => { sfx.play(won ? 'win' : drawn ? 'ding' : 'lose', 0.5); }, [f]);
  return (
    <div class="r-veil">
      <div class={`r-card r-fight ${won ? 'won' : drawn ? '' : 'lost'}`} role="dialog" aria-label="A battle">
        <b class="r-title">{won ? 'Victory' : drawn ? 'Nobody won' : f.fled ? 'Your army fell back' : 'Defeat'} at {where}</b>
        <div class="r-sides">
          <div><span class="r-lbl">You lost</span>{mine.length ? <Army army={mine} owner={m.me} /> : <span class="r-army empty">nobody</span>}</div>
          <div><span class="r-lbl">They lost</span>{theirs.length ? <Army army={theirs} owner={foe.owner} /> : <span class="r-army empty">nobody</span>}</div>
        </div>
        {[me, foe].flatMap((seat) => seat.parts.filter((pt) => pt.cast !== undefined && pt.hero >= 0).map((pt) => (
          <span class="r-sub" key={pt.hero}>{m.g.heroes[pt.hero]!.owner === m.me ? m.name(m.g.heroes[pt.hero]!) : `${m.name(m.g.heroes[pt.hero]!)}, the rival's hero,`} cast {SPELLS[pt.cast!]!.name}.</span>
        )))}
        {f.mended.length > 0 && won && <span class="r-sub">First aid: <Army army={f.mended} owner={m.me} /> got up again.</span>}
        {won && f.xp[k]! > 0 && me.hero >= 0 && <span class="r-sub">{leaders(m, me)} {me.parts.filter((pt) => pt.hero >= 0).length > 1 ? 'each ' : ''}learnt {f.xp[k]} experience.</span>}
        <button class="r-btn r-next" onClick={() => m.resume()}>Go on</button>
      </div>
    </div>
  );
}

/** The heroes on one side of a fight, by name: "Sir Aldric", "Sir Aldric and Maren". */
function leaders(m: RealmGame, seat: FightReport['setup']['seats'][number]): string {
  const names = seat.parts.filter((pt) => pt.hero >= 0).map((pt) => m.name(m.g.heroes[pt.hero]!));
  return names.length <= 1 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Whether this is the player's first realm: the advice of the first mornings is for it alone. */
function firstRealm(): boolean {
  try {
    return localStorage.getItem('foothold.realm.known') !== '1';
  } catch {
    return true;
  }
}
function seenRealm(): void {
  try {
    localStorage.setItem('foothold.realm.known', '1');
  } catch { /* private browsing: the advice comes round again */ }
}

/** Who a seat in a fight is, in a few words. */
function seatName(m: RealmGame, f: FightReport, k: number): string {
  const s = f.setup.seats[k]!;
  if (s.hero >= 0) return leaders(m, s);
  if (s.owner === -1) return 'Wild things';
  return f.site >= 0 ? `The garrison of ${m.g.sites[f.site]!.name}` : 'The garrison';
}

/** The face of whoever leads a seat, or what stands for it: the wild things' skull, a garrison's keep. */
function faceOf(m: RealmGame, f: FightReport, k: number) {
  const s = f.setup.seats[k]!, h = s.hero >= 0 ? m.g.heroes[s.hero] : undefined;
  return h ? <img class="r-face" src={portrait(h.kind, h.who, h.owner)} alt="" /> : <img class="r-emblem" src={icon(s.owner === -1 ? 'skull' : 'keep')} alt="" />;
}

/** A battle, watched as it is fought: your side on the left, a count of who is left above, and the result at the end. */
function BattleView({ m, f }: { m: RealmGame; f: FightReport }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const show = useRef<BattleShow | null>(null);
  const [over, setOver] = useState(false);
  const [fast, setFast] = useState(false);
  const [, setCount] = useState(0);
  useEffect(() => {
    const b = new BattleShow(canvas.current!, f, m.g.map.biome[f.y * m.g.map.w + f.x] ?? 0);
    show.current = b;
    b.onCount = () => setCount((n) => n + 1);
    b.onEnd = () => setOver(true);
    b.start();
    const resize = () => b.resize();
    window.addEventListener('resize', resize);
    (window as unknown as { __battle?: BattleShow }).__battle = b;
    return () => {
      b.stop();
      window.removeEventListener('resize', resize);
    };
  }, [f]);
  const b = show.current;
  // A battle too big for its field is fought by figures that each stand for several (`FIGURES`).
  const scale = Math.max(1, Math.ceil(Math.max(...f.setup.seats.map((s) => s.army.reduce((n, st) => n + st.n, 0))) / FIGURES));
  return (
    <div class="r-battle" role="dialog" aria-label="The battle">
      <canvas ref={canvas} class="field" />
      <div class="r-bhead">
        {[0, 1].map((k) => (
          <div class={`r-bside s${k}`} key={k}>
            {faceOf(m, f, k)}
            <span>
              <b class="r-side" style={{ color: bannerOf(f.setup.seats[k]!.owner).light }}>{seatName(m, f, k)}</b>
              <Army army={b ? survivors(b.g, k) : f.setup.seats[k]!.army} owner={f.setup.seats[k]!.owner} />
            </span>
          </div>
        ))}
        {scale > 1 && <span class="r-bscale">Each figure stands for {scale} at the most</span>}
      </div>
      {!over && (
        <div class="r-bbtns">
          <button class="r-btn" onClick={() => { const n = !fast; setFast(n); if (show.current) show.current.speed = n ? 3 : 1; }} aria-pressed={fast}>{fast ? 'Slower ▸' : 'Faster ▸▸'}</button>
          <button class="r-btn" onClick={() => show.current?.skip()}>Skip to the end</button>
        </div>
      )}
      {over && <FightCard m={m} f={f} />}
    </div>
  );
}

function line(m: RealmGame, e: DayEvent): string | null {
  const g = m.g, mine = (id: number) => g.heroes[id]?.owner === m.me;
  switch (e.t) {
    case 'flag': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} raised your flag over ${g.sites[e.site]!.name}.` : e.was === m.me ? `You lost ${g.sites[e.site]!.name}.` : null;
    case 'chest': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} opened ${g.sites[e.site]!.name}.` : null;
    case 'clear': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} cleared ${g.sites[e.site]!.name}: ${e.gold} gold${e.crystal ? `, ${e.crystal} crystal` : ''}.` : `The rival has opened ${g.sites[e.site]!.name}.`;
    case 'found': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} found the ${ARTIFACTS[e.item]!.name} in ${g.sites[e.site]!.name}.` : null;
    case 'full': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} carries all it can: what lies in ${g.sites[e.site]!.name} lies there still.` : null;
    case 'shrine': return !mine(e.hero) ? null : e.learnt ? `${m.name(g.heroes[e.hero]!)} learnt ${SPELLS[e.spell]!.name} at ${g.sites[e.site]!.name}.` : `${m.name(g.heroes[e.hero]!)} has no room for ${SPELLS[e.spell]!.name}: it must forget a spell first.`;
    case 'well': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} drank at ${g.sites[e.site]!.name}: its mana is whole.` : null;
    case 'level': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} reached level ${e.lvl}.` : null;
    case 'fall': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} was beaten, and will be back on day ${e.back}.` : null;
    case 'back': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} is back in town.` : null;
    case 'town': return e.owner === m.me ? `${g.sites[e.site]!.name} is yours.` : `${g.sites[e.site]!.name} has fallen to the rival.`;
    case 'income': return e.p === m.me ? `The morning brings ${listed(RES.filter((r) => e[r] > 0).map((r) => `${e[r]} ${r}`)) || 'nothing'}.` : null;
    case 'week': return `Week ${e.week} begins: new creatures have come to the towns, and the wild things have grown.`;
    case 'fight': {
      const f = e.fight;
      if (f.setup.seats[0].owner !== m.me && f.setup.seats[1].owner !== m.me) return null;
      const k: 0 | 1 = f.setup.seats[0].owner === m.me ? 0 : 1;
      const lost = f.setup.seats[k]!.army.reduce((s, st) => s + st.n, 0) - f.after[k]!.reduce((s, st) => s + st.n, 0);
      const where = f.site >= 0 ? g.sites[f.site]!.name : 'the road';
      return f.winner === k ? `A fight at ${where}: won${lost > 0 ? `, ${lost} lost` : ' without loss'}.` : f.winner === -1 ? `A fight at ${where} that nobody won.` : `A fight at ${where}: lost.`;
    }
    default: return null;
  }
}

/** The picture beside a line of the dusk report. */
function eventIcon(m: RealmGame, e: DayEvent): string {
  const mine = (id: number) => m.g.heroes[id]?.owner === m.me;
  switch (e.t) {
    case 'flag': return mine(e.hero) ? 'flag' : 'lostflag';
    case 'chest': return 'chest';
    case 'clear': return mine(e.hero) ? 'swords' : 'lostflag';
    case 'found': case 'full': return 'chalice';
    case 'shrine': return 'book';
    case 'well': return 'drop';
    case 'level': return 'star';
    case 'fall': return 'skull';
    case 'back': return 'keep';
    case 'town': return e.owner === m.me ? 'keep' : 'lostflag';
    case 'income': return 'gold';
    case 'week': return 'horn';
    case 'fight': return e.fight.winner >= 0 && e.fight.setup.seats[e.fight.winner]!.owner === m.me ? 'swords' : 'skull';
    default: return 'scroll';
  }
}

function Hud({ m, onQuit }: { m: RealmGame; onQuit: () => void }) {
  // Reading this makes the panels draw again whenever the realm changes, and it is handed to every panel that
  // shows the realm: with signals, a panel that keeps any state of its own is drawn again only when what it is
  // handed changes, not whenever the panel above it is.
  const rev = m.rev.value;
  const phase = m.phase.value, g = m.g, side = g.sides[m.me]!;
  const [menu, setMenu] = useState(false);
  const [small, setSmall] = useState(false);
  // The hero whose Way Home chip has been tapped once: the second tap on it is the order.
  const [homing, setHome] = useState(-1);
  useEffect(() => {
    if (homing < 0) return;
    const id = setTimeout(() => setHome(-1), 4000);
    return () => clearTimeout(id);
  }, [homing]);
  const inc = income(g, m.me);
  // While a day plays, the bar shows the day being played and what was in the chest that morning.
  const day = phase === 'day' ? m.was.day : g.day, gold = phase === 'day' ? m.was.gold : side.gold, crystal = phase === 'day' ? m.was.crystal : side.crystal;
  const timber = phase === 'day' ? m.was.timber : side.timber, iron = phase === 'day' ? m.was.iron : side.iron;
  const week = Math.floor((day - 1) / REALM.week) + 1, dow = ((day - 1) % REALM.week) + 1;
  const toast = m.toast.value;
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setTick((n) => n + 1), 3200);
    return () => clearTimeout(id);
  }, [toast]);
  const site = m.siteInfo();
  const heroes = g.heroes.filter((h) => h.owner === m.me);
  const report = m.report.value;
  const picked = m.hero();
  const road = phase === 'morning' ? m.path() : null;
  // The towns the picked hero could be in at once: it knows The Way Home, has the mana, and is not standing in
  // the only one. The chip is beside its other orders, since a spell two taps deep in a sheet is not a quick way home.
  const homeTowns = picked && !picked.down && phase === 'morning' && picked.spells.includes(HOME_SPELL) && picked.mana >= SPELLS[HOME_SPELL]!.cost
    ? townsOf(g, m.me).filter((t) => g.sites[t.site]!.x !== picked.x || g.sites[t.site]!.y !== picked.y) : [];
  const wayHome = homeTowns.length > 0 ? homeTowns : null;
  const armed = !!picked && homing === picked.id && !!wayHome;
  const chips = picked ? 1 + (heroes.filter((h) => !h.down).length > 1 ? 1 : 0) + (picked.gx >= 0 ? 1 : 0) + (m.canGoBack() ? 1 : 0) + (wayHome ? 1 : 0) : 0;
  // A warning at dusk when a rival hero is in sight and within two days' march of a town of yours.
  let near = '';
  for (const o of g.heroes) {
    if (o.owner === m.me || o.down || side.vis[o.y * g.map.w + o.x] === 0) continue;
    const t = g.sites.find((s) => s.kind === ST.Town && s.owner === m.me && Math.hypot(s.x - o.x, s.y - o.y) <= 22);
    if (t) near = `${m.name(o)}, the rival's hero, is in sight, within two days of ${t.name}.`;
  }
  // And when a band has marked a mine of yours.
  if (!near && g.map.regions.length > 0) for (const c of g.sites) {
    if (c.kind !== ST.Camp || c.gone || (c.at ?? -1) < 0) continue;
    const mark = bandsMark(g, c);
    if (mark && mark.owner === m.me) near = `The band at ${c.name} has marked ${mark.name}. ${bandLine(g, mark, m.me).replace(/^.*?, and takes it/, 'It takes it')}.`;
  }
  // A word of advice on the first mornings of a first realm: one thing at a time, and gone once it has been done.
  let tip = '';
  if (phase === 'morning' && !m.look && firstRealm() && !m.battle.value && m.town.value < 0) {
    const lead = heroes[0], t0 = g.towns.find((t) => g.sites[t.site]!.owner === m.me);
    if (g.day === 1 && lead && lead.gx < 0) tip = `Tap a place on the map to send ${m.name(lead)} there. ${g.map.regions.length > 0 ? 'There is a mine near your town that nobody holds, and a sawmill' : 'The mine to the north-east is free for the taking, and so is the sawmill to the south'}.`;
    else if (g.day === 1 && lead && lead.then.length === 0 && picked === lead && road && road.spare >= 100) tip = site ? '' /* its card says so */ : `${m.name(lead)} will be there with some of the day to spare. Tap another place, even one in the fog, and it goes on there today.`;
    else if (g.day === 1 && t0 && t0.builtOn !== 1) tip = 'Now open your Town: build one thing, and recruit. Then Begin the day.';
    else if (g.day === 1) tip = 'That is a morning. Begin the day, and watch.';
    else if (g.day === 2) tip = 'Every morning: one building, new orders if you like, then Begin the day. A hero keeps to its road until it arrives.';
    else if (g.day === 3) tip = 'Wild things guard the best places. Send a hero at them and the card says how the fight would go.';
    else if (g.day === 8) tip = 'A new week: more creatures are waiting in your town, and the wild things have grown.';
    if (g.day > 8) seenRealm();
  }
  const myTowns = g.sites.filter((s) => s.kind === ST.Town && s.owner === m.me);
  const builds = (s: Site): boolean => {
    const t = g.towns.find((q) => q.site === s.id);
    return !!t && t.builtOn !== g.day && people(t.people).buildings.some((_, b) => buildBlock(g, t, b) === '');
  };
  const myTown = myTowns.find(builds) ?? myTowns[0];
  const canBuild = !!myTown && builds(myTown);
  // The tray over the faces: the picked hero's army and orders, until the map is tapped again (`tap`).
  const tray = phase === 'morning' && !!picked && m.tray.value;
  const undoing = picked ? (picked.then.length > 0 ? "Take the last stop off this hero's road" : picked.hunt >= 0 ? 'Call off the hunt' : "Call off this hero's road") : '';
  return (
    <div class={`r-hud ${tray ? '' : 'shut'}`} data-rev={rev}>
      <div class="r-top">
        <span class="r-pill" aria-label={`Week ${week}, day ${dow}`}><b>Week {week}</b> · day {dow}</span>
        <span class="r-pill gold" aria-label={`${gold} gold, ${inc.gold} more every morning`}><i class="coin" /><span class="r-num" key={gold}>{gold}</span><small>+{inc.gold}</small></span>
        <span class="r-pill" aria-label={`${timber} timber${inc.timber > 0 ? `, ${inc.timber} more every morning` : ''}`}><i class="log" /><span class="r-num" key={timber}>{timber}</span>{inc.timber > 0 && <small>+{inc.timber}</small>}</span>
        <span class="r-pill" aria-label={`${iron} iron${inc.iron > 0 ? `, ${inc.iron} more every morning` : ''}`}><i class="ingot" /><span class="r-num" key={iron}>{iron}</span>{inc.iron > 0 && <small>+{inc.iron}</small>}</span>
        <span class="r-pill crystal" aria-label={`${crystal} crystal${inc.crystal > 0 ? `, ${inc.crystal} more every morning` : ''}`}><i class="gem" /><span class="r-num" key={crystal}>{crystal}</span>{inc.crystal > 0 && <small>+{inc.crystal}</small>}</span>
        <span class="r-grow" />
        <button class="r-btn r-menu r-mapbtn" aria-label="The map" onClick={() => setSmall(true)}>
          <i class="im" />
        </button>
        <button class="r-btn r-menu" aria-label="Menu" onClick={() => setMenu(true)}><i class="ig" /></button>
      </div>
      {toast && performance.now() - toast.at < 3200
        ? <div class="r-toast" role="status">{toast.text}</div>
        : tip && !(phase === 'morning' && g.heroes.some((q) => q.owner === m.me && choosing(q))) && <div class="r-toast r-tip" role="note">{tip}</div>}
      {phase === 'morning' && !m.look && g.day > 1 && (
        <div class="r-dawn" key={g.day} aria-hidden="true"><b>{dow === 1 ? `WEEK ${week}` : `DAY ${dow}`}</b><span>{dow === 1 ? 'New creatures have come to the towns' : `Week ${week}`}</span></div>
      )}
      {phase === 'morning' && site && <SiteCard m={m} s={site} rev={rev} />}
      {phase === 'morning' && !site && road?.stops.some((st) => st.fight?.what === 'hero') && <FoeCard m={m} pv={road} rev={rev} />}
      {phase === 'morning' && <Picks m={m} rev={rev} />}
      {m.battle.value && (m.watch.value > 0 ? <BattleView key={m.battle.value.setup.seed} m={m} f={m.battle.value} /> : <FightCard m={m} f={m.battle.value} />)}
      {phase === 'morning' && m.town.value >= 0 && g.sites[m.town.value]!.owner === m.me && <TownSheet m={m} site={g.sites[m.town.value]!} rev={rev} />}
      {m.sheet.value >= 0 && g.heroes[m.sheet.value]?.owner === m.me && !m.battle.value && <HeroSheet m={m} h={g.heroes[m.sheet.value]!} rev={rev} />}
      {m.creature.value >= 0 && <CreatureCard m={m} kind={m.creature.value} rev={rev} />}
      <div class="r-heroes">
        {tray && picked && <HeroPlate m={m} h={picked} rev={rev} />}
        {!tray && phase === 'morning' && picked && !picked.down && <span class="r-picked"><b>{m.name(picked)}</b><Army army={picked.army} owner={m.me} max={3} /></span>}
        {tray && picked && !picked.down && (
          <div class={`r-chips ${chips > 4 ? 'three' : ''}`} role="group" aria-label={`Orders for ${m.name(picked)}`}>
            <button
              class="r-btn r-chip" aria-pressed={picked.stance === 1}
              aria-label={picked.stance === 1 ? `${m.name(picked)} falls back when a fight goes badly: tap to fight to the end` : `${m.name(picked)} fights to the end: tap to fall back when a fight goes badly`}
              onClick={() => m.give({ t: 'stance', p: m.me, hero: picked.id, s: picked.stance === 1 ? 0 : 1 })}
            >
              <img src={icon(picked.stance === 1 ? 'shield' : 'swords')} alt="" />{picked.stance === 1 ? 'Falls back if losing' : 'Fights to the end'}
            </button>
            {heroes.filter((h) => !h.down).length > 1 && (
              <button
                class="r-btn r-chip" aria-pressed={picked.with >= 0}
                aria-label={picked.with >= 0 ? `${m.name(picked)} travels with ${m.name(g.heroes[picked.with]!)}: tap to change` : `${m.name(picked)} travels alone: tap to have it travel with another hero`}
                onClick={() => m.nextCompany()}
              >
                <img src={icon('boot')} alt="" />{picked.with >= 0 ? `Travels with ${m.name(g.heroes[picked.with]!)}` : 'Travels alone'}
              </button>
            )}
            {picked.gx >= 0 && (
              <button class="r-btn r-chip" aria-label={undoing} onClick={() => m.undo()}>
                <img src={icon('undo')} alt="" />{picked.then.length > 0 ? 'Undo last stop' : picked.hunt >= 0 ? 'Call off the hunt' : 'Call off the road'}
              </button>
            )}
            {m.canGoBack() && (
              <button class="r-btn r-chip" aria-label={`And then back to where ${m.name(picked)} stands now`} onClick={() => m.andBack()}><img src={icon('back')} alt="" />…and back here</button>
            )}
            {wayHome && (
              <button
                class="r-btn r-chip r-homechip" aria-pressed={armed}
                aria-label={wayHome.length > 1 ? `The Way Home: say which town ${m.name(picked)} goes to` : armed ? `Tap again: ${m.name(picked)} is in ${m.g.sites[wayHome[0]!.site]!.name} at once` : `The Way Home: ${m.name(picked)} to ${m.g.sites[wayHome[0]!.site]!.name}, at once`}
                onClick={() => {
                  // To one town it is two taps on the same chip (it cannot be taken back); to one of several, its sheet asks which.
                  if (wayHome.length > 1) { m.sheet.value = picked.id; return; }
                  if (!armed) { setHome(picked.id); return; }
                  setHome(-1);
                  m.give({ t: 'cast', p: m.me, hero: picked.id, spell: HOME_SPELL, to: wayHome[0]!.site });
                }}
              >
                <img src={icon('portal')} alt="" />{armed ? 'Tap again to go' : 'The Way Home'}
              </button>
            )}
          </div>
        )}
        <div class="r-faces">
          {heroes.map((h) => <HeroFace key={h.id} m={m} h={h} rev={rev} />)}
          {phase === 'morning' && picked && (
            <button class="r-btn r-traybtn" aria-expanded={tray} aria-label={tray ? `Put ${m.name(picked)}'s orders away` : `${m.name(picked)}'s army and orders`} onClick={() => { m.tray.value = !tray; }}>
              <img src={icon(tray ? 'chevron' : 'scroll')} alt="" />
              {!tray && wayHome && <em class="r-lesson" aria-hidden="true" />}
            </button>
          )}
          {!tray && phase === 'morning' && picked && picked.gx >= 0 && <button class="r-btn r-traybtn" aria-label={undoing} onClick={() => m.undo()}><img src={icon('undo')} alt="" /></button>}
        </div>
      </div>
      {phase === 'morning' && (
        <button class="r-btn r-go" onClick={() => m.endMorning()} aria-label="Begin the day">
          <i class="sun" />Begin the day
        </button>
      )}
      {phase === 'morning' && myTown && (
        <button class="r-btn r-townbtn" onClick={() => { m.town.value = myTown.id; }} aria-label={`Open ${myTown.name}`}>
          <i class="keep" />Town{canBuild ? <em aria-label="Something can be built">!</em> : null}
        </button>
      )}
      {phase === 'day' && (
        <button class="r-btn r-speed" onClick={() => { m.speed.value = m.speed.value === 1 ? 3 : 1; }} aria-label={m.speed.value === 1 ? 'Hurry the day along' : 'Let the day take its time'}>
          {m.speed.value === 1 ? 'Hurry ▸▸' : 'Slow ▸'}
        </button>
      )}
      {(phase === 'dusk' || phase === 'over') && report && (
        <div class="r-card r-dusk">
          <b class="r-title">{phase === 'over' ? (g.winner === m.me ? 'The realm is yours' : 'Your last town has fallen') : `Dusk, day ${report.day}`}</b>
          <ul>
            {report.events.map((e) => ({ s: line(m, e), i: eventIcon(m, e) })).filter((q) => !!q.s).map((q, i) => <li key={i}><img src={icon(q.i)} alt="" /><span>{q.s}</span></li>)}
            {report.events.every((e) => !line(m, e)) && <li><img src={icon('moon')} alt="" /><span>A quiet day.</span></li>}
            {near && <li class="r-warn"><img src={icon('horn')} alt="" /><span>{near}</span></li>}
          </ul>
          {phase === 'dusk'
            ? <button class="r-btn r-next" onClick={() => m.morning()}>Next morning</button>
            : <button class="r-btn r-next" onClick={onQuit}>Back to the menu</button>}
        </div>
      )}
      {small && <SmallMap m={m} rev={rev} onClose={() => setSmall(false)} />}
      {menu && (
        <div class="r-veil" onClick={() => setMenu(false)}>
          <div class="r-card r-sheet" onClick={(e) => e.stopPropagation()}>
            <b class="r-title">{g.map.name}</b>
            <button class="r-btn" onClick={() => setMenu(false)}>Back to the map</button>
            <button class="r-btn" onClick={() => m.setWatch((m.watch.value + 1) % 3)}>Battles: {['straight to the result', 'shown, but for the easy ones', 'every one shown'][m.watch.value]}</button>
            <button class="r-btn" onClick={onQuit}>Leave for the menu</button>
          </div>
        </div>
      )}
    </div>
  );
}

declare const __BUILD__: { commit: string; date: string };

export function RealmScreen({ seed, look, level, peoples, land, saved, onQuit }: {
  seed: number; look?: boolean; level: number; peoples?: readonly Faction[]; land?: string; saved?: SavedRealm; onQuit: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  dress();
  const [m] = useState(() => {
    const from = saved ? wake(saved) : null;
    const game = new RealmGame(from ? from.seed : seed, !!look, from ?? undefined, peoples, land);
    game.level = saved ? saved.level : level;
    if (saved && from) {
      game.whim = saved.whim;
      game.cam = { ...saved.cam };
      if (from.heroes[saved.sel]?.owner === game.me) game.sel.value = saved.sel;
    }
    // The rival decides at dawn and gives its orders as you end your morning: the same rules, through the same
    // door, and without sight of what you did with the morning. (A realm put down in the middle of a morning
    // kept what the rival had decided at that dawn.)
    if (!look) {
      game.rival = (g) => dawnOrders(g, 1, game.level, game.whim);
      if (saved && from && Array.isArray(saved.plot)) game.plot = saved.plot;
      else game.dawn();
    }
    return game;
  });
  useEffect(() => {
    const c = canvas.current!;
    const r = new RealmRenderer(c, m);
    const detach = attachRealmInput(c, m);
    m.onFrame = () => r.tick();
    const resize = () => r.resize();
    // Kept every morning and every dusk, and whenever the app is left at either. (At dusk the realm already
    // stands at the next morning, so a game left at the dusk report is picked up there. A day half watched is
    // not kept: picked up, it starts again from that morning.)
    const keep = () => {
      const ph = m.phase.value;
      if (!m.look && (ph === 'morning' || ph === 'dusk')) saveRealm(m.g, m.level, m.whim, m.cam, m.sel.value, __BUILD__.commit, ph === 'morning' ? m.plot : null);
    };
    const hide = () => { if (document.hidden) keep(); };
    const unsub = m.phase.subscribe((ph) => { if (ph === 'morning' || ph === 'dusk') keep(); else if (ph === 'over') clearRealm(); });
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
    window.addEventListener('pagehide', keep);
    document.addEventListener('visibilitychange', hide);
    (window as unknown as { __realm?: RealmGame }).__realm = m;
    (window as unknown as { __realmView?: RealmRenderer }).__realmView = r;
    // For the tests and for looking a long way into a game: the rival's own mind, to play your side with.
    (window as unknown as { __realmBot?: typeof realmBot }).__realmBot = realmBot;
    m.start();
    return () => {
      keep();
      m.stop();
      r.sheet.stop();
      detach();
      unsub();
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
      window.removeEventListener('pagehide', keep);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [m]);
  return (
    <div class="realm">
      <canvas ref={canvas} class="field" />
      <Hud m={m} onQuit={onQuit} />
    </div>
  );
}
