// A soaking wet, lost Mochi (action 'wandering-lost'), in Mochi's rig coordinates (240×400, floor at y≈392): it
// walks in looking left and right, stops, trembles softly, then gives a small "meong...". Drops drip off its fur.
import React from 'react';
import { drips, meowCue, wanderingLostPose, type WanderingLostPose } from './wanderingLost';

const WATER = { fill: '#8EC5E8', edge: '#5E9CC6' } as const;
const MEOW_COLOR = '#7C8BC9';
const RIG_CENTER_X = 120;
const FLOOR_Y = 392;
/** Pivot of the trembling lean (rig y, around the middle of the body). */
const BODY_PIVOT_Y = 350;
/** Where the "meong..." appears: beside the head, upper right (rig px), and its size. */
const MEOW_X = 168;
const MEOW_Y = 160;
const MEOW_FONT_PX = 26;
/** The text sounds small and sad: written softly tilted down (degrees). */
const MEOW_TILT_DEG = 6;

function bodyTransform(pose: WanderingLostPose): string {
  const hunch = `translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(1 ${pose.scaleY}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
  return `rotate(${pose.tiltDeg} ${RIG_CENTER_X} ${BODY_PIVOT_Y}) ${hunch}`;
}

const Drips: React.FC<{ elapsed: number }> = ({ elapsed }) => (
  <g>
    {drips(elapsed).map((d, i) => (
      <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={WATER.fill} stroke={WATER.edge} strokeWidth={1.5} opacity={d.opacity} />
    ))}
  </g>
);

const Meow: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const cue = meowCue(elapsed);
  if (!cue.visible) return null;
  const y = MEOW_Y - cue.rise;
  return (
    <text
      x={MEOW_X}
      y={y}
      fontSize={MEOW_FONT_PX}
      fontFamily="Fredoka, sans-serif"
      fontWeight={600}
      fill={MEOW_COLOR}
      opacity={cue.opacity}
      transform={`rotate(${MEOW_TILT_DEG} ${MEOW_X} ${y})`}
    >
      meong...
    </text>
  );
};

interface MochiWanderingLostProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: WanderingLostPose) => React.ReactNode;
}

/** Wet Mochi wandering about lost: walking and looking around, trembling, then a small sad meow. */
export const MochiWanderingLost: React.FC<MochiWanderingLostProps> = ({ elapsed, renderMochi }) => {
  const pose = wanderingLostPose(elapsed);
  return (
    <g transform={`translate(${pose.x} 0)`}>
      <g transform={bodyTransform(pose)}>{renderMochi(pose)}</g>
      <Drips elapsed={elapsed} />
      <Meow elapsed={elapsed} />
    </g>
  );
};
