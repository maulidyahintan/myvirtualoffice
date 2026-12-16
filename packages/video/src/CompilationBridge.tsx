import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CompilationBridgeProps } from '@kantor/shared/compilationBridge';
import { AmbienceLayer, Backdrop } from './backgrounds/Backdrop';
import { Logo } from './brand/Logo';
import { textFont, titleFont, warna } from './theme';

/** Frames the card takes to fade out at its end, into the next video. */
const FADE_OUT_FRAMES = 10;
/** Dots are drawn only for short lists; longer compilations show "3 / 12". */
const MAX_PROGRESS_DOTS = 12;

/** Which videos are done, which one comes next, and which are still to come. */
const ProgressDots: React.FC<{ position: number; total: number }> = ({ position, total }) => (
  <div style={{ display: 'flex', gap: 14, justifyContent: 'center' }}>
    {Array.from({ length: total }, (_, i) => (
      <div
        key={i}
        style={{
          width: i + 1 === position ? 40 : 22,
          height: 22,
          borderRadius: 99,
          background: i + 1 <= position ? warna.emas : 'rgba(255,255,255,0.35)',
        }}
      />
    ))}
  </div>
);

/** "Setelah ini: …" between two videos of a compilation: no characters and no voice, so it stays faceless. */
export const CompilationBridge: React.FC<CompilationBridgeProps> = ({ nextTitle, position, total }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 12, stiffness: 140 } });
  const title = spring({ frame: frame - 6, fps, config: { damping: 10, stiffness: 120 } });
  const fade = interpolate(frame, [durationInFrames - FADE_OUT_FRAMES, durationInFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <AbsoluteFill style={{ opacity: fade }}>
        <Backdrop id="night-sky" />
        <AmbienceLayer moods={['stars']} />
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: 36, padding: '0 160px' }}>
          <div
            style={{
              fontFamily: textFont,
              fontWeight: 800,
              fontSize: 46,
              color: '#2F6F5E',
              background: 'rgba(255,255,255,0.9)',
              padding: '10px 36px',
              borderRadius: 999,
              transform: `scale(${enter})`,
            }}
          >
            ✨ Setelah ini
          </div>
          <div
            style={{
              fontFamily: titleFont,
              fontWeight: 700,
              fontSize: 84,
              lineHeight: 1.15,
              color: '#FFF3C4',
              textAlign: 'center',
              opacity: title,
              transform: `translateY(${(1 - title) * 40}px)`,
            }}
          >
            {nextTitle}
          </div>
          {total <= MAX_PROGRESS_DOTS ? (
            <ProgressDots position={position} total={total} />
          ) : (
            <div style={{ fontFamily: textFont, fontWeight: 800, fontSize: 40, color: '#FFFFFF' }}>
              {position} / {total}
            </div>
          )}
        </AbsoluteFill>
        <div style={{ position: 'absolute', left: 60, bottom: 40, opacity: enter }}>
          <Logo tinggi={56} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
