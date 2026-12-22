// The long tasnie.journey video for YouTube (16:9, three to five minutes): once a day one approved reel's theme told
// in full, with the story, the evidence explained and the steps spelled out. Pure, so it is tested without files.
import { isLongJourney, type JourneyPost } from './journey.ts';
import { addLocalDays } from './journeyPlanning.ts';

/**
 * When the long video goes live on YouTube: late afternoon, two to three hours before the evening peak of long
 * viewing (after Isya), so YouTube has tried it on a few viewers before most people sit down to watch.
 */
export const JOURNEY_LONG_TIME = '16:00';
/** How many days ahead the slot search looks. */
const LONG_SLOT_SEARCH_DAYS = 365;

type SlottedPost = Pick<JourneyPost, 'id' | 'status' | 'scheduledFor' | 'format'>;

/** The first day from `nowLocal` on whose long-video slot is still ahead and held by no other long video. */
export function nextLongVideoSlot(posts: readonly SlottedPost[], nowLocal: string, exceptId?: string): string | undefined {
  const held = new Set(posts.filter((p) => isLongJourney(p) && p.id !== exceptId && p.status !== 'rejected' && p.scheduledFor).map((p) => p.scheduledFor!));
  for (let day = 0; day < LONG_SLOT_SEARCH_DAYS; day++) {
    const slot = `${addLocalDays(nowLocal.slice(0, 10), day)}T${JOURNEY_LONG_TIME}`;
    if (slot > nowLocal && !held.has(slot)) return slot;
  }
  return undefined;
}

/**
 * The reel whose theme the next long video tells: an approved reel no long video was made from yet (a rejected one
 * counts as made, so the owner is not offered it again), the earliest on YouTube first.
 */
export function nextLongVideoSource<P extends Pick<JourneyPost, 'id' | 'status' | 'scheduledFor' | 'format' | 'sourceId' | 'script'>>(posts: readonly P[]): P | undefined {
  const used = new Set(posts.filter(isLongJourney).map((p) => p.sourceId));
  return posts
    .filter((p) => !isLongJourney(p) && p.script && p.scheduledFor && (p.status === 'ready' || p.status === 'posted') && !used.has(p.id))
    .sort((a, b) => a.scheduledFor!.localeCompare(b.scheduledFor!))[0];
}

/** Whether today's long video was already started (one a day), by when the long posts were created (local dates). */
export function longVideoMadeOn(posts: readonly Pick<JourneyPost, 'format' | 'created' | 'compilation'>[], date: string, toLocalDate: (iso: string) => string): boolean {
  // a compilation is made by hand on top of the daily long video, so it never takes the day's place
  return posts.some((p) => isLongJourney(p) && !p.compilation?.length && toLocalDate(p.created) === date);
}
