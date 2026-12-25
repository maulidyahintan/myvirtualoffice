// Channel content settings the owner edits in Settings: character names/personalities/colors and which
// backgrounds the Director may use. Everything falls back to the original defaults.
import {
  BACKGROUNDS,
  BACKGROUND_LABEL,
  CHARACTERS,
  DEFAULT_CHARACTER_LOOKS,
  DEFAULT_CHARACTER_PROFILES,
  DEFAULT_FACE_STYLE,
  EXTRA_ADULTS,
  SPEAKERS,
} from './constants.ts';
import type { Action, AppConfig, Background, Character, CharacterLooks, CharacterProfile, Episode, FaceStyle, Evidence, RecordingMode, Scene, Speaker, VisualStyle } from './types.ts';

export function characterProfile(cfg: AppConfig, id: Speaker): CharacterProfile {
  const own = cfg.characters?.[id];
  const base = DEFAULT_CHARACTER_PROFILES[id];
  return { name: own?.name?.trim() || base.name, description: own?.description?.trim() || base.description };
}

/** Display name per speaker, e.g. { mamas: 'Mamas', mother: 'Ibu', … }. */
export function speakerNames(cfg: AppConfig): Record<Speaker, string> {
  return Object.fromEntries(SPEAKERS.map((id) => [id, characterProfile(cfg, id).name])) as Record<Speaker, string>;
}

/** Character colors with the owner's overrides applied on top of the defaults. */
/** How the channel draws faces: the owner's choice, else faceless. */
export function faceStyleOf(cfg: AppConfig): FaceStyle {
  return cfg.faceStyle ?? DEFAULT_FACE_STYLE;
}

export function characterLooks(cfg: AppConfig): Required<{ [K in keyof CharacterLooks]-?: Required<NonNullable<CharacterLooks[K]>> }> {
  const own = cfg.characterLooks ?? {};
  return {
    mamas: { ...DEFAULT_CHARACTER_LOOKS.mamas, ...own.mamas },
    mother: { ...DEFAULT_CHARACTER_LOOKS.mother, ...own.mother },
    mochi: { ...DEFAULT_CHARACTER_LOOKS.mochi, ...own.mochi },
    friend: { ...DEFAULT_CHARACTER_LOOKS.friend, ...own.friend },
    man: { ...DEFAULT_CHARACTER_LOOKS.man, ...own.man },
    woman: { ...DEFAULT_CHARACTER_LOOKS.woman, ...own.woman },
    teacher: { ...DEFAULT_CHARACTER_LOOKS.teacher, ...own.teacher },
  };
}

export function backgroundLabel(cfg: AppConfig, bg: Background): string {
  return cfg.backgroundLabels?.[bg]?.trim() || BACKGROUND_LABEL[bg];
}

/** Backgrounds the Director may use (never empty: if all are disabled, all are allowed). */
export function allowedBackgrounds(cfg: AppConfig): Background[] {
  const off = new Set(cfg.disabledBackgrounds ?? []);
  const on = BACKGROUNDS.filter((b) => !off.has(b));
  return on.length ? on : [...BACKGROUNDS];
}

/** Section about the characters & backgrounds appended to every agent's system prompt. */
export function characterGuide(cfg: AppConfig): string {
  const line = (id: Speaker) => {
    const p = characterProfile(cfg, id);
    return `- **${p.name}** (id \`${id}\`) — ${p.description}`;
  };
  const renamed = SPEAKERS.filter((id) => characterProfile(cfg, id).name !== DEFAULT_CHARACTER_PROFILES[id].name);
  const drawn = CHARACTERS.map((id) => characterProfile(cfg, id).name).join(', ');
  return [
    '## Karakter tetap (orisinal, milik channel)',
    ...CHARACTERS.map(line),
    line('narrator'),
    `- Hanya ${drawn} yang digambar. Tokoh lain boleh disebut di NARASI, tapi tidak digambar dan tidak diberi dialog langsung.`,
    renamed.length
      ? `- Catatan nama: ${renamed.map((id) => `"${DEFAULT_CHARACTER_PROFILES[id].name}" di instruksi lain berarti tokoh \`${id}\`, yang sekarang bernama **${characterProfile(cfg, id).name}**`).join('; ')}. Selalu pakai nama baru di naskah, judul, dan metadata.`
      : undefined,
    '',
    '## Latar yang boleh dipakai',
    allowedBackgrounds(cfg)
      .map((b) => `\`${b}\` (${backgroundLabel(cfg, b)})`)
      .join(', ') + '. Latar lain TIDAK boleh dipakai.',
  ]
    .filter((l) => l !== undefined)
    .join('\n');
}

/** Arabic script, or transliteration marks (ā, ḥ, ṣ, …). */
const ARABIC_MARKS = /[\u0600-\u06FF]|[āīūḥṣḍṭẓʿʾ]/i;

/** Common words of Arabic recitations written in plain Latin letters (no special marks). */
const ARABIC_WORDS =
  /\b(allahumma|bismillah\w*|alhamdulillah\w+|subhana\w*|astaghfiru\w*|innallaha|inna|laa|illaa|ilaaha|rabbi|rabbana|rabbil|rabbin|qul|a'uu?dzu|wa(?:la|lam|hdin\w*)|hasbunallah\w*|ni'mal|wakiil|aamiin|ihdinas|shiraat\w*|yaa?\s+ayyuha|lillaahi|ta'aala|tamsyi|mukhtaal\w*|fakhuur)\b/gi;

/** Indonesian words that never appear inside an Arabic recitation (so "Ya Allah" or "wa" don't count). */
const INDONESIAN_WORDS =
  /\b(yuk|ayo|mari|artinya|supaya|agar|kita|kami|adik|berdoa|baca|bacalah|kata|yang|dan|untuk|aku|kamu|tunjukilah|lindungilah|ampunilah|berilah|jangan|dengan|tidak|ini|itu|sebelum|sesudah|setelah|mamas|ibu)\b/gi;

/**
 * Honorifics said after a name inside an Indonesian sentence ("Rasulullah shallallāhu 'alaihi wa sallam",
 * "Allah subhānahu wa ta'ālā"). They are part of everyday speech, not a recitation to be recorded, so the
 * AI voice may read them. Each phrase lists its words as spelling variants.
 */
const HONORIFIC_PHRASES: string[][][] = [
  [['shallallahu', 'shalallahu', 'shollallahu', 'sallallahu', 'salallahu'], ['alaihi'], ['wa'], ['sallam', 'salam']],
  [['subhanahu'], ['wa'], ['taala']],
  [['radhiyallahu', 'radiyallahu'], ['anhuma', 'anhum', 'anhu', 'anha']],
  [['alaihis', 'alaihi'], ['salam', 'sallam']],
];

/** Apostrophes and combining marks that may sit between the letters of a transliterated word. */
const LETTER_GAP = String.raw`[\p{M}'‘’ʿʾ]*`;

/** A word matched letter by letter, whatever marks or apostrophes the transliteration adds. */
const looseWord = (word: string) => [...word].map((letter) => letter + LETTER_GAP).join('');

const HONORIFICS = new RegExp(
  HONORIFIC_PHRASES.map(
    (phrase) => String.raw`(?<!\p{L})` + phrase.map((variants) => `(?:${variants.map(looseWord).join('|')})`).join(String.raw`[\s'‘’ʿʾ-]*`) + String.raw`(?![\p{L}\p{M}])`,
  ).join('|'),
  'giu',
);

/** The text without honorifics; decomposed first so marked letters (ā = a + mark) match the plain spelling. */
function withoutHonorifics(text: string): string {
  return text.normalize('NFD').replace(HONORIFICS, ' ').normalize('NFC');
}

function hasArabicRecitation(text: string): boolean {
  const spoken = withoutHonorifics(text);
  return ARABIC_MARKS.test(spoken) || (spoken.match(ARABIC_WORDS)?.length ?? 0) >= 2;
}

const indonesianWords = (text: string) => text.match(INDONESIAN_WORDS)?.length ?? 0;

/** Lowercase letters only, to compare a narration with a prayer's Latin text. */
const lettersOnly = (text: string) => text.toLowerCase().replace(/[^a-z]/g, '');

type SpokenScene = Pick<Scene, 'type' | 'narration'> & { prayer?: { latin?: string }; aiVoiceAllowed?: boolean };

/** Whether the spoken narration itself contains an Arabic recitation (what is said, not what is shown). */
export function speaksArabic(scene: SpokenScene): boolean {
  if (hasArabicRecitation(scene.narration)) return true;
  // the prayer card's Latin wording read aloud, even without recognisable words or marks
  const latin = lettersOnly(scene.prayer?.latin ?? '');
  if (latin.length >= 12 && lettersOnly(scene.narration).includes(latin.slice(0, 12))) return true;
  // a card without Latin shows a hadith whose meaning is spoken: nothing Arabic was found in the narration
  if (scene.prayer && !scene.prayer.latin?.trim()) return false;
  // a prayer scene whose narration is not clearly Indonesian is treated as a recitation, to be safe
  if (scene.type === 'prayer' || scene.prayer) return indonesianWords(scene.narration) < 3 || (scene.narration.match(ARABIC_WORDS)?.length ?? 0) > 0;
  return false;
}

/**
 * Scenes the AI voice must NOT read: the narration contains an Arabic recitation (script, marked or plain
 * transliteration, or the prayer's Latin wording), because TTS gets makhraj & tajwid wrong. A prayer scene
 * that only speaks the meaning in Indonesian may use the AI voice; its prayer card still shows the Arabic.
 */
export function needsHumanVoice(scene: SpokenScene): boolean {
  // the owner may decide the AI voice is good enough for this scene
  if (scene.aiVoiceAllowed) return false;
  return speaksArabic(scene);
}

/**
 * A scene that mixes an Arabic recitation with Indonesian sentences (intro or meaning). Every recitation
 * must be a scene of its own, so it can be recorded/uploaded separately and the AI voice can read the rest.
 */
export function mixesArabicAndIndonesian(scene: SpokenScene): boolean {
  // read entirely by the AI voice: no separate recitation upload, so no need to split it
  if (scene.aiVoiceAllowed) return false;
  const recites = hasArabicRecitation(scene.narration) || (scene.prayer?.latin ? speaksArabic({ ...scene, type: 'story', prayer: scene.prayer }) : false);
  return recites && indonesianWords(scene.narration) >= 3;
}

/**
 * The script's evidence (prayer, verse, dzikir) whose Latin wording this narration recites, so a scene
 * that reads it aloud can show its Arabic text. Matched on the opening of the Latin text, which is enough
 * for a repeated first half ("Ayo ulang! Alhamdulillahilladzi kasani...").
 */
export function recitedEvidence(narration: string, evidences: Evidence[]): Evidence | undefined {
  const spoken = lettersOnly(narration);
  return evidences.find((e) => {
    const latin = lettersOnly(e.latin ?? '');
    return Boolean(e.arabicText) && latin.length >= 12 && spoken.includes(latin.slice(0, 12));
  });
}

/** How much of a hadith's opening identifies it in a narration. */
const HADITH_OPENING_CHARS = 12;

/** Arabic letters only (no harakat, spaces or punctuation), to find a hadith's wording in a narration. */
const arabicLettersOnly = (text: string) => text.replace(/[^\u0621-\u064A]/g, '');

/** Whether the narration reads this hadith's wording aloud, in Arabic letters or in Latin transliteration. */
function readsHadith(narration: string, hadith: Evidence): boolean {
  const latin = lettersOnly(hadith.latin ?? '');
  if (latin.length >= HADITH_OPENING_CHARS && lettersOnly(narration).includes(latin.slice(0, HADITH_OPENING_CHARS))) return true;
  const arabic = arabicLettersOnly(hadith.arabicText ?? '');
  return arabic.length >= HADITH_OPENING_CHARS && arabicLettersOnly(narration).includes(arabic.slice(0, HADITH_OPENING_CHARS));
}

/** Openings of prayers and dzikir (plain letters); many come from a hadith but are still recited. */
const PRAYER_OPENINGS = ['allahumma', 'audzu', 'auudzu', 'bismillah', 'subhana', 'astaghfir', 'alhamdulillah', 'hasbun', 'rabbana', 'rabbi', 'lahaula', 'muthirna'];

/** Whether a hadith's wording is itself a prayer or dzikir (e.g. the prayer for rain, from HR. Bukhari). */
function isPrayerWording(hadith: Evidence): boolean {
  const opening = hadith.latin?.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '') ?? '';
  return PRAYER_OPENINGS.some((word) => opening.startsWith(word));
}

/**
 * Scenes (numbered from 1) that read a hadith's Arabic wording aloud. A hadith is only cited with its source
 * and its meaning in Indonesian; only Quran verses, prayers and dzikir are recited, also when a hadith
 * teaches them. Its Arabic may still be shown.
 */
export function scenesReadingHadith(scenes: readonly Pick<Scene, 'type' | 'narration'>[], evidences: readonly Evidence[]): number[] {
  const sayings = evidences.filter((e) => e.type === 'hadits' && !isPrayerWording(e));
  return scenes.map((s, i) => (s.type !== 'prayer' && sayings.some((h) => readsHadith(s.narration, h)) ? i + 1 : 0)).filter(Boolean);
}

/** What the writer is told (in Indonesian) when these scenes still read a hadith's Arabic wording aloud. */
export function hadithRecitedFeedback(scenes: readonly number[]): string {
  return `Scene ${scenes.join(', ')} membacakan lafaz hadits dalam bahasa Arab. Hadits TIDAK dibacakan lafaznya: sebutkan sumbernya lalu artinya saja dalam bahasa Indonesia (misal "Rasulullah bersabda, artinya: … (HR. Bukhari)"). Tulisan Arabnya cukup ditampilkan di layar. Yang dibacakan dalam bahasa Arab hanya ayat Al-Qur'an dan doa. Bagian lain naskah jangan diubah.`;
}

/**
 * Give every scene that recites one of the script's evidences aloud a prayer card with its Arabic text,
 * when the Director left it out. The Arabic comes from the reviewed evidence, never written anew by AI.
 * Returns the 0-based indexes of the scenes that got a card.
 */
export function fillPrayerCards(scenes: Scene[], evidences: Evidence[]): number[] {
  const filled: number[] = [];
  scenes.forEach((s, i) => {
    if (s.prayer || !speaksArabic(s)) return;
    const e = recitedEvidence(s.narration, evidences);
    if (!e?.arabicText) return;
    s.prayer = { arabic: e.arabicText, latin: e.latin ?? '', meaning: `${e.translation} (${e.source.split(/[,;]/)[0].trim()})` };
    s.type = 'prayer';
    filled.push(i);
  });
  return filled;
}

/** The drawn children. */
export const CHILDREN: readonly Character[] = ['mamas', 'friend'];

/**
 * Who may perform the actions that not everybody can do. Actions missing here are for Mamas, Mother and the
 * friend (not the cat). The Director sometimes gives a cat action to Mamas, or a hug to the cat.
 */
const ACTION_PERFORMERS: Partial<Record<Action, readonly Character[]>> = {
  sleeping: ['mochi'],
  circling: ['mochi'],
  falling: ['mochi'],
  // Mochi walks up to a child; a child or Mother walks up to the first other person in the scene
  approaching: ['mochi', 'mamas', 'mother', 'friend'],
  licking: ['mochi'],
  'hiding-behind-sofa': ['mochi'],
  'hiding-behind-pillow': ['mochi'],
  'grooming-tail': ['mochi'],
  'pushing-toy-car': ['mochi'],
  'sitting-on-swing': ['mochi'],
  'chasing-leaf': ['mochi'],
  'drinking-from-bowl': ['mochi'],
  'falling-into-puddle': ['mochi'],
  'chasing-leaf-over-fence': ['mochi'],
  'sneezing-and-rolling': ['mochi'],
  'wandering-lost': ['mochi'],
  'pawing-at-tv-screen': ['mochi'],
  'dashing-under-desk': ['mochi'],
  'covering-head-with-paws': ['mochi'],
  'sitting-in-basket-with-ribbon': ['mochi'],
  'chasing-toy-car-and-tumbling': ['mochi'],
  'pushing-ball-to-friend': ['mochi'],
  'chasing-own-ribbon': ['mochi'],
  'jumping-into-laundry-basket': ['mochi'],
  'shaking-sock-off-head': ['mochi'],
  'stretching-and-rubbing-toe': ['mochi'],
  'sleeping-on-cold-compress': ['mochi'],
  'yawning-and-sneezing-at-toothbrush': ['mochi'],
  'carrying-toothbrush-in-mouth': ['mochi'],
  'sliding-and-tumbling-in-sand': ['mochi'],
  playing: ['mamas', 'mother', 'mochi', 'friend'],
  'wearing-backpack': CHILDREN,
  'hugging-knees': CHILDREN,
  'carrying-cat': CHILDREN,
  craving: CHILDREN,
  'hiding-under-blanket': CHILDREN,
  'blocks-collapsing': CHILDREN,
  startled: ['mamas', 'mother', 'mochi', 'friend'],
  'scratching-head': ['mamas'],
  'sleeping-in-bed': ['mamas'],
  'falling-asleep': ['mamas'],
  'rolling-in-bed': ['mamas'],
  'stacking-blocks': ['mamas'],
  'doing-wudhu': ['mamas'],
  'kicking-ball': ['mamas'],
  'pointing-at-bee': ['mamas'],
  'lying-on-right-side': ['mamas'],
  'praying-hastily': ['mamas'],
  'performing-salah': CHILDREN,
  'shaking-pillow': ['mamas'],
  'pointing-at-sky': ['mamas'],
  'pointing-over-fence': ['mamas'],
  'waving-goodbye': ['mamas'],
  // Mother is drawn inside Mamas's picture, kneeling beside the desk
  'ducking-under-desk': ['mamas'],
  swinging: ['friend'],
  // Mamas, standing at Ali's right, stretches his arm back to Ali's hands
  'holding-friends-arm': ['friend'],
  // the front door and the folded paper are drawn with Ali; at the end he runs off home
  'slipping-paper-under-door': ['friend'],
  'stomping-arms-crossed': ['mamas'],
  'stomping-pointing-at-cat': ['mamas'],
  'pushing-swing': ['mamas'],
  'drawing-with-crayon': ['mamas'],
  'writing-schedule': ['mamas'],
  'gripping-swing-rope': ['mamas'],
  'shaking-hands': ['mamas'],
  'lifting-water-dipper': ['mamas'],
  'yawning-wide': ['mamas'],
  'watching-tv-hugging-pillow': ['mamas'],
  'peeking-into-box-sneakily': ['mamas'],
  'knocking-door': ['mamas'],
  'catching-falling-cake': ['mamas'],
  'brushing-teeth': ['mamas'],
  'washing-hands': ['mamas'],
  'hiding-hands-behind-back': ['mamas'],
  'putting-toys-in-box': ['mamas'],
  'climbing-off-bed-carefully': ['mamas'],
  'climbing-slide-ladder': ['mamas'],
  'jumping-on-bed': ['mamas'],
  'digging-pot-with-spoon': ['mamas'],
  'pointing-at-cat': ['mamas'],
  'waving-shovel-at-waves': ['mamas'],
  'eating-rice-right-hand': ['mamas'],
  'thumbs-up-proud': ['mamas'],
  // Mochi is drawn inside Mamas's picture, squatting beside it
  'petting-cat': ['mamas'],
  // Mochi, its head in a sock, is drawn inside Mamas's picture, sitting in front of him
  'removing-sock-from-cat': ['mamas'],
  // the paper boat and the pillow are drawn inside Mamas's picture, on the bed
  'holding-paper-boat': ['mamas'],
  // the bed, the pillow and the toothbrush are drawn inside Mamas's picture
  'hiding-toothbrush-under-pillow': ['mamas'],
  // the rain-wet window is drawn inside Mamas's picture, in front of him
  'pressing-hands-on-window': ['mamas'],
  // the slide is drawn inside Mamas's picture, with him sitting at its top
  'sitting-on-slide-top': ['mamas'],
  // the door he tiptoes towards is drawn inside Mamas's picture
  'tiptoeing-dizzy': ['mamas'],
  // Ali is drawn inside Mamas's picture, on the other rope
  'tugging-swing-rope': ['mamas'],
  // Mother is drawn inside Mamas's picture, standing at his right
  'tugging-mothers-dress': ['mamas'],
  // the dining chair and table are drawn inside Mamas's picture
  'wiping-hands-with-napkin': ['mamas'],
  'wiping-hands-on-pants': ['mamas'],
  // the slide and the sand are drawn inside Mamas's picture
  'sliding-down-slide': ['mamas'],
  'covering-mouth-with-hand': ['mother', 'mamas'],
  'hiding-under-sofa': ['mochi'],
  'jumping-over-puddle': ['mochi'],
  hugging: ['mother'],
  'turning-on-flashlight': ['mother'],
  'drying-face-with-towel': ['mother'],
  'holding-shoulders': ['mother'],
  'checking-child-hands': ['mother'],
  'checking-forehead': ['mother'],
  'lifting-plate-carefully': ['mother'],
  // Mamas, asleep in bed, is drawn inside Mother's picture
  'stroking-child-head': ['mother'],
  // the bed she sits on is drawn with her; Mamas stands at her right
  'giving-medicine-spoon': ['mother'],
  // the sink is drawn with her; Mamas stands at her right to take the brush
  'washing-toothbrush': ['mother'],
  'shaking-blanket': ['mamas', 'mother'],
};

/** Actions only the cat can do (curl up asleep, circle someone's legs, fall off the bed, come closer, lick). */
export const MOCHI_ONLY_ACTIONS: readonly Action[] = (Object.keys(ACTION_PERFORMERS) as Action[]).filter(
  (a) => ACTION_PERFORMERS[a]?.length === 1 && ACTION_PERFORMERS[a]?.[0] === 'mochi',
);
/** Actions only the children can do (school bag, hugging their knees, carrying the cat). */
export const CHILD_ONLY_ACTIONS: readonly Action[] = (Object.keys(ACTION_PERFORMERS) as Action[]).filter((a) => ACTION_PERFORMERS[a] === CHILDREN);

/**
 * The simple things the extra grown-ups (neighbours, sellers, the teacher) are drawn doing: walking up, holding
 * something (fruit for sale, a book), a fright, waving, reading the Qur'an and raising hands in du'a.
 */
export const EXTRA_ADULT_ACTIONS: readonly Action[] = ['approaching', 'holding', 'startled', 'waving-goodbye', 'reading-quran', 'praying'];

/** Whether a character is one of the extra grown-ups (not the family). */
export const isExtraAdult = (character: string): boolean => (EXTRA_ADULTS as readonly string[]).includes(character);

/** Whether a character can perform this scene action. */
export function canPerform(character: Character, action: Action): boolean {
  if (isExtraAdult(character)) return EXTRA_ADULT_ACTIONS.includes(action);
  const performers = ACTION_PERFORMERS[action];
  return performers ? performers.includes(character) : character !== 'mochi';
}

/** Visual style used when rendering this episode (episode choice, else the channel default). */
export function visualStyle(ep: Episode, cfg: AppConfig): VisualStyle {
  return ep.idea.type === 'memorization' ? 'animation' : (ep.visualStyle ?? cfg.visualStyle ?? 'animation');
}

/**
 * Recording mode shown to the owner. Stories without any recording yet default to per-scene, because the
 * AI voice and the Arabic-recitation uploads work scene by scene; memorization videos keep the sequential
 * flow (one recitation file, pauses detected automatically).
 */
export function effectiveRecordingMode(ep: Episode): RecordingMode {
  if (ep.recordingMode) return ep.recordingMode;
  if (ep.idea.type === 'memorization' || ep.audioFile || ep.audioParts?.length) return 'sequential';
  return 'per-scene';
}

/** An opening greeting or self-introduction ("Assalamu'alaikum, adik-adik!", "Halo teman-teman"). */
const OPENING_GREETING = /assalamu.?\s?'?alaikum|assalamualaikum|\bhalo,? (?:teman|adik)|\bhai,? (?:teman|adik)/i;

/**
 * Whether the first scene greets the viewers: the videos open straight on what catches their attention, with no
 * greeting before or after the hook.
 */
export function opensWithGreeting(scenes: readonly Pick<Scene, 'narration'>[]): boolean {
  return OPENING_GREETING.test(scenes[0]?.narration ?? '');
}

export const OPENING_GREETING_FEEDBACK =
  "Scene 1 masih berisi salam pembuka (misalnya \"Assalamu'alaikum, adik-adik!\"). Hapus salamnya: scene 1 hanya hook yang langsung menarik perhatian penonton. Bagian lain naskah jangan diubah.";

/** A recording quieter than this at its loudest is silence (the microphone gave nothing), in dBFS. */
export const SILENT_RECORDING_MAX_DB = -50;

/** The loudest level in ffmpeg's volumedetect output, or undefined when it is missing. */
export function maxVolumeDb(volumedetectOutput: string): number | undefined {
  const match = /max_volume:\s*(-?[\d.]+|-inf) dB/.exec(volumedetectOutput);
  if (!match) return undefined;
  return match[1] === '-inf' ? Number.NEGATIVE_INFINITY : Number(match[1]);
}
