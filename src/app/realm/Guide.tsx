// How to play, as a book: a list of chapters down the side, each with its picture, and one of them open at a
// time. Nobody reads a wall; somebody who wants to know about roads reads about roads.
import { K, betterOf, def, type Faction } from '../../kinds';
import { useState } from 'preact/hooks';
import { TRICKS, hexDef } from '../../hex/data';
import { PLAYABLE, people } from '../../realm/data';
import { creatureIcon } from './bits';
import { icon } from './icons';

interface Chapter { icon: string; name: string; text: readonly string[]; folk?: Faction; kinds?: readonly number[] }

const CHAPTERS: readonly Chapter[] = [
  { icon: 'sun', name: 'The morning', text: [
    'No clock runs. Tap a hero, then a place: its road is drawn, with a number where each night falls. When you have decided, Begin the day.',
    'Town opens your town. The scroll beside your heroes’ faces opens the orders of the one you picked. A hero with the day before it and nothing to do dozes on its face.',
    'Drag to pan, pinch to zoom. Tap a hero’s face to go to it, and again for its own sheet. A realm is kept every morning: leave whenever you like.'] },
  { icon: 'moon', name: 'The day', text: [
    'Both rulers’ orders play out at the same moment, and nobody can touch them. A hero keeps to its road on the days after until it arrives. Dusk tells you what happened, and what the morning brings.'] },
  { icon: 'boot', name: 'Roads', text: [
    'While a road leaves some of the day unused, tap another place and the hero goes on there the same day: a road may have six stops. The bar under a hero’s face shows how much of today’s march is spoken for.',
    'A road is twice as fast as a meadow: ten tiles of open ground in a day, or twenty of road.',
    'You can name a place in the fog: your scouts know the lie of the land, so the hero takes the road that is really there, and it starts no fight it was not sent to.'] },
  { icon: 'keep', name: 'The town', text: [
    'You stand looking over it. Every place it has built is there: tap one to see what it does, and to recruit, trade or hire where it stands. A hammer in a ring marks ground where something can be built this morning. Drag to look along the valley.',
    'One building a morning. A dwelling brings its creatures at once and more every week (seven days): they wait in its yard until you recruit them, into a hero standing in town or into the garrison. Recruit, at the side, takes everyone you can pay for at one tap.',
    'Walls put a wall and a gate before whoever defends, and a tower for each level. The Smithy makes every soldier hit harder and take less.'] },
  { icon: 'hammer', name: 'The town’s tree', text: [
    'Build, at the side, opens a town’s places as a tree: each stands after what it needs. Tap one to see what its next level costs and what stands in its way; the bar under the tree builds it.',
    'The hall wants its tavern, then its market, then the third level of walls, and its fourth level may stand in only one of your towns. A storehouse brings timber and iron.',
    'Three times a town takes one of two and can never have the other: some of your fallen getting up after a fight near home, or heroes hired at level 3; more of its first three creatures every week, or a fifth more gold from its hall; riders, or bows, that cost less there and hit harder everywhere.',
    'The third level of walls keeps a watch of its own, which comes into the garrison as a week begins. A town you take may have been built the other way.'] },
  { icon: 'dummy', name: 'Better creatures', text: [
    'Each of a town’s six dwellings has a second level. From then on it raises a better form of its creature: about a quarter stronger, a third dearer, and able to do one thing the plain one cannot. Men-at-arms strike back at everyone; Longbowmen shoot as hard at any distance; a Tyrant King’s blow falls on all about it.',
    'The ones you already lead can be made over, in a town that raises the better form, for the difference in price: look under Recruit, or tap the dwelling. Whatever hones or favours a creature does the same for its better form.',
    'The first three dwellings want the hall’s second level, the next two the Smithy’s, and the greatest creature’s a second circle of magic.'] },
  { icon: 'gold', name: 'Gold, timber, iron and crystal', text: [
    'Your town pays gold every morning, and a mine pays whoever’s flag flies on it.',
    'A town’s first buildings are made of timber, from a sawmill; arms and engines want iron, from an iron mine; the best buildings and creatures want crystal, from a crystal mine or a cleared bridge. You begin with a little timber and iron, and a sawmill stands near your town with nobody over it.',
    'A Market in a town of yours trades any of the four for another, at twice its worth.'] },
  { icon: 'swords', name: 'A battle', text: [
    'When your hero meets an enemy the day stops, and you command the field. Each kind of creature is one figure with its number at its feet. A round gives every one of them a turn, the fastest first: the row along the top is who comes next.',
    'On its turn a stack goes somewhere, or goes and strikes, or shoots, or waits until later in the round, or stands on guard: hurt a third less, and whoever steps beside it is stopped. Tap an enemy and you see what the blow would do, to the last soldier, for there is no luck in it. Tap again, or the gold button, and it is done. To strike from another side, tap the hex you want to stand on.',
    'What is struck strikes back, once a round. So send in first whoever can bear it, and the rest strike free.',
    'Fight it for me, under More, hands the rest to your captains. Fall back ends a battle that is lost: whoever has an enemy beside them takes a last blow, and the rest get home.',
    'An easy win over wild things goes past without stopping the day. The menu can give you every battle, or leave them all to your captains.'] },
  { icon: 'map', name: 'The ground', text: [
    'The field is the place on the map where you met, and it is the same field whenever anybody fights there. Rocks stop feet and arrows. In woods, shots do a third less. A bog takes twice the pace. From a rise, a shot carries three hexes further.',
    'A shot does full harm within six hexes and half beyond. With an enemy beside it a stack cannot shoot at all, and has only its knives: so guard your bows, and get to theirs.',
    'A place’s card says how the fight would go if your captain fought it. With your own hand on it, it should go better. A Normal rival’s heroes think further ahead than your captain does: against one, give yourself a little more than the card asks.'] },
  { icon: 'keep', name: 'Sieges', text: [
    'A town with walls is fought at its walls. The first level is a wall, a gate and a tower. The second adds a ditch, which stops whoever steps in it, and another tower. The third has three.',
    'Every attacker brings a ram, which strikes the gate each round from the second: it takes two, three or four blows. Catapults, Mortars, Thunderers, Tyrants and a Colossus break the wall itself. What flies goes over.',
    'Towers shoot as each round begins. Whoever shoots from behind the wall is in cover and does full harm at any distance.'] },
  { icon: 'flag', name: 'Going after a rival', text: [
    'Tap a rival hero you can see and yours goes after it: its road ends wherever that hero stands, all through the day and on the mornings after, for as long as it is in sight. Out of sight, yours makes for where it was last seen.',
    'One that goes to ground behind its own walls is not followed in: your hero draws up beside the town.'] },
  { icon: 'star', name: 'Heroes', text: [
    'A hero goes on levelling for as long as it fights: every level buys a rank of its tree. Each is known for one thing: under a Knight, blades hit harder; under a Ranger, Archers do full harm further off, and she sees further through the fog; after a fight a Healer wins, some of the fallen get up again. Tap a hero’s face to see it.',
    'Every class has a tree of its own: three branches, and a fourth for the road that everybody has. The fifth rank of a branch is worth waiting for: a charge, two spells a round, gold every morning. After five, a branch goes on by its skill alone, for ever. Its tree is on a hero’s sheet.',
    'A beaten hero is back in your town two days later with nobody under its banner. The Tavern hires a second and a third; a Tavern in a town another people built calls that people’s heroes, and a ruler may lead five.',
    'Your heroes may stand in one town or on one tile, and walk past each other; tell one to travel with another and they march as one, as far as the slower can, and fight as one host: the best of what each knows counts for all, and any of them casts the round’s spell.'] },
  { icon: 'lore', name: 'Research', text: [
    'An Academy, which any town with a Mages’ Tower can raise, lets your whole realm study: one thing at a time, on four shelves that everybody has and a fifth that is your people’s own. Tap the count of lore along the top to see the shelves and choose.',
    'Lore pays for it. Every Academy makes ten a morning, and more lies with the artifacts in old graves, in lairs, and with whatever holds a way. When there is enough, the study is learnt at dusk and is yours for good.',
    'Each study wants the one before it on its shelf, and a game is long enough for a little more than half of them all. A second Academy, in a second town, is twice the lore.'] },
  { icon: 'chalice', name: 'Treasure', text: [
    'An old grave holds an artifact, and its card says which before you fight for it: a trinket, a treasure or a relic. A hero carries four, and each does one thing while it is carried.',
    'Tap a hero’s face to see what it carries; heroes standing together can hand things to each other, and in your own town a hero can leave something for another to take up. A fifth thing stays in its grave until a hand is free. A beaten hero keeps what it carries.'] },
  { icon: 'book', name: 'Magic', text: [
    'A Mages’ Tower in your town teaches spells to heroes standing in it, a circle for each of its three levels, and shrines on the map teach others to any hero who comes by. A hero knows eight. A blue mark on a hero’s face says there is a spell to be learnt where it stands.',
    'Spells of the road are cast in the morning from the hero’s sheet: a Tailwind to march further, a Hawk’s Eye to see further, and, from a tower’s second level, The Way Home, which sets a hero down in a town of yours at once, with any hero that travels with it (a hero that knows it has it among its orders too: two taps).',
    'Spells of battle are cast on the field, one a round, on any of your turns. Fire, lightning and thorns; Fury, Stoneskin and Haste for one of yours; Mire and Daze for one of theirs; Mending for the fallen; Blink, to be somewhere else; and Wolves, if you call them. They grow with the hero’s level.',
    'Spells cost mana, which comes back a little every night, all of it in a town with a tower, and at a well.'] },
  { icon: 'map', name: 'The map and its countries', text: [
    'Parchment covers what nobody has seen. Take the rival’s town to win. Lose your last town and you have lost. Greywater Vale is small: three bridges cross the river between the two towns, and wild things hold each.',
    'A large or a huge country is made new for every realm: regions walled off from one another by mountains and rivers, with a few ways between them and wild things on every one. Your home is yours for the walking; the marches about it are held more strongly, the deeps beyond more strongly still, and the heart of the country, where the best of everything lies, most of all.',
    'Wild things grow every week, wherever they are. The map button, by the menu, shows the whole country as far as you have seen it: tap it there to go there.'] },
  { icon: 'horn', name: 'Lairs and bands', text: [
    'Beyond your home, most countries have a lair. While it stands, a band comes out of it every week or two and sits at the crossroads, where you can see it. When a mine in that country flies a flag and nobody watches it, the band marks it, you are told, and three days later the flag is down and the band holds the mine.',
    'Three answers: break the band at the crossroads, stand a hero by the mine, or clear out the lair, which ends its bands for good and pays well.'] },
  { icon: 'lostflag', name: 'Towns that are nobody’s', text: [
    'In the deeps stand towns of the three peoples with garrisons of their own, which grow by the week as wild things do. Take one and it is yours: to build, to draw income from, and to recruit its builders’ creatures in, whatever your own people. That is how a Castle ruler comes to lead Hornbacks.',
    'The name beside a town’s own takes you from one town of yours to the next. You have lost only when your last town has.'] },
  { icon: 'scales', name: 'Dwellings', text: [
    'In the marches stand dwellings whose creatures serve whoever pays: the Dwarves’ Boar Riders, Bolt Throwers (twice as hard on what flies) and Gyrocopters, and Wolves, Ogres and Harpies. Wild things hold each at first.',
    'After that a hero standing there in the morning hires what waits, from its own sheet: a few come every week, and no more wait than two weeks’ worth. A dwelling is nobody’s and stays so.'], kinds: [K.Runner, K.Flak, K.Gunship, K.Wolf, K.Ogre, K.Harpy] },
  { icon: 'banner', name: 'Peoples', text: [
    'You choose yours before a realm begins, and your rival is of another. Each has its own town, its own six creatures and its own three heroes; the rules are the same for all. A town recruits its builders’ creatures whoever holds it.'] },
  { icon: 'shield', name: 'The Castle’s creatures', folk: 'knight', text: [] },
  { icon: 'skull', name: 'The Saurians’ creatures', folk: 'dino', text: [] },
  { icon: 'anvil', name: 'The Dwarves’ creatures', folk: 'green', text: [] },
  { icon: 'crown', name: 'Wild things', kinds: [K.Goblin, K.Wolf, K.Brigand, K.Ogre, K.Spider, K.Troll, K.Harpy, K.Wraith, K.HillGiant, K.Wyvern, K.Golem, K.Skeleton, K.Lich, K.Wyrm], text: [
    'Goblins, Wolves, Brigands and Giant Spiders are about every home; Ogres, Trolls, Harpies and Wraiths hold the marches; Giants, Wyverns, Stone Golems and Skeletons the deeps; and at the heart are a Lich with its dead, and an old Dragon asleep on each hoard. The great ones grow slowly: one Dragon is not two a week later.'] },
];

export function Guide() {
  const [at, setAt] = useState(0), c = CHAPTERS[at]!;
  const kinds = c.kinds ?? (c.folk && PLAYABLE.includes(c.folk) ? people(c.folk).creatures.flatMap((q) => [q.kind as number, betterOf(q.kind) as number]) : []);
  return (
    <div class="guide">
      <div class="g-list" role="group" aria-label="Chapters">
        {CHAPTERS.map((q, i) => <button key={q.name} class={i === at ? 'on' : ''} aria-pressed={i === at} onClick={() => setAt(i)}><img src={icon(q.icon)} alt="" />{q.name}</button>)}
      </div>
      <div class="how" key={at}>
        <b class="g-title">{c.name}</b>
        {c.text.map((t, i) => <p key={i}>{t}</p>)}
        {kinds.length > 0 && <div class="g-tricks">{kinds.map((k) => (
          <div key={k}><img src={creatureIcon(k, c.folk ? 0 : -1)} alt="" /><p><b>{def(k).plural}.</b> {hexDef(k).tricks.map((q) => <span key={q}><i>{TRICKS[q].name}.</i> {TRICKS[q].says}. </span>)}{hexDef(k).fly ? 'It flies. ' : ''}{hexDef(k).great ? 'Pikes hurt it twice.' : ''}</p></div>
        ))}</div>}
      </div>
    </div>
  );
}
