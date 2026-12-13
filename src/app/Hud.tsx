// The panels around the battlefield: the left thumb runs the base, the right thumb runs the armies.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { TargetedPointerEvent } from 'preact';
import { FACTIONS, FRENZY, RULES, SKILLS, def, isRefinery, isTier } from '../sim/data';
import { K, O, TILE, type Kind } from '../sim/types';
import { EVERYONE, SIDES, SPEEDS, type AbilityInfo, type Match, type ResearchInfo, type SpawnInfo, type UpgradeInfo } from './match';
import { toyIcon } from './icons';
import { TEAM } from './toys';
import { UnitGuide } from './Guide';
import { MatchReport } from './Report';
import { setHints } from './hints';
import { sfx } from './sound';
import { SCHEME_LINES, SCHEME_NAMES } from '../ai/bot';

const HERO = FRENZY.heroGroup;

const clock = (ticks: number) => `${Math.floor(ticks / 600)}:${String(Math.floor((ticks % 600) / 10)).padStart(2, '0')}`;

/** How long a press must last to count as a hold, and the shortest real press a hold is believed for. */
const HOLD_MS = 480, HOLD_REAL_MS = 380;

/**
 * Tap and press-and-hold on one control. A hold may hand back a way to undo itself, for the case below where it
 * turns out the finger never held.
 */
function usePress(onTap: () => void, onHold?: () => void | (() => void)) {
  const timer = useRef<number>(0);
  const held = useRef(false);
  const undo = useRef<(() => void) | void>(undefined);
  const downAt = useRef<{ x: number; y: number; t: number } | null>(null);
  const clear = () => {
    window.clearTimeout(timer.current);
    timer.current = 0;
  };
  // A control that goes away while it is pressed never hears the finger lift: its hold must not fire after it.
  useEffect(() => clear, []);
  return {
    onPointerDown: (e: TargetedPointerEvent<HTMLElement>) => {
      held.current = false;
      undo.current = undefined;
      downAt.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      clear();
      if (onHold) {
        timer.current = window.setTimeout(() => {
          held.current = true;
          undo.current = onHold();
        }, HOLD_MS);
      }
    },
    onPointerUp: (e: TargetedPointerEvent<HTMLElement>) => {
      clear();
      const d = downAt.current;
      downAt.current = null;
      if (!d) return;
      const near = Math.hypot(e.clientX - d.x, e.clientY - d.y) < 24;
      if (held.current) {
        // A hold that the finger never made: when the phone stalls, the timer can fire before a quick tap's lift is
        // heard, and spammed taps became a hold nobody asked for (Kyle, Dec 12). The lift's own clock says how
        // long the press really was; a short one is a tap, and the hold is taken back.
        if (undo.current && e.timeStamp > 0 && d.t > 0 && e.timeStamp - d.t < HOLD_REAL_MS) {
          undo.current();
          if (near) onTap();
        }
        return;
      }
      if (near) onTap();
    },
    onPointerLeave: clear,
    onPointerCancel: clear,
    onContextMenu: (e: Event) => e.preventDefault(),
  };
}

export function UnitIcon({ kind, size = 22 }: { kind: number; size?: number }) {
  // Units and buildings show the toy itself; only research has a drawing of its own.
  if (kind < 100) return <img class="toy" src={toyIcon(kind)} width={size} height={size} alt="" draggable={false} />;
  const s = { width: size, height: size };
  const ink = '#3a2d20', steel = '#2c2c2c';
  switch (kind) {
    case K.Weapons:
      return <svg viewBox="0 0 24 24" {...s}><path d="M4 20 L15 9" stroke={steel} stroke-width="3.4" stroke-linecap="round" /><path d="M13 4 H20 V11 Z" fill="#d9463d" stroke={ink} stroke-linejoin="round" /><path d="M4 12 L8 16" stroke={ink} stroke-width="2" stroke-linecap="round" /></svg>;
    case K.Armour:
      return <svg viewBox="0 0 24 24" {...s}><path d="M12 2.5 L20.5 6 V12 C20.5 17 17 20.2 12 21.8 C7 20.2 3.5 17 3.5 12 V6 Z" fill="#8fa3b5" stroke={ink} stroke-linejoin="round" /><path d="M12 5.5 V18.6" stroke="#dfe7ee" stroke-width="2" /></svg>;
    case K.Claws:
      return <svg viewBox="0 0 24 24" {...s}><path d="M5 4 Q9 12 6 20 M11 3 Q15 12 12 21 M17 4 Q21 12 18 20" stroke="#d9463d" stroke-width="2.6" fill="none" stroke-linecap="round" /><path d="M5 4 Q9 12 6 20 M11 3 Q15 12 12 21 M17 4 Q21 12 18 20" stroke={ink} stroke-width="0.6" fill="none" stroke-linecap="round" /></svg>;
    case K.Muster:
      return <svg viewBox="0 0 24 24" {...s}><path d="M4 12 H13 M4 7 H10 M4 17 H10" stroke={ink} stroke-width="2.2" stroke-linecap="round" /><path d="M12 5 L20 12 L12 19 Z" fill="#58c04a" stroke={ink} stroke-linejoin="round" /></svg>;
    case K.Haul:
      // A stack of Blocks with more on the way up.
      return <svg viewBox="0 0 24 24" {...s}><rect x="3" y="13" width="8" height="8" fill="#d9463d" stroke={ink} stroke-width="1.3" /><rect x="11" y="13" width="8" height="8" fill="#3f7fd0" stroke={ink} stroke-width="1.3" /><rect x="7" y="5" width="8" height="8" fill="#f2c230" stroke={ink} stroke-width="1.3" /><path d="M20 10 V3 M17 5.6 L20 2.6 L23 5.6" stroke="#2f8a2a" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>;
    case K.Might:
      // The hero's star, with an edge to it.
      return <svg viewBox="0 0 24 24" {...s}><path d="M12 2 L14.6 8.6 L21.6 9 L16.2 13.5 L18 20.4 L12 16.6 L6 20.4 L7.8 13.5 L2.4 9 L9.4 8.6 Z" fill="#f7c531" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M9 13 L15 7" stroke="#d9463d" stroke-width="2.4" stroke-linecap="round" /></svg>;
    case K.Grit:
      // A heart behind a shield's rim.
      return <svg viewBox="0 0 24 24" {...s}><path d="M12 21 C4 15.5 2.5 11 4.2 7.4 C5.8 4.2 10 4 12 7.2 C14 4 18.2 4.2 19.8 7.4 C21.5 11 20 15.5 12 21 Z" fill="#e0564c" stroke={ink} stroke-width="1.5" stroke-linejoin="round" /><path d="M12 9.5 V15.5 M9 12.5 H15" stroke="#fff3e6" stroke-width="2.2" stroke-linecap="round" /></svg>;
    case K.Tempo:
      // A stopwatch.
      return <svg viewBox="0 0 24 24" {...s}><circle cx="12" cy="13.5" r="8" fill="#f8f1dc" stroke={ink} stroke-width="1.6" /><path d="M10 2.5 H14 M12 2.5 V5.5 M18.6 6.4 L20.2 4.8" stroke={ink} stroke-width="1.8" stroke-linecap="round" /><path d="M12 13.5 V8.6 M12 13.5 L15.6 15.6" stroke="#2f8df0" stroke-width="2.1" stroke-linecap="round" /></svg>;
    case K.Hide:
      return <svg viewBox="0 0 24 24" {...s}><path d="M12 2.5 L20.5 6 V12 C20.5 17 17 20.2 12 21.8 C7 20.2 3.5 17 3.5 12 V6 Z" fill="#8a9a5b" stroke={ink} stroke-linejoin="round" /><path d="M7 9 Q9.5 7 12 9 Q14.5 7 17 9 M7 13 Q9.5 11 12 13 Q14.5 11 17 13 M9 17 Q10.5 15.4 12 17 Q13.5 15.4 15 17" stroke="#dfe7c0" stroke-width="1.4" fill="none" /></svg>;
    // Classic's other research: a drawing each, as different from the others as can be at this size.
    case K.TierG:
    case K.TierD:
      // Three stars on a ribbon: one for each tier.
      return <svg viewBox="0 0 24 24" {...s}><path d="M2 8 H22 V17 H2 Z" fill={kind === K.TierG ? '#4f9a3f' : '#c8746a'} stroke={ink} stroke-width="1.3" stroke-linejoin="round" /><path d="M6.5 9.6 L7.3 11.6 L9.4 11.7 L7.8 13 L8.3 15.1 L6.5 13.9 L4.7 15.1 L5.2 13 L3.6 11.7 L5.7 11.6 Z M12 9.6 L12.8 11.6 L14.9 11.7 L13.3 13 L13.8 15.1 L12 13.9 L10.2 15.1 L10.7 13 L9.1 11.7 L11.2 11.6 Z M17.5 9.6 L18.3 11.6 L20.4 11.7 L18.8 13 L19.3 15.1 L17.5 13.9 L15.7 15.1 L16.2 13 L14.6 11.7 L16.7 11.6 Z" fill="#f8f1dc" stroke={ink} stroke-width="0.6" stroke-linejoin="round" /><path d="M5 17 V22 L8 20 L11 22 V17 M13 17 V22 L16 20 L19 22 V17" fill="none" stroke={ink} stroke-width="1.2" stroke-linejoin="round" /></svg>;
    case K.Engines:
      // A cog with an arrow through it.
      return <svg viewBox="0 0 24 24" {...s}><path d="M10 3 H14 L14.6 5.6 L17 4.4 L19.6 7 L18.4 9.4 L21 10 V14 L18.4 14.6 L19.6 17 L17 19.6 L14.6 18.4 L14 21 H10 L9.4 18.4 L7 19.6 L4.4 17 L5.6 14.6 L3 14 V10 L5.6 9.4 L4.4 7 L7 4.4 L9.4 5.6 Z" fill="#8fa3b5" stroke={ink} stroke-width="1.3" stroke-linejoin="round" /><circle cx="12" cy="12" r="3.2" fill="#f8f1dc" stroke={ink} stroke-width="1.2" /><path d="M9 12 H15 M13 10 L15 12 L13 14" stroke="#d9463d" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>;
    case K.Sidearms:
      // A pistol.
      return <svg viewBox="0 0 24 24" {...s}><path d="M2.5 6 H20 V10.5 H13 L12 13 H9 L7.5 20 H3 L5.5 10.5 H2.5 Z" fill="#5d6b78" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M20 7.5 H22.5" stroke={steel} stroke-width="2" stroke-linecap="round" /><path d="M9.5 10.5 Q11.5 13.5 13 10.5" fill="none" stroke={ink} stroke-width="1.1" /></svg>;
    case K.Plate:
      // Riveted plate, two sheets thick.
      return <svg viewBox="0 0 24 24" {...s}><path d="M6 3 H21 V17 H6 Z" fill="#6f7f8d" stroke={ink} stroke-width="1.3" stroke-linejoin="round" /><path d="M3 7 H18 V21 H3 Z" fill="#a7b6c3" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><circle cx="5.6" cy="9.6" r="1" fill={ink} /><circle cx="15.4" cy="9.6" r="1" fill={ink} /><circle cx="5.6" cy="18.4" r="1" fill={ink} /><circle cx="15.4" cy="18.4" r="1" fill={ink} /></svg>;
    case K.Rockets:
      // A rocket on its way.
      return <svg viewBox="0 0 24 24" {...s}><path d="M21 3 C15 3.5 10.5 7 8 12 L12 16 C17 13.5 20.5 9 21 3 Z" fill="#e8e2d0" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M8 12 L4 12.5 L7 9 Z M12 16 L11.5 20 L15 17 Z" fill="#d9463d" stroke={ink} stroke-width="1.1" stroke-linejoin="round" /><circle cx="15.5" cy="8.5" r="1.8" fill="#6fb3e0" stroke={ink} stroke-width="1" /><path d="M7.5 16.5 L3 21 M5.5 14.5 L3.5 16.5 M9.5 18.5 L7.5 20.5" stroke="#f28a1e" stroke-width="1.8" stroke-linecap="round" /></svg>;
    case K.Legs:
      // A thick leg, mid-stride.
      return <svg viewBox="0 0 24 24" {...s}><path d="M7 2.5 H16 C17 8 15.5 11 14 13 L15 18 H20 V21.5 H9 L8.5 14 C6.5 11 6 7 7 2.5 Z" fill="#8a9a5b" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M11.5 21.5 V19.5 M14.5 21.5 V19.5 M17.5 21.5 V19.5" stroke={ink} stroke-width="1.1" /><path d="M2 9 H5 M1.5 13 H5.5 M2.5 17 H6" stroke={ink} stroke-width="1.4" stroke-linecap="round" /></svg>;
    case K.Teeth:
      // A row of pointed teeth in a gum.
      return <svg viewBox="0 0 24 24" {...s}><path d="M2 6 Q12 2 22 6 V11 H2 Z" fill="#d97b7b" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M3 11 L5.5 19 L8 11 L10.5 20.5 L13 11 L15.5 20.5 L18 11 L20 19 L21.5 11 Z" fill="#fbf6e6" stroke={ink} stroke-width="1.2" stroke-linejoin="round" /></svg>;
    case K.Jaws:
      // A great jaw, open.
      return <svg viewBox="0 0 24 24" {...s}><path d="M2 4 H14 C19 4 22 7 22 11 L3 11 Z" fill="#7cae5a" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M3 14 L21 13 C21 18 17 21 12 21 H2 Z" fill="#7cae5a" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M5 11 L6.2 13 L7.5 11 L8.8 13 L10 11 L11.3 13 L12.5 11 L13.8 13 L15 11 M6 14 L7 12.4 L8.2 13.9 L9.4 12.3 L10.6 13.8 L11.8 12.2 L13 13.6" fill="#fbf6e6" stroke={ink} stroke-width="0.9" stroke-linejoin="round" /><circle cx="16.5" cy="7.5" r="1.2" fill={ink} /></svg>;
    case K.Talons:
      // A clawed foot, reaching down.
      return <svg viewBox="0 0 24 24" {...s}><path d="M9 2 H15 V8 C18 9 20 11 20.5 14 L21 20.5 L17.5 15.5 C16.5 13.5 15.5 13 14 13 L13.5 21.5 L11 14 L8.5 21.5 L9.5 13 C8 13 7 13.5 6 15.5 L3 20.5 L3.5 14 C4 11 6 9 9 8 Z" fill="#c8746a" stroke={ink} stroke-width="1.3" stroke-linejoin="round" /></svg>;
    case K.LongRifles:
      // A long barrel with a scope on it.
      return <svg viewBox="0 0 24 24" {...s}><path d="M2 14 H22" stroke={steel} stroke-width="2.4" stroke-linecap="round" /><path d="M3 14 L3 18 L8 18 L10 14" fill="#9a6a3a" stroke={ink} stroke-width="1.2" stroke-linejoin="round" /><rect x="9" y="8.5" width="7" height="3" rx="1.5" fill="#5d6b78" stroke={ink} stroke-width="1" /><path d="M11 11.5 V14 M14 11.5 V14" stroke={ink} stroke-width="1.2" /></svg>;
    case K.Helmets:
      // A soldier's tin helmet, with its strap.
      return <svg viewBox="0 0 24 24" {...s}><path d="M3.5 15 C3.5 8.5 7.5 5 12 5 C16.5 5 20.5 8.5 20.5 15 Z" fill="#6b7a3a" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M1.5 15.5 H22.5" stroke={ink} stroke-width="2.6" stroke-linecap="round" /><path d="M7 16 Q12 22 17 16" stroke="#9a6a3a" stroke-width="1.5" fill="none" /><path d="M8 10 Q10 7.5 13 7.2" stroke="#a8b56b" stroke-width="1.5" fill="none" stroke-linecap="round" /></svg>;
    case K.BigLoads:
    case K.BigMouths: {
      // A load of Blocks heaped over the top: a basket for Workers, an open jaw for Gatherers.
      const blocks = <><rect x="5" y="4" width="6" height="6" fill="#f2c230" stroke={ink} stroke-width="1.1" /><rect x="11" y="3" width="6" height="6" fill="#d9463d" stroke={ink} stroke-width="1.1" /><rect x="8" y="8" width="6" height="6" fill="#3f7fd0" stroke={ink} stroke-width="1.1" /></>;
      return kind === K.BigLoads
        ? <svg viewBox="0 0 24 24" {...s}><path d="M3 12 H21 L18.5 21.5 H5.5 Z" fill="#b98a4e" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M6 15 H18 M7 18 H17" stroke={ink} stroke-width="0.9" />{blocks}</svg>
        : <svg viewBox="0 0 24 24" {...s}><path d="M2.5 13 Q12 9 21.5 13 L19 20 Q12 23 5 20 Z" fill="#7cae5a" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M6 13.5 L7 15.5 L8 13 L9.5 15.5 L11 12.5 L12.5 15.5 L14 12.5 L15.5 15.5 L17 13 L18 15.5" fill="#fff8e2" stroke={ink} stroke-width="0.8" />{blocks}</svg>;
    }
    case K.HeavyShells:
      // A big brass shell standing up.
      return <svg viewBox="0 0 24 24" {...s}><path d="M8 21 V10 C8 5.5 10 3 12 2 C14 3 16 5.5 16 10 V21 Z" fill="#d6a540" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M8 10 C8 5.5 10 3 12 2 C14 3 16 5.5 16 10 Z" fill="#8f8f8f" stroke={ink} stroke-width="1.2" stroke-linejoin="round" /><path d="M7 18 H17 M7 21 H17" stroke={ink} stroke-width="1.6" /></svg>;
    case K.Afterburners:
      // A nozzle throwing flame.
      return <svg viewBox="0 0 24 24" {...s}><path d="M14 8 H22 V16 H14 Z" fill="#5d6b78" stroke={ink} stroke-width="1.3" /><path d="M14 9 L2 12 L14 15 Z" fill="#f28a1e" stroke={ink} stroke-width="1.1" stroke-linejoin="round" /><path d="M14 10.5 L7 12 L14 13.5 Z" fill="#ffe066" /></svg>;
    case K.Concrete:
      // A slab of concrete blocks.
      return <svg viewBox="0 0 24 24" {...s}><rect x="2.5" y="5" width="19" height="15" fill="#a9a59b" stroke={ink} stroke-width="1.4" /><path d="M2.5 10 H21.5 M2.5 15 H21.5 M9 5 V10 M15 10 V15 M9 15 V20" stroke={ink} stroke-width="1.1" /></svg>;
    case K.FieldRepair:
      // A spanner over a red cross: patched up, men and machines.
      return <svg viewBox="0 0 24 24" {...s}><path d="M9.5 3 H14.5 V9.5 H21 V14.5 H14.5 V21 H9.5 V14.5 H3 V9.5 H9.5 Z" fill="#e0564c" stroke={ink} stroke-width="1.3" stroke-linejoin="round" /><path d="M6 19 L17 8" stroke={steel} stroke-width="3" stroke-linecap="round" /><circle cx="17.5" cy="7.5" r="3" fill="none" stroke={steel} stroke-width="2.2" /></svg>;
    case K.AcidSpit:
      // A drop of acid, bubbling.
      return <svg viewBox="0 0 24 24" {...s}><path d="M12 2.5 C15 8 18.5 11 18.5 15 C18.5 19 15.5 21.5 12 21.5 C8.5 21.5 5.5 19 5.5 15 C5.5 11 9 8 12 2.5 Z" fill="#9bd23a" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><circle cx="10" cy="15" r="1.6" fill="#e9f7c8" /><circle cx="13.5" cy="18" r="1.1" fill="#e9f7c8" /></svg>;
    case K.SwiftFeet:
      // A three-toed footprint, off at a run.
      return <svg viewBox="0 0 24 24" {...s}><ellipse cx="14" cy="15.5" rx="4" ry="4.5" fill="#8a9a5b" stroke={ink} stroke-width="1.3" /><path d="M11.5 12 L8.5 4.5 M14 11 V3 M16.5 12 L19.5 4.5" stroke="#8a9a5b" stroke-width="2.6" stroke-linecap="round" /><path d="M1.5 12 H5.5 M2.5 16 H7 M1.5 20 H6" stroke="#2f8a2a" stroke-width="1.6" stroke-linecap="round" /></svg>;
    case K.ThickSkulls:
      // A great domed head with a horn.
      return <svg viewBox="0 0 24 24" {...s}><path d="M3 19 C3 9 8 4.5 13.5 4.5 C18.5 4.5 21.5 8 21.5 12.5 V19 Z" fill="#c9b58a" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M6.5 11 Q10 6.5 15 7.5 M5 15 Q9.5 10.5 16 11.5" stroke="#8f7d55" stroke-width="1.2" fill="none" /><path d="M17 5 L20 1.5 L19.5 6.5" fill="#f8f1dc" stroke={ink} stroke-width="1" stroke-linejoin="round" /></svg>;
    case K.WideWings:
      // A wide, scalloped wing.
      return <svg viewBox="0 0 24 24" {...s}><path d="M12 7 L22.5 5 L20 11 L17.5 9.5 L16 14 L13.5 12 L12 17 L10.5 12 L8 14 L6.5 9.5 L4 11 L1.5 5 Z" fill="#c8746a" stroke={ink} stroke-width="1.3" stroke-linejoin="round" /></svg>;
    case K.HotRock:
      // A rock glowing with lava.
      return <svg viewBox="0 0 24 24" {...s}><path d="M3 18 L6 9 L11 5 L17 7 L21 13 L19 19 Z" fill="#5a4a3e" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M7 11 L11 13 L10 17 M12 9 L15 12 L17 11 M13 15 L16 16" stroke="#ff7a1a" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>;
    case K.Mending:
      // A leaf laid over a bandage.
      return <svg viewBox="0 0 24 24" {...s}><path d="M4 16 L16 4 L20 8 L8 20 Z" fill="#f1d3b0" stroke={ink} stroke-width="1.3" stroke-linejoin="round" /><rect x="9" y="9" width="6" height="6" transform="rotate(45 12 12)" fill="#fff8e2" stroke={ink} stroke-width="0.8" /><path d="M14 21 C14 15 17 12 22 11 C22 17 19 20 14 21 Z" fill="#58c04a" stroke={ink} stroke-width="1.1" stroke-linejoin="round" /><path d="M15 20 L20 13" stroke="#2f8a2a" stroke-width="0.9" /></svg>;
    default:
      return null;
  }
}

/** An egg, for the count of those waiting. */
function EggIcon() {
  return <svg viewBox="0 0 24 24" width="17" height="17"><ellipse cx="12" cy="13" rx="7.5" ry="9.5" fill="#f6efd9" stroke="#3a2d20" stroke-width="1.6" /><circle cx="9.5" cy="9.5" r="1.7" fill="#3fa23a" /><circle cx="14.5" cy="15" r="2.1" fill="#3fa23a" /></svg>;
}

function BlocksIcon() {
  return <svg viewBox="0 0 24 24" width="18" height="18"><rect x="2" y="11" width="9" height="9" fill="#d9463d" stroke="#3a2d20" /><rect x="12" y="11" width="9" height="9" fill="#3b78c9" stroke="#3a2d20" /><rect x="7" y="2" width="9" height="9" fill="#e9b730" stroke="#3a2d20" /></svg>;
}

function BatteryIcon({ size = 18 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size}><rect x="9.5" y="1.5" width="5" height="3" fill="#b9b9b9" stroke="#3a2d20" /><rect x="6" y="4" width="12" height="18" rx="2" fill="#2c2c2c" stroke="#3a2d20" /><rect x="6" y="4" width="12" height="7" rx="2" fill="#e08a1e" /><path d="M13.2 10.5 L10 15 H12.6 L11 19.5" stroke="#ffd24a" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg>;
}

/** What something costs: Blocks in ink, Batteries in blue. */
function Cost({ cost, gas }: { cost: number; gas: number }) {
  return <span class="cost">{cost}{gas > 0 && <i>{gas}</i>}</span>;
}

function TrainButton({ m, kind }: { m: Match; kind: Kind }) {
  const info = m.hud.value.train.find((t) => t.kind === kind)!;
  const d = def(kind);
  // A tap queues one; a press and hold keeps them coming; and a tap on one that keeps coming stops it. (It used to
  // take a second press and hold to stop, which nobody who started it by accident could guess: Kyle, Dec 12.)
  const press = usePress(
    () => (info.repeat ? m.setRepeat(kind, false) : info.ok ? m.train(kind) : m.alert(`why${kind}`, info.why, 'warn', undefined, undefined, 5)),
    () => {
      const was = m.repeating(kind);
      m.setRepeat(kind, !was);
      return () => m.setRepeat(kind, was);
    },
  );
  return (
    <button class={`tile ${info.ok ? '' : 'dim'} ${info.repeat ? 'rep' : ''}`} aria-label={`${d.madeAt === K.Nest ? 'Hatch' : 'Train'} ${d.name}`} data-kind={kind} {...press}>
      <UnitIcon kind={kind} size={28} />
      <span class="name">{d.short}{d.brood > 1 && <b class="brood"> ×{d.brood}</b>}</span>
      <Cost cost={d.cost} gas={d.gas} />
      {info.queued > 0 && <span class="badge">{info.queued}</span>}
      {info.repeat && <span class="loop">↻</span>}
      {info.queued > 0 && <span class="bar"><i style={{ width: `${Math.round(info.progress * 100)}%` }} /></span>}
    </button>
  );
}

function BuildButton({ m, kind }: { m: Match; kind: Kind }) {
  const info = m.hud.value.build.find((t) => t.kind === kind)!;
  const d = def(kind);
  const active = m.placing.value?.kind === kind;
  return (
    <button class={`tile ${info.ok ? '' : 'dim'} ${active ? 'on' : ''}`} aria-label={`Build ${d.name}`} data-kind={kind}
      onClick={() => (info.ok ? m.beginPlace(kind) : m.alert(`why${kind}`, info.why, 'warn', undefined, undefined, 5))}>
      <UnitIcon kind={kind} size={28} />
      <span class="name">{d.short}</span>
      <Cost cost={d.cost} gas={d.gas} />
    </button>
  );
}

/** One of Classic's research items on the Tech tab: its picture, how far it has been taken, and the price of the next level. */
function ResearchButton({ m, info }: { m: Match; info: ResearchInfo }) {
  const d = def(info.kind);
  const done = info.level >= info.max;
  // The tier's button is named for the tier it would bring: "Tier 2", then "Tier 3".
  const tier = isTier(info.kind);
  const name = tier ? `Tier ${Math.min(3, info.level + 2)}` : d.name;
  return (
    <button class={`tile up ${tier ? 'tier' : ''} ${done ? 'done' : ''} ${info.ok || done ? '' : 'dim'}`} aria-label={tier ? `Reach ${name}` : `Research ${d.name}`} data-kind={info.kind} data-level={info.level} title={info.blurb}
      onClick={() => (info.ok ? m.study(info.kind) : m.alert(`why${info.kind}`, done ? `${name}: ${info.blurb}` : info.why, done ? 'info' : 'warn', undefined, undefined, 5))}>
      <UnitIcon kind={info.kind} size={24} />
      <span class="name">{tier ? name : d.short}</span>
      <span class="cost">
        {info.max > 1 && <span class="pips" aria-hidden="true">{Array.from({ length: info.max }, (_, k) => <i key={k} class={k < info.level ? 'on' : ''} />)}</span>}
        {done ? <span class="price">Done</span> : <Cost cost={info.cost} gas={info.gas} />}
      </span>
      {info.progress >= 0 && <span class="bar"><i style={{ width: `${Math.round(info.progress * 100)}%` }} /></span>}
    </button>
  );
}

/** The Workers sheet: how many there are against the work for them, and recycling the spare ones. */
function CrewSheet({ m, onClose }: { m: Match; onClose: () => void }) {
  const h = m.hud.value;
  const F = FACTIONS[m.g.players[m.me]!.faction];
  const w = def(F.worker), hall = def(F.hall);
  const spare = Math.max(0, h.workers - h.work);
  const back = Math.trunc((w.cost * RULES.recycleRefund) / 100);
  return (
    <div class="pop crewsheet" role="dialog" aria-label={w.plural}>
      <p><b>{h.workers} {h.workers === 1 ? w.name : w.plural}</b>, work for {h.work}.{' '}
        A recycled {w.name} walks to the nearest {hall.name}, hands in its load and gives back {back} Blocks. Its supply is free at once.</p>
      <div class="trio">
        <button class="chip" disabled={h.workers < 1} onClick={() => m.recycle(1)}>Recycle 1</button>
        <button class="chip" disabled={spare < 1} onClick={() => { m.recycle(spare); onClose(); }}>{spare > 0 ? `Recycle ${spare} spare` : 'None spare'}</button>
        <button class="chip" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

/** A unit on Frenzy's Spawn tab: locked with its price, or in the mix, or left out of it. */
function SpawnButton({ m, info }: { m: Match; info: SpawnInfo }) {
  const d = def(info.kind);
  const label = !info.unlocked ? `Unlock ${d.plural}` : info.on ? `Stop making ${d.plural}` : `Make ${d.plural}`;
  return (
    <button class={`tile ${info.unlocked ? (info.on ? 'rep' : 'off') : 'locked'} ${info.ok || info.unlocked ? '' : 'dim'}`} aria-label={label} aria-pressed={info.unlocked ? info.on : undefined}
      data-kind={info.kind} onClick={() => m.spawnTap(info.kind)}>
      <UnitIcon kind={info.kind} size={28} />
      <span class="name">{d.short}{d.brood > 1 && <b class="brood"> ×{d.brood}</b>}</span>
      <span class="cost">{info.unlocked ? <span>{Math.round(info.seconds)} s</span> : <span class="lock">{info.price}</span>}</span>
      {info.on && <span class="loop">✓</span>}
      {info.progress >= 0 && <span class="bar"><i style={{ width: `${Math.round(info.progress * 100)}%` }} /></span>}
    </button>
  );
}

/** An upgrade on Frenzy's Tech tab: its picture, how far it has been taken, and what the next level costs. */
function UpgradeButton({ m, info }: { m: Match; info: UpgradeInfo }) {
  const d = def(info.kind);
  const done = info.level >= info.max;
  return (
    <button class={`tile up ${done ? 'done' : ''} ${info.ok || done ? '' : 'dim'}`} aria-label={`Buy ${d.name}`} data-kind={info.kind} data-level={info.level} title={info.blurb}
      onClick={() => (info.ok ? m.research(info.kind) : m.alert(`why${info.kind}`, info.why, 'warn', undefined, undefined, 5))}>
      <UnitIcon kind={info.kind} size={24} />
      <span class="name">{d.short}</span>
      <span class="cost">
        <span class="pips" aria-hidden="true">{Array.from({ length: info.max }, (_, i) => <i key={i} class={i < info.level ? 'on' : ''} />)}</span>
        <span class="price">{done ? 'top' : info.cost}</span>
      </span>
    </button>
  );
}

/** A picture for each ability: what it does, drawn small. */
function AbilityIcon({ hero, slot }: { hero: Kind; slot: number }) {
  const ink = '#3a2d20', s = { width: 22, height: 22 };
  if (hero === K.Captain) {
    if (slot === 0) return <svg viewBox="0 0 24 24" {...s}><ellipse cx="11" cy="14.5" rx="6.5" ry="7.5" fill="#3f7a35" stroke={ink} stroke-width="1.5" /><path d="M7 12 H15 M6.5 16 H15.5 M11 8 V21" stroke={ink} stroke-width="1" /><rect x="8.5" y="3" width="5" height="4.5" fill="#b9b9b9" stroke={ink} stroke-width="1.2" /><path d="M13.5 5 H18 V10" stroke={ink} stroke-width="1.6" fill="none" stroke-linecap="round" /></svg>;
    if (slot === 1) return <svg viewBox="0 0 24 24" {...s}><path d="M5 3 V22" stroke={ink} stroke-width="2.2" stroke-linecap="round" /><path d="M6 4 Q11 1.5 14 4 T21 4 V13 Q17 15.5 14 13 T6 13 Z" fill="#35c23b" stroke={ink} stroke-width="1.5" stroke-linejoin="round" /></svg>;
    return <svg viewBox="0 0 24 24" {...s}><circle cx="12" cy="12" r="8.5" fill="#f6d9d2" stroke="#b9382a" stroke-width="2" /><path d="M12 1.5 V8 M12 16 V22.5 M1.5 12 H8 M16 12 H22.5" stroke="#b9382a" stroke-width="2" stroke-linecap="round" /><circle cx="12" cy="12" r="2.2" fill="#b9382a" /></svg>;
  }
  if (slot === 0) return <svg viewBox="0 0 24 24" {...s}><path d="M3 19 Q9 3 21 8" stroke={ink} stroke-width="1.6" fill="none" stroke-dasharray="3 2.5" stroke-linecap="round" /><path d="M21 8 L14.5 7.5 L18 12.5 Z" fill="#d9463d" stroke={ink} stroke-linejoin="round" /><path d="M3 21 L6 15 M7 22 L9 17 M11 22 L12 18" stroke={ink} stroke-width="1.8" stroke-linecap="round" /></svg>;
  if (slot === 1) return <svg viewBox="0 0 24 24" {...s}><path d="M3 8 L9 10 V14 L3 16 Z" fill="#ffe45e" stroke={ink} stroke-width="1.4" stroke-linejoin="round" /><path d="M12 8.5 Q14 12 12 15.5 M15.5 6 Q19 12 15.5 18 M19 3.5 Q24 12 19 20.5" stroke={ink} stroke-width="1.8" fill="none" stroke-linecap="round" /></svg>;
  return <svg viewBox="0 0 24 24" {...s}>{[[7, 8], [17, 8], [12, 16]].map(([cx, cy]) => <ellipse key={`${cx}`} cx={cx} cy={cy} rx="4.2" ry="5.4" fill="#f8f1dc" stroke={ink} stroke-width="1.4" />)}<path d="M5 8 L7 6.5 L9 8.5 M15 8 L17 6.5 L19 8.5 M10 16 L12 14.5 L14 16.5" stroke={ink} stroke-width="1.1" fill="none" /></svg>;
}

function AbilityButton({ m, info, slot, hero }: { m: Match; info: AbilityInfo; slot: number; hero: Kind }) {
  const aiming = m.aim.value === slot;
  return (
    <button class={`ability ${aiming ? 'on' : ''} ${info.locked ? 'locked' : info.ready ? 'ready' : 'wait'}`} aria-label={info.name} aria-pressed={aiming}
      data-slot={slot} title={info.blurb} onClick={() => m.cast(slot)}>
      <AbilityIcon hero={hero} slot={slot} />
      <span class="name">{info.locked ? `Level ${info.level}` : info.short}</span>
      {!info.locked && info.wait > 0 && <span class="cool" style={{ height: `${Math.round(info.wait * 100)}%` }} />}
    </button>
  );
}

/** The hero's own button: tap to pick it up, tap twice to go to it. */
function HeroButton({ m }: { m: Match }) {
  const fz = m.hud.value.frenzy!;
  const h = fz.hero, last = useRef(0);
  const name = def(h.kind).name;
  const press = usePress(() => {
    const now = performance.now();
    if (!h.alive) m.alert('herodown2', `Your ${name} is down: back in ${h.back} s`, 'warn', undefined, undefined, 5);
    else if (now - last.current < 380) m.focusGroup(HERO);
    else m.selectGroup(HERO);
    last.current = now;
  });
  return (
    <button class={`group hero ${m.sel.value === HERO ? 'on' : ''} ${h.alive ? '' : 'down'}`} aria-label={`Your ${name}`} data-hero={h.alive ? 'up' : 'down'} {...press}>
      <UnitIcon kind={h.kind} size={34} />
      <span class="who"><b>{name}</b><i data-level={h.level}>{h.alive ? `level ${h.level}` : fz.sides[m.me]?.out ? 'out' : `back in ${h.back} s`}</i></span>
      <span class="xp"><i style={{ width: `${Math.round(h.xp * 100)}%` }} /></span>
      {h.alive && <span class="bar"><i style={{ width: `${Math.round(h.hp * 100)}%` }} class={h.hp < 0.35 ? 'low' : ''} /></span>}
    </button>
  );
}

function Mini({ m, canvasRef }: { m: Match; canvasRef: { current: HTMLCanvasElement | null } }) {
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const world = (e: TargetedPointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), box = m.miniRect();
    // A square map takes only the middle of the box: a touch either side of it means the nearest edge.
    const fx = Math.max(0, Math.min(1, ((e.clientX - r.left) / r.width - box.x) / box.w));
    return { x: fx * m.g.map.w * TILE, y: ((e.clientY - r.top) / r.height) * m.g.map.h * TILE };
  };
  return (
    <canvas class="mini" ref={canvasRef} width={272} height={136} aria-label="Minimap"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) d.moved = true;
        if (d.moved) {
          const w = world(e);
          m.lookAt(w.x, w.y);
        }
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (d && !d.moved) {
          const w = world(e);
          m.tapMini(w.x, w.y);
        }
      }}
      onPointerCancel={() => { drag.current = null; }}
    />
  );
}

function GroupButton({ m, i }: { m: Match; i: number }) {
  const gi = m.hud.value.groups[i];
  const last = useRef(0);
  // Classic: three armies, each with a hero at its head, and the Reserve, where new units wait at home.
  const classic = !m.frenzy, reserve = classic && i === RULES.reserve;
  const led = classic ? gi?.leader : undefined;
  const hire = classic && !reserve && !led && m.hud.value.hire?.army === i ? m.hud.value.hire : null;
  const empty = !gi || (gi.count === 0 && !(led && led.back === 0));
  const press = usePress(() => {
    const now = performance.now();
    // An army with no hero yet: a tap hires one. Any other empty group has nothing to order about: a tap on
    // it opens the organiser, to put something in it.
    if (empty && hire) {
      if (hire.ok) m.hireHero();
      else m.alert('whyhero', hire.why, 'warn', undefined, undefined, 5);
    } else if (empty) m.sheet.value = i;
    else if (now - last.current < 380) m.focusGroup(i);
    else m.selectGroup(i);
    last.current = now;
  }, () => { m.sheet.value = i; });
  const name = classic ? (reserve ? 'Reserve' : `Army ${i + 1}`) : `Group ${i + 1}`;
  return (
    <button class={`group ${m.sel.value === i || (classic && m.sel.value === EVERYONE && !empty) ? 'on' : ''} ${empty ? 'empty' : ''} ${gi?.hurt ? 'hurt' : ''} ${reserve ? 'reserve' : ''}`} aria-label={hire && empty ? `Hire a ${def(hire.kind).name} for Army ${i + 1}` : name} data-group={i} {...press}>
      <span class="num">{reserve ? 'R' : i + 1}</span>
      {led && (
        <span class={`lead ${led.back ? 'away' : ''}`} title={led.back ? `Back in ${led.back} s` : `Level ${led.lvl}`}>
          <UnitIcon kind={led.kind} size={18} /><b data-lead={i}>{led.back ? `${led.back}s` : `L${led.lvl}`}</b>
          {led.picks > 0 && <i class="pick" data-picks={led.picks} title="A skill to pick">★</i>}
        </span>
      )}
      {empty && hire ? <span class="none hire">Hire a {def(hire.kind).name} <Cost cost={hire.cost} gas={hire.gas} /></span>
        : empty && !led ? <span class="none">{reserve ? (m.hud.value.rally === i ? 'new units wait here' : 'the home guard') : classic ? 'no hero yet' : 'empty: tap to fill'}</span> : (
          <span class="mix">
            {gi!.kinds.map((k) => <span class="k" key={k.kind}><UnitIcon kind={k.kind} size={18} />{k.n}</span>)}
          </span>
        )}
      {m.hud.value.rally === i && <span class="rally" title="New units join this group">+new</span>}
      {!empty && <span class="bar"><i style={{ width: `${Math.round(gi!.hp * 100)}%` }} class={gi!.hp < 0.35 ? 'low' : ''} /></span>}
    </button>
  );
}

/** What is picked up in the organiser: one kind of unit from a group, or (kind 0) everyone in it. */
interface Picked { from: number; kind: number; n: number; all: boolean }

/**
 * The army organiser. All four groups side by side; tap the units you want, then the group they should
 * join. Opened by the Groups button, by a tap on an empty group, or by a press and hold on any group.
 */
function Organiser({ m }: { m: Match }) {
  // In Frenzy there are two army groups: the last is the hero's own, and the third would have no button.
  const ids = m.frenzy ? [0, 1] : [0, 1, 2, 3];
  const [picked, setPicked] = useState<Picked | null>(null);
  const outside = useRef(false);
  const open = m.sheet.value >= 0;
  useEffect(() => {
    if (!open) setPicked(null);
  }, [open]);
  if (!open) return null;
  const groups = m.hud.value.groups;
  const have = (from: number, kind: number) => {
    const gi = groups[from];
    if (!gi) return 0;
    return kind === 0 ? gi.count : gi.kinds.find((k) => k.kind === kind)?.n ?? 0;
  };
  const max = picked ? have(picked.from, picked.kind) : 0;
  const n = picked ? (picked.all ? max : Math.min(picked.n, max)) : 0;
  const live = picked !== null && max > 0;
  const close = () => { m.sheet.value = -1; };
  // A tap outside the sheet closes it, but only a tap that began there: the tap that opened the organiser
  // ends with a click too, and on a wide phone that click lands on the veil that has just appeared.
  const veil = {
    onPointerDown: (e: TargetedPointerEvent<HTMLElement>) => { outside.current = e.target === e.currentTarget; },
    onClick: (e: MouseEvent) => {
      if (outside.current && e.target === e.currentTarget) close();
      outside.current = false;
    },
  };
  const pick = (from: number, kind: number) => {
    if (picked && picked.from === from && picked.kind === kind) setPicked(null);
    else if (have(from, kind) > 0) setPicked({ from, kind, n: have(from, kind), all: true });
  };
  const drop = (to: number) => {
    if (!picked || !live || picked.from === to) return;
    m.assignPart(picked.from, to, picked.kind, picked.all ? max : n);
    m.sel.value = to;
    setPicked(null);
  };
  const set = (count: number) => picked && setPicked({ ...picked, n: Math.max(1, Math.min(max, count)), all: count >= max });
  const what = picked ? (picked.kind === 0 ? (n === 1 ? 'unit' : 'units') : n === 1 ? def(picked.kind).name : def(picked.kind).plural) : '';
  return (
    <div class="veil" {...veil}>
      <div class="sheet org">
        <div class="cards" style={{ gridTemplateColumns: `repeat(${ids.length}, minmax(0, 1fr))` }}>
          {ids.map((i) => {
            const gi = groups[i];
            const target = live && picked!.from !== i;
            const whole = live && picked!.from === i && picked!.kind === 0;
            return (
              <div key={i} class={`gcard ${target ? 'target' : ''} ${live && picked!.from === i ? 'from' : ''}`} data-card={i} onClick={() => drop(i)}>
                <button class={`ghead ${whole ? 'on' : ''}`} aria-label={target ? `Move them to ${m.groupName(i)}` : `Everyone in ${m.groupName(i)}`}
                  onClick={(e) => { if (!target) { e.stopPropagation(); pick(i, 0); } }}>
                  <b>{i + 1}</b>
                  <span>{target ? 'Move here' : gi && gi.count > 0 ? `all ${gi.count}` : 'empty'}</span>
                </button>
                {gi?.leader && (
                  <p class="gskills" data-skills={i}>
                    {def(gi.leader.kind).name}, level {gi.leader.lvl}{gi.leader.skills.length > 0 ? ': ' : ''}
                    {gi.leader.skills.map(([k, n]) => `${SKILLS[k]!.name}${n > 1 ? ` ${n}` : ''}`).join(', ')}
                  </p>
                )}
                <div class="gkinds">
                  {(gi?.kinds ?? []).map((k) => (
                    <button key={k.kind} class={`gk ${live && picked!.from === i && (picked!.kind === k.kind || picked!.kind === 0) ? 'on' : ''}`}
                      aria-label={`${k.n} ${k.n === 1 ? def(k.kind).name : def(k.kind).plural} in ${m.groupName(i)}`}
                      onClick={(e) => { if (!target) { e.stopPropagation(); pick(i, k.kind); } }}>
                      <UnitIcon kind={k.kind} size={24} />
                      <span>{k.n}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        {live ? (
          <div class="orow" data-row="picked">
            <button class="chip" aria-label="One fewer" disabled={n <= 1} onClick={() => set(n - 1)}>−</button>
            <b class="count" data-count={n}>{n}</b>
            <button class="chip" aria-label="One more" disabled={n >= max} onClick={() => set(n + 1)}>+</button>
            <button class={`chip ${!picked!.all && n === Math.ceil(max / 2) ? 'on' : ''}`} disabled={max < 2} onClick={() => set(Math.ceil(max / 2))}>Half</button>
            <button class={`chip ${picked!.all ? 'on' : ''}`} onClick={() => set(max)}>All</button>
            <span class="say">{what} from {m.groupName(picked!.from)}. Now tap the group {n === 1 ? 'it' : 'they'} should join.</span>
          </div>
        ) : (
          <div class="orow" data-row="hint">
            <span class="say">Tap the units you want, or a group's number for everyone in it. Then tap the group they should join.</span>
          </div>
        )}
        <div class="orow">
          <span class="say tight">New units join</span>
          {ids.map((i) => (
            <button key={i} class={`chip ${m.hud.value.rally === i ? 'on' : ''}`} aria-label={`New units join ${m.groupName(i)}`} onClick={() => m.setRally(i)}>{!m.frenzy && i === RULES.reserve ? 'R' : i + 1}</button>
          ))}
          <button class="chip done" onClick={close}>Done</button>
        </div>
      </div>
    </div>
  );
}

/** Sound on or off, remembered: the same switch on the menu and in the pause sheet. */
export function SoundSwitch() {
  const [on, setOn] = useState(sfx.on);
  return (
    <button class={`chip wide ${on ? 'on' : ''}`} aria-pressed={on} aria-label={on ? 'Sound on: tap to turn it off' : 'Sound off: tap to turn it on'}
      onClick={() => { sfx.set(!on); setOn(!on); }}>
      Sound: {on ? 'on' : 'off'}
    </button>
  );
}

export function Hud({ m, miniRef, onQuit, onAgain }: { m: Match; miniRef: { current: HTMLCanvasElement | null }; onQuit: () => void; onAgain: () => void }) {
  const [tab, setTab] = useState<'build' | 'train' | 'tech'>('train');
  // Classic's Tech tab is three pages, one a tier; it turns to a tier's page when that tier is reached.
  const [page, setPage] = useState(1);

  // What the Tech tab last said about an upgrade: the line under the grid.
  const [told, setTold] = useState(-1);
  // The Workers sheet, opened from their count on the top bar: where spare ones are recycled.
  const [crew, setCrew] = useState(false);
  const [guide, setGuide] = useState(false);
  const [report, setReport] = useState(false);
  const h = m.hud.value;
  const fz = h.frenzy;
  const mine = m.factions[0]!, theirs = m.factions[1]!, dino = mine === 'dino';
  const F = FACTIONS[mine];
  const placing = m.placing.value;
  const site = m.site.value ? m.g.byId.get(m.site.value) : undefined;
  const sel = m.sel.value;
  const over = m.over.value;
  const out = m.outcome.value;
  const aimed = fz && m.aim.value >= 0 ? fz.abilities[m.aim.value] : undefined;
  // Who a tap on the map will send: the selected group, or in Frenzy the hero and, with Follow on, the army.
  const anyone = h.groups.some((gi) => gi.count > 0 || gi.leader?.back === 0);
  const all = !fz && sel === EVERYONE;
  let who = all ? (anyone ? m.groupName(sel, true) : '') : sel >= 0 && ((h.groups[sel]?.count ?? 0) > 0 || h.groups[sel]?.leader?.back === 0) ? m.groupName(sel, true) : '';
  if (fz && sel === HERO) who = [fz.hero.alive ? def(fz.hero.kind).name : '', m.follow.value ? `Group ${h.rally + 1}` : ''].filter(Boolean).join(' and ');
  useEffect(() => {
    if (placing) setTab('build');
  }, [placing !== null]);
  // A tap on one of your Collectors, out on the map, opens what it sells.
  const asked = m.techAsk.value;
  useEffect(() => {
    if (asked > 0) setTab('tech');
  }, [asked]);
  useEffect(() => {
    setPage(h.tier);
  }, [h.tier]);
  // The first army whose hero, standing, has a skill to pick.
  const asks = fz ? -1 : h.groups.findIndex((gi) => gi.leader !== undefined && gi.leader.back === 0 && gi.leader.picks > 0 && gi.leader.offer !== null);
  const asking = asks >= 0 ? h.groups[asks]!.leader! : undefined;
  // A pick put off stays away until that army's card is tapped, or its hero has another to pick.
  const askKey = asking ? `${asks}:${asking.lvl}:${asking.picks}` : '';
  const picking = asking !== undefined && m.skillLater.value !== askKey && over < 0;
  const capped = h.supply >= h.cap;
  // Shown beside the clock whenever the match is not running at its normal speed.
  const pace = m.speed.value === 1 ? undefined : SPEEDS.find((sp) => sp.value === m.speed.value);
  return (
    <div class="hud">
      <div class="top">
        <span class="stat"><BlocksIcon /> <b data-stat="blocks">{h.blocks}</b>
          {fz && <span class={`gain ${fz.collectors < 2 ? 'bad' : ''}`} data-stat="income" title={`${fz.collectors} of 2 Collectors standing`}>+{fz.income}</span>}
          {!fz && h.flags > 0 && <span class="gain" data-stat="flags" title={`${h.flags} ${h.flags === 1 ? 'Watchtower flies' : 'Watchtowers fly'} your flag: ${h.flags * RULES.flagPay} Blocks every ${RULES.flagEvery / 10} seconds`}>⚑{h.flags}</span>}
        </span>
        {!fz && <span class="stat"><BatteryIcon /> <b data-stat="batteries">{h.gas}</b></span>}
        <span class={`stat ${capped ? 'bad' : ''}`}><span class="lbl">Supply</span> <b>{h.supply}/{h.cap}</b></span>
        {!fz && (
          <button class={`stat crew ${h.workers > h.work ? 'over' : ''} ${crew ? 'open' : ''}`} aria-label={`${def(F.worker).plural}: ${h.workers}, work for ${h.work}`} aria-expanded={crew}
            onClick={() => setCrew(!crew)}>
            <span class="lbl">{def(F.worker).plural}</span> <b data-stat="workers">{h.workers}/{h.work}</b><span class="caret" aria-hidden="true">▾</span>
          </button>
        )}
        {!fz && dino && <span class={`stat ${h.eggs >= h.eggMax && h.eggMax > 0 ? 'over' : ''}`} title="Eggs ready in your Nests"><EggIcon /> <b data-stat="eggs">{h.eggs}/{h.eggMax}</b></span>}
        {fz && <span class={`stat ${fz.hall < 0.35 ? 'bad' : ''}`}><span class="lbl">Base</span> <b data-stat="base">{Math.ceil(fz.hall * 100)}%</b></span>}
        {fz && (
          <span class={`stat middle ${fz.overtime ? 'hot' : ''}`} title="Who holds the Watchtower in the middle">
            <span class="lbl">Middle</span>
            <b data-stat="middle" style={{ color: fz.middle >= 0 ? TEAM[fz.middle]!.dark : undefined }}>{fz.middle === m.me ? 'Yours' : fz.middle >= 0 ? SIDES[fz.middle] : fz.middle === -1 ? 'Nobody' : '?'}</b>
          </span>
        )}
        {fz && (
          <span class="table" aria-label="Sides still in">
            {fz.sides.map((sd) => <i key={sd.id} class={sd.out ? 'out' : ''} style={{ background: TEAM[sd.id]!.fill }} title={`${SIDES[sd.id]}${sd.out ? ': out' : ''}`} />)}
          </span>
        )}
        <span class="clock">{pace && <span class="pace" title={pace.name}>{pace.label}</span>}{fz?.overtime && <span class="pace ot">Overtime</span>}{clock(h.tick)}</span>
        <button class="pause" aria-label="Pause" onClick={() => { m.paused.value = true; m.menu.value = true; }}>II</button>
      </div>

      {!fz && crew && <CrewSheet m={m} onClose={() => setCrew(false)} />}

      <div class="left">
        {fz ? (
          <div class="tabs two">
            <button class={tab !== 'tech' ? 'on' : ''} onClick={() => setTab('train')}>Spawn</button>
            <button class={tab === 'tech' ? 'on' : ''} onClick={() => setTab('tech')}>Tech</button>
          </div>
        ) : (
          <div class="tabs">
            <button class={tab === 'build' ? 'on' : ''} onClick={() => setTab('build')}>Build</button>
            <button class={tab === 'train' ? 'on' : ''} onClick={() => { setTab('train'); m.cancelPlace(); }}>{dino ? 'Hatch' : 'Train'}</button>
            <button class={tab === 'tech' ? 'on' : ''} onClick={() => { setTab('tech'); m.cancelPlace(); }}>Tech</button>
          </div>
        )}
        {fz ? (tab !== 'tech' ? (
          <div class="grid">
            {fz.spawn.map((sp) => <SpawnButton key={sp.kind} m={m} info={sp} />)}
          </div>
        ) : (
          <div class="grid ups" onPointerDown={(e) => {
            const k = Number((e.target as HTMLElement).closest('button')?.getAttribute('data-kind') ?? -1);
            if (k >= 0) setTold(k);
          }}>
            {fz.upgrades.map((u) => <UpgradeButton key={u.kind} m={m} info={u} />)}
            <p class="note" data-note="tech">{fz.collectors === 0 ? 'Both Collectors are down: nothing can be bought.'
              : fz.upgrades.find((u) => u.kind === told)?.blurb ?? 'Bought on the spot, at your Collectors.'}</p>
          </div>
        )) : tab === 'train' ? (
          <div class="grid">
            {h.train.map((t) => <TrainButton key={t.kind} m={m} kind={t.kind} />)}
          </div>
        ) : tab === 'build' ? (
          <div class="grid">
            {h.build.map((b) => <BuildButton key={b.kind} m={m} kind={b.kind} />)}
          </div>
        ) : (
          <div class="grid ups tech" data-page={page}>
            {h.research.filter((r) => r.tier === 0).map((r) => <ResearchButton key={r.kind} m={m} info={r} />)}
            {h.research.filter((r) => r.tier === page).map((r) => <ResearchButton key={r.kind} m={m} info={r} />)}
            {Array.from({ length: Math.max(0, 7 - h.research.filter((r) => r.tier === page).length) }, (_, k) => <span key={`blank${k}`} class="tile blank" aria-hidden="true" />)}
            <button class={`tile pager ${page > h.tier ? 'dim' : ''}`} aria-label={`Tier ${page} research. Show tier ${(page % 3) + 1}`} data-pager={page} onClick={() => setPage((page % 3) + 1)}>
              <span class="dots" aria-hidden="true">{[1, 2, 3].map((n) => <i key={n} class={`${n === page ? 'on' : ''} ${n <= h.tier ? 'have' : ''}`} />)}</span>
              <span class="name">Tier {page} ▸</span>
            </button>
          </div>
        )}
        <Mini m={m} canvasRef={miniRef} />
      </div>

      <div class={`right ${fz ? 'frenzy' : ''}`}>
        {fz && <HeroButton m={m} />}
        {fz && (
          <div class="abilities">
            {fz.abilities.map((a, i) => <AbilityButton key={a.name} m={m} info={a} slot={i} hero={fz.hero.kind} />)}
          </div>
        )}
        {(fz ? [0, 1] : [0, 1, 2, 3]).map((i) => <GroupButton key={i} m={m} i={i} />)}
        <div class={`orders ${fz ? '' : 'classic'}`}>
          {/* Classic has no Attack and Move to switch between: a tap sends an army to march and fight, and Fall back brings it home. */}
          {fz && <button class={m.mode.value === O.Attack ? 'on' : ''} aria-pressed={m.mode.value === O.Attack} title="Go there, fighting on the way" onClick={() => m.setMode(O.Attack)}>Attack</button>}
          {fz && <button class={m.mode.value === O.Move ? 'on' : ''} aria-pressed={m.mode.value === O.Move} title="Go there without stopping to fight" onClick={() => m.setMode(O.Move)}>Move</button>}
          {/* All picks up every army, the Reserve and the heroes at once (Kyle, Dec 12): the next tap sends everyone. */}
          {!fz && <button class={all ? 'on' : ''} aria-pressed={all} disabled={!anyone} aria-label="All" title="Every army, the Reserve and the heroes: the next tap sends everyone" onClick={() => m.selectGroup(EVERYONE)}>All</button>}
          {!fz && <button disabled={sel < 0} aria-label="Fall back" title="Back to your nearest base, without stopping to fight" onClick={() => m.fallBack()}>Fall back</button>}
          {!fz && <button disabled={sel < 0} aria-label="Hold" onClick={() => m.hold()}>Hold</button>}
          {!fz && <button class="wide" disabled={sel < 0 || sel >= RULES.reserve || (h.groups[RULES.reserve]?.count ?? 0) === 0} aria-label="Reinforce" title="Everyone in the Reserve joins this army" onClick={() => m.reinforce()}>Reinforce</button>}
          {fz && <button disabled={sel < 0} onClick={() => m.hold()}>Hold</button>}
          {fz
            ? <button class={m.follow.value ? 'on' : ''} aria-pressed={m.follow.value} aria-label="Follow" title="Your first group goes wherever the hero is sent" onClick={() => m.setFollow(!m.follow.value)}>Follow</button>
            : <button aria-label="Groups" onClick={() => { m.sheet.value = all ? 0 : Math.max(0, sel); }}>Groups</button>}
        </div>
      </div>

      <div class="toasts">
        {m.toasts.value.map((t) => (
          <button key={t.id} class={`toast ${t.kind}`} onClick={() => { if (t.x !== undefined && t.y !== undefined) m.lookAt(t.x, t.y); }}>{t.text}</button>
        ))}
      </div>

      {placing && (
        <div class="bar place">
          <button class="no" aria-label="Cancel placing" onClick={() => m.cancelPlace()}>✕</button>
          <span>{def(placing.kind).name}: {isRefinery(placing.kind) ? 'drag the outline onto a battery pack'
            : dino && placing.kind !== K.Nest ? 'goes on nesting ground; costs a Gatherer' : dino ? 'drag the outline; costs a Gatherer' : 'drag the outline, then build'}</span>
          <button class={`yes ${placing.ok ? '' : 'dim'}`} aria-label="Confirm build" onClick={() => m.confirmPlace()}>Build ✓</button>
        </div>
      )}
      {!placing && site && (
        <div class="bar place">
          <span>{def(site.kind).name} {dino ? 'growing' : 'under construction'}</span>
          <button class="no wide" onClick={() => m.cancelSite()}>Cancel it</button>
        </div>
      )}
      {aimed && (
        <div class="bar place">
          <button class="no" aria-label="Cancel aiming" onClick={() => { m.aim.value = -1; }}>✕</button>
          <span>{aimed.name}: tap the map inside the ring</span>
        </div>
      )}
      {picking && !aimed && !placing && !site && (
        <div class="bar place skill" role="group" aria-label={`Pick a skill for Army ${asks + 1}'s ${def(asking.kind).name}`} data-army={asks}>
          <div class="srow">
            <span class="ask"><UnitIcon kind={asking.kind} size={20} /> Army {asks + 1}'s {def(asking.kind).name}, level {asking.skills.reduce((n, [, t]) => n + t, 0) + 2}: pick a skill</span>
            <button class="no" aria-label="Pick later" onClick={() => { m.skillLater.value = askKey; }}>✕</button>
          </div>
          <div class="srow">
            {asking.offer!.map((sk, pick) => (
              <button key={sk} class="pick" data-skill={sk} onClick={() => m.pickSkill(asks, pick)}>
                <b>{SKILLS[sk]!.name}</b>
                <small>{SKILLS[sk]!.says}</small>
              </button>
            ))}
          </div>
        </div>
      )}
      {!picking && !aimed && !placing && !site && sel >= 0 && who !== '' && (
        <div class="hint">{who}: {fz ? `tap the map to ${m.mode.value === O.Move ? 'move there without stopping to fight' : 'go there, fighting on the way'}` : `tap the map or the minimap to send ${all ? 'them' : 'it'}. ${all ? 'They fight' : 'It fights'} what ${all ? 'they meet' : 'it meets'}`}</div>
      )}

      <Organiser m={m} />

      {m.hint.value && over < 0 && !m.menu.value && !aimed && !placing && !site && !picking && sel < 0 && (
        <div class="tip" role="note" aria-label="Hint" data-hint={m.hint.value.id}>
          <p>{m.hint.value.text}</p>
          <div class="hbtns">
            <button class="chip" onClick={() => m.hintDone()}>Got it</button>
            <button class="chip" onClick={() => { setHints(false); m.hint.value = null; }}>No more hints</button>
          </div>
        </div>
      )}

      {m.menu.value && over < 0 && guide && (
        <div class="veil">
          <UnitGuide frenzy={m.frenzy} me={m.g.players[m.me]!.faction} onBack={() => setGuide(false)} />
        </div>
      )}

      {m.menu.value && over < 0 && !guide && (
        <div class="veil">
          <div class="sheet">
            <h2>Paused</h2>
            <button class="chip wide" onClick={() => { m.menu.value = false; m.paused.value = false; }}>Resume</button>
            <div class="speeds" role="group" aria-label="Speed">
              <span class="lbl">Speed</span>
              {SPEEDS.map((sp) => (
                <button key={sp.value} class={`chip ${m.speed.value === sp.value ? 'on' : ''}`} aria-pressed={m.speed.value === sp.value} aria-label={sp.name} onClick={() => m.setSpeed(sp.value)}>{sp.label}</button>
              ))}
            </div>
            <div class="pair">
              <button class="chip wide" onClick={() => setGuide(true)}>Units</button>
              <SoundSwitch />
            </div>
            <button class="chip wide" onClick={onAgain}>Restart</button>
            <button class="chip wide" onClick={onQuit}>Quit to menu</button>
          </div>
        </div>
      )}

      {over >= 0 && fz && out && (
        <div class="veil">
          <div class="sheet end">
            <h1>{out.won ? 'Victory' : out.nobody ? 'Nobody wins' : out.place === 2 ? 'Second place' : out.place === 3 ? 'Third place' : 'First out'}</h1>
            <p>{out.won ? 'The last base standing is yours.' : out.nobody ? 'The last bases fell together.' : 'Your base is down.'} Round time {clock(m.g.tick)}.</p>
            <table>
              <tr><th></th><th>Hero</th><th>Felled</th><th>Lost</th><th></th></tr>
              {m.g.players.map((pl) => (
                <tr key={pl.id} data-side={pl.id}>
                  <td><i class="dot" style={{ background: TEAM[pl.id]!.fill }} />{pl.id === m.me ? 'You' : SIDES[pl.id]} <span class="faint">{FACTIONS[pl.faction].name}</span></td>
                  <td>level {Math.max(1, pl.heroLvl)}</td>
                  <td>{pl.stats.killedUnits}</td>
                  <td>{pl.stats.lostUnits}</td>
                  <td>{m.g.winner === pl.id ? 'Winner' : pl.out ? 'Out' : 'Still in'}</td>
                </tr>
              ))}
            </table>
            <p class="small">{m.rivals.map((b) => `${SIDES[b.p]} went for ${b.bent === 'swarm' ? 'numbers and upgrades' : b.bent === 'heavy' ? 'the heaviest units' : 'flyers'}`).join('; ')}.</p>
            <div class="trio">
              <button class="chip wide" onClick={() => setReport(true)}>Report</button>
              <button class="chip wide" onClick={onAgain}>Play again</button>
              <button class="chip wide" onClick={onQuit}>Menu</button>
            </div>
          </div>
        </div>
      )}

      {over >= 0 && !fz && m.bot && (
        <div class="veil">
          <div class="sheet end">
            <h1>{over === m.me ? 'Victory' : 'Defeat'}</h1>
            <p>{over === m.me ? (m.g.players[1 - m.me]!.out ? 'The opponent conceded.' : `Their last ${def(FACTIONS[theirs].hall).name} is down.`) : `Your last ${def(F.hall).name} is down.`} Match time {clock(m.g.tick)}.</p>
            <table>
              <tr><th></th><th>You</th><th>Opponent</th></tr>
              <tr><td>Units trained</td><td>{m.g.players[0]!.stats.trained}</td><td>{m.g.players[1]!.stats.trained}</td></tr>
              <tr><td>Units lost</td><td>{m.g.players[0]!.stats.lostUnits}</td><td>{m.g.players[1]!.stats.lostUnits}</td></tr>
              <tr><td>Buildings lost</td><td>{m.g.players[0]!.stats.lostBuildings}</td><td>{m.g.players[1]!.stats.lostBuildings}</td></tr>
              <tr><td>Blocks hauled</td><td>{m.g.players[0]!.stats.gathered}</td><td>{m.g.players[1]!.stats.gathered}</td></tr>
              <tr><td>Batteries hauled</td><td>{m.g.players[0]!.stats.gathered2}</td><td>{m.g.players[1]!.stats.gathered2}</td></tr>
            </table>
            <p class="small" data-scheme={m.bot.scheme}>The opponent&rsquo;s plan was <b>{SCHEME_NAMES[theirs][m.bot.scheme]}</b>: {SCHEME_LINES[theirs][m.bot.scheme]}.</p>
            <div class="trio">
              <button class="chip wide" onClick={() => setReport(true)}>Report</button>
              <button class="chip wide" onClick={onAgain}>Play again</button>
              <button class="chip wide" onClick={onQuit}>Menu</button>
            </div>
          </div>
        </div>
      )}

      {over >= 0 && report && (
        <div class="veil">
          <MatchReport m={m} onBack={() => setReport(false)} />
        </div>
      )}
    </div>
  );
}
