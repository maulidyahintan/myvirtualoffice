import React from 'react';
import type { ChildPalette } from './Mamas';
import { CrossedLegs } from './BlockPlay';
import { FLOOR_Y } from './stackingBlocks';
import { CRAYON_TIP, PAPER, visibleStrokes } from './drawingWithCrayon';

const CRAYON_COLOR = '#E0504A';
const CRAYON_WRAPPER = '#F6E7C8';
const CRAYON_LENGTH_PX = 24;
const CRAYON_WIDTH_PX = 7;
const CRAYON_LINE_PX = 2.6;
/** The crayon leans along the vector from the grip to its tip. */
const CRAYON_TILT_DEG = -Math.atan2(CRAYON_TIP.x, CRAYON_TIP.y) * (180 / Math.PI);
const CRAYON_TIP_LENGTH_PX = Math.hypot(CRAYON_TIP.x, CRAYON_TIP.y);
/** Grass blades around the patch the child sits on: x offsets from the patch center and heights (rig px). */
const GRASS_BLADES = [
  { dx: -118, h: 10 },
  { dx: -96, h: 7 },
  { dx: -70, h: 9 },
  { dx: 78, h: 8 },
  { dx: 104, h: 10 },
  { dx: 122, h: 7 },
];
const GRASS_CENTER_X = 130;

/** A soft patch of slightly darker grass the child sits on. */
export const GrassPatch: React.FC = () => (
  <g>
    <ellipse cx={GRASS_CENTER_X} cy={FLOOR_Y + 2} rx={130} ry={15} fill="#6FAE5A" opacity={0.85} />
    {GRASS_BLADES.map((b) => (
      <path
        key={b.dx}
        d={`M${GRASS_CENTER_X + b.dx - 3} ${FLOOR_Y + 4} Q${GRASS_CENTER_X + b.dx} ${FLOOR_Y + 4 - b.h} ${GRASS_CENTER_X + b.dx + 3} ${FLOOR_Y + 4}`}
        fill="#4F8F3F"
      />
    ))}
  </g>
);

const PAPER_PATH = `M${PAPER.topLeftX} ${PAPER.topY} L${PAPER.topRightX} ${PAPER.topY} L${PAPER.bottomRightX} ${PAPER.bottomY} L${PAPER.bottomLeftX} ${PAPER.bottomY} Z`;

const toPath = (points: readonly { x: number; y: number }[]): string =>
  points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');

/** The sheet of paper on the grass with the crayon picture drawn so far. */
const Paper: React.FC<{ elapsed: number }> = ({ elapsed }) => (
  <g>
    <path d={PAPER_PATH} fill="#000000" opacity={0.12} transform="translate(2 3)" />
    <path d={PAPER_PATH} fill="#FFFDF6" stroke="#E2DACB" strokeWidth={1.5} strokeLinejoin="round" />
    {visibleStrokes(elapsed).map((points, i) => (
      <path key={i} d={toPath(points)} fill="none" stroke={CRAYON_COLOR} strokeWidth={CRAYON_LINE_PX} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
    ))}
  </g>
);

/** The grass patch, the crossed legs and the paper in front of the child, `elapsed` frames after the action started. */
export const CrayonDrawing: React.FC<{ k: ChildPalette; elapsed: number }> = ({ k, elapsed }) => (
  <g>
    <CrossedLegs k={k} />
    <Paper elapsed={elapsed} />
  </g>
);

/** The crayon in the front hand, its tip leaning down onto the paper (drawn from the grip under the palm). */
export const Crayon: React.FC<{ color?: string }> = ({ color = CRAYON_COLOR }) => (
  <g transform={`rotate(${CRAYON_TILT_DEG})`}>
    <rect x={-CRAYON_WIDTH_PX / 2} y={CRAYON_TIP_LENGTH_PX - CRAYON_LENGTH_PX} width={CRAYON_WIDTH_PX} height={CRAYON_LENGTH_PX - 4} rx={2} fill={color} />
    <rect x={-CRAYON_WIDTH_PX / 2} y={CRAYON_TIP_LENGTH_PX - CRAYON_LENGTH_PX + 6} width={CRAYON_WIDTH_PX} height={8} fill={CRAYON_WRAPPER} />
    <path d={`M${-CRAYON_WIDTH_PX / 2} ${CRAYON_TIP_LENGTH_PX - 4} L${CRAYON_WIDTH_PX / 2} ${CRAYON_TIP_LENGTH_PX - 4} L0 ${CRAYON_TIP_LENGTH_PX} Z`} fill={color} />
  </g>
);
