import React, { useId } from 'react';
import type { HeldItem } from '@kantor/shared/types';
import { mixPose, eatingPhase, eyelid, noise, noiseS, ballBounce, type ArmPose, type RigProps } from './motion';
import { ItemArt, Quran } from '../props/ItemArt';
import { Arm } from './Arm';
import { BackpackBag, BackpackStraps } from './Backpack';
import { Blanket } from './Blanket';
import { isKeenListener, isSadLike } from './emotion';
import { blanketDrape } from './blanketMotion';

/** Without a known start the blanket is already covering the child. */
const DRAPED = Number.POSITIVE_INFINITY;
/** Without a known start the block tower is already built. */
const TOWER_BUILT = Number.POSITIVE_INFINITY;
import { childShoutArms, childStartleArms } from './reactions';
import { stackingArms } from './stackingBlocks';
import { BlockPlay, PlayRug, heldBlock } from './BlockPlay';
import { Mochi } from './Mochi';
import { lipLick, sparkleTwinkle } from './craving';
import { SWAY_PIVOT, holdsHem, tugArms, whineLook, whineSway } from './tuggingDress';
import { MotherBesideChild, PulledHem } from './TuggedAbaya';
import { childScratchArms, questionMarkBob, scratchHeadTilt, SCRATCH_HEAD_DUCK_PX, SCRATCH_SHOULDER_LIFT_PX } from './scratchingHead';
import { BlockTower } from './BlockTower';
import { BeeFlower, PointingFinger as BeePointingFinger } from './BeeFlower';
import { curiousHead, leanAngle, leanTransform, pointingArms as beePointingArms } from './pointingAtBee';

/** Without a known start the child is already leaning in and the bee already circles the flower. */
const BEE_CIRCLING = Number.POSITIVE_INFINITY;
import { Face } from './Face';
import { Fold, PaintedLayer } from './PaintedLayer';
import { CHILD_COVER_RIG, coverMouthArms, nodDropPx, yawnEyelid } from './coveringMouth';
import { SleepingInBed } from './SleepingInBed';
import { childSleepArms } from './sleepMotion';
import { wudhuMotion } from './wudhu';
import { PrayingChild } from './PrayingChild';
import { BareLegs, WudhuTap } from './WudhuTap';
import { FALLING_ASLEEP_FACE, drowsyEyelid } from './fallingAsleep';
import { SleepyZs } from './SleepyZs';
import { LyingOnRightSide } from './LyingOnRightSide';
import { legBend, lyingOnSideArms } from './lyingOnSideMotion';

/** Without a known start the child has already rolled onto the right side. */
const ROLLED_ON_SIDE = Number.POSITIVE_INFINITY;
import { backView, bodyRoll, rollTransform, rollingArms } from './rollingInBed';
import { ShakenBlanket } from './ShakenBlanket';
import { CHILD_BLANKET_RIG, shakingBlanketArms } from './shakingBlanket';
import { pillowArms } from './pillowShake';
import { ShakenPillow } from './ShakenPillow';

/** Without a known start the child has already fallen asleep. */
const ASLEEP = Number.POSITIVE_INFINITY;
import { shade, useLook } from './looks';
import { kickArms, kickGazeY, kickHeadTilt, kickLegAngle } from './kickingBall';
import { KickedBall } from './KickedBall';
import { pointingArms, skyLook } from './pointingAtSky';
import { fenceLook, fencePointingArms } from './pointingOverFence';
import { NeighborFence } from './NeighborFence';
import { PointingFinger } from './PointingFinger';
import { shinAngle, swingTransform, swingingArms } from './swinging';
import { SwingLegs, SwingRopes, SwingSeat } from './ChildSwing';
import { SULK_LOOK, foldedArms, stampLiftPx, stampPuff } from './stompingArmsCrossed';
import { StampPuff, SulkingGoal } from './SulkingGoal';
import { ANNOYED_LOOK, annoyedPointingArms, annoyedShoulderRaisePx } from './stompingPointingAtCat';
import { ScatteredBlocks } from './ScatteredBlocks';
import { LEAN_PIVOT, ropeGripArms, ropeLean, ropeLook } from './swingRopeGrip';
import { SwingRope } from './SwingRope';
import { crayonArms, crayonHead } from './drawingWithCrayon';
import { Crayon, CrayonDrawing, GrassPatch } from './CrayonDrawing';
import { crayonColor, scheduleArms, scheduleHead } from './writingSchedule';
import { ScheduleDrawing } from './ScheduleDrawing';
import { handshakeArms } from './shakingHands';
import { CROSS_LOOK, dipperArms, shoulderRaisePx } from './waterDipper';
import { AntRow, WaterDipper } from './DipperAndAnts';
import { yawnArms, yawnHead, yawnMouth, yawnShoulderLiftPx } from './yawningWide';
import { waveLook, wavingArms } from './wavingGoodbye';
import { kneeTremble, shooLook, shovelArms } from './wavingShovel';
import { SandShovel } from './SandShovel';
import { knockLook, knockingArms } from './knockingDoor';
import { KnockedDoor } from './KnockedDoor';
import { TV_GAZE, pillowHugArms, pillowSquash, tvBodyTransform, tvHeadDuckPx } from './watchingTv';
import { HuggedPillow, SofaLegs, SofaSeat, Television } from './TvSofa';
import { FULLY_DUCKED, childDuck, duckingChildArms } from './duckingUnderDesk';
import { peekArms, peekLook } from './sneakyPeek';
import { CakeBox as PeekedCakeBox } from './CakeBox';
import { catchArms, catchLook } from './catchingCake';
import { CakeBox, CaughtCake, ReliefPuff } from './CakeCatch';
import { brushingMotion } from './brushingTeeth';
import { BrushingSink, MouthFoam, RinseCup, Toothbrush } from './BrushingSink';
import { washingHandsMotion } from './washingHands';
import { WashingHand, WashingSink } from './WashingSink';
import { proudLook, raiseShare as thumbRaiseShare, standTallTransform, thumbsUpArms } from './thumbsUpProud';
import { RaisedThumb } from './RaisedThumb';
import { wipingArms as napkinWipingArms, wipingLook } from './wipingHandsWithNapkin';
import { ChairBack, ChairSeat, DiningTable, NapkinHand, SoilStains } from './NapkinWiping';

/** Without a known start the cake has already been caught and the sigh of relief is over. */
const CAKE_CAUGHT = Number.POSITIVE_INFINITY;
import { crouchPx, tidyLook, tidyingArms } from './puttingToysAway';
import { FloorToys, TidyingLegs, ToyBoxBack, ToyBoxFront, heldToyArt } from './ToyTidying';
import { digCrouchPx, digLook, diggingArms, squatFrames } from './diggingPotWithSpoon';
import { SoilPot, Spoon } from './SpoonAndPot';
import { eatingLook, eatingMouth, eatingRiceArms } from './eatingRice';
import { RiceMeal, RiceSpoon } from './RiceMeal';

import { climbLook, climbTransform, climbingArms } from './climbingOffBed';
import { BedEdge, TrailingBlanket } from './BedEdge';
import { frontFootLiftPx, ladderArms, ladderLook, ladderTransform } from './climbingSlideLadder';
import { SlideLadder } from './SlideLadder';
import { bedJumpArms, bedJumpLook, bedJumpTransform } from './jumpingOnBed';
import { CountedNumber, JumpingBed } from './JumpingBed';
import { CHECK_FLIP_END, checkedChildArms, handFlip } from './checkingHands';
import { ChocolateHand } from './ChocolateHand';
import { ROLLED_SLEEVE_PX, bodyShift, bodyTransform as catStartleTransform, pointingAtCatArms, surprisedLook } from './pointingAtCat';
import { CatAtDipper } from './CatAtDipper';
import { petCrouchPx, petLook, pettingArms } from './pettingCat';
import { DampCap, PettedCat } from './PettedCat';
import { dizzyArms, dizzyBodyTransform, dizzyLook, isSinking, stepSwingDeg } from './tiptoeingDizzy';
import { ClosedDoor, DizzyLegs, DizzyStars } from './DizzyTiptoe';
import { isSockOff, removingSockArms, sockCrouchPx, sockLook } from './removingSock';
import { SockedCat } from './SockedCat';
import { windowArms, windowLook, windowShoulderDropPx } from './pressingHandsOnWindow';
import { WetWindowPane } from './WetWindowPane';
import { HELD_TO_HOLDER_TRANSFORM, heldArmPose, holdLean, holdLook, holdingArms } from './holdingFriendsArm';
import { PLACED_BOAT_POINT, boatArms, boatLook, isBoatPlaced } from './holdingPaperBoat';
import { BedsidePillow, PaperBoat, PlacedPaperBoat } from './PaperBoat';
import { isSquatting, runHome, slipBodyTransform, slipLook, slippingPaperArms, squatTimelineFrames } from './slippingPaper';
import { palmDirt, pantsStain, runOff, wipeBodyTransform, wipeLook, wipingArms } from './wipingHandsOnPants';
import { DirtyPalm, PantsStain } from './MuddyHands';
import { FrontDoor, HeldUmbrella, SlippedPaper } from './FrontDoorNote';
import { hiddenHandsArms, sheepishLook } from './hidingHandsBehindBack';
import { frontPalmTarget, hidingBrushArms, hidingLook } from './hidingToothbrush';
import { BedWithPillow, HeldToothbrush } from './HiddenToothbrush';
import { hasLanded, slideLook, slideTransform, slidingArms } from './slidingDownSlide';
import { PlaygroundSlide, SandPatch, SandPuff } from './Slide';
import { ChildOnSlideTop } from './SlideTop';

/** The usual short sleeve of the shirt over the upper arm (rig px). */
const SLEEVE_PX = 36;

/**
 * Mamas's arm held back by Ali, drawn again in Ali's picture over Ali's shirt only (clipped to it), in the upright
 * scene, so it passes in front of Ali's body and under his hands; outside the shirt Mamas's own arm shows.
 */
const HeldFriendArm: React.FC<{ elapsed: number; leanDeg: number; clipId: string }> = ({ elapsed, leanDeg, clipId }) => {
  const mamas = useMamasPalette();
  return (
    <g clipPath={`url(#${clipId})`}>
      <g transform={`rotate(${-leanDeg} ${LEAN_PIVOT.x} ${LEAN_PIVOT.y}) ${HELD_TO_HOLDER_TRANSFORM}`}>
        <Arm
          x={76}
          y={216}
          pose={heldArmPose(elapsed)}
          atas={50}
          bawah={44}
          tebal={23}
          warnaAtas={mamas.kulit}
          warnaBawah={mamas.kulit}
          warnaTangan={mamas.kulit}
          garis={mamas.garis}
          lenganBaju={{ panjang: SLEEVE_PX, warna: mamas.lengan, garis: mamas.bajuGaris }}
        />
      </g>
    </g>
  );
};

/** Without a known start the toys are already in the closed box and he stands satisfied. */
const TOYS_PUT_AWAY = Number.POSITIVE_INFINITY;
/** Without a known start the spoon tip already rests on the soil of the pot. */
const SPOON_ON_SOIL = Number.POSITIVE_INFINITY;

/** Without a known start the hands are already clasped after the shake. */
const HANDS_CLASPED = Number.POSITIVE_INFINITY;
/** Showing the washed hands, the face breaks into a proud smile once the hands are more than halfway up. */
const PROUD_SMILE_FROM = 0.5;

// Mamas: anak laki-laki ±4 tahun. Peci rajut biru, baju koko putih
// berkerah abu-abu, kancing kayu, panel bawah abu-abu bermotif, saku di dada.
export const K_ASLI = {
  kulit: '#F6CBAE',
  kulitTerang: '#FFE3D0',
  kulitGelap: '#E9A687',
  telinga: '#F4A898',
  telingaDalam: '#EE8F84',
  kulitBayang: '#E7AE8E',
  rambut: '#3A2A24',
  peci: '#3E6E9E',
  peciGelap: '#2E5782',
  peciTerang: '#5584B3',
  baju: '#F8F7F2',
  bajuGaris: '#CFCBC0',
  bajuTerang: '#FFFFFF',
  bajuGelap: '#E6E3DA',
  lengan: '#F7F5EE',
  kerah: '#6E6D6A',
  panel: '#DCDFE4',
  panelMotif: '#BFC4CC',
  pita: '#EEDBA4',
  kancing: '#C9A37C',
  celana: '#4B5468',
  celanaTerang: '#5A6479',
  celanaGelap: '#3E465A',
  sandal: '#F6F6F4',
  garis: 'rgba(150, 95, 70, 0.35)',
};

/** Original palette; only the parts whose base color was changed in Settings are recomputed. */
function paletMamas({ base, changed }: ReturnType<typeof useLook>) {
  const k = { ...K_ASLI };
  if (changed('skin')) {
    const c = base.skin;
    Object.assign(k, { kulit: c, kulitBayang: shade(c, -0.12), kulitTerang: shade(c, 0.45), kulitGelap: shade(c, -0.2), telinga: shade(c, -0.06), telingaDalam: shade(c, -0.14) });
  }
  if (changed('cap')) Object.assign(k, { peci: base.cap, peciGelap: shade(base.cap, -0.25), peciTerang: shade(base.cap, 0.2) });
  if (changed('shirt')) {
    const c = base.shirt;
    Object.assign(k, { baju: c, bajuGaris: shade(c, -0.18), bajuTerang: shade(c, 0.5), bajuGelap: shade(c, -0.08), lengan: shade(c, -0.01) });
  }
  if (changed('pants')) Object.assign(k, { celana: base.pants, celanaTerang: shade(base.pants, 0.12), celanaGelap: shade(base.pants, -0.15) });
  return k;
}

export type ChildPalette = Record<keyof typeof K_ASLI, string>;

/** Baju koko: patterned lower panel, mandarin collar, wooden buttons and a breast pocket. */
const KokoDetails: React.FC<{ k: ChildPalette; id: string }> = ({ k, id }) => (
  <>
    <g clipPath={`url(#panel-${id})`}>
      <rect x={50} y={262} width={140} height={70} fill={`url(#motif-${id})`} />
      <rect x={50} y={254} width={140} height={9} fill={k.pita} />
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i} d={`M${56 + i * 10} 263 L${61 + i * 10} 256 L${66 + i * 10} 263 Z`} fill="#F8EFD0" />
      ))}
    </g>
    {/* bayangan lembut di bawah dagu */}
    <ellipse cx={120} cy={206} rx={44} ry={12} fill="#000000" opacity={0.1} />
    {/* kerah shanghai abu-abu */}
    <path d="M94 199 Q96 190 114 188 L114 208 Q100 207 94 199 Z" fill={k.kerah} stroke={k.garis} strokeWidth={2} />
    <path d="M146 199 Q144 190 126 188 L126 208 Q140 207 146 199 Z" fill={k.kerah} stroke={k.garis} strokeWidth={2} />
    <line x1={120} y1={208} x2={120} y2={322} stroke={k.bajuGaris} strokeWidth={2.5} />
    {[220, 272, 306].map((y) => (
      <g key={y}>
        <circle cx={120} cy={y} r={5} fill={k.kancing} stroke="#A07C58" strokeWidth={1.5} />
        <circle cx={118.5} cy={y - 1.5} r={0.9} fill="#6B4E33" />
        <circle cx={121.5} cy={y - 1.5} r={0.9} fill="#6B4E33" />
        <circle cx={118.5} cy={y + 1.5} r={0.9} fill="#6B4E33" />
        <circle cx={121.5} cy={y + 1.5} r={0.9} fill="#6B4E33" />
      </g>
    ))}
    {/* saku */}
    <path d="M134 272 L166 272 L166 300 L150 308 L134 300 Z" fill={k.baju} stroke={k.bajuGaris} strokeWidth={2.5} strokeLinejoin="round" />
    <rect x={134} y={278} width={34} height={5} fill="#A3927C" />
    <rect x={160} y={282} width={8} height={6} fill="#5C5C5C" />
  </>
);

/** Plain T-shirt: a crew neck and one stripe across the chest. */
const TShirtDetails: React.FC<{ k: ChildPalette }> = ({ k }) => (
  <>
    <rect x={64} y={250} width={112} height={16} fill={k.bajuTerang} opacity={0.85} />
    <path d="M98 200 Q120 216 142 200" stroke={k.bajuGaris} strokeWidth={6} fill="none" strokeLinecap="round" />
    <ellipse cx={120} cy={206} rx={40} ry={10} fill="#000000" opacity={0.08} />
  </>
);

/** Mamas's blue knitted cap. */
const KnitCap: React.FC<{ k: ChildPalette; id: string }> = ({ k, id }) => (
  <>
    <path d="M58 96 Q56 52 92 40 Q120 32 148 40 Q184 52 182 96 Q120 84 58 96 Z" fill={`url(#rajut-${id})`} />
    <path d="M58 96 Q56 52 92 40 Q120 32 148 40 Q184 52 182 96 Q120 84 58 96 Z" fill={`url(#kilap-${id})`} />
    <path d="M78 56 Q104 42 132 42" stroke="#FFFFFF" strokeWidth={5} fill="none" opacity={0.35} strokeLinecap="round" />
    <path d="M58 96 Q120 84 182 96 L182 90 Q120 77 58 90 Z" fill={k.peciGelap} />
  </>
);

/** Short, slightly spiky hair on top of the head (a child without a cap). */
const ShortHair: React.FC<{ k: ChildPalette }> = ({ k }) => (
  <>
    <path d="M56 104 Q50 50 120 40 Q190 50 184 104 Q176 84 160 92 Q148 74 132 88 Q120 70 106 88 Q92 74 80 92 Q64 86 56 104 Z" fill={k.rambut} />
    <path d="M86 58 Q110 46 140 50" stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.18} strokeLinecap="round" />
  </>
);

/** The back of the head, covering the face while the child lies on the tummy; the cap stays on top. */
const BackOfHead: React.FC<{ k: ChildPalette; id: string; headwear: ChildHeadwear; opacity: number }> = ({ k, id, headwear, opacity }) => {
  if (opacity <= 0) return null;
  return (
    <g opacity={opacity}>
      <path d="M120 62 C170 62 196 98 195 138 C194 180 162 200 120 200 C78 200 46 180 45 138 C44 98 70 62 120 62 Z" fill={k.rambut} />
      <path d="M84 150 Q120 170 156 150" stroke={shade(k.rambut, 0.2)} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.6} />
      {headwear === 'knit-cap' ? <KnitCap k={k} id={id} /> : <ShortHair k={k} />}
    </g>
  );
};

/** Left arm stretched sideways, slightly up, to a door handle. */
const CHILD_DOOR_REACH: ArmPose = { bahu: 95, siku: -8 };

/** Where the treat stands: on a cake stand at the child's right (screen right), at chest height. */
const TREAT = { x: 300, plateY: 286 };
const SPARKLES = [
  { x: TREAT.x - 70, y: 200, size: 1 },
  { x: TREAT.x + 70, y: 196, size: 0.8 },
  { x: TREAT.x + 82, y: 262, size: 0.6 },
  { x: TREAT.x - 80, y: 258, size: 0.7 },
];

/** The treat the child can't wait to eat, on a little cake stand beside the child, sparkling. */
const CravingTreat: React.FC<{ item: HeldItem; f: number }> = ({ item, f }) => (
  <g>
    <rect x={TREAT.x - 8} y={TREAT.plateY + 2} width={16} height={392 - TREAT.plateY - 4} rx={6} fill="#D9C6A5" stroke="#B8A27C" strokeWidth={2} />
    <ellipse cx={TREAT.x} cy={390} rx={40} ry={9} fill="#D9C6A5" />
    <ellipse cx={TREAT.x} cy={TREAT.plateY} rx={68} ry={12} fill="#FFFFFF" stroke="#DCD6CA" strokeWidth={3} />
    <g transform={`translate(${TREAT.x} ${TREAT.plateY - 16}) scale(2.3)`}>
      <ItemArt id={item} />
    </g>
    {SPARKLES.map((s, i) => {
      const twinkle = sparkleTwinkle(f, i);
      return (
        <path
          key={i}
          transform={`translate(${s.x} ${s.y}) scale(${s.size * (0.5 + twinkle * 0.6)})`}
          d="M0 -12 Q2 -2 12 0 Q2 2 0 12 Q-2 2 -12 0 Q-2 -2 0 -12 Z"
          fill="#FFE07A"
          opacity={0.4 + twinkle * 0.6}
        />
      );
    })}
  </g>
);

/** Knees pulled up in front of the body, for a child sitting and hugging its knees. */
const SittingLegs: React.FC<{ k: ChildPalette; id: string }> = ({ k, id }) => (
  <g>
    {[0, 1].map((i) => (
      <g key={i}>
        <rect x={84 + i * 40} y={236} width={34} height={98} rx={16} fill={`url(#celana-${id})`} stroke={k.garis} strokeWidth={2} />
        <ellipse cx={101 + i * 40} cy={244} rx={18} ry={13} fill={k.celanaTerang} />
        <path d={`M${78 + i * 40} 344 Q${78 + i * 40} 324 ${101 + i * 40} 322 Q${124 + i * 40} 324 ${124 + i * 40} 344 Z`} fill={k.sandal} />
        <rect x={76 + i * 40} y={340} width={50} height={7} rx={3.5} fill="#D9D9D5" />
      </g>
    ))}
  </g>
);

/** Mochi held in the child's arms: calm against the chest, or lifted to the face licking the cheek. */
const CarriedMochi: React.FC<{ f: number; licking: boolean }> = ({ f, licking }) => {
  const rig: RigProps = {
    expression: 'happy',
    bicara: false,
    lambai: false,
    f,
    tutup: licking ? 0 : eyelid(f, 3),
    mulut: { buka: 0, bulat: 0 },
    lihatX: licking ? 1 : 0,
    seed: 3,
    jalan: null,
    action: licking ? 'licking' : undefined,
  };
  const transform = licking
    ? `translate(166 ${178 + Math.sin(f / 3.5) * 2}) rotate(-14) scale(0.55) translate(-124 -262)`
    : `translate(120 ${300 + Math.sin(f / 20) * 2}) scale(0.58) translate(-120 -330)`;
  return (
    <g transform={transform}>
      <Mochi {...rig} />
    </g>
  );
};

/** Where the little question mark floats: above the head, on the side away from the scratching hand. */
const QUESTION_MARK = { x: 52, y: 34 };

/** A small question mark floating softly beside the head of a puzzled child. */
const PuzzledQuestionMark: React.FC<{ f: number }> = ({ f }) => (
  <g transform={`translate(${QUESTION_MARK.x} ${QUESTION_MARK.y + questionMarkBob(f)}) rotate(-12)`}>
    <path d="M-9 -10 Q-9 -22 0 -22 Q10 -22 10 -12 Q10 -5 3 -2 Q0 0 0 6" stroke="#5C7FB0" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx={0} cy={16} r={3.8} fill="#5C7FB0" />
  </g>
);

function poseMamas(r: RigProps): { kiri: ArmPose; kanan: ArmPose } {
  const { f, expression, bicara, lambai } = r;
  const ayun = Math.sin(f / 26) * 3;
  const diam: ArmPose = { bahu: 7 + ayun, siku: 6 };
  if (r.jalan !== null) {
    const s = Math.sin(r.jalan) * 22;
    return { kiri: { bahu: 10 + s, siku: 14 }, kanan: { bahu: 10 - s, siku: 14 } };
  }
  if (lambai) {
    return { kiri: { bahu: 150, siku: 18 + Math.sin(f / 4) * 24 }, kanan: { bahu: 8 - ayun, siku: 4 } };
  }
  // actions: tangan kanan layar yang memegang/memainkan benda
  const pegang: ArmPose = { bahu: 16 + ayun, siku: -96 };
  const kiriAksi: ArmPose = bicara ? { bahu: 10 + noise(f / 22, r.seed + 5) * 30, siku: 20 + noise(f / 22, r.seed + 5) * 70 } : diam;
  switch (r.action) {
    case 'reading-quran':
      return { kiri: { bahu: -14, siku: -74 }, kanan: { bahu: -14, siku: -74 } };
    case 'praying': {
      // kedua telapak terangkat terpisah di depan dada
      const s = Math.sin(f / 40) * 2;
      return { kiri: { bahu: 18 + s, siku: -140 }, kanan: { bahu: 18 + s, siku: -140 } };
    }
    case 'eating':
      return { kiri: kiriAksi, kanan: mixPose(pegang, { bahu: -26, siku: -142 }, eatingPhase(f)) };
    case 'playing':
      return r.heldItem === 'toy-car' || r.heldItem === 'toy-elephant' || r.heldItem === 'doll'
        ? { kiri: kiriAksi, kanan: { bahu: 24 + Math.sin(f / 12) * 18, siku: -50 + Math.sin(f / 12) * 20 } }
        : // memantulkan bola: telapak menepuk bola dari atas
          { kiri: kiriAksi, kanan: { bahu: 36, siku: 30 - ballBounce(f) * 34 } };
    case 'holding':
      return { kiri: kiriAksi, kanan: pegang };
    case 'craving': {
      // fists clasped under the chin, trembling with excitement
      const shake = Math.sin(f / 2.5) * 3;
      return { kiri: { bahu: 24 + shake, siku: -150 }, kanan: { bahu: 24 - shake, siku: -150 } };
    }
    case 'shouting':
      return childShoutArms(f);
    case 'startled':
      return childStartleArms(r.actionFrames ?? f);
    case 'scratching-head':
      return childScratchArms(f);
    case 'thumbs-up-proud':
      return thumbsUpArms(r.actionFrames ?? f, f);
    case 'sleeping-in-bed':
    case 'falling-asleep':
      return childSleepArms(f);
    case 'lying-on-right-side':
      return lyingOnSideArms(f, r.actionFrames ?? ROLLED_ON_SIDE);
    case 'rolling-in-bed':
      return rollingArms(bodyRoll(r.actionFrames ?? f, f), f);
    case 'shaking-pillow':
      return pillowArms(r.actionFrames ?? f);
    case 'stacking-blocks':
      return stackingArms(r.actionFrames ?? TOWER_BUILT, f);
    case 'drawing-with-crayon':
      return crayonArms(r.actionFrames ?? f, f);
    case 'writing-schedule':
      return scheduleArms(r.actionFrames ?? f, f);
    case 'doing-wudhu': {
      const { kiri, kanan } = wudhuMotion(r.actionFrames ?? f);
      return { kiri, kanan };
    }
    case 'kicking-ball':
      return kickArms(r.actionFrames ?? 0, f);
    case 'pointing-at-bee':
      return beePointingArms(r.actionFrames ?? BEE_CIRCLING, f);
    case 'pointing-at-sky':
      return pointingArms(r.actionFrames ?? f, f);
    case 'pointing-over-fence':
      return fencePointingArms(r.actionFrames ?? f);
    case 'pointing-at-cat':
      return pointingAtCatArms(r.actionFrames ?? f, f);
    case 'waving-goodbye':
      return wavingArms(r.actionFrames ?? f);
    case 'waving-shovel-at-waves':
      return shovelArms(r.actionFrames ?? f);
    case 'knocking-door':
      return knockingArms(r.actionFrames ?? f);
    case 'swinging':
      return swingingArms();
    case 'shaking-hands':
      return handshakeArms(r.actionFrames ?? HANDS_CLASPED, r.handshakeSide ?? 1);
    case 'gripping-swing-rope':
      return ropeGripArms(r.actionFrames ?? f, f);
    case 'holding-friends-arm':
      return holdingArms(r.actionFrames ?? f, f);
    case 'tugging-mothers-dress':
      return tugArms(r.actionFrames ?? f);
    case 'shaking-blanket':
      return shakingBlanketArms(r.actionFrames ?? f, CHILD_BLANKET_RIG);
    case 'stomping-arms-crossed':
      return foldedArms(r.actionFrames ?? f, f);
    case 'stomping-pointing-at-cat':
      return annoyedPointingArms(r.actionFrames ?? f);
    case 'lifting-water-dipper':
      return dipperArms(r.actionFrames ?? f, f);
    case 'covering-mouth-with-hand':
      return coverMouthArms(r.actionFrames ?? f, CHILD_COVER_RIG);
    case 'yawning-wide':
      return yawnArms(r.actionFrames ?? f, f);
    case 'watching-tv-hugging-pillow':
      return pillowHugArms(r.actionFrames ?? f, f);
    case 'ducking-under-desk':
      return duckingChildArms(r.actionFrames ?? FULLY_DUCKED);
    case 'peeking-into-box-sneakily':
      return peekArms(r.actionFrames ?? f);
    case 'hiding-toothbrush-under-pillow':
      return hidingBrushArms(r.actionFrames ?? f);
    case 'catching-falling-cake':
      return catchArms(r.actionFrames ?? CAKE_CAUGHT);
    case 'brushing-teeth': {
      const { kiri, kanan } = brushingMotion(r.actionFrames ?? f);
      return { kiri, kanan };
    }
    case 'washing-hands': {
      const { kiri, kanan } = washingHandsMotion(r.actionFrames ?? f, r.lihatX);
      return { kiri, kanan };
    }
    case 'wiping-hands-with-napkin':
      return napkinWipingArms(r.actionFrames ?? f);
    case 'putting-toys-in-box':
      return tidyingArms(r.actionFrames ?? TOYS_PUT_AWAY);
    case 'climbing-off-bed-carefully':
      return climbingArms(r.actionFrames ?? f);
    case 'climbing-slide-ladder':
      return ladderArms(r.actionFrames ?? f);
    case 'jumping-on-bed':
      return bedJumpArms(r.actionFrames ?? f, f);
    case 'digging-pot-with-spoon':
      return diggingArms(r.actionFrames ?? SPOON_ON_SOIL);
    case 'eating-rice-right-hand':
      return eatingRiceArms(r.actionFrames ?? f);
    case 'petting-cat':
      return pettingArms(r.actionFrames ?? f);
    case 'removing-sock-from-cat':
      return removingSockArms(r.actionFrames ?? f);
    case 'holding-paper-boat':
      return boatArms(r.actionFrames ?? f, f);
    case 'pressing-hands-on-window':
      return windowArms(r.actionFrames ?? f);
    case 'tiptoeing-dizzy':
      return dizzyArms(r.actionFrames ?? f);
    case 'slipping-paper-under-door':
      return slippingPaperArms(r.actionFrames ?? f);
    case 'wiping-hands-on-pants':
      return wipingArms(r.actionFrames ?? f);
    case 'hiding-hands-behind-back':
      return hiddenHandsArms(r.actionFrames ?? f, f);
    case 'sliding-down-slide':
      return slidingArms(r.actionFrames ?? f, f);
    // Mother checks his hands: both arms follow her hand up (the action is hers, passed on to the child)
    case 'checking-child-hands':
      return checkedChildArms(r.actionFrames ?? CHECK_FLIP_END);
    case 'hugging-knees':
    case 'hiding-under-blanket': {
      // both forearms wrapped around the knees in front of the chest
      const hug: ArmPose = { bahu: 2 + Math.sin(f / 40), siku: -74 };
      return { kiri: hug, kanan: hug };
    }
  }
  if (r.carriedCat) {
    // cradling Mochi in front of the chest; raised towards the face while it licks the cheek
    const cradle: ArmPose = r.carriedCat === 'licking' ? { bahu: 20, siku: -126 } : { bahu: 14, siku: -104 + Math.sin(f / 24) * 3 };
    return { kiri: cradle, kanan: cradle };
  }
  if (expression === 'surprised') {
    const getar = Math.sin(f / 3) * 2;
    return { kiri: { bahu: 40 + getar, siku: 95 }, kanan: { bahu: 40 - getar, siku: 95 } };
  }
  if (expression === 'thinking') {
    // tangan kanan layar menyentuh dagu, tangan lain menyilang
    return { kiri: { bahu: -16, siku: -62 }, kanan: { bahu: -24, siku: -128 + Math.sin(f / 20) * 4 } };
  }
  // crying: the front hand rubs the eye (solved for the 50 + 44 px arm), the other hangs limp
  if (expression === 'crying') return { kiri: { bahu: -8, siku: -30 }, kanan: { bahu: 142, siku: 64 + Math.sin(f / 4) * 8 } };
  if (expression === 'sad') return { kiri: { bahu: -8, siku: -30 }, kanan: { bahu: -8, siku: -30 } };
  if (expression === 'calm') return { kiri: { bahu: -14, siku: -48 }, kanan: { bahu: -14, siku: -48 } };
  if (bicara) {
    // gerak tangan saat bercerita, berganti-ganti tangan
    const g1 = noise(f / 22, r.seed + 5);
    const g2 = noise(f / 27, r.seed + 9);
    return {
      kiri: { bahu: 10 + g1 * 30, siku: 20 + g1 * 70 },
      kanan: { bahu: 8 + g2 * 22, siku: 10 + g2 * 55 },
    };
  }
  // listening keenly: hands clasped in front of the chest, swaying a little
  if (isKeenListener(expression, r.listening ?? false, bicara)) {
    const sway = Math.sin(f / 30) * 3;
    return { kiri: { bahu: 16 + sway, siku: -112 }, kanan: { bahu: 16 - sway, siku: -112 } };
  }
  if (expression === 'happy') {
    const lompat = Math.sin(f / 9) * 6;
    return { kiri: { bahu: 22 + lompat, siku: 18 }, kanan: { bahu: 22 - lompat, siku: 18 } };
  }
  return { kiri: diam, kanan: { bahu: 7 - ayun, siku: 6 } };
}

export type ChildOutfit = 'koko' | 'tshirt';
export type ChildHeadwear = 'knit-cap' | 'hair';

/** Mamas: blue knitted cap and baju koko. */
/** Mamas's colours from Settings → Karakter (for pictures drawn outside the rig, like the side-view swing). */
export const useMamasPalette = (): ChildPalette => paletMamas(useLook('mamas'));

export const Mamas: React.FC<RigProps> = (r) => <Child {...r} look={useMamasPalette()} outfit="koko" headwear="knit-cap" />;

/** A drawn child (Mamas, his friend): shared body, face and motion; outfit and headwear differ. */
export const Child: React.FC<RigProps & { look: ChildPalette; outfit: ChildOutfit; headwear: ChildHeadwear }> = ({ look: k, outfit, headwear, ...r }) => {
  const id = useId().replace(/:/g, '');
  const { f, expression, bicara } = r;
  // the prayer itself is drawn from the side, so standing, bowing and prostrating read clearly
  if (r.action === 'performing-salah' || r.action === 'praying-hastily') {
    return <PrayingChild k={k} id={id} elapsed={r.actionFrames ?? f} hasty={r.action === 'praying-hastily'} />;
  }
  // at the top of the slide he is drawn from the side, legs stretched out along the chute
  if (r.action === 'sitting-on-slide-top') return <ChildOnSlideTop k={k} id={id} elapsed={r.actionFrames ?? f} headwear={headwear} />;
  const pose = poseMamas(r);
  // opening the front door: the left arm stretches out to the handle
  if (r.action === 'opening-door') pose.kiri = mixPose(pose.kiri, CHILD_DOOR_REACH, r.reach ?? 0);
  // held back by Ali at his left: the back arm stretches back to Ali's hands
  const holdFrames = r.action === 'holding-friends-arm' ? (r.actionFrames ?? f) : null;
  if (holdFrames === null && r.armHoldFrames !== undefined) pose.kiri = heldArmPose(r.armHoldFrames);

  // kepala: miring pelan, mengangguk saat bicara, tertunduk saat sedih
  let miring = noiseS(f / 45, r.seed) * 3;
  let turun = 0;
  if (bicara) {
    miring += noiseS(f / 12, r.seed + 4) * 4;
    turun = r.mulut.buka * 2.5;
  }
  if (isSadLike(expression)) {
    miring -= 5;
    turun += 6;
  }
  if (expression === 'thinking') miring += 7;
  if (expression === 'surprised') turun -= 4;
  // menunduk membaca / khusyuk berdoa
  if (r.action === 'reading-quran') turun += 5;
  const huggingKnees = r.action === 'hugging-knees';
  const underBlanket = r.action === 'hiding-under-blanket';
  // hiding under the blanket the child sits too, peeking out with the eyes level
  const stacking = r.action === 'stacking-blocks';
  // stacking blocks the child sits cross-legged on a play carpet; drawing with a crayon, on the grass
  const drawing = r.action === 'drawing-with-crayon' ? crayonHead(r.actionFrames ?? f) : null;
  // drawing a schedule on the carpet beside Mother, now and then turning to her and nodding
  const schedule = r.action === 'writing-schedule' ? scheduleHead(r.actionFrames ?? f, r.lihatX) : null;
  if (schedule) {
    miring += schedule.tiltDeg;
    turun += schedule.dropPx;
  }
  // yawning wide the child sits too (on the bed in the bedrooms), stretching both arms up
  const yawnFrames = r.action === 'yawning-wide' ? (r.actionFrames ?? f) : null;
  const yawn = yawnFrames === null ? null : yawnHead(yawnFrames, f);
  // watching TV he sits on a sofa hugging a pillow, leaning in towards the screen at his right
  const tvFrames = r.action === 'watching-tv-hugging-pillow' ? (r.actionFrames ?? f) : null;
  // crouched under the desk, knees up like sitting, the head ducked towards the hand covering it
  const duck = r.action === 'ducking-under-desk' ? childDuck(r.actionFrames ?? FULLY_DUCKED) : null;
  // eating rice he sits cross-legged behind a low table, the head bowing to the spoon and bobbing as he chews
  const riceFrames = r.action === 'eating-rice-right-hand' ? (r.actionFrames ?? f) : null;
  const meal = riceFrames === null ? null : eatingLook(riceFrames);
  if (meal) {
    miring += meal.headTiltDeg;
    turun += meal.headDropPx;
  }
  // holding the get-well paper boat he sits on the bed, the pillow beside him
  const boatFrames = r.action === 'holding-paper-boat' ? (r.actionFrames ?? f) : null;
  // sliding down the slide he sits on the chute, knees up, then on the sand
  const slideFrames = r.action === 'sliding-down-slide' ? (r.actionFrames ?? f) : null;
  const sitting = huggingKnees || underBlanket || stacking || drawing !== null || schedule !== null || yawn !== null || tvFrames !== null || duck !== null || meal !== null || boatFrames !== null || slideFrames !== null;
  const craving = r.action === 'craving';
  const blocksCollapsing = r.action === 'blocks-collapsing';
  // looking down: sad, reading, hugging the knees; a little down at the treat or the blocks
  const lookingDown = (isSadLike(expression) && !underBlanket) || r.action === 'reading-quran' || huggingKnees;
  let gazeDown = drawing?.gazeY ?? schedule?.gazeY ?? (lookingDown ? 1 : Number(craving || stacking) * 0.7);
  // curious about the bee: leaning towards the flower, the head tilted and the eyes on the bee
  const pointingBee = r.action === 'pointing-at-bee';
  const beeElapsed = r.actionFrames ?? BEE_CIRCLING;
  const curious = pointingBee ? curiousHead(beeElapsed) : null;
  if (curious) {
    gazeDown = curious.gazeY;
    miring += curious.tiltDeg;
    turun += curious.duckPx;
  }
  // knocking on the door at his right: the head bows a little towards it, the eyes on the door
  const knockFrames = r.action === 'knocking-door' ? (r.actionFrames ?? f) : null;
  if (knockFrames !== null) {
    const bow = knockLook(knockFrames);
    miring += bow.headTiltDeg;
    turun += bow.headDuckPx;
  }
  const lookingAside = craving || blocksCollapsing || stacking || pointingBee || knockFrames !== null || r.action === 'kicking-ball';
  let gazeX = drawing?.gazeX ?? schedule?.gazeX ?? (lookingAside ? 1 : r.lihatX);
  if (meal) {
    gazeX = meal.gazeX;
    gazeDown = meal.gazeY;
  }
  // the eyes on the paper boat: at the chest, then beside the pillow
  if (boatFrames !== null) {
    const look = boatLook(boatFrames);
    miring += look.headTiltDeg;
    turun += look.headDropPx;
    gazeX = look.gazeX;
    gazeDown = look.gazeY;
  }
  // shaking hands, the child looks at the friend whose hand it holds
  if (r.action === 'shaking-hands') gazeX = r.handshakeSide ?? 1;
  // bowed over the paper while drawing, the head lifted while looking at what he draws
  if (drawing) turun += drawing.dropPx;
  let bodyTransform = sitting ? 'translate(0 64)' : undefined;
  if (pointingBee) bodyTransform = leanTransform(leanAngle(beeElapsed, f));
  // down the chute leaning back a little, growing as he comes closer, then sitting on the sand
  if (slideFrames !== null) {
    const look = slideLook(slideFrames);
    bodyTransform = slideTransform(slideFrames, f);
    miring += look.headTiltDeg;
    gazeX = look.gazeX;
    gazeDown = look.gazeY;
  }
  if (tvFrames !== null) {
    bodyTransform = tvBodyTransform(tvFrames);
    turun += tvHeadDuckPx(tvFrames);
    gazeX = TV_GAZE.x;
    gazeDown = TV_GAZE.y;
  }
  // gripping the swing rope the whole body leans in towards it from the feet; the rope itself hangs straight
  const ropeFrames = r.action === 'gripping-swing-rope' ? (r.actionFrames ?? f) : null;
  const ropeLeanDeg = ropeFrames === null ? 0 : ropeLean(ropeFrames, f);
  const ropeGaze = ropeFrames === null ? null : ropeLook(ropeFrames);
  if (ropeGaze) {
    bodyTransform = `rotate(${ropeLeanDeg} ${LEAN_PIVOT.x} ${LEAN_PIVOT.y})`;
    miring += ropeGaze.headTiltDeg;
  }
  // holding Mamas's arm: the whole body leans back from the feet, unsure, the eyes on Mamas
  const holdLeanDeg = holdFrames === null ? 0 : holdLean(holdFrames, f);
  if (holdFrames !== null) {
    const look = holdLook(holdFrames, f);
    bodyTransform = `rotate(${holdLeanDeg} ${LEAN_PIVOT.x} ${LEAN_PIVOT.y})`;
    miring += look.headTiltDeg;
    gazeX = look.gazeX;
    gazeDown = look.gazeY;
  }
  // tugging Mother's hem: the whole body sways softly from the feet, whining, the eyes up at her
  const tugFrames = r.action === 'tugging-mothers-dress' ? (r.actionFrames ?? f) : null;
  if (tugFrames !== null) {
    const look = whineLook(tugFrames);
    bodyTransform = `rotate(${whineSway(tugFrames)} ${SWAY_PIVOT.x} ${SWAY_PIVOT.y})`;
    miring += look.headTiltDeg;
    gazeX = look.gazeX;
    gazeDown = look.gazeY;
  }
  const licked = r.carriedCat === 'licking';
  // sitting with the head resting low over the knees; leaning away, giggling, while Mochi licks the cheek
  if (huggingKnees) turun += 8;
  if (licked) miring -= 7;
  // puzzled: the head tilts and ducks towards the hand scratching the cap
  const scratching = r.action === 'scratching-head';
  if (scratching) {
    miring = scratchHeadTilt(f);
    turun += SCRATCH_HEAD_DUCK_PX;
  }
  // asleep the head lies still on the pillow
  const fallingAsleep = r.action === 'falling-asleep';
  const sleeping = r.action === 'sleeping-in-bed' || fallingAsleep;
  // lying awake on the right side the head rests still on the pillow too, the legs drawn up a little
  const lyingOnSide = r.action === 'lying-on-right-side';
  const rolledFrames = r.actionFrames ?? ROLLED_ON_SIDE;
  const legTilt = lyingOnSide ? legBend(rolledFrames) : 0;
  // rolling restlessly in bed he lies the same way as asleep, but awake
  const rolling = r.action === 'rolling-in-bed';
  const rollDeg = rolling ? bodyRoll(r.actionFrames ?? f, f) : 0;
  const lyingInBed = sleeping || rolling;
  if (lyingInBed || lyingOnSide) miring = 0;
  // at the tap the head bows over the water and the front shoulder dips towards the lifted foot
  const wudhu = r.action === 'doing-wudhu' ? wudhuMotion(r.actionFrames ?? f) : null;
  if (wudhu) {
    miring += wudhu.headTiltDeg;
    turun += wudhu.headDuckPx;
  }
  // kicking the ball: the front leg swings, the gaze and head follow the flying ball
  const kickFrames = r.action === 'kicking-ball' ? (r.actionFrames ?? 0) : null;
  if (kickFrames !== null) miring += kickHeadTilt(kickFrames);
  const kickLegDeg = kickFrames === null ? 0 : kickLegAngle(kickFrames);
  // pointing at the sky: the head tilts back to look up at the raised hand
  const sky = r.action === 'pointing-at-sky' ? skyLook(r.actionFrames ?? f) : null;
  if (sky) {
    miring += sky.headTiltDeg;
    turun -= sky.headLiftPx;
  }
  // peering over the fence on tiptoe: the head leans towards it, the eyes look over its top
  const overFence = r.action === 'pointing-over-fence' ? fenceLook(r.actionFrames ?? f) : null;
  if (overFence) {
    bodyTransform = `translate(0 ${-overFence.tiptoeLiftPx})`;
    miring += overFence.headTiltDeg;
    turun -= overFence.headLiftPx;
    gazeX = overFence.gazeX;
    gazeDown = overFence.gazeY;
  }
  // waving goodbye: the head sways gently with the waving hand
  const wave = r.action === 'waving-goodbye' ? waveLook(r.actionFrames ?? f) : null;
  if (wave) miring += wave.headTiltDeg;
  // shooing the waves with a toy shovel: chin up, eyes on the waves, the knees quivering a little
  const shooFrames = r.action === 'waving-shovel-at-waves' ? (r.actionFrames ?? f) : null;
  const shoo = shooFrames === null ? null : shooLook(shooFrames);
  if (shoo) {
    miring += shoo.headTiltDeg;
    turun -= shoo.headLiftPx;
  }
  const kneeDeg = shooFrames === null ? 0 : kneeTremble(shooFrames);
  // peeking into the cake box: glancing right and left, then ducking to peek in as the lid opens
  const peekFrames = r.action === 'peeking-into-box-sneakily' ? (r.actionFrames ?? f) : null;
  const peek = peekFrames === null ? null : peekLook(peekFrames);
  if (peek) {
    miring += peek.headTiltDeg;
    turun += peek.headDuckPx;
    gazeX = peek.gazeX;
    gazeDown = peek.gazeY;
  }
  // hiding the toothbrush under the pillow: glancing right and left, then the eyes on the pillow
  const hideFrames = r.action === 'hiding-toothbrush-under-pillow' ? (r.actionFrames ?? f) : null;
  const hiding = hideFrames === null ? null : hidingLook(hideFrames);
  if (hiding) {
    miring += hiding.headTiltDeg;
    gazeX = hiding.gazeX;
    gazeDown = hiding.gazeY;
  }
  // sulking: the shoulders droop, the head bows and turns a little away, one foot stamps twice
  const sulk = r.action === 'stomping-arms-crossed' ? SULK_LOOK : null;
  const sulkFrames = r.actionFrames ?? f;
  if (sulk) {
    miring += sulk.headTiltDeg;
    turun += sulk.headDuckPx;
  }
  // annoyed with Mochi: tense raised shoulders, a pout, pointing at it and stamping one foot twice
  const annoyed = r.action === 'stomping-pointing-at-cat' ? ANNOYED_LOOK : null;
  if (annoyed) {
    miring += annoyed.headTiltDeg;
    turun += annoyed.headDuckPx;
  }
  const stamping = sulk !== null || annoyed !== null;
  // cross with the ants: tense raised shoulders, a frown and the eyes on the ants while lifting the dipper
  const dipperFrames = r.action === 'lifting-water-dipper' ? (r.actionFrames ?? f) : null;
  const cross = dipperFrames === null ? null : CROSS_LOOK;
  if (cross) {
    miring += cross.headTiltDeg;
    turun += cross.headDuckPx;
  }
  if (yawn) {
    miring += yawn.tiltDeg;
    turun += yawn.dropPx;
  }
  if (duck) {
    miring += duck.tiltDeg;
    turun += duck.dropPx;
  }
  // catching the cake: the eyes follow it, then the shoulders and head sink with a sigh of relief
  const catchFrames = r.action === 'catching-falling-cake' ? (r.actionFrames ?? CAKE_CAUGHT) : null;
  const relief = catchFrames === null ? null : catchLook(catchFrames);
  if (relief) {
    turun += relief.headDropPx + relief.shoulderDropPx;
    gazeX = relief.gazeX;
    gazeDown = relief.gazeY;
  }
  // brushing the teeth: the head leans away from the brush at the back teeth and tips up to gargle
  const brushFrames = r.action === 'brushing-teeth' ? (r.actionFrames ?? f) : null;
  const brushing = brushFrames === null ? null : brushingMotion(brushFrames);
  if (brushing) {
    miring += brushing.headTiltDeg;
    turun -= brushing.headLiftPx;
  }
  // washing the hands: the head bows over the sink, then lifts proudly to show the clean hands
  const washFrames = r.action === 'washing-hands' ? (r.actionFrames ?? f) : null;
  const washing = washFrames === null ? null : washingHandsMotion(washFrames, r.lihatX);
  if (washing) {
    miring += washing.headTiltDeg;
    turun += washing.headDuckPx;
    gazeX = washing.gazeX;
    gazeDown = washing.gazeY;
  }
  // wiping the hands under the dining table: bowed over them, now and then glancing sideways at Mother
  const napkinFrames = r.action === 'wiping-hands-with-napkin' ? (r.actionFrames ?? f) : null;
  if (napkinFrames !== null) {
    const look = wipingLook(napkinFrames, r.lihatX);
    miring += look.headTiltDeg;
    turun += look.headDuckPx;
    gazeX = look.gazeX;
    gazeDown = look.gazeY;
  }
  // putting the toys away: squatting low, the eyes on the busy hand, then standing up with a satisfied nod
  const tidyFrames = r.action === 'putting-toys-in-box' ? (r.actionFrames ?? TOYS_PUT_AWAY) : null;
  const tidy = tidyFrames === null ? null : tidyLook(tidyFrames);
  if (tidyFrames !== null && tidy) {
    bodyTransform = `translate(0 ${crouchPx(tidyFrames)})`;
    miring += tidy.headTiltDeg;
    turun += tidy.headDropPx;
    gazeX = tidy.gazeX;
    gazeDown = tidy.gazeY;
  }
  // climbing off the bed: sliding down from the mattress, stooped, glancing left and right
  const climbFrames = r.action === 'climbing-off-bed-carefully' ? (r.actionFrames ?? f) : null;
  if (climbFrames !== null) {
    const look = climbLook(climbFrames);
    bodyTransform = climbTransform(climbFrames);
    miring += look.headTiltDeg;
    turun += look.headDuckPx;
    gazeX = look.gazeX;
    gazeDown = look.gazeY;
  }
  // climbing the slide ladder rung by rung, holding the rails, now and then looking down at the ground
  const ladderFrames = r.action === 'climbing-slide-ladder' ? (r.actionFrames ?? f) : null;
  if (ladderFrames !== null) {
    const look = ladderLook(ladderFrames);
    bodyTransform = ladderTransform(ladderFrames);
    miring += look.headTiltDeg;
    turun += look.headDuckPx;
    gazeX = 0;
    gazeDown = look.gazeY;
  }
  // jumping on the bed: up on the mattress, bending the knees while counting, then a small hop; eyes on the window
  const bedJumpFrames = r.action === 'jumping-on-bed' ? (r.actionFrames ?? f) : null;
  if (bedJumpFrames !== null) {
    const look = bedJumpLook(bedJumpFrames);
    bodyTransform = bedJumpTransform(bedJumpFrames);
    miring += look.headTiltDeg;
    turun -= look.headLiftPx;
    gazeX = look.gazeX;
    gazeDown = look.gazeY;
  }
  // about to dig in the pot: squatting low, the head bowed towards the pot, the eyes on the spoon tip
  const digFrames = r.action === 'digging-pot-with-spoon' ? (r.actionFrames ?? SPOON_ON_SOIL) : null;
  if (digFrames !== null) {
    const dig = digLook(digFrames);
    bodyTransform = `translate(0 ${digCrouchPx(digFrames)})`;
    miring += dig.headTiltDeg;
    turun += dig.headDropPx;
    gazeX = dig.gazeX;
    gazeDown = dig.gazeY;
  }
  // seeing Mochi lap from the dipper: a soft startled hop back, leaning back, the eyes on the cat
  const catFrames = r.action === 'pointing-at-cat' ? (r.actionFrames ?? f) : null;
  if (catFrames !== null) {
    const look = surprisedLook(catFrames);
    bodyTransform = catStartleTransform(bodyShift(catFrames, f));
    miring += look.headTiltDeg;
    turun -= look.headLiftPx;
    gazeX = look.gazeX;
    gazeDown = look.gazeY;
  }
  // petting Mochi: squatting beside it, giggling softly, the eyes on the cat
  const petFrames = r.action === 'petting-cat' ? (r.actionFrames ?? f) : null;
  if (petFrames !== null) {
    const look = petLook(petFrames, f);
    bodyTransform = `translate(0 ${petCrouchPx(petFrames)})`;
    miring += look.headTiltDeg;
    turun += look.headDropPx;
    gazeX = look.gazeX;
    gazeDown = look.gazeY;
  }
  // taking the sock off Mochi: squatting in front of it, the eyes on the cat, giggling softly once it is free
  const sockFrames = r.action === 'removing-sock-from-cat' ? (r.actionFrames ?? f) : null;
  if (sockFrames !== null) {
    const look = sockLook(sockFrames, f);
    bodyTransform = `translate(0 ${sockCrouchPx(sockFrames)})`;
    miring += look.headTiltDeg;
    turun += look.headDropPx;
    gazeX = 0;
    gazeDown = look.gazeY;
  }
  // pressing both palms on the rain-wet window: the head droops with a sigh, the eyes look out through the glass
  const windowFrames = r.action === 'pressing-hands-on-window' ? (r.actionFrames ?? f) : null;
  if (windowFrames !== null) {
    const look = windowLook(windowFrames);
    miring += look.headTiltDeg;
    turun += look.headDropPx;
    gazeX = look.gazeX;
    gazeDown = look.gazeY;
  }
  // tiptoeing to the door, then dizzy: swaying with a hand on the head and slowly sinking down to sit on the floor
  const dizzyFrames = r.action === 'tiptoeing-dizzy' ? (r.actionFrames ?? f) : null;
  const dizzy = dizzyFrames === null ? null : dizzyLook(dizzyFrames);
  if (dizzyFrames !== null && dizzy) {
    bodyTransform = dizzyBodyTransform(dizzyFrames);
    miring += dizzy.headTiltDeg;
    turun += dizzy.headDuckPx;
    gazeX = dizzy.gazeX;
    gazeDown = dizzy.gazeY;
  }
  const dizzySinking = dizzyFrames !== null && isSinking(dizzyFrames);
  const dizzyStepDeg = dizzyFrames === null ? 0 : stepSwingDeg(dizzyFrames);
  // slipping a folded paper under the front door: squatting before it, the eyes on the paper, then running off home
  const slipFrames = r.action === 'slipping-paper-under-door' ? (r.actionFrames ?? f) : null;
  if (slipFrames !== null) {
    const look = slipLook(slipFrames);
    bodyTransform = slipBodyTransform(slipFrames);
    miring += look.headTiltDeg;
    turun += look.headDropPx;
    gazeX = look.gazeX;
    gazeDown = look.gazeY;
  }
  const slipSquatting = slipFrames !== null && isSquatting(slipFrames);
  // proud thumbs up: standing tall with the chest out and the chin up, nodding slowly twice
  const proudFrames = r.action === 'thumbs-up-proud' ? (r.actionFrames ?? f) : null;
  const proud = proudFrames === null ? null : proudLook(proudFrames);
  if (proudFrames !== null && proud) {
    bodyTransform = standTallTransform(proudFrames);
    miring += proud.headTiltDeg;
    turun += proud.headDropPx;
    gazeX = 0;
    gazeDown = proud.gazeY;
  }
  // wiping the muddy hands on the trousers: stooped, the eyes on the hands, then looking home and running off there
  const wipeFrames = r.action === 'wiping-hands-on-pants' ? (r.actionFrames ?? f) : null;
  const wipe = wipeFrames === null ? null : wipeLook(wipeFrames);
  if (wipeFrames !== null && wipe) {
    bodyTransform = wipeBodyTransform(wipeFrames);
    turun += wipe.headDropPx;
    gazeX = wipe.gazeX;
    gazeDown = wipe.gazeY;
  }
  // caught out: both hands slip behind the back, the shoulders lift and the head bows with a stiff smile
  const sheepish = r.action === 'hiding-hands-behind-back' ? sheepishLook(r.actionFrames ?? f) : null;
  if (sheepish) {
    miring += sheepish.headTiltDeg;
    turun += sheepish.headDuckPx;
    gazeDown = sheepish.gazeY;
  }
  // the front leg lifts: stamping in annoyance, or stepping up onto the next rung of the ladder
  const stampPx = (stamping ? stampLiftPx(sulkFrames) : 0) + (ladderFrames === null ? 0 : frontFootLiftPx(ladderFrames));
  const puff = stamping ? stampPuff(sulkFrames) : null;
  const shoulderDrop = (sulk?.shoulderDropPx ?? 0) - (annoyed ? annoyedShoulderRaisePx(sulkFrames) : 0) - (dipperFrames === null ? 0 : shoulderRaisePx(dipperFrames)) - (yawnFrames === null ? 0 : yawnShoulderLiftPx(yawnFrames)) + (relief?.shoulderDropPx ?? 0) + (windowFrames === null ? 0 : windowShoulderDropPx(windowFrames, f)) + (wipe?.shoulderDropPx ?? 0) - (sheepish?.shoulderLiftPx ?? 0) - (proud?.shoulderLiftPx ?? 0);
  const frontShoulderLift =(scratching ? SCRATCH_SHOULDER_LIFT_PX : 0) - (wudhu?.shoulderDropPx ?? 0) + (sky?.shoulderLiftPx ?? 0) + (overFence?.shoulderLiftPx ?? 0) + (wave?.shoulderLiftPx ?? 0) + (shoo?.shoulderLiftPx ?? 0) + (duck?.shoulderLiftPx ?? 0) + (dizzy?.shoulderLiftPx ?? 0);
  // washing the face and mouth, the back hand comes in front of the head
  // shaking out a blanket or a pillow, both hands hold its edge in front of the body
  const shakingBlanket = r.action === 'shaking-blanket';
  const shakingPillow = r.action === 'shaking-pillow';
  // on the swing the child sits on the seat holding the ropes, the legs swinging with it
  const swingFrames = r.action === 'swinging' ? (r.actionFrames ?? f) : null;
  const backArmInFront = Boolean(r.carriedCat || wudhu || shakingBlanket || shakingPillow || cross || peek || hiding || brushing || washing || holdFrames !== null || sockFrames !== null);
  const backArmBehindBody = (expression === 'thinking' && !backArmInFront) || sheepish !== null;
  const asleepFrames = r.actionFrames ?? ASLEEP;
  let eyesShut = licked || sleeping ? 1 : r.tutup;
  if (fallingAsleep) eyesShut = Math.max(r.tutup, drowsyEyelid(asleepFrames));
  // covering the mouth as in a yawn: the eyes half close behind the hand, then the head nods softly
  if (r.action === 'covering-mouth-with-hand') {
    eyesShut = Math.max(r.tutup, yawnEyelid(r.actionFrames ?? f));
    turun += nodDropPx(r.actionFrames ?? f, CHILD_COVER_RIG);
  }
  // yawning wide: the eyes squeeze shut, then stay half closed and drowsy
  if (yawn) eyesShut = Math.max(eyesShut, yawn.eyelid);
  if (relief) eyesShut = Math.max(eyesShut, relief.eyelid);
  if (dizzy) eyesShut = Math.max(eyesShut, dizzy.eyelid);
  let faceExpression = licked ? 'happy' : expression;
  if (fallingAsleep) faceExpression = FALLING_ASLEEP_FACE;
  if (tidy?.satisfied) faceExpression = 'happy';
  if (washing && washing.proud > PROUD_SMILE_FROM) faceExpression = 'happy';
  if (petFrames !== null || boatFrames !== null) faceExpression = 'happy';
  if (slideFrames !== null && hasLanded(slideFrames)) faceExpression = 'happy';
  if (sockFrames !== null && isSockOff(sockFrames)) faceExpression = 'happy';
  if (proud) faceExpression = 'happy';
  if (sheepish?.smiling) faceExpression = 'happy';
  let faceMouth = yawnFrames === null ? r.mulut : yawnMouth(r.mulut, yawnFrames);
  // eating: the mouth opens round for the spoon, then chews softly (while talking it follows the words)
  if (riceFrames !== null && !bicara) faceMouth = eatingMouth(riceFrames);
  const alisNaik = bicara ? Math.max(0, noiseS(f / 10, r.seed + 7)) : 0;
  const rambutAyun = Math.sin(f / 14) * 1.5;
  const langkah = (r.jalan !== null ? Math.sin(r.jalan) * 20 : 0) + (slipFrames === null ? 0 : runHome(slipFrames).strideDeg) + (wipeFrames === null ? 0 : runOff(wipeFrames).strideDeg);
  const frontHandArt = sky || overFence || annoyed ? (
    <PointingFinger armAngleDeg={pose.kanan.bahu + pose.kanan.siku} mirrored skin={k.kulit} outline={k.garis} />
  ) : heldItemArt(r);
  let frontHandHeld = shoo ? <SandShovel angleDeg={pose.kanan.bahu + pose.kanan.siku} /> : frontHandArt;
  if (proudFrames !== null) frontHandHeld = <RaisedThumb extended={thumbRaiseShare(proudFrames)} skin={k.kulit} outline={k.garis} />;
  let backHandArt = brushing ? <RinseCup /> : washingHandArt(r);
  if (slipFrames !== null) backHandArt = <HeldUmbrella />;
  if (napkinFrames !== null) backHandArt = <SoilStains />;
  const muddyPalm = wipeFrames === null ? null : <DirtyPalm amount={palmDirt(wipeFrames)} />;
  // hands Mother checks turn over slowly, showing the chocolate on the fingers
  const checkedHand = r.action === 'checking-child-hands' ? <ChocolateHand flip={handFlip(r.actionFrames ?? CHECK_FLIP_END)} skin={k.kulit} outline={k.garis} /> : undefined;

  const tangan = (kanan: boolean) => (
    <Arm
      x={kanan ? 164 : 76}
      y={(kanan ? 216 - frontShoulderLift : 216) + shoulderDrop}
      cermin={kanan}
      pose={kanan ? pose.kanan : pose.kiri}
      atas={50}
      bawah={44}
      tebal={23}
      warnaAtas={k.kulit}
      warnaBawah={k.kulit}
      warnaTangan={k.kulit}
      garis={k.garis}
      lenganBaju={catFrames === null ? { panjang: SLEEVE_PX, warna: k.lengan, garis: k.bajuGaris } : { panjang: ROLLED_SLEEVE_PX, warna: k.lengan, garis: k.bajuGaris, gulungan: k.bajuGelap }}
      pegang={checkedHand ?? muddyPalm ?? (kanan ? frontHandHeld : backHandArt)}
    />
  );

  const body = (
    <g transform={bodyTransform}>
      <defs>
        <pattern id={`motif-${id}`} width={10} height={10} patternUnits="userSpaceOnUse">
          <rect width={10} height={10} fill={k.panel} />
          <path d="M5 1 L9 5 L5 9 L1 5 Z" fill="none" stroke={k.panelMotif} strokeWidth={1.4} />
        </pattern>
        <pattern id={`rajut-${id}`} width={14} height={9} patternUnits="userSpaceOnUse">
          <rect width={14} height={9} fill={k.peci} />
          <path d="M0 6 L3.5 2 L7 6 L10.5 2 L14 6" fill="none" stroke={k.peciGelap} strokeWidth={1.6} />
        </pattern>
        <radialGradient id={`kulit-${id}`} cx="0.42" cy="0.36" r="0.72">
          <stop offset="0" stopColor={k.kulitTerang} />
          <stop offset="0.6" stopColor={k.kulit} />
          <stop offset="1" stopColor={k.kulitGelap} />
        </radialGradient>
        <linearGradient id={`baju-${id}`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor={k.bajuTerang} />
          <stop offset="1" stopColor={k.bajuGelap} />
        </linearGradient>
        <linearGradient id={`kilap-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.35" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id={`celana-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={k.celanaTerang} />
          <stop offset="1" stopColor={k.celanaGelap} />
        </linearGradient>
        <clipPath id={`panel-${id}`}>
          <path d="M66 214 Q68 205 92 200 L148 200 Q172 205 174 214 L178 322 Q120 330 62 322 Z" />
        </clipPath>
      </defs>

      {knockFrames === null ? null : <KnockedDoor elapsed={knockFrames} />}
      {r.action === 'wearing-backpack' ? <BackpackBag /> : null}
      {ropeGaze ? (
        <g transform={`rotate(${-ropeLeanDeg} ${LEAN_PIVOT.x} ${LEAN_PIVOT.y})`}>
          <SwingRope />
        </g>
      ) : null}
      {stacking || schedule ? <PlayRug /> : null}
      {swingFrames === null ? null : <SwingRopes />}
      {sulk ? <SulkingGoal /> : null}
      {annoyed ? <PlayRug /> : null}
      {annoyed ? <ScatteredBlocks /> : null}
      {drawing ? <GrassPatch /> : null}
      {brushing ? <BrushingSink /> : null}
      {boatFrames === null ? null : <BedsidePillow />}
      {boatFrames !== null && isBoatPlaced(boatFrames) ? <PlacedPaperBoat x={PLACED_BOAT_POINT.x} y={PLACED_BOAT_POINT.y} /> : null}
      {napkinFrames === null ? null : <ChairBack />}

      {/* kaki & sandal */}
      {wudhu ? <BareLegs k={k} id={id} footLiftPx={wudhu.footLiftPx} /> : null}
      {sitting || wudhu || swingFrames !== null || tidyFrames !== null || digFrames !== null || petFrames !== null || sockFrames !== null || dizzySinking || slipSquatting ? null :[0, 1].map((i) => (
        <g key={i} transform={`translate(0 ${-i * stampPx}) rotate(${(i ? -1 : 1) * (langkah + kneeDeg + dizzyStepDeg) + i * kickLegDeg + legTilt}${103 + i * 34} 316)`}>
          <rect x={90 + i * 34} y={312} width={26} height={60} rx={11} fill={`url(#celana-${id})`} />
          {/* sepatu putih */}
          <path d={`M${80 + i * 40} 388 Q${78 + i * 40} 368 ${100 + i * 40} 366 Q${122 + i * 40} 368 ${122 + i * 40} 388 Z`} fill={k.sandal} />
          <rect x={78 + i * 40} y={384} width={46} height={7} rx={3.5} fill="#D9D9D5" />
          <ellipse cx={95 + i * 40} cy={373} rx={8} ry={3} fill="#FFFFFF" />
          {wipeFrames === null ? null : <PantsStain leg={i} amount={pantsStain(wipeFrames)} />}
        </g>
      ))}

      {napkinFrames === null ? null : <ChairSeat />}
      {puff === null ? null : <StampPuff progress={puff} />}
      {cross ? <AntRow f={f} /> : null}

      {/* lengan di belakang badan saat tangan menyilang */}
      {backArmBehindBody ? tangan(false) : null}
      {sheepish ? tangan(true) : null}

      {/* baju koko */}
      <path
        d="M66 214 Q68 205 92 200 L148 200 Q172 205 174 214 L178 322 Q120 330 62 322 Z"
        fill={`url(#baju-${id})`}
        stroke={k.bajuGaris}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {outfit === 'koko' ? <KokoDetails k={k} id={id} /> : <TShirtDetails k={k} />}
      <ShirtShading light={k.bajuTerang} dark={k.bajuGelap} />

      {r.action === 'wearing-backpack' ? <BackpackStraps /> : null}
      {huggingKnees || underBlanket || yawn || duck || boatFrames !== null || slideFrames !== null ? <SittingLegs k={k} id={id} /> : null}
      {swingFrames === null ? null : <SwingSeat />}
      {swingFrames === null ? null : <SwingLegs k={k} id={id} shinDeg={shinAngle(swingFrames)} />}
      {craving ? <CravingTreat item={r.heldItem ?? 'chocolate-cake'} f={f} /> : null}
      {blocksCollapsing ? <BlockTower elapsed={r.actionFrames ?? 0} /> : null}
      {catchFrames === null ? null : <CakeBox elapsed={catchFrames} />}
      {riceFrames === null ? null : <RiceMeal k={k} elapsed={riceFrames} />}
      {washFrames === null ? null : <WashingSink elapsed={washFrames} f={f} />}

      {/* lengan (saat menggendong Mochi digambar sesudah Mochi) */}
      {backArmBehindBody || backArmInFront ? null : tangan(false)}

      {/* kepala */}
      <g transform={`translate(0 ${turun}) rotate(${miring} 120 196) translate(120 196) scale(1.14) translate(-120 -196)`}>
        {/* leher */}
        <rect x={108} y={178} width={24} height={22} rx={8} fill={k.kulitBayang} />
        {/* rambut belakang */}
        <path d="M60 120 Q58 80 120 70 Q182 80 180 120 Z" fill={k.rambut} />
        {/* telinga */}
        <ellipse cx={50} cy={140} rx={17} ry={21} fill={k.telinga} />
        <ellipse cx={190} cy={140} rx={17} ry={21} fill={k.telinga} />
        <ellipse cx={52} cy={140} rx={9} ry={12} fill={k.telingaDalam} opacity={0.6} />
        <ellipse cx={188} cy={140} rx={9} ry={12} fill={k.telingaDalam} opacity={0.6} />
        {/* wajah bulat dengan pipi tembam */}
        <path
          d="M120 62 C170 62 194 98 193 138 C192 178 162 198 120 198 C78 198 48 178 47 138 C46 98 70 62 120 62 Z"
          fill={`url(#kulit-${id})`}
        />
        <HeadShading shadow={k.kulitGelap} underCap={headwear === 'knit-cap'} />
        {/* kilau dahi & pipi */}
        <ellipse cx={100} cy={112} rx={24} ry={10} fill="#FFFFFF" opacity={0.18} transform="rotate(-12 100 112)" />
        {/* cambang */}
        <path d="M52 104 Q58 96 70 100 Q64 112 58 126 Q50 116 52 104 Z" fill={k.rambut} />
        <path d="M188 104 Q182 96 170 100 Q176 112 182 126 Q190 116 188 104 Z" fill={k.rambut} />
        {/* poni menyamping, mengintip di bawah peci */}
        <g transform={`rotate(${rambutAyun} 120 92) translate(0 -3)`}>
          <path
            d="M56 96 Q60 86 120 84 Q180 86 184 96 Q178 108 166 104 Q156 112 142 104 Q128 114 112 104 Q98 112 86 103 Q72 110 60 106 Z"
            fill={k.rambut}
          />
          <path d="M92 95 Q112 90 136 94" stroke="#6A564C" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.7} />
        </g>
        {headwear === 'knit-cap' ? <><KnitCap k={k} id={id} /><CapShading dark={k.peciGelap} /></> : <ShortHair k={k} />}
        {petFrames !== null && headwear === 'knit-cap' ? <DampCap f={f} damp={k.peciGelap} /> : null}
        <g transform="translate(120 132)">
          <Face
            frame={f}
            listening={r.listening}
            expression={faceExpression}
            gaya="anak"
            kulit={k.kulit}
            tutup={eyesShut}
            mulut={faceMouth}
            bicara={bicara}
            lihatX={ropeGaze?.gazeX ?? sky?.gazeX ?? shoo?.gazeX ?? sulk?.gazeX ?? annoyed?.gazeX ?? cross?.gazeX ?? gazeX}
            lihatY={yawn?.gazeY ?? sky?.gazeY ?? shoo?.gazeY ?? sulk?.gazeY ?? annoyed?.gazeY ?? cross?.gazeY ?? (kickFrames === null ? gazeDown : kickGazeY(kickFrames))}
            starEyes={craving}
            lickLips={craving && !bicara ? lipLick(f) : 0}
            alisNaik={alisNaik}
            pout={cross !== null || annoyed !== null}
          />
        </g>
        {brushFrames === null ? null : <MouthFoam elapsed={brushFrames} />}
        {rolling ? <BackOfHead k={k} id={id} headwear={headwear} opacity={backView(rollDeg)} /> : null}
        {dizzyFrames === null ? null : <DizzyStars elapsed={dizzyFrames} />}
      </g>

      {scratching ? <PuzzledQuestionMark f={f} /> : null}
      {stacking ? <BlockPlay k={k} elapsed={r.actionFrames ?? TOWER_BUILT} /> : null}
      {drawing ? <CrayonDrawing k={k} elapsed={r.actionFrames ?? f} /> : null}
      {schedule ? <ScheduleDrawing k={k} elapsed={r.actionFrames ?? f} /> : null}
      {r.carriedCat ? <CarriedMochi f={f} licking={licked} /> : null}
      {wudhu ? <WudhuTap f={f} /> : null}
      {kickFrames === null ? null : <KickedBall elapsed={kickFrames} />}
      {shakingBlanket ? <ShakenBlanket elapsed={r.actionFrames ?? f} rig={CHILD_BLANKET_RIG} /> : null}
      {shakingPillow ? <ShakenPillow elapsed={r.actionFrames ?? f} /> : null}
      {dipperFrames === null ? null : <WaterDipper elapsed={dipperFrames} f={f} />}
      {tvFrames === null ? null : <HuggedPillow squash={pillowSquash(tvFrames)} />}
      {peekFrames === null ? null : <PeekedCakeBox elapsed={peekFrames} />}
      {hideFrames === null ? null : <BedWithPillow elapsed={hideFrames} />}
      {tidyFrames === null ? null : <TidyingLegs k={k} elapsed={tidyFrames} />}
      {tidyFrames === null ? null : <FloorToys elapsed={tidyFrames} />}
      {tidyFrames === null ? null : <ToyBoxBack elapsed={tidyFrames} />}
      {digFrames === null ? null : <TidyingLegs k={k} elapsed={squatFrames(digFrames)} />}
      {digFrames === null ? null : <SoilPot f={f} elapsed={digFrames} />}
      {petFrames === null ? null : <TidyingLegs k={k} elapsed={squatFrames(petFrames)} />}
      {sockFrames === null ? null : <TidyingLegs k={k} elapsed={squatFrames(sockFrames)} />}
      {sockFrames === null ? null : <SockedCat f={f} elapsed={sockFrames} />}
      {dizzySinking && dizzyFrames !== null ? <DizzyLegs k={k} elapsed={dizzyFrames} /> : null}
      {slipFrames !== null && slipSquatting ? <TidyingLegs k={k} elapsed={squatTimelineFrames(slipFrames)} /> : null}
      {holdFrames !== null && r.armHoldFrames !== undefined ? <HeldFriendArm elapsed={holdFrames} leanDeg={holdLeanDeg} clipId={`panel-${id}`} /> : null}
      {backArmInFront ? tangan(false) : null}
      {sheepish ? null : tangan(true)}
      {napkinFrames === null ? null : <DiningTable />}
      {hideFrames === null ? null : <HeldToothbrush elapsed={hideFrames} palm={frontPalmTarget(hideFrames)} />}
      {windowFrames === null ? null : <WetWindowPane f={f} elapsed={windowFrames} arms={pose} shoulderDropPx={shoulderDrop} skin={k.kulit} outline={k.garis} />}
      {tidyFrames === null ? null : <ToyBoxFront elapsed={tidyFrames} />}
      {catchFrames === null ? null : <CaughtCake elapsed={catchFrames} />}
      {catchFrames === null ? null : <ReliefPuff elapsed={catchFrames} />}
      {pointingBee || catFrames !== null ? <BeePointingFinger pose={pose.kanan} skin={k.kulit} outline={k.garis} /> : null}

      {/* mushaf terbuka di depan dada, dipegang kedua tangan */}
      {r.action === 'reading-quran' ? (
        <g transform={`translate(120 ${262 + Math.sin(f / 30) * 1.5}) scale(1.15)`}>
          <Quran buka />
        </g>
      ) : null}
      {underBlanket ? (
        <Blanket f={f} drape={blanketDrape(r.actionFrames ?? DRAPED)} isScared={isSadLike(expression) || expression === 'surprised'} isTalking={bicara} skin={k.kulit} outline={k.garis} />
      ) : null}
      {/* bola yang dipantulkan */}
      {r.action === 'playing' && (r.heldItem ?? 'ball') === 'ball' ? (
        <g transform={`translate(212 ${362 - ballBounce(f) * 56})`}>
          <ItemArt id="ball" skala={1.5} />
        </g>
      ) : null}
    </g>
  );
  if (pointingBee) {
    return (
      <g>
        {body}
        <BeeFlower f={f} elapsed={beeElapsed} />
      </g>
    );
  }
  if (overFence) {
    return (
      <g>
        <NeighborFence />
        {body}
      </g>
    );
  }
  if (dizzyFrames !== null) {
    return (
      <g>
        <ClosedDoor />
        {body}
      </g>
    );
  }
  if (catFrames !== null) {
    return (
      <g>
        {body}
        <CatAtDipper f={f} elapsed={catFrames} />
      </g>
    );
  }
  if (petFrames !== null) {
    return (
      <g>
        <PettedCat f={f} elapsed={petFrames} />
        {body}
      </g>
    );
  }
  if (slipFrames !== null) {
    return (
      <g>
        <FrontDoor />
        <g opacity={runHome(slipFrames).opacity}>{body}</g>
        <SlippedPaper elapsed={slipFrames} />
      </g>
    );
  }
  if (wipeFrames !== null) return <g opacity={runOff(wipeFrames).opacity}>{body}</g>;
  if (tvFrames !== null) {
    return (
      <g>
        <SofaSeat />
        {body}
        <SofaLegs k={k} id={id} />
        <Television f={f} />
      </g>
    );
  }
  if (climbFrames !== null) {
    return (
      <g>
        <BedEdge />
        <TrailingBlanket elapsed={climbFrames} />
        {body}
      </g>
    );
  }
  if (ladderFrames !== null) {
    return (
      <g>
        <SlideLadder />
        {body}
      </g>
    );
  }
  if (bedJumpFrames !== null) {
    return (
      <g>
        <JumpingBed elapsed={bedJumpFrames} />
        {body}
        <CountedNumber elapsed={bedJumpFrames} />
      </g>
    );
  }
  if (slideFrames !== null) {
    return (
      <g>
        <SandPatch />
        <PlaygroundSlide />
        {body}
        <SandPuff elapsed={slideFrames} />
      </g>
    );
  }
  if (tugFrames !== null) {
    return (
      <g>
        <MotherBesideChild rig={r} />
        {holdsHem(tugFrames) ? <PulledHem elapsed={tugFrames} /> : null}
        {body}
      </g>
    );
  }
  if (lyingOnSide) return <LyingOnRightSide f={f} elapsed={rolledFrames}>{body}</LyingOnRightSide>;
  if (swingFrames !== null) return <g transform={swingTransform(swingFrames)}>{body}</g>;
  if (!lyingInBed) return body;
  return (
    <g>
      <SleepingInBed f={f}>{rolling ? <g transform={rollTransform(rollDeg)}>{body}</g> : body}</SleepingInBed>
      {fallingAsleep ? <SleepyZs f={f} elapsed={asleepFrames} /> : null}
    </g>
  );
};

/** Benda di tangan kanan layar sesuai aksi (bola yang dipantulkan digambar terpisah). */
export function heldItemArt(r: RigProps): React.ReactNode {
  if (r.action === 'holding' || r.action === 'eating') return <ItemArt id={r.heldItem ?? 'apple'} skala={1.35} />;
  if (r.action === 'playing' && r.heldItem && r.heldItem !== 'ball') return <ItemArt id={r.heldItem} skala={1.35} />;
  if (r.action === 'stacking-blocks') return heldBlock(r.actionFrames ?? TOWER_BUILT);
  if (r.action === 'drawing-with-crayon') return <Crayon />;
  if (r.action === 'putting-toys-in-box') return heldToyArt(r.actionFrames ?? TOYS_PUT_AWAY);
  if (r.action === 'digging-pot-with-spoon') return <Spoon />;
  if (r.action === 'eating-rice-right-hand') return <RiceSpoon elapsed={r.actionFrames ?? r.f} />;
  if (r.action === 'writing-schedule') return <Crayon color={crayonColor(r.actionFrames ?? r.f)} />;
  if (r.action === 'brushing-teeth') return <Toothbrush elapsed={r.actionFrames ?? r.f} />;
  if (r.action === 'wiping-hands-with-napkin') return <NapkinHand elapsed={r.actionFrames ?? r.f} />;
  if (r.action === 'holding-paper-boat') return isBoatPlaced(r.actionFrames ?? r.f) ? null : <PaperBoat />;
  return washingHandArt(r);
}

/** Soap lather or clean sparkles on each hand while washing the hands (nothing for other actions). */
function washingHandArt(r: RigProps): React.ReactNode {
  return r.action === 'washing-hands' ? <WashingHand elapsed={r.actionFrames ?? r.f} /> : null;
}

const SHIRT_OUTLINE = 'M66 214 Q68 205 92 200 L148 200 Q172 205 174 214 L178 322 Q120 330 62 322 Z';

/**
 * The shirt painted as cloth: shade under the chin and along the sides where the arms hang, a soft crease across
 * the tummy and light on the chest.
 */
const ShirtShading: React.FC<{ light: string; dark: string }> = ({ light, dark }) => (
  <PaintedLayer clip={<path d={SHIRT_OUTLINE} />}>
    <ellipse cx={120} cy={206} rx={50} ry={12} fill={dark} opacity={0.5} />
    <Fold d="M70 216 Q66 270 68 322" color={dark} width={14} opacity={0.4} />
    <Fold d="M170 216 Q174 270 172 322" color={dark} width={14} opacity={0.45} />
    <Fold d="M86 236 Q100 226 112 236" color={light} width={10} opacity={0.6} />
    <Fold d="M80 298 Q104 306 118 300" color={dark} width={5} opacity={0.35} />
    <Fold d="M126 304 Q146 300 162 308" color={dark} width={5} opacity={0.3} />
    <Fold d="M64 320 Q120 330 176 320" color={dark} width={10} opacity={0.35} />
  </PaintedLayer>
);

const FACE_OUTLINE = 'M120 62 C170 62 194 98 193 138 C192 178 162 198 120 198 C78 198 48 178 47 138 C46 98 70 62 120 62 Z';

/** Round cheeks: shade under the jaw and along the far cheek, and the cap's shadow on the forehead. */
const HeadShading: React.FC<{ shadow: string; underCap: boolean }> = ({ shadow, underCap }) => (
  <PaintedLayer clip={<path d={FACE_OUTLINE} />} softness={5}>
    <Fold d="M64 172 Q120 206 176 172" color={shadow} width={16} opacity={0.4} />
    <Fold d="M186 112 Q194 140 184 170" color={shadow} width={12} opacity={0.3} />
    {underCap ? <Fold d="M54 100 Q120 90 186 100" color={shadow} width={14} opacity={0.45} /> : null}
  </PaintedLayer>
);

const CAP_OUTLINE = 'M58 96 Q56 52 92 40 Q120 32 148 40 Q184 52 182 96 Q120 84 58 96 Z';

/** The knitted cap as a rounded dome: darker towards the sides and the brim. */
const CapShading: React.FC<{ dark: string }> = ({ dark }) => (
  <PaintedLayer clip={<path d={CAP_OUTLINE} />}>
    <Fold d="M62 92 Q60 60 84 46" color={dark} width={12} opacity={0.35} />
    <Fold d="M178 92 Q180 60 156 46" color={dark} width={14} opacity={0.45} />
    <Fold d="M60 92 Q120 80 180 92" color={dark} width={10} opacity={0.4} />
  </PaintedLayer>
);
