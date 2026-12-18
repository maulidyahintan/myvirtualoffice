// The owner's daily posting plan for tasnie.journey, as Google Calendar events: at each time, which platforms get
// the reel, the carousel or the Threads text, with the captions and the Drive links in the event. Pure, so the plan
// is tested without Google.
import { journeyPostTimes } from './journeyPlanning.ts';
import { postCaption, type JourneyPlatform, type JourneyPost } from './journey.ts';

/** What is posted at one moment of the day. */
export interface JourneyPostingTask {
  key: string;
  kind: 'reel' | 'carousel' | 'threads';
  platforms: readonly JourneyPlatform[];
  /** Local "HH:MM". */
  time: string;
  /** Days after the YouTube slot's day (the second reel's carousel waits for the next morning). */
  dayOffset: number;
}

/**
 * The day around each YouTube slot, by slot order (later slots follow the last plan). Reels reach new viewers
 * first, after a prayer when people pick their phones up again; the carousel comes back hours later for followers,
 * at least ±3 hours from the account's other posts. YouTube's own carousel (a community post) is once a day.
 */
export const JOURNEY_DAY_PLAN: readonly (readonly JourneyPostingTask[])[] = [
  [
    { key: 'reel', kind: 'reel', platforms: ['instagram', 'facebook', 'tiktok'], time: '12:30', dayOffset: 0 },
    { key: 'threads', kind: 'threads', platforms: ['threads'], time: '13:00', dayOffset: 0 },
    { key: 'carousel', kind: 'carousel', platforms: ['instagram', 'facebook'], time: '19:45', dayOffset: 0 },
    { key: 'youtube-carousel', kind: 'carousel', platforms: ['youtube'], time: '20:00', dayOffset: 0 },
  ],
  [
    { key: 'reel', kind: 'reel', platforms: ['instagram', 'facebook', 'tiktok'], time: '16:45', dayOffset: 0 },
    { key: 'threads', kind: 'threads', platforms: ['threads'], time: '20:30', dayOffset: 0 },
    { key: 'carousel', kind: 'carousel', platforms: ['instagram', 'facebook'], time: '07:30', dayOffset: 1 },
  ],
];

/** How long each event blocks in the calendar. */
export const JOURNEY_EVENT_MINUTES = 15;
/** Google Calendar keeps up to 8192 characters of description; leave room for its own markup. */
const MAX_DESCRIPTION_CHARS = 8000;
/** Where the owner ticks what is posted. */
export const JOURNEY_DASHBOARD_URL = 'http://localhost:3000/journey';

/** One calendar event of a post. */
export interface JourneyCalendarEvent {
  key: string;
  /** Local "YYYY-MM-DDTHH:MM". */
  start: string;
  end: string;
  title: string;
  description: string;
}

/** Plain platform names: the same event can be a reel or a carousel. */
const PLATFORM_NAME: Record<JourneyPlatform, string> = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', threads: 'Threads' };

const KIND_LABEL: Record<JourneyPostingTask['kind'], string> = { reel: '🎬 Reel', carousel: '🖼️ Carousel', threads: '✍️ Threads' };

/** "YYYY-MM-DD" moved by whole days. */
function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** Local "YYYY-MM-DDTHH:MM" plus minutes. */
function addMinutes(local: string, minutes: number): string {
  const total = Number(local.slice(11, 13)) * 60 + Number(local.slice(14, 16)) + minutes;
  const date = shiftDate(local.slice(0, 10), Math.floor(total / (24 * 60)));
  const inDay = total % (24 * 60);
  return `${date}T${String(Math.floor(inDay / 60)).padStart(2, '0')}:${String(inDay % 60).padStart(2, '0')}`;
}

/** The plan for a post's YouTube slot: by the slot's place among the day's times (an off-slot time: the slot before it). */
export function dayPlanFor(slot: string, times: readonly string[] | undefined): readonly JourneyPostingTask[] {
  const sorted = journeyPostTimes(times);
  const time = slot.slice(11, 16);
  const exact = sorted.indexOf(time);
  const order = exact >= 0 ? exact : Math.max(0, sorted.filter((t) => t <= time).length - 1);
  return JOURNEY_DAY_PLAN[Math.min(order, JOURNEY_DAY_PLAN.length - 1)];
}

/** Platforms of a task the post is not on yet. */
function platformsToDo(post: Pick<JourneyPost, 'posted' | 'carouselPosted'>, task: JourneyPostingTask): JourneyPlatform[] {
  return task.platforms.filter((platform) => {
    if (task.kind !== 'carousel') return !post.posted?.[platform];
    if (platform === 'instagram' || platform === 'facebook') return !post.carouselPosted?.[platform];
    return true;
  });
}

/** The links an event carries: the post's Drive folder, the reel file for reels, the dashboard page to tick. */
function linkLines(post: Pick<JourneyPost, 'id' | 'drive' | 'files'>, kind: JourneyPostingTask['kind']): string[] {
  const lines: string[] = [];
  if (post.drive) {
    lines.push(`📁 Folder Google Drive: ${post.drive.url}`);
    const reelId = post.files?.reel ? post.drive.files[post.files.reel] : undefined;
    if (kind === 'reel' && reelId) lines.push(`🎬 Video reel: https://drive.google.com/file/d/${reelId}/view`);
    if (kind === 'carousel') lines.push('🖼️ Slide carousel: slide-01.jpg dst. di folder Drive di atas');
  }
  lines.push(`✅ Centang setelah diposting: ${JOURNEY_DASHBOARD_URL}/${post.id}`);
  return lines;
}

/** Ready-to-paste caption blocks, one per platform of the task. */
function captionBlocks(post: Pick<JourneyPost, 'script' | 'captions'>, platforms: readonly JourneyPlatform[]): string[] {
  return platforms.map((platform) => {
    const caption = postCaption(post, platform);
    const title = platform === 'youtube' ? '' : caption?.title ? `Judul: ${caption.title}\n` : '';
    return `=== ${PLATFORM_NAME[platform]} ===\n${title}${caption?.text ?? ''}`;
  });
}

/**
 * The calendar events of an approved post: one per task of its slot's day plan, for the platforms it is not on
 * yet. Empty without a script or a YouTube slot.
 */
export function journeyCalendarEvents(
  post: Pick<JourneyPost, 'id' | 'script' | 'captions' | 'scheduledFor' | 'drive' | 'files' | 'posted' | 'carouselPosted'>,
  times: readonly string[] | undefined,
): JourneyCalendarEvent[] {
  if (!post.script || !post.scheduledFor) return [];
  const day = post.scheduledFor.slice(0, 10);
  return dayPlanFor(post.scheduledFor, times).flatMap((task) => {
    const platforms = platformsToDo(post, task);
    if (!platforms.length) return [];
    const start = `${shiftDate(day, task.dayOffset)}T${task.time}`;
    const names = platforms.map((p) => (task.kind === 'carousel' && p === 'youtube' ? 'YouTube (tab Postingan)' : PLATFORM_NAME[p]));
    const header = [`${KIND_LABEL[task.kind]} di ${names.join(', ')}`, `Tayang di YouTube Shorts: ${post.scheduledFor!.replace('T', ' ')}`];
    const description = [header.join('\n'), linkLines(post, task.kind).join('\n'), ...captionBlocks(post, platforms)].join('\n\n');
    return [
      {
        key: task.key,
        start,
        end: addMinutes(start, JOURNEY_EVENT_MINUTES),
        title: `${KIND_LABEL[task.kind]} · ${names.join(', ')} · ${post.script!.title}`,
        description: description.slice(0, MAX_DESCRIPTION_CHARS),
      },
    ];
  });
}

/** Why the last calendar sync failed, when it failed after the last good one; undefined otherwise. */
export function lastCalendarProblem(post: Pick<JourneyPost, 'log'>): string | undefined {
  const last = [...post.log].reverse().find((entry) => entry.by === 'kalender');
  return last && !last.message.startsWith('Jadwal posting') ? last.message : undefined;
}
