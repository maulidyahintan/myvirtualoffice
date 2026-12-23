// The owner's own edits to a tasnie.journey script while checking it: the words of the reel beats, the slides and
// the titles. Pure, so the form's fields are read and checked without the dashboard. The Arabic text stays as the
// writer quoted it: a typo there would change the verse.
import type { JourneyScript } from './journey.ts';

/** Longest text a field takes, so a paste mistake cannot blow up the narration or a slide. */
export const SCRIPT_FIELD_MAX_CHARS = { title: 200, shortTitle: 100, onScreen: 300, narration: 1200, source: 300, translation: 800, slideTitle: 200, slideBody: 1500 } as const;

/** The form field names of the editable parts. */
export const scriptFieldName = {
  title: 'title',
  shortTitle: 'shortTitle',
  beat: (index: number, part: 'onScreen' | 'narration' | 'source' | 'translation') => `beat.${index}.${part}`,
  slide: (index: number, part: 'title' | 'body' | 'source') => `slide.${index}.${part}`,
};

const EDITABLE_FIELD = /^(title|shortTitle|beat\.\d{1,2}\.(onScreen|narration|source|translation)|slide\.\d{1,2}\.(title|body|source))$/;

/** Whether a field name is one the owner may edit (input from the browser is checked before it is used). */
export const isEditableScriptField = (name: string) => EDITABLE_FIELD.test(name);

/** Reads one form field; undefined when the form does not carry it. */
export type FieldReader = (name: string) => string | undefined;

/** The result of applying the owner's edits: the new script, or why it cannot be saved. */
export type ScriptEditResult = { script: JourneyScript; problems: [] } | { script?: undefined; problems: string[] };

/** A field's new text, trimmed and capped; the old one when the form leaves it out. */
function field(read: FieldReader, name: string, previous: string, max: number): string {
  const value = read(name);
  return value === undefined ? previous : value.replace(/\r\n/g, '\n').trim().slice(0, max);
}

/** An optional field: cleared when the owner empties it. */
function optionalField(read: FieldReader, name: string, previous: string | undefined, max: number): string | undefined {
  const value = field(read, name, previous ?? '', max);
  return value || undefined;
}

/**
 * The script with the owner's edits: every beat keeps its kind and Arabic, every slide its kind and Arabic. A beat
 * must keep words to say and to show, and the script a title, or nothing is saved.
 */
export function applyScriptEdits(script: JourneyScript, read: FieldReader): ScriptEditResult {
  const max = SCRIPT_FIELD_MAX_CHARS;
  const beats = script.beats.map((beat, i) => ({
    ...beat,
    onScreen: field(read, scriptFieldName.beat(i, 'onScreen'), beat.onScreen, max.onScreen),
    narration: field(read, scriptFieldName.beat(i, 'narration'), beat.narration, max.narration),
    source: optionalField(read, scriptFieldName.beat(i, 'source'), beat.source, max.source),
    // only a beat quoting Arabic has a meaning to fix
    translation: beat.arabic ? optionalField(read, scriptFieldName.beat(i, 'translation'), beat.translation, max.translation) : beat.translation,
  }));
  const slides = script.slides.map((slide, i) => ({
    ...slide,
    title: optionalField(read, scriptFieldName.slide(i, 'title'), slide.title, max.slideTitle),
    body: field(read, scriptFieldName.slide(i, 'body'), slide.body, max.slideBody),
    source: optionalField(read, scriptFieldName.slide(i, 'source'), slide.source, max.source),
  }));
  const title = field(read, scriptFieldName.title, script.title, max.title);
  const shortTitle = field(read, scriptFieldName.shortTitle, script.shortTitle, max.shortTitle);

  const problems = [
    ...(title ? [] : ['Judul tidak boleh kosong']),
    ...beats.flatMap((beat, i) => [
      ...(beat.narration ? [] : [`Narasi adegan ${i + 1} tidak boleh kosong`]),
      ...(beat.onScreen ? [] : [`Teks layar adegan ${i + 1} tidak boleh kosong`]),
    ]),
    ...slides.flatMap((slide, i) => (slide.body ? [] : [`Isi slide ${i + 1} tidak boleh kosong`])),
  ];
  if (problems.length) return { problems };
  return { script: { ...script, title, shortTitle, beats, slides }, problems: [] };
}

/** Whether the edits changed anything the voice or the pictures depend on. */
export function scriptChanged(before: JourneyScript, after: JourneyScript): boolean {
  return JSON.stringify(before) !== JSON.stringify(after);
}
