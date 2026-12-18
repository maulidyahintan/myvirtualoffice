import { describe, expect, it } from 'vitest';
import { explainAgentError, isUsageLimit } from './agentErrors.ts';

describe('explainAgentError', () => {
  it('explains a used-up Claude limit and when it refills', () => {
    const advice = explainAgentError("Agen channel-manager tidak mengembalikan JSON: You've hit your weekly limit · resets Nov 26 at 11am (Asia/Jakarta)");
    expect(advice).toContain('Batas pemakaian Claude sedang habis');
    expect(advice).toContain('Nov 26 at 11am');
    expect(advice).toContain('Kembalikan ke langkah terakhir yang berhasil');
  });

  it('still explains a limit without a refill time', () => {
    expect(explainAgentError('Usage limit reached')).toContain('terisi lagi nanti');
  });

  it('gives no advice for other errors', () => {
    expect(explainAgentError('File audio tidak ditemukan')).toBeUndefined();
    expect(explainAgentError(undefined)).toBeUndefined();
  });
});

describe('isUsageLimit', () => {
  it('tells a used-up Claude limit from other errors', () => {
    expect(isUsageLimit("Agen journey-animator tidak mengembalikan JSON: You've hit your session limit · resets 6:10pm (Asia/Jakarta)")).toBe(true);
    expect(isUsageLimit('Render gagal: ffmpeg crashed')).toBe(false);
    expect(isUsageLimit(undefined)).toBe(false);
  });
});
