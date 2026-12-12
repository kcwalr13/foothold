// Forced plans over a few seeds, two pairings side by side. Run: npx tsx lab/_scan.ts 8 --a=expand --b=expand
import { playMatch } from './match';
const flag = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const n = Number(process.argv.filter((a) => !a.startsWith('--'))[2] ?? 6);
const a = (flag('a') ?? 'expand') as never, b = (flag('b') ?? 'expand') as never;
const foe = (flag('foe') ?? 'dino') as never;
for (let s = 1; s <= n; s++) {
  const seed = s * 101 + 3;
  const out = (['green', 'knight'] as const).map((f) => {
    const r = playMatch(seed, { level: 1, scheme: a }, { level: 1, scheme: b }, 12000, undefined, [f, foe]);
    return `${f} ${r.winner === 0 ? 'WON ' : r.winner === 1 ? 'lost' : 'open'} ${Math.floor(r.ticks / 600)}:${String(Math.floor((r.ticks % 600) / 10)).padStart(2, '0')}`;
  });
  console.log(seed, out.join('   '));
}
