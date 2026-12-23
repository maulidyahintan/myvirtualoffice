import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Action, HeldItem, Expression, Character as KarakterId } from '@kantor/shared/types';
import { eatingPhase, eyelid, talkingMouth, type Mouth, type RigProps } from './motion';
import { Mother } from './Mother';
import { Mamas } from './Mamas';
import { Mochi } from './Mochi';
import { Friend } from './Friend';
import { Adult } from './Adult';
import { cravingHop } from './craving';
import { tiptoeLift } from './pointingAtSky';
import { waveTiptoeLift } from './wavingGoodbye';
import { handshakeLean } from './shakingHands';
import { runHome } from './slippingPaper';
import { shoutMouth, startleJump } from './reactions';
import { sobBounce } from './emotion';
import { Sofa } from './Sofa';
import { SideSwingPicture } from './SideSwing';
import { MochiUnderDesk, MotherBesideDesk, StudyDesk } from './DuckingDesk';
import { ContactShadow, PaintedShading } from './PaintedShading';

/** Cara karakter muncul di adegan. */
export type Entrance = 'kiri' | 'kanan' | 'muncul' | 'ada';

interface Props {
  id: KarakterId;
  expression: Expression;
  bicara: boolean;
  /** tinggi karakter dalam px */
  tinggi: number;
  /** supaya kedip/goyang tiap karakter tidak serempak */
  offset?: number;
  lambai?: boolean;
  /** arah pandang -1 (kiri layar) .. 1 (kanan layar), misal ke arah yang sedang bicara */
  lihatX?: number;
  /** kiri/kanan = berjalan masuk dari sisi layar, muncul = pegas, ada = langsung tampil */
  masuk?: Entrance;
  /** tanpa animasi masuk (untuk thumbnail / gambar diam) */
  diam?: boolean;
  action?: Action;
  heldItem?: HeldItem;
  /** fase langkah dari luar (tokoh yang terus berjalan, misal Mochi berputar di kaki Mamas) */
  langkah?: number;
  /** a child carrying Mochi (drawn in the child's arms) */
  carriedCat?: 'calm' | 'licking';
  /** opening the front door: arm stretched to the handle (0..1) */
  reach?: number;
  /** scene frame at which the current action started (actions that change during the scene) */
  actionStart?: number;
  /** someone else is talking: a happy child listens keenly instead of hopping */
  listening?: boolean;
  /** shaking hands: the side the other child stands on (-1 screen left, 1 screen right) */
  handshakeSide?: -1 | 1;
  /** Ali holding Mamas's arm: scene frame at which Ali took hold (given to both children of the pair) */
  armHoldStart?: number;
}

const SEED: Record<KarakterId, number> = { mamas: 1, mother: 2, mochi: 3, friend: 4, man: 5, woman: 6, teacher: 7 };
export const DURASI_JALAN = 34;

export const CharacterFigure: React.FC<Props> = ({
  id,
  expression,
  bicara,
  tinggi,
  offset = 0,
  lambai = false,
  lihatX = 0,
  masuk = 'muncul',
  diam,
  action,
  heldItem,
  langkah,
  carriedCat,
  reach,
  actionStart = 0,
  listening = false,
  handshakeSide = 1,
  armHoldStart,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame + offset;
  const seed = SEED[id] ?? 0;
  // pushing or tugging the swing, Mamas, Ali and the swing are one side-view picture
  const swingPicture = id === 'mamas' && (action === 'tugging-swing-rope' || action === 'pushing-swing') ? action : undefined;
  // ducking under the desk, the desk and Mother kneeling beside it are drawn with Mamas
  const underDesk = id === 'mamas' && action === 'ducking-under-desk';
  const cara: Entrance = diam ? 'ada' : masuk;

  // --- masuk: berjalan dari sisi layar atau pop dengan pegas
  let geserMasuk = 0;
  let jalan: number | null = null;
  let lihat = lihatX;
  let skalaMuncul = 1;
  let mulaiReaksi = 4;
  if (cara === 'kiri' || cara === 'kanan') {
    const arah = cara === 'kiri' ? -1 : 1;
    const t = interpolate(frame, [0, DURASI_JALAN], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
    geserMasuk = arah * 900 * (1 - t);
    if (frame < DURASI_JALAN) {
      jalan = frame * 0.6;
      lihat = -arah;
    }
    mulaiReaksi = DURASI_JALAN;
  } else if (cara === 'muncul') {
    skalaMuncul = spring({ frame: frame - (offset % 9), fps, config: { damping: 11, stiffness: 140 } });
  }
  if (jalan === null && langkah !== undefined) jalan = langkah;

  // --- napas, pindah tumpuan, tekanan saat bicara
  const napas = Math.sin(f / 24);
  const goyang = Math.sin(f / 70) * 3;
  const tekanBicara = bicara ? Math.max(0, Math.sin(f / 7)) * 0.015 : 0;

  // --- lompat & squash-stretch (biar terasa kenyal)
  let naik = 0;
  let regang = 0; // >0 memanjang, <0 memipih
  if (jalan !== null) {
    naik = Math.abs(Math.sin(jalan)) * 9;
  } else {
    const sejakTiba = frame - mulaiReaksi;
    // mendarat setelah berjalan: memipih sebentar
    if ((cara === 'kiri' || cara === 'kanan') && sejakTiba >= 0 && sejakTiba < 10) {
      regang -= Math.sin((sejakTiba / 10) * Math.PI) * 0.06;
    }
    if (expression === 'surprised' && sejakTiba >= 0 && sejakTiba < 18) {
      const t = sejakTiba / 18;
      naik += Math.sin(t * Math.PI) * 30;
      regang += Math.sin(t * Math.PI) * 0.08;
    }
    // can't wait to eat: quick little hops
    if (action === 'craving') naik += cravingHop(f);
    // pointing at the sky: up on tiptoe, bobbing softly with joy
    if (action === 'pointing-at-sky') naik += tiptoeLift(frame - actionStart, f);
    // waving goodbye: up on tiptoe, bobbing cheerfully with the wave
    if (action === 'waving-goodbye') naik += waveTiptoeLift(frame - actionStart);
    // crying: the shoulders jerk with every sob
    naik += sobBounce(expression, f);
    // fright: a jump the moment it happens, then trembling
    if (action === 'startled') {
      // a quick jump, then still: no shivering
      naik += startleJump(frame - actionStart);
    }
    if ((id === 'mamas' || id === 'friend') && expression === 'happy' && !bicara && !action && !listening) {
      const p = (f % 50) / 50;
      if (p < 0.4) {
        const t = p / 0.4;
        naik += Math.sin(t * Math.PI) * 22;
        regang += Math.sin(t * Math.PI) * 0.05;
      } else if (p < 0.55) {
        regang -= Math.sin(((p - 0.4) / 0.15) * Math.PI) * 0.08;
      }
    }
  }
  // shaking hands: the whole body leans a little towards the friend, pivoting on the feet
  const lean = action === 'shaking-hands' ? handshakeLean(frame - actionStart, handshakeSide) : 0;
  // running home after slipping the paper under the door: the shadow goes along and fades with the child
  const runAway = action === 'slipping-paper-under-door' ? runHome(frame - actionStart) : null;
  const sy = (1 + napas * 0.01 + tekanBicara + regang) * skalaMuncul;
  const sx = (1 - napas * 0.006 + tekanBicara * 0.5 - regang * 0.6) * skalaMuncul;

  const rig: RigProps = {
    expression: action === 'startled' ? 'surprised' : expression,
    bicara,
    lambai,
    f,
    tutup: eyelid(f, seed),
    mulut: mouthFor(id, f, seed, bicara, action),
    lihatX: lihat,
    seed,
    jalan,
    action,
    heldItem,
    carriedCat,
    reach,
    actionFrames: frame - actionStart,
    listening,
    handshakeSide,
    armHoldFrames: armHoldStart === undefined ? undefined : frame - armHoldStart,
  };

  return (
    <svg
      viewBox="0 0 240 400"
      style={{
        height: tinggi,
        width: (tinggi * 240) / 400,
        overflow: 'visible',
        opacity: cara === 'muncul' ? Math.min(1, skalaMuncul * 1.5) : 1,
        transform: `translateX(${geserMasuk}px)`,
      }}
    >
      {swingPicture ? (
        <PaintedShading>
          <SideSwingPicture action={swingPicture} elapsed={frame - actionStart} id={`ayunan-${id}`} />
        </PaintedShading>
      ) : (
        <g transform={`translate(${runAway?.offsetPx ?? 0} 0)`} opacity={runAway?.opacity ?? 1}>
          <ContactShadow rx={(78 + napas * 2) * (1 - naik / 120)} lifted={Math.min(1, naik / 120)} />
        </g>
      )}
      {underDesk && (
        <PaintedShading>
          <StudyDesk />
        </PaintedShading>
      )}
      <g transform={`translate(${goyang} ${-naik}) rotate(${lean} 120 392) translate(120 392) scale(${sx} ${sy}) translate(-120 -392)`}>
        <PaintedShading>
          {id === 'mamas' && !swingPicture && <Mamas {...rig} />}
          {id === 'mother' && <Mother {...rig} />}
          {id === 'mochi' && <Mochi {...rig} />}
          {id === 'friend' && <Friend {...rig} />}
          {(id === 'man' || id === 'woman' || id === 'teacher') && <Adult {...rig} who={id} />}
        </PaintedShading>
      </g>
      {/* outside the body's sway, so the sofa stays still in front of the hiding cat */}
      {action === 'hiding-behind-sofa' && (
        <PaintedShading>
          <Sofa />
        </PaintedShading>
      )}
      {underDesk && (
        <PaintedShading>
          <MochiUnderDesk rig={rig} />
          <MotherBesideDesk rig={rig} />
        </PaintedShading>
      )}
    </svg>
  );
};

/** Mouth for the frame: shouting wide open, talking, eating, else closed. */
function mouthFor(id: KarakterId, f: number, seed: number, bicara: boolean, action?: Action): Mouth {
  if (action === 'shouting') return shoutMouth(f);
  if (bicara && id !== 'mochi') return talkingMouth(f, seed);
  if (action === 'eating') return mulutMakan(f);
  return { buka: 0, bulat: 0 };
}

/** Mouth saat makan: terbuka menyambut makanan, lalu mengunyah. */
function mulutMakan(f: number): Mouth {
  const p = (f % 72) / 72;
  if (eatingPhase(f) > 0.6) return { buka: 0.55, bulat: 1 };
  if (p >= 0.6) return { buka: Math.max(0, Math.sin(f / 2.5)) * 0.3, bulat: 0 };
  return { buka: 0, bulat: 0 };
}

/** Tinggi relatif tiap karakter supaya proporsinya masuk akal. */
// the extra grown-ups stand about Mother's height: the man a little taller, the women a little shorter
export const CHARACTER_SCALE: Record<KarakterId, number> = { mamas: 0.82, mother: 1.22, mochi: 0.5, friend: 0.86, man: 1.28, woman: 1.18, teacher: 1.2 };
