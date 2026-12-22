// Paints the home-screen icons with the game's own painters: your castle on its hill at the end of a day.
// Run, with the dev server up:  npx vite --port 5199 &  CHROME=/path/to/chrome node scripts/app-icons.mjs
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public/icons');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
const page = await browser.newPage();
await page.goto('http://localhost:5199/');
/** `k` draws the castle in about the middle, for an icon that a phone cuts to its own shape. */
async function render(size, k, file) {
  const url = await page.evaluate(async ([size, k]) => {
    const art = await import('/src/app/realm/art.ts'), { ToyBox } = await import('/src/app/toys.ts'), { halo } = await import('/src/app/realm/marks.ts'), { paintPeak } = await import('/src/app/realm/scenery.ts');
    const S = 512, c = document.createElement('canvas'), x = c.getContext('2d'), box = new ToyBox();
    c.width = c.height = S;
    const g = x.createLinearGradient(0, 0, 0, S * 0.72);
    for (const [t, v] of [[0, '#1b2150'], [0.35, '#5a3f78'], [0.65, '#c9604f'], [0.88, '#f6b158'], [1, '#ffe2a0']]) g.addColorStop(t, v);
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    const light = (px, py, R, rgb, a) => { x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.drawImage(halo(rgb), px - R, py - R, R * 2, R * 2); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; };
    light(S * 0.5, S * 0.52, S * 0.62, '255,190,100', 0.95); light(S * 0.5, S * 0.52, S * 0.3, '255,240,190', 0.9);
    const stand = (half, u, paint, how, px, py, wash) => {
      const img = box.picture(Math.round(half * 2 * u), half, paint, art.INK, how, Math.max(1, u * 0.018)), l = document.createElement('canvas');
      l.width = img.width; l.height = img.height; const y = l.getContext('2d'); y.drawImage(img, 0, 0);
      if (wash) { y.globalCompositeOperation = 'source-atop'; y.fillStyle = wash; y.fillRect(0, 0, l.width, l.height); }
      x.drawImage(l, px - l.width / 2, py - l.height / 2);
    };
    for (const [px, u, v] of [[40, 92, 0], [165, 74, 2], [360, 78, 1], [478, 96, 3]]) stand(2.95, u, (p) => paintPeak(p, v, 0), 'bare', px, S * 0.72, 'rgba(150, 78, 96, 0.55)');
    x.fillStyle = '#33401f'; x.beginPath(); x.moveTo(-10, S * 0.75); x.quadraticCurveTo(S / 2, S * 0.65, S + 10, S * 0.75); x.lineTo(S + 10, S + 10); x.lineTo(-10, S + 10); x.fill();
    const h = x.createLinearGradient(0, S * 0.7, 0, S); h.addColorStop(0, 'rgba(255,180,90,0.25)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(6,6,10,0.72)'); x.fillStyle = h; x.beginPath(); x.moveTo(-10, S * 0.75); x.quadraticCurveTo(S / 2, S * 0.65, S + 10, S * 0.75); x.lineTo(S + 10, S + 10); x.lineTo(-10, S + 10); x.fill();
    // The walls and the keep, without the houses about them: at the size of a thumbnail they are only crumbs.
    const u = 118 * k, cx = S / 2, cy = S * (0.5 + 0.3 * k);
    stand(2.9, u, (p) => art.paintTown(p, art.BANNERS[0], 1, 0, 0), 'cut', cx, cy);
    for (const [wx, wy] of art.TOWN_LOOKS[0].windows) { light(cx + wx * u, cy + wy * u, u * 0.36, '255,180,80', 1); light(cx + wx * u, cy + wy * u, u * 0.12, '255,244,200', 1); }
    for (const [wx, wy] of art.TOWN_LOOKS[0].fires) light(cx + wx * u, cy + wy * u, u * 0.5, '255,140,50', 0.8);
    const v = x.createRadialGradient(S / 2, S / 2, S * 0.34, S / 2, S / 2, S * 0.76); v.addColorStop(0, 'rgba(10,4,16,0)'); v.addColorStop(1, 'rgba(10,4,16,0.7)'); x.fillStyle = v; x.fillRect(0, 0, S, S);
    const o = document.createElement('canvas'); o.width = o.height = size;
    const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, size, size);
    return o.toDataURL('image/png');
  }, [size, k]);
  writeFileSync(join(out, file), Buffer.from(url.split(',')[1], 'base64'));
}
await render(192, 1, 'icon-192.png');
await render(512, 1, 'icon-512.png');
await render(512, 0.74, 'icon-maskable-512.png');
await render(180, 1, 'apple-touch-icon.png');
await browser.close();
console.log('icons written to public/icons');
