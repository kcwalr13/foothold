import { expect, test, type Page } from '@playwright/test';

import { type Any, noSmallButtons } from './helpers';

/** Opens the Realm from a link and waits for its map. */
async function realm(p: Page, query = 'realm=1&seed=7') {
  await p.goto(`./?nosw&${query}`);
  await p.waitForFunction(() => !!(window as Any).__realm);
}
const ask = <T>(p: Page, fn: string): Promise<T> => p.evaluate((f) => new Function('m', `return (${f})(m)`)((window as Any).__realm), fn);
/** Taps the map at a tile, as a finger would. */
async function tapTile(p: Page, tx: number, ty: number) {
  const at = await ask<{ x: number; y: number }>(p, `(m) => ({ x: m.view.w / 2 + (${tx} + 0.5 - m.cam.x) * m.cam.zoom, y: m.view.h / 2 + (${ty} + 0.5 - m.cam.y) * m.cam.zoom })`);
  await p.locator('.realm canvas').tap({ position: at });
}
/** Lets the day run to its dusk, quickly, answering any battle on the way. */
async function dusk(p: Page) {
  await ask(p, '(m) => { m.speed.value = 30; }');
  for (let i = 0; i < 60; i++) {
    if (await p.getByRole('button', { name: 'Skip to the end' }).count()) await p.getByRole('button', { name: 'Skip to the end' }).tap();
    if (await p.getByRole('button', { name: 'Go on' }).count()) await p.getByRole('button', { name: 'Go on' }).tap();
    if ((await ask<string>(p, '(m) => m.phase.value')) !== 'day') return;
    await p.waitForTimeout(150);
  }
  throw new Error('the day never ended');
}

test('the Realm: a morning with no clock, a day that plays itself, and dusk', async ({ page: p }, info) => {
  await realm(p);
  await expect(p.getByRole('button', { name: 'Begin the day' })).toBeVisible();
  await noSmallButtons(p);
  expect(await ask(p, '(m) => m.g.day')).toBe(1);
  // Nothing moves until you say so: the hero stands in its town with a week's march ahead of it.
  await p.waitForTimeout(400);
  expect(await ask(p, '(m) => ({ x: m.g.heroes[0].x, y: m.g.heroes[0].y })')).toEqual({ x: 8, y: 19 });
  // A tap on the mine sends the picked hero there, and the card says what it is and when it will arrive.
  await tapTile(p, 12, 15);
  expect(await ask(p, '(m) => ({ x: m.g.heroes[0].gx, y: m.g.heroes[0].gy })')).toEqual({ x: 12, y: 15 });
  await expect(p.locator('.r-site')).toContainText('Hollow Hill Mine');
  await expect(p.locator('.r-site')).toContainText('There today');
  await p.screenshot({ path: info.outputPath('realm-morning.png') });
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  expect(await ask(p, '(m) => m.phase.value')).toBe('day');
  // While the day plays, the bar still shows the day being played.
  await expect(p.locator('.r-top')).toContainText('day 1');
  await noSmallButtons(p);
  await dusk(p);
  await expect(p.locator('.r-dusk')).toContainText('raised your flag over Hollow Hill Mine');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-dusk.png') });
  await p.getByRole('button', { name: 'Next morning' }).tap();
  expect(await ask(p, '(m) => m.phase.value')).toBe('morning');
  await expect(p.locator('.r-top')).toContainText('day 2');
  // The mine pays from the first morning after.
  expect(await ask(p, '(m) => m.g.sides[0].gold')).toBe(1500 + 300 + 150);
});

test('the Realm: a fight is fought for what wild things guard, and a chest is gold or experience', async ({ page: p }, info) => {
  await realm(p);
  // The test lifts the fog so the hero can be sent straight to a guarded chest.
  await ask(p, '(m) => { m.g.sides[0].seen.fill(1); m.seen.fill(1); m.fogRev++; m.centreOn(17, 15); }');
  await tapTile(p, 19, 13);
  await expect(p.locator('.r-site')).toContainText('Guarded by');
  await expect(p.locator('.r-verdict')).toContainText('Looks easy');
  for (let d = 0; d < 4 && !(await ask<number>(p, '(m) => m.g.heroes[0].chests.length')); d++) {
    await p.getByRole('button', { name: 'Begin the day' }).tap();
    await ask(p, '(m) => { m.speed.value = 30; }');
    await p.waitForFunction(() => (window as Any).__realm.battle.value || (window as Any).__realm.phase.value !== 'day');
    if (await p.getByRole('dialog', { name: 'The battle' }).count()) {
      // The battle fights itself on the screen: both sides are counted above it, and it can be hurried or skipped.
      const battle = p.getByRole('dialog', { name: 'The battle' });
      await expect(battle.locator('.r-bside.s0')).toContainText('Sir Aldric');
      await expect(battle.locator('.r-bside.s1')).toContainText('Wild things');
      await noSmallButtons(p);
      await p.waitForFunction(() => (window as Any).__battle.g.tick > 8);
      await p.screenshot({ path: info.outputPath('realm-battle.png') });
      await battle.getByRole('button', { name: 'Skip to the end' }).tap();
      await expect(p.getByRole('dialog', { name: 'A battle' })).toContainText('Victory');
      // What the screen fought is what the rules fought: the same soldiers are left.
      expect(await p.evaluate(() => {
        const b = (window as Any).__battle, f = (window as Any).__realm.battle.value;
        const left = (k: number) => b.g.ents.filter((e: Any) => e.owner === k && e.hp > 0 && e.lead === 0).length;
        const said = (k: number) => f.after[k].reduce((s: number, st: Any) => s + st.n, 0) - f.mended.reduce((s: number, st: Any) => s + st.n, 0) * (f.winner === k ? 1 : 0);
        return [left(0) === said(0), left(1) === said(1), b.g.tick === f.ticks];
      })).toEqual([true, true, true]);
      await noSmallButtons(p);
      await p.screenshot({ path: info.outputPath('realm-fight.png') });
    }
    await dusk(p);
    await p.getByRole('button', { name: 'Next morning' }).tap();
  }
  const pick = p.getByRole('dialog', { name: 'A chest' });
  await expect(pick).toBeVisible();
  await noSmallButtons(p);
  const gold = await ask<number>(p, '(m) => m.g.sides[0].gold');
  await pick.getByRole('button', { name: /gold/ }).tap();
  expect(await ask(p, '(m) => m.g.sides[0].gold')).toBe(gold + 400);
  await expect(pick).toHaveCount(0);
});

test('the Realm: the whole map can be looked over, drawn near and far with nothing going wrong', async ({ page: p }, info) => {
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await realm(p, 'realm=look&seed=7');
  for (const [x, y, z] of [[10, 8, 84], [30, 19, 44], [50, 30, 20], [30, 19, 18]] as const) {
    await ask(p, `(m) => { m.cam.x = ${x}; m.cam.y = ${y}; m.cam.zoom = ${z}; m.clamp(); }`);
    await p.waitForTimeout(250);
  }
  await p.screenshot({ path: info.outputPath('realm-whole.png') });
  expect(errors).toEqual([]);
});

test('the Realm: the town builds one thing a morning and recruits into the hero or the garrison', async ({ page: p }, info) => {
  await realm(p);
  await p.getByRole('button', { name: 'Open Aldermere' }).tap();
  const town = p.getByRole('dialog', { name: 'Aldermere' });
  await expect(town).toBeVisible();
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-town.png') });
  // A week's swordsmen are waiting; all of them join the hero standing in town.
  await town.getByRole('button', { name: 'Recruit 8 Swordsmen' }).tap();
  expect(await ask(p, '(m) => m.g.heroes[0].army.find((s) => s.kind === 61).n')).toBe(16);
  expect(await ask(p, '(m) => m.g.sides[0].gold')).toBe(1500 - 8 * 70);
  // One building a morning: the Archery Range goes up, with its first archers, and nothing else can be built today.
  await town.getByRole('button', { name: /^Archery Range: build for 700 gold/ }).tap();
  expect(await ask(p, '(m) => m.g.towns[0].built[2]')).toBe(1);
  await expect(town.getByRole('button', { name: /^Tavern: One building a day/ })).toBeDisabled();
  await expect(town).toContainText('Archers');
  // Recruits can be told to stay home.
  await town.getByRole('button', { name: 'Stay in town' }).tap();
  await town.getByRole('button', { name: 'Recruit one Archer' }).tap();
  expect(await ask(p, '(m) => m.g.towns[0].garrison')).toEqual([{ kind: 62, n: 1 }]);
  await town.getByRole('button', { name: 'Take them all' }).tap();
  expect(await ask(p, '(m) => m.g.towns[0].garrison.length')).toBe(0);
  await town.getByRole('button', { name: 'Back to the map' }).tap();
  await expect(town).toHaveCount(0);
});

test('the menu leads to the Realm, a realm is kept every morning and picked up again, and the toy box still opens', async ({ page: p }) => {
  await p.goto('./?nosw');
  await expect(p.getByRole('heading', { name: 'FOOTHOLD' })).toBeVisible();
  await noSmallButtons(p);
  await p.getByRole('button', { name: 'How to play' }).tap();
  await expect(p.locator('.how')).toContainText('No clock runs');
  await noSmallButtons(p);
  await p.getByRole('button', { name: 'Back' }).tap();
  await p.getByRole('button', { name: 'A new realm: Easy' }).tap();
  await p.waitForFunction(() => !!(window as Any).__realm);
  expect(await ask(p, '(m) => m.level')).toBe(0);
  // A day goes by, the rival moving too; the next morning is kept.
  await tapTile(p, 12, 15);
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await dusk(p);
  await p.getByRole('button', { name: 'Next morning' }).tap();
  const was = await ask<{ day: number; gold: number; rival: number }>(p, '(m) => ({ day: m.g.day, gold: m.g.sides[0].gold, rival: m.g.heroes[1].x * 100 + m.g.heroes[1].y })');
  expect(was.day).toBe(2);
  // The rival has left its town too.
  expect(was.rival).not.toBe(5219);
  await p.reload();
  await p.getByRole('button', { name: /^Go on with your realm: week 1, day 2, against an Easy rival/ }).tap();
  await p.waitForFunction(() => !!(window as Any).__realm);
  expect(await ask(p, '(m) => ({ day: m.g.day, gold: m.g.sides[0].gold, rival: m.g.heroes[1].x * 100 + m.g.heroes[1].y })')).toEqual(was);
  expect(await ask(p, '(m) => m.g.sites.find((s) => s.name === "Hollow Hill Mine").owner')).toBe(0);
  // A game left at the dusk report is picked up at the morning after: the day is not played twice.
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await dusk(p);
  await expect(p.locator('.r-dusk')).toBeVisible();
  await p.reload();
  await p.getByRole('button', { name: /^Go on with your realm: week 1, day 3/ }).tap();
  await p.waitForFunction(() => !!(window as Any).__realm);
  expect(await ask(p, '(m) => [m.g.day, m.phase.value]')).toEqual([3, 'morning']);
  // Leaving goes back to the menu, where the toy box holds the old games.
  await p.getByRole('button', { name: 'Menu' }).tap();
  await noSmallButtons(p);
  await p.getByRole('button', { name: 'Leave for the menu' }).tap();
  await p.getByRole('button', { name: 'The toy box: Classic and Frenzy' }).tap();
  await expect(p.getByRole('button', { name: 'Classic: one opponent, bases to build' })).toBeVisible();
  await p.getByRole('button', { name: 'Back to the Realm' }).tap();
  await expect(p.getByRole('button', { name: 'A new realm: Normal' })).toBeVisible();
});
