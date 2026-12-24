// Lays finished pictures out on a sheet, straight from the painters, to look at them:
//   npx vite --port 5199 &  CHROME=/usr/bin/google-chrome node lab/gallery.mjs out.png folk 170
// Sets: better (each creature beside its better form), folk, folk2, folk3 (creatures and heroes), faces, town, castle, saurian, dwarf (a town's places), academy (the three of it), place, land, icons. The last number is pixels to a tile.
import { chromium } from '@playwright/test';
const [out = 'gallery.png', set = 'folk', uu = '110'] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 760 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('page error:', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 300)); });
await page.goto(`http://localhost:${process.env.PORT ?? 5199}/`);
const ms = await page.evaluate(async ([set, u, process_reach]) => {
  const art = await import('/src/app/realm/art.ts'), toys = await import('/src/app/toys.ts'), types = await import('/src/kinds.ts');
  const K = types.K, B = art.BANNERS, box = new toys.ToyBox();
  document.body.innerHTML = '<canvas id="c" width="1400" height="760" style="position:fixed;inset:0;z-index:99"></canvas>';
  const x = document.getElementById('c').getContext('2d');
  x.fillStyle = '#7f9f58'; x.fillRect(0, 0, 1400, 760);
  const list = [];
  const c = (k, o = 0, pose = 0) => list.push([art.creatureHalf(k), (p) => art.paintCreature(p, k, B[o] ?? art.NOBODY, pose), 'top']);
  if (set === 'icons') { const ic = await import('/src/app/realm/icons.ts'); const keys = 'gold timber iron crystal sun moon keep map swords shield boot undo back portal wall tankard anvil book scales crate chalice dummy banner mint lance bow lock check chest star skull horn scroll lore cog eye drop gear flag lostflag'.split(' '); x.fillStyle = '#2a1a12'; x.fillRect(0, 0, 1400, 760); const t = performance.now(); let n = 0; for (const k of keys) { const im = new Image(); im.src = ic.icon(k); await im.decode(); x.drawImage(im, 10 + (n % 13) * 105, 10 + Math.floor(n / 13) * 150, 90, 90); x.drawImage(im, 10 + (n % 13) * 105, 104 + Math.floor(n / 13) * 150, 24, 24); n++; } return [keys.length, Math.round(performance.now() - t)]; }
  if (set === 'folk') { for (const k of [K.Swordsman, K.Archer, K.Pikeman, K.Knight, K.Champion, K.Catapult, K.Dragon, K.Goblin, K.Wolf, K.Brigand, K.Ogre, K.Spider, K.Troll]) c(k); for (const i of [0, 1, 2]) list.push([1.6, (p) => art.paintHero(p, i, B[1], 1), 'top']); }
  if (set === 'folk2') { for (const k of [K.Raptor, K.Spitter, K.Horn, K.Ptero, K.Bronto, K.Rex, K.Bayonet, K.Trooper, K.Lancer, K.Tank, K.Mortar, K.Jugger, K.Runner, K.Flak, K.Gunship]) c(k); }
  if (set === 'folk3') { for (const k of [K.Harpy, K.Wraith, K.HillGiant, K.Wyvern, K.Golem, K.Wyrm, K.Lich, K.Skeleton]) c(k); for (const i of [3, 4, 5, 6, 7, 8]) list.push([1.6, (p) => art.paintHero(p, i, B[0], 1), 'top']); }
  if (set === 'faces') { let n = 0; const t = performance.now(); for (let i = 0; i < 9; i++) for (const o of [0, 1]) { const c = document.createElement('canvas'); c.width = c.height = 256; art.paintPortrait(c.getContext('2d'), 256, i, o); x.drawImage(c, 6 + (n % 6) * 232, 4 + Math.floor(n / 6) * 252, 228, 228); n++; } return [18, Math.round(performance.now() - t)]; }
  if (set === 'town') { const T = (o, w, l, st) => list.push([3.2, (p) => { art.paintTown(p, B[o], w, l, st); }, 'cut', l]); T(0, 0, 0, 0); T(1, 1, 0, 1); T(0, 3, 0, 3); T(0, 0, 1, 1); T(1, 3, 1, 3); T(0, 1, 2, 1); T(1, 3, 2, 3); }
  if (set === 'better') { for (const k of [61, 161, 62, 162, 63, 163, 64, 164, 65, 165, 66, 166, 11, 111, 12, 112, 13, 113, 14, 114, 15, 115, 16, 116, 52, 152, 2, 102, 3, 103, 5, 105, 6, 106, 9, 109]) c(k); }
  if (['castle', 'saurian', 'dwarf'].includes(set)) { const ts = await import('/src/app/realm/townscape.ts'), L = ['castle', 'saurian', 'dwarf'].indexOf(set), top = { 0: 4, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 9: 3, 10: 3 }; for (const b of [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]) for (const l of b === 0 ? [1, 4] : [top[b] ?? 1]) list.push([ts.reachOf(b), (p) => ts.paintPlace(p, ts.noMarks(), L, b, l, B[0]), 'cut']); for (const l of [1, 2, 3]) list.push([2.5, (p) => ts.paintRampart(p, ts.noMarks(), L, l, 2.4, B[0]), 'cut']); }
  if (set === 'academy') { const ts = await import('/src/app/realm/townscape.ts'); for (const L of [0, 1, 2]) list.push([ts.reachOf(19), (p) => ts.paintPlace(p, ts.noMarks(), L, 19, 1, B[0]), 'cut']); }
  if (set === 'place') { list.push([1.4, (p) => art.paintMine(p, false, false), 'cut'], [1.4, (p) => art.paintMine(p, true, true), 'cut'], [1.4, (p) => art.paintMine(p, false, false, true), 'cut'], [1.4, (p) => art.paintSawmill(p, false), 'cut'], [0.9, (p) => art.paintChest(p, 2), 'cut'], [2, (p) => art.paintLookout(p), 'cut'], [1, (p) => art.paintDen(p), 'cut'], [1.5, (p) => art.paintLair(p, 2), 'cut'], [1.7, (p) => art.paintBarrow(p, 2, 0, false), 'cut'], [1.3, (p) => art.paintShrine(p), 'cut'], [1.5, (p) => art.paintDwelling(p), 'cut'], [1.3, (p) => art.paintWell(p), 'cut']); }
  if (set === 'land') { for (const v of [0, 1, 2, 3]) list.push([1.4, (p) => art.paintTree(p, v, false), 'top']); for (const v of [0, 1, 2, 3]) list.push([1.4, (p) => art.paintTree(p, v, true), 'top']); for (const v of [0, 1, 2]) for (const s of [false, true]) list.push([1.6, (p) => art.paintFir(p, v, s), 'top']); for (const l of [0, 1, 2]) for (const v of [0, 1, 2, 3]) list.push([2.6, (p) => art.paintPeak(p, v, l), 'bare']); for (const l of [0, 1, 2]) for (const v of [0, 1, 2]) list.push([0.7, (p) => art.paintRock(p, v, l), 'cut']); }
  const t0 = performance.now();
  let px = 10, py = 10, row = 0;
  const reach = [];
  for (const [half, paint, light, seat] of list) {
    let img = box.picture(Math.round(half * 2 * u), half, paint, art.INK, light, Math.max(1, u * 0.02));
    if (seat !== undefined) { const under = box.picture(Math.round(half * 2 * u), half, (p) => art.paintSeat(p, seat, 0), art.INK, 'bare', 1); const c2 = document.createElement('canvas'); c2.width = Math.max(img.width, under.width); c2.height = Math.max(img.height, under.height); const q = c2.getContext('2d'); q.drawImage(under, (c2.width - under.width) / 2, (c2.height - under.height) / 2); q.drawImage(img, (c2.width - img.width) / 2, (c2.height - img.height) / 2); img = c2; }
    const d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data; let l = 1e9, t = 1e9, r = 0, b = 0;
    for (let yy = 0; yy < img.height; yy++) for (let xx = 0; xx < img.width; xx++) if (d[(yy * img.width + xx) * 4 + 3] > 8) { l = Math.min(l, xx); r = Math.max(r, xx); t = Math.min(t, yy); b = Math.max(b, yy); }
    const w = r - l + 1, h = b - t + 1, mid = img.width / 2;
    reach.push([l - mid, r - mid, t - mid, b - mid].map((v) => Math.round((v / u) * 100) / 100));
    if (px + w > 1390) { px = 10; py += row; row = 0; }
    x.drawImage(img, l, t, w, h, px, py, w, h); px += w + 14; row = Math.max(row, h + 10);
  }
  return [list.length, Math.round(performance.now() - t0), ...(process_reach ? [JSON.stringify(reach)] : [])];
}, [set, Number(uu), !!process.env.REACH]);
console.log('pictures, ms:', ms.join(', '));
await page.screenshot({ path: out });
await browser.close();
