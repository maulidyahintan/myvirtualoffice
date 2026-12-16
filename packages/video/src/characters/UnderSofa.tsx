// A small sofa Mochi runs to and slips under (action 'hiding-under-sofa'), drawn in Mochi's rig coordinates
// (240×400, floor at y≈392). The sofa stands to the left of Mochi's usual place; once Mochi is under it only
// the orange tail sticks out from the gap below the sofa and trembles gently.
import React from 'react';
import { peekingTailPath, sofaHidingPose, tailReach, type SofaHidingPose } from './sofaHiding';

/** Same soft teal as the sofa in the living-room background. */
const SOFA_COLOR = '#7FA6A0';
const SOFA_ARM_COLOR = '#6A918B';
const SOFA_SEAM_COLOR = '#5E827D';
const UNDER_SOFA_SHADOW = '#3E4F4C';
const SOFA_LEG_COLOR = '#8A5A3A';
const FLOOR_Y = 392;
const GAP_TOP_Y = 380;
const SKIRT_TOP_Y = 356;
const TAIL_OUTLINE_PX = 24;
const TAIL_FILL_PX = 18;
const RUN_SHADOW_RX = 70;
const RUN_SHADOW_RY = 8;
const RUN_SHADOW = 'rgba(0,0,0,0.12)';

/** Front view of the sofa; the dark gap under it hides whatever crawls beneath. */
export const Sofa: React.FC = () => (
  <g>
    <rect x={-150} y={170} width={340} height={130} rx={34} fill={SOFA_ARM_COLOR} />
    <rect x={-150} y={260} width={340} height={120} rx={24} fill={SOFA_COLOR} />
    <path d="M-130 300 L170 300 M20 262 L20 300" stroke={SOFA_SEAM_COLOR} strokeWidth={4} strokeLinecap="round" />
    <rect x={-180} y={230} width={60} height={150} rx={26} fill={SOFA_ARM_COLOR} />
    <rect x={160} y={230} width={60} height={150} rx={26} fill={SOFA_ARM_COLOR} />
    <rect x={-170} y={SKIRT_TOP_Y} width={380} height={GAP_TOP_Y - SKIRT_TOP_Y} rx={6} fill={SOFA_ARM_COLOR} />
    <rect x={-160} y={GAP_TOP_Y} width={350} height={FLOOR_Y - GAP_TOP_Y} fill={UNDER_SOFA_SHADOW} />
    <rect x={-166} y={GAP_TOP_Y} width={12} height={FLOOR_Y - GAP_TOP_Y} fill={SOFA_LEG_COLOR} />
    <rect x={190} y={GAP_TOP_Y} width={12} height={FLOOR_Y - GAP_TOP_Y} fill={SOFA_LEG_COLOR} />
  </g>
);

/** The tail sticking out from under the sofa. */
const PeekingTail: React.FC<{ f: number; reach: number; fur: string; stripe: string }> = ({ f, reach, fur, stripe }) => {
  const d = peekingTailPath(f, reach);
  return (
    <g>
      <path d={d} stroke={stripe} strokeWidth={TAIL_OUTLINE_PX} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={fur} strokeWidth={TAIL_FILL_PX} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

function bodyTransform(pose: SofaHidingPose): string {
  return `translate(${pose.x} ${-pose.lift}) translate(120 ${FLOOR_Y}) scale(${pose.scaleX} ${pose.scaleY}) translate(-120 ${-FLOOR_Y})`;
}

interface MochiUnderSofaProps {
  f: number;
  /** frames since the action started */
  elapsed: number;
  fur: string;
  stripe: string;
  /** draws the cat itself with the given leg phase (so this file doesn't depend on the Mochi rig) */
  renderMochi: (step: number | null) => React.ReactNode;
}

/** Mochi trotting to the sofa and hiding under it, until only the tail sticks out. */
export const MochiUnderSofa: React.FC<MochiUnderSofaProps> = ({ f, elapsed, fur, stripe, renderMochi }) => {
  const pose = sofaHidingPose(elapsed);
  const reach = tailReach(elapsed);
  return (
    <g>
      {pose.hidden ? null : (
        <>
          <ellipse cx={120 + pose.x} cy={FLOOR_Y} rx={RUN_SHADOW_RX * pose.scaleX} ry={RUN_SHADOW_RY} fill={RUN_SHADOW} />
          <g transform={bodyTransform(pose)}>{renderMochi(pose.step)}</g>
        </>
      )}
      <Sofa />
      {reach > 0 ? <PeekingTail f={f} reach={reach} fur={fur} stripe={stripe} /> : null}
    </g>
  );
};
