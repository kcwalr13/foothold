import { expect, test } from '@playwright/test';
import { playRealm } from '../src/ai/selfplay';

type Lab = { playRealm: typeof playRealm };

// The rules promise that the same seed and the same orders give the same game on every device: a fight's card
// is the fight itself fought ahead of time, and a realm picked up again plays on as it would have. Node plays
// whole games here, the rival on both sides; the browser plays them from the seed alone and must end on the
// same checksum, the same day, with the same winner after the same number of fights. Three games, so that
// towns, walls, heroes meeting on the road and every creature up to the Dragon are in them; and two more
// between the peoples, so that the Saurians' beasts and the Dwarves' guns and engines are held to it too.
type People = 'knight' | 'dino' | 'green';
const GAMES: [number, number, number, People, People][] = [
  [103, 1, 0, 'knight', 'knight'], [107, 1, 1, 'knight', 'knight'], [111, 0, 1, 'knight', 'knight'], [102, 1, 1, 'dino', 'knight'], [104, 1, 1, 'green', 'dino'],
];
for (const [seed, la, lb, pa, pb] of GAMES) {
  test(`this browser plays the identical realm to Node, day for day: seed ${seed}, levels ${la} and ${lb}, ${pa} against ${pb}`, async ({ page: p }) => {
    test.setTimeout(120_000);
    const node = playRealm(seed, 45, la, lb, [pa, pb]);
    expect(node.fights).toBeGreaterThan(6);
    await p.goto('./?nosw');
    await p.waitForFunction(() => !!(window as unknown as { __realmLab?: Lab }).__realmLab);
    const own = await p.evaluate(({ seed, la, lb, pa, pb }) => (window as unknown as { __realmLab: Lab }).__realmLab.playRealm(seed, 45, la, lb, [pa, pb]), { seed, la, lb, pa, pb });
    expect(own).toEqual(node);
  });
}
