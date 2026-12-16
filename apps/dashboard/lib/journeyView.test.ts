import { describe, expect, it } from 'vitest';
import { journeyFileUrl, monthTitle, shortWhen } from './journeyView';

describe('shortWhen', () => {
  it('shows the day, date and time in Indonesian', () => {
    expect(shortWhen('2026-12-16T19:30')).toMatch(/^Rab, 16 Des 19\.30$/);
  });
});

describe('monthTitle', () => {
  it('names the month in Indonesian', () => {
    expect(monthTitle('2026-12')).toBe('Desember 2026');
  });
});

describe('journeyFileUrl', () => {
  it('points at the post file and asks for a download when wanted', () => {
    const post = { id: 'journey-a', updated: '2026-12-16T01:00:00Z' };
    expect(journeyFileUrl(post, 'reel.mp4')).toBe('/api/journey/journey-a/reel.mp4?v=2026-12-16T01%3A00%3A00Z');
    expect(journeyFileUrl(post, 'carousel.zip', true)).toMatch(/&unduh$/);
  });
});
