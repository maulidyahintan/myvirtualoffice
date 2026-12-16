// Small folded towel in Mother's hand (action 'drying-face-with-towel'), drawn upright in front of her palm,
// leaning a little towards the child's face on her right.
import React from 'react';

const TOWEL_WIDTH = 40;
const TOWEL_HEIGHT = 32;
const TOWEL_CORNER = 9;
/** Shifted towards the child so the towel, not the hand, touches the cheek (rig units). */
const TOWEL_SHIFT_X = 8;
const TOWEL_SHIFT_Y = -4;
const STRIPE_Y = 0.68;
const STRIPE_HEIGHT = 5;
const TOWEL_COLOR = '#BFE3F2';
const TOWEL_SHADE = '#8FC3DB';
const TOWEL_STRIPE = '#F7B8CC';

export const Towel: React.FC = () => (
  <g transform={`translate(${TOWEL_SHIFT_X - TOWEL_WIDTH / 2} ${TOWEL_SHIFT_Y - TOWEL_HEIGHT / 2})`}>
    <rect width={TOWEL_WIDTH} height={TOWEL_HEIGHT} rx={TOWEL_CORNER} fill={TOWEL_COLOR} stroke={TOWEL_SHADE} strokeWidth={2.5} />
    <rect y={TOWEL_HEIGHT * STRIPE_Y} width={TOWEL_WIDTH} height={STRIPE_HEIGHT} fill={TOWEL_STRIPE} opacity={0.85} />
    {/* soft folds of the cloth */}
    <path d={`M${TOWEL_WIDTH * 0.3} 4 Q${TOWEL_WIDTH * 0.26} ${TOWEL_HEIGHT / 2} ${TOWEL_WIDTH * 0.32} ${TOWEL_HEIGHT - 4}`} stroke={TOWEL_SHADE} strokeWidth={2} fill="none" strokeLinecap="round" />
    <path d={`M${TOWEL_WIDTH * 0.68} 4 Q${TOWEL_WIDTH * 0.72} ${TOWEL_HEIGHT / 2} ${TOWEL_WIDTH * 0.66} ${TOWEL_HEIGHT - 4}`} stroke={TOWEL_SHADE} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.7} />
  </g>
);
