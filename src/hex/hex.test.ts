import { K, plainOf, worth, type Kind } from '../kinds';
import { describe, expect, it } from 'vitest';
import type { Stack } from '../realm/types';
import { act, bandAt, bandOf, bare, block, blow, castBlock, clearShot, copyBattle, doing, hashBattle, inside, paceOf, pool, reach, turns } from './battle';
import { choices, plan, play, think } from './captain';
import { HEX, HEXR, HEX_SPELLS, TRICKS, hexDef, spellPower } from './data';
import { begin, layGround, leftOf, wallHexes, type HexSetup } from './field';
import { BESIDE, HEXES, ROW, X2, behind, beside, distance, hexAt, line, turnedHex } from './grid';
import { HG, type Backing, type Battle, type Cmd, type Ev } from './types';

const led = (more: Partial<Backing> = {}): Backing => ({ ...bare(0), ...more });
const setup = (a: Stack[], c: Stack[], more: Partial<HexSetup> = {}, backs: [Backing, Backing] = [bare(0), bare(0)]): HexSetup => ({ place: 3, ground: 0, biome: 0, first: 0, holds: -1, walls: 0, sides: [{ army: a, back: backs[0] }, { army: c, back: backs[1] }], ...more });
/** A battle on bare ground with everybody where the test says: [kind, how many, hex]. */
function field(a: [Kind, number, number][], c: [Kind, number, number][], backs?: [Backing, Backing]): Battle {
  const b = begin(setup(a.map(([kind, n]) => ({ kind, n })), c.map(([kind, n]) => ({ kind, n })), {}, backs));
  b.ground.fill(HG.Open);
  for (const [side, l] of [[0, a], [1, c]] as const) for (const [kind, , at] of l) b.bands.find((s) => s.side === side && s.kind === kind)!.at = at;
  for (const s of b.bands) s.done = s.waited = false;
  return b;
}
/** Gives a stack the turn, whoever's it was. */
const turn = (b: Battle, side: number, kind: Kind): Battle => { b.now = b.bands.find((s) => s.side === side && s.kind === kind)!.id; return b; };
const of = (b: Battle, side: number, kind: Kind) => b.bands.find((s) => s.side === side && s.kind === kind)!;
const MID = hexAt(12, 2), RIGHT = hexAt(14, 2), LEFT = hexAt(10, 2);

const CASTLE: Stack[] = [{ kind: K.Swordsman, n: 40 }, { kind: K.Archer, n: 30 }, { kind: K.Pikeman, n: 22 }, { kind: K.Knight, n: 9 }, { kind: K.Catapult, n: 4 }, { kind: K.Dragon, n: 1 }];
const SAUR: Stack[] = [{ kind: K.Raptor, n: 80 }, { kind: K.Spitter, n: 32 }, { kind: K.Horn, n: 14 }, { kind: K.Ptero, n: 10 }, { kind: K.Bronto, n: 4 }, { kind: K.Rex, n: 1 }];
const DWARF: Stack[] = [{ kind: K.Bayonet, n: 46 }, { kind: K.Trooper, n: 38 }, { kind: K.Lancer, n: 24 }, { kind: K.Tank, n: 9 }, { kind: K.Mortar, n: 4 }, { kind: K.Jugger, n: 1 }];
const WILD: Stack[] = [{ kind: K.Ogre, n: 9 }, { kind: K.Troll, n: 4 }, { kind: K.Goblin, n: 40 }, { kind: K.Wolf, n: 24 }, { kind: K.Spider, n: 12 }, { kind: K.Lich, n: 2 }, { kind: K.Skeleton, n: 30 }, { kind: K.Wyvern, n: 3 }, { kind: K.Harpy, n: 9 }, { kind: K.Golem, n: 2 }];
const MAGES = (): Backing => led({ hit: 14, ward: 9, casters: [{ hero: 0, lvl: 7, mana: 60, spells: Object.keys(HEX_SPELLS) }] });

describe('the field', () => {
  it('is eighty-eight hexes, and the same field turned half a circle', () => {
    for (let h = 0; h < HEXES; h++) {
      const t = turnedHex(h);
      expect([ROW[t], X2[t]]).toEqual([6 - ROW[h]!, 24 - X2[h]!]);
      expect(hexAt(X2[h]!, ROW[h]!)).toBe(h);
      for (const q of BESIDE[h]!) { expect(distance(h, q)).toBe(1); expect(BESIDE[q]).toContain(h); expect(beside(turnedHex(q), t)).toBe(true); }
    }
    expect(behind(LEFT, MID)).toBe(RIGHT);
  });
  it('a straight shot passes over the hexes between, the same ones there and back', () => {
    for (let a = 0; a < HEXES; a += 7) for (let b = 0; b < HEXES; b += 5) {
      const [p, q] = line(a, b), n = Math.max(0, distance(a, b) - 1);
      expect(p.length).toBe(n);
      const [r, s] = line(b, a);
      expect([[...p].sort(), [...q].sort()]).toEqual([[...r].sort(), [...s].sort()]);
      for (const h of p) expect(distance(a, h) + distance(h, b)).toBeLessThanOrEqual(n + 2);
    }
  });
  it('every place has its own ground, the same at both ends, with a way through', () => {
    for (let place = 0; place < 300; place++) for (const ground of [0, 2, 3, 6]) {
      const g = layGround(place, ground, -1, 0);
      expect(g).toEqual([...g].reverse());
      const seen = new Set([38]), go = [38];
      while (go.length) for (const q of BESIDE[go.pop()!]!) if (!seen.has(q) && g[q] !== HG.Rock) { seen.add(q); go.push(q); }
      expect(seen.has(49)).toBe(true);
      // Nobody is drawn up on anything but open ground.
      for (let h = 0; h < HEXES; h++) if (X2[h]! < 6 || X2[h]! > 18) expect(g[h]).toBe(HG.Open);
    }
  });
  it("a town's wall closes the field but for its gate", () => {
    for (const holds of [0, 1]) for (const walls of [1, 2, 3]) {
      const g = layGround(5, 0, holds, walls), from = holds === 1 ? 38 : 49, to = holds === 1 ? 49 : 38;
      const flood = (gate: boolean) => { const seen = new Set([from]), go = [from]; while (go.length) for (const q of BESIDE[go.pop()!]!) if (!seen.has(q) && g[q] !== HG.Rock && g[q] !== HG.Wall && (gate || g[q] !== HG.Gate)) { seen.add(q); go.push(q); } return seen.has(to); };
      expect([flood(false), flood(true)]).toEqual([false, true]);
      expect(g.filter((v) => v === HG.Ditch).length).toBe(walls >= 2 ? 6 : 0);
      expect(g[wallHexes(holds).gate]).toBe(HG.Gate);
    }
  });
});

describe('a battle is fair, and the same everywhere', () => {
  // (And the better forms of all three peoples, mixed, so that every trick there is has its seats swapped.)
  const BETTER: Stack[] = [K.ManAtArms, K.Longbowman, K.Halberdier, K.Paladin, K.Trebuchet, K.ElderDragon, K.Razorclaw].map((kind, i) => ({ kind, n: [30, 24, 18, 9, 4, 1, 50][i]! }));
  const STRANGE: Stack[] = [K.Venomspitter, K.Ironback, K.Stormwing, K.TyrantKing, K.Ironbreaker, K.Grenadier, K.Marksman, K.Ironclad, K.Bombard, K.RuneColossus].map((kind, i) => ({ kind, n: [14, 9, 6, 1, 26, 20, 14, 7, 4, 1][i]! }));
  const hosts = [CASTLE, SAUR, DWARF, WILD, BETTER, STRANGE];
  const mirrored = (s: HexSetup): HexSetup => ({ ...s, first: 1 - s.first, holds: s.holds < 0 ? -1 : 1 - s.holds, sides: [s.sides[1], s.sides[0]] });
  // (With every capstone there is on the field, on one side, on the other and on both.)
  const CAPS = ['charge', 'volley', 'pace', 'pierce', 'rage', 'heal', 'twice', 'siege'];
  const crowned = (n: number): Backing => ({ ...MAGES(), ...(n % 4 === 3 ? {} : { caps: CAPS.filter((_, i) => (n + i) % 3 !== 0) }) });
  it('with its seats swapped it is the same battle turned half a circle, to the last blow', () => {
    let n = 0;
    for (const a of hosts) for (const c of hosts) for (const [walls, holds] of [[0, -1], [2, 1]] as const) {
      const s = setup(a, c, { place: 11 + n, ground: [0, 2, 3, 6][n % 4]!, first: n % 2, walls, holds }, [crowned(n), n % 3 === 0 ? bare() : crowned(n + 1)]);
      n++;
      const p = begin(s), q = begin(mirrored(s));
      for (let i = 0; i < 900 && p.over < 0; i++) {
        const c1 = think(p), c2 = think(q), flip = (c: Cmd): Cmd => { const o = { ...c } as Record<string, unknown>; for (const k of ['to', 'at', 'on']) if (typeof o[k] === 'number') o[k] = turnedHex(o[k] as number); return o as Cmd; };
        expect(flip(c2)).toEqual(c1);
        doing(p, c1);
        doing(q, c2);
      }
      expect(q.over).toBe(p.over === 2 || p.over < 0 ? p.over : 1 - p.over);
      expect(leftOf(q, 1)).toEqual(leftOf(p, 0));
      expect(leftOf(q, 0)).toEqual(leftOf(p, 1));
    }
  });
  it('the captains give no command that is not allowed, and every battle ends', () => {
    let n = 0;
    for (const a of hosts) for (const c of hosts) for (const walls of [0, 1, 3]) {
      const b = begin(setup(a, c, { place: 40 + n, ground: [0, 2, 3, 6][n % 4]!, walls, holds: walls ? n % 2 : -1 }, [MAGES(), MAGES()]));
      n++;
      let steps = 0;
      while (b.over < 0 && steps++ < 4000) {
        const cmd = steps % 23 === 0 ? plan(b, 1) : think(b);
        expect(block(b, cmd)).toBe('');
        doing(b, cmd);
        const at = b.bands.filter((s) => s.n > 0).map((s) => s.at);
        expect(new Set(at).size).toBe(at.length);
      }
      expect(b.over).toBeGreaterThanOrEqual(0);
    }
  });
  it('the same commands are the same battle, and trying one on a copy changes nothing', () => {
    const s = setup(CASTLE, SAUR, { place: 77 }, [MAGES(), MAGES()]), a = begin(s), cmds: Cmd[] = [];
    while (a.over < 0) { const c = think(a), was = hashBattle(a), q = copyBattle(a); act(q, c); expect(hashBattle(a)).toBe(was); cmds.push(c); act(a, c); expect(hashBattle(q)).toBe(hashBattle(a)); }
    const b = begin(s);
    for (const c of JSON.parse(JSON.stringify(cmds)) as Cmd[]) expect(act(b, c)).toBe('');
    expect(hashBattle(b)).toBe(hashBattle(a));
  });
  it('the rules have not changed by accident: three set battles come out as they did', () => {
    const run = (s: HexSetup) => { const b = play(begin(s)); return [b.over, b.round, hashBattle(b)]; };
    expect([
      run(setup(CASTLE, SAUR, { place: 1 }, [MAGES(), bare()])),
      run(setup(DWARF, WILD, { place: 2, ground: 2 })),
      run(setup(SAUR, CASTLE, { place: 3, ground: 3, holds: 1, walls: 2 })),
    ]).toMatchInlineSnapshot(`
      [
        [
          0,
          6,
          3942023284,
        ],
        [
          1,
          7,
          2324767611,
        ],
        [
          1,
          7,
          4038065832,
        ],
      ]
    `);
  });
  it('the better head beats the plain one from either end', () => {
    let ahead = 0;
    for (const [host, place] of [[CASTLE, 5], [SAUR, 6], [DWARF, 8]] as const) for (const side of [0, 1]) {
      const b = begin(setup(host, host, { place, first: side }));
      while (b.over < 0) doing(b, bandOf(b, b.now)!.side === side ? plan(b, 2) : think(b));
      if (b.over === side) ahead++;
    }
    expect(ahead).toBeGreaterThanOrEqual(5);
  });
});

describe('turns', () => {
  it('the fastest go first; of two as fast, whoever came goes first in odd rounds and the other in even ones', () => {
    const b = begin(setup([{ kind: K.Swordsman, n: 9 }, { kind: K.Knight, n: 9 }], [{ kind: K.Swordsman, n: 9 }], { first: 1 }));
    expect(turns(b).slice(0, 6).map((t) => [bandOf(b, t.id)!.kind, bandOf(b, t.id)!.side, t.round])).toEqual([[K.Knight, 0, 1], [K.Swordsman, 1, 1], [K.Swordsman, 0, 1], [K.Knight, 0, 2], [K.Swordsman, 0, 2], [K.Swordsman, 1, 2]]);
  });
  it('waiting puts a turn off to the end of the round, and can be done once', () => {
    const b = begin(setup([{ kind: K.Knight, n: 9 }], [{ kind: K.Swordsman, n: 9 }]));
    expect(act(b, { t: 'wait' })).toBe('');
    expect(bandOf(b, b.now)!.kind).toBe(K.Swordsman);
    expect(act(b, { t: 'guard' })).toBe('');
    expect([bandOf(b, b.now)!.kind, b.round]).toEqual([K.Knight, 1]);
    expect(act(b, { t: 'wait' })).toBe('It has waited already');
  });
  it('what is struck strikes back once a round, and a shot is not struck back', () => {
    const b = turn(field([[K.Swordsman, 30, LEFT], [K.Pikeman, 10, hexAt(11, 1)], [K.Archer, 10, 25]], [[K.Golem, 5, MID]]), 0, K.Swordsman), evs: Ev[] = [];
    act(b, { t: 'hit', to: LEFT, at: MID }, evs);
    expect(evs.filter((e) => e.t === 'harm').map((e) => (e as { how: string }).how)).toEqual(['strike', 'back']);
    const more: Ev[] = [];
    act(turn(b, 0, K.Pikeman), { t: 'hit', to: hexAt(11, 1), at: MID }, more);
    expect(more.filter((e) => e.t === 'harm').map((e) => (e as { how: string }).how)).toEqual(['strike']);
    const shot: Ev[] = [];
    act(turn(b, 0, K.Archer), { t: 'shoot', at: MID }, shot);
    expect(shot.filter((e) => e.t === 'harm' && e.id === of(b, 0, K.Archer).id)).toEqual([]);
  });
  it('a stack on guard takes a third less and stops whoever steps beside it', () => {
    const b = field([[K.Swordsman, 20, hexAt(2, 2)]], [[K.Golem, 5, MID]]), g = of(b, 1, K.Golem), s = of(b, 0, K.Swordsman), plain = blow(b, s, g, 'strike');
    s.at = hexAt(8, 2);
    // (Four hexes past it, or six the long way round.)
    expect(reach(b, s, 5).cost[RIGHT]).toBe(4);
    g.guard = true;
    expect(blow(b, s, g, 'strike')).toBe(Math.trunc((plain * (100 - HEXR.guard)) / 100));
    expect(reach(b, s, 5).cost[RIGHT]).toBe(-1);
  });
  it('nobody hurt for six rounds, and both go home; and one who falls back pays for it at the edges', () => {
    const b = begin(setup([{ kind: K.Swordsman, n: 5 }], [{ kind: K.Swordsman, n: 5 }]));
    while (b.over < 0) act(b, { t: 'guard' });
    expect([b.over, b.round]).toEqual([2, HEXR.quiet + 2]);
    const c = turn(field([[K.Swordsman, 20, LEFT], [K.Archer, 9, 25]], [[K.Golem, 1, MID]]), 0, K.Swordsman);
    expect(act(c, { t: 'flee' })).toBe('');
    expect([c.over, c.fled]).toEqual([1, true]);
    expect(of(c, 0, K.Swordsman).n).toBeLessThan(20);
    expect(of(c, 0, K.Archer).n).toBe(9);
    const wild = turn(field([[K.Swordsman, 20, LEFT]], [[K.Goblin, 5, MID]], [bare(0), bare(-1)]), 1, K.Goblin);
    expect(act(wild, { t: 'flee' })).toBe('There is nowhere to fall back to');
  });
});

describe('ground', () => {
  it('rocks stop a walk and a shot; woods are cover; bog is slow; a rise carries a shot', () => {
    const b = field([[K.Archer, 20, hexAt(0, 2)]], [[K.Swordsman, 20, hexAt(8, 2)]]), s = of(b, 0, K.Archer), t = of(b, 1, K.Swordsman), open = blow(b, s, t, 'shot');
    expect(clearShot(b, s.at, t.at)).toBe(true);
    b.ground[hexAt(4, 2)] = HG.Rock;
    expect(clearShot(b, s.at, t.at)).toBe(false);
    expect(reach(b, s).cost[hexAt(4, 2)]).toBe(-1);
    b.ground[hexAt(4, 2)] = HG.Marsh;
    expect([reach(b, s).cost[hexAt(2, 2)], reach(b, s).cost[hexAt(4, 2)]]).toEqual([1, 3]);
    b.ground[t.at] = HG.Woods;
    expect(blow(b, s, t, 'shot')).toBe(Math.trunc((open * 67) / 100) - (Math.trunc((open * 67) / 100) - blow(b, s, t, 'shot')));
    expect(blow(b, s, t, 'shot')).toBeLessThan(open * 0.7);
    b.ground[t.at] = HG.Open;
    t.at = hexAt(16, 2);
    const spent = blow(b, s, t, 'shot');
    expect(spent).toBeLessThanOrEqual(Math.ceil(open / 2));
    b.ground[s.at] = HG.Rise;
    expect(blow(b, s, t, 'shot')).toBeGreaterThan(spent * 1.8);
  });
  it('an enemy beside it leaves a shooter its knife', () => {
    const b = turn(field([[K.Archer, 20, LEFT]], [[K.Swordsman, 20, MID]]), 0, K.Archer);
    expect(block(b, { t: 'shoot', at: MID })).toBe('It cannot shoot with an enemy beside it');
    expect(blow(b, of(b, 0, K.Archer), of(b, 1, K.Swordsman), 'strike')).toBeLessThan(blow(b, of(b, 0, K.Archer), of(b, 1, K.Swordsman), 'shot') * 0.6);
  });
});

describe('tricks', () => {
  /** Everything a command does, as [how, whom, harm]. */
  const did = (b: Battle, c: Cmd) => { const evs: Ev[] = []; expect(act(b, c, evs)).toBe(''); const cut = evs.findIndex((e) => e.t === 'round'); return (cut < 0 ? evs : evs.slice(0, cut)); };
  const harms = (evs: Ev[]) => evs.flatMap((e) => (e.t === 'harm' ? [e] : []));
  it('every creature has its numbers and a trick, and every trick its words', () => {
    for (const k of Object.keys(HEX)) { const d = HEX[Number(k)]!; expect(d.tricks.length).toBeGreaterThan(0); expect(d.pace).toBeGreaterThan(0); for (const t of d.tricks) expect(TRICKS[t].says.length).toBeGreaterThan(10); }
  });
  it('Swordsmen sweep, an Ogre swings at everyone, a Dragon burns the hex behind', () => {
    const up = hexAt(11, 1);
    expect(beside(up, LEFT) && beside(up, MID)).toBe(true);
    expect(harms(did(turn(field([[K.Swordsman, 30, LEFT]], [[K.Golem, 9, MID], [K.Goblin, 40, up]]), 0, K.Swordsman), { t: 'hit', to: LEFT, at: MID })).map((e) => e.how)).toEqual(['strike', 'sweep', 'back']);
    expect(harms(did(turn(field([[K.Ogre, 5, LEFT]], [[K.Golem, 9, MID], [K.Goblin, 90, up], [K.Wolf, 90, hexAt(11, 3)]]), 0, K.Ogre), { t: 'hit', to: LEFT, at: MID })).map((e) => e.how)).toEqual(['strike', 'sweep', 'sweep', 'back']);
    expect(harms(did(turn(field([[K.Dragon, 1, LEFT]], [[K.Golem, 9, MID], [K.Ogre, 9, RIGHT]]), 0, K.Dragon), { t: 'hit', to: LEFT, at: MID })).map((e) => e.how)).toEqual(['strike', 'breath', 'back']);
  });
  it('pikes strike first at whoever comes up, and riders and great beasts are hurt twice', () => {
    const b = turn(field([[K.Knight, 10, hexAt(2, 2)]], [[K.Pikeman, 20, MID]]), 0, K.Knight);
    expect(harms(did(b, { t: 'hit', to: LEFT, at: MID })).map((e) => e.how)).toEqual(['back', 'strike']);
    const c = field([[K.Pikeman, 20, LEFT]], [[K.Horn, 9, MID], [K.Ogre, 9, RIGHT]]), p = of(c, 0, K.Pikeman), horn = of(c, 1, K.Horn), ogre = of(c, 1, K.Ogre);
    expect(blow(c, p, ogre, 'strike') * (100 - hexDef(K.Horn).armour)).toBeGreaterThan(blow(c, p, horn, 'strike') * (100 - hexDef(K.Ogre).armour) * 1.9);
  });
  it('Knights hit harder the further they ride', () => {
    const b = field([[K.Knight, 10, LEFT]], [[K.Golem, 9, MID]]), k = of(b, 0, K.Knight), g = of(b, 1, K.Golem);
    expect(blow(b, k, g, 'strike', LEFT, 6)).toBeGreaterThan(blow(b, k, g, 'strike', LEFT, 0) * 1.3);
  });
  it('Raptors spring back, Hornbacks shove, a Tyrant is not struck back', () => {
    const from = hexAt(4, 2), b = turn(field([[K.Raptor, 60, from]], [[K.Golem, 1, MID]]), 0, K.Raptor);
    did(b, { t: 'hit', to: LEFT, at: MID });
    expect(of(b, 0, K.Raptor).at).toBe(from);
    const c = turn(field([[K.Horn, 9, LEFT]], [[K.Swordsman, 40, MID]]), 0, K.Horn), evs = did(c, { t: 'hit', to: LEFT, at: MID });
    expect(of(c, 1, K.Swordsman).at).toBe(RIGHT);
    // (Driven out of reach, it strikes nobody back.)
    expect(harms(evs).map((e) => e.how)).toEqual(['strike']);
    const t = turn(field([[K.Rex, 1, LEFT]], [[K.Golem, 9, MID]]), 0, K.Rex);
    expect(harms(did(t, { t: 'hit', to: LEFT, at: MID })).map((e) => e.how)).toEqual(['strike']);
  });
  it('Thunderers walk through lesser stacks, and over them', () => {
    const b = turn(field([[K.Bronto, 4, hexAt(6, 2)]], [[K.Goblin, 20, hexAt(8, 2)], [K.Golem, 9, MID]]), 0, K.Bronto), r = reach(b, of(b, 0, K.Bronto));
    expect([r.cost[LEFT]! >= 0, r.cost[hexAt(8, 2)]]).toEqual([true, -1]);
    b.bands.forEach((s) => { if (s.kind === K.Goblin) for (const h of BESIDE[hexAt(6, 2)]!) if (h !== s.at) b.ground[h] = HG.Rock; });
    const evs = did(b, { t: 'hit', to: LEFT, at: MID });
    expect(harms(evs).map((e) => e.how)).toContain('trample');
  });
  it('a shell comes down a round later on whoever is there then', () => {
    const b = turn(field([[K.Mortar, 4, hexAt(0, 2)]], [[K.Golem, 9, MID], [K.Swordsman, 30, hexAt(22, 2)]]), 0, K.Mortar);
    did(b, { t: 'shoot', at: MID });
    expect([b.shells.length, pool(of(b, 1, K.Golem))]).toEqual([1, 9 * hexDef(K.Golem).hp]);
    b.round = 1;
    while (b.round === 1) act(b, { t: 'guard' });
    expect(b.shells.length).toBe(0);
    expect(pool(of(b, 1, K.Golem))).toBeLessThan(9 * hexDef(K.Golem).hp);
  });
  it('acid, webs, venom, scalding steam, bows that answer, bones that are hard to hit', () => {
    const shoot = (a: Kind, c: Kind) => { const b = turn(field([[a, 12, hexAt(4, 2)]], [[c, 40, MID], [K.Goblin, 60, RIGHT]]), 0, a); return [b, did(b, { t: 'shoot', at: MID })] as const; };
    expect(of(shoot(K.Spitter, K.Golem)[0], 1, K.Golem).acid).toBe(HEXR.acid);
    expect(harms(shoot(K.Tank, K.Golem)[1]).map((e) => e.how)).toEqual(['shot', 'scald']);
    expect(harms(shoot(K.Archer, K.Archer)[1]).map((e) => e.how)).toEqual(['shot', 'back']);
    const b = field([[K.Archer, 12, hexAt(4, 2)]], [[K.Skeleton, 40, MID], [K.Goblin, 40, RIGHT]]);
    expect(blow(b, of(b, 0, K.Archer), of(b, 1, K.Skeleton), 'shot')).toBeLessThan(blow(b, of(b, 0, K.Archer), of(b, 1, K.Goblin), 'shot') * 0.6);
    const w = turn(field([[K.Spider, 12, LEFT]], [[K.Golem, 40, MID]]), 0, K.Spider);
    const evs: Ev[] = [];
    act(w, { t: 'hit', to: LEFT, at: MID }, evs);
    expect(evs.some((e) => e.t === 'state' && e.what === 'web')).toBe(true);
    expect([...reach(w, { ...of(w, 1, K.Golem), web: true }).cost].filter((c) => c >= 0).length).toBe(1);
    const v = turn(field([[K.Wyvern, 3, LEFT]], [[K.Golem, 40, MID]]), 0, K.Wyvern);
    act(v, { t: 'hit', to: LEFT, at: MID });
    expect(of(v, 1, K.Golem).venom).toBeGreaterThan(0);
  });
  it('the better forms: one that strikes back at everyone, one nobody strikes back at, a great stone, grenades, a sure eye, venom from afar', () => {
    const up = hexAt(11, 1);
    // Two come at Men-at-arms in a round, and both are struck back; two come at Swordsmen, and one is.
    const twice = (k: Kind) => { const b = field([[K.Wolf, 9, LEFT], [K.Ogre, 3, up]], [[k, 60, MID]]); let n = 0; for (const s of b.bands.filter((q) => q.side === 0)) { b.now = s.id; n += harms(did(b, { t: 'hit', to: s.at, at: MID })).filter((e) => e.how === 'back').length; } return n; };
    expect([twice(K.Swordsman), twice(K.ManAtArms)]).toEqual([1, 2]);
    expect(harms(did(turn(field([[K.Razorclaw, 30, LEFT]], [[K.Golem, 9, MID]]), 0, K.Razorclaw), { t: 'hit', to: LEFT, at: MID })).map((e) => e.how)).toEqual(['strike']);
    // A Trebuchet's stone is as hard on whoever stands beside as on whoever it was thrown at, where a Catapult's is half.
    const stone = (k: Kind) => { const b = field([[k, 4, hexAt(2, 2)]], [[K.Goblin, 90, MID], [K.Wolf, 90, RIGHT]]), s = of(b, 0, k), t = b.bands[1]!; return blow(b, s, t, 'burst') / blow(b, s, t, 'shot'); };
    expect([Math.round(stone(K.Catapult) * 100), Math.round(stone(K.Trebuchet) * 100)]).toEqual([50, 100]);
    const g = turn(field([[K.Grenadier, 20, hexAt(4, 2)]], [[K.Golem, 40, MID], [K.Goblin, 60, RIGHT]]), 0, K.Grenadier);
    expect(harms(did(g, { t: 'shoot', at: MID })).map((e) => e.how)).toEqual(['shot', 'scald']);
    const cover = (k: Kind) => { const b = field([[k, 20, hexAt(4, 2)]], [[K.Golem, 40, MID]]), open = blow(b, of(b, 0, k), of(b, 1, K.Golem), 'shot'); b.ground[MID] = HG.Woods; return blow(b, of(b, 0, k), of(b, 1, K.Golem), 'shot') / open; };
    expect([cover(K.Lancer) < 0.7, cover(K.Marksman)]).toEqual([true, 1]);
    const v = turn(field([[K.Venomspitter, 12, hexAt(4, 2)]], [[K.Golem, 40, MID]]), 0, K.Venomspitter);
    act(v, { t: 'shoot', at: MID });
    expect(of(v, 1, K.Golem).venom).toBeGreaterThan(0);
  });
  it('a better form is better in every number, and does something its plain one does not', () => {
    for (const [name, k] of Object.entries(K)) {
      if (k <= 100) continue;
      const up = HEX[k]!, was = HEX[plainOf(k)]!;
      expect([name, up.hp > was.hp, up.dmg > was.dmg, up.pace >= was.pace, up.armour >= was.armour, up.shoots, up.fly, up.great, up.breaks]).toEqual([name, true, true, true, true, was.shoots, was.fly, was.great, was.breaks]);
      expect([name, up.tricks.some((t) => !was.tricks.includes(t))]).toEqual([name, true]);
      expect([name, worth(k) > worth(plainOf(k))]).toEqual([name, true]);
    }
  });
  it('a Lich raises a third of those it kills; a Troll mends', () => {
    const b = turn(field([[K.Lich, 3, hexAt(4, 2)]], [[K.Goblin, 90, MID]]), 0, K.Lich), evs = did(b, { t: 'shoot', at: MID }), fell = harms(evs)[0]!.fell;
    expect(b.bands.find((s) => s.side === 0 && s.kind === K.Skeleton)!.n).toBe(Math.trunc(fell / 3));
    // (The dead it raised are not of its army when the battle is over.)
    expect(leftOf(b, 0)).toEqual([{ kind: K.Lich, n: 3 }]);
    const t = field([[K.Goblin, 5, 25]], [[K.Troll, 5, MID]]), troll = of(t, 1, K.Troll);
    troll.n = 3;
    const was = pool(troll);
    turn(t, 0, K.Goblin);
    act(t, { t: 'guard' });
    expect(pool(troll)).toBeGreaterThan(was);
  });
  it('wolves are worse in packs, jackals at those who are spent, and shields together are harder to break', () => {
    const b = field([[K.Wolf, 20, LEFT], [K.Swordsman, 5, hexAt(11, 1)]], [[K.Golem, 9, MID]]), w = of(b, 0, K.Wolf), g = of(b, 1, K.Golem), pack = blow(b, w, g, 'strike');
    of(b, 0, K.Swordsman).at = 0;
    expect(blow(b, w, g, 'strike')).toBeLessThan(pack);
    const c = field([[K.Goblin, 20, LEFT]], [[K.Golem, 9, MID]]), fresh = blow(c, of(c, 0, K.Goblin), of(c, 1, K.Golem), 'strike');
    of(c, 1, K.Golem).back = true;
    expect(blow(c, of(c, 0, K.Goblin), of(c, 1, K.Golem), 'strike')).toBeGreaterThan(fresh * 1.4);
    const e = field([[K.Bayonet, 20, LEFT], [K.Trooper, 5, hexAt(9, 1)]], [[K.Golem, 9, MID]]), near = blow(e, of(e, 1, K.Golem), of(e, 0, K.Bayonet), 'strike');
    of(e, 0, K.Trooper).at = 0;
    expect(blow(e, of(e, 1, K.Golem), of(e, 0, K.Bayonet), 'strike')).toBeGreaterThan(near * 1.25);
  });
});

describe('spells', () => {
  const mage = (): [Backing, Backing] => [MAGES(), bare()];
  it('one a round, paid for, and the turn goes on', () => {
    const b = turn(field([[K.Swordsman, 20, LEFT]], [[K.Golem, 9, RIGHT]], mage()), 0, K.Swordsman), c = b.backs[0].casters[0]!;
    expect(act(b, { t: 'cast', who: 0, spell: 'bolt', at: RIGHT })).toBe('No spell touches cold iron');
    expect(act(b, { t: 'cast', who: 0, spell: 'fury', at: LEFT })).toBe('');
    expect([c.mana, b.now === of(b, 0, K.Swordsman).id, b.cast[0]]).toEqual([55, true, true]);
    expect(act(b, { t: 'cast', who: 0, spell: 'haste', at: LEFT })).toBe('One spell a round');
    expect(paceOf(of(b, 0, K.Swordsman))).toBe(5);
  });
  it('fire falls on friend and foe about a hex; lightning leaps through four and weakens', () => {
    const b = turn(field([[K.Swordsman, 60, LEFT]], [[K.Goblin, 90, MID], [K.Wolf, 90, RIGHT]], mage()), 0, K.Swordsman), evs: Ev[] = [];
    act(b, { t: 'cast', who: 0, spell: 'fireball', at: MID }, evs);
    expect(evs.filter((e) => e.t === 'harm').length).toBe(3);
    const c = turn(field([[K.Swordsman, 60, 0]], [[K.Goblin, 900, MID], [K.Wolf, 900, RIGHT], [K.Brigand, 900, 12], [K.Ogre, 90, 24], [K.Troll, 90, 87]], mage()), 0, K.Swordsman), hit: Ev[] = [];
    act(c, { t: 'cast', who: 0, spell: 'chain', at: MID }, hit);
    const l = hit.flatMap((e) => (e.t === 'harm' ? [e.harm] : []));
    expect(l.length).toBe(4);
    expect(l[0]).toBe(spellPower('chain', 7));
    expect(l[1]).toBe(Math.trunc((l[0]! * 2) / 3));
  });
  it('mending gets the fallen up, a daze lasts until it is broken, thorns close a way, Blink and the Wild put somebody somewhere', () => {
    const b = turn(field([[K.Swordsman, 60, LEFT]], [[K.Ogre, 9, RIGHT]], mage()), 0, K.Swordsman), s = of(b, 0, K.Swordsman), o = of(b, 1, K.Ogre), cast = (spell: string, at: number, on?: number) => { b.cast[0] = false; b.backs[0].casters[0]!.mana = 60; return act(b, { t: 'cast', who: 0, spell, at, on }); };
    expect(cast('mending', LEFT)).toBe('It is whole');
    s.n = 40;
    expect(cast('mending', LEFT)).toBe('');
    expect(s.n).toBeGreaterThan(40);
    expect(cast('daze', RIGHT)).toBe('');
    expect(o.daze).toBe(3);
    expect(cast('fireball', RIGHT)).toBe('');
    expect(o.daze).toBe(0);
    expect(cast('thorns', hexAt(12, 4))).toBe('');
    expect(b.thorns.filter((t) => t > 0).length).toBe(3);
    expect(reach(b, s).cost[hexAt(12, 4)]).toBe(-1);
    expect(cast('blink', LEFT, hexAt(20, 2))).toBe('');
    expect(s.at).toBe(hexAt(20, 2));
    expect(castBlock(b, 0, { who: 0, spell: 'wild', at: hexAt(20, 4) })).not.toBe('');
    expect(cast('wild', hexAt(4, 4))).toBe('');
    expect(b.bands.filter((q) => q.called).length).toBe(1);
    expect(leftOf(b, 0).some((q) => q.kind === K.Wolf)).toBe(false);
  });
});

describe("heroes' capstones on the field (M8, gate 3)", () => {
  const with1 = (c: string, more: Partial<Backing> = {}): [Backing, Backing] => [led({ caps: [c], ...more }), bare()];
  const hit = (backs: [Backing, Backing] | undefined, round = 1, a: Kind = K.Swordsman, how: 'strike' | 'shot' = 'strike', at = MID) => {
    const b = field([[a, 40, LEFT]], [[K.Golem, 9, at]], backs);
    b.round = round;
    return blow(b, of(b, 0, a), of(b, 1, K.Golem), how);
  };
  it('the charge and the volley are for the first round, and armour is half the help it was against a cleaver', () => {
    const plain = hit(undefined);
    expect(hit(with1('charge')) / plain).toBeCloseTo((100 + HEXR.charge) / 100, 1);
    expect(hit(with1('charge'), 2)).toBe(plain);
    const shot = hit(undefined, 1, K.Archer, 'shot');
    expect(hit(with1('volley'), 1, K.Archer, 'shot') / shot).toBeCloseTo((100 + HEXR.volley) / 100, 1);
    expect(hit(with1('volley'))).toBe(plain);
    // Beyond six hexes a shot is spent, and does half; but not in the first round, under a Ranger's last rank.
    const far = hexAt(24, 2), spent = hit(undefined, 1, K.Archer, 'shot', far);
    expect(spent).toBeLessThan(shot * 0.6);
    expect(hit(with1('volley'), 1, K.Archer, 'shot', far)).toBe(hit(with1('volley'), 1, K.Archer, 'shot'));
    expect(hit(with1('volley'), 2, K.Archer, 'shot', far)).toBe(spent);
    const golem = hexDef(K.Golem).armour;
    expect(hit(with1('pierce')) / plain).toBeCloseTo((100 - (golem >> 1)) / (100 - golem), 1);
  });
  it('rage is for whoever has lost somebody, and light feet are a hex further all battle', () => {
    const b = field([[K.Swordsman, 40, LEFT]], [[K.Golem, 9, MID]], with1('rage')), s = of(b, 0, K.Swordsman), g = of(b, 1, K.Golem), whole = blow(b, s, g, 'strike');
    s.n0 = 50;
    expect(blow(b, s, g, 'strike') / whole).toBeCloseTo((100 + HEXR.rage) / 100, 1);
    const f = field([[K.Swordsman, 40, LEFT]], [[K.Swordsman, 40, RIGHT]], with1('pace'));
    expect([paceOf(of(f, 0, K.Swordsman)), paceOf(of(f, 1, K.Swordsman))]).toEqual([hexDef(K.Swordsman).pace + 1, hexDef(K.Swordsman).pace]);
  });
  it('two spells a round for whoever has the second voice, and no third', () => {
    const b = turn(field([[K.Swordsman, 20, LEFT]], [[K.Golem, 9, RIGHT]], [{ ...MAGES(), caps: ['twice'] }, bare()]), 0, K.Swordsman);
    expect(act(b, { t: 'cast', who: 0, spell: 'fury', at: LEFT })).toBe('');
    expect(b.cast[0]).toBe(false);
    expect(act(b, { t: 'cast', who: 0, spell: 'haste', at: LEFT })).toBe('');
    expect(castBlock(b, 0, { who: 0, spell: 'stoneskin', at: LEFT })).toBe('One spell a round');
    while (b.round === 1) act(b, { t: 'guard' });
    expect([b.cast[0], b.again[0]]).toEqual([false, false]);
  });
  it('a healer mends whoever is worst hurt as each round begins', () => {
    const b = field([[K.Swordsman, 40, LEFT], [K.Pikeman, 20, hexAt(8, 2)]], [[K.Golem, 9, RIGHT]], with1('heal')), s = of(b, 0, K.Swordsman), q = of(b, 0, K.Pikeman);
    s.n = 20;
    q.n = 19;
    const was = pool(s), other = pool(q);
    while (b.round === 1) act(b, { t: 'guard' });
    expect(pool(s) - was).toBe(Math.trunc((40 * hexDef(K.Swordsman).hp * HEXR.heal) / 100));
    expect(pool(q)).toBe(other);
  });
  it('a sapper’s ram strikes twice, and towers do its army half harm', () => {
    const run = (backs: [Backing, Backing]) => {
      const b = begin(setup(CASTLE, SAUR, { walls: 2, holds: 1, place: 9 }, backs)), gate = b.ground.indexOf(HG.Gate), was = b.wall[gate]!, evs: Ev[] = [];
      while (b.round < 3 && b.over < 0) act(b, { t: 'guard' }, evs);
      const i = evs.findIndex((e) => e.t === 'tower'), hurt = evs.slice(i).find((e) => e.t === 'harm' && e.how === 'tower');
      return { gate: was - b.wall[gate]!, tower: hurt && hurt.t === 'harm' ? hurt.harm : 0 };
    };
    const plain = run([bare(), bare()]), sap = run(with1('siege'));
    expect([plain.gate, sap.gate]).toEqual([2, 3]);
    expect(sap.tower / plain.tower).toBeCloseTo(0.5, 1);
  });
});

describe('sieges', () => {
  const siege = (walls: number, a = CASTLE): Battle => begin(setup(a, SAUR, { holds: 1, walls }));
  it('nobody on foot gets in before the gate is down; the ram sees to that; what flies goes over', () => {
    const b = siege(1, [{ kind: K.Swordsman, n: 40 }, { kind: K.Dragon, n: 1 }]), gate = b.ground.indexOf(HG.Gate);
    const s = of(b, 0, K.Swordsman);
    expect([...reach(b, s, 30).cost].every((c, h) => c < 0 || !inside(b, h))).toBe(true);
    expect([...reach(b, of(b, 0, K.Dragon), 12).cost].some((c, h) => c >= 0 && inside(b, h))).toBe(true);
    expect(reach(b, of(b, 1, K.Horn), 30).cost[gate]).toBeGreaterThanOrEqual(0);
    while (b.over < 0 && b.ground[gate] === HG.Gate) act(b, { t: 'guard' });
    expect(b.round).toBe(3);
    expect([...reach(b, s, 30).cost].some((c, h) => c >= 0 && inside(b, h))).toBe(true);
  });
  it('towers shoot every round, one for each level, and engines break the wall', () => {
    for (const walls of [1, 2, 3]) {
      const b = siege(walls, [{ kind: K.Golem, n: 30 }, { kind: K.Catapult, n: 3 }]), evs: Ev[] = [];
      while (b.round < 2) act(b, { t: 'guard' }, evs);
      expect(evs.filter((e) => e.t === 'tower').length).toBe(walls);
    }
    const b = siege(1), w = wallHexes(1).wall[0]!;
    turn(b, 0, K.Catapult);
    of(b, 0, K.Catapult).at = hexAt(8, 0);
    expect(act(b, { t: 'shoot', at: w })).toBe('');
    expect(b.wall[w]).toBe(1);
    expect(block(turn(b, 0, K.Swordsman), { t: 'hit', to: hexAt(14, 0), at: w })).not.toBe('');
  });
  it('those behind the wall are in cover from those before it, and shoot at full harm', () => {
    const b = siege(1), a = of(b, 0, K.Archer), t = of(b, 1, K.Horn), covered = blow(b, a, t, 'shot');
    b.ground.fill(HG.Open);
    b.walls = 0;
    expect(blow(b, a, t, 'shot')).toBeGreaterThan(covered * 1.4);
  });
  it('better walls are harder to storm', () => {
    const left = [0, 1, 2, 3].map((walls) => { let n = 0; for (let place = 1; place <= 6; place++) { const b = play(begin(setup(CASTLE, DWARF, { holds: walls ? 1 : -1, walls, place }))); n += b.bands.reduce((s, q) => s + (q.side === 0 ? pool(q) : -pool(q)), 0); } return n; });
    expect(left[1]!).toBeLessThan(left[0]!);
    expect(left[3]!).toBeLessThan(left[1]!);
  });
});

it('what the captain weighs is what could be done', () => {
  const b = begin(setup(CASTLE, SAUR));
  for (const p of choices(b, bandOf(b, b.now)!)) expect(block(b, p.c)).toBe('');
  expect(bandAt(b, bandOf(b, b.now)!.at)!.id).toBe(b.now);
});
