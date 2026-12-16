// A child performing the prayer seen from the side on a prayer mat, facing the qibla on the right, so standing,
// bowing, prostrating and sitting read clearly (the front view could only crouch). Drawn from salahMotion.
import React from 'react';
import type { ChildPalette } from './Mamas';
import { ProfileChild } from './ProfileChild';
import { salahSkeleton } from './salahMotion';

/** The prayer mat under the child (rig px). */
const MAT = { x: -10, width: 270, y: 386, height: 10 };

export const PrayingChild: React.FC<{ k: ChildPalette; id: string; elapsed: number; hasty: boolean }> = ({ k, id, elapsed, hasty }) => (
  <g>
    {/* prayer mat */}
    <rect x={MAT.x} y={MAT.y} width={MAT.width} height={MAT.height} rx={4} fill="#3F7D5C" />
    <rect x={MAT.x + 6} y={MAT.y + 2} width={MAT.width - 12} height={3} fill="#E8C766" opacity={0.8} />
    <ProfileChild k={k} id={id} skeleton={salahSkeleton(elapsed, hasty)} barefoot />
  </g>
);
