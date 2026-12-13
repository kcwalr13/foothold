// The realm that plays itself: the rival on both sides, no screen. The touch tests run it in each browser
// engine and compare the result with Node's, to prove the same seed gives the same game on every device.
import { runDay } from '../realm/day';
import { createRealm, hashRealm } from '../realm/state';
import { realmBot } from './realm';

export interface Played { hash: number; day: number; winner: number; fights: number }

/** Plays a realm from its seed for so many days, or until it is won: levels `la` and `lb`, each with a taste of its own. */
export function playRealm(seed: number, days: number, la = 1, lb = 1): Played {
  const g = createRealm(seed);
  let fights = 0;
  while (g.winner === -1 && g.day <= days) {
    realmBot(g, 0, la, 1000 + seed);
    realmBot(g, 1, lb, 2000 + seed);
    fights += runDay(g).events.filter((e) => e.t === 'fight').length;
  }
  return { hash: hashRealm(g), day: g.day, winner: g.winner, fights };
}
