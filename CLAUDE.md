# Foothold: notes for Claude

Foothold is Kyle's phone strategy game. Since M7 (Dec 13, 2026) the game is **the Realm**: you rule a town at the
edge of a painted fantasy realm; each morning you decide, with no clock running, and the day then plays out by
itself. Kyle asked for it in these words: "I'm finding the micro and fast paced nature of the game right now just
isn't very fun to drive. I'd like to move more into strategy and decision making, with lots of fantasy and
immersion." He chose plan-then-watch days, battles that play out by themselves, a full fantasy look, and all of
a world to explore, heroes with character, magic and treasure, and a story to follow; and that it **replaces
Classic**, that the peoples are the old three sides re-cast, and that a town grows from a list.

The toy-soldier games it grew out of, Classic and Frenzy, are still in the build, in "the toy box" on the menu
(`?toys` opens their menu; every old test starts there). They stay until Kyle passes the Realm's second gate;
after that they come out. Everything below "Rules of the codebase" that is not under "The Realm" is theirs, and
still true of them. Their rules engine (`src/sim`) is also the Realm's battlefield, so its rules bind the Realm too.

Kyle is the visionary; Claude builds. The design doc is the source of truth:
https://claude.ai/artifact/MSPJQ9Ur2J2PK3sCuKWHcF. Its tab "The Realm (M7)" is the Realm's design, with
where the build stands at its end; the first tab is the toy-box games' design. Read it (docs tools) before
changing gameplay, keep it true to the build in the same step, and log calls Claude makes on its own in its
Decision log.

Stop and ask Kyle only when a pillar conflicts with what can be built, a change would alter the core loop or
anything Kyle owns (vision, pillars, theme and look, name, scope), or a taste call has no defensible default.
Each milestone ends at a gate only Kyle can pass: a build on his phone, a short note, a balance report, and at
most three taste questions. The Realm has five gates (the look; the first week; heroes, magic and treasure; three
peoples and an opponent worth beating; the story). Kyle said "start building as far as you can": gates may
stack up waiting for him.

## The Realm (M7)

- `src/realm` is the slow game's rules, pure and deterministic like `src/sim`: whole numbers only, no DOM, no
  `Date`, no `Math.random`, no `Math.sin` (the map is drawn with whole-number strokes; `speck` is its noise). A
  game is a seed and the orders of each morning. `types.ts` (the realm, orders, the day's events), `data.ts`
  (every number: `REALM`, a people's creatures and buildings, `GUARDS`, heroes' names), `map.ts`, `path.ts`,
  `state.ts`, `day.ts` (`order`, `runDay`, `forecast`), `fight.ts`.
- **A morning** is orders, applied at once and each checked (`order` returns why not): `go`, `then`, `undo`,
  `halt`, `with`, `stance`, `build`, `recruit`, `shift`, `hire`, `skill`, `chest`. An order touches only its own
  side, so the two sides' mornings can't interfere. **A day** is `runDay`: 120 ticks in which every hero with
  somewhere to go steps when its movement allows (a step is due when `(spent + cost) * 120 <= mpMax * tick`),
  all judged by where everyone stood when the tick began; then heroes of different sides that stand next to
  each other fight (unless one is inside its own town); then arrivals at places; then, if anything moved,
  everyone plans its road again (`plan`); then dusk (income, a new week every seventh day, heroes home, who is
  out). It returns the day's events in order: the screen plays them back.
- **Roads** (Kyle, Dec 13: "I'd like to be able to use all of my heroes movement every turn. Right now
  exploring fog of war around corners takes multiple days"). A road is a goal (`gx`, `gy`) and up to five more
  stops (`then`, `STOPS`): a hero that reaches a stop with movement left goes on to the next the same day.
  `go` may name ground nobody has seen; only a place known to be out of reach is refused. A hero sent into
  the fog (`Hero.fog`, and `fog` on each stop) starts no fight it was not sent to: if a fight turns out to wait
  where it was sent, it draws up beside the place (`plan`), and the fight is its ruler's to order. A stop that
  turns out to be beyond reach becomes the nearest ground that is not (`nearestTo`).
- **Heroes together** (Kyle asked whether two could be in town at once and whether heroes could be grouped;
  and reported that two sent past each other stuck). Heroes of one side may stand on one tile, in town or
  out, and walk through each other: only where a hero of the *other* side stood does nobody step. `with` has
  a hero travel with another (`leaderOf`; a leader follows nobody): it makes for it, and once they stand
  together they are a company (`band`) that steps as one, as far that day as its slowest can (`dayCap`), and
  whoever is catching up steps first in a tick (or one step behind would be one step behind for ever).
  Everyone of a side on a tile fights together, each hero leading its own army: a `FightSeat` has `parts`
  (one for each hero, one for soldiers nobody leads), `FightReport.parts` says who is left of each, the
  winners share what they learn, each hero's First aid is for its own, and the first hero's stance decides
  whether they fall back. Heroes that reach a place on the same tick from the same tile take it on together.
  `recruit` and `shift` take the `hero` they mean when several are in town; a hero is hired whoever is home.
- **Ground that both sides reach for on the same tick is given to neither** (`claim`, `clash` in `runDay`):
  the two fight each other for it from where they stand, a place and its guards included, and whoever is left
  goes on. Found in the lab: with arrivals taken in the order the rules happened to look, two rivals reaching
  the Great Bridge together meant the first fought the wild things alone and was then met, tired, by the
  second, and the second side won 12 games of 12. A hero inside its own town claims nothing against one
  outside.
- **The map** is drawn twice over: every stroke is also made turned half a circle about the middle tile
  (`Draft.set`), so the two sides have the same country. Maps have odd sides, so there is a middle tile; a place
  on it is its own twin. `biome` (meadow, snow, heath) is looks only and is not mirrored. Roads are laid a tile
  at a time, never corner to corner. A place that still stands is never walked through, only arrived at: a den
  on a bridge closes the bridge. The tests check the map is its own half-turn, every place can be reached from
  its own town, and the halves are joined only by the three held bridges.
- **Paths** (`flood`) are found as the side knows the country, cheapest first, with ties settled in an order
  turned for side 1, so the far side's road is the near side's turned. Ground nobody has seen counts as
  passable, a little slower than a meadow (`REALM.fogStep`), with nothing standing on it, so known country is
  preferred where it is no worse; `sure` keeps the flood to what has been seen (the rival reckons that way).
  No step cuts a corner past water or mountain. `from(g, x, y)` is the realm as a road sees it from a stop
  that is a place: ground like any other, since the hero will be standing on it.
- **Fights are fought on the rules engine**: `src/sim/battle.ts` stages two armies on a small open field
  (`mode: 'battle'`), every soldier a unit, and `step` plays it. `seek` in `step.ts` sends whoever has nothing
  to do at the middle of what is left of the other army; a side with towers waits by them until pressed.
  A battle has no dice: the same setup is the same fight, so `forecast` (what the card shows before you
  commit) is the fight itself, fought ahead of time, and the screen's battle is the fight staged again and
  stepped to `FightReport.ticks`. Seat 0 stands on the left: side 0 always takes it, side 1 the other, and
  wild things whichever is free. A hero on the battlefield is a Classic hero (`lead`): its level and its
  Offence, Defence and Vitality count there; the rest of its skills are for the road (`SKILL_SAYS`). A side
  of a battle is `parts` (`BattlePart`): each led company is an army of its own (groups 0 to 2, so a hero's
  aura is for its own soldiers) and everyone without a hero is group 3 (`groupsOf`); `survivors(g, p, group)`
  reads a company back.
  The 27 checksums of `lab/hashes.ts` did not change when battle mode and the wild things went in, and must
  not: Classic and Frenzy play as they did.
- Wild things (`K.Goblin`, `K.Wolf`, `K.Brigand`, `K.Ogre`) are units nobody trains; `cost` is their worth in a
  fight. Guards grow 12% a week.
- **The rival** (`src/ai/realm.ts`, `realmBot`) gives its orders through `order`, as the player does, and reads
  the realm only through what its side has seen (`known`, `inSight`; it does assume the other town is where
  its own would be with the map turned round, as a player would). It scores errands by worth over days, runs
  `forecast` before any fight, keeps a home guard after the first week, and marches on the other town once the
  early pickings are in or it has beaten the hero that guards it. `whim` is its own taste: two rivals with
  different whims are not mirror images. Levels are Easy and Normal (`BOT_LEVELS`). Two things learnt in the lab:
  an opponent that walks home whenever "enough waits there" walks home for its own home guard for ever
  (`waiting` leaves the guard out); and two mirror-image opponents cross by different bridges and trade towns
  for ever, so the league is only meaningful between different levels or whims (since ground reached for by
  both is given to neither, two Easy rivals shadow each other and five games of twelve never end: Easy's
  taste is too faint to break the mirror). The rival gives one stop a hero and leads one hero: it does not
  yet use stops or companies. A first try (walk on, after any errand without a fight, to the next best thing)
  lost 11 games of 12 to Easy, because a hero that walks on from its own town the day it gets home is never
  there in the morning for the recruits; a narrower one (only what else it could also reach that day) never
  came up. It waits for gate 4's sharper rival.
- **In the app** (`src/app/realm`): `game.ts` (`RealmGame`: selection, camera, and the playback of a day the
  rules have already played), `draw.ts` (the map), `paint.ts` (the ground, painted once), `art.ts` (every
  picture), `battleview.ts` (a battle, watched), `Realm.tsx` (the panels), `save.ts`, `realm.css`. To keep it so:
  - while a day plays back the realm is already at the next morning, so the screen draws from its own picture of
    it (`shown`, `owners`, `gone`, `guards`, `was`, and its own `seen`/`vis`), changed an event at a time
    (`happen`); in the morning that picture is the realm (`syncPlaces` on every `bump`);
  - every panel that shows the realm is handed `rev`: with `@preact/signals`, a component that keeps any state
    of its own is drawn again only when what it is handed changes, not when its parent is. (The first build had
    a town sheet that never updated, and only in the production build: the tests found it.) And a bare
    `void m.rev.value;` may be dropped by the bundler: use the value;
  - pictures are painted standing on (0, 0), up as minus y, facing right, in flat colours with no shadow of
    their own (the toy box inks round everything, shadows included); the screen casts each one's shadow by the
    hour (`stand`) and flips it to face left. Team colours are `BANNERS` (you blue, the rival red, grey for
    nobody), never a colour by people;
  - the ground is a soft wash and everything on it is an inked sprite, sorted north to south with heroes and
    places (`props` are sorted once; a frame finds the first on screen by halving);
  - fog is painted small, only when it changes (`fogRev`), and stretched over the map in one stroke: composing
    it at full size every frame cost more than the rest of the frame together;
  - a realm is kept every morning and whenever the app is left in one (`save.ts`, whole, since it is plain
    numbers), never in the middle of a day;
  - the card at the bottom says what a road stops at: `SiteCard` for a place, `FoeCard` for a rival hero in the
    open, each with `FightLines` (who is there, if the side can see, and how the fight would go today, for the
    company if the hero has one). `RealmGame.path()` is the picked hero's whole road (`PathView`: `stops`,
    each with its own forecast, `nights`, and `spare`, what is left of today when the road has been walked);
  - a tap names a road (`go`), and while that road was named this morning (`fresh`) and either leaves some of
    the day unused or already has more stops than one, the next tap goes on from its end (`then`). Any other
    road is an old order, and a tap puts a new one in its place. The chips over the hero cards (`.r-chips`,
    two across, each 44 px) are the picked hero's standing orders: its stance, who it travels with
    (`nextCompany`), Undo last stop or Call off the road, and "…and back here". The bar on a hero's card
    shows in gold how much of today's march its road will use;
  - heroes that stand together are drawn side by side (`RealmGame.beside`, which the tap uses too), and the
    town sheet lists every hero of yours in town: recruits go to the one chosen, the picked hero to begin with;
  - `shown` has an entry for every hero from the moment it is hired (`bump`): a hero hired with another in
    town used not to be drawn until the day began;
  - the first mornings of a first realm carry one line of advice (`tip` in `Hud`, until `foothold.realm.known`
    is set after the first week); dusk adds a warning when a rival hero is in sight within 22 tiles of a town
    of yours; a seen rival hero's reach for the day is washed red on the ground (`RealmGame.reach`);
  - `window.__realm` is the game and `window.__realmBot` the rival's mind, for the tests and for playing a long
    way into a game from a script (give your own side its orders with it, then `endMorning`).
- Player-facing words: the Realm; morning, day, dusk, week; gold and crystal; town, Town Hall, Barracks,
  Archery Range, Pike Yard, Stable, Workshop, Dragon's Lair, Walls, Tavern, Smithy; Swordsmen, Archers, Pikemen,
  Knights, Catapults, Dragons; wild things (Goblins, Wolves, Brigands, Ogres); mines, chests (a chest, a
  strongbox, a hoard), a lookout, a bridge that is held; a hero, its army, its skills (the same eight names as
  ever); the rival; the garrison. Places on Greywater Vale: Aldermere and Thornwall, the Greywater, the Upper,
  Lower and Great Bridges. "Classic" and "Frenzy" are said only in the toy box.
- Tools: `npx tsx lab/realm.ts 8 1 0` plays the rival against itself (levels as given; `--trace` prints a
  game day by day, `--first=N` starts at another seed); `lab/_battle.ts` fights set battles; `lab/_realmmap.ts`
  prints the map as letters. Links: `?realm=1&seed=7` (the number is the rival's level plus one), `?realm=look`.
- Not built yet (the later gates): spells, artifacts, shrines and dwellings on the map, hero classes and
  portraits, neutral towns, the other two peoples, Hard and Brutal rivals, a second hero for the rival and a
  rival that plans roads with stops, the story, music. Known rough edges are listed at the end of the design doc's Realm tab.

## Rules of the codebase

- `src/sim` is pure and deterministic: no DOM, no `Date`, no `Math.random`, no floating-point results kept in
  state. Positions are whole sub-units (`TILE` = 256 per tile); distances use `isqrt`. Nothing in the sim may
  call `Math.sin`, `cos`, `atan2` or anything else that can differ between devices. The same seed and commands
  must give the same `hash` everywhere; `src/sim/sim.test.ts` checks it, and a replay from `Game.log`.
- The sim and the opponent are fair to both sides, exactly: a match in which both sides run the same opponent
  with the same dice is a mirror image of itself on every tick, and any match replayed with the two opponents'
  seats swapped is the same match turned half a circle (`fair to both sides` in the tests; `npx tsx lab/fair.ts`
  runs a mirror for each of the six plans of each faction and eighteen seat swaps across all three pairings, and
  names the first tick and unit that differ). To keep it so:
  - while units are being moved, a unit reads another entity's `px`/`py` (where it stood when the tick's moves
    began), never its `x`/`y`; pushes are summed into `qx`/`qy` and applied afterwards;
  - anything laid out by offsets (formation slots, the way stacked units part) is turned half a circle for player 1;
  - a point exactly on the line between tiles belongs to no fixed side: `blockedAt` and `onLayer` ask every tile
    it touches, `tileToward` picks by where the walker is heading; never `Math.floor(x / TILE)` for a decision;
  - averages and scaled points are rounded away from the middle of the map (`centroid`, `rx`/`ry` in the bot),
    never with `Math.round`;
  - ties are settled by position (nearer the walker, then nearer the middle of the map), never by the order a
    loop happens to scan in, and never by comparing the ids of units on different sides (the one id tie-break,
    between two equally good targets in `acquire`, compares two units of the same side);
  - within a tick, commands run by kind (`PHASE` in `step.ts`), not by who sent first, and two sides claiming
    the same ground on the same tick are both refused.
- Frenzy is fair to every corner in the same exact way, with four seats and quarter turns: four copies of one
  opponent with the same dice stay the same match seen from every corner on every tick, and any round
  replayed with the seats moved round is the same round turned (`fair to every corner` in
  `src/sim/frenzy.test.ts`; `npx tsx lab/fairfrenzy.ts` runs every faction and bent, and eight seat turns,
  and names the first tick and unit that differ). On top of the rules above:
  - `g.turns` is each seat's turn (`[0, 2]` in Classic, `[0, 1, 2, 3]` in Frenzy) and `turned(g, owner, x, y)`
    turns an offset for a side; use it wherever Classic negates for player 1;
  - the pathfinder's last ties are settled in a seat-turned order (`TURNED` in `nav.ts`, the `turn` argument
    of `next` and `nearestOpenTo`), and only when a turn is passed, so Classic paths are what they were;
  - when several sides hurt one thing on the same tick, the kill goes to the side that did the most harm
    (`land()` in `step.ts`), never to whoever was looked at first; ties between sides go by seat offset
    from the victim, never by id;
  - abilities ordered on the same tick are all checked before any takes effect (`castOk`), and those that
    land later wait in `g.casts` and are resolved together: leaps, then packs, then blasts;
  - everything that falls on a tick is paid for and learnt from before any side is put out (`frenzyDeaths`).
  Classic must not change when Frenzy does: `npx tsx lab/hashes.ts` prints twelve checksums to compare before
  and after any change to `src/sim`. (They last changed on purpose with M6's first build: every Classic
  match starts with a hero. Frenzy's did not.)
- Every change to a match is a `Command` (`src/sim/types.ts`), scheduled for the next tick. The player and the
  opponent use the same commands; the sim validates every field, because a command may one day come from
  another phone.
- The opponent (`src/ai/bot.ts`) never touches `Game`. It gets a `View` from `makeView` and returns commands.
  The fog-of-war test proves a View holds only what that side can see.
- Balance numbers live in `src/sim/data.ts`, not in code paths or the design doc. The doc sets targets.
  `npx tsx lab/matrix.ts` prints every unit against every other at equal cost; the tests pin the pairings
  the design doc's unit table promises.
- Batteries are `gas` in code. A Refinery stands on a battery pack (`K.Cell`) and nowhere else; the pack
  outlives it. High ground is `map.high`: it sees down, outranges low ground and is not seen from below;
  flyers see and are seen regardless (`vis` and `visAir`).
- The app never decides a rule; it asks `src/sim` (`canPlace`, `hasBuilt`, ...).
- The unit guide (`src/app/Guide.tsx`, from the pause sheet and How to play) reads every number from `def()`,
  `UNLOCK`, `WORK` and `ABILITIES`; only the words (job, beats, beaten by) are written there, and they follow
  the design doc's unit tables. A new unit needs its words in `WORDS`. In Classic it also lists the faction's
  research, every word from `techBlurb`.
- Attack or Move is one setting for the whole army, in Frenzy: `Match.mode` belongs to no group, stays
  as pressed until the other is pressed (whatever is selected, falls or comes back), and its two buttons are
  never disabled. Kyle asked for exactly this, twice: do not make it per group or reset it anywhere. Classic
  has neither since M6 (Kyle found the two switches hard to change between on a phone, Dec 11): a tap sends an
  army to march and fight (`orderTo` is always `O.Attack` there), and Fall back (`Match.fallBack`) is a Move
  order to the nearest Headquarters.
- Frenzy in the app: `Match.frenzy`, `Match.rivals` (the three `FrenzyBot`s), `hud.frenzy` for the panels
  (`collectors`, `income`, `upgrades`). The hero is steered like a group and goes on its own. Follow
  (`Match.follow`, remembered, off unless the player switches it on: Kyle's call) makes an order to the hero
  also an order to the group new units join, and while the hero is down that group still answers. A fallen
  hero stays selected. A tap on one of your own Collectors opens the Tech tab (`Match.techAsk`). An ability
  that needs a place is aimed: `Match.aim` holds its slot until the next tap on the map (`castAt`). A round
  is over for the player when it is won or when their own base falls (`Match.over`, `Match.outcome`).
- Match speed is the app's alone: `Match.speed` (one of `SPEEDS`, set from the pause sheet and remembered)
  scales how long a tick waits in `frame()`. The sim never sees it, so it cannot change a match; like pausing,
  it exists only against the computer.
- Nothing is fetched at runtime and there are no art files: everything is drawn in code. The toys are
  sprites the game paints for itself (`src/app/toys.ts`): a piece is painted once in flat colours, in tiles
  about its own middle, by a `paint...` function in `army.ts` or `dinos.ts`, and `ToyBox` finishes every one
  the same way (light from the top left, an ink outline, a shadow shape), crops it and keeps it. A frame
  stamps sprites and draws only what moves by hand (tails, feet, flags, smoke, flashes). To keep it so:
  - a piece's colours come from its side's `Team` (`TEAM` in `toys.ts`: you green, the opponent tan, and in
    Frenzy the third and fourth sides blue and red) plus the few fixed ones (`PENCIL`, `STEEL`, `IVORY`, and
    `GOLD` for whatever marks a hero); never a colour chosen by faction;
  - a part that turns or moves on its own (turret, head, the figure on its base) is its own sprite; a new
    look for a state is a new key, not a repaint of an old one;
  - animation is the renderer's alone: `Anim` per entity (walk, heading, aim, pop-in, hit flash) and
    `Match.fired` (who shot, from the sim's `shot` events). The sim never knows a frame was drawn;
  - `ToyBox.begin(z)` opens each frame. Pieces are repainted for a new zoom a few a frame (`REPAINT_MS`),
    never all at once: a pinch must not stutter;
  - units are drawn larger than life when zoomed out (`presence` in `toys.ts`, by the painting size, up to a
    fifth): the renderer draws them on a stage whose zoom is raised (`Renderer.larger`), and `ToyBox.get`
    paints a piece asked for at a bigger zoom that much bigger. So a sprite key belongs to units or to
    buildings, never both: one key asked for at two sizes is repainted every frame (the Nest's eggs are
    `d19n`, not the hatching egg's `d19`). Small pieces are drawn after big ones, so infantry stays on top;
  - each unit keeps a silhouette of its own at every zoom, markers included: in a crowd shape is all there
    is to go on. A new unit needs an outline, and a marker, unlike any other's;
  - the panel buttons show the same toys (`icons.ts`, `paintArmyPiece` and `paintDinoPiece`); only research
    has drawings of its own in `Hud.tsx`. A new unit or building needs its `reach` and its piece there too;
  - the minimap keeps enemies red, not tan: tan there is a battery pack. In Frenzy, where there are no
    battery packs, each opponent is its own colour, and the square map sits in the middle of the minimap's
    box (`Match.miniRect()` says where; taps are mapped through it).
- Press and hold (`usePress` in `Hud.tsx`) keeps a unit coming (`repeat`), and a tap on a unit that keeps coming
  stops it: it used to take a second hold, which nobody who started it by accident could guess (Kyle, Dec 12:
  spammed taps on the Worker button left Workers queueing with no way to stop). The accident itself: when a
  phone stalls, the hold's timer can fire before a quick tap's lift is heard. `usePress` now reads the lift's
  own clock (`timeStamp`), and a hold whose press was under `HOLD_REAL_MS` is undone (the hold hands back its
  undo) and counted as the tap it was. `Match.setRepeat(kind, on)` says which, never "the other", so two
  commands in one tick cannot cross. A control that unmounts mid-press clears its timer.
- Every control is at least 44 px; the e2e suite checks it on three screen sizes (the shortest is 340 px
  tall, where the three-by-three panel grids have 47 px a row, and Frenzy's right panel has six rows of 44). Panels are sized by `INSET` in
  `src/app/match.ts` and the matching CSS variables in `style.css`: change them together.
- M6 · The long game (Kyle, Dec 11: more depth, less steering, "a little more like Heroes of Might and
  Magic") reshapes Classic in four builds; the design doc's section of that name has the plan. Build 1, all in
  `src/sim/step.ts` under "Classic's heroes and armies", numbers in `RULES` and `LEADERS`:
  - groups 0 to 2 are armies and group `RULES.reserve` (3) is the Reserve. A Classic hero (`e.lead` = its
    army's number, 1 to 3; `e.lvl`, `e.xp`) leads an army: each side starts with one, and `train` with
    `FACTIONS[f].hero` hires the next (`hireHero`, `heroPrice`, three at most), which arrives from `pl.bench`
    like a fallen one coming back (`heroesReturn`, at the Headquarters nearest where it fell). `maxHp` and
    `damage` use `leaderHp` and `leaderDmg` for it, not Frenzy's `heroHp`. Its own army within
    `RULES.auraReach` hits harder and takes less by its level (`aura`); it learns from enemy soldiers and heroes
    that fall within `heroReach`, never from Workers, eggs or buildings (`fights`, `afterLosses`, all summed
    before anyone levels). A hero cannot change army (`cmdAssign` skips it);
  - a Classic hero starts modest and grows (`LEADERS`: 260 and 300 health, 7 and 8 damage; `heroHpPer` 15,
    `heroDmgPer` 10 a level), every weapon does it its plain harm (`damage` and `acquire` take 100% for a
    target with `lead`, whatever `vs` says of its class), and a fallen one comes back at the nearest
    Headquarters with no enemy soldier within `heroQuiet`, or the nearest of all (`nearestHallTo(..., true)`).
    All four answer one finding: with a hero in Frenzy's proportions (420 health, Armoured) an army of nothing
    but Lancers beat the Normal opponent 80 to 97% of the time in five minutes (61% and 3% in M5), because the
    Captain was half an early army, Lancers did a hero 170%, and a hero coming back into a lost fight every
    half minute fed the attacker's hero levels. `npx tsx lab/_trick.ts lancers 3`: 56% and 14% now. Do not make a
    hero a strong fighter at level 1 again without rerunning the one-trick leagues;
  - `acquire` aims at a Classic hero last (five tiles' handicap). Without that a melee hero soaks an army's
    fire: the lab's faction headline went from 60% to 84% for the Dino Pack on the same 108 seeds, and back;
  - the opponent sizes a Classic hero up as a fighter though it costs nothing: `power()` in `view.ts` gives it
    `RULES.heroPower + heroPowerPer * lvl` Blocks' worth (Frenzy's heroes still count for nothing there, so
    Frenzy is unchanged). Blind to heroes, an opponent would not turn back for one loose in its base, nor count
    its own: with an Alpha in Frenzy's proportions the Dino Pack won 66% of the headline's 216 before heroes
    were counted, and counting them was worth eight points on the same seeds;
  - units assigned to an army whose hero stands get `e.join` and walk to the hero wherever it goes (`fallIn`),
    taking its order when within `joinReach`. That is the player's Reinforce (`Match.reinforce`: an `assign`
    of the whole Reserve), and since Dec 12 it is also how a new unit joins: one that comes out into an army whose
    hero stands gets `e.join` in `spawnUnit`, whichever side's it is (with the hero down, or sent to the
    Reserve, it gathers at home as before). For one evening the rule held only for a side that had sent a
    `rally`, so the opponent was untouched; applied to every side it is worth about three points of the headline
    to the Green Army;
  - the Reserve is the home guard: a hurt building or Worker raises an alarm (`raiseAlarm` in `land`,
    `pl.alarms`), and an idle Reserve unit within `guardReach` goes there and walks back after (`guardDuty`,
    `e.guard`, `e.gx`/`e.gy`). Units on Hold stay. The player's new units join Army 1 unless they have chosen
    another army, or the Reserve, in Groups: Kyle asked for that default and for the choice (Dec 12: "all of my
    new units join a certain group (1 by default)"). The choice (`Match.setRally`, the +new mark on the card) is
    remembered (`foothold.join`) and sent as a `rally` on a Classic match's first tick when it is not Army 1,
    the sim's own default (group 0, which the opponent uses as its army). The Reserve now holds only what the
    player puts or sends there. `Bot` leads its ARMY with its starting hero and does not yet hire another
    or keep a Reserve;
  - in `spawnUnit` a hero is not a gathering place (members exclude it), and a group never sent anywhere has
    no destination to follow: before that fix the far side's units headed for the wrong corner;
  - a starting hero stands half a tile off its Headquarters' line: nothing may stand exactly on the line
    between two tiles (the buckets and the tile tests would favour one side);
  - All (`EVERYONE` in `match.ts`, = `RULES.groups`) is a selection, not a group: `Match.ordered()` turns it into
    every group with anyone in it, so a tap, Fall back (to the hall nearest the middle of them all) and Hold
    reach every army, the Reserve and the heroes on one tick. Kyle asked for it (Dec 12): keep it one tap away.
    Classic's five orders sit three across (`.orders.classic`), Reinforce two wide, each 44 px or more;
  - in the app: `GroupInfo.leader`, `Hud.hire` (the card of the first army without a hero hires one:
    `Match.hireHero`), `Match.groupName`, `Match.places()` and `placeNear` (a minimap tap within `SNAP`
    tiles of a base site or Watchtower goes to it). The lab's test fights use group 2, not the Reserve.
  Frenzy has none of this and its checksums are unchanged; Classic's changed on purpose (every match starts
  with a hero). Frenzy is on hold (Kyle, Dec 12): M6 is Classic's alone until he says otherwise.
- M6 build 2, the map (`camps` in `map.ts`, `g.camps`, `campsFall` and `flags` in `step.ts`, numbers in `RULES`
  and `GUARDS`): camps of tin guards over a toy chest, and Watchtowers that fly a flag.
  - A guard (`K.Sentry`, `K.Giant`: `Def.guard`, `e.camp` = its camp plus one) is a building with a weapon that
    belongs to nobody (`owner` -1). Guards keep to themselves until their camp is hurt (`Camp.wake`), then shoot
    soldiers and heroes within reach for `campAwake` ticks after the last hurt, never Workers, eggs or buildings;
    no building shoots at a guard; left alone `campMendWait` they mend. A unit takes a guard on only when its own
    order point is within `campNear` of the chest in Attack mode (it was sent there) or a guard has just hurt
    it (`e.riled`). That inertness is the point: with guards that shot whatever came near, the Dino Pack won
    83% of 24 lab matches (50% without camps) with no opponent ever going for a camp, because armies sent to
    a base near a camp were drawn into it and ranged units notice from further than melee ones. Keep every
    other place an army may be sent (base sites, Watchtowers) more than `campNear` from a chest.
  - A camp is an objective of its own: no chest stands within `RULES.campApart` (18 tiles) of a base site's
    Headquarters, either side's, and a test checks every map. Kyle, Dec 12: camps got in the way of expansions.
    Three stood too near and moved: Twin Ridges' small camp (by the third base, now out on the plain at 30, 16),
    Crossroads' small camp (by the Natural's piles, now west of the middle) and Crossroads' Watchtower camp (by
    the Rich base across the road, now on the tower's other side). The rest already stood clear and stayed.
    The same day `campLoot` went from 150, 250 and 150, and 500 and 300 to 350 and 100, 750 and 350, and 1500
    and 750: the camps were worth the fight and the chests were not.
  - Moving the camps moved the headline, and the chests did not: with the camps in their new places the Dino
    Pack took 58% of the headline's 216 (52% before), 58% again with the old chests, 61% without the opponent's
    units falling in, and 64% when the opponent left alone any camp more than 30 tiles from its halls (a Dino
    Pack's early third base is near enough; a Green Army has none). Camps help whoever takes them, so the answer
    was the Green opponent's own timing: `ERRAND.need.green` went from 600 and 1500 to 450 and 1200 for the
    first two camps, which with chests this size it can afford (56% with the first alone, 55% with both). Why
    the old places suited the Green Army was never pinned down: camps beside third bases were not drawing
    anyone into fights (`harm` on camps never taken is small either way). Where a camp stands swings a map by
    more than anything else tried: Three Roads' small camp moved to the middle road took the Dino Pack from 53%
    to 61% there, and it went back. As shipped: Twin Ridges 55% (56% on the second seeds), Three Roads 57%,
    Crossroads 49%. Do not move a camp, or change `ERRAND`, without the headline before and after, on every map.
  - Every weapon does a guard its plain harm, like a hero (`acquire`, `damage`), and guards reach past a
    Lancer: otherwise one faction's units clear camps for nothing. A woken guard looks again every second, so
    it aims at a hero last. The Giant's small blast is there for swarms that crowd it.
  - The chest (`RULES.campLoot` by tier) goes to the side that did the guards the most harm (`Camp.harm`), half
    each on a tie; heroes near learn from every guard (`afterLosses`). Camps do not come back.
  - A guard between two targets equally good can't go by side or id: it takes the one that lies first as its
    own camp is turned (`Camp.turn`, 0 or 2). A camp and its twin are made in the same order with offsets
    turned (`campsOf`, `createGame`), so ids keep their order across the map; no camp may be its own twin.
  - Classic's Watchtowers: `busy` is still who stands by alone; `lvl` is the flag (side plus one), raised after
    `flagTicks` alone (`xp` counts) and kept until the other side does the same; `site` is the camp at its
    foot (plus one), and a tower can't be flagged while a guard of it stands. A flag shows the country to its
    side (`fog.ts`) and pays `flagPay` every `flagEvery`. Frenzy's tower is untouched.
  - Camps and flags are common knowledge (`View.camps`, `View.towers`, both minimaps). `Bot` treats the
    camps and Watchtowers on its own half as errands for an army waiting at home (`ERRAND`: thresholds in
    what the army cost, higher for a Dino Pack). In the app: `chest`, `tin` and the flag in `render.ts`,
    `Hud.flags`, `places()` names camps, `loot`/`flag`/`pay` events in `Match.tick`, `MapCards` in the guide.
- M6 build 3, hero skills (Kyle, Dec 12: "Pick between 2 skills at each level"): `SKILLS` and `SKILL_PICKS` in
  `data.ts`, `e.skills` (how many times each has been picked; kept on `Benched` through a fall), `picksWaiting`,
  and a `skill` command (`cmdSkill`: army 0 to 2, pick 0 or 1; it runs in the first phase, like an order). The
  seven picks are fixed pairs in a fixed order (Offence or Defence three times, Logistics or Leadership twice,
  First aid or Learning, Treasure hunting or Vitality), so a pick is always one tap between two things, and
  every skill is passive: no ability buttons in Classic (the rule above stands). Where each acts: `aura`
  (Offence, Defence, and Leadership through `auraReach`), `pl.march` set in `muster` and read by `speedOf`
  (Logistics: the hero's own army, the hero included), `mend` (First aid), `learnLeader` (Learning),
  `campsFall` (Treasure hunting) and `leaderHp` (Vitality). The checksum takes skills in only once a hero has
  one. `Bot` picks at once, by its plan: the first of each pair, the second for Fast expand and Fortress. In
  the app: `LeaderInfo.picks`, `offer` and `skills`, the `.bar.skill` offer (put off with `Match.skillLater`,
  back with a tap on the army's card), the star on the card, the organiser's line and the guide's.
- Units are commanded as groups (0 to 3). Classic has no single-unit selection and no activated abilities;
  do not add them without Kyle. Frenzy's hero is the one exception, and Kyle's call: it is the only member
  of group `FRENZY.heroGroup` (nothing can join it), and its abilities are `cast` commands.
- There are three factions: the Green Army, the Dino Pack and, since M6 build 4, the Castle Knights (`'knight'`,
  Classic only: `FACTIONS.knight.frenzy` is empty and `FRENZY_FACTIONS` leaves it out, because Frenzy is on
  hold). `FACTIONS` in `data.ts` names each one's hall, worker, refinery, turret, research building, tier and
  lists; code asks `isHall`, `isWorker`, `isRefinery`, `isArms` (Weapons and Armour by any faction's names),
  `isTier` and `FACTIONS[f]`, never a faction's own kinds. Team colour is the side (you green, the opponent
  tan), not the faction.
- The Castle Knights' rules are the Green Army's (Peasants build as Workers do, units train at buildings) with
  one of their own, and it is data: a Castle is a hall with a weapon (`def(K.Castle).range`), so every base
  shoots for itself, nearly as hard as a Bastion (12 a shot to its 14, the same reach). The opponent counts those arrows for little (`power()` in
  `view.ts` prices a hall that shoots at 60, not at its cost). Their pieces: Peasant; Swordsman (melee, sturdy, `charge`, and a small `splash`: its blade catches whoever is
  pressed close),
  Archer (long reach, shoots up) and Pikeman (melee with reach and `charge`, breaks armour) at the Garrison;
  Knight (armoured, fast, `charge`, and a `splash` of its own: it tramples; a lighter blow than a Tank's, so armour
  stops it) at the Stable and Catapult (a Mortar by another name) at the Workshop, both
  tier 2; Dragon (a flyer with a blast) at the Dragon's Lair, tier 3, which is also `top`. Blades and Mail are
  their Weapons and Armour; the Champion is their hero (`LEADERS`). In `Bot`: `knight` and `green` beside
  `dino`; Stables stand where `factories` are counted, Workshops where `airfields` are, the Lair where
  `heavies` are; `KNIGHT_PATHS` and `KNIGHT_FORT_PATH` (a Stable is the first step of every path); a production block of
  their own, in which Stables, Workshops and Lairs choose before the Garrisons spend, and Pikemen follow the armour
  and Turrets seen (never a Dino Pack's Volcanoes); plans weighted by foe (`knights` in the constructor: no Sally
  into a Green Army's Turrets, mostly Sally and Two castles against a Dino Pack, and one more Bastion there, `walls`);
  Knights raid as Raptors do (from the army, when it can spare them) and a Swordsman scouts until there are Knights. What the
  other factions' opponents know of an enemy is by list (`FLYERS`, `AIR_NESTS`, `GUNS`) or by class, so a new
  faction's flyers and Turrets are seen for what they are. Their art is `src/app/knights.ts` (sprite keys
  start with `k`), their shots in `render.ts` (a thrust, an arrow, a lobbed stone, fire).
  `npx tsx lab/_headby.ts 216 --pair=knight,green` is a headline for any pairing, `lab/factions.ts 12
  --pair=knight,dino` the full table, `lab/league.ts 12 1 knight` their mirror, `lab/levels.ts 8
  --factions=knight` their ladder; `lab/fair.ts` runs their mirrors and nine seat swaps with them in, and
  `lab/hashes.ts` prints fifteen more checksums after the twelve it always had; the twelve did not change when the
  Castle Knights came, so the Green Army and the Dino Pack play each other exactly as they did.
- Where the Castle Knights stand (M6 build 4, first cut): 51% of 108 against the Green Army, **28% of 108 against
  the Dino Pack**, which is the open item. The Dino Pack's two greedy plans (Big nest, Pack hunt) beat them 45 times
  in 45; against its other four they win 48%. The Green Army answers those two plans only with a Fast expand that
  holds its second base at about 5:40 with Troopers and Turrets trading three for one; the same stand with
  Swordsmen and Archers does not hold. What five rounds of tuning tried, each measured on the same 108 seeds: a
  trample for Knights and a cleave for Swordsmen (equal-cost fights swing hard, matches hardly move: 27% to 30%);
  an earlier Mill and Stable in the standard openings (worse against both; undone); Archers two to a Swordsman
  against a swarm (they die first; undone); volleys from Castles and Bastions, and no tech before 5:00 (matches
  run longer, none won; not kept); a charge for Swordsmen (kept: it is what every other melee piece has). In equal
  fights on open ground (`lab/arena.ts`) their foot beats both other factions' handily, and an army of nothing
  but Swordsmen or Archers beats the Dino Pack's Normal opponent 56% and 63% (`lab/_trick.ts`), so the trouble is
  not the pieces' numbers: it is holding a second base against a swarm twice the size at five minutes.
  `lab/_scan.ts 7 --a=expand --b=expand` plays the Green Army's and the Castle Knights' fast expansions against a
  Dino Pack's on the same seeds (4 of 7 and 1 of 7); `lab/_econ.ts`, `lab/_trace2.ts` and `lab/_trace3.ts` show
  what each side has, minute by minute. Their own Cavalry charge and Stronghold lose to a Green Army nearly every
  time (5% and 10%): Lancers stop Knights.
- The Dino Pack's rules, all in `src/sim`: a Nest lays an egg every `RULES.eggTicks` and holds `eggMax`;
  `train` spends an egg from the fullest Nest and lays an `Egg` entity beside it that hatches after the unit's
  `time` (Raptors two to an egg, `brood`); a building costs the Gatherer that walks over and becomes it
  (`builder = -1`, it then grows by itself, and cancelling gives the Gatherer back); every Dino building but
  the Nest and the Dig needs nesting ground (`onNestingGround`, within `nestGround` tiles of a finished Nest);
  `melee` units must touch their target and gain no range from high ground; `charge` is extra speed while
  closing; `raider` units go for Workers first. Claws and Hide are Weapons and Armour by another name
  (`researchOf`).
- Classic's research (Kyle asked for more upgrade paths, Nov 17; tiers and eight more items in M6 build 3):
  `FACTIONS[f].tech` is the Tech tab, fourteen a faction: the tier first, then thirteen items
  (`FACTIONS[f].research` stays Weapons and Armour, all Frenzy sells). Each item is a `Def` with `madeAt`
  (where it is studied), `needs`, `levels` and `tier`; Weapons and Armour (Claws and Hide) have three levels, a
  level a tier; the rest one, kept in `pl.tech[kind - 100]` (`techLevel` reads either). What they do is data,
  `TECH` in `data.ts` (range, speed, dmg, taken, carry, mend, for the units named), summed per side and kind by
  `boost()` in `src/sim/tech.ts` and read in `reach`, `speedOf`, `damage`, a Worker's load and `mend()`; call
  `forgetBoosts(pl)` after changing `pl.tech` by hand. Research goes in a building's own queue (`studies`,
  `sprog`), beside what it trains; `researchBlock` says why not, for the sim, the panel and the opponent alike
  (`View.researchWhy`). A Frenzy round has none of it, and the checksum takes research in only where a side has
  some, so Frenzy's is unchanged.
- Tiers (M6 build 3, Classic only): a side's tier is 1 to 3 (`tierOf(pl)`), raised by studying
  `FACTIONS[f].tier` (`K.TierG`, `K.TierD`: a research item with two levels, kept in `pl.tech` like any other)
  at a Headquarters once the first army building stands; the third also waits for the research building
  (`researchBlock`). `Def.tier` is what a building or research item waits for: Factory, Airfield, Wallow and
  Roost tier 2, Heavy Works and the Great Cave tier 3 (`buildBlock` says so, for the sim, the panel and
  `View.tier`). Units are gated only through their buildings. The Tech tab shows a page a tier (`ResearchInfo.tier`,
  the tier's own button first, a pager last; no more than seven items to a tier, which a test checks), and a
  Headquarters wears its side's tier as stars (`render.ts`). `Bot` studies a tier a little ahead of the next
  building on its path that waits for it (`tierDue`, `tierCost`, saved for like a building). In Frenzy
  `View.tier` is 3 and nothing waits.
- Supply tops out at `RULES.supplyMax`, 200: five halls at 40 (Kyle's call, Nov 17). Spare Workers are
  recycled (Kyle asked for a way, Nov 17): a `recycle` command with a count; the rules pick the ones with least
  to do (idle, then at a crowded pile, then on Blocks, then on Batteries; never a builder), set them
  `W.Recycled` (their supply is free at once), and at the nearest hall they hand in their load and give back
  `RULES.recycleRefund` percent of their price (a `recycled` event, not a death). The player recycles from the
  Workers count on the top bar (`CrewSheet` in `Hud.tsx`).
- Frenzy's rules, all in `src/sim` (`frenzy.ts`, numbers in `FRENZY`, `UNLOCK`, `WORK` and `ABILITIES` in
  `data.ts`): `createGame` with four factions makes a Frenzy round on `fourCorners()`. The ground is level
  (nothing in `map.high`, Kyle's call), but each corner is walled along its two inner sides with one gap
  toward the middle (rock, also Kyle's call); inside, each base has a Turret in line on either side of it
  and two Collectors (`K.Collector`) behind it, in the corner (`map.posts`). No Workers, no building, no Batteries:
  `build`, `train` and `cancel` are ignored. A base (the hall, `lvl = 1`) does `musterRate[muster]` work a
  tick against `WORK[kind]` (it starts slowly, Kyle's call, and Muster speeds it up to three times that) and turns out the mix (`pl.repeat`) in turn, waiting when supply
  (`FRENZY.supply`) is full. `FACTIONS[f].frenzy` lists what a base can make: the first is free and fights
  hand to hand (Kyle's call: Bayonets, `K.Bayonet`, a unit only Frenzy has, and Raptors), `unlock` buys
  another for the mix (Troopers included), `repeat` takes it in or out (never the last one). Blocks come
  from the Collectors (`income(collectors, haul)`: nothing with none standing, and they are not rebuilt),
  from holding the middle Watchtower alone (`middleHolder`, `FRENZY.middle`), and as bounties. `research`
  buys an upgrade on the spot, and only while a Collector stands: `frenzyUpgrades(f)` lists them (Weapons
  and Armour or Claws and Hide, Muster, Haul for the Collectors, and Might, Grit and Tempo for the hero),
  `upgradeKey`, `upgradeCosts` and `upgradeBlurb` say where a level lives, what it costs and what it does.
  To an attacker a Collector is a building like any other: no unit prefers it, and `FrenzyBot` marches on
  the base, so in the lab no Collector is ever hit while its base stands (whether opponents should raid them
  is Kyle's to say). A base's Turrets (a Turret with `lvl > 0`) hit
  `FRENZY.turretPower` percent as hard as Classic ones. A hero has a level (`pl.heroLvl`, `e.lvl`;
  `heroHp(kind, lvl, grit)`, `heroDmg(kind, lvl, might)`, `abilityPower`, `abilityCd`, `maxHp(e)`), learns
  from enemies that fall within `xpReach`, comes back at its base after `respawnTicks`, and mends there. Called-up units have `ttl` and take no supply. A side whose
  base falls is out (`pl.out`) and its army with it; the last side in wins, and `winner` is -2 if the last
  fall together. From `FRENZY.overtime` every base loses `crumble` a second except the middle-holder's. A
  group that has been sent somewhere is still headed there when its last unit falls, so what the base
  makes next goes too. Anything with full health asks `maxHp(e)`, never `def(e.kind).hp`.
- Player-facing words follow the toy look: Blocks and Batteries (and battery packs), Workers, Headquarters,
  Refinery, Barracks, Factory, Airfield, Armory, Heavy Works, Turrets, Watchtowers; Troopers, Lancers, Runners,
  Tanks, Mortars, Flak Tracks, Gunships, Juggernauts. For the Dino Pack: Gatherers, eggs, Nest, Dig, Den,
  Wallow, Roost, Bone Pit, Great Cave, Volcano, nesting ground; Raptors, Spitters, Horns, Pteros, Brontos,
  Rexes; Claws and Hide; the tab is Hatch, not Train. For the Castle Knights: Peasants, Castle, Mill, Garrison,
  Stable, Workshop, Smithy, Dragon's Lair, Bastions; Swordsmen, Archers, Pikemen, Knights, Catapults, Dragons;
  Blades and Mail; the Champion. Tiers are "Tier 2" and "Tier 3"; a hero's skills are Offence, Defence,
  Logistics, Leadership, First aid, Learning, Treasure hunting and Vitality. Panel buttons use each `Def`'s
  `short` name. In Frenzy:
  Classic and Frenzy; the base, the Spawn tab, the mix; Bayonets; Collectors; Muster, Haul, Might, Grit and
  Tempo; the Captain (Grenade, Rally, Air strike) and the Alpha (Pounce, Roar, Call the Pack); Follow; the
  middle; Overtime; the sides are Green (you), Tan, Blue
  and Red.
- Classic has three maps (`CLASSIC_MAPS` in `map.ts`, picked on the menu by id: `classicMap(id)`): Twin Ridges
  (`twinRidges()`), 144 by 72 tiles since M4 (it was 96 by 48; Kyle asked for more room, and on Nov 16 said it
  is the right size), and since M5 Three Roads and Crossroads, the same size. A two-sided map is drawn with
  `halves(w, h)`, which sets every tile and its twin together, and lists only the near side's bases. Every base
  is laid out about its Headquarters the same way (six piles in a line two tiles out, a battery pack beside), so a
  load is the same walk on every map. A new map needs a row in `CLASSIC_MAPS`; the tests then check it is
  symmetric, every site sits on open ground and is walkable from both mains, and the opponent expands on it;
  `npx tsx lab/fair.ts` runs its mirrors and seat swaps, and every lab takes `--map=roads` (or `cross`). The pathfinder packs a tile index into the low 16 bits of its heap (`SLOT` in `nav.ts`), so a map may
  have up to 65536 tiles; a building's field is keyed above `w * h`, where no tile's can be.
- The opponent plays one of six plans a match (`SCHEMES`: `rush`, `expand`, `armour`, `air`, `raider`,
  `fortress`), each named per faction (`SCHEME_NAMES`: Rush, Fast expand, Armour push, Air raid, Raider,
  Fortress; Stampede, Big nest, Horn charge, Sky raid, Pack hunt, Den) and said on the result screen with
  `SCHEME_LINES`. A plan sets an opening (`rush`, `standard` or `greedy`: `SCHEME_OPENING`), a tech path
  (`infantry`, `armour`, `air`, or the Fortress's own `FORT_PATH` and `DINO_FORT_PATH`) and a few habits in
  `think` (`fortress`, `raider`, `pusher`). One `Bot` class plays both factions; it is told who is playing whom
  (`faction`, `foe`) and weights its pick by that. Levels are Easy 0, Normal 1, Hard 2 and Brutal 3; Brutal is
  Hard's opponent with `RULES.brutalBonus` percent more on every load (`Player.bonus`, set by `createGame`, the
  one rule that differs between the sides, and said on the menu). A big army that sets out opens a second front
  (`frontAt`: a detachment goes for another base), and an opponent that can't win back a match concedes it (a
  `concede` command, Classic only; two sides conceding on the same tick both lose, `winner` -2). It studies research for
  what it has most of (the `wanted` list in `think`, at a building with nothing else to study), recycles the Workers
  beyond its jobs once its supply bar is full, and puts a fifth hall down near home for the room. With no enemy
  building known it walks every site on the enemy's side (`pickTarget`): Three Roads and Crossroads have five a
  side, and when it walked only four a last hall on the fifth was never found and the match never ended.
- Frenzy's opponent is `FrenzyBot` (`src/ai/frenzy.ts`), under the same rule: a `View` in, commands out. Its
  bents are `swarm`, `heavy` and `air`; it counter-picks its mix from what it has seen, keeps new units at
  home as a reserve while its army is out, and picks whom to go for by who is hurt and who is near, not by
  who looks weakest, so three sides do not pile on one. It buys Haul early and the hero's upgrades
  late (`SHOPPING`, `AFTER`), and nothing while no Collector of its own stands. On Easy it stays home
  longer, marches with less, takes no notice of what the others make and stops its upgrades early (`EASY`,
  a cap on each): in a four-way fight hanging back pays, so it is the missing upgrades that make Easy easy.

- A match in progress is kept on the phone (`src/app/save.ts`): the seed, level, sides, map, your own orders
  (from `g.log` and `g.pending`) and the checksum, when it is paused, when the app is hidden or left, and every
  half minute; a finished or quit match is forgotten. Resuming plays it through again (`Match.replay`, a slice a
  frame, the opponents thinking as they did) and must arrive at the same checksum, or the save is let go with a
  word. So nothing may change a match except a `Command`: `debugSpawn` is for tests alone.
- Sound is made in code (`src/app/sound.ts`, Web Audio: noise through a filter, tones that slide; no sound files)
  and started by the first tap. `Match.hear` plays a sound only when it happens on screen, louder zoomed in and
  panned to its side; each voice has a shortest gap (`GAP`) and no more than a dozen ring at once. A new unit
  needs its sound in `SHOT_SOUND` (`match.ts`). The Sound switch is in the pause sheet and How to play.
- The after-match report (`Report.tsx`) reads `Match.chronicle` (`report.ts`), which `note(g)` fills after every
  tick, played or replayed: buildings placed, the first of each unit, research, Frenzy unlocks and upgrades, and
  every 15 seconds each side's army (in what it cost) and Workers.
- First-match hints (`hints.ts`, Classic's include spare Workers and the Tech tab): one at a time, low between the panels (`.tip`), each once (`foothold.hints`),
  and only in matches started from the menu (`Match.hints`), never from a `?play=` link, which is how the tests
  and the lab start. How to play turns them back on. The menu offers Chrome's install (`installOffer`) and on an
  iPhone says how to add the game to the home screen.

## Checks before a build goes to Kyle

For the Realm: `npm run typecheck && npm test && npm run build && CHROME=... npm run e2e` (**build before e2e:
the suite serves `dist`**), then `npx tsx lab/realm.ts 8 1 0`, `8 0 1` and `8 1 1`, and `npx tsx lab/hashes.ts`
against the 27 checksums in `docs/BALANCE.md` whenever `src/sim` was touched. Look at the screen, too: start the
dev server and take screenshots with a short Playwright script (the look is half of what the Realm is). Results
go into `docs/BALANCE.md` and the end of the design doc's Realm tab. Then confirm the deploy landed (the built
bundle carries the commit in the menu's build line).

For the toy box, only when `src/sim`, `src/ai/bot.ts` or `src/ai/frenzy.ts` change what Classic or Frenzy do
(their checksums say whether they have): `npx tsx lab/fair.ts`,
`npx tsx lab/factions.ts 12` (and `npx tsx lab/factions.ts 6 --map=roads` and `--map=cross`), `npx tsx lab/league.ts 12`, `npx tsx lab/league.ts 12 1 dino`,
`npx tsx lab/levels.ts 8`, `npx tsx lab/matrix.ts` and `npx tsx lab/speed.ts`, and for Frenzy
`npx tsx lab/fairfrenzy.ts` and `npx tsx lab/frenzy.ts 12`, and for the Castle Knights
`npx tsx lab/_headby.ts 108 --pair=knight,green` and `--pair=knight,dino`, `npx tsx lab/league.ts 12 1 knight` and
`npx tsx lab/levels.ts 8 --factions=knight`. Match outcomes swing on small things: a hundred matches
can sit eight points from the truth, so judge a change by a league run on the same seeds before and after,
never by a handful of matches. Their open balance items (the Castle Knights against the Dino Pack; the Dino Pack
at its limit on Twin Ridges and over it on Three Roads) wait, by Kyle's choice of the Realm over them.
On GitHub the same-match check also runs in WebKit.
