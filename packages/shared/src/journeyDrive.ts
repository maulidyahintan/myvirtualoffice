// What an approved tasnie.journey post puts in the owner's Google Drive: one folder per post with the files ready
// to post. Pure, so the folder name, the file list and the caption sheet are tested without Drive.
import { JOURNEY_PLATFORMS, JOURNEY_PLATFORM_LABEL, postCaption, type JourneyPlatform, type JourneyPost } from './journey.ts';

/** The owner's Drive login, in data/secrets (apart from the YouTube one: the accounts may differ). */
export const DRIVE_TOKEN_FILE = 'drive-token.json';
/** Busy marker of a post's Drive upload, apart from its production work so both can run. */
export const journeyDriveMarker = (id: string) => `journey-drive-${id}`;

/** The Drive folder holding every journey post's folder. */
export const JOURNEY_DRIVE_ROOT = 'Tasnie Journey';
/** The sheet of ready-to-paste captions inside each post's folder. */
export const JOURNEY_DRIVE_CAPTION_FILE = 'caption.txt';
const FOLDER_TITLE_MAX_CHARS = 80;

/** Folder of a post: "2026-12-18 · Judul" (the planned day, else the day it was made). */
export function journeyDriveFolderName(post: Pick<JourneyPost, 'scheduledFor' | 'created' | 'idea' | 'script'>): string {
  const day = (post.scheduledFor ?? post.created).slice(0, 10);
  const title = (post.script?.title ?? post.idea.theme).replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim();
  const short = title.length > FOLDER_TITLE_MAX_CHARS ? `${title.slice(0, FOLDER_TITLE_MAX_CHARS - 1).trimEnd()}…` : title;
  return `${day} · ${short}`;
}

/** One file to put in the post's Drive folder. */
export interface JourneyDriveFile {
  name: string;
  mimeType: string;
  /** A file in the post's folder on disk, relative to it… */
  localFile?: string;
  /** …or text written on the fly. */
  text?: string;
}

const MIME_BY_EXTENSION: Record<string, string> = { mp4: 'video/mp4', jpg: 'image/jpeg', png: 'image/png', zip: 'application/zip' };
const mimeOf = (file: string) => MIME_BY_EXTENSION[file.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream';

/**
 * The captions of every platform with the time to post each, and the schedule, for copying while posting by hand.
 * `postTimes` holds each platform's local "YYYY-MM-DDTHH:MM".
 */
export function journeyCaptionSheet(post: Pick<JourneyPost, 'script' | 'scheduledFor' | 'captions'>, postTimes: Partial<Record<JourneyPlatform, string>> = {}): string {
  if (!post.script) return '';
  const blocks = JOURNEY_PLATFORMS.map((platform) => {
    const caption = postCaption(post, platform)!;
    const when = postTimes[platform] ? `Posting: ${postTimes[platform]!.replace('T', ' ')}` : '';
    return [`=== ${JOURNEY_PLATFORM_LABEL[platform]} ===`, when, caption.title ? `Judul: ${caption.title}` : '', caption.text].filter(Boolean).join('\n');
  });
  const header = [post.script.title, post.scheduledFor ? `Jadwal tayang: ${post.scheduledFor.replace('T', ' ')}` : ''].filter(Boolean).join('\n');
  return `${[header, ...blocks].join('\n\n')}\n`;
}

/** The ready-to-post files of a post: the reel, the carousel slides and the caption sheet. */
export function journeyDriveFiles(post: Pick<JourneyPost, 'files' | 'script' | 'scheduledFor' | 'captions'>, postTimes: Partial<Record<JourneyPlatform, string>> = {}): JourneyDriveFile[] {
  const files: JourneyDriveFile[] = [];
  if (post.files?.reel) files.push({ name: post.files.reel, mimeType: mimeOf(post.files.reel), localFile: post.files.reel });
  for (const slide of post.files?.slides ?? []) files.push({ name: slide, mimeType: mimeOf(slide), localFile: slide });
  const sheet = journeyCaptionSheet(post, postTimes);
  if (sheet) files.push({ name: JOURNEY_DRIVE_CAPTION_FILE, mimeType: 'text/plain', text: sheet });
  return files;
}

/** Why the last Drive upload failed, when it failed after the last good upload; undefined otherwise. */
export function lastDriveProblem(post: Pick<JourneyPost, 'log'>): string | undefined {
  const last = [...post.log].reverse().find((entry) => entry.by === 'drive');
  return last?.message.startsWith('Gagal') ? last.message : undefined;
}
