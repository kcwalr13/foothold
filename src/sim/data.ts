// Content data: every balance number lives here, not in code paths or the design doc.
import { C, K, TILE, type Def, type Faction, type Kind } from './types';

const t = (tiles: number) => Math.round(tiles * TILE);

const base = {
  gas: 0, speed: 0, range: 0, dmg: 0, cooldown: 0, vs: [100, 100, 100, 100] as const, splash: 0, minRange: 0, setup: 0,
  air: false, melee: false, charge: 0, raider: false, guard: false, brood: 1, size: 0, provides: 0, levels: 1, building: false, hero: false, needs: [] as Kind[], tier: 1,
};

/** A research item of Classic's: one level, studied at `at` once `needs` stand. Cost and time are for that level. */
const study = (kind: Kind, name: string, short: string, at: Kind, needs: Kind[], cost: number, gas: number, time: number, tier = 1, levels = 1): Def => ({
  ...base, kind, name, plural: name, short, cls: C.Structure, hp: 1, cost, gas, time, supply: 0, radius: 0, sight: 0, madeAt: at, needs, tier, levels,
});

export const DEFS: Record<number, Def> = {
  // ---------------------------------------------------------------- Green Army units
  [K.Worker]: {
    ...base, kind: K.Worker, name: 'Worker', plural: 'Workers', short: 'Worker', cls: C.Light, hp: 40, cost: 50, time: 80, supply: 1,
    speed: 62, radius: t(0.26), sight: 6, madeAt: K.HQ,
  },
  [K.Trooper]: {
    ...base, kind: K.Trooper, name: 'Handgunner', plural: 'Handgunners', short: 'Gunner', cls: C.Light, hp: 45, cost: 50, time: 150, supply: 1,
    speed: 62, radius: t(0.3), sight: 8, range: t(5), dmg: 6, cooldown: 8, vs: [100, 50, 55, 50], madeAt: K.Barracks,
  },
  [K.Lancer]: {
    ...base, kind: K.Lancer, name: 'Longrifle', plural: 'Longrifles', short: 'Rifle', cls: C.Light, hp: 60, cost: 75, time: 170, supply: 1,
    speed: 54, radius: t(0.32), sight: 8, range: t(7.25), dmg: 24, cooldown: 22, vs: [40, 170, 0, 200], madeAt: K.Barracks,
  },
  [K.Runner]: {
    ...base, kind: K.Runner, name: 'Boar Rider', plural: 'Boar Riders', short: 'Boar', cls: C.Light, hp: 45, cost: 60, time: 140, supply: 1,
    speed: 100, radius: t(0.3), sight: 9, range: t(3), dmg: 4, cooldown: 5, vs: [100, 40, 0, 25], raider: true, madeAt: K.Barracks,
  },
  [K.Tank]: {
    ...base, kind: K.Tank, name: 'Steam Wagon', plural: 'Steam Wagons', short: 'Wagon', cls: C.Armoured, hp: 280, cost: 125, gas: 100, time: 280, supply: 3,
    speed: 56, radius: t(0.46), sight: 8, range: t(5.5), dmg: 20, cooldown: 14, vs: [100, 70, 0, 100], splash: t(0.9), madeAt: K.Factory,
  },
  [K.Mortar]: {
    ...base, kind: K.Mortar, name: 'Mortar', plural: 'Mortars', short: 'Mortar', cls: C.Light, hp: 100, cost: 125, gas: 100, time: 300, supply: 3,
    speed: 46, radius: t(0.4), sight: 11, range: t(11), minRange: t(4.5), dmg: 34, cooldown: 32, vs: [100, 50, 0, 150], splash: t(1.1), setup: 20,
    madeAt: K.Factory,
  },
  [K.Flak]: {
    ...base, kind: K.Flak, name: 'Bolt Thrower', plural: 'Bolt Throwers', short: 'Bolt', cls: C.Armoured, hp: 170, cost: 75, gas: 75, time: 220, supply: 2,
    speed: 62, radius: t(0.42), sight: 9, range: t(7), dmg: 9, cooldown: 5, vs: [0, 0, 100, 0], splash: t(0.9), madeAt: K.Factory,
  },
  [K.Gunship]: {
    ...base, kind: K.Gunship, name: 'Gyrocopter', plural: 'Gyrocopters', short: 'Gyro', cls: C.Air, hp: 170, cost: 150, gas: 150, time: 300, supply: 3,
    speed: 92, radius: t(0.42), sight: 9, range: t(4.5), dmg: 14, cooldown: 9, vs: [75, 160, 0, 70], air: true, raider: true, madeAt: K.Airfield,
  },
  [K.Jugger]: {
    ...base, kind: K.Jugger, name: 'Iron Colossus', plural: 'Iron Colossi', short: 'Colossus', cls: C.Armoured, hp: 800, cost: 300, gas: 225, time: 450, supply: 6,
    speed: 42, radius: t(0.6), sight: 9, range: t(6), dmg: 42, cooldown: 18, vs: [100, 110, 0, 110], splash: t(0.9), madeAt: K.Factory, needs: [K.Heavy],
  },
  // ---------------------------------------------------------------- Green Army buildings
  [K.HQ]: {
    ...base, kind: K.HQ, name: 'Headquarters', plural: 'Headquarters', short: 'HQ', cls: C.Structure, hp: 1200, cost: 400, time: 450, supply: 0,
    radius: t(2), sight: 10, size: 4, provides: 40, building: true,
  },
  [K.Refinery]: {
    ...base, kind: K.Refinery, name: 'Refinery', plural: 'Refineries', short: 'Refinery', cls: C.Structure, hp: 400, cost: 75, time: 200, supply: 0,
    radius: t(1), sight: 6, size: 2, building: true,
  },
  [K.Barracks]: {
    ...base, kind: K.Barracks, name: 'Barracks', plural: 'Barracks', short: 'Barracks', cls: C.Structure, hp: 550, cost: 150, time: 300, supply: 0,
    radius: t(1.5), sight: 8, size: 3, building: true,
  },
  [K.Factory]: {
    ...base, kind: K.Factory, name: 'Factory', plural: 'Factories', short: 'Factory', cls: C.Structure, hp: 700, cost: 200, gas: 100, time: 350, supply: 0,
    radius: t(1.5), sight: 8, size: 3, needs: [K.Barracks], building: true, tier: 2,
  },
  [K.Airfield]: {
    ...base, kind: K.Airfield, name: 'Airfield', plural: 'Airfields', short: 'Airfield', cls: C.Structure, hp: 600, cost: 150, gas: 100, time: 350, supply: 0,
    radius: t(1.5), sight: 8, size: 3, needs: [K.Barracks], building: true, tier: 2,
  },
  [K.Armory]: {
    ...base, kind: K.Armory, name: 'Armory', plural: 'Armories', short: 'Armory', cls: C.Structure, hp: 600, cost: 150, gas: 75, time: 300, supply: 0,
    radius: t(1.5), sight: 8, size: 3, needs: [K.Barracks], building: true,
  },
  [K.Heavy]: {
    ...base, kind: K.Heavy, name: 'Heavy Works', plural: 'Heavy Works', short: 'Heavy W.', cls: C.Structure, hp: 700, cost: 200, gas: 200, time: 400, supply: 0,
    radius: t(1.5), sight: 8, size: 3, needs: [K.Factory, K.Armory], building: true, tier: 3,
  },
  [K.Turret]: {
    ...base, kind: K.Turret, name: 'Turret', plural: 'Turrets', short: 'Turret', cls: C.Structure, hp: 280, cost: 100, time: 200, supply: 0,
    radius: t(1), sight: 9, range: t(6.5), dmg: 14, cooldown: 8, vs: [100, 60, 100, 100], size: 2, needs: [K.Barracks], building: true,
  },
  // ---------------------------------------------------------------- Dino Pack units
  // Every one of them hatches from an egg at a Nest; `time` is how long the egg takes.
  [K.Gatherer]: {
    ...base, kind: K.Gatherer, name: 'Gatherer', plural: 'Gatherers', short: 'Gatherer', cls: C.Light, hp: 40, cost: 50, time: 80, supply: 1,
    speed: 62, radius: t(0.26), sight: 6, madeAt: K.Nest,
  },
  [K.Raptor]: {
    ...base, kind: K.Raptor, name: 'Raptor', plural: 'Raptors', short: 'Raptor', cls: C.Light, hp: 24, cost: 50, time: 110, supply: 1,
    speed: 96, radius: t(0.26), sight: 8, range: t(0.55), dmg: 5, cooldown: 6, vs: [100, 50, 0, 50], melee: true, raider: true, brood: 2,
    madeAt: K.Nest, needs: [K.Den],
  },
  [K.Spitter]: {
    ...base, kind: K.Spitter, name: 'Spitter', plural: 'Spitters', short: 'Spitter', cls: C.Light, hp: 50, cost: 60, time: 130, supply: 1,
    speed: 64, radius: t(0.3), sight: 8, range: t(5), dmg: 7, cooldown: 7, vs: [100, 50, 50, 50], madeAt: K.Nest, needs: [K.Den],
  },
  [K.Horn]: {
    ...base, kind: K.Horn, name: 'Hornback', plural: 'Hornbacks', short: 'Hornback', cls: C.Armoured, hp: 230, cost: 100, gas: 50, time: 220, supply: 2,
    speed: 60, radius: t(0.44), sight: 8, range: t(0.6), dmg: 16, cooldown: 10, vs: [110, 70, 0, 150], melee: true, charge: 44,
    madeAt: K.Nest, needs: [K.Wallow],
  },
  [K.Ptero]: {
    ...base, kind: K.Ptero, name: 'Skywing', plural: 'Skywings', short: 'Skywing', cls: C.Air, hp: 110, cost: 100, gas: 75, time: 240, supply: 2,
    speed: 110, radius: t(0.38), sight: 9, range: t(1.4), dmg: 9, cooldown: 7, vs: [100, 100, 100, 50], air: true, raider: true,
    madeAt: K.Nest, needs: [K.Roost],
  },
  [K.Bronto]: {
    ...base, kind: K.Bronto, name: 'Thunderer', plural: 'Thunderers', short: 'Thunderer', cls: C.Armoured, hp: 650, cost: 200, gas: 150, time: 320, supply: 4,
    speed: 40, radius: t(0.62), sight: 8, range: t(0.8), dmg: 40, cooldown: 20, vs: [100, 60, 0, 220], splash: t(1.3), melee: true,
    madeAt: K.Nest, needs: [K.Wallow],
  },
  [K.Rex]: {
    ...base, kind: K.Rex, name: 'Tyrant', plural: 'Tyrants', short: 'Tyrant', cls: C.Armoured, hp: 850, cost: 275, gas: 225, time: 400, supply: 6,
    speed: 58, radius: t(0.6), sight: 9, range: t(0.75), dmg: 55, cooldown: 14, vs: [80, 180, 0, 100], melee: true, charge: 20,
    madeAt: K.Nest, needs: [K.Cave],
  },
  [K.Egg]: {
    ...base, kind: K.Egg, name: 'Egg', plural: 'Eggs', short: 'Egg', cls: C.Structure, hp: 60, cost: 0, time: 0, supply: 0,
    radius: t(0.3), sight: 2,
  },
  // ---------------------------------------------------------------- Dino Pack buildings
  // Each costs its price and the Gatherer that becomes it, and all but the Nest and the Dig go on nesting ground.
  [K.Nest]: {
    ...base, kind: K.Nest, name: 'Nest', plural: 'Nests', short: 'Nest', cls: C.Structure, hp: 1100, cost: 300, time: 400, supply: 0,
    radius: t(2), sight: 10, size: 4, provides: 40, building: true,
  },
  [K.Dig]: {
    ...base, kind: K.Dig, name: 'Dig', plural: 'Digs', short: 'Dig', cls: C.Structure, hp: 350, cost: 50, time: 180, supply: 0,
    radius: t(1), sight: 6, size: 2, building: true,
  },
  [K.Den]: {
    ...base, kind: K.Den, name: 'Den', plural: 'Dens', short: 'Den', cls: C.Structure, hp: 500, cost: 100, time: 280, supply: 0,
    radius: t(1.5), sight: 8, size: 3, building: true,
  },
  [K.Wallow]: {
    ...base, kind: K.Wallow, name: 'Wallow', plural: 'Wallows', short: 'Wallow', cls: C.Structure, hp: 600, cost: 150, gas: 100, time: 330, supply: 0,
    radius: t(1.5), sight: 8, size: 3, needs: [K.Den], building: true, tier: 2,
  },
  [K.Roost]: {
    ...base, kind: K.Roost, name: 'Roost', plural: 'Roosts', short: 'Roost', cls: C.Structure, hp: 550, cost: 100, gas: 100, time: 330, supply: 0,
    radius: t(1.5), sight: 8, size: 3, needs: [K.Den], building: true, tier: 2,
  },
  [K.BonePit]: {
    ...base, kind: K.BonePit, name: 'Bone Pit', plural: 'Bone Pits', short: 'Bone Pit', cls: C.Structure, hp: 550, cost: 100, gas: 75, time: 280, supply: 0,
    radius: t(1.5), sight: 8, size: 3, needs: [K.Den], building: true,
  },
  [K.Cave]: {
    ...base, kind: K.Cave, name: 'Great Cave', plural: 'Great Caves', short: 'Cave', cls: C.Structure, hp: 650, cost: 150, gas: 200, time: 400, supply: 0,
    radius: t(1.5), sight: 8, size: 3, needs: [K.Wallow, K.BonePit], building: true, tier: 3,
  },
  [K.Volcano]: {
    ...base, kind: K.Volcano, name: 'Volcano', plural: 'Volcanoes', short: 'Volcano', cls: C.Structure, hp: 260, cost: 50, time: 200, supply: 0,
    radius: t(1), sight: 9, range: t(6.5), dmg: 14, cooldown: 8, vs: [100, 60, 100, 100], size: 2, needs: [K.Den], building: true,
  },
  // ---------------------------------------------------------------- Castle Knights units
  // Fewer pieces, and tougher ones: foot soldiers who fight hand to hand in front, Archers behind, Knights on
  // horseback to run infantry down, Catapults for walls and a Dragon for the last word.
  [K.Peasant]: {
    ...base, kind: K.Peasant, name: 'Peasant', plural: 'Peasants', short: 'Peasant', cls: C.Light, hp: 40, cost: 50, time: 80, supply: 1,
    speed: 62, radius: t(0.26), sight: 6, madeAt: K.Castle,
  },
  [K.Swordsman]: {
    ...base, kind: K.Swordsman, name: 'Swordsman', plural: 'Swordsmen', short: 'Sword', cls: C.Light, hp: 95, cost: 65, time: 160, supply: 1,
    speed: 62, radius: t(0.3), sight: 8, range: t(0.55), dmg: 8, cooldown: 8, vs: [100, 60, 0, 60], splash: t(0.35), melee: true, charge: 40, madeAt: K.Garrison,
  },
  [K.Archer]: {
    ...base, kind: K.Archer, name: 'Archer', plural: 'Archers', short: 'Archer', cls: C.Light, hp: 40, cost: 55, time: 150, supply: 1,
    speed: 60, radius: t(0.3), sight: 9, range: t(6), dmg: 7, cooldown: 8, vs: [100, 50, 80, 50], madeAt: K.Garrison,
  },
  [K.Pikeman]: {
    ...base, kind: K.Pikeman, name: 'Pikeman', plural: 'Pikemen', short: 'Pike', cls: C.Light, hp: 95, cost: 75, time: 170, supply: 1,
    speed: 58, radius: t(0.32), sight: 8, range: t(1.1), dmg: 20, cooldown: 14, vs: [50, 190, 0, 150], melee: true, charge: 30, madeAt: K.Garrison,
  },
  [K.Knight]: {
    ...base, kind: K.Knight, name: 'Knight', plural: 'Knights', short: 'Knight', cls: C.Armoured, hp: 300, cost: 150, gas: 100, time: 280, supply: 3,
    speed: 84, radius: t(0.46), sight: 9, range: t(0.7), dmg: 18, cooldown: 11, vs: [120, 70, 0, 80], splash: t(0.4), melee: true, charge: 40, madeAt: K.Stable,
  },
  [K.Catapult]: {
    ...base, kind: K.Catapult, name: 'Catapult', plural: 'Catapults', short: 'Catapult', cls: C.Light, hp: 110, cost: 150, gas: 100, time: 320, supply: 3,
    speed: 40, radius: t(0.44), sight: 11, range: t(11.5), minRange: t(5), dmg: 40, cooldown: 36, vs: [100, 50, 0, 180], splash: t(1.2), setup: 24,
    madeAt: K.Workshop,
  },
  [K.Dragon]: {
    ...base, kind: K.Dragon, name: 'Dragon', plural: 'Dragons', short: 'Dragon', cls: C.Air, hp: 330, cost: 275, gas: 250, time: 420, supply: 6,
    speed: 84, radius: t(0.6), sight: 10, range: t(2.2), dmg: 18, cooldown: 10, vs: [100, 90, 80, 70], splash: t(0.8), air: true, madeAt: K.Lair,
  },
  // ---------------------------------------------------------------- The Realm's wild things (M7)
  // Nobody trains these: `cost` is only what one is worth in a fight, for forecasts, experience and the opponent's sums.
  [K.Goblin]: {
    ...base, kind: K.Goblin, name: 'Goblin', plural: 'Goblins', short: 'Goblin', cls: C.Light, hp: 45, cost: 30, time: 0, supply: 1,
    speed: 66, radius: t(0.26), sight: 8, range: t(0.5), dmg: 5, cooldown: 8, vs: [100, 60, 0, 60], melee: true, charge: 20,
  },
  [K.Wolf]: {
    ...base, kind: K.Wolf, name: 'Wolf', plural: 'Wolves', short: 'Wolf', cls: C.Light, hp: 60, cost: 45, time: 0, supply: 1,
    speed: 96, radius: t(0.3), sight: 9, range: t(0.55), dmg: 7, cooldown: 7, vs: [110, 60, 0, 50], melee: true, charge: 50,
  },
  [K.Brigand]: {
    ...base, kind: K.Brigand, name: 'Brigand', plural: 'Brigands', short: 'Brigand', cls: C.Light, hp: 40, cost: 50, time: 0, supply: 1,
    speed: 60, radius: t(0.3), sight: 9, range: t(5.5), dmg: 6, cooldown: 8, vs: [100, 50, 80, 50],
  },
  [K.Ogre]: {
    ...base, kind: K.Ogre, name: 'Ogre', plural: 'Ogres', short: 'Ogre', cls: C.Armoured, hp: 420, cost: 300, time: 0, supply: 4,
    speed: 54, radius: t(0.5), sight: 8, range: t(0.8), dmg: 30, cooldown: 14, vs: [110, 100, 0, 150], splash: t(0.6), melee: true, charge: 20,
  },
  // More wild things (M8): what each is, by the rules there were. `cost` is what one is worth in a fight, set
  // by open fights in the lab (`lab/_wild.ts`, `docs/BALANCE.md`), and nobody buys them.
  // Giant Spiders: quicker and worse than Wolves, and no use against mail.
  [K.Spider]: {
    ...base, kind: K.Spider, name: 'Giant Spider', plural: 'Giant Spiders', short: 'Spider', cls: C.Light, hp: 80, cost: 60, time: 0, supply: 1,
    speed: 86, radius: t(0.34), sight: 9, range: t(0.6), dmg: 10, cooldown: 8, vs: [120, 50, 0, 40], melee: true, charge: 44,
  },
  // Trolls throw rocks: the wild's only heavy shot. They stand off, and must be run down.
  [K.Troll]: {
    ...base, kind: K.Troll, name: 'Troll', plural: 'Trolls', short: 'Troll', cls: C.Armoured, hp: 480, cost: 500, time: 0, supply: 3,
    speed: 50, radius: t(0.46), sight: 9, range: t(4), dmg: 34, cooldown: 14, vs: [100, 80, 50, 120], splash: t(0.5),
  },
  // Harpies fly: only what shoots can touch them.
  [K.Harpy]: {
    ...base, kind: K.Harpy, name: 'Harpy', plural: 'Harpies', short: 'Harpy', cls: C.Air, hp: 70, cost: 115, time: 0, supply: 1,
    speed: 108, radius: t(0.34), sight: 9, range: t(1.2), dmg: 7, cooldown: 7, vs: [110, 60, 100, 40], air: true,
  },
  // Wraiths: mail is nothing to them. What is armoured dies of them, and plain steel and arrows see them off.
  [K.Wraith]: {
    ...base, kind: K.Wraith, name: 'Wraith', plural: 'Wraiths', short: 'Wraith', cls: C.Light, hp: 100, cost: 80, time: 0, supply: 1,
    speed: 70, radius: t(0.32), sight: 9, range: t(0.7), dmg: 16, cooldown: 10, vs: [70, 200, 0, 50], melee: true, charge: 20,
  },
  // Giants: an Ogre twice over.
  [K.HillGiant]: {
    ...base, kind: K.HillGiant, name: 'Giant', plural: 'Giants', short: 'Giant', cls: C.Armoured, hp: 1100, cost: 780, time: 0, supply: 8,
    speed: 50, radius: t(0.64), sight: 9, range: t(1.0), dmg: 60, cooldown: 18, vs: [110, 110, 0, 200], splash: t(0.8), melee: true, charge: 16,
  },
  // Wyverns: on the wing, with a sting for one thing at a time.
  [K.Wyvern]: {
    ...base, kind: K.Wyvern, name: 'Wyvern', plural: 'Wyverns', short: 'Wyvern', cls: C.Air, hp: 260, cost: 420, time: 0, supply: 4,
    speed: 96, radius: t(0.5), sight: 10, range: t(1.6), dmg: 20, cooldown: 10, vs: [100, 110, 100, 60], air: true,
  },
  // Stone Golems: slow, and a long time dying. They are for standing in a way.
  [K.Golem]: {
    ...base, kind: K.Golem, name: 'Stone Golem', plural: 'Stone Golems', short: 'Golem', cls: C.Armoured, hp: 1400, cost: 440, time: 0, supply: 6,
    speed: 36, radius: t(0.56), sight: 8, range: t(0.8), dmg: 55, cooldown: 20, vs: [80, 130, 0, 250], melee: true,
  },
  // An Old Dragon: fire over everything under it, and it reaches what flies.
  [K.Wyrm]: {
    ...base, kind: K.Wyrm, name: 'Old Dragon', plural: 'Old Dragons', short: 'Old Dragon', cls: C.Air, hp: 1600, cost: 2400, time: 0, supply: 12,
    speed: 70, radius: t(0.8), sight: 11, range: t(2.6), dmg: 60, cooldown: 12, vs: [100, 100, 100, 100], splash: t(1.1), air: true,
  },
  // A Lich: death thrown a long way, at anything, and a host of bones to stand in front of it.
  [K.Lich]: {
    ...base, kind: K.Lich, name: 'Lich', plural: 'Liches', short: 'Lich', cls: C.Light, hp: 500, cost: 750, time: 0, supply: 8,
    speed: 46, radius: t(0.36), sight: 11, range: t(7), dmg: 48, cooldown: 16, vs: [100, 100, 100, 60], splash: t(0.9),
  },
  [K.Skeleton]: {
    ...base, kind: K.Skeleton, name: 'Skeleton', plural: 'Skeletons', short: 'Skeleton', cls: C.Light, hp: 50, cost: 35, time: 0, supply: 1,
    speed: 58, radius: t(0.28), sight: 8, range: t(0.55), dmg: 7, cooldown: 8, vs: [100, 60, 0, 60], melee: true, charge: 24,
  },
  // ---------------------------------------------------------------- Castle Knights buildings
  // A Castle has arrow slits: it shoots for itself, nearly as hard as a Bastion, so a base is never undefended.
  [K.Castle]: {
    ...base, kind: K.Castle, name: 'Castle', plural: 'Castles', short: 'Castle', cls: C.Structure, hp: 1300, cost: 450, time: 480, supply: 0,
    radius: t(2), sight: 10, range: t(6.5), dmg: 12, cooldown: 8, vs: [100, 60, 100, 100], size: 4, provides: 40, building: true,
  },
  [K.Mill]: {
    ...base, kind: K.Mill, name: 'Mill', plural: 'Mills', short: 'Mill', cls: C.Structure, hp: 400, cost: 75, time: 200, supply: 0,
    radius: t(1), sight: 6, size: 2, building: true,
  },
  [K.Garrison]: {
    ...base, kind: K.Garrison, name: 'Garrison', plural: 'Garrisons', short: 'Garrison', cls: C.Structure, hp: 600, cost: 150, time: 300, supply: 0,
    radius: t(1.5), sight: 8, size: 3, building: true,
  },
  [K.Stable]: {
    ...base, kind: K.Stable, name: 'Stable', plural: 'Stables', short: 'Stable', cls: C.Structure, hp: 650, cost: 200, gas: 100, time: 350, supply: 0,
    radius: t(1.5), sight: 8, size: 3, needs: [K.Garrison], building: true, tier: 2,
  },
  [K.Workshop]: {
    ...base, kind: K.Workshop, name: 'Workshop', plural: 'Workshops', short: 'Workshop', cls: C.Structure, hp: 600, cost: 150, gas: 100, time: 350, supply: 0,
    radius: t(1.5), sight: 8, size: 3, needs: [K.Garrison], building: true, tier: 2,
  },
  [K.Smithy]: {
    ...base, kind: K.Smithy, name: 'Smithy', plural: 'Smithies', short: 'Smithy', cls: C.Structure, hp: 600, cost: 150, gas: 75, time: 300, supply: 0,
    radius: t(1.5), sight: 8, size: 3, needs: [K.Garrison], building: true,
  },
  [K.Lair]: {
    ...base, kind: K.Lair, name: "Dragon's Lair", plural: "Dragon's Lairs", short: 'Lair', cls: C.Structure, hp: 750, cost: 250, gas: 250, time: 420, supply: 0,
    radius: t(1.5), sight: 8, size: 3, needs: [K.Stable, K.Smithy], building: true, tier: 3,
  },
  [K.Bastion]: {
    ...base, kind: K.Bastion, name: 'Bastion', plural: 'Bastions', short: 'Bastion', cls: C.Structure, hp: 320, cost: 110, time: 220, supply: 0,
    radius: t(1), sight: 9, range: t(6.5), dmg: 14, cooldown: 8, vs: [100, 60, 100, 100], size: 2, needs: [K.Garrison], building: true,
  },
  // ---------------------------------------------------------------- neutral
  [K.Pile]: {
    ...base, kind: K.Pile, name: 'Blocks', plural: 'Blocks', short: 'Blocks', cls: C.Structure, hp: 1, cost: 0, time: 0, supply: 0,
    radius: t(0.5), sight: 0, size: 1,
  },
  [K.Cell]: {
    ...base, kind: K.Cell, name: 'Battery pack', plural: 'Battery packs', short: 'Batteries', cls: C.Structure, hp: 1, cost: 0, time: 0, supply: 0,
    radius: t(1), sight: 0, size: 2,
  },
  [K.Tower]: {
    ...base, kind: K.Tower, name: 'Watchtower', plural: 'Watchtowers', short: 'Tower', cls: C.Structure, hp: 1, cost: 0, time: 0, supply: 0,
    radius: t(0.5), sight: 0, size: 1,
  },
  // ---------------------------------------------------------------- Classic's camps
  // Tin guards: they stand where they were wound up and shoot the soldiers and heroes that come within reach, out to
  // further than a Lancer's. Every weapon does them its plain harm. `cost` is what a hero learns from one.
  [K.Sentry]: {
    ...base, kind: K.Sentry, name: 'Tin Sentry', plural: 'Tin Sentries', short: 'Sentry', cls: C.Light, hp: 260, cost: 60, time: 0, supply: 0,
    radius: t(0.45), sight: 0, range: t(7.5), dmg: 7, cooldown: 10, size: 1, building: true, guard: true,
  },
  [K.Giant]: {
    ...base, kind: K.Giant, name: 'Tin Giant', plural: 'Tin Giants', short: 'Giant', cls: C.Armoured, hp: 900, cost: 250, time: 0, supply: 0,
    radius: t(0.9), sight: 0, range: t(7.5), dmg: 20, cooldown: 12, splash: t(0.7), size: 2, building: true, guard: true,
  },
  // ---------------------------------------------------------------- Frenzy's heroes
  // One a side. `hp` and `dmg` are for level 1 and grow with level (`FRENZY.hpPer`, `dmgPer`).
  [K.Captain]: {
    ...base, kind: K.Captain, name: 'Captain', plural: 'Captains', short: 'Captain', cls: C.Armoured, hp: 520, cost: 0, time: 0, supply: 0,
    speed: 70, radius: t(0.36), sight: 10, range: t(5.5), dmg: 20, cooldown: 8, vs: [100, 100, 60, 100], hero: true,
  },
  [K.Alpha]: {
    ...base, kind: K.Alpha, name: 'Alpha', plural: 'Alphas', short: 'Alpha', cls: C.Armoured, hp: 1000, cost: 0, time: 0, supply: 0,
    speed: 84, radius: t(0.44), sight: 10, range: t(0.7), dmg: 30, cooldown: 9, vs: [100, 110, 0, 110], melee: true, charge: 30, hero: true,
  },
  // The Castle Knights' hero. These are a Frenzy hero's proportions, kept for the day it has a round of its own:
  // in Classic it leads an army on `LEADERS`' numbers, like the other two.
  [K.Champion]: {
    ...base, kind: K.Champion, name: 'Champion', plural: 'Champions', short: 'Champion', cls: C.Armoured, hp: 900, cost: 0, time: 0, supply: 0,
    speed: 76, radius: t(0.4), sight: 10, range: t(0.7), dmg: 28, cooldown: 9, vs: [100, 110, 0, 110], melee: true, charge: 20, hero: true,
  },
  // ---------------------------------------------------------------- Frenzy's own
  // The Green Army's free unit in Frenzy: a foot soldier with a fixed bayonet. Tougher than a Trooper and
  // quick on its feet, because it has to cross the ground a Trooper shoots over. It can't reach a flyer.
  [K.Bayonet]: {
    ...base, kind: K.Bayonet, name: 'Axeman', plural: 'Axemen', short: 'Axeman', cls: C.Light, hp: 80, cost: 50, time: 150, supply: 1,
    speed: 72, radius: t(0.3), sight: 8, range: t(0.55), dmg: 9, cooldown: 8, vs: [100, 60, 0, 60], melee: true, charge: 22,
  },
  // Two stand behind every base. Each brings in Blocks by itself, and upgrades are bought while one stands.
  // Its price is never paid: it sets what bringing one down is worth.
  [K.Collector]: {
    ...base, kind: K.Collector, name: 'Collector', plural: 'Collectors', short: 'Collector', cls: C.Structure, hp: 2500, cost: 600, time: 0, supply: 0,
    radius: t(1), sight: 7, size: 2, building: true,
  },
  // ---------------------------------------------------------------- research (cost and time are for the first level)
  [K.Weapons]: {
    ...base, kind: K.Weapons, name: 'Weapons', plural: 'Weapons', short: 'Weapons', cls: C.Structure, hp: 1, cost: 150, gas: 150, time: 600, supply: 0,
    radius: 0, sight: 0, madeAt: K.Armory, levels: 3,
  },
  [K.Armour]: {
    ...base, kind: K.Armour, name: 'Armour', plural: 'Armour', short: 'Armour', cls: C.Structure, hp: 1, cost: 150, gas: 150, time: 600, supply: 0,
    radius: 0, sight: 0, madeAt: K.Armory, levels: 3,
  },
  [K.Claws]: {
    ...base, kind: K.Claws, name: 'Claws', plural: 'Claws', short: 'Claws', cls: C.Structure, hp: 1, cost: 150, gas: 150, time: 600, supply: 0,
    radius: 0, sight: 0, madeAt: K.BonePit, levels: 3,
  },
  [K.Hide]: {
    ...base, kind: K.Hide, name: 'Hide', plural: 'Hide', short: 'Hide', cls: C.Structure, hp: 1, cost: 150, gas: 150, time: 600, supply: 0,
    radius: 0, sight: 0, madeAt: K.BonePit, levels: 3,
  },
  [K.Muster]: {
    ...base, kind: K.Muster, name: 'Muster', plural: 'Muster', short: 'Muster', cls: C.Structure, hp: 1, cost: 150, time: 0, supply: 0,
    radius: 0, sight: 0,
  },
  [K.Haul]: {
    ...base, kind: K.Haul, name: 'Haul', plural: 'Haul', short: 'Haul', cls: C.Structure, hp: 1, cost: 200, time: 0, supply: 0,
    radius: 0, sight: 0,
  },
  [K.Might]: {
    ...base, kind: K.Might, name: 'Might', plural: 'Might', short: 'Might', cls: C.Structure, hp: 1, cost: 200, time: 0, supply: 0,
    radius: 0, sight: 0,
  },
  [K.Grit]: {
    ...base, kind: K.Grit, name: 'Grit', plural: 'Grit', short: 'Grit', cls: C.Structure, hp: 1, cost: 200, time: 0, supply: 0,
    radius: 0, sight: 0,
  },
  [K.Tempo]: {
    ...base, kind: K.Tempo, name: 'Tempo', plural: 'Tempo', short: 'Tempo', cls: C.Structure, hp: 1, cost: 200, time: 0, supply: 0,
    radius: 0, sight: 0,
  },
  // ---------------------------------------------------------------- Classic's other research (what each does: TECH)
  [K.LongRifles]: study(K.LongRifles, 'Long Rifles', 'Rifles', K.Barracks, [K.Armory], 50, 150, 600),
  [K.Helmets]: study(K.Helmets, 'Helmets', 'Helmets', K.Barracks, [K.Armory], 50, 150, 600),
  [K.BigLoads]: study(K.BigLoads, 'Big Loads', 'Loads', K.HQ, [K.Armory], 100, 150, 700, 2),
  [K.HeavyShells]: study(K.HeavyShells, 'Heavy Shells', 'Shells', K.Factory, [K.Armory], 75, 175, 700, 2),
  [K.Afterburners]: study(K.Afterburners, 'Afterburners', 'Burners', K.Airfield, [K.Armory], 50, 150, 600, 2),
  [K.Concrete]: study(K.Concrete, 'Concrete', 'Concrete', K.Armory, [], 50, 150, 600),
  [K.FieldRepair]: study(K.FieldRepair, 'Field Repair', 'Repair', K.Heavy, [], 100, 250, 900, 3),
  [K.AcidSpit]: study(K.AcidSpit, 'Acid Spit', 'Acid', K.Den, [K.BonePit], 50, 150, 600),
  [K.SwiftFeet]: study(K.SwiftFeet, 'Swift Feet', 'Feet', K.Den, [K.BonePit], 50, 150, 600),
  [K.BigMouths]: study(K.BigMouths, 'Big Mouths', 'Mouths', K.Nest, [K.BonePit], 100, 150, 700, 2),
  [K.ThickSkulls]: study(K.ThickSkulls, 'Thick Skulls', 'Skulls', K.Wallow, [K.BonePit], 75, 175, 700, 2),
  [K.WideWings]: study(K.WideWings, 'Wide Wings', 'Wings', K.Roost, [K.BonePit], 50, 150, 600, 2),
  [K.HotRock]: study(K.HotRock, 'Hot Rock', 'Hot Rock', K.BonePit, [], 50, 150, 600),
  [K.Mending]: study(K.Mending, 'Mending', 'Mending', K.Cave, [], 100, 250, 900, 3),
  // ---------------------------------------------------------------- M6: tiers, and what the higher ones add to study
  // A tier is studied at a Headquarters (a Nest) once the first army building stands; the price is tier 2's, and
  // tier 3 costs `researchStep` more of each and takes 20 s longer, like any second level. Tier 3 also waits for
  // the research building (`researchBlock`).
  [K.TierG]: study(K.TierG, 'Tier', 'Tier', K.HQ, [K.Barracks], 150, 50, 350, 1, 2),
  [K.TierD]: study(K.TierD, 'Tier', 'Tier', K.Nest, [K.Den], 150, 50, 350, 1, 2),
  [K.Engines]: study(K.Engines, 'Tuned Engines', 'Engines', K.Factory, [], 75, 175, 700, 2),
  [K.Sidearms]: study(K.Sidearms, 'Sidearms', 'Sidearms', K.Barracks, [], 50, 150, 600, 2),
  [K.Plate]: study(K.Plate, 'Heavy Plate', 'Plate', K.Heavy, [], 100, 250, 900, 3),
  [K.Rockets]: study(K.Rockets, 'Rocket Pods', 'Rockets', K.Airfield, [], 100, 250, 900, 3),
  [K.Legs]: study(K.Legs, 'Strong Legs', 'Legs', K.Wallow, [], 75, 175, 700, 2),
  [K.Teeth]: study(K.Teeth, 'Sharp Teeth', 'Teeth', K.Den, [], 50, 150, 600, 2),
  [K.Jaws]: study(K.Jaws, 'Great Jaws', 'Jaws', K.Cave, [], 100, 250, 900, 3),
  [K.Talons]: study(K.Talons, 'Talons', 'Talons', K.Roost, [], 100, 250, 900, 3),
  // ---------------------------------------------------------------- the Castle Knights' research
  [K.Blades]: study(K.Blades, 'Blades', 'Blades', K.Smithy, [], 150, 150, 600, 1, 3),
  [K.Mail]: study(K.Mail, 'Mail', 'Mail', K.Smithy, [], 150, 150, 600, 1, 3),
  [K.TierK]: study(K.TierK, 'Tier', 'Tier', K.Castle, [K.Garrison], 150, 50, 350, 1, 2),
  [K.Stonework]: study(K.Stonework, 'Stonework', 'Stone', K.Smithy, [], 50, 150, 600),
  [K.Longbows]: study(K.Longbows, 'Longbows', 'Longbows', K.Garrison, [K.Smithy], 50, 150, 600),
  [K.Shields]: study(K.Shields, 'Shields', 'Shields', K.Garrison, [K.Smithy], 50, 150, 600),
  [K.Handcarts]: study(K.Handcarts, 'Handcarts', 'Carts', K.Castle, [K.Smithy], 100, 150, 700, 2),
  [K.Lances]: study(K.Lances, 'Lances', 'Lances', K.Stable, [K.Smithy], 75, 175, 700, 2),
  [K.Oxen]: study(K.Oxen, 'Draught Oxen', 'Oxen', K.Workshop, [], 75, 175, 700, 2),
  [K.Fletching]: study(K.Fletching, 'Fletching', 'Fletching', K.Garrison, [], 50, 150, 600, 2),
  [K.Whetstones]: study(K.Whetstones, 'Whetstones', 'Whetstone', K.Garrison, [], 50, 150, 600, 2),
  [K.Healers]: study(K.Healers, 'Healers', 'Healers', K.Castle, [], 100, 250, 900, 3),
  [K.Barding]: study(K.Barding, 'Barding', 'Barding', K.Stable, [], 100, 250, 900, 3),
  [K.Dragonfire]: study(K.Dragonfire, 'Dragonfire', 'Fire', K.Lair, [], 100, 250, 900, 3),
};

export const def = (kind: number): Def => DEFS[kind]!;

/** Classic's research: studied at a building, like a unit is trained. (Muster and the rest are Frenzy's own, bought on the spot.) */
export const isResearch = (kind: number): boolean => (kind >= K.Weapons && kind <= K.Hide) || (kind >= K.LongRifles && kind <= K.Dragonfire);
/** Weapons and Armour by any faction's names: the two research items with three levels, kept in `pl.weapons` and `pl.armour`. */
export const isArms = (kind: number): boolean => (kind >= K.Weapons && kind <= K.Hide) || kind === K.Blades || kind === K.Mail;
/** A side's tier itself, as a research item. */
export const isTier = (kind: number): boolean => kind === K.TierG || kind === K.TierD || kind === K.TierK;
/** Which of a player's two research levels an item raises. */
export const researchOf = (kind: number): 'weapons' | 'armour' => (kind === K.Weapons || kind === K.Claws || kind === K.Blades ? 'weapons' : 'armour');
/** How far a player has taken a research item: Weapons and Armour (Claws and Hide) 0 to 3, the rest 0 or 1. */
export const techLevel = (pl: { weapons: number; armour: number; tech: readonly number[] }, kind: number): number =>
  isArms(kind) ? pl[researchOf(kind)] : pl.tech[kind - 100] ?? 0;
/** A side's tier, 1 to 3. */
export const tierOf = (pl: { faction: Faction; weapons: number; armour: number; tech: readonly number[] }): number => 1 + techLevel(pl, FACTIONS[pl.faction].tier);

/**
 * What Classic's other research does, for the units it names (whatever side's they are: each faction can only
 * study its own). `range`: sub-units more reach. `speed`: percent faster. `dmg`: percent harder hits. `taken`:
 * percent less damage taken. `carry`: Blocks more a trip. `mend`: percent of full health a second, once it has
 * gone `RULES.mendWait` ticks without being hurt.
 */
export interface TechEffect {
  units: readonly Kind[];
  range?: number;
  speed?: number;
  dmg?: number;
  taken?: number;
  carry?: number;
  mend?: number;
}
const GREEN_ARMY: Kind[] = [K.Worker, K.Trooper, K.Lancer, K.Runner, K.Tank, K.Mortar, K.Flak, K.Gunship, K.Jugger];
const DINO_PACK: Kind[] = [K.Gatherer, K.Raptor, K.Spitter, K.Horn, K.Ptero, K.Bronto, K.Rex];
const KNIGHTS: Kind[] = [K.Peasant, K.Swordsman, K.Archer, K.Pikeman, K.Knight, K.Catapult, K.Dragon];
export const TECH: Partial<Record<number, TechEffect>> = {
  [K.LongRifles]: { units: [K.Trooper], range: t(1) },
  [K.Helmets]: { units: [K.Trooper, K.Lancer, K.Runner], taken: 10 },
  [K.BigLoads]: { units: [K.Worker], carry: 1 },
  [K.HeavyShells]: { units: [K.Tank, K.Mortar, K.Jugger], dmg: 20 },
  [K.Afterburners]: { units: [K.Gunship], speed: 25 },
  [K.Concrete]: { units: [K.Turret], taken: 30, range: t(1) },
  [K.FieldRepair]: { units: GREEN_ARMY, mend: 2 },
  [K.AcidSpit]: { units: [K.Spitter], range: t(1) },
  [K.SwiftFeet]: { units: [K.Raptor, K.Spitter], speed: 8 },
  [K.BigMouths]: { units: [K.Gatherer], carry: 1 },
  [K.ThickSkulls]: { units: [K.Horn, K.Bronto, K.Rex], taken: 10 },
  [K.WideWings]: { units: [K.Ptero], speed: 25 },
  [K.HotRock]: { units: [K.Volcano], taken: 30, range: t(1) },
  [K.Mending]: { units: DINO_PACK, mend: 2 },
  // The second and third tiers'. The slow half of an army keeps up; the raiders bite; the heavies last or hit.
  [K.Engines]: { units: [K.Tank, K.Mortar, K.Flak], speed: 15 },
  [K.Sidearms]: { units: [K.Runner], dmg: 25 },
  [K.Plate]: { units: [K.Tank, K.Flak, K.Jugger], taken: 15 },
  [K.Rockets]: { units: [K.Gunship], dmg: 20 },
  [K.Legs]: { units: [K.Horn, K.Bronto], speed: 15 },
  [K.Teeth]: { units: [K.Raptor], dmg: 25 },
  [K.Jaws]: { units: [K.Bronto, K.Rex], dmg: 15 },
  [K.Talons]: { units: [K.Ptero], dmg: 20 },
  // The Castle Knights'.
  [K.Stonework]: { units: [K.Bastion], taken: 30, range: t(1) },
  [K.Longbows]: { units: [K.Archer], range: t(1) },
  [K.Shields]: { units: [K.Swordsman, K.Pikeman], taken: 10 },
  [K.Handcarts]: { units: [K.Peasant], carry: 1 },
  [K.Lances]: { units: [K.Knight], dmg: 20 },
  [K.Oxen]: { units: [K.Catapult], speed: 20 },
  [K.Fletching]: { units: [K.Archer], dmg: 15 },
  [K.Whetstones]: { units: [K.Swordsman, K.Pikeman], dmg: 15 },
  [K.Healers]: { units: KNIGHTS, mend: 2 },
  [K.Barding]: { units: [K.Knight], taken: 15 },
  [K.Dragonfire]: { units: [K.Dragon], dmg: 20 },
};

/** What a research item does, in a few words, numbers and all: for the Tech tab and the guide. */
export function techBlurb(kind: number): string {
  switch (kind) {
    case K.Weapons: case K.Claws: case K.Blades: return `Every ${kind === K.Claws ? 'dinosaur' : 'unit'} hits ${RULES.weaponStep}% harder a level`;
    case K.Armour: case K.Hide: case K.Mail: return `Every ${kind === K.Hide ? 'dinosaur' : 'unit'} takes ${RULES.armourStep}% less a level`;
    case K.TierG: case K.TierD: case K.TierK: {
      const f: Faction = kind === K.TierG ? 'green' : kind === K.TierD ? 'dino' : 'knight';
      return `Tier 2 opens ${tierOpens(f, 2)}; tier 3 opens ${tierOpens(f, 3)}. Each brings more to study`;
    }
  }
  const fx = TECH[kind];
  if (!fx) return '';
  const who = fx.units === GREEN_ARMY || fx.units === KNIGHTS ? 'Every unit' : fx.units === DINO_PACK ? 'Every dinosaur' : listOf(fx.units.map((k) => DEFS[k]!.plural));
  const parts: string[] = [];
  if (fx.range) parts.push(`reach ${Math.round((fx.range / TILE) * 10) / 10} tile${fx.range === TILE ? '' : 's'} further`);
  if (fx.speed) parts.push(`${fx.units.some((k) => DEFS[k]!.air) ? 'fly' : 'move'} ${fx.speed}% faster`);
  if (fx.dmg) parts.push(`hit ${fx.dmg}% harder`);
  if (fx.taken) parts.push(`take ${fx.taken}% less`);
  if (fx.carry) parts.push(`carry ${RULES.carry + fx.carry} Blocks a trip, not ${RULES.carry}`);
  if (fx.mend) parts.push(`mend ${fx.mend}% of full health a second after ${RULES.mendWait / 10} s left alone`);
  // "Troopers reach 1 tile further"; "Turrets take 30% less and reach 1 tile further".
  return `${who} ${[...parts.filter((x) => !x.startsWith('reach')), ...parts.filter((x) => x.startsWith('reach'))].join(' and ')}`;
}
/** What a tier opens, in words: "the Factory, the Airfield and level 2 of Weapons and Armour". */
export function tierOpens(f: Faction, n: number): string {
  const [w, a] = FACTIONS[f].research;
  return listOf([
    ...FACTIONS[f].buildings.filter((k) => DEFS[k]!.tier === n).map((k) => `the ${DEFS[k]!.name}`),
    `level ${n} of ${DEFS[w!]!.name} and ${DEFS[a!]!.name}`,
  ]);
}
const listOf = (xs: string[]): string => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** What one unit or building is worth, in Blocks plus Batteries: an egg's price is shared by all that hatch from it. */
export const worth = (kind: number): number => Math.round((DEFS[kind]!.cost + DEFS[kind]!.gas) / DEFS[kind]!.brood);

/** The things every faction has one of, whatever it calls them. */
export const isWorker = (kind: number): boolean => kind === K.Worker || kind === K.Gatherer || kind === K.Peasant;
/** A Headquarters or a Nest: where Workers deliver, what gives supply, and what a side must keep one of. */
export const isHall = (kind: number): boolean => kind === K.HQ || kind === K.Nest || kind === K.Castle;
/** A Refinery or a Dig: what stands on a battery pack. */
export const isRefinery = (kind: number): boolean => kind === K.Refinery || kind === K.Dig || kind === K.Mill;

export interface Roster {
  name: string;
  hall: Kind;
  worker: Kind;
  refinery: Kind;
  /** Fixed defence. */
  turret: Kind;
  /** Where research is done. */
  lab: Kind;
  /** The building the last level of Weapons and Armour (Claws and Hide) waits for. */
  top: Kind;
  /** The first building that makes an army possible. */
  first: Kind;
  /** The research item that raises this faction's tier. */
  tier: Kind;
  buildings: Kind[];
  units: Kind[];
  /** Weapons and Armour, by this faction's names: all Frenzy sells of research. */
  research: Kind[];
  /** Classic's Tech tab, in panel order: those two, then the rest of what the faction can study. */
  tech: Kind[];
  /** Frenzy: who leads it, and the units its base can make, in panel order. The first comes free. */
  hero: Kind;
  frenzy: Kind[];
}

/** Faction rosters, in the order the panels show them. */
export const FACTIONS: Record<Faction, Roster> = {
  green: {
    name: 'Green Army', hall: K.HQ, worker: K.Worker, refinery: K.Refinery, turret: K.Turret, lab: K.Armory, top: K.Heavy, first: K.Barracks, tier: K.TierG,
    buildings: [K.HQ, K.Refinery, K.Barracks, K.Factory, K.Airfield, K.Armory, K.Heavy, K.Turret],
    units: [K.Worker, K.Trooper, K.Lancer, K.Runner, K.Tank, K.Mortar, K.Flak, K.Gunship, K.Jugger],
    research: [K.Weapons, K.Armour], hero: K.Captain,
    tech: [K.TierG, K.Weapons, K.Armour, K.Concrete, K.LongRifles, K.Helmets, K.BigLoads, K.HeavyShells, K.Afterburners, K.Engines, K.Sidearms, K.FieldRepair, K.Plate, K.Rockets],
    frenzy: [K.Bayonet, K.Trooper, K.Lancer, K.Runner, K.Tank, K.Mortar, K.Flak, K.Gunship, K.Jugger],
  },
  dino: {
    name: 'Dino Pack', hall: K.Nest, worker: K.Gatherer, refinery: K.Dig, turret: K.Volcano, lab: K.BonePit, top: K.Cave, first: K.Den, tier: K.TierD,
    buildings: [K.Nest, K.Dig, K.Den, K.Wallow, K.Roost, K.BonePit, K.Cave, K.Volcano],
    units: [K.Gatherer, K.Raptor, K.Spitter, K.Horn, K.Ptero, K.Bronto, K.Rex],
    research: [K.Claws, K.Hide], hero: K.Alpha,
    tech: [K.TierD, K.Claws, K.Hide, K.HotRock, K.AcidSpit, K.SwiftFeet, K.BigMouths, K.ThickSkulls, K.WideWings, K.Legs, K.Teeth, K.Mending, K.Jaws, K.Talons],
    frenzy: [K.Raptor, K.Spitter, K.Horn, K.Ptero, K.Bronto, K.Rex],
  },
  // The third faction (M6 build 4). It has no Frenzy round: Frenzy is on hold (Kyle, Dec 12).
  knight: {
    name: 'Castle Knights', hall: K.Castle, worker: K.Peasant, refinery: K.Mill, turret: K.Bastion, lab: K.Smithy, top: K.Lair, first: K.Garrison, tier: K.TierK,
    buildings: [K.Castle, K.Mill, K.Garrison, K.Stable, K.Workshop, K.Smithy, K.Lair, K.Bastion],
    units: [K.Peasant, K.Swordsman, K.Archer, K.Pikeman, K.Knight, K.Catapult, K.Dragon],
    research: [K.Blades, K.Mail], hero: K.Champion,
    tech: [K.TierK, K.Blades, K.Mail, K.Stonework, K.Longbows, K.Shields, K.Handcarts, K.Lances, K.Oxen, K.Fletching, K.Whetstones, K.Healers, K.Barding, K.Dragonfire],
    frenzy: [],
  },
};
export const FACTION_LIST: Faction[] = ['green', 'dino', 'knight'];
/** The factions that have a Frenzy round. */
export const FRENZY_FACTIONS: Faction[] = FACTION_LIST.filter((f) => FACTIONS[f].frenzy.length > 0);
/** Every kind of unit that fights, both factions. */
export const FIGHTERS: Kind[] = FACTION_LIST.flatMap((f) => FACTIONS[f].units.filter((k) => !isWorker(k)));

export const RULES = {
  startBlocks: 50,
  startWorkers: 8,
  /** Blocks a Worker carries per trip. */
  carry: 5,
  /** Percent more on every load a Brutal opponent's Workers bring in. The only level that is given anything. */
  brutalBonus: 25,
  /** Batteries a Worker carries per trip. */
  gasCarry: 3,
  /** Ticks a Worker spends at a pile or Refinery per trip. */
  harvestTicks: 20,
  /** Workers one pile serves well. */
  perPile: 2,
  /** Workers one Refinery takes. */
  perRefinery: 3,
  /** A Headquarters within this many tiles of a pile or Refinery makes it part of that base. */
  baseReach: 10,
  /** The most supply a side can have: five Headquarters or Nests' worth. */
  supplyMax: 200,
  /** Percent of its price a recycled Worker or Gatherer gives back. */
  recycleRefund: 50,
  /** Ticks a unit must go unhurt before research that mends it starts to. */
  mendWait: 50,
  queueMax: 5,
  /** Refund share for cancelling a building once work has begun. */
  cancelRefund: 75,
  /** How far beyond weapon range an idle unit notices enemies, in sub-units. */
  notice: t(2.5),
  /** How far an idle unit chases before turning back. */
  leash: t(7),
  groups: 4,
  /** How far a unit that fights hand to hand notices enemies, beyond its reach: it has to see them coming to get there. */
  meleeNotice: t(7),
  /** A Nest lays an egg this often, in ticks, and holds this many. */
  eggTicks: 50,
  eggMax: 3,
  /** Eggs a Nest starts the match with. */
  eggStart: 1,
  /** Dino buildings go within this many tiles of a finished Nest. */
  nestGround: 10,
  /** Extra range for a ground unit on high ground shooting at low ground. */
  highRange: t(1.5),
  /** Share of a splash weapon's damage that others in the blast take, in percent. */
  splashShare: 50,
  /** How far around a held watchtower its holder sees, in tiles, and how close a unit must stand to hold it. */
  towerSight: 11,
  towerReach: t(2.5),
  // ---- Classic's heroes and armies (M6)
  /** The group new units wait in, at home: the Reserve. Groups 0 to 2 are the armies a hero can lead. */
  reserve: 3,
  /** Heroes a side can have, what the first, second and third cost in Blocks and Batteries, and the ticks one takes to arrive. */
  heroMax: 3,
  heroPrice: [[0, 0], [200, 100], [300, 200]] as readonly (readonly [number, number])[],
  heroTime: 300,
  /** A hero's top level, what a level needs (times the level) in the worth of enemies that fall within `heroReach` of it. */
  heroLevels: 8,
  /**
   * A camp's chest by tier: Blocks and Batteries for the side that did its guards the most harm. A chest has to
   * pay for the soldiers it costs and then some (Kyle, Dec 12: at 150, 250 and 150, and 500 and 300 the camps
   * were worth the fight and the chests were not).
   */
  campLoot: [[350, 100], [750, 350], [1500, 750]] as readonly (readonly [number, number])[],
  /** No camp's chest stands within this of a base site's Headquarters: a camp is an errand of its own, never part of an expansion. */
  campApart: t(18),
  /** Guards left alone this long mend, this many percent of full health a second: a camp is taken in one go or not at all. */
  campMendWait: 100,
  campMend: 5,
  /** Standing alone by a Watchtower this long raises your flag on it; it flies until the other side does the same. */
  flagTicks: 50,
  /** Every so many ticks each Watchtower pays the side whose flag it flies this many Blocks. */
  flagEvery: 100,
  flagPay: 20,
  /** A Watchtower within this of a camp's chest (each way) is that camp's to guard. */
  campTower: t(8),
  /** An army sent to within this of a camp's chest (each way) has been sent to take the camp: no nearer place may be an army's errand. */
  campNear: t(4),
  /** A unit a guard has hurt within this many ticks may turn on the guards, sent or not. */
  campRile: 30,
  /** Guards keep to themselves until one of them is hurt; then they shoot what is within reach for this many ticks after the last hurt. */
  campAwake: 100,
  heroXp: 250,
  /** What a fallen hero teaches the heroes that saw it fall, for each of its levels. */
  heroBounty: 100,
  /** A fallen hero comes back at a Headquarters with no enemy soldier this near, if there is one. */
  heroQuiet: t(12),
  heroReach: t(9),
  /** Percent more health and harder hits a hero has for each level past the first. */
  heroHpPer: 15,
  heroDmgPer: 10,
  /** A hero's own army, within `auraReach` of it, hits this much harder and takes this much less for each of its levels, in percent. */
  auraReach: t(8),
  auraDmg: 3,
  /** Percent harder the kinds a side has honed hit, in a battle (the Realm's orders and guilds). */
  honed: 15,
  auraTaken: 2,
  /** Ticks a fallen hero stays away, and more for each level. */
  /** What an opponent takes a hero to be worth in a fight, in Blocks: so much, and so much more a level. */
  heroPower: 100,
  heroPowerPer: 40,
  heroBack: 150,
  heroBackPer: 50,
  /** A unit sent to join an army walks to its hero, and falls in once it is this near. */
  joinReach: t(4),
  /** The Reserve answers an attack on its side's buildings or Workers within this distance, for this long after the last blow. */
  guardReach: t(45),
  alarmTicks: 60,
  /** A battle (M7): a side with towers stays by them until an enemy is within this of one (each way), or it was hurt this lately. */
  wallWatch: t(9),
  wallStir: 30,
  /** Research: damage gained and damage shed per level of Weapons and Armour in percent, and what each further level adds to the price. */
  weaponStep: 15,
  armourStep: 10,
  researchStep: 100,
};

/** Price of the next level of a research item for a player already at `level`. */
export function researchCost(kind: number, level: number): { cost: number; gas: number; time: number } {
  const d = def(kind);
  return { cost: d.cost + level * RULES.researchStep, gas: d.gas + level * RULES.researchStep, time: d.time + level * 200 };
}

// ---------------------------------------------------------------- Frenzy

/** Frenzy's numbers: four corners, bases that make their own units, a hero each. */
export const FRENZY = {
  startBlocks: 100,
  /**
   * Blocks each standing Collector brings in every second, what each level of Haul adds to that, and what
   * holding the middle Watchtower alone adds. A base has two Collectors, so it starts on 4 a second.
   */
  collect: 2,
  haulPer: 1,
  middle: 4,
  /** Supply a base can keep in the field. */
  supply: 40,
  /**
   * A base's health, and its Turrets': far more than in Classic, where they are buildings among many and can
   * be built again. A base should outlast an army at its door by long enough for its own to come home.
   */
  hallHp: 5500,
  turretHp: 1500,
  /** A base's Turrets also reach further than Classic ones, so that Lancers can't pick them off from out of range. */
  turretReach: t(1.5),
  /**
   * And they hit harder, in percent of a Classic Turret's shot: on level ground, standing beside the base and
   * not in front of it, two Classic Turrets would not slow an early rush at all.
   */
  turretPower: 300,
  /**
   * Work a base does each tick, by Muster level. What each unit takes is in `WORK`. A base starts slowly (a
   * Bayonet every 7 seconds, a pair of Raptors every 5.7), so the first armies are small and the first Muster
   * is worth buying: it gives two thirds as much again.
   */
  musterRate: [6, 10, 14, 18] as readonly number[],
  /**
   * Price of each Muster level, and of each level of Weapons and Armour (Blocks only: Frenzy has no Batteries).
   * Frenzy has four levels of each where Classic has two: late in a round Blocks must still buy something.
   */
  musterCost: [150, 300, 450] as readonly number[],
  researchCost: [150, 300, 450, 600] as readonly number[],
  /**
   * Haul pays for itself: each level adds 2 Blocks a second to a base with both Collectors standing, so the
   * first is back in a minute and three quarters and the last in five and a half. Greed, bought early.
   */
  haulCost: [200, 350, 500, 650] as readonly number[],
  /**
   * The hero's own upgrades, three levels of each: somewhere for late Blocks to go. Might: the hero's hits
   * and its abilities' damage. Grit: its health. Tempo: how soon an ability is ready again. All in percent a level.
   */
  gearCost: [200, 400, 600] as readonly number[],
  mightPer: 15,
  gritPer: 20,
  tempoPer: 12,
  /** What a kill pays the side that made it: this share of the fallen unit's worth, in percent. */
  bounty: 25,
  /** A hero is worth this, and this more for each of its levels. A base is worth a flat sum. */
  heroBounty: 60,
  heroBountyPer: 15,
  hallBounty: 300,
  /** Experience: the same shape. A hero learns from whatever falls within reach of it. */
  xp: 20,
  heroXp: 80,
  heroXpPer: 20,
  hallXp: 250,
  xpReach: t(9),
  levelMax: 10,
  /** Experience to go from level n to n + 1 is this times n. */
  levelXp: 100,
  /** What each level adds to a hero's health and damage, in percent of level 1. */
  hpPer: 14,
  dmgPer: 12,
  /** A fallen hero is back after this many ticks, and this many more for each of its levels. */
  respawn: 100,
  respawnPer: 30,
  /** Beside its own base a hero mends this share of its health every second, in percent. */
  healReach: t(6),
  heal: 3,
  /** Rallied units fire and move this fast, in percent. */
  hasteFire: 130,
  hasteMove: 125,
  /** A blast does this share of its damage to a building, in percent. A Roar holds a hero for this share of the time. */
  blastVsBuilding: 50,
  dazeHero: 50,
  /** The group that is the hero and nothing else. */
  heroGroup: 3,
  /**
   * Overtime: from this tick on every base crumbles, losing this much health a second, except the base of
   * whoever holds the middle Watchtower alone. A round that armies can't settle is settled by the middle.
   */
  overtime: 6000,
  crumble: 20,
};

/** What it costs to unlock a unit for the mix. The first fighter of each faction comes free. */
export const UNLOCK: Record<number, number> = {
  [K.Trooper]: 100, [K.Lancer]: 100, [K.Runner]: 100, [K.Flak]: 200, [K.Tank]: 400, [K.Mortar]: 400, [K.Gunship]: 500, [K.Jugger]: 800,
  [K.Spitter]: 100, [K.Horn]: 300, [K.Ptero]: 350, [K.Bronto]: 500, [K.Rex]: 800,
};

/**
 * The work a base does to turn out one unit (for Raptors, the pair). A bigger unit takes longer, but not in
 * proportion to its price: a base making Juggernauts puts nearly twice the worth on the field each second
 * that one making Troopers does, which is what unlocking them buys. The Dino Pack's are quicker than their
 * prices would give: with no eggs to bank in Frenzy, numbers are how it keeps up.
 */
export const WORK: Record<number, number> = {
  [K.Bayonet]: 396, [K.Trooper]: 400, [K.Lancer]: 570, [K.Runner]: 480, [K.Flak]: 1000, [K.Tank]: 1330, [K.Mortar]: 1330, [K.Gunship]: 1660, [K.Jugger]: 2570,
  [K.Raptor]: 340, [K.Spitter]: 420, [K.Horn]: 800, [K.Ptero]: 1050, [K.Bronto]: 1650, [K.Rex]: 2450,
};

/** The units a faction can field in Frenzy, in panel order. */
export const frenzyUnits = (f: Faction): Kind[] => FACTIONS[f].frenzy;

/** Everything a Collector sells, in panel order: the army's, the base's, the hero's. */
export const frenzyUpgrades = (f: Faction): Kind[] => [...FACTIONS[f].research, K.Muster, K.Haul, K.Might, K.Grit, K.Tempo];

/** The levels a side holds, as far as upgrades go. */
export interface Levels { weapons: number; armour: number; muster: number; haul: number; might: number; grit: number; tempo: number }
type LevelKey = keyof Levels;

/** Which of a side's levels an upgrade raises. */
export function upgradeKey(kind: number): LevelKey {
  switch (kind) {
    case K.Muster: return 'muster';
    case K.Haul: return 'haul';
    case K.Might: return 'might';
    case K.Grit: return 'grit';
    case K.Tempo: return 'tempo';
    default: return researchOf(kind);
  }
}

/** What each level of an upgrade costs in Frenzy, first level first. Its length is how many levels there are. */
export function upgradeCosts(kind: number): readonly number[] {
  switch (kind) {
    case K.Muster: return FRENZY.musterCost;
    case K.Haul: return FRENZY.haulCost;
    case K.Might: case K.Grit: case K.Tempo: return FRENZY.gearCost;
    default: return FRENZY.researchCost;
  }
}

/** One line on what an upgrade does, for the panel. */
export function upgradeBlurb(kind: number): string {
  switch (kind) {
    case K.Weapons: case K.Claws: return 'Your units hit harder';
    case K.Armour: case K.Hide: return 'Your units take less';
    case K.Muster: return 'The base makes units faster';
    case K.Haul: return 'Each Collector brings in more Blocks';
    case K.Might: return 'Your hero and its abilities hit harder';
    case K.Grit: return 'Your hero has more health';
    default: return "Your hero's abilities are ready sooner";
  }
}

/** Blocks a side's Collectors bring in each second: nothing with none standing. */
export const income = (collectors: number, haul: number): number => collectors * (FRENZY.collect + haul * FRENZY.haulPer);

export interface Ability {
  name: string;
  /** What the button says under its picture. */
  short: string;
  /** One line for the panel. */
  blurb: string;
  /** The hero level that opens it. */
  level: number;
  /** Ticks before it can be used again. */
  cd: number;
  /**
   * blast: damage in a circle at a point. leap: the hero jumps to a point and lands as a blast.
   * haste: the hero's own units nearby move and fire faster. daze: enemies nearby are stunned.
   * pack: units hatch around the hero and fight for a while.
   */
  kind: 'blast' | 'leap' | 'haste' | 'daze' | 'pack';
  /** How far the hero can point it, in sub-units; 0 for one that works where the hero stands. */
  range: number;
  radius: number;
  /** Ticks between the order and the effect. */
  delay: number;
  /** Damage, or how many are called up; and what each hero level past the one that opens it adds. */
  power: number;
  per: number;
  /** How long the effect lasts, in ticks. */
  time: number;
  /** pack: what is called up. */
  calls?: Kind;
}

export const ABILITIES: Record<number, readonly Ability[]> = {
  [K.Captain]: [
    { name: 'Grenade', short: 'Grenade', blurb: 'A blast where you point', level: 1, cd: 100, kind: 'blast', range: t(6.5), radius: t(1.6), delay: 6, power: 55, per: 9, time: 0 },
    { name: 'Rally', short: 'Rally', blurb: 'Your units nearby move and fire faster', level: 3, cd: 250, kind: 'haste', range: 0, radius: t(6), delay: 0, power: 0, per: 0, time: 80 },
    { name: 'Air strike', short: 'Strike', blurb: 'A heavy blast over a wide area', level: 6, cd: 600, kind: 'blast', range: t(9), radius: t(2.8), delay: 15, power: 170, per: 25, time: 0 },
  ],
  [K.Alpha]: [
    { name: 'Pounce', short: 'Pounce', blurb: 'Leaps where you point and lands hard', level: 1, cd: 100, kind: 'leap', range: t(6), radius: t(1.4), delay: 3, power: 50, per: 8, time: 0 },
    { name: 'Roar', short: 'Roar', blurb: 'Stuns enemies nearby', level: 3, cd: 250, kind: 'daze', range: 0, radius: t(4.5), delay: 0, power: 0, per: 0, time: 25 },
    { name: 'Call the Pack', short: 'Pack', blurb: 'Raptors hatch around it for a while', level: 6, cd: 600, kind: 'pack', range: 0, radius: t(1.4), delay: 1, power: 6, per: 1, time: 250, calls: K.Raptor },
  ],
};

/**
 * How strong an ability is in the hands of a hero of this level: its damage, which Might raises, or for one
 * that calls units up, how many (which Might does not).
 */
export function abilityPower(a: Ability, level: number, might = 0): number {
  const p = a.power + a.per * Math.max(0, level - a.level);
  return a.kind === 'pack' ? p : Math.trunc((p * (100 + FRENZY.mightPer * might)) / 100);
}

/** Ticks before an ability can be used again, by a hero with this much Tempo. */
export const abilityCd = (a: Ability, tempo = 0): number => Math.max(10, Math.trunc((a.cd * (100 - FRENZY.tempoPer * tempo)) / 100));

/**
 * A hero's full health and the damage of one of its hits, at a level, with what Grit and Might add.
 * Everything else has what its Def says.
 */
export const heroHp = (kind: number, level: number, grit = 0): number =>
  Math.trunc((Math.trunc((DEFS[kind]!.hp * (100 + FRENZY.hpPer * Math.max(0, level - 1))) / 100) * (100 + FRENZY.gritPer * grit)) / 100);
export const heroDmg = (kind: number, level: number, might = 0): number =>
  Math.trunc((Math.trunc((DEFS[kind]!.dmg * (100 + FRENZY.dmgPer * Math.max(0, level - 1))) / 100) * (100 + FRENZY.mightPer * might)) / 100);

/**
 * Classic's heroes lead; they are no army by themselves. What each is at level 1: full health and the damage
 * of one hit (its reach, pace and the rest are its Def's). The toys are Frenzy's Captain and Alpha.
 */
/**
 * Classic: what a hero can learn. At each level after the first a hero picks one of two skills (`SKILL_PICKS`,
 * by which pick it is: the first at level 2, the seventh at level 8). `per` is what each pick of it adds.
 */
export const SKILLS = [
  { key: 'offence', name: 'Offence', per: 4, says: 'its army near it hits 4% harder' },
  { key: 'defence', name: 'Defence', per: 3, says: 'its army near it takes 3% less' },
  { key: 'logistics', name: 'Logistics', per: 8, says: 'its army marches 8% faster' },
  { key: 'leadership', name: 'Leadership', per: t(3), says: 'its army feels it from 3 tiles further off' },
  { key: 'firstAid', name: 'First aid', per: 1, says: 'its army near it, left alone a while, mends 1% of its health a second' },
  { key: 'learning', name: 'Learning', per: 25, says: 'it learns 25% more from every fight' },
  { key: 'treasure', name: 'Treasure hunting', per: 30, says: 'a chest taken with it near holds 30% more' },
  { key: 'vitality', name: 'Vitality', per: 30, says: 'it has 30% more health' },
] as const;
/**
 * A spell that strikes on the battlefield, cast by a leader that has it (`Entity.spell`) once the enemy is
 * within `range` of it, and landing `delay` ticks later. It does `dmg` and `per` more for each of the leader's
 * levels past the first, to every enemy soldier within `radius` of where it lands (`radius` 0: to the one it
 * was aimed at, wherever that one has got to). Heroes and towers are not struck: a spell is for an army.
 */
export interface Strike {
  key: string;
  dmg: number;
  per: number;
  radius: number;
  range: number;
  delay: number;
}
export const STRIKES: readonly Strike[] = [
  { key: 'none', dmg: 0, per: 0, radius: 0, range: 0, delay: 0 },
  { key: 'fireball', dmg: 30, per: 4, radius: 384, range: 2816, delay: 7 },
  { key: 'bolt', dmg: 150, per: 25, radius: 0, range: 3328, delay: 3 },
];
/** What a strike does at a leader's level. */
export const strikeDmg = (s: Strike, lvl: number): number => s.dmg + s.per * Math.max(0, lvl - 1);

export const SK = { offence: 0, defence: 1, logistics: 2, leadership: 3, firstAid: 4, learning: 5, treasure: 6, vitality: 7 } as const;
/** The two skills each pick offers, in order: Offence or Defence three times over, Logistics or Leadership twice. */
export const SKILL_PICKS: readonly (readonly [number, number])[] = [
  [SK.offence, SK.defence], [SK.logistics, SK.leadership], [SK.firstAid, SK.learning], [SK.offence, SK.defence],
  [SK.treasure, SK.vitality], [SK.logistics, SK.leadership], [SK.offence, SK.defence],
];
/** How many times a hero has picked a skill. */
export const skill = (e: { skills: readonly number[] }, i: number): number => e.skills[i] ?? 0;
/** How many skills a hero has picked, and so which pick is next. */
export const skillsPicked = (e: { skills: readonly number[] }): number => e.skills.reduce((s, v) => s + v, 0);
/** How many picks a hero has waiting: one for each level after the first, less those it has made. */
export const picksWaiting = (e: { lvl: number; skills: readonly number[] }): number => Math.max(0, Math.min(e.lvl, RULES.heroLevels) - 1 - skillsPicked(e));

/**
 * A camp's guards by tier, as offsets from the chest in sub-units (a Giant's so that it stands on a tile corner).
 * The twin camp on the far side of the map has every offset turned half a circle.
 */
export const GUARDS: readonly (readonly { kind: Kind; ox: number; oy: number }[])[] = [
  [{ kind: K.Sentry, ox: t(-2), oy: t(1) }, { kind: K.Sentry, ox: t(2), oy: t(1) }, { kind: K.Sentry, ox: 0, oy: t(-2) }],
  [{ kind: K.Giant, ox: t(0.5), oy: t(-2.5) }, { kind: K.Sentry, ox: t(-3), oy: t(1) }, { kind: K.Sentry, ox: t(3), oy: t(1) }],
  [
    { kind: K.Giant, ox: t(-3.5), oy: t(-0.5) }, { kind: K.Giant, ox: t(3.5), oy: t(-0.5) },
    { kind: K.Sentry, ox: t(-2), oy: t(2) }, { kind: K.Sentry, ox: t(2), oy: t(2) }, { kind: K.Sentry, ox: 0, oy: t(-3) },
  ],
];

/**
 * What a leader is known for on the field. While it stands, those of its own company that it names fight by
 * it: `dmg` percent harder, `range` further (in sub-units). The first is nothing; the rest are the Realm's
 * classes in order (the Knight, the Ranger, the Healer, whose gift is for after the fight).
 */
export interface Spec {
  kinds: readonly number[];
  dmg: number;
  range: number;
}
export const SPECS: readonly Spec[] = [
  { kinds: [], dmg: 0, range: 0 },
  { kinds: [K.Swordsman, K.Pikeman, K.Knight], dmg: 12, range: 0 },
  { kinds: [K.Archer], dmg: 0, range: TILE },
  { kinds: [], dmg: 0, range: 0 },
  // The Saurians' three (4 to 6): a Hunt-lord's beasts bite harder; a Stalker and a Shaman are known for the road.
  { kinds: [K.Raptor, K.Horn, K.Rex], dmg: 12, range: 0 },
  { kinds: [], dmg: 0, range: 0 },
  { kinds: [], dmg: 0, range: 0 },
  // The Dwarves' three (7 to 9): a Thane's clansfolk hit harder, an Engineer's engines do; a Runesmith is known for its mana.
  { kinds: [K.Bayonet, K.Trooper, K.Lancer], dmg: 12, range: 0 },
  { kinds: [K.Tank, K.Mortar, K.Jugger], dmg: 12, range: 0 },
  { kinds: [], dmg: 0, range: 0 },
];

export const LEADERS: Partial<Record<number, { hp: number; dmg: number }>> = {
  [K.Captain]: { hp: 260, dmg: 7 },
  [K.Alpha]: { hp: 300, dmg: 8 },
  [K.Champion]: { hp: 320, dmg: 8 },
};
export const leaderHp = (kind: number, level: number, vitality = 0): number =>
  Math.trunc((Math.trunc(((LEADERS[kind]?.hp ?? DEFS[kind]!.hp) * (100 + RULES.heroHpPer * Math.max(0, level - 1))) / 100) * (100 + SKILLS[SK.vitality].per * vitality)) / 100);
export const leaderDmg = (kind: number, level: number): number =>
  Math.max(1, Math.trunc(((LEADERS[kind]?.dmg ?? DEFS[kind]!.dmg) * (100 + RULES.heroDmgPer * Math.max(0, level - 1))) / 100));
/** What the next hero costs a side that has had `n` already (alive, fallen or on the way). */
export const heroPrice = (n: number): { cost: number; gas: number } => {
  const p = RULES.heroPrice[Math.min(n, RULES.heroPrice.length - 1)]!;
  return { cost: p[0], gas: p[1] };
};

/** Experience a hero of this level needs for the next one. */
export const levelNeeds = (level: number): number => FRENZY.levelXp * level;
/** Ticks a hero of this level stays down. */
export const respawnTicks = (level: number): number => FRENZY.respawn + FRENZY.respawnPer * level;

