// A wooden study desk Mochi dashes under (action 'dashing-under-desk'), drawn in Mochi's rig coordinates
// (240×400, floor at y≈392). The desk stands to the left of where Mochi starts; its front legs are drawn in front
// of Mochi so it really slips under the desk, where it lies curled up and now and then peeks out.
import React from 'react';
import { deskHidingPose, type DeskHidingPose } from './deskHiding';

const WOOD_COLOR = '#C68A55';
const WOOD_DARK = '#A86E3F';
const WOOD_GRAIN = '#B07745';
const BACK_LEG_COLOR = '#8E5C34';
const KNOB_COLOR = '#F3D9A4';
const UNDER_DESK_SHADOW = 'rgba(62,40,24,0.22)';
const RUN_SHADOW = 'rgba(0,0,0,0.12)';

const RIG_CENTER_X = 120;
const FLOOR_Y = 392;
/** Desk top and the apron with a drawer under it (rig px). */
const TOP_LEFT_X = -170;
const TOP_WIDTH_PX = 340;
const TOP_Y = 150;
const TOP_THICKNESS_PX = 18;
const APRON_LEFT_X = -150;
const APRON_WIDTH_PX = 300;
const APRON_TOP_Y = TOP_Y + TOP_THICKNESS_PX;
const APRON_BOTTOM_Y = 196;
const DRAWER_LEFT_X = -138;
const DRAWER_WIDTH_PX = 120;
const DRAWER_INSET_PX = 4;
const KNOB_RADIUS_PX = 5;
/** Legs: the back pair is set in and a little shorter (further away), the front pair stands on the floor. */
const LEG_WIDTH_PX = 16;
const FRONT_LEG_XS = [-160, 144] as const;
const BACK_LEG_XS = [-138, 124] as const;
const BACK_LEG_BOTTOM_Y = 380;
/** Soft shadow on the floor under the desk, and under Mochi while it runs (rig px). */
const UNDER_DESK_RX = 140;
const UNDER_DESK_RY = 12;
const RUN_SHADOW_RX = 64;
const RUN_SHADOW_RY = 7;

/** Everything of the desk that is behind Mochi: top, apron with drawer, back legs, shadow on the floor. */
const DeskBack: React.FC = () => (
  <g>
    <ellipse cx={0} cy={FLOOR_Y - DRAWER_INSET_PX} rx={UNDER_DESK_RX} ry={UNDER_DESK_RY} fill={UNDER_DESK_SHADOW} />
    {BACK_LEG_XS.map((x) => (
      <rect key={x} x={x} y={APRON_BOTTOM_Y} width={LEG_WIDTH_PX} height={BACK_LEG_BOTTOM_Y - APRON_BOTTOM_Y} fill={BACK_LEG_COLOR} />
    ))}
    <rect x={APRON_LEFT_X} y={APRON_TOP_Y} width={APRON_WIDTH_PX} height={APRON_BOTTOM_Y - APRON_TOP_Y} fill={WOOD_DARK} />
    <rect
      x={DRAWER_LEFT_X}
      y={APRON_TOP_Y + DRAWER_INSET_PX}
      width={DRAWER_WIDTH_PX}
      height={APRON_BOTTOM_Y - APRON_TOP_Y - DRAWER_INSET_PX * 2}
      rx={DRAWER_INSET_PX}
      fill={WOOD_COLOR}
    />
    <circle cx={DRAWER_LEFT_X + DRAWER_WIDTH_PX / 2} cy={(APRON_TOP_Y + APRON_BOTTOM_Y) / 2} r={KNOB_RADIUS_PX} fill={KNOB_COLOR} />
    <rect x={TOP_LEFT_X} y={TOP_Y} width={TOP_WIDTH_PX} height={TOP_THICKNESS_PX} rx={DRAWER_INSET_PX * 2} fill={WOOD_COLOR} />
    <path d={`M${TOP_LEFT_X + 20} ${TOP_Y + 9} L${TOP_LEFT_X + TOP_WIDTH_PX - 20} ${TOP_Y + 9}`} stroke={WOOD_GRAIN} strokeWidth={2} strokeLinecap="round" />
  </g>
);

/** The front legs, drawn over Mochi. */
const DeskFrontLegs: React.FC = () => (
  <g>
    {FRONT_LEG_XS.map((x) => (
      <rect key={x} x={x} y={APRON_TOP_Y} width={LEG_WIDTH_PX} height={FLOOR_Y - APRON_TOP_Y} rx={DRAWER_INSET_PX} fill={WOOD_COLOR} stroke={WOOD_DARK} strokeWidth={2} />
    ))}
  </g>
);

function bodyTransform(pose: DeskHidingPose): string {
  const scale = `translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(${pose.scaleX} ${pose.scaleY}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
  return `translate(${pose.x} ${-pose.lift}) ${scale}`;
}

interface MochiUnderDeskProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: DeskHidingPose) => React.ReactNode;
}

/** Mochi startled, dashing under the study desk and lying curled up there, peeking out now and then. */
export const MochiUnderDesk: React.FC<MochiUnderDeskProps> = ({ elapsed, renderMochi }) => {
  const pose = deskHidingPose(elapsed);
  return (
    <g>
      <DeskBack />
      <ellipse cx={RIG_CENTER_X + pose.x} cy={FLOOR_Y} rx={RUN_SHADOW_RX * pose.scaleX} ry={RUN_SHADOW_RY} fill={RUN_SHADOW} />
      <g transform={bodyTransform(pose)}>{renderMochi(pose)}</g>
      <DeskFrontLegs />
    </g>
  );
};
