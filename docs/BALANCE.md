# Balance report: M7 · The Realm, after Kyle's first notes (Dec 13)

Kyle passed gates 1 and 2 on Dec 13 with four notes: a hero should be able to use all of its movement every
day, exploring round a corner in the fog included; two heroes should be able to stand in a town at once; could
heroes be grouped; and two heroes sent past each other stuck. This build answers them (roads with stops, roads
into the fog, heroes that share a tile, travel together and fight side by side), and the lab was run again on
the same seeds.

| 12 games each | Side 0 wins | Side 1 wins | Unfinished at day 70 | Days a game | Before |
|---|---|---|---|---|---|
| Normal against Easy | 12 | 0 | 0 | 30 | 12 to 0, 25 days |
| Easy against Normal | 0 | 12 | 0 | 30 | 0 to 12, 26 days |
| Normal against Normal | 5 | 6 | 1 | 47 | 8 to 4, 39 days |
| Easy against Easy | 3 | 4 | 5 | 53 | 4 to 8, 41 days |

- **Nothing about who beats whom has moved.** Normal still beats Easy every time from either end. Games run a
  few days longer because a road is now planned as the side knows the country, the fog counted as passable
  ground a little slower than a meadow, and a rival's hero sometimes tries a way that turns out to be shut.
- **The rules are fairer between the two ends of the map than they were, and the lab found out why they
  weren't.** Arrivals at a place used to be taken in the order the rules happened to look at the heroes. When
  two rivals reached the Great Bridge on the same tick, the first fought the wild things alone and the second
  then met it, tired, with a whole army: with the new roads that happened in every game between two Normals,
  and side 1 won 12 of 12. Now ground that both sides reach for on the same tick is given to neither: they
  fight each other for it first, and whoever is left goes on. Between Normals it is 5 to 6.
- **Two Easy rivals now shadow each other.** Easy's own taste is faint, so two of them play almost the same
  game from the two ends, meet in the middle with the same army, fight to nobody's win, and do it again: 5
  games of 12 are unfinished at day 70. That is the mirror the report below already describes, no longer
  hidden by the unfairness above. A person does not play Easy's game back at it, so it does not arise in play.
- **The rival does not use the new roads yet.** It still names one place a hero a morning and leads one hero.
  Two ways of having it walk on after an errand were tried in the lab: the wide one (on to the next best thing
  that needs no fight) lost 11 of 12 to Easy, because a hero that walks on from its own town the day it gets
  home is never there in the morning for the recruits; the narrow one (only what it could also reach that
  day) never came up in 12 games. So a player who chains stops and walks the fog now gets more out of a day
  than the rival does. That makes Normal a little easier than it was; a rival that plans whole roads belongs
  to gate 4's "an opponent worth beating".
- The toy box is untouched again: the 27 checksums of `lab/hashes.ts` are the same before and after (only the
  battlefield's way of standing an army up changed, and only battles use it).
- Checked: 175 unit tests (21 of them the Realm's, 6 of those new: a road into the fog that starts no fight; a
  place that turns out to be a lake; a road with stops; two heroes sharing a town, passing on a road,
  travelling as one and fighting side by side; a town defended by two heroes and its garrison; two rivals
  reaching for one bridge), and the Realm's screens on three sizes of phone (8 tests each, 2 of them new).

# Balance report: M7 · The Realm, gates 1 and 2 (Dec 13)

Measured on Dec 13, 2026 with the Realm's own lab (`npx tsx lab/realm.ts`): the rival in both seats on
Greywater Vale, no screen attached. This is a first cut of a new game's numbers, not a tuned one: nobody but
the rival has played it yet. What follows is what the numbers are, why, and what the lab says of them.

**The toy box is untouched.** The rules engine gained a battle mode and four wild creatures for the Realm's
fights; the 27 checksums of `lab/hashes.ts` are the same before and after (the twelve of the Green Army and
the Dino Pack, and the fifteen with the Castle Knights), so Classic and Frenzy play exactly as they did and
the report below this one still stands for them.

## How long a game is, and who wins

| 12 games each | Side 0 wins | Side 1 wins | Unfinished at day 70 | Days a game |
|---|---|---|---|---|
| Normal against Easy | 12 | 0 | 0 | 25 |
| Easy against Normal | 0 | 12 | 0 | 26 |
| Normal against Normal | 8 | 4 | 0 | 39 |
| Easy against Easy | 4 | 8 | 0 | 41 |

- A Normal rival beats an Easy one every time, from either end of the map, in three and a half weeks. That is
  the game's length when one side plays clearly better: the design asked for three to five weeks.
- Two rivals of the same level take five to six weeks. Neither end of the map is the better one: side 0 won 8
  of 12 between Normals and side 1 won 8 of 12 between Easys. (Two rivals of the *same mind* are exact mirror
  images of each other, day for day, which a test holds them to; they cross by different bridges, take each
  other's towns, and never finish. The league gives each its own taste to keep them from that.)
- A typical game between Normals: both sides spend two weeks on their own half (the free mine and chest on day
  1 to 3, the guarded ones as the army grows), an outer bridge is cleared about day 14, the Great Bridge about
  day 17, and the heroes first meet in the third week. Whoever wins that fight usually wins the game, a week or
  three later, when it is strong enough for the walls.
- A game costs the lab one or two seconds; a rival's morning is a few thousandths of a second on a phone.

## The numbers, and why

| | |
|---|---|
| A day's march | 1,500 movement: 10 tiles of open ground, 15 of road; woods cost half as much again, rough ground a third more |
| Income | a town 300 gold a morning, 600 with a Town Hall II (2,000 gold), 900 with III (4,500 and 4 crystal); a gold mine 150; a crystal mine 1 crystal |
| Start | 1,500 gold, a hero with 8 Swordsmen and 5 Archers, a week's Swordsmen to recruit |
| Creatures (gold, growth a week) | Swordsman 70, 8 · Archer 80, 6 · Pikeman 110, 5 · Knight 320, 3 · Catapult 380 and 1 crystal, 2 · Dragon 1,100 and 3 crystal, 1 |
| Buildings | from the Tavern at 600 to the Dragon's Lair at 5,000 and 8 crystal; about 27,000 gold and 26 crystal for all of it |
| Wild things | 8 Goblins over the first chest, up to 4 Ogres, 12 Brigands and 8 Wolves on the Great Bridge; each stack grows 12% a week |
| A chest | 400, 800 or 1,500 gold, or 300, 600 or 1,200 experience |
| A hero's level | 500 experience times the level; a hero learns the worth of what its army brings down |

- **Gold is meant to be short.** The first cut paid 500 a morning from the town and 250 from a mine, and by
  the fourth week a rival sat on 60,000 gold with nothing to spend it on: there are only so many buildings
  (one a day) and so many creatures (by the week). At 300 and 150, with dearer creatures and buildings, a
  rival's treasury stays under a few thousand until the fifth week, and a full week's creatures (about 4,400
  gold) is more than a week's income until the second Town Hall. Whether that feels tight or just slow in the
  hand is for Kyle to say.
- **Crystal gates the second half of the list.** A side's one crystal mine is guarded (8 Brigands and 8
  Goblins), and clearing a bridge pays 2 or 4. A rival that leaves its crystal mine too long stalls at Pikemen;
  the opponent now values it at nearly three gold mines.
- **The first army beats the first five guards and loses to the sixth.** With 8 Swordsmen and 5 Archers a hero
  takes the tier-0 chests without loss, loses four Swordsmen to ten Wolves and eight Brigands, and loses
  everything to two Ogres and fourteen Goblins. The Great Bridge wants an army of about 5,000 worth; a
  Normal rival gets there about day 17.
- **Battles are short**: four to ten seconds for a small one, half a minute for forty a side, at the pace the
  screen shows them. An exact mirror battle ends with nobody standing, which is the engine's fairness showing.

## What the lab can't say yet

- Whether the days are a good length to play. A morning is as long as the player makes it; a day is about ten
  seconds on the screen, three with Hurry.
- Whether a human finds the Normal rival a match. It forecasts every fight before taking it, never takes one
  it would lose, and keeps a home guard; but it leads one hero, does not use the fall-back stance, and does not
  wait for the player to clear a bridge and then strike, which a person will.
- Whether the first clash deciding the game is right. A beaten hero is back in two days with nobody under its
  banner, and creatures grow only by the week: the loser of the big fight rarely recovers.

# The toy box: Balance report: M6 · The long game, chests and camps (Dec 12, night)

Measured on Dec 12, 2026 with the bot lab: the computer opponent in every seat, no screen attached. Kyle played
the builds below and said the camps were worth the fight and the chests were not, and that camps got in the way
of expansions when they should be objectives of their own. This build answers both, and they are rules, so
every Classic checksum changed on purpose and everything was measured again. Frenzy is untouched: three rounds
give the same checksums as before and `lab/fairfrenzy.ts` finds every corner fair.

What changed:

- **Chests.** A small chest holds 350 Blocks and 100 Batteries (150 and none before), a middle one 750 and 350
  (250 and 150), a big one 1,500 and 750 (500 and 300).
- **Camps.** No chest stands within 18 tiles of a base site, and a test holds every map to it. Three camps
  stood too near and moved: Twin Ridges' small camp, from beside the third base out onto the plain; Crossroads'
  small camp, from beside the Natural to the open ground west of the middle; and Crossroads' Watchtower camp,
  from the side of its tower that faces the Rich base to the other. The rest already stood clear and stayed.
- **New units fall in for every side.** Since the controls build a player's new units walk to their army's
  hero; now the opponent's do too. One rule for everyone.
- **The Green opponent goes for its first two camps sooner**: with an army worth 450 and 1,200 (600 and 1,500
  before). With chests this size it can afford to, and it falls behind if it waits.

## The headline: at the limit on Twin Ridges, and the maps have moved apart

| The Dino Pack wins, as the opponent plays both sides, 216 matches each | Builds 2 and 3 | This build |
|---|---|---|
| Twin Ridges, the headline's seeds | 52% | **55%** |
| Twin Ridges, a second set of seeds | 51% | 56% |
| Three Roads | 53% | 57% |
| Crossroads | 55% | 49% |
| Twin Ridges, every plan forced against every other | 61% | 64% |
| Median length on Twin Ridges, as played | 9:11 | 8:48 |

The target is that neither faction wins more than 55% of the headline: met, with nothing to spare, and the
second set of seeds sits a point over. Three Roads is two points over the same line and Crossroads has come
back from it, so across the three maps the Dino Pack wins 54% where it won 53%. Twin Ridges and Three Roads are
the figures to bring down next.

## What moved it, and what did not

Each row is the headline's 216 matches on Twin Ridges, on the same seeds.

| Tried | The Dino Pack wins |
|---|---|
| Builds 2 and 3, as shipped | 52% |
| The camps moved, the chests filled, new units falling in for every side | 58% |
| The same with the old, small chests | 58% |
| The same without the opponent's units falling in | 61% |
| The same, and the opponent leaves alone any camp more than 30 tiles from its halls | 64% |
| The Green opponent takes its small camp at 450 | 56% |
| And its middle camp at 1,200: this build | **55%** |

- **Where a camp stands matters more than what is in it.** Moving one small camp on Twin Ridges was worth six
  points to the Dino Pack, and the size of the chests nothing. On Three Roads the small camp was tried on the
  middle road and took the Dino Pack from 53% to 61%, so it went back where it was (57% with the rest of this
  build). Why the old places suited the Green Army is not pinned down. It was not camps drawing soldiers into
  fights nobody chose: the harm done to camps that were never taken is small before and after.
- **Camps help whoever takes them.** An opponent kept from far camps hands them to the Dino Pack, whose early
  third base is near enough to count as home. So the answer was for the Green opponent to go sooner.
- **Falling in is worth about three points to the Green Army**, whose reinforcements used to gather where the
  army had been.

## Camps and chests in play

Between two opponents (72 matches on Twin Ridges): 0.9 of the two small camps are taken a match, the first at
about 5 minutes; 0.4 of the middle ones, at about 6; the big ones hardly ever. Chests now bring a Green Army 521
Blocks and Batteries a match and a Dino Pack 354 (244 and 137 before), and flags 104 and 21. The opponent still
only goes for what is on its own half with an army that has nothing else to do, so a player will mostly find the
camps standing, and a small chest is now worth nine Troopers where it was worth three.

## The rest of the checks

| Check | This build | Against target |
|---|---|---|
| Fair to both sides | 54 mirrors (each plan of each of three factions on each map) stay a mirror for 15 minutes, with the camps in their new places and every side's new units falling in; 27 seat-swapped matches are the same match | Met |
| The Castle Knights | 46% of 108 against the Green Army (51% before) and 28% of 108 against the Dino Pack (28%) | Met against the Green Army; not met against the Dino Pack, as before |
| No best plan | Green mirror: Fast expand 88%, Rush 15% (3% before). Dino mirror: Pack hunt 88%, Big nest 70% | Not met, as in M4 |
| No one-trick wins | All Lancers win 56% against a Green opponent and 22% against a Dino one; all Troopers 58% against a Dino one and 28% against a Green one; every other one-unit build 22% or less | Not met for the same two, as in M4 |
| Levels | Normal beats Easy every time; Brutal beats Hard 69% to 81%; Hard against Normal 38% to 56% | Not met for Hard, as in M4 |
| Counter table | `lab/matrix.ts` prints exactly what it printed for the fourth build | Met |
| Phone speed | Both sides at full supply: a tick of the rules takes 0.43 to 0.60 ms (median), the worst in twenty 1.9 to 4.5 ms; a Frenzy brawl 0.22 ms | Inside budget (100 ms); true frame rate needs a real phone |
| Frenzy unchanged | Three rounds give M5's checksums; `lab/fairfrenzy.ts` finds every corner fair | Met |
| Tests | 154 unit tests, one holding every camp 18 tiles from every base site and one for new units falling in; 168 runs of the browser suite across three screen sizes | Met |

The Castle Knights' mirror league and ladder were not run again for this build.
# M6 · The long game, the controls Kyle asked for (Dec 12, evening)

This build changes how a player commands, and nothing the lab measures. New units join Army 1, or the army
chosen in Groups, and walk to its hero (a side that has sent a `rally` has its new units fall in; the opponent
never sends one). All picks up every army, the Reserve and the heroes for one order. `lab/hashes.ts` prints the
same 27 checksums as the fourth build, so every opponent-against-opponent match is the match it was, and every
figure in the reports below stands as written. Checked here: 154 unit tests, with one for the new rule (a side
that says where its new units go has them fall in; one that never says gathers them as before), and the browser
suite on three screen sizes, with a test for All and one for the choice of army.

Still being measured, and not in this build: fuller chests, and camps moved away from the base sites. With the
camps moved, the Dino Pack takes 58% of the headline's 216 matches on Twin Ridges, up from 52% on the same seeds.
The size of the chests makes no difference to that (58% with the old chests in the new places); letting new
units fall in for the opponent too is worth about three points to the Green Army (61% without it); and an
opponent that leaves far camps alone does worse still for the Green Army (64%). Why the old places suited the
Green Army is not yet understood. It has to be understood and put right before those two changes ship.

# M6 · The long game, fourth build: the Castle Knights, a first cut

Measured on Dec 12, 2026 with the bot lab: the computer opponent in every seat, no screen attached. This build
adds a third faction to Classic and changes nothing else. `lab/hashes.ts` prints the same twelve checksums for
the Green Army and the Dino Pack as builds 2 and 3 did, so those two play each other and themselves exactly as
before and the report below this one stands as written; only the Castle Knights' own pairings are new. Checked
for them: `lab/fair.ts` with their mirrors and seat swaps in, `lab/_headby.ts 108` for each pairing,
`lab/league.ts 12 1 knight`, `lab/levels.ts 8 --factions=knight`, `lab/matrix.ts`, `lab/speed.ts` and
`lab/hashes.ts`.

**One target is missed, and by a long way: the Castle Knights win 28% of their matches against the Dino Pack.**
The build goes to the gate all the same, as a first cut, because the faction's look, its roster and how it
feels under two thumbs are Kyle's to judge and cannot be judged from a branch. The miss is the next work on it.

## The headline

| Twin Ridges, as the opponent plays both sides | The Castle Knights win | Target: 45% to 55% |
|---|---|---|
| Against the Green Army, 108 matches | **51%** | Met |
| Against the Dino Pack, 108 matches | **28%** | Not met |
| The Green Army against the Dino Pack | Unchanged, match for match: the Dino Pack 52% of 216 | Met |

**Against the Green Army** they are even on the whole and uneven inside. By their own plan: Outriders 83% of
18, Dragon flight 73% of 22, Two castles 65% of 34; Cavalry charge 5% of 19, Stronghold 10% of 10, Sally 0% of
5. Lancers stop Knights, so the plan built on Knights fails, and Turrets stop a Sally, which is why the opponent
seldom picks one there. By the Green Army's plan, they lose to its two greedy ones (Fast expand 33% of 18,
Raider 19% of 27) and beat the rest. By length: 60% of the 10 matches under eight minutes, 52% of the 81
between eight and twelve, 41% of the 17 that run longer.

**Against the Dino Pack** the whole gap is two plans. A Big nest beats them 18 times in 18 and a Pack hunt 27
in 27; against the Dino Pack's other four plans they win 48% of 63. By their own plan: Sally 42% of 57, Two
castles 17% of 23, Outriders 12% of 17, the other three 0% of 11. By length: none of the 25 matches under eight
minutes, 27% of the 59 between eight and twelve, 58% of the 24 that run longer. If they are still standing at
twelve minutes they are the favourites; the trouble is getting there against a swarm that is twice their army
at five.

## What was tried, and what it showed

Five rounds, each measured on the same 108 seeds for each pairing.

| Round | What changed | Against Green | Against Dino |
|---|---|---|---|
| As first built | | 44% | 26% |
| 1 | A Castle shoots nearly as hard as a Bastion; Pikemen only for armour; more Swordsmen; an earlier Stable | 41% | 17% |
| 2 | Knights trample; a Stable first on every path; Stables choose before Garrisons spend; plans weighted by foe | 52% | 27% |
| 3 | A Swordsman's blade catches those pressed close; a Mill with the first Garrison and a Stable before the second Castle | not measured | 30% |
| 4 | Against a Dino Pack: no Pikemen for Volcanoes, three Swordsmen to an Archer, mostly Sally | 45% | 28% |
| 5, this build | Swordsmen charge; the standard openings as they were before round 3; one more Bastion against a Dino Pack | **51%** | **28%** |

What the rounds say:

- **It is not the pieces' numbers.** In equal-cost fights on open ground the Castle Knights' foot beats both
  other factions' handily (twelve Swordsmen and eight Archers against eighteen Troopers and four Lancers: 65% of
  their worth left), and with the cleave it beats twice its number of Raptors. An army of nothing but Swordsmen
  beats the Dino Pack's Normal opponent 56% of the time and one of nothing but Archers 63%, both better than the
  full opponent does. The cleave turns an equal fight against Raptors from a loss into a rout, and moved the
  headline three points.
- **It is holding a second base at five minutes.** The Green Army beats the Dino Pack's two greedy plans only
  with a Fast expand of its own (67% in the forced table). In a traced match it stands at its second base at
  5:40 with some thirty Troopers and Lancers and three Turrets, and trades three for one. The Castle Knights'
  Two castles on the same seven seeds won none with the same build (no tech before 5:00) and one once its
  Swordsmen could charge, where the Green Army wins four (`lab/_scan.ts`). Shooters hit a swarm as it arrives;
  a line of swords has to go and meet it, away from its walls.
- **Tech earlier made it worse.** A Mill with the first Garrison and a Stable before the second Castle cost them
  seven points against the Green Army (a Dragon flight went from 68% to 36%) and won nothing against the Dino
  Pack. Undone, and the seven points came back.
- **More Archers made it worse**: against a swarm of twice the size they are the first to fall. Undone. Volleys
  from Castles and Bastions made matches longer and won none. Not kept.

Where the work goes next: what the Castle Knights have at home at five minutes (Archers behind Bastions that
count, or a cheaper way to wall a second base), and their two losing plans against the Green Army.

## The rest of the checks

| Check | This build | Against target |
|---|---|---|
| Fair to both sides | 54 mirrors (each plan of each of three factions on each map) stay a mirror for 15 minutes; 27 seat-swapped matches, nine of them with the Castle Knights in, are the same match | Met |
| Nothing else moved | The twelve Green Army and Dino Pack checksums are those of builds 2 and 3; Frenzy has no Castle Knights and is untouched | Met |
| Levels | Normal beats Easy every time; Hard beats Normal 63%; Brutal beats Hard 94% | Met |
| No best plan | Their mirror: Outriders 83%, Two castles 78%, Dragon flight 62%, Cavalry charge 45%, Stronghold 26%, Sally 5% | Not met, in the way the other mirrors are not |
| Matches that end | 4 of the mirror's 108 are not over in 30 minutes: two sides of Castles and Bastions can sit each other out. Against the other two factions every match ends | Not met in the mirror |
| No one-trick wins | Against their own Normal opponent, all Archers win 38% and all Swordsmen 31%; all Pikemen and all Knights 13% or less. Against a Dino opponent all Archers win 63% and all Swordsmen 56% | Not met for those two, in the way Troopers are not |
| Counter table | Rules tests pin the pairings: Swordsmen beat Raptors and lose to Tanks; Pikemen beat Tanks and Horns; Knights run down Troopers, Raptors and Spitters and lose to Lancers, Pikemen, Tanks and Horns; Archers shoot up | Met |
| Phone speed | `lab/speed.ts` has no full-supply match of Castle Knights yet; its Green Army and Dino Pack matches run as before (0.41 to 0.72 ms a tick). The Castle Knights add no rule heavier than the splash Tanks already have | Inside budget; to be measured for them |
| Tests | 153 unit tests; 165 runs of the browser suite across three screen sizes, with the same-match check for the Castle Knights against the Dino Pack | Met |

# M6 · The long game, second and third builds

Measured on Dec 12, 2026 with the bot lab: the computer opponent in every seat, no screen attached. The two
builds go to the gate together and were measured as one. The full set of checks was run on the third build's
code: `lab/fair.ts`, `lab/factions.ts 12` (and 6 seeds on Three Roads and on Crossroads, then 216 matches on
each), `lab/league.ts 12` for both mirrors, `lab/levels.ts 8`, `lab/matrix.ts`, `lab/speed.ts`, `lab/hashes.ts`,
`lab/fairfrenzy.ts` and `lab/frenzy.ts 12`. The second build's own headline was measured on the same seeds on
the way, so each build's part in what moved can be told apart.

What changed, at Kyle's asking (Dec 11: "neutral mobs, heroes, control points"; Dec 12: "Pick between 2 skills
at each level"). **Build 2, the map**: camps of tin guards stand over toy chests, and the side that clears one
takes its Blocks; a Watchtower held alone for a while flies that side's flag, which shows the country around it
and pays a little every half minute. **Build 3, depth**: a hero picks one of two skills at each level, seven
picks in all, every one passive; a Headquarters is raised to Tier 2 and Tier 3, and the bigger buildings and the
later research wait for the tier; there are eight more things to study, fourteen a faction. The opponent goes
for the camps and Watchtowers on its own half when its army is idle at home, picks its skills by its plan, and
studies each tier a little ahead of the building that waits for it. Frenzy did not change (Kyle put it on hold
on Dec 12): three Frenzy rounds give the same checksums as before and `lab/fairfrenzy.ts` finds every corner
fair, so Frenzy's figures (further below) stand. Classic's twelve checksums changed on purpose.

## The headline: three points nearer even on Twin Ridges

| | Build 1 | Build 2 | Builds 2 and 3 |
|---|---|---|---|
| The Dino Pack wins, as the opponent plays both sides (Twin Ridges, 216 matches) | 55% (118) | 52% (113) | **52%** (112) |
| The same on a second set of 216 seeds | 52% | 52% | 51% |
| The same, every plan forced against every other | 67% | 61% (132) | 61% (132) |
| Three Roads, as played, 216 matches | 47% | 45% | 53% |
| Crossroads, as played, 216 matches | 46% | 45% | 55% |
| Median length, as played, Twin Ridges | 9:11 | 9:13 | 9:11 |
| Matches not over in 30 minutes, in all of the above | 0 | 0 | 0 |

The target is that neither faction wins more than 55% of the headline: met, with three points to spare on the
headline's own seeds and four on a second set (51% of 432 across both; 53% in build 1). The move on Twin Ridges
came with build 2, the camps and flags, and build 3 left it there.

The two newer maps went the other way with build 3: eight and ten points toward the Dino Pack, from the Green
Army's side of even to the Dino Pack's, and Crossroads now sits at the limit. `factions.ts 6` on its six seeds
gave 54% on each. Matches on those maps run longer (a mean of 11 minutes on Crossroads against 9 on Twin
Ridges), and in a longer match the Dino Pack gets more out of the new tiers: on Crossroads it finishes 1.8
levels of Claws and Hide a match to the Green Army's 0.8 of Weapons and Armour, and 6.2 other studies to 4.3.
That is the figure to watch in the next build.

## Tiers, skills and the plans

Tiers arrive where the old buildings did. In six traced matches a side reached Tier 2 between 3:02 and 5:37 and
Tier 3 between 6:58 and 10:30, and the median match is as long as it was (9:11). The opponent picks a hero's
skill the moment it is offered.

The Dino Pack's win rate by its own plan, as played on Twin Ridges: Stampede 69% of 35, Big nest 72% of 39, Horn
charge 45% of 40, Sky raid 14% of 36, Pack hunt 76% of 29, Den 41% of 37. With every plan forced against every
other (216 matches, 6 to a cell), by the Dino Pack's plan: Stampede 72%, Big nest 81%, Horn charge 47%, Sky raid
39%, Pack hunt 83%, Den 44%; and against each of the Green Army's: Rush 33%, Fast expand 39%, Armour push 72%,
Air raid 69%, Raider 61%, Fortress 92%. The shape is the one earlier builds had: a rush beats everything but
the two greedy plans, which only a Fast expand answers.

## Camps and flags in play

Between two opponents (72 matches on Twin Ridges, 9.5 minutes a match), of each tier's two camps: 0.9 of the
small ones are taken a match, the first at about 5 minutes; 0.4 of the middle ones, at about 8; 0.1 of the big
ones, at about 12. Chests are worth 137 Blocks a match to a Dino Pack and 244 to a Green Army, and flags pay 42
and 111: small beside what a base brings in, and more to the Green Army, which keeps an army at home longer and
so runs more errands. The opponent only goes for what is on its own half, and only with an army that has
nothing else to do, so a player who wants the camps will mostly find them standing.

## The rest of the checks

| Check | These builds | Against target |
|---|---|---|
| Fair to both sides | 36 mirrors (each plan of each faction on each map), camps, flags, tiers, skills and all, stay a mirror for 15 minutes; 18 seat-swapped matches are the same match | Met |
| No best plan | Green mirror: Fast expand 88% and Rush 3% across the table. Dino mirror: Pack hunt 83%, Big nest 78%. Against each other, a Dino Pack hunt wins 76% of 29 | Not met, as in M4 |
| No one-trick wins | All Lancers win 56% against a Green opponent and 25% against a Dino one; all Troopers 58% against a Dino one (50% in build 1) and 14% against a Green one; every other one-unit build 19% or less | Not met for the same two, as in M4 |
| Levels | Normal beats Easy 94% to 100%; Brutal beats Hard 56% to 94%; Hard against Normal 38% to 56% | Not met for Hard, as in M4 |
| Counter table | `lab/matrix.ts` prints exactly what it printed for M4, M5 and build 1 | Met |
| Phone speed | Both sides at full supply: a tick of the rules takes 0.47 to 0.78 ms (median), the worst in twenty 2.1 to 7.2 ms; a Frenzy brawl 0.28 ms. About what build 1 took | Inside budget (100 ms); true frame rate needs a real phone |
| Frenzy unchanged | Three rounds give M5's checksums; `lab/fairfrenzy.ts` finds every corner fair; `lab/frenzy.ts 12` runs as before | Met |
| Tests | 145 unit tests; 156 runs of the browser suite across three screen sizes, the smallest 740 by 360 | Met |

M4's open items (a Hard that beats Normal, a fast expansion the other plans punish, an answer to one-unit
floods) are where they were. The opponent still leads one army with one hero: it does not hire a second or
keep a Reserve.

# M6 · The long game, first build

Measured on Dec 11, 2026 with the bot lab: the computer opponent in every seat, no screen attached. The full set
of checks was run on this build: `lab/fair.ts`, `lab/factions.ts 12` (and 6 seeds on Three Roads and on
Crossroads, then 216 matches on each), `lab/league.ts 12` for both mirrors, `lab/levels.ts 8`, `lab/matrix.ts`,
`lab/speed.ts`, `lab/hashes.ts`, `lab/fairfrenzy.ts` and `lab/frenzy.ts 12`.

What changed, at Kyle's asking (Dec 11: more depth, less steering, "a little more like Heroes of Might and
Magic"): in Classic **a hero leads each army**. Each side starts with one and can hire two more. A hero's own
army, within 8 tiles of it, hits 3% harder and takes 2% less for each of the hero's levels, to level 8; the hero
learns from enemy soldiers and heroes that fall near it; a fallen hero comes back after 20 seconds and 5 more a
level. New units wait in a **Reserve** that defends its side's bases by itself and joins an army as one body.
The opponent leads its main army with its starting hero; it does not yet hire a second or keep a Reserve.
Frenzy did not change: three Frenzy rounds give the same checksums as before and `lab/fairfrenzy.ts` finds every
corner fair, so Frenzy's figures (further below) stand. Classic's twelve checksums changed on purpose.

## The headline: the factions are where M5 left them

| | M5 second build | This build |
|---|---|---|
| The Dino Pack wins, as the opponent plays both sides (Twin Ridges, 216 matches) | 54% (117) | **55%** (118) |
| The same on a second set of 216 seeds | 56% | 52% |
| The same, every plan forced against every other | 63% | 67% |
| Three Roads, as played, 216 matches | 53% | 47% |
| Crossroads, as played, 216 matches | 52% | 46% |
| Median length, as played, Twin Ridges | 9:00 | 9:11 |
| Matches not over in 30 minutes, Three Roads and Crossroads, of 108 each | 1 and 1 | 0 and 0 |

The target is that neither faction wins more than 55% of the headline: met, with nothing to spare on the
headline's own seeds and three points to spare on a second set. Across both sets the Dino Pack wins 53% of 432
(55% in M5). On the two newer maps the Green Army now has the edge, inside the same limit. `factions.ts 6` on
its six seeds gave 53% on Three Roads and 56% on Crossroads.

## How the heroes got their numbers

The first cut used Frenzy's heroes as they stood: a Captain with 420 health, an Alpha with 560, both armoured,
both aimed at like any other unit. Four findings changed that, each measured on the same seeds before and after.

1. **A hero that fights hand to hand soaked up an army's fire.** The Dino Pack won 84% of 216. Enemies now aim
   at a hero last (it is picked only when nothing else is nearly as near): 66% on the headline's seeds, 64% on
   the second set.
2. **Without heroes this build plays M5's matches exactly**: the same 54%, row for row, plan by plan. So
   everything that moved was the heroes. It was not the fights themselves: of ten equal-cost fights, eight come
   out within five points with and without heroes, and the other two move toward the Green Army. It was what
   happens around them.
3. **The opponent took a hero for nothing, because it costs nothing.** It would not turn back for a hero loose
   in its base, and did not count its own when sizing up a fight. Counting a hero as a fighter (about three
   Troopers' worth at level 1, more with each level) was worth eight points on the same 216 matches.
4. **A strong hero was half an early army, and one kind of army could farm it.** An army of nothing but Lancers,
   with its Captain to hold off what Lancers can't, beat the Normal opponent 86% and 89% of the time (Green and
   Dino opponents; 61% and 0% in M5), in about five minutes. Three things fed it: a Captain with 420 armoured
   health was a large part of an early army; Lancers did a hero 170%, as they do a Tank, so the defender's hero melted;
   and a fallen hero came back every half minute into the same lost fight and taught the attacker's hero a level
   each time, as did every Worker and building razed. On 72 one-trick matches of their own (61% and 3% in M5,
   83% and 75 to 97% with the first heroes):

   | Tried | All Lancers against the Green opponent | against the Dino opponent |
   |---|---|---|
   | Experience from soldiers only, and a hero that comes back elsewhere | 79% | 97% |
   | Every weapon does a hero its plain harm | 74% | 39% |
   | The same, and heroes with 70% of their health and 80% of their damage | 82% | 42% |
   | The same, and heroes with half their health and 60% of their damage | 61% | 39% |
   | **As built**: a modest hero that grows, plain harm in aiming too, soldiers-only experience, a quiet place to come back | **56%** | **14%** |

   As built, a hero starts at about six Troopers' worth of health (Captain 260, Alpha 300) and gains 15% health
   and 10% damage a level, so it is about twice as tough at level 8; every weapon does it its plain harm and no
   weapon is drawn to it or put off by it; it learns from soldiers and heroes, not Workers or buildings; and it
   comes back at the nearest Headquarters with no enemy at its door. In the full league all Lancers win 50%
   against the Green opponent (61% in M5) and 11% against the Dino one.

Also found on the way, and fixed: **the opponent searched four base sites where Three Roads and Crossroads have
five.** A side whose last Headquarters stood on the fifth was never found, and the match ran to the 30-minute
limit (1 of 108 on each map in M5, 2 to 7 of 108 on Three Roads with heroes). It now walks every site on the
enemy's side. Twin Ridges has four a side and plays exactly as it did.

## Heroes in play

From 72 matches between Normal opponents, Green Army against Dino Pack, Twin Ridges:

| | Captain | Alpha |
|---|---|---|
| Level at 5:00, at 8:00, at the end | 2.4, 4.9, 5.3 | 2.2, 3.6, 4.0 |
| Falls a match (by 5:00) | 2.3 (0.6) | 3.3 (0.7) |
| Share of its side's fighting done inside its aura | 70% | 41% |
| Share done while it was down | 9% | 21% |

The Alpha fights hand to hand, so it is in the thick of it, falls more and learns less; the Dino opponent also
sends packs of Raptors raiding in a group of their own, which no hero leads. The factions come out even all the
same. A player's armies each have a hero, so a player gets more from an Alpha than the opponent does.

## What heroes did to the plans

A hero at home from the first second makes an early rush harder to land, most of all in a mirror.

| Wins by its own plan, as played | M5 | This build |
|---|---|---|
| Green mirror: Rush | 41% of 27 | 15% of 27 |
| Green mirror: Fast expand | 80% of 40 | 85% of 40 |
| Dino mirror: Stampede | 36% of 39 | 15% of 39 |
| Dino mirror: Big nest | 63% of 51 | 75% of 51 |
| Dino mirror: Pack hunt | 69% of 45 | 72% of 47 |
| Green against Dino: Rush | 62% of 52 | 63% of 52 |
| Dino against Green: Stampede | 66% of 35 | 63% of 35 |

Between the factions a rush is as good as it was. In a mirror it now loses to almost everything, and the fast
expansion it was meant to punish is further ahead. That fits a slower game with more to plan, but it leaves M4's
open item (a fast expansion the other plans can punish) further off than it was. Build 2's camps and control
points are the next lever for it: they give an army something to win before the enemy's front door.

## The rest of the checks

| Check | This build | Against target |
|---|---|---|
| Fair to both sides | 36 mirrors (each plan of each faction on each map), heroes and all, stay a mirror for 15 minutes; 18 seat-swapped matches are the same match | Met |
| No best plan | Green mirror: Fast expand 85% as played. Dino mirror: Big nest 75%, Pack hunt 72%. Against each other, a Dino Pack hunt wins 76% of 29 | Not met, as in M4; a mirror's rush is weaker (above) |
| No one-trick wins | All Lancers win 50% against a Green opponent and 11% against a Dino one; all Troopers 50% against a Dino one; every other one-unit build 19% or less | Not met for the same two, as in M4 |
| Levels | Normal beats Easy every time; Brutal beats Hard 50% to 94%; Hard against Normal 38% to 50% | Not met for Hard, as in M4 |
| Counter table | `lab/matrix.ts` prints exactly what it printed for M4 and M5 | Met |
| Phone speed | Both sides at full supply (222 to 254 fighting units with 84 Workers): a tick of the rules takes 0.42 to 0.77 ms (median), the worst in twenty 2.9 to 4.6 ms; a Frenzy brawl 0.26 ms. Heroes cost about 40% more a tick than M5 | Inside budget (100 ms); true frame rate needs a real phone |
| Frenzy unchanged | Three rounds give M5's checksums; `lab/fairfrenzy.ts` finds every corner fair; `lab/frenzy.ts 12` runs as before | Met |

M4's open items (a Hard that beats Normal, a fast expansion the other plans punish, an answer to one-unit
floods) are where they were, the second a little further off.

# M5 · Flight-ready, second build

Measured on Nov 17, 2026 with the bot lab: the computer opponent in every seat, no screen attached. The full set
of checks was run on this build: `lab/fair.ts`, `lab/factions.ts 12` (and 6 seeds on Three Roads and on
Crossroads, then 216 matches on each), `lab/league.ts 12` for both mirrors, `lab/levels.ts 8`, `lab/matrix.ts`,
`lab/speed.ts` and `lab/fairfrenzy.ts`.

What changed, all at Kyle's asking (Nov 17): supply tops out at **200** (five Headquarters or Nests at 40 each);
spare Workers and Gatherers can be **recycled** (they walk home, hand in their load, give back half their price,
and free their supply at once); and each faction has **nine kinds of research** instead of two: Weapons and
Armour (Claws and Hide) to a third level behind Heavy Works (a Great Cave), and seven more, each studied at its
own building in a research queue beside what that building trains. The opponent uses all three. Frenzy did not
change: three Frenzy rounds give the same checksums as before, and `lab/fairfrenzy.ts` finds every corner fair,
so Frenzy's figures (further below) stand.

## The headline: still neither faction the weaker pick

| | M4 and M5's first build | This build |
|---|---|---|
| The Dino Pack wins, as the opponent plays both sides (Twin Ridges, 216 matches) | 52% | **54%** |
| The same, every plan forced against every other | 63% | 63% |
| Three Roads, as played, 216 matches | 50% | 53% |
| Crossroads, as played, 216 matches | 47% | 52% |
| Median length, as played, Twin Ridges | 9:04 | 9:00 |

The target is that neither faction wins more than 55% of the headline: met, with a point to spare. The two new
maps are measured on 216 matches of their own (the same seeds before and after); `factions.ts 6` on its six
seeds gave 64% on Three Roads and 55% on Crossroads, but those seeds leaned to the Dino Pack before too (57% and
47%): 108 matches are good to about five points either way, 216 to three and a half.

**How it got there.** The first version moved the headline 4 to 6 points toward the Dino Pack on the same seeds.
Three things were tried in turn:

- **Swift Feet and Thick Skulls halved** (to 8% faster and 10% less). In equal-cost fights the first numbers were
  worth 25 and 43 points to the Dino side, where Long Rifles and Heavy Shells were worth 1 and 18 to the Green.
- **Helmets in place of Quick March.** Speed bought the Green Army nothing in a fight: its infantry shoot. With
  Helmets, the research each opponent usually buys is worth the same to both sides in a fight between the armies
  they actually field (Troopers, Lancers and a few Tanks against Raptors, Spitters and Horns): +11 for the Green
  Army's, -13 for the Dino Pack's.
- **The new research priced mostly in Batteries, the same for both.** This is the one that mattered. After six
  minutes the Dino opponent sits on 485 spare Blocks on average and the Green opponent on 79: the Dino Pack is
  short of eggs, the Green Army of Blocks. Priced in Blocks, research cost the Green Army soldiers and the Dino
  Pack nothing. Priced in Batteries (which the Green opponent has more of to spare) each side buys about as much
  (2.1 and 2.3 items a match on one set of seeds) and the headline came back to within a point or two.

Swings of three or four points on the same 216 seeds came from changes that should have done nothing (eggs laid
4% slower *raised* the Dino Pack's share), which is why every step above was judged on two sets of 216 and the
result confirmed by the full `factions.ts 12` run.

## Supply, recycling and research in play

From 24 matches between Normal opponents, every pairing, Twin Ridges:

- **Full supply.** A third of the matches reach a cap of 200 (8 of 24), and in 5 a side fills it.
- **Recycling.** The opponent recycles spare Workers once its supply bar is full: in the faction runs the Green
  opponent sends home 3 to 6 a match and the Dino opponent 1 to 2.
- **Research.** What the opponents studied most: Claws, Hide, Acid Spit, Big Mouths, Hot Rock and Swift Feet on
  the Dino side; Long Rifles, Concrete, Weapons, Helmets, Big Loads and Heavy Shells on the Green side. Field
  Repair and Mending, the late game's, came in a few of the longest matches.

## The rest of the checks

| Check | This build | Against target |
|---|---|---|
| Fair to both sides | 36 mirrors (each plan of each faction on each map) stay a mirror for 15 minutes; 18 seat-swapped matches are the same match | Met |
| No best plan | Green mirror: Fast expand 80% as played. Dino mirror: Big nest 63%, Pack hunt 69%. Against each other, a Dino Pack hunt wins 86% of 29 | Not met, as in M4 |
| No one-trick wins | All Lancers win 61% against a Green opponent, all Troopers 42% against a Dino one; every other one-unit build 25% or less | Not met for the same two, as in M4 |
| Levels | Normal beats Easy every time; Brutal beats Hard 69% to 94%; Hard against Normal 38% to 56% | Not met for Hard, as in M4 |
| Counter table | `lab/matrix.ts` prints exactly what it printed for M4 | Met |
| Phone speed | Both sides at full supply (222 to 254 fighting units with 82 Workers): a tick of the rules takes 0.31 to 0.53 ms (median), the worst in twenty 1.5 to 5.5 ms; a Frenzy brawl 0.23 ms | Inside budget; true frame rate needs a real phone |
| Frenzy unchanged | Three rounds give M5's checksums; every corner fair | Met |

M4's open items (a Hard that beats Normal, a fast expansion the other plans punish, an answer to one-unit
floods) are where they were.

# M5 · Flight-ready, first build

Measured on Nov 16, 2026 with the bot lab: the computer opponent in every seat, no screen attached.

```
npx tsx lab/hashes.ts                       # twelve Classic checksums on Twin Ridges, compared with M4's first build
npx tsx lab/fair.ts                         # a mirror for each plan of each faction on each of the three maps, and 18 seat swaps
npx tsx lab/factions.ts 12 --map=roads      # Green Army against Dino Pack on Three Roads: 216 as played, 216 plan against plan
npx tsx lab/factions.ts 6 --map=cross       # the same on Crossroads, 108 and 108
npx tsx lab/speed.ts
```

M5 changes no rule and nothing in the opponent. It adds two Classic maps, and everything else in it (saving a
match, sound, the report, hints, installing) lives in the app, where it cannot change a match. **Twelve
Classic matches on Twin Ridges and three Frenzy rounds give exactly the checksums they gave on M4's first
build**, so every figure measured for M4's first build (below) and for Frenzy's third build (further below)
still stands. What is new here is the two maps.

## The two new maps

| | Twin Ridges (M4) | Three Roads | Crossroads |
|---|---|---|---|
| The Dino Pack wins, as the opponent plays both sides | 52% of 216 | 47% of 216 | 47% of 108 |
| The Dino Pack wins, every plan forced against every other | 63% of 216 | 63% of 216 | 56% of 107 |
| Median length, as played | 9:04 | 8:32 | 10:15 |
| Nine in ten over by | 12:22 | 10:48 | 13:27 |
| The Dino Pack first hit at home (median) | 3:46 | 3:52 | 7:58 |
| The Green Army first hit at home (median) | 5:10 | 4:40 | 5:07 |
| Mirrors still a mirror after 15:00 | 12 of 12 | 12 of 12 | 12 of 12 |
| Seat-swapped matches the same match | 6 of 6 | 6 of 6 | 6 of 6 |

**Neither faction is the weaker pick on either new map.** On Three Roads the first 108 matches gave the Dino
Pack 57% and the next 108 only 36%: the same lab, the same opponent, other dice. That is why a map is judged by
216 matches, not 108, and why Crossroads' 47% of 108 is good to about five points either way.

Both new maps are fair to both sides exactly, as Twin Ridges is: built half by half about the middle, every
base site checked by the tests to stand on open ground and to be walkable from both mains, and the lab's 24
mirrors and 12 seat swaps on them unbroken.

**Three Roads** is the shortest map to play (8:32): the Middle Road runs straight from ramp to ramp, so a Green
Rush wins 69% of 52 matches against the Dino Pack here and a Fast expand 68% of 65. The Dino Pack's Big nest
(77% of 39) and Pack hunt (76% of 29) are its best plans; its Horn charge, Sky raid and Den win a quarter of the
time.

**Crossroads** is the longest (10:15, the corners are far apart, and a Dino Pack is first hit at home only at
7:58, in the median match) and the one that rewards expanding most: five
bases a side, the last two out in open ground. A Green Fast expand wins 89% of 44 matches against the Dino Pack
there, and a Green Rush only 13% of 24; forced against every Dino plan, the Rush loses 94%. This is M4's open
item (a fast expansion that nothing punishes) at its sharpest, and the M4 work on the opponent should be judged
on Crossroads as well as Twin Ridges.

## Speed

Unchanged, as it should be with no rule changed: a tick of the rules with 174 to 194 fighting units takes 0.30
to 0.44 ms (median), the worst in twenty 1.1 to 5.1 ms; a Frenzy brawl 0.25 ms. The budget is 100 ms.

## M4's open items, worked on alongside

Kyle's call was to build M5 with M4's last work alongside it. That work has not landed yet: none of the
opponent changes tried in the lab has held up on the same seeds before and after.

- **Hard against Normal** (about 45% in M4's report). Tried: Hard pulling back sooner from a losing fight and
  attacking with a smaller lead. Hard won 42% of 64 against Normal, no better, so it was not kept.
- **The fast expansion.** Tried: one Barracks before the natural rather than two for the standard opening (the
  Green mirror's Fast expand fell from 80% to 63%, but the Fortress rose to 73% and the Rush fell to 17%), and
  that with a stronger Rush and a Fortress that builds fewer Turrets (the Rush won none and the Fortress 77%).
  Neither was kept: each moved the problem rather than solving it.
- **One-unit floods** (all Lancers against a Green opponent, all Troopers against a Dino one): not yet started.

The rest of M4's open items stand as listed below.

# Classic, M4 first build

## The headline: neither faction is the weaker pick

**With the opponent playing both sides as it plays against you, the Dino Pack wins 113 of 216 matches against
the Green Army: 52%.** The target is that neither wins more than 55%. Two hundred matches pin a win rate to
about three and a half points either way.

It took one change to the rules to get there. On the bigger map both sides grow for longer before the first
fight, and the Dino Pack's eggs (several Gatherers at once from every Nest, where a Headquarters trains one
Worker at a time) pulled ahead: on the same plans the Dino Pack won 60% to 63% of runs of 108. Workers now
train in 8 seconds, as fast as a Gatherer hatches; with that the Dino Pack won 53% of 108 and then 52% of 216.

The second measure, every plan forced against every other (216 matches), gives the Dino Pack 63%. The
difference is the opponent's own judgement: against a Dino Pack a Green opponent picks the plans that work
there (a rush, a fast expansion) and rarely the ones that don't (a raider, a fortress), as a player would.

| Green plan against the Dino Pack, as played | Wins | Dino plan against the Green Army, as played | Wins |
| --- | --- | --- | --- |
| Rush (52 matches) | 60% | Stampede (35) | 71% |
| Fast expand (65) | 55% | Big nest (39) | 59% |
| Armour push (33) | 36% | Horn charge (40) | 58% |
| Air raid (44) | 52% | Sky raid (36) | 44% |
| Raider (10) | 10% | Pack hunt (29) | 62% |
| Fortress (12) | 0% | Den (37) | 22% |

## What was checked, and where it stands

| Check | Target | M4 first build | Status |
| --- | --- | --- | --- |
| Faction balance | Neither faction wins more than 55% with the computer on both sides | Dino Pack 52% of 216 as played; 63% plan against plan | Met as played |
| Fair to both sides | Neither end of the map is favoured | Exactly so on the new map: twelve mirrors, one for each plan of each faction, stay a mirror image for 15 minutes; eighteen seat-swapped matches are the same match unit for unit | Met |
| No best plan | No plan wins over 60%, each loses to at least one | Green mirror: Fast expand 80%. Dino mirror: Big nest 72%, Pack hunt 70% and loses to none. Green against Dino: no Green plan over 56% | Not met: the bigger map rewards expanding fast |
| No one-trick wins | A one-unit or fixed build wins under 35% against Normal | All Lancers 56% to 61% against a Green opponent; all Troopers 44% against a Dino one; everything else under 35% | Not met for two builds |
| It pushes back | Normal: a hit before minute 6 in 8 of 10 matches against an idle player | Normal Dino Pack 3:42 (median), every match before 6:00; Normal Green Army 3:14 to about 5:50 by its plan, every match before 6:00 | Met |
| Match length | Computer against computer on Normal: median 15 to 18 minutes | Median 9:04 Green against Dino, 8:39 in a Green mirror, 10:56 in a Dino mirror | Not met. The bigger map added about 15 seconds |
| Counter table | Equal-cost fights come out as the unit table says | Unchanged: the tests pin every pairing, and the matrix is within a few points of M3's | Met |
| Levels | Each level beats the one below | Normal beats Easy every time; Brutal beats Hard 63% to 94%; Hard against Normal 38% to 56%, about 45% | Not met for Hard |
| Phone speed | Within budget with the map full | 0.3 to 0.6 ms a tick (median) with 180 to 200 fighting units, unthrottled; worst in twenty 1.4 to 5.3 ms | Met, pending a real phone |

## The six plans against each other (648 matches, 6 to a cell)

Win rate of the row plan. Six matches a cell is few, so read the rows, not the cells.

**Green mirror** (median 8:39):

| | Rush | Fast expand | Armour push | Air raid | Raider | Fortress | Overall |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Rush | | 50% | 0% | 0% | 33% | 17% | 20% |
| Fast expand | 33% | | 100% | 67% | 100% | 100% | 80% |
| Armour push | 100% | 0% | | 0% | 17% | 17% | 27% |
| Air raid | 100% | 0% | 83% | | 83% | 33% | 60% |
| Raider | 17% | 17% | 33% | 17% | | 17% | 20% |
| Fortress | 100% | 0% | 67% | 67% | 83% | | 63% |

**Dino mirror** (median 10:56):

| | Stampede | Big nest | Horn charge | Sky raid | Pack hunt | Den | Overall |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Stampede | | 0% | 67% | 83% | 33% | 83% | 53% |
| Big nest | 100% | | 67% | 83% | 20% | 83% | 72% |
| Horn charge | 67% | 0% | | 67% | 17% | 67% | 43% |
| Sky raid | 17% | 67% | 67% | | 33% | 50% | 47% |
| Pack hunt | 50% | 100% | 83% | 50% | | 67% | 70% |
| Den | 83% | 0% | 17% | 50% | 0% | | 30% |

**Green Army (rows) against Dino Pack** (median 8:41):

| | Stampede | Big nest | Horn charge | Sky raid | Pack hunt | Den | Overall |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Rush | 100% | 0% | 83% | 67% | 0% | 83% | 56% |
| Fast expand | 0% | 50% | 33% | 17% | 67% | 50% | 36% |
| Armour push | 50% | 67% | 33% | 50% | 17% | 67% | 47% |
| Air raid | 50% | 83% | 0% | 50% | 0% | 33% | 36% |
| Raider | 0% | 17% | 0% | 17% | 0% | 67% | 17% |
| Fortress | 0% | 17% | 0% | 33% | 0% | 0% | 8% |

**As played** (`lab/league.ts`, each side picking its own plan, 108 matches): in a Green mirror the side on
Fast expand wins 75% of the 40 times it is picked, Air raid 50%, Fortress 49%, Raider 46%, Rush 41%, Armour
push 34%; median length 9:05. In a Dino mirror Horn charge wins 60% of the 30 times it is picked, Big nest 59%,
Pack hunt 56%, Sky raid 44%, Stampede 41%, Den 15%; median length 11:08, and 3 of 108 were still going at the
30-minute limit, the first unfinished Classic matches since M1.

**What the bigger map did.** On the old map the plans came out close to even in a Green mirror (45% to 55%,
every one beaten by another). With half as far again to walk, an early attack arrives later and a fast
expansion has longer to pay off: Fast expand now wins four Green-mirror matches in five, Big nest and Pack
hunt (both fast expansions) top the Dino mirror, and a rush is only good against a plan that is slow to get
its army out. Three changes went in to keep the early plans honest (a safe expansion takes its natural behind
two Barracks, an Armour push may go from 5:30, a rush's first push goes for the Workers at a natural the
enemy has taken), and they helped the Green Army against the Dino Pack more than they helped inside a mirror.
Making a fast expansion something the other plans can punish is the next piece of M4.

**Conceding.** About one match in ten between two opponents now ends with the loser conceding (63 of 648
here), always in a match it had plainly lost: three Workers or fewer, an army under a fifth of the other's and
under 200 Blocks, for half a minute.

## One-trick play

Against the other faction's Normal opponent (win rate of the trick):

| Trick | Against | Overall | By the opponent's plan |
| --- | --- | --- | --- |
| All Troopers | Dino Pack | 44% | Stampede 67%, Big nest 0%, Horn charge 100%, Sky raid 100%, Pack hunt 0%, Den 0% |
| All Raptors | Green Army | 25% | Fast expand 83%, Raider 67%, the rest 0% |
| All Spitters | Green Army | 19% | Fast expand 50%, Raider 67%, the rest 0% |
| Everything else | either | 0% | |

Against their own faction, by level (win rate of the trick):

| Trick | Easy | Normal | Hard | Brutal |
| --- | --- | --- | --- | --- |
| All Troopers | 56% | 0% | 0% | 0% |
| All Runners | 6% | 6% | 0% | 0% |
| All Lancers | 56% | 56% | 38% | 0% |
| Turret turtle | 38% | 0% | 0% | 0% |
| All Tanks | 56% | 0% | 0% | 0% |
| All Gunships | 31% | 0% | 0% | 0% |
| All Raptors | 6% | 0% | 0% | 0% |
| All Spitters | 56% | 25% | 25% | 0% |
| All Horns | 100% | 0% | 6% | 0% |
| All Pteros | 31% | 0% | 0% | 0% |

The bigger map closed the Trooper flood that beat a Green opponent 61% at M3: it now has too far to walk. Two
floods still get through: Lancers against a Green opponent (they outrange its Turrets and it does not yet
answer them with enough Troopers and Runners), and Troopers against a Dino Horn charge or Sky raid, which go
for Horns or Pteros before they have what stops infantry. Teaching it to read a flood and answer it is the
scouting-and-adapting part of M4.

## The levels

| | Result |
| --- | --- |
| Normal against Easy | 16 of 16 in every pairing of factions |
| Hard against Normal | Green against Green 38%, Green against Dino 44%, Dino against Green 56%, Dino against Dino 44% |
| Brutal against Hard | Green against Green 88%, Green against Dino 75%, Dino against Green 94%, Dino against Dino 63% |
| An idle player on Easy | First hit at about 5:15, match over at about 5:45 |
| An idle player on Normal | First hit at 3:42 from a Dino Pack, every match before 6:00; 3:14 to about 5:50 from a Green Army, by its plan |

**Brutal is clearly harder; Hard is not yet.** Hard plays with Normal's economy, thinks every 0.3 seconds
instead of 0.5, raids with bigger packs, opens its second front sooner, builds more Turrets and leans on the
plans that pay in each pairing. In the lab none of that beats Normal head to head, and the things tried to
make it stronger (a bigger economy, more Barracks, attacking with a smaller lead) made it weaker. It does more
at once, which should tell more against a person than against another copy of itself, but making Hard
measurably harder is open M4 work.

Easy's Fortress used to wait for Juggernauts that Easy never builds, and so never attacked; it now attacks
when Easy would. A Fortress of any level now goes out against an enemy it has looked at and found with next
to no army.

## The counter table

The matrix (`npx tsx lab/matrix.ts`, 1,800 a side, attack-moving across open ground just off the middle of the
new map) is within a few points of the M3 table in every cell. Two cells moved across the line: Troopers
against Raptors is now Troopers by 6 (was Raptors by 7) and Rex against Raptors a draw (was the Rex keeping
39%); both were close calls at M3 too.

## The numbers behind the Dino Pack

Blocks / Batteries, supply, hit points, reach in tiles, and what each bite does. All of it lives in
`src/sim/data.ts`.

| Unit | Cost | Supply | Hit points | Reach | Notes |
| --- | --- | --- | --- | --- | --- |
| Gatherer | 50 | 1 | 40 | | Hatches in 8 seconds; becomes any building |
| Raptor | 50 a pair | 1 each | 24 | bite | Needs a Den. Nearly as fast as a Runner; half damage to Armoured and Structures; goes for Workers first |
| Spitter | 60 | 1 | 50 | 5 | Needs a Den. Half damage to Armoured, flyers and Structures |
| Horn | 100 / 50 | 2 | 230 | bite | Needs a Wallow. Charges the last few steps; 110% to Light, 150% to Structures, 70% to Armoured |
| Ptero | 100 / 75 | 2 | 110 | 1.4 | Needs a Roost. Flies, and hits flyers; half damage to Structures; goes for Workers first |
| Bronto | 200 / 150 | 4 | 650 | bite | Needs a Wallow. Stomp hits everything within 1.3 tiles; 220% to Structures |
| Rex | 275 / 225 | 6 | 850 | bite | Needs a Great Cave. 180% to Armoured, 80% to Light |

| Building | Cost (plus its Gatherer) | Needs | Notes |
| --- | --- | --- | --- |
| Nest | 300 | | 1,100 hit points; 40 supply; an egg every 5 seconds, holds 3; nesting ground for 10 tiles around |
| Dig | 50 | A battery pack | The Dino Pack's Refinery |
| Den | 100 | Nesting ground | Raptors and Spitters |
| Wallow | 150 / 100 | Den | Horns and Brontos |
| Roost | 100 / 100 | Den | Pteros |
| Bone Pit | 100 / 75 | Den | Claws and Hide, two levels each, at the Armory's prices |
| Great Cave | 150 / 200 | Wallow and Bone Pit | The Rex |
| Volcano | 50 | Den | A Turret's gun and reach |

## Fair to both sides

Both checks hold on the new map, for the six plans: twelve mirrors and eighteen seat swaps. The bigger map
exposed a fifteenth cause, which was not about fairness at all but showed up first as a broken mirror:

15. The pathfinder kept a tile's number and its walking cost in one number, with room for 8,192 tiles. Twin
    Ridges now has 10,368, so on the far side of the map distances were filed against the wrong tiles, and a
    Worker could walk away from its Refinery. Its fields for buildings were also keyed by the building's number
    plus 10,000, which a tile's own number can now reach. Both are fixed (room for 65,536 tiles, building
    fields keyed above the last tile); on the old map neither had any effect, and twelve Classic matches
    recorded on the live build replay to the same checksum on these rules.

## Open items

- A fast expansion is the best plan in both mirrors on the bigger map. The plans that should punish it (an
  early push, raids on the natural) need to arrive while it is still thin.
- Hard is not yet harder than Normal.
- Lancers against a Green opponent and Troopers against a Dino Horn charge or Sky raid beat the opponent more
  than one time in three.
- Match length: the bigger map added only about 15 seconds to a match between two opponents.
- At full supply a swarm is worth far less than a Green army. Untested by the lab, whose matches end early.
- True frame rate, which needs a real phone.

# Frenzy, as measured for its third build

Frenzy's rules and opponents did not change in M4, and its rounds come out the same, checksum for checksum;
everything from here down was measured on Nov 15 for MF's third build.

## Frenzy: the headline

**At a table of two Green Armies and two Dino Packs, a Green Army wins 47% of 216 rounds and a Dino Pack
53%.** The target is that neither faction wins more than 55%. Two hundred rounds pin that to about three and
a half points either way. The second build stood at 47% too, the first at 52%.

**A Dino Pack is the first side out in 57% of those rounds**, where an even game would give 50%. In the
second build it was 59%, in the first 72%.

**Rounds run a little longer than in the second build:** the median round ends at 14:12, where the second
build's ended at 13:17 and the first build's at 14:37. A base now starts slower and has walls again, and
both make a side harder to put out early: the first side goes out at a median of 6:52, against 6:01.

**The opponents never go for a Collector.** In 216 rounds no side lost a Collector while its base still
stood, and in six rounds looked at closely none was so much as scratched. Opponents march on the base, which
stands between them and the Collectors, and a base that falls takes its side out. Today a Collector is in
danger only when you send your own army at one. Whether the opponents should raid yours is a question for
Kyle.

A warning that the lab keeps giving about itself: the first 72 of these 216 rounds, taken alone, say the
Green Army wins 44%; in the second build the same 72 said 54%, and in the first 63%, while all three
builds' 216 rounds said 47% to 52%. Seventy rounds can sit ten points from the truth. Every tuning change
was judged on the same 216 seeds before and after.

## Frenzy: what was checked, and where it stands

| Check | Target | Result | Status |
| --- | --- | --- | --- |
| Fair to every corner | No corner of the map is favoured | Exactly so, on the walled map. Four copies of one opponent with the same dice stay the same round seen from every corner on every tick, for each faction and each bent (six rounds of up to 10 minutes); eight rounds with mixed factions and bents, replayed with the seats moved one, two and three corners round, are the same round turned, unit for unit | Met |
| Faction balance | At a mixed table neither faction wins more than 55% of rounds | Green Army 47%, Dino Pack 53%, of 216 | Met |
| Who goes out first | Each faction is the first side out in about half of mixed rounds | A Dino Pack in 57% of 216 (59% in the second build, 72% in the first) | Closer; not met |
| Round length | 10 to 15 minutes, and every round ends | Median 14:12; one in ten under 9:12; nine in ten under 15:43; none of 216 unfinished at 25:00. Four Green Armies: median 14:52. Four Dino Packs: median 11:43 | Met, at the long end |
| No best seat | Each seat wins about a quarter | 27%, 21%, 23%, 29% of 216 (the rules are exactly fair, so this is dice) | Met |
| No best bent | Each of the opponent's three leanings wins about a quarter of the seats it takes | Flyers 27%, heaviest units 25%, numbers and upgrades 22% (15% in the first build). Among four Dino Packs, numbers and upgrades wins 7% | Met at mixed tables; not among four Dino Packs |
| No one-unit army wins | An army of one unit wins less than its fair share of 25% | Against three ordinary opponents, all Lancers won 1 of 24; Bayonets, Troopers, Tanks, Gunships, Raptors, Spitters, Horns and Pteros each won none | Met |
| It pushes back | An idle player is attacked, and knocked out | On Normal an idle Green Army is first hit at 3:55 and out at 6:20 (medians), and is the first side out in 17 of 24 rounds; an idle Dino Pack is hit at 2:16, out at 6:35, and first out in 15 of 24. Neither ever wins | Met |
| Easy is easier | A Normal opponent beats Easy ones, and an Easy one loses to Normal ones | One Normal opponent among three Easy ones wins 83% of 48 rounds, where a fair share is 25%; one Easy among three Normal wins 1 of 48 | Met |
| Same match twice | The same seed and orders give the identical round in Node, Chromium and WebKit | A Frenzy round of four (two of each faction, nine minutes or more, about two thousand orders) joins the two Classic matches: Chromium, at three phone sizes, replays the Node round from its seed and orders to the same checksum and plays its own from scratch to the same checksum. WebKit runs the same on GitHub before each deploy | Met |
| Fair fog | No opponent can read what its units don't see | A test checks, with four at the table, that every enemy in each side's view is one that side can see | Met |
| Whole numbers | The rules use whole numbers only | A test plays a Frenzy round and checks every number in the state | Met |
| Phone speed | 60 frames a second on a throttled phone profile | Measured for the second build, with the processor slowed fourfold and all four sides at full supply fighting around the Watchtower (136 to 144 units, four heroes, abilities going off), five runs: 2 to 2.5 ms a tick and 3 to 6 ms a frame of game code; the worst tick in twenty 5 to 12 ms and the worst frame in twenty 12 to 22 ms, the same as the first build within that machine's noise. The third build adds only walls, which are drawn once into the map, and without a screen a tick of the rules in that battle still takes 0.3 to 0.5 ms (worst in twenty 1 to 3). Frenzy caps a side at 40 supply, so it never puts as many units on the field as Classic's 200 | Game code is inside budget at the median; in the thickest brawl one frame in twenty may run late on a slow phone. True frame rate needs a real phone |
| Thumb-sized | Every control at least 44 px | Checked by 105 touch tests on three screen sizes, the shortest 340 px tall, 36 of them Frenzy's: the menu, both tabs with the seven upgrade tiles, the hero and its abilities, aiming, Attack and Move, the organiser, the pause sheet and the result screen | Met |
| Classic unchanged | Frenzy must not alter Classic | Twelve Classic matches (three for each pairing of factions) give the same checksum as before Frenzy; all 63 Classic rules tests still pass | Met |

## Frenzy: how a round goes

From the 216 mixed rounds, Normal opponents in every seat:

- **The opening.** Every side has its first unit in under seven seconds: a pair of Raptors at 5.7 seconds,
  a Bayonet at 6.6. The opponents first march from home at a median of 0:56, to the middle or at a
  neighbour, with a handful of units.
- **Heroes.** A hero is level 4 at 5:00 (median) and the winner's ends at level 9 of 10. Abilities open
  at levels 1, 3 and 6, so the second is open well before 5:00 and the third arrives in the second half of a
  round.
- **The first side out** leaves at a median of 6:52; one round in ten loses a side before 4:36.
- **The end.** The median round ends at 14:12, in overtime. A whole base takes 4:35 to crumble, so a round
  cannot run far past 15:00 unless somebody holds the middle. One round in ten is over before 9:12, with no
  overtime at all.
- **What gets made,** per side per round: for a Dino Pack about 52 Raptors, 40 Spitters, 13 Rexes, 12 Pteros
  and 12 Horns; for a Green Army about 29 Lancers, 21 Bayonets, 15 Troopers, 11 Juggernauts, 9 Flak
  Tracks, 8 Tanks and 6 Gunships. **Runners, Mortars and Brontos are almost never made** (fewer than one a
  round): the opponent has no use for them in Frenzy, which says they may have no use for you either.
- **What gets bought.** The winner ends a round with nearly everything: on average 3.9 of 4 levels each
  of Weapons and Armour, 3.0 of 3 of Muster, 3.9 of 4 of Haul, and 2.7, 2.7 and 2.5 of 3 of Might, Grit and
  Tempo. All seven upgrades together cost 9,200 Blocks. So late Blocks do have somewhere to go, and a round
  that runs to overtime just about empties the shop.

## Frenzy: one faction at every seat

| Table | Rounds | Median length | First side out | Bents: share of seats won |
| --- | --- | --- | --- | --- |
| Two Green Armies and two Dino Packs, every seating | 216 | 14:12 | 6:52 | flyers 27%, heaviest units 25%, numbers and upgrades 22% |
| Four Green Armies | 24 | 14:52 | 8:00 | flyers 31%, numbers and upgrades 27%, heaviest units 18% |
| Four Dino Packs | 24 | 11:43 | 7:29 | flyers 34%, heaviest units 32%, numbers and upgrades 7% |

With the walls back, four Green Armies go the distance again: nine rounds in ten end between 13:45 and
15:51, which is bases crumbling, as in the first build. Four Dino Packs settle it soonest, and among them a
swarm is the weak leaning by a long way.

## Frenzy: Easy, Normal and an idle player

| | Result |
| --- | --- |
| One Normal opponent among three Easy ones | Wins 83% of 48 rounds (a fair share is 25%); first out in 13% |
| One Easy opponent among three Normal ones | Wins 1 of 48; first out in 33% |
| An idle Green Army against three Normal opponents | First hit at 3:55, out at 6:20 (medians). Of 24 rounds: third 7 times, first out 17 |
| An idle Dino Pack against three Normal opponents | First hit at 2:16, out at 6:35. Of 24: third 9 times, first out 15 |
| An idle Green Army against three Easy opponents | First hit at 4:59, out at 6:37. Of 24: second once, third 7 times, first out 16 |
| An idle Dino Pack against three Easy opponents | First hit at 4:46, out at 6:54. Of 24: third 5 times, first out 19 |

An Easy opponent keeps its army at home for about the first two minutes, marches with less, takes no notice
of what the others are making, uses its hero's abilities one chance in five, and stops its upgrades early:
one level each of Muster, Haul, Might and Grit, two each of Weapons and Armour, and no Tempo. The missing
upgrades are what make it easy, because in a four-way fight the side that hangs back does well.

An idle player still comes third in 5 to 9 rounds of 24, for the same reason: three opponents are busy with
each other. But it almost never comes second, and an idle base no longer lasts until it crumbles: in the
first build an idle Green Army against Easy opponents stood until 14:34, and now it is out at 6:37. Hard and
Brutal are M4.

## Frenzy: the numbers

All of it lives in `src/sim/data.ts` (`FRENZY`, `UNLOCK`, `WORK`, `ABILITIES`).

| | |
| --- | --- |
| Blocks | 100 to start. Each of a base's two Collectors brings in 2 a second, so 4 a second with both standing, 2 with one, nothing with none. 4 more a second for holding the middle Watchtower alone |
| Collectors | Two behind each base, 2,500 health each, unarmed, not rebuilt. Bringing one down pays 150. Upgrades can be bought while at least one stands |
| Bounties | A quarter of a fallen unit's worth, to the side that did it the most harm on that tick. A hero pays 60 and 15 more for each of its levels. A base pays 300 |
| Supply | 40, fixed. A unit the base has finished waits at the door until there is room |
| A base | 5,500 health (a Classic Headquarters has 1,200 and a Nest 1,100). Two Turrets or Volcanoes, one on either side of it, of 1,500 health (Classic: 280 and 260) that reach a tile and a half further than Classic ones and hit three times as hard. The ground is level everywhere; each corner is walled along its two inner sides, leaving one way in, six tiles wide, toward the middle |
| Upgrades for the army and the base | Weapons and Armour (Claws and Hide): four levels at 150, 300, 450 and 600 Blocks. Muster: three levels at 150, 300 and 450. A base starts at 6 work a tick; Muster takes it to 10, 14 and 18, so 1.67, 2.33 and 3 times as fast |
| Haul | Four levels at 200, 350, 500 and 650. Each adds 1 Block a second to each Collector: 6, 8, 10 and 12 a second with both standing. The first level pays for itself in 1:40, the last in 5:25 |
| Upgrades for the hero | Three levels each at 200, 400 and 600. Might: 15% a level on its hits and on the damage of its abilities. Grit: 20% a level on its health. Tempo: abilities ready 12% sooner a level |
| Overtime | From 10:00 every base loses 20 health a second, except the base of the side holding the middle alone. Nobody is paid for a base that crumbles |
| Experience | A hero within nine tiles learns from every enemy that falls: a fifth of its worth; 80 and 20 a level for a hero; 250 for a base. Level n takes 100 × n. Each level adds 14% health and 12% damage; the top is level 10 |
| A fallen hero | Back at its base after 13 seconds at level 1 and 3 more for each level. Within six tiles of its own base it mends 3% of its health a second |

| Unit | Unlock | The base makes one every (no Muster, all of it) | | Unit | Unlock | The base makes one every (no Muster, all of it) |
| --- | --- | --- | --- | --- | --- | --- |
| Bayonet | free | 6.6 s, 2.2 s | | Raptor | free | 5.7 s, 1.9 s, a pair |
| Trooper | 100 | 6.7 s, 2.2 s | | Spitter | 100 | 7.0 s, 2.3 s |
| Lancer | 100 | 9.5 s, 3.2 s | | Horn | 300 | 13.3 s, 4.4 s |
| Runner | 100 | 8.0 s, 2.7 s | | Ptero | 350 | 17.5 s, 5.8 s |
| Flak Track | 200 | 16.7 s, 5.6 s | | Bronto | 500 | 27.5 s, 9.2 s |
| Tank | 400 | 22.2 s, 7.4 s | | Rex | 800 | 40.8 s, 13.6 s |
| Mortar | 400 | 22.2 s, 7.4 s | | | | |
| Gunship | 500 | 27.7 s, 9.2 s | | | | |
| Juggernaut | 800 | 42.8 s, 14.3 s | | | | |

With several units in the mix the base makes them in turn.

The Bayonet exists only in Frenzy: 80 health (a Trooper has 45), 9 damage every 0.8 seconds at arm's
length, a little faster on its feet than a Trooper and faster still while closing. It hits infantry in full,
vehicles and buildings at 60%, and cannot touch a flyer.

| Hero | Health, level 1 to 10 | Hit, level 1 to 10 | Level 1 | Level 3 | Level 6 |
| --- | --- | --- | --- | --- | --- |
| Captain | 520 to 1,175; with all of Grit 832 to 1,880 | 20 to 41, at 5.5 tiles; with all of Might 29 to 59 | Grenade: 55 damage (9 more a level) within 1.6 tiles, thrown up to 6.5 tiles; every 10 s | Rally: its own units within 6 tiles fire 30% and move 25% faster for 8 s; every 25 s | Air strike: 170 damage (25 more a level) within 2.8 tiles, up to 9 tiles away, a second and a half after the call; every 60 s |
| Alpha | 1,000 to 2,260; with all of Grit 1,600 to 3,616 | 30 to 62, a bite; with all of Might 43 to 89 | Pounce: leaps up to 6 tiles and lands for 50 damage (8 more a level) within 1.4 tiles; every 10 s | Roar: enemies within 4.5 tiles are stunned for 2.5 s, heroes for half that; every 25 s | Call the Pack: 6 Raptors (1 more a level) for 25 s, which take no supply; every 60 s |

Blasts do half damage to buildings and do not reach flyers. All of Might adds 45% to a blast or a landing
(a level 10 Grenade does 197, an Air strike 391) but calls no more Raptors. All of Tempo brings the waits
down to 6.4, 16 and 38.4 seconds.

## Frenzy: what tuning changed

The first playable rules did not finish and were not fair to the Dino Pack. For the first build, in order:

1. **Rounds would not end.** Opponents sat at home or traded in the middle; rounds were still going at 25:00
   and one base stood on 47 health for eight minutes. Waves, a reserve that gathers at home while the army
   is out, and an opponent that finishes a base it has nearly broken, helped. Overtime ended it: from 10:00
   bases crumble unless you hold the middle.
2. **The first lost fight ended a side.** Lancers do double damage to buildings and outranged the Turrets: a
   group of them took a 3,000-health base down in about eleven seconds. Bases went to 5,500, Turrets to 1,500
   with more reach. A cap on damage to buildings was tried and thrown out: it hurt the Dino Pack, whose
   answer to a base is Horns and Brontos.
3. **Three sides piled on one.** Each opponent chose the weakest-looking army to attack, so all three chose
   the same side, usually a Dino Pack. They now weigh a base already hurt and a side close at hand above an
   army that looks weak.
4. **The Green Army won too much** (59% to 81% across early runs). Dinosaurs now come faster than their
   prices would give, the Alpha went to 1,000 health, Pounce to 50, and unlocks cost more. That gave 52%.

For the second build, on the same 216 seeds each time:

5. **Level ground took the Green Army's edge away.** With the plateaus gone, Bayonets in front and the first
   build's timings, the Green Army won 36% of mixed rounds, and 40% with a faster Bayonet alone. Fights of
   equal base-work on open ground showed why: Bayonets held their own against Raptors, and everything that
   shoots or rolls fell behind dinosaurs that could now reach it from every side.
6. **Too far the other way.** Every Green unit was made about a fifth faster and the Green Army won 63%,
   with a side out before 2:06 in one round in ten.
7. **Two changes together settled it.** Green timings went about half-way back (the table above). And a
   base's Turrets were made to hit three times as hard: beside the base on open ground, Turrets of Classic
   strength did not slow a rush. Across the three runs above one round in ten lost a side by 2:06 to 2:40
   and the first side went out at about 5:00; now those are 3:02 and 6:01. That is the 47% above.
8. **Raiders and Collectors: tried, measured, taken out.** At first Runners, Raptors, Gunships and Pteros
   sought out Collectors as they seek out Workers in Classic. Run on the same 216 seeds with that rule on,
   the Green Army won 49% and the first side went out at 6:10, which is the same result within the lab's
   noise, and no Collector was hit in either run. The rule did nothing, so the simpler one stayed: a
   Collector is a building like any other.
9. **The opponents learnt the shop.** Each buys Haul early, the army's upgrades through the middle of a
   round and its hero's late, and nothing once its Collectors are down. Easy stops early, as above.

For the third build, again on the same 216 seeds:

10. **The walls cost the Green Army four points.** Walls alone took it from 47% to 43%; the slower start
    on top made it 42%, which is the same within the lab's noise.
11. **Green units about 5% quicker** to come out, at every Muster level, put it back at 47%. That is the
    same lever as step 6, at about a third of the step that overshot to 63%.

## Frenzy: open items

- **The opponents never raid Collectors.** They can fall, a raid on one pays, and a side with none is
  starved, but in the lab it never happens: 2,500 health under a Turret's fire is nearly as much work as the
  base itself, and the base ends a side outright. If Collectors should be something you have to defend, the
  opponents need to be taught to go for them, and a Collector wants less health so that a raid is quicker
  than a siege.
- **A Dino Pack is still the first side out more often** than a Green Army, 57% to 43%. It was 59% in the
  second build and 72% in the first.
- **Numbers and upgrades is still the lowest leaning** for the opponent (22% of the seats it takes, against
  27% and 25%), and among four Dino Packs it wins only 7%. A swarm at 40 supply is worth less than a heavy
  army at 40 supply.
- **Runners, Mortars and Brontos go unmade.** Runners have no Workers to raid, Mortars must stand still in a
  brawl that never does, and Brontos, the Dino Pack's building-breakers, find few buildings to break.
- **The Green opponent makes more Lancers than Bayonets.** It treats the Bayonet as a front line to put in
  front of shooters, not as its army. A player may find a different answer.
- **Hanging back still pays** in a four-way fight: an idle player comes third in 5 to 9 rounds of 24. The middle's income and overtime are the pull the other way.
- **Rounds sit at the long end** of 10 to 15 minutes (median 14:12), and four Green Armies nearly always
  play on until bases crumble. If that feels slow, a slightly quicker start or an earlier overtime are one
  number each.
- **The walls' gap is out of the Turrets' reach.** The Turrets stand beside the base, as asked, and cover
  the base and the Collectors; an attacker comes through the gap unshot and meets them inside.
- True frame rate, which needs a real phone.

---

