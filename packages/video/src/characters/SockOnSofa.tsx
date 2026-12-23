// A sofa with a soft blanket on its seat, out from under which Mochi crawls with Mamas's blue sock over its head, then
// shakes its head to get it off (action 'shaking-sock-off-head'). Drawn in Mochi's rig coordinates (240×400, floor at
// y≈392). Mochi is drawn between the backrest and the blanket, so it starts hidden under the blanket's heap.
import React from 'react';
import { SOFA } from './Sofa';
import {
  BLANKET_BASE_Y,
  BLANKET_LEFT_X,
  SEAT_LIFT_PX,
  blanketControlY,
  blanketRightX,
  blanketShape,
  sockShakePose,
  type SockShakePose,
} from './sockShake';

const FLOOR_Y = 392;
const RIG_CENTER_X = 120;
const OUTLINE_PX = 4;
const SOCK_OUTLINE_PX = 3;

/** Sofa (rig px): backrest, seat cushions, seat front, arms and legs. */
const BACKREST_TOP_Y = 110;
const BACKREST_HEIGHT_PX = 190;
const SOFA_LEFT_X = -80;
const SOFA_WIDTH_PX = 400;
const CUSHION_TOP_Y = 282;
const CUSHION_HEIGHT_PX = 44;
const CUSHION_WIDTH_PX = 180;
const CUSHION_LEFT_X = -60;
const SEAT_FRONT_TOP_Y = 318;
const ARM_TOP_Y = 216;
const ARM_WIDTH_PX = 74;
const ARM_XS = [-112, 278];
const LEG_XS = [-90, 310];
const LEG_WIDTH_PX = 20;
const LEG_HEIGHT_PX = 12;

const BLANKET = { cloth: '#F4C86A', edge: '#C99A3E', check: '#FBE3A8' } as const;
/** How far the blanket hangs down over the front of the seat, and the sag of its hem (rig px). */
const BLANKET_DRAPE_Y = 344;
const BLANKET_HEM_SAG_PX = 10;
/** Pale stripes across the blanket, as fractions of its width. */
const BLANKET_STRIPES = [0.25, 0.5, 0.75];
const STRIPE_PX = 6;

const SOCK = { cloth: '#5B8DEF', edge: '#3D66B8', cuff: '#A9C8FF', stripe: '#FFFFFF' } as const;
/** The sock pulled over Mochi's head like a cap, with little bumps over the ears and a ribbed cuff (Mochi head px). */
const SOCK_BODY =
  'M52 250 C48 214 52 186 60 164 Q68 140 86 156 Q120 144 154 156 Q172 140 180 164 C188 186 194 214 190 250 Q120 262 52 250 Z';
const SOCK_CUFF = 'M52 250 Q120 262 190 250 L190 236 Q120 248 53 236 Z';
const SOCK_STRIPE = 'M56 204 Q120 188 190 206';
const CUFF_RIB_XS = [72, 96, 120, 144, 168];
const CUFF_RIB_TOP_Y = 242;
const CUFF_RIB_BOTTOM_Y = 252;
/** The floppy toe hanging off the right side of the head, swinging around where it bends. */
const SOCK_TOE = 'M178 162 C212 158 236 188 230 222 C226 240 204 242 200 226 C196 212 194 200 184 196 Z';
const TOE_PIVOT = { x: 184, y: 176 } as const;

/** Backrest and seat cushions, behind Mochi. */
const SofaBack: React.FC = () => (
  <g>
    <rect x={SOFA_LEFT_X} y={BACKREST_TOP_Y} width={SOFA_WIDTH_PX} height={BACKREST_HEIGHT_PX} rx={36} fill={SOFA.body} stroke={SOFA.line} strokeWidth={OUTLINE_PX} />
    <path d={`M${RIG_CENTER_X} ${BACKREST_TOP_Y + 14} L${RIG_CENTER_X} ${CUSHION_TOP_Y - 10}`} stroke={SOFA.line} strokeWidth={OUTLINE_PX} strokeLinecap="round" />
    {[CUSHION_LEFT_X, CUSHION_LEFT_X + CUSHION_WIDTH_PX].map((x) => (
      <rect key={x} x={x} y={CUSHION_TOP_Y} width={CUSHION_WIDTH_PX} height={CUSHION_HEIGHT_PX} rx={20} fill={SOFA.cushion} stroke={SOFA.line} strokeWidth={OUTLINE_PX} />
    ))}
  </g>
);

/** Front of the seat, in front of Mochi's paws (the blanket hangs over it). */
const SeatFront: React.FC = () => (
  <g>
    <rect x={SOFA_LEFT_X} y={SEAT_FRONT_TOP_Y} width={SOFA_WIDTH_PX} height={FLOOR_Y - SEAT_FRONT_TOP_Y} rx={16} fill={SOFA.body} stroke={SOFA.line} strokeWidth={OUTLINE_PX} />
    {LEG_XS.map((x) => (
      <rect key={x} x={x} y={FLOOR_Y - LEG_HEIGHT_PX / 2} width={LEG_WIDTH_PX} height={LEG_HEIGHT_PX} rx={4} fill={SOFA.leg} />
    ))}
  </g>
);

/** The sofa's arms, in front of everything (the blanket's left end is tucked under one). */
const SofaArms: React.FC = () => (
  <g>
    {ARM_XS.map((x) => (
      <rect key={x} x={x} y={ARM_TOP_Y} width={ARM_WIDTH_PX} height={FLOOR_Y - ARM_TOP_Y} rx={30} fill={SOFA.arm} stroke={SOFA.line} strokeWidth={OUTLINE_PX} />
    ))}
  </g>
);

/** The blanket on the seat: heaped and wiggling over the hidden cat, sinking flat as it crawls out. */
const Blanket: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const shape = blanketShape(elapsed);
  const left = BLANKET_LEFT_X;
  const right = blanketRightX(shape);
  const top = blanketControlY(shape);
  const outline = `M${left} ${BLANKET_DRAPE_Y} L${left} ${BLANKET_BASE_Y} C${left} ${top} ${right} ${top} ${right} ${BLANKET_BASE_Y} L${right} ${BLANKET_DRAPE_Y} Q${(left + right) / 2} ${BLANKET_DRAPE_Y + BLANKET_HEM_SAG_PX} ${left} ${BLANKET_DRAPE_Y} Z`;
  return (
    <g>
      <path d={outline} fill={BLANKET.cloth} stroke={BLANKET.edge} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
      <clipPath id="sock-sofa-blanket">
        <path d={outline} />
      </clipPath>
      <g clipPath="url(#sock-sofa-blanket)">
        {BLANKET_STRIPES.map((fraction) => {
          const x = left + (right - left) * fraction;
          return <line key={fraction} x1={x} y1={0} x2={x} y2={FLOOR_Y} stroke={BLANKET.check} strokeWidth={STRIPE_PX} />;
        })}
      </g>
    </g>
  );
};

/** Mamas's blue sock over Mochi's head, drawn inside the head so it shakes along; it lifts a little and its toe flops. */
export const SockOnHead: React.FC<{ pose: SockShakePose }> = ({ pose }) => (
  <g transform={`translate(0 ${-pose.sockLiftPx})`}>
    <path d={SOCK_TOE} transform={`rotate(${pose.toeSwingDeg} ${TOE_PIVOT.x} ${TOE_PIVOT.y})`} fill={SOCK.cloth} stroke={SOCK.edge} strokeWidth={SOCK_OUTLINE_PX} strokeLinejoin="round" />
    <path d={SOCK_BODY} fill={SOCK.cloth} stroke={SOCK.edge} strokeWidth={SOCK_OUTLINE_PX} strokeLinejoin="round" />
    <path d={SOCK_STRIPE} stroke={SOCK.stripe} strokeWidth={STRIPE_PX} fill="none" strokeLinecap="round" />
    <path d={SOCK_CUFF} fill={SOCK.cuff} stroke={SOCK.edge} strokeWidth={SOCK_OUTLINE_PX} strokeLinejoin="round" />
    {CUFF_RIB_XS.map((x) => (
      <line key={x} x1={x} y1={CUFF_RIB_TOP_Y} x2={x} y2={CUFF_RIB_BOTTOM_Y} stroke={SOCK.edge} strokeWidth={1.5} strokeLinecap="round" />
    ))}
  </g>
);

function bodyTransform(pose: SockShakePose): string {
  return `translate(${pose.x} ${-SEAT_LIFT_PX}) translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(${pose.scaleX} ${pose.scaleY}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
}

interface MochiShakingSockProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself (with the sock on its head) in the given pose, so this file doesn't depend on the Mochi rig */
  renderMochi: (pose: SockShakePose) => React.ReactNode;
}

/** Mochi crawling out from under the blanket on the sofa and shaking its head to get the sock off. */
export const MochiShakingSock: React.FC<MochiShakingSockProps> = ({ elapsed, renderMochi }) => {
  const pose = sockShakePose(elapsed);
  return (
    <g>
      <SofaBack />
      <g transform={bodyTransform(pose)}>{renderMochi(pose)}</g>
      <SeatFront />
      <Blanket elapsed={elapsed} />
      <SofaArms />
    </g>
  );
};
