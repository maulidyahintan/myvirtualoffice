import React, { useId } from 'react';
import { blanketOutline, type BlanketRig } from './shakingBlanket';

/** Same soft blue, dotted blanket as the one the child hides under. */
const COLORS = { base: '#7FB2D9', shade: '#5F93BF', dots: '#FFF3B0' } as const;
const DOT_SPACING_PX = 22;
const DOT_RADIUS_PX = 4;

/** The blanket held by its top corners and shaken out (drawn in front of the body, behind the hands). */
export const ShakenBlanket: React.FC<{ elapsed: number; rig: BlanketRig }> = ({ elapsed, rig }) => {
  const id = useId().replace(/:/g, '');
  const outline = blanketOutline(elapsed, rig);
  return (
    <g>
      <defs>
        <pattern id={`blanket-dots-${id}`} width={DOT_SPACING_PX} height={DOT_SPACING_PX} patternUnits="userSpaceOnUse">
          <rect width={DOT_SPACING_PX} height={DOT_SPACING_PX} fill={COLORS.base} />
          <circle cx={DOT_SPACING_PX / 2} cy={DOT_SPACING_PX / 2} r={DOT_RADIUS_PX} fill={COLORS.dots} opacity={0.8} />
        </pattern>
      </defs>
      <path d={outline} fill={`url(#blanket-dots-${id})`} stroke={COLORS.shade} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
};
