// Screens: the menu, and a match with its battlefield and panels.
import { useEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { Hud, SoundSwitch } from './Hud';
import { sfx } from './sound';
import { hintsOn, setHints } from './hints';
import { UnitGuide } from './Guide';
import { attachInput } from './input';
import { Match } from './match';
import { RealmScreen } from './realm/Realm';
import { clearRealm, loadRealm, wake, type SavedRealm } from './realm/save';
import { Renderer, drawMini } from './render';
import { clearSaved, loadSaved, saveMatch, type Saved } from './save';
import { hash, schedule } from '../sim/state';
import { CLASSIC_MAPS } from '../sim/map';
import { FACTION_LIST, FRENZY_FACTIONS } from '../sim/data';
import type { Faction, Mode } from '../sim/types';

declare const __BUILD__: { commit: string; date: string };

export const updateReady = signal<(() => void) | null>(null);
/** The browser's own offer to install the game, where it makes one (Chrome on Android). */
export const installOffer = signal<{ prompt: () => Promise<void> } | null>(null);

/** On an iPhone or iPad the game is installed from Safari's Share menu, and the browser never offers. */
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

/** Hints on or off, from How to play; turning them on starts them over. */
function HintSwitch() {
  const [on, setOn] = useState(hintsOn);
  return (
    <button class={`chip wide ${on ? 'on' : ''}`} aria-pressed={on} aria-label={on ? 'Hints on: tap to turn them off' : 'Hints off: tap to turn them on from the start'}
      onClick={() => { setHints(!on); setOn(!on); }}>
      Hints: {on ? 'on' : 'off'}
    </button>
  );
}

const LEVELS = ['Easy', 'Normal', 'Hard', 'Brutal'];
/** Frenzy's opponents come in two levels so far. */
const FRENZY_LEVELS = 2;
const NAMES: Record<Faction, string> = { green: 'Green Army', dino: 'Dino Pack', knight: 'Castle Knights' };
/** A faction by its name in a link or a remembered choice; anything else is the Green Army. */
const faction = (v: string | null | undefined): Faction => (v === 'dino' || v === 'knight' ? v : 'green');
const SHORT: Record<Faction, string> = { green: 'Army', dino: 'Dinos', knight: 'Knights' };

interface Choice { mode: Mode; me: Faction; foe: Faction | 'any'; map: string }

/** What the player last chose on the menu, kept for next time where the browser allows it. */
function remembered(): Choice {
  try {
    const v = JSON.parse(localStorage.getItem('foothold.sides') ?? '{}') as { mode?: string; me?: string; foe?: string; map?: string };
    return {
      mode: v.mode === 'frenzy' ? 'frenzy' : 'classic', me: faction(v.me), foe: v.foe === 'green' || v.foe === 'dino' || v.foe === 'knight' ? v.foe : 'any',
      map: CLASSIC_MAPS.some((m) => m.id === v.map) ? v.map! : 'twin',
    };
  } catch {
    return { mode: 'classic', me: 'green', foe: 'any', map: 'twin' };
  }
}

const clock = (ticks: number) => `${Math.floor(ticks / 600)}:${String(Math.floor((ticks % 600) / 10)).padStart(2, '0')}`;

/** Picks a saved match back up: plays it through again, a slice a frame, and checks it arrives where it was left. */
function Resume({ saved, onDone, onFail }: { saved: Saved; onDone: (m: Match) => void; onFail: () => void }) {
  const [done, setDone] = useState(0);
  useEffect(() => {
    const m = new Match(saved.seed, saved.level, saved.sides, saved.map ?? 'twin');
    let raf = 0;
    const step = () => {
      if (!m.replay(saved.orders, saved.tick)) {
        setDone(m.g.tick / saved.tick);
        raf = requestAnimationFrame(step);
        return;
      }
      if (m.g.tick !== saved.tick || hash(m.g) !== saved.hash) {
        onFail();
        return;
      }
      // Orders given just before the app was left run on the next tick, as they would have.
      for (const o of saved.orders) if (o.tick > saved.tick) schedule(m.g, o.cmd);
      m.cam = { ...saved.cam };
      m.mode.value = saved.mode;
      m.paused.value = true;
      m.menu.value = true;
      onDone(m);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [saved]);
  return (
    <div class="menu">
      <div class="card resuming">
        <h1>FOOTHOLD</h1>
        <p class="tag">Picking up where you left off, at {clock(saved.tick)}…</p>
        <div class="bar" role="progressbar" aria-valuenow={Math.round(done * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.round(done * 100)}%` }} /></div>
      </div>
    </div>
  );
}

function Battle({ level, seed, sides, choice, resumed, hints, onQuit, onAgain }: {
  level: number; seed: number; sides: readonly Faction[]; choice: Choice; resumed?: Match; hints: boolean; onQuit: () => void; onAgain: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement | null>(null);
  const [m] = useState(() => {
    const match = resumed ?? new Match(seed, level, sides, choice.map);
    match.hints = hints;
    return match;
  });
  useEffect(() => {
    const c = canvas.current!;
    const r = new Renderer(c, m);
    const detach = attachInput(c, m);
    let lastMini = 0, lastSave = performance.now();
    const keep = () => saveMatch(m, seed, choice, __BUILD__.commit);
    m.onFrame = () => {
      r.draw();
      const now = performance.now();
      // The match is kept every half minute of play, and whenever it is paused or the app is left.
      if (now - lastSave > 30000 && !m.paused.value) {
        lastSave = now;
        keep();
      }
      if (m.over.value >= 0) clearSaved();
      if (mini.current && now - lastMini > 180) {
        lastMini = now;
        drawMini(mini.current, r, m);
      }
    };
    const resize = () => r.resize();
    const hide = () => {
      // Leaving the app pauses the match and keeps it, so an interruption never costs you the game.
      if (document.hidden && m.over.value < 0) {
        m.paused.value = true;
        m.menu.value = true;
        keep();
      }
    };
    const unpause = m.paused.subscribe((p) => { if (p) keep(); });
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
    window.addEventListener('pagehide', keep);
    document.addEventListener('visibilitychange', hide);
    (window as unknown as { __fh?: Match; __fhHash?: () => number }).__fh = m;
    (window as unknown as { __fhHash?: () => number }).__fhHash = () => hash(m.g);
    (window as unknown as { __fhSound?: typeof sfx }).__fhSound = sfx;
    m.start();
    return () => {
      m.stop();
      detach();
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
      window.removeEventListener('pagehide', keep);
      document.removeEventListener('visibilitychange', hide);
      unpause();
    };
  }, [m]);
  return (
    <div class="battle">
      <canvas ref={canvas} class="field" />
      <Hud m={m} miniRef={mini} onQuit={() => { clearSaved(); onQuit(); }} onAgain={() => { clearSaved(); onAgain(); }} />
    </div>
  );
}

const REALM_LEVELS = ['Easy', 'Normal'];

/**
 * The menu (M7): the Realm is the game. The toy-soldier games it grew out of, Classic and Frenzy, wait in the
 * toy box until the Realm has passed its second gate.
 */
function RealmMenu({ onNew, onLook, onToys, saved, onResume, note }: {
  onNew: (level: number) => void; onLook: () => void; onToys: () => void; saved: SavedRealm | null; onResume: () => void; note: string;
}) {
  const [help, setHelp] = useState(false);
  const update = updateReady.value;
  return (
    <div class="menu realm-menu">
      <div class="card">
        <h1>FOOTHOLD</h1>
        <p class="tag">A town at the edge of a realm, and a rival across the river. Decide in the morning, with no clock running; then watch the day play out.</p>
        {!help ? (
          <>
            {note && <p class="note">{note}</p>}
            {saved && (
              <button class="chip wide resume" onClick={onResume}>
                Go on with your realm: week {Math.floor((saved.realm.day - 1) / 7) + 1}, day {((saved.realm.day - 1) % 7) + 1}, against {REALM_LEVELS[saved.level] === 'Easy' ? 'an Easy' : 'a Normal'} rival
              </button>
            )}
            <div class="levels" role="group" aria-label="A new realm">
              {REALM_LEVELS.map((name, i) => <button key={name} class="chip big" aria-label={`A new realm: ${name}`} onClick={() => onNew(i)}>New realm: {name}</button>)}
            </div>
            <p class="lvlnote">The same rules for both sides. An Easy rival builds more slowly and picks only fights it is sure of.</p>
            <div class="pair">
              <button class="chip wide" onClick={() => setHelp(true)}>How to play</button>
              <button class="chip wide" onClick={onLook}>Look over the whole map</button>
            </div>
            <button class="chip wide" onClick={onToys}>The toy box: Classic and Frenzy</button>
            {update && <button class="chip wide" onClick={update}>New version ready: tap to load it</button>}
            {!installed() && installOffer.value && (
              <button class="chip wide" onClick={() => { void installOffer.value?.prompt(); installOffer.value = null; }}>Install, to play offline from your home screen</button>
            )}
            {!installed() && ios && <p class="lvlnote">To play on a flight, add Foothold to your home screen first: Share, then Add to Home Screen. It then runs with no connection.</p>}
          </>
        ) : (
          <>
            <ul class="how">
              <li><b>The morning.</b> No clock runs. Tap a hero, then a place: its road is drawn, with a number where each night falls. Town opens your town. When you have decided, Begin the day.</li>
              <li><b>Roads.</b> While a road leaves some of the day unused, tap another place and the hero goes on there the same day: a road may have six stops. The bar on a hero's card shows how much of today's march is spoken for. You can name a place in the fog: the hero makes for it, finds its way as the country opens, and starts no fight it was not sent to.</li>
              <li><b>The day.</b> Both rulers' orders play out at the same moment, and nobody can touch them. A hero keeps to its road on the days after until it arrives. Dusk tells you what happened.</li>
              <li><b>Fights.</b> Send a hero at wild things, a town or another hero and the card says how the fight would go if it were fought now, and what you would lose. The battle then fights itself: watch it, hurry it, or skip to the end. Losses don't come back.</li>
              <li><b>Gold and crystal.</b> Your town pays every morning, and a mine pays whoever's flag flies on it. Crystal comes from crystal mines and from clearing a bridge; the best buildings and creatures need it.</li>
              <li><b>The town.</b> One building a morning. A dwelling brings its creatures at once and more every week (seven days): recruit them into a hero standing in town, or leave them as a garrison. Walls put arrow towers beside whoever defends. The Smithy makes every soldier hit harder and take less.</li>
              <li><b>Heroes.</b> A hero learns from every fight it wins and picks one of two skills at each level. A beaten hero is back in your town two days later with nobody under its banner. The Tavern hires a second and a third. Your heroes may stand in one town or on one tile, and walk past each other; tell one to travel with another and they march as one, as far as the slower can, and fight side by side, each leading its own army.</li>
              <li><b>The map.</b> Parchment covers what nobody has seen. Three bridges cross the Greywater and wild things hold each; they grow stronger every week. Take the rival's town to win. Lose your last town and you have lost.</li>
              <li><b>Who beats whom.</b> Swordsmen hold a line. Archers shoot over them, and at flyers. Pikemen break Knights and Ogres. Knights trample foot soldiers. Catapults flatten crowds from far off. A Dragon flies over everything but arrows.</li>
              <li><b>Map.</b> Drag to pan, pinch to zoom. Tap a hero's card twice to jump to it. A realm is kept every morning: leave whenever you like.</li>
            </ul>
            <div class="pair">
              <button class="chip wide" onClick={() => setHelp(false)}>Back</button>
              <SoundSwitch />
            </div>
          </>
        )}
        <p class="build">M7 · The Realm · {__BUILD__.commit} · {__BUILD__.date}</p>
      </div>
    </div>
  );
}

function Menu({ onPlay, onBack, saved, onResume, note }: { onPlay: (level: number, choice: Choice) => void; onBack: () => void; saved: Saved | null; onResume: () => void; note: string }) {
  const [help, setHelp] = useState(false);
  const [units, setUnits] = useState(false);
  const [sides, setSides] = useState(remembered);
  const update = updateReady.value;
  const frenzy = sides.mode === 'frenzy';
  // The Castle Knights have no Frenzy round: a choice of them stands for Classic and reads as the Green Army's there.
  const me = frenzy && !FRENZY_FACTIONS.includes(sides.me) ? 'green' : sides.me;
  const foe = frenzy && sides.foe !== 'any' && !FRENZY_FACTIONS.includes(sides.foe) ? 'any' : sides.foe;
  const choose = (next: Choice) => {
    setSides(next);
    try {
      localStorage.setItem('foothold.sides', JSON.stringify(next));
    } catch { /* private browsing: the choice lasts until the page closes */ }
  };
  return (
    <div class="menu">
      <div class="card">
        <h1>FOOTHOLD</h1>
        <p class="tag">{frenzy
          ? 'Four corners, a hero each, and bases that make their own armies. Every side for itself: be the last one standing.'
          : 'Toy soldiers, plastic dinosaurs and castle knights on a paper map. Take the map, starve them out, knock down every last base.'}</p>
        {!help ? (
          <>
            {note && <p class="note">{note}</p>}

            {saved && (
              <button class="chip wide resume" onClick={onResume}>
                Resume your match: {saved.choice.mode === 'frenzy' ? 'Frenzy' : CLASSIC_MAPS.find((mp) => mp.id === saved.map)?.name ?? 'Classic'}, {NAMES[saved.sides[0]!]}
                {saved.sides.length === 2 ? ` against the ${NAMES[saved.sides[1]!]}` : ''}, {LEVELS[saved.level]}, at {clock(saved.tick)}
              </button>
            )}
            <div class="modes" role="group" aria-label="Game">
              <button class={`chip ${!frenzy ? 'on' : ''}`} aria-pressed={!frenzy} aria-label="Classic: one opponent, bases to build" onClick={() => choose({ ...sides, mode: 'classic' })}>Classic</button>
              <button class={`chip ${frenzy ? 'on' : ''}`} aria-pressed={frenzy} aria-label="Frenzy: three opponents, a hero each" onClick={() => choose({ ...sides, mode: 'frenzy' })}>Frenzy</button>
              {!frenzy && (
                <span class="maps" role="group" aria-label="Map">
                  <span class="lbl">on</span>
                  {CLASSIC_MAPS.map((mp) => (
                    <button key={mp.id} class={`chip ${sides.map === mp.id ? 'on' : ''}`} aria-pressed={sides.map === mp.id} aria-label={`Map: ${mp.name}`} onClick={() => choose({ ...sides, map: mp.id })}>{mp.name}</button>
                  ))}
                </span>
              )}
            </div>
            <div class="sides">
              <span class="grp">
                <span class="lbl">You</span>
                {(frenzy ? FRENZY_FACTIONS : FACTION_LIST).map((f) => (
                  <button key={f} class={`chip ${me === f ? 'on' : ''}`} aria-pressed={me === f} aria-label={`Play the ${NAMES[f]}`} onClick={() => choose({ ...sides, me: f })}>{NAMES[f]}</button>
                ))}
              </span>
              <span class="grp">
                <span class="lbl against">against</span>
                {([...(frenzy ? FRENZY_FACTIONS : FACTION_LIST), 'any'] as (Faction | 'any')[]).map((f) => (
                  <button key={f} class={`chip ${foe === f ? 'on' : ''}`} aria-pressed={foe === f} aria-label={f === 'any' ? 'Against any' : `Against the ${NAMES[f]}`} onClick={() => choose({ ...sides, foe: f })}>
                    {f === 'any' ? 'Any' : SHORT[f]}
                  </button>
                ))}
              </span>
            </div>
            <div class="levels">
              {LEVELS.slice(0, frenzy ? FRENZY_LEVELS : LEVELS.length).map((name, i) => <button key={name} class="chip big" onClick={() => onPlay(i, { ...sides, me, foe })}>{name}</button>)}
            </div>
            {!frenzy && <p class="lvlnote">Easy to Hard: the same rules for both sides, a sharper opponent each step. Brutal plays as Hard and collects a quarter more Blocks and Batteries.</p>}
            <div class="pair">
              <button class="chip wide" onClick={() => setHelp(true)}>How to play</button>
              <button class="chip wide" onClick={onBack}>Back to the Realm</button>
            </div>
            {update && <button class="chip wide" onClick={update}>New version ready: tap to load it</button>}
            {!installed() && installOffer.value && (
              <button class="chip wide" onClick={() => { void installOffer.value?.prompt(); installOffer.value = null; }}>Install, to play offline from your home screen</button>
            )}
            {!installed() && ios && <p class="lvlnote">To play on a flight, add Foothold to your home screen first: Share, then Add to Home Screen. It then runs with no connection.</p>}
          </>
        ) : (
          <>
            {frenzy ? (
              <ul class="how">
                <li><b>The round.</b> Four corners, every side for itself. Lose your base and you are out; the last base standing wins.</li>
                <li><b>Left thumb, the base.</b> It stands inside walls with one way out, and makes units by itself for as long as there is supply, slowly at first: Bayonets or Raptors to begin with, who fight hand to hand. Muster on the Tech tab speeds it up. Spawn: unlock a unit with Blocks, then tap it into or out of the mix.</li>
                <li><b>Collectors.</b> The two behind your base bring in your Blocks, and sell everything on the Tech tab: Weapons and Armour for the army, Muster for a faster base, Haul for more Blocks, and Might, Grit and Tempo for your hero. Lose one and half your Blocks stop; lose both and nothing can be bought. Tap a Collector to open Tech.</li>
                <li><b>Right thumb, the hero.</b> Tap your hero, then the map. It goes on its own; switch Follow on and your first group goes wherever it is sent. Abilities open at levels 1, 3 and 6: tap one, then the map if a ring appears. A fallen hero comes back at the base, and mends there.</li>
                <li><b>Attack and Move.</b> Attack fights on the way and Move doesn't stop. Whichever you press stays lit, for the hero and every group, until you press the other. Hold digs in.</li>
                <li><b>Groups.</b> New units join Group 1. Press and hold a group (or tap the empty one) to split some off, and to choose which group new units join.</li>
                <li><b>Blocks.</b> What your Collectors bring in, a share of everything your side brings down, and more for holding the Watchtower in the middle alone. A hero learns from every enemy that falls near it.</li>
                <li><b>Overtime.</b> From 10:00 every base crumbles, except the base of the side that holds the middle.</li>
                <li><b>Map.</b> Drag to pan, pinch to zoom. Double-tap the hero or a group to jump to it. Pause, top right, also sets the speed: half or three-quarter to take your time, double to hurry.</li>
                <li><b>Infantry.</b> Bayonets are tough and cheap, but must reach what they fight and can't touch a flyer. Troopers shoot, and shoot down Gunships. Runners are quick, and run down Lancers and Mortars. Lancers break Tanks, Juggernauts, Turrets and bases.</li>
                <li><b>Vehicles.</b> Tanks and Juggernauts blast crowds of infantry. Mortars outrange Turrets but must stand still to fire. Flak Tracks hit only flyers. Gunships fly over anything and wreck vehicles.</li>
                <li><b>Dinosaurs.</b> Raptors come in pairs, and run down Lancers and Mortars. Spitters shoot ground and air. Horns charge infantry and walls. Pteros fly, fight other flyers, and tear into whatever can't shoot up. Brontos stomp crowds and buildings flat. A Rex eats Tanks. Most must reach what they bite.</li>
              </ul>
            ) : (
              <ul class="how">
                <li><b>Left thumb, the base.</b> Train: tap a unit to queue one, press and hold to keep them coming (it wears a ↻), and tap it again to stop. Build: pick a building, drag its outline onto the map, then Build.</li>
                <li><b>Right thumb, the armies.</b> Tap an army, then tap the map or the minimap to send it: it marches there and fights what it meets. A tap on the minimap near a base or a Watchtower goes to that place. Fall back brings the army home without stopping to fight. Hold digs in. All picks up every army, the Reserve and the heroes at once: the next tap sends everyone, and Fall back and Hold reach everyone.</li>
                <li><b>Heroes.</b> A hero leads each army. Its army hits harder and lasts longer beside it, more with each level it earns in battle, and at each level it picks one of two skills to keep: the offer waits at the bottom of the screen. A fallen hero comes back at your Headquarters. Hire a second and a third from the card of an army that has none.</li>
                <li><b>New units.</b> New units join Army 1, marked +new, and walk to its hero wherever it is. Groups changes which army they join, or keeps them in the Reserve, which stays home and defends your bases by itself; Reinforce then sends the Reserve to the army you've picked. Groups also moves units between armies.</li>
                <li><b>Camps and Watchtowers.</b> Tin guards stand over toy chests around the map and keep to themselves until an army is sent at them; the chest, Blocks and Batteries worth more than the fight costs, goes to whoever does them the most harm, and a hero learns from the fight. A Watchtower flies the flag of the last army to stand by it alone: yours pays Blocks and shows you the country around it.</li>
                <li><b>Map.</b> Drag to pan, pinch to zoom. Double-tap an army to jump to it. Pause, top right, also sets the speed: half or three-quarter to take your time, double to hurry.</li>
                <li><b>Tiers.</b> Your side starts at tier 1: infantry, Turrets and the first research. Tier 2, studied at your Headquarters from the Tech tab, opens vehicles and flyers; tier 3 opens the heaviest. Each tier brings a further level of Weapons and Armour and its own page of research.</li>
                <li><b>Economy.</b> A base has work for about 12 Workers on Blocks. A Refinery on a battery pack puts three more on Batteries, which buy vehicles, Gunships and research. More bases mean more of both and a higher supply cap.</li>
                <li><b>Infantry.</b> Troopers beat Runners and Lancers, and shoot down Gunships. Runners raid Workers and run down Lancers and Mortars. Lancers break Tanks, Juggernauts, Turrets and buildings.</li>
                <li><b>Vehicles.</b> Tanks and Juggernauts blast crowds of infantry. Mortars outrange Turrets but must stand still to fire. Flak Tracks hit only flyers. Gunships fly over anything and wreck vehicles.</li>
                <li><b>Ground.</b> High ground sees down, shoots further, and can't be seen from below. Stand a unit by a watchtower to see the road.</li>
                <li><b>The Dino Pack.</b> Everything hatches at a Nest, which lays an egg every few seconds and holds three: each egg is a Gatherer or a fighter. A building costs the Gatherer that becomes it and goes on nesting ground near a Nest, so more eggs means more bases. Dens unlock dinosaurs.</li>
                <li><b>Dinosaurs.</b> Raptors come two to an egg and run down Lancers and Mortars. Spitters shoot ground and air. Horns charge infantry and walls. Pteros fly, fight other flyers, and tear into whatever can't shoot up. Brontos stomp crowds and buildings flat. A Rex eats Tanks. Most must reach what they bite: give them open ground.</li>
              </ul>
            )}
            <div class="pair">
              <button class="chip wide" onClick={() => setUnits(true)}>Units</button>
              <button class="chip wide" onClick={() => setHelp(false)}>Back</button>
            </div>
            <div class="pair">
              <SoundSwitch />
              <HintSwitch />
            </div>
          </>
        )}
        <p class="build">The toy box · {__BUILD__.commit} · {__BUILD__.date}</p>
      </div>
      {units && (
        <div class="veil">
          <UnitGuide frenzy={frenzy} me={sides.me} onBack={() => setUnits(false)} />
        </div>
      )}
    </div>
  );
}

interface Session { level: number; seed: number; n: number; choice: Choice; sides: readonly Faction[]; resumed?: Match; link?: boolean }

/**
 * Who sits where. Classic: you and one opponent. Frenzy: you and three. "Either" is settled when the match
 * starts, and again for each rematch: one coin for Classic, a coin a seat for Frenzy.
 */
function seat(choice: Choice, seed: number): Faction[] {
  // Frenzy's coin has the two sides it always had; Classic's "Any" is one of three.
  const coin = (i: number): Faction => (choice.foe !== 'any' ? choice.foe : ((seed >> i) & 1) === 0 ? 'green' : 'dino');
  if (choice.mode === 'frenzy') return [choice.me, coin(0), coin(1), coin(2)];
  return [choice.me, choice.foe !== 'any' ? choice.foe : FACTION_LIST[seed % FACTION_LIST.length]!];
}

export function App() {
  const params = new URLSearchParams(location.search);
  useEffect(() => {
    // Sound can only start from a tap; every button gives a little click.
    const tap = (e: PointerEvent) => {
      sfx.unlock();
      if ((e.target as Element | null)?.closest?.('button')) sfx.play('tap', 0.7);
    };
    document.addEventListener('pointerdown', tap, true);
    return () => document.removeEventListener('pointerdown', tap, true);
  }, []);
  const side = faction;
  const fromLink = (): Session => {
    // A link can start a match directly: ?play=1&seed=7&me=dino&foe=green, and &mode=frenzy for four corners.
    const mode: Mode = params.get('mode') === 'frenzy' ? 'frenzy' : 'classic';
    const foe = params.get('foe');
    const choice: Choice = { mode, me: side(params.get('me')), foe: foe === 'green' || foe === 'dino' || foe === 'knight' ? foe : mode === 'frenzy' ? 'any' : 'green', map: params.get('map') ?? 'twin' };
    const seed = Number(params.get('seed') || 7);
    return { level: Number(params.get('play') || 1), seed, n: 0, choice, sides: seat(choice, seed), link: true };
  };
  const [game, setGame] = useState<Session | null>(params.has('play') ? fromLink() : null);
  // The Realm (M7): a link can open it directly, ?realm=1&seed=7 (the number is the rival's level plus one), or
  // ?realm=look to look over the whole map. ?toys opens the toy box's menu.
  const [realm, setRealm] = useState<{ seed: number; look: boolean; level: number; n: number; saved?: SavedRealm } | null>(
    params.has('realm') ? { seed: Number(params.get('seed') || 7), look: params.get('realm') === 'look', level: Math.max(0, Math.min(1, Number(params.get('realm')) - 1 || 0)), n: 0 } : null,
  );
  const [toys, setToys] = useState(params.has('toys'));
  const [savedRealm, setSavedRealm] = useState<SavedRealm | null>(() => (params.has('realm') || params.has('play') ? null : loadRealm()));
  const [saved, setSaved] = useState<Saved | null>(() => (params.has('play') ? null : loadSaved()));
  const [resuming, setResuming] = useState<Saved | null>(null);
  const [note, setNote] = useState('');
  const fresh = (level: number, n: number, choice: Choice): Session => {
    const seed = (Date.now() % 100000) + 1;
    return { level, seed, n, choice, sides: seat(choice, seed) };
  };
  return (
    <>
      {realm
        ? <RealmScreen key={realm.n} seed={realm.seed} look={realm.look} level={realm.level} saved={realm.saved} onQuit={() => { setSavedRealm(loadRealm()); setRealm(null); }} />
        : game
        ? <Battle key={game.n} level={game.level} seed={game.seed} sides={game.sides} choice={game.choice} resumed={game.resumed} hints={!game.link}
            onQuit={() => { setSaved(null); setGame(null); setToys(true); }} onAgain={() => setGame({ ...fresh(game.level, game.n + 1, game.choice), link: game.link })} />
        : resuming
          ? <Resume saved={resuming}
              onDone={(m) => { setResuming(null); setGame({ level: resuming.level, seed: resuming.seed, n: 1, choice: resuming.choice, sides: resuming.sides, resumed: m }); }}
              onFail={() => { clearSaved(); setSaved(null); setResuming(null); setNote("That match was kept by an older version of the game, and this one can't pick it up."); }} />
          : !toys
            ? <RealmMenu saved={savedRealm} note={note}
                onNew={(level) => { clearRealm(); setNote(''); setRealm({ seed: (Date.now() % 100000) + 1, look: false, level, n: 1 }); }}
                onLook={() => setRealm({ seed: 7, look: true, level: 1, n: 1 })}
                onToys={() => { setNote(''); setToys(true); }}
                onResume={() => {
                  if (savedRealm && wake(savedRealm)) setRealm({ seed: savedRealm.realm.seed, look: false, level: savedRealm.level, n: 1, saved: savedRealm });
                  else { clearRealm(); setSavedRealm(null); setNote("That realm was kept by an older version of the game, and this one can't pick it up."); }
                }} />
          : <Menu onBack={() => setToys(false)} saved={saved} note={note} onResume={() => { setNote(''); setResuming(saved); }} onPlay={(level, choice) => { setSaved(null); setNote(''); setGame(fresh(level, 1, choice)); }} />}
      <div class="rotate"><div><b>Turn your phone sideways</b><br />Foothold plays in landscape.</div></div>
    </>
  );
}
