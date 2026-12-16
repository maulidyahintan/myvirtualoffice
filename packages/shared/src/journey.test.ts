import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-journey-'));
process.env.KANTOR_ROOT = root;
const journey = await import('./journey.ts');
const store = await import('./journeyStore.ts');
const {
  JOURNEY_PLATFORMS,
  JOURNEY_SECTIONS,
  JOURNEY_STATUSES,
  JOURNEY_THEMES,
  beatSpans,
  captionProblems,
  estimatedReelSeconds,
  isDailyJourneyDue,
  journeyId,
  journeyScriptProblems,
  journeyWaitingForOwner,
  nextJourneyTheme,
  normalizeHashtag,
  platformCaption,
  revealedWords,
  reelTimeline,
  voiceShare,
  JOURNEY_BREATH_SECONDS,
  JOURNEY_END_HOLD_SECONDS,
  statusAfterPosting,
  journeyRetryCommand,
} = journey;
type JourneyScript = import('./journey.ts').JourneyScript;
type JourneyPost = import('./journey.ts').JourneyPost;

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const words = (n: number) => Array.from({ length: n }, (_, i) => `kata${i}`).join(' ');

/** A script that follows the format: ~60 seconds of narration, hook first, call to action last. */
function goodScript(): JourneyScript {
  return {
    title: 'Saat kamu lelah pura-pura kuat',
    beats: [
      { kind: 'hook', narration: words(20), onScreen: 'Kalau hari ini kamu capek pura-pura kuat…' },
      { kind: 'feeling', narration: words(25), onScreen: 'Menangis bukan berarti imanmu hilang' },
      { kind: 'verse', narration: words(30), onScreen: 'Maryam pun pernah berkata begitu', arabic: 'يَا لَيْتَنِي مِتُّ قَبْلَ هَٰذَا', source: 'QS. Maryam: 23' },
      { kind: 'step', narration: words(25), onScreen: 'Satu langkah kecil hari ini' },
      { kind: 'cta', narration: words(20), onScreen: 'Kirim ke sahabat yang sedang diuji' },
    ],
    evidences: [{ text: 'Kisah Maryam saat melahirkan', source: 'QS. Maryam: 23–26' }],
    slides: [
      { kind: 'cover', body: 'Kalau kamu lelah…' },
      { kind: 'body', body: 'Menangis bukan berarti lemah iman' },
      { kind: 'verse', body: 'Maryam pun pernah berkata begitu', arabic: 'يَا لَيْتَنِي', source: 'QS. Maryam: 23' },
      { kind: 'cta', body: 'Simpan & kirim' },
    ],
    caption: 'Untuk kamu yang sedang lelah. Simpan, lalu kirim ke yang butuh.',
    hashtags: ['renungan islam', '#PengingatDiri', 'kisahmaryam'],
    shortTitle: 'Saat kamu lelah pura-pura kuat',
  };
}

describe('nextJourneyTheme', () => {
  it('starts with the first theme when nothing was written yet', () => {
    expect(nextJourneyTheme([])).toBe(JOURNEY_THEMES[0]);
  });

  it('picks a theme never used before over any used one', () => {
    expect(nextJourneyTheme([JOURNEY_THEMES[0]])).toBe(JOURNEY_THEMES[1]);
  });

  it('picks the theme used longest ago once all were used', () => {
    const recentFirst = [...JOURNEY_THEMES].reverse();
    expect(nextJourneyTheme(recentFirst)).toBe(JOURNEY_THEMES[0]);
  });
});

describe('normalizeHashtag', () => {
  it('joins words and capitalizes each one', () => {
    expect(normalizeHashtag('renungan islam')).toBe('#RenunganIslam');
  });

  it('keeps a tag that is already written right', () => {
    expect(normalizeHashtag('#PengingatDiri')).toBe('#PengingatDiri');
  });

  it('drops punctuation and returns empty for nothing usable', () => {
    expect(normalizeHashtag('ujian-hidup!')).toBe('#Ujianhidup');
    expect(normalizeHashtag('  # ')).toBe('');
  });
});

describe('platformCaption', () => {
  it('adds the hashtags after the caption', () => {
    const caption = platformCaption('instagram', goodScript());
    expect(caption.text).toBe('Untuk kamu yang sedang lelah. Simpan, lalu kirim ke yang butuh.\n\n#RenunganIslam #PengingatDiri #Kisahmaryam');
    expect(caption.title).toBeUndefined();
  });

  it('uses fewer hashtags on TikTok than on Instagram', () => {
    const script = { ...goodScript(), hashtags: Array.from({ length: 20 }, (_, i) => `tag${i}`) };
    const count = (text: string) => text.match(/#/g)?.length ?? 0;
    expect(count(platformCaption('tiktok', script).text)).toBeLessThan(count(platformCaption('instagram', script).text));
  });

  it('drops duplicate hashtags', () => {
    const script = { ...goodScript(), hashtags: ['renungan', '#Renungan', 'Renungan'] };
    expect(platformCaption('facebook', script).text.endsWith('#Renungan')).toBe(true);
    expect(platformCaption('facebook', script).text.match(/#/g)).toHaveLength(1);
  });

  it('gives YouTube a title marked as a Short, once', () => {
    expect(platformCaption('youtube', goodScript()).title).toBe('Saat kamu lelah pura-pura kuat #Shorts');
    expect(platformCaption('youtube', { ...goodScript(), shortTitle: 'Lelah #Shorts' }).title).toBe('Lelah #Shorts');
  });
});

describe('captionProblems', () => {
  it('accepts a caption made for each platform', () => {
    for (const platform of JOURNEY_PLATFORMS) expect(captionProblems(platform, platformCaption(platform, goodScript()))).toEqual([]);
  });

  it('flags an empty caption', () => {
    expect(captionProblems('instagram', { text: ' ' })).toEqual(['Caption Instagram Reels kosong']);
  });

  it('flags a caption over the length limit', () => {
    expect(captionProblems('tiktok', { text: 'a'.repeat(2201) })[0]).toContain('2200 karakter');
  });

  it('flags too many hashtags', () => {
    const text = Array.from({ length: 31 }, (_, i) => `#t${i}`).join(' ');
    expect(captionProblems('instagram', { text })).toEqual(['Instagram Reels paling banyak 30 hashtag (sekarang 31)']);
  });

  it('needs a YouTube title of at most 100 characters', () => {
    expect(captionProblems('youtube', { text: 'isi' })).toEqual(['Judul YouTube Shorts kosong']);
    expect(captionProblems('youtube', { text: 'isi', title: 'a'.repeat(101) })[0]).toContain('100 karakter');
  });
});

describe('estimatedReelSeconds', () => {
  it('counts the calm pace of about one and a half words a second', () => {
    expect(estimatedReelSeconds([{ narration: words(60) }, { narration: words(30) }])).toBe(60);
  });
});

describe('journeyScriptProblems', () => {
  it('accepts a script that follows the format', () => {
    expect(journeyScriptProblems(goodScript())).toEqual([]);
  });

  it('needs a hook first and a call to action last', () => {
    const script = goodScript();
    script.beats = [...script.beats].reverse();
    const problems = journeyScriptProblems(script);
    expect(problems).toContain('Beat pertama harus hook');
    expect(problems).toContain('Beat terakhir harus ajakan (simpan / kirim ke orang yang butuh)');
  });

  it('flags narration too short or too long for the reel', () => {
    const short = goodScript();
    short.beats = short.beats.map((b) => ({ ...b, narration: words(2) }));
    expect(journeyScriptProblems(short).some((p) => p.startsWith('Narasi ±7 detik'))).toBe(true);
    const long = goodScript();
    long.beats = long.beats.map((b) => ({ ...b, narration: words(60) }));
    expect(journeyScriptProblems(long).some((p) => p.startsWith('Narasi ±200 detik'))).toBe(true);
  });

  it('needs a source for every verse', () => {
    const script = goodScript();
    script.beats[2] = { ...script.beats[2], source: ' ' };
    expect(journeyScriptProblems(script)).toContain('Beat 3 berisi ayat/hadits tanpa sumber');
  });

  it('keeps Arabic out of the spoken narration', () => {
    const script = goodScript();
    script.beats[2] = { ...script.beats[2], narration: `${words(28)} يَا لَيْتَنِي` };
    expect(journeyScriptProblems(script)).toContain('Narasi beat 3 tidak boleh berisi huruf Arab (suara AI hanya membaca maknanya)');
  });

  it('keeps the on-screen text short', () => {
    const script = goodScript();
    script.beats[1] = { ...script.beats[1], onScreen: words(15) };
    expect(journeyScriptProblems(script)).toContain('Teks layar beat 2 terlalu panjang (maks 14 kata)');
  });

  it('needs evidence and a carousel from cover to call to action', () => {
    const script = { ...goodScript(), evidences: [], slides: [{ kind: 'body' as const, body: 'isi' }] };
    const problems = journeyScriptProblems(script);
    expect(problems).toContain('Wajib ada minimal satu dalil dengan sumber');
    expect(problems).toContain('Carousel harus 4–10 slide (sekarang 1)');
    expect(problems).toContain('Slide pertama carousel harus cover');
    expect(problems).toContain('Slide terakhir carousel harus ajakan');
  });
});

describe('beatSpans', () => {
  it('places beats one after another with a breath after each voice', () => {
    expect(beatSpans([{ narration: 'a' }, { narration: 'b' }], [2, 1], 30, 0.5)).toEqual([
      { from: 0, frames: 75 },
      { from: 75, frames: 45 },
    ]);
  });

  it('estimates a beat that has no voice yet', () => {
    expect(beatSpans([{ narration: words(6) }], [null], 30, 0)).toEqual([{ from: 0, frames: 120 }]);
  });
});

describe('reelTimeline', () => {
  it('adds the breath after every beat and holds the end', () => {
    const fps = 30;
    const { spans, totalFrames } = reelTimeline([{ narration: 'a' }, { narration: 'b' }], [2, 3], fps);
    const breath = Math.round(JOURNEY_BREATH_SECONDS * fps);
    expect(spans[1].from).toBe(2 * fps + breath);
    expect(totalFrames).toBe(5 * fps + 2 * breath + Math.round(JOURNEY_END_HOLD_SECONDS * fps));
  });

  it('is only the end hold for an empty reel', () => {
    expect(reelTimeline([], [], 30).totalFrames).toBe(Math.round(JOURNEY_END_HOLD_SECONDS * 30));
  });
});

describe('voiceShare', () => {
  const span = { from: 100, frames: 80 };

  it('runs from 0 at the start of the beat to 1 when its voice ends', () => {
    expect(voiceShare(100, span, 60)).toBe(0);
    expect(voiceShare(130, span, 60)).toBe(0.5);
    expect(voiceShare(175, span, 60)).toBe(1);
    expect(voiceShare(90, span, 60)).toBe(0);
  });

  it('shows everything at once for a beat without voice length', () => {
    expect(voiceShare(100, span, 0)).toBe(1);
  });
});

describe('revealedWords', () => {
  it('shows the first word as soon as the beat starts', () => {
    expect(revealedWords('satu dua tiga empat', 0)).toBe(1);
  });

  it('reveals words as the voice goes and never more than there are', () => {
    expect(revealedWords('satu dua tiga empat', 0.5)).toBe(2);
    expect(revealedWords('satu dua tiga empat', 2)).toBe(4);
  });

  it('shows nothing for empty text', () => {
    expect(revealedWords('', 0.5)).toBe(0);
  });
});

describe('isDailyJourneyDue', () => {
  const settings = { active: true, time: '08:00', perDay: 1 };

  it('is due after the set time when nothing was made today', () => {
    expect(isDailyJourneyDue(settings, '2026-12-16', '08:30', '2026-12-15')).toBe(true);
  });

  it('waits before the set time, once made today, or when turned off', () => {
    expect(isDailyJourneyDue(settings, '2026-12-16', '07:59', undefined)).toBe(false);
    expect(isDailyJourneyDue(settings, '2026-12-16', '09:00', '2026-12-16')).toBe(false);
    expect(isDailyJourneyDue({ ...settings, active: false }, '2026-12-16', '09:00', undefined)).toBe(false);
  });
});

describe('board helpers', () => {
  it('puts every status in exactly one board section', () => {
    const placed = JOURNEY_SECTIONS.flatMap((s) => s.statuses);
    expect([...placed].sort()).toEqual([...JOURNEY_STATUSES].sort());
  });

  it('counts posts waiting for the owner', () => {
    const posts = ['needs_script_approval', 'writing', 'needs_review', 'ready', 'posted'].map((status) => ({ status })) as Pick<JourneyPost, 'status'>[];
    expect(journeyWaitingForOwner(posts)).toBe(3);
  });

  it('is posted only once every platform has it', () => {
    const at = { at: '2026-12-16T10:00:00Z' };
    expect(statusAfterPosting({ instagram: at })).toBe('ready');
    expect(statusAfterPosting({ instagram: at, tiktok: at, youtube: at, facebook: at })).toBe('posted');
  });

  it('makes an id from the theme and the time', () => {
    expect(journeyId('Lelah & ingin menyerah', 1_700_000_000_000)).toMatch(/^journey-lelah-ingin-menyerah-[a-z0-9]{4}$/);
    expect(journeyId('!!!', 1_700_000_000_000)).toMatch(/^journey-renungan-/);
  });
});

describe('journeyRetryCommand', () => {
  const script = goodScript();

  it('writes again when there is no script', () => {
    expect(journeyRetryCommand({})).toBe('journey-tulis');
  });

  it('goes on voicing when some beats have no voice', () => {
    expect(journeyRetryCommand({ script, audio: ['a.wav', null] })).toBe('journey-produksi');
    expect(journeyRetryCommand({ script })).toBe('journey-produksi');
  });

  it('only renders again when every beat is voiced', () => {
    expect(journeyRetryCommand({ script, audio: script.beats.map((_, i) => `${i}.wav`) })).toBe('journey-render');
  });
});

describe('journey store', () => {
  const post = (id: string): JourneyPost => ({
    id,
    status: 'idea',
    created: '2026-12-16T01:00:00Z',
    updated: '2026-12-16T01:00:00Z',
    idea: { theme: 'lelah', feeling: 'capek', angle: 'Maryam', evidence: 'QS. Maryam: 23' },
    log: [],
  });

  it('saves, lists, updates and deletes a post with its files', () => {
    store.saveJourneyPost(post('journey-a'));
    fs.writeFileSync(path.join(store.journeyFilesDir('journey-a'), 'reel.mp4'), 'x');
    expect(store.listJourneyPosts().map((p) => p.id)).toEqual(['journey-a']);

    const changed = store.setJourneyStatus('journey-a', 'writing', 'penulis', 'Mulai menulis');
    expect(changed.status).toBe('writing');
    expect(changed.log).toEqual([expect.objectContaining({ by: 'penulis', message: 'Mulai menulis' })]);

    store.deleteJourneyPost('journey-a');
    expect(store.getJourneyPost('journey-a')).toBeUndefined();
    expect(fs.existsSync(path.join(root, 'data', 'journey', 'journey-a'))).toBe(false);
  });

  it('refuses to update a post that does not exist', () => {
    expect(() => store.updateJourneyPost('journey-none', () => undefined)).toThrow('tidak ditemukan');
  });
});
