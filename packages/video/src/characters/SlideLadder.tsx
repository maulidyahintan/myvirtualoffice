// Picture for a child climbing a slide ladder (action 'climbing-slide-ladder'), in the child's rig coordinates:
// the tall ladder behind him with its platform on top, and the slide chute curving down to his right.
import React from 'react';
import { BACK_RAIL_X, FLOOR_Y, FRONT_RAIL_X, LADDER_RUNGS, RUNG_GAP_PX } from './climbingSlideLadder';

const RAIL = { base: '#E8574A', shade: '#B83A30' } as const;
const RUNG = { base: '#9AA6B2', shade: '#6F7B87' } as const;
const CHUTE = { base: '#F5C842', shade: '#D9A82A', light: '#FBE38C' } as const;
const PLATFORM = '#4A90C8';
const RAIL_WIDTH_PX = 12;
const RUNG_HEIGHT_PX = 9;
/** The rails stick up above the platform as a handrail (rig px). */
const HANDRAIL_PX = 56;
const PLATFORM_HEIGHT_PX = 14;
const PLATFORM_DEPTH_PX = 60;
/** The chute leaves the platform and lands on the ground this far to the right (rig px). */
const CHUTE_END_X = 520;
const CHUTE_WIDTH_PX = 34;
const CHUTE_RIM_PX = 8;

const PLATFORM_Y = FLOOR_Y - LADDER_RUNGS * RUNG_GAP_PX;

/** Path of the chute from the platform edge, curving down and flattening out near the ground. */
function chutePath(): string {
  const startX = FRONT_RAIL_X + PLATFORM_DEPTH_PX;
  const groundY = FLOOR_Y - CHUTE_WIDTH_PX / 2;
  return `M${startX} ${PLATFORM_Y} C${startX + 120} ${PLATFORM_Y + 40} ${CHUTE_END_X - 160} ${groundY} ${CHUTE_END_X} ${groundY}`;
}

/** The slide: chute and platform first, then the ladder rails and rungs (all behind the child). */
export const SlideLadder: React.FC = () => {
  const d = chutePath();
  const railTop = PLATFORM_Y - HANDRAIL_PX;
  const rungs = Array.from({ length: LADDER_RUNGS }, (_, i) => FLOOR_Y - (i + 1) * RUNG_GAP_PX);
  return (
    <g>
      <g fill="none" strokeLinecap="round">
        <path d={d} stroke={CHUTE.shade} strokeWidth={CHUTE_WIDTH_PX + CHUTE_RIM_PX} />
        <path d={d} stroke={CHUTE.base} strokeWidth={CHUTE_WIDTH_PX} />
        <path d={d} stroke={CHUTE.light} strokeWidth={CHUTE_WIDTH_PX / 4} opacity={0.8} />
      </g>
      <rect x={BACK_RAIL_X} y={PLATFORM_Y} width={FRONT_RAIL_X - BACK_RAIL_X + PLATFORM_DEPTH_PX} height={PLATFORM_HEIGHT_PX} rx={5} fill={PLATFORM} />
      {rungs.map((y) => (
        <rect key={y} x={BACK_RAIL_X} y={y} width={FRONT_RAIL_X - BACK_RAIL_X} height={RUNG_HEIGHT_PX} rx={4} fill={RUNG.base} stroke={RUNG.shade} strokeWidth={2} />
      ))}
      {[BACK_RAIL_X, FRONT_RAIL_X].map((x) => (
        <rect key={x} x={x - RAIL_WIDTH_PX / 2} y={railTop} width={RAIL_WIDTH_PX} height={FLOOR_Y - railTop} rx={RAIL_WIDTH_PX / 2} fill={RAIL.base} stroke={RAIL.shade} strokeWidth={2} />
      ))}
    </g>
  );
};
