// Automatic upload of an approved tasnie.journey reel to the brand's own YouTube channel and Facebook Page
// (separate from the children's channel). Pure helpers; the uploads themselves live in the agents package.
import { JOURNEY_PLATFORMS, platformCaption, statusAfterPosting, type JourneyPlatform, type JourneyPost, type JourneyStatus } from './journey.ts';
import { journeyPostTimes } from './journeyPlanning.ts';
import { localToIso } from './schedule.ts';

/** Platforms uploaded by themselves once the reel is approved; the others are posted by hand and ticked. */
export const JOURNEY_AUTO_PLATFORMS = ['youtube'] as const satisfies readonly JourneyPlatform[];
export type JourneyAutoPlatform = (typeof JOURNEY_AUTO_PLATFORMS)[number];

export function isJourneyAutoPlatform(value: string): value is JourneyAutoPlatform {
  return (JOURNEY_AUTO_PLATFORMS as readonly string[]).includes(value);
}

/** Busy marker of one post's upload to one platform. */
export const journeyUploadMarker = (id: string, platform: JourneyAutoPlatform) => `journey-upload-${platform}-${id}`;

/** The post's planned time as an ISO instant when it is still ahead of `nowIso`; otherwise it goes live right away. */
export function journeyPublishAt(scheduledFor: string | undefined, zone: string, nowIso: string): string | undefined {
  if (!scheduledFor) return undefined;
  const iso = localToIso(scheduledFor, zone);
  return Date.parse(iso) > Date.parse(nowIso) ? iso : undefined;
}

/**
 * When each platform's audience scrolls most (WIB), first time for the day's first post, second for a second post.
 * Staggered so one reel reaches each platform at its own peak instead of everywhere at once.
 */
export const DEFAULT_JOURNEY_PLATFORM_TIMES: Record<JourneyPlatform, readonly string[]> = {
  // a Short needs a few hours to be tested before the evening peak
  youtube: ['16:00', '11:00'],
  // lunch break, then after Isya when adults finally rest
  facebook: ['12:15', '19:00'],
  instagram: ['19:30', '12:00'],
  tiktok: ['20:30', '18:00'],
  // a quiet reflection before sleep, and the morning scroll after Subuh
  threads: ['21:30', '06:30'],
};

/** Why each default time, shown next to the schedule (Indonesian). */
export const JOURNEY_PLATFORM_TIME_REASON: Record<JourneyPlatform, string> = {
  youtube: 'Shorts butuh beberapa jam diuji algoritma, jadi tayang sore supaya siap saat puncak malam.',
  facebook: 'Penonton Facebook lebih dewasa: ramai saat istirahat siang dan selepas Isya.',
  instagram: 'Puncak Reels selepas Maghrib–Isya, saat orang dewasa mulai santai.',
  tiktok: 'Jam tersibuk TikTok Indonesia sekitar 19.00–22.00.',
  threads: 'Teks renungan paling banyak dibalas menjelang tidur dan setelah Subuh.',
};

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Every platform's posting times: the saved valid ones in their order, else the defaults. */
export function journeyPlatformTimes(saved: Partial<Record<string, readonly string[]>> | undefined): Record<JourneyPlatform, string[]> {
  return Object.fromEntries(
    JOURNEY_PLATFORMS.map((platform) => {
      const valid = (saved?.[platform] ?? []).map((t) => t.trim()).filter((t) => TIME_PATTERN.test(t));
      return [platform, valid.length ? valid : [...DEFAULT_JOURNEY_PLATFORM_TIMES[platform]]];
    }),
  ) as Record<JourneyPlatform, string[]>;
}

/**
 * When to post on one platform, local "YYYY-MM-DDTHH:MM": the post's day, at that platform's time for the post's
 * slot of the day (the last time when the platform has fewer times than slots).
 */
export function platformPostTime(scheduledFor: string | undefined, slotTimes: readonly string[] | undefined, platformTimes: Record<JourneyPlatform, readonly string[]>, platform: JourneyPlatform): string | undefined {
  if (!scheduledFor) return undefined;
  const slot = Math.max(0, journeyPostTimes(slotTimes).indexOf(scheduledFor.slice(11, 16)));
  const times = platformTimes[platform];
  return `${scheduledFor.slice(0, 10)}T${times[Math.min(slot, times.length - 1)]}`;
}

/** Every platform's posting time for a post, from the saved schedule (empty before the post has a day). */
export function platformPostTimes(scheduledFor: string | undefined, schedule: { times?: string[]; platformTimes?: Partial<Record<string, string[]>> } | undefined): Partial<Record<JourneyPlatform, string>> {
  if (!scheduledFor) return {};
  const times = journeyPlatformTimes(schedule?.platformTimes);
  return Object.fromEntries(JOURNEY_PLATFORMS.map((platform) => [platform, platformPostTime(scheduledFor, schedule?.times, times, platform)]));
}

/** Title, description and tags for the YouTube upload, from the same caption the owner would paste. */
export function journeyYoutubeSnippet(script: NonNullable<JourneyPost['script']>, written?: NonNullable<JourneyPost['captions']>['youtube']): { title: string; description: string; tags: string[] } {
  const caption = platformCaption('youtube', script, written);
  const tags = [...new Set([...(written?.hashtags ?? []), ...script.hashtags].map((tag) => tag.replace(/#/g, '').trim()).filter(Boolean))];
  return { title: caption.title ?? script.shortTitle, description: caption.text, tags };
}

/** The posted record after an automatic upload to one platform, and the status it leads to. */
export function withPlatformPosted(
  previous: JourneyPost['posted'],
  platform: JourneyPlatform,
  nowIso: string,
  url: string,
): { posted: NonNullable<JourneyPost['posted']>; status: JourneyStatus } {
  const posted = { ...previous, [platform]: { at: nowIso, url } };
  return { posted, status: statusAfterPosting(posted) };
}
