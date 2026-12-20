// The owner's posting checklist as a Google Sheet: one row per approved tasnie.journey post, a tick box per reel
// and carousel platform, kept in step with the ticks on the dashboard both ways. Pure, so the layout and the
// merging of ticks are tested without Google.
import { statusAfterPosting, type JourneyCarouselPlatform, type JourneyPost, type JourneyReelPlatform, type JourneyStatus } from './journey.ts';
import { tickedUploads } from './journeyPlanning.ts';
import { planTimesOf, plannedPostingTime } from './journeyCalendar.ts';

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

/** The ticks of a post, in column order. */
export function postTicks(post: Pick<JourneyPost, 'posted' | 'carouselPosted'>): boolean[] {
  return SHEET_TICK_COLUMNS.map((c) =>
    Boolean(c.kind === 'reel' ? post.posted?.[c.platform as JourneyReelPlatform] : post.carouselPosted?.[c.platform as JourneyCarouselPlatform]),
  );
}

/** "Sab 19 Des 20.00 · title": when it goes live on YouTube, then its title. */
export function sheetEpisodeLabel(post: Pick<JourneyPost, 'scheduledFor' | 'script' | 'idea'>): string {
  const title = post.script?.title ?? post.idea.theme;
  if (!post.scheduledFor) return title;
  const [date, time] = post.scheduledFor.split('T');
  const day = new Date(`${date}T00:00:00Z`).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${day} ${time.replace(':', '.')} · ${title}`;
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
  post: Pick<JourneyPost, 'posted' | 'carouselPosted'>,
  ticks: readonly boolean[],
  nowIso: string,
): { posted: NonNullable<JourneyPost['posted']>; carouselPosted: NonNullable<JourneyPost['carouselPosted']>; status: JourneyStatus } {
  const tickedOf = (kind: SheetTickColumn['kind']) => SHEET_TICK_COLUMNS.flatMap((c, i) => (c.kind === kind && ticks[i] ? [c.platform] : []));
  const reels = SHEET_TICK_COLUMNS.filter((c) => c.kind === 'reel').map((c) => c.platform as JourneyReelPlatform);
  const carousels = SHEET_TICK_COLUMNS.filter((c) => c.kind === 'carousel').map((c) => c.platform as JourneyCarouselPlatform);
  const posted = tickedUploads(reels, post.posted, tickedOf('reel'), nowIso);
  const carouselPosted = tickedUploads(carousels, post.carouselPosted, tickedOf('carousel'), nowIso);
  return { posted, carouselPosted, status: statusAfterPosting(posted, carouselPosted) };
}

/** Whether two tick lists are the same. */
/**
 * Per tick column, whether its planned posting time ("YYYY-MM-DDTHH:MM" local) has passed while its box is still
 * clear: the boxes the sheet paints red.
 */
export function overdueTicks(
  post: Pick<JourneyPost, 'scheduledFor' | 'postingPlan'>,
  ticks: readonly boolean[],
  times: readonly string[] | undefined,
  nowLocal: string,
): boolean[] {
  return SHEET_TICK_COLUMNS.map((column, i) => {
    const due = plannedPostingTime(post, times, column.kind, column.platform);
    return !ticks[i] && due !== undefined && due < nowLocal;
  });
}

/** Whether every box of a row is ticked: posted everywhere, so the row is hidden to keep the list short. */
export const isAllTicked = (ticks: readonly boolean[]) => ticks.length > 0 && ticks.every(Boolean);

export const sameTicks = (a: readonly boolean[], b: readonly boolean[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Sheet cell text to a tick: Google sends TRUE/FALSE. */
export const cellTick = (cell: unknown) => cell === true || String(cell).toUpperCase() === 'TRUE';

/** Busy marker of a sheet sync (one at a time). */
export const JOURNEY_SHEET_MARKER = 'journey-sheet';

/** Where the sync keeps the sheet and its rows (data/), and why the last sync failed. */
export const JOURNEY_SHEET_STATE_FILE = 'journey-sheet.json';
export const JOURNEY_SHEET_PROBLEM_FILE = 'journey-sheet-problem.txt';
