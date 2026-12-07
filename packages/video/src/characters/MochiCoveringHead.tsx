// Mochi curled up with its tail wrapped round, covering its head with both front paws and now and then peeking out
// (action 'covering-head-with-paws'), in Mochi's rig coordinates (240×400, floor at y≈392).
import React from 'react';
import { coveringHeadPose, foreleg, type CoveringHeadPose, type Foreleg } from './coveringHead';

export interface CoveringColors {
  fur: string;
  stripe: string;
  belly: string;
  cheek: string;
  line: string;
}

const FLOOR_Y = 392;
const BODY_CENTER_X = 136;
/** Slow breathing of the curled body: this much bigger at most, one breath every BREATH_PERIOD frames (×2π). */
const BREATH_SCALE = 0.03;
const BREATH_PERIOD = 26;
/** Soft sway of the tail tip (rig px), slow. */
const TAIL_SWAY_PX = 5;
const TAIL_SWAY_PERIOD = 22;
/** Middle of the head before ducking (rig px) and the point it tilts around. */
const HEAD_X = 70;
const HEAD_Y = 336;
const HEAD_PIVOT_Y = 372;
/** Eyes: left and right (rig px). */
const LEFT_EYE_X = 52;
const RIGHT_EYE_X = 88;
const EYE_Y = 338;
/** Ears fold back flat as the paws come over (degrees). */
const EAR_FOLD_DEG = 40;
/** Fur outline and inner fur width of a front leg (rig px). */
const LEG_OUTLINE_PX = 24;
const LEG_FUR_PX = 18;
/** Size and tilt of a paw (rig px, degrees). */
const PAW_RX = 17;
const PAW_RY = 12;
const PAW_TILT_DEG = 20;

/** Curled body with the tail wrapped round the front, breathing slowly. */
const CurledBody: React.FC<{ f: number; colors: CoveringColors }> = ({ f, colors }) => {
  const breath = 1 + Math.sin(f / BREATH_PERIOD) * BREATH_SCALE;
  const sway = Math.sin(f / TAIL_SWAY_PERIOD) * TAIL_SWAY_PX;
  const tail = `M214 360 Q234 392 172 394 Q118 396 ${100 + sway} ${386 - sway}`;
  return (
    <g transform={`translate(${BODY_CENTER_X} ${FLOOR_Y}) scale(1 ${breath}) translate(${-BODY_CENTER_X} ${-FLOOR_Y})`}>
      <ellipse cx={BODY_CENTER_X} cy={352} rx={88} ry={42} fill={colors.fur} stroke={colors.stripe} strokeWidth={3} />
      <path d="M100 320 Q108 314 114 324 M140 316 Q148 310 154 320 M176 322 Q184 316 190 326" stroke={colors.stripe} strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d={tail} stroke={colors.stripe} strokeWidth={24} fill="none" strokeLinecap="round" />
      <path d={tail} stroke={colors.fur} strokeWidth={18} fill="none" strokeLinecap="round" />
    </g>
  );
};

/** Eyes squeezed shut, or the right one peeking out. */
const Eyes: React.FC<{ peekEyeOpen: boolean; line: string }> = ({ peekEyeOpen, line }) => (
  <g>
    <path d={`M${LEFT_EYE_X - 9} ${EYE_Y} q9 -6 18 0`} stroke={line} strokeWidth={4} fill="none" strokeLinecap="round" />
    {peekEyeOpen ? (
      <g>
        <ellipse cx={RIGHT_EYE_X} cy={EYE_Y} rx={8} ry={10} fill="#2E2626" />
        <circle cx={RIGHT_EYE_X + 3} cy={EYE_Y - 4} r={3} fill="#fff" />
      </g>
    ) : (
      <path d={`M${RIGHT_EYE_X - 9} ${EYE_Y} q9 -6 18 0`} stroke={line} strokeWidth={4} fill="none" strokeLinecap="round" />
    )}
  </g>
);

/** The head, ducked under the paws (and tilted up a little while peeking). */
const Head: React.FC<{ pose: CoveringHeadPose; colors: CoveringColors; faceless: boolean }> = ({ pose, colors, faceless }) => {
  const fold = pose.cover * EAR_FOLD_DEG;
  return (
    <g transform={`translate(0 ${pose.headDropPx}) rotate(${pose.headTiltDeg} ${HEAD_X} ${HEAD_PIVOT_Y})`}>
      <path d="M32 326 L38 280 L64 306 Z" transform={`rotate(${-fold} 46 318)`} fill={colors.fur} stroke={colors.stripe} strokeWidth={3} strokeLinejoin="round" />
      <path d="M108 324 L104 278 L78 304 Z" transform={`rotate(${fold} 94 316)`} fill={colors.fur} stroke={colors.stripe} strokeWidth={3} strokeLinejoin="round" />
      <ellipse cx={HEAD_X} cy={HEAD_Y} rx={46} ry={38} fill={colors.fur} stroke={colors.stripe} strokeWidth={3} />
      <ellipse cx={HEAD_X} cy={356} rx={21} ry={12} fill={colors.belly} />
      <ellipse cx={36} cy={350} rx={7} ry={4} fill={colors.cheek} opacity={0.5} />
      <ellipse cx={104} cy={350} rx={7} ry={4} fill={colors.cheek} opacity={0.5} />
      {faceless ? null : (
        <g>
          <Eyes peekEyeOpen={pose.peekEyeOpen} line={colors.line} />
          <path d="M65 350 L75 350 L70 356 Z" fill="#C0605A" />
        </g>
      )}
    </g>
  );
};

/** One front leg from the chest round the side of the head, ending in a soft paw. */
const Leg: React.FC<{ leg: Foreleg; mirror: boolean; colors: CoveringColors }> = ({ leg, mirror, colors }) => {
  const d = `M${leg.shoulder.x} ${leg.shoulder.y} Q${leg.bend.x} ${leg.bend.y} ${leg.paw.x} ${leg.paw.y}`;
  const tilt = mirror ? -PAW_TILT_DEG : PAW_TILT_DEG;
  return (
    <g>
      <path d={d} stroke={colors.stripe} strokeWidth={LEG_OUTLINE_PX} fill="none" strokeLinecap="round" />
      <path d={d} stroke={colors.fur} strokeWidth={LEG_FUR_PX} fill="none" strokeLinecap="round" />
      <ellipse cx={leg.paw.x} cy={leg.paw.y} rx={PAW_RX} ry={PAW_RY} transform={`rotate(${tilt} ${leg.paw.x} ${leg.paw.y})`} fill={colors.fur} stroke={colors.stripe} strokeWidth={3} />
    </g>
  );
};

interface MochiCoveringHeadProps {
  f: number;
  /** frames since the action started */
  elapsed: number;
  colors: CoveringColors;
  faceless: boolean;
}

/** Mochi curled up, both front paws over its head like an earthquake drill, peeking out now and then. */
export const MochiCoveringHead: React.FC<MochiCoveringHeadProps> = ({ f, elapsed, colors, faceless }) => {
  const pose = coveringHeadPose(elapsed);
  return (
    <g>
      <CurledBody f={f} colors={colors} />
      <Head pose={pose} colors={colors} faceless={faceless} />
      <Leg leg={foreleg('left', pose)} mirror={false} colors={colors} />
      <Leg leg={foreleg('right', pose)} mirror colors={colors} />
    </g>
  );
};
