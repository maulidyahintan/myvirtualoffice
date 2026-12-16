import React from 'react';
import { AbsoluteFill, interpolate, random } from 'remotion';
import { journeyColors } from './journeyTheme';

const PARTICLES = 36;
const PARTICLE_DRIFT_PX_PER_FRAME = 0.35;
const GLOW_BREATH_FRAMES = 240;

/**
 * A calm sky that slowly brightens from dusk towards dawn over the reel, with a breathing glow and drifting
 * specks of light. No living beings, no symbols: it only carries the words.
 */
export const JourneySky: React.FC<{ frame: number; durationInFrames: number; width: number; height: number }> = ({ frame, durationInFrames, width, height }) => {
  const dawn = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], { extrapolateRight: 'clamp' });
  const breath = (Math.sin((frame / GLOW_BREATH_FRAMES) * Math.PI * 2) + 1) / 2;
  const glowY = interpolate(dawn, [0, 1], [96, 78]);
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${journeyColors.night} 0%, ${journeyColors.dusk} ${interpolate(dawn, [0, 1], [55, 40])}%, ${journeyColors.dawn} 100%)`,
      }}
    >
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 70% 38% at 50% ${glowY}%, ${journeyColors.glow} 0%, rgba(241,207,160,0) 70%)`,
          opacity: 0.35 + 0.25 * dawn + 0.1 * breath,
        }}
      />
      {Array.from({ length: PARTICLES }, (_, i) => {
        const x = random(`x${i}`) * width;
        const startY = random(`y${i}`) * height;
        const size = 2 + random(`s${i}`) * 4;
        const y = (startY - frame * PARTICLE_DRIFT_PX_PER_FRAME * (0.5 + random(`v${i}`)) + height) % height;
        const twinkle = 0.25 + 0.55 * ((Math.sin(frame / (20 + random(`t${i}`) * 40) + i) + 1) / 2);
        return (
          <div
            key={i}
            style={{ position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', background: journeyColors.cream, opacity: twinkle, filter: 'blur(0.6px)' }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
