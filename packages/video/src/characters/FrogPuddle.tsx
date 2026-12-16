// Mochi startled by a little frog, leaping back into a shallow puddle (action 'falling-into-puddle'), in Mochi's rig
// coordinates (240×400, floor at y≈392). The frog, the puddle and the water drops are drawn with it.
import React from 'react';
import { Puddle } from './Puddle';
import { useFaceless } from './looks';
import {
  LANDING_X_PX,
  flungDrops,
  frogPose,
  puddleFallPose,
  splashDrops,
  type FrogPose,
  type PuddleFallPose,
  type WaterDrop,
} from './puddleFall';

const FROG = { skin: '#7CC46A', outline: '#4E8F3F', belly: '#D5EFA6', eye: '#FFFFFF', pupil: '#2E2626' } as const;
const WATER = { fill: '#8EC5E8', edge: '#5E9CC6' } as const;
const RIG_CENTER_X = 120;
const FLOOR_Y = 392;
/** The puddle is widened so the whole cat fits in it (fraction of the jumping-over-puddle size). */
const PUDDLE_SCALE_X = 1.7;
const PUDDLE_SCALE_Y = 1.3;
/** Front rim of the water drawn over Mochi's paws once it sits in the puddle (rig px). */
const RIM_RADIUS_X_PX = 82;
const RIM_RADIUS_Y_PX = 11;
const RIM_OPACITY = 0.85;
/** Pivot of the body lean and shake (rig y, around the middle of the body). */
const BODY_PIVOT_Y = 350;

/** A small green frog sitting on the ground, centred on its own origin (bottom = 0). */
const Frog: React.FC<{ pose: FrogPose }> = ({ pose }) => {
  const faceless = useFaceless();
  const stroke = { stroke: FROG.outline, strokeWidth: 2 };
  return (
    <g transform={`translate(${RIG_CENTER_X + pose.x} ${FLOOR_Y - pose.lift}) scale(${pose.facing} 1)`}>
      <ellipse cx={-12} cy={-4} rx={10} ry={5} fill={FROG.skin} {...stroke} />
      <ellipse cx={12} cy={-4} rx={10} ry={5} fill={FROG.skin} {...stroke} />
      <ellipse cx={0} cy={-14} rx={20} ry={13} fill={FROG.skin} {...stroke} />
      <ellipse cx={2} cy={-10} rx={11} ry={6} fill={FROG.belly} />
      {[-8, 8].map((x) => (
        <g key={x}>
          <circle cx={x} cy={-26} r={6} fill={FROG.skin} {...stroke} />
          <circle cx={x} cy={-26} r={3.5} fill={FROG.eye} />
          {faceless ? null : <circle cx={x + 1} cy={-26} r={1.8} fill={FROG.pupil} />}
        </g>
      ))}
    </g>
  );
};

const Drops: React.FC<{ drops: WaterDrop[] }> = ({ drops }) => (
  <g>
    {drops.map((d, i) => (
      <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={WATER.fill} stroke={WATER.edge} strokeWidth={1.5} opacity={d.opacity} />
    ))}
  </g>
);

/** Lower half of the water's edge in front of the paws, so Mochi looks sat in the puddle. */
const FrontRim: React.FC = () => {
  const cx = RIG_CENTER_X + LANDING_X_PX;
  const d = `M${cx - RIM_RADIUS_X_PX} ${FLOOR_Y} A${RIM_RADIUS_X_PX} ${RIM_RADIUS_Y_PX} 0 0 0 ${cx + RIM_RADIUS_X_PX} ${FLOOR_Y} Z`;
  return <path d={d} fill={WATER.fill} stroke={WATER.edge} strokeWidth={2} opacity={RIM_OPACITY} />;
};

function bodyTransform(pose: PuddleFallPose): string {
  const squash = `translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(${pose.scaleX} ${pose.scaleY}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
  return `translate(${pose.x} ${-pose.lift}) rotate(${pose.tiltDeg} ${RIG_CENTER_X} ${BODY_PIVOT_Y}) ${squash}`;
}

const puddleTransform = `translate(${LANDING_X_PX} 0) translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(${PUDDLE_SCALE_X} ${PUDDLE_SCALE_Y}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;

interface MochiIntoPuddleProps {
  f: number;
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: PuddleFallPose) => React.ReactNode;
}

/** The frog hopping in, Mochi leaping back into the puddle with a splash, shaking dry, and the frog hopping off. */
export const MochiIntoPuddle: React.FC<MochiIntoPuddleProps> = ({ f, elapsed, renderMochi }) => {
  const pose = puddleFallPose(elapsed);
  const frog = frogPose(elapsed);
  return (
    <g>
      <g transform={puddleTransform}>
        <Puddle f={f} />
      </g>
      <g transform={bodyTransform(pose)}>{renderMochi(pose)}</g>
      {pose.inWater ? <FrontRim /> : null}
      <Drops drops={[...splashDrops(elapsed), ...flungDrops(elapsed)]} />
      {frog.visible ? <Frog pose={frog} /> : null}
    </g>
  );
};
