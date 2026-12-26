import { describe, expect, it } from 'vitest';
import { lastDriveProblem, journeyCaptionSheet, journeyDriveFiles, journeyDriveFolderName, JOURNEY_DRIVE_CAPTION_FILE } from './journeyDrive.ts';
import type { JourneyPost, JourneyScript } from './journey.ts';

const script = (over: Partial<JourneyScript> = {}): JourneyScript => ({
  title: 'Maryam di Pangkal Pohon Kurma',
  beats: [],
  evidences: [],
  slides: [],
  caption: 'Kalau hari ini kamu capek banget, simpan ini.',
  hashtags: ['renungan', 'muslimah'],
  shortTitle: 'Saat capek banget',
  ...over,
});

const post = (over: Partial<JourneyPost> = {}): Pick<JourneyPost, 'scheduledFor' | 'created' | 'idea' | 'script' | 'files'> => ({
  created: '2026-12-16T10:00:00.000Z',
  idea: { theme: 'lelah & ingin menyerah', feeling: 'capek', angle: '', evidence: '' } as JourneyPost['idea'],
  script: script(),
  files: { reel: 'reel.mp4', slides: ['slide-01.jpg', 'slide-02.jpg'], carouselZip: 'carousel.zip' },
  ...over,
});

describe('journeyDriveFolderName', () => {
  it('names the folder by the planned posting day and the title', () => {
    expect(journeyDriveFolderName(post({ scheduledFor: '2026-12-18T19:30' }))).toBe('2026-12-18 · Maryam di Pangkal Pohon Kurma');
  });

  it('uses the day it was made when it has no schedule, and the theme when it has no script', () => {
    expect(journeyDriveFolderName(post({ script: undefined }))).toBe('2026-12-16 · lelah & ingin menyerah');
  });

  it('removes characters Drive folders handle badly and shortens long titles', () => {
    const name = journeyDriveFolderName(post({ script: script({ title: `Doa: a/b ${'x'.repeat(120)}` }) }));
    expect(name).not.toMatch(/[/:]/);
    expect(name.endsWith('…')).toBe(true);
    expect(name.length).toBeLessThanOrEqual(13 + 80);
  });
});

describe('journeyDriveFiles', () => {
  it('lists the reel, every slide and the caption sheet, without the zip', () => {
    const files = journeyDriveFiles(post());
    expect(files.map((f) => f.name)).toEqual(['reel.mp4', 'slide-01.jpg', 'slide-02.jpg', JOURNEY_DRIVE_CAPTION_FILE]);
    expect(files[0]).toMatchObject({ mimeType: 'video/mp4', localFile: 'reel.mp4' });
    expect(files[1].mimeType).toBe('image/jpeg');
    expect(files[3].text).toContain('=== Instagram Reels ===');
  });

  it('names a long video by its day first, so Drive sorts by date, for its folder too', () => {
    const long = post({ format: 'long', scheduledFor: '2026-12-24T16:00', files: { reel: 'video-panjang.mp4' }, script: script({ shortTitle: 'Pusing Mikirin Besok? | QS. An-Nahl 68' }) });
    const label = '2026-12-24 · 🎞️ [VID] Pusing Mikirin Besok? | QS. An-Nahl 68';
    expect(journeyDriveFolderName(long)).toBe(label);
    expect(journeyDriveFiles(long)[0]).toMatchObject({ name: 'video-panjang.mp4', driveName: `${label}.mp4` });
  });

  it('has nothing to upload before the post is rendered and written', () => {
    expect(journeyDriveFiles(post({ files: undefined, script: undefined }))).toEqual([]);
  });
});

describe('journeyCaptionSheet', () => {
  it('holds the 4 reel and 5 carousel captions with their planned times and titles', () => {
    const sheet = journeyCaptionSheet({ script: script(), scheduledFor: '2026-12-18T05:00' }, ['05:00', '10:30', '18:00']);
    expect(sheet).toContain('Tayang di YouTube: 2026-12-18 05:00');
    expect(sheet).toContain('=== Instagram Reels ===\nPosting: 2026-12-18 06:30 WIB');
    expect(sheet).toContain('=== Facebook Reels ===\nPosting: 2026-12-18 05:30 WIB');
    expect(sheet).toContain('=== Threads Carousel ===\nPosting: 2026-12-18 09:00 WIB');
    expect(sheet).toContain('=== TikTok Photo Mode ===\nPosting: 2026-12-18 09:00 WIB\nJudul: Saat capek banget');
    expect(sheet).toContain('Judul: Saat capek banget #Shorts');
    expect(sheet.match(/=== /g)).toHaveLength(9);
    expect(sheet).toContain('#Renungan');
  });
});

describe('journeyCaptionSheet of a long video', () => {
  it('holds the Facebook caption and the text and link of each story, with when to post them', () => {
    const sheet = journeyCaptionSheet({ script: script(), format: 'long', scheduledFor: '2026-12-27T16:00', posted: { youtube: { at: 'x', url: 'https://youtu.be/v' } } });
    expect(sheet).toContain('=== Facebook (video panjang) ===\nPosting: 2026-12-27 16:30 WIB\nJudul: Saat capek banget');
    expect(sheet).toContain('=== Story Facebook (cuplikan) ===');
    expect(sheet).toContain('=== Story Instagram (cuplikan) ===');
    expect(sheet).toContain('=== Story TikTok (cuplikan) ===');
    expect(sheet.match(/https:\/\/youtu\.be\/v/g)).toHaveLength(4);
    expect(sheet).not.toContain('CAROUSEL');
  });
});

describe('lastDriveProblem', () => {
  const entry = (by: string, message: string) => ({ time: '2026-12-17T00:00:00.000Z', by, message });

  it('tells why the last upload failed', () => {
    expect(lastDriveProblem({ log: [entry('drive', 'Diunggah ke Google Drive (3 file)'), entry('drive', 'Gagal mengunggah ke Google Drive: kuota'), entry('pemilik', 'Disetujui')] })).toBe('Gagal mengunggah ke Google Drive: kuota');
  });

  it('forgets an old failure after a good upload', () => {
    expect(lastDriveProblem({ log: [entry('drive', 'Gagal mengunggah ke Google Drive: x'), entry('drive', 'Diunggah ke Google Drive (3 file)')] })).toBeUndefined();
    expect(lastDriveProblem({ log: [] })).toBeUndefined();
  });
});
