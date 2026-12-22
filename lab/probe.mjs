import { chromium } from 'playwright-core';
const args = ['--no-sandbox', ...(process.env.FLAGS ? [`--js-flags=${process.env.FLAGS}`] : [])];
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args });
const ctx = await b.newContext({ viewport: { width: 863, height: 360 }, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true });
const show = (ms) => ms.map((m) => `${m[0].toFixed(0)}+${m[1].toFixed(0)}`).join(' ');
for (const still of [false, true]) {
  const p = await ctx.newPage(); await p.goto('http://localhost:4173/?nosw&realm=look&seed=7&country=H');
  await p.waitForFunction(() => { const s = window.__realmView?.sheet; return s && s.kept > 0 && s.wanting === false; }, null, { timeout: 60000 });
  console.log('RESULT', process.env.TAG, b.version(), still ? 'STILL' : 'BUSY', 'first view:', show(await p.evaluate(() => window.__ms)));
  for (const [x, y] of [[10, 10], [120, 120]]) {
    await p.evaluate(async ([x, y, still]) => { const m = window.__realm; window.__ms = []; m.cam.zoom = 18; m.centreOn(x, y); if (still && !window.__raf) { window.__raf = requestAnimationFrame; let left = 6; window.requestAnimationFrame = (f) => left-- > 0 ? window.__raf.call(window, f) : 0; } }, [x, y, still]);
    await p.waitForTimeout(6000);
    const ms = await p.evaluate(() => window.__ms); console.log('RESULT', process.env.TAG, still ? 'STILL' : 'BUSY', `${x},${y}`, `${ms.length} pieces in 6 s:`, show(ms));
    if (still) break;
  }
  await p.close();
}
await b.close();
