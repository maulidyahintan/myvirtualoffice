// What an approved tasnie.journey post puts in the owner's Google Drive: one folder per post with the files ready
// to post. Pure, so the folder name, the file list and the caption sheet are tested without Drive.
import {
  JOURNEY_CAROUSEL_LABEL,
  JOURNEY_CAROUSEL_PLATFORMS,
  JOURNEY_PLATFORM_LABEL,
  JOURNEY_REEL_PLATFORMS,
  isLongJourney,
  postCaption,
  postCarouselCaption,
  type FullVideoLink,
  type JourneyPost,
} from './journey.ts';
import { plannedPostingTime, type PlannedPost } from './journeyCalendar.ts';
import { LONG_SHARE_LABEL, LONG_SHARE_TARGETS, longShareBlock, longShareTime, longVideoName, longVideoTitle } from './journeyLongShare.ts';

/** The owner's Drive login, in data/secrets (apart from the YouTube one: the accounts may differ). */
export const DRIVE_TOKEN_FILE = 'drive-token.json';
/** Busy marker of a post's Drive upload, apart from its production work so both can run. */
export const journeyDriveMarker = (id: string) => `journey-drive-${id}`;

/** The Drive folder holding every journey post's folder. */
export const JOURNEY_DRIVE_ROOT = 'Tasnie Journey';
/** The sheet of ready-to-paste captions inside each post's folder. */
export const JOURNEY_DRIVE_CAPTION_FILE = 'caption.txt';
const FOLDER_TITLE_MAX_CHARS = 80;

/** Folder of a post: "2026-12-18 · Judul" (the planned day, else the day it was made), so folders sort by date. */
export function journeyDriveFolderName(post: Pick<JourneyPost, 'scheduledFor' | 'created' | 'idea' | 'script' | 'captions' | 'format'>): string {
  const day = (post.scheduledFor ?? post.created).slice(0, 10);
  if (isLongJourney(post)) return `${day} · ${longVideoName(post)}`;
  const title = (post.script?.title ?? post.idea.theme).replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim();
  const short = title.length > FOLDER_TITLE_MAX_CHARS ? `${title.slice(0, FOLDER_TITLE_MAX_CHARS - 1).trimEnd()}…` : title;
  return `${day} · ${short}`;
}

/** One file to put in the post's Drive folder. */
export interface JourneyDriveFile {
  /** What the post remembers the file by (see JourneyDriveCopy.files), and its name in Drive unless `driveName` is set. */
  name: string;
  driveName?: string;
  mimeType: string;
  /** A file in the post's folder on disk, relative to it… */
  localFile?: string;
  /** …or text written on the fly. */
  text?: string;
}

const MIME_BY_EXTENSION: Record<string, string> = { mp4: 'video/mp4', jpg: 'image/jpeg', png: 'image/png', zip: 'application/zip' };
const mimeOf = (file: string) => MIME_BY_EXTENSION[file.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream';

type SheetPost = Pick<JourneyPost, 'script' | 'captions' | 'carouselCaptions' | 'posted'> & PlannedPost & FullVideoLink;

/** One platform's block of the sheet: its name, when the plan posts it, its title and caption. */
function sheetBlock(name: string, when: string | undefined, caption: { title?: string; text: string } | undefined): string {
  return [`=== ${name} ===`, when ? `Posting: ${when.replace('T', ' ')} WIB` : '', caption?.title ? `Judul: ${caption.title}` : '', caption?.text ?? ''].filter(Boolean).join('\n');
}

/** A long video's texts: what is on YouTube, the Facebook caption, and the text and link of each story. */
function longShareSheet(post: SheetPost): string {
  const at = longShareTime(post);
  const header = [longVideoTitle(post), post.scheduledFor ? `Tayang di YouTube: ${post.scheduledFor.replace('T', ' ')}` : '', post.posted?.youtube?.url ?? ''].filter(Boolean).join('\n');
  return `${[header, '##### VIDEO PANJANG #####', ...LONG_SHARE_TARGETS.map((p) => sheetBlock(LONG_SHARE_LABEL[p], at, { text: longShareBlock(post, p) }))].join('\n\n')}\n`;
}

/** The reel and carousel captions of every platform with when to post them, for copying while posting by hand. */
export function journeyCaptionSheet(post: SheetPost, times?: readonly string[]): string {
  if (!post.script) return '';
  if (isLongJourney(post)) return longShareSheet(post);
  const reels = JOURNEY_REEL_PLATFORMS.map((p) => sheetBlock(JOURNEY_PLATFORM_LABEL[p], plannedPostingTime(post, times, 'reel', p), postCaption(post, p)));
  const carousels = JOURNEY_CAROUSEL_PLATFORMS.map((p) => sheetBlock(JOURNEY_CAROUSEL_LABEL[p], plannedPostingTime(post, times, 'carousel', p), postCarouselCaption(post, p)));
  const header = [post.script.title, post.scheduledFor ? `Tayang di YouTube: ${post.scheduledFor.replace('T', ' ')}` : ''].filter(Boolean).join('\n');
  return `${[header, '##### REEL (video) #####', ...reels, '##### CAROUSEL (slide) #####', ...carousels].join('\n\n')}\n`;
}

/** The ready-to-post files of a post: the reel, the carousel slides and the caption sheet. */
export function journeyDriveFiles(post: SheetPost & Pick<JourneyPost, 'files' | 'created' | 'idea'>, times?: readonly string[]): JourneyDriveFile[] {
  const files: JourneyDriveFile[] = [];
  if (post.files?.reel) {
    const extension = post.files.reel.split('.').pop();
    const driveName = isLongJourney(post) ? `${journeyDriveFolderName(post)}.${extension}` : undefined;
    files.push({ name: post.files.reel, driveName, mimeType: mimeOf(post.files.reel), localFile: post.files.reel });
  }
  for (const slide of post.files?.slides ?? []) files.push({ name: slide, mimeType: mimeOf(slide), localFile: slide });
  const sheet = journeyCaptionSheet(post, times);
  if (sheet) files.push({ name: JOURNEY_DRIVE_CAPTION_FILE, mimeType: 'text/plain', text: sheet });
  return files;
}

/** Why the last Drive upload failed, when it failed after the last good upload; undefined otherwise. */
export function lastDriveProblem(post: Pick<JourneyPost, 'log'>): string | undefined {
  const last = [...post.log].reverse().find((entry) => entry.by === 'drive');
  return last?.message.startsWith('Gagal') ? last.message : undefined;
}
