// Inside the house by a big window while it pours outside: grey sky, swaying trees and a neighbour's house
// behind sheets of heavy rain, puddles rippling, drops running down the glass, and a warm lamp inside.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Gorden, Hujan } from './Ambience';
import { glassDrops, ripple, seeded } from './rainOnGlass';

const W = 1920;
const H = 1080;
const FLOOR_Y = 820;
/** The window opening on the wall, split into three panes. */
const WINDOW = { x: 500, y: 110, width: 920, height: 500 };
const PANES = 3;
const FRAME_PX = 18;
const GROUND_Y = 400;
const TREES = [60, 200, 690, 830];
/** Trees bend in the wind with this period (frames, 2π). */
const SWAY_FRAMES = 22;
const SWAY_DEG = 3;
const DROPS_PER_PANE = 9;
const BEADS = 46;
const PUDDLES = [
  { x: 140, y: 452 },
  { x: 420, y: 468 },
  { x: 610, y: 446 },
  { x: 780, y: 470 },
];

const Outside: React.FC<{ frame: number }> = ({ frame }) => (
  <svg x={WINDOW.x} y={WINDOW.y} width={WINDOW.width} height={WINDOW.height}>
    <defs>
      <linearGradient id="langitHujan" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#66738A" />
        <stop offset="1" stopColor="#A3AEBD" />
      </linearGradient>
      <linearGradient id="kabutHujan" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
        <stop offset="1" stopColor="#E6ECF2" stopOpacity="0.35" />
      </linearGradient>
    </defs>
    <rect width={WINDOW.width} height={WINDOW.height} fill="url(#langitHujan)" />
    {/* heavy grey clouds */}
    {[0, 1, 2, 3, 4].map((i) => (
      <ellipse key={i} cx={((i * 260 + frame * 0.6) % (WINDOW.width + 300)) - 150} cy={40 + (i % 2) * 30} rx={200} ry={60} fill="#5A667C" opacity={0.7} />
    ))}
    {/* the neighbour's house, a lamp on inside */}
    <rect x={430} y={250} width={240} height={150} fill="#7D8290" />
    <path d="M410 255 L550 175 L690 255 Z" fill="#5F6472" />
    <rect x={480} y={290} width={60} height={50} rx={4} fill="#F3D48C" opacity={0.85} />
    <rect x={580} y={300} width={50} height={100} rx={4} fill="#5B5560" />
    {/* trees bending in the wind */}
    {TREES.map((x, i) => (
      <g key={x} transform={`rotate(${Math.sin(frame / SWAY_FRAMES * Math.PI * 2 + i) * SWAY_DEG} ${x} ${GROUND_Y})`}>
        <rect x={x - 10} y={GROUND_Y - 150} width={20} height={150} fill="#4F4A46" />
        <ellipse cx={x} cy={GROUND_Y - 170} rx={80 + (i % 2) * 20} ry={95} fill="#556E5E" />
        <ellipse cx={x - 30} cy={GROUND_Y - 130} rx={50} ry={55} fill="#4C6455" />
      </g>
    ))}
    {/* wet ground with rippling puddles */}
    <rect y={GROUND_Y} width={WINDOW.width} height={WINDOW.height - GROUND_Y} fill="#56635F" />
    {PUDDLES.map((puddle, i) => {
      const r = ripple(frame, i);
      return (
        <g key={puddle.x}>
          <ellipse cx={puddle.x} cy={puddle.y} rx={70} ry={14} fill="#8A9AA6" opacity={0.6} />
          <ellipse cx={puddle.x + (i % 2 ? 18 : -14)} cy={puddle.y} rx={r.radius} ry={r.radius * 0.28} fill="none" stroke="#E2EAF0" strokeWidth={2} opacity={r.opacity} />
        </g>
      );
    })}
    {/* two sheets of rain for depth, and a mist over everything */}
    <g opacity={0.5}>
      <Hujan jumlah={90} width={WINDOW.width} height={WINDOW.height} />
    </g>
    <Hujan jumlah={150} width={WINDOW.width} height={WINDOW.height} heavy />
    <rect width={WINDOW.width} height={WINDOW.height} fill="url(#kabutHujan)" />
  </svg>
);

/** Beads and running drops on the glass of every pane. */
const Glass: React.FC<{ frame: number }> = ({ frame }) => {
  const paneWidth = WINDOW.width / PANES;
  return (
    <g>
      {Array.from({ length: BEADS }, (_, i) => (
        <circle key={i} cx={WINDOW.x + seeded(i * 17 + 1) * WINDOW.width} cy={WINDOW.y + seeded(i * 19 + 2) * WINDOW.height} r={2 + seeded(i) * 3} fill="#EEF4FA" opacity={0.45} />
      ))}
      {Array.from({ length: PANES }, (_, pane) =>
        glassDrops(frame + pane * 31, DROPS_PER_PANE, paneWidth - 20, WINDOW.height).map((drop, i) => {
          const x = WINDOW.x + pane * paneWidth + 10 + drop.x;
          const y = WINDOW.y + drop.y;
          return (
            <g key={`${pane}-${i}`} opacity={drop.opacity}>
              <line x1={x} y1={y - drop.trail} x2={x} y2={y} stroke="#EEF4FA" strokeWidth={3} strokeLinecap="round" opacity={0.5} />
              <ellipse cx={x} cy={y} rx={5} ry={7} fill="#F4F8FC" />
            </g>
          );
        }),
      )}
    </g>
  );
};

export const RainyWindow: React.FC = () => {
  const frame = useCurrentFrame();
  const paneWidth = WINDOW.width / PANES;
  const bottom = WINDOW.y + WINDOW.height;
  return (
    <>
      {/* a cool, dim rainy-day wall and a wooden floor */}
      <rect width={W} height={H} fill="#DCD2C2" />
      <rect y={FLOOR_Y - 120} width={W} height={120} fill="#CFC3AF" />
      <rect y={FLOOR_Y} width={W} height={H - FLOOR_Y} fill="#B89470" />
      <ellipse cx={960} cy={950} rx={640} ry={80} fill="#8FA3B3" opacity={0.55} />
      <Outside frame={frame} />
      <Glass frame={frame} />
      {/* window frame, mullions and sill */}
      <rect x={WINDOW.x} y={WINDOW.y} width={WINDOW.width} height={WINDOW.height} fill="none" stroke="#F4EFE6" strokeWidth={FRAME_PX * 2} />
      {Array.from({ length: PANES - 1 }, (_, i) => (
        <rect key={i} x={WINDOW.x + (i + 1) * paneWidth - FRAME_PX / 2} y={WINDOW.y} width={FRAME_PX} height={WINDOW.height} fill="#F4EFE6" />
      ))}
      <rect x={WINDOW.x - 50} y={bottom + FRAME_PX - 4} width={WINDOW.width + 100} height={32} rx={8} fill="#E8DECD" />
      <rect x={WINDOW.x - 50} y={bottom + FRAME_PX + 24} width={WINDOW.width + 100} height={10} fill="#C9BCA6" />
      {/* a small plant on the sill */}
      <rect x={WINDOW.x + 40} y={bottom - 30} width={60} height={50} rx={10} fill="#C27C5A" />
      <ellipse cx={WINDOW.x + 70} cy={bottom - 52} rx={44} ry={38} fill="#6FAE6A" />
      <Gorden x={WINDOW.x - 110} y={WINDOW.y - 30} lebar={130} tinggi={WINDOW.height + 90} warnaKain="#9FB7C9" />
      <Gorden x={WINDOW.x + WINDOW.width - 20} y={WINDOW.y - 30} lebar={130} tinggi={WINDOW.height + 90} warnaKain="#9FB7C9" kanan />
      <rect x={WINDOW.x - 130} y={WINDOW.y - 40} width={WINDOW.width + 260} height={20} rx={10} fill="#E9D8B4" />
      {/* the grey daylight through the window on the floor */}
      <path d={`M${WINDOW.x} ${FLOOR_Y} L${WINDOW.x + WINDOW.width} ${FLOOR_Y} L${WINDOW.x + WINDOW.width + 220} ${H} L${WINDOW.x - 220} ${H} Z`} fill="#D6E2EE" opacity={0.25} />
      {/* a warm floor lamp makes the room feel safe */}
      <circle cx={230} cy={360} r={190} fill="#FFE0A0" opacity={0.18} />
      <rect x={224} y={380} width={12} height={440} fill="#6E5A48" />
      <ellipse cx={230} cy={818} rx={60} ry={12} fill="#6E5A48" />
      <path d="M160 380 L300 380 L270 290 L190 290 Z" fill="#F6DFAE" />
      {/* a potted plant on the right */}
      <rect x={1640} y={690} width={120} height={130} rx={16} fill="#C27C5A" />
      <ellipse cx={1700} cy={640} rx={90} ry={110} fill="#6FAE6A" />
      <ellipse cx={1650} cy={600} rx={50} ry={70} fill="#82C27C" />
    </>
  );
};
