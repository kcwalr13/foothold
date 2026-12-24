// Small pictures and lines that every panel of the Realm shares: creatures, faces, artifacts, spells, armies, prices.
import { def } from '../../kinds';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ARTIFACTS, RES, SPELLS, TB, TIER_NAMES, classOf, howMany, type Purse } from '../../realm/data';
import { ST, type Site, type Stack } from '../../realm/types';
import { ToyBox, type Pen } from '../toys';
import { STILL } from './sky';
import { noMarks, paintPlace, paintRampart } from './townscape';
import { paintBarrow, paintChest, paintDen, paintDwelling, paintLair, paintLookout, paintMine, paintSawmill, paintShrine, paintTown, paintWell } from './places';
import { INK, bannerOf, townLook, creatureFrame, paintArtifact, paintCreature, paintPortrait, paintSpell } from './art';

/** A number that runs to what it has become, so that you see it change and which way. */
export function Count({ n }: { n: number }) {
  const [shown, setShown] = useState(n), at = useRef(n);
  useEffect(() => {
    const from = at.current;
    if (from === n) return;
    if (STILL) { at.current = n; setShown(n); return; }
    const t0 = performance.now(), ms = Math.min(700, 260 + Math.abs(n - from) * 2);
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms), v = Math.round(from + (n - from) * (1 - (1 - k) ** 3));
      at.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [n]);
  return <span class="r-num" key={n}>{shown}</span>;
}

/** What each artifact is called, by its number. */
export const ARTIFACT_NAMES: readonly string[] = ARTIFACTS.map((a) => a.name);

const box = new ToyBox();
const ICONS = new Map<string, string>();
/** A creature's picture for a panel, in a side's colours. */
export function creatureIcon(kind: number, owner: number): string {
  const key = `${kind}:${owner}`;
  let url = ICONS.get(key);
  if (!url) {
    const [half, along, down] = creatureFrame(kind);
    const c = box.picture(112, half, (p) => {
      p.x.translate(along, down);
      paintCreature(p, kind, bannerOf(owner), 0);
    }, INK, 'top', 2.4);
    url = c.toDataURL();
    ICONS.set(key, url);
  }
  return url;
}

/** The same creature, large: for its own card. */
export function creatureLarge(kind: number, owner: number): string {
  const key = `large:${kind}:${owner}`;
  let url = ICONS.get(key);
  if (!url) {
    const [half, along, down] = creatureFrame(kind);
    url = box.picture(460, half, (p) => { p.x.translate(along, down); paintCreature(p, kind, bannerOf(owner), 0); }, INK, 'top', 4).toDataURL();
    ICONS.set(key, url);
  }
  return url;
}

/** A hero's portrait for a panel: its class's dress, its side's colours, its own face. */
export function portrait(kind: number, who: number, owner: number): string {
  const cls = classOf(kind, who).spec - 1, key = `face:${cls}:${owner}`;
  let url = ICONS.get(key);
  if (!url) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    paintPortrait(c.getContext('2d')!, 256, cls, owner);
    url = c.toDataURL();
    ICONS.set(key, url);
  }
  return url;
}

/** A place of a town as its people build it, for a panel. */
export function placeIcon(look: number, b: number, lvl: number, owner: number): string {
  const key = `place:${look}:${b}:${lvl}:${owner}`;
  let url = ICONS.get(key);
  if (!url) {
    const wall = b === TB.walls, half = wall ? 1.25 : b === TB.hall || b === TB.tower ? 1.62 : 1.34, up = wall ? 0.5 : b === TB.hall ? 1.3 : b === TB.tower ? (lvl > 1 ? 1.55 : 1.3) : b === TB.chapel || b === TB.order || b === TB.stable || b === TB.lair || b === TB.academy ? 0.86 : 0.5;
    url = box.picture(200, half, (p) => {
      p.x.translate(wall ? -1.5 : 0, up); const s = b === TB.tower ? 0.86 : b === TB.hall ? 0.92 : 1; p.x.scale(s, s);
      if (wall) paintRampart(p, noMarks(), look, lvl, 4.3, bannerOf(owner)); else paintPlace(p, noMarks(), look, b, lvl, bannerOf(owner));
    }, INK, 'cut', 2.2).toDataURL();
    ICONS.set(key, url);
  }
  return url;
}

/** A place on the map, for its card: as it stands out there, whoever holds it. */
export function siteIcon(s: Site, biome: number, people: string, walls: number, owner: number): string {
  const snow = biome === 1, key = `site:${s.kind}:${s.tier}:${biome}:${s.kind === ST.Town ? `${people}:${walls}:${owner}` : ''}`;
  let url = ICONS.get(key);
  if (!url) {
    // The painter, how far its picture reaches, and how far down it is set so that it stands in the middle.
    const [paint, half, down]: [(p: Pen) => void, number, number] = s.kind === ST.Town ? [(p) => paintTown(p, bannerOf(owner), walls, townLook(people), 2), 2.3, 1.15]
      : s.kind === ST.Sawmill ? [(p) => paintSawmill(p, snow), 1.05, 0.44] : s.kind === ST.Chest ? [(p) => paintChest(p, s.tier), 0.62, 0.26] : s.kind === ST.Lookout ? [paintLookout, 1.15, 0.9]
      : s.kind === ST.Den || s.kind === ST.Camp ? [paintDen, 0.88, 0.36] : s.kind === ST.Lair ? [(p) => paintLair(p, s.tier), 1.3, 0.5] : s.kind === ST.Barrow ? [(p) => paintBarrow(p, s.tier, biome, false), 1.12, 0.4]
      : s.kind === ST.Shrine ? [paintShrine, 0.8, 0.56] : s.kind === ST.Dwelling ? [paintDwelling, 1.12, 0.42] : s.kind === ST.Well ? [paintWell, 0.8, 0.52]
      : [(p) => paintMine(p, s.kind === ST.Crystal, snow, s.kind === ST.IronMine), 1.05, 0.44];
    url = box.picture(180, half, (p) => { p.x.translate(0, down); paint(p); }, INK, 'cut', 2.2).toDataURL();
    ICONS.set(key, url);
  }
  return url;
}

/** An artifact's picture for a panel. */
export function artifactIcon(id: number): string {
  const key = `art:${id}`;
  let url = ICONS.get(key);
  if (!url) {
    url = box.picture(96, 0.6, (p) => paintArtifact(p, ARTIFACTS[id]?.key ?? ''), INK, 'top', 2.4).toDataURL();
    ICONS.set(key, url);
  }
  return url;
}

/** A spell's picture for a panel. */
export function spellIcon(id: number): string {
  const key = `spell:${id}`;
  let url = ICONS.get(key);
  if (!url) {
    url = box.picture(96, 0.6, (p) => paintSpell(p, SPELLS[id]?.key ?? ''), INK, 'top', 2.4).toDataURL();
    ICONS.set(key, url);
  }
  return url;
}

/** A spell in a line: its picture, its name, what it costs and does, and whatever can be done with it just now. */
/** A spell and what can be done with it (`cost` where a hero casts it for less than the spell says). */
export function SpellLine({ id, cost, children }: { id: number; cost?: number; children?: preact.ComponentChildren }) {
  const sp = SPELLS[id];
  if (!sp) return null;
  return (
    <div class="r-item">
      <img src={spellIcon(id)} alt="" />
      <span class="r-rname"><b>{sp.name}</b><small>{sp.kind === 'road' ? 'Cast in the morning' : 'Cast on the field'}, for {cost ?? sp.cost} mana. {sp.says}.</small></span>
      {children}
    </div>
  );
}

/** An artifact in a line: its picture, its name, what it does, and whatever can be done with it just now. */
export function Item({ id, children }: { id: number; children?: preact.ComponentChildren }) {
  const a = ARTIFACTS[id];
  if (!a) return null;
  return (
    <div class="r-item">
      <img src={artifactIcon(id)} alt="" />
      <span class="r-rname"><b>{a.name}</b><small>{TIER_NAMES[a.tier]}. {a.says}.</small></span>
      {children}
    </div>
  );
}

/** An army in a line. With `max`, no more kinds than that are shown and the rest are counted ("+3"): a hero's card has one line for it. With `onLook`, each is a button that opens the creature's card. */
export function Army({ army, owner, words, max, onLook }: { army: readonly Stack[]; owner: number; words?: boolean; max?: number; onLook?: (kind: number) => void }) {
  if (army.length === 0) return <span class="r-army empty">nobody</span>;
  const shown = max !== undefined && army.length > max ? army.slice(0, max - 1) : army, rest = army.slice(shown.length);
  return (
    <span class="r-army" aria-label={max !== undefined ? army.map((s) => `${s.n} ${s.n === 1 ? def(s.kind).name : def(s.kind).plural}`).join(', ') : undefined}>
      {onLook ? shown.map((s) => (
        <button class="r-stack r-stackbtn" key={s.kind} aria-label={words ? `About ${def(s.kind).plural}` : `About ${def(s.kind).plural}: ${s.n} here`} onClick={() => onLook(s.kind)}>
          <img src={creatureIcon(s.kind, owner)} alt="" /><b>{words ? (s.n === 1 ? `one ${def(s.kind).name}` : `${howMany(s.n)} ${def(s.kind).plural}`) : s.n}</b>
        </button>
      )) : shown.map((s) => (
        <span class="r-stack" key={s.kind} title={def(s.kind).plural}>
          <img src={creatureIcon(s.kind, owner)} alt="" />
          <b>{words ? (s.n === 1 ? `one ${def(s.kind).name}` : `${howMany(s.n)} ${def(s.kind).plural}`) : s.n}</b>
        </span>
      ))}
      {rest.length > 0 && <span class="r-stack r-more" title={rest.map((s) => def(s.kind).plural).join(', ')}><b>+{rest.reduce((n, s) => n + s.n, 0)}</b></span>}
    </span>
  );
}

/** A list in words: "a, b and c". */
export const listed = (a: readonly string[]): string => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

/** A price, each part with its picture: gold, timber, iron, crystal. */
export const RES_ICON: Record<string, string> = { gold: 'coin', timber: 'log', iron: 'ingot', crystal: 'gem' };
export function Cost({ c }: { c: Purse }) {
  const parts = RES.filter((r) => c[r] > 0);
  return (
    <b class="r-cost">
      {parts.length === 0 ? 'Free' : parts.map((r) => <span key={r} class="r-res"><i class={RES_ICON[r]} />{c[r]}</span>)}
    </b>
  );
}
