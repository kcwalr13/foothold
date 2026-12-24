// Screens: the menu, and the Realm.
import { type Faction } from '../kinds';
import { useEffect, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { sfx } from './sound';
import { PLAYABLE, people, rivalOf } from '../realm/data';
import { COUNTRIES } from '../realm/gen';
import { creatureIcon, placeIcon, portrait } from './realm/bits';
import { townLook } from './realm/art';
import { Guide } from './realm/Guide';
import { dress, icon } from './realm/icons';
import { Practice } from './realm/Practice';
import { RealmScreen } from './realm/Realm';
import { clearRealm, loadRealm, wake, type SavedRealm } from './realm/save';
import { TitleArt } from './title';

declare const __BUILD__: { commit: string; date: string };

export const updateReady = signal<(() => void) | null>(null);
/** The browser's own offer to install the game, where it makes one (Chrome on Android). */
export const installOffer = signal<{ prompt: () => Promise<void> } | null>(null);

/** On an iPhone or iPad the game is installed from Safari's Share menu, and the browser never offers. */
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

function SoundSwitch() {
  const [on, setOn] = useState(sfx.on);
  return (
    <button class={`chip wide ${on ? 'on' : ''}`} aria-pressed={on} aria-label={on ? 'Sound on: tap to turn it off' : 'Sound off: tap to turn it on'}
      onClick={() => { sfx.set(!on); setOn(!on); }}>
      Sound: {on ? 'on' : 'off'}
    </button>
  );
}

const LEVELS = ['Easy', 'Normal'];
const PEOPLE_KEY = 'foothold.realm.people';
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** The people you last chose to play, kept between visits. */
function lastPeople(): Faction {
  try {
    const k = localStorage.getItem(PEOPLE_KEY) as Faction | null;
    if (k && PLAYABLE.includes(k)) return k;
  } catch { /* private browsing: no memory, and no harm */ }
  return PLAYABLE[0]!;
}

/** A choice kept between visits. */
function kept(key: string, among: readonly string[], or: string): string {
  try {
    const k = localStorage.getItem(key);
    if (k !== null && among.includes(k)) return k;
  } catch { /* as above */ }
  return or;
}
function keep(key: string, v: string): void {
  try { localStorage.setItem(key, v); } catch { /* as above */ }
}
const COUNTRY_KEY = 'foothold.realm.country', LEVEL_KEY = 'foothold.realm.level';
/** The countries a realm can be begun in: Greywater Vale, drawn by hand, and the sizes made new from a seed. */
const LANDS: readonly { key: string; name: string; says: string }[] = [
  { key: '', name: 'Greywater Vale', says: 'Small: two towns and a river between them. A game of some thirty days' },
  ...COUNTRIES.map((c) => ({ key: c.key, name: c.name, says: c.says })),
];
const LEVEL_SAYS = ['Builds more slowly, and picks only fights it is sure of', 'Builds every morning, takes a fair fight, and looks to its own town'];

function Menu({ onNew, onLook, onPractice, saved, onResume, note }: {
  onPractice: () => void;
  onNew: (level: number, mine: Faction, land: string) => void; onLook: (land: string) => void; saved: SavedRealm | null; onResume: () => void; note: string;
}) {
  const [help, setHelp] = useState(false);
  const [setup, setSetup] = useState(false);
  const [mine, setMine] = useState<Faction>(lastPeople);
  const [land, setLand] = useState<string>(() => kept(COUNTRY_KEY, LANDS.map((l) => l.key), 'L'));
  const [level, setLevel] = useState<number>(() => Number(kept(LEVEL_KEY, ['0', '1'], '1')));
  const choose = (f: Faction) => {
    setMine(f);
    keep(PEOPLE_KEY, f);
  };
  const update = updateReady.value;
  dress();
  const country = LANDS.find((l) => l.key === land) ?? LANDS[0]!;
  return (
    <div class={`menu realm-menu ${setup || help ? 'busy' : ''}`}>
      <TitleArt />
      <div class={`card ${setup ? 'setup' : help ? 'help' : ''}`} key={setup ? 'setup' : help ? 'help' : 'title'}>
        <h1>FOOTHOLD</h1>
        {!setup && !help && <p class="tag">A town at the edge of a realm, and a rival somewhere across it. Decide in the morning, with no clock running; then watch the day play out.</p>}
        {setup ? (
          <>
            <div class="levels peoples" role="group" aria-label="Your people">
              {PLAYABLE.map((f) => (
                <button key={f} class={`chip folk ${mine === f ? 'on' : ''}`} aria-pressed={mine === f} aria-label={`Play ${people(f).name}`} onClick={() => choose(f)}><img src={portrait(people(f).hero, 0, 0)} alt="" />{cap(people(f).name)}</button>
              ))}
            </div>
            <div class="s-folk" key={mine}>
              <img class="s-town" src={placeIcon(townLook(mine), 0, 4, 0)} alt="" />
              <p>{people(mine).says}.</p>
              <span class="s-line">{people(mine).creatures.map((c) => <img key={c.kind} src={creatureIcon(c.kind, 0)} alt="" />)}</span>
            </div>
            <div class="levels peoples" role="group" aria-label="The country">
              {LANDS.map((l) => (
                <button key={l.key} class={`chip ${land === l.key ? 'on' : ''}`} aria-pressed={land === l.key} aria-label={`Country: ${l.name}`} onClick={() => { setLand(l.key); keep(COUNTRY_KEY, l.key); }}><img class="s-ic" src={icon('map')} alt="" />{l.name}</button>
              ))}
            </div>
            <p class="lvlnote">{country.says}{land ? ' It is made new for every realm.' : '.'}</p>
            <div class="levels peoples" role="group" aria-label="Your rival">
              {LEVELS.map((name, i) => (
                <button key={name} class={`chip ${level === i ? 'on' : ''}`} aria-pressed={level === i} aria-label={`Rival: ${name}`} onClick={() => { setLevel(i); keep(LEVEL_KEY, String(i)); }}><img class="s-ic" src={icon(i ? 'swords' : 'shield')} alt="" />{name} rival</button>
              ))}
            </div>
            <p class="lvlnote">Your rival is of another people, by the same rules. {LEVEL_SAYS[level]}.</p>
            <div class="pair">
              <button class="chip wide" onClick={() => setSetup(false)}>Back</button>
              <button class="chip wide begin" aria-label="Begin the realm" onClick={() => onNew(level, mine, land)}>Begin</button>
            </div>
          </>
        ) : !help ? (
          <>
            {note && <p class="note">{note}</p>}
            {saved && (
              <button class="chip wide resume" onClick={onResume}>
                Go on with your realm: {people(saved.realm.sides[0]!.people).name} against {people(saved.realm.sides[1]!.people).name} · week {Math.floor((saved.realm.day - 1) / 7) + 1}, day {((saved.realm.day - 1) % 7) + 1} · {LEVELS[saved.level]} · {saved.land?.name ?? 'Greywater Vale'}
              </button>
            )}
            <button class="chip big wide" aria-label="A new realm" onClick={() => setSetup(true)}>A new realm</button>
            <div class="pair">
              <button class="chip wide" onClick={onPractice}>A practice battle</button>
              <button class="chip wide" onClick={() => setHelp(true)}>How to play</button>
              <button class="chip wide" onClick={() => onLook(land)}>Look over a map</button>
            </div>
            {update && <button class="chip wide" onClick={update}>New version ready: tap to load it</button>}
            {!installed() && installOffer.value && (
              <button class="chip wide" onClick={() => { void installOffer.value?.prompt(); installOffer.value = null; }}>Install, to play offline from your home screen</button>
            )}
            {!installed() && ios && <p class="lvlnote">To play on a flight, add Foothold to your home screen first: Share, then Add to Home Screen. It then runs with no connection.</p>}
          </>
        ) : (
          <>
            <Guide />
            <div class="pair">
              <button class="chip wide" onClick={() => setHelp(false)}>Back</button>
              <SoundSwitch />
            </div>
          </>
        )}
        <p class="build">M8 · The Deep Realm · {__BUILD__.commit} · {__BUILD__.date}</p>
      </div>
    </div>
  );
}

/** What the toy-soldier games kept on the phone before the Realm took their place: let go of, once. */
function forgetTheToyBox(): void {
  try {
    for (const key of ['foothold.match', 'foothold.sides', 'foothold.join', 'foothold.speed', 'foothold.hints', 'foothold.follow']) localStorage.removeItem(key);
  } catch { /* nothing kept, nothing to let go of */ }
}

export function App() {
  const params = new URLSearchParams(location.search);
  useEffect(() => {
    forgetTheToyBox();
    // Sound can only start from a tap; every button gives a little click.
    const tap = (e: PointerEvent) => {
      sfx.unlock();
      if ((e.target as Element | null)?.closest?.('button')) sfx.play('tap', 0.7);
    };
    document.addEventListener('pointerdown', tap, true);
    return () => document.removeEventListener('pointerdown', tap, true);
  }, []);
  // A link can open a realm directly, ?realm=1&seed=7 (the number is the rival's level plus one), or
  // ?realm=look to look over the whole map. It is the Castle against the Castle unless the link names the
  // peoples: &people=dino for yours, &rival=green for the other (knight the Castle, dino the Saurians, green the Dwarves).
  const named = (k: string): Faction => (PLAYABLE.includes(params.get(k) as Faction) ? (params.get(k) as Faction) : 'knight');
  const [realm, setRealm] = useState<{ seed: number; look: boolean; level: number; n: number; peoples?: readonly Faction[]; land?: string; saved?: SavedRealm } | null>(
    params.has('realm') ? {
      seed: Number(params.get('seed') || 7), look: params.get('realm') === 'look', level: Math.max(0, Math.min(1, Number(params.get('realm')) - 1 || 0)), n: 0,
      peoples: [named('people'), named('rival')], land: COUNTRIES.find((c) => c.key === params.get('country'))?.key,
    } : null,
  );
  const [saved, setSaved] = useState<SavedRealm | null>(() => (params.has('realm') ? null : loadRealm()));
  const [note, setNote] = useState('');
  // (?battle=open, storm, hold or wild opens a practice battle directly, &people= and &seed= as for a realm.)
  const sort = (['open', 'storm', 'hold', 'wild'] as const).find((s) => s === params.get('battle'));
  const [practice, setPractice] = useState<{ mine: Faction; seed: number; sort?: 'open' | 'storm' | 'hold' | 'wild' } | null>(sort ? { mine: named('people'), seed: Number(params.get('seed') || 7), sort } : null);
  return (
    <>
      {practice ? <Practice {...practice} onQuit={() => setPractice(null)} /> : realm
        ? <RealmScreen key={realm.n} seed={realm.seed} look={realm.look} level={realm.level} peoples={realm.peoples} land={realm.land} saved={realm.saved} onQuit={() => { setSaved(loadRealm()); setRealm(null); }} />
        : <Menu saved={saved} note={note}
            onNew={(level, mine, land) => {
              const seed = (Date.now() % 100000) + 1;
              clearRealm();
              setNote('');
              setRealm({ seed, look: false, level, n: 1, peoples: [mine, rivalOf(mine, seed)], land: land || undefined });
            }}
            onPractice={() => setPractice({ mine: lastPeople(), seed: (Date.now() % 9973) + 1 })}
            onLook={(land) => setRealm({ seed: land ? (Date.now() % 100000) + 1 : 7, look: true, level: 1, n: 1, land: land || undefined })}
            onResume={() => {
              if (saved && wake(saved)) setRealm({ seed: saved.realm.seed, look: false, level: saved.level, n: 1, saved });
              else { clearRealm(); setSaved(null); setNote("That realm was kept by an older version of the game, and this one can't pick it up."); }
            }} />}
      <div class="rotate"><div><b>Turn your phone sideways</b><br />Foothold plays in landscape.</div></div>
    </>
  );
}
