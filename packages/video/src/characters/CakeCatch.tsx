import React from 'react';
import { ItemArt } from '../props/ItemArt';
import { BOX_OPENING, boxRattleDeg, cakeFlight, exhaleProgress, exhaleSwell } from './catchingCake';

/** The slice of cake is drawn at this scale in the child's rig (about 60 px wide). */
const CAKE_SCALE = 1.5;
/** The stool under the box: its top and the floor (rig px). */
const STOOL_TOP_Y = 312;
const FLOOR_Y = 392;
/** The box sits on the stool; the cake peeks out of its opening (rig px). */
const BOX = { width: 92, height: 50, lidHeight: 34 };
/** The breath puff floats from the mouth out to the side as it fades (rig px). */
const PUFF_START = { x: 158, y: 180 };
const PUFF_DRIFT = { x: 34, y: -14 };
const PUFF_MAX_OPACITY = 0.8;
/** The puff grows from this scale as the breath swells. */
const PUFF_MIN_SCALE = 0.6;
const PUFF_GROWTH = 0.5;

const CakeSlice: React.FC<{ x: number; y: number; spinDeg: number }> = ({ x, y, spinDeg }) => (
  <g transform={`translate(${x} ${y}) rotate(${spinDeg})`}>
    <ItemArt id="cake" skala={CAKE_SCALE} />
  </g>
);

/** The open cake box on a little stool at the child's right; it rattles, then the cake pops out of it. */
export const CakeBox: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const cake = cakeFlight(elapsed);
  const left = BOX_OPENING.x - BOX.width / 2;
  const boxTop = STOOL_TOP_Y - BOX.height;
  return (
    <g>
      {/* stool */}
      <rect x={BOX_OPENING.x - 10} y={STOOL_TOP_Y} width={20} height={FLOOR_Y - STOOL_TOP_Y - 4} rx={6} fill="#C99A6B" stroke="#A47A50" strokeWidth={2} />
      <ellipse cx={BOX_OPENING.x} cy={FLOOR_Y - 3} rx={34} ry={7} fill="#C99A6B" />
      <rect x={left - 12} y={STOOL_TOP_Y} width={BOX.width + 24} height={12} rx={6} fill="#D8AE80" stroke="#A47A50" strokeWidth={2} />
      <g transform={`rotate(${boxRattleDeg(elapsed)} ${BOX_OPENING.x} ${STOOL_TOP_Y})`}>
        {/* the lid stands open behind the box */}
        <path d={`M${left + 4} ${boxTop} L${left + 12} ${boxTop - BOX.lidHeight} L${left + BOX.width - 12} ${boxTop - BOX.lidHeight} L${left + BOX.width - 4} ${boxTop} Z`} fill="#F7C9D9" stroke="#D99AB2" strokeWidth={2.5} strokeLinejoin="round" />
        {cake.inBox ? <CakeSlice x={cake.x} y={cake.y} spinDeg={cake.spinDeg} /> : null}
        {/* front of the box with a ribbon */}
        <rect x={left} y={boxTop} width={BOX.width} height={BOX.height} rx={5} fill="#FBDCE7" stroke="#D99AB2" strokeWidth={2.5} />
        <rect x={BOX_OPENING.x - 6} y={boxTop} width={12} height={BOX.height} fill="#F08DB0" />
      </g>
    </g>
  );
};

/** The cake once it has left the box: flying in an arc, then resting on the child's palms (drawn over the arms). */
export const CaughtCake: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const cake = cakeFlight(elapsed);
  return cake.inBox ? null : <CakeSlice x={cake.x} y={cake.y} spinDeg={cake.spinDeg} />;
};

/** A small soft puff of breath drifting from the mouth with the long sigh of relief. */
export const ReliefPuff: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const swell = exhaleSwell(elapsed);
  if (swell <= 0) return null;
  const drift = exhaleProgress(elapsed);
  const x = PUFF_START.x + PUFF_DRIFT.x * drift;
  const y = PUFF_START.y + PUFF_DRIFT.y * drift;
  return (
    <g transform={`translate(${x} ${y}) scale(${PUFF_MIN_SCALE + swell * PUFF_GROWTH})`} opacity={swell * PUFF_MAX_OPACITY}>
      <circle cx={0} cy={0} r={8} fill="#FFFFFF" />
      <circle cx={10} cy={-3} r={10} fill="#FFFFFF" />
      <circle cx={21} cy={1} r={7} fill="#FFFFFF" />
    </g>
  );
};
