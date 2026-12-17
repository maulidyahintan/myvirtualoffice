// A caption specialist writes each platform's own caption for a tasnie.journey post (opening, search words,
// hashtags, YouTube title), so every platform gets the copy its audience and search reward. A platform whose caption
// breaks its limits keeps the caption derived from the script.
import { z } from 'zod';
import { captionProblems, getJourneyPost, platformCaption, updateJourneyPost, JOURNEY_PLATFORMS, JOURNEY_PLATFORM_LABEL, type JourneyPlatform, type JourneyPlatformCaption } from '@kantor/shared';
import { runAgent } from './run-agent.ts';

const CAPTION_MAX_TURNS = 3;

const captionFor = (platform: string) =>
  z.object({
    caption: z.string().describe(`${platform} caption without hashtags`),
    hashtags: z.array(z.string()).max(10).describe('without the # sign'),
  });

export const JourneyCaptionsSchema = z.object({
  instagram: captionFor('Instagram Reels'),
  tiktok: captionFor('TikTok'),
  youtube: captionFor('YouTube Shorts description').extend({ title: z.string().describe('Shorts title, at most 60 characters, without #Shorts') }),
  facebook: captionFor('Facebook Reels'),
  threads: captionFor('Threads post (stands alone without the video)'),
});

/** The written captions that each platform accepts, and why the others were left out. */
export function acceptedCaptions(written: Record<JourneyPlatform, JourneyPlatformCaption>, script: Parameters<typeof platformCaption>[1]): { captions: Partial<Record<JourneyPlatform, JourneyPlatformCaption>>; rejected: string[] } {
  const captions: Partial<Record<JourneyPlatform, JourneyPlatformCaption>> = {};
  const rejected: string[] = [];
  for (const platform of JOURNEY_PLATFORMS) {
    const problems = captionProblems(platform, platformCaption(platform, script, written[platform]));
    if (problems.length) rejected.push(`${JOURNEY_PLATFORM_LABEL[platform]}: ${problems.join('; ')}`);
    else captions[platform] = written[platform];
  }
  return { captions, rejected };
}

/** Have the caption specialist write every platform's caption for a written post, and keep the ones that fit. */
export async function writeJourneyCaptions(id: string): Promise<void> {
  const post = getJourneyPost(id);
  if (!post?.script) throw new Error(`Naskah journey ${id} belum ada`);
  const { script } = post;
  const written = await runAgent({
    peran: 'journey-caption',
    guide: 'journey',
    schema: JourneyCaptionsSchema,
    maxTurns: CAPTION_MAX_TURNS,
    prompt: [
      `Tema: ${post.idea.theme}`,
      `Judul: ${script.title}`,
      `Naskah (narasi per beat):\n${script.beats.map((b, i) => `${i + 1}. [${b.kind}] ${b.narration}`).join('\n')}`,
      `Dalil & sumber:\n${script.evidences.map((e) => `- ${e.text} (${e.source})`).join('\n')}`,
      `Caption umum yang sudah ada (jadikan bahan, jangan disalin mentah):\n${script.caption}`,
      'Tulis caption khusus untuk kelima platform.',
    ].join('\n\n'),
  });
  const { captions, rejected } = acceptedCaptions(written, script);
  updateJourneyPost(id, (p) => {
    p.captions = captions;
    const kept = Object.keys(captions).length;
    p.log.push({
      time: new Date().toISOString(),
      by: 'journey-caption',
      message: `Caption ditulis untuk ${kept} platform${rejected.length ? `; memakai caption umum untuk ${rejected.join(' | ')}` : ''}`,
    });
  });
}
