// Sharing a long tasnie.journey video by hand: the whole video on the Facebook Page and, at the same moment, a clip
// of it as an Instagram and a TikTok story that sends viewers to YouTube. Pure: the times and the texts to paste.
import { isLongJourney, JOURNEY_YOUTUBE_CHANNEL, platformCaption, type JourneyPost, type PlatformCaption } from './journey.ts';
import { addLocalDays } from './journeyPlanning.ts';

/** Half an hour after the video goes live on YouTube, so the link in the stories already works. */
export const JOURNEY_LONG_SHARE_TIME = '16:30';
/** How many days ahead the search for a free day looks. */
const SHARE_SEARCH_DAYS = 365;

/** Where a long video is shared by hand: the whole video on Facebook, and a clip as a story on each platform. */
export const LONG_SHARE_TARGETS = ['facebook', 'facebookStory', 'instagram', 'tiktok'] as const;
export type LongShareTarget = (typeof LONG_SHARE_TARGETS)[number];
export type LongStoryTarget = Exclude<LongShareTarget, 'facebook'>;

export const LONG_SHARE_LABEL: Record<LongShareTarget, string> = {
  facebook: 'Facebook (video panjang)',
  facebookStory: 'Story Facebook (cuplikan)',
  instagram: 'Story Instagram (cuplikan)',
  tiktok: 'Story TikTok (cuplikan)',
};

/** Whether a long video is shared on one of its targets. */
export const isLongSharedOn = (post: Pick<JourneyPost, 'posted' | 'facebookStory'>, target: LongShareTarget): boolean =>
  Boolean(target === 'facebookStory' ? post.facebookStory : post.posted?.[target]);

/** Where an approved post stands on the schedule: before its YouTube time, or past it as a reel or a long video. */
export type AiringState = 'scheduled' | 'airedReel' | 'airedLong';

/** The schedule follows YouTube's time only; what is still to be posted by hand shows in the platform icons. */
export function airingState(post: Pick<JourneyPost, 'format' | 'scheduledFor'>, nowLocal: string): AiringState {
  if (!post.scheduledFor || post.scheduledFor > nowLocal) return 'scheduled';
  return isLongJourney(post) ? 'airedLong' : 'airedReel';
}

type SharedPost = Pick<JourneyPost, 'id' | 'status' | 'format' | 'scheduledFor' | 'longShareAt'>;

/** When a long video is shared by hand, local "YYYY-MM-DDTHH:MM"; undefined before it has a YouTube slot. */
export function longShareTime(post: Pick<JourneyPost, 'scheduledFor' | 'longShareAt'>): string | undefined {
  return post.longShareAt ?? (post.scheduledFor ? `${post.scheduledFor.slice(0, 10)}T${JOURNEY_LONG_SHARE_TIME}` : undefined);
}

/**
 * The moment to share a long video at, one a day: its own day's when that is still ahead and free, else the next
 * free day (a video already live before, or uploaded late).
 */
export function freeLongShareTime(post: SharedPost, posts: readonly SharedPost[], nowLocal: string): string | undefined {
  const own = longShareTime(post);
  if (!own) return undefined;
  const isApproved = (p: SharedPost) => p.status === 'ready' || p.status === 'posted';
  const held = new Set(posts.filter((p) => isLongJourney(p) && p.id !== post.id && isApproved(p)).map(longShareTime));
  const from = own > nowLocal ? own.slice(0, 10) : nowLocal.slice(0, 10);
  for (let day = 0; day < SHARE_SEARCH_DAYS; day++) {
    const at = `${addLocalDays(from, day)}T${JOURNEY_LONG_SHARE_TIME}`;
    if (at > nowLocal && !held.has(at)) return at;
  }
  return undefined;
}

/** A long video's title for viewers: the YouTube title without the Shorts tag. */
export function longVideoTitle(post: Pick<JourneyPost, 'script' | 'captions'>): string {
  return (post.captions?.youtube?.title?.trim() || post.script?.shortTitle || '').replace(/\s*#Shorts\b/gi, '').trim();
}

/** "Kam, 24 Des 16.00 · title": when it goes live on YouTube, then what it is. */
export function withAiringTime(scheduledFor: string | undefined, title: string): string {
  if (!scheduledFor) return title;
  const [date, time] = scheduledFor.split('T');
  const day = new Date(`${date}T00:00:00Z`).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${day} ${time.replace(':', '.')} · ${title}`;
}

/** A long video's name after its date, the same in the calendar, in Drive and in the checklist. */
export const longVideoName = (post: Pick<JourneyPost, 'script' | 'captions'>) => `🎞️ [VID] ${longVideoTitle(post)}`;

/** A long video's label in the calendar and the checklist. Drive puts the sortable day first instead. */
export const longVideoLabel = (post: Pick<JourneyPost, 'scheduledFor' | 'script' | 'captions'>) => withAiringTime(post.scheduledFor, longVideoName(post));

/** The Facebook title and caption of a long video. No invitation to a longer version: this is the whole video. */
export function longFacebookCaption(post: Pick<JourneyPost, 'script' | 'captions'>): PlatformCaption | undefined {
  return post.script ? { title: longVideoTitle(post), text: platformCaption('facebook', post.script, post.captions?.facebook).text } : undefined;
}

/** An opening shorter than this says too little; a longer one doesn't fit on a story next to the video. */
const HOOK_MIN_CHARS = 20;
const HOOK_MAX_CHARS = 140;

/** The caption's first sentence, which speaks to the viewer's feeling; undefined when it doesn't suit a story. */
function storyHook(caption: string): string | undefined {
  const sentence = /^[^.!?…]+[.!?…]+["”]*/.exec(caption.trim())?.[0].trim() ?? '';
  // a quote that runs on into the next sentence loses its opening mark
  const hook = (sentence.match(/"/g)?.length ?? 0) % 2 ? sentence.replace(/"/g, '') : sentence;
  return hook.length >= HOOK_MIN_CHARS && hook.length <= HOOK_MAX_CHARS ? hook : undefined;
}

/** How many opening words the hook and the title may share before the title repeats the hook. */
const REPEATED_WORDS = 2;
const openingWords = (text: string) => (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).slice(0, REPEATED_WORDS).join(' ');

/** The title under a hook, without its opening question when that says the same ("Pusing mikirin besok? …"). */
function titleUnderHook(title: string, hook: string | undefined): string {
  if (!hook || openingWords(hook) !== openingWords(title)) return title;
  return title.replace(/^[^?]*\?["”]*\s*/, '') || title;
}

/** Instagram and Facebook stories take a link sticker; on TikTok viewers have to search for the channel. */
const LINK_STICKER_INVITE = `▶️ Tonton video lengkapnya di YouTube ${JOURNEY_YOUTUBE_CHANNEL}, ketuk link di bawah 👇`;
const STORY_INVITE: Record<LongStoryTarget, string> = {
  instagram: LINK_STICKER_INVITE,
  facebookStory: LINK_STICKER_INVITE,
  tiktok: `▶️ Tonton video lengkapnya di YouTube, cari: ${JOURNEY_YOUTUBE_CHANNEL}`,
};

/** The text to put on the clip: the opening that touches the feeling, what the video is about, and where to watch it. */
export function longStoryText(post: Pick<JourneyPost, 'script' | 'captions'>, platform: LongStoryTarget): string {
  if (!post.script) return '';
  const hook = storyHook(post.script.caption);
  const title = titleUnderHook(longVideoTitle(post).split(' | ')[0], hook);
  return [hook, title, STORY_INVITE[platform]].filter(Boolean).join('\n\n');
}

/** The line under a story's text with the link to use. */
export function longStoryLink(post: Pick<JourneyPost, 'posted'>, platform: LongStoryTarget): string {
  const url = post.posted?.youtube?.url;
  if (!url) return '🔗 Link YouTube: belum ada, menyusul setelah videonya diupload';
  return platform === 'tiktok' ? `🔗 Link rujukan YouTube: ${url}` : `🔗 Link untuk stiker Link: ${url}`;
}

/** Everything to paste for one platform: the title (Facebook), the text, and the YouTube link for a story. */
export function longShareBlock(post: Pick<JourneyPost, 'script' | 'captions' | 'posted'>, platform: LongShareTarget): string {
  if (platform !== 'facebook') return `${longStoryText(post, platform)}\n\n${longStoryLink(post, platform)}`;
  const caption = longFacebookCaption(post);
  return caption ? `Judul: ${caption.title}\n${caption.text}` : '';
}
