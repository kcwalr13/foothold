// Renders the home-screen icons from one SVG design. Run: CHROME=/path/to/chrome node scripts/app-icons.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public/icons');
mkdirSync(out, { recursive: true });

/**
 * A keep with blue roofs on a green hill, under a morning sun, on the parchment the map is drawn on: the town
 * at the edge of the Realm. `k` shrinks it about the middle for maskable icons.
 */
function design(k = 1) {
  const INK = '#3a2a1c', STONE = '#ece3cf', SHADE = '#cfc3a6', ROOF = '#3f6fd1', ROOF2 = '#2c52a3';
  const tower = (x, w, top, base) => `
    <rect x="${x}" y="${top}" width="${w}" height="${base - top}" fill="${STONE}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <rect x="${x + w * 0.62}" y="${top + 5}" width="${w * 0.38 - 5}" height="${base - top - 10}" fill="${SHADE}"/>
    <path d="M${x - 14} ${top + 4} L${x + w / 2} ${top - w * 1.05} L${x + w + 14} ${top + 4} Z" fill="${ROOF}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M${x + w / 2} ${top - w * 1.05 + 14} L${x + w + 2} ${top - 2} L${x + w * 0.6} ${top - 2} Z" fill="${ROOF2}"/>
    <rect x="${x + w / 2 - 7}" y="${top + 26}" width="14" height="30" rx="7" fill="${INK}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#f1e4c0"/>
  <rect width="512" height="512" fill="url(#sky)"/>
  <defs><radialGradient id="sky" cx="0.72" cy="0.2" r="0.9"><stop offset="0" stop-color="#fff3cf"/><stop offset="1" stop-color="#e6d3a2"/></radialGradient></defs>
  <g transform="translate(256 256) scale(${k}) translate(-256 -256)">
    <circle cx="384" cy="118" r="62" fill="#ffe9a0"/>
    <circle cx="384" cy="118" r="42" fill="#f5c63c" stroke="${INK}" stroke-width="8"/>
    <path d="M-40 470 Q 120 330 256 372 T 560 420 L560 560 L-40 560 Z" fill="#8cbf63" stroke="${INK}" stroke-width="9"/>
    <path d="M30 520 Q 190 430 300 470 T 520 470" fill="none" stroke="#e8d5a0" stroke-width="20" stroke-linecap="round"/>
    <rect x="150" y="318" width="212" height="92" fill="${STONE}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M150 318 h28 v-20 h26 v20 h26 v-20 h26 v20 h0 M256 318 h26 v-20 h26 v20 h26 v-20 h28 v20" fill="none" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M232 410 v-42 a24 24 0 0 1 48 0 v42 Z" fill="#6b4226" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
    ${tower(112, 76, 262, 410)}
    ${tower(324, 76, 262, 410)}
    ${tower(210, 92, 206, 330)}
    <path d="M256 110 v-74" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
    <path d="M260 40 q 34 -12 62 4 q -28 14 -62 30 Z" fill="${ROOF}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
  </g>
</svg>`;
}

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
const page = await browser.newPage();
async function render(svg, size, file) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  writeFileSync(join(out, file), await page.screenshot({ type: 'png' }));
}
await render(design(), 192, 'icon-192.png');
await render(design(), 512, 'icon-512.png');
await render(design(0.72), 512, 'icon-maskable-512.png');
await render(design(), 180, 'apple-touch-icon.png');
await browser.close();
console.log('icons written to public/icons');
