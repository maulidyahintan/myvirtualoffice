import React from 'react';
import {
  AbsoluteFill,
  Html5Audio,
  interpolate,
  Sequence,
  staticFile,
  spring,
  useCurrentFrame,
  useVideoConfig,
  type CalculateMetadataFunction,
} from 'remotion';
import { getAudioData, getAudioDurationInSeconds } from '@remotion/media-utils';
import type { Background, BackgroundVideo, EpisodeVideoProps, MemorizationVideo } from '@kantor/shared/types';
import { CLOSING_BACKGROUND, OPENING_BACKGROUND } from '@kantor/shared/paintedBackgrounds';
import { FPS, FORMAT_SPEC, INTRO_MUSIC_GAIN } from '@kantor/shared/constants';
import { HOOK_SECONDS } from '@kantor/shared/shortsHook';
import { audibleSeconds, introMusicPlaybackRate, introOutroFrames, openingAndClosingFrames, sceneFrames, memorizationFrames, memorizationSegments, totalFrames } from '@kantor/shared/timing';
import { SceneView, stageStyle, clampCamera } from './SceneView';
import { VerseView } from './Memorization';
import { memorizationCheer } from './memorizationProgress';
import { Backdrop } from './backgrounds/Backdrop';
import { VideoBackdrop } from './backgrounds/VideoBackdrop';
import { CharacterFigure } from './characters/CharacterFigure';
import { ExpressionEffect } from './Effects';
import { Logo } from './brand/Logo';
import { titleFont, textFont, warna } from './theme';

/** Judul yang muncul kata per kata dengan pantulan. */
const JudulMemantul: React.FC<{ text: string; mulai: number }> = ({ text, mulai }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 26px', maxWidth: 1500 }}>
      {text.split(' ').map((k, i) => {
        const s = spring({ frame: frame - mulai - i * 4, fps, config: { damping: 9, stiffness: 160 } });
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              transform: `translateY(${(1 - s) * -120}px) rotate(${(1 - s) * (i % 2 ? 12 : -12) + Math.sin(frame / 15 + i) * 2}deg)`,
              opacity: Math.min(1, s * 2),
            }}
          >
            {k}
          </span>
        );
      })}
    </div>
  );
};

/** Panggung 1920x1080 yang otomatis dipotong pas untuk frame biasa maupun Shorts. */
const Panggung: React.FC<{ children: React.ReactNode; zoom?: number }> = ({ children, zoom = 1 }) => {
  const { width, height } = useVideoConfig();
  return <div style={stageStyle(clampCamera({ x: 975, y: 540, z: zoom }, width, height), width, height)}>{children}</div>;
};

/** The opening/closing place: its painted Motlab clip when the render has one, else the drawn place. */
const CardBackdrop: React.FC<{ id: Background; video?: BackgroundVideo }> = ({ id, video }) =>
  video ? <VideoBackdrop video={video} /> : <Backdrop id={id} />;

/** Posisi karakter di intro/outro: [kiri, tinggi] per karakter, beda untuk 16:9 dan 9:16. */
const SUSUNAN = {
  standard: { mother: [560, 640], mamas: [980, 440], mochi: [1280, 260] },
  // closing of a standard video: the family moves left, the right side is kept for the YouTube end screen
  standardEndScreen: { mother: [90, 600], mamas: [430, 420], mochi: [690, 250] },
  short: { mother: [690, 520], mamas: [960, 360], mochi: [1120, 200] },
} as const;

const Intro: React.FC<{ seriesName: string; title: string; durasi: number; backgroundVideo?: BackgroundVideo }> = ({ seriesName, title, durasi, backgroundVideo }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const vertikal = height > width;
  const a = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' });
  const zoom = interpolate(frame, [0, durasi], [1.08, 1]);
  const susun = SUSUNAN[vertikal ? 'short' : 'standard'];
  return (
    <AbsoluteFill>
      <Panggung zoom={zoom}>
        <CardBackdrop id={OPENING_BACKGROUND} video={backgroundVideo} />
        <div style={{ position: 'absolute', left: susun.mother[0], top: 980 - susun.mother[1] }}>
          <CharacterFigure id="mother" expression="happy" bicara={false} tinggi={susun.mother[1]} offset={20} lihatX={1} masuk={vertikal ? 'muncul' : 'kiri'} />
        </div>
        <div style={{ position: 'absolute', left: susun.mamas[0], top: 980 - susun.mamas[1] }}>
          <CharacterFigure id="mamas" expression="happy" bicara={false} tinggi={susun.mamas[1]} lambai masuk="muncul" />
        </div>
        <div style={{ position: 'absolute', left: susun.mochi[0], top: 980 - susun.mochi[1] }}>
          <CharacterFigure id="mochi" expression="happy" bicara={false} tinggi={susun.mochi[1]} offset={40} lihatX={-1} masuk={vertikal ? 'muncul' : 'kanan'} />
        </div>
      </Panggung>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: vertikal ? 170 : 50, paddingLeft: 40, paddingRight: 40 }}>
        <Logo tinggi={vertikal ? 64 : 70} animasi />
        {seriesName ? (
          <div
            style={{
              marginTop: 10,
              fontFamily: textFont,
              fontWeight: 800,
              fontSize: 36,
              color: '#2F6F5E',
              opacity: a,
              background: 'rgba(255,255,255,0.75)',
              padding: '4px 26px',
              borderRadius: 999,
            }}
          >
            {seriesName}
          </div>
        ) : null}
        <div
          style={{
            marginTop: 24,
            fontFamily: titleFont,
            fontWeight: 700,
            fontSize: vertikal ? 92 : 100,
            color: warna.teksGelap,
            textAlign: 'center',
            lineHeight: 1.1,
            WebkitTextStroke: '3px #ffffff',
            paintOrder: 'stroke',
          }}
        >
          <JudulMemantul text={title} mulai={vertikal ? 2 : 6} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const HOOK_POP_FRAMES = 8;
const HOOK_FADE_FRAMES = 10;

/** Teks hook besar di awal Shorts hafalan: Shorts tanpa kartu intro, jadi inilah yang menahan penonton. */
const HookBanner: React.FC<{ text: string; durasi: number }> = ({ text, durasi }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 180 }, durationInFrames: HOOK_POP_FRAMES * 2 });
  const hilang = interpolate(frame, [durasi - HOOK_FADE_FRAMES, durasi], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 300, paddingLeft: 50, paddingRight: 50, opacity: hilang }}>
      <div
        style={{
          fontFamily: titleFont,
          fontWeight: 700,
          fontSize: 76,
          lineHeight: 1.12,
          textAlign: 'center',
          color: '#fff',
          background: warna.mochiBelang,
          padding: '18px 36px',
          borderRadius: 36,
          boxShadow: '0 10px 0 rgba(0,0,0,0.18)',
          transform: `scale(${0.6 + pop * 0.4}) rotate(${(1 - pop) * -4}deg)`,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

/** Stars raining down behind the cheer at the end of a memorization video. */
const CHEER_STAR_COUNT = 18;
const CHEER_STAR_FALL_FRAMES = 70;
const CHEER_STAR_MARGIN_PX = 80;

const CheerStars: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {Array.from({ length: CHEER_STAR_COUNT }, (_, i) => {
        // spread evenly across the width, each star with its own delay and size (deterministic, so renders match)
        const x = ((i + 0.5) / CHEER_STAR_COUNT) * width + Math.sin(i * 7.3) * 30;
        const delay = (i * 5) % 30;
        // falls through the whole picture and starts again from the top, so the rain never piles up
        const fall = (((frame - delay) / CHEER_STAR_FALL_FRAMES) % 1) * (height + CHEER_STAR_MARGIN_PX * 2) - CHEER_STAR_MARGIN_PX;
        const size = 34 + ((i * 13) % 4) * 10;
        return (
          <div
            key={i}
            style={{ position: 'absolute', left: x, top: fall, fontSize: size, transform: `rotate(${(frame + i * 20) * 3}deg)`, opacity: frame > delay ? 1 : 0 }}
          >
            ⭐
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Where the owner places the YouTube end screen: two videos and the subscribe button (1920×1080). */
const END_SCREEN_VIDEO_SLOTS = [
  { left: 1060, top: 300 },
  { left: 1060, top: 640 },
] as const;
const END_SCREEN_VIDEO_SIZE = { width: 620, height: 300 };

/** Frames for the end screen: they look like part of the picture even before the owner fills them in. */
const EndScreenFrames: React.FC<{ appear: number }> = ({ appear }) => (
  <AbsoluteFill style={{ opacity: appear }}>
    {/* a calm panel behind the end screen, so the sky (moon, stars) does not run through it */}
    <div style={{ position: 'absolute', left: 1020, top: 170, width: 880, height: 820, borderRadius: 44, background: 'rgba(16,20,52,0.82)' }} />
    <div style={{ position: 'absolute', left: 1060, top: 200, width: 620, textAlign: 'center', fontFamily: textFont, fontWeight: 800, fontSize: 48, color: '#FFF3C4' }}>
      Tonton juga 👇
    </div>
    {END_SCREEN_VIDEO_SLOTS.map((slot, i) => (
      <div
        key={i}
        style={{
          position: 'absolute',
          ...slot,
          ...END_SCREEN_VIDEO_SIZE,
          borderRadius: 28,
          border: `5px solid ${warna.emas}`,
          background: 'rgba(255,255,255,0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 90,
          color: 'rgba(255,243,196,0.5)',
        }}
      >
        ▶
      </div>
    ))}
    <div
      style={{
        position: 'absolute',
        left: 1720,
        top: 470,
        width: 150,
        height: 150,
        borderRadius: 999,
        border: `5px solid ${warna.emas}`,
        background: 'rgba(255,255,255,0.08)',
      }}
    />
  </AbsoluteFill>
);

const Outro: React.FC<{ cheer?: { title: string; subtitle: string }; backgroundVideo?: BackgroundVideo }> = ({ cheer, backgroundVideo }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const vertikal = height > width;
  const a = interpolate(frame, [0, 15], [0, 1], { extrapolateRight: 'clamp' });
  const s = spring({ frame: frame - 8, fps, config: { damping: 8, stiffness: 120 } });
  const susun = SUSUNAN[vertikal ? 'short' : 'standardEndScreen'];
  return (
    <AbsoluteFill style={{ opacity: a }}>
      <Panggung>
        <CardBackdrop id={CLOSING_BACKGROUND} video={backgroundVideo} />
        <div style={{ position: 'absolute', left: susun.mother[0], top: 980 - susun.mother[1] }}>
          <CharacterFigure id="mother" expression="happy" bicara={false} tinggi={susun.mother[1]} offset={15} lambai masuk="ada" />
        </div>
        <div style={{ position: 'absolute', left: susun.mamas[0], top: 980 - susun.mamas[1] }}>
          <CharacterFigure id="mamas" expression="happy" bicara={false} tinggi={susun.mamas[1]} lambai masuk="ada" />
        </div>
        <div style={{ position: 'absolute', left: susun.mochi[0], top: 980 - susun.mochi[1] }}>
          <CharacterFigure id="mochi" expression="happy" bicara={false} tinggi={susun.mochi[1]} offset={40} masuk="ada" />
        </div>
        <ExpressionEffect expression="happy" x={vertikal ? 1000 : 560} y={520} />
      </Panggung>
      {cheer ? <CheerStars /> : null}
      {vertikal ? null : <EndScreenFrames appear={Math.min(1, s)} />}
      {/* in a standard video the text stays on the left half, clear of the end screen */}
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: vertikal ? 260 : 110, paddingRight: vertikal ? 0 : 880 }}>
        <div style={{ fontFamily: titleFont, fontWeight: 700, fontSize: 96, color: '#FFF3C4', transform: `scale(${s}) rotate(${Math.sin(frame / 14) * 2}deg)` }}>
          {cheer ? cheer.title : 'Sampai jumpa!'}
        </div>
        {cheer ? (
          <div style={{ fontFamily: textFont, fontWeight: 800, fontSize: vertikal ? 46 : 44, color: '#FFFFFF', marginTop: 16, opacity: s, textAlign: 'center', padding: '0 60px' }}>
            {cheer.subtitle}
          </div>
        ) : null}
        {vertikal ? (
          <div style={{ marginTop: 40, opacity: s }}>
            <Logo tinggi={60} />
          </div>
        ) : null}
      </AbsoluteFill>
      {vertikal ? null : (
        <div style={{ position: 'absolute', left: 60, bottom: 40, opacity: s }}>
          <Logo tinggi={56} />
        </div>
      )}
    </AbsoluteFill>
  );
};

/** Lama transisi antar adegan (frame). Adegan baru mulai menimpa adegan lama selama ini. */
const TRANSISI = 14;

/** Musik pembuka/penutup: masuk lembut, keluar pelan di akhir bagiannya. */
const MUSIC_FADE_IN_FRAMES = 6;
/** A track that is cut off fades out over one second; a sped-up track that ends on its own only needs a short fade. */
const MUSIC_FADE_OUT_FRAMES = FPS;
const SPED_UP_MUSIC_FADE_OUT_FRAMES = 6;

const Musik: React.FC<{ src: string; volume: number; durasi: number; playbackRate?: number }> = ({
  src,
  volume,
  durasi,
  playbackRate = 1,
}) => {
  const fadeOut = playbackRate > 1 ? SPED_UP_MUSIC_FADE_OUT_FRAMES : MUSIC_FADE_OUT_FRAMES;
  return (
    <Html5Audio
      src={staticFile(src)}
      playbackRate={playbackRate}
      volume={(f) =>
        volume *
        interpolate(f, [0, MUSIC_FADE_IN_FRAMES, durasi - fadeOut, durasi], [0, 1, 1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      }
    />
  );
};

/** Susun ayat memorization: tiap ayat jadi satu sequence berisi semua bacaan ulangnya. */
function kelompokHafalan(h: MemorizationVideo, frames: number[]) {
  const segmen = memorizationSegments(h.verses, h.repetitions);
  const total = frames.reduce((a, b) => a + b, 0);
  const grup = h.verses.map(() => ({ durasi: 0, mulaiBacaan: [] as number[] }));
  segmen.forEach((s, i) => {
    grup[s.verse].mulaiBacaan.push(grup[s.verse].durasi);
    grup[s.verse].durasi += frames[i] ?? FPS * 3;
  });
  return { grup, total };
}

export const Episode: React.FC<EpisodeVideoProps> = ({
  seriesName,
  title,
  scenes,
  audioFile,
  sceneFrames: sceneFrameCounts,
  format = 'standard',
  memorization,
  music,
  introFrame,
  outroFrame,
  introMusicRate = 1,
  hook,
  backgroundVideos,
}) => {
  const frames = sceneFrameCounts ?? (memorization ? memorizationFrames(memorization.verses, memorization.repetitions) : sceneFrames(scenes));
  const bawaan = introOutroFrames(format);
  const intro = introFrame ?? bawaan.intro;
  // an action sample clip has no closing (0 frames): nothing is drawn or played after the last scene
  const hasClosing = (outroFrame ?? bawaan.outro) > 0;
  const outro = (outroFrame ?? bawaan.outro) + TRANSISI;
  let mulai = intro;

  let isi: React.ReactNode;
  if (memorization) {
    const { grup, total } = kelompokHafalan(memorization, frames);
    const totalAyat = memorization.verses.filter((a) => a.number > 0).length;
    let lewat = 0;
    let keAyat = 0;
    isi = memorization.verses.map((a, i) => {
      const dari = mulai;
      const g = grup[i];
      mulai += g.durasi;
      if (a.number > 0) keAyat += 1;
      const progres: [number, number] = [lewat / total, (lewat + g.durasi) / total];
      lewat += g.durasi;
      return (
        <Sequence key={i} from={dari - TRANSISI} durationInFrames={g.durasi + TRANSISI} name={a.number ? `Ayat ${a.number}` : 'Basmalah'}>
          <VerseView
            verse={a}
            surahName={memorization.surahName}
            keAyat={keAyat}
            totalAyat={totalAyat}
            mulaiBacaan={g.mulaiBacaan}
            durasi={g.durasi + TRANSISI}
            transisi={TRANSISI}
            indeks={i}
            progres={progres}
          />
        </Sequence>
      );
    });
  } else {
    isi = scenes.map((a, i) => {
      const dari = mulai;
      mulai += frames[i];
      return (
        <Sequence key={i} from={dari - TRANSISI} durationInFrames={frames[i] + TRANSISI} name={`Adegan ${i + 1}`}>
          <SceneView
            data={a}
            durasi={frames[i] + TRANSISI}
            denganSubtitle
            indeks={i}
            sebelumnya={i > 0 && scenes[i - 1].type !== 'prayer' ? scenes[i - 1].characters : []}
            transisi={TRANSISI}
            latarBaru={i === 0 || scenes[i - 1].background !== a.background}
            backgroundVideo={backgroundVideos?.[a.background]}
          />
        </Sequence>
      );
    });
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      {/* Shorts have no intro (0 frames): a zero-length Sequence is invalid in Remotion */}
      {intro > 0 ? (
        <Sequence durationInFrames={intro} name="Intro">
          <Intro seriesName={seriesName} title={title} durasi={intro} backgroundVideo={backgroundVideos?.[OPENING_BACKGROUND]} />
        </Sequence>
      ) : null}

      {isi}

      {hook ? (
        <Sequence from={intro} durationInFrames={HOOK_SECONDS * FPS} name="Hook">
          <HookBanner text={hook} durasi={HOOK_SECONDS * FPS} />
        </Sequence>
      ) : null}

      {hasClosing ? (
        <Sequence from={mulai - TRANSISI} durationInFrames={outro} name="Outro">
          <Outro
            cheer={memorization ? memorizationCheer(memorization.surahName, memorization.verses.filter((v) => v.number > 0).length) : undefined}
            backgroundVideo={backgroundVideos?.[CLOSING_BACKGROUND]}
          />
        </Sequence>
      ) : null}

      {music?.intro && intro > 0 ? (
        <Sequence durationInFrames={intro} name="Musik pembuka">
          <Musik src={music.intro} volume={music.volume * INTRO_MUSIC_GAIN} durasi={intro} playbackRate={introMusicRate} />
        </Sequence>
      ) : null}
      {music?.outro && hasClosing ? (
        <Sequence from={mulai - TRANSISI} durationInFrames={outro} name="Musik penutup">
          <Musik src={music.outro} volume={music.volume} durasi={outro} />
        </Sequence>
      ) : null}

      {audioFile ? (
        <Sequence from={intro} name="Rekaman suara">
          <Html5Audio src={staticFile(audioFile)} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};

export const calculateEpisodeMetadata: CalculateMetadataFunction<EpisodeVideoProps> = async ({ props }) => {
  const durasiAudio = props.audioFile ? await getAudioDurationInSeconds(staticFile(props.audioFile)) : undefined;
  const sceneFrameCounts = props.memorization
    ? memorizationFrames(props.memorization.verses, props.memorization.repetitions, durasiAudio, props.memorization.segmentStarts)
    : sceneFrames(props.scenes, durasiAudio, props.sceneStarts);
  const format = props.format ?? 'standard';
  const detik = async (m?: string) => (m ? getAudioDurationInSeconds(staticFile(m)) : undefined);
  // trailing silence in the music file is not music: only the audible part is fitted into the opening
  const introMusic = props.music?.intro && !props.isActionPreview ? await getAudioData(staticFile(props.music.intro)) : undefined;
  const introMusicSeconds = introMusic ? audibleSeconds(introMusic.channelWaveforms, introMusic.sampleRate) : undefined;
  const { intro: introFrame, outro: outroFrame } = openingAndClosingFrames(
    format,
    introMusicSeconds,
    props.isActionPreview ? undefined : await detik(props.music?.outro),
    props.isActionPreview,
  );
  // the whole opening tune plays, sped up to fit, instead of being cut off at the end of the opening
  const introMusicRate = introMusicPlaybackRate(introMusicSeconds, introFrame);
  return {
    durationInFrames: totalFrames(sceneFrameCounts, format, introFrame, outroFrame),
    // ukuran video mengikuti format: 1920x1080 (biasa) atau 1080x1920 (Shorts)
    width: FORMAT_SPEC[format].width,
    height: FORMAT_SPEC[format].height,
    props: { ...props, sceneFrames: sceneFrameCounts, introFrame, outroFrame, introMusicRate },
  };
};
