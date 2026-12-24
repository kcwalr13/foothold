// What a hero knows besides spells: the skills it picks as it rises, and what each class is known for.
import { K, type Kind } from '../kinds';

export const SKILLS = [
  { key: 'offence', name: 'Offence' },
  { key: 'defence', name: 'Defence' },
  { key: 'logistics', name: 'Logistics' },
  { key: 'leadership', name: 'Leadership' },
  { key: 'firstAid', name: 'First aid' },
  { key: 'learning', name: 'Learning' },
  { key: 'treasure', name: 'Treasure hunting' },
  { key: 'sorcery', name: 'Sorcery' },
] as const;
export const SK = { offence: 0, defence: 1, logistics: 2, leadership: 3, firstAid: 4, learning: 5, treasure: 6, sorcery: 7 } as const;
/** The two skills each pick offers, in order: Offence or Defence three times over, Logistics or Leadership twice. */
export const SKILL_PICKS: readonly (readonly [number, number])[] = [
  [SK.offence, SK.defence], [SK.logistics, SK.leadership], [SK.firstAid, SK.learning], [SK.offence, SK.defence],
  [SK.treasure, SK.sorcery], [SK.logistics, SK.leadership], [SK.offence, SK.defence],
];

/** What a class is known for on the battlefield: kinds that hit harder under it (percent), and kinds whose shots carry further (hexes). */
export interface Spec { kinds: readonly Kind[]; dmg: number; reach: number }
export const SPECS: readonly Spec[] = [
  { kinds: [], dmg: 0, reach: 0 },
  { kinds: [K.Swordsman, K.Pikeman, K.Knight], dmg: 12, reach: 0 },
  { kinds: [K.Archer], dmg: 0, reach: 2 },
  { kinds: [], dmg: 0, reach: 0 },
  // The Saurians' three (4 to 6): a Hunt-lord's beasts bite harder; a Stalker and a Shaman are known for the road.
  { kinds: [K.Raptor, K.Horn, K.Rex], dmg: 12, reach: 0 },
  { kinds: [], dmg: 0, reach: 0 },
  { kinds: [], dmg: 0, reach: 0 },
  // The Dwarves' three (7 to 9): a Thane's clansfolk hit harder, an Engineer's engines do; a Runesmith is known for its mana.
  { kinds: [K.Bayonet, K.Trooper, K.Lancer], dmg: 12, reach: 0 },
  { kinds: [K.Tank, K.Mortar, K.Jugger], dmg: 12, reach: 0 },
  { kinds: [], dmg: 0, reach: 0 },
];
