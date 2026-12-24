# Foothold: notes for Claude

Foothold is Kyle's phone strategy game. Since M7 (Dec 13, 2026) the game is **the Realm**: you rule a town at the
edge of a painted fantasy realm; each morning you decide, with no clock running, and the day then plays out by
itself. Kyle asked for it in these words: "I'm finding the micro and fast paced nature of the game right now just
isn't very fun to drive. I'd like to move more into strategy and decision making, with lots of fantasy and
immersion." He chose plan-then-watch days, battles that play out by themselves, a full fantasy look, and all of
a world to explore, heroes with character, magic and treasure, and a story to follow; and that it **replaces
Classic**, that the peoples are the old three sides re-cast, and that a town grows from a list.

The toy-soldier games it grew out of, Classic and Frenzy, came out of the build when Kyle passed the Realm's
second gate (Dec 13, 2026), as he had decided. Their screens, opponents, labs and tests are in the repository's
history: `efbc37e` is the last commit with them, and its `CLAUDE.md` and `docs/BALANCE.md` say everything that
was learnt building them. Their rules engine (`src/sim`) stays: it is the Realm's battlefield, and "The
battlefield" below says what of it is still alive.

Kyle is the visionary; Claude builds. The design doc is the source of truth:
https://claude.ai/artifact/MSPJQ9Ur2J2PK3sCuKWHcF. Its tab "The Realm (M7)" is the Realm's design, with
where the build stood at its end; "The Deep Realm (M8)" is the design Kyle approved for what is being built
now, with where its builds stand at its end; the first tab is
the old games' design and the log of every decision since the start. Read it (docs tools) before
changing gameplay, keep it true to the build in the same step, and log calls Claude makes on its own in its
Decision log.

**Where things stand (Dec 21, 2026): M8, the Deep Realm. Gate 1 is passed; gate 2, the town tree, is being
built.** Kyle, having played the three peoples: "Gameplay is good so far, but feels very shallow. I want a ton
of depth. Tech trees. Massive, sprawling maps. Maybe quests and more neutral enemies. The games can be much,
much longer since it's not real time." Asked, he chose tech trees in all three places (a branching town,
realm-wide research, a tree for each hero class), maps both generated from a seed and hand-shaped, several
rival rulers all against all, and games of a few sittings (100 to 150 days). The design is the doc's third
tab, "The Deep Realm (M8)": five gates (a bigger country; the town tree; research and hero trees; several
rulers; quests and the long game). He approved it as written ("Approved.", Dec 16), in that order. He gave no
answer on the other two questions, so the design's recommendations stand until he says otherwise: timber and
iron beside gold and crystal (built at gate 2), and the Sundered Crown as a second way to win (gate 5). What
was left of M7's fourth gate (the rival that remembers, dwellings and neutral towns, the balance pass, Hard)
is part of M8, and the story waits for it.
**Gate 1 (a bigger country) is passed** (Dec 21; its six builds are "The Deep Realm (M8)" below). His answers
to its three questions: "The big country is worth crossing, but it takes a very long time to cross"; "Sitting
bands is fine" (so bands do not walk the roads); "Wild is good". With them came eight notes from play, and
"Make those changes and then push ahead with the next part of the build": heroes capped at level 12 "should be
able to keep leveling up"; "After building every building, I didn't have anything to spend resources on";
"Chasing or hunting down an enemy army is very difficult. I can't select them as movement target"; "Map vision
should be much larger"; "Pathing into and around fog of war is very bad and wastes lots of days of movement";
"Need some sort of middle/late game teleport spell to get back to your base quickly"; "With three heroes and
many units, the left hand side of the screen gets too full and pushes the commands up and off the top of the
screen"; "Battle becomes weird when you have hundreds of units". All but the second are built ("Kyle's notes
of Dec 21" below); the second is the town tree's. **Whether a country is now quick enough to cross is his to
say**: the road between the towns went from 7.9 days' march to 6.1.
**Gate 2, the town tree, is being built** by the design's third tab. Two builds are in: timber and iron
beside gold and crystal, sawmills and iron mines on every map, and the Market (Dec 17; "Timber, iron and the
Market" below); and the town as a tree (Dec 21; "The town as a tree" below): what each level needs, the
hall's fourth level and the walls' third, a Storehouse, and three places where a town takes one building of
two. It is the first answer to his "nothing to spend on": a Normal ruler's first town had everything by day
52 and now has it by day 100, and after that gold piles up again. **Next: the eighteen better creatures**
(a second level for each dwelling, the ones already led made over in town for the difference, the balance
pass over the three peoples, in which the Castle is the weakest by a clear margin, and Catapults and Mortars
mended), **then lists and rounds and each people's great work**, and gate 2's note. The Academy and the
Mages' Tower's third and fourth levels wait for gate 3 (research). What the rival still lacks (somebody to
watch the ways into its home, and parties beside its main army) is gate 4's, with several rulers.
**Between the second build and the third came the art pass** (Dec 21, at night; Kyle: "Can you do an art /
style / UX pass? Make everything more polished, detailed, and looking like a real AAA game."): every picture,
the ground, the fog, battles, the panels, the title. It changed no rule: `src/sim`, `src/realm` and `src/ai`
are what they were. "The look" below is what it made and how to keep to it.
**Kyle's notes of Dec 22**, having played that build ("Overall looks much better!"), are four. Three are built:
"Combat visuals sometimes blink or flash, especially when there are a lot of units" ("The look", a battle);
"If you would enter battle against a trivial enemy, the battle scene is skipped" (`walkover` in `game.ts`); and
"Navigating the overworld is still very clunky when you have 3 heroes recruited, since they take up so much of
the screen" (the row of faces, "In the app" below). The fourth is the next milestone's worth of work: **"I'd like
to make combat turn based so that battlefield strategy, spells, etc become important."** Asked, he chose the
classic Heroes style (a stack for each kind on hexes, turns by speed, a spell a round), 3 to 5 minutes for a
battle that matters, and all four of spells, ground, creature abilities and sieges. The design is the doc's fourth
tab, "Battles by turns": five builds, the first a practice battle from the menu.
**Then, Dec 23: "The combat is good for now and doesn't need luck. Do another pass on making the visuals and UX
really good."** So battles have no dice (his, and settled), and before any battle by turns came **the second
visuals and UX pass** ("The look" and "In the app" below say what it made: a town is a painted valley you stand
in, creatures have cards, the ground is repainted, the small map is a page of an atlas, and levels, chests, dusk,
weeks and endings are occasions). Like the first it changed no rule: `src/sim`, `src/realm` and `src/ai` are what
they were. "Good for now" can be read two ways (the design is approved, or leave battles be for a while): **he has
been asked which; build nothing of the battles by turns until he says.** When they are built they go before the
better creatures, which would otherwise be balanced twice.
Work goes on the branch `m8` and is merged to `main`, which is the build on his phone, when a build is ready
for it.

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
  `halt`, `with`, `stance`, `build`, `recruit`, `shift`, `hire`, `skill`, `chest`, `hand`, `drop`, `pick`,
  `learn`, `forget`, `ready`, `cast`. An order touches only its own side, so the two sides' mornings can't
  interfere. **A day** is `runDay`: 120 ticks in which every hero with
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
  turns out to be beyond reach becomes the nearest ground that is not (`nearestTo`), and so does a place named
  in the fog that nobody could stand on (a mountain, the middle of a lake): only ground *seen* to be out of
  reach is refused.
- **A hunt** (Kyle, Dec 21: "I can't select them as movement target, just the space they were on at the
  beginning of the turn"). `hunt` names a rival hero that is in sight (`Hero.hunt`, its id; `go`, `halt`,
  `with` and The Way Home end it). While the quarry is in sight (`side.vis`) the hunter's goal is the tile it
  stands on, and `plan` works the road out again whenever anything has moved, so it follows; out of sight,
  the goal stays where it was last seen and the hunt ends on arriving; a quarry inside its own town is not
  followed in (the hunter draws up beside it: storming a town is its ruler's to order); a quarry that falls,
  or turns out to be one's own, ends the hunt and the road goes on to its next stop. A hunt is in the
  checksum only while there is one. On the screen a tap on a rival hero in the open is a hunt (`tap` in
  `game.ts`), its card says who is after it, and the order over the hunter's card is "Call off the hunt".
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
  turned for side 1, so the far side's road is the near side's turned. **The lie of the land is known**
  (Dec 21; Kyle: "Pathing into and around fog of war is very bad and wastes lots of days of movement"): fog
  hides what stands on the ground and who walks it, not the ground, so a road through country nobody has seen
  is planned over the ground as it is, with nothing standing on it. (Until then unseen ground counted as open
  meadow, and a hero walked up to a range to find it there.) `sure` keeps the flood to what has been seen
  (the rival reckons that way). A step on a road or a bridge costs 75, half a meadow's (`STEP`; it was 100).
  No step cuts a corner past water or mountain. `from(g, x, y)` is the realm as a road sees it from a stop
  that is a place: ground like any other, since the hero will be standing on it.
- **Fights are fought on the rules engine**: `src/sim/battle.ts` stages two armies on a small open field
  (`mode: 'battle'`), every soldier a unit while neither side has more than `FIGURES` (72) and **figures**
  beyond that ("Kyle's notes of Dec 21" below), and `step` plays it. `seek` in `step.ts` sends whoever has nothing
  to do at the middle of what is left of the other army; a side with towers waits by them until pressed.
  A battle has no dice: the same setup is the same fight, so `forecast` (what the card shows before you
  commit) is the fight itself, fought ahead of time, and the screen's battle is the fight staged again and
  stepped to `FightReport.ticks`. Seat 0 stands on the left: side 0 always takes it, side 1 the other, and
  wild things whichever is free. A hero on the battlefield is a leader (`lead`), as the old game's heroes were: its level and its
  Offence, Defence and Vitality count there; the rest of its skills are for the road (`SKILL_SAYS`). A side
  of a battle is `parts` (`BattlePart`): each led company is an army of its own (groups 0 to 2, so a hero's
  aura is for its own soldiers) and everyone without a hero is group 3 (`groupsOf`); `survivors(g, p, group)`
  reads a company back.
  `src/sim/battle.test.ts` pins the winner, length and checksum of five set battles: they change only when
  the battlefield's rules do, and a change to them is to be said out loud (and the league run again).
- Wild things (`K.Goblin`, `K.Wolf`, `K.Brigand`, `K.Ogre`) are units nobody trains; `cost` is their worth in a
  fight. Guards grow 12% a week.
- **Heroes with character** (gate 3, build 1). A side's three heroes are a Knight, a Ranger and a Healer, in
  that order (`CLASSES`, `classOf(hero.kind, hero.who)`), each with a name and title of its own (`heroCard`) and one thing
  it is known for, which is data: `spec` (how the battlefield knows it: `SPECS` in `src/sim/data.ts`, read by
  `known()` in `step.ts` for `reach` and `damage`: the Knight's Swordsmen, Pikemen and Knights hit 12% harder,
  the Ranger's Archers shoot a tile further, each only for its own company and only while it stands),
  `sight` (the Ranger sees two tiles further: `sightOf`, which the screen's `liftFog` uses too) and `mend` (a
  fifth of a Healer's own fallen get up after a fight won: `settle`, on top of First aid). A fight without a
  `spec` keeps the checksum it had. The Tavern hires whichever hero is asked for (`hire` with `who`,
  `unhired`); the rival's are Lady Isolde, Corwin and Sister Edda, by the same rules.
- **Peoples** (gate 4, builds 2 and 3; Kyle, Dec 14: "Both peoples sound good. Proceed with both."). A people is data
  (`PEOPLES` in `src/realm/data.ts`: `knight` the Castle, `dino` the Saurians, `green` the Dwarves; `PLAYABLE` is the order a menu
  offers them in): its name and a line on who it is (`says`), what its town is called at each end (`towns`),
  the kind its heroes are on a battlefield (`hero`: `K.Champion`, `K.Alpha`, `K.Captain`), six creatures with a price and a
  week's growth, a retinue, and a town's list. To keep it so:
  - **a place in a town's list means the same for every people** (`TB`): a hall, six dwellings from the least
    creature to the greatest, walls, where heroes are called, where arms are made, where magic is taught. So
    `TB.pikeyard` is the Hornback Pen and `TB.tavern` the Hunters' Fire, and every rule that reads a building
    by its place reads the right one. A test holds every people to it. Words on the screen come from the
    people (`P.buildings[TB.tower].name`), never from the Castle's names;
  - **a town is of the people who built it** (`Town.people`), whoever holds it: it recruits its builders'
    creatures, is drawn as they build (`townLook`, `TOWN_LOOKS`, `paintTown(p, team, walls, look)`) and its
    card says whose it was. A hero is of its side's people, the hired ones too. `createRealm(seed, map,
    peoples)` names each first town as its people call it;
  - **a class belongs to a people**: `classOf(kind, who)`, where `kind` is what the hero is on a battlefield.
    A class's `spec` is its own and no other's, across all peoples (the Castle's are 1 to 3, the Saurians' 4 to
    6, the Dwarves' 7 to 9), because it is three things at once: the battlefield's entry in `SPECS`,
    the picture it rides in (`paintHero(p, spec - 1, ...)`) and its portrait. `march` is percent more of a
    day's march (`mpOf`): the Stalker's sixteen; `mana` is mana beyond its level's (`manaOf`): the Runesmith's
    ten. The Saurians' three are a Hunt-lord (Raptors, Hornbacks and Tyrants bite 12% harder), a Stalker
    (marches and sees further) and a Shaman (a fifth of the fallen get up); the Dwarves', a Thane (Axemen,
    Handgunners and Longrifles hit 12% harder), an Engineer (Steam Wagons, Mortars and the Colossus do) and a
    Runesmith (the mana);
  - **the Dwarves' creatures are the Green Army's units, untouched likewise** (Axeman is the old Bayonet,
    Handgunner the Trooper, Longrifle the Lancer, Steam Wagon the Tank, Iron Colossus the Juggernaut), and
    their hero is the old Captain, who shoots. **Six of the nine in the proposal Kyle approved have a
    dwelling**: Boar Riders (`K.Runner`), Bolt Throwers (`K.Flak`) and Gyrocopters (`K.Gunship`) are left for
    dwellings out on the map; that is Claude's call, logged, and a question put to Kyle. Nothing of theirs
    flies; Handgunners are their answer to what does. Mortars must set up and cannot shoot close (`setup`,
    `minRange`), which the seat-swap test covers;
  - **the Saurians' creatures are the Dino Pack's units, and their battlefield numbers were not touched**:
    only what they are called (Hornback, Skywing, Thunderer, Tyrant), what they cost and how they grow. What
    the battlefield made of them, measured (`lab/_peoples.ts`): Raptors beat bows and pikes and are cut down
    by Swordsmen, whose blades catch three at a time; Hornbacks break Knights and bows, are an even fight for
    Swordsmen, and fall to pikes; Skywings fly, and only Archers, Spitters, Dragons and other Skywings reach
    them; Thunderers trample anything on foot in numbers; a Tyrant falls to pikes. A retinue of Raptors and
    Spitters alone fared much worse against the guards than the Castle's, so it has two Hornbacks in it;
  - **what a Saurian creature costs was set by open fights, not by the league** (`docs/BALANCE.md`): equal
    gold of each people's first creatures, each led, on an open field. At the first prices tried the Castle
    won every one of them, most with two thirds of its army left; at these prices the early ones are close and the
    late ones the Saurians', who also grow more beasts a week. A league between two rivals swings twenty games
    in a hundred on a change of four gold a Raptor, and not always the way the change points (cheaper
    Hornbacks lost it games): it is run to see that nothing is broken, not to set a price;
  - **the rival builds as its people build** (`BotLevel.builds`, by the town's people): a Saurian one raises
    its Hornback Pen first and its Spitting Pools late. With the Castle's order it won 14 games of 48 against
    the Castle; with its own, 34 of 48 (at the first prices tried). It buys the dearest first, so a dwelling
    built early decides what its gold goes on: Skywings before Spitters, which is right against a Normal
    Castle rival and wrong against a hoard of Archers. **Known, and next:** a Normal Saurian rival loses to an
    Easy Castle one more often than not, because Easy hoards cheap soldiers, fights only when sure, and is
    sure of a Saurian host met on the road. It needs to remember where the other hero was and how strong;
  - a new realm is your people against another, drawn by the seed from the rest (`rivalOf(mine, seed)`); the menu keeps the choice
    (`foothold.realm.people`). A link names them with `&people=dino` and `&rival=dino`, and **without them a
    link is the Castle against the Castle**, which the touch tests rely on;
  - **a new people needs**: its `PEOPLES` entry; three classes with `spec`s of their own and their `SPECS`;
    six names (`HEROES`); `paintCreature` cases with `creatureFrame` and `creatureHalf`; `paintHero` and a
    portrait (`portraits.ts`) for each class; a town look; voices in `battleview.ts`; build orders for both of the rival's
    levels; two lines in How to play; and the tests in `describe('peoples')`, which go round `PLAYABLE`.
- **Treasure** (gate 3, build 2). An artifact is data (`ARTIFACTS` in `src/realm/data.ts`): the skill picks it
  is worth (`skills`), tiles further seen (`sight`), gold or crystal every morning, and a `tier` (trinket,
  treasure, relic). `skillOf(h, i)` is what a hero has learnt *and* what it carries, and every rule reads it
  (movement, First aid, Learning, Treasure, Leadership; `skillsOf` is what the battlefield is told), so an
  artifact needs no rule of its own; `learntOf` is the picks alone (what the next pick is numbered by). A hero
  carries `REALM.carry` (four). Artifacts lie in **barrows** (`ST.Barrow`, `Site.items`), each guarded:
  `buried(map, seed)` shuffles each tier by the seed and deals it to that tier's barrows, a barrow and its twin
  getting the same thing, so two games bury different things and the two sides the same. Whoever beats the
  guards takes what the party has hands for, the first hero first (`found`); what nobody can carry lies there
  still and the barrow stays open (`full`). In the morning a hero standing on an open barrow or in a town of
  its own (`lyingAt`) may `drop` a thing there and `pick` one up, and may `hand` one to a hero of its side on
  the same tile: a town keeps what is left in it (`Site.items` too), whoever holds the town. `refit` works a
  hero's march out again when what it carries changes in the morning. A barrow emptied is `gone` (the screen
  still draws it, open). A beaten hero keeps what it carries: Claude's call, and on Kyle's list.
  **New places go at the end of a map's list**: `wake` (`save.ts`) wakes a realm kept by an older build onto
  the map as it is now, with the new places as they would stand by then, as long as every place it knew is
  where it was.
- **Magic** (gate 3, build 3). A spell is data (`SPELLS`): `kind` road or battle, its `cost` in mana, its
  `circle`, and what it does. A hero has `mana` (`manaOf`: 12 and 2 a level; `REALM.manaNight` back at dusk,
  all of it in a town of its side with a Mages' Tower, and at a well), knows `REALM.spells` (four) at most,
  and has one battle spell `ready`. Road spells are cast in the morning (`cast`) and last the day: `Hero.wind`
  (Tailwind: percent more march, read by `mpOf`) and `Hero.eye` (Hawk's Eye: tiles of sight, read by
  `sightOf`) are cleared at dusk, and The Way Home moves the hero to a town of its side at once (`cast` with
  `to`, a town's site; the first town when it names none), **and with it whoever travels with it and stands
  with it** (Dec 21: a company that crossed a country as one comes home as one). A
  battle spell is skill picks for one fight: `partOf` adds them to the hero's skills when `castOf(h)` says it
  has the spell ready and the mana (`FightPart.cast`), so a forecast counts it and the battlefield has no rule
  for it; `settle` takes the mana, and reads First aid from the company's own skills (so Mending counts).
  `taught(seed)` deals the first circle: two to a Mages' Tower's first level (`towerSpells`; `TB.tower` is the
  eleventh building, at the end of the list, so an older town has no level for it), the other two to the
  shrines (`ST.Shrine`, `Site.spell`, `shrined`); the tower's second level teaches the second circle. A hero
  arriving at a shrine learns its spell if it has room (`shrine`), and at a well drinks (`ST.Well`, `well`);
  both stay. `learn` works where `teachesAt` says: a town of its side with a tower, or a shrine it stands on.
  The first battle spell a hero learns is made ready. Measured: the rival with its tower built before its
  Stable beat Easy 84 of 144 (at 1200 gold and 2 crystal; 134 at 700 and 1), so it builds it after (142 of
  144), and the first level is 800 gold and 1 crystal. It uses magic little: not shrines, wells, Hawk's Eye
  or The Way Home.
- **Spells that strike** (asked for by Kyle when he passed gate 3: "ones that they cast during battle (ex:
  fireball)"). A battle spell with `strike` (Fireball, Thunderbolt) is cast on the battlefield itself:
  `sideOf` hands the hero's ready spell to the battle as `strike` (one of `STRIKES` in `src/sim/data.ts`),
  and `spells` in `step.ts` has a leader cast it once, when an enemy soldier is within its `range` (not in
  the first second), to land `delay` ticks later (`Entity.spell`, `spellAt`, `sx`/`sy`, `stgt`; events
  `spell` and `struck`). A Fireball is aimed at the soldier about whom it would do the most harm (each one
  caught counted for no more than it has left) and lands where it was thrown; a Thunderbolt at the dearest
  soldier and of those the healthiest, and follows it. Ties: the nearer to the caster, then the lower id
  (compared within one side only). Heroes and towers are not struck, and everything landing on a tick lands
  in one `land`. `battle.test.ts` holds it to the seat swap, and a fight with no spell keeps its checksum.
  `taught` gives the first-circle strike to every tower's first level (three spells a level now); new spells
  go at the end of `SPELLS`, since a kept realm knows its spells by their place. The watched battle draws
  them from the events (`fireball`, `burst`, `bolt`, and the spell's name over the caster). Measured, the
  four battle spells are of a size, each with its army: `docs/BALANCE.md`.
- **Every fight of a tick is fought by the blades and mail each side had when the tick began** (`forge` in
  `runDay`). Found in the lab when the classes went in: two rivals storming each other's towns on the same
  tick were not mirror images, because the first to be looked at took the other's town, and with it the
  Smithy whose work the other's soldiers were fighting by at that very moment. A test holds it.
- **The rival** (`src/ai/realm.ts`, `realmBot`) gives its orders through `order`, as the player does, and reads
  the realm only through what its side has seen (`known`, `inSight`; it does assume the other town is where
  its own would be with the map turned round, as a player would). It scores errands by worth over days, runs
  `forecast` before any fight, keeps a home guard after the first week, and marches on the other town once the
  early pickings are in or it has beaten the hero that guards it. `whim` is its own taste, a tenth either way
  on what a place is worth to it. Levels are Easy and Normal (`BOT_LEVELS`). **Both rulers decide at dawn**:
  `dawnOrders(g, p, level, whim)` works a side's orders out on a copy of the realm and returns them, and
  nothing is changed. The game asks for the rival's as a morning begins (`RealmGame.dawn`, `plot`; kept with a
  realm put down mid-morning) and gives them when the player ends it; the lab and `playRealm` ask for both
  sides' before giving either. Asked in turn on the realm itself, whoever came second saw what the first had
  recruited that morning. Normal goes after what lies in barrows, with the daring it has for anything else
  (`digs`); Easy leaves them be. Measured over 72 games a side, since 12 were too few to see it: with nobody
  digging Normal beat Easy 216 of 216; with both digging, however the digging was limited, it lost 3% to 9%
  (Easy sits at home and has time to dig; Normal's detours moved its timetable); with only Normal digging,
  142 of 144, and the two it lost were a base race it did not turn back from and a fair fight for a treasure
  that left it thin. **Normal looks to its own town** (`guards`, gate 4's first step): a hero of the other
  side in sight within 16 tiles of it, leading more than those at home and their walls could turn away, is
  met if the fight looks good, and otherwise the leader goes home and stays while it is in sight; this comes
  before every errand (a decision of its own in `choose`, not a score: as a score, a fair fight a day off lost
  to walking home). `waiting` counts only what it could pay for in crystal as in gold: counting gold alone it
  walked home for a Dragon every other day for the rest of a game. A second hero hired on day 8 to gather
  made it worse (27 of 72 against Normal) and was not kept. It remembers nothing between mornings (where the
  other hero was, how strong, when it is back): that is next, and Hard will be made of it. Two things learnt
  in the lab earlier:
  an opponent that walks home whenever "enough waits there" walks home for its own home guard for ever
  (`waiting` leaves the guard out); and two mirror-image opponents cross by different bridges and trade towns
  for ever, so the league is only meaningful between different levels. Each unfairness taken out of the rules
  (the order of arrivals, then the Smithy above) left two rivals of one level more nearly each other's mirror
  image: a `whim` is too faint to tell them apart, and ten games of twelve between two Normals were still
  trading empty towns at day 70 (five of twelve since the graves went in: one more thing to disagree about). That is the lab's two rivals, not the game: a person does not play the
  rival's game back at it. Fairness between the two ends of the map is held by tests instead (mirrored
  orders day for day, a battle with its seats swapped, contested ground, simultaneous assaults); a league
  between equals will mean something again when gate 4 gives rivals plans of their own, as the old game's
  opponents had. Trying to do it with a `whim` that also shifted the marching day by up to two days did not
  finish more games and cost Normal a game in twelve against Easy; it was not kept.
  The rival gives one stop a hero and leads one hero: it does not
  yet use stops or companies. A first try (walk on, after any errand without a fight, to the next best thing)
  lost 11 games of 12 to Easy, because a hero that walks on from its own town the day it gets home is never
  there in the morning for the recruits; a narrower one (only what else it could also reach that day) never
  came up. It waits for gate 4's sharper rival.
- **In the app** (`src/app/realm`): `game.ts` (`RealmGame`: selection, camera, and the playback of a day the
  rules have already played), `draw.ts` (the map), `paint.ts` (the ground, painted once), `art.ts` (every
  picture), `battleview.ts` (a battle, watched), `Realm.tsx` (the panels), `Town.tsx`, `Creature.tsx`, `Occasions.tsx`,
  `Guide.tsx`, `bits.tsx` (the small pictures and lines they share), `save.ts`, `realm.css`. To keep it so:
  - while a day plays back the realm is already at the next morning, so the screen draws from its own picture of
    it (`shown`, `owners`, `gone`, `guards`, `was`, and its own `seen`/`vis`), changed an event at a time
    (`happen`); in the morning that picture is the realm (`syncPlaces` on every `bump`);
  - every panel that shows the realm is handed `rev`: with `@preact/signals`, a component that keeps any state
    of its own is drawn again only when what it is handed changes, not when its parent is. (The first build had
    a town sheet that never updated, and only in the production build: the tests found it.) And a bare
    `void m.rev.value;` may be dropped by the bundler: use the value;
  - a hero rides the map and the battlefield as its class does (`paintHero`: plumed helm and sword, hood and
    bow, cowl and staff; the Saurians' three on great raptors; the field knows which by `e.spec`), and has a
    face of its own (`paintPortrait` in `portraits.ts`: `HUMANS`, `SCALES` and `DWARVES`, six of each people,
    yours and the rival's). `portrait(kind, who, owner)` is the picture for a panel. **Your heroes are a
    row of faces in the corner** (Dec 22; `HeroFace`, `.r-faces`): a face, its level, its march; a tap picks the
    hero and goes to it, and a tap on the hero already picked and in sight opens its sheet. The picked one's name and army are words over the row (`.r-picked`), and the scroll beside
    it opens the **tray** (`RealmGame.tray`): the plate (`HeroPlate`: name, army, what it carries, march, mana) and
    its orders. A tap on the map puts the tray away. The plate too opens the hero's sheet (`HeroSheet`, `RealmGame.sheet`): name, title and class, what it is
    known for, what it carries, how far to the next level, what it has learnt. What it carries is a line for
    each artifact (`Item`: its picture, `paintArtifact` by `key` and `artifactIcon`, its name, what it does)
    with whatever can be done with it this morning beside it: To another hero, Leave in town or here, and
    Take for what lies where it stands. A hero's plate shows small pictures of what it carries; a barrow's card
    says what lies in it before anyone fights for it; a town's sheet says when something is kept there. The
    sheet is the home of magic too: a mana bar under the experience, a line for each spell it knows
    (`SpellLine`, `paintSpell`, `spellIcon`) with Cast, Make ready or Ready, and Forget, and "Taught here"
    with Learn for what `teachesAt` offers. A hero's plate has a blue mana bar once it knows a spell; a
    shrine's card says its spell; a fight's card says what the picked hero will cast, and its result who cast
    what. While a day plays the fog lifts by what each hero saw that morning (`sights`), since a Hawk's Eye
    is gone from the realm by dusk;
  - pictures are painted standing on (0, 0), up as minus y, facing right, in flat colours with no shadow of
    their own (`ToyBox` lights and edges everything, shadows included); the screen casts each one's shadow by the
    hour (`stand`) and flips it to face left. Team colours are `BANNERS` (you blue, the rival red, grey for
    nobody), never a colour by people;
  - everything that stands on the ground is a sprite, sorted north to south with heroes and places (`props` are
    sorted once; a frame finds the first on screen by halving);
  - fog is painted small, only where it changes (`fogRev`, `fog.ts`), and stretched over the map in one stroke:
    composing it at full size every frame cost more than the rest of the frame together;
  - a realm is kept every morning and whenever the app is left in one (`save.ts`, whole, since it is plain
    numbers), never in the middle of a day;
  - the card at the bottom says what a road stops at: `SiteCard` for a place, `FoeCard` for a rival hero in the
    open, each with `FightLines` (who is there, if the side can see, and how the fight would go today, for the
    company if the hero has one). `RealmGame.path()` is the picked hero's whole road (`PathView`: `stops`,
    each with its own forecast, `nights`, and `spare`, what is left of today when the road has been walked);
  - a tap names a road (`go`), and while that road was named this morning (`fresh`) and either leaves some of
    the day unused or already has more stops than one, the next tap goes on from its end (`then`). Any other
    road is an old order, and a tap puts a new one in its place. The chips in the tray (`.r-chips`,
    two across, each 44 px) are the picked hero's standing orders: its stance, who it travels with
    (`nextCompany`), Undo last stop or Call off the road, and "…and back here"; undoing has a button of its own in
    the row while the tray is shut. The bar under a hero's face shows in gold how much of today's march its road
    will use;
  - a skill or a chest to choose from can wait (`Picks`, `RealmGame.later`): a gold star on the hero's face keeps
    it, and a tap on the face brings it back;
  - **an easy fight goes past without its scene** (`walkover`: won against wild things, or a garrison that is
    nobody's, for a twentieth of the army's worth at the most), with a line at the top and one at dusk; a rival's
    hero or town is always shown. The menu's "Battles" is one of three (`watch`: 1 all but the easy ones, 2 every
    one, 0 none). The touch tests ask for every one, but for the test of this;
  - heroes that stand together are drawn side by side (`RealmGame.beside`, which the tap uses too), and a
    town knows every hero of yours in it: recruits go to the one chosen, the picked hero to begin with;
  - **a town is a place you stand in** (Dec 23; `Town.tsx` the panels, `townview.ts` the scene, `townscape.ts` the
    painters). It opens on the valley itself, nothing over it but its name, its counts and a dock at the side.
    Every place it has built is a button as big as it is painted (`.tv-spot`; its `spot(b)` is at least 48 high),
    and its card (`PlaceCard`) does what the place is for: recruit, trade, hire, see its spells, raise its next
    level. A plot where something can be built this morning has a hammer in a ring on it, and nothing where nothing
    can. Whoever waits to be recruited stands in the yard of its dwelling, heroes in town stand in the street (a tap
    is their sheet), and what is built goes up as you watch (`TownView.set` sees a level rise: `raise`). The dock:
    Build (the tree), Recruit (everyone who waits, "Recruit all" for all that can be paid for, the garrison, what
    is kept, heroes for hire), the Market once it stands; one of them is open at a time, on the left, and the
    valley moves over (`inset`) so that what was tapped stands beside its card. The touch tests open the two with
    `side(town, 'Build')` and `side(town, 'Recruit')`;
  - **a creature can be looked at** (`Creature.tsx`, `RealmGame.creature`): its picture is a button wherever there is
    room for one (`Army` with `onLook`, `.r-look`, guards on a place's card). The card says what it is made of and
    whom it beats and falls to, **which is read from battles the game fought** (`lore.ts`, made by `npx tsx
    lab/_lore.ts > src/app/realm/lore.ts` in twenty seconds: every kind against every other, gold for gold, at two
    sizes, said only where both agree). `lore.test.ts` samples it: **make the table again whenever a unit's numbers
    or a price change**;
  - **an occasion** is in `Occasions.tsx`: `Picks` (a skill or a chest), `Dusk`, `Dawn` (as a week begins, who has
    come), `Ending`. What happens during a day is said where it happens (`RealmGame.spark`, `drawSparks`), counts
    run to what they have become (`Count`), a hero with the day before it and no orders dozes on its face (`idle`),
    and the camera glides (`glideTo`; `land()` ends it at once, for the tests). `buzz` is the phone's motor, off
    with the sound;
  - **a tap on the map ends with the map** (`touchend` is prevented in `attachRealmInput`): after a touch a phone
    sends a click to whatever lies under the finger by then, and a card opened by that very tap had its button
    pressed by nobody (found by the touch tests, Dec 23);
  - "How to play" is a book (`Guide.tsx`: chapters down the side, one open). A new rule goes into its chapter;
  - `shown` has an entry for every hero from the moment it is hired (`bump`): a hero hired with another in
    town used not to be drawn until the day began;
  - the first mornings of a first realm carry one line of advice (`tip` in `Hud`, until `foothold.realm.known`
    is set after the first week); dusk adds a warning when a rival hero is in sight within 22 tiles of a town
    of yours; a seen rival hero's reach for the day is washed red on the ground (`RealmGame.reach`);
  - `window.__realm` is the game and `window.__realmBot` the rival's mind, for the tests and for playing a long
    way into a game from a script (give your own side its orders with it, then `endMorning`).
- Player-facing words: the Realm; morning, day, dusk, week; gold and crystal; a people (the Castle, the
  Saurians, the Dwarves); town, and for the Castle Town Hall, Barracks,
  Archery Range, Pike Yard, Stable, Workshop, Dragon's Lair, Walls, Tavern, Smithy, Mages' Tower; Swordsmen, Archers, Pikemen,
  Knights, Catapults, Dragons; for the Saurians Sun Stone, Raptor Run, Spitting Pools, Hornback Pen, Eyrie,
  Wallow, Tyrant's Den, Thorn Wall, Hunters' Fire, Bone-carver, Shaman's Circle; Raptors, Spitters, Hornbacks,
  Skywings, Thunderers, Tyrants; a Hunt-lord, a Stalker, a Shaman; for the Dwarves Great Hall, Axe Hall,
  Gunsmith, Rifle Gallery, Engine Shed, Foundry, Colossus Forge, Rampart, Mead Hall, Armoury, Rune Hall;
  Axemen, Handgunners, Longrifles, Steam Wagons, Mortars, an Iron Colossus; a Thane, an Engineer, a
  Runesmith; wild things (Goblins, Wolves, Brigands, Ogres); mines, chests (a chest, a
  strongbox, a hoard), a lookout, a bridge that is held; a hero, its army, its skills (the same eight names as
  ever); an artifact (a trinket, a treasure, a relic) that a hero carries, an old grave (a barrow, a cairn, a
  tomb) that it lies in; mana, a spell (of the road, of battle), Fireball and Thunderbolt, the Mages' Tower,
  a shrine, a well; the rival; the garrison. Places on Greywater Vale: Aldermere and Thornwall (the Castle's
  town, yours and the rival's), Sunstone Hollow and Redfen Hollow (the Saurians'), Anvilgate and Coldforge (the
  Dwarves'), the Greywater, the Upper,
  Lower and Great Bridges.
- Tools: `npx tsx lab/realm.ts 8 1 0` plays the rival against itself (levels as given; `--trace` prints a
  game day by day, `--first=N` starts at another seed, `--peoples=dino,knight` says who is at each end);
  `lab/_peoples.ts` sets the peoples against each other and the wild (retinues against the guards, a week's
  growth, creature against creature at equal gold); `lab/_battle.ts` fights set battles; `lab/matrix.ts`
  sets every unit the battlefield knows against every other at equal cost; `lab/_realmmap.ts` prints the map
  as letters (`B` a barrow, `S` a shrine, `W` a well). Links: `?realm=1&seed=7` (the number is the rival's
  level plus one; `&people=dino&rival=knight` for the peoples), `?realm=look`.
  `playRealm` (`src/ai/selfplay.ts`, `window.__realmLab`) is the realm that plays itself: `e2e/same-realm.spec.ts`
  has the browser play five whole games from their seeds (one of them Saurians against the Castle, one Dwarves against Saurians) and holds it to Node's checksum, day and winner; on
  GitHub it runs in WebKit as well, which is how we know a fight's card on an iPhone is the fight.
- Not built yet (gate 3 was passed on Dec 14; the later gates): a rival that remembers the other hero and buys for what it has seen (next), Hard and Brutal rivals, dwellings on the map (Boar Riders, Bolt Throwers and Gyrocopters wait for them), neutral towns, a balance pass over the three peoples (late, the Castle is the weakest: Catapults), a second hero for the rival and a
  rival that plans roads with stops, the story, music. Known rough edges are listed at the end of the design doc's Realm tab.

## The Deep Realm (M8)

Gate 1, build 1 (Dec 16, 2026): a country made from a seed. Everything in "The Realm (M7)" above still holds;
this is what was added.

- **A country** (`src/realm/gen.ts`, `country(key, seed)`; `COUNTRIES`: `L` large, 97 tiles a side and 13
  regions; `H` huge, 129 and 21) is a square of **regions** walled off from one another, with a few **ways**
  between them, each a tile wide with a den on it. It is made as a map drawn by hand is: whole numbers only
  (`dice`, `smooth`, `speck`; no `Math.random`, no `Math.sin`), and every stroke through `Draft.set` and
  `Draft.site`, so it is its own half-turn. How:
  - region middles: the heart on the middle tile, a home toward an edge (38% of a side from the middle at
    least), and the rest wherever is furthest from everything already there, each with its twin; region `0` is
    the heart, `1` and `2` the homes (side 0's and side 1's), and `twinOf(r)` pairs the rest (3 with 4, …);
  - every tile goes to the nearest middle, by a ruler bent with slow noise (the noise less itself turned, so a
    border is its twin's turned); a tile that touches another region is wall: a range of mountains, or a river
    for about three borders in ten (the same for a border and its twin), and ranges are thickened here and there;
  - a way is cut straight through a border where it is two regions' and nobody else's (`cutAt`): a pass or a
    bridge, with the den on the first tile of it (`RealmMap.ways`: the two regions and the den's place). Never
    from a home to the heart or to the other home. Enough ways are kept to join everything and four in ten
    more, a home keeping two ways out if it has them (`joined`);
  - **rings**: a home is 0, the regions one way from a home are the marches (1), the heart is 3 and the rest
    are the deeps (2) (`RING`, `RegionDef.ring`; `side` is the nearer home's, or -1). A way is held by the
    deeper of the two regions it joins (`GATE_GUARDS`: rows 3 and 4 of `GUARDS` out of a home; 6, 7, 18 or 20
    into the deeps; 8, 9, 21 or 22 into the heart: the dice take one for a way and its twin), and a way between
    the two rulers' ends of the country as the deeps are at the least. What a region holds is a list by ring (`HOME`, `MARCH`, `DEEP`, `HEART`): a home has a mine
    nobody holds within seven tiles of its town, crystal behind row 3, a lookout, two graves, two shrines and
    a well; the heart has the Tomb of Kings on the middle tile behind row 26 (`TOMB`). **What a region `must`
    have it has** (a home its free mine, its crystal and its second mine, which Giant Spiders hold; every
    region a gold mine; the deeps and the heart crystal; the heart a hoard with an old Dragon on it; a home ten
    places beside its town): `put` throws dice for a spot and, for anything near
    the town or when the dice find nothing, looks at every tile of the region; a country where a `must`
    cannot be put down is drawn again. (With the dice alone, 17 large countries of 400 had no free mine at
    home. The eight countries the unit tests then knew were not among them: the browser test that begins a
    new country every run found one, on the machine that ships the build. A unit test now goes through
    ninety.) `GUARDS` rows 7 to 10 are new
    (rows are only ever added at the end). No more graves are dug than there are things to bury (`GRAVES`):
    one over is a chest;
  - roads run from each region's middle (`hub`) to each of its ways, straight with a bend where the ground
    allows and round whatever is in the way where it does not (`roadIn`); woods, rough ground, lakes and crags
    go in last and close nothing; snow is the north and heath the south, a region at a time (`biome`, looks only);
  - **and it is proved before it is handed over** (the end of `draft`): every place can be reached from the
    first town, and with the dens standing a flood from any region's middle stays in that region. A draft that
    fails, or whose home is under 420 open tiles, is drawn again with the dice thrown once more: of 400 large
    and 200 huge countries the lab drew, 1.06 drafts each and never more than three (23 and 45 ms).
  `src/realm/gen.test.ts` holds all of it for eight countries (and what a region must have for ninety), and
  pins the checksum of two: they change only
  when the way countries are made does, which is to be said out loud (the browser tests' games change with it).
- **A realm in a country carries the country with it** (`SavedRealm.land`, `packMap`/`unpackMap` in `save.ts`:
  a character a tile for ground, biome and region; about 100 KB): a later build that makes countries
  differently still picks the realm up. A map drawn by hand is still drawn again from its id (`mapOf`).
- **Wild things grow more slowly after the sixth week** (`guardGrowthAt`: twelve in the hundred through week
  seven, then 84 over the week's number, never under three: four times what they began as by week twenty,
  where twelve for ever made it nearly nine, more than one town raises). Greywater's games are the same to the checksum
  up to day 49.
- **Wild things by ring** (gate 1, build 2, Dec 17). Ten kinds beside Greywater's four, each made of rules
  the battlefield had (`K.Spider` to `K.Skeleton`, 84 to 93, and their `DEFS` in `src/sim/data.ts`; `K.Giant`
  is the old toy, so a Giant is `K.HillGiant`, and an old Dragon `K.Wyrm`). To keep it so:
  - **a ring is held by its own kinds and those of the rings before it**: home Goblins, Wolves, Brigands and
    Giant Spiders; the marches Ogres, Trolls, Harpies and Wraiths; the deeps Giants, Wyverns, Stone Golems
    and Skeletons; the heart an old Dragon and a Lich. A test holds eight countries to it. `GUARDS` rows 11
    to 26 are theirs; a `Want`'s `guard` may be two rows, and the dice take one for the place and its twin
    (which throws the dice once more: a change to a list changes every country, and the two pinned checksums);
  - **`cost` is what a wild thing is worth in a fight** (`worth`): what a hero learns from beating it and what
    the rival reckons by before it works a battle out; the card's forecast is the fight itself. It is set in
    the lab, not by health: `npx tsx lab/_wild.ts 3000 --new` (each kind against 3,000 worth of each creature
    of each people, nobody led) and `--rows` (each row of `GUARDS` against a led host of its worth and of half
    as much again). A Giant's line in the first is an Ogre's, on purpose. The Troll, the wild's one heavy
    shot, was worth 400 by its health and beat every mixed army at that; it is 500;
  - **the great ones grow by their share** (`growGuards`, `REALM.guardGreat`: worth 400 or more): no "one at
    the least", and what is left of a share is kept with the stack (`Stack.rest`, hundredths of one; in the
    checksum only when there is any, so Greywater's is what it was). One old Dragon is two in the eleventh
    week. A first rule kept nothing and reckoned the odd one from the week's number: two Dragons were five by
    week seven. **Look at the lab's table of a rule before playing leagues on it**;
  - what flies (Harpies, Wyverns, an old Dragon) is touched only by what shoots; Trolls, Giants and Golems
    are armoured; Wraiths do double harm to armour. How to play says so in one line ("Who beats whom: wild
    things"), and `describe('who beats whom')` holds each claim at two sizes of fight;
  - **a new kind of wild thing needs**: its `K` and `DEFS` (worth from the lab); a row or more at the end of
    `GUARDS` and a place in the lists of `gen.ts`; its ring in the test's `OWN`; `paintCreature`,
    `creatureFrame` and `creatureHalf` (a flyer through `drake`, as the Castle's Dragon is); a voice in
    `battleview.ts` (`SOUND`), and a shot or a crash there if it has one; `GUARD_SIZE` in `draw.ts` if it is
    big; a pair in the seat-swap test; and its words in How to play;
  - a card says "one Old Dragon" for one, and the scout's words (a few, several, a pack of) from two.
  Measured (`docs/BALANCE.md`): the new rows sit in the band of the old against led hosts of the three
  peoples, with two meant exceptions (an old Dragon asks for shooters; armour that walks is the Saurians' hard
  fight). **Known, and next:** in large countries Normal beat Easy in 60 games of 72 with four kinds of wild
  thing and in 54 with fourteen (46 while the great ones grew too fast, which is how that was found), every
  loss the same: its town taken by all Easy had saved while its own leader, with as much, was two regions
  away. Wild things that cost more to beat cost the ruler that fights them, and Easy fights only when sure.
  (Build 3's leash is the first answer: "The rival in a country", below.)
  Not the cause, tried and measured: the home-first rule below, and Normal fighting for chests and graves
  only when the fight is cheap. **A league of 36 games in countries is too few** (three of them on three sets
  of countries gave Normal 29, 27 and 20): play 72 (`--first=36` for the second half).
- **Lairs and bands** (gate 1, build 4, Dec 17; "a world that pushes back"). Two kinds of place and no new
  kind of thing: `ST.Lair`, held by wild things like any other place, and `ST.Camp`, the **crossroads** of a
  region that has a lair (its middle, where the roads meet; put down last, when regions have their names),
  which is `gone` (nothing at all, and walked over) until a band sits there. `bands` in `day.ts` runs at dusk:
  - a lair that stands sends a band to its crossroads on the morning `Site.at` says (day 15 first, then
    `REALM.bandEvery` days after its last was broken or settled): the row three before its own
    (`LAIR_ROWS`, `bandOf`), times the weeks' growth (`grownBy`, not `growGuards` week by week: lesser things
    gain one a week at the least, and three Ogres were seventeen by week fifteen);
  - when a mine of the region flies a flag and nobody watches it (`bandsMark`: no hero of that side within
    `REALM.bandWatch` tiles at dusk) the band marks it (`marked`, and the crossroads' `at` is the morning it
    did); `REALM.bandWaits` days later it takes the nearest such mine: `retaken`, the flag down, the band the
    mine's guards, the crossroads empty again. A mine watched in time is not taken, and the count begins again;
  - beaten at the crossroads a band pays (`campGold`) and the lair sends another in its time; a lair beaten
    is gone, pays (`lairGold`, `lairCrystal`) and sends no more. Both go through the arrival that a den does;
  - homes and the heart have no lairs; a lair is the last of a region's list, so a full region has none
    (6.8 in a large country, 14.8 in a huge one);
  - the rival: a band and a lair are the leader's errands, worth 900 more where it holds a mine in the
    region. Measured (`docs/BALANCE.md`): rivals that did nothing lost ten mines a game to bands, these under
    three; over 96 games 66 won, 11 lost and 19 unfinished where build 3 had 72, 10 and 14;
  - on the screen: a lair is `paintLair`, a band's camp the den's picture with its fire; the crossroads' card
    and the marked mine's say what is coming and when (`bandLine`); the day says when a band comes out (to
    whoever has seen the crossroads), marks a mine of yours, or takes one; the dusk line warns of a marked
    mine; the small map marks both as it does a held way; How to play has "Lairs and bands";
  - **a band does not walk the map**: Claude's call, logged, and a question for the gate. A walking band is a
    third kind of thing beside places and heroes (paths, playback, fights on the road).
  The mirror test runs forty days in a country, through the bands, and holds every place to its twin.
- **Towns that are nobody's** (gate 1, build 5, Dec 17). `Country.holds` pairs of them stand in the deeps
  (two in a large country, three in a huge one), each pair of another people: a `ST.Town` whose `SiteDef.side`
  is -1 and whose `tier` says whose it was (`PLAYABLE`, from where the seed says), put down before anything
  else of its region. `createRealm` gives one a hall, its first three dwellings and walls (`HOLD_BUILT`) and
  `REALM.holdWeeks` weeks of those three creatures as its garrison; the week's turn grows that garrison as
  wild things grow (`growGuards`) and leaves its pool empty while nobody holds it. Everything else was there:
  a town is stormed, taken, built on and recruited from by its site, a town is of the people who built it,
  and a ruler is out when its last town is. The two rulers' own towns are still the first two in the list.
  On the screen: its card says whose it was, what it raises, and who holds it when in sight; a town's sheet
  has the next town of yours in its heading (`.r-nexttown`); the Town button opens the first of yours that
  can still build. **Known, and gate 4's:** the rival takes these towns and garrisons none of them, so two
  rulers trade towns where they used to stand off: a third of large-country games are unfinished at day 140
  (`docs/BALANCE.md`). Leaving its home guard in every town it holds was tried and was worse.
- **Dwellings** (gate 1, build 6, Dec 17). `ST.Dwelling`, in the marches: `DWELLINGS` in `data.ts` says who
  lives in each kind (a place's `tier`), what one costs and how many come each week; `Site.pool` is how many
  wait (a week's worth to begin with, never more than two: `dwellingHolds`), filled at the week's turn. A
  hero standing on one whose guards are gone hires in the morning (`hiresAt`, the order `enlist`); arriving
  raises no flag (it is nobody's and stays so). The first three kinds are the Dwarves' units that had no
  dwelling, **their battlefield numbers untouched** and only their names new (`K.Runner` Boar Riders,
  `K.Flak` Bolt Throwers, which shoot at nothing but what flies, `K.Gunship` Gyrocopters, which fly); the
  rest are Wolves, Ogres and Harpies. Each kind in its turn from where the seed says (`dwelt`), so a country
  has as many kinds as pairs of dwellings. The rival opens them, walks to one when it could pay for some of
  what waits, and hires all it can at dawn after its towns have had their gold: 5,900 gold a game, the first
  use for gold the Deep Realm has. On the screen: `paintDwelling`; `boarRider`, `boltThrower`, `gyrocopter`
  in `art.ts`; the place's card says who serves, how many wait and for what (`dwellingLine`); the sheet of a
  hero standing there has "For hire here" at its head, with +1 and All. **A new kind of dwelling needs**: its
  line in `DWELLINGS`, its two names in `DWELLING_NAMES` (same order), a picture and a voice if its creature
  has none, and its price checked at equal gold (`docs/BALANCE.md`).
- **Timber, iron and the Market** (gate 2, build 1, Dec 17). "Early buildings want timber, arms and engines
  want iron, the top of the tree wants crystal. A Market trades one for another at a loss."
  - a side has four things (`Purse`, `RES` in `types.ts`: gold, timber, iron, crystal, always in that order;
    `Side.timber`, `Side.iron`), and begins with 20 timber and 10 iron: its first four buildings and its first
    arms. Everything that is paid for goes through `buildingCost` or `creatureCost`, `short` (the first thing
    lacking, which a refusal names: "Needs 5 timber") and `pay`; `affords` is how many of a creature a side
    could pay for. A building's `timber` and `iron` by level stand beside its `gold` and `crystal`, **the same
    for every people's place** (a test holds it). The Stable, the Workshop, the second level of walls and the
    Smithy's first two no longer want crystal: iron is what gates the middle of a town now. Engines are made
    of iron: a Catapult and a Mortar one iron where they were one crystal, an Iron Colossus one crystal and
    three iron where it was three crystal;
  - `ST.Sawmill` (two timber a morning) and `ST.IronMine` (one iron) are mines like the others: `isMine` is
    what a band marks, what the small map flags, and what the lab counts. On Greywater they were added at the
    end of the list (Alderwood Mill by the town with nobody over it, Ironfoot Delve under the northern hills
    behind wolves, and their twins), so a kept realm wakes onto them. In a country a home `must` have a
    sawmill nobody holds within sight of its town (three to six tiles) and an iron mine behind Goblins or
    Wolves; the marches and the deeps have one or the other by the dice, **after the lair in the list**, so
    that a full region keeps its lair and its dwelling: 4.2 sawmills and 4.4 iron mines in a large country,
    7.9 and 10.4 in a huge one. A home holds twelve places at least. (This changed every country: the two
    pinned checksums are new.) A country kept from before has no sawmills, and there a side's town brings in
    timber and iron itself (`hasMills`, `REALM.oldTimber`, `REALM.oldIron`);
  - **the Market** is the twelfth place in a town's list (`TB.market`; the Saurians' Barter Ground, the
    Dwarves' Exchange): it needs the hall's second level and costs gold alone, so that a ruler with no timber
    can still raise one. `MARKET.worth` is what one of each thing is worth in gold (timber 80, iron 160,
    crystal 240) and whatever is taken costs twice its worth: `marketLot(give, take)` is a lot in the smallest
    whole numbers (160 gold a timber; a timber for 40 gold; four timber an iron), and the order `trade` is so
    many lots, at a Market in a town of one's own. A test holds that there and back again leaves half at most;
  - the rival: a sawmill is worth 3,000 to a ruler with none and an iron mine 2,400 (1,200 and 1,500 after);
    `supply` buys at its Market what the building it means to put up next lacks, when it has gold for that
    and the building too, and `wantsMarket` raises one in that building's place when it has none and the gold
    for all three. **The Castle's rival builds its Stable before its Pike Yard and its walls, and its Workshop
    after the Smithy's second level**: its Stable stood four days after the Dwarves' Engine Shed (day 17.6
    and 13.6; it always had), and with crystal to spare for the first time it put 2,000 gold into a Workshop
    and Catapults about when the armies met. Measured: the Castle won 42 games of 144 against the Dwarves
    with the old order and 63 with this (`docs/BALANCE.md`);
  - on the screen: four counts in the top bar and in a town's heading (`.coin`, `.log`, `.ingot`, `.gem`); a
    price is `Cost` (a picture and a number for each part; the words are in the button's label, by
    `costWords`); the Market's counter (`MarketCounter`) takes the place of the town's two lists while it is
    open: say what you give, and each of the other three is offered by the lot, one or five at a tap;
    `paintSawmill`, and `paintMine(p, crystal, snow, iron)` for an iron mine (darker rock, rust in it).
  **Known, and for the next builds:** timber is loose after the first fortnight (a rival has 60 to spare by
  day 60) and crystal piles up (over a hundred by day 100) until the tree gives a town a top to spend them
  on; iron is what pinches, and what the rival goes to its Market for. In the league between rivals of
  different peoples the Dwarves moved ahead (81 games of 144 against the Castle, 85 against the Saurians,
  where they had 74 and 63). No price was touched. What was measured: a rival used to hold a crystal mine
  in a third of Greywater games and now holds one in all of them (the iron mine lies on the way to it), so
  both rulers have their late town in thirty days, and late the Castle was already known to be the weakest.
  That fits and is not proved. The balance pass is with the better creatures, where Catapults and Mortars
  are to be mended.
- **The town as a tree** (gate 2, build 2, Dec 21). "Today a town is eleven places and seventeen levels,
  built in almost any order. In the Deep Realm it is eighteen places and thirty-four levels, drawn as a tree
  on the town's screen." This build is the tree and all of it that does not wait for another build: nineteen
  places on the list (`TB`), twenty-four levels a town can hold, 54,500 gold, 185 timber, 78 iron and 81
  crystal for all of it (32,500, 100, 48 and 20 before).
  - **what a level needs** is `needs` (for any level) and `needsAt` (for each level in turn): `needsOf(B,
    level)`. The hall's second level wants the Tavern, its third the Market, its fourth the third level of
    walls; the greatest creature's dwelling wants the hall's third level (it was the second). A refusal
    names the level ("Needs the Town Hall II", "Needs the Citadel"). `only` is the level that one town of a
    ruler's may hold (the hall's fourth: 1,300 gold a morning); a town taken with it standing keeps it.
    `levels` are names for levels that have their own (`levelName`: Palisade, Walls, Citadel);
  - **one of two** (`EITHER`, a place's `or`): Chapel or Training Ground (after the Tavern), Muster Field
    or Royal Mint (after the hall's second level), Order of the Lance or Guild of Archers (after the Stable:
    the design says "Stable or Bowyer", and the Bowyer comes with the better creatures). Each is a place of
    its own in the list, so a place still means the same for every people; `buildBlock` says "The town has
    its Chapel" of the other for ever. The choice is each town's own, and a town that is taken stays as it
    was built;
  - **what they do**, each read by one helper in `state.ts`, all by the town's own buildings: a Storehouse,
    1 timber and 1 iron a morning (`income`); a Mint, a fifth more gold from that town's hall (`hallPay`);
    a Muster Field, half again of the town's first three creatures each week, rounded down (`growthIn`); an
    order or a guild, 15% off its creature in that town (`creatureIn`: a people's fourth creature, and its
    second: `HONES`) and that kind honed for the whole side (`honedBy`, `honedOf`); a Training Ground, a
    hero hired there begins at level 3 with two skills to pick; a Chapel, a tenth of a side's fallen get up
    after a fight it wins within eight tiles (a seat's `mend`, read in `settle` with First aid; soldiers
    nobody leads have a Chapel's care and nothing else); a citadel (walls 3), six towers, and a **watch**:
    as a week begins half a week's growth of each of the town's first three creatures whose dwelling stands
    joins the garrison, free, while it holds fewer of that kind than three weeks' growth (`watch`). **Use
    the helpers, never `P.creatures[slot].gold` or `.growth` or `HALL_PAY` for a town**;
  - **honed arms are the battlefield's**: `BattleSide.honed` (kinds) becomes `Player.honed`, and `boost`
    (`src/sim/tech.ts`: the old game's research, which a battle never had) answers for a battle from it:
    `RULES.honed` percent more harm. It is the hook research will use at gate 3. A side's heroes carry what
    its towns had honed when the tick began (`Forge` in `day.ts`: arms, honed kinds and where its Chapels
    stand, taken once a tick as the Smithy's work always was); a town's defenders fight by what that town
    itself has. In the checksum only when there is any. `battle.test.ts`'s pinned battles did not move;
  - **the rival** has the Market before the hall's third level in every order (it builds the first thing
    in its order that it lacks, and waits for it) and `TREE` at the end of each: a Storehouse, a Muster
    Field, an Order, a Chapel, the walls' third level, the hall's fourth. It leaves out what a town can
    never have (`never`: the other of a pair in a town it took, the hall's fourth where another town has
    it): without that it waited for ever. It pays a town's own prices (`creatureIn`);
  - **on the screen** (`TownTree` in `Town.tsx`; since Dec 23 it is what the town's Build button opens, "In the
    app"): three columns and seven rows (`TREE_AT`, `BRANCHES`, `NODE`: laid out by numbers, so the lines need no
    measuring), in a panel 442 px wide. A place is a button with its next level's
    name, pips for its levels, and its gold and what else it is made of, or what it needs; a pair is two
    halves of one cell. **A tap builds nothing**: it picks the place, and the bar under the tree
    (`.r-treebar`) says what it is, what it costs and what stands in its way, and has the button that
    builds it (one of a pair cannot be undone, and the places are new). The bar is always there, so the
    tree does not jump. A node's `aria-label` is what the old row's was ("Market: Needs the Town Hall II",
    "Archery Range: build for 700 gold, 5 timber"), and the tests build with `build(town, /^.../)`. Styles
    are given their units (`left: '144px'`): a bare number is not a length in this Preact;
  - **measured** (`docs/BALANCE.md`): eight large countries, a Normal ruler: its first town complete on day
    100 where it was day 52; gold in hand 2,440 on day 60 and 3,620 on day 100 where it was 6,700 and
    16,600; and 46,600 on day 140 (87,200). Timber pinches to day 60, gold to day 100, crystal piles up
    throughout (245 on day 100). The leagues did not move (Greywater 126 of 144; large 43, 0 and 29
    unfinished; huge 6, 0, 18), except the Castle against the Dwarves, 42 of 144 (48): noise, on top of a
    Castle that is the weakest of the three.
  **A new people needs**, beside what the list under "Peoples" says: seven more places with names and a
  line each (the storehouse and the three pairs), and three names for its walls' levels.
- **Kyle's notes of Dec 21** (one build, between gate 2's first and second; `docs/BALANCE.md` has the
  measurements). What is new in the rules is under "The Realm (M7)" where it belongs (a hunt; the lie of the
  land; The Way Home). The rest:
  - **sight** is 9 tiles for a hero, 12 for a town, 5 for a flagged mine and 18 for a flagged lookout (5, 7, 3
    and 11 before). It changed the rival's game more than anything since the rival was made (below), and the
    touch tests' fog (the nearest ground nobody has seen from Aldermere is x = 21 on the town's row);
  - **levels** go to 40 (`REALM.levelMax`; 12 before), which no game reaches: experience for the next level
    is still 500 times the level, and a level is still a pick of two skills, round and round the same pairs;
  - **figures** (`src/sim/battle.ts`: `FIGURES`, `battleScale`; `Entity.many`, `standing` in `state.ts`).
    When the bigger side of a battle has more than 72 soldiers, every stack of both sides is drawn up as
    `ceil(n / scale)` figures of nearly equal `many`: a figure has the health of all it stands for, strikes
    as hard as those still standing (`damage` in `step.ts`), loses them one at a time (`survivors` counts
    `standing`), and a Thunderbolt takes one soldier of it at most. Nobody is left out (staging used to stop
    at 400 a side and stand the rest off the field) and a battle of thousands costs what one of seventy
    does. A battle of 72 a side or fewer is what it was, to the checksum, and `many` is in the checksum only
    when it is more than one. Measured: the same fight at eight times the size leaves the winner up to ten
    points less of its army (what is aimed at a figure is aimed at all its soldiers) and never changed who
    won. The watched battle writes the number still standing beside each figure and says "Each figure stands
    for 5 at the most" (`.r-bscale`);
  - **the rival, a Normal one** (`L.guards`), has four new habits, each because of the sight: it takes up
    nothing within a day's march of a host in sight that would beat it in the open, but going home
    (`dread`, `shunned`); on Greywater it marches on the other town only with an army worth 600 and 120 a
    day (`campaign`; in a country the leash does that work); a town it cannot see into it comes up to
    within sight of first, and decides there the next morning (it could be at the walls from beyond its own
    sight in a day, and stormed towns held by twice what it led); and its heroes fall back from a fight that
    is going badly (stance 1). **Normal now beats Easy 129 games of 144 on Greywater Vale, where it was
    144**: 138 with the roads and the fog alone, 110 once sight was nearly doubled (Easy sits at home and
    is sure much sooner of a host it can see), and the habits won back nineteen. In a large country it
    lost none of 72 (43 won, 29 unfinished); in a huge one 6 won and 18 unfinished of 24. Between peoples
    the Castle fell to 49 games of 144 against the Saurians and 48 against the Dwarves (66 and 63), and the
    Saurians went ahead of the Dwarves (83 to 61): six of the Castle's seventeen are the rules, eleven the
    habits, no one of them the cause (each switched off alone gave 55 to 58). No price was touched: the
    balance pass is with the better creatures;
  - **three heroes on a phone**: answered with small cards that day and again the next with a row of faces ("In
    the app", above), since three cards of any size still "take up so much of the screen". An iPhone on its side
    is 340 high: it is the shortest screen the tests know;
  - **The Way Home was in the game and Kyle, with every building built, had not found it.** So a hero's
    face carries a blue mark when there is a spell to learn where it stands and it has room (`.r-lesson`; the
    scroll beside the faces carries one when the picked hero could cast The Way Home),
    and a hero that knows the spell, has the mana and is not standing in its only town has it among its
    orders (`.r-homechip`): two taps on the chip to one town, since it cannot be taken back (the second
    within four seconds), and the hero's sheet when there are several ("To Aldermere", "To Kingsbridge").
    With it a hero can have five orders: they go three across (`.r-chips.three`), never three rows.
    **When Kyle asks for something that is already there, the screen has failed to show it: mend that.**
- **The rival in a country** (`src/ai/realm.ts`; all of it left Greywater's games the same to the checksum
  until the notes of Dec 21 above):
  - `pick`: everything it might do is put forward with what it would be worth if any fight there went well
    (`top`), and a battle is worked out only for what could still be the best. It chooses exactly what it chose
    before, and a morning of thinking in a large country went from 670 ms for the two rivals to 60;
  - `fought` remembers the last 400 fights by who was seated (`FOUGHT`): a battle has no dice, so its seed
    changes nothing, which a test holds it to;
  - `looks` (generated countries only): the nearest edge of what it knows is an errand like any other, worth
    half as much again in its own home, and when it goes looking it uses the day: up to three more stops, each
    beyond what the last one will have shown (`then`, the first time the rival uses stops);
  - `held`: a place wild things hold is never ground to go and look from (the nearest unseen ground was often
    the far side of a den, and it walked into one held by twice what it led);
  - **it remembers** (build 3): `Side.met` is the rules' (each hero of the other side as a side last saw it:
    where, on what day, what it led; written by `reveal`, forgotten by whoever sees it fall, kept with the
    realm and not in the checksum). A Normal ruler in a country keeps a **leash** by it (`due`, `leash`,
    `REMEMBERS` in `choose`): a host that its garrison and walls would not turn away, last seen nearer this
    town than its own, would need so many days to be here; it goes home when that is no more than it needs
    itself, stays while the host may still be coming (twice its march and four days beyond: hosts come
    slowly), and before that takes up nothing it could not be home from in time. Over 72 large-country games
    and 24 huge: 72 won, 10 lost, 14 unfinished, where it was 68, 16 and 12. Forgetting four days after the
    host could have come saved four games and lost four others a day or two later;
  - `homeLeft` (build 2): it does not march on the other town while there is ground of its own home it has
    not looked at (at day 15 it left with a quarter of its home unseen and never came back; now both rulers
    have seen all of it by week four, and a test asks for 85% by week six); and marching through country it
    has not seen it goes on into the fog toward the town for the rest of the day (`toward`, one `then` stop).
  **Known, measured, and next:** it leaves chests behind it once its one leader has moved on; it cannot spend
  what it earns (76,000 gold unspent at day 140: a week's creatures are all there is to buy, which gate 2's
  town tree changes); two Normals in a large country mirror each other into a standoff in the heart; **a host
  it never saw still walks into its town** (four of the seven large-country games it loses: nobody watches
  the ways into its home, and one leader is all it leads); and what it remembers it does not yet use on
  Greywater Vale, where a Saurian rival still walks up to a Castle host it has seen (in a country Normal won
  all 20 fights on the road against Easy in 24 games: nothing to cure there). `docs/BALANCE.md` has the leagues.
- **In the app**:
  - the ground is painted **a piece at a time** (`paintGround(map, tx0, ty0, tw, th)`, `CHUNK` 8 tiles, `PX` 64
    pixels to a tile; `GroundSheet` in `paint.ts`), **by a worker** (`ground.worker.ts`; two where there are
    more than four cores): a huge country would be one sheet of 68 million pixels, and a piece is twenty
    milliseconds of work on a desk and several times that on a phone. What a point is goes by noise and by where
    on the map it is, and every tile throws dice of its own for every coat of small things (`dice(tx, ty, coat)`),
    so a piece is the same picture whatever is painted round it and the joins do not show. Until a piece comes back
    its place is a soft sketch of the map (`sketch`), and it fades in. What is in view is asked for first, from
    the middle out, then the ring about it; the longest unseen are let go. **The worker never waits for the page**, or a
    screen that draws slowly has its ground last of all (GitHub's machine found both, Dec 21): it holds the whole
    list, and is sent a new one when the view moves (handed out as they came back, the ground came two pieces a
    frame); and it paints every piece on one `desk` of canvases made when it starts (a canvas made in a worker may
    stop to ask the page for the graphics chip: three to a piece were 700 ms of waiting to 20 of painting). A browser with no such worker paints
    one piece a frame itself. `window.__realmView.sheet` says whether anything in view is still `wanting`; a
    screen that goes away must `stop()` its sheet, or its worker lives on;
  - a bridge lies the way its road runs; a peak just south of a pass is a low one (`propsOf`), or it hides the
    road and whoever holds it;
  - **the small map** (`smallmap.tsx`, the map button beside the menu's): the whole country as far as you have
    seen it, a dot a tile, with the names of regions found, towns, flagged mines, dens that stand (black
    diamonds), heroes, and what the screen shows; a tap goes there. It says how many regions are found and
    which the screen is looking at;
  - **the menu** is two steps: "A new realm" opens a sheet with your people, the country (`LANDS`: Greywater
    Vale, a large country, a huge country; `foothold.realm.country`, a large one to begin with) and the rival
    (`foothold.realm.level`), and Begin. The kept realm's button names its country. "Look over a map" looks
    over a country of the size last chosen;
  - links: `&country=L` or `&country=H` (with `realm=look` too); without it a link is Greywater Vale, which
    the older touch tests rely on. `playRealm(seed, days, la, lb, peoples, land)` plays in a country.
- Player-facing words: a country (Greywater Vale, a large country, a huge country); a region, by its name; your
  home country, the marches, the deeps, the heart of the realm; a way that wild things hold (a pass, a gap, a
  bridge); the map (the small one); the Tomb of Kings. Wild things: Giant Spiders, Trolls, Harpies, Wraiths,
  Giants, Wyverns, Stone Golems, Skeletons, a Lich, an Old Dragon ("an old Dragon" in a sentence); the great ones.
  A lair (by its own name: the Wolfwood, Cutpurse Keep, the Troll Caves); a band, which comes out of a lair,
  sits at the crossroads, marks a mine and takes it back; a mine that is watched; to break a band, to clear a lair.
  A town that is nobody's (Kingsbridge, Stillwater Hollow, Hammerdeep): "nobody's", never "neutral", on the screen.
  A dwelling (the Boar Pens, the Bolt Works, the Gyro Sheds, the Wolf Kennels, the Ogre Moot, the Harpy Cotes);
  Boar Riders, Bolt Throwers, Gyrocopters; creatures that serve for gold, wait there, and are hired.
  Gold, timber, iron and crystal, in that order; a sawmill, an iron mine; the Market (the Saurians' Barter
  Ground, the Dwarves' Exchange), where you give one thing and take another, by the lot.
  To go after a rival hero ("Sir Aldric is after it, and follows where it goes for as long as it is in
  sight"), to call off the hunt; a figure, which stands for several soldiers in a big battle; The Way Home.
  The lie of the land (what a scout knows of ground it has not seen).
  A town's tree; a place on it, its levels; "A town has this or its Training Ground, never both"; the
  Castle's Storehouse, Chapel, Training Ground, Muster Field, Royal Mint, Order of the Lance, Guild of
  Archers, and its Palisade, Walls and Citadel; the Saurians' Hoard Pit, Spirit Pool, Proving Ground,
  Hatching Ground, Tribute Stone, Storm Perch, Venom Lodge, and Thorn Hedge, Thorn Wall and Bone Ring; the
  Dwarves' Stockhouse, Ancestors' Shrine, Drill Hall, Clan Moot, Counting House, Engineers' Lodge, Gunners'
  Guild, and Earthwork, Rampart and Bastion; a citadel's watch.
- Tools: `npx tsx lab/_country.ts L 7` prints a country as letters with what each region holds and its ways
  (`--many=400 --quiet` draws many and says how many drafts they took); `lab/realm.ts ... --country=L` plays
  the league in countries (140 days at most in a large one, 200 in a huge; `--days=N`; a `--trace` line says
  what each ruler has as `g`, `t`, `i` and `c`); `lab/_wild.ts` sets
  the wild things against the peoples' creatures and each row of `GUARDS` against a led host.

## The look (Dec 21, 2026: the art pass; Dec 23: the second)

A painted miniature world in cinematic light, under panels of walnut and leather in gilt frames. All of it is
still made in code; the only files are three typefaces (Cinzel for names and headings, Cinzel Decorative for the
title, Alegreya Sans for reading; SIL Open Font License, bundled by `fonts.css` from `@fontsource`, precached
with the rest, fetched from nowhere). To keep to it:

- **How a picture is finished** (`toys.ts`, `finish` and `lit`). A painter lays flat colours; the box works out a
  height from them (every patch of one colour swells a little from its edges, the whole from its outline), and from
  the height the light: a warm key from the top left, cool shade, glints on steel and gold (it knows them by
  colour), shade where parts meet and at the foot. So **paint in parts**: a dark under-shape, the colour over it
  a little smaller and up to the left, a few details; not gradients. `Light` says what a thing is made of: `top`
  creatures, trees and icons, `cut` masonry, timber, rock and places, `flat` unlit, `bare` finished as painted
  (raised mountains and hills). The edge is a dark of the piece's own colours, thin.
- **Where the painters are**: `folk.ts` (`person`, `beast`, `boar`, `drake`: the bodies nearly everyone is made
  of; `tone` makes a colour darker or lighter), `bestiary.ts` (the Saurians' beasts, the Dwarves' engines, the
  stranger wild things), `places.ts` (towns, by `townStage` and walls 0 to 3, on their hill, `paintSeat`; every
  place on the map; an arrow tower), `scenery.ts` (trees, rocks, mountains), `art.ts` (which kind is which:
  `paintCreature`, `paintHero`; artifacts and spells), `icons.ts` (`icon('anvil')`: what the panels are dressed
  with), `portraits.ts`, `palette.ts`, `noise.ts` (looks only). **`REACH` in `art.ts` is how far each creature's
  picture reaches, measured from the paint**: measure it again when a creature is repainted, or it is cut off.
- **A town's valley** (`townscape.ts`, `townview.ts`). `CASTLE`, `SAURIAN` and `DWARF` are lists of painters by a
  place's number (`TB`), each standing on (0, 0) and building from the same parts (`framed`, `gable`, `delve`,
  `hut`, `stall`, `menhir`...), with `Marks` for what moves on it (flags, smoke, fires, windows, glows). `PLOT` says
  where each place stands and how big a tile is there, the same for every people; `reachOf` how far its picture
  reaches (measure it again if one grows, or its roof is cut off). `AIR` is the light each people lives in. The land
  and what stands are painted once onto sheets (`compose`: the back, the front, the near grass, the sky), only the
  living things are drawn each frame, and beyond either end the land is drawn again turned round. A new people needs
  nineteen painters, a rampart and an `AIR`; a new building a plot. `node lab/gallery.mjs out.png castle 82` (or
  `saurian`, `dwarf`) lays a people's places out on a sheet.
- **The ground** (`paint.ts`) is colours worked out at 22 points to a tile and then **turf at full size**: a square
  of blades, ripples, dry stalks or grit for each country and for roads (`turfOf`), laid through a mask of where that
  country is. About twice the work of before to a piece; the masks are kept to the part of a piece that has any.
  `fieldsOf` tills a few plots about each town, and `paintBrush` (in `scenery.ts`) puts bushes, ferns, stumps and
  mushrooms on open ground, never beside a place. A morning's light is nearly white (`HOURS`): it was amber, and
  since every order is given in the morning the whole map was seen through it, and snow was grey.
- **The small map** (`smallmap.tsx`) is a page of an atlas: parchment, washes of colour as far as you have seen,
  ranges and woods in ink, rivers and roads with their corners walked off, towns as little keeps.
- **Portraits** are the one thing not lit by the box: each is painted whole onto a square, airbrushed
  (`soft`: a blurred shape is a shadow cast from off the canvas; canvas filters are not in every Safari), hair
  strand by strand. `Face` is what makes one person not another. A new class needs its case, a new hero its line.
- **The map** (`draw.ts`): soft cast shadows (`stand`), and `glow` for whatever shines, which is added after the
  hour's light so that windows and fires burn at dusk. `sky.ts` is the air: cloud shadows, light on water, what
  drifts (seeds, snow, leaves, fireflies), birds. `marks.ts` is flags, poles and halos, which battles use too.
- **Fog is an old map** (`fog.ts`): burnt-edged parchment with the lie of the land sketched on it in ink:
  mountains, woods and water, which a scout knows (Dec 21) and roads are planned by. **Never a place, a road, a
  bridge, a hero or a name**: those are for finding out. The small map tints its unseen country by the same rule.
- **A battle** (`battleview.ts`) is fought in a clearing of the country it was met in (`clearing`: looks only).
  Sparks, embers and dust are `spray`; `shake` for what is heavy. A soldier's bar shows while it is being hurt and
  fades; a hero's stays. **Nothing in it may flicker** (Dec 22; measured frame by frame, seven seconds of a battle
  of hundreds: soldiers turned left and right and back 748 times and changed places front and back 632). So: every
  pose is painted before the first frame (`warm`; a picture not painted yet is nothing at all for a frame); one
  figure is drawn before another until it stands a quarter of a tile behind it; a face turns only for a real walk
  the other way or a target well to that side, and not twice in 420 ms; walking and standing are eased; a wound
  lights a soldier once in a while and never the whole screen; the more blades in the air the fainter each
  (`busy`); and everything goes by the frame's own time (`clock`), never `performance.now()`. **Nothing in it feeds back into the fight**: `Math.random` is allowed there and nowhere
  the rules can see.
- **Panels** (`style.css` has the colours and the buttons, `realm.css` the panels): dark plates with a gilt edge;
  one gold button to a screen, the one it is about (`.r-go`, `.r-next`, `.r-build`, `.begin`); light text on dark,
  Cinzel for names, Alegreya Sans for the rest, lining figures. `dress()` hands the styles their icons and the
  leather's grain. What is said over the map is a band of dark with a gold line (`.r-toast`); a morning opens
  with the day's name (`.r-dawn`).
- **Nothing that opens is scaled** (a button would be under 44 px for a moment, and the touch tests see it), no
  animation moves `left` or `top` (each frame would lay the page out again), and anybody who asks their phone for
  less motion gets none of the drifting, shaking or sliding (`STILL`, and the media query).
- **What a frame may cost.** The canvas is drawn at two pixels to one at the most (`SHARP`); a morning in which
  only flags move is drawn at half the frames, and behind an open sheet at a tenth (`tick`). The box is `patient`
  on the map: while a pinch lasts it only stretches what it has, and paints sharp pictures when the fingers rest.
  New pictures come a few to a frame. Found the hard way: at three pixels to one, the touch tests here took more
  than twice as long, and that is a phone's battery. **The touch tests' own time is the measure**: the first of
  them (a morning, a day and dusk) takes nine seconds on this machine, which has no graphics chip.
- `node lab/gallery.mjs out.png folk 170` lays finished pictures out on a sheet (sets: `folk`, `folk2`, `folk3`,
  `faces`, `town`, `place`, `land`, `icons`); `node lab/screens.mjs outdir` takes the title, the menu, a day, dusk,
  dawn, a town, the small map, three heroes and a skill to pick (`W=740 H=360` for another size). Both want the dev
  server on port 5199 (`npx vite --port 5199`) and `CHROME`. **Look before you ship.**

## The battlefield (`src/sim`)

- `src/sim` is pure and deterministic: no DOM, no `Date`, no `Math.random`, no floating-point results kept in
  state. Positions are whole sub-units (`TILE` = 256 per tile); distances use `isqrt`. Nothing in it may call
  `Math.sin`, `cos`, `atan2` or anything else that can differ between devices. The same setup must give the
  same `hash` everywhere.
- It is fair to both ends of the field, exactly: the same two armies with their seats swapped fight the same
  fight turned half a circle, to the tick and the last soldier (`battle.test.ts` holds it to that for led
  armies, companies and walls). What keeps it so, learnt the hard way in the old games:
  - while units are being moved, a unit reads another entity's `px`/`py` (where it stood when the tick's moves
    began), never its `x`/`y`; pushes are summed into `qx`/`qy` and applied afterwards;
  - anything laid out by offsets (formation slots, the way stacked units part) is turned half a circle for
    side 1 (`turned(g, owner, x, y)`);
  - a point exactly on the line between tiles belongs to no fixed side: `blockedAt` and `onLayer` ask every
    tile it touches, `tileToward` picks by where the walker is heading; never `Math.floor(x / TILE)` for a
    decision. Nothing is stood exactly on such a line (a battle's ranks are offset for it);
  - averages and scaled points are rounded away from the middle of the map (`centroid`), never with
    `Math.round`;
  - ties are settled by position (nearer the walker, then nearer the middle of the map), never by the order a
    loop happens to scan in, and never by comparing the ids of units on different sides;
  - when two sides hurt one thing on the same tick, the kill goes to the side that did the most harm (`land`).
  The Realm's own rules follow the same habits: ties turned for side 1, and contested ground given to neither.
- What a battle uses: `battle.ts` (staging, `survivors`), `step.ts` (movement, `acquire`, `damage`, `aura`,
  `mend`, `seek`, `accounts`), `state.ts`, `nav.ts`, `fog.ts` (a battle sees everything), `data.ts` (`DEFS`:
  every unit's numbers; `RULES`, `LEADERS`, `SKILLS`). Balance numbers live in `data.ts`, never in code paths.
- A hero on the field is modest at level 1 and grows (`LEADERS`, `heroHpPer`, `heroDmgPer`); every weapon does
  a hero its plain harm whatever its class; and `acquire` aims at a hero last (five tiles' handicap), or a
  melee hero soaks a whole army's fire. Each was the answer to a measured failure in the old game: do not make
  a hero a strong fighter at level 1, or a target like any other, without measuring again.
- **Still in `src/sim`, and dead for now:** everything the old games needed that a battle does not. Workers,
  Blocks and Batteries, buildings and building, research and tiers (`tech.ts`), the Dino Pack's eggs and
  nesting ground, camps and Watchtower flags, Frenzy's bases, Collectors, abilities and overtime (`frenzy.ts`),
  the old maps (`map.ts`), and the `Command`s that drove them. Nothing calls them, and nothing tests them
  since the toy box came out. They are left in place because the peoples of gate 4 are made of their units:
  the Saurians are the Dino Pack's (`K.Raptor` to `K.Rex` and `K.Alpha`) and the Dwarves the Green Army's
  (`K.Bayonet`, `K.Trooper`, `K.Lancer`, `K.Tank`, `K.Mortar`, `K.Jugger` and `K.Captain`), all alive again;
  `K.Runner`, `K.Flak` and `K.Gunship` wait for dwellings on the map. Their numbers were tuned against each
  other over six milestones: `lab/matrix.ts` still sets them against each other at equal cost. The rest
  (workers, buildings, research, Frenzy) can be cut when gate 4 closes.
- `src/app/toys.ts` (`ToyBox`, `Pen`) finishes every picture the Realm paints: flat colours in, a lit sprite
  out ("The look"). `src/app/sound.ts` makes every sound in code (Web Audio; no sound files), started by the first tap; the
  Realm still borrows the old game's voices.
- Nothing is fetched at runtime and there are no art or sound files (three typefaces are bundled). Every control is at least 44 px
  (`noSmallButtons` in the e2e suite, on three screen sizes, the smallest 740 by 360).

## Checks before a build goes to Kyle

`npm run typecheck && npm test && npm run build && CHROME=... npm run e2e` (**build before e2e: the suite
serves `dist`**), then `npx tsx lab/realm.ts 72 1 0`, `72 0 1` and `12 1 1` (forty seconds each since the rival
stopped fighting every battle it knew of every morning: twelve games between Normal and Easy were too few to
see a change of a few games in a hundred), `36 1 0 --country=L`, the same with `--first=36`, and
`24 1 0 --country=H` when anything a country, the wild things or the rival in one is made of has changed
(three minutes each; 36 games in countries are too few to see anything by), `npx tsx lab/_wild.ts --rows` and
`3000 --new` when a wild thing's numbers or a row of `GUARDS` have, and, when anything a
people is made of has changed, `72 1 1 --peoples=dino,knight` and `--peoples=knight,dino` and the same for each
other pair (`green` is the Dwarves; two minutes each, two at a time on two cores and no more), and
`npx tsx lab/_peoples.ts`, the open fights that prices are set by. A build that leaves the Castle's games the same to the checksum (compare
a few games' `hash` with the commit before) need not play the Castle's league again. The unit tests take
twenty seconds and the touch tests about twenty minutes (99 runs; over the ten-minute limit of a command
in the foreground, so run them in the background to a log and poll it). Look at the screen, too: start the dev
server and take screenshots with a short Playwright script (the look is half of what the Realm is; `lab/screens.mjs` and `lab/gallery.mjs` do it). Results go
into `docs/BALANCE.md` and the end of the design doc's tab for the milestone (now the Deep Realm's). Then confirm the deploy landed (the built
bundle carries the commit in the menu's build line). Outcomes swing on small things: judge a change to the
rules or the rival by a league run on the same seeds before and after, never by a handful of games.
