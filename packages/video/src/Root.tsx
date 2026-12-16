import React from 'react';
import { Composition, Still } from 'remotion';
import { FPS } from '@kantor/shared/constants';
import { COMPILATION_BRIDGE_SECONDS } from '@kantor/shared/compilationBridge';
import { CompilationBridge } from './CompilationBridge';
import { Episode, calculateEpisodeMetadata } from './Episode';
import { Thumbnail } from './Thumbnail';
import { PROTOTYPE_3D_DURATION, Prototype3D } from './Prototype3D';
import { Avatar, AvatarMoon, Banner, FacebookCover, IkonStill, LogoStill } from './brand/Branding';
import { LogoAnimasi } from './brand/LogoAnimasi';
import { withLooks } from './characters/looks';
import { COVER_SIZE, ProductCover, ProductPage, type ProductCoverProps, type ProductPageProps } from './products/ProductPages';
import { A4 } from './products/pageLayout';
import { A4_LANDSCAPE, ILLUSTRATION_FRAMES, SceneIllustration, StoryBookPage, type SceneIllustrationProps, type StoryBookPageProps } from './products/StoryBookPages';

const SAMPLE_ILLUSTRATION: SceneIllustrationProps = { scene: { background: 'garden', characters: ['mamas', 'mother'], expression: 'happy' } };
const SAMPLE_STORY_PAGE: StoryBookPageProps = { channelName: 'Tasnie Channel', spec: { kind: 'fairyPage', text: 'Mamas menyiram bunga bersama Ibu.', pageNumber: 1 } };

const SAMPLE_PRODUCT_PAGE: ProductPageProps = {
  productTitle: 'Contoh worksheet',
  channelName: 'Tasnie Channel',
  spec: { kind: 'worksheet', page: { type: 'coloring', title: 'Mewarnai masjid', item: 'mosque', caption: 'Warnai masjid tempat kita shalat berjamaah' } },
};
const SAMPLE_PRODUCT_COVER: ProductCoverProps = { title: 'Contoh produk', typeLabel: 'Worksheet', points: ['Siap cetak A4'] };
import { sampleEpisode, sampleMemorization, sampleShort, sampleThumbnail } from './samples';
import { JourneyReel, calculateJourneyReelMetadata } from './journey/JourneyReel';
import { JOURNEY_SLIDE_SIZE, JourneySlide } from './journey/JourneySlide';
import { sampleJourneyReel, sampleJourneySlide } from './journey/journeySamples';

// characters use the colors from the props' characterLooks (Settings → Karakter)
const EpisodeDenganWarna = withLooks(Episode);
const ThumbnailDenganWarna = withLooks(Thumbnail);
const ProductPageWithLooks = withLooks(ProductPage);
const ProductCoverWithLooks = withLooks(ProductCover);
const SceneIllustrationWithLooks = withLooks(SceneIllustration);
const StoryBookPageWithLooks = withLooks(StoryBookPage);

export const Root: React.FC = () => (
  <>
    <Composition
      id="Episode"
      component={EpisodeDenganWarna}
      width={1920}
      height={1080}
      fps={FPS}
      durationInFrames={300}
      defaultProps={sampleEpisode}
      calculateMetadata={calculateEpisodeMetadata}
    />
    {/* pratinjau YouTube Shorts (komposisi yang sama, ukuran mengikuti props.format) */}
    <Composition
      id="Short"
      component={EpisodeDenganWarna}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={300}
      defaultProps={sampleShort}
      calculateMetadata={calculateEpisodeMetadata}
    />
    <Composition
      id="Hafalan"
      component={EpisodeDenganWarna}
      width={1920}
      height={1080}
      fps={FPS}
      durationInFrames={300}
      defaultProps={sampleMemorization}
      calculateMetadata={calculateEpisodeMetadata}
    />
    {/* kartu "Setelah ini" di antara video kompilasi */}
    <Composition
      id="Jembatan"
      component={CompilationBridge}
      width={1920}
      height={1080}
      fps={FPS}
      durationInFrames={COMPILATION_BRIDGE_SECONDS * FPS}
      defaultProps={{ nextTitle: 'Takut Gelap? Ingat Allah Tidak Pernah Tidur', position: 3, total: 6 }}
    />
    {/* prototipe tokoh 3D */}
    <Composition id="Prototipe3D" component={Prototype3D} width={1920} height={1080} fps={FPS} durationInFrames={PROTOTYPE_3D_DURATION} />
    <Still id="Thumbnail" component={ThumbnailDenganWarna} width={1280} height={720} defaultProps={sampleThumbnail} />
    {/* digital products: printable A4 pages and the marketplace cover */}
    <Still id="ProductPage" component={ProductPageWithLooks} width={A4.width} height={A4.height} defaultProps={SAMPLE_PRODUCT_PAGE} />
    <Still id="ProductCover" component={ProductCoverWithLooks} width={COVER_SIZE} height={COVER_SIZE} defaultProps={SAMPLE_PRODUCT_COVER} />
    <Composition
      id="SceneIllustration"
      component={SceneIllustrationWithLooks}
      width={1920}
      height={1080}
      fps={FPS}
      durationInFrames={ILLUSTRATION_FRAMES}
      defaultProps={SAMPLE_ILLUSTRATION}
    />
    <Still id="StoryBookPage" component={StoryBookPageWithLooks} width={A4_LANDSCAPE.width} height={A4_LANDSCAPE.height} defaultProps={SAMPLE_STORY_PAGE} />
    {/* tasnie.journey: 9:16 reel (voice mixed in afterwards) and 4:5 carousel slides */}
    <Composition
      id="JourneyReel"
      component={JourneyReel}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={300}
      defaultProps={sampleJourneyReel}
      calculateMetadata={calculateJourneyReelMetadata}
    />
    <Still id="JourneySlide" component={JourneySlide} width={JOURNEY_SLIDE_SIZE.width} height={JOURNEY_SLIDE_SIZE.height} defaultProps={sampleJourneySlide} />
    {/* branding channel */}
    <Composition id="LogoAnimasi" component={LogoAnimasi} width={1920} height={1080} fps={FPS} durationInFrames={FPS * 3} />
    <Still id="Logo" component={LogoStill} width={1600} height={600} />
    <Still id="LogoIkon" component={IkonStill} width={1000} height={1000} />
    <Still id="Avatar" component={Avatar} width={800} height={800} />
    <Still id="AvatarBulan" component={AvatarMoon} width={800} height={800} />
    <Still id="Banner" component={Banner} width={2560} height={1440} />
    <Still id="SampulFacebook" component={FacebookCover} width={1640} height={624} />
  </>
);
