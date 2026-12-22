// The extra grown-ups for side roles and the people around the family: Pak Hasan (a neighbour, seller or a friend's
// father: black peci, brown batik shirt, grey trousers, a short beard), Bu Aminah (a neighbour, seller or a friend's
// mother: teal hijab to the chest, cream tunic, brown skirt) and Bu Guru (the teacher: light-blue hijab, the khaki
// uniform teachers wear, glasses, a name badge and a book held to her chest). One rig in Mother's proportions, drawn
// in two builds; they do the simple things only (EXTRA_ADULT_ACTIONS). Colors can be changed in Settings → Karakter.
import React, { useId } from 'react';
import { noiseS, type RigProps } from './motion';
import { BEARD_COLOR, LEFT_SHOULDER_X, RIGHT_SHOULDER_X, SHOULDER_Y, STRIDE_PX, adultPalette, adultPose, headTilt, type AdultId, type AdultPalette } from './adultMotion';
import { Quran } from '../props/ItemArt';
import { heldItemArt } from './Mamas';
import { Arm } from './Arm';
import { Face } from './Face';
import { useLook } from './looks';
import { Fold, PaintedLayer } from './PaintedLayer';
import { GAZE_AHEAD, GAZE_DOWN } from './plateLifting';

export const Adult: React.FC<RigProps & { who: AdultId }> = ({ who, ...r }) => {
  const id = useId().replace(/:/g, '');
  const p = adultPalette(who, useLook(who).base);
  const isMan = who === 'man';
  const isTeacher = who === 'teacher';
  // the teacher keeps her book at her chest unless she is doing something with her hands
  const holdsBook = isTeacher && !['reading-quran', 'praying', 'holding'].includes(r.action ?? '');
  const pose = adultPose(r, holdsBook);
  const { tilt, drop } = headTilt(r);
  const step = r.jalan === null ? 0 : Math.sin(r.jalan) * STRIDE_PX;
  const handsInFront = r.action === 'holding' || r.action === 'reading-quran' || r.action === 'praying';
  const alisNaik = r.bicara ? Math.max(0, noiseS(r.f / 11, r.seed + 7)) : 0;

  const arm = (right: boolean) => (
    <Arm
      x={right ? RIGHT_SHOULDER_X : LEFT_SHOULDER_X}
      y={SHOULDER_Y}
      cermin={right}
      pose={right ? pose.kanan : pose.kiri}
      atas={66}
      bawah={58}
      tebal={isMan ? 28 : 26}
      warnaAtas={p.shirt}
      warnaBawah={p.shirt}
      warnaTangan={p.skin}
      garis={p.shirtDark}
      manset={p.shirtDark}
      pegang={right ? heldItemArt(r) : undefined}
    />
  );

  return (
    <g>
      <defs>
        <radialGradient id={`kulit-${id}`} cx="0.42" cy="0.38" r="0.7">
          <stop offset="0" stopColor={p.skinLight} />
          <stop offset="0.65" stopColor={p.skin} />
          <stop offset="1" stopColor={p.skinDark} />
        </radialGradient>
        <linearGradient id={`baju-${id}`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0" stopColor={p.shirtLight} />
          <stop offset="0.55" stopColor={p.shirt} />
          <stop offset="1" stopColor={p.shirtDark} />
        </linearGradient>
        <radialGradient id={`kepala-${id}`} cx="0.38" cy="0.2" r="0.95">
          <stop offset="0" stopColor={p.headLight} />
          <stop offset="0.55" stopColor={p.head} />
          <stop offset="1" stopColor={p.headDark} />
        </radialGradient>
      </defs>

      {isMan ? <ManBody p={p} id={id} step={step} /> : <WomanBody p={p} id={id} step={step} teacher={isTeacher} />}

      {handsInFront ? null : arm(false)}
      {handsInFront ? null : arm(true)}

      <g transform={`translate(0 ${drop}) rotate(${tilt} 120 180) translate(120 180) scale(1.12) translate(-120 -180)`}>
        {isMan ? <ManHead p={p} id={id} /> : <WomanHead p={p} id={id} />}
        <g transform="translate(120 108)">
          <Face
            frame={r.f}
            expression={r.expression}
            gaya="mother"
            kulit={p.skin}
            tutup={r.tutup}
            mulut={r.mulut}
            bicara={r.bicara}
            lihatX={r.lihatX}
            lihatY={r.action === 'reading-quran' ? GAZE_DOWN : GAZE_AHEAD}
            alisNaik={alisNaik}
            lashes={!isMan}
          />
        </g>
        {isMan ? <Beard color={BEARD_COLOR} /> : null}
        {isTeacher ? <Glasses /> : null}
      </g>

      {holdsBook ? <ChestBook /> : null}
      {handsInFront ? arm(false) : null}
      {handsInFront ? arm(true) : null}
      {r.action === 'reading-quran' ? (
        <g transform={`translate(120 ${258 + Math.sin(r.f / 30) * 1.5}) scale(1.3)`}>
          <Quran buka />
        </g>
      ) : null}
    </g>
  );
};

/** Pak Hasan from the neck down: a batik shirt over grey trousers and dark shoes. */
const ManBody: React.FC<{ p: AdultPalette; id: string; step: number }> = ({ p, id, step }) => {
  const shirt = 'M78 186 Q64 240 70 300 L170 300 Q176 240 162 186 Z';
  return (
    <>
      {/* trousers: one leg each, swinging while he walks in */}
      <path d={`M78 292 L${84 + step} 388 L${116 + step} 388 L118 300 Z`} fill={p.lower} stroke={p.lowerDark} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M162 292 L${156 - step} 388 L${124 - step} 388 L122 300 Z`} fill={p.lower} stroke={p.lowerDark} strokeWidth={3} strokeLinejoin="round" />
      <ellipse cx={100 + step} cy={392} rx={20} ry={8} fill={p.shoe} />
      <ellipse cx={140 - step} cy={392} rx={20} ry={8} fill={p.shoe} />
      {/* neck and the batik shirt with its collar and buttons */}
      <rect x={106} y={168} width={28} height={26} rx={8} fill={p.skinDark} />
      <path d={shirt} fill={`url(#baju-${id})`} stroke={p.shirtDark} strokeWidth={3} strokeLinejoin="round" />
      <PaintedLayer clip={<path d={shirt} />}>
        {BATIK_DOTS.map(([x, y]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <circle r={7} fill="none" stroke={p.shirtLight} strokeWidth={2.5} opacity={0.7} />
            <circle r={2.5} fill={p.shirtDark} opacity={0.8} />
          </g>
        ))}
        <Fold d="M70 296 Q120 306 170 296" color={p.shirtDark} width={10} opacity={0.4} />
      </PaintedLayer>
      <path d="M104 186 L120 210 L136 186" fill={p.shirtLight} stroke={p.shirtDark} strokeWidth={3} strokeLinejoin="round" />
      <path d="M120 210 L120 296" stroke={p.shirtDark} strokeWidth={3} />
      {[232, 256, 280].map((y) => (
        <circle key={y} cx={126} cy={y} r={3} fill={p.shirtLight} />
      ))}
    </>
  );
};

/** Little batik circles on Pak Hasan's shirt (rig px). */
const BATIK_DOTS: readonly [number, number][] = [
  [90, 214], [150, 214], [84, 246], [120, 236], [156, 248], [96, 276], [144, 278], [120, 268],
];

/** Pak Hasan's head: ears, short black hair under a black peci. */
const ManHead: React.FC<{ p: AdultPalette; id: string }> = ({ p, id }) => (
  <>
    <ellipse cx={72} cy={110} rx={9} ry={13} fill={p.skinDark} />
    <ellipse cx={168} cy={110} rx={9} ry={13} fill={p.skinDark} />
    <ellipse cx={120} cy={106} rx={48} ry={54} fill={`url(#kulit-${id})`} stroke={p.skinDark} strokeWidth={3} />
    {/* sideburns under the peci */}
    <path d="M74 84 Q74 100 78 110 L84 104 Q82 92 86 80 Z" fill="#2A2228" />
    <path d="M166 84 Q166 100 162 110 L156 104 Q158 92 154 80 Z" fill="#2A2228" />
    {/* peci: a flat-topped black cap with a soft sheen */}
    <path d="M70 80 L74 40 Q120 30 166 40 L170 80 Q120 70 70 80 Z" fill={`url(#kepala-${id})`} stroke={p.headDark} strokeWidth={3} strokeLinejoin="round" />
    <path d="M78 46 Q120 38 162 46" stroke={p.headLight} strokeWidth={4} fill="none" opacity={0.6} strokeLinecap="round" />
    <path d="M72 74 Q120 64 168 74" stroke={p.headLight} strokeWidth={3} fill="none" opacity={0.35} strokeLinecap="round" />
  </>
);

/**
 * A short, neat beard on Pak Hasan's chin only, in his hair color softened: a band along the whole jaw reads as a
 * wide dark grin on the faceless style.
 */
const Beard: React.FC<{ color: string }> = ({ color }) => (
  <path d="M104 150 Q106 166 120 168 Q134 166 136 150 Q128 156 120 156 Q112 156 104 150 Z" fill={color} opacity={0.75} />
);

/** Bu Aminah and Bu Guru from the neck down: a long tunic over a long skirt. */
const WomanBody: React.FC<{ p: AdultPalette; id: string; step: number; teacher: boolean }> = ({ p, id, step, teacher }) => {
  const skirt = `M78 290 Q66 340 ${56 + step} 388 Q120 398 ${184 + step} 388 Q174 340 162 290 Z`;
  const tunic = 'M80 186 Q64 250 70 316 Q120 326 170 316 Q176 250 160 186 Z';
  return (
    <>
      <path d={skirt} fill={p.lower} stroke={p.lowerDark} strokeWidth={3} strokeLinejoin="round" />
      <PaintedLayer clip={<path d={skirt} />}>
        <Fold d={`M104 300 Q100 350 ${96 + step} 392`} color={p.lowerDark} width={8} opacity={0.45} />
        <Fold d={`M138 300 Q142 350 ${146 + step} 392`} color={p.lowerDark} width={8} opacity={0.45} />
      </PaintedLayer>
      <ellipse cx={100 + step} cy={394} rx={16} ry={7} fill={p.shoe} />
      <ellipse cx={140 - step} cy={394} rx={16} ry={7} fill={p.shoe} />
      <path d={tunic} fill={`url(#baju-${id})`} stroke={p.shirtDark} strokeWidth={3} strokeLinejoin="round" />
      <PaintedLayer clip={<path d={tunic} />}>
        <Fold d="M96 236 Q92 280 88 318" color={p.shirtDark} width={8} opacity={0.35} />
        <Fold d="M146 236 Q150 280 154 318" color={p.shirtDark} width={8} opacity={0.35} />
        <Fold d="M70 312 Q120 324 170 312" color={p.shirtDark} width={10} opacity={0.4} />
      </PaintedLayer>
      {teacher ? <TeacherUniform p={p} /> : null}
    </>
  );
};

/** The teacher's uniform details: pocket flaps, a belt and a name badge on her chest. */
const TeacherUniform: React.FC<{ p: AdultPalette }> = ({ p }) => (
  <>
    <path d="M70 280 Q120 290 170 280" stroke={p.shirtDark} strokeWidth={6} fill="none" strokeLinecap="round" />
    <rect x={136} y={244} width={22} height={8} rx={2} fill={p.shirtDark} opacity={0.7} />
    <rect x={136} y={226} width={26} height={11} rx={2} fill="#FFFFFF" stroke={p.shirtDark} strokeWidth={1.5} />
    <path d="M140 231 H158" stroke="#7A8AA0" strokeWidth={2} strokeLinecap="round" />
  </>
);

/** A hijab framing the face and falling to the chest (shorter than Mother's long one). */
const WomanHead: React.FC<{ p: AdultPalette; id: string }> = ({ p, id }) => {
  const hijab = 'M120 32 C64 32 54 84 58 122 C60 150 52 176 60 196 Q120 222 180 196 C188 176 180 150 182 122 C186 84 176 32 120 32 Z';
  return (
    <>
      <path d={hijab} fill={`url(#kepala-${id})`} stroke={p.headDark} strokeWidth={3} strokeLinejoin="round" />
      <PaintedLayer clip={<path d={hijab} />}>
        <ellipse cx={120} cy={170} rx={50} ry={18} fill={p.headDark} opacity={0.45} />
        <Fold d="M86 160 Q80 182 74 200" color={p.headDark} width={7} opacity={0.4} />
        <Fold d="M154 160 Q160 182 166 200" color={p.headDark} width={7} opacity={0.4} />
        <Fold d="M68 72 Q62 110 68 140" color={p.headLight} width={8} opacity={0.45} />
      </PaintedLayer>
      <path d="M86 52 Q120 40 154 52" stroke={p.headLight} strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.75} />
      <ellipse cx={120} cy={108} rx={48} ry={52} fill={`url(#kulit-${id})`} stroke={p.headDark} strokeWidth={4} />
      <path d="M78 98 Q80 56 120 54 Q160 56 162 98 Q148 74 120 72 Q92 74 78 98 Z" fill={p.headLight} opacity={0.9} />
    </>
  );
};

/** The teacher's round glasses, sitting over the eyes. */
const Glasses: React.FC = () => (
  <g fill="none" stroke="#3B3440" strokeWidth={3.5}>
    <circle cx={98} cy={110} r={15} fill="#FFFFFF" fillOpacity={0.12} />
    <circle cx={142} cy={110} r={15} fill="#FFFFFF" fillOpacity={0.12} />
    <path d="M113 108 Q120 103 127 108" />
  </g>
);

/** The book the teacher holds to her chest. */
const ChestBook: React.FC = () => (
  <g transform="translate(78 214) rotate(-8)">
    <rect width={54} height={66} rx={4} fill="#C0504D" stroke="#7E2F2D" strokeWidth={3} />
    <rect x={6} y={6} width={6} height={54} fill="#E07C79" opacity={0.7} />
    <rect x={20} y={16} width={26} height={8} rx={2} fill="#F7E7C6" />
  </g>
);
