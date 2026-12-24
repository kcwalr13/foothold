// A battle by turns, on the screen: the field, whose turn it is, and what a finger tells it. The first tap on
// anything shows what would happen, to the last soldier (there are no dice); the second does it.
import { def } from '../../kinds';
import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import { act, bandAt, bandOf, block, blow, castBlock, copyBattle, paceOf, pathTo, pool, reach, thornsAt, chainOf, turns } from '../../hex/battle';
import { choices, plan, think } from '../../hex/captain';
import { HEX_SPELLS, TRICKS, hexDef, spellPower, calledBy } from '../../hex/data';
import { BESIDE, HEXES, distance } from '../../hex/grid';
import { HG, type Band, type Battle, type Cmd, type Ev } from '../../hex/types';
import { SPELLS, classOf } from '../../realm/data';
import { outcomeOf, stage } from '../../realm/fight';
import { GR, type FightReport, type FightSetup, type Outcome, type Stack } from '../../realm/types';
import { sfx } from '../sound';
import { Army, creatureIcon, portrait, spellIcon } from './bits';
import { FieldView, NOTHING, type Overlay, type Who } from './fieldview';
import type { RealmGame } from './game';
import { icon } from './icons';

const many = (kind: number, n: number): string => (n === 1 ? def(kind).name : def(kind).plural);

/** What is picked and not yet done: the command, and what it is said to do. */
interface Pick { c: Cmd; at: number; says: string; verb: string }

/** A battle being fought with a finger on one side of it. */
export class Fight {
  readonly b: Battle;
  readonly cmds: Cmd[] = [];
  readonly rev = signal(0);
  view: FieldView | null = null;
  pick: Pick | null = null;
  /** The spell in hand, and for one that moves a stack, the stack. */
  spell: { who: number; key: string; from: number } | null = null;
  /** The stack that is being looked at, or -1. */
  look = -1;
  said = '';
  done = false;

  constructor(readonly setup: FightSetup, readonly mine: 0 | 1, readonly wise: number, cmds: readonly Cmd[], private readonly onCmd: (all: readonly Cmd[]) => void, private readonly onDone: (o: Outcome) => void) {
    this.b = stage(setup);
    // A battle that was put down is taken up where it was: the same commands are the same battle. (One given by a
    // build with other rules may not go down again: then it begins from there.)
    for (const c of cmds) { if (this.b.over >= 0 || act(this.b, c) !== '') break; this.cmds.push(c); }
  }

  get band(): Band | undefined { return bandOf(this.b, this.b.now); }
  /** Whether it is yours to say what happens now. */
  get yours(): boolean { return !this.done && this.b.over < 0 && this.band?.side === this.mine && !this.view?.busy; }
  private bump(): void { this.rev.value++; }

  /** Goes on: to your turn, or through somebody else's. */
  next(): void {
    if (this.done) return;
    if (this.b.over >= 0) { this.end(); return; }
    const s = this.band!;
    this.pick = null;
    if (s.side === this.mine) {
      if (this.view) this.view.now = s.id;
      this.show();
      return;
    }
    if (this.view) { this.view.now = -1; this.view.over = NOTHING; }
    this.bump();
    this.give(this.wise > 0 ? plan(this.b, this.wise) : think(this.b));
  }

  private give(c: Cmd): void {
    const evs: Ev[] = [], why = act(this.b, c, evs);
    if (why) { this.said = why; this.bump(); return; }
    this.cmds.push(c);
    this.onCmd(this.cmds);
    this.pick = null;
    this.look = -1;
    this.said = '';
    if (c.t === 'cast') this.spell = null;
    this.bump();
    if (this.view) this.view.play(evs, copyBattle(this.b), () => this.next());
    else this.next();
  }

  /** Does what is picked. */
  commit(): void {
    if (this.pick && this.yours) { sfx.play('tap', 0.4); this.give(this.pick.c); }
  }
  /** Does a thing that needs no second tap: waiting, standing on guard. */
  tell(c: Cmd): void { if (this.yours) { this.spell = null; this.give(c); } }

  /** The captains take it from here, both sides, to the end. */
  auto(): void {
    if (this.done) return;
    this.view?.hurry();
    while (this.b.over < 0) { const c = think(this.b); act(this.b, c); this.cmds.push(c); }
    this.onCmd(this.cmds);
    this.view?.settle(this.b);
    this.end();
  }

  private end(): void {
    if (this.done) return;
    this.done = true;
    this.bump();
    this.onDone(outcomeOf(this.setup, this.b));
  }

  // ---------------------------------------------------------------- what could be done

  /** Every enemy (or wall) the stack could strike or shoot at now, by its hex: the ways to do it, the best first. */
  private targets(s: Band): Map<number, Cmd[]> {
    const out = new Map<number, { c: Cmd; v: number }[]>(), b = this.b;
    for (const p of choices(b, s)) if (p.c.t === 'hit' || p.c.t === 'shoot') out.set(p.c.at, [...(out.get(p.c.at) ?? []), p]);
    // Walls and gates, for whoever breaks them.
    if (hexDef(s.kind).breaks && b.holds === 1 - s.side) {
      const r = reach(b, s);
      for (let h = 0; h < HEXES; h++) {
        if (b.wall[h]! <= 0 || out.has(h)) continue;
        const ways: { c: Cmd; v: number }[] = [];
        if (block(b, { t: 'shoot', at: h }) === '') ways.push({ c: { t: 'shoot', at: h }, v: 1 });
        else for (const to of BESIDE[h]!) if (r.cost[to]! >= 0) ways.push({ c: { t: 'hit', to, at: h }, v: -r.cost[to]! });
        if (ways.length > 0) out.set(h, ways);
      }
    }
    return new Map([...out].map(([h, l]) => [h, l.filter((p) => l.every((q) => q.c.t !== 'shoot') || p.c.t === 'shoot').sort((p, q) => q.v - p.v).map((p) => p.c)]));
  }

  /** What a command would do, tried on a copy: who falls, in words and over their heads. */
  private foresee(c: Cmd): { says: string; heads: Overlay['says'] } {
    const q = copyBattle(this.b), evs: Ev[] = [], s = this.band!;
    if (act(q, c, evs) !== '') return { says: '', heads: [] };
    const cut = evs.findIndex((e) => e.t === 'round' || e.t === 'over' || (e.t === 'state' && (e.what === 'venom' || e.what === 'dazed')) || (e.t === 'mend' && e.how === 'troll'));
    const did = cut < 0 ? evs : evs.slice(0, cut), fell = new Map<number, { n: number; harm: number; back: boolean }>();
    for (const e of did) if (e.t === 'harm') { const f = fell.get(e.id) ?? { n: 0, harm: 0, back: false }; f.n += e.fell; f.harm += e.harm; f.back ||= e.how === 'back'; fell.set(e.id, f); }
    const lines: string[] = [], heads: { id: number; text: string; bad: boolean }[] = [];
    for (const [id, f] of fell) {
      const t = bandOf(this.b, id);
      if (!t) continue;
      const mine = t.side === this.mine;
      heads.push({ id, text: f.n >= t.n ? 'all fall' : f.n > 0 ? `\u2212${f.n}` : 'hurt', bad: mine });
      lines.push(id === s.id && f.back ? (f.n > 0 ? `you lose ${f.n} of ${t.n}` : 'you lose nobody') : f.n >= t.n ? `${t.n === 1 ? `the ${many(t.kind, 1)} falls` : t.n === 2 ? `both ${many(t.kind, 2)} fall` : `all ${t.n} ${many(t.kind, 2)} fall`}` : f.n > 0 ? `${f.n} of ${t.n} ${many(t.kind, t.n)} fall` : `${many(t.kind, t.n)} hurt`);
    }
    if (did.some((e) => e.t === 'push')) lines.push('and are driven back');
    for (const e of did) if (e.t === 'mend') { const t = bandOf(this.b, e.id); if (t) { lines.push(e.up > 0 ? `${e.up} ${many(t.kind, e.up)} get up` : 'it is mended'); heads.push({ id: e.id, text: `+${e.up}`, bad: false }); } }
    if (did.some((e) => e.t === 'breach')) { const e = did.find((v) => v.t === 'breach') as Extract<Ev, { t: 'breach' }>; lines.push(e.left > 0 ? `it will stand ${e.left} more ${e.left === 1 ? 'blow' : 'blows'}` : 'it comes down'); }
    const out = lines.join('; ');
    return { says: out ? `${out.charAt(0).toUpperCase()}${out.slice(1)}` : '', heads };
  }

  /** Lays over the field what there is to choose from, or what is picked. */
  show(): void {
    const s = this.band, v = this.view;
    this.bump();
    if (!v) return;
    v.touch();
    if (!s || s.side !== this.mine || this.done) { v.over = NOTHING; return; }
    const b = this.b, r = reach(b, s), all: number[] = [];
    for (let h = 0; h < HEXES; h++) if (r.cost[h]! >= 0 && h !== s.at) all.push(h);
    const o: { -readonly [K in keyof Overlay]: Overlay[K] } = { ...NOTHING, picked: this.look };
    if (this.spell) {
      const { who, key, from } = this.spell, sp = HEX_SPELLS[key]!, marks: number[] = [];
      for (let h = 0; h < HEXES; h++) {
        if (key === 'fireball') continue;
        if (key === 'blink') { if (from < 0 ? bandAt(b, h)?.side === s.side && castable(b, s.side, who, h) : castBlock(b, s.side, { who, spell: key, at: from, on: h }) === '') marks.push(h); } else if (castBlock(b, s.side, { who, spell: key, at: h }) === '') marks.push(h);
      }
      void sp;
      o.marks = marks;
      if (this.pick) this.area(o, this.pick);
      v.over = o;
      return;
    }
    const t = this.targets(s);
    o.reach = all;
    o.foes = [...t.keys()];
    if (this.pick) {
      const c = this.pick.c, to = c.t === 'go' ? c.to : c.t === 'hit' ? c.to : c.t === 'shoot' ? c.to ?? s.at : s.at;
      o.path = to === s.at ? [] : hexDef(s.kind).fly ? [to] : pathTo(r, s.at, to).slice(1);
      if (c.t === 'hit' || c.t === 'shoot') { o.aim = { from: to, at: c.at, shot: c.t === 'shoot' }; o.foes = [c.at]; }
      // (The other sides it could be struck from stay lit: a tap on one of them strikes from there.)
      if (c.t === 'hit') o.reach = (t.get(c.at) ?? []).map((q) => (q.t === 'hit' ? q.to : -1)).filter((h) => h >= 0 && h !== s.at);
      else if (c.t === 'shoot') o.reach = [];
      o.says = this.foresee(c).heads;
    } else if (this.look >= 0) {
      const q = bandOf(b, this.look);
      if (q && q.side !== s.side) { const e = reach(b, { ...q, web: false }), near = new Set<number>(); for (let h = 0; h < HEXES; h++) if (e.cost[h]! >= 0) { near.add(h); for (const k of BESIDE[h]!) near.add(k); } o.threat = [...near]; o.reach = []; }
    }
    v.over = o;
  }

  private area(o: { -readonly [K in keyof Overlay]: Overlay[K] }, p: Pick): void {
    const c = p.c;
    if (c.t !== 'cast') return;
    const b = this.b, t = bandAt(b, c.at);
    o.area = c.spell === 'fireball' ? [c.at, ...BESIDE[c.at]!] : c.spell === 'thorns' ? thornsAt(b, this.mine, c.at) : c.spell === 'chain' && t ? chainOf(b, this.mine, t).map((q) => q.at) : c.spell === 'blink' ? [c.on ?? c.at] : [c.at];
    o.marks = [];
    o.says = this.foresee(c).heads;
  }

  // ---------------------------------------------------------------- the finger

  tap(px: number, py: number): void {
    const v = this.view;
    if (!v || this.done) return;
    // A tap while things are being shown brings them to their end.
    if (v.busy) { v.hurry(); return; }
    if (!this.yours) return;
    const s = this.band!, b = this.b, h = v.hexUnder(px, py);
    this.said = '';
    if (this.spell) { this.aimSpell(h); return; }
    if (h < 0) { this.pick = null; this.look = -1; this.show(); return; }
    const t = this.targets(s), there = bandAt(b, h), p = this.pick;
    // Struck from another side: a tap on one of the hexes about whoever is picked.
    if (p && p.c.t === 'hit' && h !== p.at) {
      const c = p.c, way = (t.get(c.at) ?? []).find((q) => q.t === 'hit' && q.to === h);
      if (way && c.to === h) { this.commit(); return; }
      if (way) { this.choose(way, c.at); return; }
    }
    if (p && p.at === h) { this.commit(); return; }
    const ways = t.get(h);
    if (ways && ways.length > 0) { this.look = there ? there.id : -1; this.choose(ways[0]!, h); return; }
    if (there) {
      this.pick = null;
      this.look = there.id === s.id || there.id === this.look ? -1 : there.id;
      if (there.side !== s.side && hexDef(s.kind).shoots) this.said = block(b, { t: 'shoot', at: h });
      this.show();
      return;
    }
    if ((reach(b, s).cost[h] ?? -1) >= 0) { this.look = -1; this.choose({ t: 'go', to: h }, h); return; }
    this.pick = null;
    this.look = -1;
    this.said = b.wall[h]! > 0 ? `${b.ground[h] === HG.Gate ? 'The gate' : 'The wall'} will stand ${b.wall[h]} more ${b.wall[h] === 1 ? 'blow' : 'blows'}${b.ground[h] === HG.Gate && b.holds !== this.mine ? ': the ram strikes it every round' : ''}` : GROUND[b.ground[h]!] ?? (hexDef(s.kind).pace > 0 ? 'Too far to go this turn' : '');
    this.show();
  }

  private choose(c: Cmd, at: number): void {
    const s = this.band!, b = this.b;
    let says = this.foresee(c).says;
    if (c.t === 'shoot' && hexDef(s.kind).tricks.includes('shell')) {
      const t = bandAt(b, c.at), k = t ? Math.min(t.n, Math.floor(blow(b, s, t, 'shell', t.at) / hexDef(t.kind).hp)) : 0;
      says = t ? `The shell comes down as the next round begins: ${k > 0 ? `about ${k} of ${t.n} ${many(t.kind, t.n)} fall` : 'they are hurt'} if they are still there` : says;
    }
    if (c.t === 'go') { const g = b.ground[c.to]!; says = `Go there${g !== HG.Open && GROUND[g] ? `. ${GROUND[g]}` : ''}`; }
    this.pick = { c, at, says, verb: c.t === 'go' ? 'Go' : c.t === 'shoot' ? 'Shoot' : 'Strike' };
    this.show();
  }

  /** Takes a spell in hand, or puts it away. */
  hold(who: number, key: string): void {
    this.spell = this.spell && this.spell.key === key && this.spell.who === who ? null : { who, key, from: -1 };
    this.pick = null;
    this.look = -1;
    this.said = this.spell ? AIM[key] ?? 'Tap whom to cast it on' : '';
    this.show();
  }
  drop(): void { this.spell = null; this.pick = null; this.look = -1; this.said = ''; this.show(); }

  private aimSpell(h: number): void {
    const sp = this.spell!, b = this.b;
    if (h < 0) { this.drop(); return; }
    if (this.pick && this.pick.at === h) { this.commit(); return; }
    let c: Extract<Cmd, { t: 'cast' }> = { t: 'cast', who: sp.who, spell: sp.key, at: h };
    if (sp.key === 'blink') {
      const t = bandAt(b, h);
      if (t && t.side === this.mine) { sp.from = h; this.pick = null; this.said = `Tap where ${def(t.kind).plural} are to go`; this.show(); return; }
      if (sp.from < 0) { this.said = 'Tap one of your stacks first'; this.show(); return; }
      c = { t: 'cast', who: sp.who, spell: sp.key, at: sp.from, on: h };
    }
    const why = castBlock(b, this.mine, c);
    if (why) { this.said = why; this.pick = null; this.show(); return; }
    const w = b.backs[this.mine]!.casters[sp.who]!, t = bandAt(b, c.at), does = this.foresee(c).says;
    const says = does || (sp.key === 'wild' ? `${calledBy(w.lvl)} Wolves come and fight for you` : sp.key === 'fireball' ? 'Nobody is there' : t ? `${HEX_SPELLS[sp.key]!.name} on ${def(t.kind).plural}` : HEX_SPELLS[sp.key]!.says);
    this.pick = { c, at: h, says, verb: 'Cast' };
    this.said = '';
    this.show();
  }
}
const castable = (b: Battle, side: number, who: number, at: number): boolean => { for (let h = 0; h < HEXES; h++) if (distance(at, h) <= 8 && castBlock(b, side, { who, spell: 'blink', at, on: h }) === '') return true; return false; };

const GROUND: Partial<Record<number, string>> = {
  [HG.Rock]: 'Rocks: nobody walks through, and nothing is shot across',
  [HG.Woods]: 'Woods: shots do a third less to whoever stands here',
  [HG.Marsh]: 'Bog: twice the pace to cross',
  [HG.Rise]: 'A rise: whoever shoots from here shoots three hexes further at full harm',
  [HG.Ditch]: 'The ditch: it stops whoever steps in, and they are hurt a quarter more',
};
const AIM: Readonly<Record<string, string>> = {
  fireball: 'Tap where the fire is to fall', bolt: 'Tap an enemy', chain: 'Tap the first of them', fury: 'Tap one of your stacks', stoneskin: 'Tap one of your stacks', haste: 'Tap one of your stacks', mending: 'Tap one of your stacks',
  mire: 'Tap an enemy', daze: 'Tap an enemy', thorns: 'Tap where the thorns are to stand', blink: 'Tap the stack that is to go', wild: 'Tap where the Wolves are to come',
};

// ---------------------------------------------------------------- the screen

/** What is cast on a stack, and what holds it, in a few words each. */
function states(s: Band): string[] {
  const left = (n: number) => `${n} more ${n === 1 ? 'round' : 'rounds'}`, out: string[] = [];
  if (s.fury) out.push(`Fury, ${left(s.fury)}`);
  if (s.stone) out.push(`Stoneskin, ${left(s.stone)}`);
  if (s.haste) out.push(`Haste, ${left(s.haste)}`);
  if (s.mire) out.push(`Mired, ${left(s.mire)}`);
  if (s.daze) out.push('Dazed until struck');
  if (s.web) out.push('Webbed: it cannot leave its hex');
  if (s.acid) out.push(`Acid: hurt ${s.acid}% more`);
  if (s.venomFor) out.push('Venom in its blood');
  if (s.guard) out.push('On guard: hurt a third less, and it stops whoever steps beside it');
  if (s.back) out.push('It has struck back this round');
  return out;
}

function StackCard({ b, s, owner, onClose }: { b: Battle; s: Band; owner: number; onClose: () => void }) {
  const d = hexDef(s.kind);
  return (
    <div class="b-info" role="status">
      <img src={creatureIcon(s.kind, owner)} alt="" />
      <div>
        <b>{s.n} {many(s.kind, s.n)}</b>
        <small>{d.hp} health{s.hp < d.hp ? ` (${s.hp} for the one in front)` : ''} · {d.dmg} harm each · {paceOf(s)} hexes{d.fly ? ', on the wing' : ''}{d.shoots ? ' · shoots' : ''}{d.armour ? ` · ${d.armour}% armour` : ''}</small>
        {d.tricks.map((t) => <small key={t}><i>{TRICKS[t].name}.</i> {TRICKS[t].says}.</small>)}
        {states(s).map((t) => <small key={t} class="st">{t}.</small>)}
        {b.shells.some((q) => q.at === s.at) && <small class="st">A shell is coming down on it.</small>}
      </div>
      <button class="r-btn r-x" aria-label="Put this away" onClick={onClose}>✕</button>
    </div>
  );
}

function SpellBook({ f, setup, onClose }: { f: Fight; setup: FightSetup; onClose: () => void }) {
  const b = f.b, back = b.backs[f.mine]!, leads = setup.seats[f.mine]!.parts.filter((pt) => pt.lead);
  const twice = back.caps?.includes('twice') === true;
  return (
    <div class="r-veil" onClick={onClose}>
      <div class="r-card b-book" role="dialog" aria-label="Spells" onClick={(e) => e.stopPropagation()}>
        <div class="r-shead"><b class="r-title">Spells</b><button class="r-btn r-x" aria-label="Put the book away" onClick={onClose}>✕</button></div>
        <span class="r-sub">{b.cast[f.mine] ? `You have cast this round: ${twice ? 'two spells' : 'one spell'} a round.` : `${twice ? (b.again[f.mine] ? 'One more this round' : 'Two spells a round') : 'One spell a round'}, on any of your turns. The turn goes on after it.`}</span>
        <div class="b-spells">
          {back.casters.map((w, who) => (
            <div key={who}>
              <span class="r-lbl">{leads[who]?.lead ? <img class="b-minif" src={portrait(leads[who]!.lead!.kind, leads[who]!.lead!.who ?? 0, setup.seats[f.mine]!.owner)} alt="" /> : null}{w.mana} mana</span>
              {w.spells.length === 0 && <span class="r-sub">Knows no spell of battle yet.</span>}
              {w.spells.map((key) => {
                const sp = HEX_SPELLS[key]!, p = spellPower(key, w.lvl), off = b.cast[f.mine] || w.mana < sp.cost;
                return (
                  <button key={key} class="b-spell" disabled={off} aria-label={`${sp.name}, ${sp.cost} mana${off ? (b.cast[f.mine] ? ': one spell a round' : ': not enough mana') : ''}`} onClick={() => { f.hold(who, key); onClose(); }}>
                    <img src={spellIcon(SPELLS.findIndex((q) => q.key === key))} alt="" />
                    <span><b>{sp.name}</b><small>{sp.says}.{p > 0 && key !== 'wild' ? ` ${key === 'mending' ? 'Mends' : 'Does'} ${p}.` : ''}</small></span>
                    <em><i class="drop" />{sp.cost}</em>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const known = (): boolean => { try { return localStorage.getItem('foothold.battle.known') === '1'; } catch { return true; } };
const learnt = (): void => { try { localStorage.setItem('foothold.battle.known', '1'); } catch { /* it is said again next time */ } };

/** The first battle of all says how one is fought, once. */
function Primer({ onClose }: { onClose: () => void }) {
  return (
    <div class="r-veil">
      <div class="r-card b-primer" role="dialog" aria-label="How a battle is fought">
        <b class="r-title">You command the field</b>
        <ul>
          <li><img src={icon('boot')} alt="" /><span><b>Every stack has a turn a round</b>, the fastest first. The row along the top is who comes next.</span></li>
          <li><img src={icon('swords')} alt="" /><span><b>Tap an enemy</b> to see what a blow would do, and again to strike. To strike from another side, tap the hex you want to stand on.</span></li>
          <li><img src={icon('shield')} alt="" /><span><b>What is struck strikes back</b>, once a round. So who goes first, and at whom, is the battle.</span></li>
          <li><img src={icon('book')} alt="" /><span><b>One spell a round.</b> Casting does not use up a turn.</span></li>
        </ul>
        <button class="r-btn r-next" onClick={onClose}>To the field</button>
      </div>
    </div>
  );
}

export interface Seated { name: string; owner: number; face?: string; emblem?: string }

/** The battle's screen. `cmds` takes up a battle that was put down. */
export function BattleScreen({ setup, mine, wise, cmds = [], seats, seed, biome, speed, onSpeed, onCmd, onDone, onLeave }: {
  setup: FightSetup; mine: 0 | 1; wise: number; cmds?: readonly Cmd[]; seats: [Seated, Seated]; seed: number; biome: number; speed: number; onSpeed: (n: number) => void;
  onCmd: (all: readonly Cmd[]) => void; onDone: (o: Outcome) => void; onLeave?: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [f] = useState(() => new Fight(setup, mine, wise, cmds, onCmd, onDone));
  const [book, setBook] = useState(false), [menu, setMenu] = useState(false), [primer, setPrimer] = useState(!known()), [flee, setFlee] = useState(false);
  const rev = f.rev.value;
  useEffect(() => {
    const who = (k: 0 | 1): Who => { const s = setup.seats[k], l = s.lead; return { owner: s.owner, people: s.people, ...(l ? { hero: { cls: Math.max(0, classOf(l.kind, l.who ?? 0).spec - 1) } } : {}) }; };
    const v = new FieldView(canvas.current!, f.b, [who(0), who(1)], biome, seed, setup.ground === GR.Bridge);
    v.siege(f.b);
    v.speed = speed;
    f.view = v;
    v.start();
    (window as unknown as { __fight?: Fight }).__fight = f;
    (window as unknown as { __field?: FieldView }).__field = v;
    const t = setTimeout(() => f.next(), 350);
    const resize = () => v.resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
    return () => { clearTimeout(t); v.stop(); f.view = null; window.removeEventListener('resize', resize); window.removeEventListener('orientationchange', resize); };
  }, [f]);
  if (f.view) f.view.speed = speed;
  const b = f.b, s = f.band, yours = f.yours, back = b.backs[mine]!, mana = back.casters.reduce((m, w) => Math.max(m, w.mana), 0), casts = back.casters.some((w) => w.spells.length > 0);
  const queue = turns(b).slice(0, 11), looked = f.look >= 0 ? bandOf(b, f.look) : undefined;
  const line = f.pick ? f.pick.says : f.said || (f.spell ? '' : yours && s ? `${s.n} ${many(s.kind, s.n)}: your turn` : b.over < 0 && s ? `${many(s.kind, 2)} have their turn` : '');
  const icons = (e: { id: number }) => { const q = bandOf(b, e.id)!; return { q, owner: setup.seats[q.side]!.owner }; };
  return (
    <div class="r-battle b-screen" role="dialog" aria-label="The battle" data-rev={rev}>
      <canvas ref={canvas} class="field" aria-label="The field" onPointerDown={(e) => { const r = canvas.current!.getBoundingClientRect(); f.tap(e.clientX - r.left, e.clientY - r.top); }} />
      <div class="b-top">
        <Seat s={seats[mine]} mana={back.casters.length > 0 ? mana : undefined} />
        <div class="b-queue" role="group" aria-label="Whose turns come next">
          {queue.map((e, i) => {
            const { q, owner } = icons(e), turn = i > 0 && queue[i - 1]!.round !== e.round;
            return [turn && <i key={`r${e.round}`} class="b-turn" aria-label={`Round ${e.round}`}>{e.round}</i>,
              <button key={`${e.round}:${e.id}`} class={`b-chip s${q.side === mine ? 0 : 1} ${i === 0 ? 'now' : ''} ${owner < 0 ? 'wild' : ''} ${f.look === q.id ? 'on' : ''}`} aria-label={`${q.n} ${many(q.kind, q.n)}, ${q.side === mine ? 'yours' : 'theirs'}: look`} onClick={() => { f.look = f.look === q.id ? -1 : q.id; f.pick = null; f.show(); }}>
                <img src={creatureIcon(q.kind, owner)} alt="" /><b>{q.n}</b>
              </button>];
          })}
        </div>
        <Seat s={seats[1 - mine as 0 | 1]} right mana={b.backs[1 - mine]!.casters.length > 0 ? b.backs[1 - mine]!.casters.reduce((m, w) => Math.max(m, w.mana), 0) : undefined} />
      </div>
      {line && !f.done && <div class={`b-line ${f.pick ? 'pick' : ''}`} role="status">{line}</div>}
      {looked && looked.n > 0 && !f.pick && <StackCard b={b} s={looked} owner={setup.seats[looked.side]!.owner} onClose={() => { f.look = -1; f.show(); }} />}
      {!f.done && (
        <div class="b-side">
          {f.spell
            ? <button class="r-btn b-btn" onClick={() => f.drop()} aria-label="Put the spell away"><img src={icon('back')} alt="" /><small>Not this</small></button>
            : <button class="r-btn b-btn" disabled={!yours || !casts || b.cast[mine]} onClick={() => setBook(true)} aria-label={b.cast[mine] ? 'Spells: you have cast this round' : casts ? 'Spells' : 'Spells: nobody here knows any'}><img src={icon('book')} alt="" /><small>Spells</small></button>}
          <button class="r-btn b-btn" disabled={!yours || !!s?.waited} onClick={() => f.tell({ t: 'wait' })} aria-label="Wait until later in the round"><img src={icon('hourglass')} alt="" /><small>Wait</small></button>
          <button class="r-btn b-btn" disabled={!yours} onClick={() => f.tell({ t: 'guard' })} aria-label="Stand on guard until its next turn"><img src={icon('shield')} alt="" /><small>Guard</small></button>
          <button class="r-btn b-btn" onClick={() => setMenu(true)} aria-label="Orders for the whole battle"><img src={icon('gear')} alt="" /><small>More</small></button>
          {f.pick && yours && <button class="r-btn r-go b-do" onClick={() => f.commit()}>{f.pick.verb}</button>}
        </div>
      )}
      {book && <SpellBook f={f} setup={setup} onClose={() => setBook(false)} />}
      {menu && (
        <div class="r-veil" onClick={() => { setMenu(false); setFlee(false); }}>
          <div class="r-card r-sheet" onClick={(e) => e.stopPropagation()}>
            <b class="r-title">Round {b.round}</b>
            <button class="r-btn" onClick={() => { setMenu(false); setFlee(false); }}>Back to the field</button>
            <button class="r-btn" onClick={() => { setMenu(false); f.auto(); }}>Fight it for me</button>
            <button class="r-btn" onClick={() => onSpeed(speed >= 2 ? 1 : 2)} aria-pressed={speed >= 2}>Pace: {speed >= 2 ? 'quick' : 'steady'}</button>
            {back.stance >= 0 && <button class="r-btn" disabled={!yours} onClick={() => { if (!flee) { setFlee(true); return; } setMenu(false); setFlee(false); f.tell({ t: 'flee' }); }}>{flee ? 'Yes, fall back: the battle is lost' : 'Fall back'}</button>}
            {flee && <span class="r-sub">Whoever has an enemy beside them takes a last blow. The rest get away home with your heroes.</span>}
            <button class="r-btn" onClick={() => { setMenu(false); setPrimer(true); }}>How a battle is fought</button>
            {onLeave && <button class="r-btn" onClick={onLeave}>Leave the practice field</button>}
          </div>
        </div>
      )}
      {primer && <Primer onClose={() => { learnt(); setPrimer(false); }} />}
    </div>
  );
}

function Seat({ s, right, mana }: { s: Seated; right?: boolean; mana?: number }) {
  return (
    <div class={`b-seat ${right ? 'right' : ''}`}>
      {s.face ? <img class="r-face" src={s.face} alt="" /> : <img class="r-emblem" src={icon(s.emblem ?? 'skull')} alt="" />}
      <span><b>{s.name}</b>{mana !== undefined && <small><i class="drop" />{mana}</small>}</span>
    </div>
  );
}

// ---------------------------------------------------------------- who fought, and how it came out

/** The heroes on one side of a fight, by name: "Sir Aldric", "Sir Aldric and Maren". */
export function leaders(m: RealmGame, seat: FightSetup['seats'][number]): string {
  const names = seat.parts.filter((pt) => pt.hero >= 0).map((pt) => m.name(m.g.heroes[pt.hero]!));
  return names.length <= 1 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Who a seat in a fight is, in a few words, and the face or the emblem that stands for it. */
export function seatedAs(m: RealmGame, setup: FightSetup, site: number, k: 0 | 1): Seated {
  const s = setup.seats[k], h = s.hero >= 0 ? m.g.heroes[s.hero] : undefined;
  if (h) return { name: leaders(m, s), owner: s.owner, face: portrait(h.kind, h.who, h.owner) };
  if (s.owner === -1 && s.walls === 0) return { name: 'Wild things', owner: -1, emblem: 'skull' };
  return { name: site >= 0 ? `The garrison of ${m.g.sites[site]!.name}` : 'The garrison', owner: s.owner, emblem: 'keep' };
}

/** How a fight came out: who stood on each side, and who is left. */
export function FightCard({ m, f }: { m: RealmGame; f: FightReport }) {
  const k: 0 | 1 = f.setup.seats[0].owner === m.me ? 0 : 1;
  const me = f.setup.seats[k], foe = f.setup.seats[1 - k]!;
  const won = f.winner === k, drawn = f.winner === -1;
  const where = f.site >= 0 ? m.g.sites[f.site]!.name : 'the road';
  const lost = (before: readonly Stack[], after: readonly Stack[]): Stack[] =>
    before.map((s) => ({ kind: s.kind, n: s.n - (after.find((a) => a.kind === s.kind)?.n ?? 0) })).filter((s) => s.n > 0);
  const mine = lost(me.army, f.after[k]!), theirs = lost(foe.army, f.after[1 - k]!), spent = f.spent[k]!.reduce((a, b) => a + b, 0);
  useEffect(() => { sfx.play(won ? 'win' : drawn ? 'ding' : 'lose', 0.5); }, [f]);
  return (
    <div class="r-veil">
      <div class={`r-card r-fight ${won ? 'won' : drawn ? '' : 'lost'}`} role="dialog" aria-label="A battle">
        <b class="r-title">{won ? 'Victory' : drawn ? 'Nobody won' : f.fled ? 'Your army fell back' : 'Defeat'} at {where}</b>
        <div class="r-sides">
          <div><span class="r-lbl">You lost</span>{mine.length ? <Army army={mine} owner={m.me} /> : <span class="r-army empty">nobody</span>}</div>
          <div><span class="r-lbl">They lost</span>{theirs.length ? <Army army={theirs} owner={foe.owner} /> : <span class="r-army empty">nobody</span>}</div>
        </div>
        <span class="r-sub">{f.rounds} {f.rounds === 1 ? 'round' : 'rounds'}{spent > 0 ? `, and ${spent} mana spent` : ''}.</span>
        {f.mended.length > 0 && won && <span class="r-sub">First aid: <Army army={f.mended} owner={m.me} /> got up again.</span>}
        {won && (f.joined?.length ?? 0) > 0 && <span class="r-sub"><Army army={f.joined!} owner={m.me} /> went with your hero.</span>}
        {won && f.xp[k]! > 0 && me.hero >= 0 && <span class="r-sub">{leaders(m, me)} {me.parts.filter((pt) => pt.hero >= 0).length > 1 ? 'each ' : ''}learnt {f.xp[k]} experience.</span>}
        <button class="r-btn r-next" onClick={() => m.resume()}>Go on</button>
      </div>
    </div>
  );
}
void pool;
