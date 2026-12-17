// The realm that plays itself: the rival on both sides, no screen. The touch tests run it in each browser
// engine and compare the result with Node's, to prove the same seed gives the same game on every device.
import { order, runDay } from '../realm/day';
import { country } from '../realm/gen';
import { createRealm, hashRealm } from '../realm/state';
import type { Faction } from '../sim/types';
import { dawnOrders } from './realm';

export interface Played { hash: number; day: number; winner: number; fights: number }

/**
 * Plays a realm from its seed for so many days, or until it is won: levels `la` and `lb`, each with a taste of
 * its own; on Greywater Vale, or in a country of size `land` ('L' or 'H') made from the same seed.
 */
export function playRealm(seed: number, days: number, la = 1, lb = 1, peoples: readonly Faction[] = ['knight', 'knight'], land = ''): Played {
  const g = createRealm(seed, land ? country(land, seed) : undefined, peoples);
  let fights = 0;
  while (g.winner === -1 && g.day <= days) {
    // Both rulers decide at dawn, each without sight of the other's morning.
    for (const o of [...dawnOrders(g, 0, la, 1000 + seed), ...dawnOrders(g, 1, lb, 2000 + seed)]) order(g, o);
    fights += runDay(g).events.filter((e) => e.t === 'fight').length;
  }
  return { hash: hashRealm(g), day: g.day, winner: g.winner, fights };
}
