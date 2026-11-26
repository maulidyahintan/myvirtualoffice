import React from 'react';
import { ANT_ROW, antOpacity, antPosition, dipperGrips, dipperPlacement } from './waterDipper';

const DIPPER_COLOR = '#4FA3D9';
const DIPPER_DARK = '#357FB3';
const DIPPER_LIGHT = '#9BD0F0';
const WATER_COLOR = '#7FC8F2';
const WATER_SHINE = '#E4F5FF';
const HANDLE_PX = 10;
/** The handle sticks out this far behind the back hand (rig px). */
const HANDLE_TAIL_PX = 10;
/** The water surface shimmers very slowly (frames per radian, share of its width). */
const SHIMMER_PERIOD_FRAMES = 22;
const SHIMMER_SHARE = 0.08;
const DEG_PER_RAD = 180 / Math.PI;

const ANT_COLOR = '#5A3A2E';
/** The ant legs patter slowly (frames per radian, degrees). */
const ANT_STEP_PERIOD_FRAMES = 3;
const ANT_LEG_SWING_DEG = 18;
/** Each ant's legs start at a different point of their step. */
const ANT_STEP_OFFSET = 1.7;

/** A plastic water dipper (gayung) full of water, held by its handle with both hands. */
export const WaterDipper: React.FC<{ elapsed: number; f: number }> = ({ elapsed, f }) => {
  const { back } = dipperGrips(elapsed, f);
  const { cup, handleDeg, cupDeg } = dipperPlacement(elapsed, f);
  const along = handleDeg / DEG_PER_RAD;
  const tail = { x: back.x - Math.cos(along) * HANDLE_TAIL_PX, y: back.y - Math.sin(along) * HANDLE_TAIL_PX };
  const shimmer = 1 + Math.sin(f / SHIMMER_PERIOD_FRAMES) * SHIMMER_SHARE;
  return (
    <g>
      <line x1={tail.x} y1={tail.y} x2={cup.x} y2={cup.y} stroke={DIPPER_DARK} strokeWidth={HANDLE_PX + 3} strokeLinecap="round" />
      <line x1={tail.x} y1={tail.y} x2={cup.x} y2={cup.y} stroke={DIPPER_COLOR} strokeWidth={HANDLE_PX} strokeLinecap="round" />
      <g transform={`translate(${cup.x} ${cup.y}) rotate(${cupDeg})`}>
        <path d="M-22 -16 L22 -16 L18 14 Q0 24 -18 14 Z" fill={DIPPER_COLOR} stroke={DIPPER_DARK} strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M-15 -8 L-13 10" stroke={DIPPER_LIGHT} strokeWidth={4} strokeLinecap="round" opacity={0.7} />
        <ellipse cx={0} cy={-16} rx={22} ry={6} fill={DIPPER_DARK} />
        <ellipse cx={0} cy={-15} rx={19} ry={4.5} fill={WATER_COLOR} />
        <ellipse cx={-5} cy={-15.5} rx={7 * shimmer} ry={1.5} fill={WATER_SHINE} opacity={0.8} />
      </g>
    </g>
  );
};

/** One small ant seen from the side, its legs pattering. */
const Ant: React.FC<{ x: number; y: number; f: number; seed: number }> = ({ x, y, f, seed }) => {
  const swing = Math.sin(f / ANT_STEP_PERIOD_FRAMES + seed) * ANT_LEG_SWING_DEG;
  return (
    <g transform={`translate(${x} ${y})`} opacity={antOpacity(x)}>
      {[-4, 0, 4].map((legX, i) => (
        <line key={legX} x1={legX} y1={-4} x2={legX} y2={1} stroke={ANT_COLOR} strokeWidth={1.4} strokeLinecap="round" transform={`rotate(${i % 2 ? -swing : swing} ${legX} -4)`} />
      ))}
      <ellipse cx={-7} cy={-5} rx={4.5} ry={3.5} fill={ANT_COLOR} />
      <ellipse cx={0} cy={-5} rx={2.5} ry={2} fill={ANT_COLOR} />
      <circle cx={6} cy={-6} r={3} fill={ANT_COLOR} />
      <path d="M7 -8 Q9 -13 12 -12" stroke={ANT_COLOR} strokeWidth={1.2} fill="none" strokeLinecap="round" />
    </g>
  );
};

/** A row of ants marching slowly along the ground beside the child. */
export const AntRow: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {Array.from({ length: ANT_ROW.count }, (_, i) => {
      const { x, y } = antPosition(i, f);
      return <Ant key={i} x={x} y={y} f={f} seed={i * ANT_STEP_OFFSET} />;
    })}
  </g>
);
