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
  JOURNEY_VOICES,
  beatSpans,
  firstSentence,
  hookProblems,
  journeyVoiceGender,
  captionProblems,
  estimatedReelSeconds,
  isDailyJourneyDue,
  journeyId,
  journeyScriptProblems,
  stockPhraseProblems,
  JOURNEY_STOCK_PHRASE_RECENT_SCRIPTS,
  journeyWaitingForOwner,
  nextJourneyTheme,
  normalizeHashtag,
  allahPronounPlaces,
  platformCaption,
  postCaption,
  postCarouselCaption,
  youtubeInvite,
  threadsText,
  reelTimeline,
  JOURNEY_BREATH_SECONDS,
  JOURNEY_END_HOLD_SECONDS,
  statusAfterPosting,
  journeyRetryCommand,
  subtitlePhrases,
  phraseAt,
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
      { kind: 'hook', narration: 'Senyum di depan anak, nangis di kamar mandi? Maryam pernah begitu.', onScreen: 'Pura-pura kuat di depan anak?' },
      { kind: 'feeling', narration: words(25), onScreen: 'Menangis bukan berarti imanmu hilang' },
      {
        kind: 'verse',
        narration: words(30),
        onScreen: 'Maryam pun pernah berkata begitu',
        arabic: 'يَا لَيْتَنِي مِتُّ قَبْلَ هَٰذَا',
        translation: 'Wahai, betapa baiknya aku mati sebelum ini',
        source: 'QS. Maryam: 23',
      },
      { kind: 'step', narration: words(25), onScreen: 'Satu langkah kecil hari ini' },
      { kind: 'cta', narration: words(20), onScreen: 'Serahkan semuanya kepada Allah' },
    ],
    evidences: [{ text: 'Kisah Maryam saat melahirkan', source: 'QS. Maryam: 23–26' }],
    slides: [
      { kind: 'cover', body: 'Kalau kamu lelah…' },
      { kind: 'body', body: 'Menangis bukan berarti lemah iman' },
      { kind: 'verse', body: 'Maryam pun pernah berkata begitu', arabic: 'يَا لَيْتَنِي', source: 'QS. Maryam: 23' },
      { kind: 'cta', body: 'Mari bertawakal' },
    ],
    caption: 'Untuk kamu yang sedang lelah. Mari serahkan semuanya kepada Allah.',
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
    expect(caption.text).toBe('Untuk kamu yang sedang lelah. Mari serahkan semuanya kepada Allah.\n\n#RenunganIslam #PengingatDiri #Kisahmaryam');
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
  it('uses the caption, hashtags and title written for the platform', () => {
    const written = { caption: 'Pernah merasa sendirian?', hashtags: ['tawakal', 'doa', 'sabar', 'ikhlas'], title: 'Lelah tapi tetap kuat' };
    expect(platformCaption('youtube', goodScript(), written)).toEqual({ title: 'Lelah tapi tetap kuat #Shorts', text: 'Pernah merasa sendirian?\n\n#Tawakal #Doa #Sabar #Ikhlas' });
  });

  it('keeps Threads to one topic tag and the opening that fits 500 characters', () => {
    const script = { ...goodScript(), caption: `${'a'.repeat(300)}\n\n${'b'.repeat(300)}` };
    const caption = platformCaption('threads', script);
    expect(caption.text).toBe(`${'a'.repeat(300)}\n\n#RenunganIslam`);
    expect(captionProblems('threads', caption)).toEqual([]);
  });

  it('cuts Threads at a sentence when the first paragraph is already too long', () => {
    expect(threadsText(`${'Kalimat panjang sekali. '.repeat(30)}`, 100)).toBe('Kalimat panjang sekali. Kalimat panjang sekali. Kalimat panjang sekali. Kalimat panjang sekali.');
  });
});

describe('postCaption', () => {
  it('prefers the caption written for the platform and falls back to the script', () => {
    const post = { script: goodScript(), captions: { tiktok: { caption: 'Khusus TikTok', hashtags: ['renungan'] } } };
    expect(postCaption(post, 'tiktok')?.text).toBe('Khusus TikTok\n\n▶️ Renungan yang lebih lengkap ada di YouTube, cari: Tasnie Journey\n\n#Renungan');
    expect(postCaption(post, 'instagram')?.text).toContain('Untuk kamu yang sedang lelah.');
    expect(postCaption({}, 'instagram')).toBeUndefined();
  });
});

describe('the invitation to YouTube', () => {
  const URL = 'https://www.youtube.com/watch?v=QYO_X1gI3eM';
  const written = (caption: string) => ({ caption, hashtags: ['renungan'] });

  it('promises the full version only when the long video is live, with a link where it can be tapped', () => {
    expect(youtubeInvite('facebook', URL)).toBe(`▶️ Tonton versi lengkapnya di YouTube Tasnie Journey: ${URL}`);
    expect(youtubeInvite('instagram', URL)).toBe('▶️ Tonton versi lengkapnya di YouTube, cari: Tasnie Journey');
    expect(youtubeInvite('instagram')).not.toContain('versi lengkapnya');
  });

  it('is on every reel and carousel caption, except on YouTube without a long video', () => {
    const post = { script: goodScript() };
    for (const platform of ['instagram', 'facebook', 'tiktok', 'threads'] as const) {
      expect(postCaption(post, platform)?.text).toContain('▶️');
      expect(postCarouselCaption(post, platform)?.text).toContain('▶️');
    }
    expect(postCaption({ ...post, fullVideoUrl: URL }, 'youtube')?.text).not.toContain('▶️');
    expect(postCarouselCaption(post, 'youtube')?.text).not.toContain('▶️');
    expect(postCarouselCaption({ ...post, fullVideoUrl: URL }, 'youtube')?.text).toContain(URL);
  });

  it('is left out when the caption has no room for it', () => {
    const post = { script: goodScript(), carouselCaptions: { threads: written('a'.repeat(480)) } };
    expect(postCarouselCaption(post, 'threads')?.text).toBe(`${'a'.repeat(480)}\n\n#Renungan`);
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
    const text = Array.from({ length: 6 }, (_, i) => `#t${i}`).join(' ');
    expect(captionProblems('instagram', { text })).toEqual(['Instagram Reels paling banyak 5 hashtag (sekarang 6)']);
  });

  it('needs a YouTube title of at most 100 characters', () => {
    expect(captionProblems('youtube', { text: 'isi' })).toEqual(['Judul YouTube Shorts kosong']);
    expect(captionProblems('youtube', { text: 'isi', title: 'a'.repeat(101) })[0]).toContain('100 karakter');
  });
});

describe('estimatedReelSeconds', () => {
  it('counts about two words a second', () => {
    expect(estimatedReelSeconds([{ narration: words(60) }, { narration: words(40) }])).toBe(50);
  });
});

describe('hookProblems', () => {
  const hook = (narration: string, onScreen = 'Capek banget?') => ({ narration, onScreen });

  it('accepts a quick hook whose first sentence gives the feeling and a reason to stay', () => {
    expect(hookProblems(hook('Kalau kamu capek sama dunia, ayat ini untukmu. Dengar sebentar, ya.'))).toEqual([]);
  });

  it('flags a first sentence too long to land in three seconds', () => {
    expect(hookProblems(hook('Kalau hari ini kamu capek sama dunia, masalah datang terus, dan rasanya nggak ada habisnya.'))).toEqual([
      'Kalimat pertama hook maks 10 kata: sebut perasaannya dan alasan untuk terus menonton',
    ]);
  });

  it('flags a hook longer than about eight seconds', () => {
    expect(hookProblems(hook(`Capek? ${words(16)}.`))).toContain('Hook terlalu panjang (maks 16 kata, ±8 detik)');
  });

  it('asks for the big title text on screen', () => {
    expect(hookProblems(hook('Capek banget? Ini untukmu.', ' '))).toEqual(['Hook wajib punya teks layar (judul besar di detik pertama)']);
  });
});

describe('stockPhraseProblems', () => {
  const beat = (kind: 'hook' | 'feeling', narration: string, onScreen = 'Teks layar') => ({ kind, narration, onScreen });
  const plain = [beat('hook', 'Grup WA keluarga ramai ghibah, kamu ikut ketik?')];

  it('allows a stock phrase or a tired opening the latest scripts did not lean on', () => {
    const beats = [beat('hook', 'Capek kerja tapi tak ada yang lihat?'), beat('feeling', 'Itu manusiawi.')];
    expect(stockPhraseProblems(beats, [plain, plain, plain])).toEqual([]);
  });

  it('flags a stock phrase one of the latest scripts already used, naming the beat', () => {
    const recent = [plain, [beat('feeling', 'Wajar kalau kamu kecewa. Dengarkan ini dulu.')]];
    const beats = [beat('hook', 'Doamu belum terkabul? Dengarkan ini dulu.'), beat('feeling', 'Wajar kalau kamu ragu. Itu manusiawi.')];
    expect(stockPhraseProblems(beats, recent)).toEqual([
      'Beat 1 memakai "dengarkan ini dulu", yang sudah dipakai naskah terbaru; ganti dengan kata-kata yang khas untuk masalah ini',
      'Beat 2 memakai "wajar kalau/kok…", yang sudah dipakai naskah terbaru; ganti dengan kata-kata yang khas untuk masalah ini',
    ]);
  });

  it('forgets a phrase used only before the latest scripts', () => {
    const old = [beat('feeling', 'Itu manusiawi.')];
    const recent = [...Array.from({ length: JOURNEY_STOCK_PHRASE_RECENT_SCRIPTS }, () => plain), old];
    expect(stockPhraseProblems([beat('feeling', 'Itu manusiawi.')], recent)).toEqual([]);
  });

  it('reads the phrases on screen too', () => {
    expect(stockPhraseProblems([beat('feeling', 'Banyak yang mengalaminya.', 'Kamu nggak sendirian')], [[beat('feeling', 'kamu tidak sendirian')]])).toHaveLength(1);
  });

  it('flags a tired opening right after another, but not tiredness later in the script', () => {
    const tired = [beat('hook', 'Lelah menunggu jodoh?')];
    expect(stockPhraseProblems([beat('hook', 'Capek berjuang tapi tidak ada yang lihat?')], [plain, tired])).toEqual([
      'Naskah terbaru sudah dibuka dengan "capek/lelah"; buka hook ini dengan masalah atau kejadiannya',
    ]);
    expect(stockPhraseProblems([beat('hook', 'Kerja sampai malam, tak ada yang lihat?'), beat('feeling', 'Lelahmu tercatat.')], [tired])).toEqual([]);
  });
});

describe('firstSentence', () => {
  it('ends at a full stop, question mark or ellipsis', () => {
    expect(firstSentence('Capek banget? Ada kisah untukmu.')).toBe('Capek banget?');
    expect(firstSentence('Kalau kepalamu penuh… dengar ini.')).toBe('Kalau kepalamu penuh…');
    expect(firstSentence('Tanpa titik')).toBe('Tanpa titik');
  });
});

describe('journeyVoiceGender', () => {
  it("keeps the woman's voice for a post written before voices could differ", () => {
    expect(journeyVoiceGender(undefined)).toBe('female');
    expect(journeyVoiceGender({})).toBe('female');
  });

  it('uses the voice the post chose', () => {
    expect(journeyVoiceGender({ voice: 'male' })).toBe('male');
    expect(JOURNEY_VOICES.male.name).not.toBe(JOURNEY_VOICES.female.name);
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
    expect(problems).toContain('Beat terakhir harus ajakan singkat untuk bertawakal / berserah kepada Allah');
  });

  it('flags narration too short or too long for the reel', () => {
    const short = goodScript();
    short.beats = short.beats.map((b) => ({ ...b, narration: words(2) }));
    expect(journeyScriptProblems(short).some((p) => p.startsWith('Narasi ±5 detik'))).toBe(true);
    const long = goodScript();
    long.beats = long.beats.map((b) => ({ ...b, narration: words(60) }));
    expect(journeyScriptProblems(long).some((p) => p.startsWith('Narasi ±150 detik'))).toBe(true);
  });

  it('holds a long video to three to five and a half minutes and asks no carousel of it', () => {
    const long = goodScript();
    long.slides = [];
    // the hook stays as short as a reel's; the rest tells it in full
    long.beats = long.beats.map((b, i) => (i === 0 ? b : { ...b, narration: words(110) }));
    expect(journeyScriptProblems(long, 'long')).toEqual([]);
    expect(journeyScriptProblems(goodScript(), 'long').some((p) => p.includes('harus 180–330 detik'))).toBe(true);
    expect(journeyScriptProblems(long).some((p) => p.startsWith('Carousel harus'))).toBe(true);
  });

  it('needs a source for every verse', () => {
    const script = goodScript();
    script.beats[2] = { ...script.beats[2], source: ' ' };
    expect(journeyScriptProblems(script)).toContain('Beat 3 berisi ayat/hadits tanpa sumber');
  });

  it('asks for the meaning of every quoted Arabic text', () => {
    const script = goodScript();
    script.beats[2] = { ...script.beats[2], translation: ' ' };
    expect(journeyScriptProblems(script)).toContain('Beat 3 berisi teks Arab tanpa arti (isi "translation")');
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
    expect(beatSpans([{ narration: words(4) }], [null], 30, 0)).toEqual([{ from: 0, frames: 60 }]);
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

describe('subtitlePhrases', () => {
  it('cuts the narration at its punctuation and times each line to the pauses in the voice', () => {
    const narration = 'Kalau kamu capek banget, sampai kepikiran andai aku nggak ada, dengar ini baik-baik.';
    const phrases = subtitlePhrases(narration, [{ start: 1.6, end: 1.9 }, { start: 4.2, end: 4.5 }], 6);
    expect(phrases.map((p) => p.text)).toEqual(['Kalau kamu capek banget,', 'sampai kepikiran andai aku nggak ada,', 'dengar ini baik-baik.']);
    expect(phrases[1].start).toBeCloseTo(1.9);
    expect(phrases[2].start).toBeCloseTo(4.5);
    expect(phrases[2].end).toBeCloseTo(6);
  });

  it('joins a line of one or two words to the next', () => {
    const phrases = subtitlePhrases('Padahal, Allah mampu menjatuhkan kurmanya.', [{ start: 0.6, end: 0.9 }], 3);
    expect(phrases.map((p) => p.text)).toEqual(['Padahal, Allah mampu menjatuhkan kurmanya.']);
    expect(phrases[0].start).toBe(0);
  });

  it('times each word to the pause inside a joined line and to the breath before the voice', () => {
    // "Sakitnya beda," then a pause, then "ya."; the voice starts after 0.3 s of breath
    const [line] = subtitlePhrases('Sakitnya beda, ya.', [{ start: 0, end: 0.3 }, { start: 1.6, end: 2.3 }], 3.4);
    expect(line.text).toBe('Sakitnya beda, ya.');
    expect(line.start).toBe(0);
    expect(line.words?.[0]).toBeCloseTo(0.3);
    expect(line.words?.[2]).toBeCloseTo(2.3);
  });

  it('joins a short last line to the line before it', () => {
    const phrases = subtitlePhrases('Pilih satu langkah kecil hari ini, cukup.', [], 4);
    expect(phrases.map((p) => p.text)).toEqual(['Pilih satu langkah kecil hari ini, cukup.']);
  });

  it('splits a long line into readable parts sharing its time', () => {
    const narration = `${words(15)}.`;
    const phrases = subtitlePhrases(narration, [], 7.5);
    expect(phrases.map((p) => p.text.split(' ').length)).toEqual([8, 7]);
    // the second part starts with its first word; the full stop after the last word takes time too, so before 4 s
    expect(phrases[1].start).toBe(phrases[1].words?.[0]);
    expect(phrases[1].start).toBeCloseTo(phrases[0].end);
    expect(phrases[1].start).toBeGreaterThan(3);
    expect(phrases[1].start).toBeLessThan(4);
    expect(phrases[1].end).toBeCloseTo(7.5);
  });
});

describe('phraseAt', () => {
  const phrases = [
    { text: 'a', start: 0, end: 1 },
    { text: 'b', start: 1.4, end: 3 },
  ];

  it('is the last line that has started', () => {
    expect(phraseAt(phrases, 0.5)).toBe(0);
    expect(phraseAt(phrases, 1.2)).toBe(0);
    expect(phraseAt(phrases, 2)).toBe(1);
    expect(phraseAt(phrases, 9)).toBe(1);
  });

  it('is the first line before anything is spoken', () => {
    expect(phraseAt([{ text: 'a', start: 0.3, end: 1 }], 0)).toBe(0);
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

  it('counts posts waiting for the owner, ideas to pick included', () => {
    const posts = ['idea', 'needs_script_approval', 'writing', 'needs_review', 'ready', 'posted'].map((status) => ({ status })) as Pick<JourneyPost, 'status'>[];
    expect(journeyWaitingForOwner(posts)).toBe(4);
  });

  it('is posted only once the reel is on its 4 platforms and the carousel on all 5', () => {
    const at = { at: '2026-12-16T10:00:00Z' };
    const reels = { instagram: at, tiktok: at, youtube: at, facebook: at };
    const carousels = { instagram: at, facebook: at, tiktok: at, threads: at, youtube: at };
    expect(statusAfterPosting({ instagram: at }, undefined)).toBe('ready');
    expect(statusAfterPosting(reels, undefined)).toBe('ready');
    expect(statusAfterPosting(reels, { ...carousels, threads: undefined })).toBe('ready');
    expect(statusAfterPosting(reels, carousels)).toBe('posted');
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

describe('journeySocialLines', () => {
  it('puts platforms with the same account name on one line, in order', () => {
    expect(journey.journeySocialLines()).toEqual([
      { platforms: 'Instagram · TikTok · Threads', name: '@tasnie.journey' },
      { platforms: 'Facebook · YouTube', name: 'Tasnie Journey' },
    ]);
  });

  it('keeps a platform with its own name on its own line', () => {
    expect(journey.journeySocialLines([{ platform: 'Instagram', name: '@a' }, { platform: 'TikTok', name: '@b' }])).toHaveLength(2);
  });
});

describe('allahPronounPlaces', () => {
  const script = (narration: string, caption = 'Untuk kamu.') => ({
    beats: [{ kind: 'hook' as const, narration, onScreen: 'Tenang' }],
    slides: [{ kind: 'cover' as const, body: 'Kalau kamu lelah' }],
    caption,
  });

  it('finds where Allah is called "Dia"', () => {
    expect(allahPronounPlaces(script('Dia tidak pernah lupa doamu.', 'Karena Dia yang paling tahu.'))).toEqual(['narasi beat 1', 'caption']);
  });

  it('accepts Allah by name, the lowercase "dia" for people and words containing "dia"', () => {
    expect(allahPronounPlaces(script('Allah tidak pernah lupa doamu. Temanmu, dia juga lelah. Dunia ini sementara, ada di Media.'))).toEqual([]);
  });

  it('is reported as a script problem', () => {
    expect(journeyScriptProblems({ ...goodScript(), caption: 'Dia mendengar.' })).toContain('Sebut "Allah", jangan "Dia", di caption');
  });
});

describe('spokenReferenceBeats', () => {
  it('finds beats that read a tafsir, narrator or reference number aloud', () => {
    const beats = [
      { narration: 'Dalam tafsir Ibnu Katsir disebutkan, pemuka Quraisy menawarkan gantian menyembah.' },
      { narration: 'Para pemimpin Quraisy pernah menawar ke Nabi: bagaimana kalau gantian?' },
      { narration: 'Allah kabulkan. Diriwayatkan oleh Imam Tirmidzi.' },
      { narration: 'Seperti dalam QS. Al-Kafirun ayat 6.' },
    ];
    expect(journey.spokenReferenceBeats(beats)).toEqual([1, 3, 4]);
  });

  it('lets the story be told when the reference stays on screen', () => {
    expect(journey.spokenReferenceBeats([{ narration: 'Rasulullah bersabda, tidak ada doa yang sia-sia.' }])).toEqual([]);
  });
});

describe('postsToRetryAfterLimit', () => {
  const limit = "Render gagal: You've hit your session limit · resets 6:10pm (Asia/Jakarta)";
  const post = (id: string, status: JourneyPost['status'], note: string, updated: string) => ({ id, status, note, updated });

  it('picks failed posts stopped by the usage limit at least 30 minutes ago', () => {
    const posts = [
      post('a', 'failed', limit, '2026-12-18T08:00:00Z'),
      post('b', 'failed', limit, '2026-12-18T08:50:00Z'),
      post('c', 'failed', 'Render gagal: ffmpeg crashed', '2026-12-18T08:00:00Z'),
      post('d', 'needs_review', limit, '2026-12-18T08:00:00Z'),
    ];
    expect(journey.postsToRetryAfterLimit(posts, '2026-12-18T09:00:00Z')).toEqual(['a']);
  });
});

describe('nextJourneyVoice', () => {
  const post = (id: string, created: string, voice?: 'female' | 'male') => ({ id, created, script: { voice } as never });

  it('takes turns with the latest written script, a man after a woman and back', () => {
    expect(journey.nextJourneyVoice([post('a', '2026-12-01', 'male'), post('b', '2026-12-02', 'female')])).toBe('male');
    expect(journey.nextJourneyVoice([post('a', '2026-12-01', 'female'), post('b', '2026-12-02', 'male')])).toBe('female');
  });

  it('starts with a woman, reads an older script without a voice as a woman, and skips the post being written', () => {
    expect(journey.nextJourneyVoice([])).toBe('female');
    expect(journey.nextJourneyVoice([post('a', '2026-12-01')])).toBe('male');
    expect(journey.nextJourneyVoice([post('a', '2026-12-01', 'female'), post('b', '2026-12-02', 'female')], 'b')).toBe('male');
  });
});

describe('journeyScriptProblems on dalil', () => {
  it('accepts the sample script, which rests on a verse', () => {
    expect(journey.journeyScriptProblems(goodScript()).filter((p) => /Qur'an|Hadits/.test(p))).toEqual([]);
  });

  it('asks for a Quran verse and a graded hadith', () => {
    const base = goodScript();
    const hadith = 'HR. Abu Dawud no. 5090';
    const script = { ...base, beats: base.beats.map((b) => ({ ...b, source: b.source && hadith })), evidences: [{ text: 'doa', source: hadith }] };
    const problems = journey.journeyScriptProblems(script);
    expect(problems.some((p) => p.includes("ayat Al-Qur'an"))).toBe(true);
    expect(problems.some((p) => p.includes('HR. Abu Dawud no. 5090'))).toBe(true);
  });
});

describe('statusAfterRender', () => {
  it('sends a fresh render to the owner to watch, or marks it failed', () => {
    expect(journey.statusAfterRender('rendering', false, true)).toBe('needs_review');
    expect(journey.statusAfterRender('voicing', false, false)).toBe('failed');
  });

  it('keeps an approved post ready when it is drawn again, even if the render fails', () => {
    expect(journey.statusAfterRender('ready', true, true)).toBe('ready');
    expect(journey.statusAfterRender('ready', true, false)).toBe('ready');
  });
});
