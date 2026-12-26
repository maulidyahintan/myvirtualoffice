// Gives an approved long video the moment it is shared by hand, before its events and caption sheet are written.
import { freeLongShareTime, getJourneyPost, isLongJourney, isoToLocal, listJourneyPosts, loadConfig, longShareTime, updateJourneyPost } from '@kantor/shared';

/**
 * Write down a new moment when the video's own day has passed or is taken. A video already in the calendar keeps
 * its moment, so an event never moves by itself.
 */
export function planLongShare(id: string, nowIso = new Date().toISOString()): void {
  const post = getJourneyPost(id);
  if (!post || !isLongJourney(post) || post.longShareAt || post.calendar) return;
  const at = freeLongShareTime(post, listJourneyPosts(), isoToLocal(nowIso, loadConfig().timeZone).slice(0, 16));
  if (!at || at === longShareTime(post)) return;
  updateJourneyPost(id, (p) => {
    p.longShareAt = at;
  });
}
