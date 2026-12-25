import React, { useId } from 'react';
import { isSadLike } from './emotion';
import { mixPose, eatingPhase, noise, noiseS, type ArmPose, type RigProps } from './motion';
import { Quran } from '../props/ItemArt';
import { heldItemArt } from './Mamas';
import { Arm } from './Arm';
import { Flashlight } from './Flashlight';
import { beamDirection, flashlightArms } from './flashlightMotion';
import { Towel } from './Towel';
import { towelArms } from './towelMotion';
import { SHOULDERS_LEAN_DEG, holdingShouldersArms } from './holdingShoulders';
import { CHECK_LEAN_DEG, checkingHandsArms } from './checkingHands';
import { FOREHEAD_LEAN_DEG, checkingForeheadArms } from './foreheadCheck';
import { ShakenBlanket } from './ShakenBlanket';
import { MOTHER_BLANKET_RIG, shakingBlanketArms } from './shakingBlanket';
import { MOTHER_COVER_RIG, coverMouthArms, nodDropPx, yawnEyelid } from './coveringMouth';
import { ANTS_HEAD_TILT_DEG, GAZE_AHEAD, GAZE_DOWN, antsGaze, crouchDropPx, plateArms } from './plateLifting';
import { AntRow, BiscuitPlate, CrouchingAbaya, PicnicMat } from './BiscuitPlate';
import { FULLY_DUCKED, motherDuckArms, motherDuckPx } from './duckingUnderDesk';
import { BedsideChild } from './BedsideChild';
import { STROKE_LEAN_DEG, STROKE_PICTURE_SHIFT_X, strokeArms } from './strokingChildHead';
import { MEDICINE_LEAN_DEG, SEATED_DROP_RIG, medicineArms } from './givingMedicine';
import { BedSeat, MedicineSpoon, SeatedAbaya, SyrupBottle } from './MedicineSpoon';
import { lookingDown, toothbrushArms } from './washingToothbrush';
import { RinsedToothbrush, ToothbrushSink } from './ToothbrushSink';
import { Face } from './Face';
import { shade, useLook } from './looks';
import { Fold, PaintedLayer } from './PaintedLayer';

// Mother: kerudung pink panjang menutup dada, abaya navy sampai mata kaki.
const W_ASLI = {
  kulit: '#F7CFB4',
  kulitTerang: '#FFE5D4',
  kulitGelap: '#EAAA8C',
  kerudung: '#F3A9C2',
  kerudungBayang: '#DE88A6',
  kerudungTerang: '#F9C9D9',
  kerudungKilap: '#FBCADB',
  kerudungGelap: '#E58CAC',
  kerudungAtas: '#F6B3CA',
  ciput: '#E07FA0',
  abaya: '#24305E',
  abayaBayang: '#1A2348',
  abayaAksen: '#3E4F8C',
  abayaTerang: '#34437E',
  abayaGelap: '#18204A',
  sepatu: '#3A2E2E',
  garis: '#4A3A40',
};

/** Original palette; only the parts whose base color was changed in Settings are recomputed. */
export function paletIbu({ base, changed }: ReturnType<typeof useLook>) {
  const w = { ...W_ASLI };
  if (changed('skin')) Object.assign(w, { kulit: base.skin, kulitTerang: shade(base.skin, 0.45), kulitGelap: shade(base.skin, -0.2) });
  if (changed('hijab')) {
    const c = base.hijab;
    Object.assign(w, {
      kerudung: c,
      kerudungBayang: shade(c, -0.15),
      kerudungTerang: shade(c, 0.4),
      kerudungKilap: shade(c, 0.35),
      kerudungGelap: shade(c, -0.2),
      kerudungAtas: shade(c, 0.15),
      ciput: shade(c, -0.22),
    });
  }
  if (changed('dress')) {
    const c = base.dress;
    Object.assign(w, { abaya: c, abayaBayang: shade(c, -0.25), abayaAksen: shade(c, 0.2), abayaTerang: shade(c, 0.12), abayaGelap: shade(c, -0.35) });
  }
  return w;
}

/** Left arm stretched down-sideways to a door handle at her waist height. */
const MOTHER_DOOR_REACH: ArmPose = { bahu: 60, siku: -6 };

function poseIbu(r: RigProps): { kiri: ArmPose; kanan: ArmPose } {
  const { f, expression, bicara, lambai } = r;
  // posisi dasar: kedua tangan bertaut lembut di depan
  const taut = Math.sin(f / 30) * 2;
  const bertaut: ArmPose = { bahu: -12 + taut, siku: -42 };
  if (r.jalan !== null) {
    const s = Math.sin(r.jalan) * 12;
    return { kiri: { bahu: 4 + s, siku: 10 }, kanan: { bahu: 4 - s, siku: 10 } };
  }
  if (lambai) {
    return { kiri: { bahu: 140, siku: 20 + Math.sin(f / 5) * 20 }, kanan: { bahu: -12 - taut, siku: -42 } };
  }
  const pegang: ArmPose = { bahu: 8 + taut, siku: -88 };
  const kiriAksi: ArmPose = bicara ? { bahu: 6 + noise(f / 24, r.seed + 5) * 22, siku: 30 + noise(f / 24, r.seed + 5) * 60 } : bertaut;
  switch (r.action) {
    case 'hugging': {
      // the right arm lies over the child (HugArm); the left one hangs relaxed at her side
      const relaxed: ArmPose = { bahu: 6 + Math.sin(f / 40), siku: 8 };
      return { kiri: relaxed, kanan: relaxed };
    }
    case 'reading-quran':
      return { kiri: { bahu: -16, siku: -70 }, kanan: { bahu: -16, siku: -70 } };
    case 'praying': {
      const s = Math.sin(f / 40) * 2;
      return { kiri: { bahu: 20 + s, siku: -140 }, kanan: { bahu: 20 + s, siku: -140 } };
    }
    case 'eating':
      return { kiri: kiriAksi, kanan: mixPose(pegang, { bahu: -30, siku: -132 }, eatingPhase(f)) };
    case 'holding':
    case 'playing':
      return { kiri: kiriAksi, kanan: pegang };
    case 'turning-on-flashlight':
      return flashlightArms(r.actionFrames ?? 0, beamDirection(r.lihatX), bertaut);
    case 'drying-face-with-towel':
      return towelArms(r.actionFrames ?? 0);
    case 'holding-shoulders':
      return holdingShouldersArms(r.actionFrames ?? 0);
    case 'checking-child-hands':
      return checkingHandsArms(r.actionFrames ?? 0);
    case 'checking-forehead':
      return checkingForeheadArms(r.actionFrames ?? 0);
    case 'shaking-blanket':
      return shakingBlanketArms(r.actionFrames ?? f, MOTHER_BLANKET_RIG);
    case 'covering-mouth-with-hand':
      return coverMouthArms(r.actionFrames ?? f, MOTHER_COVER_RIG);
    case 'lifting-plate-carefully':
      return plateArms(r.actionFrames ?? f);
    case 'ducking-under-desk':
      return motherDuckArms(r.actionFrames ?? FULLY_DUCKED);
    case 'stroking-child-head':
      return strokeArms(r.actionFrames ?? f);
    case 'giving-medicine-spoon':
      return medicineArms(r.actionFrames ?? f);
    case 'washing-toothbrush':
      return toothbrushArms(r.actionFrames ?? f);
  }
  if (expression === 'surprised') {
    // kedua tangan terangkat ke dada
    return { kiri: { bahu: -8, siku: -78 }, kanan: { bahu: -8, siku: -78 } };
  }
  if (expression === 'thinking') {
    // satu tangan menopang siku tangan lain, kepala dimiringkan
    return { kiri: { bahu: -14, siku: -64 }, kanan: { bahu: -6, siku: -96 + Math.sin(f / 22) * 4 } };
  }
  if (bicara) {
    // menjelaskan dengan telapak terbuka, tangan lain tetap tenang
    const g = noise(f / 24, r.seed + 5);
    return { kiri: bertaut, kanan: { bahu: 6 + g * 22, siku: 30 + g * 60 } };
  }
  if (expression === 'happy') return { kiri: { bahu: 10 + taut, siku: 50 }, kanan: { bahu: 10 - taut, siku: 50 } };
  return { kiri: bertaut, kanan: { bahu: -12 - taut, siku: -42 } };
}

export const Mother: React.FC<RigProps> = (r) => {
  const id = useId().replace(/:/g, '');
  const w = paletIbu(useLook('mother'));
  const { f, expression, bicara } = r;
  const pose = poseIbu(r);
  // opening the front door: the left arm stretches down-sideways to the handle
  if (r.action === 'opening-door') pose.kiri = mixPose(pose.kiri, MOTHER_DOOR_REACH, r.reach ?? 0);
  const kibar = Math.sin(f / 28) * 3 + (r.jalan !== null ? Math.sin(r.jalan * 2) * 3 : 0);
  const kibarBawah = Math.sin(f / 34 + 1) * 4 + (r.jalan !== null ? Math.sin(r.jalan) * 8 : 0);

  let miring = noiseS(f / 55, r.seed) * 2.5 + 2;
  let turun = 0;
  if (bicara) {
    miring += noiseS(f / 14, r.seed + 4) * 3;
    turun = r.mulut.buka * 1.5;
  }
  if (isSadLike(expression)) {
    miring += 4;
    turun += 3;
  }
  if (expression === 'thinking') miring += 5;
  if (r.action === 'reading-quran') turun += 4;
  // hugging the child at her side: the right arm is drawn over the child (HugArm), the head leans towards it
  const hugging = r.action === 'hugging';
  if (hugging) miring += 7;
  // drying the child's face she kneels too, leaning her head towards the child
  // covering her mouth she sits (the abaya spread as when kneeling), then nods softly towards Mamas
  const coveringMouth = r.action === 'covering-mouth-with-hand';
  // ducking beside the desk Mamas hides under, she kneels with her head sunk under her hands
  const ducking = r.action === 'ducking-under-desk';
  if (ducking) turun += motherDuckPx(r.actionFrames ?? FULLY_DUCKED);
  const checkingHands = r.action === 'checking-child-hands';
  const checkingForehead = r.action === 'checking-forehead';
  // stroking the sleeping child's head she sits on the bed's edge (drawn like kneeling), leaning towards him
  const strokingHead = r.action === 'stroking-child-head';
  if (strokingHead) miring += STROKE_LEAN_DEG;
  const kneeling =
    hugging ||
    coveringMouth ||
    ducking ||
    checkingHands ||
    checkingForehead ||
    strokingHead ||
    r.action === 'drying-face-with-towel' ||
    r.action === 'holding-shoulders';
  const coverFrames = r.actionFrames ?? f;
  if (coveringMouth) turun += nodDropPx(coverFrames, MOTHER_COVER_RIG);
  if (r.action === 'drying-face-with-towel') miring += MOTHER_TOWEL_LEAN_DEG;
  // holding the child's shoulders she kneels too, her head leaning a little towards the child
  if (r.action === 'holding-shoulders') miring += SHOULDERS_LEAN_DEG;
  // checking the child's hands she kneels too, her head leaning towards the hands she looks at
  if (checkingHands) miring += CHECK_LEAN_DEG;
  // feeling the child's forehead she kneels too, her head leaning towards the child
  if (checkingForehead) miring += FOREHEAD_LEAN_DEG;
  // lifting the plate she crouches and stands up again, then looks down at the ants with her head tilted
  const liftingPlate = r.action === 'lifting-plate-carefully';
  const plateFrames = r.actionFrames ?? f;
  const plateDrop = liftingPlate ? crouchDropPx(plateFrames) : 0;
  if (liftingPlate) miring += antsGaze(plateFrames) * ANTS_HEAD_TILT_DEG;
  // giving medicine she sits on the edge of the bed, her head leaning a little towards the child
  const givingMedicine = r.action === 'giving-medicine-spoon';
  if (givingMedicine) miring += MEDICINE_LEAN_DEG;
  const bodyDrop = givingMedicine ? SEATED_DROP_RIG : kneelOrCrouchDrop(kneeling, plateDrop);
  const tanganDepan = r.action !== undefined && r.action !== 'sleeping';
  const alisNaik = bicara ? Math.max(0, noiseS(f / 11, r.seed + 7)) : 0;

  const tangan = (kanan: boolean) => (
    <Arm
      x={kanan ? 166 : 74}
      y={196}
      cermin={kanan}
      pose={kanan ? pose.kanan : pose.kiri}
      atas={66}
      bawah={58}
      tebal={26}
      warnaAtas={w.abaya}
      warnaBawah={w.abaya}
      warnaTangan={w.kulit}
      garis={w.abayaBayang}
      manset={w.abayaAksen}
      pegang={heldInHand(r, kanan)}
    />
  );

  const abayaOutline = `M80 186 Q64 290 ${44 + kibarBawah} 386 Q120 400 ${196 + kibarBawah} 386 Q176 290 160 186 Z`;
  const hijabOutline = `M120 30 C62 30 52 84 56 124 C58 156 ${46 + kibar} 186 ${38 + kibar} 214 Q120 ${244 + kibar} ${202 + kibar} 214 C${194 + kibar} 186 182 156 184 124 C188 84 178 30 120 30 Z`;
  return (
    <g transform={strokingHead ? `translate(${STROKE_PICTURE_SHIFT_X} 0)` : undefined}>
      {strokingHead ? <BedsideChild rig={r} /> : null}
      <defs>
        <radialGradient id={`kulit-${id}`} cx="0.42" cy="0.38" r="0.7">
          <stop offset="0" stopColor={w.kulitTerang} />
          <stop offset="0.65" stopColor={w.kulit} />
          <stop offset="1" stopColor={w.kulitGelap} />
        </radialGradient>
        <radialGradient id={`kerudung-${id}`} cx="0.38" cy="0.2" r="0.95">
          <stop offset="0" stopColor={w.kerudungKilap} />
          <stop offset="0.55" stopColor={w.kerudung} />
          <stop offset="1" stopColor={w.kerudungGelap} />
        </radialGradient>
        <linearGradient id={`abaya-${id}`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0" stopColor={w.abayaTerang} />
          <stop offset="0.55" stopColor={w.abaya} />
          <stop offset="1" stopColor={w.abayaGelap} />
        </linearGradient>
      </defs>
      <g transform={bodyDrop ? `translate(0 ${bodyDrop})` : undefined}>
      {liftingPlate ? (
        <>
          <CrouchingAbaya elapsed={plateFrames} fill={`url(#abaya-${id})`} stroke={w.abayaBayang} accent={w.abayaAksen} shoe={w.sepatu} />
          <g transform={`translate(0 ${-plateDrop})`}>
            <PicnicMat />
            <AntRow elapsed={plateFrames} />
          </g>
        </>
      ) : null}
      {kneeling ? <KneelingAbaya w={w} id={id} /> : null}
      {givingMedicine ? (
        <>
          <BedSeat />
          <SeatedAbaya fill={`url(#abaya-${id})`} stroke={w.abayaBayang} accent={w.abayaAksen} shoe={w.sepatu} />
        </>
      ) : null}
      {kneeling || liftingPlate || givingMedicine ? null : (
      <>
      {/* abaya navy, ujung bawah bergoyang pelan */}
      <path d={abayaOutline} fill={`url(#abaya-${id})`} stroke={w.abayaBayang} strokeWidth={3} strokeLinejoin="round" />
      <AbayaFolds outline={abayaOutline} sway={kibarBawah} light={w.abayaTerang} dark={w.abayaGelap} />
      <path d={`M104 230 Q98 310 ${90 + kibarBawah * 0.6} 392`} stroke={w.abayaBayang} strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d={`M136 230 Q142 310 ${150 + kibarBawah * 0.6} 392`} stroke={w.abayaBayang} strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d={`M120 214 L${120 + kibarBawah * 0.5} 392`} stroke={w.abayaAksen} strokeWidth={5} strokeLinecap="round" />
      <path d={`M${46 + kibarBawah} 380 Q120 394 ${194 + kibarBawah} 380`} stroke={w.abayaAksen} strokeWidth={5} fill="none" strokeLinecap="round" />
      <ellipse cx={100 + (r.jalan !== null ? Math.sin(r.jalan) * 8 : 0)} cy={394} rx={16} ry={7} fill={w.sepatu} />
      <ellipse cx={140 - (r.jalan !== null ? Math.sin(r.jalan) * 8 : 0)} cy={394} rx={16} ry={7} fill={w.sepatu} />
      </>
      )}

      {/* lengan keluar dari bawah kerudung (saat beraksi, tangan di depan kerudung) */}
      {tanganDepan ? null : tangan(false)}
      {tanganDepan || hugging ? null : tangan(true)}

      {/* kepala + kerudung */}
      <g transform={`translate(0 ${turun}) rotate(${miring} 120 180) translate(120 180) scale(1.12) translate(-120 -180)`}>
        {/* kerudung panjang menjuntai menutup dada */}
        <path d={hijabOutline} fill={`url(#kerudung-${id})`} stroke={w.kerudungBayang} strokeWidth={3} strokeLinejoin="round" />
        <HijabDrape outline={hijabOutline} sway={kibar} light={w.kerudungTerang} dark={w.kerudungGelap} />
        <path d={`M70 176 Q92 ${206 + kibar} 112 ${232 + kibar}`} stroke={w.kerudungBayang} strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d={`M170 176 Q150 ${208 + kibar} 136 ${232 + kibar}`} stroke={w.kerudungBayang} strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d="M84 50 Q120 38 156 50" stroke={w.kerudungTerang} strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.8} />
        {/* wajah oval dibingkai kerudung */}
        <ellipse cx={120} cy={106} rx={50} ry={54} fill={`url(#kulit-${id})`} stroke={w.kerudungBayang} strokeWidth={4} />
        <FaceFrameShadow shadow={w.kulitGelap} />
        <ellipse cx={104} cy={92} rx={14} ry={7} fill="#FFFFFF" opacity={0.18} transform="rotate(-15 104 92)" />
        {/* ciput di dahi */}
        <path d="M76 98 Q78 52 120 50 Q162 52 164 98 Q150 72 120 70 Q90 72 76 98 Z" fill={w.kerudungAtas} />
        <path d="M80 86 Q120 60 160 86" stroke={w.ciput} strokeWidth={4} fill="none" strokeLinecap="round" />
        <g transform="translate(120 108)">
          <Face
            frame={f}
            expression={expression}
            gaya="mother"
            kulit={w.kulit}
            tutup={coveringMouth ? Math.max(r.tutup, yawnEyelid(coverFrames)) : r.tutup}
            mulut={r.mulut}
            bicara={bicara}
            lihatX={strokingHead ? LOOK_AT_SLEEPING_CHILD : r.lihatX}
            lihatY={liftingPlate ? GAZE_AHEAD + (GAZE_DOWN - GAZE_AHEAD) * antsGaze(plateFrames) : readingGaze(r)}
            alisNaik={alisNaik}
          />
        </g>
      </g>

      {r.action === 'shaking-blanket' ? <ShakenBlanket elapsed={r.actionFrames ?? f} rig={MOTHER_BLANKET_RIG} /> : null}
      {/* the plate sits on stage (undo the crouch), under her hands gripping its rim */}
      {liftingPlate ? (
        <g transform={`translate(0 ${-plateDrop})`}>
          <BiscuitPlate elapsed={plateFrames} />
        </g>
      ) : null}
      {/* washing the toothbrush: the sink stands in front of her, under her arms */}
      {r.action === 'washing-toothbrush' ? <ToothbrushSink elapsed={r.actionFrames ?? f} f={f} /> : null}
      {/* hugging: both arms are drawn around the child (HugArms) */}
      {tanganDepan && !hugging ? tangan(false) : null}
      {tanganDepan && !hugging ? tangan(true) : null}
      {r.action === 'reading-quran' ? (
        <g transform={`translate(120 ${258 + Math.sin(f / 30) * 1.5}) scale(1.3)`}>
          <Quran buka />
        </g>
      ) : null}
      </g>
    </g>
  );
};

/** What the given hand holds: the flashlight in the hand on the child's side, else the held item (right hand). */
function heldInHand(r: RigProps, rightHand: boolean): React.ReactNode {
  if (r.action === 'turning-on-flashlight') {
    const direction = beamDirection(r.lihatX);
    return rightHand === (direction === 1) ? <Flashlight elapsed={r.actionFrames ?? 0} frame={r.f} direction={direction} /> : undefined;
  }
  if (r.action === 'drying-face-with-towel') return rightHand ? <Towel /> : undefined;
  if (r.action === 'giving-medicine-spoon') return medicineInHand(r.actionFrames ?? r.f, rightHand);
  if (r.action === 'washing-toothbrush') return rightHand ? <RinsedToothbrush elapsed={r.actionFrames ?? r.f} /> : undefined;
  return rightHand ? heldItemArt({ ...r, action: r.action === 'playing' ? 'holding' : r.action }) : undefined;
}

/** Giving medicine: the spoon in her right hand (towards the child), the syrup bottle in her left. */
function medicineInHand(elapsed: number, rightHand: boolean): React.ReactNode {
  return rightHand ? <MedicineSpoon elapsed={elapsed} /> : <SyrupBottle elapsed={elapsed} />;
}

/** How much lower she is drawn when not seated: kneeling, else crouching for the plate (rig px). */
function kneelOrCrouchDrop(kneeling: boolean, plateDrop: number): number {
  return kneeling ? MOTHER_KNEEL_DROP : plateDrop;
}

/**
 * Where her eyes look vertically when not lifting the plate: down into the Qur'an while reading, down at the brush
 * while washing it, else ahead.
 */
function readingGaze(r: RigProps): number {
  if (r.action === 'washing-toothbrush') return GAZE_AHEAD + (GAZE_DOWN - GAZE_AHEAD) * lookingDown(r.actionFrames ?? r.f);
  return r.action === 'reading-quran' ? GAZE_DOWN : GAZE_AHEAD;
}

/** Mother kneels to hug a child at its height: drawn this much lower (rig px), the abaya spread on the floor. */
export const MOTHER_KNEEL_DROP = 80;
/** Stroking the sleeping child's head she looks at him, on her right (screen right). */
const LOOK_AT_SLEEPING_CHILD = 1;
/** Mother's head leans this far (degrees) towards the child whose face she dries. */
const MOTHER_TOWEL_LEAN_DEG = 6;

/** Kneeling abaya: the upper body down to the hips, and the skirt spread around the knees on the floor. */
const KneelingAbaya: React.FC<{ w: ReturnType<typeof paletIbu>; id: string }> = ({ w, id }) => (
  <>
    <path d="M20 320 Q28 262 76 250 L164 250 Q214 262 222 320 Z" fill={`url(#abaya-${id})`} stroke={w.abayaBayang} strokeWidth={3} strokeLinejoin="round" />
    <path d="M80 186 Q66 230 70 262 L170 262 Q174 230 160 186 Z" fill={`url(#abaya-${id})`} stroke={w.abayaBayang} strokeWidth={3} strokeLinejoin="round" />
    <path d="M26 312 Q120 330 216 312" stroke={w.abayaAksen} strokeWidth={5} fill="none" strokeLinecap="round" />
    <path d="M120 214 L120 300" stroke={w.abayaAksen} strokeWidth={5} strokeLinecap="round" />
    <path d="M90 262 Q84 290 70 316 M150 262 Q156 290 170 316" stroke={w.abayaBayang} strokeWidth={4} fill="none" strokeLinecap="round" />
  </>
);

/**
 * The long hijab painted as cloth: the shadow the chin casts on it, folds falling from under the face to the hem
 * (each a darker valley beside a lit ridge) and a sheen along the hem, all kept inside the hijab.
 */
const HijabDrape: React.FC<{ outline: string; sway: number; light: string; dark: string }> = ({ outline, sway, light, dark }) => (
  <PaintedLayer clip={<path d={outline} />}>
    <ellipse cx={120} cy={172} rx={54} ry={20} fill={dark} opacity={0.55} />
    {[-1, 1].map((side) => (
      <React.Fragment key={side}>
        <Fold d={`M${120 + side * 34} 168 Q${120 + side * 46} ${196 + sway * 0.5} ${120 + side * 58 + sway} 226`} color={dark} width={9} opacity={0.5} />
        <Fold d={`M${120 + side * 46} 162 Q${120 + side * 60} ${190 + sway * 0.5} ${120 + side * 74 + sway} 214`} color={light} width={6} opacity={0.55} />
        <Fold d={`M${120 + side * 16} 176 Q${120 + side * 20} ${204 + sway * 0.5} ${120 + side * 26 + sway} 236`} color={dark} width={6} opacity={0.35} />
      </React.Fragment>
    ))}
    <Fold d={`M${44 + sway} 206 Q120 ${236 + sway} ${196 + sway} 206`} color={dark} width={8} opacity={0.4} />
    <Fold d="M66 70 Q60 110 66 140" color={light} width={8} opacity={0.5} />
    <Fold d="M176 76 Q182 112 176 146" color={dark} width={10} opacity={0.35} />
  </PaintedLayer>
);

/** The face sits a little inside the hijab: a soft shadow along the top and the sides of the opening. */
const FaceFrameShadow: React.FC<{ shadow: string }> = ({ shadow }) => (
  <PaintedLayer clip={<ellipse cx={120} cy={106} rx={48} ry={52} />}>
    <ellipse cx={120} cy={106} rx={50} ry={54} fill="none" stroke={shadow} strokeWidth={10} opacity={0.35} />
  </PaintedLayer>
);

const ABAYA_FOLDS = [
  { x: 92, to: 70, lit: true, width: 7, opacity: 0.45 },
  { x: 100, to: 84, lit: false, width: 10, opacity: 0.5 },
  { x: 112, to: 106, lit: true, width: 5, opacity: 0.35 },
  { x: 130, to: 138, lit: false, width: 9, opacity: 0.45 },
  { x: 144, to: 162, lit: true, width: 6, opacity: 0.3 },
  { x: 152, to: 178, lit: false, width: 10, opacity: 0.45 },
];

/**
 * The abaya painted as heavy cloth: the hijab's shadow across the chest, long folds down to the hem that swing with
 * it (a dark valley and a lit ridge each), and a darker hem where the cloth gathers.
 */
const AbayaFolds: React.FC<{ outline: string; sway: number; light: string; dark: string }> = ({ outline, sway, light, dark }) => (
  <PaintedLayer clip={<path d={outline} />}>
    <Fold d="M60 236 Q120 262 180 236" color={dark} width={22} opacity={0.55} />
    {ABAYA_FOLDS.map((fold) => (
      <Fold key={fold.x} d={`M${fold.x} 240 Q${(fold.x + fold.to) / 2} 320 ${fold.to + sway * 0.8} 392`} color={fold.lit ? light : dark} width={fold.width} opacity={fold.opacity} />
    ))}
    <Fold d={`M${40 + sway} 384 Q120 402 ${200 + sway} 384`} color={dark} width={16} opacity={0.5} />
  </PaintedLayer>
);
