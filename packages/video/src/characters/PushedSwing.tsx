// The swing Mamas pushes (action 'pushing-swing'): a wooden swing frame at his right with Ali sitting on the seat,
// holding the ropes and swaying gently. Drawn behind Mamas in his rig, so Mamas's palms land on Ali's back.
import React from 'react';
import type { RigProps } from './motion';
import { eyelid } from './motion';
import { Friend } from './Friend';
import { RIDER_CENTER_X, RIDER_SCALE, RIDER_SEAT_Y, ROPE_LENGTH_PX, SWING_PIVOT, swingAngleDeg } from './pushingSwing';

const FLOOR_Y = 392;
/** The top bar reaches this far each side of where the ropes hang; the legs splay out at the floor (rig px). */
const BAR_HALF_LENGTH_PX = 120;
const LEG_SPLAY_PX = 26;
const POST_WIDTH_PX = 12;
const WOOD = '#B9814F';
const WOOD_DARK = '#8E5E35';
/** In Ali's rig: the ropes run up past his hands, and the seat board sits under his hips (rig px). */
const ROPE_HALF_GAP = 92;
const ROPE_WIDTH_PX = 5;
const SEAT = { halfWidth: 100, top: RIDER_SEAT_Y - 6, height: 14 };
/** Ali's seed, so his blinking matches his own figure elsewhere. */
const ALI_SEED = 4;

/** One A-shaped end of the swing frame, two legs splaying to the floor. */
const FrameEnd: React.FC<{ x: number }> = ({ x }) => (
  <g stroke={WOOD_DARK} strokeWidth={POST_WIDTH_PX} strokeLinecap="round">
    <line x1={x} y1={SWING_PIVOT.y} x2={x - LEG_SPLAY_PX} y2={FLOOR_Y} />
    <line x1={x} y1={SWING_PIVOT.y} x2={x + LEG_SPLAY_PX} y2={FLOOR_Y} />
  </g>
);

/** Ali, happy on the swing, his hands on the ropes. */
const Rider: React.FC<{ f: number }> = ({ f }) => {
  const rig: RigProps = {
    expression: 'happy',
    bicara: false,
    lambai: false,
    f,
    tutup: eyelid(f, ALI_SEED),
    mulut: { buka: 0, bulat: 0 },
    lihatX: 0,
    seed: ALI_SEED,
    jalan: null,
  };
  return <Friend {...rig} />;
};

export const PushedSwing: React.FC<{ elapsed: number; f: number }> = ({ elapsed, f }) => (
  <g>
    <FrameEnd x={SWING_PIVOT.x - BAR_HALF_LENGTH_PX} />
    <FrameEnd x={SWING_PIVOT.x + BAR_HALF_LENGTH_PX} />
    <rect
      x={SWING_PIVOT.x - BAR_HALF_LENGTH_PX - POST_WIDTH_PX}
      y={SWING_PIVOT.y - POST_WIDTH_PX / 2}
      width={2 * (BAR_HALF_LENGTH_PX + POST_WIDTH_PX)}
      height={POST_WIDTH_PX}
      rx={POST_WIDTH_PX / 2}
      fill={WOOD}
      stroke={WOOD_DARK}
      strokeWidth={2}
    />
    <g transform={`translate(${SWING_PIVOT.x} ${SWING_PIVOT.y}) rotate(${-swingAngleDeg(elapsed)})`}>
      <g transform={`translate(0 ${ROPE_LENGTH_PX}) scale(${RIDER_SCALE}) translate(${-RIDER_CENTER_X} ${-RIDER_SEAT_Y})`}>
        {[-1, 1].map((side) => (
          <line
            key={side}
            x1={RIDER_CENTER_X + side * ROPE_HALF_GAP}
            y1={-ROPE_LENGTH_PX / RIDER_SCALE + RIDER_SEAT_Y}
            x2={RIDER_CENTER_X + side * ROPE_HALF_GAP}
            y2={SEAT.top}
            stroke="#7A6A55"
            strokeWidth={ROPE_WIDTH_PX / RIDER_SCALE}
          />
        ))}
        <Rider f={f} />
        <rect x={RIDER_CENTER_X - SEAT.halfWidth} y={SEAT.top} width={2 * SEAT.halfWidth} height={SEAT.height} rx={5} fill={WOOD} stroke={WOOD_DARK} strokeWidth={3} />
      </g>
    </g>
  </g>
);
