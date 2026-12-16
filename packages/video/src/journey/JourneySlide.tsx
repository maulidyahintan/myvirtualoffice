import React from 'react';
import { AbsoluteFill } from 'remotion';
import type { JourneySlide as Slide } from '@kantor/shared/journey';
import { arabicFont } from '../theme';
import { JourneySky } from './JourneySky';
import { journeyColors, journeySans, journeySerif, journeyTextShadow } from './journeyTheme';
import { JourneySocials } from './JourneySocials';

export const JOURNEY_SLIDE_SIZE = { width: 1080, height: 1350 } as const;

export interface JourneySlideProps {
  slide: Slide;
  /** 1-based position in the carousel. */
  position: number;
  total: number;
  handle: string;
  [key: string]: unknown;
}

const SIDE_MARGIN_PX = 100;
/** Each slide shows the sky a little further towards dawn, so swiping feels like moving forward. */
const SKY_FRAMES_PER_SLIDE = 120;
const SKY_TOTAL_FRAMES = 1200;
const SLIDE_SOCIALS_SCALE = 0.85;

const BODY_SIZE: Record<Slide['kind'], number> = { cover: 64, body: 42, verse: 38, cta: 46 };

/** One 4:5 carousel slide of a tasnie.journey post, in the same look as its reel. */
export const JourneySlide: React.FC<JourneySlideProps> = ({ slide, position, total, handle }) => (
  <AbsoluteFill>
    <JourneySky frame={(position - 1) * SKY_FRAMES_PER_SLIDE} durationInFrames={SKY_TOTAL_FRAMES} width={JOURNEY_SLIDE_SIZE.width} height={JOURNEY_SLIDE_SIZE.height} />
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: `0 ${SIDE_MARGIN_PX}px`, textAlign: 'center', color: journeyColors.cream, textShadow: journeyTextShadow, gap: 40 }}>
      {slide.title ? <div style={{ fontFamily: journeySans, fontWeight: 700, fontSize: 28, letterSpacing: 3, color: journeyColors.gold, textTransform: 'uppercase' }}>{slide.title}</div> : null}
      {slide.arabic ? (
        <div dir="rtl" style={{ fontFamily: arabicFont, fontSize: 46, lineHeight: 1.9 }}>
          {slide.arabic}
        </div>
      ) : null}
      <div
        style={{
          fontFamily: journeySerif,
          fontWeight: slide.kind === 'cover' ? 700 : 500,
          fontStyle: slide.kind === 'verse' ? 'italic' : 'normal',
          fontSize: BODY_SIZE[slide.kind],
          lineHeight: 1.4,
          whiteSpace: 'pre-line',
        }}
      >
        {slide.body}
      </div>
      {slide.source ? <div style={{ fontFamily: journeySans, fontWeight: 700, fontSize: 26, color: journeyColors.gold }}>{slide.source}</div> : null}
      {slide.kind === 'cta' ? <JourneySocials scale={SLIDE_SOCIALS_SCALE} /> : null}
    </AbsoluteFill>
    <div style={{ position: 'absolute', bottom: 64, left: SIDE_MARGIN_PX, right: SIDE_MARGIN_PX, display: 'flex', justifyContent: 'space-between', fontFamily: journeySans, fontWeight: 500, fontSize: 24, color: journeyColors.muted }}>
      <span>{handle}</span>
      <span>{slide.kind === 'cover' ? 'geser →' : `${position}/${total}`}</span>
    </div>
  </AbsoluteFill>
);
