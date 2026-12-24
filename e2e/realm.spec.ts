import { expect, test, type Locator, type Page } from '@playwright/test';

import { type Any, noSmallButtons } from './helpers';

/** Opens the tree or the recruits at the side of a town (it opens on the town itself, with neither), if they are not open already. */
async function side(town: Locator, which: 'Build' | 'Recruit') {
  const tab = town.getByRole('button', { name: which, exact: true });
  if ((await tab.getAttribute('aria-pressed')) !== 'true') await tab.tap();
  await expect(tab).toHaveAttribute('aria-pressed', 'true');
}
/** Opens the Realm from a link and waits for its map. */
/**
 * Builds a place from a town's tree: a tap on it says what it is and what it costs, and the bar under the tree
 * builds it. (Nothing is built by the first tap: one of a pair can never be undone.)
 */
async function build(town: Locator, place: RegExp) {
  await side(town, 'Build');
  await town.getByRole('button', { name: place }).tap();
  await town.getByRole('button', { name: /^Build the / }).tap();
}
// The battles these tests look at are mostly won easily, and an easy one goes past without its scene: here every one is shown.
test.beforeEach(async ({ page }) => {
  // (And whoever plays these has fought before: the page that says how is one test's to look at.)
  await page.addInitScript(() => {
    if (!localStorage.getItem('foothold.realm.watch')) localStorage.setItem('foothold.realm.watch', '2');
    if (!localStorage.getItem('foothold.battle.known')) localStorage.setItem('foothold.battle.known', '1');
  });
});
/** Picks a hero by its face and opens the tray over the faces, where its army and its orders are. */
async function orders(p: Page, name: string) {
  const face = p.locator('.r-faces').getByRole('button', { name: new RegExp(`^${name}, level `) });
  if ((await face.getAttribute('aria-pressed')) !== 'true') await face.tap();
  const open = p.getByRole('button', { name: `${name}'s army and orders` });
  if (await open.count()) await open.tap();
  await expect(p.getByRole('button', { name: `About ${name}` })).toBeVisible();
}
/** Opens a hero's own sheet: a tap on its face picks it and goes to it, and the next one opens the sheet. */
async function about(p: Page, name: string) {
  const face = p.locator('.r-faces').getByRole('button', { name: new RegExp(`^${name}, level `) }), sheet = p.getByRole('dialog', { name });
  await face.tap();
  await p.waitForTimeout(60);
  if ((await sheet.count()) === 0) await face.tap();
  await expect(sheet).toBeVisible();
}
async function realm(p: Page, query = 'realm=1&seed=7') {
  await p.goto(`./?nosw&${query}`);
  await p.waitForFunction(() => !!(window as Any).__realm);
}
/**
 * Begins a new realm from the menu: A new realm, then who you are, where, and against what, and Begin. The
 * older tests name Greywater Vale, whose places they know by heart; a country made from a seed is new every time.
 */
async function begin(p: Page, o: { rival: 'Easy' | 'Normal'; people?: string; country?: string; open?: boolean }) {
  if (o.open !== false) await p.getByRole('button', { name: 'A new realm' }).tap();
  if (o.people) await p.getByRole('button', { name: `Play ${o.people}` }).tap();
  await p.getByRole('button', { name: `Country: ${o.country ?? 'Greywater Vale'}` }).tap();
  await p.getByRole('button', { name: `Rival: ${o.rival}` }).tap();
  await p.getByRole('button', { name: 'Begin the realm' }).tap();
  await p.waitForFunction(() => !!(window as Any).__realm);
}
const ask = <T>(p: Page, fn: string): Promise<T> => p.evaluate((f) => new Function('m', `return (${f})(m)`)((window as Any).__realm), fn);
/**
 * Taps the map at a tile, as a finger would: and as a finger would, it drags the map first when the tile lies
 * under the counts along the top of the screen or off its edge. (Five counts since timber and iron, where
 * there were three: on the smallest screen, with the fonts of the machine that ships the build, the last of
 * them lay over the mine the first tests tap.)
 */
async function tapTile(p: Page, tx: number, ty: number) {
  // (A finger cannot reach what lies under the tray either: it is put away first.)
  await ask(p, '(m) => { m.tray.value = false; m.land(); }');
  const where = `(m) => ({ x: m.view.w / 2 + (${tx} + 0.5 - m.cam.x) * m.cam.zoom, y: m.view.h / 2 + (${ty} + 0.5 - m.cam.y) * m.cam.zoom, w: m.view.w, h: m.view.h })`;
  let at = await ask<{ x: number; y: number; w: number; h: number }>(p, where);
  if (at.y < 64 || at.y > at.h - 8 || at.x < 8 || at.x > at.w - 8) {
    await ask(p, `(m) => { m.centreOn(${tx}, ${ty}); }`);
    at = await ask(p, where);
  }
  await p.locator('.realm canvas').tap({ position: { x: at.x, y: at.y } });
}
const field = (p: Page): Locator => p.getByRole('dialog', { name: 'The battle' });
/** The captains take a battle from where it stands, to its end. */
async function captains(p: Page) {
  await field(p).getByRole('button', { name: 'Orders for the whole battle' }).tap({ timeout: 15000 });
  await p.getByRole('button', { name: 'Fight it for me' }).tap({ timeout: 15000 });
}
/** Waits until a battle on the field has come to a turn of yours. */
async function yourTurn(p: Page) {
  await p.waitForFunction(() => { const f = (window as Any).__fight; return !!f && !!f.view && f.yours; }, null, { timeout: 30_000 });
}
/** Taps a hex of the field, where the screen has drawn it. */
async function tapHex(p: Page, h: number) {
  const [x, y] = await p.evaluate((q) => (window as Any).__fight.view.at(q), h);
  await field(p).locator('canvas').tap({ position: { x, y } });
}
/** What the field was left with is what the realm was told: the same soldiers, stack for stack. */
const sameField = (p: Page): Promise<boolean> => p.evaluate(() => {
  const b = (window as Any).__fight.b, f = (window as Any).__realm.battle.value;
  const stood = (k: number) => { const n: Record<number, number> = {}; for (const s of b.bands) if (s.side === k && s.n > 0 && !s.called) n[s.kind] = (n[s.kind] ?? 0) + s.n; return n; };
  const told = (k: number) => { const n: Record<number, number> = {}; for (const st of f.after[k]) n[st.kind] = (n[st.kind] ?? 0) + st.n; if (f.winner === k) for (const st of f.mended) n[st.kind] = n[st.kind]! - st.n; for (const q of Object.keys(n)) if (n[Number(q)] === 0) delete n[Number(q)]; return n; };
  return [0, 1].every((k) => JSON.stringify(stood(k)) === JSON.stringify(told(k)));
});

/** Lets the day run to its dusk, quickly, with the captains fighting any battle on the way. */
async function dusk(p: Page) {
  await ask(p, '(m) => { m.speed.value = 30; }');
  for (let i = 0; i < 60; i++) {
    if (await field(p).count()) await captains(p).catch(() => {});
    if (await p.getByRole('button', { name: 'Go on' }).count()) await p.getByRole('button', { name: 'Go on' }).tap({ timeout: 2000 }).catch(() => {});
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
    await p.waitForFunction(() => (window as Any).__realm.field.value || (window as Any).__realm.phase.value !== 'day');
    if (await field(p).count()) {
      // The day stops for it, and it is yours to fight: who stands on each side, and whose turns come next.
      await yourTurn(p);
      await expect(field(p).locator('.b-seat').first()).toContainText('Sir Aldric');
      await expect(field(p).locator('.b-seat.right')).toContainText('Wild things');
      expect(await field(p).locator('.b-chip').count()).toBeGreaterThan(3);
      await noSmallButtons(p);
      await p.screenshot({ path: info.outputPath('realm-battle.png') });
      await captains(p);
      await expect(p.getByRole('dialog', { name: 'A battle' })).toContainText('Victory');
      expect(await sameField(p)).toBe(true);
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

test('the Realm: a road has stops and may run into the fog, and a hero walks its whole day along it', async ({ page: p }, info) => {
  await realm(p);
  await ask(p, '(m) => { m.cam.zoom = 30; m.centreOn(14, 19); }');
  // The first tap names the road; while the day has room for more, the next taps go on from its end.
  await tapTile(p, 12, 15);
  await expect(p.locator('.r-site')).toContainText('some of the day to spare');
  await tapTile(p, 11, 23);
  expect(await ask(p, '(m) => m.g.heroes[0].then')).toEqual([{ x: 11, y: 23, fog: false }]);
  await expect(p.locator('.r-site')).toContainText('a chest', { ignoreCase: true });
  await noSmallButtons(p);
  // A stop can be taken off again, and the way back added.
  await p.getByRole('button', { name: 'Take the last stop off this hero\'s road' }).tap();
  expect(await ask(p, '(m) => m.g.heroes[0].then.length')).toBe(0);
  await p.getByRole('button', { name: "Sir Aldric's army and orders" }).tap();
  await p.getByRole('button', { name: /^And then back to where/ }).tap();
  expect(await ask(p, '(m) => m.g.heroes[0].then')).toEqual([{ x: 8, y: 19, fog: false }]);
  await expect(p.getByRole('button', { name: "Put Sir Aldric's orders away" })).toBeVisible();
  await p.getByRole('button', { name: 'Take the last stop off this hero\'s road' }).tap();
  // Country nobody has seen can be named too: the hero makes for it and finds its way.
  // (A town sees twelve tiles and a hero nine, since Dec 21: the fog begins further off than it did.)
  expect(await ask(p, '(m) => m.g.sides[0].seen[19 * m.g.map.w + 23]')).toBe(0);
  await tapTile(p, 23, 19);
  expect(await ask(p, '(m) => m.g.heroes[0].then')).toEqual([{ x: 23, y: 19, fog: true }]);
  // A tap on the map puts the tray away: the map comes first.
  await expect(p.locator('.r-chips')).toHaveCount(0);
  await p.screenshot({ path: info.outputPath('realm-road.png') });
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await dusk(p);
  await expect(p.locator('.r-dusk')).toContainText('raised your flag over Hollow Hill Mine');
  // The flag is up and the hero has gone on: none of the day was left unspent for want of somewhere to go.
  const h = await ask<{ x: number; y: number; gx: number }>(p, '(m) => ({ x: m.g.heroes[0].x, y: m.g.heroes[0].y, gx: m.g.heroes[0].gx })');
  expect(h.x === 12 && h.y === 15).toBe(false);
  expect(h.gx).toBe(23);
  await p.getByRole('button', { name: 'Next morning' }).tap();
  // An old road is an old order: a tap the next morning is a new one in its place.
  await ask(p, '(m) => { m.cam.zoom = 30; m.centreOn(m.g.heroes[0].x, m.g.heroes[0].y); }');
  const to = await ask<{ x: number; y: number }>(p, '(m) => ({ x: m.g.heroes[0].x - 2, y: m.g.heroes[0].y })');
  await tapTile(p, to.x, to.y);
  expect(await ask(p, '(m) => [m.g.heroes[0].gx, m.g.heroes[0].gy, m.g.heroes[0].then.length]')).toEqual([to.x, to.y, 0]);
});

test('the Realm: two heroes share a town, either takes the recruits, and one can travel with the other', async ({ page: p }, info) => {
  await realm(p);
  await ask(p, "(m) => { m.g.sides[0].gold = 9000; m.give({ t: 'build', p: 0, town: 0, b: 8 }); }");
  // The Tavern offers both heroes still to be had, each with its face and what it is known for.
  await p.getByRole('button', { name: 'Open Aldermere' }).tap();
  const tavern = p.getByRole('dialog', { name: 'Aldermere' });
  await side(tavern, 'Recruit');
  await expect(tavern.getByRole('button', { name: 'Hire Brother Osric, Healer of Aldermere: 1200 gold' })).toContainText('one in five of the fallen');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-tavern.png') });
  await tavern.getByRole('button', { name: 'Hire Maren, Ranger of the Greywood: 1200 gold' }).tap();
  await tavern.getByRole('button', { name: 'Back to the map' }).tap();
  // The second hero was hired with the first still in town: both stand there, side by side.
  await expect(p.locator('.r-hero')).toHaveCount(2);
  // A hero's face opens its own sheet: who it is, what it is known for, what it has learnt.
  await about(p, 'Maren');
  const sheet = p.getByRole('dialog', { name: 'Maren' });
  await expect(sheet).toContainText('Ranger of the Greywood');
  await expect(sheet).toContainText('Archers under this banner do full harm two hexes further');
  await expect(sheet).toContainText('Nothing yet');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-hero-sheet.png') });
  await sheet.getByRole('button', { name: 'Back to the map' }).tap();
  await expect(sheet).toHaveCount(0);
  expect(await ask(p, '(m) => [m.g.heroes[2].x, m.g.heroes[2].y, m.beside(0) !== m.beside(2)]')).toEqual([8, 19, true]);
  await orders(p, 'Maren');
  await noSmallButtons(p);
  await p.getByRole('button', { name: /^Maren travels alone/ }).tap();
  expect(await ask(p, '(m) => m.g.heroes[2].with')).toBe(0);
  await expect(p.getByRole('button', { name: /^Maren travels with Sir Aldric/ })).toBeVisible();
  // In town, recruits go to whichever hero you choose: the picked one, to begin with.
  await p.getByRole('button', { name: 'Open Aldermere' }).tap();
  const town = p.getByRole('dialog', { name: 'Aldermere' });
  await side(town, 'Recruit');
  await expect(town.getByRole('button', { name: 'Maren', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await noSmallButtons(p);
  const before = await ask<number>(p, '(m) => m.g.heroes[2].army.reduce((n, s) => n + s.n, 0)');
  await town.getByRole('button', { name: 'Recruit 8 Swordsmen' }).tap();
  expect(await ask(p, '(m) => m.g.heroes[2].army.reduce((n, s) => n + s.n, 0)')).toBe(before + 8);
  await town.getByRole('button', { name: 'Sir Aldric', exact: true }).tap();
  await town.getByRole('button', { name: 'Recruit one Swordsman' }).count();
  await p.screenshot({ path: info.outputPath('realm-two-heroes.png') });
  await town.getByRole('button', { name: 'Back to the map' }).tap();
  // The one that leads is sent to the mine, and the other goes with it.
  await p.getByRole('button', { name: /^Sir Aldric, level 1/ }).tap();
  await tapTile(p, 12, 15);
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await dusk(p);
  expect(await ask(p, '(m) => [m.g.heroes[0].x, m.g.heroes[0].y, m.g.heroes[2].x, m.g.heroes[2].y]')).toEqual([12, 15, 12, 15]);
  await p.getByRole('button', { name: 'Next morning' }).tap();
  expect(await ask(p, '(m) => m.beside(0) !== m.beside(2)')).toBe(true);
  await p.screenshot({ path: info.outputPath('realm-company.png') });
});

test('the Realm: an old grave holds an artifact for the hero who gets to it, and its sheet is where it is carried and left', async ({ page: p }, info) => {
  await realm(p);
  // Alder Barrow lies west of the town, under parchment until someone has been near: here the map is known, and
  // the hero has soldiers enough for the goblins that guard it.
  const b = await ask<{ id: number; x: number; y: number }>(p, `(m) => {
    const b = m.g.sites.find((s) => s.name === 'Alder Barrow'), h = m.g.heroes[0];
    m.g.sides[0].seen.fill(1); m.seen.fill(1); m.fogRev++;
    h.army = [{ kind: h.army[0].kind, n: 30 }];
    m.cam.x = 7; m.cam.y = 17; m.cam.zoom = 30; m.clamp(); m.bump();
    return { id: b.id, x: b.x, y: b.y };
  }`);
  await tapTile(p, b.x, b.y);
  // The card says what lies in it before anyone fights for it.
  const card = p.locator('.r-site');
  await expect(card).toContainText('Alder Barrow');
  await expect(card).toContainText('An old grave');
  await expect(card).toContainText('A trinket.');
  await expect(card).toContainText('Guarded by');
  await expect(card).toContainText('There today');
  await p.screenshot({ path: info.outputPath('realm-barrow.png') });
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await dusk(p);
  expect(await ask(p, `(m) => [m.g.heroes[0].items.length, m.g.sites[${b.id}].gone, m.gone[${b.id}], m.g.heroes[0].x, m.g.heroes[0].y]`)).toEqual([1, true, true, b.x, b.y]);
  await expect(p.locator('.r-dusk')).toContainText('Sir Aldric found the');
  await p.getByRole('button', { name: 'Next morning' }).tap();
  // The tray shows what it carries, and its sheet says what that is. On the road there is nothing to do with it.
  await orders(p, 'Sir Aldric');
  await expect(p.locator('.r-plate .r-carried img')).toHaveCount(1);
  await about(p, 'Sir Aldric');
  const sheet = p.getByRole('dialog', { name: 'Sir Aldric' });
  await expect(sheet).toContainText('Carries 1 of 4');
  await expect(sheet.locator('.r-item')).toHaveCount(1);
  await expect(sheet.locator('.r-item')).toContainText('A trinket.');
  const what = (await sheet.locator('.r-item b').first().textContent())!;
  await expect(sheet.getByRole('button', { name: `Leave the ${what} in Aldermere` })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Back to the map' }).tap();
  // Home again (by fiat: the walk is another test's business), it can be left in the town's keeping and taken up.
  await ask(p, '(m) => { const h = m.g.heroes[0]; h.x = 8; h.y = 19; m.syncShown(); m.bump(); }');
  await about(p, 'Sir Aldric');
  await noSmallButtons(p);
  await sheet.getByRole('button', { name: `Leave the ${what} in Aldermere` }).tap();
  await expect(sheet).toContainText('Carries 0 of 4');
  await expect(sheet).toContainText('Kept in Aldermere');
  expect(await ask(p, '(m) => [m.g.heroes[0].items.length, m.g.sites[0].items.length]')).toEqual([0, 1]);
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-kept.png') });
  await sheet.getByRole('button', { name: `Take the ${what}` }).tap();
  await expect(sheet).toContainText('Carries 1 of 4');
  await expect(sheet).not.toContainText('Kept in Aldermere');
  await p.screenshot({ path: info.outputPath('realm-carried.png') });
  await sheet.getByRole('button', { name: 'Back to the map' }).tap();
  // The town's own sheet says when something is kept there.
  await ask(p, "(m) => { m.give({ t: 'drop', p: 0, hero: 0, slot: 0 }); }");
  await p.getByRole('button', { name: 'Open Aldermere' }).tap();
  await side(p.getByRole('dialog', { name: 'Aldermere' }), 'Recruit');
  await expect(p.getByRole('dialog', { name: 'Aldermere' })).toContainText('Kept here');
});

test('the Realm: a Mages\' Tower teaches spells, one is cast in the morning, and a shrine teaches another', async ({ page: p }, info) => {
  await realm(p);
  await ask(p, "(m) => { m.g.sides[0].gold = 9000; m.g.sides[0].crystal = 9; m.give({ t: 'build', p: 0, town: 0, b: 10 }); }");
  await p.getByRole('button', { name: 'Open Aldermere' }).tap();
  const town = p.getByRole('dialog', { name: 'Aldermere' });
  await side(town, 'Recruit');
  await expect(town).toContainText("The Mages' Tower teaches");
  await town.getByRole('button', { name: 'Back to the map' }).tap();
  // A hero in town learns what the tower teaches from its own sheet.
  await about(p, 'Sir Aldric');
  const sheet = p.getByRole('dialog', { name: 'Sir Aldric' });
  await expect(sheet).toContainText('15 of 15 mana');
  await expect(sheet).toContainText('Taught here');
  // Three spells dealt by the game, and the Fireball that every tower teaches.
  await expect(sheet.getByRole('button', { name: /^Learn / })).toHaveCount(4);
  await expect(sheet.getByRole('button', { name: 'Learn Fireball' })).toBeVisible();
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-tower.png') });
  for (let i = 0; i < 4; i++) await sheet.getByRole('button', { name: /^Learn / }).first().tap();
  await expect(sheet).toContainText('Knows 4 of 8 spells');
  await expect(sheet).not.toContainText('Taught here');
  // Whatever this game's tower teaches, here it knows a Tailwind and Fury.
  await ask(p, '(m) => { const h = m.g.heroes[0]; h.spells = [0, 2]; m.bump(); }');
  await sheet.getByRole('button', { name: 'Cast Tailwind', exact: true }).tap();
  await expect(sheet).toContainText('10 of 15 mana');
  expect(await ask(p, '(m) => [m.g.heroes[0].wind, m.g.heroes[0].mpMax]')).toEqual([33, 1995]);
  await expect(sheet.getByRole('button', { name: 'Cast Tailwind: cast already today' })).toBeDisabled();
  // A spell of battle is cast on the field: there is nothing to do with it in the morning but forget it.
  await expect(sheet.getByRole('button', { name: 'Forget Fury' })).toBeVisible();
  await expect(sheet.getByRole('button', { name: /Cast Fury/ })).toHaveCount(0);
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-spells.png') });
  await sheet.getByRole('button', { name: 'Back to the map' }).tap();
  await orders(p, 'Sir Aldric');
  await expect(p.locator('.r-plate .r-mana')).toHaveCount(1);
  // A shrine's card says what it teaches.
  const at = await ask<{ sx: number; sy: number; bx: number; by: number }>(p, `(m) => {
    const s = m.g.sites.find((q) => q.name === 'the Wayside Shrine'), b = m.g.sites.find((q) => q.name === 'Alder Barrow');
    m.g.sides[0].seen.fill(1); m.seen.fill(1); m.fogRev++;
    m.cam.x = 16; m.cam.y = 32.5; m.cam.zoom = 30; m.clamp(); m.bump();
    return { sx: s.x, sy: s.y, bx: b.x, by: b.y };
  }`);
  await tapTile(p, at.sx, at.sy);
  await expect(p.locator('.r-site')).toContainText('A shrine.');
  await expect(p.locator('.r-site')).toContainText('mana.');
  await ask(p, '(m) => { m.cam.x = 7; m.cam.y = 17; m.clamp(); m.undo(); }');
  await tapTile(p, at.bx, at.by);
  await expect(p.locator('.r-site')).toContainText('Alder Barrow');
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await dusk(p);
  // Five for the Tailwind, whatever its captain cast on the field, four back in the night; and the wind has dropped.
  const [mana, wind, items] = await ask<number[]>(p, '(m) => [m.g.heroes[0].mana, m.g.heroes[0].wind, m.g.heroes[0].items.length]');
  expect([wind, items]).toEqual([0, 1]);
  expect(mana).toBeLessThanOrEqual(14);
});

test('a spell on the field: the book, the aim, the cast, one a round; and the fight pays for it', async ({ page: p }, info) => {
  await realm(p);
  // Sir Aldric knows a Fireball; Alder Barrow's goblins are a day's march away.
  const b = await ask<{ x: number; y: number }>(p, `(m) => {
    const b = m.g.sites.find((s) => s.name === 'Alder Barrow'), h = m.g.heroes[0];
    m.g.sides[0].seen.fill(1); m.seen.fill(1); m.fogRev++;
    h.spells = [6];
    m.cam.x = 7; m.cam.y = 17; m.cam.zoom = 30; m.clamp(); m.bump();
    return { x: b.x, y: b.y };
  }`);
  await about(p, 'Sir Aldric');
  const sheet = p.getByRole('dialog', { name: 'Sir Aldric' });
  await expect(sheet).toContainText('Fireball');
  await sheet.getByRole('button', { name: 'Back to the map' }).tap();
  await tapTile(p, b.x, b.y);
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await ask(p, '(m) => { m.speed.value = 30; }');
  await yourTurn(p);
  const battle = field(p);
  await battle.getByRole('button', { name: 'Spells', exact: true }).tap();
  const book = p.getByRole('dialog', { name: 'Spells' });
  await expect(book).toContainText('15 mana');
  await expect(book).toContainText('One spell a round');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-spellbook.png') });
  const costs = Number(/, (\d+) mana$/.exec((await book.getByRole('button', { name: /^Fireball, / }).getAttribute('aria-label'))!)![1]);
  await book.getByRole('button', { name: /^Fireball, / }).tap();
  await expect(battle.locator('.b-line')).toContainText('Tap where the fire is to fall');
  // The first tap says what it would do; nothing is cast until the second, or the button beside it.
  const foe = await p.evaluate(() => { const f = (window as Any).__fight; return f.b.bands.find((s: Any) => s.side !== f.mine && s.n > 0).at; });
  await tapHex(p, foe);
  await expect(battle.locator('.b-line')).toContainText(/fall|hurt/);
  expect(await p.evaluate(() => (window as Any).__fight.cmds.length)).toBe(0);
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-fireball.png') });
  const before = await p.evaluate(() => { const f = (window as Any).__fight; return { id: f.b.now, n: f.b.bands.filter((s: Any) => s.side !== f.mine).reduce((q: number, s: Any) => q + s.n * 1000 + s.hp, 0) }; });
  await battle.getByRole('button', { name: 'Cast', exact: true }).tap();
  await yourTurn(p);
  // It is the same stack's turn still, the enemy is the worse for it, and there is no second spell this round.
  const after = await p.evaluate(() => { const f = (window as Any).__fight; return { id: f.b.now, n: f.b.bands.filter((s: Any) => s.side !== f.mine).reduce((q: number, s: Any) => q + s.n * 1000 + s.hp, 0) }; });
  expect(after.id).toBe(before.id);
  expect(after.n).toBeLessThan(before.n);
  await expect(battle.getByRole('button', { name: 'Spells: you have cast this round' })).toBeDisabled();
  await captains(p);
  await expect(p.getByRole('dialog', { name: 'A battle' })).toContainText('mana spent');
  const spent = await ask<number>(p, '(m) => m.battle.value.spent[0][0]');
  expect(spent % costs).toBe(0);
  expect(spent).toBeGreaterThan(0);
  await p.getByRole('button', { name: 'Go on' }).tap();
  await dusk(p);
  // What was cast is paid for, and four come back in the night (and three for a level, if the fight was worth one).
  expect(await ask(p, '(m) => [m.g.heroes[0].mana, m.g.heroes[0].items.length]')).toEqual([Math.min(15, 15 - spent + 4), 1]);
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
  await side(town, 'Recruit');
  await noSmallButtons(p);
  await town.getByRole('button', { name: 'Recruit 8 Swordsmen' }).tap();
  expect(await ask(p, '(m) => m.g.heroes[0].army.find((s) => s.kind === 61).n')).toBe(16);
  expect(await ask(p, '(m) => m.g.sides[0].gold')).toBe(1500 - 8 * 70);
  // One building a morning: the Archery Range goes up, with its first archers, and nothing else can be built today.
  await build(town, /^Archery Range: build for 700 gold/);
  expect(await ask(p, '(m) => m.g.towns[0].built[2]')).toBe(1);
  await town.getByRole('button', { name: /^Tavern: One building a day/ }).tap();
  await expect(town.getByRole('button', { name: /^Build the Tavern/ })).toBeDisabled();
  await side(town, 'Recruit');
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

test('a town is a place you stand in: what it has built can be tapped, what it can build has a stake in the ground, and a creature can be looked at', async ({ page: p }, info) => {
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await realm(p);
  await p.getByRole('button', { name: 'Open Aldermere' }).tap();
  const town = p.getByRole('dialog', { name: 'Aldermere' });
  // It opens on the town itself: its two first places, and stakes where something could go up this morning.
  await expect(town.locator('.tv-panel')).toHaveCount(0);
  await expect(town.locator('.tv-spot.up')).toHaveCount(2);
  expect(await town.locator('.tv-spot.plot').count()).toBeGreaterThan(3);
  await noSmallButtons(p);
  await p.waitForTimeout(900);
  await p.screenshot({ path: info.outputPath('town-scene.png') });
  /** Taps a place where it stands: the scene is slid along until it does, as a finger would. */
  const tapPlace = async (name: string) => {
    const spot = town.getByRole('button', { name, exact: true });
    await p.evaluate(([b]) => { const v = (window as Any).__town, el = [...document.querySelectorAll('.tv-spot')].find((q) => q.getAttribute('aria-label') === b) as HTMLElement; v.drag(v.w / 2 - (el.offsetLeft + el.offsetWidth / 2) + v.pan); v.flick = 0; }, [name]);
    await spot.tap();
  };
  // The barracks: who waits there, taken into the hero in town at a tap, without opening any list.
  await tapPlace('See the Barracks');
  const card = town.locator('.r-place');
  await expect(card).toContainText('8 waiting');
  await noSmallButtons(p);
  // Its picture is the creature's own card: what it is made of, and whom it beats by the game's own battles.
  await card.getByRole('button', { name: 'About Swordsmen' }).tap();
  const lore = p.getByRole('dialog', { name: 'Swordsmen' });
  await expect(lore).toContainText('Health');
  await expect(lore).toContainText(/(Best|Worst) against/);
  await expect(lore.getByRole('button', { name: 'About Pikemen' })).toBeVisible();
  await noSmallButtons(p);
  await p.waitForTimeout(500);
  await p.screenshot({ path: info.outputPath('creature-card.png') });
  await lore.getByRole('button', { name: 'Put this away' }).tap();
  await card.getByRole('button', { name: 'Recruit 8 Swordsmen' }).tap();
  expect(await ask(p, '(m) => m.g.heroes[0].army.find((s) => s.kind === 61).n')).toBe(16);
  await card.getByRole('button', { name: 'Put this away' }).tap();
  // A stake in the ground is a place that could be raised: its card says what it is and what it costs, and raises it.
  await tapPlace('Where the Archery Range would stand');
  await expect(card).toContainText('Not built yet');
  expect(await ask(p, '(m) => m.g.towns[0].built[2] ?? 0')).toBe(0);
  await card.getByRole('button', { name: 'Raise the Archery Range: 700 gold, 5 timber' }).tap();
  expect(await ask(p, '(m) => m.g.towns[0].built[2]')).toBe(1);
  await expect(town.getByRole('button', { name: 'See the Archery Range' })).toBeVisible();
  // One building a morning: the other stakes come up.
  await expect(town.locator('.tv-spot.plot')).toHaveCount(0);
  await p.waitForFunction(() => (window as Any).__town.rises.length === 0);
  await p.screenshot({ path: info.outputPath('town-raised.png') });
  // Everyone who waits and can be paid for, at one tap. (Two dwellings' worth: the swordsmen are put back by the test.)
  await ask(p, '(m) => { m.g.towns[0].pool[0] = 5; m.g.sides[0].gold = 5000; m.bump(); }');
  await side(town, 'Recruit');
  await town.getByRole('button', { name: /^Recruit everyone you can pay for: 11 for 830 gold/ }).tap();
  expect(await ask(p, '(m) => [m.g.sides[0].gold, m.g.towns[0].pool[0], m.g.towns[0].pool[1]]')).toEqual([5000 - 830, 0, 0]);
  await side(town, 'Recruit');
  // The hero in town stands in its street: a tap on it is its sheet, and from there back to the town.
  await town.getByRole('button', { name: 'Recruit', exact: true }).tap();
  await tapPlace('Sir Aldric is in town: about Sir Aldric');
  await expect(p.getByRole('dialog', { name: 'Sir Aldric' })).toBeVisible();
  await p.getByRole('dialog', { name: 'Sir Aldric' }).getByRole('button', { name: 'Back to the town' }).tap();
  await expect(town).toBeVisible();
  await town.getByRole('button', { name: 'Back to the map' }).tap();
  await expect(town).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('timber and iron: the top bar counts four things, a building says what it is short of, and the Market trades one for another', async ({ page: p }, info) => {
  await realm(p);
  // A realm begins with a little timber and iron, counted beside the gold and the crystal.
  await expect(p.getByLabel(/^20 timber/)).toBeVisible();
  await expect(p.getByLabel(/^10 iron/)).toBeVisible();
  // The sawmill by the town, with nobody over it: its card says what it pays.
  await ask(p, '(m) => { m.g.sides[0].seen.fill(1); m.seen.fill(1); m.fogRev++; m.centreOn(7, 21); }');
  await tapTile(p, 6, 23);
  await expect(p.locator('.r-site')).toContainText('A sawmill: 2 timber every morning');
  await p.screenshot({ path: info.outputPath('realm-sawmill.png') });
  // A building is priced in what it is made of, and says what is lacking.
  await p.getByRole('button', { name: 'Open Aldermere' }).tap();
  const town = p.getByRole('dialog', { name: 'Aldermere' });
  await side(town, 'Build');
  await expect(town.getByRole('button', { name: /^Archery Range: build for 700 gold, 5 timber$/ })).toBeEnabled();
  await expect(town.getByRole('button', { name: /^Pike Yard: build for 1100 gold, 5 timber, 2 iron$/ })).toBeEnabled();
  await ask(p, '(m) => { m.g.sides[0].timber = 0; m.bump(); }');
  await town.getByRole('button', { name: /^Archery Range: Needs 5 timber$/ }).tap();
  await expect(town.locator('.r-treebar')).toContainText('Needs 5 timber.');
  await expect(town.getByRole('button', { name: 'Build the Archery Range: 700 gold, 5 timber' })).toBeDisabled();
  // The Market (put up by the test: it needs a second level of the hall): gold for timber, by the lot.
  await expect(town.getByRole('button', { name: /^Market: Needs the Town Hall II$/ })).toBeVisible();
  await ask(p, '(m) => { m.g.towns[0].built[11] = 1; m.g.sides[0].gold = 1700; m.bump(); }');
  await town.getByRole('button', { name: 'Open the Market' }).tap();
  await noSmallButtons(p);
  await town.getByRole('button', { name: 'Trade 160 gold for 1 timber' }).tap();
  expect(await ask(p, '(m) => [m.g.sides[0].gold, m.g.sides[0].timber]')).toEqual([1540, 1]);
  await town.getByRole('button', { name: 'Trade 800 gold for 5 timber' }).tap();
  expect(await ask(p, '(m) => [m.g.sides[0].gold, m.g.sides[0].timber]')).toEqual([740, 6]);
  await p.screenshot({ path: info.outputPath('realm-market.png') });
  // Anything for anything, always at a loss: iron back into timber is one for one, and timber into gold a quarter of what it cost.
  await town.getByRole('button', { name: 'Give iron' }).tap();
  await town.getByRole('button', { name: 'Trade 1 iron for 1 timber' }).tap();
  await town.getByRole('button', { name: 'Give timber' }).tap();
  await expect(town.getByRole('button', { name: 'Trade 4 timber for 1 iron' })).toBeEnabled();
  await town.getByRole('button', { name: 'Trade 1 timber for 40 gold' }).tap();
  expect(await ask(p, '(m) => [m.g.sides[0].gold, m.g.sides[0].timber, m.g.sides[0].iron]')).toEqual([780, 6, 9]);
  // Back to the town: the range can go up now.
  await town.getByRole('button', { name: 'Back to the town' }).tap();
  await build(town, /^Archery Range: build for 700 gold, 5 timber$/);
  expect(await ask(p, '(m) => [m.g.towns[0].built[2], m.g.sides[0].gold, m.g.sides[0].timber]')).toEqual([1, 80, 1]);
});

test("a town is a tree: a tap says what a place is, the bar builds it, and one of two is for good", async ({ page: p }, info) => {
  await realm(p);
  await ask(p, "(m) => { const g = m.g, t = g.towns[0]; Object.assign(g.sides[0], { gold: 60000, timber: 400, iron: 400, crystal: 400 }); t.built[8] = 1; t.built[9] = 1; m.bump(); }");
  await p.getByRole('button', { name: 'Open Aldermere' }).tap();
  const town = p.getByRole('dialog', { name: 'Aldermere' });
  await side(town, 'Build');
  // Every place a town can have is on the tree, the pairs as two halves of one cell, and nothing is too small to tap.
  await expect(town.locator('.r-node:not(.r-pair)')).toHaveCount(14);
  await expect(town.locator('.r-half')).toHaveCount(6);
  await expect(town.locator('.r-branches path')).toHaveCount(10);
  await noSmallButtons(p);
  // The tree fits its column: it scrolls down, never sideways.
  expect(await town.locator('.r-tree').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  // A tap builds nothing. It says what the place is, what it costs and what stands in its way.
  await town.getByRole('button', { name: /^Market: Needs the Town Hall II$/ }).tap();
  expect(await ask(p, '(m) => m.g.towns[0].built[11] ?? 0')).toBe(0);
  const bar = town.locator('.r-treebar');
  await expect(bar).toContainText('Trade what you have for what you lack');
  await expect(bar).toContainText('Needs the Town Hall II.');
  await expect(bar.getByRole('button', { name: 'Build the Market: 1000 gold' })).toBeDisabled();
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-tree.png') });
  // The hall's second level, then (a morning later) the market it opens.
  await build(town, /^Town Hall II: build for 2000 gold, 10 timber$/);
  expect(await ask(p, '(m) => m.g.towns[0].built[0]')).toBe(2);
  await ask(p, '(m) => { m.g.towns[0].builtOn = -1; m.bump(); }');
  await build(town, /^Market: build for 1000 gold$/);
  expect(await ask(p, '(m) => m.g.towns[0].built[11]')).toBe(1);
  // One of two. The bar says so before anything is built, and afterwards the other can never be.
  await ask(p, '(m) => { m.g.towns[0].builtOn = -1; m.bump(); }');
  await town.getByRole('button', { name: /^Chapel: build for 2000 gold, 10 timber, 6 crystal$/ }).tap();
  await expect(bar).toContainText('A town has this or its Training Ground, never both.');
  expect(await ask(p, '(m) => m.g.towns[0].built[13] ?? 0')).toBe(0);
  await bar.getByRole('button', { name: /^Build the Chapel/ }).tap();
  expect(await ask(p, '(m) => m.g.towns[0].built[13]')).toBe(1);
  await ask(p, '(m) => { m.g.towns[0].builtOn = -1; m.bump(); }');
  await town.getByRole('button', { name: 'Training Ground: The town has its Chapel' }).tap();
  await expect(bar).toContainText('The town has its Chapel: it can never have this.');
  await expect(bar.getByRole('button', { name: /^Build the Training Ground/ })).toBeDisabled();
  await p.screenshot({ path: info.outputPath('realm-tree-pair.png') });
  // The walls have names of their own, and the hall's fourth level waits for the third of them.
  await expect(town.getByRole('button', { name: /^Palisade: build for 1000 gold, 10 timber$/ })).toBeVisible();
  await ask(p, '(m) => { const t = m.g.towns[0]; t.built[0] = 3; t.built[7] = 2; t.builtOn = -1; m.bump(); }');
  await expect(town.getByRole('button', { name: 'Town Hall IV: Needs the Citadel' })).toBeVisible();
  await build(town, /^Citadel: build for 4000 gold, 15 timber, 12 iron, 12 crystal$/);
  expect(await ask(p, '(m) => m.g.towns[0].built[7]')).toBe(3);
  await ask(p, '(m) => { m.g.towns[0].builtOn = -1; m.bump(); }');
  await build(town, /^Town Hall IV: build for 8000 gold, 20 timber, 10 iron, 25 crystal$/);
  expect(await ask(p, '(m) => m.g.towns[0].built[0]')).toBe(4);
  await expect(town.getByRole('button', { name: 'Town Hall IV: built' })).toBeVisible();
  await noSmallButtons(p);
});

test('better creatures: a dwelling is raised a level, its yard fills with the better form, and the ones you lead are made over', async ({ page: p }, info) => {
  await realm(p);
  await ask(p, `(m) => {
    const g = m.g, t = g.towns[0];
    Object.assign(g.sides[0], { gold: 9000, timber: 60, iron: 40, crystal: 20 });
    t.built[8] = 1; t.built[0] = 2;
    g.heroes[0].army = [{ kind: 61, n: 12 }, { kind: 62, n: 5 }];
    t.garrison = [{ kind: 61, n: 3 }];
    m.bump();
  }`);
  await p.getByRole('button', { name: 'Open Aldermere' }).tap();
  const town = p.getByRole('dialog', { name: 'Aldermere' });
  // The tree calls the Barracks' next level by its own name, and says who comes out of it then.
  await side(town, 'Build');
  await town.getByRole('button', { name: /^Drill Yard: build for 1200 gold, 10 timber/ }).tap();
  await expect(town.locator('.r-treebar')).toContainText('Men-at-arms: they strike back at everyone');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('better-tree.png') });
  await town.getByRole('button', { name: /^Build the Drill Yard/ }).tap();
  expect(await ask(p, '(m) => m.g.towns[0].built[1]')).toBe(2);
  // Whoever waits there is of the better form now, and dearer by a third.
  await side(town, 'Recruit');
  await expect(town).toContainText('Men-at-arms');
  await expect(town).toContainText('94 each');
  await town.getByRole('button', { name: 'Recruit one Man-at-arms' }).tap();
  expect(await ask(p, '(m) => m.g.heroes[0].army.find((s) => s.kind === 161).n')).toBe(1);
  // Those already led are made over for the difference: the hero's, and the garrison's on a line of their own.
  await expect(town).toContainText('12 Swordsmen into Men-at-arms');
  await expect(town).toContainText('3 Swordsmen into Men-at-arms');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('better-recruit.png') });
  const gold = await ask<number>(p, '(m) => m.g.sides[0].gold');
  await town.getByRole('button', { name: 'Make 12 Swordsmen with Sir Aldric over into Men-at-arms' }).tap();
  expect(await ask(p, '(m) => [m.g.sides[0].gold, m.g.heroes[0].army.find((s) => s.kind === 161).n, m.g.heroes[0].army.some((s) => s.kind === 61)]')).toEqual([gold - 12 * 24, 13, false]);
  // Its card tells the two apart, and leads from one to the other.
  await town.getByRole('button', { name: 'About Men-at-arms' }).first().tap();
  const card = p.getByRole('dialog', { name: 'Men-at-arms' });
  await expect(card).toContainText('It strikes back at everyone');
  await noSmallButtons(p);
  await card.getByRole('button', { name: 'About Swordsmen' }).tap();
  await expect(p.getByRole('dialog', { name: 'Swordsmen' })).toContainText('Its better form');
});

test('a tree for each hero: a new level offers four ranks, the whole tree says what each is worth, and a capstone is learnt on it', async ({ page: p }, info) => {
  await realm(p);
  await ask(p, `(m) => { const h = m.g.heroes[0]; h.lvl = 7; m.bump(); }`);
  const pick = p.getByRole('dialog', { name: 'A new skill' });
  await expect(pick).toContainText('Sir Aldric, level 7');
  await expect(pick).toContainText('6 ranks of its tree to choose');
  await expect(pick.getByRole('button', { name: /^Learn / })).toHaveCount(4);
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-level.png') });
  // The next of his own branch, from the card.
  await pick.getByRole('button', { name: /^Learn Drilled blades: Swordsmen, Pikemen and Knights hit 6% harder/ }).tap();
  await expect(pick).toContainText('Arms · 3 of 5');
  // And the rest from the tree itself: a tap looks, the bar learns.
  await pick.getByRole('button', { name: "Sir Aldric's whole tree" }).tap();
  const tree = p.getByRole('dialog', { name: "Sir Aldric's tree" }), bar = tree.locator('.r-treebar');
  await expect(tree.locator('.ht-node')).toHaveCount(24);
  await noSmallButtons(p);
  // All of it on the screen, once it has settled there (a card slides up a little as it opens).
  await expect.poll(async () => { const c = (await tree.boundingBox())!; return c.y >= 0 && c.y + c.height <= p.viewportSize()!.height; }).toBe(true);
  await tree.getByRole('button', { name: 'The charge: not yet' }).tap();
  await expect(bar).toContainText('In the first round of a battle');
  await expect(bar).toContainText('After Master-at-arms');
  await expect(bar.getByRole('button')).toHaveCount(0);
  await tree.getByRole('button', { name: 'Press them: next' }).tap();
  for (const name of ['Press them', 'Master-at-arms', 'The charge']) await bar.getByRole('button', { name: `Learn ${name}` }).tap();
  await expect(tree.getByRole('button', { name: 'The charge: learnt' })).toBeVisible();
  // Past the five the branch goes on by its skill; and the road is everybody's.
  await expect(bar).toContainText('Arms, mastered');
  await tree.getByRole('button', { name: 'Long strides: next' }).tap();
  await bar.getByRole('button', { name: 'Learn Long strides' }).tap();
  await expect(tree).toContainText('1 rank to choose');
  await p.screenshot({ path: info.outputPath('realm-tree.png') });
  expect(await ask(p, '(m) => [m.g.heroes[0].ranks, m.g.heroes[0].mpMax]')).toEqual([[5, 0, 0, 1], 1650]);
  await tree.getByRole('button', { name: 'Close the tree' }).tap();
  await p.getByRole('button', { name: /^Later: / }).tap();
  // His sheet says what it has come to, and opens the tree again.
  await ask(p, '(m) => { m.later.value = [0]; m.sheet.value = 0; }');
  const sheet = p.getByRole('dialog', { name: 'Sir Aldric', exact: true });
  await expect(sheet).toContainText('The charge.');
  await expect(sheet).toContainText('Logistics.');
  await sheet.getByRole('button', { name: "Sir Aldric's tree" }).tap();
  await expect(tree).toBeVisible();
});

test('research: an Academy is raised, the count along the top opens the shelves, one thing is studied and learnt at dusk, and a hero steps between towns', async ({ page: p }, info) => {
  await realm(p);
  await expect(p.locator('.rs-pill')).toHaveCount(0);
  await ask(p, `(m) => { const g = m.g, s = g.sides[0]; s.gold = 9000; s.crystal = 20; s.timber = 60; s.iron = 40; g.towns[0].built[10] = 1; m.town.value = g.towns[0].site; m.bump(); }`);
  const town = p.getByRole('dialog', { name: 'Aldermere' });
  await build(town, /^Academy: build for 2400 gold/);
  await town.getByRole('button', { name: 'Back to the map' }).tap();
  const pill = p.locator('.rs-pill');
  await expect(pill).toHaveAttribute('aria-label', '0 lore, and nothing being studied');
  await pill.tap();
  const books = p.getByRole('dialog', { name: 'What the realm studies' }), bar = books.locator('.r-treebar');
  await expect(books.locator('.ht-node')).toHaveCount(29);
  await expect(books).toContainText('Chivalry');
  await noSmallButtons(p);
  // All of it on the screen, once it has settled there (a card slides up a little as it opens).
  await expect.poll(async () => { const c = (await books.boundingBox())!; return c.y >= 0 && c.y + c.height <= p.viewportSize()!.height; }).toBe(true);
  await p.screenshot({ path: info.outputPath('realm-research.png') });
  // What must wait for the one before it says so, and cannot be set.
  await books.getByRole('button', { name: 'Good roads: not yet' }).tap();
  await expect(bar).toContainText('After Tax rolls');
  await expect(bar.getByRole('button')).toBeDisabled();
  await books.getByRole('button', { name: 'Tax rolls: 30 lore' }).tap();
  await expect(bar).toContainText('30 lore: in 3 mornings');
  await bar.getByRole('button', { name: 'Study Tax rolls: 30 lore' }).tap();
  await expect(bar).toContainText('Being studied');
  await books.getByRole('button', { name: 'Close the books' }).tap();
  await expect(pill).toHaveAttribute('aria-label', 'Studying Tax rolls: 0 of 30 lore');
  // With most of it in hand it is learnt by nightfall: the dusk says so, and the town pays a hundred more.
  await ask(p, '(m) => { m.g.sides[0].lore = 25; m.bump(); }');
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await expect(p.getByText('Your scholars have learnt Tax rolls')).toBeVisible({ timeout: 20_000 });
  await p.getByRole('button', { name: 'Next morning' }).tap();
  expect(await ask(p, '(m) => [m.g.sides[0].known, m.g.sides[0].study, m.g.sides[0].lore]')).toEqual([[6], -1, 5]);
  // The way between, with a second town.
  await ask(p, `(m) => { const g = m.g; g.sides[0].known = [6, 12, 13, 14, 15, 16, 17]; g.sites[g.towns[1].site].owner = 0; g.heroes[0].mana = 15; m.sheet.value = 0; m.bump(); }`);
  await p.getByRole('dialog', { name: 'Sir Aldric', exact: true }).getByRole('button', { name: /^Step to / }).tap();
  expect(await ask(p, '(m) => { const g = m.g, h = g.heroes[0], s = g.sites[g.towns[1].site]; return h.x === s.x && h.y === s.y; }')).toBe(true);
});

test("Kyle's notes of Dec 21: three heroes fit the screen, a rival is gone after, a battle of hundreds is a few stacks, and the way home is to the town you say", async ({ page: p }, info) => {
  await realm(p);
  // Three heroes, each with seven kinds in hundreds and things carried, a road, and a skill waiting.
  await ask(p, `(m) => {
    const g = m.g, town = g.sites[g.towns[0].site];
    g.sides[0].gold = 9000;
    g.towns[0].built[8] = 1;
    g.towns[0].built[10] = 1;
    m.give({ t: 'hire', p: 0, town: town.id, who: 1 });
    m.give({ t: 'hire', p: 0, town: town.id, who: 2 });
    g.heroes.filter((q) => q.owner === 0).forEach((q, i) => {
      q.army = [{ kind: 61, n: 140 + i }, { kind: 62, n: 96 }, { kind: 63, n: 48 }, { kind: 64, n: 24 }, { kind: 65, n: 12 }, { kind: 66, n: 3 }, { kind: 11, n: 30 }];
      q.items = [0, 1, 2].slice(0, 3 - i);
      q.lvl = 14 + i;
      q.spells = [0, 5];
    });
    m.give({ t: 'go', p: 0, hero: 0, x: town.x + 4, y: town.y + 1 });
    m.bump();
  }`);
  // (Dec 22) Three heroes are three faces in a corner: with the tray shut they and what stands by them leave the
  // map nine tenths of its screen.
  await expect(p.locator('.r-hero')).toHaveCount(3);
  await expect(p.getByRole('button', { name: /^Call off/ })).toBeVisible();
  await expect(p.locator('.r-chips')).toHaveCount(0);
  const view = p.viewportSize()!, shut = (await p.locator('.r-heroes').boundingBox())!;
  expect(shut.width * shut.height).toBeLessThan(view.width * view.height * 0.1);
  expect(shut.height).toBeLessThan(90);
  // The town's tower teaches what they do not know, and each has room: every face says so.
  await expect(p.getByRole('img', { name: /can learn a spell here/ })).toHaveCount(3);
  // The skill to learn can wait: a star on the face keeps it, and a tap on the face brings it back.
  const pick = p.getByRole('dialog', { name: 'A new skill' });
  await expect(pick).toContainText('Sir Aldric');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-three-heroes.png') });
  for (let i = 0; i < 3; i++) await p.getByRole('button', { name: /^Later: / }).tap();
  await expect(pick).toHaveCount(0);
  await expect(p.getByRole('img', { name: /has something to choose/ })).toHaveCount(3);
  await p.locator('.r-faces').getByRole('button', { name: /^Sir Aldric, level/ }).tap();
  await expect(pick).toContainText('Sir Aldric');
  // The tray: the army to one line (three kinds and a count of the rest), and the orders, all under the counts
  // along the top and nothing cut off.
  await orders(p, 'Sir Aldric');
  const box = (await p.locator('.r-chips').boundingBox())!, top = (await p.locator('.r-top').boundingBox())!, cards = (await p.locator('.r-heroes').boundingBox())!;
  expect(cards.y).toBeGreaterThanOrEqual(top.y + top.height);
  expect(cards.y + cards.height).toBeLessThanOrEqual(view.height);
  await expect(p.locator('.r-plate .r-stack')).toHaveCount(4);
  await expect(p.locator('.r-plate .r-more')).toHaveText('+69');
  expect(box.width).toBeLessThan(260);
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-tray.png') });
  // A hero past level twelve goes on learning: thirteen ranks for the first of them, and so on.
  expect(await ask(p, `(m) => { for (const q of m.g.heroes) if (q.owner === 0) for (let i = 0; i < 20; i++) m.give({ t: 'skill', p: 0, hero: q.id, pick: i % 2 }); return m.g.heroes[0].ranks; }`)).toEqual([8, 6, 0, 0]);
  await expect(p.getByRole('dialog', { name: 'A new skill' })).toHaveCount(0);

  // A rival hero in sight, out in the open: a tap on it is a hunt, not a road to where it stands.
  await ask(p, `(m) => {
    const g = m.g, foe = g.heroes.find((q) => q.owner === 1), a = g.heroes[0];
    for (const q of g.heroes) if (q.owner === 0 && q.id !== 0) { q.x = 3; q.y = 21; }
    Object.assign(a, { x: 11, y: 20, gx: -1, gy: -1, then: [] });
    Object.assign(foe, { x: 16, y: 21, gx: -1, gy: -1 });
    foe.army = [{ kind: 61, n: 150 }, { kind: 62, n: 110 }, { kind: 63, n: 60 }];
    m.plot = [];
    m.sel.value = 0;
    m.centreOn(13, 20);
    m.give({ t: 'halt', p: 0, hero: 0 });
  }`);
  const at = await ask<{ x: number; y: number }>(p, '(m) => ({ x: m.view.w / 2 + (16.5 - m.cam.x) * m.cam.zoom, y: m.view.h / 2 + (21.3 - m.cam.y) * m.cam.zoom })');
  await p.locator('.realm canvas').tap({ position: at });
  expect(await ask(p, '(m) => [m.g.heroes[0].hunt, m.g.heroes[0].gx, m.g.heroes[0].gy]')).toEqual([await ask(p, '(m) => m.g.heroes.find((q) => q.owner === 1).id'), 16, 21]);
  await expect(p.locator('.r-site')).toContainText('is after it, and follows where it goes');
  await expect(p.getByRole('button', { name: 'Call off the hunt' })).toBeVisible();
  // Out of its town, a hero that knows The Way Home has it among its orders: one tap asks, and only a second
  // on the same chip is the order. With it there are five, three across, and still two rows under the top bar.
  await p.getByRole('button', { name: "Sir Aldric's army and orders" }).tap();
  const home = p.locator('.r-homechip');
  await expect(home).toHaveText('The Way Home');
  await home.tap();
  await expect(home).toHaveText('Tap again to go');
  expect(await ask(p, '(m) => [m.g.heroes[0].x, m.g.heroes[0].mana >= 10]')).toEqual([11, true]);
  const five = await p.locator('.r-chips').boundingBox();
  expect(five!.y).toBeGreaterThanOrEqual(top.y + top.height);
  expect(five!.height).toBeLessThan(100);
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-hunt.png') });
  // Three hundred a side: the field holds a stack for each kind, with its count beside it, and it ends.
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await p.waitForFunction(() => (window as Any).__realm.field.value !== null, null, { timeout: 30000 });
  await yourTurn(p);
  const stacks = await p.evaluate(() => (window as Any).__fight.b.bands.map((q: Any) => ({ side: q.side, n: q.n, at: q.at })));
  expect(stacks.filter((q: Any) => q.side === 0).length).toBe(7);
  expect(stacks.filter((q: Any) => q.side === 1).length).toBe(3);
  expect(new Set(stacks.map((q: Any) => q.at)).size).toBe(10);
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('realm-big-battle.png') });
  await captains(p);
  await expect(p.getByRole('dialog', { name: 'A battle' })).toBeVisible();
  await p.getByRole('button', { name: 'Go on' }).tap();
});

test('an easy fight goes past without its scene, and one that was ever in doubt is yours to fight', async ({ page: p }) => {
  const set = (n: number) => ask<{ x: number; y: number }>(p, `(m) => {
    m.setWatch(1);
    const b = m.g.sites.find((s) => s.name === 'Alder Barrow'), h = m.g.heroes[0];
    m.g.sides[0].seen.fill(1); m.seen.fill(1); m.fogRev++;
    h.army = [{ kind: 61, n: ${n} }, { kind: 62, n: ${n} }]; h.x = 8; h.y = 19;
    m.sel.value = 0; m.bump(); m.give({ t: 'go', p: 0, hero: 0, x: b.x, y: b.y });
    return { x: b.x, y: b.y };
  }`);
  // Two of each, and the Goblins would cost them something: the day stops for it.
  await realm(p);
  await set(2);
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await p.waitForFunction(() => (window as Any).__realm.phase.value !== 'day' || (window as Any).__realm.field.value, null, { timeout: 30000 });
  await expect(field(p)).toBeVisible();
  await realm(p);
  await set(90);
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await p.waitForFunction(() => (window as Any).__realm.phase.value !== 'day' || (window as Any).__realm.field.value, null, { timeout: 30000 });
  // Ninety Swordsmen and ninety Archers against a few Goblins: no scene, a line at the top, a line at dusk.
  expect(await ask(p, '(m) => [m.field.value, m.battle.value, m.phase.value]')).toEqual([null, null, 'dusk']);
  await expect(p.locator('.r-dusk')).toContainText('A fight at Alder Barrow: won');
  expect(await ask(p, '(m) => m.toast.value.text.length > 0')).toBe(true);
  // The menu says which battles are yours to fight: every one can be, or none.
  await p.getByRole('button', { name: 'Next morning' }).tap();
  await p.getByRole('button', { name: 'Menu' }).tap();
  await p.getByRole('button', { name: 'Battles: you fight all but the easy ones' }).tap();
  await expect(p.getByRole('button', { name: 'Battles: you fight every one' })).toBeVisible();
  await noSmallButtons(p);
});

test('the Way Home: with two towns, a hero is told which, and goes at once', async ({ page: p }) => {
  await realm(p, 'realm=1&seed=7&country=L');
  const towns = await ask<{ id: number; name: string; x: number; y: number }[]>(p, `(m) => {
    const g = m.g, hold = g.sites.find((s) => s.kind === 1 && s.owner < 0), h = g.heroes[0];
    hold.owner = 0;
    hold.guards = [];
    h.spells = [5];
    h.mana = 30;
    h.x += 4;
    m.bump();
    return g.sites.filter((s) => s.kind === 1 && s.owner === 0).map((s) => ({ id: s.id, name: s.name, x: s.x, y: s.y }));
  }`);
  expect(towns.length).toBe(2);
  // The chip among its orders does not guess which town: it opens the hero's sheet, which asks.
  await orders(p, 'Sir Aldric');
  await p.getByRole('button', { name: /^The Way Home: say which town/ }).tap();
  const sheet = p.getByRole('dialog', { name: /Sir Aldric/ });
  await expect(sheet.getByRole('button', { name: `Cast The Way Home to ${towns[0]!.name}` })).toBeEnabled();
  await noSmallButtons(p);
  await sheet.getByRole('button', { name: `Cast The Way Home to ${towns[1]!.name}` }).tap();
  expect(await ask(p, '(m) => [m.g.heroes[0].x, m.g.heroes[0].y, m.g.heroes[0].mana]')).toEqual([towns[1]!.x, towns[1]!.y, 20]);
});

test('the menu leads to the Realm, and a realm is kept every morning and picked up again', async ({ page: p }) => {
  await p.goto('./?nosw');
  await expect(p.getByRole('heading', { name: 'FOOTHOLD' })).toBeVisible();
  await noSmallButtons(p);
  await p.getByRole('button', { name: 'How to play' }).tap();
  await expect(p.locator('.how')).toContainText('No clock runs');
  // It is a book: a chapter is opened by its name, and only one lies open.
  await p.getByRole('button', { name: 'Roads', exact: true }).tap();
  await expect(p.locator('.how')).toContainText('six stops');
  await expect(p.locator('.how')).not.toContainText('No clock runs');
  await noSmallButtons(p);
  await p.getByRole('button', { name: 'Back' }).tap();
  await p.getByRole('button', { name: 'A new realm' }).tap();
  await noSmallButtons(p);
  await begin(p, { rival: 'Easy', open: false });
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
  await p.getByRole('button', { name: /^Go on with your realm: the Castle against the (Saurians|Dwarves) · week 1, day 2 · Easy/ }).tap();
  await p.waitForFunction(() => !!(window as Any).__realm);
  expect(await ask(p, '(m) => ({ day: m.g.day, gold: m.g.sides[0].gold, rival: m.g.heroes[1].x * 100 + m.g.heroes[1].y })')).toEqual(was);
  expect(await ask(p, '(m) => m.g.sites.find((s) => s.name === "Hollow Hill Mine").owner')).toBe(0);
  // A game left at the dusk report is picked up at the morning after: the day is not played twice.
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await dusk(p);
  await expect(p.locator('.r-dusk')).toBeVisible();
  await p.reload();
  await p.getByRole('button', { name: /^Go on with your realm: .* week 1, day 3/ }).tap();
  await p.waitForFunction(() => !!(window as Any).__realm);
  expect(await ask(p, '(m) => [m.g.day, m.phase.value]')).toEqual([3, 'morning']);
  // Leaving goes back to the menu, where the realm waits to be gone on with. The toy box is gone.
  await p.getByRole('button', { name: 'Menu' }).tap();
  await noSmallButtons(p);
  await p.getByRole('button', { name: 'Leave for the menu' }).tap();
  await expect(p.getByRole('button', { name: 'A new realm' })).toBeVisible();
  await expect(p.getByRole('button', { name: /^Go on with your realm: .* week 1, day 3 · Easy · Greywater Vale/ })).toBeVisible();
  await expect(p.getByRole('button', { name: /toy box/i })).toHaveCount(0);
  await noSmallButtons(p);
});

test('the Realm: you choose your people, and the Saurians have a town, creatures and heroes of their own', async ({ page: p }, info) => {
  await p.goto('./?nosw');
  await p.getByRole('button', { name: 'A new realm' }).tap();
  // The Castle to begin with; the Saurians when asked for, with a line on who they are.
  await expect(p.getByRole('button', { name: 'Play the Castle' })).toHaveAttribute('aria-pressed', 'true');
  await p.getByRole('button', { name: 'Play the Saurians' }).tap();
  await expect(p.getByRole('button', { name: 'Play the Saurians' })).toHaveAttribute('aria-pressed', 'true');
  await expect(p.locator('.menu')).toContainText('Lizardfolk and the beasts they herd');
  await noSmallButtons(p);
  await begin(p, { rival: 'Normal', open: false });
  // Yours are the Saurians, and the rival is of another people.
  const peoples = await ask<string[]>(p, '(m) => m.g.sides.map((s) => s.people)');
  expect(peoples[0]).toBe('dino');
  expect(['knight', 'green']).toContain(peoples[1]);
  expect(await ask(p, '(m) => m.name(m.g.heroes[0])')).toBe('Ssarak');
  await p.waitForTimeout(400);
  await p.screenshot({ path: info.outputPath('saurian-morning.png') });
  // The town is theirs: its name, its list, its creatures.
  await p.getByRole('button', { name: 'Open Sunstone Hollow' }).tap();
  const town = p.getByRole('dialog', { name: 'Sunstone Hollow' });
  await side(town, 'Build');
  await expect(town).toContainText('Raptor Run');
  await expect(town).toContainText("Hunters' Fire");
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('saurian-town.png') });
  await side(town, 'Recruit');
  await town.getByRole('button', { name: 'Recruit one Raptor' }).tap();
  expect(await ask(p, '(m) => m.g.heroes[0].army.find((s) => s.kind === 11).n')).toBe(13);
  expect(await ask(p, '(m) => m.g.sides[0].gold')).toBe(1500 - 28);
  await build(town, /^Hornback Pen: build for 1100 gold/);
  expect(await ask(p, '(m) => m.g.towns[0].built[3]')).toBe(1);
  await side(town, 'Recruit');
  await expect(town).toContainText('Hornbacks');
  await town.getByRole('button', { name: 'Back to the map' }).tap();
  // Its hero is a Hunt-lord, and its sheet says what that means.
  await about(p, 'Ssarak');
  const sheet = p.getByRole('dialog', { name: 'Ssarak' });
  await expect(sheet).toContainText('Hunt-lord');
  await expect(sheet).toContainText('bite an eighth harder');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('saurian-hero.png') });
  await sheet.getByRole('button', { name: 'Back to the map' }).tap();
  // A battle with every beast in it, and what the field was left with is what the realm is told.
  await ask(p, `(m) => {
    const h = m.g.heroes[0], den = m.g.sites.find((s) => s.name === 'the Great Bridge');
    m.g.sides[0].seen.fill(1); m.seen.fill(1); m.fogRev++;
    h.army = [[11, 20], [12, 6], [13, 6], [14, 4], [15, 2], [16, 1]].map(([kind, n]) => ({ kind, n }));
    h.x = den.x - 1; h.y = den.y;
    m.centreOn(h.x, h.y);
    m.give({ t: 'go', p: 0, hero: 0, x: den.x, y: den.y });
  }`);
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  const battle = field(p);
  await yourTurn(p);
  await expect(battle.locator('.b-seat').first()).toContainText('Ssarak');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('saurian-battle.png') });
  await captains(p);
  await expect(p.getByRole('dialog', { name: 'A battle' })).toContainText('Victory');
  expect(await sameField(p)).toBe(true);
  await dusk(p);
  await p.getByRole('button', { name: 'Next morning' }).tap();
  // Back at the menu the choice is remembered, and the realm kept says whose it is.
  await p.getByRole('button', { name: 'Menu' }).tap();
  await p.getByRole('button', { name: 'Leave for the menu' }).tap();
  await expect(p.getByRole('button', { name: /^Go on with your realm: the Saurians against the (Castle|Dwarves) · week 1, day 2 · Normal/ })).toBeVisible();
  await noSmallButtons(p);
  await p.getByRole('button', { name: 'A new realm' }).tap();
  await expect(p.getByRole('button', { name: 'Play the Saurians' })).toHaveAttribute('aria-pressed', 'true');
  await expect(p.getByRole('button', { name: 'Rival: Normal' })).toHaveAttribute('aria-pressed', 'true');
  await expect(p.getByRole('button', { name: 'Country: Greywater Vale' })).toHaveAttribute('aria-pressed', 'true');
});

test('the Realm: a Saurian rival has its own town and heroes, and a link can name both peoples', async ({ page: p }, info) => {
  await realm(p, 'realm=2&seed=7&people=knight&rival=dino');
  expect(await ask(p, '(m) => m.g.sides.map((s) => s.people)')).toEqual(['knight', 'dino']);
  expect(await ask(p, '(m) => m.g.sites.filter((s) => s.kind === 1).map((s) => s.name)')).toEqual(['Aldermere', 'Redfen Hollow']);
  expect(await ask(p, '(m) => m.name(m.g.heroes[1])')).toBe('Krazzt');
  // The rival's town is drawn as its people build, and its card says whose it is and who stands in it.
  await ask(p, '(m) => { m.g.sides[0].seen.fill(1); m.g.sides[0].vis.fill(1); m.seen.fill(1); m.vis.fill(1); m.fogRev++; m.centreOn(50, 19); }');
  await p.waitForTimeout(300);
  await tapTile(p, 52, 19);
  await expect(p.locator('.r-site')).toContainText('Redfen Hollow');
  await p.screenshot({ path: info.outputPath('saurian-rival-town.png') });
  await noSmallButtons(p);
  // A day plays with a Saurian rival giving its orders, and nothing goes wrong.
  await ask(p, '(m) => { m.give({ t: "halt", p: 0, hero: 0 }); }');
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await dusk(p);
  await p.getByRole('button', { name: 'Next morning' }).tap();
  expect(await ask(p, '(m) => m.g.day')).toBe(2);
  // It built as its people build: a Hornback Pen on the first morning.
  expect(await ask(p, '(m) => m.g.towns[1].built[3]')).toBe(1);
});

test('the Realm: the Dwarves have a hold, guns and engines, and heroes of their own', async ({ page: p }, info) => {
  await p.goto('./?nosw');
  await p.getByRole('button', { name: 'A new realm' }).tap();
  await p.getByRole('button', { name: 'Play the Dwarves' }).tap();
  await expect(p.getByRole('button', { name: 'Play the Dwarves' })).toHaveAttribute('aria-pressed', 'true');
  await expect(p.locator('.menu')).toContainText('Guns and engines');
  await noSmallButtons(p);
  await begin(p, { rival: 'Normal', open: false });
  // Yours are the Dwarves, and the rival is one of the other two peoples.
  const peoples = await ask<string[]>(p, '(m) => m.g.sides.map((s) => s.people)');
  expect(peoples[0]).toBe('green');
  expect(['knight', 'dino']).toContain(peoples[1]);
  expect(await ask(p, '(m) => m.name(m.g.heroes[0])')).toBe('Dorrin Hammerfell');
  await p.waitForTimeout(400);
  await p.screenshot({ path: info.outputPath('dwarf-morning.png') });
  await p.getByRole('button', { name: 'Open Anvilgate' }).tap();
  const town = p.getByRole('dialog', { name: 'Anvilgate' });
  await side(town, 'Build');
  await expect(town).toContainText('Axe Hall');
  await expect(town).toContainText('Mead Hall');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('dwarf-town.png') });
  await side(town, 'Recruit');
  await town.getByRole('button', { name: 'Recruit one Axeman' }).tap();
  expect(await ask(p, '(m) => m.g.heroes[0].army.find((s) => s.kind === 52).n')).toBe(11);
  expect(await ask(p, '(m) => m.g.sides[0].gold')).toBe(1500 - 55);
  await build(town, /^Gunsmith: build for 700 gold/);
  expect(await ask(p, '(m) => m.g.towns[0].built[2]')).toBe(1);
  await side(town, 'Recruit');
  await expect(town).toContainText('Handgunners');
  await town.getByRole('button', { name: 'Back to the map' }).tap();
  await about(p, 'Dorrin Hammerfell');
  const sheet = p.getByRole('dialog', { name: 'Dorrin Hammerfell' });
  await expect(sheet).toContainText('Thane');
  await expect(sheet).toContainText('hit an eighth harder');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('dwarf-hero.png') });
  await sheet.getByRole('button', { name: 'Back to the map' }).tap();
  // A battle with every soldier and engine in it, and what the field was left with is what the realm is told.
  await ask(p, `(m) => {
    const h = m.g.heroes[0], den = m.g.sites.find((s) => s.name === 'the Great Bridge');
    m.g.sides[0].seen.fill(1); m.seen.fill(1); m.fogRev++;
    h.army = [[52, 14], [2, 10], [3, 6], [5, 3], [6, 2], [9, 1]].map(([kind, n]) => ({ kind, n }));
    h.x = den.x - 1; h.y = den.y;
    m.centreOn(h.x, h.y);
    m.give({ t: 'go', p: 0, hero: 0, x: den.x, y: den.y });
  }`);
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  const battle = field(p);
  await yourTurn(p);
  await expect(battle.locator('.b-seat').first()).toContainText('Dorrin Hammerfell');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('dwarf-battle.png') });
  await captains(p);
  await expect(p.getByRole('dialog', { name: 'A battle' })).toContainText('Victory');
  expect(await sameField(p)).toBe(true);
  await noSmallButtons(p);
});

test('the Realm: a Dwarven rival has its own hold and heroes, against the Saurians', async ({ page: p }, info) => {
  await realm(p, 'realm=2&seed=7&people=dino&rival=green');
  expect(await ask(p, '(m) => m.g.sides.map((s) => s.people)')).toEqual(['dino', 'green']);
  expect(await ask(p, '(m) => m.g.sites.filter((s) => s.kind === 1).map((s) => s.name)')).toEqual(['Sunstone Hollow', 'Coldforge']);
  expect(await ask(p, '(m) => m.name(m.g.heroes[1])')).toBe('Garrun Blackbrow');
  await ask(p, '(m) => { m.g.sides[0].seen.fill(1); m.g.sides[0].vis.fill(1); m.seen.fill(1); m.vis.fill(1); m.fogRev++; m.centreOn(50, 19); }');
  await p.waitForTimeout(300);
  await tapTile(p, 52, 19);
  await expect(p.locator('.r-site')).toContainText('Coldforge');
  await expect(p.locator('.r-site')).toContainText('A town of the Dwarves');
  await p.screenshot({ path: info.outputPath('dwarf-rival-town.png') });
  await noSmallButtons(p);
  await ask(p, '(m) => { m.give({ t: "halt", p: 0, hero: 0 }); }');
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await dusk(p);
  await p.getByRole('button', { name: 'Next morning' }).tap();
  expect(await ask(p, '(m) => m.g.day')).toBe(2);
  // It built as its people build: a Gunsmith on the first morning.
  expect(await ask(p, '(m) => m.g.towns[1].built[2]')).toBe(1);
});


test('a country made from a seed: chosen on the menu, new every time, found by the small map, and kept whole', async ({ page: p }, info) => {
  test.setTimeout(90_000);
  await p.goto('./?nosw');
  await p.getByRole('button', { name: 'A new realm' }).tap();
  // A large country is what a new player is offered; a huge one and Greywater Vale are beside it.
  await expect(p.getByRole('button', { name: 'Country: A large country' })).toHaveAttribute('aria-pressed', 'true');
  await p.getByRole('button', { name: 'Country: A huge country' }).tap();
  await expect(p.locator('.menu')).toContainText('Twenty-one regions');
  await p.getByRole('button', { name: 'Country: A large country' }).tap();
  await expect(p.locator('.menu')).toContainText('Thirteen regions');
  await noSmallButtons(p);
  await begin(p, { rival: 'Normal', country: 'A large country', open: false });
  await expect(p.getByRole('button', { name: 'Begin the day' })).toBeVisible();
  const land = await ask<{ id: string; w: number; h: number; regions: number; places: number; home: string; town: number[] }>(p, `(m) => {
    const t = m.g.sites.find((s) => s.kind === 1 && s.owner === 0);
    return { id: m.g.map.id, w: m.g.map.w, h: m.g.map.h, regions: m.g.map.regions.length, places: m.g.sites.length, home: m.g.map.regions[m.g.map.region[t.y * m.g.map.w + t.x]].name, town: [t.x, t.y] };
  }`);
  expect([land.w, land.h, land.regions]).toEqual([97, 97, 13]);
  expect(land.places).toBeGreaterThan(80);
  expect(land.id).toMatch(/^gen\d+-L-\d+$/);
  await noSmallButtons(p);
  // Its own home is all a ruler has seen of it; the small map says so, and shows where the screen is looking.
  await p.getByRole('button', { name: 'The map' }).tap();
  const small = p.locator('.r-small');
  await expect(small).toContainText('1 of 13 regions found');
  await expect(small).toContainText('your home country');
  await noSmallButtons(p);
  await info.attach('small-map', { body: await p.screenshot(), contentType: 'image/png' });
  // A tap on it takes the screen there, and puts the card away: the middle of the country, which nobody has seen.
  const box = (await small.locator('canvas').boundingBox())!;
  await small.locator('canvas').tap({ position: { x: box.width / 2, y: box.height / 2 } });
  await expect(small).toHaveCount(0);
  const cam = await ask<{ x: number; y: number }>(p, '(m) => ({ x: m.cam.x, y: m.cam.y })');
  expect(Math.abs(cam.x - 48.5)).toBeLessThan(2);
  expect(Math.abs(cam.y - 48.5)).toBeLessThan(2);
  // Back home, and a day goes by: the hero walks to the mine nobody holds, and the rival moves too.
  await ask(p, `(m) => m.centreOn(${land.town[0]}, ${land.town[1]})`);
  const mine = await ask<{ x: number; y: number; name: string }>(p, `(m) => {
    const t = m.g.sites.find((s) => s.kind === 1 && s.owner === 0);
    return m.g.sites.filter((s) => s.kind === 2 && s.guards.length === 0).sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0];
  }`);
  // (A country is new every time: the mine may lie any way from the town, so the screen is put over it first.)
  await ask(p, `(m) => m.centreOn(${mine.x}, ${mine.y})`);
  await tapTile(p, mine.x, mine.y);
  await expect(p.locator('.r-site')).toContainText(mine.name);
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await dusk(p);
  await p.getByRole('button', { name: 'Next morning' }).tap();
  const sum = '(m) => { let h = 7; for (const v of m.g.map.ground) h = (h * 31 + v) >>> 0; for (const s of m.g.sites) h = (h * 31 + s.x * 200 + s.y + s.owner + 2) >>> 0; return [m.g.day, m.g.map.id, m.g.map.name, h, m.g.sides[0].gold, m.g.heroes[0].x, m.g.heroes[0].y]; }';
  const was = await ask<(number | string)[]>(p, sum);
  expect(was[0]).toBe(2);
  // The hero is at the mine, with your flag on it, or on its way there if woods lay between.
  const got = await ask<{ owner: number; x: number; y: number }>(p, `(m) => ({ owner: m.g.sites.find((s) => s.x === ${mine.x} && s.y === ${mine.y}).owner, x: m.g.heroes[0].x, y: m.g.heroes[0].y })`);
  expect(got.owner === 0 || Math.hypot(got.x - mine.x, got.y - mine.y) < Math.hypot(land.town[0]! - mine.x, land.town[1]! - mine.y)).toBe(true);
  // Picked up again it is the same country, to the tile, though it was never drawn again from its seed.
  await p.reload();
  await p.getByRole('button', { name: new RegExp(`^Go on with your realm: the Castle against the (Saurians|Dwarves) · week 1, day 2 · Normal · ${was[2]}`) }).tap();
  await p.waitForFunction(() => !!(window as Any).__realm);
  expect(await ask(p, sum)).toEqual(was);
  expect(await ask(p, '(m) => m.g.map.regions.length')).toBe(13);
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await dusk(p);
  await expect(p.locator('.r-dusk')).toBeVisible();
});

test('a country is held by wilder things the deeper it goes: a card names them, and a fight with them is yours to fight', async ({ page: p }, info) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await realm(p, 'realm=1&seed=7&country=L');
  // (The test knows this country only as the rules do: it asks where the wild things are, with the fog lifted.)
  const at = await ask<Record<string, { x: number; y: number; name: string; kinds: number[] }>>(p, `(m) => {
    const g = m.g;
    g.sides[0].seen.fill(1);
    m.seen.fill(1);
    m.vis.fill(1);
    m.fogRev++;
    m.bump();
    const held = (k) => { const s = g.sites.find((q) => !q.gone && q.guards.some((v) => v.kind === k)); return s && { x: s.x, y: s.y, name: s.name, kinds: s.guards.map((v) => v.kind) }; };
    const ring = (s) => g.map.regions[g.map.region[s.y * g.map.w + s.x]].ring;
    const home = g.sites.find((s) => !s.gone && ring(s) === 0 && s.guards.some((v) => v.kind === 84));
    return { tomb: held(92), hoard: held(91), trolls: held(85), spiders: home && { x: home.x, y: home.y, name: home.name, kinds: home.guards.map((v) => v.kind) } };
  }`);
  // The Tomb of Kings, on the middle tile: a Lich, its dead, and Giants to hold the door.
  expect([at.tomb!.x, at.tomb!.y, at.tomb!.name]).toEqual([48, 48, 'the Tomb of Kings']);
  await ask(p, `(m) => m.centreOn(${at.tomb!.x}, ${at.tomb!.y})`);
  await p.waitForFunction(() => !(window as Any).__realmView.sheet.wanting);
  await tapTile(p, at.tomb!.x, at.tomb!.y);
  const card = p.locator('.r-site');
  await expect(card).toContainText('Tomb of Kings');
  for (const who of ['Liches', 'Skeletons', 'Wraiths', 'Giants']) await expect(card).toContainText(who);
  await p.screenshot({ path: info.outputPath('wild-tomb.png') });
  // An old Dragon sleeps on a hoard at the heart, and the card says there is one.
  await ask(p, `(m) => m.centreOn(${at.hoard!.x}, ${at.hoard!.y})`);
  await tapTile(p, at.hoard!.x, at.hoard!.y);
  await expect(card).toContainText(/one Old Dragon|a few Old Dragons/);
  await expect(card).toContainText('Wyverns');
  // Trolls keep something in the marches or the deeps, never at home; and home has Giant Spiders somewhere.
  expect(at.trolls).toBeTruthy();
  expect(at.spiders, 'Giant Spiders at home').toBeTruthy();
  // A fight with them: the hero is stood beside the Spiders with a host, and sent in.
  const sent = await ask<string>(p, `(m) => {
    const g = m.g, h = g.heroes[0], w = g.map.w, x = ${at.spiders!.x}, y = ${at.spiders!.y};
    h.army = [{ kind: 61, n: 24 }, { kind: 62, n: 16 }];
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) {
      const gr = g.map.ground[(y + dy) * w + x + dx];
      if (gr !== 4 && gr !== 5 && !g.sites.some((s) => s.x === x + dx && s.y === y + dy)) { h.x = x + dx; h.y = y + dy; break; }
    }
    m.bump();
    m.centreOn(x, y);
    return m.give({ t: 'go', p: 0, hero: h.id, x, y });
  }`);
  expect(sent).toBe('');
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await p.waitForFunction(() => (window as Any).__realm.field.value || (window as Any).__realm.phase.value !== 'day');
  await yourTurn(p);
  await expect(field(p).locator('.b-seat.right')).toContainText('Wild things');
  await p.screenshot({ path: info.outputPath('wild-battle.png') });
  await captains(p);
  await expect(p.getByRole('dialog', { name: 'A battle' })).toContainText('Victory');
  await dusk(p);
  // The Spiders are gone from the place, and nothing went wrong on the way.
  expect(await ask(p, `(m) => m.g.sites.find((s) => s.x === ${at.spiders!.x} && s.y === ${at.spiders!.y}).guards.length`)).toBe(0);
  expect(errors).toEqual([]);
});

test('a band at the crossroads: its card says which mine it has marked, the mine says so too, and a hero breaks it', async ({ page: p }, info) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await realm(p, 'realm=1&seed=7&country=L');
  // (A band is set at a crossroads as the rules would have it by the third week, with a mine of yours in its country.)
  const at = await ask<Record<string, { x: number; y: number; name: string }>>(p, `(m) => {
    const g = m.g, w = g.map.w, reg = (s) => g.map.region[s.y * w + s.x];
    g.sides[0].seen.fill(1);
    m.seen.fill(1);
    m.vis.fill(1);
    m.fogRev++;
    const camp = g.sites.find((s) => s.kind === 11), lair = g.sites.find((s) => s.kind === 10 && reg(s) === reg(camp));
    const mine = g.sites.find((s) => (s.kind === 2 || s.kind === 3) && reg(s) === reg(camp));
    camp.gone = false;
    camp.guards = [{ kind: 82, n: 10 }, { kind: 80, n: 10 }];
    camp.at = g.day - 1;
    mine.owner = 0;
    mine.guards = [];
    m.bump();
    const pick = (s) => ({ x: s.x, y: s.y, name: s.name });
    return { camp: pick(camp), lair: pick(lair), mine: pick(mine) };
  }`);
  const card = p.locator('.r-site');
  const look = async (s: { x: number; y: number }) => {
    await ask(p, `(m) => m.centreOn(${s.x}, ${s.y})`);
    await p.waitForFunction(() => !(window as Any).__realmView.sheet.wanting);
    await tapTile(p, s.x, s.y);
  };
  await look(at.camp!);
  await expect(card).toContainText('crossroads');
  await expect(card).toContainText('A band out of its lair');
  await expect(card).toContainText('Brigands');
  await expect(card).toContainText(`It has marked ${at.mine!.name}, which is yours, and takes it in 2 days`);
  await p.screenshot({ path: info.outputPath('band.png') });
  await look(at.mine!);
  await expect(card).toContainText(`The band at ${at.camp!.name} has marked it, and takes it in 2 days`);
  await look(at.lair!);
  await expect(card).toContainText('A lair');
  await expect(card).toContainText('a band comes out of it');
  // A hero beside the crossroads, with a host, sent at the band.
  const sent = await ask<string>(p, `(m) => {
    const g = m.g, h = g.heroes[0], w = g.map.w, x = ${at.camp!.x}, y = ${at.camp!.y};
    h.army = [{ kind: 61, n: 40 }, { kind: 62, n: 30 }];
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) {
      const gr = g.map.ground[(y + dy) * w + x + dx];
      if (gr !== 4 && gr !== 5 && !g.sites.some((s) => !s.gone && s.x === x + dx && s.y === y + dy)) { h.x = x + dx; h.y = y + dy; break; }
    }
    m.bump();
    m.centreOn(x, y);
    return m.give({ t: 'go', p: 0, hero: h.id, x, y });
  }`);
  expect(sent).toBe('');
  const gold = await ask<number>(p, '(m) => m.g.sides[0].gold');
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await p.waitForFunction(() => (window as Any).__realm.field.value || (window as Any).__realm.phase.value !== 'day');
  await yourTurn(p);
  await captains(p);
  await expect(p.getByRole('dialog', { name: 'A battle' })).toContainText('Victory');
  await dusk(p);
  // The band is broken, it paid, and the crossroads is a crossroads again; the mine still flies your flag.
  const after = await ask<{ gone: boolean; gold: number; owner: number }>(p, `(m) => ({ gone: m.g.sites.find((s) => s.x === ${at.camp!.x} && s.y === ${at.camp!.y}).gone, gold: m.g.sides[0].gold, owner: m.g.sites.find((s) => s.x === ${at.mine!.x} && s.y === ${at.mine!.y}).owner })`);
  expect(after.gone).toBe(true);
  expect(after.owner).toBe(0);
  expect(after.gold).toBeGreaterThan(gold);
  expect(errors).toEqual([]);
});

test('a town that is nobody\'s: its card says whose it was and who holds it; taken, it is yours to build, and its sheet leads to your other town', async ({ page: p }, info) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await realm(p, 'realm=1&seed=7&country=L');
  const at = await ask<{ x: number; y: number; name: string; home: string }>(p, `(m) => {
    const g = m.g;
    g.sides[0].seen.fill(1);
    g.sides[0].vis.fill(1);
    m.seen.fill(1);
    m.vis.fill(1);
    m.fogRev++;
    m.bump();
    const s = g.sites.find((q) => q.kind === 1 && q.owner < 0);
    return { x: s.x, y: s.y, name: s.name, home: g.sites.find((q) => q.kind === 1 && q.owner === 0).name };
  }`);
  await ask(p, `(m) => m.centreOn(${at.x}, ${at.y})`);
  await p.waitForFunction(() => !(window as Any).__realmView.sheet.wanting);
  await tapTile(p, at.x, at.y);
  const card = p.locator('.r-site');
  await expect(card).toContainText(at.name);
  await expect(card).toContainText("A town of the Saurians, and nobody's");
  await expect(card).toContainText('it raises Raptors, Spitters and Hornbacks');
  await p.screenshot({ path: info.outputPath('hold.png') });
  // A host beside it, sent in.
  const sent = await ask<string>(p, `(m) => {
    const g = m.g, h = g.heroes[0], w = g.map.w, x = ${at.x}, y = ${at.y};
    h.army = [{ kind: 61, n: 200 }, { kind: 62, n: 120 }];
    for (const [dx, dy] of [[-3, 0], [3, 0], [0, 3], [0, -3]]) {
      const gr = g.map.ground[(y + dy) * w + x + dx];
      if (gr !== 4 && gr !== 5 && !g.sites.some((s) => !s.gone && s.x === x + dx && s.y === y + dy)) { h.x = x + dx; h.y = y + dy; break; }
    }
    m.bump();
    m.centreOn(x, y);
    return m.give({ t: 'go', p: 0, hero: h.id, x, y });
  }`);
  expect(sent).toBe('');
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await p.waitForFunction(() => (window as Any).__realm.field.value || (window as Any).__realm.phase.value !== 'day');
  await yourTurn(p);
  await captains(p);
  await expect(p.getByRole('dialog', { name: 'A battle' })).toContainText('Victory');
  await dusk(p);
  expect(await ask(p, `(m) => m.g.sites.find((s) => s.x === ${at.x} && s.y === ${at.y}).owner`)).toBe(0);
  // Its sheet, in the morning: a Saurian town in a Castle ruler's hands, and a way to the other town in its heading.
  await p.getByRole('button', { name: 'Next morning' }).tap();
  await ask(p, `(m) => { m.town.value = m.g.sites.find((s) => s.x === ${at.x} && s.y === ${at.y}).id; }`);
  const sheet = p.getByRole('dialog', { name: at.name });
  await expect(sheet).toContainText('Raptor Run');
  await side(sheet, 'Recruit');
  await expect(sheet).toContainText('Hornbacks');
  await p.screenshot({ path: info.outputPath('hold-sheet.png') });
  await noSmallButtons(p);
  await sheet.getByRole('button', { name: `Open ${at.home}` }).tap();
  await expect(p.getByRole('dialog', { name: at.home })).toContainText('Barracks');
  await p.getByRole('dialog', { name: at.home }).getByRole('button', { name: `Open ${at.name}` }).tap();
  await expect(p.getByRole('dialog', { name: at.name })).toContainText('Raptor Run');
  expect(errors).toEqual([]);
});

test('a dwelling in the marches: its card says who serves there and for what, and a hero standing on it hires them from its sheet', async ({ page: p }, info) => {
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await realm(p, 'realm=1&seed=7&country=L');
  const at = await ask<{ x: number; y: number; name: string; who: string; n: number; gold: number }>(p, `(m) => {
    const g = m.g;
    g.sides[0].seen.fill(1);
    g.sides[0].vis.fill(1);
    m.seen.fill(1);
    m.vis.fill(1);
    m.fogRev++;
    m.bump();
    const s = g.sites.find((q) => q.kind === 12);
    return { x: s.x, y: s.y, name: s.name, who: ['Boar Riders', 'Bolt Throwers', 'Gyrocopters', 'Wolves', 'Ogres', 'Harpies'][s.tier], n: s.pool, gold: [75, 190, 380, 55, 450, 140][s.tier] };
  }`);
  await ask(p, `(m) => m.centreOn(${at.x}, ${at.y})`);
  await p.waitForFunction(() => !(window as Any).__realmView.sheet.wanting);
  await tapTile(p, at.x, at.y);
  const card = p.locator('.r-site');
  await expect(card).toContainText(at.name);
  await expect(card).toContainText(`${at.who} serve here for gold: ${at.n} wait, ${at.gold} gold each`);
  await expect(card).toContainText('Wild things hold it now');
  await p.screenshot({ path: info.outputPath('dwelling.png') });
  // The wild things gone and a hero standing there, with gold for two: its sheet has them for hire.
  await ask(p, `(m) => {
    const g = m.g, s = g.sites.find((q) => q.x === ${at.x} && q.y === ${at.y}), h = g.heroes[0];
    s.guards = [];
    h.x = s.x;
    h.y = s.y;
    g.sides[0].gold = ${at.gold} * 2 + 10;
    m.bump();
    m.sheet.value = h.id;
  }`);
  const sheet = p.locator('.r-hire');
  await expect(sheet).toContainText(`For hire here, at ${at.name}`);
  await expect(sheet).toContainText(`${at.who}. ${at.n} wait, ${at.gold} gold each`);
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('dwelling-hire.png') });
  await p.getByRole('button', { name: `Hire one of the ${at.who}` }).tap();
  await expect(sheet).toContainText(`${at.n - 1} wait`);
  await p.getByRole('button', { name: `Hire all the ${at.who} you can pay for` }).tap();
  const after = await ask<{ gold: number; pool: number; led: number }>(p, `(m) => { const g = m.g, s = g.sites.find((q) => q.x === ${at.x} && q.y === ${at.y}); return { gold: g.sides[0].gold, pool: s.pool, led: g.heroes[0].army.reduce((n, st) => n + st.n, 0) }; }`);
  expect(after).toEqual({ gold: 10, pool: at.n - 2, led: 15 });
  // With nothing left to pay with, the buttons are spent.
  await expect(p.getByRole('button', { name: `Hire one of the ${at.who}` })).toBeDisabled();
  expect(errors).toEqual([]);
});

test('a huge country: the ground is painted a piece at a time as it comes into view, wherever the screen goes', async ({ page: p }, info) => {
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await realm(p, 'realm=look&seed=7&country=H');
  expect(await ask(p, '(m) => [m.g.map.w, m.g.map.regions.length]')).toEqual([129, 21]);
  const sheet = () => p.evaluate(() => {
    const v = (window as Any).__realmView.sheet;
    return { wanting: v.wanting as boolean, kept: v.kept as number };
  });
  // What is in view is painted soon after the first frame (away from the page, by a worker), and no more than that
  // and a ring about it is ever kept.
  await p.waitForFunction(() => { const v = (window as Any).__realmView.sheet; return v.kept > 0 && v.wanting === false; }, undefined, { timeout: 8000 });
  // From corner to corner and back, as far out as the screen goes: every piece comes when it is looked at,
  // within a few frames, and the pieces longest out of sight are let go.
  let most = 0;
  for (const [x, y] of [[10, 10], [120, 120], [64, 64], [120, 8], [8, 120], [64, 30], [30, 64]]) {
    await ask(p, `(m) => { m.cam.zoom = 18; m.centreOn(${x}, ${y}); }`);
    await p.waitForTimeout(80);
    await p.waitForFunction(() => (window as Any).__realmView.sheet.wanting === false, undefined, { timeout: 12000 });
    most = Math.max(most, (await sheet()).kept);
  }
  // (A huge country is 289 pieces. A phone at its furthest out sees about thirty of them.)
  expect(most).toBeGreaterThan(12);
  expect(most).toBeLessThan(110);
  await info.attach('huge', { body: await p.screenshot(), contentType: 'image/png' });
  expect(errors).toEqual([]);
  await noSmallButtons(p);
});

test('a battle by turns, fought with a finger: a tap says what would happen, a second does it, and a word is said the first time of all', async ({ page: p }, info) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => { if (!sessionStorage.getItem('begun')) { sessionStorage.setItem('begun', '1'); localStorage.removeItem('foothold.battle.known'); } });
  await p.goto('./?nosw&battle=open&people=knight&seed=2');
  const battle = field(p), primer = p.getByRole('dialog', { name: 'How a battle is fought' });
  await expect(primer).toContainText('You command the field');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('battle-primer.png') });
  await primer.getByRole('button', { name: 'To the field' }).tap();
  await yourTurn(p);
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('battle-turn.png') });
  const now = () => p.evaluate(() => { const f = (window as Any).__fight; return { id: f.b.now as number, cmds: f.cmds.length as number, over: f.b.over as number }; });
  // To wait is to have the turn later in the round: the same stack comes up again before the round is out.
  const first = await now();
  await battle.getByRole('button', { name: 'Wait until later in the round' }).tap();
  await p.waitForFunction((n) => (window as Any).__fight.cmds.length > n, first.cmds);
  await yourTurn(p);
  // A stack in the row along the top is looked at with a tap: what it is made of and what it does.
  await battle.locator('.b-chip.s1').first().tap();
  await expect(battle.locator('.b-info')).toContainText('health');
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('battle-look.png') });
  await battle.getByRole('button', { name: 'Put this away' }).tap();
  // Eight turns by hand: at an enemy if one can be reached, or toward them; and the last of them on guard.
  let struck = 0, went = 0;
  for (let i = 0; i < 8; i++) {
    await yourTurn(p);
    const was = await now();
    const at = await p.evaluate(() => {
      const f = (window as Any).__fight, s = f.band, t = [...f.targets(s).keys()] as number[];
      if (t.length > 0) return { h: t[0]!, strike: true };
      const foes = f.b.bands.filter((q: Any) => q.side !== s.side && q.n > 0), v = f.view.over.reach as number[];
      const far = (a: number, b: number) => { const [x, y] = f.view.at(a), [u, w] = f.view.at(b); return Math.hypot(x - u, y - w); };
      const best = [...v].sort((a, b) => Math.min(...foes.map((q: Any) => far(a, q.at))) - Math.min(...foes.map((q: Any) => far(b, q.at))))[0];
      return { h: best ?? -1, strike: false };
    });
    if (at.h < 0 || i === 7) await battle.getByRole('button', { name: 'Stand on guard until its next turn' }).tap();
    else {
      await tapHex(p, at.h);
      await expect(battle.locator('.b-line.pick')).toContainText(at.strike ? /fall|hurt|stand|down/ : 'Go there');
      expect((await now()).cmds).toBe(was.cmds);
      await expect(battle.getByRole('button', { name: at.strike ? /^(Strike|Shoot)$/ : 'Go', exact: !at.strike })).toBeVisible();
      if (at.strike && struck++ === 0) { await noSmallButtons(p); await p.screenshot({ path: info.outputPath('battle-aim.png') }); }
      if (!at.strike) went++;
      // By the button once, by a second tap on the same hex after that.
      if (i % 2) await tapHex(p, at.h); else await battle.locator('.b-do').tap();
    }
    await p.waitForFunction((n) => (window as Any).__fight.cmds.length > n || (window as Any).__fight.done, was.cmds);
    if ((await now()).over >= 0) break;
  }
  expect(struck + went).toBeGreaterThan(4);
  expect(struck).toBeGreaterThan(0);
  await yourTurn(p);
  await captains(p);
  await expect(p.getByRole('dialog', { name: 'A battle' })).toContainText(/The field is (yours|theirs)/);
  await noSmallButtons(p);
  // The page that says how is shown once.
  await p.reload();
  await yourTurn(p);
  await expect(primer).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a practice battle from the menu: a town is stormed through its gate, and held from inside', async ({ page: p }, info) => {
  await p.goto('./?nosw');
  await p.getByRole('button', { name: 'A practice battle' }).tap();
  const sheet = p.getByRole('dialog', { name: 'A practice battle' });
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('practice.png') });
  await sheet.getByRole('button', { name: 'Fight for the Dwarves' }).tap();
  await sheet.getByRole('button', { name: 'Storm a town' }).tap();
  await yourTurn(p);
  const walls = await p.evaluate(() => { const b = (window as Any).__fight.b; return { walls: b.walls, holds: b.holds, up: b.wall.filter((n: number) => n > 0).length, gate: b.ground.findIndex((g: number, h: number) => g === 6 && b.wall[h] > 0), at: b.wall.findIndex((n: number) => n > 0) }; });
  expect([walls.walls, walls.holds]).toEqual([2, 1]);
  expect(walls.up).toBeGreaterThan(3);
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('battle-storm.png') });
  await captains(p);
  const end = p.getByRole('dialog', { name: 'A battle' });
  await expect(end).toContainText('rounds');
  await end.getByRole('button', { name: 'Another' }).tap();
  await sheet.getByRole('button', { name: 'Hold a town' }).tap();
  await yourTurn(p);
  expect(await p.evaluate(() => { const b = (window as Any).__fight.b; return [b.walls, b.holds]; })).toEqual([2, 0]);
  await noSmallButtons(p);
  await p.screenshot({ path: info.outputPath('battle-hold.png') });
  // It can be left at any time: nothing hangs on it.
  await field(p).getByRole('button', { name: 'Orders for the whole battle' }).tap();
  await noSmallButtons(p);
  await p.getByRole('button', { name: 'Leave the practice field' }).tap();
  await expect(p.getByRole('button', { name: 'A new realm' })).toBeVisible();
});

test('a battle put down in the middle is taken up where it was, and an army can fall back from one', async ({ page: p }) => {
  await p.goto('./?nosw');
  await begin(p, { rival: 'Easy' });
  await ask(p, `(m) => {
    const b = m.g.sites.find((s) => s.name === 'Alder Barrow'), h = m.g.heroes[0];
    m.g.sides[0].seen.fill(1); m.seen.fill(1); m.fogRev++;
    h.army = [{ kind: 61, n: 12 }, { kind: 62, n: 9 }];
    m.sel.value = 0; m.bump(); m.give({ t: 'go', p: 0, hero: 0, x: b.x, y: b.y });
  }`);
  await p.getByRole('button', { name: 'Begin the day' }).tap();
  await ask(p, '(m) => { m.speed.value = 30; }');
  for (let i = 0; i < 3; i++) {
    await yourTurn(p);
    await field(p).getByRole('button', { name: 'Stand on guard until its next turn' }).tap();
    await p.waitForFunction((n) => (window as Any).__fight.cmds.length > n, i);
  }
  await yourTurn(p);
  const look = () => p.evaluate(() => { const f = (window as Any).__fight; return { cmds: f.cmds.length, round: f.b.round, now: f.b.now, bands: f.b.bands.map((s: Any) => [s.kind, s.n, s.hp, s.at]) }; });
  const was = await look();
  expect(was.cmds).toBeGreaterThan(2);
  await p.reload();
  await p.getByRole('button', { name: /^Go on with your realm: / }).tap();
  await yourTurn(p);
  expect(await look()).toEqual(was);
  // Falling back is asked for twice: the battle is lost, and whoever got away is home with its hero.
  await field(p).getByRole('button', { name: 'Orders for the whole battle' }).tap();
  await p.getByRole('button', { name: 'Fall back', exact: true }).tap();
  await noSmallButtons(p);
  await p.getByRole('button', { name: /^Yes, fall back/ }).tap();
  await expect(p.getByRole('dialog', { name: 'A battle' })).toContainText('Your army fell back');
  await p.getByRole('button', { name: 'Go on' }).tap();
  await dusk(p);
  expect(await ask(p, '(m) => m.g.sites.find((s) => s.name === "Alder Barrow").gone ?? false')).toBe(false);
});
