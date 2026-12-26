import { z } from 'zod';
import { ACTIONS, HELD_ITEMS, EXPRESSIONS, FORMATS, SCENE_TYPES, CHARACTERS, BACKGROUNDS, SCENE_PROPS, MOODS, AGE_GROUPS, MAX_VOICE_TONE_CHARS } from '@kantor/shared/constants';
import { JOURNEY_BEAT_KINDS, JOURNEY_SLIDES, JOURNEY_VOICE_GENDERS, MAX_JOURNEY_PER_DAY } from '@kantor/shared/journey';

/** Ideas asked of the journey research at once: enough for the busiest day setting. */
const MAX_JOURNEY_IDEAS = MAX_JOURNEY_PER_DAY;

const speaker = z.enum([...CHARACTERS, 'narrator']);

export const IdeaSchema = z.object({
  title: z.string(),
  series: z.string().describe('series id from kantor.config.json'),
  age: z.enum(AGE_GROUPS),
  moralMessage: z.string(),
  format: z.enum(FORMATS).describe("'standard' = 16:9 video 5–8 minutes, 'short' = vertical YouTube Shorts < 60 seconds"),
  hook: z
    .string()
    .optional()
    .describe('Shorts only: the opening line (max 10 words) that stops viewers from swiping in the first 3 seconds'),
  memorization: z
    .object({
      surah: z.number().int().min(1).max(114),
      surahName: z.string(),
      verseFrom: z.number().int().min(1),
      verseTo: z.number().int().min(1).describe('at most 3 verses after verseFrom - 1'),
      repetitions: z.number().int().min(1).max(3).describe('how many times each verse is recited'),
    })
    .optional()
    .describe('Only for a memorization Short (a surah portion of 1–3 verses with its meaning); the verse text is fetched from equran.id'),
  reason: z.string().describe('reason based on research data'),
  references: z.array(z.string()),
});

/** Research result with at least `minIdeas` ideas. */
export const researchSchema = (minIdeas = 3) =>
  z.object({
    report: z.string().describe('research report in Markdown'),
    ideas: z.array(IdeaSchema).min(minIdeas).max(Math.max(5, minIdeas + 2)),
  });

export const EvidenceSchema = z.object({
  type: z.enum(['ayat', 'hadits', 'doa', 'atsar']),
  arabicText: z.string().optional(),
  latin: z.string().optional(),
  translation: z.string(),
  source: z.string(),
});

export const ScriptSchema = z.object({
  title: z.string(),
  summary: z.string(),
  scenes: z
    .array(
      z.object({
        type: z.enum(SCENE_TYPES),
        speaker,
        narration: z.string(),
        visualDirection: z.string(),
      }),
    )
    .min(3)
    .max(16),
  evidences: z.array(EvidenceSchema),
});

const doubtfulEvidence = z
  .array(z.string())
  .describe('every hadith, story or claim in the script that is not sahih or whose authenticity you are not certain of, with the reason; empty when all of it is sound');

export const ReviewSchema = z.object({
  decision: z.enum(['approved', 'needs_revision']),
  score: z.number().min(1).max(10),
  notes: z.array(z.string()),
  humanCheck: z.array(z.string()),
  doubtfulEvidence,
});

export const SceneSchema = z.object({
  type: z.enum(SCENE_TYPES),
  speaker,
  narration: z.string(),
  background: z.enum(BACKGROUNDS),
  characters: z.array(z.enum(CHARACTERS)).max(3),
  expression: z.enum(EXPRESSIONS),
  screenText: z.string().optional(),
  prayer: z
    .object({ arabic: z.string(), latin: z.string(), meaning: z.string(), arabicOnly: z.boolean().optional(), withoutLatin: z.boolean().optional() })
    .optional()
    .describe('arabicOnly: card shows only the Arabic, for a very long recitation (e.g. Ayat Kursi); withoutLatin: card shows the Arabic and its meaning, for a recited Quran verse'),
  props: z.array(z.enum(SCENE_PROPS)).max(3).optional().describe('supporting props around characters'),
  voiceTone: z.string().max(MAX_VOICE_TONE_CHARS).optional().describe('mood of the AI voice for this scene in Indonesian, e.g. "ketakutan"'),
  actions: z
    .array(
      z.object({
        character: z.enum(CHARACTERS),
        action: z.enum(ACTIONS),
        heldItem: z.enum(HELD_ITEMS).optional(),
        at: z.string().optional().describe('words of the narration where this action starts; omit = whole scene'),
      }),
    )
    .max(6)
    .optional()
    .describe('what characters are doing in this scene; several per character when things happen in order'),
  lightningAt: z.array(z.string()).max(4).optional().describe('words of the narration where lightning flashes (storm backgrounds)'),
  blackout: z
    .object({ at: z.string().optional(), flashlight: z.boolean().optional(), flashlightAt: z.string().optional() })
    .optional()
    .describe('power cut: dark from words `at` (whole scene without it); a flashlight lights a warm pool from `flashlightAt` or from the start'),
  cutaways: z
    .array(z.object({ background: z.enum(BACKGROUNDS), at: z.string(), until: z.string().optional() }))
    .max(4)
    .optional()
    .describe('another place shown full screen without characters, from words `at` until words `until` (stories of prophets: places & symbols only)'),
  requestedAction: z
    .object({
      name: z.string().describe('new action id in kebab-case English, e.g. tearing-book'),
      character: z.enum(CHARACTERS),
      description: z.string().describe('what the movement looks like, in Indonesian'),
    })
    .optional()
    .describe('only when the story needs a movement that no action covers; use the closest action meanwhile'),
  moods: z
    .array(z.object({ character: z.enum(CHARACTERS), expression: z.enum(EXPRESSIONS), at: z.string().optional() }))
    .max(6)
    .optional()
    .describe('a character whose expression differs from the scene expression, optionally from words of the narration on'),
});

export const DirectorSchema = z.object({ scenes: z.array(SceneSchema) });

export const MetadataSchema = z.object({
  title: z.string().max(100),
  description: z.string(),
  tags: z.array(z.string()),
  thumbnailText: z.string(),
});

export const PublishPlanSchema = z.object({
  videosPerDay: z.number().int().min(1).max(6).describe('maximum videos published per day, all formats'),
  days: z.array(z.number().int().min(0).max(6)).min(1).describe('publish days, 0 = Sunday … 6 = Saturday'),
  slots: z
    .array(
      z.object({
        time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).describe('HH:mm, channel timezone'),
        format: z.enum(['standard', 'short', 'all']),
      }),
    )
    .min(1)
    .max(8),
  reason: z.string().describe('explanation for channel owner, Markdown'),
});

export const ReportSchema = z.object({
  report: z.string().describe('performance report in Markdown'),
});

/** Memorization illustrator: choose backgrounds & moods matching each verse meaning. */
export const IllustratorSchema = z.object({
  visuals: z.array(
    z.object({
      number: z.number().describe('verse number (0 = basmalah)'),
      background: z.enum(BACKGROUNDS),
      moods: z.array(z.enum(MOODS)).max(2),
    }),
  ),
});

/** Scene illustrator: pick the scenes worth a picture of what happens, and describe each picture. */
export const SceneIllustrationSchema = z.object({
  illustrations: z
    .array(
      z.object({
        scene: z.number().describe('scene number, starting at 1'),
        prompt: z.string().describe('English picture description, no people or faces'),
      }),
    )
    .max(10),
});

/** Director revising a single scene from the owner's note. */
export const SingleSceneSchema = z.object({ scene: SceneSchema });

/** Putting new actions in: the scenes that changed, each with its complete list of actions. */
export const ScenePlacementSchema = z.object({
  scenes: z.array(z.object({ scene: z.number().int().min(1).describe('scene number, from 1'), actions: SceneSchema.shape.actions.unwrap() })),
});

/** Scene illustrator rewriting one picture description from the owner's note. */
export const IllustrationPromptSchema = z.object({
  prompt: z.string().describe('English picture description, no people or faces'),
});

// ---------------------------------------------------------------- tasnie.journey

export const JourneyIdeaSchema = z.object({
  feeling: z.string().describe("the viewer's feeling or situation in their own words, e.g. 'capek jadi tempat curhat semua orang'"),
  angle: z.string().describe('the calming, non-cliché angle of the reflection'),
  evidence: z.string().describe('the one verse, authentic hadith or Quranic story it rests on, with its exact source'),
});

export const JourneyResearchSchema = z.object({
  ideas: z.array(JourneyIdeaSchema).min(1).max(MAX_JOURNEY_IDEAS),
});

const JourneyBeatSchema = z.object({
  kind: z.enum(JOURNEY_BEAT_KINDS),
  narration: z.string().describe('spoken by the AI voice; for a verse only its meaning in Indonesian, never Arabic letters'),
  onScreen: z.string().describe('big on-screen text, at most 14 words'),
  arabic: z.string().optional().describe('Arabic text of the verse/hadith/prayer with harakat (shown, not spoken)'),
  translation: z.string().optional().describe('Indonesian meaning of exactly the quoted Arabic (Kemenag wording for a verse), shown under it; required with arabic'),
  source: z.string().optional().describe('exact source, e.g. "QS. Maryam: 23"'),
});

const JourneySlideSchema = z.object({
  kind: z.enum(['cover', 'body', 'verse', 'cta']),
  title: z.string().optional(),
  body: z.string(),
  arabic: z.string().optional(),
  source: z.string().optional(),
});

export const JourneyScriptSchema = z.object({
  title: z.string(),
  beats: z.array(JourneyBeatSchema).min(3).max(10),
  evidences: z.array(z.object({ text: z.string(), source: z.string() })).min(1),
  slides: z.array(JourneySlideSchema).min(JOURNEY_SLIDES.min).max(JOURNEY_SLIDES.max),
  caption: z.string().describe('caption body without hashtags, ending with a gentle invitation to trust in Allah'),
  hashtags: z.array(z.string()).min(5).max(20).describe('without the # sign'),
  shortTitle: z.string().max(90).describe('YouTube Shorts title, at most 80 characters'),
  voice: z.enum(JOURNEY_VOICE_GENDERS).describe("narrator: 'female' or 'male', exactly as the request assigns"),
});

/** A long YouTube video's script: more beats, a full title, and no carousel (its reel has one). */
export const JourneyLongScriptSchema = JourneyScriptSchema.omit({ slides: true }).extend({
  beats: z.array(JourneyBeatSchema).min(8).max(32),
  shortTitle: z.string().max(100).describe('YouTube video title, at most 90 characters, without #Shorts'),
  caption: z.string().describe('YouTube description without hashtags: why to watch, what it tells, the sources, a gentle invitation to trust in Allah'),
});

export const JourneyReviewSchema = z.object({
  decision: z.enum(['approved', 'revise']),
  shariaScore: z.number().int().min(1).max(10),
  shareScore: z.number().int().min(1).max(10),
  notes: z.array(z.string()),
  doubtfulEvidence,
});
