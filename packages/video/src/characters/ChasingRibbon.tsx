// Mochi turning round and round on a round carpet after the loose end of the red ribbon bow at its neck, then sitting
// down dizzy with little stars circling its head (action 'chasing-own-ribbon'). Drawn in Mochi's rig coordinates
// (240×400, floor at y≈392); the carpet, ribbon and stars are drawn with it.
import React from 'react';
import type { PawOffset } from './pushingToyCar';
import { ribbonChasePose, starOpacity, starOrbitAngle, type RibbonChasePose } from './chasingOwnRibbon';

const RIBBON = { fill: '#E0464B', edge: '#A82E33' } as const;
const CARPET = { fill: '#7FB6C9', edge: '#5A8FA3', band: '#F3E3C3' } as const;
const STAR = { fill: '#FFD45C', edge: '#E0A93A' } as const;
const SHADOW_COLOR = '#2E3B44';

const FLOOR_Y = 392;
const RIG_CENTER_X = 120;
const OUTLINE_PX = 2.5;

/** Round carpet under Mochi: centre, half-width and half-depth, and the inner band (rig px). */
const CARPET_Y = 384;
const CARPET_RX = 122;
const CARPET_RY = 20;
const CARPET_BAND_INSET_PX = 14;
const CARPET_BAND_STROKE_PX = 4;
/** Soft shadow under Mochi on the carpet (rig px, opacity). */
const SHADOW_RX = 74;
const SHADOW_RY = 9;
const SHADOW_OPACITY = 0.18;

/** Ribbon collar at Mochi's neck: band ends and sag, bow centre and loop size (rig px). */
const COLLAR_Y = 280;
const COLLAR_HALF_WIDTH_PX = 40;
const COLLAR_SAG_PX = 20;
const COLLAR_STROKE_PX = 7;
const BOW_Y = 292;
const BOW_LOOP_WIDTH_PX = 20;
const BOW_LOOP_HALF_HEIGHT_PX = 11;
const BOW_KNOT_RADIUS_PX = 5;
/** The loose ribbon end: how far it swings out sideways, how far it hangs, its width (rig px). */
const END_REACH_PX = 84;
const END_HANG_PX = 46;
const END_RISE_WHEN_SWUNG_PX = 20;
const END_WIDTH_PX = 9;
/** The loose end bends this fraction of its sideways reach from the knot before swinging out. */
const END_BEND_FRACTION = 0.3;
/** Gentle flutter of the loose end (rig px) and its period (frames). */
const END_FLUTTER_PX = 4;
const END_FLUTTER_PERIOD_FRAMES = 20;

/** Dizzy stars: centre of their circle above the head, its size, star count and star size (rig px). */
const STAR_CENTER_Y = 168;
const STAR_ORBIT_RX = 62;
const STAR_ORBIT_RY = 16;
const STAR_COUNT = 3;
const STAR_OUTER_RADIUS_PX = 11;
const STAR_INNER_RADIUS_PX = 5;
const STAR_POINTS = 5;

function bowLoop(direction: number): string {
  const tipX = RIG_CENTER_X + direction * BOW_LOOP_WIDTH_PX;
  return `M${RIG_CENTER_X} ${BOW_Y} L${tipX} ${BOW_Y - BOW_LOOP_HALF_HEIGHT_PX} Q${tipX + direction * 4} ${BOW_Y} ${tipX} ${BOW_Y + BOW_LOOP_HALF_HEIGHT_PX} Z`;
}

/** Curve of the loose ribbon end from the knot to its tip, swung to `side` (-1 .. 1). */
function looseEndPath(side: number, elapsed: number): string {
  const flutter = Math.sin((elapsed / END_FLUTTER_PERIOD_FRAMES) * Math.PI * 2) * END_FLUTTER_PX;
  const tipX = RIG_CENTER_X + side * END_REACH_PX + flutter;
  const tipY = BOW_Y + END_HANG_PX - Math.abs(side) * END_RISE_WHEN_SWUNG_PX;
  const bendX = RIG_CENTER_X + side * END_REACH_PX * END_BEND_FRACTION;
  const bendY = BOW_Y + END_HANG_PX + flutter;
  return `M${RIG_CENTER_X} ${BOW_Y} Q${bendX} ${bendY} ${tipX} ${tipY}`;
}

/** Red ribbon round Mochi's neck with a bow and one loose end swinging out; follows the head's bow. */
const RibbonWithLooseEnd: React.FC<{ side: number; headBowPx: number; elapsed: number }> = ({ side, headBowPx, elapsed }) => {
  const loose = looseEndPath(side, elapsed);
  return (
    <g transform={`translate(0 ${headBowPx})`}>
      <path
        d={`M${RIG_CENTER_X - COLLAR_HALF_WIDTH_PX} ${COLLAR_Y} Q${RIG_CENTER_X} ${COLLAR_Y + COLLAR_SAG_PX} ${RIG_CENTER_X + COLLAR_HALF_WIDTH_PX} ${COLLAR_Y}`}
        stroke={RIBBON.fill}
        strokeWidth={COLLAR_STROKE_PX}
        fill="none"
        strokeLinecap="round"
      />
      <path d={loose} stroke={RIBBON.edge} strokeWidth={END_WIDTH_PX + OUTLINE_PX * 2} fill="none" strokeLinecap="round" />
      <path d={loose} stroke={RIBBON.fill} strokeWidth={END_WIDTH_PX} fill="none" strokeLinecap="round" />
      {[-1, 1].map((direction) => (
        <path key={direction} d={bowLoop(direction)} fill={RIBBON.fill} stroke={RIBBON.edge} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
      ))}
      <circle cx={RIG_CENTER_X} cy={BOW_Y} r={BOW_KNOT_RADIUS_PX} fill={RIBBON.fill} stroke={RIBBON.edge} strokeWidth={OUTLINE_PX} />
    </g>
  );
};

const Carpet: React.FC = () => (
  <g>
    <ellipse cx={RIG_CENTER_X} cy={CARPET_Y} rx={CARPET_RX} ry={CARPET_RY} fill={CARPET.fill} stroke={CARPET.edge} strokeWidth={OUTLINE_PX} />
    <ellipse
      cx={RIG_CENTER_X}
      cy={CARPET_Y}
      rx={CARPET_RX - CARPET_BAND_INSET_PX}
      ry={CARPET_RY - CARPET_BAND_INSET_PX / 3}
      fill="none"
      stroke={CARPET.band}
      strokeWidth={CARPET_BAND_STROKE_PX}
    />
    <ellipse cx={RIG_CENTER_X} cy={FLOOR_Y - SHADOW_RY} rx={SHADOW_RX} ry={SHADOW_RY} fill={SHADOW_COLOR} opacity={SHADOW_OPACITY} />
  </g>
);

function starPath(cx: number, cy: number): string {
  const corners = Array.from({ length: STAR_POINTS * 2 }, (_, i) => {
    const radius = i % 2 === 0 ? STAR_OUTER_RADIUS_PX : STAR_INNER_RADIUS_PX;
    const angle = (i / (STAR_POINTS * 2)) * Math.PI * 2 - Math.PI / 2;
    return `${(cx + Math.cos(angle) * radius).toFixed(1)} ${(cy + Math.sin(angle) * radius).toFixed(1)}`;
  });
  return `M${corners.join(' L')} Z`;
}

/** Little stars slowly circling above Mochi's head while it is dizzy. */
const DizzyStars: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const opacity = starOpacity(elapsed);
  if (opacity <= 0) return null;
  const orbit = starOrbitAngle(elapsed);
  return (
    <g opacity={opacity}>
      {Array.from({ length: STAR_COUNT }, (_, i) => {
        const angle = orbit + (i / STAR_COUNT) * Math.PI * 2;
        const x = RIG_CENTER_X + Math.cos(angle) * STAR_ORBIT_RX;
        const y = STAR_CENTER_Y + Math.sin(angle) * STAR_ORBIT_RY;
        return <path key={i} d={starPath(x, y)} fill={STAR.fill} stroke={STAR.edge} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />;
      })}
    </g>
  );
};

function bodyTransform(pose: RibbonChasePose): string {
  return `translate(${pose.shiftX} 0) rotate(${pose.leanDeg} ${RIG_CENTER_X} ${FLOOR_Y}) translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(${pose.scaleX} ${pose.scaleY}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
}

export interface RibbonChaserPose {
  lookX: number;
  headTiltDeg: number;
  headBowPx: number;
  tailWagDeg: number;
  paw: PawOffset;
  eyesShut: boolean;
}

interface MochiChasingRibbonProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: RibbonChaserPose) => React.ReactNode;
}

/** Mochi chasing the loose end of its own ribbon round and round on the carpet, then sitting down dizzy. */
export const MochiChasingRibbon: React.FC<MochiChasingRibbonProps> = ({ elapsed, renderMochi }) => {
  const pose = ribbonChasePose(elapsed);
  return (
    <g>
      <Carpet />
      <g transform={bodyTransform(pose)}>
        {renderMochi(pose)}
        <RibbonWithLooseEnd side={pose.ribbonSide} headBowPx={pose.headBowPx} elapsed={elapsed} />
      </g>
      <DizzyStars elapsed={elapsed} />
    </g>
  );
};
