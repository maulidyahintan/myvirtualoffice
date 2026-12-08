// Pictures for a child watching TV on the sofa hugging a pillow (action 'watching-tv-hugging-pillow'), in the
// child's rig coordinates (240×400, floor at y≈392): the sofa behind him, his legs hanging over the seat, the
// pillow at his chest and the switched-on TV on a low cabinet at his right (screen right).
import React from 'react';
import type { ChildPalette } from './Mamas';
import { screenGlow, screenHue } from './watchingTv';

const FLOOR_Y = 392;
const SOFA = { body: '#7FA6A0', arm: '#6A918B', cushion: '#8DB5AE', line: '#58807A', leg: '#7A5A44' } as const;
const SOFA_LINE_PX = 4;
/** Backrest, seat and arms of the sofa (rig px). */
const BACKREST = { x: 14, y: 226, width: 212, height: 150, r: 30 } as const;
const SEAT = { x: 24, y: 340, width: 192, height: 34, r: 14 } as const;
const BASE = { x: 14, y: 366, width: 212, bottom: FLOOR_Y - 6, r: 10 } as const;
const SOFA_ARMS = [
  { x: -4, y: 296 },
  { x: 194, y: 296 },
] as const;
const SOFA_ARM_WIDTH = 50;
const SOFA_FEET_X = [24, 200] as const;

/** The sofa he sits on, drawn behind him. */
export const SofaSeat: React.FC = () => (
  <g>
    <rect x={BACKREST.x} y={BACKREST.y} width={BACKREST.width} height={BACKREST.height} rx={BACKREST.r} fill={SOFA.body} stroke={SOFA.line} strokeWidth={SOFA_LINE_PX} />
    <rect x={SEAT.x} y={SEAT.y} width={SEAT.width} height={SEAT.height} rx={SEAT.r} fill={SOFA.cushion} stroke={SOFA.line} strokeWidth={SOFA_LINE_PX} />
    <rect x={BASE.x} y={BASE.y} width={BASE.width} height={BASE.bottom - BASE.y} rx={BASE.r} fill={SOFA.body} stroke={SOFA.line} strokeWidth={SOFA_LINE_PX} />
    {SOFA_ARMS.map((arm) => (
      <rect key={arm.x} x={arm.x} y={arm.y} width={SOFA_ARM_WIDTH} height={BASE.bottom - arm.y} rx={22} fill={SOFA.arm} stroke={SOFA.line} strokeWidth={SOFA_LINE_PX} />
    ))}
    {SOFA_FEET_X.map((x) => (
      <rect key={x} x={x} y={BASE.bottom} width={16} height={6} rx={3} fill={SOFA.leg} />
    ))}
  </g>
);

/** Knees (seen from the front) and short shins hanging over the front of the seat, shoes on the floor. */
const KNEE_Y = 352;
const LEG_SPACING_PX = 36;

export const SofaLegs: React.FC<{ k: ChildPalette; id: string }> = ({ k, id }) => (
  <g>
    {[0, 1].map((i) => {
      const dx = i * LEG_SPACING_PX;
      return (
        <g key={i}>
          <rect x={90 + dx} y={KNEE_Y} width={26} height={30} rx={10} fill={`url(#celana-${id})`} />
          <ellipse cx={103 + dx} cy={KNEE_Y} rx={18} ry={14} fill={k.celanaTerang} stroke={k.garis} strokeWidth={2} />
          <path d={`M${81 + dx} ${FLOOR_Y - 4} Q${80 + dx} 372 ${103 + dx} 370 Q${126 + dx} 372 ${125 + dx} ${FLOOR_Y - 4} Z`} fill={k.sandal} />
          <rect x={79 + dx} y={FLOOR_Y - 8} width={48} height={7} rx={3.5} fill="#D9D9D5" />
        </g>
      );
    })}
  </g>
);

const PILLOW = { fill: '#F7C873', line: '#D9A24E', stripe: '#FBE3B0' } as const;
/** Centre of the hugged pillow, on the chest (body px). */
const PILLOW_CENTRE = { x: 120, y: 264 } as const;
const PILLOW_PATH = 'M-52 -34 Q0 -46 52 -34 Q62 0 52 34 Q0 46 -52 34 Q-62 0 -52 -34 Z';
const PILLOW_TILT_DEG = -4;

/** The soft pillow hugged against the chest, squashed a little when squeezed. */
export const HuggedPillow: React.FC<{ squash: number }> = ({ squash }) => (
  <g transform={`translate(${PILLOW_CENTRE.x} ${PILLOW_CENTRE.y}) rotate(${PILLOW_TILT_DEG}) scale(${1 - squash} ${1 + squash})`}>
    <path d={PILLOW_PATH} fill={PILLOW.fill} stroke={PILLOW.line} strokeWidth={3} strokeLinejoin="round" />
    <path d="M-36 -18 Q0 -26 36 -18" stroke={PILLOW.stripe} strokeWidth={5} fill="none" strokeLinecap="round" />
    <circle cx={0} cy={4} r={5} fill={PILLOW.line} />
  </g>
);

/** The TV on its low cabinet, beside the sofa at the child's right (rig px). */
const TV = { x: 300, screenY: 236, screenWidth: 92, screenHeight: 66, frame: 7 } as const;
const CABINET = { y: 318, width: 112 } as const;
const SCREEN_SATURATION = '55%';
const SCREEN_LIGHTNESS = '72%';
/** The picture's second colour is this far round the colour wheel (degrees). */
const SCREEN_HUE_OFFSET_DEG = 60;
const SUN_BOB_PX = 3;
const SUN_BOB_PERIOD_FRAMES = 20;

/** The switched-on TV: a softly glowing screen whose colours shift slowly, with a little smiling sun on it. */
export const Television: React.FC<{ f: number }> = ({ f }) => {
  const hue = screenHue(f);
  const left = TV.x - TV.screenWidth / 2;
  const sunY = TV.screenY + 26 + Math.sin(f / SUN_BOB_PERIOD_FRAMES) * SUN_BOB_PX;
  return (
    <g>
      <ellipse cx={TV.x} cy={TV.screenY + TV.screenHeight / 2} rx={86} ry={64} fill={`hsl(${hue}, 80%, 85%)`} opacity={screenGlow(f)} />
      <rect x={TV.x - CABINET.width / 2} y={CABINET.y} width={CABINET.width} height={FLOOR_Y - CABINET.y} rx={8} fill="#B98B62" stroke="#8E6845" strokeWidth={3} />
      <line x1={TV.x} y1={CABINET.y + 10} x2={TV.x} y2={FLOOR_Y - 8} stroke="#8E6845" strokeWidth={3} />
      <rect x={TV.x - 10} y={TV.screenY + TV.screenHeight} width={20} height={CABINET.y - TV.screenY - TV.screenHeight} fill="#4A4A52" />
      <rect x={left - TV.frame} y={TV.screenY - TV.frame} width={TV.screenWidth + 2 * TV.frame} height={TV.screenHeight + 2 * TV.frame} rx={8} fill="#3A3A44" />
      <rect x={left} y={TV.screenY} width={TV.screenWidth} height={TV.screenHeight} rx={3} fill={`hsl(${hue}, ${SCREEN_SATURATION}, ${SCREEN_LIGHTNESS})`} />
      <path
        d={`M${left} ${TV.screenY + TV.screenHeight} Q${TV.x} ${TV.screenY + 38} ${left + TV.screenWidth} ${TV.screenY + TV.screenHeight} Z`}
        fill={`hsl(${(hue + SCREEN_HUE_OFFSET_DEG) % 360}, ${SCREEN_SATURATION}, 58%)`}
      />
      <circle cx={TV.x} cy={sunY} r={12} fill="#FFE07A" />
      <path d={`M${TV.x - 5} ${sunY + 2} Q${TV.x} ${sunY + 7} ${TV.x + 5} ${sunY + 2}`} stroke="#C98A2B" strokeWidth={2} fill="none" strokeLinecap="round" />
    </g>
  );
};
