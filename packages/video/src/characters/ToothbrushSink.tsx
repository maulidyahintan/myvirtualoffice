// Pictures for Mother washing Mamas's toothbrush (action 'washing-toothbrush'), in Mother's standing rig: a small
// pedestal sink in front of her with the tap running over the basin, and the blue toothbrush in her right hand.
import React from 'react';
import { DROP_COUNT, TAP_WATER_X, brushTiltDeg, cleanSparkle, pasteLeft, shakenDrop, tapFlow } from './washingToothbrush';
import { waterWobble } from './wudhu';

const SINK_X = 120;
const RIM_Y = 292;
const RIM_HALF_WIDTH = 50;
const BASIN_DEPTH_PX = 34;
const PEDESTAL_HALF_WIDTH = 15;
const FLOOR_Y = 392;
const TAP_NECK_X = 156;
const TAP_TOP_Y = 226;
const SPOUT_BOTTOM_Y = 238;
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

/** The sink in front of Mother with its tap running, drawn between her body and her arms. */
export const ToothbrushSink: React.FC<{ elapsed: number; f: number }> = ({ elapsed, f }) => {
  const flow = tapFlow(elapsed);
  return (
    <g>
      <rect
        x={SINK_X - PEDESTAL_HALF_WIDTH}
        y={RIM_Y + BASIN_DEPTH_PX - 14}
        width={PEDESTAL_HALF_WIDTH * 2}
        height={FLOOR_Y - RIM_Y - BASIN_DEPTH_PX + 14}
        rx={8}
        fill={PORCELAIN_SHADE}
        stroke={OUTLINE}
        strokeWidth={2}
      />
      <path
        d={`M${SINK_X - RIM_HALF_WIDTH} ${RIM_Y} L${SINK_X + RIM_HALF_WIDTH} ${RIM_Y} Q${SINK_X + RIM_HALF_WIDTH - 2} ${RIM_Y + BASIN_DEPTH_PX - 2} ${SINK_X} ${RIM_Y + BASIN_DEPTH_PX} Q${SINK_X - RIM_HALF_WIDTH + 2} ${RIM_Y + BASIN_DEPTH_PX - 2} ${SINK_X - RIM_HALF_WIDTH} ${RIM_Y} Z`}
        fill={PORCELAIN}
        stroke={OUTLINE}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <ellipse cx={SINK_X} cy={RIM_Y} rx={RIM_HALF_WIDTH} ry={7} fill={PORCELAIN} stroke={OUTLINE} strokeWidth={2.5} />
      <ellipse cx={SINK_X} cy={RIM_Y + 1} rx={RIM_HALF_WIDTH - 9} ry={4} fill={PORCELAIN_SHADE} />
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

const BRUSH_BLUE = '#4A90E2';
const BRUSH_BLUE_DARK = '#2F6DB5';
/** Where the bristles sit on the brush (brush coordinates, the palm at the origin). */
const BRISTLES = { x: -34, y: -8, width: 13, height: 6 };
/** Little blobs of leftover toothpaste on the bristles, rubbed away while washing (brush coordinates). */
const PASTE_BLOBS = [
  { x: -31, y: -9, r: 2.6 },
  { x: -26, y: -10, r: 2.2 },
];
const SPARKLE = { x: -20, y: -20, size: 0.5 };
const DROP_RADIUS_PX = 2.2;

/** Mamas's blue toothbrush in Mother's hand: being cleaned, shaken once, then held upright for him. */
export const RinsedToothbrush: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const paste = pasteLeft(elapsed);
  const head = BRISTLES.x + BRISTLES.width / 2;
  return (
    <g transform={`rotate(${brushTiltDeg(elapsed)})`}>
      <rect x={-30} y={-3} width={38} height={6} rx={3} fill={BRUSH_BLUE} stroke={BRUSH_BLUE_DARK} strokeWidth={1.2} />
      <rect x={-36} y={-2.5} width={10} height={5} rx={2.5} fill={BRUSH_BLUE} />
      <rect x={BRISTLES.x} y={BRISTLES.y} width={BRISTLES.width} height={BRISTLES.height} rx={1.5} fill="#FFFFFF" stroke="#C9D6E0" strokeWidth={1} />
      {paste > 0 ? (
        <g opacity={paste}>
          {PASTE_BLOBS.map((b) => (
            <circle key={`${b.x}-${b.y}`} cx={b.x} cy={b.y} r={b.r} fill="#E9F7F2" stroke="#BFE3D6" strokeWidth={0.8} />
          ))}
        </g>
      ) : null}
      <path
        transform={`translate(${SPARKLE.x} ${SPARKLE.y}) scale(${SPARKLE.size})`}
        d="M0 -12 Q2 -2 12 0 Q2 2 0 12 Q-2 2 -12 0 Q-2 -2 0 -12 Z"
        fill="#FFE07A"
        opacity={cleanSparkle(elapsed)}
      />
      {Array.from({ length: DROP_COUNT }, (_, i) => {
        const drop = shakenDrop(elapsed, i);
        return drop.opacity > 0 ? (
          <circle key={i} cx={head + drop.driftPx} cy={BRISTLES.y + drop.fallPx} r={DROP_RADIUS_PX} fill={WATER} opacity={drop.opacity} />
        ) : null;
      })}
    </g>
  );
};
