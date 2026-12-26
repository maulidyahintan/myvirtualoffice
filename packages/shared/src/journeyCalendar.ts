// The owner's daily posting plan for tasnie.journey, as Google Calendar events: at each time, which platforms get
// the reel, the carousel or the Threads text, with the captions and the Drive links in the event. Pure, so the plan
// is tested without Google.
import { isLongSharedOn, LONG_SHARE_LABEL, LONG_SHARE_TARGETS, longShareBlock, longShareTime, longVideoLabel } from './journeyLongShare.ts';
import { journeyPostTimes } from './journeyPlanning.ts';
import {
  JOURNEY_CAROUSEL_LABEL,
  JOURNEY_CAROUSEL_PLATFORMS,
  JOURNEY_REEL_PEAKS,
  isLongJourney,
  postCaption,
  type FullVideoLink,
  postCarouselCaption,
  type JourneyCarouselPlatform,
  type JourneyPlanName,
  type JourneyPlatform,
  type JourneyPost,
  type JourneyReelPeak,
  type JourneyReelSlot,
} from './journey.ts';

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
 * The day around each YouTube slot (morning, noon, evening), each platform at its own busiest time for Indonesian
 * women of 18–40. YouTube goes live 1–2 hours before the peak, as Shorts take a while to be spread; Facebook's
 * mothers are up first, after Subuh; Instagram at the peaks (after Subuh, the lunch break, after Isya); TikTok a
 * little later, as it keeps testing a reel for hours. Carousels fill the gaps between the reels, for saving.
 */
const MANUAL_REEL_PLATFORMS: readonly JourneyPlatform[] = ['instagram', 'facebook', 'tiktok'];
const reelTask = (key: string, platforms: readonly JourneyPlatform[], time: string): JourneyPostingTask => ({ key, kind: 'reel', platforms, time, dayOffset: 0 });
const carouselTask = (time: string, dayOffset = 0): JourneyPostingTask => ({ key: 'carousel', kind: 'carousel', platforms: JOURNEY_CAROUSEL_PLATFORMS, time, dayOffset });
export const JOURNEY_DAY_PLAN: readonly (readonly JourneyPostingTask[])[] = [
  [reelTask('reel-facebook', ['facebook'], '05:30'), reelTask('reel', ['instagram'], '06:30'), reelTask('reel-tiktok', ['tiktok'], '07:00'), carouselTask('09:00')],
  [reelTask('reel', ['instagram', 'facebook'], '12:00'), reelTask('reel-tiktok', ['tiktok'], '12:30'), carouselTask('15:30')],
  [reelTask('reel', ['instagram', 'facebook'], '19:30'), reelTask('reel-tiktok', ['tiktok'], '20:30'), carouselTask('21:30')],
];
/** The day plan of each named slot. */
const PLAN_INDEX: Record<Exclude<JourneyPlanName, 'extra'>, number> = { morning: 0, noon: 1, evening: 2 };
/** Which plan each YouTube slot of the day follows, by how many slots a day there are. */
const PLANS_BY_SLOT_COUNT: Record<number, readonly Exclude<JourneyPlanName, 'extra'>[]> = { 1: ['evening'], 2: ['morning', 'evening'], 3: ['morning', 'noon', 'evening'] };

/** The manual reels of a peak: Facebook's mothers first after Subuh, Instagram at the peak, TikTok a little later. */
export const reelTasksOf = (peak: JourneyReelPeak): readonly JourneyPostingTask[] => JOURNEY_DAY_PLAN[PLAN_INDEX[peak]].filter((task) => task.kind === 'reel');

/**
 * Two carousels a day, away from the reels: the lunch break, when women save something to read later, and the last
 * scroll before sleep, after the evening reels.
 */
export const JOURNEY_CAROUSEL_TIMES: readonly string[] = ['12:00', '21:30'];

/** How long each event blocks in the calendar. */
export const JOURNEY_EVENT_MINUTES = 15;
/** Google Calendar keeps up to 8192 characters of description; leave room for its own markup. */
const MAX_DESCRIPTION_CHARS = 8000;
/** Where the owner ticks what is posted while there is no checklist sheet yet (it only opens on the laptop). */
export const JOURNEY_DASHBOARD_URL = 'http://localhost:3000/journey';

/** One calendar event of a post. */
export interface JourneyCalendarEvent {
  key: string;
  /** Local "YYYY-MM-DDTHH:MM". */
  start: string;
  end: string;
  title: string;
  description: string;
  /** Everything of the moment is posted: the event stays as a record, without a reminder. */
  isDone: boolean;
  kind: JourneyPostingTask['kind'] | 'long';
}

/**
 * Google Calendar event colours: reels in Peacock blue, the carousels still to post in Tangerine, its warm
 * opposite, so the two stand apart at a glance; a carousel already posted falls back to the calendar's colour.
 * A long video to share is Grape purple.
 */
export const REEL_COLOR_ID = '7';
export const CAROUSEL_COLOR_ID = '6';
export const LONG_COLOR_ID = '3';

/** The colour of an event, or undefined for the calendar's own. */
export function eventColorId(event: Pick<JourneyCalendarEvent, 'kind' | 'isDone'>): string | undefined {
  if (event.kind === 'reel') return REEL_COLOR_ID;
  if (event.kind === 'long') return LONG_COLOR_ID;
  return event.isDone ? undefined : CAROUSEL_COLOR_ID;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The guests every posting event is shared with: valid e-mail addresses from the settings, each once, lower case. */
export function calendarGuests(emails: readonly string[] | undefined): string[] {
  return [...new Set((emails ?? []).map((e) => e.trim().toLowerCase()).filter((e) => EMAIL_PATTERN.test(e)))];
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
/** …and its carousel the next morning, after the morning carousel (09:00). */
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
 * The plan for a post's YouTube slot: the one set on the post, else by the slot's place among the day's times (a
 * later slot follows the last plan); an extra time outside the slots gets its own (see extraPlan).
 */
export function dayPlanFor(slot: string, times: readonly string[] | undefined, plan?: JourneyPlanName): readonly JourneyPostingTask[] {
  const name = plan ?? planNameOf(slot, times);
  return name === 'extra' ? extraPlan(slot.slice(11, 16)) : JOURNEY_DAY_PLAN[PLAN_INDEX[name]];
}

/** The plan a YouTube slot follows by its place among the day's times ('extra' outside them); a later slot takes the last. */
export function planNameOf(slot: string, times: readonly string[] | undefined): JourneyPlanName {
  const slots = journeyPostTimes(times);
  const order = slots.indexOf(slot.slice(11, 16));
  if (order < 0) return 'extra';
  const names = PLANS_BY_SLOT_COUNT[slots.length] ?? PLANS_BY_SLOT_COUNT[3];
  return names[Math.min(order, names.length - 1)];
}

/** "HH.MM · HH.MM · …": when a platform's reel or carousel goes out in a day, for the sheet header. */
export function planTimesOf(kind: JourneyPostingTask['kind'], platform: JourneyPlatform, times: readonly string[] | undefined): string {
  let at: readonly string[] = JOURNEY_CAROUSEL_TIMES;
  if (kind === 'reel') {
    at = platform === 'youtube' ? journeyPostTimes(times) : JOURNEY_REEL_PEAKS.flatMap((peak) => reelTasksOf(peak).filter((t) => t.platforms.includes(platform)).map((t) => t.time));
  }
  return at.map((t) => t.replace(':', '.')).join(' · ');
}

/** A task of a post with the local moment it is due ("YYYY-MM-DDTHH:MM"). */
interface DatedTask {
  task: JourneyPostingTask;
  start: string;
}

/** What a post's planned times are read from. */
export type PlannedPost = Pick<JourneyPost, 'scheduledFor' | 'postingPlan' | 'reelSlot' | 'carouselAt' | 'format' | 'longShareAt'>;

/**
 * Every manual posting task of a post with when it is due: the reels at their queued peak, the carousel at its queued
 * time; an older post without them follows its YouTube slot's day plan.
 */
export function datedTasks(post: PlannedPost, times: readonly string[] | undefined): DatedTask[] {
  const slotPlan = post.scheduledFor ? dayPlanFor(post.scheduledFor, times, post.postingPlan) : [];
  const onSlotDay = (task: JourneyPostingTask): DatedTask => ({ task, start: `${shiftDate(post.scheduledFor!.slice(0, 10), task.dayOffset)}T${task.time}` });
  const { reelSlot, carouselAt } = post;
  const reels = reelSlot
    ? reelTasksOf(reelSlot.plan).map((task) => ({ task, start: `${reelSlot.date}T${task.time}` }))
    : slotPlan.filter((t) => t.kind === 'reel').map(onSlotDay);
  const carousels = carouselAt ? [{ task: carouselTask(carouselAt.slice(11, 16)), start: carouselAt }] : slotPlan.filter((t) => t.kind === 'carousel').map(onSlotDay);
  return [...reels, ...carousels];
}

/** How many days ahead a queue looks for a free place. */
const QUEUE_SEARCH_DAYS = 365;

type QueuedPost = Pick<JourneyPost, 'id' | 'status' | 'reelSlot' | 'carouselAt'>;
const holdsPlace = (post: QueuedPost, exceptIds: ReadonlySet<string>) => post.status !== 'rejected' && !exceptIds.has(post.id);
const reelKey = (slot: JourneyReelSlot) => `${slot.date}/${slot.plan}`;

/** The first reel peak after `nowLocal` that no other post's reels hold, from `nowLocal`'s day on. */
export function nextReelSlot(posts: readonly QueuedPost[], nowLocal: string, exceptIds: ReadonlySet<string> = new Set()): JourneyReelSlot | undefined {
  const held = new Set(posts.filter((p) => p.reelSlot && holdsPlace(p, exceptIds)).map((p) => reelKey(p.reelSlot!)));
  for (let day = 0; day < QUEUE_SEARCH_DAYS; day++) {
    const date = shiftDate(nowLocal.slice(0, 10), day);
    for (const plan of JOURNEY_REEL_PEAKS) {
      const slot = { date, plan };
      if (`${date}T${reelTasksOf(plan)[0].time}` > nowLocal && !held.has(reelKey(slot))) return slot;
    }
  }
  return undefined;
}

/** The first carousel time after `nowLocal` that no other post's carousel holds. */
export function nextCarouselTime(posts: readonly QueuedPost[], nowLocal: string, exceptIds: ReadonlySet<string> = new Set()): string | undefined {
  const held = new Set(posts.filter((p) => p.carouselAt && holdsPlace(p, exceptIds)).map((p) => p.carouselAt!));
  for (let day = 0; day < QUEUE_SEARCH_DAYS; day++) {
    const date = shiftDate(nowLocal.slice(0, 10), day);
    const free = JOURNEY_CAROUSEL_TIMES.map((time) => `${date}T${time}`).find((at) => at > nowLocal && !held.has(at));
    if (free) return free;
  }
  return undefined;
}

/**
 * When the plan posts a post's reel or carousel on a platform, local "YYYY-MM-DDTHH:MM" (the YouTube reel goes live
 * at its slot); undefined before the post has a slot. A long video has one moment for Facebook and its stories, and
 * no carousel.
 */
export function plannedPostingTime(
  post: PlannedPost,
  times: readonly string[] | undefined,
  kind: JourneyPostingTask['kind'],
  platform: JourneyPlatform,
): string | undefined {
  if (kind === 'reel' && platform === 'youtube') return post.scheduledFor;
  if (isLongJourney(post)) return kind === 'reel' ? longShareTime(post) : undefined;
  return datedTasks(post, times).find(({ task }) => task.kind === kind && task.platforms.includes(platform))?.start;
}

/** Platforms of a task the post is not on yet. */
function platformsToDo(post: Pick<JourneyPost, 'posted' | 'carouselPosted'>, task: JourneyPostingTask): JourneyPlatform[] {
  return task.platforms.filter((platform) => (task.kind === 'reel' ? !post.posted?.[platform] : !post.carouselPosted?.[platform as JourneyCarouselPlatform]));
}

/** The links an event carries: the post's Drive folder, the video file, the checklist to tick. */
function linkLines(post: Pick<JourneyPost, 'id' | 'drive' | 'files'>, kind: JourneyCalendarEvent['kind'], checklistUrl?: string): string[] {
  const lines: string[] = [];
  if (post.drive) {
    lines.push(`📁 Folder Google Drive: ${post.drive.url}`);
    const reelId = post.files?.reel ? post.drive.files[post.files.reel] : undefined;
    if (kind !== 'carousel' && reelId) lines.push(`🎬 Video ${kind === 'long' ? 'panjang' : 'reel'}: https://drive.google.com/file/d/${reelId}/view`);
    if (kind === 'carousel') {
      const slides = (post.files?.slides ?? []).flatMap((name, i) => {
        const fileId = post.drive!.files[name];
        return fileId ? [`   Slide ${i + 1}: https://drive.google.com/file/d/${fileId}/view`] : [];
      });
      lines.push('🖼️ Slide carousel (urut dari slide 1):', ...slides);
    }
  }
  lines.push(`✅ Centang setelah diposting: ${checklistUrl ?? `${JOURNEY_DASHBOARD_URL}/${post.id}`}`);
  return lines;
}

/** Ready-to-paste caption blocks, one per platform of the task, with the title where the platform asks for one. */
function captionBlocks(post: Pick<JourneyPost, 'script' | 'captions' | 'carouselCaptions'> & FullVideoLink, kind: JourneyPostingTask['kind'], platforms: readonly JourneyPlatform[]): string[] {
  return platforms.map((platform) => {
    const caption = kind === 'reel' ? postCaption(post, platform) : postCarouselCaption(post, platform as JourneyCarouselPlatform);
    const title = caption?.title ? `Judul: ${caption.title}\n` : '';
    const name = kind === 'reel' ? PLATFORM_NAME[platform] : JOURNEY_CAROUSEL_LABEL[platform as JourneyCarouselPlatform];
    return `=== ${name} ===\n${title}${caption?.text ?? ''}`;
  });
}

/** Event names of a task's platforms (YouTube's carousel goes on its Posts tab). */
function platformNames(kind: JourneyPostingTask['kind'], platforms: readonly JourneyPlatform[]): string[] {
  return platforms.map((p) => (kind === 'carousel' && p === 'youtube' ? 'YouTube (tab Postingan)' : PLATFORM_NAME[p]));
}

type CalendarPost = Pick<JourneyPost, 'id' | 'script' | 'captions' | 'carouselCaptions' | 'drive' | 'files' | 'posted' | 'facebookStory' | 'carouselPosted'> & PlannedPost & FullVideoLink;

/** A long video's one event: the whole video on Facebook and a clip as the Facebook, Instagram and TikTok story. */
function longShareEvents(post: CalendarPost, checklistUrl?: string): JourneyCalendarEvent[] {
  const start = longShareTime(post);
  if (!start) return [];
  const title = longVideoLabel(post);
  const event = { key: 'long', start, end: addMinutes(start, JOURNEY_EVENT_MINUTES), kind: 'long' as const };
  const platforms = LONG_SHARE_TARGETS.filter((target) => !isLongSharedOn(post, target));
  const names = (platforms.length ? platforms : LONG_SHARE_TARGETS).map((platform) => LONG_SHARE_LABEL[platform]).join(', ');
  if (!platforms.length) return [{ ...event, title: `✅ ${title}`, description: `Sudah diposting di ${names}.`, isDone: true }];
  const header = [`🎞️ Video panjang di ${names}`, `Tayang di YouTube: ${post.scheduledFor?.replace('T', ' ') ?? '-'}`].join('\n');
  // the short stories go first: Facebook's long caption is what may be cut off
  const blocks = [...platforms].reverse().map((platform) => `=== ${LONG_SHARE_LABEL[platform]} ===\n${longShareBlock(post, platform)}`);
  const description = [header, linkLines(post, 'long', checklistUrl).join('\n'), ...blocks].join('\n\n');
  return [{ ...event, title, description: description.slice(0, MAX_DESCRIPTION_CHARS), isDone: false }];
}

/**
 * The calendar events of an approved post: one per task of its slot's day plan, for the platforms it is not on
 * yet; a task posted everywhere stays as a ✅ record, so the day still shows all its posts. Empty without a script
 * or a YouTube slot. `checklistUrl` is the sheet where the owner ticks what is posted.
 */
export function journeyCalendarEvents(
  post: CalendarPost,
  times: readonly string[] | undefined,
  checklistUrl?: string,
): JourneyCalendarEvent[] {
  if (!post.script) return [];
  if (isLongJourney(post)) return longShareEvents(post, checklistUrl);
  return datedTasks(post, times).map(({ task, start }) => {
    const platforms = platformsToDo(post, task);
    const end = addMinutes(start, JOURNEY_EVENT_MINUTES);
    if (!platforms.length) {
      const all = platformNames(task.kind, task.platforms).join(', ');
      return { key: task.key, start, end, title: `✅ ${KIND_LABEL[task.kind]} · ${all} · ${post.script!.title}`, description: `Sudah diposting di ${all}.`, isDone: true, kind: task.kind };
    }
    const names = platformNames(task.kind, platforms);
    const header = [`${KIND_LABEL[task.kind]} di ${names.join(', ')}`, ...(post.scheduledFor ? [`Tayang di YouTube Shorts: ${post.scheduledFor.replace('T', ' ')}`] : [])];
    const description = [header.join('\n'), linkLines(post, task.kind, checklistUrl).join('\n'), ...captionBlocks(post, task.kind, platforms)].join('\n\n');
    return { key: task.key, start, end, title: `${KIND_LABEL[task.kind]} · ${names.join(', ')} · ${post.script!.title}`, description: description.slice(0, MAX_DESCRIPTION_CHARS), isDone: false, kind: task.kind };
  });
}

/** Why the last calendar sync failed, when it failed after the last good one; undefined otherwise. */
export function lastCalendarProblem(post: Pick<JourneyPost, 'log'>): string | undefined {
  const last = [...post.log].reverse().find((entry) => entry.by === 'kalender');
  return last && !last.message.startsWith('Jadwal posting') ? last.message : undefined;
}

/** What requeueing changes on one post. */
export interface JourneyRequeue {
  reelSlot?: JourneyReelSlot;
  carouselAt?: string;
  postingPlan?: JourneyPlanName;
}

type RequeuedPost = QueuedPost & PlannedPost & Pick<JourneyPost, 'posted' | 'carouselPosted' | 'format'>;

const hasReelsToPost = (post: RequeuedPost) => MANUAL_REEL_PLATFORMS.some((platform) => !post.posted?.[platform]);
const hasCarouselToPost = (post: RequeuedPost) => JOURNEY_CAROUSEL_PLATFORMS.some((platform) => !post.carouselPosted?.[platform]);

/**
 * Moves the approved posts' manual posting onto the two-a-day queues from `fromDate` ("YYYY-MM-DD") on, in YouTube
 * order: the reels not posted yet that were due on or after that day, and every carousel not posted yet (late ones
 * too). Reels due before that day stay where they are. Every post also gets its day plan written down, so changing
 * the YouTube times later does not move its posts.
 */
export function requeueSocialPosting(posts: readonly RequeuedPost[], times: readonly string[] | undefined, fromDate: string): Map<string, JourneyRequeue> {
  const approved = posts.filter((p) => p.scheduledFor && p.format !== 'long' && (p.status === 'ready' || p.status === 'posted')).sort((a, b) => a.scheduledFor!.localeCompare(b.scheduledFor!));
  const reelDay = (post: RequeuedPost) => datedTasks(post, times).find(({ task }) => task.kind === 'reel')?.start.slice(0, 10) ?? '';
  const moveReels = approved.filter((p) => hasReelsToPost(p) && reelDay(p) >= fromDate);
  const moveCarousels = approved.filter(hasCarouselToPost);
  const start = `${fromDate}T00:00`;
  const changes = new Map<string, JourneyRequeue>();
  const change = (id: string) => changes.get(id) ?? (changes.set(id, {}), changes.get(id)!);

  for (const post of approved) if (!post.postingPlan) change(post.id).postingPlan = planNameOf(post.scheduledFor!, times);
  // the moved posts give up their places; each takes the next free one in YouTube order
  const queue: QueuedPost[] = posts.map((p) => ({ ...p }));
  const movedReels = new Set(moveReels.map((p) => p.id));
  const movedCarousels = new Set(moveCarousels.map((p) => p.id));
  for (const p of queue) {
    if (movedReels.has(p.id)) p.reelSlot = undefined;
    if (movedCarousels.has(p.id)) p.carouselAt = undefined;
  }
  for (const post of moveReels) {
    const slot = nextReelSlot(queue, start);
    if (!slot) break;
    change(post.id).reelSlot = slot;
    queue.find((p) => p.id === post.id)!.reelSlot = slot;
  }
  for (const post of moveCarousels) {
    const at = nextCarouselTime(queue, start);
    if (!at) break;
    change(post.id).carouselAt = at;
    queue.find((p) => p.id === post.id)!.carouselAt = at;
  }
  return changes;
}
