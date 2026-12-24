// Screens: the menu, and the Realm.
import { useEffect, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { sfx } from './sound';
import type { Faction } from '../sim/types';
import { PLAYABLE, people, rivalOf } from '../realm/data';
import { COUNTRIES } from '../realm/gen';
import { portrait } from './realm/bits';
import { RealmScreen } from './realm/Realm';
import { dress } from './realm/icons';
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

function Menu({ onNew, onLook, saved, onResume, note }: {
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
            <p class="lvlnote">{people(mine).says}.</p>
            <div class="levels peoples" role="group" aria-label="The country">
              {LANDS.map((l) => (
                <button key={l.key} class={`chip ${land === l.key ? 'on' : ''}`} aria-pressed={land === l.key} aria-label={`Country: ${l.name}`} onClick={() => { setLand(l.key); keep(COUNTRY_KEY, l.key); }}>{l.name}</button>
              ))}
            </div>
            <p class="lvlnote">{country.says}{land ? ' It is made new for every realm.' : '.'}</p>
            <div class="levels peoples" role="group" aria-label="Your rival">
              {LEVELS.map((name, i) => (
                <button key={name} class={`chip ${level === i ? 'on' : ''}`} aria-pressed={level === i} aria-label={`Rival: ${name}`} onClick={() => { setLevel(i); keep(LEVEL_KEY, String(i)); }}>{name} rival</button>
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
            <ul class="how">
              <li><b>The morning.</b> No clock runs. Tap a hero, then a place: its road is drawn, with a number where each night falls. Town opens your town. The scroll beside your heroes' faces opens the orders of the one you picked. When you have decided, Begin the day.</li>
              <li><b>Roads.</b> While a road leaves some of the day unused, tap another place and the hero goes on there the same day: a road may have six stops. The bar under a hero's face shows how much of today's march is spoken for. A road is twice as fast as a meadow: ten tiles of open ground in a day, or twenty of road. You can name a place in the fog: your scouts know the lie of the land, so the hero takes the road that is really there, and it starts no fight it was not sent to.</li>
              <li><b>The day.</b> Both rulers' orders play out at the same moment, and nobody can touch them. A hero keeps to its road on the days after until it arrives. Dusk tells you what happened.</li>
              <li><b>Going after a rival.</b> Tap a rival hero you can see and yours goes after it: its road ends wherever that hero stands, all through the day and on the mornings after, for as long as it is in sight. Out of sight, yours makes for where it was last seen. One that goes to ground behind its own walls is not followed in: your hero draws up beside the town.</li>
              <li><b>Fights.</b> Send a hero at wild things, a town or another hero and the card says how the fight would go if it were fought now, and what you would lose. The battle then fights itself: watch it, hurry it, or skip to the end. An easy win over wild things goes past without stopping the day: the menu can show you every battle, or none. Losses don't come back. When an army is too big for the field, each figure on it stands for several soldiers, and the number beside it says how many are still on their feet.</li>
              <li><b>Gold, timber, iron and crystal.</b> Your town pays gold every morning, and a mine pays whoever's flag flies on it. A town's first buildings are made of timber, from a sawmill; arms and engines want iron, from an iron mine; the best buildings and creatures want crystal, from a crystal mine or a cleared bridge. You begin with a little timber and iron, and a sawmill stands near your town with nobody over it. A Market in a town of yours trades any of the four for another, at twice its worth.</li>
              <li><b>The town.</b> One building a morning. A dwelling brings its creatures at once and more every week (seven days): recruit them into a hero standing in town, or leave them as a garrison. Walls put arrow towers beside whoever defends, two a level. The Smithy makes every soldier hit harder and take less.</li>
              <li><b>The town's tree.</b> A town's places are drawn as a tree: each stands after what it needs. Tap one to see what it is, what its next level costs and what stands in its way; the bar under the tree builds it. The hall wants its tavern, then its market, then the third level of walls, and its fourth level may stand in only one of your towns. A storehouse brings timber and iron. Three times a town takes one of two and can never have the other: some of your fallen getting up after a fight near home, or heroes hired at level 3; more of its first three creatures every week, or a fifth more gold from its hall; riders, or bows, that cost less there and hit harder everywhere. The third level of walls keeps a watch of its own, which comes into the garrison as a week begins. A town you take may have been built the other way.</li>
              <li><b>Heroes.</b> A hero goes on levelling for as long as it fights: every level is another skill. Each is known for one thing: under a Knight, blades hit harder; under a Ranger, Archers shoot further, and she sees further through the fog; after a fight a Healer wins, some of the fallen get up again. Tap a hero's face to see it. A hero learns from every fight it wins and picks one of two skills at each level. A beaten hero is back in your town two days later with nobody under its banner. The Tavern hires a second and a third. Your heroes may stand in one town or on one tile, and walk past each other; tell one to travel with another and they march as one, as far as the slower can, and fight side by side, each leading its own army.</li>
              <li><b>Treasure.</b> An old grave holds an artifact, and its card says which before you fight for it: a trinket, a treasure or a relic. A hero carries four, and each does one thing while it is carried. Tap a hero's face to see what it carries; heroes standing together can hand things to each other, and in your own town a hero can leave something for another to take up. A fifth thing stays in its grave until a hand is free. A beaten hero keeps what it carries.</li>
              <li><b>Magic.</b> A Mages' Tower in your town teaches spells to heroes standing in it, and shrines on the map teach others to any hero who comes by. A hero knows four. Spells of the road are cast in the morning from the hero's sheet: a Tailwind to march further, a Hawk's Eye to see further, and, from a tower's second level, The Way Home, which sets a hero down in a town of yours at once, with any hero that travels with it (a hero that knows it has it among its orders too, over its card: two taps). A blue mark on a hero's face says there is a spell to be learnt where it stands. A spell of battle is made ready, and the hero casts it itself in every fight: a boon for its army (Fury, Stoneskin, Mending), or one that strikes the enemy, a Fireball where they stand thickest or a Thunderbolt on their dearest soldier. A fight's card counts it. Spells cost mana, which comes back a little every night, all of it in a town with a tower, and at a well.</li>
              <li><b>The map.</b> Parchment covers what nobody has seen. Take the rival's town to win. Lose your last town and you have lost. Greywater Vale is small: three bridges cross the river between the two towns, and wild things hold each.</li>
              <li><b>Countries.</b> A large or a huge country is made new for every realm: regions walled off from one another by mountains and rivers, with a few ways between them and wild things on every one. Your home is yours for the walking; the marches about it are held more strongly, the deeps beyond more strongly still, and the heart of the country, where the best of everything lies, most of all. Wild things grow every week, wherever they are. The map button, by the menu, shows the whole country as far as you have seen it: tap it there to go there.</li>
              <li><b>Peoples.</b> You choose yours before a realm begins, and your rival is of another. Each has its own town, its own six creatures and its own three heroes; the rules are the same for all. A town recruits its builders' creatures whoever holds it.</li>
              <li><b>Who beats whom: the Castle.</b> Swordsmen hold a line. Archers shoot over them, and at flyers. Pikemen break Knights and Ogres. Knights trample foot soldiers. Catapults flatten crowds from far off. A Dragon flies over everything but arrows.</li>
              <li><b>Who beats whom: the Saurians.</b> Raptors are cheap and run at whatever shoots; a line of Swordsmen cuts them down. Spitters are their only bows, and reach flyers. Hornbacks shrug off arrows, break Knights and stand up to Swordsmen, and fall to pikes. Skywings fly over a line: only arrows, spit and fire reach them. Thunderers trample crowds, Swordsmen among them. A Tyrant tears through Knights, and pikes are its end.</li>
              <li><b>Who beats whom: the Dwarves.</b> Axemen hold a line against bows and pikes, and Swordsmen cut through them. Handgunners shoot over them, and bring down flyers. Longrifles outrange any bow and their shot goes through armour (Knights, Hornbacks, a Tyrant, a Colossus); anything on foot in numbers overruns them. Steam Wagons burst shells among Swordsmen, Archers, Knights and Raptors, and fall to pikes and Hornbacks. Mortars shell bows and guns from further than those can answer, and are helpless once anything reaches them. An Iron Colossus breaks most things that walk; pikes, Longrifles and anything that flies are its end.</li>
              <li><b>Lairs and bands.</b> Beyond your home, most countries have a lair. While it stands, a band comes out of it every week or two and sits at the crossroads, where you can see it. When a mine in that country flies a flag and nobody watches it, the band marks it, you are told, and three days later the flag is down and the band holds the mine. Three answers: break the band at the crossroads, stand a hero by the mine, or clear out the lair, which ends its bands for good and pays well.</li>
              <li><b>Towns that are nobody's.</b> In the deeps stand towns of the three peoples with garrisons of their own, which grow by the week as wild things do. Take one and it is yours: to build, to draw income from, and to recruit its builders' creatures in, whatever your own people. That is how a Castle ruler comes to lead Hornbacks. Its name in the heading of a town's sheet takes you from one town of yours to the next. You have lost only when your last town has.</li>
              <li><b>Dwellings.</b> In the marches stand dwellings whose creatures serve whoever pays: the Dwarves' Boar Riders, Bolt Throwers (which shoot at nothing but what flies) and Gyrocopters, and Wolves, Ogres and Harpies. Wild things hold each at first. After that a hero standing there in the morning hires what waits, from its own sheet: a few come every week, and no more wait than two weeks' worth. A dwelling is nobody's and stays so.</li>
              <li><b>Who beats whom: wild things.</b> Goblins, Wolves and Brigands are everywhere, and at home Giant Spiders with them: Spiders come in numbers at bows and pikes, and a line of blades cuts them down. In the marches, Trolls throw rocks from far off and fall to pikes; Harpies fly, and only what shoots can touch them; Wraiths keep old graves and go through armour, so keep your Knights from them. In the deeps, Giants are Ogres and more; Wyverns fly; Stone Golems hold passes, shrug off blades and arrows, and fall to pikes and to whatever flies. At the heart an old Dragon sleeps on each hoard, and a Lich with its dead burns bows from further than they shoot. The great ones grow slowly: one Dragon is not two a week later.</li>
              <li><b>Map.</b> Drag to pan, pinch to zoom. Tap a hero's face to go to it, and again for its own sheet. A realm is kept every morning: leave whenever you like.</li>
            </ul>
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
  return (
    <>
      {realm
        ? <RealmScreen key={realm.n} seed={realm.seed} look={realm.look} level={realm.level} peoples={realm.peoples} land={realm.land} saved={realm.saved} onQuit={() => { setSaved(loadRealm()); setRealm(null); }} />
        : <Menu saved={saved} note={note}
            onNew={(level, mine, land) => {
              const seed = (Date.now() % 100000) + 1;
              clearRealm();
              setNote('');
              setRealm({ seed, look: false, level, n: 1, peoples: [mine, rivalOf(mine, seed)], land: land || undefined });
            }}
            onLook={(land) => setRealm({ seed: land ? (Date.now() % 100000) + 1 : 7, look: true, level: 1, n: 1, land: land || undefined })}
            onResume={() => {
              if (saved && wake(saved)) setRealm({ seed: saved.realm.seed, look: false, level: saved.level, n: 1, saved });
              else { clearRealm(); setSaved(null); setNote("That realm was kept by an older version of the game, and this one can't pick it up."); }
            }} />}
      <div class="rotate"><div><b>Turn your phone sideways</b><br />Foothold plays in landscape.</div></div>
    </>
  );
}
