// The sofa Mochi hides behind (action 'hiding-behind-sofa') and the fluffy tail poking up over its backrest,
// in Mochi's rig coordinates (240 x 400, feet at y 392). Colours match the living-room sofa.
import React from 'react';
import { tailRise, tailSway } from './sofaHide';

export const SOFA = { body: '#7FA6A0', arm: '#6A918B', cushion: '#8DB5AE', line: '#58807A', leg: '#7A5A44' } as const;
/** Top of the backrest (rig px): Mochi's ears stay below it once it has landed. */
const BACKREST_TOP_Y = 130;
const FLOOR_Y = 392;
const LEG_XS = [-90, 310];

/** Sofa drawn in front of Mochi: backrest, two seat cushions, arms and short legs. */
export const Sofa: React.FC = () => (
  <g>
    <rect x={-80} y={BACKREST_TOP_Y} width={400} height={180} rx={36} fill={SOFA.body} stroke={SOFA.line} strokeWidth={4} />
    <path d={`M120 ${BACKREST_TOP_Y + 14} L120 260`} stroke={SOFA.line} strokeWidth={4} strokeLinecap="round" />
    <rect x={-60} y={262} width={180} height={64} rx={20} fill={SOFA.cushion} stroke={SOFA.line} strokeWidth={4} />
    <rect x={120} y={262} width={180} height={64} rx={20} fill={SOFA.cushion} stroke={SOFA.line} strokeWidth={4} />
    <rect x={-80} y={318} width={400} height={FLOOR_Y - 318} rx={16} fill={SOFA.body} stroke={SOFA.line} strokeWidth={4} />
    <rect x={-112} y={216} width={74} height={FLOOR_Y - 216} rx={30} fill={SOFA.arm} stroke={SOFA.line} strokeWidth={4} />
    <rect x={278} y={216} width={74} height={FLOOR_Y - 216} rx={30} fill={SOFA.arm} stroke={SOFA.line} strokeWidth={4} />
    {LEG_XS.map((x) => (
      <rect key={x} x={x} y={FLOOR_Y - 6} width={20} height={12} rx={4} fill={SOFA.leg} />
    ))}
  </g>
);

/** The tail rises from this hidden point behind the backrest. */
const TAIL_BASE = { x: 170, y: 250 } as const;
const TAIL_PATH = `M${TAIL_BASE.x} ${TAIL_BASE.y} Q215 150 180 72`;
/** How far below its raised spot the tail starts, out of sight behind the backrest (rig px). */
const TAIL_HIDDEN_DROP_PX = 160;
const TAIL_OUTLINE_WIDTH = 50;
const TAIL_FUR_WIDTH = 42;
const STRIPES = ['M178 128 Q196 122 210 132', 'M174 100 Q190 94 202 104'];

export interface TailColors {
  fur: string;
  stripe: string;
  tip: string;
}

/** Mochi's fluffy tail sticking up over the backrest and swaying slowly; drawn behind the sofa. */
export const PokingTail: React.FC<{ f: number; elapsed: number; colors: TailColors }> = ({ f, elapsed, colors }) => {
  const drop = (1 - tailRise(elapsed)) * TAIL_HIDDEN_DROP_PX;
  return (
    <g transform={`translate(0 ${drop}) rotate(${tailSway(f)} ${TAIL_BASE.x} ${TAIL_BASE.y})`}>
      <path d={TAIL_PATH} stroke={colors.stripe} strokeWidth={TAIL_OUTLINE_WIDTH} fill="none" strokeLinecap="round" />
      <path d={TAIL_PATH} stroke={colors.fur} strokeWidth={TAIL_FUR_WIDTH} fill="none" strokeLinecap="round" />
      {STRIPES.map((d) => (
        <path key={d} d={d} stroke={colors.stripe} strokeWidth={6} fill="none" strokeLinecap="round" />
      ))}
      <circle cx={180} cy={76} r={16} fill={colors.tip} />
    </g>
  );
};
