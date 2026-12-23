// The end of Mamas's blanket lying over his legs, with his bare foot poking out, for Mochi's action
// 'stretching-and-rubbing-toe': Mochi crawls out from under the blanket, stretches long, rubs its head against the big
// toe and curls up asleep beside the foot. Drawn in Mochi's rig coordinates (240×400, floor at y≈392); Mochi is drawn
// behind the foot and the blanket, so it starts hidden under the blanket's heap.
import React from 'react';
import {
  BLANKET_LEFT,
  BLANKET_RIGHT,
  SLEEP_X_PX,
  TOE,
  blanketControlY,
  stretchAtToePose,
  toeBendDeg,
  type StretchAtToePose,
} from './stretchingAtToe';

const FLOOR_Y = 392;
const RIG_CENTER_X = 120;
const OUTLINE_PX = 3;
/** Where Mochi's front paw rests (rig px): the body tips front-down around it while stretching. */
const FRONT_PAW_X = 88;

/** Same soft pink blanket as Mamas's bed. */
const BLANKET = { base: '#F2A7B5', shade: '#D98597', dots: '#FFF6E0' } as const;
const BLANKET_DOT_RADIUS_PX = 5;
/** Polka dots on the blanket (rig px), clipped to its outline so they sink along with it. */
const BLANKET_DOTS = [
  { x: -220, y: 352 },
  { x: -170, y: 372 },
  { x: -130, y: 340 },
  { x: -80, y: 366 },
  { x: -30, y: 348 },
  { x: -10, y: 378 },
];
const SKIN = { base: '#F6CBAE', line: '#E9A687' } as const;

/** Mamas's bare foot resting on its heel, toes up, the ankle tucked under the blanket's end (rig px). */
const FOOT = 'M8 344 Q30 342 38 332 Q58 324 62 348 Q64 378 50 390 Q30 396 8 390 Z';
/** The two small toes beside the big one. */
const SMALL_TOES = [
  { x: 39, y: 331, r: 6 },
  { x: 31, y: 336, r: 5 },
];
const BIG_TOE_RY_PX = 11;
/** The big toe bends back around where it joins the foot. */
const TOE_PIVOT = { x: TOE.x, y: TOE.y + BIG_TOE_RY_PX } as const;

/** Mamas's foot; the big toe bends a little each time Mochi's head rubs against it. */
const BareFoot: React.FC<{ elapsed: number }> = ({ elapsed }) => (
  <g>
    {SMALL_TOES.map((toe) => (
      <circle key={toe.x} cx={toe.x} cy={toe.y} r={toe.r} fill={SKIN.base} stroke={SKIN.line} strokeWidth={OUTLINE_PX} />
    ))}
    <path d={FOOT} fill={SKIN.base} stroke={SKIN.line} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
    <ellipse
      cx={TOE.x}
      cy={TOE.y}
      rx={TOE.radius}
      ry={BIG_TOE_RY_PX}
      transform={`rotate(${toeBendDeg(elapsed)} ${TOE_PIVOT.x} ${TOE_PIVOT.y})`}
      fill={SKIN.base}
      stroke={SKIN.line}
      strokeWidth={OUTLINE_PX}
    />
  </g>
);

/** The blanket's end over Mamas's legs: heaped and bobbing over the hidden cat, sinking down as it crawls out. */
const BlanketEnd: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const controlY = blanketControlY(elapsed);
  const outline = `M${BLANKET_LEFT.x} ${FLOOR_Y} L${BLANKET_LEFT.x} ${BLANKET_LEFT.y} C${BLANKET_LEFT.x} ${controlY} ${BLANKET_RIGHT.x} ${controlY} ${BLANKET_RIGHT.x} ${BLANKET_RIGHT.y} L${BLANKET_RIGHT.x} ${FLOOR_Y} Z`;
  return (
    <g>
      <path d={outline} fill={BLANKET.base} stroke={BLANKET.shade} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
      <clipPath id="toe-blanket-end">
        <path d={outline} />
      </clipPath>
      <g clipPath="url(#toe-blanket-end)">
        {BLANKET_DOTS.map((dot) => (
          <circle key={dot.x} cx={dot.x} cy={dot.y} r={BLANKET_DOT_RADIUS_PX} fill={BLANKET.dots} />
        ))}
      </g>
    </g>
  );
};

/** Places the awake cat: shifted sideways, tipped front-down around its front paw, and stretched around the floor. */
function awakeTransform(pose: StretchAtToePose): string {
  const frontPawX = FRONT_PAW_X + pose.frontPaw.dx;
  return `translate(${pose.x} 0) rotate(${pose.bodyTiltDeg} ${frontPawX} ${FLOOR_Y}) translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(${pose.scaleX} ${pose.scaleY}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
}

interface MochiStretchingAtToeProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the awake cat in the given pose, so this file doesn't depend on the Mochi rig */
  renderMochi: (pose: StretchAtToePose) => React.ReactNode;
  /** draws the cat curled up asleep */
  renderSleeping: () => React.ReactNode;
}

/** Mochi coming out from under Mamas's blanket, stretching, rubbing his big toe and curling up asleep by his foot. */
export const MochiStretchingAtToe: React.FC<MochiStretchingAtToeProps> = ({ elapsed, renderMochi, renderSleeping }) => {
  const pose = stretchAtToePose(elapsed);
  return (
    <g>
      {pose.asleep < 1 ? (
        <g opacity={1 - pose.asleep} transform={awakeTransform(pose)}>
          {renderMochi(pose)}
        </g>
      ) : null}
      {pose.asleep > 0 ? (
        <g opacity={pose.asleep} transform={`translate(${SLEEP_X_PX} 0)`}>
          {renderSleeping()}
        </g>
      ) : null}
      <BareFoot elapsed={elapsed} />
      <BlanketEnd elapsed={elapsed} />
    </g>
  );
};
