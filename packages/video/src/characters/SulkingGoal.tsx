import React from 'react';

/** The football goal stands behind the child, wider than him (rig px; feet at y 392). */
const GOAL = { left: -40, right: 280, top: 150, ground: 392, depthPx: 26, postPx: 9 };
const NET_STEP_PX = 20;
const NET_COLOR = '#FFFFFF';
const NET_OPACITY = 0.45;
const POST_COLOR = '#FFFFFF';
const POST_OUTLINE = '#C9CDD3';

/** A simple football goal behind the sulking child: white posts and a soft net. */
export const SulkingGoal: React.FC = () => {
  const back = { left: GOAL.left + GOAL.depthPx, right: GOAL.right - GOAL.depthPx, top: GOAL.top - GOAL.depthPx };
  const columns = Array.from({ length: Math.floor((back.right - back.left) / NET_STEP_PX) + 1 }, (_, i) => back.left + i * NET_STEP_PX);
  const rows = Array.from({ length: Math.floor((GOAL.ground - back.top) / NET_STEP_PX) + 1 }, (_, i) => back.top + i * NET_STEP_PX);
  return (
    <g>
      <g stroke={NET_COLOR} strokeWidth={1.5} opacity={NET_OPACITY}>
        {columns.map((x) => <line key={`c${x}`} x1={x} y1={back.top} x2={x} y2={GOAL.ground} />)}
        {rows.map((y) => <line key={`r${y}`} x1={back.left} y1={y} x2={back.right} y2={y} />)}
        <line x1={GOAL.left} y1={GOAL.top} x2={back.left} y2={back.top} />
        <line x1={GOAL.right} y1={GOAL.top} x2={back.right} y2={back.top} />
      </g>
      <path
        d={`M${GOAL.left} ${GOAL.ground} L${GOAL.left} ${GOAL.top} L${GOAL.right} ${GOAL.top} L${GOAL.right} ${GOAL.ground}`}
        fill="none"
        stroke={POST_OUTLINE}
        strokeWidth={GOAL.postPx + 3}
        strokeLinejoin="round"
      />
      <path
        d={`M${GOAL.left} ${GOAL.ground} L${GOAL.left} ${GOAL.top} L${GOAL.right} ${GOAL.top} L${GOAL.right} ${GOAL.ground}`}
        fill="none"
        stroke={POST_COLOR}
        strokeWidth={GOAL.postPx}
        strokeLinejoin="round"
      />
    </g>
  );
};

/** Where the stamping shoe lands, and half its width (rig px). */
const PUFF_ORIGIN = { x: 141, y: 388 };
const SHOE_HALF_WIDTH_PX = 25;
/** The puff clouds drift this far out to each side while fading, rising a little (rig px). */
const PUFF_SPREAD_PX = 22;
const PUFF_RISE_PER_SPREAD = 0.3;
/** Cloud radius grows from 60% to 120% of this (rig px). */
const PUFF_RADIUS_PX = 6;
const PUFF_START_SCALE = 0.6;
const PUFF_GROWTH_SCALE = 0.6;
const PUFF_MAX_OPACITY = 0.8;
const PUFF_COLOR = '#D8CFC2';

/** Two little dust clouds puffing out beside the shoe after it lands; progress 0..1. */
export const StampPuff: React.FC<{ progress: number }> = ({ progress }) => {
  const spread = PUFF_SPREAD_PX * Math.sqrt(progress);
  const radius = PUFF_RADIUS_PX * (PUFF_START_SCALE + progress * PUFF_GROWTH_SCALE);
  const offset = SHOE_HALF_WIDTH_PX + spread;
  const y = PUFF_ORIGIN.y - spread * PUFF_RISE_PER_SPREAD;
  return (
    <g fill={PUFF_COLOR} opacity={(1 - progress) * PUFF_MAX_OPACITY}>
      <circle cx={PUFF_ORIGIN.x - offset} cy={y} r={radius} />
      <circle cx={PUFF_ORIGIN.x + offset} cy={y} r={radius} />
    </g>
  );
};
