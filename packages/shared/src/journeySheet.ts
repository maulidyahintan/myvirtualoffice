// The owner's posting checklist as a Google Sheet: one row per approved tasnie.journey post, a tick box per reel
// and carousel platform, kept in step with the ticks on the dashboard both ways. Pure, so the layout and the
// merging of ticks are tested without Google.
import { isLongJourney, statusAfterPosting, type JourneyCarouselPlatform, type JourneyPost, type JourneyReelPlatform, type JourneyStatus } from './journey.ts';
import { tickedUploads } from './journeyPlanning.ts';
import { planTimesOf, plannedPostingTime, type PlannedPost } from './journeyCalendar.ts';
import { longVideoLabel, withAiringTime } from './journeyLongShare.ts';

/** One tick column: a reel or the carousel on one platform. */
export interface SheetTickColumn {
  kind: 'reel' | 'carousel';
  platform: JourneyReelPlatform | JourneyCarouselPlatform;
  label: string;
}

/** The tick columns, left to right, as the owner laid them out. */
export const SHEET_TICK_COLUMNS: readonly SheetTickColumn[] = [
  { kind: 'reel', platform: 'instagram', label: 'IG' },
  { kind: 'reel', platform: 'tiktok', label: 'TIKTOK' },
  { kind: 'reel', platform: 'youtube', label: 'YT' },
  { kind: 'reel', platform: 'facebook', label: 'FB' },
  { kind: 'carousel', platform: 'instagram', label: 'IG' },
  { kind: 'carousel', platform: 'tiktok', label: 'TIKTOK' },
  { kind: 'carousel', platform: 'youtube', label: 'YT' },
  { kind: 'carousel', platform: 'facebook', label: 'FB' },
  { kind: 'carousel', platform: 'threads', label: 'Threads' },
];
export const SHEET_TITLE = 'Checklist Posting Tasnie Journey';
/** Two header rows ("Reels" / "Carousel" over the platforms); posts start below them. */
export const SHEET_HEADER_ROWS = 2;
/** Columns: No, Episode, the ticks, then the post id (hidden; ties a row to its post). */
export const SHEET_ID_COLUMN = 2 + SHEET_TICK_COLUMNS.length;

/** The two header rows; under each platform, when it is posted across the day's slots. */
export function sheetHeader(times?: readonly string[]): string[][] {
  const reels = SHEET_TICK_COLUMNS.filter((c) => c.kind === 'reel').length;
  const top = ['No', 'Episode', 'Reels', ...Array(reels - 1).fill(''), 'Carousel', ...Array(SHEET_TICK_COLUMNS.length - reels - 1).fill(''), 'id'];
  const bottom = ['', '', ...SHEET_TICK_COLUMNS.map((c) => `${c.label}\n${planTimesOf(c.kind, c.platform, times)}`), ''];
  return [top, bottom];
}

/** A long video's one Facebook box stands for two things to post there: the whole video and its story. */
const isLongFacebookBox = (post: Pick<JourneyPost, 'format'>, column: SheetTickColumn) => isLongJourney(post) && column.kind === 'reel' && column.platform === 'facebook';
const hasLongFacebook = (post: Pick<JourneyPost, 'posted' | 'facebookStory'>) => Boolean(post.posted?.facebook && post.facebookStory);

/** The ticks of a post, in column order. */
export function postTicks(post: Pick<JourneyPost, 'posted' | 'carouselPosted' | 'format' | 'facebookStory'>): boolean[] {
  return SHEET_TICK_COLUMNS.map((c) =>
    isLongFacebookBox(post, c) ? hasLongFacebook(post) : Boolean(c.kind === 'reel' ? post.posted?.[c.platform as JourneyReelPlatform] : post.carouselPosted?.[c.platform as JourneyCarouselPlatform]),
  );
}

/** Whether a post uses a tick column: a long video has no carousel (its IG and TikTok boxes are its stories). */
export const usesTickColumn = (post: Pick<JourneyPost, 'format'>, column: SheetTickColumn) => !isLongJourney(post) || column.kind === 'reel';

/** "Sab 19 Des 20.00 · title": when it goes live on YouTube, then its title. */
export function sheetEpisodeLabel(post: Pick<JourneyPost, 'scheduledFor' | 'script' | 'captions' | 'idea' | 'format'>): string {
  return isLongJourney(post) ? longVideoLabel(post) : withAiringTime(post.scheduledFor, post.script?.title ?? post.idea.theme);
}

/**
 * The ticks after a sync: a box the owner changed in the sheet since the last sync wins, every other box takes the
 * dashboard's value. `lastWritten` is what the previous sync left in the sheet (undefined for a new row).
 */
export function mergeTicks(dashboard: readonly boolean[], sheet: readonly boolean[] | undefined, lastWritten: readonly boolean[] | undefined): boolean[] {
  return dashboard.map((value, i) => {
    const inSheet = sheet?.[i];
    const changedInSheet = inSheet !== undefined && lastWritten !== undefined && inSheet !== lastWritten[i];
    return changedInSheet ? inSheet : value;
  });
}

/** A post's posted records and status after taking `ticks`: kept boxes keep their time and link, new ones get `nowIso`. */
export function postsFromTicks(
  post: Pick<JourneyPost, 'posted' | 'carouselPosted' | 'format' | 'facebookStory'>,
  ticks: readonly boolean[],
  nowIso: string,
): { posted: NonNullable<JourneyPost['posted']>; carouselPosted: NonNullable<JourneyPost['carouselPosted']>; facebookStory?: JourneyPost['facebookStory']; status: JourneyStatus } {
  const tickedOf = (kind: SheetTickColumn['kind']) => SHEET_TICK_COLUMNS.flatMap((c, i) => (c.kind === kind && ticks[i] && usesTickColumn(post, c) ? [c.platform] : []));
  const reels = SHEET_TICK_COLUMNS.filter((c) => c.kind === 'reel').map((c) => c.platform as JourneyReelPlatform);
  const carousels = SHEET_TICK_COLUMNS.filter((c) => c.kind === 'carousel').map((c) => c.platform as JourneyCarouselPlatform);
  const posted = tickedUploads(reels, post.posted, tickedOf('reel'), nowIso);
  const carouselPosted = tickedUploads(carousels, post.carouselPosted, tickedOf('carousel'), nowIso);
  const status = statusAfterPosting(posted, carouselPosted, post.format);
  if (!isLongJourney(post)) return { posted, carouselPosted, status };
  const isFacebookTicked = Boolean(posted.facebook);
  let { facebookStory } = post;
  // a clear box that was clear before says nothing about which of the two is still missing, so what is posted stays
  if (!isFacebookTicked && !hasLongFacebook(post)) posted.facebook = post.posted?.facebook;
  else facebookStory = isFacebookTicked ? (post.facebookStory ?? { at: nowIso }) : undefined;
  if (!posted.facebook) delete posted.facebook;
  return { posted, carouselPosted, facebookStory, status };
}

/**
 * Per tick column, whether its planned posting time ("YYYY-MM-DDTHH:MM" local) has passed while its box is still
 * clear: the boxes the sheet paints red.
 */
export function overdueTicks(
  post: PlannedPost,
  ticks: readonly boolean[],
  times: readonly string[] | undefined,
  nowLocal: string,
): boolean[] {
  return SHEET_TICK_COLUMNS.map((column, i) => {
    const due = plannedPostingTime(post, times, column.kind, column.platform);
    return !ticks[i] && due !== undefined && due < nowLocal;
  });
}

/** Whether every box a post uses is ticked: posted everywhere, so its row is hidden to keep the list short. */
export const isAllTicked = (post: Pick<JourneyPost, 'format'>, ticks: readonly boolean[]) =>
  ticks.length > 0 && SHEET_TICK_COLUMNS.every((column, i) => ticks[i] || !usesTickColumn(post, column));

/** Whether two tick lists are the same. */
export const sameTicks = (a: readonly boolean[], b: readonly boolean[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Sheet cell text to a tick: Google sends TRUE/FALSE. */
export const cellTick = (cell: unknown) => cell === true || String(cell).toUpperCase() === 'TRUE';

/** Busy marker of a sheet sync (one at a time). */
export const JOURNEY_SHEET_MARKER = 'journey-sheet';

/** Where the sync keeps the sheet and its rows (data/), and why the last sync failed. */
export const JOURNEY_SHEET_STATE_FILE = 'journey-sheet.json';
export const JOURNEY_SHEET_PROBLEM_FILE = 'journey-sheet-problem.txt';
