import React from 'react';
import { journeySocialLines } from '@kantor/shared/journey';
import { journeyColors, journeySans, journeySerif, journeyTextShadow } from './journeyTheme';

const PLATFORM_SIZE_PX = 22;
const NAME_SIZE_PX = 32;

/** Where to follow tasnie.journey: each line the platforms (small, gold) over the account name, under a thin rule. */
export const JourneySocials: React.FC<{ scale?: number }> = ({ scale = 1 }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 * scale, textShadow: journeyTextShadow }}>
    <div style={{ width: 120 * scale, height: 2, background: journeyColors.gold, opacity: 0.7 }} />
    {journeySocialLines().map((line) => (
      <div key={line.name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 * scale }}>
        <div style={{ fontFamily: journeySans, fontWeight: 500, fontSize: PLATFORM_SIZE_PX * scale, letterSpacing: 3, color: journeyColors.gold }}>{line.platforms.toUpperCase()}</div>
        <div style={{ fontFamily: journeySerif, fontWeight: 500, fontSize: NAME_SIZE_PX * scale, color: journeyColors.cream }}>{line.name}</div>
      </div>
    ))}
  </div>
);
