import React from 'react';
import { warna as warnaTema } from '../theme';
import { shade, useFaceless, useLook } from './looks';
import { Fold, PaintedLayer } from './PaintedLayer';

/** Theme colors with Mochi's fur/belly from Settings (original palette when unchanged). */
function useWarnaMochi() {
  const { base, changed } = useLook('mochi');
  return {
    ...warnaTema,
    ...(changed('fur') ? { mochi: base.fur, mochiBelang: shade(base.fur, -0.15) } : {}),
    ...(changed('belly') ? { mochiPerut: base.belly } : {}),
  };
}
import { random, noiseS, type RigProps } from './motion';
import { MochiUnderSofa } from './UnderSofa';
import { MochiUnderDesk } from './StudyDesk';
import { PokingTail } from './Sofa';
import { sofaHop } from './sofaHide';
import { MochiBehindPillow } from './Pillow';
import { MochiOverPuddle } from './Puddle';
import { MochiIntoPuddle } from './FrogPuddle';
import { MochiOverFence } from './FenceGap';
import { MochiWanderingLost } from './WetLostMochi';
import { MochiCarryingToothbrush, ToothbrushInMouth } from './CarriedToothbrush';
import { GroomedTail, GroomingTongue } from './GroomedTail';
import { eyesOpen, groomingHead } from './groomingTail';
import { MochiOnSwing, SwingTail } from './Swing';
import { MochiPushingToyCar } from './ToyCarUnderSofa';
import { patPaw, peekPose, type PawOffset } from './pushingToyCar';
import { MochiChasingLeaf } from './FloatingLeaf';
import { MochiSneezingAndRolling } from './SneezingCat';
import { MochiChasingToyCar } from './ToyCarChase';
import { chaseExpression } from './chasingToyCar';
import { MochiPushingBall } from './BallToFriend';
import { MochiPawingAtTv } from './TvScreen';
import { MochiCoveringHead } from './MochiCoveringHead';
import { MochiInBasket } from './BasketOverFence';
import { seatedExpression } from './sittingInBasket';
import { MochiChasingRibbon } from './ChasingRibbon';
import { MochiIntoLaundryBasket } from './LaundryBasket';
import { MochiOnColdCompress } from './MochiOnCompress';
import { MochiShakingSock, SockOnHead } from './SockOnSofa';
import { MochiStretchingAtToe } from './ToeBlanket';
import { MochiYawningAndSneezing, YawningMouth } from './ToothbrushOnLap';
import { MochiSlidingIntoSand, RuffledHeadFur } from './SlideSandpit';
import { leafHop, swipePaw } from './chasingLeaf';
import { DrinkingTongue, MochiDrinkingFromBowl } from './WaterBowl';
import { drinkingBow, drinkingTailWag, eyesShutWhileDrinking, walkStep } from './drinkingFromBowl';
import type { Action } from '@kantor/shared/types';

/** Front paw reaching out for actions that use it (patting the toy car, swiping at the leaf). */
function actionPaw(action: Action | undefined, elapsed: number): PawOffset {
  if (action === 'pushing-toy-car') return patPaw(elapsed);
  if (action === 'chasing-leaf') return swipePaw(elapsed);
  return { dx: 0, lift: 0 };
}

/** Bow and tilt of the head for actions that move it (grooming the tail, peeking under the sofa). */
function actionHead(action: Action | undefined, elapsed: number): { bow: number; tilt: number } {
  if (action === 'grooming-tail') return groomingHead(elapsed);
  if (action === 'pushing-toy-car') {
    const { bow, tilt } = peekPose(elapsed);
    return { bow, tilt };
  }
  if (action === 'drinking-from-bowl') return { bow: drinkingBow(elapsed), tilt: 0 };
  return { bow: 0, tilt: 0 };
}

/** Swing of the tail around its base (degrees): a relieved wag while drinking, else the given pose. */
function actionTailWag(action: Action | undefined, elapsed: number, poseWagDeg: number | undefined): number {
  if (action === 'drinking-from-bowl') return drinkingTailWag(elapsed);
  return poseWagDeg ?? 0;
}

/** Where the tail joins the body (rig px), the pivot of a tail wag. */
const TAIL_BASE_X = 184;
const TAIL_BASE_Y = 352;
/** While shaking dry, the tail swings this many times as far as the body leans. */
const SHAKE_TAIL_FOLLOW = 2;

/** Extra posing used by Mochi's own actions (e.g. looking back over the shoulder after jumping a puddle). */
interface MochiPoseProps {
  /** extra swing of the whole tail around its base (degrees) */
  tailWagDeg?: number;
  /** extra tilt of the head (degrees, negative = towards the left) */
  headTiltDeg?: number;
  /** extra bow of the head (rig px, positive = down) */
  headBowPx?: number;
  /** front paw raised by the caller (e.g. patting the TV screen), instead of the action's own paw */
  frontPaw?: PawOffset;
  /** swing of the whiskers (degrees), mirrored on both sides (e.g. wiggling after a sneeze) */
  whiskerWiggleDeg?: number;
  /** something worn on the head (e.g. a sock pulled over it), drawn inside the head so it tilts along */
  headCover?: React.ReactNode;
}

/** Ekor dari beberapa ruas yang bergelombang seperti ekor kucing sungguhan. */
function jalurEkor(f: number, tegak: boolean): string {
  let x = 184;
  let y = 352;
  let sudut = tegak ? -50 : -20;
  const titik = [`M${x} ${y}`];
  for (let i = 0; i < 7; i++) {
    sudut += (tegak ? -3 : -12) + Math.sin(f / 11 - i * 0.7) * (tegak ? 6 : 12);
    const rad = (sudut * Math.PI) / 180;
    x += Math.cos(rad) * 16;
    y += Math.sin(rad) * 16;
    titik.push(`L${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return titik.join(' ');
}

/** Mochi tidur meringkuk: badan bulat rendah, kepala di atas kaki depan, ekor melingkar, "Zzz". */
const MochiTidur: React.FC<{ f: number }> = ({ f }) => {
  const warna = useWarnaMochi();
  const faceless = useFaceless();
  const g = warna.garis;
  const napas = 1 + Math.sin(f / 30) * 0.035;
  return (
    <g>
      <g transform={`translate(120 392) scale(${1 + (napas - 1) * 0.5} ${napas}) translate(-120 -392)`}>
        <ellipse cx={128} cy={352} rx={92} ry={44} fill={warna.mochi} stroke={warna.mochiBelang} strokeWidth={3} />
        <path d="M78 326 Q86 320 92 330 M104 318 Q112 312 118 322 M150 318 Q158 312 164 322" stroke={warna.mochiBelang} strokeWidth={5} fill="none" strokeLinecap="round" />
        {/* ekor melingkar ke depan */}
        <path d="M212 360 Q232 392 170 394 Q110 396 92 384" stroke={warna.mochiBelang} strokeWidth={24} fill="none" strokeLinecap="round" />
        <path d="M212 360 Q232 392 170 394 Q110 396 92 384" stroke={warna.mochi} strokeWidth={18} fill="none" strokeLinecap="round" />
      </g>
      {/* kepala bersandar di kaki depan */}
      <g transform={`translate(0 ${Math.sin(f / 30) * 1.5})`}>
        <ellipse cx={70} cy={378} rx={26} ry={12} fill={warna.mochi} stroke={warna.mochiBelang} strokeWidth={3} />
        <path d="M30 330 L38 284 L66 312 Z" fill={warna.mochi} stroke={warna.mochiBelang} strokeWidth={3} strokeLinejoin="round" />
        <path d="M100 328 L98 282 L72 308 Z" fill={warna.mochi} stroke={warna.mochiBelang} strokeWidth={3} strokeLinejoin="round" />
        <ellipse cx={68} cy={340} rx={50} ry={40} fill={warna.mochi} stroke={warna.mochiBelang} strokeWidth={3} />
        <ellipse cx={68} cy={358} rx={22} ry={13} fill={warna.mochiPerut} />
        {faceless ? null : <path d="M44 340 q9 5 18 0 M76 340 q9 5 18 0" stroke={g} strokeWidth={4} fill="none" strokeLinecap="round" />}
        <ellipse cx={36} cy={352} rx={7} ry={4} fill={warna.pipi} opacity={0.5} />
        <ellipse cx={100} cy={352} rx={7} ry={4} fill={warna.pipi} opacity={0.5} />
        {faceless ? null : <path d="M63 352 L73 352 L68 358 Z" fill="#C0605A" />}
      </g>
      {/* Zzz melayang naik */}
      {[0, 1, 2].map((i) => {
        const p = ((f + i * 30) % 90) / 90;
        return (
          <text
            key={i}
            x={110 + p * 50 + i * 6}
            y={300 - p * 110}
            fontSize={22 + i * 8}
            fontFamily="Fredoka, sans-serif"
            fontWeight={700}
            fill="#7C8BC9"
            opacity={Math.sin(p * Math.PI)}
          >
            z
          </text>
        );
      })}
    </g>
  );
};

/** Gulungan benang yang digelindingkan Mochi. */
const GulunganBenang: React.FC<{ f: number }> = ({ f }) => {
  const geser = Math.sin(f / 20) * 14;
  return (
    <g transform={`translate(${10 + geser} 368) rotate(${geser * 8}) scale(1.35)`}>
      <circle r={18} fill="#F28CB0" stroke="#D96A92" strokeWidth={2} />
      <path d="M-14 -8 Q0 4 14 -8 M-16 2 Q0 14 16 2 M-8 -16 Q4 0 -6 16" stroke="#D96A92" strokeWidth={2} fill="none" />
      <path d={`M14 8 Q30 ${20 + Math.sin(f / 7) * 6} 50 14`} stroke="#F28CB0" strokeWidth={3} fill="none" />
    </g>
  );
};

/** Bola kecil yang didorong-dorong Mochi dengan kaki depan. */
const BolaMochi: React.FC<{ f: number }> = ({ f }) => {
  const geser = Math.sin(f / 20) * 18;
  return (
    <g transform={`translate(${2 + geser} 362) rotate(${geser * 10}) scale(1.45)`}>
      <circle r={22} fill="#5FA8E8" stroke="#3E7FBF" strokeWidth={2.5} />
      <path d="M-22 0 Q0 -12 22 0" stroke="#FFE07A" strokeWidth={7} fill="none" />
      <path d="M-20 9 Q0 -3 20 9" stroke="#F28C8C" strokeWidth={5} fill="none" opacity={0.9} />
      <circle cx={-8} cy={-10} r={4} fill="#fff" opacity={0.6} />
    </g>
  );
};

/** Little pink tongue flicking out of the mouth (licking a cheek). */
const LickingTongue: React.FC<{ f: number }> = ({ f }) => {
  const out = Math.max(0, Math.sin(f / 3.5));
  return <ellipse cx={124} cy={264 + out * 6} rx={7} ry={3 + out * 7} fill="#F28C9A" stroke="#C0605A" strokeWidth={1.5} />;
};

/** Mochi hopping behind the sofa (drawn in front by CharacterFigure); once there only its tail pokes up. */
const MochiBehindSofa: React.FC<RigProps> = (r) => {
  const warna = useWarnaMochi();
  const elapsed = r.actionFrames ?? 0;
  const hop = sofaHop(elapsed);
  if (hop.hidden) return <PokingTail f={r.f} elapsed={elapsed} colors={{ fur: warna.mochi, stripe: warna.mochiBelang, tip: warna.mochiPerut }} />;
  return (
    <g transform={`translate(${hop.x} ${-hop.lift})`}>
      <Mochi {...r} action={undefined} />
    </g>
  );
};

export const Mochi: React.FC<RigProps & MochiPoseProps> = (r) => {
  const warna = useWarnaMochi();
  const faceless = useFaceless();
  const { f, expression, tutup } = r;
  if (r.action === 'sleeping') return <MochiTidur f={f} />;
  if (r.action === 'hiding-under-sofa') {
    return (
      <MochiUnderSofa
        f={f}
        elapsed={r.actionFrames ?? 0}
        fur={warna.mochi}
        stripe={warna.mochiBelang}
        renderMochi={(step) => <Mochi {...r} action={undefined} jalan={step} lihatX={-1} />}
      />
    );
  }
  if (r.action === 'hiding-behind-sofa') return <MochiBehindSofa {...r} />;
  if (r.action === 'dashing-under-desk') {
    return (
      <MochiUnderDesk
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={pose.step}
            lihatX={pose.lookX}
            expression={pose.startled ? 'surprised' : expression}
            headBowPx={pose.headBowPx}
            headTiltDeg={pose.headTiltDeg}
          />
        )}
      />
    );
  }
  if (r.action === 'covering-head-with-paws') {
    const colors = { fur: warna.mochi, stripe: warna.mochiBelang, belly: warna.mochiPerut, cheek: warna.pipi, line: warna.garis };
    return <MochiCoveringHead f={f} elapsed={r.actionFrames ?? 0} colors={colors} faceless={faceless} />;
  }
  if (r.action === 'hiding-behind-pillow') {
    return (
      <MochiBehindPillow
        f={f}
        elapsed={r.actionFrames ?? 0}
        colors={{ fur: warna.mochi, stripe: warna.mochiBelang, tip: warna.mochiPerut }}
        renderMochi={(step) => <Mochi {...r} action={undefined} jalan={step} />}
      />
    );
  }
  if (r.action === 'jumping-over-puddle') {
    return (
      <MochiOverPuddle
        f={f}
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose, tailWagDeg) => (
          <Mochi {...r} action={undefined} jalan={pose.step} lihatX={pose.lookX} headTiltDeg={pose.headTiltDeg} tailWagDeg={tailWagDeg} />
        )}
      />
    );
  }
  if (r.action === 'falling-into-puddle') {
    return (
      <MochiIntoPuddle
        f={f}
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={null}
            lihatX={pose.lookX}
            expression={pose.startled ? 'surprised' : expression}
            tailWagDeg={pose.tiltDeg * SHAKE_TAIL_FOLLOW}
          />
        )}
      />
    );
  }
  if (r.action === 'wandering-lost') {
    return (
      <MochiWanderingLost
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose) => (
          <Mochi {...r} action={undefined} expression="sad" jalan={pose.step} lihatX={pose.lookX} headTiltDeg={pose.headTiltDeg} />
        )}
      />
    );
  }
  if (r.action === 'carrying-toothbrush-in-mouth') {
    return (
      <MochiCarryingToothbrush
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={pose.step}
            lihatX={pose.lookX}
            expression={seatedExpression(expression)}
            headBowPx={pose.headBowPx}
            headTiltDeg={pose.headTiltDeg}
            tailWagDeg={pose.tailWagDeg}
            headCover={<ToothbrushInMouth fur={warna.mochi} stripe={warna.mochiBelang} />}
          />
        )}
      />
    );
  }
  if (r.action === 'chasing-leaf-over-fence') {
    return <MochiOverFence elapsed={r.actionFrames ?? 0} renderMochi={(step) => <Mochi {...r} action={undefined} jalan={step} lihatX={1} />} />;
  }
  if (r.action === 'sneezing-and-rolling') {
    return (
      <MochiSneezingAndRolling
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={null}
            tutup={pose.eyesShut ? 1 : tutup}
            expression={pose.sneezing ? 'surprised' : expression}
            headBowPx={pose.headBowPx}
            headTiltDeg={pose.headTiltDeg}
          />
        )}
      />
    );
  }
  if (r.action === 'chasing-toy-car-and-tumbling') {
    return (
      <MochiChasingToyCar
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={pose.step}
            lihatX={pose.lookX}
            tutup={pose.eyesShut ? 1 : tutup}
            expression={chaseExpression(expression, pose.surprised)}
            frontPaw={pose.paw}
            headTiltDeg={pose.headTiltDeg}
          />
        )}
      />
    );
  }
  if (r.action === 'pushing-ball-to-friend') {
    return (
      <MochiPushingBall
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={null}
            lihatX={pose.lookX}
            tutup={pose.eyesShut ? 1 : tutup}
            expression={seatedExpression(expression)}
            frontPaw={pose.paw}
            headBowPx={pose.headBowPx}
            headTiltDeg={pose.headTiltDeg}
          />
        )}
      />
    );
  }
  if (r.action === 'pawing-at-tv-screen') {
    return (
      <MochiPawingAtTv
        f={f}
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose) => (
          <Mochi {...r} action={undefined} jalan={null} lihatX={-1} frontPaw={pose.paw} headTiltDeg={pose.headTiltDeg} />
        )}
      />
    );
  }
  if (r.action === 'sitting-in-basket-with-ribbon') {
    return (
      <MochiInBasket
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={null}
            expression={seatedExpression(expression)}
            tailWagDeg={pose.tailWagDeg}
            headBowPx={pose.headBowPx}
          />
        )}
      />
    );
  }
  if (r.action === 'chasing-own-ribbon') {
    return (
      <MochiChasingRibbon
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={null}
            lihatX={pose.lookX}
            tutup={pose.eyesShut ? 1 : tutup}
            expression={seatedExpression(expression)}
            frontPaw={pose.paw}
            headTiltDeg={pose.headTiltDeg}
            headBowPx={pose.headBowPx}
            tailWagDeg={pose.tailWagDeg}
          />
        )}
      />
    );
  }
  if (r.action === 'jumping-into-laundry-basket') {
    return (
      <MochiIntoLaundryBasket
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose, tailWagDeg) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={pose.step}
            lihatX={pose.lookX}
            tutup={pose.eyesShut ? 1 : tutup}
            expression={seatedExpression(expression)}
            headBowPx={pose.headBowPx}
            tailWagDeg={tailWagDeg}
          />
        )}
      />
    );
  }
  if (r.action === 'shaking-sock-off-head') {
    return (
      <MochiShakingSock
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={pose.step}
            lihatX={pose.lookX}
            expression={seatedExpression(expression)}
            headTiltDeg={pose.headTiltDeg}
            tailWagDeg={pose.tailWagDeg}
            headCover={<SockOnHead pose={pose} />}
          />
        )}
      />
    );
  }
  if (r.action === 'stretching-and-rubbing-toe') {
    return (
      <MochiStretchingAtToe
        elapsed={r.actionFrames ?? 0}
        renderSleeping={() => <MochiTidur f={f} />}
        renderMochi={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={pose.step}
            lihatX={pose.lookX}
            tutup={pose.eyesShut ? 1 : tutup}
            expression={seatedExpression(expression)}
            frontPaw={pose.frontPaw}
            headBowPx={pose.headBowPx}
            headTiltDeg={pose.headTiltDeg}
            tailWagDeg={pose.tailWagDeg}
          />
        )}
      />
    );
  }
  if (r.action === 'yawning-and-sneezing-at-toothbrush') {
    return (
      <MochiYawningAndSneezing
        elapsed={r.actionFrames ?? 0}
        renderMochi={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={pose.step}
            lihatX={pose.lookX}
            tutup={pose.eyesShut ? 1 : tutup}
            expression={pose.surprised ? 'surprised' : seatedExpression(expression)}
            frontPaw={pose.frontPaw}
            headBowPx={pose.headBowPx}
            headTiltDeg={pose.headTiltDeg}
            tailWagDeg={pose.tailWagDeg}
            whiskerWiggleDeg={pose.whiskerDeg}
            headCover={faceless ? null : <YawningMouth open={pose.yawnOpen} />}
          />
        )}
      />
    );
  }
  if (r.action === 'sleeping-on-cold-compress') {
    return (
      <MochiOnColdCompress
        elapsed={r.actionFrames ?? 0}
        furStripe={warna.mochiBelang}
        renderCurled={() => <MochiTidur f={f} />}
        renderStanding={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={pose.step}
            tutup={pose.eyesShut ? 1 : tutup}
            expression={pose.surprised ? 'surprised' : seatedExpression(expression)}
            headBowPx={pose.headBowPx}
            whiskerWiggleDeg={pose.whiskerDeg}
          />
        )}
      />
    );
  }
  if (r.action === 'sliding-and-tumbling-in-sand') {
    const furColors = { fur: warna.mochi, stripe: warna.mochiBelang };
    return (
      <MochiSlidingIntoSand
        elapsed={r.actionFrames ?? 0}
        colors={furColors}
        renderMochi={(pose) => (
          <Mochi
            {...r}
            action={undefined}
            jalan={null}
            tutup={pose.eyesShut ? 1 : tutup}
            expression={pose.surprised ? 'surprised' : seatedExpression(expression)}
            headTiltDeg={pose.headTiltDeg}
            headCover={<RuffledHeadFur ruffle={pose.ruffle} colors={furColors} />}
          />
        )}
      />
    );
  }
  const main = r.action === 'playing';
  const g = warna.garis;
  const kaget = expression === 'surprised';
  const senang = expression === 'happy';
  const napas = 1 + Math.sin(f / 18) * 0.02;
  const mengembang = kaget ? 1.06 : 1;
  // telinga sesekali berkedut
  const kedut = (s: number) => {
    const t = f % 90;
    return random(Math.floor(f / 90) + s) > 0.5 && t < 8 ? Math.sin((t / 8) * Math.PI) * 14 : 0;
  };
  const miring = noiseS(f / 40, r.seed) * 6 + (expression === 'thinking' ? 12 : 0) + (r.headTiltDeg ?? 0);
  // sesekali melompat kecil kalau senang
  // (except on the swing, where it stays seated)
  const onSwing = r.action === 'sitting-on-swing';
  // drinking from the bowl: walks in, bows to the water and laps it, eyes shut (no happy hops meanwhile)
  const drinking = r.action === 'drinking-from-bowl';
  const happyHop = senang && !onSwing && !drinking ? -Math.max(0, Math.sin(f / 12)) * 10 : 0;
  const grooming = r.action === 'grooming-tail';
  const elapsed = r.actionFrames ?? 0;
  // chasing the leaf: small soft hops, the front paw swiping up at the leaf on its left
  const chasing = r.action === 'chasing-leaf';
  const lompat = chasing ? -leafHop(elapsed) : happyHop;
  // grooming: content half-shut eyes while licking, open while glancing at Mamas
  const mataBuka = tutup < 0.9 && (!grooming || eyesOpen(elapsed)) && !(drinking && eyesShutWhileDrinking(elapsed));
  const step = drinking ? walkStep(elapsed) : r.jalan;
  const head = actionHead(r.action, elapsed);
  const pushing = r.action === 'pushing-toy-car';
  // pushing the toy car: the front paw pats the car, the eyes follow it to the sofa on the left
  const paw = r.frontPaw ?? actionPaw(r.action, elapsed);
  const lookX = pushing || chasing ? -1 : r.lihatX;

  const body = (
    <g transform={`translate(0 ${lompat})`}>
      {main ? r.heldItem === 'ball' ? <BolaMochi f={f} /> : <GulunganBenang f={f} /> : null}
      {onSwing ? <SwingTail f={f} colors={{ fur: warna.mochi, stripe: warna.mochiBelang }} /> : null}
      {grooming || onSwing ? null : (
        <g transform={`rotate(${actionTailWag(r.action, elapsed, r.tailWagDeg)} ${TAIL_BASE_X} ${TAIL_BASE_Y})`}>
          <path d={jalurEkor(f, kaget || senang)} stroke={warna.mochiBelang} strokeWidth={kaget ? 30 : 24} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={jalurEkor(f, kaget || senang)} stroke={warna.mochi} strokeWidth={kaget ? 24 : 18} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      <g transform={`translate(120 380) scale(${mengembang} ${napas * mengembang}) translate(-120 -380)`}>
        <ellipse cx={120} cy={326} rx={72} ry={58} fill={warna.mochi} stroke={warna.mochiBelang} strokeWidth={3} />
        <ellipse cx={120} cy={342} rx={40} ry={36} fill={warna.mochiPerut} />
        <FurShading cx={120} cy={326} rx={72} ry={58} dark={warna.mochiBelang} light={warna.mochiPerut} />
        <path d="M70 300 Q78 296 82 306 M66 322 Q74 318 78 328 M170 300 Q162 296 158 306" stroke={warna.mochiBelang} strokeWidth={5} fill="none" strokeLinecap="round" />
        {grooming ? null : <ellipse
          cx={88 - (main ? Math.max(0, Math.sin(f / 6)) * 22 : 0) + paw.dx}
          cy={378 - (step !== null ? Math.max(0, Math.sin(step)) * 8 : 0) - (main ? Math.max(0, Math.sin(f / 6)) * 26 : 0) - paw.lift}
          rx={20}
          ry={11}
          fill={warna.mochi}
          stroke={warna.mochiBelang}
          strokeWidth={3}
        />}
        <ellipse cx={152} cy={378 - (step !== null ? Math.max(0, -Math.sin(step)) * 8 : 0)} rx={20} ry={11} fill={warna.mochi} stroke={warna.mochiBelang} strokeWidth={3} />
      </g>
      {grooming ? <GroomedTail elapsed={elapsed} colors={{ fur: warna.mochi, stripe: warna.mochiBelang }} /> : null}

      {/* kepala (bowed and tilted to the tail while grooming) */}
      <g transform={`translate(0 ${head.bow + (r.headBowPx ?? 0)}) rotate(${head.tilt} 120 300)`}>
      <g transform={`rotate(${miring} 120 270)`}>
        <g transform={`rotate(${-kedut(1)} 84 196)`}>
          <path d="M62 222 L70 158 L110 194 Z" fill={warna.mochi} stroke={warna.mochiBelang} strokeWidth={3} strokeLinejoin="round" />
          <path d="M73 206 L76 176 L98 196 Z" fill="#F7B9A4" />
        </g>
        <g transform={`rotate(${kedut(2)} 156 196)`}>
          <path d="M178 222 L170 158 L130 194 Z" fill={warna.mochi} stroke={warna.mochiBelang} strokeWidth={3} strokeLinejoin="round" />
          <path d="M167 206 L164 176 L142 196 Z" fill="#F7B9A4" />
        </g>
        <ellipse cx={120} cy={232} rx={66} ry={55} fill={warna.mochi} stroke={warna.mochiBelang} strokeWidth={3} />
        <path d="M100 184 L106 204 M120 180 L120 202 M140 184 L134 204" stroke={warna.mochiBelang} strokeWidth={6} strokeLinecap="round" />
        <ellipse cx={120} cy={258} rx={30} ry={18} fill={warna.mochiPerut} />
        <FurShading cx={120} cy={232} rx={66} ry={55} dark={warna.mochiBelang} light={warna.mochiPerut} />
        {faceless ? null : (
          <>
        {senang && mataBuka ? (
          <>
            <path d="M86 234 q12 -14 24 0" stroke={g} strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d="M130 234 q12 -14 24 0" stroke={g} strokeWidth={5} fill="none" strokeLinecap="round" />
          </>
        ) : mataBuka ? (
          <>
            {[98, 142].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy={230} rx={kaget ? 13 : 11} ry={kaget ? 15 : 13} fill="#2E2626" />
                <ellipse cx={x + (main ? -4 : lookX * 3)} cy={main ? 236 : 232} rx={kaget ? 4 : 7} ry={kaget ? 10 : 11} fill="#1A1414" />
                <circle cx={x + 4} cy={224} r={4} fill="#fff" />
                <circle cx={x - 4} cy={236} r={1.8} fill="#fff" />
              </g>
            ))}
          </>
        ) : (
          <>
            <path d="M88 232 q10 5 20 0" stroke={g} strokeWidth={4} fill="none" strokeLinecap="round" />
            <path d="M132 232 q10 5 20 0" stroke={g} strokeWidth={4} fill="none" strokeLinecap="round" />
          </>
        )}
          </>
        )}
        <ellipse cx={80} cy={252} rx={9} ry={5} fill={warna.pipi} opacity={0.5} />
        <ellipse cx={160} cy={252} rx={9} ry={5} fill={warna.pipi} opacity={0.5} />
        {/* faceless: no nose, mouth or whiskers either */}
        {faceless ? null : (
          <>
        <path d="M114 250 L126 250 L120 257 Z" fill="#C0605A" />
        {kaget ? (
          <ellipse cx={120} cy={266} rx={5} ry={6} fill="#8A3434" />
        ) : (
          <path d="M120 257 q-7 10 -14 4 M120 257 q7 10 14 4" stroke={g} strokeWidth={3} fill="none" strokeLinecap="round" />
        )}
        <g stroke={g} strokeWidth={2.5} strokeLinecap="round">
          <path d="M70 252 L38 245 M70 261 L40 265" transform={`rotate(${r.whiskerWiggleDeg ?? 0} 70 256)`} />
          <path d="M170 252 L202 245 M170 261 L200 265" transform={`rotate(${-(r.whiskerWiggleDeg ?? 0)} 170 256)`} />
        </g>
        {r.action === 'licking' ? <LickingTongue f={f} /> : null}
        {grooming ? <GroomingTongue elapsed={elapsed} /> : null}
        {drinking ? <DrinkingTongue elapsed={elapsed} /> : null}
          </>
        )}
        {r.headCover}
      </g>
      </g>
    </g>
  );
  if (chasing) return <MochiChasingLeaf elapsed={elapsed}>{body}</MochiChasingLeaf>;
  if (drinking) return <MochiDrinkingFromBowl elapsed={elapsed}>{body}</MochiDrinkingFromBowl>;
  if (onSwing) return <MochiOnSwing elapsed={elapsed}>{body}</MochiOnSwing>;
  return pushing ? <MochiPushingToyCar elapsed={elapsed} renderMochi={() => body} /> : body;
};

/**
 * Soft fur on a round part of Mochi (body or head): lighter fluff on top, a shaded underside and back, and soft tufts
 * along the edge, kept inside the part so the outline stays clean.
 */
const FurShading: React.FC<{ cx: number; cy: number; rx: number; ry: number; dark: string; light: string }> = ({ cx, cy, rx, ry, dark, light }) => (
  <PaintedLayer clip={<ellipse cx={cx} cy={cy} rx={rx} ry={ry} />} softness={5}>
    <ellipse cx={cx - rx * 0.2} cy={cy - ry * 0.55} rx={rx * 0.6} ry={ry * 0.3} fill={light} opacity={0.45} />
    <Fold d={`M${cx - rx} ${cy + ry * 0.3} Q${cx} ${cy + ry * 1.25} ${cx + rx} ${cy + ry * 0.3}`} color={dark} width={ry * 0.35} opacity={0.4} />
    <Fold d={`M${cx + rx * 0.92} ${cy - ry * 0.6} Q${cx + rx * 1.05} ${cy} ${cx + rx * 0.9} ${cy + ry * 0.6}`} color={dark} width={rx * 0.22} opacity={0.3} />
  </PaintedLayer>
);
