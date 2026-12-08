// Pictures for a child putting his toys away (action 'putting-toys-in-box'): the squatting legs, the toys on the floor,
// the toy box with its lid and the toy in the hand. Drawn inside the child's body, so each part undoes the squat.
import React from 'react';
import { ItemArt } from '../props/ItemArt';
import type { ChildPalette } from './Mamas';
import { BOX, BOX_RIM_Y, FLOOR_Y, PEEK_PX, TOYS, crouchLegs, crouchPx, heldToy, lidClosing, lidEdge, toyPlace, type Toy, type ToyKind } from './puttingToysAway';

/** Edge of the toy block (rig px). */
const BLOCK_PX = 26;
/** Thickness of the trousers and their outline (rig px). */
const LEG_PX = 26;
const LEG_OUTLINE_PX = 3;
/** Past halfway the closing lid comes down in front of the toys peeking over the rim. */
const LID_OVER_TOYS = 0.5;
/** The open lid leans back a little: its top edge is this much narrower on each side (rig px). */
const LID_INSET_PX = 6;
const BOX_LEFT = BOX.centerX - BOX.width / 2;
/** Yellow band along the box rim and the round badge on its front (rig px). */
const RIM_BAND_PX = 10;
const BADGE_RADIUS_PX = 11;

/** Undoes the squat, so the picture stays on the floor while the body sinks. */
const OnFloor: React.FC<{ elapsed: number; children: React.ReactNode }> = ({ elapsed, children }) => (
  <g transform={`translate(0 ${-crouchPx(elapsed)})`}>{children}</g>
);

const ToyBlock: React.FC = () => (
  <g>
    <rect x={-BLOCK_PX / 2} y={-BLOCK_PX / 2} width={BLOCK_PX} height={BLOCK_PX} rx={4} fill="#4F8FD9" stroke="rgba(0,0,0,0.18)" strokeWidth={2} />
    <rect x={-BLOCK_PX / 2 + 3} y={-BLOCK_PX / 2 + 3} width={BLOCK_PX - 6} height={5} rx={2.5} fill="#FFFFFF" opacity={0.3} />
    <circle cx={0} cy={2} r={5} fill="#FFFFFF" opacity={0.35} />
  </g>
);

/** One toy centered on (0, 0). */
const ToyArt: React.FC<{ kind: ToyKind }> = ({ kind }) => (kind === 'block' ? <ToyBlock /> : <ItemArt id={kind} />);

/** The toy at a center point. */
const PlacedToy: React.FC<{ toy: Toy; x: number; y: number }> = ({ toy, x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <ToyArt kind={toy.kind} />
  </g>
);

/** Both legs bending into the squat, with the white shoes flat on the floor (in front of the body). */
export const TidyingLegs: React.FC<{ k: ChildPalette; elapsed: number }> = ({ k, elapsed }) => (
  <OnFloor elapsed={elapsed}>
    {crouchLegs(elapsed).map(({ hip, knee, ankle }, i) => {
      const d = `M${hip.x} ${hip.y} L${knee.x} ${knee.y} L${ankle.x} ${ankle.y}`;
      return (
        <g key={i}>
          <path d={d} stroke={k.garis} strokeWidth={LEG_PX + LEG_OUTLINE_PX} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} stroke={i === 0 ? k.celana : k.celanaTerang} strokeWidth={LEG_PX} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M${80 + i * 40} 388 Q${78 + i * 40} 368 ${100 + i * 40} 366 Q${122 + i * 40} 368 ${122 + i * 40} 388 Z`} fill={k.sandal} />
          <rect x={78 + i * 40} y={384} width={46} height={7} rx={3.5} fill="#D9D9D5" />
        </g>
      );
    })}
  </OnFloor>
);

/** The toys still lying on the floor in a little heap in front of his feet (the elephant at the back). */
export const FloorToys: React.FC<{ elapsed: number }> = ({ elapsed }) => (
  <OnFloor elapsed={elapsed}>
    {TOYS.map((toy, i) => ({ toy, i }))
      .reverse()
      .filter(({ i }) => toyPlace(i, elapsed) === 'floor')
      .map(({ toy }) => (
        <PlacedToy key={toy.kind} toy={toy} x={toy.floorX} y={FLOOR_Y - toy.bottomPx} />
      ))}
  </OnFloor>
);

/** The lid: standing open behind the box, folding down until only its front edge shows on top. */
const Lid: React.FC<{ closing: number }> = ({ closing }) => {
  const top = lidEdge(closing).y;
  const inset = LID_INSET_PX * (1 - closing);
  const right = BOX_LEFT + BOX.width;
  return (
    <path
      d={`M${BOX_LEFT - 2} ${BOX_RIM_Y} L${BOX_LEFT + inset} ${top} L${right - inset} ${top} L${right + 2} ${BOX_RIM_Y} Z`}
      fill="#F5A07F"
      stroke="#C86A4C"
      strokeWidth={3}
      strokeLinejoin="round"
    />
  );
};

/** Inside of the box: its back wall, the lid and the toys set in it, peeking over the rim. */
export const ToyBoxBack: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const closing = lidClosing(elapsed);
  const lid = <Lid closing={closing} />;
  const lidInFront = closing >= LID_OVER_TOYS;
  return (
    <OnFloor elapsed={elapsed}>
      <rect x={BOX_LEFT + 4} y={BOX_RIM_Y - 4} width={BOX.width - 8} height={10} rx={4} fill="#B85F44" />
      {lidInFront ? null : lid}
      {TOYS.filter((_, i) => toyPlace(i, elapsed) === 'box').map((toy) => (
        <PlacedToy key={toy.kind} toy={toy} x={toy.boxX} y={BOX_RIM_Y - PEEK_PX + toy.topPx} />
      ))}
      {lidInFront ? lid : null}
    </OnFloor>
  );
};

/** Front of the toy box, drawn over the hand dipping in and the toys inside. */
export const ToyBoxFront: React.FC<{ elapsed: number }> = ({ elapsed }) => (
  <OnFloor elapsed={elapsed}>
    <rect x={BOX_LEFT} y={BOX_RIM_Y} width={BOX.width} height={BOX.height} rx={8} fill="#F28C6B" stroke="#C86A4C" strokeWidth={3} />
    <rect x={BOX_LEFT} y={BOX_RIM_Y} width={BOX.width} height={RIM_BAND_PX} rx={4} fill="#FFD36E" />
    <circle cx={BOX.centerX} cy={BOX_RIM_Y + (BOX.height + RIM_BAND_PX) / 2} r={BADGE_RADIUS_PX} fill="#FFFFFF" opacity={0.5} />
  </OnFloor>
);

/** The toy in the front hand, hanging from its top under the palm. */
export function heldToyArt(elapsed: number): React.ReactNode {
  const toy = heldToy(elapsed);
  return toy ? <PlacedToy toy={toy} x={0} y={toy.topPx} /> : null;
}
