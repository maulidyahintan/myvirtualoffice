// How many views each tasnie.journey reel has on YouTube, read from the journey channel and kept on the post, so the
// long videos are made from the most watched reels first.
import { isLongJourney, listJourneyPosts, updateJourneyPost, youtubeVideoId } from '@kantor/shared';
import { youtubeWrite } from './youtube/client.ts';

/** Reads the views of YouTube videos by id. */
export type VideoViewsReader = (videoIds: readonly string[]) => Promise<Map<string, number>>;

/** The YouTube Data API takes up to 50 ids in one call (1 quota unit each call). */
const IDS_PER_CALL = 50;

/** Views of the journey channel's videos, through the channel's own sign-in. */
export const readYoutubeViews: VideoViewsReader = async (videoIds) => {
  const youtube = youtubeWrite('journey');
  const views = new Map<string, number>();
  for (let i = 0; i < videoIds.length; i += IDS_PER_CALL) {
    const res = await youtube.videos.list({ part: ['statistics'], id: videoIds.slice(i, i + IDS_PER_CALL) as string[] });
    for (const video of res.data.items ?? []) if (video.id) views.set(video.id, Number(video.statistics?.viewCount ?? 0));
  }
  return views;
};

/** Read the YouTube views of every reel on YouTube and keep them on the posts. Returns how many reels were updated. */
export async function refreshReelViews(read: VideoViewsReader = readYoutubeViews, now = new Date()): Promise<number> {
  const reels = listJourneyPosts().flatMap((post) => {
    const videoId = isLongJourney(post) ? undefined : youtubeVideoId(post.posted?.youtube?.url);
    return videoId ? [{ id: post.id, videoId }] : [];
  });
  if (!reels.length) return 0;
  const views = await read(reels.map((r) => r.videoId));
  let updated = 0;
  for (const reel of reels) {
    const count = views.get(reel.videoId);
    if (count === undefined) continue;
    updateJourneyPost(reel.id, (p) => {
      p.youtubeViews = { count, at: now.toISOString() };
    });
    updated++;
  }
  return updated;
}
