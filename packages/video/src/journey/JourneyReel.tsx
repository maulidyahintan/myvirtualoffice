import React from 'react';
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from 'remotion';
import { FPS } from '@kantor/shared/constants';
import { JOURNEY_BREATH_SECONDS, phraseAt, reelTimeline, subtitlePhrases, type JourneyBeat, type SubtitlePhrase } from '@kantor/shared/journey';
import { arabicFont } from '../theme';
import { JourneySky } from './JourneySky';
import { journeyColors, journeyDisplay, journeySans, journeySerif, journeyTextShadow } from './journeyTheme';
import { JourneySocials } from './JourneySocials';

export interface JourneyReelProps {
  beats: JourneyBeat[];
  /** Length of each beat's voice in seconds (null = not voiced yet, estimated). */
  seconds: (number | null)[];
  /** Subtitle lines per beat timed to its voice (from the pauses in the recording); spread evenly when absent. */
  phrases?: SubtitlePhrase[][];
  /** An illustration per beat (data URL), slowly animated behind the words; the sky alone when absent. */
  illustrations?: (string | null)[];
  handle: string;
  [key: string]: unknown;
}

const FADE_FRAMES = 10;
const PHRASE_FADE_FRAMES = 5;
const RISE_PX = 18;
const SIDE_MARGIN_PX = 80;
const PROGRESS_BAR_PX = 6;
const WATERMARK_TOP_PX = 1276;
const WATERMARK_OPACITY = 0.42;
const SUBTITLE_SIZE_PX = 48;
/** The verse's meaning under its Arabic, smaller than the spoken line so the two do not compete. */
const TRANSLATION_SIZE_PX = 34;
const HOOK_SUBTITLE_SIZE_PX = 58;
/** Words not yet spoken stay readable but dim, so the eye follows the voice. */
const UNSPOKEN_OPACITY = 0.38;
/** The illustration drifts and grows this much over its beat (Ken Burns), never still. */
const ILLUSTRATION_ZOOM = 0.08;
/** The hook's words stand as a big title from the very first frame, for viewers scrolling with the sound off. */
const HOOK_TITLE = { top: 250, height: 270, sizePx: 92, width: 920 } as const;
const ILLUSTRATION_DRIFT_PX = 40;

export const calculateJourneyReelMetadata: CalculateMetadataFunction<JourneyReelProps> = ({ props }) => ({
  durationInFrames: reelTimeline(props.beats, props.seconds, FPS).totalFrames,
});

/** Subtitle line with the words already spoken lit and the rest dimmed. */
const SpokenLine: React.FC<{ text: string; share: number }> = ({ text, share }) => {
  const words = text.split(/\s+/).filter(Boolean);
  const lit = Math.ceil(words.length * Math.min(1, Math.max(0, share)));
  return (
    <>
      {words.map((word, i) => (
        <span key={i} style={{ opacity: i < Math.max(1, lit) ? 1 : UNSPOKEN_OPACITY }}>
          {word}{' '}
        </span>
      ))}
    </>
  );
};

/** A beat's illustration, slowly zooming and drifting, darkened at the bottom so the words stay readable. */
const MovingIllustration: React.FC<{ src: string; progress: number; index: number; opacity: number }> = ({ src, progress, index, opacity }) => {
  const direction = index % 2 === 0 ? 1 : -1;
  const scale = 1.12 + ILLUSTRATION_ZOOM * progress;
  const drift = direction * ILLUSTRATION_DRIFT_PX * (progress - 0.5);
  return (
    <AbsoluteFill style={{ opacity }}>
      <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale}) translateX(${drift}px)` }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(27,33,64,0.15) 0%, rgba(27,33,64,0.25) 45%, rgba(27,33,64,0.78) 100%)' }} />
    </AbsoluteFill>
  );
};

const HookTitle: React.FC<{ text: string; opacity: number }> = ({ text, opacity }) => (
  <div
    style={{
      position: 'absolute', top: HOOK_TITLE.top, height: HOOK_TITLE.height, left: '50%', transform: 'translateX(-50%)', width: HOOK_TITLE.width,
      display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
      fontFamily: journeyDisplay, fontWeight: 600, fontSize: HOOK_TITLE.sizePx, lineHeight: 1.12,
      color: journeyColors.cream, textShadow: journeyTextShadow, opacity,
    }}
  >
    {text}
  </div>
);

const VerseHeader: React.FC<{ beat: JourneyBeat }> = ({ beat }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, marginBottom: 44 }}>
    {beat.arabic ? (
      <div dir="rtl" style={{ fontFamily: arabicFont, fontSize: 60, lineHeight: 1.8, color: journeyColors.cream }}>
        {beat.arabic}
      </div>
    ) : null}
    {beat.arabic && beat.translation ? (
      <div style={{ fontFamily: journeySerif, fontStyle: 'italic', fontWeight: 500, fontSize: TRANSLATION_SIZE_PX, lineHeight: 1.3, color: journeyColors.cream, opacity: 0.92 }}>
        {beat.translation}
      </div>
    ) : null}
    {beat.source ? <div style={{ fontFamily: journeySans, fontWeight: 700, fontSize: 32, color: journeyColors.gold, letterSpacing: 1 }}>{beat.source}</div> : null}
  </div>
);

/**
 * A tasnie.journey reel: over a slowly dawning sky (and the beat's illustration, when there is one) the words
 * actually spoken appear line by line with the voice, each word lighting up as it is said. Verses show their
 * Arabic, its meaning and source above the line. The voice is mixed in afterwards.
 */
export const JourneyReel: React.FC<JourneyReelProps> = ({ beats, seconds, phrases, illustrations, handle }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const { spans } = reelTimeline(beats, seconds, fps);
  const index = Math.max(0, spans.findLastIndex((span) => frame >= span.from));
  const beat = beats[index];
  const span = spans[index];
  const sky = <JourneySky frame={frame} durationInFrames={durationInFrames} width={width} height={height} />;
  if (!beat || !span) return sky;

  const isLast = index === beats.length - 1;
  const isHook = index === 0 && beat.kind === 'hook';
  const local = frame - span.from;
  const voiceSeconds = seconds[index] ?? span.frames / fps - JOURNEY_BREATH_SECONDS;
  const lines = phrases?.[index]?.length ? phrases[index] : subtitlePhrases(beat.narration, [], voiceSeconds);
  const now = local / fps;
  const lineIndex = phraseAt(lines, now);
  const line = lines[lineIndex];
  const lineShare = (now - line.start) / Math.max(0.001, line.end - line.start);
  const lineLocal = local - Math.round(line.start * fps);

  const fadeIn = isHook ? 1 : interpolate(local, [0, FADE_FRAMES], [0, 1], { extrapolateRight: 'clamp' });
  const fadeOut = isLast ? 1 : interpolate(local, [span.frames - FADE_FRAMES, span.frames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const lineIn = lineIndex === 0 ? 1 : interpolate(lineLocal, [0, PHRASE_FADE_FRAMES], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const illustration = illustrations?.[index];

  return (
    <AbsoluteFill>
      {sky}
      {illustration ? <MovingIllustration src={illustration} progress={local / span.frames} index={index} opacity={fadeIn * fadeOut} /> : null}
      {isHook && beat.onScreen.trim() ? <HookTitle text={beat.onScreen} opacity={fadeOut} /> : null}
      <div style={{ position: 'absolute', top: 0, left: 0, height: PROGRESS_BAR_PX, width: `${(frame / durationInFrames) * 100}%`, background: journeyColors.gold, opacity: 0.85 }} />
      <AbsoluteFill
        style={{
          justifyContent: illustration ? 'flex-end' : 'center',
          alignItems: 'center',
          padding: illustration ? `0 ${SIDE_MARGIN_PX}px 300px` : `0 ${SIDE_MARGIN_PX}px`,
          textAlign: 'center',
          color: journeyColors.cream,
          textShadow: journeyTextShadow,
          opacity: fadeIn * fadeOut,
        }}
      >
        {beat.kind === 'verse' || beat.source ? <VerseHeader beat={beat} /> : null}
        <div
          style={{
            fontFamily: journeySerif,
            fontWeight: beat.kind === 'hook' ? 700 : 500,
            fontSize: beat.kind === 'hook' ? HOOK_SUBTITLE_SIZE_PX : SUBTITLE_SIZE_PX,
            lineHeight: 1.3,
            opacity: lineIn,
            transform: `translateY(${(1 - lineIn) * RISE_PX}px)`,
          }}
        >
          <SpokenLine text={line.text} share={lineShare} />
        </div>
      </AbsoluteFill>
      {beat.kind === 'cta' ? (
        <div style={{ position: 'absolute', bottom: 130, width: '100%', opacity: interpolate(local, [FADE_FRAMES, FADE_FRAMES * 3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
          <JourneySocials />
        </div>
      ) : (
        // quiet watermark in the middle band, where cropping it would cut the words too (as in the Motlab reels)
        <div style={{ position: 'absolute', top: WATERMARK_TOP_PX, width: '100%', textAlign: 'center', fontFamily: journeySans, fontWeight: 500, fontSize: 24, color: journeyColors.cream, opacity: WATERMARK_OPACITY, letterSpacing: 1 }}>
          {handle}
        </div>
      )}
    </AbsoluteFill>
  );
};
