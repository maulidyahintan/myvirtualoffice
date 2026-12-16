// A child lying awake on its right side in bed (action 'lying-on-right-side'): the pillow under the head and the
// child's drawing laid down, rolling slowly from the tummy onto the right side.
import React from 'react';
import { PILLOW } from './SleepingInBed';
import { SLEEP_PILLOW } from './sleepMotion';
import { lyingOnSideTransform } from './lyingOnSideMotion';

export const LyingOnRightSide: React.FC<{ f: number; elapsed: number; children: React.ReactNode }> = ({ f, elapsed, children }) => (
  <g>
    <ellipse cx={SLEEP_PILLOW.x} cy={SLEEP_PILLOW.y} rx={SLEEP_PILLOW.halfWidth} ry={SLEEP_PILLOW.halfHeight} fill={PILLOW.base} stroke={PILLOW.shade} strokeWidth={4} />
    <g transform={lyingOnSideTransform(f, elapsed)}>{children}</g>
  </g>
);
