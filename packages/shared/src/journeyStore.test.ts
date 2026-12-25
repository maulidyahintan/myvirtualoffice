import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'journey-store-'));
process.env.KANTOR_ROOT = root;
const { createJourneyIdeaPost, createLongJourneyPost, getJourneyPost } = await import('./journeyStore.ts');

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

describe('createLongJourneyPost', () => {
  it("saves a long post with the reel's idea, linked to the reel and waiting to be written", () => {
    const reel = createJourneyIdeaPost({ theme: 'lelah', feeling: 'capek', angle: 'a', evidence: 'e' }, 'uji');

    const long = createLongJourneyPost(reel, 'pemilik');

    expect(getJourneyPost(long.id)).toMatchObject({ status: 'idea', format: 'long', sourceId: reel.id, idea: reel.idea });
    expect(long.log[0].by).toBe('pemilik');
    expect(long.id).not.toBe(reel.id);
  });
});
