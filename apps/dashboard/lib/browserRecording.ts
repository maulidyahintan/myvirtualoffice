// Helpers for recording the owner's voice in the browser. Pure, unit-tested.

/** Formats the browsers record in, best first (Chrome/Firefox: webm, Safari: mp4). */
const RECORDING_FORMATS: readonly (readonly [mime: string, extension: string])[] = [
  ['audio/webm;codecs=opus', '.webm'],
  ['audio/webm', '.webm'],
  ['audio/mp4', '.m4a'],
  ['audio/ogg;codecs=opus', '.ogg'],
];

/** The first format this browser can record (`isSupported` = MediaRecorder.isTypeSupported); its default otherwise. */
export function pickRecordingFormat(isSupported: (mime: string) => boolean): { mime: string; ext: string } {
  for (const [mime, ext] of RECORDING_FORMATS) if (isSupported(mime)) return { mime, ext };
  return { mime: '', ext: '.webm' };
}
