// tasnie.journey: a second content line of short reflections (renungan) for adults, separate from the children's
// channel. Each post is one script made into a 9:16 reel with a calm AI voice and a 4:5 carousel, posted by hand
// on Instagram, TikTok, YouTube Shorts and Facebook from a ready-to-post package. The pure helpers are
// unit-tested and free of Node APIs so the video package can use them; the store is in journeyStore.ts.
import { alignChunks, type SpeechPause } from './speechAlignment.ts';
import { wordWeight } from './sceneTimeline.ts';
import { isUsageLimit } from './agentErrors.ts';
import { hadithGradeProblems, quranProblems } from './dalil.ts';
import { quoteProblems } from './journeyQuotes.ts';
import type { JourneyAsbab } from './journeyAsbab.ts';
import type { JourneyCompilationPart } from './journeyCompilation.ts';

export const JOURNEY_HANDLE = '@tasnie.journey';
/** The YouTube channel's name, as viewers search for it. */
export const JOURNEY_YOUTUBE_CHANNEL = 'Tasnie Journey';

/** Where tasnie.journey can be followed, shown at the end of every reel and on the last carousel slide. */
export const JOURNEY_SOCIALS: readonly { platform: string; name: string }[] = [
  { platform: 'Instagram', name: JOURNEY_HANDLE },
  { platform: 'TikTok', name: JOURNEY_HANDLE },
  // Threads always carries the Instagram handle
  { platform: 'Threads', name: JOURNEY_HANDLE },
  { platform: 'Facebook', name: 'Tasnie Journey' },
  { platform: 'YouTube', name: 'Tasnie Journey' },
];

/** The follow list as screen lines: platforms with the same account name share a line ("Instagram · TikTok"). */
export function journeySocialLines(socials: readonly { platform: string; name: string }[] = JOURNEY_SOCIALS): { platforms: string; name: string }[] {
  const lines: { platforms: string[]; name: string }[] = [];
  for (const social of socials) {
    const line = lines.find((l) => l.name === social.name);
    if (line) line.platforms.push(social.platform);
    else lines.push({ platforms: [social.platform], name: social.name });
  }
  return lines.map((l) => ({ platforms: l.platforms.join(' · '), name: l.name }));
}

/** Who narrates a post: chosen per post by the writer to fit the material. */
export const JOURNEY_VOICE_GENDERS = ['female', 'male'] as const;
export type JourneyVoiceGender = (typeof JOURNEY_VOICE_GENDERS)[number];

export const JOURNEY_VOICE_LABEL: Record<JourneyVoiceGender, string> = { female: 'Perempuan', male: 'Laki-laki' };

/** A post written before voices could differ keeps the woman's voice it was made with. */
export const DEFAULT_JOURNEY_VOICE: JourneyVoiceGender = 'female';

/**
 * The free Gemini models for journey voices, preferred first: the owner chose the voice as the older model speaks
 * it, so that one comes first and the newest is the fallback (a post always keeps one model).
 */
export const JOURNEY_AI_VOICE_MODELS = ['gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview'] as const;

const JOURNEY_PACE =
  'Tempo natural seperti orang bercerita, tidak terburu-buru tapi juga tidak lambat, jeda singkat di koma dan titik, tanpa nada menggurui';

/**
 * The calm adult voices of tasnie.journey (Gemini voices that exist on both free models), at a natural
 * storytelling pace (about two words a second), not the slow pace of the children's channel.
 */
export const JOURNEY_VOICES: Record<JourneyVoiceGender, { name: string; style: string }> = {
  female: {
    name: 'Vindemiatrix',
    style: `Bacakan seperti seorang perempuan dewasa yang tenang dan hangat, seperti sahabat yang sedang menguatkan temannya. ${JOURNEY_PACE}`,
  },
  male: {
    name: 'Iapetus',
    style: `Bacakan seperti seorang laki-laki dewasa yang tenang, hangat, dan teduh, seperti kakak yang sedang menguatkan adiknya. ${JOURNEY_PACE}`,
  },
};

/**
 * The narrator of a new script: the other voice than the latest script before it, so women and men take turns and
 * the posts reach both audiences. The first post gets the woman's voice.
 */
export function nextJourneyVoice(posts: readonly Pick<JourneyPost, 'id' | 'created' | 'script'>[], excludeId?: string): JourneyVoiceGender {
  const latest = posts
    .filter((p) => p.id !== excludeId && p.script)
    .sort((a, b) => a.created.localeCompare(b.created))
    .at(-1);
  if (!latest) return DEFAULT_JOURNEY_VOICE;
  return journeyVoiceGender(latest.script) === 'female' ? 'male' : 'female';
}

/** The voice of a post: its own choice, or the woman's voice for a post from before the choice existed. */
export function journeyVoiceGender(script: Pick<JourneyScript, 'voice'> | undefined): JourneyVoiceGender {
  return script?.voice ?? DEFAULT_JOURNEY_VOICE;
}

export const JOURNEY_STATUSES = [
  'idea',
  'writing',
  'needs_script_approval',
  'voicing',
  'rendering',
  'needs_review',
  'ready',
  'posted',
  'rejected',
  'failed',
] as const;
export type JourneyStatus = (typeof JOURNEY_STATUSES)[number];

/** The day plans for manual posting: morning, noon and evening slots, and an extra post outside them. */
export const JOURNEY_PLAN_NAMES = ['morning', 'noon', 'evening', 'extra'] as const;
export type JourneyPlanName = (typeof JOURNEY_PLAN_NAMES)[number];

/** A Reel (9:16, under a minute and a half) or a long YouTube video (16:9, a few minutes) made from a reel's theme. */
export const JOURNEY_FORMATS = ['reel', 'long'] as const;
export type JourneyFormat = (typeof JOURNEY_FORMATS)[number];

/** Whether a post is a long YouTube video (absent format = a reel, as every post was before). */
export const isLongJourney = (post: Pick<JourneyPost, 'format'>) => post.format === 'long';

/** The two daily peaks the manual reels go out at (Instagram, Facebook, TikTok), apart from the YouTube slot. */
export const JOURNEY_REEL_PEAKS = ['morning', 'evening'] as const;
export type JourneyReelPeak = (typeof JOURNEY_REEL_PEAKS)[number];

/** The day and peak a post's manual reels go out at. */
export interface JourneyReelSlot {
  /** Local "YYYY-MM-DD". */
  date: string;
  plan: JourneyReelPeak;
}

export const JOURNEY_STATUS_LABEL: Record<JourneyStatus, string> = {
  idea: 'Ide',
  writing: 'Sedang ditulis…',
  needs_script_approval: 'Periksa naskah',
  voicing: 'Mengisi suara…',
  rendering: 'Merender…',
  needs_review: 'Tonton & setujui',
  ready: 'Siap diposting',
  posted: 'Sudah diposting',
  rejected: 'Ditolak',
  failed: 'Gagal',
};

/** Statuses an agent is working in: the post can't be changed meanwhile. */
export const JOURNEY_BUSY_STATUSES: readonly JourneyStatus[] = ['writing', 'voicing', 'rendering'];

export const JOURNEY_PLATFORMS = ['instagram', 'tiktok', 'youtube', 'facebook', 'threads'] as const;
export type JourneyPlatform = (typeof JOURNEY_PLATFORMS)[number];

/** Platforms the reel (video) goes on. Threads is a text-and-picture place: it gets the carousel only. */
export const JOURNEY_REEL_PLATFORMS = ['instagram', 'tiktok', 'youtube', 'facebook'] as const satisfies readonly JourneyPlatform[];
export type JourneyReelPlatform = (typeof JOURNEY_REEL_PLATFORMS)[number];

/** Platforms the carousel (the slides) goes on, every one of them, posted by hand. */
export const JOURNEY_CAROUSEL_PLATFORMS = ['instagram', 'facebook', 'tiktok', 'threads', 'youtube'] as const satisfies readonly JourneyPlatform[];
export type JourneyCarouselPlatform = (typeof JOURNEY_CAROUSEL_PLATFORMS)[number];

/** How each platform calls a post of several pictures. */
export const JOURNEY_CAROUSEL_LABEL: Record<JourneyCarouselPlatform, string> = {
  instagram: 'Instagram Carousel',
  facebook: 'Facebook Album Foto',
  tiktok: 'TikTok Photo Mode',
  threads: 'Threads Carousel',
  youtube: 'YouTube Postingan (tab Komunitas)',
};

/** A post's upload on one platform: when it was ticked or uploaded, and the link when known. */
export interface JourneyUpload {
  at: string;
  url?: string;
}

export const JOURNEY_PLATFORM_LABEL: Record<JourneyPlatform, string> = {
  instagram: 'Instagram Reels',
  tiktok: 'TikTok',
  youtube: 'YouTube Shorts',
  facebook: 'Facebook Reels',
  threads: 'Threads',
};

/** The tasnie.journey channel's posts tab, where its carousel goes as a community post. */
export const JOURNEY_YOUTUBE_POSTS_URL = 'https://www.youtube.com/@TasnieJourney/posts';

/** Where the owner posts by hand on each platform. */
export const JOURNEY_UPLOAD_URL: Record<JourneyPlatform, string> = {
  instagram: 'https://www.instagram.com/',
  tiktok: 'https://www.tiktok.com/upload',
  youtube: 'https://studio.youtube.com/',
  // the tasnie.journey Page, where its Reels are posted
  facebook: 'https://www.facebook.com/profile.php?id=61597327065928',
  threads: 'https://www.threads.net/',
};

/** Parts of a reflection, in the order they usually come. */
export const JOURNEY_BEAT_KINDS = ['hook', 'feeling', 'story', 'verse', 'step', 'cta'] as const;
export type JourneyBeatKind = (typeof JOURNEY_BEAT_KINDS)[number];

/** One spoken part of the reel: what the voice says and the shorter text shown on screen. */
export interface JourneyBeat {
  kind: JourneyBeatKind;
  /** Spoken by the AI voice (for a verse: its meaning, never the Arabic). */
  narration: string;
  /** Shown big on screen; shorter than the narration. */
  onScreen: string;
  /** Arabic text of a verse or prayer, shown (not spoken). */
  arabic?: string;
  /** Indonesian meaning of exactly the quoted Arabic, shown under it (absent on posts written before it was). */
  translation?: string;
  /** Source of the verse or hadith, e.g. "QS. Maryam: 23–26". */
  source?: string;
}

export interface JourneyEvidence {
  text: string;
  source: string;
}

/** One carousel slide (4:5). */
export interface JourneySlide {
  kind: 'cover' | 'body' | 'verse' | 'cta';
  title?: string;
  body: string;
  arabic?: string;
  source?: string;
}

export interface JourneyScript {
  title: string;
  beats: JourneyBeat[];
  evidences: JourneyEvidence[];
  slides: JourneySlide[];
  /** Caption body shared by every platform (ending with the invitation to trust in Allah). */
  caption: string;
  hashtags: string[];
  /** Short title for YouTube Shorts. */
  shortTitle: string;
  /** Who narrates it; absent on posts written before voices could differ (then the woman's voice). */
  voice?: JourneyVoiceGender;
}

/** A caption written for one platform: its text, its hashtags (without #) and, on YouTube, its title. */
export interface JourneyPlatformCaption {
  caption: string;
  hashtags: string[];
  title?: string;
}

export interface JourneyReview {
  decision: 'approved' | 'revise';
  /** 1–10: sound and sourced. */
  shariaScore: number;
  /** 1–10: would an adult stop scrolling, save and send it on. */
  shareScore: number;
  notes: string[];
  /** Evidence whose authenticity is not certain: the script is held back while there is any. */
  doubtfulEvidence?: string[];
}

export interface JourneyIdea {
  theme: string;
  /** The feeling of the viewer the post speaks to, e.g. "lelah pura-pura kuat". */
  feeling: string;
  angle: string;
  /** The verse, hadith or story it rests on, with its source. */
  evidence: string;
  /** What the owner wrote in their own words (problem or outline); the writer turns it into the viewer's voice. */
  ownerNotes?: string;
}

/** A post's folder in Google Drive and the Drive id of every file in it, so a new upload replaces them. */
export interface JourneyDriveCopy {
  folderId: string;
  url: string;
  uploadedAt: string;
  files: Record<string, string>;
}

export interface JourneyPost {
  id: string;
  status: JourneyStatus;
  created: string;
  updated: string;
  idea: JourneyIdea;
  script?: JourneyScript;
  review?: JourneyReview;
  /** The owner's notes for the next rewrite. */
  feedback?: string;
  note?: string;
  /** Voice file per beat (relative to the post's folder), null while not made yet. */
  audio?: (string | null)[];
  /** Length of each beat's voice in seconds. */
  audioSeconds?: (number | null)[];
  /** The Gemini model that spoke the post, so later beats keep the same voice. */
  voiceModel?: string;
  /** English picture description per beat (objects, places, light; never living beings). */
  visuals?: string[];
  /** Picture file per beat in the post's folder, null while not drawn. */
  illustrations?: (string | null)[];
  /** What the doodle scenes were written for (see animationKey); other than now = write them again. */
  animationKey?: string;
  /** When the owner plans to post it, local "YYYY-MM-DDTHH:MM" (filled with the next free slot on approval). */
  scheduledFor?: string;
  /** The day plan its manual posts follow, when set by hand (posts on slots older than the current ones). */
  postingPlan?: JourneyPlanName;
  /** When its manual reels go out, queued two a day apart from YouTube; absent on older posts (then the YouTube slot's plan). */
  reelSlot?: JourneyReelSlot;
  /** When its carousel goes out, local "YYYY-MM-DDTHH:MM", queued two a day; absent on older posts (then the plan's). */
  carouselAt?: string;
  /** When a long video is shared by hand on Facebook and in stories, when not on its YouTube day (see journeyLongShare.ts). */
  longShareAt?: string;
  /** Files in data/journey/<id>/. */
  files?: { reel?: string; slides?: string[]; carouselZip?: string };
  posted?: Partial<Record<JourneyPlatform, JourneyUpload>>;
  /** The playlist of the journey channel its video was put in. */
  youtubePlaylist?: { name: string; id: string };
  /** Views of the reel on YouTube when last read (see journeyViews.ts); they order the long videos to make. */
  youtubeViews?: { count: number; at: string };
  /** A long video's clip posted as a Facebook story; `posted.facebook` is the whole video there. */
  facebookStory?: JourneyUpload;
  /** Where the carousel is posted too; it does not change the status, which follows the reel. */
  carouselPosted?: Partial<Record<JourneyCarouselPlatform, JourneyUpload>>;
  /** Reel caption written for each platform's own audience and search (see journey-caption); else derived from the script. */
  captions?: Partial<Record<JourneyPlatform, JourneyPlatformCaption>>;
  /** Carousel caption written for each platform (see journey-caption); else derived from the script. */
  carouselCaptions?: Partial<Record<JourneyCarouselPlatform, JourneyPlatformCaption>>;
  /** Where the approved files went in the owner's Google Drive (see journeyDrive.ts). */
  drive?: JourneyDriveCopy;
  /** The posting events made in the owner's Google Calendar (see journeyCalendar.ts), by plan task key. */
  calendar?: { events: Record<string, string>; syncedAt: string };
  log: { time: string; by: string; message: string }[];
  /** 'long' for a long YouTube video; absent for a reel. */
  format?: JourneyFormat;
  /** For a long video: the reel post whose theme it tells in full. */
  sourceId?: string;
  /** For the asbabun nuzul edition: the surah, and what the research found about it. */
  asbab?: JourneyAsbab;
  /** For a compilation (a long video of several finished reels): the reels, in the order they play. */
  compilation?: JourneyCompilationPart[];
}

// ---------------------------------------------------------------- themes

/** Themes the research rotates through, so a week of posts doesn't keep circling one feeling. */
export const JOURNEY_THEMES = [
  'lelah & ingin menyerah',
  'overthinking & cemas masa depan',
  'merasa jauh dari Allah',
  'doa yang belum dikabulkan',
  'kehilangan orang tersayang',
  'rezeki & pekerjaan',
  'pernikahan & keluarga',
  'menjadi ibu',
  'memaafkan & luka lama',
  'istiqamah & futur',
  'syukur di hari biasa',
  'sabar dengan omongan orang',
] as const;

/** The theme to write next: the one used least recently, in the listed order on a tie. */
export function nextJourneyTheme(recentFirst: readonly string[]): string {
  const lastIndex = (theme: string) => {
    const index = recentFirst.indexOf(theme);
    return index === -1 ? Number.POSITIVE_INFINITY : index;
  };
  return [...JOURNEY_THEMES].sort((a, b) => lastIndex(b) - lastIndex(a))[0];
}

// ---------------------------------------------------------------- captions

/** What each platform accepts (characters / hashtags). */
export interface CaptionLimits {
  maxChars: number;
  maxHashtags: number;
  maxTitleChars?: number;
}

export const JOURNEY_CAPTION_LIMITS: Record<JourneyPlatform, CaptionLimits> = {
  // Instagram allows at most 5 hashtags per post since late 2025
  instagram: { maxChars: 2200, maxHashtags: 5 },
  tiktok: { maxChars: 2200, maxHashtags: 10 },
  youtube: { maxChars: 5000, maxHashtags: 15, maxTitleChars: 100 },
  facebook: { maxChars: 5000, maxHashtags: 10 },
  // Threads takes one topic tag per post and 500 characters
  threads: { maxChars: 500, maxHashtags: 1 },
};

/**
 * Hashtags each platform shows best with when no caption was written for it: a few targeted ones (Instagram and
 * TikTok now favour 3–5 over long lists, YouTube shows the first three above the title, Threads takes one topic).
 */
const HASHTAGS_USED: Record<JourneyPlatform, number> = { instagram: 5, tiktok: 4, youtube: 3, facebook: 3, threads: 1 };

/** "#Renungan" from "renungan", "#Renungan", or "# renungan islam". */
export function normalizeHashtag(tag: string): string {
  const words = tag.replace(/#/g, ' ').trim().split(/\s+/).filter(Boolean);
  const joined = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
  const clean = joined.replace(/[^\p{L}\p{N}_]/gu, '');
  return clean ? `#${clean}` : '';
}

export interface PlatformCaption {
  /** YouTube only. */
  title?: string;
  text: string;
}

/** The first paragraph(s) of a caption that fit Threads, cut at a sentence when even the first is too long. */
export function threadsText(caption: string, maxChars: number): string {
  let text = '';
  for (const paragraph of caption.trim().split(/\n\s*\n/)) {
    const next = text ? `${text}\n\n${paragraph.trim()}` : paragraph.trim();
    if (next.length > maxChars) break;
    text = next;
  }
  if (text) return text;
  const sentences = caption.trim().match(/[^.!?]+[.!?]*/g) ?? [];
  for (const sentence of sentences) {
    const next = `${text}${sentence}`;
    if (next.trim().length > maxChars) break;
    text = next;
  }
  return text.trim() || caption.trim().slice(0, maxChars);
}

/** YouTube's title with #Shorts once. */
const shortsTitle = (title: string) => (title.includes('#Shorts') ? title.trim() : `${title.trim()} #Shorts`);

/** Room the hashtag line takes after the caption (two line breaks and the tags). */
const tagRoom = (tags: readonly string[]) => (tags.length ? tags.join(' ').length + 2 : 0);

/** Where a link in a caption can be tapped; elsewhere (Instagram, TikTok) viewers have to search for the channel. */
const LINKING_PLATFORMS: readonly JourneyPlatform[] = ['facebook', 'threads', 'youtube'];

/**
 * The line that invites viewers of another platform to the YouTube channel. It promises the full version only when
 * the post's long video is live (`fullVideoUrl`); on YouTube itself only that link is worth a line.
 */
export function youtubeInvite(platform: JourneyPlatform, fullVideoUrl?: string): string | undefined {
  if (fullVideoUrl) {
    return LINKING_PLATFORMS.includes(platform)
      ? `▶️ Tonton versi lengkapnya di YouTube ${JOURNEY_YOUTUBE_CHANNEL}: ${fullVideoUrl}`
      : `▶️ Tonton versi lengkapnya di YouTube, cari: ${JOURNEY_YOUTUBE_CHANNEL}`;
  }
  return platform === 'youtube' ? undefined : `▶️ Renungan yang lebih lengkap ada di YouTube, cari: ${JOURNEY_YOUTUBE_CHANNEL}`;
}

/** The caption, the YouTube invitation and the hashtags; the invitation is left out when the platform has no room for it. */
function captionText(body: string, tags: readonly string[], maxChars: number, invite?: string): string {
  const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join('\n\n');
  const invited = join(body, invite, tags.join(' '));
  return invited.length <= maxChars ? invited : join(body, tags.join(' '));
}

/** Room the invitation takes in a caption, with its line breaks. */
const inviteRoom = (invite?: string) => (invite ? invite.length + 2 : 0);

/**
 * The ready-to-paste caption for one platform: the caption written for that platform when there is one, else the
 * shared caption with that platform's share of the script's hashtags.
 */
export function platformCaption(
  platform: JourneyPlatform,
  script: Pick<JourneyScript, 'caption' | 'hashtags' | 'shortTitle'>,
  written?: JourneyPlatformCaption,
  invite?: string,
): PlatformCaption {
  const { maxChars } = JOURNEY_CAPTION_LIMITS[platform];
  const tags = [...new Set((written?.hashtags ?? script.hashtags).map(normalizeHashtag).filter(Boolean))].slice(0, written ? JOURNEY_CAPTION_LIMITS[platform].maxHashtags : HASHTAGS_USED[platform]);
  const body = written?.caption.trim() || (platform === 'threads' ? threadsText(script.caption, maxChars - tagRoom(tags) - inviteRoom(invite)) : script.caption.trim());
  const text = captionText(body, tags, maxChars, invite);
  if (platform !== 'youtube') return { text };
  return { title: shortsTitle(written?.title?.trim() || script.shortTitle), text };
}

/** What a reel's captions need to know of its long video: its link once it is live (see withFullVideo). */
export interface FullVideoLink {
  fullVideoUrl?: string;
}

/**
 * A post's caption for one platform, preferring the one written for that platform, with the invitation to YouTube
 * (not on the Short itself, which goes up before its long video exists).
 */
export function postCaption(post: Pick<JourneyPost, 'script' | 'captions'> & FullVideoLink, platform: JourneyPlatform): PlatformCaption | undefined {
  const invite = platform === 'youtube' ? undefined : youtubeInvite(platform, post.fullVideoUrl);
  return post.script ? platformCaption(platform, post.script, post.captions?.[platform], invite) : undefined;
}

/**
 * Carousel caption limits: Instagram 5 hashtags; TikTok Photo Mode a 90-character title and 4000 characters;
 * Threads 500 characters and one topic; a YouTube community post 5000 characters, the first 3 hashtags shown.
 */
export const JOURNEY_CAROUSEL_CAPTION_LIMITS: Record<JourneyCarouselPlatform, CaptionLimits> = {
  instagram: { maxChars: 2200, maxHashtags: 5 },
  facebook: { maxChars: 5000, maxHashtags: 10 },
  tiktok: { maxChars: 4000, maxHashtags: 10, maxTitleChars: 90 },
  threads: { maxChars: 500, maxHashtags: 1 },
  youtube: { maxChars: 5000, maxHashtags: 3 },
};
const CAROUSEL_HASHTAGS_USED: Record<JourneyCarouselPlatform, number> = { instagram: 5, facebook: 3, tiktok: 4, threads: 1, youtube: 3 };

/** The ready-to-paste carousel caption for one platform: the one written for it, else derived from the script. */
export function carouselCaption(
  platform: JourneyCarouselPlatform,
  script: Pick<JourneyScript, 'caption' | 'hashtags' | 'shortTitle'>,
  written?: JourneyPlatformCaption,
  invite?: string,
): PlatformCaption {
  const limits = JOURNEY_CAROUSEL_CAPTION_LIMITS[platform];
  const tags = [...new Set((written?.hashtags ?? script.hashtags).map(normalizeHashtag).filter(Boolean))].slice(0, written ? limits.maxHashtags : CAROUSEL_HASHTAGS_USED[platform]);
  const body = written?.caption.trim() || (platform === 'threads' ? threadsText(script.caption, limits.maxChars - tagRoom(tags) - inviteRoom(invite)) : script.caption.trim());
  const text = captionText(body, tags, limits.maxChars, invite);
  return limits.maxTitleChars === undefined ? { text } : { title: (written?.title?.trim() || script.shortTitle).trim(), text };
}

/** A post's carousel caption for one platform, with the invitation to YouTube; Threads falls back to the text written before it had a carousel. */
export function postCarouselCaption(post: Pick<JourneyPost, 'script' | 'captions' | 'carouselCaptions'> & FullVideoLink, platform: JourneyCarouselPlatform): PlatformCaption | undefined {
  const written = post.carouselCaptions?.[platform] ?? (platform === 'threads' ? post.captions?.threads : undefined);
  return post.script ? carouselCaption(platform, post.script, written, youtubeInvite(platform, post.fullVideoUrl)) : undefined;
}

/** What is wrong with a carousel caption (empty when it can be posted). */
export function carouselCaptionProblems(platform: JourneyCarouselPlatform, caption: PlatformCaption): string[] {
  return limitProblems(JOURNEY_CAROUSEL_LABEL[platform], JOURNEY_CAROUSEL_CAPTION_LIMITS[platform], caption);
}

/** What is wrong with a platform's caption (empty when it can be posted). */
export function captionProblems(platform: JourneyPlatform, caption: PlatformCaption): string[] {
  return limitProblems(JOURNEY_PLATFORM_LABEL[platform], JOURNEY_CAPTION_LIMITS[platform], caption);
}

function limitProblems(label: string, limits: CaptionLimits, caption: PlatformCaption): string[] {
  const problems: string[] = [];
  if (!caption.text.trim()) problems.push(`Caption ${label} kosong`);
  if (caption.text.length > limits.maxChars) problems.push(`Caption ${label} paling banyak ${limits.maxChars} karakter (sekarang ${caption.text.length})`);
  const hashtags = caption.text.match(/#[\p{L}\p{N}_]+/gu)?.length ?? 0;
  if (hashtags > limits.maxHashtags) problems.push(`${label} paling banyak ${limits.maxHashtags} hashtag (sekarang ${hashtags})`);
  if (limits.maxTitleChars !== undefined) {
    const title = caption.title?.trim() ?? '';
    if (!title) problems.push(`Judul ${label} kosong`);
    else if (title.length > limits.maxTitleChars) problems.push(`Judul ${label} paling banyak ${limits.maxTitleChars} karakter (sekarang ${title.length})`);
  }
  return problems;
}

// ---------------------------------------------------------------- script checks

/** Reel length the format allows: long enough for one story, short enough to watch to the end (aim for 40–65 s). */
export const JOURNEY_REEL_SECONDS = { min: 30, max: 75 } as const;
/** The journey voice speaks about two words a second (measured on the chosen voice); used to estimate the reel length before voicing. */
export const JOURNEY_WORDS_PER_SECOND = 2;
export const JOURNEY_SLIDES = { min: 4, max: 10 } as const;
/** A long YouTube video's narration: three to five minutes and a half. */
export const JOURNEY_LONG_SECONDS = { min: 180, max: 330 } as const;
const MAX_ON_SCREEN_WORDS = 14;
/** The hook is heard in the first seconds: at most about eight seconds of voice. */
export const JOURNEY_HOOK_MAX_WORDS = 16;
/** Its first sentence lands in about three seconds: the feeling, and why to keep watching. */
export const JOURNEY_HOOK_FIRST_SENTENCE_MAX_WORDS = 10;

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** Seconds the narration is expected to take before it is voiced. */
export function estimatedReelSeconds(beats: readonly Pick<JourneyBeat, 'narration'>[]): number {
  const words = beats.reduce((sum, beat) => sum + wordCount(beat.narration), 0);
  return Math.round(words / JOURNEY_WORDS_PER_SECOND);
}

/** The first sentence of a narration: up to the first full stop, question or exclamation mark, or ellipsis. */
export function firstSentence(text: string): string {
  return text.trim().split(/(?<=[.?!…])\s+/)[0] ?? '';
}

/**
 * Stock phrases every script used to share ("capek…? wajar, itu manusiawi, dengarkan ini dulu"): the owner found the
 * posts sounding alike whatever their surah. They stay allowed where truly needed, just not post after post.
 */
export const JOURNEY_STOCK_PHRASES: readonly { pattern: RegExp; label: string }[] = [
  { pattern: /\bitu manusiawi\b/i, label: 'itu manusiawi' },
  { pattern: /\bwajar (?:saja |aja )?(?:kalau|kok|kamu)\b/i, label: 'wajar kalau/kok…' },
  { pattern: /\bdengarkan ini\b|\bdengar(?:kan)? (?:ayat|surat|kisah) ini dulu\b/i, label: 'dengarkan ini dulu' },
  { pattern: /\bini untukmu\b|\bada (?:satu )?(?:ayat|kisah) untukmu\b/i, label: 'ini untukmu' },
  { pattern: /\bkamu (?:tidak|nggak|gak) sendirian\b/i, label: 'kamu tidak sendirian' },
];

/** How many of the latest other scripts a stock phrase must be absent from before it may be used again. */
export const JOURNEY_STOCK_PHRASE_RECENT_SCRIPTS = 5;
/** How many of the latest other hooks must not open on tiredness before a new one may. */
export const JOURNEY_TIRED_OPENING_RECENT_SCRIPTS = 3;

/** A hook that opens on tiredness, the feeling almost every earlier post opened on. */
const TIRED_OPENING = /^\s*(?:kalau kamu )?(?:capek|cape|lelah)\b/i;

type PhraseBeat = Pick<JourneyBeat, 'kind' | 'narration' | 'onScreen'>;

const beatText = (beat: PhraseBeat) => `${beat.narration}\n${beat.onScreen}`;
const opensTired = (beats: readonly PhraseBeat[]) => {
  const hook = beats[0];
  return hook?.kind === 'hook' && (TIRED_OPENING.test(hook.narration) || TIRED_OPENING.test(hook.onScreen));
};

/**
 * Where a script repeats what the latest other scripts already leaned on: a stock phrase one of them used, or a
 * tired opening right after another. `recent` holds the other scripts' beats, newest first. Empty when it doesn't.
 */
export function stockPhraseProblems(beats: readonly PhraseBeat[], recent: readonly (readonly PhraseBeat[])[]): string[] {
  const recentText = recent.slice(0, JOURNEY_STOCK_PHRASE_RECENT_SCRIPTS).map((other) => other.map(beatText).join('\n'));
  const usedLately = JOURNEY_STOCK_PHRASES.filter((phrase) => recentText.some((text) => phrase.pattern.test(text)));
  const problems: string[] = [];
  beats.forEach((beat, i) => {
    const found = usedLately.filter((phrase) => phrase.pattern.test(beatText(beat))).map((phrase) => `"${phrase.label}"`);
    if (found.length) problems.push(`Beat ${i + 1} memakai ${found.join(', ')}, yang sudah dipakai naskah terbaru; ganti dengan kata-kata yang khas untuk masalah ini`);
  });
  if (opensTired(beats) && recent.slice(0, JOURNEY_TIRED_OPENING_RECENT_SCRIPTS).some(opensTired)) {
    problems.push('Naskah terbaru sudah dibuka dengan "capek/lelah"; buka hook ini dengan masalah atau kejadiannya');
  }
  return problems;
}

/** What makes the hook too slow to hold someone who is scrolling (empty when it is quick enough). */
export function hookProblems(hook: Pick<JourneyBeat, 'narration' | 'onScreen'> | undefined): string[] {
  if (!hook) return [];
  const problems: string[] = [];
  if (wordCount(hook.narration) > JOURNEY_HOOK_MAX_WORDS) problems.push(`Hook terlalu panjang (maks ${JOURNEY_HOOK_MAX_WORDS} kata, ±8 detik)`);
  if (wordCount(firstSentence(hook.narration)) > JOURNEY_HOOK_FIRST_SENTENCE_MAX_WORDS) {
    problems.push(`Kalimat pertama hook maks ${JOURNEY_HOOK_FIRST_SENTENCE_MAX_WORDS} kata: sebut perasaannya dan alasan untuk terus menonton`);
  }
  if (!hook.onScreen.trim()) problems.push('Hook wajib punya teks layar (judul besar di detik pertama)');
  return problems;
}

/** What breaks the format (empty when the script follows it); sent back to the writer as notes. */
/** "Dia" written with a capital, the pronoun for Allah; the owner wants Allah called by name every time. */
const ALLAH_PRONOUN = /(?<![\p{L}-])Dia(?![\p{L}-])/u;

/** Where a text calls Allah "Dia" instead of by name (label of each place, in Indonesian). */
export function allahPronounPlaces(script: Pick<JourneyScript, 'beats' | 'slides' | 'caption'>): string[] {
  const places = [
    ...script.beats.flatMap((beat, i) => [
      { label: `narasi beat ${i + 1}`, text: beat.narration },
      { label: `teks layar beat ${i + 1}`, text: beat.onScreen },
    ]),
    ...script.slides.map((slide, i) => ({ label: `slide ${i + 1}`, text: [slide.title, slide.body].filter(Boolean).join(' ') })),
    { label: 'caption', text: script.caption },
  ];
  return places.filter((place) => ALLAH_PRONOUN.test(place.text)).map((place) => place.label);
}

/**
 * A narration that reads out a reference (a tafsir book, its author, "HR."/"QS." or a hadith number). The voice
 * tells the story plainly; the reference goes in the beat's `source`, shown on screen.
 */
const SPOKEN_REFERENCE =
  /\b(tafsir|ibnu? ka[ts]{1,2}ir|al-qurthubi|ath-thabari|as-sa'?di|diriwayatkan|riwayat (imam )?(bukhari|muslim|tirmidzi|abu daud|ahmad|nasa'?i|ibnu majah)|hr\.|qs\.|no\.\s*\d)/i;

/** Beats (1-based) whose narration reads a reference out loud. */
export function spokenReferenceBeats(beats: readonly Pick<JourneyBeat, 'narration'>[]): number[] {
  return beats.flatMap((beat, i) => (SPOKEN_REFERENCE.test(beat.narration) ? [i + 1] : []));
}

export function journeyScriptProblems(script: JourneyScript, format: JourneyFormat = 'reel'): string[] {
  const problems: string[] = [];
  const beats = script.beats;
  if (beats[0]?.kind === 'hook') problems.push(...hookProblems(beats[0]));
  else problems.push('Beat pertama harus hook');
  if (beats.at(-1)?.kind !== 'cta') problems.push('Beat terakhir harus ajakan singkat untuk bertawakal / berserah kepada Allah');
  const seconds = estimatedReelSeconds(beats);
  const length = format === 'long' ? JOURNEY_LONG_SECONDS : JOURNEY_REEL_SECONDS;
  if (seconds < length.min || seconds > length.max) {
    problems.push(`Narasi ±${seconds} detik; harus ${length.min}–${length.max} detik (±${JOURNEY_WORDS_PER_SECOND} kata per detik)`);
  }
  beats.forEach((beat, i) => {
    if (wordCount(beat.onScreen) > MAX_ON_SCREEN_WORDS) problems.push(`Teks layar beat ${i + 1} terlalu panjang (maks ${MAX_ON_SCREEN_WORDS} kata)`);
    if ((beat.kind === 'verse' || beat.arabic) && !beat.source?.trim()) problems.push(`Beat ${i + 1} berisi ayat/hadits tanpa sumber`);
    if (beat.arabic && /[؀-ۿ]/.test(beat.narration)) problems.push(`Narasi beat ${i + 1} tidak boleh berisi huruf Arab (suara AI hanya membaca maknanya)`);
    if (beat.arabic && !beat.translation?.trim()) problems.push(`Beat ${i + 1} berisi teks Arab tanpa arti (isi "translation")`);
  });
  if (!script.evidences.length) problems.push('Wajib ada minimal satu dalil dengan sumber');
  const sources = scriptSources(script);
  problems.push(...quranProblems(sources), ...hadithGradeProblems(sources));
  problems.push(...quoteProblems({ beats, slides: format === 'reel' ? script.slides : [] }));
  // a long video has no carousel of its own (the reel of its theme has one)
  if (format === 'reel') problems.push(...slideProblems(script.slides));
  const spoken = spokenReferenceBeats(beats);
  if (spoken.length) {
    problems.push(`Jangan bacakan nama kitab/perawi di narasi beat ${spoken.join(', ')}; ceritakan langsung, lalu tulis sumbernya di "source" beat itu (tampil di layar)`);
  }
  const pronouns = allahPronounPlaces(script);
  if (pronouns.length) problems.push(`Sebut "Allah", jangan "Dia", di ${pronouns.join(', ')}`);
  return problems;
}

/** Every source a script names, on its evidence and its beats. */
export const scriptSources = (script: Pick<JourneyScript, 'evidences' | 'beats'>) => [...script.evidences.map((e) => e.source), ...script.beats.map((b) => b.source)];

/** What is wrong with a reel's carousel slides. */
function slideProblems(slides: readonly JourneySlide[]): string[] {
  const problems: string[] = [];
  if (slides.length < JOURNEY_SLIDES.min || slides.length > JOURNEY_SLIDES.max) problems.push(`Carousel harus ${JOURNEY_SLIDES.min}–${JOURNEY_SLIDES.max} slide (sekarang ${slides.length})`);
  if (slides[0]?.kind !== 'cover') problems.push('Slide pertama carousel harus cover');
  if (slides.at(-1)?.kind !== 'cta') problems.push('Slide terakhir carousel harus ajakan');
  return problems;
}

// ---------------------------------------------------------------- reel timing

export interface BeatSpan {
  from: number;
  frames: number;
}

/**
 * Frames of each beat in the reel: its voice plus a short breath after it, so a thought settles before the
 * next appears. A beat without voice yet is timed from its estimated length.
 */
export function beatSpans(beats: readonly Pick<JourneyBeat, 'narration'>[], seconds: readonly (number | null | undefined)[], fps: number, breathSeconds: number): BeatSpan[] {
  let from = 0;
  return beats.map((beat, i) => {
    const spoken = seconds[i] ?? wordCount(beat.narration) / JOURNEY_WORDS_PER_SECOND;
    const frames = Math.max(1, Math.round((spoken + breathSeconds) * fps));
    const span = { from, frames };
    from += frames;
    return span;
  });
}

/** Pause after each beat's voice, so one thought settles before the next appears. */
export const JOURNEY_BREATH_SECONDS = 0.6;
/**
 * The status a post takes after a render: a fresh render goes to the owner to watch ("needs_review", or "failed"),
 * a re-render that keeps the status returns to the one it had, so a reel already approved stays scheduled.
 */
export function statusAfterRender(previous: JourneyStatus, keepStatus: boolean, succeeded: boolean): JourneyStatus {
  if (keepStatus) return previous;
  return succeeded ? 'needs_review' : 'failed';
}

/**
 * Time after the last words, for the end card with the follow list (shown for its last 3 s by the doodle library),
 * so the card only comes up once the voice has ended.
 */
export const JOURNEY_END_HOLD_SECONDS = 3.5;

export interface ReelTimeline {
  spans: BeatSpan[];
  totalFrames: number;
}

/** Where every beat of a reel starts and how long the whole reel runs, at `fps`. */
export function reelTimeline(beats: readonly Pick<JourneyBeat, 'narration'>[], seconds: readonly (number | null | undefined)[], fps: number): ReelTimeline {
  const spans = beatSpans(beats, seconds, fps, JOURNEY_BREATH_SECONDS);
  const last = spans.at(-1);
  const end = last ? last.from + last.frames : 0;
  return { spans, totalFrames: end + Math.round(JOURNEY_END_HOLD_SECONDS * fps) };
}

/** One subtitle line of a beat: the words actually spoken, and when (seconds from the start of its voice). */
export interface SubtitlePhrase {
  text: string;
  start: number;
  end: number;
  /** When each word starts (seconds), following the pauses inside the line, so the lit word keeps up with the voice. */
  words?: number[];
}

/** A silence this close to the start of the recording is the breath before the first word. */
const LEADING_SILENCE_MAX_START_S = 0.05;

/** Start of each word of `text` spoken from `start` to `end`, placed by word weight. */
function wordStarts(text: string, start: number, end: number): number[] {
  const weights = splitWords(text).map(wordWeight);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let t = start;
  return weights.map((weight) => {
    const at = t;
    t += ((end - start) * weight) / total;
    return at;
  });
}

/** A subtitle line shorter than this joins the next one, so the screen doesn't flicker word by word. */
export const MIN_SUBTITLE_WORDS = 3;
/** A longer line is cut in two, so it stays readable at a glance on a phone. */
export const MAX_SUBTITLE_WORDS = 10;

const splitWords = (text: string) => text.split(/\s+/).filter(Boolean);

/** A line too long to read at a glance, cut into near-equal parts with the time shared by word count. */
function splitLongPhrase(phrase: SubtitlePhrase): SubtitlePhrase[] {
  const words = splitWords(phrase.text);
  if (words.length <= MAX_SUBTITLE_WORDS) return [phrase];
  const parts = Math.ceil(words.length / MAX_SUBTITLE_WORDS);
  const size = Math.ceil(words.length / parts);
  const starts = phrase.words ?? wordStarts(phrase.text, phrase.start, phrase.end);
  const result: SubtitlePhrase[] = [];
  for (let i = 0; i < words.length; i += size) {
    const chunk = words.slice(i, i + size);
    const end = starts[i + size] ?? phrase.end;
    result.push({ text: chunk.join(' '), start: i === 0 ? phrase.start : starts[i], end, words: starts.slice(i, i + size) });
  }
  return result;
}

/**
 * The subtitle lines of one beat, timed to its voice: the narration is cut at its punctuation and every cut is
 * matched to a pause found in the recording (see alignChunks), very short lines join the next and long ones are
 * split. Without pauses the lines are spread over the voice by word weight.
 */
export function subtitlePhrases(narration: string, pauses: readonly SpeechPause[], duration: number): SubtitlePhrase[] {
  // the first word comes after the breath at the start of the recording
  const breath = pauses.find((p) => p.start <= LEADING_SILENCE_MAX_START_S)?.end ?? 0;
  const aligned = alignChunks(narration, pauses, duration).map(({ chunk, start, end }) => {
    const text = narration.slice(chunk.from, chunk.to);
    const spokenFrom = start < breath && breath < end ? breath : start;
    return { text, start, end, words: wordStarts(text, spokenFrom, end) };
  });
  const joined: SubtitlePhrase[] = [];
  let pending: SubtitlePhrase | undefined;
  for (const phrase of aligned) {
    const current: SubtitlePhrase = pending
      ? { text: `${pending.text} ${phrase.text}`, start: pending.start, end: phrase.end, words: [...(pending.words ?? []), ...(phrase.words ?? [])] }
      : phrase;
    pending = splitWords(current.text).length < MIN_SUBTITLE_WORDS ? current : undefined;
    if (!pending) joined.push(current);
  }
  if (pending) {
    const last = joined.pop();
    joined.push(last ? { text: `${last.text} ${pending.text}`, start: last.start, end: pending.end, words: [...(last.words ?? []), ...(pending.words ?? [])] } : pending);
  }
  return joined.flatMap(splitLongPhrase);
}

/** The subtitle line being spoken `seconds` into a beat's voice: the last one started (the first before any). */
export function phraseAt(phrases: readonly SubtitlePhrase[], seconds: number): number {
  return Math.max(0, phrases.findLastIndex((phrase) => phrase.start <= seconds));
}

// ---------------------------------------------------------------- daily & board

export interface DailyJourneySettings {
  active: boolean;
  /** "HH:MM" local time after which the day's posts are written. */
  time: string;
  /** Ideas proposed per day (they wait in the Ide column for the owner to pick). */
  perDay: number;
}

export const DEFAULT_DAILY_JOURNEY: DailyJourneySettings = { active: false, time: '08:00', perDay: 2 };
export const MAX_JOURNEY_PER_DAY = 3;

/** Whether today's ideas should be proposed now (local date and time as "YYYY-MM-DD" and "HH:MM"). */
export function isDailyJourneyDue(settings: DailyJourneySettings, localDate: string, localTime: string, lastMadeDate: string | undefined): boolean {
  return settings.active && localTime >= settings.time && lastMadeDate !== localDate;
}

/** How the journey board groups posts, in this order. */
export const JOURNEY_SECTIONS: readonly { key: string; title: string; statuses: readonly JourneyStatus[] }[] = [
  { key: 'ide', title: '💡 Ide', statuses: ['idea'] },
  { key: 'naskah', title: '📝 Periksa naskah', statuses: ['needs_script_approval'] },
  { key: 'proses', title: '⚙️ Dikerjakan', statuses: ['writing', 'voicing', 'rendering', 'failed'] },
  { key: 'tonton', title: '🎬 Tonton & setujui', statuses: ['needs_review'] },
  { key: 'siap', title: '📤 Siap diposting', statuses: ['ready'] },
  { key: 'tayang', title: '✅ Sudah diposting', statuses: ['posted'] },
  { key: 'tolak', title: '🗑️ Ditolak', statuses: ['rejected'] },
];

/** Statuses waiting for the owner: an idea to pick, a script to check, a reel to watch, or a post to make by hand. */
export const JOURNEY_OWNER_STATUSES: readonly JourneyStatus[] = ['idea', 'needs_script_approval', 'needs_review', 'ready'];

/** Posts waiting for the owner (see JOURNEY_OWNER_STATUSES). */
export function journeyWaitingForOwner(posts: readonly Pick<JourneyPost, 'status'>[]): number {
  return posts.filter((p) => JOURNEY_OWNER_STATUSES.includes(p.status)).length;
}

/** After the owner ticks what is posted: posted once the reel and the carousel are on every one of their platforms. */
export function statusAfterPosting(posted: JourneyPost['posted'], carouselPosted: JourneyPost['carouselPosted'], format: JourneyFormat = 'reel'): JourneyStatus {
  // a long video is out once it is on YouTube; sharing it on Facebook and in stories comes after
  if (format === 'long') return posted?.youtube ? 'posted' : 'ready';
  const reelsDone = JOURNEY_REEL_PLATFORMS.every((platform) => posted?.[platform]);
  const carouselsDone = JOURNEY_CAROUSEL_PLATFORMS.every((platform) => carouselPosted?.[platform]);
  return reelsDone && carouselsDone ? 'posted' : 'ready';
}

/** Wait at least this long after a failure from the usage limit before trying the post again by itself. */
export const LIMIT_RETRY_GAP_MS = 30 * 60 * 1000;

/** Failed posts that stopped only because the Claude usage limit ran out, failed long enough ago to try again. */
export function postsToRetryAfterLimit(posts: readonly Pick<JourneyPost, 'id' | 'status' | 'note' | 'updated'>[], nowIso: string): string[] {
  const now = Date.parse(nowIso);
  return posts.filter((p) => p.status === 'failed' && isUsageLimit(p.note) && now - Date.parse(p.updated) >= LIMIT_RETRY_GAP_MS).map((p) => p.id);
}

/** The command that picks a failed or stopped post up again from its last good step. */
export function journeyRetryCommand(post: Pick<JourneyPost, 'script' | 'audio'>): 'journey-tulis' | 'journey-produksi' | 'journey-render' {
  if (!post.script) return 'journey-tulis';
  const beats = post.script.beats.length;
  const voiced = post.audio?.filter(Boolean).length ?? 0;
  return voiced === beats ? 'journey-render' : 'journey-produksi';
}

/** A post id from its theme and the time, e.g. "journey-lelah-ingin-menyerah-mwq1". */
export function journeyId(theme: string, now: number): string {
  const slug = theme
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
    .replace(/-$/, '');
  return `journey-${slug || 'renungan'}-${now.toString(36).slice(-4)}`;
}
