// Line drawings for colouring pages: thick outlines on white, things and nature only (no living beings, after
// Ibn Abbas's advice to draw trees and lifeless things). Drawn in a 1000×1000 box.
import React from 'react';
import type { ColoringItem } from '@kantor/shared/productContent';

const LINE = '#2E2A3B';
const LINE_PX = 12;
const outline = { fill: '#FFFFFF', stroke: LINE, strokeWidth: LINE_PX, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

const Mosque = () => (
  <g {...outline}>
    <rect x={220} y={520} width={560} height={360} />
    <path d="M300 520 Q500 230 700 520 Z" />
    <path d="M500 250 L500 190" fill="none" />
    <path d="M480 190 Q500 150 520 190 Q500 175 480 190 Z" />
    <rect x={110} y={330} width={90} height={550} />
    <path d="M100 330 L155 240 L210 330 Z" />
    <rect x={800} y={330} width={90} height={550} />
    <path d="M790 330 L845 240 L900 330 Z" />
    <path d="M440 880 L440 740 Q500 660 560 740 L560 880" />
    <path d="M290 640 Q320 600 350 640 L350 720 L290 720 Z" />
    <path d="M650 640 Q680 600 710 640 L710 720 L650 720 Z" />
    <line x1={60} y1={880} x2={940} y2={880} />
  </g>
);

const CrescentMoon = () => (
  <g {...outline}>
    <path d="M560 160 A340 340 0 1 0 760 760 A270 270 0 1 1 560 160 Z" />
    {[
      [760, 260],
      [840, 470],
      [700, 380],
    ].map(([x, y]) => (
      <path key={`${x}-${y}`} d={`M${x} ${y - 50} L${x + 14} ${y - 14} L${x + 50} ${y} L${x + 14} ${y + 14} L${x} ${y + 50} L${x - 14} ${y + 14} L${x - 50} ${y} L${x - 14} ${y - 14} Z`} />
    ))}
  </g>
);

const PrayerMat = () => (
  <g {...outline}>
    <rect x={240} y={110} width={520} height={800} rx={20} />
    <rect x={290} y={160} width={420} height={700} rx={10} />
    <path d="M360 460 Q500 240 640 460 L640 820 L360 820 Z" />
    <path d="M500 330 L500 290" fill="none" />
    {[200, 280, 360, 440, 520, 600, 680, 760].map((x) => (
      <line key={x} x1={x + 40} y1={910} x2={x + 40} y2={960} />
    ))}
  </g>
);

const QuranStand = () => (
  <g {...outline}>
    <path d="M500 460 L170 330 L170 560 L500 700 Z" />
    <path d="M500 460 L830 330 L830 560 L500 700 Z" />
    <path d="M260 860 L500 700 L740 860" fill="none" />
    <path d="M330 860 L500 740 L670 860" fill="none" />
    <path d="M500 470 L210 360 L210 520 L500 640 Z" />
    <path d="M500 470 L790 360 L790 520 L500 640 Z" />
    <line x1={260} y1={420} x2={460} y2={500} />
    <line x1={540} y1={500} x2={740} y2={420} />
  </g>
);

const Tree = () => (
  <g {...outline}>
    <path d="M450 900 L470 560 L530 560 L550 900 Z" />
    <path d="M470 680 L380 600 M530 650 L620 580" fill="none" />
    <circle cx={500} cy={380} r={220} />
    <circle cx={330} cy={480} r={130} />
    <circle cx={670} cy={480} r={130} />
    {[
      [420, 330],
      [600, 300],
      [520, 450],
      [360, 500],
      [650, 500],
    ].map(([x, y]) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r={30} />
    ))}
    <line x1={150} y1={900} x2={850} y2={900} />
  </g>
);

const Flower = () => (
  <g {...outline}>
    <path d="M500 500 Q480 720 500 900" fill="none" />
    <path d="M495 720 Q380 640 330 700 Q400 780 495 760 Z" />
    <path d="M505 780 Q620 700 670 760 Q600 840 505 820 Z" />
    {Array.from({ length: 8 }, (_, i) => {
      const angle = (i / 8) * Math.PI * 2;
      const x = 500 + Math.cos(angle) * 150;
      const y = 340 + Math.sin(angle) * 150;
      return <ellipse key={i} cx={x} cy={y} rx={95} ry={60} transform={`rotate(${(angle * 180) / Math.PI} ${x} ${y})`} />;
    })}
    <circle cx={500} cy={340} r={90} />
  </g>
);

const UmbrellaRain = () => (
  <g {...outline}>
    <path d="M150 520 Q500 80 850 520 Q790 470 733 520 Q675 470 617 520 Q558 470 500 520 Q442 470 383 520 Q325 470 267 520 Q208 470 150 520 Z" />
    <path d="M500 520 L500 820 Q500 880 440 880 Q400 880 400 840" fill="none" />
    <path d="M500 150 L500 110" fill="none" />
    {[
      [200, 640],
      [300, 760],
      [700, 640],
      [800, 760],
      [620, 860],
      [180, 860],
    ].map(([x, y]) => (
      <path key={`${x}-${y}`} d={`M${x} ${y - 50} Q${x + 30} ${y} ${x} ${y + 20} Q${x - 30} ${y} ${x} ${y - 50} Z`} />
    ))}
  </g>
);

const HoneyJar = () => (
  <g {...outline}>
    <rect x={290} y={380} width={420} height={500} rx={70} />
    <rect x={250} y={290} width={500} height={110} rx={30} />
    <path d="M290 330 Q500 260 710 330" fill="none" />
    <rect x={370} y={540} width={260} height={180} rx={20} />
    <path d="M430 640 L460 590 L500 640 L540 590 L570 640" fill="none" />
    <path d="M640 290 L760 120" fill="none" />
    <ellipse cx={780} cy={100} rx={40} ry={28} />
    <path d="M300 420 Q330 470 310 520" fill="none" />
  </g>
);

const House = () => (
  <g {...outline}>
    <path d="M150 480 L500 170 L850 480 Z" />
    <rect x={220} y={480} width={560} height={400} />
    <rect x={430} y={640} width={140} height={240} rx={10} />
    <rect x={280} y={560} width={110} height={110} />
    <line x1={335} y1={560} x2={335} y2={670} />
    <rect x={610} y={560} width={110} height={110} />
    <line x1={665} y1={560} x2={665} y2={670} />
    <rect x={660} y={250} width={70} height={140} />
    <line x1={100} y1={880} x2={900} y2={880} />
  </g>
);

const SunAndCloud = () => (
  <g {...outline}>
    <circle cx={380} cy={360} r={150} />
    {Array.from({ length: 10 }, (_, i) => {
      const angle = (i / 10) * Math.PI * 2;
      return <line key={i} x1={380 + Math.cos(angle) * 190} y1={360 + Math.sin(angle) * 190} x2={380 + Math.cos(angle) * 260} y2={360 + Math.sin(angle) * 260} />;
    })}
    <path d="M330 760 Q300 620 440 620 Q480 520 600 560 Q720 500 770 620 Q880 630 860 760 Z" />
  </g>
);

const ART: Record<ColoringItem, React.FC> = {
  mosque: Mosque,
  'crescent-moon': CrescentMoon,
  'prayer-mat': PrayerMat,
  'quran-stand': QuranStand,
  tree: Tree,
  flower: Flower,
  'umbrella-rain': UmbrellaRain,
  'honey-jar': HoneyJar,
  house: House,
  'sun-and-cloud': SunAndCloud,
};

/** One colouring drawing scaled into a `size`×`size` square. */
export const ColoringArt: React.FC<{ item: ColoringItem; size: number }> = ({ item, size }) => {
  const Art = ART[item];
  return (
    <svg width={size} height={size} viewBox="0 0 1000 1000">
      <Art />
    </svg>
  );
};
