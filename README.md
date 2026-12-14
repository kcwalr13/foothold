# Foothold

A strategy game for a phone held in landscape.

Foothold is **the Realm**: a slow game of mornings and days in a painted fantasy world. You rule a town at
the edge of a realm, with a rival across the river. Each morning the world waits, with no clock running, while
you send your heroes down their roads, build one thing in town and recruit; then the day plays out by itself
for both rulers at once, armies that meet fight it out while you watch, and dusk tells you what happened. Take
the rival's town to win.

What is in (gates 1 and 2 of five, passed Dec 13, 2026):

- **Greywater Vale**, drawn entirely in code: meadow, snow in the north and heath in the south, a river with
  three bridges that wild things hold, mines to flag, chests, a lookout, and parchment over everything nobody
  has seen. The light and the shadows go round with the day.
- **A town of the Castle's people** that grows from a list, one building a morning: dwellings for Swordsmen,
  Archers, Pikemen, Knights, Catapults and Dragons, a Town Hall for gold, Walls, a Tavern for more heroes, a
  Smithy for better blades and mail. Creatures grow by the week.
- **Heroes** with a face, a class and one thing each is known for (a Knight's blades, a Ranger's bows and
  far sight, a Healer's morning after). They lead armies, learn from the fights they win, and pick one of two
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

Still to come: the other two peoples, sharper rivals, and a story of linked maps.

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
npx tsx lab/realm.ts 12 1 0   # the rival against itself: 12 games, Normal against Easy (--trace prints one day by day)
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
