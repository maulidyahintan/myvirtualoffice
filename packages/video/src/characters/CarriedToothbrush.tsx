// Mochi proudly carrying Mamas's blue toothbrush crosswise in its mouth (action 'carrying-toothbrush-in-mouth'), in
// Mochi's rig coordinates (240×400, floor at y≈392): it struts in with its head held high and its tail upright.
import React from 'react';
import { carryingToothbrushPose, type CarryingToothbrushPose } from './carryingToothbrush';

/** Mamas's toothbrush colours (the same blue as in brushing-teeth). */
const BRUSH = { handle: '#5BB6E8', edge: '#3E8DBA', bristles: '#FFFFFF', bristleEdge: '#C9D6E0' } as const;
/** Where the brush is gripped: Mochi's mouth, in the head's coordinates (rig px). */
const MOUTH_X = 120;
const MOUTH_Y = 262;
/** The brush is held at a jaunty angle, the handle end a little higher (degrees). */
const BRUSH_TILT_DEG = -6;
/** Handle: from the bristle end (left of the mouth) to the handle end (right of the mouth), and its thickness (rig px). */
const HANDLE_LEFT_PX = -62;
const HANDLE_LENGTH_PX = 132;
const HANDLE_THICKNESS_PX = 10;
/** Bristle head at the left end, sticking up from the handle (rig px). */
const BRISTLES_WIDTH_PX = 26;
const BRISTLES_HEIGHT_PX = 11;
const BRISTLES_INSET_PX = 4;
/** Small stripe of fur over the handle where the teeth hold it, so it looks bitten (rig px). */
const BITE_RX_PX = 12;
const BITE_RY_PX = 7;

/** The toothbrush held crosswise in the mouth; drawn inside Mochi's head so it moves with it. */
export const ToothbrushInMouth: React.FC<{ fur: string; stripe: string }> = ({ fur, stripe }) => (
  <g transform={`translate(${MOUTH_X} ${MOUTH_Y}) rotate(${BRUSH_TILT_DEG})`}>
    <rect
      x={HANDLE_LEFT_PX}
      y={-HANDLE_THICKNESS_PX / 2}
      width={HANDLE_LENGTH_PX}
      height={HANDLE_THICKNESS_PX}
      rx={HANDLE_THICKNESS_PX / 2}
      fill={BRUSH.handle}
      stroke={BRUSH.edge}
      strokeWidth={2}
    />
    <rect
      x={HANDLE_LEFT_PX + BRISTLES_INSET_PX}
      y={-HANDLE_THICKNESS_PX / 2 - BRISTLES_HEIGHT_PX}
      width={BRISTLES_WIDTH_PX}
      height={BRISTLES_HEIGHT_PX}
      rx={2}
      fill={BRUSH.bristles}
      stroke={BRUSH.bristleEdge}
      strokeWidth={1.5}
    />
    <ellipse cx={0} cy={0} rx={BITE_RX_PX} ry={BITE_RY_PX} fill={fur} stroke={stripe} strokeWidth={2} />
  </g>
);

interface MochiCarryingToothbrushProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: CarryingToothbrushPose) => React.ReactNode;
}

/** Mochi strutting in proudly with the toothbrush: moved along its walk and lifted by each step. */
export const MochiCarryingToothbrush: React.FC<MochiCarryingToothbrushProps> = ({ elapsed, renderMochi }) => {
  const pose = carryingToothbrushPose(elapsed);
  return <g transform={`translate(${pose.x} ${-pose.lift})`}>{renderMochi(pose)}</g>;
};
