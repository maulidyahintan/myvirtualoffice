// Upload an approved tasnie.journey post to the owner's Google Drive: Tasnie Journey / <day · title> / reel,
// slides and caption sheet. A second upload replaces the files in the same folder instead of adding copies.
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { drive_v3 } from 'googleapis';
import { getJourneyPost, isoToLocal, listJourneyPosts, loadConfig, withFullVideo, journeyDriveFiles, journeyDriveFolderName, journeyFilesDir, JOURNEY_DRIVE_ROOT, updateJourneyPost, type JourneyDriveFile } from '@kantor/shared';
import { planLongShare } from '../journeyLongShare.ts';
import { driveClient } from './client.ts';

const FOLDER_MIME = 'application/vnd.google-apps.folder';

/** Drive asked to do the work, so tests can hand in a fake one. */
export type DriveApi = Pick<drive_v3.Drive, 'files'>;

/** Drive search text with the quotes and backslashes of `value` escaped. */
const quoted = (value: string) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** The app's "Tasnie Journey" folder, made the first time (drive.file only sees folders this app made). */
async function rootFolder(drive: DriveApi): Promise<string> {
  const found = await drive.files.list({ q: `name = ${quoted(JOURNEY_DRIVE_ROOT)} and mimeType = '${FOLDER_MIME}' and trashed = false`, fields: 'files(id)', pageSize: 1 });
  const id = found.data.files?.[0]?.id;
  if (id) return id;
  const made = await drive.files.create({ requestBody: { name: JOURNEY_DRIVE_ROOT, mimeType: FOLDER_MIME }, fields: 'id' });
  return made.data.id!;
}

/** Whether a Drive file still exists outside the bin. */
async function stillThere(drive: DriveApi, id: string): Promise<boolean> {
  try {
    const file = await drive.files.get({ fileId: id, fields: 'trashed' });
    return !file.data.trashed;
  } catch (error) {
    // deleted for good, or never visible to this app: make it again
    console.warn(`File Drive ${id} tidak ditemukan lagi:`, error instanceof Error ? error.message : error);
    return false;
  }
}

/** The post's folder: the one from the last upload (renamed to the current title), or a new one. */
async function postFolder(drive: DriveApi, name: string, previous?: string): Promise<{ id: string; reused: boolean }> {
  if (previous && (await stillThere(drive, previous))) {
    await drive.files.update({ fileId: previous, requestBody: { name } });
    return { id: previous, reused: true };
  }
  const parent = await rootFolder(drive);
  const made = await drive.files.create({ requestBody: { name, mimeType: FOLDER_MIME, parents: [parent] }, fields: 'id' });
  return { id: made.data.id!, reused: false };
}

function body(file: JourneyDriveFile, dir: string): Readable {
  return file.localFile ? fs.createReadStream(path.join(dir, file.localFile)) : Readable.from([file.text ?? '']);
}

/** Put one file in the folder, replacing the earlier upload of the same name. */
async function putFile(drive: DriveApi, folderId: string, file: JourneyDriveFile, dir: string, previousId?: string): Promise<string> {
  // the file is opened only when it is sent, so a check that fails leaves no open file behind
  const media = () => ({ mimeType: file.mimeType, body: body(file, dir) });
  if (previousId && (await stillThere(drive, previousId))) {
    await drive.files.update({ fileId: previousId, media: media(), ...(file.driveName ? { requestBody: { name: file.driveName } } : {}) });
    return previousId;
  }
  const made = await drive.files.create({ requestBody: { name: file.driveName ?? file.name, parents: [folderId] }, media: media(), fields: 'id' });
  return made.data.id!;
}

/** What an upload sends. */
export interface DriveUploadOptions {
  textOnly?: boolean;
}

/**
 * Upload the post's ready-to-post files to Drive and remember the folder on the post. Files that went away
 * (fewer slides after a re-render) are moved to Drive's bin. With `textOnly` only the caption sheet is sent again; the
 * video and slides already there stay.
 */
export async function uploadJourneyToDrive(id: string, drive: DriveApi | undefined = driveClient(), { textOnly = false }: DriveUploadOptions = {}): Promise<string> {
  if (!drive) throw new Error('Google Drive belum terhubung. Jalankan sekali: npm run auth:drive');
  planLongShare(id);
  const post = getJourneyPost(id);
  if (!post) throw new Error(`Postingan journey ${id} tidak ditemukan`);
  const cfg = loadConfig();
  const files = journeyDriveFiles(withFullVideo(post, listJourneyPosts(), isoToLocal(new Date().toISOString(), cfg.timeZone)), cfg.journeySchedule?.times);
  if (!files.some((f) => f.localFile)) throw new Error('Belum ada reel atau carousel untuk diunggah');
  const dir = journeyFilesDir(id);
  const missing = files.filter((f) => f.localFile && !fs.existsSync(path.join(dir, f.localFile)));
  if (missing.length) throw new Error(`File tidak ada di laptop: ${missing.map((f) => f.name).join(', ')}`);

  const folder = await postFolder(drive, journeyDriveFolderName(post), post.drive?.folderId);
  const before = folder.reused ? (post.drive?.files ?? {}) : {};
  const uploaded: Record<string, string> = {};
  for (const file of files) {
    const kept = textOnly && file.localFile ? before[file.name] : undefined;
    // a video that stays still takes its current name, which follows its title and slot
    if (kept && file.driveName) await drive.files.update({ fileId: kept, requestBody: { name: file.driveName } });
    uploaded[file.name] = kept ?? (await putFile(drive, folder.id, file, dir, before[file.name]));
  }
  for (const [name, fileId] of Object.entries(before)) {
    if (!uploaded[name]) await drive.files.update({ fileId, requestBody: { trashed: true } });
  }

  const url = `https://drive.google.com/drive/folders/${folder.id}`;
  updateJourneyPost(id, (p) => {
    p.drive = { folderId: folder.id, url, uploadedAt: new Date().toISOString(), files: uploaded };
    p.log.push({ time: new Date().toISOString(), by: 'drive', message: textOnly ? 'Caption di Google Drive diperbarui' : `Diunggah ke Google Drive (${files.length} file)` });
  });
  return url;
}

/** Upload, and note a failure on the post instead of failing the approval that started it. */
export async function uploadJourneyToDriveLogged(id: string, options?: DriveUploadOptions): Promise<void> {
  try {
    console.log(`Google Drive: ${await uploadJourneyToDrive(id, driveClient(), options)}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    updateJourneyPost(id, (p) => {
      p.log.push({ time: new Date().toISOString(), by: 'drive', message: `Gagal mengunggah ke Google Drive: ${message.slice(0, 300)}` });
    });
    throw error;
  }
}
