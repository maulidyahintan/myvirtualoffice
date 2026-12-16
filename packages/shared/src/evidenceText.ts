// A verse or hadith as plain text to copy (into a caption, a description, a message). Pure, unit-tested.
import type { Evidence } from './types.ts';

/** One evidence as text: the Arabic, the latin, the meaning in quotes, then its source. */
export function evidenceText(evidence: Evidence): string {
  return [evidence.arabicText, evidence.latin, `“${evidence.translation}”`, `(${evidence.source})`]
    .map((line) => line?.trim())
    .filter(Boolean)
    .join('\n');
}

/** Every evidence of a script, separated by a blank line. */
export function evidencesText(evidences: readonly Evidence[]): string {
  return evidences.map(evidenceText).join('\n\n');
}
