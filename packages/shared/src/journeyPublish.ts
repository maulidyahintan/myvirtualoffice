// Automatic upload of an approved tasnie.journey reel to the brand's own YouTube channel and Facebook Page
// (separate from the children's channel). Pure helpers; the uploads themselves live in the agents package.
import { platformCaption, statusAfterPosting, type JourneyPlatform, type JourneyPost, type JourneyStatus } from './journey.ts';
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
  carouselPosted?: JourneyPost['carouselPosted'],
): { posted: NonNullable<JourneyPost['posted']>; status: JourneyStatus } {
  const posted = { ...previous, [platform]: { at: nowIso, url } };
  return { posted, status: statusAfterPosting(posted, carouselPosted) };
}
