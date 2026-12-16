import React from 'react';
import { brushTiltDeg, foamAmount, gargleBubble } from './brushingTeeth';

/** A small white pedestal sink at the child's right (rig px); the tap is closed to save water. */
const SINK_X = 222;
const RIM_Y = 268;
const RIM_HALF_WIDTH = 42;
const FLOOR_Y = 392;
const PORCELAIN = '#F7F9FB';
const PORCELAIN_SHADE = '#DCE3EA';
const OUTLINE = '#B9C3CD';
const METAL = '#A9B4BE';
const METAL_DARK = '#7D8893';

export const BrushingSink: React.FC = () => (
  <g>
    <rect x={SINK_X - 13} y={RIM_Y + 20} width={26} height={FLOOR_Y - RIM_Y - 20} rx={8} fill={PORCELAIN_SHADE} stroke={OUTLINE} strokeWidth={2} />
    <path
      d={`M${SINK_X - RIM_HALF_WIDTH} ${RIM_Y} L${SINK_X + RIM_HALF_WIDTH} ${RIM_Y} Q${SINK_X + RIM_HALF_WIDTH - 2} ${RIM_Y + 32} ${SINK_X} ${RIM_Y + 34} Q${SINK_X - RIM_HALF_WIDTH + 2} ${RIM_Y + 32} ${SINK_X - RIM_HALF_WIDTH} ${RIM_Y} Z`}
      fill={PORCELAIN}
      stroke={OUTLINE}
      strokeWidth={2.5}
      strokeLinejoin="round"
    />
    <ellipse cx={SINK_X} cy={RIM_Y} rx={RIM_HALF_WIDTH} ry={7} fill={PORCELAIN} stroke={OUTLINE} strokeWidth={2.5} />
    <ellipse cx={SINK_X} cy={RIM_Y + 1} rx={RIM_HALF_WIDTH - 9} ry={4} fill={PORCELAIN_SHADE} />
    {/* closed tap at the back of the basin */}
    <rect x={SINK_X + 14} y={RIM_Y - 18} width={8} height={16} rx={3} fill={METAL} stroke={METAL_DARK} strokeWidth={1.5} />
    <path d={`M${SINK_X + 18} ${RIM_Y - 16} Q${SINK_X + 18} ${RIM_Y - 22} ${SINK_X + 8} ${RIM_Y - 21} L${SINK_X + 4} ${RIM_Y - 18}`} stroke={METAL_DARK} strokeWidth={5} fill="none" strokeLinecap="round" />
    <rect x={SINK_X + 12} y={RIM_Y - 24} width={12} height={4} rx={2} fill="#5C7FB0" />
  </g>
);

/** The small toothbrush in the fist (drawn upright around the palm), tipped towards the teeth being brushed. */
export const Toothbrush: React.FC<{ elapsed: number }> = ({ elapsed }) => (
  <g transform={`rotate(${brushTiltDeg(elapsed)})`}>
    <rect x={-30} y={-2.5} width={36} height={5} rx={2.5} fill="#5BB6E8" stroke="#3E8DBA" strokeWidth={1.2} />
    <rect x={-36} y={-2} width={9} height={4} rx={2} fill="#5BB6E8" />
    <rect x={-37} y={-7} width={11} height={5} rx={1.5} fill="#FFFFFF" stroke="#C9D6E0" strokeWidth={1} />
  </g>
);

/** The little rinsing cup in the other fist; the rim reaches the lips while gargling. */
export const RinseCup: React.FC = () => (
  <g>
    <path d="M-2 -22 L18 -22 L16 4 L0 4 Z" fill="#8ED1A5" stroke="#5FA97B" strokeWidth={1.5} strokeLinejoin="round" />
    <ellipse cx={8} cy={-22} rx={10} ry={2.5} fill="#B9E6C8" stroke="#5FA97B" strokeWidth={1.2} />
  </g>
);

/** Where the foam and bubbles sit on the head drawing: around the mouth (head coordinates). */
const FOAM_BLOBS = [
  { x: 110, y: 172, r: 5 },
  { x: 118, y: 175, r: 6 },
  { x: 127, y: 173, r: 5 },
  { x: 134, y: 177, r: 4 },
  { x: 114, y: 180, r: 4 },
  { x: 124, y: 181, r: 4.5 },
];
const MOUTH = { x: 120, y: 170 };
const BUBBLE_COUNT = 3;
const BUBBLE_SPACING_PX = 7;
/** Foam grows from this fraction of its full size as it builds up. */
const FOAM_MIN_SCALE = 0.6;

/** White toothpaste foam around the mouth plus soft gargle bubbles (drawn on the head, so it moves with it). */
export const MouthFoam: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const foam = foamAmount(elapsed);
  const scale = FOAM_MIN_SCALE + (1 - FOAM_MIN_SCALE) * foam;
  return (
    <g>
      {foam > 0 ? (
        <g opacity={foam} transform={`translate(${MOUTH.x} ${MOUTH.y}) scale(${scale}) translate(${-MOUTH.x} ${-MOUTH.y})`}>
          {FOAM_BLOBS.map((b) => (
            <circle key={`${b.x}-${b.y}`} cx={b.x} cy={b.y} r={b.r} fill="#FFFFFF" stroke="#DDE6EE" strokeWidth={1.2} />
          ))}
        </g>
      ) : null}
      {Array.from({ length: BUBBLE_COUNT }, (_, i) => {
        const bubble = gargleBubble(elapsed, i);
        return (
          <circle
            key={i}
            cx={MOUTH.x - BUBBLE_SPACING_PX + i * BUBBLE_SPACING_PX}
            cy={MOUTH.y - 6 - bubble.risePx}
            r={2.6}
            fill="#FFFFFF"
            stroke="#9FD8F0"
            strokeWidth={1.2}
            opacity={bubble.opacity}
          />
        );
      })}
    </g>
  );
};
