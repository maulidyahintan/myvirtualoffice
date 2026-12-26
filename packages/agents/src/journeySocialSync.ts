// Keeps what the owner posts from in step: the Google Calendar events, the caption sheets in Drive and the checklist
// in Google Sheets.
import { getJourneyPost, isBusy, isLongJourney, isLongSharedOn, journeyDriveMarker, listJourneyPosts, LONG_SHARE_TARGETS, markBusy, markDone, type JourneyPost } from '@kantor/shared';
import { syncJourneyCalendarLogged } from './calendar/journeyCalendar.ts';
import { uploadJourneyToDriveLogged } from './drive/journeyDrive.ts';
import { syncJourneySheetLogged } from './sheet/journeySheet.ts';

/** The jobs behind it, so tests can hand in fakes. */
export interface SocialSyncDeps {
  drive: (id: string) => Promise<void>;
  calendar: (id: string) => Promise<void>;
  /** Answers the posts whose ticks changed in the sheet. */
  sheet: () => Promise<string[]>;
  wait: (ms: number) => Promise<void>;
}

const defaultDeps: SocialSyncDeps = {
  drive: (id) => uploadJourneyToDriveLogged(id, { textOnly: true }),
  calendar: (id) => syncJourneyCalendarLogged(id),
  sheet: () => syncJourneySheetLogged(),
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

/** Sync the checklist sheet; what the owner ticked there also becomes done in the calendar. */
export async function syncChecklist(deps: SocialSyncDeps = defaultDeps): Promise<void> {
  for (const id of await deps.sheet()) {
    if (getJourneyPost(id)?.calendar) await deps.calendar(id);
  }
}

const BUSY_CHECK_MS = 5_000;
const MAX_BUSY_CHECKS = 120;

/** Write a post's captions to its Drive folder and calendar events again, after any upload of it still running. */
export async function refreshPostingTexts(id: string, deps: SocialSyncDeps = defaultDeps): Promise<void> {
  const marker = journeyDriveMarker(id);
  for (let check = 0; isBusy(marker); check++) {
    if (check >= MAX_BUSY_CHECKS) throw new Error(`Upload Drive ${id} belum selesai; caption dan kalendernya belum diperbarui`);
    await deps.wait(BUSY_CHECK_MS);
  }
  markBusy(marker);
  try {
    await deps.drive(id);
    await deps.calendar(id);
  } finally {
    markDone(marker);
  }
}

/** Whether something of an approved post is still to be posted by hand. */
export function hasPostingLeft(post: Pick<JourneyPost, 'status' | 'format' | 'posted' | 'facebookStory' | 'drive'>): boolean {
  if (!post.drive) return false;
  if (isLongJourney(post)) return (post.status === 'ready' || post.status === 'posted') && LONG_SHARE_TARGETS.some((target) => !isLongSharedOn(post, target));
  return post.status === 'ready';
}

/** Refresh every approved post still to be posted, in YouTube order, then the checklist. Answers how many. */
export async function refreshAllPostingTexts(deps: SocialSyncDeps = defaultDeps): Promise<number> {
  const posts = listJourneyPosts()
    .filter(hasPostingLeft)
    .sort((a, b) => (a.scheduledFor ?? '').localeCompare(b.scheduledFor ?? ''));
  for (const post of posts) await refreshPostingTexts(post.id, deps);
  await syncChecklist(deps);
  return posts.length;
}
