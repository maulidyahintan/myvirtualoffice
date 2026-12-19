// A caption specialist writes each platform's own captions for a tasnie.journey post: one for the reel on the four
// video platforms and one for the carousel on all five (opening, search words, hashtags, titles), so every platform
// gets the copy its audience and search reward. A caption that breaks its platform's limits is left out and the one
// derived from the script is used instead.
import { z } from 'zod';
import {
  captionProblems,
  carouselCaption,
  carouselCaptionProblems,
  getJourneyPost,
  platformCaption,
  updateJourneyPost,
  JOURNEY_CAROUSEL_LABEL,
  JOURNEY_CAROUSEL_PLATFORMS,
  JOURNEY_PLATFORM_LABEL,
  JOURNEY_REEL_PLATFORMS,
  type JourneyCarouselPlatform,
  type JourneyPlatformCaption,
  type JourneyReelPlatform,
  type JourneyScript,
} from '@kantor/shared';
import { runAgent } from './run-agent.ts';

const CAPTION_MAX_TURNS = 3;

const captionFor = (where: string) =>
  z.object({
    caption: z.string().describe(`${where} caption without hashtags`),
    hashtags: z.array(z.string()).max(10).describe('without the # sign, most relevant first'),
  });

export const JourneyCaptionsSchema = z.object({
  keywords: z
    .object({
      main: z.string().describe('the one phrase people type in search for this post, in everyday Indonesian'),
      related: z.array(z.string()).max(5).describe('other phrases people search for the same need'),
    })
    .describe('decided first; every caption below is built on these'),
  reel: z.object({
    instagram: captionFor('Instagram Reels'),
    tiktok: captionFor('TikTok video'),
    youtube: captionFor('YouTube Shorts description').extend({ title: z.string().describe('Shorts title, at most 60 characters, without #Shorts') }),
    facebook: captionFor('Facebook Reels'),
  }),
  carousel: z.object({
    instagram: captionFor('Instagram carousel'),
    facebook: captionFor('Facebook photo album'),
    tiktok: captionFor('TikTok Photo Mode').extend({ title: z.string().describe('Photo Mode title, at most 60 characters') }),
    threads: captionFor('Threads carousel (stands alone, invites replies)'),
    youtube: captionFor('YouTube community post with the slides'),
  }),
});
type WrittenCaptions = z.infer<typeof JourneyCaptionsSchema>;

interface Accepted<P extends string> {
  captions: Partial<Record<P, JourneyPlatformCaption>>;
  rejected: string[];
}

/** The written captions each platform accepts, and why the others were left out. */
function accept<P extends string>(
  platforms: readonly P[],
  written: Record<P, JourneyPlatformCaption>,
  problemsOf: (platform: P, caption: JourneyPlatformCaption) => string[],
): Accepted<P> {
  const captions: Partial<Record<P, JourneyPlatformCaption>> = {};
  const rejected: string[] = [];
  for (const platform of platforms) {
    const problems = problemsOf(platform, written[platform]);
    if (problems.length) rejected.push(problems.join('; '));
    else captions[platform] = written[platform];
  }
  return { captions, rejected };
}

/** The written reel and carousel captions that their platforms accept, and why the others were left out. */
export function acceptedCaptions(written: Pick<WrittenCaptions, 'reel' | 'carousel'>, script: Pick<JourneyScript, 'caption' | 'hashtags' | 'shortTitle'>) {
  const reel = accept<JourneyReelPlatform>(JOURNEY_REEL_PLATFORMS, written.reel, (p, c) => captionProblems(p, platformCaption(p, script, c)));
  const carousel = accept<JourneyCarouselPlatform>(JOURNEY_CAROUSEL_PLATFORMS, written.carousel, (p, c) => carouselCaptionProblems(p, carouselCaption(p, script, c)));
  return { reel: reel.captions, carousel: carousel.captions, rejected: [...reel.rejected, ...carousel.rejected] };
}

/** What the specialist reads: the idea, the narration, the slides and the sources. */
function captionBrief(theme: string, script: JourneyScript): string {
  return [
    `Tema: ${theme}`,
    `Judul: ${script.title}`,
    `Naskah reel (narasi per beat):\n${script.beats.map((b, i) => `${i + 1}. [${b.kind}] ${b.narration}${b.source ? ` (${b.source})` : ''}`).join('\n')}`,
    `Slide carousel:\n${script.slides.map((s, i) => `${i + 1}. [${s.kind}] ${[s.title, s.body, s.source].filter(Boolean).join(' · ')}`).join('\n')}`,
    `Dalil & sumber:\n${script.evidences.map((e) => `- ${e.text} (${e.source})`).join('\n')}`,
    `Caption umum yang sudah ada (jadikan bahan, jangan disalin mentah):\n${script.caption}`,
    `Tulis kata kunci dulu, lalu caption reel untuk ${JOURNEY_REEL_PLATFORMS.map((p) => JOURNEY_PLATFORM_LABEL[p]).join(', ')} dan caption carousel untuk ${JOURNEY_CAROUSEL_PLATFORMS.map((p) => JOURNEY_CAROUSEL_LABEL[p]).join(', ')}.`,
  ].join('\n\n');
}

/** Have the caption specialist write every reel and carousel caption for a written post, and keep the ones that fit. */
export async function writeJourneyCaptions(id: string): Promise<void> {
  const post = getJourneyPost(id);
  if (!post?.script) throw new Error(`Naskah journey ${id} belum ada`);
  const { script } = post;
  const written = await runAgent({
    peran: 'journey-caption',
    guide: 'journey',
    schema: JourneyCaptionsSchema,
    maxTurns: CAPTION_MAX_TURNS,
    prompt: captionBrief(post.idea.theme, script),
  });
  const { reel, carousel, rejected } = acceptedCaptions(written, script);
  updateJourneyPost(id, (p) => {
    p.captions = reel;
    p.carouselCaptions = carousel;
    const kept = Object.keys(reel).length + Object.keys(carousel).length;
    p.log.push({
      time: new Date().toISOString(),
      by: 'journey-caption',
      message: `Caption ditulis: ${kept} dari 9 (kata kunci: ${written.keywords.main})${rejected.length ? `; memakai caption umum untuk ${rejected.join(' | ')}` : ''}`,
    });
  });
}
