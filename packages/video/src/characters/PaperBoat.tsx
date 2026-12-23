// The get-well paper boat Mamas holds and the pillow beside him on the bed (action 'holding-paper-boat'), in the child
// rig coordinates (240×400). The boat is drawn around the point where the hand holds it, so the same picture serves
// in the hand and lying beside the pillow.
import React from 'react';

const PAPER = { fill: '#FFFDF5', fold: '#E9E1CC', line: '#B9AE94', text: '#3D6FA8', heart: '#E58A9A' } as const;
const PILLOW = { fill: '#F6F1E7', line: '#CDBFA8', stripe: '#BFD3EA', shade: '#E7DECF' } as const;

/** The boat sits a little to the right of the front hand, so in both hands it is centred between them (rig px). */
const BOAT_SHIFT_X_PX = 10;
/** Hull (a trapezoid, wide at the top) and the folded sail above it, around the holding point (rig px). */
const HULL_PATH = 'M-36 -14 L36 -14 L26 6 L-26 6 Z';
const SAIL_PATH = 'M-20 -14 L0 -42 L20 -14 Z';
const SAIL_FOLD_PATH = 'M0 -42 L0 -14';
const OUTLINE_PX = 2;
const FOLD_PX = 1.5;
/** The two lines of the message on the hull (rig px). */
const MESSAGE_FONT_PX = 7;
const MESSAGE_LINES = [
  { text: 'Cepat sembuh,', y: -6 },
  { text: 'Mamas!', y: 3 },
] as const;
/** A small heart drawn on the sail (rig px). */
const HEART_PATH = 'M0 -20 C-6 -25 -6 -31 0 -28 C6 -31 6 -25 0 -20 Z';

/** A small folded paper boat with "Cepat sembuh, Mamas!" written on its hull. */
export const PaperBoat: React.FC = () => (
  <g transform={`translate(${BOAT_SHIFT_X_PX} 0)`}>
    <path d={SAIL_PATH} fill={PAPER.fold} stroke={PAPER.line} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
    <path d={SAIL_FOLD_PATH} stroke={PAPER.line} strokeWidth={FOLD_PX} />
    <path d={HEART_PATH} fill={PAPER.heart} />
    <path d={HULL_PATH} fill={PAPER.fill} stroke={PAPER.line} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
    {MESSAGE_LINES.map((line) => (
      <text key={line.text} x={0} y={line.y} textAnchor="middle" fontSize={MESSAGE_FONT_PX} fontWeight={700} fontFamily="sans-serif" fill={PAPER.text}>
        {line.text}
      </text>
    ))}
  </g>
);

/** A soft pillow lying flat on the bed at the child's front side; its top meets the set-down boat (rig px). */
const PILLOW_PATH = 'M190 296 Q236 284 280 296 Q290 318 280 338 Q236 348 190 338 Q180 318 190 296 Z';
const PILLOW_STRIPE_PATH = 'M206 298 Q200 318 206 336';
const PILLOW_SHADE_PATH = 'M194 328 Q236 338 278 328 Q278 336 272 339 Q236 346 198 339 Q194 336 194 328 Z';
const PILLOW_OUTLINE_PX = 3;
const PILLOW_STRIPE_PX = 7;

export const BedsidePillow: React.FC = () => (
  <g>
    <path d={PILLOW_PATH} fill={PILLOW.fill} stroke={PILLOW.line} strokeWidth={PILLOW_OUTLINE_PX} strokeLinejoin="round" />
    <path d={PILLOW_STRIPE_PATH} stroke={PILLOW.stripe} strokeWidth={PILLOW_STRIPE_PX} fill="none" strokeLinecap="round" />
    <path d={PILLOW_SHADE_PATH} fill={PILLOW.shade} />
  </g>
);

/** The boat lying on its own beside the pillow once it has been set down. */
export const PlacedPaperBoat: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <PaperBoat />
  </g>
);
