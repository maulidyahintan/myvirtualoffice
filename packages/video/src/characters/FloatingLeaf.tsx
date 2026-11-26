// A dry leaf drifting slowly in front of Mochi, who hops after it (action 'chasing-leaf').
// Drawn in Mochi's rig coordinates (240×400); the leaf sits behind the cat so the reaching paw overlaps it.
import React from 'react';
import { followX, leafPose } from './chasingLeaf';

const LEAF_FILL = '#D9893B';
const LEAF_OUTLINE = '#A35F22';
const LEAF_VEIN = '#8C4E1A';

/** A small dry autumn leaf with a stem and veins, centred on its own origin. */
export const DryLeaf: React.FC<{ x: number; y: number; rotate: number }> = ({ x, y, rotate }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
    <path d="M-20 0 Q-10 -13 6 -11 Q16 -8 20 0 Q16 8 6 11 Q-10 13 -20 0 Z" fill={LEAF_FILL} stroke={LEAF_OUTLINE} strokeWidth={2} strokeLinejoin="round" />
    <path d="M-20 0 L20 0 M-8 0 L-2 -8 M-8 0 L-2 8 M4 0 L10 -7 M4 0 L10 7" stroke={LEAF_VEIN} strokeWidth={1.5} fill="none" strokeLinecap="round" />
    <path d="M20 0 Q25 -1 28 -5" stroke={LEAF_VEIN} strokeWidth={2} fill="none" strokeLinecap="round" />
  </g>
);

interface MochiChasingLeafProps {
  /** frames since the action started */
  elapsed: number;
  /** Mochi itself, already hopping and reaching with its paw */
  children: React.ReactNode;
}

/** The drifting leaf and Mochi shuffling after it. */
export const MochiChasingLeaf: React.FC<MochiChasingLeafProps> = ({ elapsed, children }) => (
  <g>
    <DryLeaf {...leafPose(elapsed)} />
    <g transform={`translate(${followX(elapsed)} 0)`}>{children}</g>
  </g>
);
