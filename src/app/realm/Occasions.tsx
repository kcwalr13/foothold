// The occasions: a level gained, a chest opened, the day's end, a week's beginning, the end of a game. Each is a
// moment to stop at, so each is dressed for it; and none keeps you longer than one tap.
import { SK } from '../../realm/skills';
import { loreOf, studyOf } from '../../realm/lore';
import { NextRanks } from './HeroTree';
import { ARTIFACTS, REALM, RES, SPELLS, people, xpFor } from '../../realm/data';
import { creatureIn, growthIn, loreIncome, picksWaiting, skillOf } from '../../realm/state';
import { ST, type DayEvent, type Hero, type Realm } from '../../realm/types';
import { RES_ICON, creatureIcon, portrait } from './bits';
import type { RealmGame } from './game';
import { icon } from './icons';

/** Whether a hero has something waiting for its ruler to choose: a skill, or what to take from a chest. */
export const choosing = (h: Hero): boolean => h.chests.length > 0 || (picksWaiting(h) > 0 && h.down === 0);


/**
 * The hero that has something to choose this morning, and what: a skill at a new level, or what to take from a
 * chest. Its own face at the head of it, in a light, and the two things side by side with what each would do.
 */
export function Picks({ m }: { m: RealmGame; rev: number }) {
  const h = m.g.heroes.find((q) => q.owner === m.me && choosing(q) && !m.later.value.includes(q.id));
  if (!h) return null;
  // It can wait: a star on the hero's face is the way back to it.
  const later = <button class="r-btn r-x" aria-label={`Later: a star on ${m.name(h)}'s face keeps it`} onClick={() => { m.later.value = [...m.later.value, h.id]; m.bump(); }}>✕</button>;
  const face = <span class="oc-face"><img src={portrait(h.kind, h.who, h.owner)} alt="" /></span>;
  if (h.chests.length > 0) {
    const tier = h.chests[0]!, gold = Math.trunc((REALM.chestGold[tier]! * (100 + 30 * skillOf(h, SK.treasure) + loreOf(h.lore).spoils)) / 100), xp = Math.trunc((Math.trunc((REALM.chestXp[tier]! * (100 + loreOf(h.lore).spoils)) / 100) * (100 + 25 * skillOf(h, SK.learning))) / 100);
    const need = xpFor(h.lvl) - h.xp;
    return (
      <div class="r-card r-pick" role="dialog" aria-label="A chest">
        <div class="r-pickhead">{face}<span><b class="r-title">{m.name(h)} has opened a chest</b><small class="r-sub">Take what is in it, or give it away and be the wiser</small></span>{later}</div>
        <div class="r-two">
          <button class="r-btn" onClick={() => m.give({ t: 'chest', p: m.me, hero: h.id, pick: 0 })}><img src={icon('gold')} alt="" /><span><b>{gold} gold</b><small>for your treasury</small></span></button>
          <button class="r-btn" onClick={() => m.give({ t: 'chest', p: m.me, hero: h.id, pick: 1 })}><img src={icon('star')} alt="" /><span><b>{xp} experience</b><small>for {m.name(h)}{xp >= need ? ': a new level' : `: ${need - xp} more to the next level`}</small></span></button>
        </div>
      </div>
    );
  }
  const n = picksWaiting(h);
  return (
    <div class="r-card r-pick" role="dialog" aria-label="A new skill">
      <div class="r-pickhead">{face}<span><b class="r-title">{m.name(h)}, level {h.lvl}</b><small class="r-sub">{n > 1 ? `${n} ranks of its tree to choose` : 'Choose the next rank of its tree'}</small></span>
        <button class="r-btn ht-open" aria-label={`${m.name(h)}'s whole tree`} onClick={() => { m.tree.value = h.id; }}>The whole tree</button>{later}</div>
      <NextRanks m={m} h={h} rev={m.rev.value} onPick={(b) => m.give({ t: 'skill', p: m.me, hero: h.id, pick: b })} />
    </div>
  );
}

const lower = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);

function line(m: RealmGame, e: DayEvent): string | null {
  const g = m.g, mine = (id: number) => g.heroes[id]?.owner === m.me;
  switch (e.t) {
    case 'flag': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} raised your flag over ${g.sites[e.site]!.name}.` : e.was === m.me ? `You lost ${g.sites[e.site]!.name}.` : null;
    case 'chest': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} opened ${g.sites[e.site]!.name}.` : null;
    case 'clear': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} cleared ${g.sites[e.site]!.name}: ${e.gold} gold${e.crystal ? `, ${e.crystal} crystal` : ''}${e.lore ? `, ${e.lore} lore` : ''}.` : `The rival has opened ${g.sites[e.site]!.name}.`;
    case 'found': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} found the ${ARTIFACTS[e.item]!.name} in ${g.sites[e.site]!.name}${e.lore ? `, and ${e.lore} lore` : ''}.` : null;
    case 'full': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} carries all it can: what lies in ${g.sites[e.site]!.name} lies there still.` : null;
    case 'shrine': return !mine(e.hero) ? null : e.learnt ? `${m.name(g.heroes[e.hero]!)} learnt ${SPELLS[e.spell]!.name} at ${g.sites[e.site]!.name}.` : `${m.name(g.heroes[e.hero]!)} has no room for ${SPELLS[e.spell]!.name}: it must forget a spell first.`;
    case 'well': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} drank at ${g.sites[e.site]!.name}: its mana is whole.` : null;
    case 'level': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} reached level ${e.lvl}.` : null;
    case 'fall': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} was beaten, and will be back on day ${e.back}.` : null;
    case 'back': return mine(e.hero) ? `${m.name(g.heroes[e.hero]!)} is back in town.` : null;
    case 'town': return e.owner === m.me ? `${g.sites[e.site]!.name} is yours.` : `${g.sites[e.site]!.name} has fallen to the rival.`;
    case 'study': return e.p === m.me ? `Your scholars have learnt ${studyOf(e.id)!.name}: ${lower(studyOf(e.id)!.says)}.` : null;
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
    case 'study': return 'lore';
    case 'fight': return e.fight.winner >= 0 && e.fight.setup.seats[e.fight.winner]!.owner === m.me ? 'swords' : 'skull';
    default: return 'scroll';
  }
}

/** What the towns of a side will have more of as a week begins: each kind once, with how many. */
export function newcomers(g: Realm, me: number): { kind: number; n: number }[] {
  const out = new Map<number, number>();
  for (const t of g.towns) {
    if (g.sites[t.site]!.owner !== me) continue;
    const P = people(t.people);
    P.creatures.forEach((c, slot) => { if ((t.built[P.buildings.findIndex((B) => B.dwelling === slot)] ?? 0) > 0) { const kind = creatureIn(t, slot)?.kind ?? c.kind; out.set(kind, (out.get(kind) ?? 0) + growthIn(t, slot)); } });
  }
  return [...out].map(([kind, n]) => ({ kind, n }));
}

/** The day's name as it begins; and as a week begins, who has come to the towns. */
export function Dawn({ m, week, dow }: { m: RealmGame; week: number; dow: number }) {
  const came = dow === 1 ? newcomers(m.g, m.me) : [];
  return (
    <div class="r-dawn" key={m.g.day} aria-hidden="true">
      <b>{dow === 1 ? `WEEK ${week}` : `DAY ${dow}`}</b>
      <span>{dow === 1 ? 'New creatures have come to the towns' : `Week ${week}`}</span>
      {came.length > 0 && <em>{came.map((c) => <i key={c.kind}><img src={creatureIcon(c.kind, m.me)} alt="" />+{c.n}</i>)}</em>}
    </div>
  );
}

/** Hills against the last of the light, for the head of the dusk's report. */
const Sunset = () => (
  <svg class="oc-sunset" viewBox="0 0 480 74" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="oc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2350" /><stop offset="0.5" stop-color="#8a4668" /><stop offset="0.82" stop-color="#e88a4e" /><stop offset="1" stop-color="#ffd07a" /></linearGradient>
      <radialGradient id="oc-sun"><stop offset="0" stop-color="#fff6d0" /><stop offset="0.3" stop-color="#ffdc86" stop-opacity="0.9" /><stop offset="1" stop-color="#ff9a4a" stop-opacity="0" /></radialGradient>
    </defs>
    <rect width="480" height="74" fill="url(#oc-sky)" />
    <circle cx="240" cy="62" r="60" fill="url(#oc-sun)" /><circle cx="240" cy="60" r="11" fill="#fff4cc" />
    <path d="M0 58 L34 44 L52 52 L88 28 L112 46 L140 36 L170 54 L206 48 L236 57 L270 46 L300 55 L336 30 L362 47 L392 38 L424 54 L452 44 L480 52 V74 H0Z" fill="#5a3350" />
    <path d="M0 66 C60 54 110 62 160 64 S280 60 330 64 S430 56 480 62 V74 H0Z" fill="#2a1a24" />
    <path d="M366 63 V50 h3 v-4 h3 v4 h4 v-12 l4 -6 l4 6 v12 h4 v-4 h3 v4 h3 v13Z" fill="#1a1016" /><rect x="378.6" y="43" width="2.4" height="4" fill="#ffc862" />
  </svg>
);

/** The dusk's report: what the day came to, and what the morning brings. */
export function Dusk({ m, near }: { m: RealmGame; rev: number; near: string }) {
  const g = m.g, report = m.report.value;
  if (!report) return null;
  const said = report.events.map((e) => ({ s: line(m, e), i: eventIcon(m, e) })).filter((q) => !!q.s), pay = report.events.find((e) => e.t === 'income' && e.p === m.me) as Extract<DayEvent, { t: 'income' }> | undefined;
  const brings = pay ? RES.filter((r) => pay[r] > 0) : [];
  return (
    <div class="r-card r-dusk">
      <Sunset />
      <b class="r-title">Dusk, day {report.day}</b>
      <ul>
        {said.map((q, i) => <li key={i} style={{ animationDelay: `${80 + i * 70}ms` }}><span class="oc-disc"><img src={icon(q.i)} alt="" /></span><span>{q.s}</span></li>)}
        {said.length === 0 && <li><span class="oc-disc"><img src={icon('moon')} alt="" /></span><span>A quiet day.</span></li>}
        {near && <li class="r-warn" style={{ animationDelay: `${80 + said.length * 70}ms` }}><span class="oc-disc"><img src={icon('horn')} alt="" /></span><span>{near}</span></li>}
      </ul>
      <div class="oc-pay" aria-label={`The morning brings ${brings.map((r) => `${pay![r]} ${r}`).join(', ') || 'nothing'}`}>
        <span class="r-lbl">The morning brings</span>
        {brings.length === 0 ? <b>nothing</b> : brings.map((r) => <b key={r} class="r-res"><i class={RES_ICON[r]} />+{pay![r]}</b>)}
        {loreIncome(g, m.me) > 0 && <b class="r-res" aria-label={`${loreIncome(g, m.me)} lore`}><img class="oc-lore" src={icon('lore')} alt="" />+{loreIncome(g, m.me)}</b>}
      </div>
      <button class="r-btn r-next" onClick={() => m.morning()}>Next morning</button>
      {g.day % REALM.week === 1 && <span class="oc-week">Week {Math.floor((g.day - 1) / REALM.week) + 1} begins</span>}
    </div>
  );
}

/** The end of a game: whose the realm is, who won it, and what it took. */
export function Ending({ m, onQuit }: { m: RealmGame; onQuit: () => void }) {
  const g = m.g, won = g.winner === m.me, mine = g.heroes.filter((h) => h.owner === m.me), other = g.heroes.filter((h) => h.owner !== m.me && h.owner >= 0);
  const faces = (won ? mine : other).slice(0, 3), towns = g.sites.filter((s) => s.kind === ST.Town && s.owner === m.me).length, best = mine.reduce((n, h) => Math.max(n, h.lvl), 1);
  const led = mine.reduce((n, h) => n + h.army.reduce((a, st) => a + st.n, 0), 0);
  return (
    <div class={`r-veil oc-end ${won ? 'won' : 'lost'}`}>
      {won && <i class="oc-rays" aria-hidden="true" />}
      <div class="oc-endbody" role="dialog" aria-label={won ? 'Victory' : 'Defeat'}>
        <img class="oc-crown" src={icon(won ? 'crown' : 'lostflag')} alt="" />
        <b class="oc-endtitle">{won ? 'The realm is yours' : 'Your last town has fallen'}</b>
        <div class="oc-faces">{faces.map((h) => <span key={h.id}><img src={portrait(h.kind, h.who, h.owner)} alt="" /><small>{m.name(h)}, level {h.lvl}</small></span>)}</div>
        <p>{won ? `${people(g.sides[m.me]!.people).name.replace(/^the /, 'The ')} ${g.sides[m.me]!.people === 'knight' ? 'rules' : 'rule'} ${g.map.name}, and the other banner is down for good.` : `${g.map.name} has another ruler now. It will remember that you held it for a while.`}</p>
        <div class="oc-tally">
          <span><b>{g.day}</b><small>days</small></span><span><b>{towns}</b><small>{towns === 1 ? 'town' : 'towns'}</small></span><span><b>{led}</b><small>under your banners</small></span><span><b>{best}</b><small>highest level</small></span>
        </div>
        <button class="r-btn r-next" onClick={onQuit}>Back to the menu</button>
      </div>
    </div>
  );
}
