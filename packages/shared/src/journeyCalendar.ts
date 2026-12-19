// The owner's daily posting plan for tasnie.journey, as Google Calendar events: at each time, which platforms get
// the reel, the carousel or the Threads text, with the captions and the Drive links in the event. Pure, so the plan
// is tested without Google.
import { journeyPostTimes } from './journeyPlanning.ts';
import { JOURNEY_CAROUSEL_LABEL, JOURNEY_CAROUSEL_PLATFORMS, postCaption, postCarouselCaption, type JourneyCarouselPlatform, type JourneyPlatform, type JourneyPost } from './journey.ts';

/** What is posted at one moment of the day. */
export interface JourneyPostingTask {
  key: string;
  kind: 'reel' | 'carousel';
  platforms: readonly JourneyPlatform[];
  /** Local "HH:MM". */
  time: string;
  /** Days after the YouTube slot's day (the second reel's carousel waits for the next morning). */
  dayOffset: number;
}

/**
 * The day around each YouTube slot, by slot order (later slots follow the last plan). Reels reach new viewers
 * first, after a prayer when people pick their phones up again; the carousel comes back hours later for followers
 * and for saving, at least ±3 hours from the account's other posts. YouTube's reel goes live by itself.
 */
const MANUAL_REEL_PLATFORMS: readonly JourneyPlatform[] = ['instagram', 'facebook', 'tiktok'];
export const JOURNEY_DAY_PLAN: readonly (readonly JourneyPostingTask[])[] = [
  [
    { key: 'reel', kind: 'reel', platforms: MANUAL_REEL_PLATFORMS, time: '12:30', dayOffset: 0 },
    { key: 'carousel', kind: 'carousel', platforms: JOURNEY_CAROUSEL_PLATFORMS, time: '19:45', dayOffset: 0 },
  ],
  [
    { key: 'reel', kind: 'reel', platforms: MANUAL_REEL_PLATFORMS, time: '16:45', dayOffset: 0 },
    { key: 'carousel', kind: 'carousel', platforms: JOURNEY_CAROUSEL_PLATFORMS, time: '07:30', dayOffset: 1 },
  ],
  // the evening slot: reels after Isya, the busiest scrolling hour; its carousel the next mid-morning
  [
    { key: 'reel', kind: 'reel', platforms: MANUAL_REEL_PLATFORMS, time: '21:00', dayOffset: 0 },
    { key: 'carousel', kind: 'carousel', platforms: JOURNEY_CAROUSEL_PLATFORMS, time: '09:30', dayOffset: 1 },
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

const KIND_LABEL: Record<JourneyPostingTask['kind'], string> = { reel: '🎬 Reel', carousel: '🖼️ Carousel' };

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

/** An extra post outside the daily slots: its reels this long after it goes live on YouTube. */
const EXTRA_REEL_DELAY_MINUTES = 30;
/** …and its carousel the next morning, after the regular morning carousels (07:30, 09:30). */
const EXTRA_CAROUSEL_TIME = '10:30';

/** The plan of an extra post at `time`: reels half an hour after YouTube, the carousel the next morning. */
function extraPlan(time: string): readonly JourneyPostingTask[] {
  const reelAt = addMinutes(`2000-01-01T${time}`, EXTRA_REEL_DELAY_MINUTES);
  return [
    { key: 'reel', kind: 'reel', platforms: MANUAL_REEL_PLATFORMS, time: reelAt.slice(11), dayOffset: reelAt.startsWith('2000-01-02') ? 1 : 0 },
    { key: 'carousel', kind: 'carousel', platforms: JOURNEY_CAROUSEL_PLATFORMS, time: EXTRA_CAROUSEL_TIME, dayOffset: 1 },
  ];
}

/**
 * The plan for a post's YouTube slot: by the slot's place among the day's times; a later slot follows the last
 * plan, and an extra time outside the slots gets its own (see extraPlan).
 */
export function dayPlanFor(slot: string, times: readonly string[] | undefined): readonly JourneyPostingTask[] {
  const sorted = journeyPostTimes(times);
  const time = slot.slice(11, 16);
  const order = sorted.indexOf(time);
  if (order < 0) return extraPlan(time);
  return JOURNEY_DAY_PLAN[Math.min(order, JOURNEY_DAY_PLAN.length - 1)];
}

/**
 * When the plan posts a post's reel or carousel on a platform, local "YYYY-MM-DDTHH:MM" (the YouTube reel goes live
 * at its slot); undefined before the post has a slot.
 */
export function plannedPostingTime(
  post: Pick<JourneyPost, 'scheduledFor'>,
  times: readonly string[] | undefined,
  kind: JourneyPostingTask['kind'],
  platform: JourneyPlatform,
): string | undefined {
  if (!post.scheduledFor) return undefined;
  if (kind === 'reel' && platform === 'youtube') return post.scheduledFor;
  const task = dayPlanFor(post.scheduledFor, times).find((t) => t.kind === kind && t.platforms.includes(platform));
  return task && `${shiftDate(post.scheduledFor.slice(0, 10), task.dayOffset)}T${task.time}`;
}

/** Platforms of a task the post is not on yet. */
function platformsToDo(post: Pick<JourneyPost, 'posted' | 'carouselPosted'>, task: JourneyPostingTask): JourneyPlatform[] {
  return task.platforms.filter((platform) => (task.kind === 'reel' ? !post.posted?.[platform] : !post.carouselPosted?.[platform as JourneyCarouselPlatform]));
}

/** The links an event carries: the post's Drive folder, the reel file for reels, the dashboard page to tick. */
function linkLines(post: Pick<JourneyPost, 'id' | 'drive' | 'files'>, kind: JourneyPostingTask['kind']): string[] {
  const lines: string[] = [];
  if (post.drive) {
    lines.push(`📁 Folder Google Drive: ${post.drive.url}`);
    const reelId = post.files?.reel ? post.drive.files[post.files.reel] : undefined;
    if (kind === 'reel' && reelId) lines.push(`🎬 Video reel: https://drive.google.com/file/d/${reelId}/view`);
    if (kind === 'carousel') {
      const slides = (post.files?.slides ?? []).flatMap((name, i) => {
        const fileId = post.drive!.files[name];
        return fileId ? [`   Slide ${i + 1}: https://drive.google.com/file/d/${fileId}/view`] : [];
      });
      lines.push('🖼️ Slide carousel (urut dari slide 1):', ...slides);
    }
  }
  lines.push(`✅ Centang setelah diposting: ${JOURNEY_DASHBOARD_URL}/${post.id}`);
  return lines;
}

/** Ready-to-paste caption blocks, one per platform of the task, with the title where the platform asks for one. */
function captionBlocks(post: Pick<JourneyPost, 'script' | 'captions' | 'carouselCaptions'>, kind: JourneyPostingTask['kind'], platforms: readonly JourneyPlatform[]): string[] {
  return platforms.map((platform) => {
    const caption = kind === 'reel' ? postCaption(post, platform) : postCarouselCaption(post, platform as JourneyCarouselPlatform);
    const title = caption?.title ? `Judul: ${caption.title}\n` : '';
    const name = kind === 'reel' ? PLATFORM_NAME[platform] : JOURNEY_CAROUSEL_LABEL[platform as JourneyCarouselPlatform];
    return `=== ${name} ===\n${title}${caption?.text ?? ''}`;
  });
}

/**
 * The calendar events of an approved post: one per task of its slot's day plan, for the platforms it is not on
 * yet. Empty without a script or a YouTube slot.
 */
export function journeyCalendarEvents(
  post: Pick<JourneyPost, 'id' | 'script' | 'captions' | 'carouselCaptions' | 'scheduledFor' | 'drive' | 'files' | 'posted' | 'carouselPosted'>,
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
    const description = [header.join('\n'), linkLines(post, task.kind).join('\n'), ...captionBlocks(post, task.kind, platforms)].join('\n\n');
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
