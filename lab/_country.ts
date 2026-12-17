// A country made from a seed, as letters, and what is in it.
//   npx tsx lab/_country.ts [L|H] [seed] [--many=N] [--quiet]
import { country, RING_NAMES } from '../src/realm/gen';
import { mapText } from '../src/realm/map';
import { ST } from '../src/realm/types';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const key = args[0] ?? 'L', seed = Number(args[1] ?? 1);
const many = Number(process.argv.find((a) => a.startsWith('--many='))?.slice(7) ?? 1);
const quiet = process.argv.includes('--quiet');
const KINDS = ['', 'town', 'gold', 'crystal', 'chest', 'lookout', 'den', 'grave', 'shrine', 'well'];
let ms = 0, small = 0, drafts = 0, most = 0, places = 0;
const tell = { drafts: 0 };
for (let s = seed; s < seed + many; s++) {
  const t0 = performance.now();
  const m = country(key, s, tell);
  ms += performance.now() - t0;
  drafts += tell.drafts;
  most = Math.max(most, tell.drafts);
  places += m.sites.length;
  if (m.regions.length === 0) small++;
  if (many > 1 && !quiet) {
    const by = (k: number) => m.sites.filter((q) => q.kind === k).length;
    console.log(`${m.id} ${m.name}: ${m.sites.length} places (${by(ST.Gold)} gold, ${by(ST.Crystal)} crystal, ${by(ST.Den)} dens, ${by(ST.Barrow)} graves), rings ${[0, 1, 2, 3].map((r) => m.regions.filter((q) => q.ring === r).length).join('/')}`);
  }
  if (many === 1) {
    console.log(mapText(m));
    console.log(`${m.id} ${m.name}: ${m.w} by ${m.h}, ${m.sites.length} places`);
    console.log('  ways: ' + m.ways.map((w) => `${w.a}-${w.b}:${m.sites[w.site]!.guard}`).join(' '));
    for (const [i, r] of m.regions.entries()) {
      const mine = m.sites.filter((q) => m.region[q.y * m.w + q.x] === i);
      console.log(`  ${i} ${r.name} (${RING_NAMES[r.ring]}, side ${r.side}) at ${r.x},${r.y}: ${mine.map((q) => (KINDS[q.kind] ?? '?') + (q.guard >= 0 ? q.guard : '')).join(' ')}`);
    }
  }
}
console.log(`${many} countries, ${Math.round(ms / many)} ms each, ${(drafts / many).toFixed(2)} drafts each and ${most} at most, ${Math.round(places / many)} places each, ${small} that fell back to Greywater`);
