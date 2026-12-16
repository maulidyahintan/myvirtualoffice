import React from 'react';
import { ANT_ROW_Y, antRow, crouchDropPx, plateCentre } from './plateLifting';

/** The small mat on the ground in front of Mother, drawn on stage (behind the ants and the plate). */
export const PicnicMat: React.FC = () => (
  <g>
    <rect x={24} y={368} width={192} height={26} rx={6} fill="#E9C77B" stroke="#C49A4A" strokeWidth={2.5} />
    {[52, 88, 124, 160, 196].map((x) => (
      <path key={x} d={`M${x} 370 L${x - 8} 392`} stroke="#D3A85A" strokeWidth={4} strokeLinecap="round" />
    ))}
    <path d="M28 381 L212 381" stroke="#F4DDA4" strokeWidth={3} strokeLinecap="round" />
  </g>
);

const ANT_COLOR = '#3B2A22';
/** Legs step back and forth this far (rig px), slowly (frames per step cycle). */
const ANT_STEP_PX = 1.2;
const ANT_STEP_PERIOD_FRAMES = 16;

/** One tiny ant seen from the side, its legs stepping gently. */
const AntShape: React.FC<{ x: number; opacity: number; step: number }> = ({ x, opacity, step }) => (
  <g transform={`translate(${x} ${ANT_ROW_Y})`} opacity={opacity}>
    <path d={`M-4 0 L${-6 + step} 4 M0 0 L${-step} 4 M4 0 L${6 + step} 4`} stroke={ANT_COLOR} strokeWidth={1.2} strokeLinecap="round" />
    <circle cx={-4} cy={-1} r={2.4} fill={ANT_COLOR} />
    <circle cx={0} cy={-1} r={1.6} fill={ANT_COLOR} />
    <circle cx={3.6} cy={-1.6} r={1.9} fill={ANT_COLOR} />
  </g>
);

/** The row of ants marching across the mat. */
export const AntRow: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const step = Math.sin((elapsed / ANT_STEP_PERIOD_FRAMES) * 2 * Math.PI) * ANT_STEP_PX;
  return (
    <g>
      {antRow(elapsed).map((ant, i) => (
        <AntShape key={i} x={ant.x} opacity={ant.opacity} step={i % 2 === 0 ? step : -step} />
      ))}
    </g>
  );
};

const BISCUITS = [
  { x: -18, y: -6 },
  { x: 0, y: -8 },
  { x: 18, y: -6 },
  { x: -8, y: -14 },
  { x: 9, y: -14 },
];

/** The plate of round biscuits, centred on its current place on stage. */
export const BiscuitPlate: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const centre = plateCentre(elapsed);
  return (
    <g transform={`translate(${centre.x} ${centre.y})`}>
      <ellipse cx={0} cy={0} rx={40} ry={10} fill="#FFFFFF" stroke="#D8D4CC" strokeWidth={2} />
      <ellipse cx={0} cy={-2} rx={28} ry={6} fill="#F4F1EA" />
      {BISCUITS.map((b) => (
        <g key={`${b.x}-${b.y}`}>
          <ellipse cx={b.x} cy={b.y} rx={9} ry={5} fill="#E2A75A" stroke="#B87A35" strokeWidth={1.5} />
          <circle cx={b.x - 3} cy={b.y - 1} r={0.9} fill="#B87A35" />
          <circle cx={b.x + 3} cy={b.y + 0.5} r={0.9} fill="#B87A35" />
        </g>
      ))}
    </g>
  );
};

/** The skirt widens this much (rig px) per px of crouch, and its widest point sits this far down it. */
const SKIRT_SPREAD_PER_DROP = 0.3;
const KNEE_HEIGHT_SHARE = 0.55;
/** Top of the skirt and its hem when standing (Mother's rig). */
const SKIRT_TOP_Y = 186;
const STANDING_HEM_Y = 386;

/** Mother's abaya while she crouches: the hem stays on the ground, the skirt shortens and spreads around her knees. */
export const CrouchingAbaya: React.FC<{ elapsed: number; fill: string; stroke: string; accent: string; shoe: string }> = ({
  elapsed,
  fill,
  stroke,
  accent,
  shoe,
}) => {
  // drawn inside Mother's lowered body: the hem goes up by the drop so on stage it stays on the ground
  const drop = crouchDropPx(elapsed);
  const hem = STANDING_HEM_Y - drop;
  const spread = drop * SKIRT_SPREAD_PER_DROP;
  const knee = SKIRT_TOP_Y + (hem - SKIRT_TOP_Y) * KNEE_HEIGHT_SHARE;
  return (
    <>
      <path
        d={`M80 ${SKIRT_TOP_Y} Q${64 - spread} ${knee} ${44 - spread} ${hem} Q120 ${hem + 14} ${196 + spread} ${hem} Q${176 + spread} ${knee} 160 ${SKIRT_TOP_Y} Z`}
        fill={fill}
        stroke={stroke}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d={`M120 214 L120 ${hem + 6}`} stroke={accent} strokeWidth={5} strokeLinecap="round" />
      <path d={`M${46 - spread} ${hem - 6} Q120 ${hem + 8} ${194 + spread} ${hem - 6}`} stroke={accent} strokeWidth={5} fill="none" strokeLinecap="round" />
      <ellipse cx={100} cy={hem + 8} rx={16} ry={7} fill={shoe} />
      <ellipse cx={140} cy={hem + 8} rx={16} ry={7} fill={shoe} />
    </>
  );
};
