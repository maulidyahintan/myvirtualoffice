// A child asleep in bed (action 'sleeping-in-bed'): the child's drawing laid down on its right side, the head
// on a pillow, tucked in up to the chest under a blanket that rises and falls with slow breaths.
import React from 'react';
import { SLEEP_PILLOW, lyingTransform, sleepBlanketFold, sleepBlanketPath, sleepBreathLift } from './sleepMotion';

export const PILLOW ={ base: '#F6EEDC', shade: '#E2D4B8' } as const;
const BLANKET = { base: '#F2A7B5', shade: '#D98597', fold: '#FBD3DA', dots: '#FFF6E0' } as const;
/** Little dots printed on the blanket (rig px). */
const BLANKET_DOTS = [
  [60, 300],
  [110, 340],
  [150, 310],
  [190, 360],
  [80, 375],
  [170, 390],
];

export const SleepingInBed: React.FC<{ f: number; children: React.ReactNode }> = ({ f, children }) => {
  const lift = sleepBreathLift(f);
  const fold = sleepBlanketFold(lift);
  return (
    <g>
      <ellipse cx={SLEEP_PILLOW.x} cy={SLEEP_PILLOW.y} rx={SLEEP_PILLOW.halfWidth} ry={SLEEP_PILLOW.halfHeight} fill={PILLOW.base} stroke={PILLOW.shade} strokeWidth={4} />
      <g transform={lyingTransform(f)}>{children}</g>
      <path d={sleepBlanketPath(lift)} fill={BLANKET.base} stroke={BLANKET.shade} strokeWidth={4} strokeLinejoin="round" />
      {BLANKET_DOTS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={5} fill={BLANKET.dots} opacity={0.85} />
      ))}
      <rect x={fold.x} y={fold.y} width={fold.width} height={fold.height} rx={10} fill={BLANKET.fold} stroke={BLANKET.shade} strokeWidth={3} />
    </g>
  );
};
