import { describe, expect, it } from 'vitest';
import { parseSilences } from './speechPauses.ts';

describe('parseSilences', () => {
  it('pairs every silence start with its end', () => {
    const log = [
      '[silencedetect @ 0x1] silence_start: 2.637333',
      '[silencedetect @ 0x1] silence_end: 3.311292 | silence_duration: 0.673958',
      'size=N/A time=00:00:32.28',
      '[silencedetect @ 0x1] silence_start: 31.689417',
      '[silencedetect @ 0x1] silence_end: 32.28 | silence_duration: 0.590583',
    ].join('\n');
    expect(parseSilences(log)).toEqual([
      { start: 2.637333, end: 3.311292 },
      { start: 31.689417, end: 32.28 },
    ]);
  });

  it('clamps a silence that began before the recording to its start', () => {
    expect(parseSilences('silence_start: -0.01\nsilence_end: 0.4 | x')).toEqual([{ start: 0, end: 0.4 }]);
  });

  it('is empty for a recording without pauses', () => {
    expect(parseSilences('size=N/A time=00:00:03.00')).toEqual([]);
  });
});
