import React, { useId } from 'react';
import { beamAngle, beamGlow, buttonPress } from './flashlightMotion';

const BODY_COLOR = '#3E4F8C';
const BODY_SHADE = '#24305E';
const HEAD_COLOR = '#C9CFE0';
const BUTTON_COLOR = '#E5574B';
const BUTTON_PRESSED_COLOR = '#B8433A';
const LENS_OFF_COLOR = '#E9ECF4';
const LIGHT_COLOR = '#FFD873';
const LIGHT_CORE_COLOR = '#FFF4CC';

/** Flashlight size (rig px): handle from behind the fist to the head, and the lens at the front. */
const HANDLE_BACK_X = -12;
const HANDLE_LENGTH = 28;
const HANDLE_HEIGHT = 12;
const HEAD_LENGTH = 12;
const HEAD_HEIGHT = 18;
const LENS_X = HANDLE_BACK_X + HANDLE_LENGTH + HEAD_LENGTH;
const BUTTON_WIDTH = 8;
const BUTTON_HEIGHT = 5;
/** How far the button sinks when pressed (rig px). */
const BUTTON_TRAVEL = 3;
/** The beam: a soft cone that widens away from the lens (rig px). */
const BEAM_LENGTH = 300;
const BEAM_END_HALF_WIDTH = 70;
const BEAM_MAX_OPACITY = 0.6;
const LENS_GLOW_RADIUS = 16;

/**
 * Small flashlight in Mother's hand, drawn upright in screen space (origin at the palm), pointing towards
 * `direction`. The button sinks once under the thumb, then the warm beam fades in.
 */
export const Flashlight: React.FC<{ elapsed: number; frame: number; direction: 1 | -1 }> = ({ elapsed, frame, direction }) => {
  const id = useId().replace(/:/g, '');
  const glow = beamGlow(elapsed);
  const press = buttonPress(elapsed);
  const buttonColor = press > 0 ? BUTTON_PRESSED_COLOR : BUTTON_COLOR;
  const halfHandle = HANDLE_HEIGHT / 2;
  const halfHead = HEAD_HEIGHT / 2;
  return (
    <g transform={`scale(${direction} 1) rotate(${beamAngle(frame)})`}>
      <defs>
        <linearGradient id={`beam-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={LIGHT_CORE_COLOR} stopOpacity={BEAM_MAX_OPACITY} />
          <stop offset="0.35" stopColor={LIGHT_COLOR} stopOpacity={BEAM_MAX_OPACITY * 0.7} />
          <stop offset="1" stopColor={LIGHT_COLOR} stopOpacity={0} />
        </linearGradient>
        <radialGradient id={`lens-glow-${id}`}>
          <stop offset="0" stopColor={LIGHT_CORE_COLOR} stopOpacity={0.9} />
          <stop offset="1" stopColor={LIGHT_COLOR} stopOpacity={0} />
        </radialGradient>
      </defs>
      {glow > 0 ? (
        <g opacity={glow}>
          <path
            d={`M${LENS_X} ${-halfHead + 2} L${LENS_X + BEAM_LENGTH} ${-BEAM_END_HALF_WIDTH} L${LENS_X + BEAM_LENGTH} ${BEAM_END_HALF_WIDTH} L${LENS_X} ${halfHead - 2} Z`}
            fill={`url(#beam-${id})`}
          />
          <circle cx={LENS_X} cy={0} r={LENS_GLOW_RADIUS} fill={`url(#lens-glow-${id})`} />
        </g>
      ) : null}
      {/* button on top of the handle, under the thumb */}
      <rect
        x={HANDLE_BACK_X + HANDLE_LENGTH / 2 - BUTTON_WIDTH / 2}
        y={-halfHandle - BUTTON_HEIGHT + press * BUTTON_TRAVEL}
        width={BUTTON_WIDTH}
        height={BUTTON_HEIGHT + 1}
        rx={2}
        fill={buttonColor}
        stroke={BODY_SHADE}
        strokeWidth={1.5}
      />
      <rect x={HANDLE_BACK_X} y={-halfHandle} width={HANDLE_LENGTH} height={HANDLE_HEIGHT} rx={5} fill={BODY_COLOR} stroke={BODY_SHADE} strokeWidth={2} />
      <path
        d={`M${HANDLE_BACK_X + HANDLE_LENGTH} ${-halfHandle} L${LENS_X} ${-halfHead} L${LENS_X} ${halfHead} L${HANDLE_BACK_X + HANDLE_LENGTH} ${halfHandle} Z`}
        fill={HEAD_COLOR}
        stroke={BODY_SHADE}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <ellipse cx={LENS_X} cy={0} rx={2.5} ry={halfHead - 1} fill={glow > 0 ? LIGHT_CORE_COLOR : LENS_OFF_COLOR} stroke={BODY_SHADE} strokeWidth={1.5} />
    </g>
  );
};
