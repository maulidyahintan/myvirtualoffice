// tasnie.journey planning: posting slots and schedule, the per-platform "uploaded" checklist, the month calendar,
// the production report and the gallery. Pure, no Node APIs; local times are "YYYY-MM-DDTHH:MM" strings in the
// office's time zone, so they compare as text.
import {
  JOURNEY_CAROUSEL_PLATFORMS,
  JOURNEY_PLATFORMS,
  JOURNEY_REEL_PLATFORMS,
  JOURNEY_STATUS_LABEL,
  statusAfterPosting,
  type JourneyCarouselPlatform,
  type JourneyIdea,
  type JourneyPlatform,
  type JourneyPost,
  type JourneyReelPlatform,
  type JourneyStatus,
  type JourneyUpload,
} from './journey.ts';

/** When journey posts go out by default: the evening, when adults scroll after work and maghrib. */
export const DEFAULT_JOURNEY_POST_TIMES: readonly string[] = ['11:00', '16:00'];
/** At most this many posting times a day can be set. */
export const MAX_JOURNEY_POST_TIMES = 4;
/** How far ahead a free slot is looked for (days). */
const SLOT_SEARCH_DAYS = 120;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const LOCAL_PATTERN = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;
const MS_PER_DAY = 86_400_000;

/** A posting-times list the owner typed, kept valid, sorted and without repeats (the default when empty). */
export function journeyPostTimes(times: readonly string[] | undefined): string[] {
  const valid = [...new Set((times ?? []).map((t) => t.trim()).filter((t) => TIME_PATTERN.test(t)))].sort((a, b) => a.localeCompare(b));
  return valid.length ? valid.slice(0, MAX_JOURNEY_POST_TIMES) : [...DEFAULT_JOURNEY_POST_TIMES];
}

/** Whether a "YYYY-MM-DDTHH:MM" local time is well formed. */
export const isLocalTime = (value: string) => LOCAL_PATTERN.test(value);

/** The date `days` after a "YYYY-MM-DD" date. */
export function addLocalDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/**
 * The first posting slot after `nowLocal` that no other post holds: today's later times first, then the next days.
 * Undefined when nothing is free within the search window.
 */
export function nextJourneySlot(posts: readonly Pick<JourneyPost, 'id' | 'scheduledFor' | 'status' | 'format'>[], times: readonly string[], nowLocal: string, exceptId?: string): string | undefined {
  // long videos keep their own daily slot (see journeyLong.ts) and leave the Shorts' alone
  const held = posts.filter((p) => p.id !== exceptId && p.scheduledFor && p.status !== 'rejected' && p.format !== 'long').map((p) => p.scheduledFor!);
  const taken = new Set(held);
  const slots = journeyPostTimes(times);
  // a day is full once it holds as many posts as there are daily slots, also when they sit at other times
  // (posts kept on the old slots after the times changed, or an extra post)
  const postsOn = (date: string) => held.filter((slot) => slot.startsWith(date)).length;
  const today = nowLocal.slice(0, 10);
  for (let day = 0; day < SLOT_SEARCH_DAYS; day++) {
    const date = addLocalDays(today, day);
    if (postsOn(date) >= slots.length) continue;
    for (const time of slots) {
      const slot = `${date}T${time}`;
      if (slot > nowLocal && !taken.has(slot)) return slot;
    }
  }
  return undefined;
}

/**
 * The YouTube slot a post gets when the owner approves it: the time it already holds when that is still ahead and
 * nobody else holds it, else the nearest free slot.
 */
export function approvalSlot(
  post: Pick<JourneyPost, 'id' | 'scheduledFor'>,
  posts: readonly Pick<JourneyPost, 'id' | 'scheduledFor' | 'status' | 'format'>[],
  times: readonly string[],
  nowLocal: string,
): string | undefined {
  const held = post.scheduledFor;
  const takenByOther = posts.some((p) => p.id !== post.id && p.status !== 'rejected' && p.format !== 'long' && p.scheduledFor === held);
  if (held && held > nowLocal && !takenByOther) return held;
  return nextJourneySlot(posts, times, nowLocal, post.id);
}

/** A reel waiting to be watched and approved, and the slot it would get if approved now (in that order). */
export interface ProjectedSlot<P> {
  post: P;
  slot: string;
}

/**
 * Where the reels waiting in "Tonton & setujui" would go if the owner approved them one after another, oldest
 * first: each takes the nearest slot left free by the scheduled posts and the ones projected before it.
 */
export function projectedSlots<P extends Pick<JourneyPost, 'id' | 'scheduledFor' | 'status' | 'created' | 'format'>>(
  posts: readonly P[],
  times: readonly string[],
  nowLocal: string,
): ProjectedSlot<P>[] {
  const reels = posts.filter((p) => p.format !== 'long');
  const taken: Pick<JourneyPost, 'id' | 'scheduledFor' | 'status'>[] = reels.filter((p) => p.status === 'ready' || p.status === 'posted');
  const waiting = reels.filter((p) => p.status === 'needs_review').sort((a, b) => a.created.localeCompare(b.created));
  const projected: ProjectedSlot<P>[] = [];
  for (const post of waiting) {
    const slot = approvalSlot(post, taken, times, nowLocal);
    if (!slot) break;
    projected.push({ post, slot });
    taken.push({ id: post.id, scheduledFor: slot, status: 'ready' });
  }
  return projected;
}

/** The last day with a post, scheduled or projected (YYYY-MM-DD), or undefined when there is none ahead. */
export function stockLastsUntil(slots: readonly (string | undefined)[], nowLocal: string): string | undefined {
  const ahead = slots.filter((s): s is string => Boolean(s && s > nowLocal)).sort();
  return ahead.at(-1)?.slice(0, 10);
}

const WEB_LINK = /^https?:\/\/\S+$/;

/**
 * Uploads after the owner ticked where something is posted: ticked platforms keep their first time (new ones get
 * `nowIso`) and take the link typed for them, else keep the old one; unticked ones are removed.
 */
export function tickedUploads<P extends string>(
  platforms: readonly P[],
  previous: Partial<Record<P, JourneyUpload>> | undefined,
  ticked: readonly string[],
  nowIso: string,
  links: Partial<Record<string, string>> = {},
): Partial<Record<P, JourneyUpload>> {
  const uploads: Partial<Record<P, JourneyUpload>> = {};
  for (const platform of platforms) {
    if (!ticked.includes(platform)) continue;
    const link = links[platform]?.trim();
    const url = link && WEB_LINK.test(link) ? link : previous?.[platform]?.url;
    uploads[platform] = { at: previous?.[platform]?.at ?? nowIso, ...(url ? { url } : {}) };
  }
  return uploads;
}

/** The reel's posted record after the owner ticked its platforms (see tickedUploads), and the status it leads to with the carousel's. */
export function postedChecklist(
  previous: JourneyPost['posted'],
  ticked: readonly string[],
  nowIso: string,
  links: Partial<Record<string, string>> = {},
  carouselPosted?: JourneyPost['carouselPosted'],
  format?: JourneyPost['format'],
): { posted: NonNullable<JourneyPost['posted']>; status: JourneyStatus } {
  const posted = tickedUploads(JOURNEY_REEL_PLATFORMS, previous, ticked, nowIso, links);
  return { posted, status: statusAfterPosting(posted, carouselPosted, format) };
}

/** Which platforms a post is fully on (its reel and its carousel, where the platform gets them), in platform order. */
export function postedOn(post: Pick<JourneyPost, 'posted' | 'carouselPosted'>): Record<JourneyPlatform, boolean> {
  const isReelDone = (p: JourneyPlatform) => !isReelPlatform(p) || Boolean(post.posted?.[p]);
  const isCarouselDone = (p: JourneyPlatform) => !isCarouselPlatform(p) || Boolean(post.carouselPosted?.[p]);
  return Object.fromEntries(JOURNEY_PLATFORMS.map((p) => [p, isReelDone(p) && isCarouselDone(p)])) as Record<JourneyPlatform, boolean>;
}

const isReelPlatform = (p: JourneyPlatform): p is JourneyReelPlatform => (JOURNEY_REEL_PLATFORMS as readonly string[]).includes(p);
const isCarouselPlatform = (p: JourneyPlatform): p is JourneyCarouselPlatform => (JOURNEY_CAROUSEL_PLATFORMS as readonly string[]).includes(p);

/** The weeks of a "YYYY-MM" month, Monday first, each day as "YYYY-MM-DD" (days of the months around included). */
export function monthWeeks(month: string): string[][] {
  const first = `${month}-01`;
  const weekday = new Date(`${first}T00:00:00Z`).getUTCDay();
  let day = addLocalDays(first, -((weekday + 6) % 7));
  const weeks: string[][] = [];
  do {
    const week: string[] = [];
    for (let i = 0; i < 7; i++, day = addLocalDays(day, 1)) week.push(day);
    weeks.push(week);
  } while (day.slice(0, 7) === month);
  return weeks;
}

/** The "YYYY-MM" month `offset` months away. */
export function shiftMonth(month: string, offset: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + offset, 1));
  return date.toISOString().slice(0, 7);
}

/** The posts that hold their slot: approved or posted. One sent back for a revision keeps its old time but is not scheduled. */
export function scheduledPosts<P extends Pick<JourneyPost, 'status'>>(posts: readonly P[]): P[] {
  return posts.filter((p) => p.status === 'ready' || p.status === 'posted');
}

/** Scheduled posts per local date, earliest first. */
export function postsByDate<P extends Pick<JourneyPost, 'scheduledFor'>>(posts: readonly P[]): Map<string, P[]> {
  const byDate = new Map<string, P[]>();
  for (const post of [...posts].filter((p) => p.scheduledFor).sort((a, b) => a.scheduledFor!.localeCompare(b.scheduledFor!))) {
    const date = post.scheduledFor!.slice(0, 10);
    byDate.set(date, [...(byDate.get(date) ?? []), post]);
  }
  return byDate;
}

/** Posts that have something to download (reel or slides), newest first. */
export function journeyGallery<P extends Pick<JourneyPost, 'files' | 'status' | 'updated'>>(posts: readonly P[]): P[] {
  return posts.filter((p) => p.status !== 'rejected' && (p.files?.reel || p.files?.slides?.length)).sort((a, b) => b.updated.localeCompare(a.updated));
}

/** The production report of tasnie.journey. */
export interface JourneyReport {
  total: number;
  byStatus: { status: JourneyStatus; label: string; count: number }[];
  postedPerPlatform: Record<JourneyPlatform, number>;
  /** Posts on every platform. */
  postedEverywhere: number;
  /** Posts approved and waiting to be uploaded somewhere. */
  readyToPost: number;
  /** Posts put on a platform for the first time in the last 7 days. */
  postedLast7Days: number;
  themes: { theme: string; count: number }[];
  /** Ideas that became an approved reel, of all ideas not rejected (0..1). */
  ideaToReel: number;
}

const firstPostedAt = (post: Pick<JourneyPost, 'posted'>) =>
  Object.values(post.posted ?? {})
    .map((entry) => entry?.at ?? '')
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))[0];

/** Count what tasnie.journey made and posted, as of `nowIso`. */
export function journeyReport(posts: readonly JourneyPost[], nowIso: string): JourneyReport {
  const statuses = Object.keys(JOURNEY_STATUS_LABEL) as JourneyStatus[];
  const weekAgo = new Date(Date.parse(nowIso) - 7 * MS_PER_DAY).toISOString();
  const themes = new Map<string, number>();
  for (const post of posts) themes.set(post.idea.theme, (themes.get(post.idea.theme) ?? 0) + 1);
  const living = posts.filter((p) => p.status !== 'rejected');
  const reels = living.filter((p) => p.status === 'ready' || p.status === 'posted').length;
  return {
    total: posts.length,
    byStatus: statuses.map((status) => ({ status, label: JOURNEY_STATUS_LABEL[status], count: posts.filter((p) => p.status === status).length })).filter((s) => s.count),
    postedPerPlatform: Object.fromEntries(JOURNEY_PLATFORMS.map((platform) => [platform, posts.filter((p) => postedOn(p)[platform]).length])) as Record<JourneyPlatform, number>,
    postedEverywhere: posts.filter((p) => p.status === 'posted').length,
    readyToPost: posts.filter((p) => p.status === 'ready').length,
    postedLast7Days: posts.filter((p) => (firstPostedAt(p) ?? '') >= weekAgo).length,
    themes: [...themes].map(([theme, count]) => ({ theme, count })).sort((a, b) => b.count - a.count || a.theme.localeCompare(b.theme)),
    ideaToReel: living.length ? reels / living.length : 0,
  };
}

/** Limits of an idea the owner types in. */
export const MANUAL_IDEA_MAX_CHARS = 400;
/** The owner's own words may be a whole outline. */
export const MANUAL_IDEA_NOTES_MAX_CHARS = 3000;
/** How much of the owner's words labels the idea until the script has a title. */
export const IDEA_HEADLINE_MAX_CHARS = 80;

/** What the owner fills in: a theme, their own words and an optional source. */
export interface ManualIdeaFields {
  theme?: string;
  notes?: string;
  evidence?: string;
}

/** A short label from the owner's words: the first line, cut at a word within the limit. */
export function ideaHeadline(notes: string, maxChars = IDEA_HEADLINE_MAX_CHARS): string {
  const firstLine = notes.trim().split(/\r?\n/)[0].trim();
  if (firstLine.length <= maxChars) return firstLine;
  const cut = firstLine.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:!?-]+$/, '')}…`;
}

/** An idea typed by the owner, trimmed; problems (in Indonesian) when a field is missing or too long. */
export function manualJourneyIdea(fields: ManualIdeaFields): { idea?: JourneyIdea; problems: string[] } {
  const theme = (fields.theme ?? '').trim();
  const notes = (fields.notes ?? '').trim();
  const evidence = (fields.evidence ?? '').trim();
  const problems: string[] = [];
  if (!theme) problems.push('Tema wajib diisi');
  if (!notes) problems.push('Isi wajib diisi');
  if (theme.length > MANUAL_IDEA_MAX_CHARS) problems.push(`Tema terlalu panjang (maks ${MANUAL_IDEA_MAX_CHARS} huruf)`);
  if (notes.length > MANUAL_IDEA_NOTES_MAX_CHARS) problems.push(`Isi terlalu panjang (maks ${MANUAL_IDEA_NOTES_MAX_CHARS} huruf)`);
  if (evidence.length > MANUAL_IDEA_MAX_CHARS) problems.push(`Dalil / sumber terlalu panjang (maks ${MANUAL_IDEA_MAX_CHARS} huruf)`);
  if (problems.length) return { problems };
  return { idea: { theme, feeling: ideaHeadline(notes), angle: '', evidence, ownerNotes: notes }, problems };
}
