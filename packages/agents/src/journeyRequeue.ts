// Moves the approved tasnie.journey posts' manual posting (reels on Instagram, Facebook and TikTok; carousels) onto
// the two-a-day queues, from a given day on, and writes it on each post. The YouTube slots stay as they are.
import { listJourneyPosts, loadConfig, requeueSocialPosting, updateJourneyPost, type JourneyRequeue } from '@kantor/shared';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PEAK_LABEL = { morning: 'pagi', evening: 'malam' } as const;

/** The post's log line for a requeue, or undefined when only its day plan was written down. */
export function requeueMessage(change: JourneyRequeue): string | undefined {
  const parts = [
    ...(change.reelSlot ? [`reels sosmed ${change.reelSlot.date} ${PEAK_LABEL[change.reelSlot.plan]}`] : []),
    ...(change.carouselAt ? [`carousel ${change.carouselAt.replace('T', ' ')}`] : []),
  ];
  return parts.length ? `Jadwal posting diatur ulang (2 sehari): ${parts.join(', ')}` : undefined;
}

/** Requeues from `fromDate` ("YYYY-MM-DD") and answers the ids whose posting times moved (their calendar needs a sync). */
export function requeueJourneySocial(fromDate: string): string[] {
  if (!DATE_PATTERN.test(fromDate)) throw new Error(`Tanggal mulai harus YYYY-MM-DD, bukan "${fromDate}"`);
  const changes = requeueSocialPosting(listJourneyPosts(), loadConfig().journeySchedule?.times, fromDate);
  const now = new Date().toISOString();
  const moved: string[] = [];
  for (const [id, change] of changes) {
    const message = requeueMessage(change);
    updateJourneyPost(id, (post) => {
      Object.assign(post, change);
      if (message) post.log.push({ time: now, by: 'jadwal', message });
    });
    if (message) moved.push(id);
  }
  return moved;
}
