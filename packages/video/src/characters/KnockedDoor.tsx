// A closed bedroom door at the child's right (action 'knocking-door'), drawn behind the child in the child rig's
// coordinates (240×400, feet at y≈392), with a soft "tok" floating up beside the knuckles at every knock.
import React from 'react';
import { KNOCK_COUNT, tokOpacity } from './knockingDoor';

/** The door leaf: its left edge just behind the knocking hand, taller than the child (rig px). */
const DOOR = { left: 196, right: 336, top: -150, bottom: 392 };
const DOOR_WIDTH_PX = DOOR.right - DOOR.left;
const DOOR_HEIGHT_PX = DOOR.bottom - DOOR.top;
/** The painted frame around the door leaf (rig px). */
const FRAME_PX = 12;
/** Inset panels on the door leaf (rig px). */
const PANEL_INSET_PX = 20;
const PANEL_GAP_PX = 24;
const PANEL_SPLIT_Y = 150;
const PANEL_CORNER_PX = 6;
/** The round knob, on the side next to the child, below the knocking arm (rig px). */
const KNOB = { x: DOOR.left + 22, y: 290, r: 9 };
/** Where each "tok" floats: up and to the right of the knuckles, one a little higher than the last (rig px). */
const TOK_ORIGIN = { x: 266, y: 186 };
const TOK_STEP = { x: 16, y: -24 };
const TOK_RISE_PX = 8;
const TOK_FONT_PX = 22;

const DoorPanels: React.FC = () => {
  const panelWidth = DOOR_WIDTH_PX - 2 * PANEL_INSET_PX;
  const panels = [
    { y: DOOR.top + PANEL_INSET_PX, height: PANEL_SPLIT_Y - DOOR.top - PANEL_INSET_PX - PANEL_GAP_PX / 2 },
    { y: PANEL_SPLIT_Y + PANEL_GAP_PX / 2, height: DOOR.bottom - PANEL_SPLIT_Y - PANEL_INSET_PX - PANEL_GAP_PX / 2 },
  ];
  return (
    <>
      {panels.map((p) => (
        <rect key={p.y} x={DOOR.left + PANEL_INSET_PX} y={p.y} width={panelWidth} height={p.height} rx={PANEL_CORNER_PX} fill="#B9845A" stroke="#93613C" strokeWidth={3} />
      ))}
    </>
  );
};

/** One soft "tok" of a knock; it rises a little while it fades. */
const Tok: React.FC<{ elapsed: number; index: number }> = ({ elapsed, index }) => {
  const opacity = tokOpacity(elapsed, index);
  if (opacity <= 0) return null;
  const x = TOK_ORIGIN.x + index * TOK_STEP.x;
  const y = TOK_ORIGIN.y + index * TOK_STEP.y - (1 - opacity) * TOK_RISE_PX;
  return (
    <text x={x} y={y} opacity={opacity} fontSize={TOK_FONT_PX} fontWeight={700} fontFamily="sans-serif" fill="#7A4A2A" stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
      tok
    </text>
  );
};

export const KnockedDoor: React.FC<{ elapsed: number }> = ({ elapsed }) => (
  <g>
    <rect x={DOOR.left - FRAME_PX} y={DOOR.top - FRAME_PX} width={DOOR_WIDTH_PX + 2 * FRAME_PX} height={DOOR_HEIGHT_PX + FRAME_PX} fill="#F1E6D4" stroke="#CDBB9E" strokeWidth={3} />
    <rect x={DOOR.left} y={DOOR.top} width={DOOR_WIDTH_PX} height={DOOR_HEIGHT_PX} fill="#C99467" stroke="#93613C" strokeWidth={3} />
    <DoorPanels />
    <circle cx={KNOB.x} cy={KNOB.y} r={KNOB.r} fill="#E5C25A" stroke="#B08D2E" strokeWidth={2} />
    <circle cx={KNOB.x - 3} cy={KNOB.y - 3} r={KNOB.r / 3} fill="#FFF3C4" />
    {Array.from({ length: KNOCK_COUNT }, (_, i) => (
      <Tok key={i} elapsed={elapsed} index={i} />
    ))}
  </g>
);
