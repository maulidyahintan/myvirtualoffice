// Mamas and Ali tugging one swing between them (action 'tugging-swing-rope'): the swing frame, the two ropes
// pulled out into a V by the children's fists, the tilted seat still in the middle, and both children leaning
// back with a pout. Drawn as one picture centred on Mamas's rig; the motion lives in swingTugMotion.ts.
import React from 'react';
import { eyelid, type RigProps } from './motion';
import { Mamas } from './Mamas';
import { Friend } from './Friend';
import {
  BEAM_Y,
  CHILD_SIDE_OFFSET_PX,
  PARTNER_FRAME_OFFSET,
  SEAT_CENTER,
  SEAT_HALF_WIDTH_PX,
  SWING_CENTER_X,
  gripInScene,
  ropeTop,
  seatEnds,
  seatTilt,
  tugLean,
  type Point,
} from './swingTugMotion';

const RIG_WIDTH = 240;
const FEET_Y = 392;
const FRIEND_SEED = 4;
/** The swing frame: posts stand outside both children, the beam spans them (rig px). */
const POST_X = 250;
const POST_SPLAY_PX = 22;
const BEAM_OVERHANG_PX = 16;
const BEAM_THICKNESS_PX = 14;
const POST_WIDTH_PX = 12;
const ROPE_WIDTH_PX = 5;
const SEAT_THICKNESS_PX = 12;
const WOOD = '#B07A4A';
const WOOD_DARK = '#8A5A33';
const ROPE = '#C9A66B';
const SHADOW = 'rgba(0,0,0,0.15)';

const toPath = (points: Point[]) => points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');

/** A-frame of the swing, behind everything. */
const SwingFrame: React.FC = () => (
  <g>
    {[-1, 1].map((sign) => (
      <line
        key={sign}
        x1={SWING_CENTER_X + sign * POST_X}
        y1={BEAM_Y}
        x2={SWING_CENTER_X + sign * (POST_X + POST_SPLAY_PX)}
        y2={FEET_Y}
        stroke={WOOD_DARK}
        strokeWidth={POST_WIDTH_PX}
        strokeLinecap="round"
      />
    ))}
    <rect
      x={SWING_CENTER_X - POST_X - BEAM_OVERHANG_PX}
      y={BEAM_Y - BEAM_THICKNESS_PX / 2}
      width={2 * (POST_X + BEAM_OVERHANG_PX)}
      height={BEAM_THICKNESS_PX}
      rx={BEAM_THICKNESS_PX / 2}
      fill={WOOD}
      stroke={WOOD_DARK}
      strokeWidth={2.5}
    />
  </g>
);

/** The ropes, each pulled out to a child's fists, and the tilted seat between them. */
const RopesAndSeat: React.FC<{ mamasFrame: number; aliFrame: number }> = ({ mamasFrame, aliFrame }) => {
  const tilt = seatTilt(mamasFrame, aliFrame);
  const ends = seatEnds(tilt);
  const ropes = [
    [ropeTop('left'), gripInScene(mamasFrame, 'left'), ends.left],
    [ropeTop('right'), gripInScene(aliFrame, 'right'), ends.right],
  ];
  return (
    <g>
      {ropes.map((points, i) => (
        <path key={i} d={toPath(points)} stroke={ROPE} strokeWidth={ROPE_WIDTH_PX} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      <g transform={`rotate(${tilt} ${SEAT_CENTER.x} ${SEAT_CENTER.y})`}>
        <rect
          x={SEAT_CENTER.x - SEAT_HALF_WIDTH_PX - ROPE_WIDTH_PX}
          y={SEAT_CENTER.y - SEAT_THICKNESS_PX / 2}
          width={2 * (SEAT_HALF_WIDTH_PX + ROPE_WIDTH_PX)}
          height={SEAT_THICKNESS_PX}
          rx={4}
          fill={WOOD}
          stroke={WOOD_DARK}
          strokeWidth={2.5}
        />
      </g>
    </g>
  );
};

/** One child leaning back from the feet; Ali is the mirror image on the right. */
const TuggingChild: React.FC<{ side: 'left' | 'right'; frame: number; children: React.ReactNode }> = ({ side, frame, children }) => {
  const place = side === 'left' ? `translate(${-CHILD_SIDE_OFFSET_PX} 0)` : `translate(${RIG_WIDTH + CHILD_SIDE_OFFSET_PX} 0) scale(-1 1)`;
  return (
    <g transform={place}>
      <ellipse cx={RIG_WIDTH / 2} cy={FEET_Y} rx={70} ry={10} fill={SHADOW} />
      <g transform={`rotate(${-tugLean(frame)} ${RIG_WIDTH / 2} ${FEET_Y})`}>{children}</g>
    </g>
  );
};

export const SwingTug: React.FC<RigProps> = (rig) => {
  const mamas: RigProps = { ...rig, jalan: null };
  const aliFrame = rig.f + PARTNER_FRAME_OFFSET;
  const ali: RigProps = { ...mamas, f: aliFrame, seed: FRIEND_SEED, tutup: eyelid(aliFrame, FRIEND_SEED), bicara: false, mulut: { buka: 0, bulat: 0 } };
  return (
    <g>
      <SwingFrame />
      <RopesAndSeat mamasFrame={mamas.f} aliFrame={aliFrame} />
      <TuggingChild side="left" frame={mamas.f}>
        <Mamas {...mamas} />
      </TuggingChild>
      <TuggingChild side="right" frame={aliFrame}>
        <Friend {...ali} />
      </TuggingChild>
    </g>
  );
};
