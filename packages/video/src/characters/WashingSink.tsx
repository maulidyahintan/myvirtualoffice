import React from 'react';
import { TAP_WATER_X, cleanSparkle, sudsAmount, tapFlow } from './washingHands';
import { waterWobble } from './wudhu';

/** A small white pedestal sink standing in front of the child, its tap curving over the basin (rig px). */
const RIM_Y = 300;
const RIM_HALF_WIDTH = 46;
const FLOOR_Y = 392;
const TAP_NECK_X = TAP_WATER_X + 30;
const TAP_TOP_Y = 248;
const SPOUT_BOTTOM_Y = 262;
const WATER_WIDTH_PX = 7;
/** The tap lever turns this far when the water is fully on (degrees). */
const LEVER_OPEN_DEG = -30;
const PORCELAIN = '#F7F9FB';
const PORCELAIN_SHADE = '#DCE3EA';
const OUTLINE = '#B9C3CD';
const METAL = '#A9B4BE';
const METAL_DARK = '#7D8893';
const WATER = '#8FD3F4';
const TAP_PATH = `M${TAP_NECK_X} ${RIM_Y - 4} L${TAP_NECK_X} ${TAP_TOP_Y + 8} Q${TAP_NECK_X} ${TAP_TOP_Y} ${TAP_NECK_X - 8} ${TAP_TOP_Y} L${TAP_WATER_X + 6} ${TAP_TOP_Y} Q${TAP_WATER_X} ${TAP_TOP_Y} ${TAP_WATER_X} ${TAP_TOP_Y + 6} L${TAP_WATER_X} ${SPOUT_BOTTOM_Y}`;

/** The stream from the spout into the basin; it fades in and out as the tap opens and closes. */
const TapWater: React.FC<{ flow: number; f: number }> = ({ flow, f }) => {
  if (flow <= 0) return null;
  const sway = waterWobble(f);
  const half = (WATER_WIDTH_PX * flow) / 2;
  const midY = (SPOUT_BOTTOM_Y + RIM_Y) / 2;
  return (
    <g opacity={0.8 * flow}>
      <path
        d={`M${TAP_WATER_X - half} ${SPOUT_BOTTOM_Y} Q${TAP_WATER_X - half + sway} ${midY} ${TAP_WATER_X - half} ${RIM_Y} L${TAP_WATER_X + half} ${RIM_Y} Q${TAP_WATER_X + half + sway} ${midY} ${TAP_WATER_X + half} ${SPOUT_BOTTOM_Y} Z`}
        fill={WATER}
      />
      <ellipse cx={TAP_WATER_X} cy={RIM_Y + 2} rx={14 + sway} ry={3} fill={WATER} />
    </g>
  );
};

/** The sink with its tap and running water, drawn between the child's body and arms. */
export const WashingSink: React.FC<{ elapsed: number; f: number }> = ({ elapsed, f }) => {
  const flow = tapFlow(elapsed);
  return (
    <g>
      <rect x={TAP_WATER_X - 14} y={RIM_Y + 20} width={28} height={FLOOR_Y - RIM_Y - 20} rx={8} fill={PORCELAIN_SHADE} stroke={OUTLINE} strokeWidth={2} />
      <path
        d={`M${TAP_WATER_X - RIM_HALF_WIDTH} ${RIM_Y} L${TAP_WATER_X + RIM_HALF_WIDTH} ${RIM_Y} Q${TAP_WATER_X + RIM_HALF_WIDTH - 2} ${RIM_Y + 32} ${TAP_WATER_X} ${RIM_Y + 34} Q${TAP_WATER_X - RIM_HALF_WIDTH + 2} ${RIM_Y + 32} ${TAP_WATER_X - RIM_HALF_WIDTH} ${RIM_Y} Z`}
        fill={PORCELAIN}
        stroke={OUTLINE}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <ellipse cx={TAP_WATER_X} cy={RIM_Y} rx={RIM_HALF_WIDTH} ry={7} fill={PORCELAIN} stroke={OUTLINE} strokeWidth={2.5} />
      <ellipse cx={TAP_WATER_X} cy={RIM_Y + 1} rx={RIM_HALF_WIDTH - 9} ry={4} fill={PORCELAIN_SHADE} />
      <path d={TAP_PATH} stroke={METAL_DARK} strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={TAP_PATH} stroke={METAL} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* the lever on top of the tap turns as the water opens */}
      <g transform={`rotate(${LEVER_OPEN_DEG * flow} ${TAP_NECK_X} ${TAP_TOP_Y - 2})`}>
        <rect x={TAP_NECK_X - 3} y={TAP_TOP_Y - 10} width={6} height={8} rx={2} fill={METAL_DARK} />
        <rect x={TAP_NECK_X - 14} y={TAP_TOP_Y - 13} width={20} height={5} rx={2.5} fill="#5C7FB0" />
      </g>
      <TapWater flow={flow} f={f} />
    </g>
  );
};

/** Soap lather blobs around the palm (palm coordinates, drawn upright). */
const SUDS = [
  { x: -8, y: -4, r: 5 },
  { x: 2, y: -8, r: 6 },
  { x: 10, y: -2, r: 5 },
  { x: -3, y: 5, r: 5.5 },
  { x: 8, y: 7, r: 4 },
];
/** Lather grows from this fraction of its full size as it builds up. */
const SUDS_MIN_SCALE = 0.5;
/** Little four-pointed sparkles beside the clean palm (palm coordinates). */
const SPARKLES = [
  { x: -16, y: -18, size: 0.6 },
  { x: 14, y: -24, size: 0.45 },
];

/** What shows on a washing hand: white soap lather while scrubbing, soft sparkles once it is clean. */
export const WashingHand: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const suds = sudsAmount(elapsed);
  const scale = SUDS_MIN_SCALE + (1 - SUDS_MIN_SCALE) * suds;
  return (
    <g>
      {suds > 0 ? (
        <g opacity={suds} transform={`scale(${scale})`}>
          {SUDS.map((b) => (
            <circle key={`${b.x}-${b.y}`} cx={b.x} cy={b.y} r={b.r} fill="#FFFFFF" stroke="#CFE3F0" strokeWidth={1.2} />
          ))}
        </g>
      ) : null}
      {SPARKLES.map((s, i) => (
        <path
          key={`${s.x}-${s.y}`}
          transform={`translate(${s.x} ${s.y}) scale(${s.size})`}
          d="M0 -12 Q2 -2 12 0 Q2 2 0 12 Q-2 2 -12 0 Q-2 -2 0 -12 Z"
          fill="#FFE07A"
          opacity={cleanSparkle(elapsed, i)}
        />
      ))}
    </g>
  );
};
