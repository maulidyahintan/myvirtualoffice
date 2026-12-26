// The long tasnie.journey video for YouTube (16:9, three to five minutes): an approved reel's theme told in full,
// with the story, the evidence explained and the steps spelled out. The reels most watched on YouTube go first, and
// two long videos are always in the making ahead of the last one posted. Pure, so it is tested without files.
import { isLongJourney, type FullVideoLink, type JourneyPost, type JourneyStatus } from './journey.ts';
import { addLocalDays, type ProjectedSlot } from './journeyPlanning.ts';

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

/** A long video in these has its slot already, or will not get one unless the owner acts. */
const NOT_PROJECTED_STATUSES: readonly JourneyStatus[] = ['ready', 'posted', 'rejected', 'failed'];

/**
 * The slots the long videos not approved yet would get, one a day at JOURNEY_LONG_TIME: the ones waiting to be
 * watched first, then the ones still being made, each oldest first.
 */
export function projectedLongSlots<P extends SlottedPost & Pick<JourneyPost, 'created'>>(posts: readonly P[], nowLocal: string): ProjectedSlot<P>[] {
  const isWaiting = (post: P) => post.status === 'needs_review';
  const upcoming = posts
    .filter((p) => isLongJourney(p) && !NOT_PROJECTED_STATUSES.includes(p.status))
    .sort((a, b) => Number(isWaiting(b)) - Number(isWaiting(a)) || a.created.localeCompare(b.created));
  const taken: SlottedPost[] = posts.filter((p) => p.status === 'ready' || p.status === 'posted');
  const projected: ProjectedSlot<P>[] = [];
  for (const post of upcoming) {
    const slot = nextLongVideoSlot(taken, nowLocal);
    if (!slot) break;
    projected.push({ post, slot });
    taken.push({ id: post.id, scheduledFor: slot, status: 'ready', format: 'long' });
  }
  return projected;
}

/** How many long videos are kept in the making: once one is posted, the next one is started. */
export const LONG_VIDEO_QUEUE_SIZE = 2;
/**
 * A long video in these is out of the making. A failed one still holds its place: it is tried again after the usage
 * limit, or the owner rejects it, so a run of failures cannot use up the reels one after another.
 */
const LONG_VIDEO_DONE_STATUSES: readonly JourneyStatus[] = ['posted', 'rejected'];

type LongPost = Pick<JourneyPost, 'status' | 'format' | 'compilation' | 'asbab'>;

/** Long videos started and not posted yet; a compilation or asbabun nuzul video, asked for by hand, takes no place. */
export function longVideosInMaking(posts: readonly LongPost[]): number {
  return posts.filter((p) => isLongJourney(p) && !p.compilation?.length && !p.asbab && !LONG_VIDEO_DONE_STATUSES.includes(p.status)).length;
}

/** How many long videos to start now so that LONG_VIDEO_QUEUE_SIZE are in the making. */
export function longVideosToStart(posts: readonly LongPost[]): number {
  return Math.max(0, LONG_VIDEO_QUEUE_SIZE - longVideosInMaking(posts));
}

type SourcePost = Pick<JourneyPost, 'id' | 'status' | 'scheduledFor' | 'format' | 'sourceId' | 'script' | 'youtubeViews'>;

/**
 * The reels whose themes the next `count` long videos tell: approved reels no long video was made from yet (a
 * rejected or failed one counts as made, so the owner is not offered it again), the most viewed on YouTube first;
 * among equal views (none read yet) the earliest on YouTube.
 */
export function longVideoSources<P extends SourcePost>(posts: readonly P[], count: number): P[] {
  const used = new Set(posts.filter(isLongJourney).map((p) => p.sourceId));
  const views = (p: P) => p.youtubeViews?.count ?? 0;
  return posts
    .filter((p) => canBecomeLongVideo(p) && p.scheduledFor && !used.has(p.id))
    .sort((a, b) => views(b) - views(a) || a.scheduledFor!.localeCompare(b.scheduledFor!))
    .slice(0, Math.max(0, count));
}

/** The reel whose theme the next long video tells (see longVideoSources). */
export function nextLongVideoSource<P extends SourcePost>(posts: readonly P[]): P | undefined {
  return longVideoSources(posts, 1)[0];
}

/** Whether a long video can be made from this post: an approved reel with its script. */
export function canBecomeLongVideo(post: Pick<JourneyPost, 'status' | 'format' | 'script'>): boolean {
  return !isLongJourney(post) && Boolean(post.script) && (post.status === 'ready' || post.status === 'posted');
}

/** The long video already made (or being made) from a reel; a rejected one doesn't count, so another can be made. */
export function longVideoOf<P extends Pick<JourneyPost, 'status' | 'format' | 'sourceId'>>(reelId: string, posts: readonly P[]): P | undefined {
  return posts.find((p) => isLongJourney(p) && p.sourceId === reelId && p.status !== 'rejected');
}

/** How far a reel's long video is: rendered, still being made (or failed on the way), or not started. */
export type LongVersionState = 'done' | 'making' | 'none';

/** Whether a reel already has its long video, for the mark on its gallery tile. */
export function longVersionState(reelId: string, posts: readonly Pick<JourneyPost, 'status' | 'format' | 'sourceId' | 'files'>[]): LongVersionState {
  const video = longVideoOf(reelId, posts);
  if (!video) return 'none';
  return video.files?.reel ? 'done' : 'making';
}

/** The post with the link of its long video once that is live, for the captions that send viewers to it. */
export function withFullVideo<P extends Pick<JourneyPost, 'id'>>(
  post: P,
  posts: readonly Pick<JourneyPost, 'format' | 'sourceId' | 'posted' | 'scheduledFor'>[],
  nowLocal: string,
): P & FullVideoLink {
  const video = posts.find((p) => isLongJourney(p) && p.sourceId === post.id && p.posted?.youtube?.url && (!p.scheduledFor || p.scheduledFor <= nowLocal));
  return { ...post, fullVideoUrl: video?.posted?.youtube?.url };
}

const YOUTUBE_VIDEO_ID = /(?:youtube\.com\/(?:shorts\/|watch\?(?:.*&)?v=)|youtu\.be\/)([\w-]{11})/;

/** The video id in a YouTube link (Shorts, watch or short link); undefined for anything else. */
export function youtubeVideoId(url: string | undefined): string | undefined {
  return url ? YOUTUBE_VIDEO_ID.exec(url)?.[1] : undefined;
}
