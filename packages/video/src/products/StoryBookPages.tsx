// The full-colour fairy tale book: one scene drawn as an illustration (the video's scene engine, without
// subtitles), and the landscape A4 pages that put the illustrations behind large, easy-to-read text.
import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import type { IllustrationScene, ProductPageSpec } from '@kantor/shared/productContent';
import type { CharacterLooks, FaceStyle, Scene } from '@kantor/shared/types';
import { Logo } from '../brand/Logo';
import { SceneView } from '../SceneView';
import { arabicFont, textFont, titleFont, warna } from '../theme';

/** A4 landscape at 300 dpi (px). */
export const A4_LANDSCAPE = { width: 3508, height: 2480 } as const;
/** An illustration is a short scene; the still is taken late in it, once everyone stands in place. */
export const ILLUSTRATION_FRAMES = 150;
export const ILLUSTRATION_FRAME = 110;

const INK = warna.teksGelap;
const ACCENT = '#2F6F5E';
const SOFT = '#7A7383';

export type SceneIllustrationProps = {
  scene: IllustrationScene;
  characterLooks?: CharacterLooks;
  faceStyle?: FaceStyle;
};

/** One fairy tale illustration: the scene without subtitles, screen text or narration bubbles. */
export const SceneIllustration: React.FC<SceneIllustrationProps> = ({ scene }) => {
  const data: Scene = { type: 'story', speaker: 'narrator', narration: '', ...scene };
  return <SceneView data={data} durasi={ILLUSTRATION_FRAMES} denganSubtitle={false} latarBaru wideShot />;
};

export type StoryBookPageProps = {
  spec: ProductPageSpec;
  channelName: string;
  characterLooks?: CharacterLooks;
  faceStyle?: FaceStyle;
};

const FullBleed: React.FC<{ image?: string }> = ({ image }) =>
  image ? <Img src={image} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /> : <AbsoluteFill style={{ background: '#FFE9F0' }} />;

const TextBox: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div
    style={{
      position: 'absolute',
      left: 160,
      right: 160,
      bottom: 130,
      background: 'rgba(255, 251, 242, 0.94)',
      border: `10px solid ${warna.emas}`,
      borderRadius: 70,
      padding: '60px 90px',
      boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
      ...style,
    }}
  >
    {children}
  </div>
);

const PageNumber: React.FC<{ n: number }> = ({ n }) => (
  <div style={{ position: 'absolute', right: 90, top: 70, background: 'rgba(255,255,255,0.9)', borderRadius: 60, padding: '14px 40px', fontFamily: titleFont, fontSize: 70, color: SOFT }}>{n}</div>
);

/** One landscape page of the fairy tale book. */
export const StoryBookPage: React.FC<StoryBookPageProps> = ({ spec, channelName }) => {
  switch (spec.kind) {
    case 'fairyCover':
      return (
        <AbsoluteFill>
          <FullBleed image={spec.image} />
          <div style={{ position: 'absolute', left: 140, top: 110 }}>
            <Logo tinggi={240} />
          </div>
          <TextBox style={{ bottom: 200, textAlign: 'center' }}>
            <div style={{ fontFamily: textFont, fontSize: 80, color: SOFT }}>
              {spec.series} · Jilid {spec.volume}
            </div>
            <div style={{ fontFamily: titleFont, fontWeight: 700, fontSize: 190, color: ACCENT, lineHeight: 1.1, marginTop: 20 }}>{spec.theme}</div>
            <div style={{ fontFamily: textFont, fontSize: 64, color: INK, marginTop: 30 }}>Kumpulan dongeng islami bergambar · {channelName}</div>
          </TextBox>
        </AbsoluteFill>
      );
    case 'fairyContents':
      return (
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, #FFF6E4 0%, #FFE0EA 100%)', padding: '200px 300px' }}>
          <div style={{ fontFamily: titleFont, fontWeight: 700, fontSize: 150, color: ACCENT }}>Daftar Dongeng</div>
          {spec.titles.map((title, i) => (
            <div key={title} style={{ fontFamily: textFont, fontSize: 100, color: INK, marginTop: 70, display: 'flex', gap: 50 }}>
              <span style={{ color: warna.emas, fontWeight: 700 }}>{i + 1}.</span>
              <span>{title}</span>
            </div>
          ))}
        </AbsoluteFill>
      );
    case 'fairyStoryTitle':
      return (
        <AbsoluteFill>
          <FullBleed image={spec.image} />
          <TextBox style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: textFont, fontSize: 80, color: SOFT }}>Dongeng {spec.number}</div>
            <div style={{ fontFamily: titleFont, fontWeight: 700, fontSize: 170, color: ACCENT, lineHeight: 1.1, marginTop: 10 }}>{spec.title}</div>
          </TextBox>
        </AbsoluteFill>
      );
    case 'fairyPage':
      return (
        <AbsoluteFill>
          <FullBleed image={spec.image} />
          <PageNumber n={spec.pageNumber} />
          <TextBox>
            <div style={{ fontFamily: textFont, fontWeight: 700, fontSize: 112, lineHeight: 1.45, color: INK, textAlign: 'center' }}>{spec.text}</div>
          </TextBox>
        </AbsoluteFill>
      );
    case 'fairyLesson':
      return (
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, #FFF6E4 0%, #E7F4EC 100%)', alignItems: 'center', padding: '170px 260px' }}>
          <div style={{ fontFamily: titleFont, fontWeight: 700, fontSize: 130, color: ACCENT }}>Hikmah dari “{spec.title}”</div>
          <div style={{ background: warna.kartu, border: `12px solid ${warna.emas}`, borderRadius: 70, padding: '70px 110px', marginTop: 70, width: '100%', textAlign: 'center' }}>
            {spec.lesson.arabic ? (
              <div dir="rtl" style={{ fontFamily: arabicFont, fontSize: 150, lineHeight: 1.7, color: INK, fontWeight: 700 }}>
                {spec.lesson.arabic}
              </div>
            ) : null}
            {spec.lesson.latin ? <div style={{ fontFamily: textFont, fontStyle: 'italic', fontSize: 70, color: SOFT, marginTop: 20 }}>{spec.lesson.latin}</div> : null}
            <div style={{ fontFamily: textFont, fontWeight: 700, fontSize: 84, color: ACCENT, marginTop: 30 }}>“{spec.lesson.meaning}”</div>
            <div style={{ fontFamily: textFont, fontSize: 56, color: SOFT, marginTop: 24 }}>{spec.lesson.source}</div>
          </div>
          <div style={{ fontFamily: textFont, fontSize: 90, color: INK, marginTop: 80, textAlign: 'center' }}>⭐ {spec.moral}</div>
        </AbsoluteFill>
      );
    default:
      // the portrait pages are drawn by ProductPage
      return null;
  }
};
