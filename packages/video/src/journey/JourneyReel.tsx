import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from 'remotion';
import { JOURNEY_BREATH_SECONDS, reelTimeline, revealedWords, voiceShare, type BeatSpan, type JourneyBeat } from '@kantor/shared/journey';
import { FPS } from '@kantor/shared/constants';
import { arabicFont } from '../theme';
import { JourneySky } from './JourneySky';
import { journeyColors, journeySans, journeySerif, journeyTextShadow } from './journeyTheme';

export interface JourneyReelProps {
  beats: JourneyBeat[];
  /** Length of each beat's voice in seconds (null = not voiced yet, estimated). */
  seconds: (number | null)[];
  handle: string;
  [key: string]: unknown;
}

const FADE_FRAMES = 10;
const RISE_PX = 24;
const SIDE_MARGIN_PX = 90;
const PROGRESS_BAR_PX = 6;

const FONT_SIZE: Record<JourneyBeat['kind'], number> = { hook: 86, feeling: 70, story: 66, verse: 56, step: 68, cta: 72 };

export const calculateJourneyReelMetadata: CalculateMetadataFunction<JourneyReelProps> = ({ props }) => ({
  durationInFrames: reelTimeline(props.beats, props.seconds, FPS).totalFrames,
});

/** The beat on screen at `frame`: the last one that has started. */
function currentBeat(spans: BeatSpan[], frame: number): number {
  const index = spans.findLastIndex((span) => frame >= span.from);
  return Math.max(0, index);
}

/** Words of the on-screen text, the ones not yet spoken kept in place but hidden so the layout never jumps. */
const RevealedText: React.FC<{ text: string; shown: number }> = ({ text, shown }) => (
  <>
    {text
      .split(/\s+/)
      .filter(Boolean)
      .map((word, i) => (
        <span key={i} style={{ opacity: i < shown ? 1 : 0, transition: 'none' }}>
          {word}{' '}
        </span>
      ))}
  </>
);

const VerseCard: React.FC<{ beat: JourneyBeat; shown: number }> = ({ beat, shown }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 36 }}>
    {beat.arabic ? (
      <div dir="rtl" style={{ fontFamily: arabicFont, fontSize: 64, lineHeight: 1.9, color: journeyColors.cream, textShadow: journeyTextShadow }}>
        {beat.arabic}
      </div>
    ) : null}
    <div style={{ fontFamily: journeySerif, fontStyle: 'italic', fontSize: FONT_SIZE.verse, lineHeight: 1.35 }}>
      <RevealedText text={`“${beat.onScreen}”`} shown={shown} />
    </div>
    {beat.source ? <div style={{ fontFamily: journeySans, fontWeight: 700, fontSize: 34, color: journeyColors.gold, letterSpacing: 1 }}>{beat.source}</div> : null}
  </div>
);

/**
 * A tasnie.journey reel: each beat's short text appears word by word with its voice over a slowly dawning sky,
 * verses as a card with the Arabic and its source, and the handle at the bottom. The voice is mixed in afterwards.
 */
export const JourneyReel: React.FC<JourneyReelProps> = ({ beats, seconds, handle }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const { spans } = reelTimeline(beats, seconds, fps);
  const index = currentBeat(spans, frame);
  const beat = beats[index];
  const span = spans[index];
  if (!beat || !span) return <JourneySky frame={frame} durationInFrames={durationInFrames} width={width} height={height} />;

  const isLast = index === beats.length - 1;
  const voiceFrames = seconds[index] ? seconds[index]! * fps : span.frames - JOURNEY_BREATH_SECONDS * fps;
  const shown = revealedWords(beat.kind === 'verse' ? `“${beat.onScreen}”` : beat.onScreen, voiceShare(frame, span, voiceFrames));
  const local = frame - span.from;
  const fadeIn = interpolate(local, [0, FADE_FRAMES], [0, 1], { extrapolateRight: 'clamp' });
  const fadeOut = isLast ? 1 : interpolate(local, [span.frames - FADE_FRAMES, span.frames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill>
      <JourneySky frame={frame} durationInFrames={durationInFrames} width={width} height={height} />
      <div style={{ position: 'absolute', top: 0, left: 0, height: PROGRESS_BAR_PX, width: `${(frame / durationInFrames) * 100}%`, background: journeyColors.gold, opacity: 0.85 }} />
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: `0 ${SIDE_MARGIN_PX}px`,
          textAlign: 'center',
          color: journeyColors.cream,
          textShadow: journeyTextShadow,
          opacity: fadeIn * fadeOut,
          transform: `translateY(${(1 - fadeIn) * RISE_PX}px)`,
        }}
      >
        {beat.kind === 'verse' ? (
          <VerseCard beat={beat} shown={shown} />
        ) : (
          <div style={{ fontFamily: journeySerif, fontWeight: beat.kind === 'hook' ? 700 : 500, fontSize: FONT_SIZE[beat.kind], lineHeight: 1.3 }}>
            <RevealedText text={beat.onScreen} shown={shown} />
          </div>
        )}
        {beat.kind === 'cta' ? (
          <div style={{ marginTop: 56, fontFamily: journeySans, fontWeight: 700, fontSize: 36, color: journeyColors.gold, letterSpacing: 2 }}>SIMPAN · KIRIM · AAMIIN</div>
        ) : null}
      </AbsoluteFill>
      <div style={{ position: 'absolute', bottom: 150, width: '100%', textAlign: 'center', fontFamily: journeySans, fontWeight: 500, fontSize: 34, color: journeyColors.muted, letterSpacing: 1 }}>
        {handle}
      </div>
    </AbsoluteFill>
  );
};
