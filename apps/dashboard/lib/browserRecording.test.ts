import { describe, expect, it } from 'vitest';
import { pickRecordingFormat } from './browserRecording';

describe('pickRecordingFormat', () => {
  it('prefers webm with opus when the browser records it', () => {
    expect(pickRecordingFormat(() => true)).toEqual({ mime: 'audio/webm;codecs=opus', ext: '.webm' });
  });

  it('falls back to mp4 on Safari', () => {
    expect(pickRecordingFormat((mime) => mime === 'audio/mp4')).toEqual({ mime: 'audio/mp4', ext: '.m4a' });
  });

  it('leaves the choice to the browser when it names no supported format', () => {
    expect(pickRecordingFormat(() => false)).toEqual({ mime: '', ext: '.webm' });
  });
});
