import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { text } from 'node:stream/consumers';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-drive-'));
process.env.KANTOR_ROOT = root;
fs.writeFileSync(path.join(root, 'kantor.config.json'), JSON.stringify({ timeZone: 'Asia/Jakarta' }));

const shared = await import('@kantor/shared');
const { uploadJourneyToDrive, uploadJourneyToDriveLogged } = await import('./journeyDrive.ts');
type DriveApi = import('./journeyDrive.ts').DriveApi;

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const ID = 'journey-uji';

type Media = { media?: { body?: NodeJS.ReadableStream } };
/** Read the sent file to the end, as Drive would, so no stream is left open. */
const drain = async ({ media }: Media) => {
  if (media?.body) await text(media.body);
};

/** A Drive in memory: enough of files.list/create/get/update for the uploader. */
function fakeDrive() {
  const files = new Map<string, { name: string; parents?: string[]; trashed?: boolean; mimeType?: string }>();
  let next = 0;
  const api = {
    list: vi.fn(async ({ q }: { q: string }) => ({
      data: { files: [...files].filter(([, f]) => q.includes(`'${f.name}'`) && f.mimeType?.includes('folder') && !f.trashed).map(([id]) => ({ id })) },
    })),
    create: vi.fn(async ({ requestBody, ...rest }: { requestBody: { name: string; parents?: string[]; mimeType?: string } } & Media) => {
      await drain(rest);
      const id = `id-${++next}`;
      files.set(id, { ...requestBody });
      return { data: { id } };
    }),
    get: vi.fn(async ({ fileId }: { fileId: string }) => {
      const file = files.get(fileId);
      if (!file) throw new Error('File not found');
      return { data: { trashed: Boolean(file.trashed) } };
    }),
    update: vi.fn(async ({ fileId, requestBody, ...rest }: { fileId: string; requestBody?: { name?: string; trashed?: boolean } } & Media) => {
      await drain(rest);
      Object.assign(files.get(fileId)!, requestBody ?? {});
      return { data: {} };
    }),
  };
  return { drive: { files: api } as unknown as DriveApi, files, api };
}

function savePost(slides: string[]) {
  const dir = shared.journeyFilesDir(ID);
  fs.mkdirSync(dir, { recursive: true });
  for (const file of ['reel.mp4', ...slides]) fs.writeFileSync(path.join(dir, file), 'x');
  const post = shared.createJourneyIdeaPost({ theme: 'lelah', feeling: 'capek', angle: '', evidence: '' } as never, 'uji');
  shared.saveJourneyPost({
    ...post,
    id: ID,
    status: 'ready',
    scheduledFor: '2026-12-18T19:30',
    script: { title: 'Maryam', beats: [], evidences: [], slides: [], caption: 'Simpan ini.', hashtags: ['renungan'], shortTitle: 'Capek' },
    files: { reel: 'reel.mp4', slides },
  });
}

beforeEach(() => {
  fs.rmSync(path.join(root, 'data'), { recursive: true, force: true });
  savePost(['slide-01.jpg', 'slide-02.jpg']);
});

describe('uploadJourneyToDrive', () => {
  it('makes Tasnie Journey / day · title with the reel, slides and caption sheet', async () => {
    const { drive, files } = fakeDrive();
    const url = await uploadJourneyToDrive(ID, drive);

    const folder = [...files].find(([, f]) => f.name === '2026-12-18 · Maryam')!;
    expect(files.get(folder[1].parents![0])!.name).toBe('Tasnie Journey');
    const inFolder = [...files.values()].filter((f) => f.parents?.[0] === folder[0]).map((f) => f.name);
    expect(inFolder).toEqual(['reel.mp4', 'slide-01.jpg', 'slide-02.jpg', 'caption.txt']);
    expect(url).toBe(`https://drive.google.com/drive/folders/${folder[0]}`);
    expect(shared.getJourneyPost(ID)!.drive?.url).toBe(url);
  });

  it('replaces the files in the same folder on a second upload and bins slides that went away', async () => {
    const { drive, files, api } = fakeDrive();
    await uploadJourneyToDrive(ID, drive);
    const first = shared.getJourneyPost(ID)!.drive!;
    savePost(['slide-01.jpg']);
    shared.updateJourneyPost(ID, (p) => (p.drive = first));
    api.create.mockClear();

    await uploadJourneyToDrive(ID, drive);

    expect(api.create).not.toHaveBeenCalled();
    expect(shared.getJourneyPost(ID)!.drive!.folderId).toBe(first.folderId);
    expect(files.get(first.files['slide-02.jpg'])!.trashed).toBe(true);
  });

  it('sends only the caption sheet again with textOnly, keeping the video and slides', async () => {
    const { drive, api } = fakeDrive();
    await uploadJourneyToDrive(ID, drive);
    const first = shared.getJourneyPost(ID)!.drive!;
    api.update.mockClear();

    await uploadJourneyToDrive(ID, drive, { textOnly: true });

    const sent = api.update.mock.calls.filter(([call]) => 'media' in call).map(([call]) => call.fileId);
    expect(sent).toEqual([first.files['caption.txt']]);
    expect(shared.getJourneyPost(ID)!.drive!.files).toEqual(first.files);
  });

  it("renames a long video already in Drive to its current name without sending it again", async () => {
    const { drive, files, api } = fakeDrive();
    shared.updateJourneyPost(ID, (p) => {
      p.format = 'long';
      p.scheduledFor = '2026-12-24T16:00';
      p.longShareAt = '2026-12-28T16:30';
    });
    await uploadJourneyToDrive(ID, drive);
    const video = shared.getJourneyPost(ID)!.drive!.files['reel.mp4'];
    files.get(video)!.name = 'video-panjang.mp4';
    api.update.mockClear();

    await uploadJourneyToDrive(ID, drive, { textOnly: true });

    expect(files.get(video)!.name).toMatch(/^2026-12-24 · 🎞️ \[VID\] .*\.mp4$/);
    expect(api.update.mock.calls.filter(([call]) => call.fileId === video && 'media' in call)).toEqual([]);
  });

  it('makes a new folder when the old one was deleted in Drive', async () => {
    const { drive, files } = fakeDrive();
    await uploadJourneyToDrive(ID, drive);
    const old = shared.getJourneyPost(ID)!.drive!.folderId;
    files.get(old)!.trashed = true;

    await uploadJourneyToDrive(ID, drive);

    expect(shared.getJourneyPost(ID)!.drive!.folderId).not.toBe(old);
  });

  it('asks to connect Drive first, and notes a failure on the post', async () => {
    await expect(uploadJourneyToDrive(ID, undefined)).rejects.toThrow('npm run auth:drive');
    const { drive, api } = fakeDrive();
    api.create.mockRejectedValue(new Error('Drive API has not been used in project'));
    vi.spyOn(await import('./client.ts'), 'driveClient').mockReturnValue(drive as never);
    await expect(uploadJourneyToDriveLogged(ID)).rejects.toThrow();
    expect(shared.getJourneyPost(ID)!.log.at(-1)!.message).toContain('Gagal mengunggah ke Google Drive: Drive API has not been used');
  });
});
