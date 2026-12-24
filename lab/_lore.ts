// Whom each creature is best and worst against, by the game's own battles (`matches` in src/realm/duel.ts). Make it
// again whenever a creature's numbers or a price change (src/app/realm/lore.test.ts says when it is out of date):
//   npx tsx lab/_lore.ts > /tmp/lore.ts && cp /tmp/lore.ts src/app/realm/lore.ts      (a few seconds)
import { K } from '../src/kinds';
import { matches } from '../src/realm/duel';

const name = (k: number): string => Object.entries(K).find(([, v]) => v === k)![0];
console.log(`// Made by lab/_lore.ts from the game's own battles: whom each creature is best and worst against, the clearest first. Not to be edited by hand.
import { K } from '../../kinds';

export const LORE: Readonly<Record<number, { best: readonly number[]; worst: readonly number[] }>> = {
${Object.entries(matches()).map(([k, l]) => `  [K.${name(Number(k))}]: { best: [${l.best.join(', ')}], worst: [${l.worst.join(', ')}] },`).join('\n')}
};`);
