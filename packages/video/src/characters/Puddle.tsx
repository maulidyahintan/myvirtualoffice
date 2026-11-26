// A small rain puddle on the ground that Mochi hops over (action 'jumping-over-puddle'), in Mochi's rig
// coordinates (240×400, floor at y≈392). Mochi trots in from the left, jumps over it and looks back at it.
import React from 'react';
import { puddleJumpPose, puddleTailWag, type PuddleJumpPose } from './puddleJump';

const PUDDLE = { water: '#8EC5E8', edge: '#5E9CC6', shine: '#E4F3FC' } as const;
const FLOOR_Y = 392;
const PUDDLE_CENTER_X = 120;
const PUDDLE_RADIUS_X_PX = 50;
const PUDDLE_RADIUS_Y_PX = 9;
const PUDDLE_EDGE_PX = 2.5;
/** Slow ripple spreading over the water: one ring every 2 s at 30 fps, never wider than the puddle. */
const RIPPLE_PERIOD_FRAMES = 60;
const RIPPLE_MAX_SCALE = 0.8;
const RIPPLE_OPACITY = 0.6;
const SHINE_PATH = 'M92 389 Q104 386 116 388';
const SHINE_PX = 3;

/** Puddle drawn flat on the ground, with a soft highlight and a slow ripple. */
export const Puddle: React.FC<{ f: number }> = ({ f }) => {
  const ripple = (f % RIPPLE_PERIOD_FRAMES) / RIPPLE_PERIOD_FRAMES;
  return (
    <g>
      <ellipse cx={PUDDLE_CENTER_X} cy={FLOOR_Y} rx={PUDDLE_RADIUS_X_PX} ry={PUDDLE_RADIUS_Y_PX} fill={PUDDLE.water} stroke={PUDDLE.edge} strokeWidth={PUDDLE_EDGE_PX} />
      <ellipse
        cx={PUDDLE_CENTER_X}
        cy={FLOOR_Y}
        rx={PUDDLE_RADIUS_X_PX * RIPPLE_MAX_SCALE * ripple}
        ry={PUDDLE_RADIUS_Y_PX * RIPPLE_MAX_SCALE * ripple}
        fill="none"
        stroke={PUDDLE.shine}
        strokeWidth={PUDDLE_EDGE_PX}
        opacity={RIPPLE_OPACITY * (1 - ripple)}
      />
      <path d={SHINE_PATH} stroke={PUDDLE.shine} strokeWidth={SHINE_PX} fill="none" strokeLinecap="round" />
    </g>
  );
};

function bodyTransform(pose: PuddleJumpPose): string {
  return `translate(${pose.x} ${-pose.lift}) translate(120 ${FLOOR_Y}) scale(${pose.scaleX} ${pose.scaleY}) translate(-120 ${-FLOOR_Y})`;
}

interface MochiOverPuddleProps {
  f: number;
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose, with the given tail wag (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: PuddleJumpPose, tailWagDeg: number) => React.ReactNode;
}

/** Mochi trotting up to the puddle, hopping over it, landing and looking back at it. */
export const MochiOverPuddle: React.FC<MochiOverPuddleProps> = ({ f, elapsed, renderMochi }) => {
  const pose = puddleJumpPose(elapsed);
  return (
    <g>
      <Puddle f={f} />
      <g transform={bodyTransform(pose)}>{renderMochi(pose, puddleTailWag(elapsed))}</g>
    </g>
  );
};
