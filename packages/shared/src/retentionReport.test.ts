import { describe, expect, it } from 'vitest';
import { retentionReport, videoKind } from './retentionReport.ts';
import type { Episode } from './types.ts';

function measured(title: string, format: 'short' | 'standard', ends: number[]): Episode {
  let audience = 1;
  const scenes = ends.map((end, i) => {
    const s = { scene: i + 1, start: i * 5, end: i * 5 + 5, audienceStart: audience, audienceEnd: end, leftShare: 1 - end / audience };
    audience = end;
    return s;
  });
  return {
    idea: { title, format },
    script: { title, scenes: ends.map((_, i) => ({ narration: `adegan ${i + 1}` })) },
    retention: { measuredAt: '2026-12-16T00:00:00Z', videoId: title, videoSeconds: 10, scenes },
  } as unknown as Episode;
}

describe('videoKind', () => {
  it('tells story, memorization and compilation videos apart per format', () => {
    expect(videoKind({ idea: { format: 'short' } } as Episode)).toBe('short/cerita');
    expect(videoKind({ idea: {}, memorization: {} } as unknown as Episode)).toBe('standard/hafalan');
    expect(videoKind({ idea: { format: 'standard' }, compilation: { items: [] } } as unknown as Episode)).toBe('standard/kompilasi');
  });
});

describe('retentionReport', () => {
  const report = retentionReport([measured('A', 'short', [0.5, 0.4]), measured('B', 'short', [0.7, 0.6]), { idea: { title: 'C' } } as Episode]);

  it('averages each kind of video and skips episodes not measured yet', () => {
    expect(report.perJenis).toEqual([{ jenis: 'short/cerita', jumlahVideo: 2, rataPergiDiAdegan1Persen: 40, rataTersisaDiAkhirPersen: 50 }]);
  });

  it('lists the best-kept episodes first with the scenes children left', () => {
    expect(report.perEpisode.map((e) => e.judul)).toEqual(['B', 'A']);
    expect(report.perEpisode[1].adeganPalingDitinggalkan[0]).toEqual({ adegan: 1, pergiPersen: 50, isi: 'adegan 1' });
  });

  it('keeps only the best and the worst kept episodes when there are many', () => {
    const many = Array.from({ length: 25 }, (_, i) => measured(`E${i}`, 'standard', [1 - i / 50]));
    const listed = retentionReport(many).perEpisode.map((e) => e.judul);
    expect(listed).toHaveLength(20);
    expect(listed[0]).toBe('E0');
    expect(listed.at(-1)).toBe('E24');
  });
});
