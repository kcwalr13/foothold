# Foothold

A strategy game for a phone held in landscape.

Foothold is **the Realm**: a slow game of mornings and days in a painted fantasy world. You rule a town at
the edge of a realm, with a rival somewhere across it. Each morning the world waits, with no clock running, while
you send your heroes down their roads, build one thing in town and recruit; then the day plays out by itself
for both rulers at once, armies that meet fight it out while you watch, and dusk tells you what happened. Take
the rival's town to win.

What is in (the Realm's first three gates are passed and its three peoples are in; the Deep Realm, which makes
it a much bigger and longer game, has begun with the country):

- **Countries made new for every realm**, large (thirteen regions) or huge (twenty-one): regions walled off
  from one another by mountains and rivers, with a few ways between them and wild things on every one. Your
  home is lightly held, the marches about it more strongly, the deeps beyond more strongly still, and the
  heart of the country, where the best of everything lies, most of all. A small map shows the whole country as
  far as you have seen it, and takes you about it.
- **Fourteen kinds of wild thing**, each ring held by its own: Goblins, Wolves, Brigands and Giant Spiders at
  home; Ogres, Trolls that throw rocks, Harpies and Wraiths in the marches; Giants, Wyverns and Stone Golems
  in the deeps; and at the heart an old Dragon on each hoard and a Lich with its dead. What flies is touched
  only by what shoots, and Wraiths go through armour.
- **Lairs and bands**: beyond your home most regions have a lair, and while it stands a band comes out of
  it to the crossroads, marks a mine nobody watches, and three days later has taken it back. Break the band,
  stand a hero by the mine, or clear the lair.
- **Towns that are nobody's**: in the deeps stand towns of all three peoples with garrisons of their own.
  Take one and it is yours to build, with its builders' creatures: a Castle ruler can come to lead Hornbacks.
- **Dwellings**: in the marches, creatures that serve whoever pays: the Dwarves' Boar Riders, Bolt
  Throwers and Gyrocopters, and Wolves, Ogres and Harpies. A hero standing there hires what waits.
- **A rival that remembers**: it keeps track of a host of yours it has seen, and in a country it will not
  leave its town to one that has come out.
- **A town is a tree**: nineteen places, each drawn after what it needs. The hall has four levels (the
  fourth in one town only) and the walls three; a storehouse brings timber and iron; and three times a town
  takes one building of two and can never have the other: a Chapel or a Training Ground, a Muster Field or
  a Mint, an order of riders or a guild of bows. A town you take may have been built the other way.
- **Getting about**: a road is twice as fast as a meadow; a hero sees nine tiles and a town twelve; a scout
  knows a mountain from a meadow before it gets there, so a road named into the fog is the road it will take;
  a tap on a rival hero in sight is a hunt, and the hunter follows where it goes; and The Way Home sets a hero
  and its company down in a town of yours at once.
- **Battles of any size**: past seventy-two a side, the field holds figures that each stand for several
  soldiers and lose them one at a time.
- **A painted world**, made entirely in code: castles laid stone by stone, light that comes up in the morning
  and goes down with windows and fires burning, cloud shadows and birds, water that glints, an old map with a
  burnt edge over everything nobody has seen, heroes with painted portraits, and battles with sparks, fire and
  smoke. There are no picture files; three typefaces (Cinzel, Cinzel Decorative and Alegreya Sans, all under the
  SIL Open Font License) are bundled.
- **Greywater Vale**, the small country, drawn by hand: meadow, snow in the north and heath in the south, a river with
  three bridges that wild things hold, mines to flag, chests, a lookout, and parchment over everything nobody
  has seen. The light and the shadows go round with the day.
- **Three peoples**, chosen before a realm begins; your rival is of another. **The Castle**: steel in ranks,
  Swordsmen, Archers, Pikemen, Knights, Catapults and Dragons behind a curtain wall. **The Saurians**:
  lizardfolk and the beasts they herd, Raptors, Spitters, Hornbacks, Skywings, Thunderers and a Tyrant, in a
  stockade round a sun stone. **The Dwarves**: guns and engines, Axemen, Handgunners, Longrifles, Steam
  Wagons, Mortars and an Iron Colossus, in a hold cut into a hill. Each has its own town, its own six
  creatures and its own three heroes, and the rules are the same for all.
- **A town** that grows from a list, one building a morning: six dwellings, a hall for gold, walls, a place
  to call more heroes, a place where arms are made, a place where magic is taught. Creatures grow by the week.
- **Gold, timber, iron and crystal**: mines on the map pay whoever's flag flies on them. A town's first
  buildings are made of timber, its arms and engines of iron, its best of crystal, and a Market trades any
  of them for another at twice its worth.
- **Heroes** with a face, a class and one thing each is known for (a Knight's blades, a Ranger's bows and
  far sight, a Healer's morning after; a Hunt-lord's teeth, a Stalker's long march, a Shaman's morning
  after; a Thane's clansfolk, an Engineer's engines, a Runesmith's deep mana). They lead armies, learn from the fights they win, and pick one of two
  skills at each level. A road has up to six stops and may run into the fog; heroes can share a town, travel
  together and fight side by side.
- **Treasure**: old graves on the map, each with an artifact in it and something guarding it. A hero carries
  four, each does one thing while it is carried, and which grave holds what changes from game to game.
- **Magic**: a Mages' Tower and wayside shrines teach eight spells. Some are cast in the morning (march
  further, see further, go home at once); one is made ready and the hero casts it in every fight: a boon for
  its army, or a Fireball or a Thunderbolt that you watch land. Mana comes
  back by night, and at a well.
- **Battles that fight themselves**: who beats whom, reach, armour, a hero beside its army. A card says how a
  fight would go before you commit to it.
- **A rival** who plays by the same rules through the same fog, at two levels, and a game that is kept every
  morning.

Still to come, with the Deep Realm: a
town that branches, research, and a tree for every hero class; several rival rulers, who remember; quests; and
a story of linked maps.

Foothold began as a real-time game of toy soldiers on a paper map (Classic, and the four-corner Frenzy). The
Realm took its place in December 2026; the old games are in the repository's history, and their rules engine
is the Realm's battlefield. The design lives in the design doc linked from `CLAUDE.md`.

## Play

Open the build on your phone, turn it sideways, and add it to the home screen. After the first visit it runs
with no connection. How to play, on the menu, has the rest.

## Develop

```
npm install
npm run dev          # local server
npm test             # the rules' tests (Vitest): the Realm's, and the battlefield's
npm run build        # type-check and build to dist/
npm run e2e          # phone-sized touch tests (Playwright) against the build
npx tsx lab/realm.ts 12 1 0   # the rival against itself: 12 games, Normal against Easy (--trace prints one day by day;
                              #   --peoples=dino,knight sets Saurians against the Castle)
npx tsx lab/_peoples.ts       # the peoples against each other and the wild: retinues, a week's growth, creature by creature
npx tsx lab/_wild.ts --rows   # the wild things: each guard against a led host of each people (3000 --new: kind by kind)
npx tsx lab/_battle.ts        # set battles on the battlefield
npx tsx lab/matrix.ts         # every unit the battlefield knows against every other at equal cost
npx tsx lab/_realmmap.ts      # the map as letters
```

Set `CHROME=/path/to/chrome` to run the touch tests and `npm run icons` with a browser you already have.

## Layout

- `src/realm` is the game's rules: pure, deterministic, whole-number maths. A game is its seed and the orders
  of each morning, which is what makes saving, the rival's forecasts and (later) two players possible.
- `src/sim` is the battlefield: the old game's rules engine, on which every fight is fought, soldier by
  soldier, with no dice. It is fair to both ends of the field.
- `src/ai` is the rival. It sees only what its side has seen and gives its orders through the same door as
  the player.
- `src/app` is the phone interface: the painted map, touch input and the panels. There are no art files:
  every picture is painted by the game itself (`src/app/realm/art.ts`, finished by `toys.ts`).
- `lab` plays whole games with no screen attached, for balance and for the report in `docs/BALANCE.md`.
- `e2e` drives the built app at phone sizes with touch, and checks that a browser plays the identical game to
  Node.
