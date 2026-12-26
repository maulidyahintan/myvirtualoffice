import type { EpisodeRetention } from './sceneRetention.ts';
import type {
  EXPRESSIONS,
  FACE_STYLES,
  EpisodeStatus,
  CHAT_AGENTS,
  ACTIONS,
  HELD_ITEMS,
  SCENE_PROPS,
  FORMATS,
  CONTENT_TYPES,
  MOODS,
  SCENE_TYPES,
  CHARACTERS,
  BACKGROUNDS,
  AGE_GROUPS,
  SPEAKERS,
} from './constants.ts';

export type { EpisodeStatus };
export type Background = (typeof BACKGROUNDS)[number];
export type Character = (typeof CHARACTERS)[number];
export type Expression = (typeof EXPRESSIONS)[number];
export type FaceStyle = (typeof FACE_STYLES)[number];
export type SceneType = (typeof SCENE_TYPES)[number];
export type AgeGroup = (typeof AGE_GROUPS)[number];
export type Format = (typeof FORMATS)[number];
export type HeldItem = (typeof HELD_ITEMS)[number];
export type SceneProp = (typeof SCENE_PROPS)[number];
export type Action = (typeof ACTIONS)[number];
export type ContentType = (typeof CONTENT_TYPES)[number];
export type ChatAgent = (typeof CHAT_AGENTS)[number];

/** Single message in the channel owner ↔ agent conversation. */
export interface ChatMessage {
  time: string;
  from: 'owner' | 'agent';
  text: string;
  /** Episode being discussed (optional) */
  episodeId?: string;
}
export type Mood = (typeof MOODS)[number];

/** Settings for Quranic memorization video. */
export interface MemorizationInfo {
  /** Surah number 1–114 */
  surah: number;
  surahName: string;
  verseFrom: number;
  verseTo: number;
  /** How many times each verse is repeated in the recording */
  repetitions: number;
  /** Basmalah read at beginning (not for Al-Fatihah & At-Taubah) */
  basmalah: boolean;
}

/** Single verse (or basmalah, number 0) with its background visuals. */
export interface MemorizationVerse {
  number: number;
  arabic: string;
  latin: string;
  meaning: string;
  background: Background;
  moods: Mood[];
}

/** Memorization video data sent to Remotion. */
export interface MemorizationVideo {
  surahName: string;
  surahMeaning: string;
  verses: MemorizationVerse[];
  repetitions: number;
  /** Second where each segment starts in the recording (pause detection result); empty = evenly divided */
  segmentStarts?: number[];
}

export interface Idea {
  title: string;
  series: string;
  age: AgeGroup;
  moralMessage: string;
  /** Empty = 'standard' (old episodes before format choice existed). */
  format?: Format;
  /** Empty = 'story'. */
  type?: ContentType;
  memorization?: MemorizationInfo;
  /** Shorts: the opening line that stops the swipe in the first 3 seconds (spoken first, or shown big in memorization). */
  hook?: string;
  reason: string;
  references: string[];
}

export interface Evidence {
  type: 'ayat' | 'hadits' | 'doa' | 'atsar';
  arabicText?: string;
  latin?: string;
  translation: string;
  /** Example: "QS. Al-Baqarah: 286" or "HR. Bukhari no. 6114" */
  source: string;
}

export interface ScriptScene {
  type: SceneType;
  speaker: Character | 'narrator';
  /** Text that is READ during voice recording. */
  narration: string;
  /** Brief visual direction for Director. */
  visualDirection: string;
  /** AI voice tone the owner chose for this scene; it wins over the Director's (see Scene.voiceTone). */
  voiceTone?: string;
}

export interface Script {
  title: string;
  summary: string;
  scenes: ScriptScene[];
  evidences: Evidence[];
}

export interface Review {
  decision: 'approved' | 'needs_revision';
  score: number;
  notes: string[];
  /** Items that MUST be checked by human before approval (evidence, historical facts, etc). */
  humanCheck: string[];
  /** Evidence whose authenticity is not certain: the script is held back while there is any. */
  doubtfulEvidence?: string[];
}

/** Scene that has been "directed" and is ready to render. */
export interface Scene {
  type: SceneType;
  speaker: Character | 'narrator';
  narration: string;
  background: Background;
  characters: Character[];
  expression: Expression;
  /** Large on-screen text (optional), e.g. prayer name. */
  screenText?: string;
  /** For prayer scenes: Arabic text + latin + meaning. */
  /**
   * `arabicOnly` shows just the Arabic on the card (a long recitation would not fit with latin and meaning);
   * `withoutLatin` shows the Arabic and its meaning, for a Quran verse being recited (the latin is still kept: it
   * tells that the scene recites).
   */
  prayer?: { arabic: string; latin: string; meaning: string; arabicOnly?: boolean; withoutLatin?: boolean };
  /** Supporting props around characters (max 3). */
  props?: SceneProp[];
  /**
   * How the AI voice should sound in this scene (e.g. "bercerita seram", "ketakutan"), on top of the speaker's
   * usual voice; without it the speaker's usual style is used.
   */
  voiceTone?: string;
  /** What specific characters are doing (holding items, reading Quran, sleeping, ...). */
  actions?: CharacterAction[];
  /** Words of the narration at which lightning flashes (storm backgrounds only; at most one per second). */
  lightningAt?: string[];
  /**
   * Expression of one character that differs from the scene's `expression` (e.g. Mamas crying while Mother
   * stays calm), from the words `at` on (whole scene without `at`).
   */
  moods?: CharacterMood[];
  /**
   * Other places shown full screen for a while, without the characters (e.g. the night sky, the desert, the
   * dawn while a story about the Prophet ﷺ is told), from the words `at` until the words `until`.
   */
  cutaways?: { background: Background; at: string; until?: string }[];
  /**
   * A power cut: the room is dark from the words `at` (the whole scene without it), and a flashlight lights a
   * warm pool from the words `flashlightAt` on, or from the start with `flashlight`.
   */
  blackout?: { at?: string; flashlight?: boolean; flashlightAt?: string };
  /** Owner's corrections to when each subtitle line appears (seconds, + = later), per line. */
  subtitleShifts?: (number | null)[];
  /**
   * A movement the story needs that no action covers yet (e.g. tearing a book): the Director asks for it to
   * be built, and meanwhile uses the closest existing action.
   */
  requestedAction?: { name: string; character: Character; description: string };
  /**
   * AI illustration of what is happening (story told by the narrator, an object being discussed). Used
   * only when the episode's visual style is 'ai-illustration'; the scene then shows the picture full
   * screen instead of the animated characters.
   */
  illustration?: SceneIllustration;
  /**
   * Owner chose the AI voice for this scene although it contains an Arabic recitation (e.g. a short
   * repeat-after-me of a prayer in Latin letters); the scene then no longer asks for an own recording.
   */
  aiVoiceAllowed?: boolean;
  /** Pauses of the scene's recording and its length, measured at render time to put cues and subtitles on the voice. */
  speechAlignment?: { pauses: { start: number; end: number }[]; seconds: number };
}

export interface SceneIllustration {
  /** English description of the picture (no people), written by the scene illustrator. */
  prompt: string;
  /** Path in packages/video/public, e.g. "ilustrasi/<id>-3-abc.jpg"; empty until generated. */
  image?: string;
}

/** 'animation' = drawn characters & backgrounds (default); 'ai-illustration' = plus AI pictures for key scenes. */
export type VisualStyle = 'animation' | 'ai-illustration';

export interface CharacterMood {
  character: Character;
  expression: Expression;
  /** Words of the narration from which this expression shows. */
  at?: string;
}

export interface CharacterAction {
  character: Character;
  action: Action;
  /** Item being held/eaten/played with */
  heldItem?: HeldItem;
  /**
   * Words of the narration at which this action starts (e.g. "menyelam"); without it the action lasts the
   * whole scene. A character can have several actions in one scene, each starting at its own words.
   */
  at?: string;
}

export interface YouTubeMetadata {
  title: string;
  description: string;
  tags: string[];
  thumbnailText: string;
}

export interface LogEntry {
  time: string;
  by: string;
  message: string;
}

/** One video inside a compilation, in playing order. */
export interface CompilationItem {
  /** Source episode id */
  id: string;
  /** Title shown as the chapter name */
  title: string;
  /** Second where it starts in the compilation; filled by the render */
  start?: number;
}

export interface Episode {
  id: string;
  created: string;
  modified: string;
  status: EpisodeStatus;
  statusNote?: string;
  /** Parked in Draft (not to be published for now); the status is kept so it resumes where it left off. ISO time it was moved. */
  draftedAt?: string;
  idea: Idea;
  /** Twin episode from same idea with different format (standard video ↔ Shorts). */
  twin?: string;
  /** Clip shorts: source episode & source scene indices used. */
  source?: { id: string; scenes: number[] };
  /** Shorts clipped from this episode. */
  derivatives?: string[];
  script?: Script;
  review?: Review;
  revisionCount: number;
  humanFeedback?: string;
  /** Owner's notes for the Director when asking to redo scenes/visuals of a rendered video (narration unchanged). */
  directionFeedback?: string;
  /** New actions put in by themselves: when it last looked for them, and the placements done ("name@scene"). */
  newActions?: { seenAt?: string; handled?: string[] };
  /**
   * Per-scene recordings kept aside while the script is being revised; after the Director re-aligns the
   * scenes, every scene whose narration is unchanged gets its old recording back.
   */
  previousRecordings?: { narration: string; file: string | null; offset: number | null; ai?: boolean }[];
  scenes?: Scene[];
  metadata?: YouTubeMetadata;
  /** Videos joined into this compilation (only for compilation type), in playing order. */
  compilation?: { items: CompilationItem[] };
  /** Verse text + visuals (only for memorization type) */
  memorization?: {
    surahName: string;
    surahMeaning: string;
    verses: MemorizationVerse[];
    segmentStarts?: number[];
    /** Audio effect filter active when segmentStarts was calculated; changes → re-detect (tempo shifts timing). */
    segmentEffect?: string;
  };
  /** Path relative to packages/video/public, example "audio/abc.mp3" */
  audioFile?: string;
  /** Recordings sent in parts (sequential); merged into audioFile during render. */
  audioParts?: string[];
  /** 'sequential' (default): one recording/part sequentially. 'per-scene': one file per scene (memorization: per verse). */
  recordingMode?: RecordingMode;
  /** Per-scene/verse recordings, matching scene (story) or verse (memorization) index. */
  audioPerScene?: (string | null)[];
  /** Seconds into per-scene recording when video starts (Studio records from countdown). */
  sceneOffsets?: (number | null)[];
  /** Preview clip per revised scene (scene index → file in data/renders); cleared by the next full render. */
  scenePreviews?: Record<string, string>;
  /** Visual style for this episode; empty = channel default (Settings). */
  visualStyle?: VisualStyle;
  /** Per scene: true when the recording was generated by the free AI voice (no voice effect applied). */
  aiVoiceScenes?: boolean[];
  /** The Gemini model that made each AI voice file (audio path → model), so one episode keeps one model. */
  aiVoiceModels?: Record<string, string>;
  render?: {
    video: string;
    thumbnail?: string;
    time: string;
    /** Start second & duration of each scene (memorization: each verse) in rendered video, for Recording Studio. */
    scenes?: { start: number; duration: number; speechAlignment?: { pauses: { start: number; end: number }[]; seconds: number } }[];
  };
  /** Shift recording pitch (semitones, + higher, − lower); speech speed stays same. */
  voicePitch?: number;
  /** false = no voice effects (story: character effects per scene, memorization: children's voice). Default: use effects. */
  characterEffects?: boolean;
  youtube?: { videoId: string; url: string; publishTime?: string; playlist?: { name: string; id: string } };
  /** Where viewers left the aired video, scene by scene (from YouTube Analytics, refreshed every few days). */
  retention?: EpisodeRetention;
  /** Same video on the connected Facebook Page: standard video as a Page video, Shorts as a Reel. */
  facebook?: { videoId: string; url: string; kind: 'video' | 'reel'; publishTime?: string; pageId: string };
  /** Posted again to the Facebook Page by the owner after it aired (newest last); the first post stays. */
  facebookReposts?: { videoId: string; url: string; kind: 'video' | 'reel'; at: string }[];
  /** Publish time selected when video was approved (ISO); holds slot during upload. */
  selectedSchedule?: string;
  /**
   * Previous upload replaced because video was re-edited. Old video made private
   * (`withdrawn` = time made private), not deleted.
   */
  youtubeHistory?: { videoId: string; url: string; publishTime?: string; withdrawn?: string; playlist?: { name: string; id: string } }[];
  log: LogEntry[];
}

/** Props sent to Remotion composition. */
/**
 * `T` without its `[key: string]: unknown` index signature. Remotion props need the index signature,
 * but it also lets misspelled keys slip through silently — build props as `KnownKeys<…>` so the
 * compiler rejects unknown keys.
 */
export type KnownKeys<T> = { [K in keyof T as string extends K ? never : K]: T[K] };

export interface EpisodeVideoProps {
  [key: string]: unknown;
  channelName: string;
  title: string;
  seriesName: string;
  scenes: Scene[];
  audioFile?: string;
  /** Start second of each scene in audioFile (per-scene recording); scene duration matches exactly. */
  sceneStarts?: number[];
  format?: Format;
  /** Filled for memorization video; story scenes ignored. */
  memorization?: MemorizationVideo;
  /** Memorization Shorts: big text over the first seconds, since a Short opens without an intro card. */
  hook?: string;
  /** A sample clip of a new action: no opening or closing, the clip starts and ends on the action. */
  isActionPreview?: boolean;
  /** Intro & outro music from channel settings. */
  music?: VideoMusic;
  /** Character colors from channel settings. */
  characterLooks?: CharacterLooks;
  /** How characters' faces are drawn (Settings → Karakter); faceless by default. */
  faceStyle?: FaceStyle;
  /** Filled automatically by calculateMetadata. */
  sceneFrames?: number[];
  introFrame?: number;
  outroFrame?: number;
  /** Speed of the opening music so the whole track fits the opening (1 = normal). */
  introMusicRate?: number;
  /** Painted Motlab backgrounds that replace the drawn ones (the characters stay as they are). */
  backgroundVideos?: Partial<Record<Background, BackgroundVideo>>;
}

/** A looping background clip in the video package's public folder, painted at the stage size (1920×1080 or larger). */
export interface BackgroundVideo {
  src: string;
  /** Length of one loop in frames: the clip repeats seamlessly. */
  frames: number;
}

export type RecordingMode = 'sequential' | 'per-scene';

export interface VideoMusic {
  /** path in packages/video/public, e.g. musik/pembuka.mp3 */
  intro?: string;
  outro?: string;
  /** 0..1 */
  volume: number;
}

export interface ThumbnailProps {
  [key: string]: unknown;
  text: string;
  /** Small label above text, e.g. "Surah Memorization" */
  subtitle?: string;
  background: Background;
  characters: Character[];
  expression: Expression;
  /** Character colors from channel settings. */
  characterLooks?: CharacterLooks;
  /** How characters' faces are drawn (Settings → Karakter); faceless by default. */
  faceStyle?: FaceStyle;
  /** AI illustration (path in packages/video/public) used instead of the drawn background. */
  illustration?: string;
  /** Playlist label shown as a pill above the title, e.g. "🕋 ASBABUN NUZUL". */
  badge?: string;
  /** Playlist accent color (pill, title outline, bottom stripe). */
  accent?: string;
  /** Text on the right and characters on the left (alternates between episodes for variety). */
  mirror?: boolean;
  /** The painted Motlab clip of `background`, shown in place of the drawn one (as in the video's scenes). */
  backgroundVideo?: BackgroundVideo;
}

/** Single publish time in a day, for specific format or all. */
export interface PublishSlot {
  /** "HH:mm" in channel timezone */
  time: string;
  format: Format | 'all';
}

/** Content of the regular-video slot on one weekday. */
export type DayContent = ContentType | 'all';

export interface PublishPlan {
  /** Maximum videos published per day (all formats) */
  videosPerDay: number;
  /** Publish days, 0 = Sunday … 6 = Saturday */
  days: number[];
  slots: PublishSlot[];
  /**
   * What the regular-video (16:9) slot carries on each weekday, index 0 = Sunday … 6 = Saturday: a story,
   * a memorization video, a compilation, or anything ('all'). Empty = the default week (see weekPlan).
   * Shorts are not affected.
   */
  weekPlan?: DayContent[];
  /** Channel Manager explanation (Markdown) */
  reason?: string;
  by: 'channel-manager' | 'owner';
  modified: string;
}

export interface DailyResearch {
  active: boolean;
  /** "HH:mm" in channel timezone; research runs first time after this hour */
  time: string;
  /** Minimum ideas per day */
  ideaCount: number;
}

export type Speaker = (typeof SPEAKERS)[number];

export interface CharacterProfile {
  /** Name shown in the dashboard and used by the agents, e.g. "Mamas". */
  name: string;
  /** Appearance & personality, read by the Writer and Director. */
  description: string;
}

/** Base colors per drawn character; shades (shadow/highlight) are derived from these. */
export interface CharacterLooks {
  mamas?: { skin?: string; cap?: string; shirt?: string; pants?: string };
  mother?: { skin?: string; hijab?: string; dress?: string };
  mochi?: { fur?: string; belly?: string };
  friend?: { skin?: string; hair?: string; shirt?: string; pants?: string };
  man?: { skin?: string; cap?: string; shirt?: string; pants?: string };
  woman?: { skin?: string; hijab?: string; shirt?: string; skirt?: string };
  teacher?: { skin?: string; hijab?: string; shirt?: string; skirt?: string };
}

export interface AppConfig {
  channelName: string;
  language: string;
  series: {
    id: string;
    name: string;
    age: AgeGroup;
    /** Direct YouTube playlist ID (legacy); if empty uses `playlist` (name). */
    playlistId?: string;
    /** Target playlist name; empty = default (see playlistName). */
    playlist?: string;
  }[];
  /** Cache playlist name → YouTube playlist ID (filled automatically when playlist found/created). */
  youtubePlaylists?: Record<string, string>;
  /** The same for the tasnie.journey channel, whose playlists may have the same names. */
  journeyPlaylists?: Record<string, string>;
  /** Target dates (YYYY-MM-DD) the owner wants each platform to be monetized by. */
  monetizationGoals?: { youtube?: string; facebook?: string };
  /** The same, for tasnie.journey. */
  journeyMonetizationGoals?: { youtube?: string; facebook?: string };
  maxAutoRevisions: number;
  defaultPublishTime: string;
  timeZone: string;
  /** Content Research finds ideas itself every day (see `npm run kantor -- harian`). */
  dailyResearch?: DailyResearch;
  /** One digital product a day (Produk page); default on at 09:00. */
  dailyProduct?: { active: boolean; time: string };
  /** tasnie.journey posts researched and written each day (Journey page); off until the owner turns it on. */
  dailyJourney?: { active: boolean; time: string; perDay: number };
  /** tasnie.journey posting times ("HH:MM" local), filled into approved posts one slot each. */
  /** tasnie.journey YouTube slots ("HH:MM" local): each approved reel takes the nearest free one. */
  journeySchedule?: { times: string[] };
  /** E-mail addresses every tasnie.journey posting event is shared with (as guests). */
  journeyCalendarGuests?: string[];
  /** Publish schedule plan from Channel Manager (owner can edit); basis for default schedule when approving video. */
  publishPlan?: PublishPlan;
  /** Voice effect per speaker (overrides DEFAULT_CHARACTER_VOICE). */
  characterVoices?: Partial<Record<Speaker, { pitch: number; tempo: number }>>;
  /** Name & personality per speaker, read by the agents (overrides DEFAULT_CHARACTER_PROFILES). */
  characters?: Partial<Record<Speaker, CharacterProfile>>;
  /** Colors of the drawn characters (overrides DEFAULT_CHARACTER_LOOKS). */
  characterLooks?: CharacterLooks;
  /** How characters' faces are drawn (Settings → Karakter); faceless by default. */
  faceStyle?: FaceStyle;
  /** Default visual style for new renders (episodes can override). */
  visualStyle?: VisualStyle;
  /** Paint the backgrounds with Motlab (light, depth, soft motion) instead of the drawn ones; on unless false. */
  paintedBackgrounds?: boolean;
  /** Backgrounds the Director must not use. */
  disabledBackgrounds?: Background[];
  /** Display names of backgrounds (overrides BACKGROUND_LABEL). */
  backgroundLabels?: Partial<Record<Background, string>>;
  /** Voice effect for memorization video recitation (overrides DEFAULT_MEMORIZATION_VOICE). */
  memorizationVoice?: { pitch: number; tempo: number };
  /** Qari proposed for verses that are not recorded yet (a key of QARIS; Al-Husary when empty). */
  qari?: string;
  music?: VideoMusic & {
    /** Also used in Shorts (Shorts intro/outro limited to keep < 60 seconds) */
    inShorts: boolean;
  };
}
