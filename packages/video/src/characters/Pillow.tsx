// A big soft pillow on the bed that Mochi creeps behind (action 'hiding-behind-pillow'), in Mochi's rig
// coordinates (240×400, floor at y≈392). Once Mochi is behind it only the tail pokes up and sways gently.
import React from 'react';
import { pillowCreepPose, pillowTailRise, pillowTailSway, type PillowCreepPose } from './pillowHide';

const PILLOW = { fill: '#F6F1E7', line: '#CDBFA8', stripe: '#BFD3EA', shade: '#E7DECF' } as const;
const FLOOR_Y = 392;
/** Puffy pillow propped up on the bed; its top (about y 188) stays above the crouching cat's ears. */
const PILLOW_PATH = 'M-30 200 Q120 176 270 200 Q292 292 270 384 Q120 402 -30 384 Q-52 292 -30 200 Z';
const PILLOW_SHADE_PATH = 'M-18 360 Q120 378 258 360 Q258 376 250 380 Q120 394 -10 380 Q-18 376 -18 360 Z';
const PILLOW_STRIPES = ['M20 214 Q30 292 20 372', 'M220 214 Q210 292 220 372'];
const PILLOW_OUTLINE_PX = 4;
const PILLOW_STRIPE_PX = 10;

/** The tail rises from this hidden point behind the pillow. */
const TAIL_BASE = { x: 180, y: 300 } as const;
const TAIL_PATH = `M${TAIL_BASE.x} ${TAIL_BASE.y} Q222 200 192 116`;
const TAIL_TIP = { x: 192, y: 120, r: 14 } as const;
/** How far below its raised spot the tail starts, out of sight behind the pillow (rig px). */
const TAIL_HIDDEN_DROP_PX = 120;
const TAIL_OUTLINE_PX = 42;
const TAIL_FUR_PX = 34;
const TAIL_STRIPE_PX = 5;
const TAIL_STRIPES = ['M190 176 Q206 170 216 180', 'M188 148 Q202 142 212 152'];

export interface PillowTailColors {
  fur: string;
  stripe: string;
  tip: string;
}

/** Pillow drawn in front of Mochi. */
const Pillow: React.FC = () => (
  <g>
    <path d={PILLOW_PATH} fill={PILLOW.fill} stroke={PILLOW.line} strokeWidth={PILLOW_OUTLINE_PX} strokeLinejoin="round" />
    {PILLOW_STRIPES.map((d) => (
      <path key={d} d={d} stroke={PILLOW.stripe} strokeWidth={PILLOW_STRIPE_PX} fill="none" strokeLinecap="round" />
    ))}
    <path d={PILLOW_SHADE_PATH} fill={PILLOW.shade} />
  </g>
);

/** The tail sticking up over the pillow and swaying slowly; drawn behind the pillow. */
const PillowTail: React.FC<{ f: number; rise: number; colors: PillowTailColors }> = ({ f, rise, colors }) => (
  <g transform={`translate(0 ${(1 - rise) * TAIL_HIDDEN_DROP_PX}) rotate(${pillowTailSway(f)} ${TAIL_BASE.x} ${TAIL_BASE.y})`}>
    <path d={TAIL_PATH} stroke={colors.stripe} strokeWidth={TAIL_OUTLINE_PX} fill="none" strokeLinecap="round" />
    <path d={TAIL_PATH} stroke={colors.fur} strokeWidth={TAIL_FUR_PX} fill="none" strokeLinecap="round" />
    {TAIL_STRIPES.map((d) => (
      <path key={d} d={d} stroke={colors.stripe} strokeWidth={TAIL_STRIPE_PX} fill="none" strokeLinecap="round" />
    ))}
    <circle cx={TAIL_TIP.x} cy={TAIL_TIP.y} r={TAIL_TIP.r} fill={colors.tip} />
  </g>
);

function bodyTransform(pose: PillowCreepPose): string {
  return `translate(${pose.x} ${-pose.lift}) translate(120 ${FLOOR_Y}) scale(${pose.scaleX} ${pose.scaleY}) translate(-120 ${-FLOOR_Y})`;
}

interface MochiBehindPillowProps {
  f: number;
  /** frames since the action started */
  elapsed: number;
  colors: PillowTailColors;
  /** draws the cat itself with the given leg phase (so this file doesn't depend on the Mochi rig) */
  renderMochi: (step: number | null) => React.ReactNode;
}

/** Mochi creeping low behind the pillow, until only its tail pokes up over it. */
export const MochiBehindPillow: React.FC<MochiBehindPillowProps> = ({ f, elapsed, colors, renderMochi }) => {
  const pose = pillowCreepPose(elapsed);
  const rise = pillowTailRise(elapsed);
  return (
    <g>
      {pose.hidden ? null : <g transform={bodyTransform(pose)}>{renderMochi(pose.step)}</g>}
      {rise > 0 ? <PillowTail f={f} rise={rise} colors={colors} /> : null}
      <Pillow />
    </g>
  );
};
