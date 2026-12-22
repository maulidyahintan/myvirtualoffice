import { describe, expect, it } from 'vitest';
import { journeyFileUrl, monthTitle, openSections, shortWhen, toggleSectionHref, postLabel } from './journeyView';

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

describe('folded board columns', () => {
  it('reads only the foldable columns from the address', () => {
    expect([...openSections('tayang,naskah,tolak')]).toEqual(['tayang', 'tolak']);
    expect(openSections(undefined).size).toBe(0);
  });

  it('opens a folded column and folds it again', () => {
    expect(toggleSectionHref(new Set(), 'tayang')).toBe('/journey?buka=tayang');
    expect(toggleSectionHref(new Set(['tayang', 'tolak']), 'tayang')).toBe('/journey?buka=tolak');
    expect(toggleSectionHref(new Set(['tolak']), 'tolak')).toBe('/journey');
  });
});

describe('postLabel', () => {
  it('names a post by its title, else its feeling, and marks a long video', () => {
    expect(postLabel({ script: { title: 'Saat lelah' }, idea: { feeling: 'capek' } })).toBe('Saat lelah');
    expect(postLabel({ idea: { feeling: 'capek' } })).toBe('capek');
    expect(postLabel({ format: 'long', script: { title: 'Saat lelah' }, idea: { feeling: 'capek' } })).toBe('🎞️ Saat lelah');
  });
});
