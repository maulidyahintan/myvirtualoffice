// A low wooden garden fence with an open gap, and the dry leaf Mochi chases over it (action
// 'chasing-leaf-over-fence'). Drawn in Mochi's rig coordinates (240×400, floor at y≈392). Mochi and the leaf are
// drawn in front of the fence on the near side and behind it once they have passed to the far side.
import React from 'react';
import { DryLeaf } from './FloatingLeaf';
import { fenceChasePose, fenceLeafPose, type FenceChasePose } from './leafOverFence';

const WOOD = { plank: '#D9B47E', edge: '#A57C47', rail: '#C49A61' } as const;
const FLOOR_Y = 392;
const RIG_CENTER_X = 120;
/** The fence runs far beyond the rig on both sides so Mochi stays along it the whole run (rig px). */
const FENCE_START_X = -420;
const FENCE_END_X = 660;
/** The open gap Mochi hops through: wide enough for its body and tail (rig px). */
const GAP_START_X = 20;
const GAP_END_X = 300;
/** Pickets: spacing, width, the top of the pointed tip and where the tip starts (rig px). */
const PICKET_SPACING_PX = 34;
const PICKET_WIDTH_PX = 20;
const PICKET_TIP_Y = 280;
const PICKET_SHOULDER_Y = 292;
/** Upper and lower rails (rig y, height px); the low bottom rail also runs across the gap. */
const UPPER_RAIL_Y = 312;
const LOWER_RAIL_Y = 362;
const RAIL_HEIGHT_PX = 9;
const OUTLINE_PX = 2.5;

function picketXs(): number[] {
  const xs: number[] = [];
  for (let x = FENCE_START_X; x <= FENCE_END_X; x += PICKET_SPACING_PX) {
    const right = x + PICKET_WIDTH_PX;
    if (right < GAP_START_X || x > GAP_END_X) xs.push(x);
  }
  return xs;
}

const PICKETS = picketXs();

function picketPath(x: number): string {
  const half = PICKET_WIDTH_PX / 2;
  return `M${x} ${FLOOR_Y} L${x} ${PICKET_SHOULDER_Y} L${x + half} ${PICKET_TIP_Y} L${x + PICKET_WIDTH_PX} ${PICKET_SHOULDER_Y} L${x + PICKET_WIDTH_PX} ${FLOOR_Y} Z`;
}

const Rail: React.FC<{ from: number; to: number; y: number }> = ({ from, to, y }) => (
  <rect x={from} y={y} width={to - from} height={RAIL_HEIGHT_PX} fill={WOOD.rail} stroke={WOOD.edge} strokeWidth={OUTLINE_PX} />
);

/** The fence: pickets on both sides of the gap, two rails broken at the gap and a low rail across it. */
const Fence: React.FC = () => (
  <g>
    <Rail from={FENCE_START_X} to={GAP_START_X} y={UPPER_RAIL_Y} />
    <Rail from={GAP_END_X} to={FENCE_END_X} y={UPPER_RAIL_Y} />
    <Rail from={FENCE_START_X} to={FENCE_END_X} y={LOWER_RAIL_Y} />
    {PICKETS.map((x) => (
      <path key={x} d={picketPath(x)} fill={WOOD.plank} stroke={WOOD.edge} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
    ))}
  </g>
);

function bodyTransform(pose: FenceChasePose): string {
  return `translate(${pose.x} ${-pose.lift}) translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(${pose.scaleX} ${pose.scaleY}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
}

const BlownLeaf: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const leaf = fenceLeafPose(elapsed);
  return (
    <g opacity={leaf.opacity} transform={`translate(${leaf.x} ${leaf.y}) scale(${leaf.scale})`}>
      <DryLeaf x={0} y={0} rotate={leaf.rotate} />
    </g>
  );
};

interface MochiOverFenceProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself with the given leg phase (so this file doesn't depend on the Mochi rig) */
  renderMochi: (step: number | null) => React.ReactNode;
}

/** The leaf blowing over the fence and Mochi running after it, through the gap and away into the distance. */
export const MochiOverFence: React.FC<MochiOverFenceProps> = ({ elapsed, renderMochi }) => {
  const pose = fenceChasePose(elapsed);
  const leafBehind = fenceLeafPose(elapsed).behindFence;
  const mochi = (
    <g opacity={pose.opacity} transform={bodyTransform(pose)}>
      {renderMochi(pose.step)}
    </g>
  );
  const leaf = <BlownLeaf elapsed={elapsed} />;
  return (
    <g>
      {pose.behindFence ? mochi : null}
      {leafBehind ? leaf : null}
      <Fence />
      {pose.behindFence ? null : mochi}
      {leafBehind ? null : leaf}
    </g>
  );
};
